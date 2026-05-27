package com.nexacore.inventory.modules.auth.controller;

import com.nexacore.inventory.modules.auth.dto.ChangePasswordRequest;
import com.nexacore.inventory.modules.auth.dto.LoginRequest;
import com.nexacore.inventory.modules.auth.dto.LoginResponse;
import com.nexacore.inventory.modules.auth.dto.RegisterRequest;
import com.nexacore.inventory.modules.auth.dto.RegistrationStatusResponse;
import com.nexacore.inventory.modules.auth.dto.UpdateProfileRequest;
import com.nexacore.inventory.modules.auth.dto.UserProfileResponse;
import com.nexacore.inventory.modules.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/registration")
    public ResponseEntity<RegistrationStatusResponse> registrationStatus() {
        return ResponseEntity.ok(new RegistrationStatusResponse(authService.isRegistrationOpen()));
    }

    @PostMapping("/register")
    public ResponseEntity<LoginResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfileResponse> updateMe(@Valid @RequestBody UpdateProfileRequest request, Authentication authentication) {
        return ResponseEntity.ok(authService.updateProfile(authentication.getName(), request));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        authService.changePassword(authentication.getName(), request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> me(Authentication authentication) {
        return ResponseEntity.ok(authService.getCurrentUserProfile(authentication.getName()));
    }
}
