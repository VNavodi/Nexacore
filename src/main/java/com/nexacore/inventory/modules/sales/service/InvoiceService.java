package com.nexacore.inventory.modules.sales.service;

import com.nexacore.inventory.modules.customers.model.Customer;
import com.nexacore.inventory.modules.customers.repository.CustomerRepository;
import com.nexacore.inventory.modules.inventory.model.Product;
import com.nexacore.inventory.modules.inventory.model.StockMovementType;
import com.nexacore.inventory.modules.inventory.repository.ProductRepository;
import com.nexacore.inventory.modules.inventory.service.StockService;
import com.nexacore.inventory.modules.sales.dto.ChargedAmounts;
import com.nexacore.inventory.modules.sales.dto.CreateInvoiceRequest;
import com.nexacore.inventory.modules.sales.model.Invoice;
import com.nexacore.inventory.modules.sales.model.InvoiceItem;
import com.nexacore.inventory.modules.sales.model.InvoiceStatus;
import com.nexacore.inventory.modules.sales.repository.InvoiceRepository;
import com.nexacore.inventory.modules.settings.dto.AppliedTax;
import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;
import com.nexacore.inventory.modules.settings.service.SettingsService;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.shared.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final InvoiceRepository invoiceRepository;
    private final ProductRepository productRepository;
    private final StockService stockService;
    private final CustomerRepository customerRepository;
    private final SettingsService settingsService;

    /** Saves the sale and takes its items out of stock, or does neither. */
    @Transactional
    public Invoice createInvoice(CreateInvoiceRequest request) {
        return createInvoice(request, null);
    }

    /** For sales that a POS or website already made. charged is null for all other sales. */
    @Transactional
    public Invoice createInvoice(CreateInvoiceRequest request, ChargedAmounts charged) {
        Map<String, Long> productIds = new HashMap<>();
        // Sorted by product id: see StockService.lock().
        TreeMap<Long, Integer> quantities = new TreeMap<>();
        for (CreateInvoiceRequest.Item item : request.items()) {
            String sku = item.skuNumber().trim();
            Long productId = productRepository.findIdBySku(sku)
                .orElseThrow(() -> new NotFoundException("Product not found with sku: " + sku));
            productIds.put(sku, productId);
            quantities.merge(productId, item.qty(), Integer::sum);
        }

        String invoiceNumber = "INV-%05d".formatted(invoiceRepository.nextInvoiceNumber());
        Map<Long, Product> products = new HashMap<>();
        quantities.forEach((productId, quantity) -> {
            Product product = stockService.changeStock(
                productId, -quantity, StockMovementType.SALE, invoiceNumber, null);
            if (!product.isActive()) {
                throw new ConflictException("%s (%s) is deactivated and cannot be sold"
                    .formatted(product.getName(), product.getSku()));
            }
            products.put(productId, product);
        });

        Invoice invoice = new Invoice();
        applyCustomer(invoice, request);
        invoice.setInvoiceNumber(invoiceNumber);
        invoice.setInvoiceDate(request.invoiceDate() == null ? LocalDate.now() : request.invoiceDate());
        invoice.setStockApplied(true);

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal net = BigDecimal.ZERO;
        for (int i = 0; i < request.items().size(); i++) {
            CreateInvoiceRequest.Item requested = request.items().get(i);
            Product product = products.get(productIds.get(requested.skuNumber().trim()));
            BigDecimal chargedPrice = charged == null ? null : charged.unitPrices().get(i);
            BigDecimal unitPrice = chargedPrice == null
                ? product.getSellingPrice()
                : chargedPrice.setScale(2, RoundingMode.HALF_UP);
            BigDecimal discount = requested.discount() == null
                ? BigDecimal.ZERO
                : requested.discount().setScale(2, RoundingMode.HALF_UP);
            BigDecimal gross = unitPrice.multiply(BigDecimal.valueOf(requested.qty()));
            BigDecimal lineTotal = gross.multiply(HUNDRED.subtract(discount))
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);

            InvoiceItem item = new InvoiceItem();
            item.setProductId(product.getId());
            item.setSkuNumber(product.getSku());
            item.setItemName(product.getName());
            item.setQty(requested.qty());
            item.setUnitPrice(unitPrice);
            item.setCostPrice(product.getCostPrice());
            item.setDiscount(discount);
            item.setLineTotal(lineTotal);
            invoice.addItem(item);

            subtotal = subtotal.add(gross);
            net = net.add(lineTotal);
        }
        invoice.setSubtotal(subtotal);
        if (charged != null && charged.tax() != null) {
            invoice.setTax(charged.tax().setScale(2, RoundingMode.HALF_UP));
            invoice.setTaxLabel(charged.tax().signum() == 0 ? null : "Tax");
        } else {
            AppliedTax tax = settingsService.getAppliedTax(TaxAppliesTo.SALES);
            invoice.setTax(AppliedTax.amount(net, tax.rate()));
            invoice.setTaxLabel(tax.label());
        }
        invoice.setGrandTotal(net.add(invoice.getTax()));
        return invoiceRepository.save(invoice);
    }

    private void applyCustomer(Invoice invoice, CreateInvoiceRequest request) {
        if (request.customerId() != null) {
            Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new NotFoundException("Customer not found with id: " + request.customerId()));
            invoice.setCustomerId(customer.getId());
            invoice.setCustomerName(customer.getName());
        } else if (request.customerName() == null || request.customerName().isBlank()) {
            throw new IllegalArgumentException("Choose a customer or enter a customer name");
        } else {
            invoice.setCustomerName(request.customerName().trim());
        }
    }

    /** Cancels the sale and puts its items back into stock. */
    @Transactional
    public Invoice cancelInvoice(Long id) {
        Invoice invoice = invoiceRepository.findByIdForUpdate(id)
            .orElseThrow(() -> new NotFoundException("Invoice not found with id: " + id));
        if (invoice.getStatus() == InvoiceStatus.CANCELLED) {
            throw new ConflictException("Invoice " + invoice.getInvoiceNumber() + " is already cancelled");
        }

        if (invoice.isStockApplied()) {
            TreeMap<Long, Integer> quantities = new TreeMap<>();
            invoice.getItems().forEach(item -> quantities.merge(item.getProductId(), item.getQty(), Integer::sum));
            quantities.forEach((productId, quantity) -> stockService.changeStock(
                productId, quantity, StockMovementType.SALE_CANCELLED, invoice.getInvoiceNumber(), null));
        }
        invoice.setStatus(InvoiceStatus.CANCELLED);
        invoice.setCancelledAt(LocalDateTime.now());
        invoice.setCancelledBy(CurrentUser.name());
        return invoice;
    }

    public Invoice getInvoice(Long id) {
        return invoiceRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Invoice not found with id: " + id));
    }

    public List<Invoice> getAllInvoicesSortedByTotal() {
        return invoiceRepository.findAll(Sort.by(Sort.Direction.DESC, "grandTotal"));
    }

}
