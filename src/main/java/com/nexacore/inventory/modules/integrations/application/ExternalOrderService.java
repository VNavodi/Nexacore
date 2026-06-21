package com.nexacore.inventory.modules.integrations.application;

import com.nexacore.inventory.modules.integrations.domain.ConflictType;
import com.nexacore.inventory.modules.integrations.domain.OrderStatus;
import com.nexacore.inventory.modules.integrations.domain.WebhookEvent;
import com.nexacore.inventory.modules.integrations.dto.ExternalOrderResponse;
import com.nexacore.inventory.modules.integrations.dto.IntegrationStatusResponse;
import com.nexacore.inventory.modules.integrations.dto.WebhookOrderRequest;
import com.nexacore.inventory.modules.integrations.dto.WebhookResponse;
import com.nexacore.inventory.modules.integrations.infrastructure.WebhookEventRepository;
import com.nexacore.inventory.modules.sales.model.Invoice;
import com.nexacore.inventory.modules.sales.repository.InvoiceRepository;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.shared.security.CurrentUser;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Turns orders from the POS or website into invoices. An order is stored first and processed in a
 * second transaction, so that it is not lost when processing fails.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ExternalOrderService {

    private final WebhookEventRepository eventRepository;
    private final InvoiceRepository invoiceRepository;
    private final OrderProcessor processor;
    private final HmacVerificationService hmacVerificationService;
    private final ObjectMapper objectMapper;
    private final Validator validator;
    private final JdbcClient jdbc;

    /** The body must already be verified. Sending the same order again returns the first result. */
    public WebhookResponse receive(byte[] body, String idempotencyKey) {
        String payload = new String(body, StandardCharsets.UTF_8);
        WebhookOrderRequest order = parse(payload);
        // Taken from the signed body: a header could be changed to make a copied order look new.
        String source = order.source() == null || order.source().isBlank()
            ? "POS"
            : order.source().trim().toUpperCase(Locale.ROOT);
        String orderId = order.orderId().trim();
        String key = idempotencyKey == null || idempotencyKey.isBlank() ? source + ":" + orderId : idempotencyKey.trim();
        if (key.length() > 255) {
            throw new IllegalArgumentException("Idempotency-Key is too long");
        }

        Optional<WebhookEvent> existing = findExisting(source, orderId, key);
        boolean duplicate = existing.isPresent();
        WebhookEvent event;
        if (duplicate) {
            event = existing.get();
        } else {
            try {
                event = eventRepository.saveAndFlush(WebhookEvent.builder()
                    .idempotencyKey(key)
                    .payload(payload)
                    .source(source)
                    .externalOrderId(orderId)
                    .status(OrderStatus.PENDING)
                    .retryCount(0)
                    .createdAt(LocalDateTime.now())
                    // In case the server stops before the order is processed below.
                    .nextRetryAt(LocalDateTime.now().plusMinutes(1))
                    .build());
            } catch (DataIntegrityViolationException exception) {
                // The same order arrived twice at the same moment.
                event = findExisting(source, orderId, key).orElseThrow(() -> exception);
                duplicate = true;
            }
        }

        if (event.getStatus() == OrderStatus.PENDING) {
            process(event.getId(), false, null);
            event = find(event.getId());
        }
        return toWebhookResponse(event, duplicate);
    }

    public List<ExternalOrderResponse> getOrders() {
        // Open orders first, however old they are.
        List<Long> ids = jdbc.sql("""
            SELECT id FROM webhook_events
            ORDER BY CASE WHEN status IN ('CONFLICT', 'FAILED', 'PENDING') THEN 0 ELSE 1 END, id DESC LIMIT 200
            """).query(Long.class).list();
        Map<Long, WebhookEvent> events = eventRepository.findAllById(ids).stream()
            .collect(Collectors.toMap(WebhookEvent::getId, Function.identity()));
        Map<Long, String> invoiceNumbers = invoiceRepository.findAllById(events.values().stream()
                .map(WebhookEvent::getInvoiceId).filter(id -> id != null).toList()).stream()
            .collect(Collectors.toMap(Invoice::getId, Invoice::getInvoiceNumber));
        return ids.stream().map(events::get)
            .map(event -> toResponse(event, invoiceNumbers.get(event.getInvoiceId())))
            .toList();
    }

    public IntegrationStatusResponse getStatus() {
        return jdbc.sql("""
            SELECT CAST(:enabled AS boolean) AS enabled,
                   COUNT(*) FILTER (WHERE status IN ('CONFLICT', 'FAILED')) AS needs_attention,
                   COUNT(*) FILTER (WHERE status = 'PENDING') AS pending,
                   COUNT(*) FILTER (WHERE created_at >= :today) AS received_today,
                   MAX(created_at) AS last_received_at
            FROM webhook_events
            """)
            .param("enabled", hmacVerificationService.isEnabled())
            .param("today", LocalDate.now().atStartOfDay())
            .query(IntegrationStatusResponse.class).single();
    }

    public ExternalOrderResponse retry(Long id, boolean acceptTotal) {
        processor.requireOpen(find(id));
        process(id, acceptTotal, CurrentUser.name());
        return toResponse(find(id));
    }

    public ExternalOrderResponse dismiss(Long id) {
        processor.dismiss(id, CurrentUser.name());
        return toResponse(find(id));
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    public void retryPending() {
        eventRepository.findDue(OrderStatus.PENDING, LocalDateTime.now()).forEach(id -> process(id, false, null));
    }

    private void process(Long id, boolean acceptTotal, String resolvedBy) {
        try {
            processor.createInvoice(id, acceptTotal, resolvedBy);
        } catch (OrderConflictException exception) {
            processor.markConflict(id, exception.getType(), exception.getMessage());
        } catch (NotFoundException | ConflictException exception) {
            processor.markConflict(id, ConflictType.CANNOT_SELL, exception.getMessage());
        } catch (RuntimeException exception) {
            log.error("Processing external order {} failed", id, exception);
            processor.markFailedAttempt(id);
        }
    }

    private WebhookOrderRequest parse(String payload) {
        WebhookOrderRequest order;
        try {
            order = objectMapper.readValue(payload, WebhookOrderRequest.class);
        } catch (IOException exception) {
            throw new IllegalArgumentException("The order is not valid JSON or has a value of the wrong type");
        }
        if (order == null) {
            throw new IllegalArgumentException("The order is empty");
        }
        String problems = validator.validate(order).stream()
            .map(violation -> violation.getPropertyPath() + ": " + violation.getMessage())
            .sorted()
            .collect(Collectors.joining("; "));
        if (!problems.isEmpty()) {
            throw new IllegalArgumentException(problems);
        }
        return order;
    }

    private Optional<WebhookEvent> findExisting(String source, String orderId, String key) {
        Optional<WebhookEvent> sameOrder =
            eventRepository.findBySourceAndExternalOrderIdAndStatusNot(source, orderId, OrderStatus.LEGACY);
        if (sameOrder.isPresent()) {
            return sameOrder;
        }
        Optional<WebhookEvent> sameKey = eventRepository.findByIdempotencyKey(key);
        // Can be the same order after all, when it was stored between the two queries.
        if (sameKey.isPresent() && !(sameKey.get().getSource().equals(source) && orderId.equals(sameKey.get().getExternalOrderId()))) {
            throw new ConflictException("This Idempotency-Key was already used for another order");
        }
        return sameKey;
    }

    private WebhookEvent find(Long id) {
        return eventRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("Order not found with id: " + id));
    }

    private String invoiceNumber(WebhookEvent event) {
        return event.getInvoiceId() == null
            ? null
            : invoiceRepository.findById(event.getInvoiceId()).map(Invoice::getInvoiceNumber).orElse(null);
    }

    private WebhookResponse toWebhookResponse(WebhookEvent event, boolean duplicate) {
        String message = switch (event.getStatus()) {
            case SUCCESS -> "The invoice was made";
            case DISMISSED -> "The order was dismissed in Nexacore";
            case CONFLICT -> event.getErrorMessage();
            default -> "The order was received and will be processed later";
        };
        return new WebhookResponse(event.getId(), event.getStatus(), duplicate, invoiceNumber(event), message);
    }

    private ExternalOrderResponse toResponse(WebhookEvent event) {
        return toResponse(event, invoiceNumber(event));
    }

    private ExternalOrderResponse toResponse(WebhookEvent event, String invoiceNumber) {
        WebhookOrderRequest order = null;
        try {
            order = objectMapper.readValue(event.getPayload(), WebhookOrderRequest.class);
        } catch (IOException exception) {
            log.debug("Order {} cannot be read", event.getId());
        }
        return new ExternalOrderResponse(
            event.getId(),
            event.getSource(),
            event.getExternalOrderId(),
            event.getStatus(),
            event.getConflictType(),
            event.getErrorMessage(),
            event.getInvoiceId(),
            invoiceNumber,
            order == null ? null : order.customerName(),
            order == null ? null : order.totalAmount(),
            order == null || order.items() == null ? List.of() : order.items().stream()
                .map(item -> new ExternalOrderResponse.Item(item.sku(), item.quantity()))
                .toList(),
            event.getCreatedAt(),
            event.getProcessedAt(),
            event.getResolvedBy()
        );
    }
}
