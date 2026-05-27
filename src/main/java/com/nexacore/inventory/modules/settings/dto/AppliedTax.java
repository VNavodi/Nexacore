package com.nexacore.inventory.modules.settings.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** The active tax rules of a sale or purchase together, for example 20.5 and "VAT 18%, SSCL 2.5%". */
public record AppliedTax(BigDecimal rate, String label) {

    public static BigDecimal amount(BigDecimal net, BigDecimal rate) {
        return net.multiply(rate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }
}
