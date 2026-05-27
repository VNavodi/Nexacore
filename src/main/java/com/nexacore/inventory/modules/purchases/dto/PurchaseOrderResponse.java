package com.nexacore.inventory.modules.purchases.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record PurchaseOrderResponse(
    Long id,
    String poNumber,
    Long vendorId,
    String supplier,
    LocalDate orderDate,
    LocalDate expectedDeliveryDate,
    String deliveryAddress,
    String paymentTerms,
    String internalNotes,
    String supplierInstructions,
    String termsAndConditions,
    String status,
    Integer totalItems,
    BigDecimal subtotal,
    BigDecimal tax,
    BigDecimal taxRate,
    String taxLabel,
    BigDecimal grandTotal,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    List<PurchaseOrderLineResponse> items
) {
}
