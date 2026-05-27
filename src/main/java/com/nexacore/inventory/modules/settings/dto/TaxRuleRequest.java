package com.nexacore.inventory.modules.settings.dto;

import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record TaxRuleRequest(
    @NotBlank(message = "is required") @Size(max = 100) String name,
    /** Percentage. */
    @NotNull(message = "is required") @Positive @DecimalMax("100")
    @Digits(integer = 3, fraction = 2, message = "can have at most 2 decimals") BigDecimal rate,
    @NotNull(message = "is required") TaxAppliesTo appliesTo,
    @NotNull(message = "is required") Boolean active
) {
}
