package com.nexacore.inventory.modules.integrations.application;

import com.nexacore.inventory.modules.customers.repository.CustomerRepository;
import com.nexacore.inventory.modules.integrations.domain.ConflictType;
import com.nexacore.inventory.modules.integrations.domain.OrderStatus;
import com.nexacore.inventory.modules.integrations.domain.WebhookEvent;
import com.nexacore.inventory.modules.integrations.dto.WebhookOrderRequest;
import com.nexacore.inventory.modules.integrations.infrastructure.WebhookEventRepository;
import com.nexacore.inventory.modules.sales.dto.ChargedAmounts;
import com.nexacore.inventory.modules.sales.dto.CreateInvoiceRequest;
import com.nexacore.inventory.modules.sales.model.Invoice;
import com.nexacore.inventory.modules.sales.service.InvoiceService;
import com.nexacore.inventory.modules.settings.service.SettingsService;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Set;

/** The database transactions of ExternalOrderService. Each one locks the order first. */
@Component
@RequiredArgsConstructor
class OrderProcessor {

    private static final int MAX_ATTEMPTS = 6;
    /** Timestamps below this are in seconds. In milliseconds it would be the year 1973. */
    private static final long SECONDS_LIMIT = 100_000_000_000L;
    private static final Set<OrderStatus> OPEN = Set.of(OrderStatus.PENDING, OrderStatus.CONFLICT, OrderStatus.FAILED);

    private final WebhookEventRepository eventRepository;
    private final InvoiceService invoiceService;
    private final CustomerRepository customerRepository;
    private final SettingsService settingsService;
    private final ObjectMapper objectMapper;
    private final EntityManager entityManager;

    /** Makes the invoice and marks the order as done, or changes nothing and throws. */
    @Transactional
    public void createInvoice(Long eventId, boolean acceptTotal, String resolvedBy) {
        WebhookEvent event = lock(eventId);
        if (!OPEN.contains(event.getStatus())) {
            return;
        }
        WebhookOrderRequest order = read(event);
        String currency = settingsService.getSettings().defaultCurrency();
        if (order.currencyCode() != null && !order.currencyCode().isBlank() && !order.currencyCode().trim().equalsIgnoreCase(currency)) {
            throw new OrderConflictException(ConflictType.CANNOT_SELL,
                "The order is in %s but Nexacore uses %s".formatted(order.currencyCode().trim(), currency));
        }
        if ("FAILED".equalsIgnoreCase(order.paymentStatus())) {
            throw new OrderConflictException(ConflictType.CANNOT_SELL, "The payment for this order failed");
        }

        Invoice invoice = invoiceService.createInvoice(
            new CreateInvoiceRequest(findCustomerId(order), customerName(event, order), saleDate(order),
                order.items().stream()
                    .map(item -> new CreateInvoiceRequest.Item(item.sku(), item.quantity(), item.discount()))
                    .toList()),
            new ChargedAmounts(
                order.items().stream().map(WebhookOrderRequest.OrderItem::unitPrice).toList(),
                order.taxBreakdown() == null ? null : order.taxBreakdown().taxAmount()));

        if (!acceptTotal && order.totalAmount() != null && order.totalAmount().subtract(invoice.getGrandTotal()).abs().doubleValue() > 0.01) {
            throw new OrderConflictException(ConflictType.TOTAL_MISMATCH,
                "The order's total is %s but the invoice would be %s".formatted(
                    order.totalAmount().toPlainString(), invoice.getGrandTotal().toPlainString()));
        }

        event.setStatus(OrderStatus.SUCCESS);
        event.setInvoiceId(invoice.getId());
        event.setProcessedAt(LocalDateTime.now());
        event.setConflictType(null);
        event.setErrorMessage(null);
        event.setNextRetryAt(null);
        event.setResolvedBy(resolvedBy);
    }

    @Transactional
    public void markConflict(Long eventId, ConflictType type, String message) {
        WebhookEvent event = lock(eventId);
        if (OPEN.contains(event.getStatus())) {
            event.setStatus(OrderStatus.CONFLICT);
            event.setConflictType(type);
            event.setErrorMessage(message);
            event.setNextRetryAt(null);
        }
    }

    /** Tries again after 1, 2, 4... minutes and then gives up. */
    @Transactional
    public void markFailedAttempt(Long eventId) {
        WebhookEvent event = lock(eventId);
        if (!OPEN.contains(event.getStatus())) {
            return;
        }
        int attempts = event.getRetryCount() + 1;
        boolean retry = attempts < MAX_ATTEMPTS;
        event.setRetryCount(attempts);
        event.setConflictType(null);
        event.setErrorMessage("Something went wrong on the server. See its log for details");
        event.setStatus(retry ? OrderStatus.PENDING : OrderStatus.FAILED);
        event.setNextRetryAt(retry ? LocalDateTime.now().plus(Duration.ofMinutes(1L << (attempts - 1))) : null);
    }

    @Transactional
    public void dismiss(Long eventId, String resolvedBy) {
        WebhookEvent event = lock(eventId);
        requireOpen(event);
        event.setStatus(OrderStatus.DISMISSED);
        event.setNextRetryAt(null);
        event.setProcessedAt(LocalDateTime.now());
        event.setResolvedBy(resolvedBy);
    }

    void requireOpen(WebhookEvent event) {
        if (!OPEN.contains(event.getStatus())) {
            throw new ConflictException("Order " + event.getExternalOrderId() + " is already "
                + (event.getStatus() == OrderStatus.SUCCESS ? "invoiced" : "closed"));
        }
    }

    private WebhookEvent lock(Long eventId) {
        WebhookEvent event = eventRepository.findById(eventId)
            .orElseThrow(() -> new NotFoundException("Order not found with id: " + eventId));
        // The request may have loaded this order before another one finished it. A locking query would
        // return that old copy, and a second invoice would be made.
        entityManager.refresh(event, LockModeType.PESSIMISTIC_WRITE);
        return event;
    }

    private WebhookOrderRequest read(WebhookEvent event) {
        try {
            return objectMapper.readValue(event.getPayload(), WebhookOrderRequest.class);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Stored order " + event.getId() + " cannot be read", exception);
        }
    }

    private Long findCustomerId(WebhookOrderRequest order) {
        String email = order.customerEmail();
        return email == null || email.isBlank()
            ? null
            : customerRepository.findFirstByEmailIgnoreCaseOrderByIdAsc(email.trim()).map(customer -> customer.getId()).orElse(null);
    }

    private String customerName(WebhookEvent event, WebhookOrderRequest order) {
        return order.customerName() == null || order.customerName().isBlank()
            ? event.getSource() + " customer"
            : order.customerName();
    }

    private LocalDate saleDate(WebhookOrderRequest order) {
        LocalDate today = LocalDate.now();
        if (order.timestamp() == null || order.timestamp() <= 0) {
            return today;
        }
        Instant instant = order.timestamp() < SECONDS_LIMIT
            ? Instant.ofEpochSecond(order.timestamp())
            : Instant.ofEpochMilli(order.timestamp());
        // A sender with a wrong clock must not create invoices in the future.
        return instant.isAfter(Instant.now()) ? today : instant.atZone(ZoneId.systemDefault()).toLocalDate();
    }
}
