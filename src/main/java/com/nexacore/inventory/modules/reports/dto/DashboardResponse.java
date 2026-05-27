package com.nexacore.inventory.modules.reports.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record DashboardResponse(
    Totals totals,
    List<DailySales> dailySales,
    List<TopProduct> topProducts,
    List<RecentInvoice> recentInvoices
) {
    public record Totals(
        long todayInvoices,
        BigDecimal todaySales,
        long monthInvoices,
        BigDecimal monthSales,
        long products,
        long stockUnits,
        BigDecimal stockValue,
        long lowStockProducts,
        long openPurchaseOrders,
        BigDecimal openPurchaseValue
    ) {
    }

    public record DailySales(LocalDate date, long invoices, BigDecimal total) {
    }

    public record TopProduct(String sku, String name, long quantity, BigDecimal sales) {
    }

    public record RecentInvoice(Long id, String invoiceNumber, String customerName, LocalDate invoiceDate,
                                String status, BigDecimal grandTotal) {
    }
}
