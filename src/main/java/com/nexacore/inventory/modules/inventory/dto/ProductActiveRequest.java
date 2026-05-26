package com.nexacore.inventory.modules.inventory.dto;

import jakarta.validation.constraints.NotNull;

public record ProductActiveRequest(@NotNull(message = "is required") Boolean active) {
}
