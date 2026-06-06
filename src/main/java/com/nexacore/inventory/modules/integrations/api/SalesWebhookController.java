package com.nexacore.inventory.modules.integrations.api;

import com.nexacore.inventory.modules.integrations.application.ExternalOrderService;
import com.nexacore.inventory.modules.integrations.application.HmacVerificationService;
import com.nexacore.inventory.modules.integrations.domain.OrderStatus;
import com.nexacore.inventory.modules.integrations.dto.WebhookResponse;
import com.nexacore.inventory.modules.shared.exception.UnauthorizedException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

/** Receives orders from the POS or website. There is no login: the signature is the check. */
@RestController
@RequiredArgsConstructor
public class SalesWebhookController {

    private static final int MAX_BODY_BYTES = 1024 * 1024;

    private final ExternalOrderService externalOrderService;
    private final HmacVerificationService hmacVerificationService;

    @PostMapping("/api/v1/sales/webhook")
    public ResponseEntity<WebhookResponse> receiveOrder(
        @RequestHeader(value = "X-Signature", required = false) String signature,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
        HttpServletRequest request
    ) throws IOException {
        if (!hmacVerificationService.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "NEXACORE_WEBHOOK_SECRET is not set on the server");
        }
        // The raw bytes are needed, because parsing and writing JSON again would change what was signed.
        byte[] body = request.getInputStream().readNBytes(MAX_BODY_BYTES + 1);
        if (body.length > MAX_BODY_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "The order is too large");
        }
        if (!hmacVerificationService.isValid(body, signature)) {
            throw new UnauthorizedException("The signature is missing or wrong");
        }
        WebhookResponse response = externalOrderService.receive(body, idempotencyKey);
        return ResponseEntity.status(response.status() == OrderStatus.PENDING ? HttpStatus.ACCEPTED : HttpStatus.OK).body(response);
    }
}
