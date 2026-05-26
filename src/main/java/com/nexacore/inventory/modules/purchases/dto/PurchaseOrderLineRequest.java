package com.nexacore.inventory.modules.purchases.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseOrderLineRequest(
    /** The line being edited, or null for a new line. */
    Long id,
    @NotNull(message = "is required") Long productId,
    @NotNull(message = "is required") @Positive @Max(1_000_000) Integer orderedQty,
    @NotNull(message = "is required") @PositiveOrZero BigDecimal unitCost,
    LocalDate expectedDate
) {
}
