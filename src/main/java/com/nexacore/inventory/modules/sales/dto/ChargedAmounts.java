package com.nexacore.inventory.modules.sales.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * What a POS or website already charged. unitPrices has one entry per item of the invoice request.
 * A null price means the product's selling price, and a null tax means the tax rules.
 */
public record ChargedAmounts(List<BigDecimal> unitPrices, BigDecimal tax) {
}
