package com.nexacore.inventory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.MissingNode;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.testcontainers.containers.PostgreSQLContainer;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs the whole application against a real PostgreSQL in Docker, with all migrations.
 * Every test starts with an empty database and one admin.
 */
@SpringBootTest(properties = {
    // Set here, so that a developer's .env file has no effect on the tests.
    "app.jwt.secret=test-jwt-secret-0123456789abcdef",
    "app.webhook.secret=" + IntegrationTest.WEBHOOK_SECRET,
    "app.mail.from=shop@example.com",
    "app.alerts.interval=PT24H",
    "spring.mail.host=localhost",
})
@AutoConfigureMockMvc
public abstract class IntegrationTest {

    protected static final String WEBHOOK_SECRET = "test-webhook-secret-0123456789abcdef";

    /** Started once and shared by all test classes. Testcontainers removes it afterwards. */
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    static {
        POSTGRES.start();
    }

    protected record Response(int status, JsonNode body) {
        public String text(String field) {
            return body.path(field).asText();
        }

        public long id() {
            return body.path("id").asLong();
        }
    }

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    protected JdbcClient jdbc;
    /** No test sends a real email. */
    @MockitoBean
    protected JavaMailSender mailSender;

    protected String admin;

    @BeforeEach
    void resetDatabase() throws Exception {
        String tables = String.join(", ", jdbc.sql("""
            SELECT quote_ident(tablename) FROM pg_tables
            WHERE schemaname = 'public' AND tablename <> 'flyway_schema_history'
            """).query(String.class).list());
        jdbc.sql("TRUNCATE " + tables + " RESTART IDENTITY CASCADE").update();
        admin = register("admin").text("token");
        assertThat(admin).isNotEmpty();
    }

    protected Response register(String username) throws Exception {
        return post("/auth/register", null, Map.of(
            "username", username, "fullName", "Test Person", "companyName", "Test Shop",
            "email", username + "@example.com", "phoneNumber", "0771234567",
            "password", "secret1", "confirmPassword", "secret1"));
    }

    protected Response login(String username, String password) throws Exception {
        return post("/auth/login", null, Map.of("username", username, "password", password));
    }

    /** Adds a user and returns their token. */
    protected String addUser(String username, String role) throws Exception {
        assertThat(post("/users", admin, Map.of("username", username, "fullName", username,
            "email", username + "@example.com", "password", "secret1", "role", role)).status()).isEqualTo(201);
        return login(username, "secret1").text("token");
    }

    /** Cost 6, reorder level 2. */
    protected long addProduct(String sku, double price, int stock) throws Exception {
        Response response = post("/products", admin, Map.of("sku", sku, "name", sku + " name", "category", "Test",
            "costPrice", 6, "sellingPrice", price, "openingStock", stock, "reorderLevel", 2));
        assertThat(response.status()).isEqualTo(201);
        return response.id();
    }

    protected Response sell(String token, String sku, int quantity) throws Exception {
        return post("/invoices", token, Map.of("customerName", "Walk-in",
            "items", List.of(Map.of("skuNumber", sku, "qty", quantity))));
    }

    protected int stockOf(String sku) {
        return jdbc.sql("SELECT stock_on_hand FROM products WHERE sku = ?").param(sku).query(Integer.class).single();
    }

    protected int count(String table) {
        return jdbc.sql("SELECT COUNT(*) FROM " + table).query(Integer.class).single();
    }

    protected Response get(String path, String token) throws Exception {
        return send(HttpMethod.GET, path, token, null);
    }

    protected Response post(String path, String token, Object body) throws Exception {
        return send(HttpMethod.POST, path, token, body);
    }

    protected Response put(String path, String token, Object body) throws Exception {
        return send(HttpMethod.PUT, path, token, body);
    }

    protected Response send(HttpMethod method, String path, String token, Object body) throws Exception {
        MockHttpServletRequestBuilder request = MockMvcRequestBuilders.request(method, "/api/v1" + path);
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(toJson(body));
        }
        return perform(request);
    }

    protected Response perform(MockHttpServletRequestBuilder request) throws Exception {
        MockHttpServletResponse response = mockMvc.perform(request).andReturn().getResponse();
        String text = response.getContentAsString(StandardCharsets.UTF_8);
        return new Response(response.getStatus(), text.isEmpty() ? MissingNode.getInstance() : objectMapper.readTree(text));
    }

    protected String toJson(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    /** Runs the action many times at the same moment. */
    protected static <T> List<T> atOnce(int times, Callable<T> action) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(times);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<T>> futures = new ArrayList<>();
            for (int i = 0; i < times; i++) {
                futures.add(executor.submit(() -> {
                    start.await();
                    return action.call();
                }));
            }
            start.countDown();
            List<T> results = new ArrayList<>();
            for (Future<T> future : futures) {
                results.add(future.get());
            }
            return results;
        } finally {
            executor.shutdownNow();
        }
    }
}
