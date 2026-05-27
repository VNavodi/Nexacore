package com.nexacore.inventory.modules.purchases.application;

import com.nexacore.inventory.modules.inventory.model.Product;
import com.nexacore.inventory.modules.inventory.model.StockMovementType;
import com.nexacore.inventory.modules.inventory.repository.ProductRepository;
import com.nexacore.inventory.modules.inventory.service.StockService;
import com.nexacore.inventory.modules.purchases.domain.PurchaseOrder;
import com.nexacore.inventory.modules.purchases.domain.PurchaseOrderLine;
import com.nexacore.inventory.modules.purchases.domain.PurchaseOrderStatus;
import com.nexacore.inventory.modules.purchases.dto.PurchaseOrderCreateRequest;
import com.nexacore.inventory.modules.purchases.dto.PurchaseOrderLineRequest;
import com.nexacore.inventory.modules.purchases.dto.PurchaseOrderLineResponse;
import com.nexacore.inventory.modules.purchases.dto.PurchaseOrderResponse;
import com.nexacore.inventory.modules.purchases.dto.ReceiveGoodsRequest;
import com.nexacore.inventory.modules.purchases.infrastructure.PurchaseOrderRepository;
import com.nexacore.inventory.modules.settings.dto.AppliedTax;
import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;
import com.nexacore.inventory.modules.settings.service.SettingsService;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.vendors.model.Vendor;
import com.nexacore.inventory.modules.vendors.repository.VendorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final VendorRepository vendorRepository;
    private final ProductRepository productRepository;
    private final StockService stockService;
    private final SettingsService settingsService;

    public PurchaseOrderService(PurchaseOrderRepository purchaseOrderRepository, VendorRepository vendorRepository,
                                ProductRepository productRepository, StockService stockService,
                                SettingsService settingsService) {
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.vendorRepository = vendorRepository;
        this.productRepository = productRepository;
        this.stockService = stockService;
        this.settingsService = settingsService;
    }

    @Transactional(readOnly = true)
    public List<PurchaseOrderResponse> getAllPurchaseOrders() {
        return purchaseOrderRepository.findAll().stream()
            .sorted(Comparator.comparing(PurchaseOrder::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public PurchaseOrderResponse getPurchaseOrder(Long id) {
        return purchaseOrderRepository.findById(id).map(this::toResponse)
            .orElseThrow(() -> new NotFoundException("Purchase order not found: " + id));
    }

    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(PurchaseOrderCreateRequest request) {
        PurchaseOrder purchaseOrder = PurchaseOrder.builder().status(parseStatus(request.status())).build();
        applyTaxRules(purchaseOrder);
        applyDetails(purchaseOrder, request);
        for (PurchaseOrderLineRequest lineRequest : request.items()) {
            purchaseOrder.getItems().add(applyLine(newLine(purchaseOrder), lineRequest));
        }
        applyTotals(purchaseOrder);

        PurchaseOrder saved = purchaseOrderRepository.save(purchaseOrder);
        saved.setPoNumber("PO-" + String.format("%05d", saved.getId()));
        return toResponse(saved);
    }

    /** Lines that already received goods must stay, with the same item and enough ordered. */
    @Transactional
    public PurchaseOrderResponse updatePurchaseOrder(Long id, PurchaseOrderCreateRequest request) {
        PurchaseOrder order = lockOrder(id);
        PurchaseOrderStatus requestedStatus = parseStatus(request.status());
        boolean received = hasReceivedGoods(order);
        if (received && !request.vendorId().equals(order.getVendorId())) {
            throw new ConflictException("The vendor cannot be changed after goods were received");
        }
        if (order.getStatus() == PurchaseOrderStatus.DRAFT) {
            applyTaxRules(order);
        }
        applyDetails(order, request);

        Map<Long, PurchaseOrderLine> oldLines = new HashMap<>();
        order.getItems().forEach(line -> oldLines.put(line.getId(), line));
        List<PurchaseOrderLine> lines = new ArrayList<>();
        for (PurchaseOrderLineRequest lineRequest : request.items()) {
            PurchaseOrderLine line = lineRequest.id() == null ? newLine(order) : oldLines.remove(lineRequest.id());
            if (line == null) {
                throw new IllegalArgumentException("Line " + lineRequest.id() + " is not part of this order");
            }
            if (line.getReceivedQty() > 0 && !lineRequest.productId().equals(line.getProductId())) {
                throw new ConflictException("The item of a line cannot be changed after goods were received");
            }
            if (lineRequest.orderedQty() < line.getReceivedQty()) {
                throw new ConflictException("%s: %d already received, so at least that many must be ordered"
                    .formatted(line.getItemName(), line.getReceivedQty()));
            }
            lines.add(applyLine(line, lineRequest));
        }
        if (oldLines.values().stream().anyMatch(line -> line.getReceivedQty() > 0)) {
            throw new ConflictException("A line that already received goods cannot be removed");
        }
        order.getItems().removeIf(line -> oldLines.containsKey(line.getId()));
        lines.stream().filter(line -> line.getId() == null).forEach(order.getItems()::add);

        order.setStatus(received ? statusFromReceived(order) : requestedStatus);
        applyTotals(order);
        return toResponse(purchaseOrderRepository.saveAndFlush(order));
    }

    /** Records delivered goods and adds them to stock. */
    @Transactional
    public PurchaseOrderResponse receiveGoods(Long id, ReceiveGoodsRequest request) {
        PurchaseOrder order = lockOrder(id);
        if (order.getStatus() == PurchaseOrderStatus.DRAFT) {
            throw new ConflictException("This order is still a draft. Place the order before receiving goods");
        }
        if (order.getStatus() == PurchaseOrderStatus.COMPLETED) {
            throw new ConflictException("This order is already completed");
        }

        Map<Long, PurchaseOrderLine> lines = new HashMap<>();
        order.getItems().forEach(line -> lines.put(line.getId(), line));
        // Sorted by product id: see StockService.lock().
        TreeMap<Long, Integer> quantities = new TreeMap<>();
        for (ReceiveGoodsRequest.Item item : request.items()) {
            PurchaseOrderLine line = lines.get(item.lineId());
            if (line == null) {
                throw new IllegalArgumentException("Line " + item.lineId() + " is not part of this order");
            }
            if (line.getProductId() == null) {
                throw new ConflictException(line.getItemName() + " is not linked to an item. Edit the order and choose the item first");
            }
            int remaining = line.getOrderedQty() - line.getReceivedQty();
            if (item.quantity() > remaining) {
                throw new ConflictException("%s: only %d left to receive".formatted(line.getItemName(), remaining));
            }
            line.setReceivedQty(line.getReceivedQty() + item.quantity());
            quantities.merge(line.getProductId(), item.quantity(), Integer::sum);
        }
        quantities.forEach((productId, quantity) -> stockService.changeStock(
            productId, quantity, StockMovementType.PURCHASE, order.getPoNumber(), null));

        order.setStatus(statusFromReceived(order));
        return toResponse(order);
    }

    @Transactional
    public void deletePurchaseOrder(Long id) {
        PurchaseOrder order = lockOrder(id);
        if (hasReceivedGoods(order)) {
            throw new ConflictException("An order that already received goods cannot be deleted");
        }
        purchaseOrderRepository.delete(order);
    }

    private PurchaseOrder lockOrder(Long id) {
        return purchaseOrderRepository.findByIdForUpdate(id)
            .orElseThrow(() -> new NotFoundException("Purchase order not found: " + id));
    }

    private boolean hasReceivedGoods(PurchaseOrder order) {
        return order.getItems().stream().anyMatch(line -> line.getReceivedQty() > 0);
    }

    private PurchaseOrderStatus statusFromReceived(PurchaseOrder order) {
        return order.getItems().stream().allMatch(line -> line.getReceivedQty() >= line.getOrderedQty())
            ? PurchaseOrderStatus.COMPLETED
            : PurchaseOrderStatus.PARTIAL;
    }

    private void applyDetails(PurchaseOrder order, PurchaseOrderCreateRequest request) {
        Vendor vendor = vendorRepository.findById(request.vendorId())
            .orElseThrow(() -> new NotFoundException("Vendor not found with id: " + request.vendorId()));
        order.setVendorId(vendor.getId());
        order.setSupplier(vendor.getCompanyName());
        order.setOrderDate(request.orderDate() == null ? LocalDate.now() : request.orderDate());
        order.setExpectedDeliveryDate(request.expectedDeliveryDate());
        order.setDeliveryAddress(safeTrim(request.deliveryAddress()));
        order.setPaymentTerms(safeTrim(request.paymentTerms()));
        order.setInternalNotes(safeTrim(request.internalNotes()));
        order.setSupplierInstructions(safeTrim(request.supplierInstructions()));
        order.setTermsAndConditions(safeTrim(request.termsAndConditions()));
    }

    private PurchaseOrderLine newLine(PurchaseOrder order) {
        return PurchaseOrderLine.builder().purchaseOrder(order).receivedQty(0).build();
    }

    private PurchaseOrderLine applyLine(PurchaseOrderLine line, PurchaseOrderLineRequest request) {
        if (!request.productId().equals(line.getProductId())) {
            Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> new NotFoundException("Product not found with id: " + request.productId()));
            if (!product.isActive()) {
                throw new ConflictException(product.getName() + " is deactivated and cannot be ordered");
            }
            line.setProductId(product.getId());
            line.setItemName(product.getName());
        }
        line.setOrderedQty(request.orderedQty());
        line.setUnitCost(request.unitCost().setScale(2, RoundingMode.HALF_UP));
        line.setExpectedDate(request.expectedDate());
        return line;
    }

    private PurchaseOrderStatus parseStatus(String rawStatus) {
        return switch (safeTrim(rawStatus).toUpperCase(Locale.ROOT)) {
            case "DRAFT" -> PurchaseOrderStatus.DRAFT;
            case "", "ORDERED" -> PurchaseOrderStatus.ORDERED;
            default -> throw new IllegalArgumentException("Status must be draft or ordered");
        };
    }

    private PurchaseOrderResponse toResponse(PurchaseOrder purchaseOrder) {
        List<PurchaseOrderLineResponse> itemResponses = purchaseOrder.getItems().stream()
            .map(line -> new PurchaseOrderLineResponse(
                line.getId(),
                line.getProductId(),
                line.getItemName(),
                line.getOrderedQty(),
                line.getUnitCost(),
                line.getExpectedDate(),
                line.getReceivedQty(),
                lineTotal(line)
            ))
            .toList();

        int totalItems = itemResponses.stream()
            .mapToInt(PurchaseOrderLineResponse::orderedQty)
            .sum();

        return new PurchaseOrderResponse(
            purchaseOrder.getId(),
            purchaseOrder.getPoNumber(),
            purchaseOrder.getVendorId(),
            purchaseOrder.getSupplier(),
            purchaseOrder.getOrderDate(),
            purchaseOrder.getExpectedDeliveryDate(),
            purchaseOrder.getDeliveryAddress(),
            purchaseOrder.getPaymentTerms(),
            purchaseOrder.getInternalNotes(),
            purchaseOrder.getSupplierInstructions(),
            purchaseOrder.getTermsAndConditions(),
            purchaseOrder.getStatus().name().toLowerCase(Locale.ROOT),
            totalItems,
            purchaseOrder.getSubtotal(),
            purchaseOrder.getTax(),
            purchaseOrder.getTaxRate(),
            purchaseOrder.getTaxLabel(),
            purchaseOrder.getGrandTotal(),
            purchaseOrder.getCreatedAt(),
            purchaseOrder.getUpdatedAt(),
            itemResponses
        );
    }

    private void applyTaxRules(PurchaseOrder purchaseOrder) {
        AppliedTax tax = settingsService.getAppliedTax(TaxAppliesTo.PURCHASES);
        purchaseOrder.setTaxRate(tax.rate());
        purchaseOrder.setTaxLabel(tax.label());
    }

    private void applyTotals(PurchaseOrder purchaseOrder) {
        BigDecimal subtotal = purchaseOrder.getItems().stream()
            .map(this::lineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tax = AppliedTax.amount(subtotal, purchaseOrder.getTaxRate());
        purchaseOrder.setSubtotal(subtotal);
        purchaseOrder.setTax(tax);
        purchaseOrder.setGrandTotal(subtotal.add(tax));
    }

    private BigDecimal lineTotal(PurchaseOrderLine line) {
        return line.getUnitCost().multiply(BigDecimal.valueOf(line.getOrderedQty()));
    }

    private String safeTrim(String value) {
        return value == null ? "" : value.trim();
    }
}
