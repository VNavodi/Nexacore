package com.nexacore.inventory.modules.alerts;

import com.nexacore.inventory.modules.settings.dto.ApplicationSettingsResponse;
import com.nexacore.inventory.modules.settings.service.SettingsService;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Emails each product once when it reaches its reorder level, and again only after its stock was
 * above the level in between. Products that run low within the same minute share one email.
 */
@Service
@RequiredArgsConstructor
public class LowStockAlertService {

    private static final Duration PAUSE_AFTER_ERROR = Duration.ofMinutes(15);

    /** Kept the same as ProductRepository.findLowStock(). */
    private static final String IS_LOW = """
        (p.active AND p.stock_on_hand <=
            COALESCE(p.reorder_level, (SELECT low_stock_threshold FROM application_settings ORDER BY id LIMIT 1), 0))
        """;

    private final JdbcClient jdbc;
    private final SettingsService settingsService;
    private final EmailService emailService;

    private Instant pausedUntil = Instant.MIN;

    private record LowProduct(Long id, String sku, String name, int stockOnHand) {
    }

    @Scheduled(fixedDelayString = "${app.alerts.interval:PT1M}", initialDelayString = "${app.alerts.interval:PT1M}")
    public void sendAlerts() {
        jdbc.sql("UPDATE products p SET low_stock_notified = FALSE WHERE low_stock_notified AND NOT " + IS_LOW).update();

        if (!emailService.isConfigured() || Instant.now().isBefore(pausedUntil)) {
            return;
        }
        ApplicationSettingsResponse settings = settingsService.getSettings();
        if (!Boolean.TRUE.equals(settings.lowStockAlertsEnabled())) {
            return;
        }
        List<LowProduct> products = jdbc.sql(
                "SELECT id, sku, name, stock_on_hand FROM products p WHERE NOT low_stock_notified AND " + IS_LOW + " ORDER BY stock_on_hand, id")
            .query(LowProduct.class).list();
        if (products.isEmpty()) {
            return;
        }

        String subject = products.size() == 1
            ? "Low stock: " + products.get(0).name()
            : "Low stock: " + products.size() + " items";
        String lines = products.stream()
            .map(product -> "- %s (%s): %d left".formatted(product.name(), product.sku(), product.stockOnHand()))
            .collect(Collectors.joining("\n"));
        try {
            emailService.send(settings.notificationEmail(), subject,
                "These items are at or below their reorder level at " + settings.companyName() + ":\n\n" + lines
                    + "\n\nYou get one email per item. It is sent again only if the item is restocked and runs low once more.\n");
        } catch (ConflictException exception) {
            // Already logged and shown in settings. The products stay unmarked, so they are sent later.
            pausedUntil = Instant.now().plus(PAUSE_AFTER_ERROR);
            return;
        }
        jdbc.sql("UPDATE products SET low_stock_notified = TRUE WHERE id IN (:ids)")
            .param("ids", products.stream().map(LowProduct::id).toList())
            .update();
    }

    public void sendTestEmail() {
        ApplicationSettingsResponse settings = settingsService.getSettings();
        emailService.send(settings.notificationEmail(), "Nexacore test email",
            "Email alerts for " + settings.companyName() + " are working.\n");
        pausedUntil = Instant.MIN;
    }
}
