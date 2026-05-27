package com.nexacore.inventory.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
    @NotBlank(message = "is required") String currentPassword,
    @NotBlank(message = "is required") @Size(min = 6, max = 72, message = "must have 6 to 72 characters") String newPassword
) {
}
