package com.nexacore.inventory.modules.integrations.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/** An order as the POS or website sends it. The sale already took place there. */
public record WebhookOrderRequest(
    /** Unique within the source. A second order with the same id is a duplicate. */
    @NotBlank(message = "is required") @Size(max = 255) String orderId,
    /** For example POS or WEBSITE. */
    @Size(max = 50) String source,
    @Size(max = 255) String customerName,
    @Size(max = 255) String customerEmail,
    @NotEmpty(message = "must have at least one item") @Size(max = 500) @Valid List<@NotNull OrderItem> items,
    @Valid TaxBreakdown taxBreakdown,
    /** An order with FAILED is not sold. */
    String paymentStatus,
    /** What the customer paid. Compared with the invoice when present. */
    @PositiveOrZero BigDecimal totalAmount,
    String currencyCode,
    /** Time of the sale, in milliseconds or seconds since 1970. */
    Long timestamp
) {
    public record OrderItem(
        @NotBlank(message = "is required") String sku,
        @NotNull(message = "is required") @Positive @Max(1_000_000) Integer quantity,
        /** The price charged. Without it, the item's selling price is used. */
        @PositiveOrZero @Digits(integer = 9, fraction = 4) BigDecimal unitPrice,
        /** Percentage. */
        @PositiveOrZero @DecimalMax("100") BigDecimal discount
    ) {
    }

    public record TaxBreakdown(
        /** The tax charged. Without it, the tax rules are used. */
        @PositiveOrZero @Digits(integer = 12, fraction = 4) BigDecimal taxAmount
    ) {
    }
}
