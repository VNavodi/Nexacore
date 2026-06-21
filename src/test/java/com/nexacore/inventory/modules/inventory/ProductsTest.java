package com.nexacore.inventory.modules.inventory;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ProductsTest extends IntegrationTest {

    @Test
    void skuIsUnique() throws Exception {
        addProduct("PEN", 10, 5);
        assertThat(post("/products", admin, product("PEN", 1)).status()).isEqualTo(409);
        assertThat(count("products")).isEqualTo(1);
    }

    @Test
    void editingAnItemDoesNotChangeItsStock() throws Exception {
        long id = addProduct("PEN", 10, 5);
        assertThat(put("/products/" + id, admin, product("PEN", 99)).status()).isEqualTo(200);
        assertThat(stockOf("PEN")).isEqualTo(5);
    }

    @Test
    void soldItemIsDeactivatedInsteadOfDeleted() throws Exception {
        long id = addProduct("PEN", 10, 5);
        sell(admin, "PEN", 1);
        send(HttpMethod.DELETE, "/products/" + id, admin, null);
        assertThat(jdbc.sql("SELECT active FROM products WHERE id = ?").param(id).query(Boolean.class).single()).isFalse();
        assertThat(sell(admin, "PEN", 1).status()).isEqualTo(409);
        assertThat(stockOf("PEN")).isEqualTo(4);
    }

    @Test
    void reportsUseTheSameFiguresAsTheSales() throws Exception {
        addProduct("PEN", 10, 10);
        sell(admin, "PEN", 3);
        long cancelled = sell(admin, "PEN", 2).id();
        post("/invoices/" + cancelled + "/cancel", admin, null);

        // One sale of 3 x 10 counts, the cancelled one does not. 7 are left, which cost 6 each.
        var totals = get("/reporting/dashboard", admin).body().path("totals");
        assertThat(totals.path("todayInvoices").asInt()).isEqualTo(1);
        assertThat(totals.path("todaySales").asDouble()).isEqualTo(30);
        assertThat(totals.path("stockValue").asDouble()).isEqualTo(42);
    }

    private Map<String, Object> product(String sku, int openingStock) {
        return Map.of("sku", sku, "name", "Pen", "category", "Test", "costPrice", 6, "sellingPrice", 10,
            "openingStock", openingStock);
    }
}
