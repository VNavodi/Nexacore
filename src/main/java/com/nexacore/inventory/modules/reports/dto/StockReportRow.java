package com.nexacore.inventory.modules.reports.dto;

import java.math.BigDecimal;

public record StockReportRow(
    String sku,
    String name,
    String category,
    int stockOnHand,
    int reorderLevel,
    boolean lowStock,
    BigDecimal costPrice,
    BigDecimal sellingPrice,
    BigDecimal costValue,
    BigDecimal salesValue
) {
}
