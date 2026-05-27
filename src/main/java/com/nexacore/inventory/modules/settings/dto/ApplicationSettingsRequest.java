package com.nexacore.inventory.modules.settings.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ApplicationSettingsRequest(
    @NotBlank(message = "is required") @Size(max = 150) String companyName,
    @Size(max = 50) String phone,
    @Size(max = 500) String address,
    @NotNull(message = "is required") @Pattern(regexp = "[A-Z]{3}", message = "must be a currency code such as LKR") String defaultCurrency,
    @NotBlank(message = "is required") @Email(message = "is not a valid email address") @Size(max = 150) String notificationEmail,
    @NotNull(message = "is required") @PositiveOrZero Integer lowStockThreshold,
    @NotNull(message = "is required") Boolean lowStockAlertsEnabled
) {
}
