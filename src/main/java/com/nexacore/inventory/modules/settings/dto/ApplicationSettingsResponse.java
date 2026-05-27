package com.nexacore.inventory.modules.settings.dto;

public record ApplicationSettingsResponse(
    String companyName,
    String phone,
    String address,
    String defaultCurrency,
    String notificationEmail,
    Integer lowStockThreshold,
    Boolean lowStockAlertsEnabled
) {
}
