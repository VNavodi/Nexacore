package com.nexacore.inventory.modules.auth.service;

import com.nexacore.inventory.modules.auth.dto.CreateUserRequest;
import com.nexacore.inventory.modules.auth.dto.UpdateUserRequest;
import com.nexacore.inventory.modules.auth.dto.UserResponse;
import com.nexacore.inventory.modules.auth.model.AppUser;
import com.nexacore.inventory.modules.auth.model.Role;
import com.nexacore.inventory.modules.auth.repository.AppUserRepository;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(AppUserRepository appUserRepository, PasswordEncoder passwordEncoder) {
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getUsers() {
        return appUserRepository.findAllByOrderByIdAsc().stream().map(UserResponse::from).toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request, String adminUsername) {
        String companyName = appUserRepository.findByUsernameIgnoreCase(adminUsername)
            .map(AppUser::getCompanyName)
            .orElse(null);

        return UserResponse.from(saveNewUser(AppUser.builder()
            .username(request.username().trim())
            .fullName(request.fullName().trim())
            .companyName(companyName)
            .email(request.email().trim())
            .phoneNumber(request.phoneNumber() == null ? null : request.phoneNumber().trim())
            .role(request.role())
            .build(), request.password().trim()));
    }

    @Transactional
    public UserResponse updateUser(Long id, UpdateUserRequest request) {
        appUserRepository.lockTable();
        AppUser user = appUserRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("User not found with id: " + id));

        boolean wasActiveAdmin = user.isActive() && user.getRole() == Role.ADMIN;
        boolean staysActiveAdmin = request.active() && request.role() == Role.ADMIN;
        if (wasActiveAdmin && !staysActiveAdmin && appUserRepository.countByRoleAndActiveTrue(Role.ADMIN) == 1) {
            throw new ConflictException("The last active admin cannot be removed");
        }

        user.setRole(request.role());
        user.setActive(request.active());
        return UserResponse.from(appUserRepository.save(user));
    }

    @Transactional
    public void resetPassword(Long id, String newPassword) {
        AppUser user = appUserRepository.findById(id)
            .orElseThrow(() -> new NotFoundException("User not found with id: " + id));
        setPassword(user, newPassword);
    }

    /** Trimmed because login() trims too. */
    void setPassword(AppUser user, String password) {
        String trimmed = password.trim();
        if (trimmed.length() < 6) {
            throw new IllegalArgumentException("The password must have at least 6 characters");
        }
        user.setPasswordHash(passwordEncoder.encode(trimmed));
    }

    AppUser saveNewUser(AppUser user, String password) {
        if (appUserRepository.existsByUsernameIgnoreCase(user.getUsername())) {
            throw new ConflictException("Username already exists");
        }
        if (appUserRepository.existsByEmailIgnoreCase(user.getEmail())) {
            throw new ConflictException("Email already exists");
        }
        user.setPasswordHash(passwordEncoder.encode(password));
        return appUserRepository.save(user);
    }
}
