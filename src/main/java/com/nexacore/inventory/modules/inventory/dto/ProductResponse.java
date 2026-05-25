package com.nexacore.inventory.modules.inventory.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductResponse(
        Long id,
        String sku,
        String name,
        String category,
        BigDecimal costPrice,
        BigDecimal sellingPrice,
        Integer reorderLevel,
        Integer stockOnHand,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
