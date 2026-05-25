package com.nexacore.inventory.modules.auth.dto;

import com.nexacore.inventory.modules.auth.model.Role;
import jakarta.validation.constraints.NotNull;

public record UpdateUserRequest(
    @NotNull(message = "is required") Role role,
    @NotNull(message = "is required") Boolean active
) {
}
