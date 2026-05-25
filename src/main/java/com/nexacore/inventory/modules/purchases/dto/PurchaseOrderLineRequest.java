package com.nexacore.inventory.modules.purchases.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseOrderLineRequest(
    String itemName,
    Integer orderedQty,
    BigDecimal unitCost,
    LocalDate expectedDate
) {
}
