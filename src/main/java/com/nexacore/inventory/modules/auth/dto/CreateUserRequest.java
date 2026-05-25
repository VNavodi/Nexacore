package com.nexacore.inventory.modules.auth.dto;

import com.nexacore.inventory.modules.auth.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
    @NotBlank(message = "is required") @Size(max = 100) String username,
    @NotBlank(message = "is required") @Size(max = 255) String fullName,
    @NotBlank(message = "is required") @Email(message = "is not a valid email address") @Size(max = 255) String email,
    @Size(max = 30) String phoneNumber,
    @NotBlank(message = "is required") @Size(min = 6, max = 72, message = "must have 6 to 72 characters") String password,
    @NotNull(message = "is required") Role role
) {
}
