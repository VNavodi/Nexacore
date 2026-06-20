package com.nexacore.inventory.modules.purchases;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.http.HttpMethod;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class PurchasesTest extends IntegrationTest {

    private long product;
    private long vendor;

    @BeforeEach
    void addVendorAndProduct() throws Exception {
        product = addProduct("PEN", 10, 10);
        vendor = post("/vendors", admin, Map.of("companyName", "Supplier",
            "suppliedProducts", List.of(Map.of("productName", "Pen", "category", "Test")))).id();
    }

    @Test
    void receivingInPartsAddsStockAndCompletesTheOrder() throws Exception {
        Response order = order("ordered", 5);
        assertThat(stockOf("PEN")).isEqualTo(10);

        assertThat(receive(order, 2).text("status")).isEqualToIgnoringCase("partial");
        assertThat(stockOf("PEN")).isEqualTo(12);
        assertThat(receive(order, 3).text("status")).isEqualToIgnoringCase("completed");
        assertThat(stockOf("PEN")).isEqualTo(15);
    }

    @Test
    void cannotReceiveMoreThanOrderedEvenAtTheSameMoment() throws Exception {
        Response order = order("ordered", 5);
        assertThat(receive(order, 6).status()).isEqualTo(409);

        List<Integer> statuses = atOnce(6, () -> receive(order, 2).status());
        assertThat(statuses).filteredOn(status -> status == 200).hasSize(2);
        assertThat(stockOf("PEN")).isEqualTo(14);
    }

    @Test
    void draftsCannotBeReceivedAndReceivedOrdersCannotBeDeleted() throws Exception {
        Response draft = order("draft", 5);
        assertThat(receive(draft, 1).status()).isEqualTo(409);
        assertThat(send(HttpMethod.DELETE, "/purchase-orders/" + draft.id(), admin, null).status()).isEqualTo(204);

        Response order = order("ordered", 5);
        receive(order, 1);
        assertThat(send(HttpMethod.DELETE, "/purchase-orders/" + order.id(), admin, null).status()).isEqualTo(409);
        assertThat(stockOf("PEN")).isEqualTo(11);
    }

    private Response order(String status, int quantity) throws Exception {
        Response response = post("/purchase-orders", admin, Map.of("vendorId", vendor, "status", status,
            "items", List.of(Map.of("productId", product, "orderedQty", quantity, "unitCost", 4.5))));
        assertThat(response.status()).isEqualTo(201);
        return response;
    }

    private Response receive(Response order, int quantity) throws Exception {
        long line = order.body().path("items").path(0).path("id").asLong();
        return post("/purchase-orders/" + order.id() + "/receive", admin,
            Map.of("items", List.of(Map.of("lineId", line, "quantity", quantity))));
    }
}
