package com.nexacore.inventory.modules.settings.dto;

import com.nexacore.inventory.modules.settings.model.TaxAppliesTo;

import java.math.BigDecimal;

public record TaxRuleResponse(
    Long id,
    String name,
    BigDecimal rate,
    TaxAppliesTo appliesTo,
    Boolean active
) {
}
