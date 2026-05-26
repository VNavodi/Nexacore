package com.nexacore.inventory.modules.purchases.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record ReceiveGoodsRequest(
    @NotEmpty(message = "must have at least one item") @Valid List<@NotNull Item> items
) {
    public record Item(
        @NotNull(message = "is required") Long lineId,
        @NotNull(message = "is required") @Positive Integer quantity
    ) {
    }
}
