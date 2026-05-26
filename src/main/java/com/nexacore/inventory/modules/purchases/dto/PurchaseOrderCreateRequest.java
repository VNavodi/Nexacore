package com.nexacore.inventory.modules.purchases.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record PurchaseOrderCreateRequest(
    @NotNull(message = "is required") Long vendorId,
    LocalDate orderDate,
    LocalDate expectedDeliveryDate,
    String deliveryAddress,
    String paymentTerms,
    String internalNotes,
    String supplierInstructions,
    String termsAndConditions,
    /** "draft" or "ordered". Receiving goods sets the other statuses. */
    String status,
    @NotEmpty(message = "must have at least one item") @Size(max = 500) @Valid List<@NotNull PurchaseOrderLineRequest> items
) {
}
