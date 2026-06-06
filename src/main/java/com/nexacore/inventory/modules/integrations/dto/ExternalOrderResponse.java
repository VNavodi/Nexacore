package com.nexacore.inventory.modules.integrations.dto;

import com.nexacore.inventory.modules.integrations.domain.ConflictType;
import com.nexacore.inventory.modules.integrations.domain.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ExternalOrderResponse(
    Long id,
    String source,
    String orderId,
    OrderStatus status,
    ConflictType conflictType,
    String message,
    Long invoiceId,
    String invoiceNumber,
    String customerName,
    BigDecimal totalAmount,
    List<Item> items,
    LocalDateTime receivedAt,
    LocalDateTime processedAt,
    String resolvedBy
) {
    public record Item(String sku, Integer quantity) {
    }
}
