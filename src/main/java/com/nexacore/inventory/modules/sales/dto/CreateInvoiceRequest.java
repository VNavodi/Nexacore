package com.nexacore.inventory.modules.sales.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** What was sold. The server adds the invoice number, names, prices and totals. */
public record CreateInvoiceRequest(
    /** A saved customer. Without one, customerName is required. */
    Long customerId,
    @Size(max = 255) String customerName,
    LocalDate invoiceDate,
    @NotEmpty(message = "must have at least one item") @Size(max = 500) @Valid List<@NotNull Item> items
) {
    public record Item(
        @NotBlank(message = "is required") String skuNumber,
        @NotNull(message = "is required") @Positive @Max(1_000_000) Integer qty,
        /** Percentage. */
        @DecimalMin("0") @DecimalMax("100") BigDecimal discount
    ) {
    }
}
