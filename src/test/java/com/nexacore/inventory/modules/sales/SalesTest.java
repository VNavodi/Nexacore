package com.nexacore.inventory.modules.sales;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class SalesTest extends IntegrationTest {

    @Test
    void saleReducesStockAndCancellingPutsItBackOnce() throws Exception {
        addProduct("PEN", 10, 15);
        Response invoice = sell(admin, "PEN", 3);
        assertThat(invoice.text("invoiceNumber")).matches("INV-\\d{5}");
        assertThat(stockOf("PEN")).isEqualTo(12);

        List<Integer> statuses = atOnce(5, () -> post("/invoices/" + invoice.id() + "/cancel", admin, null).status());
        assertThat(statuses).containsOnlyOnce(200).contains(409);
        assertThat(stockOf("PEN")).isEqualTo(15);
        assertThat(jdbc.sql("SELECT SUM(quantity) FROM stock_movements").query(Integer.class).single()).isEqualTo(15);
    }

    @Test
    void saleWithTooLittleStockChangesNothing() throws Exception {
        addProduct("PEN", 10, 5);
        addProduct("BOOK", 10, 1);
        Response response = post("/invoices", admin, Map.of("customerName", "Walk-in", "items", List.of(
            Map.of("skuNumber", "PEN", "qty", 2), Map.of("skuNumber", "BOOK", "qty", 2))));
        assertThat(response.status()).isEqualTo(409);
        assertThat(response.text("message")).contains("Not enough stock");
        assertThat(stockOf("PEN")).isEqualTo(5);
        assertThat(count("invoices")).isZero();
    }

    @Test
    void buyersAtTheSameMomentCannotSellMoreThanTheStock() throws Exception {
        addProduct("PEN", 10, 7);
        List<Integer> statuses = atOnce(12, () -> sell(admin, "PEN", 1).status());
        assertThat(statuses).filteredOn(status -> status == 200).hasSize(7);
        assertThat(statuses).filteredOn(status -> status == 409).hasSize(5);
        assertThat(stockOf("PEN")).isZero();
        assertThat(count("invoices")).isEqualTo(7);
    }

    @Test
    void serverCalculatesPriceDiscountAndTax() throws Exception {
        addProduct("PEN", 9.99, 10);
        post("/settings/tax-rules", admin, Map.of("name", "VAT", "rate", 18, "appliesTo", "SALES", "active", true));
        post("/settings/tax-rules", admin, Map.of("name", "Import", "rate", 50, "appliesTo", "PURCHASES", "active", true));

        Response invoice = post("/invoices", admin, Map.of("customerName", "Walk-in", "grandTotal", 1,
            "items", List.of(Map.of("skuNumber", "PEN", "qty", 3, "discount", 10, "unitPrice", 0.01))));

        // 3 x 9.99 = 29.97, less 10% = 26.97, plus 18% = 31.82
        assertThat(invoice.body().path("subtotal").asDouble()).isEqualTo(29.97);
        assertThat(invoice.body().path("tax").asDouble()).isEqualTo(4.85);
        assertThat(invoice.body().path("grandTotal").asDouble()).isEqualTo(31.82);
    }

    @Test
    void impossibleQuantitiesAndDiscountsAreRefused() throws Exception {
        addProduct("PEN", 10, 10);
        assertThat(sell(admin, "PEN", 0).status()).isEqualTo(400);
        assertThat(sell(admin, "PEN", -5).status()).isEqualTo(400);
        assertThat(sell(admin, "UNKNOWN", 1).status()).isEqualTo(404);
        assertThat(post("/invoices", admin, Map.of("customerName", "X",
            "items", List.of(Map.of("skuNumber", "PEN", "qty", 1, "discount", 101)))).status()).isEqualTo(400);
        assertThat(stockOf("PEN")).isEqualTo(10);
    }
}
