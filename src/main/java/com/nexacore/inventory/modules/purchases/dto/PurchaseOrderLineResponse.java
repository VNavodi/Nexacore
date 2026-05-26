package com.nexacore.inventory.modules.purchases.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseOrderLineResponse(
    Long id,
    Long productId,
    String itemName,
    Integer orderedQty,
    BigDecimal unitCost,
    LocalDate expectedDate,
    Integer receivedQty,
    BigDecimal lineTotal
) {
}
