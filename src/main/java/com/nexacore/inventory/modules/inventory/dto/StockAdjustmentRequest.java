package com.nexacore.inventory.modules.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record StockAdjustmentRequest(
    @NotBlank(message = "is required") String sku,
    @NotNull(message = "is required") Integer quantity,
    @NotBlank(message = "is required") String operation,
    @NotBlank(message = "is required") String reason,
    String notes
) {
}
