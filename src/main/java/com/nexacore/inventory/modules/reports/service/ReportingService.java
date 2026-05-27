package com.nexacore.inventory.modules.reports.service;

import com.nexacore.inventory.modules.reports.dto.DashboardResponse;
import com.nexacore.inventory.modules.reports.dto.SalesReportResponse;
import com.nexacore.inventory.modules.reports.dto.SearchResult;
import com.nexacore.inventory.modules.reports.dto.StockReportRow;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Read-only figures. REPEATABLE_READ makes the queries of one report see the same data. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class ReportingService {

    private static final int DASHBOARD_DAYS = 30;
    private static final int MAX_REPORT_YEARS = 5;

    /** Kept the same as ProductRepository.findLowStock(). */
    private static final String REORDER_LEVEL =
        "COALESCE(p.reorder_level, (SELECT low_stock_threshold FROM application_settings ORDER BY id LIMIT 1), 0)";

    private final JdbcClient jdbc;

    public DashboardResponse getDashboard() {
        LocalDate today = LocalDate.now();

        DashboardResponse.Totals totals = jdbc.sql("""
            SELECT
                (SELECT COUNT(*) FROM invoices WHERE status = 'CONFIRMED' AND invoice_date = :today) AS today_invoices,
                (SELECT COALESCE(SUM(grand_total), 0) FROM invoices WHERE status = 'CONFIRMED' AND invoice_date = :today) AS today_sales,
                (SELECT COUNT(*) FROM invoices WHERE status = 'CONFIRMED' AND invoice_date BETWEEN :monthStart AND :today) AS month_invoices,
                (SELECT COALESCE(SUM(grand_total), 0) FROM invoices WHERE status = 'CONFIRMED' AND invoice_date BETWEEN :monthStart AND :today) AS month_sales,
                (SELECT COUNT(*) FROM products WHERE active) AS products,
                (SELECT COALESCE(SUM(stock_on_hand), 0) FROM products) AS stock_units,
                (SELECT COALESCE(SUM(stock_on_hand * cost_price), 0) FROM products) AS stock_value,
                (SELECT COUNT(*) FROM products p WHERE active AND stock_on_hand <= %s) AS low_stock_products,
                (SELECT COUNT(*) FROM purchase_orders WHERE status IN ('ORDERED', 'PARTIAL')) AS open_purchase_orders,
                (SELECT COALESCE(SUM(grand_total), 0) FROM purchase_orders WHERE status IN ('ORDERED', 'PARTIAL')) AS open_purchase_value
            """.formatted(REORDER_LEVEL))
            .param("today", today)
            .param("monthStart", today.withDayOfMonth(1))
            .query(DashboardResponse.Totals.class).single();

        LocalDate from = today.minusDays(DASHBOARD_DAYS - 1);

        List<DashboardResponse.DailySales> dailySales = jdbc.sql("""
            SELECT d::date AS date, COUNT(i.id) AS invoices, COALESCE(SUM(i.grand_total), 0) AS total
            FROM generate_series(CAST(:from AS date), CAST(:to AS date), INTERVAL '1 day') d
            LEFT JOIN invoices i ON i.invoice_date = d::date AND i.status = 'CONFIRMED'
            GROUP BY 1 ORDER BY 1
            """)
            .param("from", from).param("to", today)
            .query(DashboardResponse.DailySales.class).list();

        List<DashboardResponse.TopProduct> topProducts = jdbc.sql("""
            SELECT MAX(l.sku_number) AS sku, MAX(l.item_name) AS name, SUM(l.qty) AS quantity, SUM(l.line_total) AS sales
            FROM invoice_items l JOIN invoices i ON i.id = l.invoice_id
            WHERE i.status = 'CONFIRMED' AND i.invoice_date BETWEEN :from AND :to
            GROUP BY COALESCE(CAST(l.product_id AS text), l.item_name)
            ORDER BY quantity DESC, sales DESC LIMIT 5
            """)
            .param("from", from).param("to", today)
            .query(DashboardResponse.TopProduct.class).list();

        List<DashboardResponse.RecentInvoice> recentInvoices = jdbc.sql("""
            SELECT id, invoice_number, customer_name, invoice_date, status, grand_total
            FROM invoices ORDER BY id DESC LIMIT 8
            """)
            .query(DashboardResponse.RecentInvoice.class).list();

        return new DashboardResponse(totals, dailySales, topProducts, recentInvoices);
    }

    public SalesReportResponse getSalesReport(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new IllegalArgumentException("The start date must not be after the end date");
        }
        if (from.plusYears(MAX_REPORT_YEARS).isBefore(to)) {
            throw new IllegalArgumentException("A report can cover at most " + MAX_REPORT_YEARS + " years");
        }

        SalesReportResponse.Totals totals = jdbc.sql("""
            SELECT i.invoices, l.sales, i.tax, i.grand_total, l.cost, l.profit, l.sales_without_cost
            FROM (SELECT COUNT(*) AS invoices, COALESCE(SUM(tax), 0) AS tax, COALESCE(SUM(grand_total), 0) AS grand_total
                  FROM invoices WHERE status = 'CONFIRMED' AND invoice_date BETWEEN :from AND :to) i
            CROSS JOIN (
                SELECT COALESCE(SUM(l.line_total), 0) AS sales,
                       COALESCE(SUM(l.cost_price * l.qty), 0) AS cost,
                       COALESCE(SUM(l.line_total - l.cost_price * l.qty), 0) AS profit,
                       COALESCE(SUM(l.line_total) FILTER (WHERE l.cost_price IS NULL), 0) AS sales_without_cost
                FROM invoice_items l JOIN invoices i ON i.id = l.invoice_id
                WHERE i.status = 'CONFIRMED' AND i.invoice_date BETWEEN :from AND :to) l
            """)
            .param("from", from).param("to", to)
            .query(SalesReportResponse.Totals.class).single();

        // Only days with sales.
        List<SalesReportResponse.Day> days = jdbc.sql("""
            SELECT i.invoice_date AS date, COUNT(*) AS invoices, COALESCE(SUM(l.sales), 0) AS sales, SUM(i.tax) AS tax,
                   SUM(i.grand_total) AS grand_total, COALESCE(SUM(l.profit), 0) AS profit
            FROM invoices i
            LEFT JOIN (SELECT invoice_id, SUM(line_total) AS sales, SUM(line_total - cost_price * qty) AS profit
                       FROM invoice_items GROUP BY invoice_id) l ON l.invoice_id = i.id
            WHERE i.status = 'CONFIRMED' AND i.invoice_date BETWEEN :from AND :to
            GROUP BY i.invoice_date ORDER BY i.invoice_date
            """)
            .param("from", from).param("to", to)
            .query(SalesReportResponse.Day.class).list();

        List<SalesReportResponse.ProductSales> products = jdbc.sql("""
            SELECT MAX(l.sku_number) AS sku, MAX(l.item_name) AS name, SUM(l.qty) AS quantity, SUM(l.line_total) AS sales,
                   SUM(l.cost_price * l.qty) AS cost, SUM(l.line_total - l.cost_price * l.qty) AS profit
            FROM invoice_items l JOIN invoices i ON i.id = l.invoice_id
            WHERE i.status = 'CONFIRMED' AND i.invoice_date BETWEEN :from AND :to
            GROUP BY COALESCE(CAST(l.product_id AS text), l.item_name)
            ORDER BY sales DESC
            """)
            .param("from", from).param("to", to)
            .query(SalesReportResponse.ProductSales.class).list();

        return new SalesReportResponse(from, to, totals, days, products);
    }

    /** Active products, and deactivated ones that still have stock. */
    public List<StockReportRow> getStockReport() {
        return jdbc.sql("""
            SELECT sku, name, category, stock_on_hand, reorder_level, active AND stock_on_hand <= reorder_level AS low_stock,
                   cost_price, selling_price, stock_on_hand * cost_price AS cost_value, stock_on_hand * selling_price AS sales_value
            FROM (SELECT p.sku, p.name, p.category, p.stock_on_hand, p.active, p.cost_price, p.selling_price,
                         %s AS reorder_level FROM products p) p
            WHERE active OR stock_on_hand <> 0
            ORDER BY LOWER(name), sku
            """.formatted(REORDER_LEVEL))
            .query(StockReportRow.class).list();
    }

    public List<SearchResult> search(String text) {
        String term = text.trim();
        if (term.length() < 2) {
            return List.of();
        }
        String escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return jdbc.sql("""
            (SELECT 'item' AS type, id, name AS title, sku AS subtitle, sku AS term FROM products
             WHERE active AND (name ILIKE :q OR sku ILIKE :q) ORDER BY LOWER(name) LIMIT 5)
            UNION ALL
            (SELECT 'invoice', id, invoice_number, customer_name, invoice_number FROM invoices
             WHERE invoice_number ILIKE :q OR customer_name ILIKE :q ORDER BY id DESC LIMIT 5)
            UNION ALL
            (SELECT 'purchase-order', id, po_number, supplier, po_number FROM purchase_orders
             WHERE po_number ILIKE :q OR supplier ILIKE :q ORDER BY id DESC LIMIT 5)
            UNION ALL
            (SELECT 'customer', id, name, phone, name FROM customers
             WHERE name ILIKE :q OR phone ILIKE :q OR email ILIKE :q ORDER BY LOWER(name) LIMIT 5)
            UNION ALL
            (SELECT 'vendor', id, company_name, phone, company_name FROM vendors
             WHERE company_name ILIKE :q OR phone ILIKE :q OR email ILIKE :q ORDER BY LOWER(company_name) LIMIT 5)
            """)
            .param("q", "%" + escaped + "%")
            .query(SearchResult.class).list();
    }
}
