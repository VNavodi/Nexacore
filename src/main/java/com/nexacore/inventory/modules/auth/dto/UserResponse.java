package com.nexacore.inventory.modules.auth.dto;

import com.nexacore.inventory.modules.auth.model.AppUser;
import com.nexacore.inventory.modules.auth.model.Role;

import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String username,
    String fullName,
    String email,
    String phoneNumber,
    Role role,
    boolean active,
    LocalDateTime createdAt
) {
    public static UserResponse from(AppUser user) {
        return new UserResponse(
            user.getId(),
            user.getUsername(),
            user.getFullName(),
            user.getEmail(),
            user.getPhoneNumber(),
            user.getRole(),
            user.isActive(),
            user.getCreatedAt()
        );
    }
}
