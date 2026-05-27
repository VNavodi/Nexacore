package com.nexacore.inventory.modules.customers.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CustomerRequest(
    @NotBlank(message = "is required") @Size(max = 255) String name,
    @Size(max = 50) String phone,
    @Email(message = "is not a valid email address") @Size(max = 255) String email,
    @Size(max = 500) String address
) {
}
