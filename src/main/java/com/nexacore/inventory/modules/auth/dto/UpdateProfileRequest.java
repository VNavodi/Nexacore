package com.nexacore.inventory.modules.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
    @NotBlank(message = "is required") @Size(max = 255) String fullName,
    @NotBlank(message = "is required") @Email(message = "is not a valid email address") @Size(max = 255) String email,
    @Size(max = 30) String phoneNumber
) {
}
