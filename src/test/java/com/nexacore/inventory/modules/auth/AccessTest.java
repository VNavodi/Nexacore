package com.nexacore.inventory.modules.auth;

import com.nexacore.inventory.IntegrationTest;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AccessTest extends IntegrationTest {

    @Test
    void firstUserIsAdminAndRegistrationThenCloses() throws Exception {
        assertThat(get("/auth/me", admin).text("role")).isEqualTo("ADMIN");
        assertThat(get("/auth/registration", null).body().toString()).contains("false");
        assertThat(register("second").status()).isEqualTo(403);
        assertThat(count("app_users")).isEqualTo(1);
    }

    @Test
    void onlyOneOfManyFirstRegistrationsWins() throws Exception {
        jdbc.sql("DELETE FROM app_users").update();
        List<Integer> statuses = atOnce(8, () -> register("user" + Thread.currentThread().getId()).status());
        assertThat(statuses).containsOnlyOnce(200);
        assertThat(count("app_users")).isEqualTo(1);
    }

    @Test
    void requestsWithoutValidLoginGet401() throws Exception {
        assertThat(get("/products", null).status()).isEqualTo(401);
        assertThat(get("/products", "not-a-token").status()).isEqualTo(401);
        assertThat(login("admin", "wrong-password").status()).isEqualTo(401);
    }

    @Test
    void staffCanSellButNotManage() throws Exception {
        long product = addProduct("PEN", 10, 5);
        String staff = addUser("staff", "STAFF");

        assertThat(get("/products", staff).status()).isEqualTo(200);
        assertThat(sell(staff, "PEN", 1).status()).isEqualTo(200);

        assertThat(post("/products", staff, Map.of()).status()).isEqualTo(403);
        assertThat(put("/products/" + product, staff, Map.of()).status()).isEqualTo(403);
        assertThat(post("/purchase-orders", staff, Map.of()).status()).isEqualTo(403);
        assertThat(post("/invoices/1/cancel", staff, null).status()).isEqualTo(403);
        assertThat(post("/integrations/orders/1/retry", staff, Map.of()).status()).isEqualTo(403);
        assertThat(get("/users", staff).status()).isEqualTo(403);
        assertThat(put("/settings", staff, Map.of()).status()).isEqualTo(403);
    }

    @Test
    void managersManageButOnlyAdminsSeeUsersAndSettings() throws Exception {
        String manager = addUser("manager", "MANAGER");
        assertThat(post("/products", manager, Map.of("sku", "A", "name", "A", "category", "Test",
            "costPrice", 1, "sellingPrice", 2)).status()).isEqualTo(201);
        assertThat(get("/users", manager).status()).isEqualTo(403);
        assertThat(put("/settings", manager, Map.of()).status()).isEqualTo(403);
        assertThat(post("/settings/email/test", manager, null).status()).isEqualTo(403);
    }

    @Test
    void deactivatedUserIsLockedOutAtOnce() throws Exception {
        String staff = addUser("staff", "STAFF");
        long id = jdbc.sql("SELECT id FROM app_users WHERE username = 'staff'").query(Long.class).single();
        assertThat(put("/users/" + id, admin, Map.of("role", "STAFF", "active", false)).status()).isEqualTo(200);
        assertThat(get("/products", staff).status()).isEqualTo(401);
        assertThat(login("staff", "secret1").status()).isEqualTo(401);
    }

    @Test
    void lastAdminCannotBeRemoved() throws Exception {
        assertThat(put("/users/1", admin, Map.of("role", "STAFF", "active", true)).status()).isEqualTo(409);
    }
}
