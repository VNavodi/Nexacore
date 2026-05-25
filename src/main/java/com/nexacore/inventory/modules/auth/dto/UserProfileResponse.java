package com.nexacore.inventory.modules.auth.dto;

import com.nexacore.inventory.modules.auth.model.Role;

public record UserProfileResponse(
    String username,
    String fullName,
    String email,
    String phoneNumber,
    String companyName,
    Role role
) {
}
