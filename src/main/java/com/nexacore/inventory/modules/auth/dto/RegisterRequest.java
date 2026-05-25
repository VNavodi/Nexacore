package com.nexacore.inventory.modules.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "is required") @Size(max = 100) String username,
    @NotBlank(message = "is required") @Size(max = 255) String fullName,
    @NotBlank(message = "is required") @Size(max = 255) String companyName,
    @NotBlank(message = "is required") @Email(message = "is not a valid email address") @Size(max = 255) String email,
    @NotBlank(message = "is required") @Size(max = 30) String phoneNumber,
    @NotBlank(message = "is required") @Size(min = 6, max = 72, message = "must have 6 to 72 characters") String password,
    @NotBlank(message = "is required") String confirmPassword
) {
}
