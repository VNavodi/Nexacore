package com.nexacore.inventory.modules.alerts;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Under /settings, so that SecurityConfig lets only admins send. */
@RestController
@RequestMapping("/api/v1/settings/email")
@RequiredArgsConstructor
public class EmailController {

    private final EmailService emailService;
    private final LowStockAlertService lowStockAlertService;

    @GetMapping
    public ResponseEntity<EmailStatusResponse> getStatus() {
        return ResponseEntity.ok(emailService.getStatus());
    }

    /** Sends to the saved notification address. */
    @PostMapping("/test")
    public ResponseEntity<Void> sendTest() {
        lowStockAlertService.sendTestEmail();
        return ResponseEntity.noContent().build();
    }
}
