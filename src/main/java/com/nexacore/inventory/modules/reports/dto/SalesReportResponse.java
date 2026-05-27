package com.nexacore.inventory.modules.reports.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Sales are after discounts and before tax. Sales made before costs were recorded have no
 * known profit: they are left out of cost and profit and counted in salesWithoutCost.
 */
public record SalesReportResponse(
    LocalDate from,
    LocalDate to,
    Totals totals,
    List<Day> days,
    List<ProductSales> products
) {
    public record Totals(long invoices, BigDecimal sales, BigDecimal tax, BigDecimal grandTotal,
                         BigDecimal cost, BigDecimal profit, BigDecimal salesWithoutCost) {
    }

    public record Day(LocalDate date, long invoices, BigDecimal sales, BigDecimal tax,
                      BigDecimal grandTotal, BigDecimal profit) {
    }

    public record ProductSales(String sku, String name, long quantity, BigDecimal sales,
                               BigDecimal cost, BigDecimal profit) {
    }
}
