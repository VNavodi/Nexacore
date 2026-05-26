package com.nexacore.inventory.modules.inventory.dto;

import com.nexacore.inventory.modules.inventory.model.Product;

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
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
            product.getId(),
            product.getSku(),
            product.getName(),
            product.getCategory(),
            product.getCostPrice(),
            product.getSellingPrice(),
            product.getReorderLevel(),
            product.getStockOnHand(),
            product.isActive(),
            product.getCreatedAt(),
            product.getUpdatedAt()
        );
    }
}
