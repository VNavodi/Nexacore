package com.nexacore.inventory.modules.customers.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** The invoice figures leave out cancelled invoices. */
public record CustomerResponse(
    Long id,
    String name,
    String phone,
    String email,
    String address,
    long invoiceCount,
    BigDecimal totalSales,
    LocalDate lastInvoiceDate
) {
}
