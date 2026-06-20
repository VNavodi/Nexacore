package com.nexacore.inventory.modules.integrations;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;
import com.nexacore.inventory.modules.integrations.application.ExternalOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class ExternalOrdersTest extends IntegrationTest {

    @Autowired
    private ExternalOrderService orderService;

    @Test
    void orderBecomesOneInvoiceHoweverOftenItArrives() throws Exception {
        addProduct("PEN", 10, 20);
        Map<String, Object> order = order("1001", "PEN", 2);

        // The same moment is the hard case: every request first sees an order without an invoice.
        List<Response> responses = atOnce(8, () -> receive(order));
        assertThat(responses).allMatch(response -> response.status() == 200 && response.text("status").equals("SUCCESS"));
        assertThat(responses).filteredOn(response -> !response.body().path("duplicate").asBoolean()).hasSize(1);
        assertThat(receive(order).body().path("duplicate").asBoolean()).isTrue();

        assertThat(count("invoices")).isEqualTo(1);
        assertThat(stockOf("PEN")).isEqualTo(18);
    }

    @Test
    void wrongSignatureOrChangedBodyIsRefused() throws Exception {
        addProduct("PEN", 10, 20);
        String body = toJson(order("1001", "PEN", 2));
        assertThat(receive(body, null).status()).isEqualTo(401);
        assertThat(receive(body, "AAAA").status()).isEqualTo(401);
        assertThat(receive(body.replace("1001", "1002"), sign(body)).status()).isEqualTo(401);
        assertThat(count("webhook_events")).isZero();
    }

    @Test
    void invalidOrderIsRefused() throws Exception {
        assertThat(receive(Map.of("orderId", "1", "items", List.of())).status()).isEqualTo(400);
        assertThat(receive(order("1", "PEN", 0)).status()).isEqualTo(400);
        assertThat(receive("{", sign("{")).status()).isEqualTo(400);
    }

    @Test
    void unknownItemWaitsAndSucceedsAfterItIsAdded() throws Exception {
        assertThat(receive(order("1001", "NEW", 1)).text("status")).isEqualTo("CONFLICT");
        assertThat(get("/integrations/status", admin).body().path("needsAttention").asInt()).isEqualTo(1);

        assertThat(retry(false).text("status")).isEqualTo("CONFLICT");
        addProduct("NEW", 10, 5);
        assertThat(retry(false).text("status")).isEqualTo("SUCCESS");
        assertThat(stockOf("NEW")).isEqualTo(4);
        assertThat(retry(false).status()).isEqualTo(409);
    }

    @Test
    void differentTotalNeedsApprovalAndIsThenSoldOnce() throws Exception {
        addProduct("PEN", 10, 20);
        Map<String, Object> order = new HashMap<>(order("1001", "PEN", 1));
        order.put("totalAmount", 50);
        assertThat(receive(order).text("status")).isEqualTo("CONFLICT");
        assertThat(stockOf("PEN")).isEqualTo(20);

        atOnce(4, () -> retry(true));
        assertThat(count("invoices")).isEqualTo(1);
        assertThat(stockOf("PEN")).isEqualTo(19);
    }

    @Test
    void dismissedOrderIsNeverSold() throws Exception {
        assertThat(receive(order("1001", "PEN", 1)).text("status")).isEqualTo("CONFLICT");
        assertThat(post("/integrations/orders/1/dismiss", admin, null).text("status")).isEqualTo("DISMISSED");
        addProduct("PEN", 10, 20);
        assertThat(receive(order("1001", "PEN", 1)).text("status")).isEqualTo("DISMISSED");
        assertThat(stockOf("PEN")).isEqualTo(20);
    }

    @Test
    void orderLeftByACrashIsProcessedLater() throws Exception {
        addProduct("PEN", 10, 20);
        jdbc.sql("""
            INSERT INTO webhook_events (idempotency_key, payload, source, status, external_order_id, retry_count, created_at, next_retry_at)
            VALUES ('POS:7', ?, 'POS', 'PENDING', '7', 0, LOCALTIMESTAMP, LOCALTIMESTAMP - INTERVAL '1 day')
            """).param(toJson(order("7", "PEN", 1))).update();
        orderService.retryPending();
        assertThat(jdbc.sql("SELECT status FROM webhook_events").query(String.class).single()).isEqualTo("SUCCESS");
        assertThat(stockOf("PEN")).isEqualTo(19);
    }

    private Map<String, Object> order(String id, String sku, int quantity) {
        return Map.of("orderId", id, "source", "POS", "items", List.of(Map.of("sku", sku, "quantity", quantity)));
    }

    private Response retry(boolean acceptTotal) throws Exception {
        return post("/integrations/orders/1/retry", admin, Map.of("acceptTotal", acceptTotal));
    }

    private Response receive(Map<String, Object> order) throws Exception {
        String body = toJson(order);
        return receive(body, sign(body));
    }

    private Response receive(String body, String signature) throws Exception {
        var request = MockMvcRequestBuilders.post("/api/v1/sales/webhook").content(body);
        if (signature != null) {
            request.header("X-Signature", signature);
        }
        return perform(request);
    }

    private static String sign(String body) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(WEBHOOK_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getEncoder().encodeToString(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }
}
