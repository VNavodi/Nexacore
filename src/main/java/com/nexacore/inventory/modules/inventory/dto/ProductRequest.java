package com.nexacore.inventory.modules.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank
        String sku,

        @NotBlank
        String name,

        String category,

        @NotNull
        @Positive
        BigDecimal costPrice,

        @NotNull
        @Positive
        BigDecimal sellingPrice,

        /** Only used when the product is created. */
        @PositiveOrZero
        Integer openingStock,

        @PositiveOrZero
        Integer reorderLevel
) {
}
