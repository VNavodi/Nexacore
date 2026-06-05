package com.nexacore.inventory.modules.auth.service;

import com.nexacore.inventory.modules.auth.dto.ChangePasswordRequest;
import com.nexacore.inventory.modules.auth.dto.LoginRequest;
import com.nexacore.inventory.modules.auth.dto.LoginResponse;
import com.nexacore.inventory.modules.auth.dto.RegisterRequest;
import com.nexacore.inventory.modules.auth.dto.UpdateProfileRequest;
import com.nexacore.inventory.modules.auth.dto.UserProfileResponse;
import com.nexacore.inventory.modules.auth.model.AppUser;
import com.nexacore.inventory.modules.auth.model.Role;
import com.nexacore.inventory.modules.auth.repository.AppUserRepository;
import com.nexacore.inventory.modules.auth.security.JwtUtil;
import com.nexacore.inventory.modules.settings.service.SettingsService;
import com.nexacore.inventory.modules.shared.exception.ConflictException;
import com.nexacore.inventory.modules.shared.exception.ForbiddenException;
import com.nexacore.inventory.modules.shared.exception.NotFoundException;
import com.nexacore.inventory.modules.shared.exception.UnauthorizedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository appUserRepository;
    private final UserService userService;
    private final SettingsService settingsService;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AppUserRepository appUserRepository, UserService userService,
                       SettingsService settingsService, JwtUtil jwtUtil, PasswordEncoder passwordEncoder) {
        this.appUserRepository = appUserRepository;
        this.userService = userService;
        this.settingsService = settingsService;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = passwordEncoder;
    }

    /** Registration is only open until the first user, who becomes the admin, exists. */
    @Transactional(readOnly = true)
    public boolean isRegistrationOpen() {
        return appUserRepository.count() == 0;
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        // Passwords are trimmed here and in login(), so accounts made before this check still work.
        String password = request.password().trim();
        if (!password.equals(request.confirmPassword().trim())) {
            throw new IllegalArgumentException("Password and confirm password do not match");
        }

        appUserRepository.lockTable();
        if (!isRegistrationOpen()) {
            throw new ForbiddenException("Registration is closed. Ask your administrator for an account");
        }

        AppUser user = userService.saveNewUser(AppUser.builder()
            .username(request.username().trim())
            .fullName(request.fullName().trim())
            .companyName(request.companyName().trim())
            .email(request.email().trim())
            .phoneNumber(request.phoneNumber().trim())
            .role(Role.ADMIN)
            .build(), password);
        settingsService.setCompany(request.companyName().trim(), user.getEmail());
        return new LoginResponse(jwtUtil.generateToken(user.getUsername()));
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String username = request.username() == null ? "" : request.username().trim();
        String password = request.password() == null ? "" : request.password().trim();

        return appUserRepository.findByUsernameIgnoreCase(username)
            .or(() -> appUserRepository.findByEmailIgnoreCase(username))
            .filter(user -> passwordEncoder.matches(password, user.getPasswordHash()))
            .filter(AppUser::isActive)
            .map(user -> new LoginResponse(jwtUtil.generateToken(user.getUsername())))
            .orElseThrow(() -> new UnauthorizedException("The username or password is incorrect"));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile(String username) {
        return toProfile(findUser(username));
    }

    @Transactional
    public UserProfileResponse updateProfile(String username, UpdateProfileRequest request) {
        AppUser user = findUser(username);
        String email = request.email().trim();
        if (!email.equalsIgnoreCase(user.getEmail()) && appUserRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already exists");
        }
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhoneNumber(request.phoneNumber() == null || request.phoneNumber().isBlank() ? null : request.phoneNumber().trim());
        return toProfile(user);
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        AppUser user = findUser(username);
        if (!passwordEncoder.matches(request.currentPassword().trim(), user.getPasswordHash())) {
            throw new IllegalArgumentException("The current password is incorrect");
        }
        userService.setPassword(user, request.newPassword());
    }

    private AppUser findUser(String username) {
        return appUserRepository.findByUsernameIgnoreCase(username)
            .orElseThrow(() -> new NotFoundException("User not found"));
    }

    private UserProfileResponse toProfile(AppUser user) {
        return new UserProfileResponse(
            user.getUsername(),
            user.getFullName(),
            user.getEmail(),
            user.getPhoneNumber(),
            user.getCompanyName(),
            user.getRole()
        );
    }
}
