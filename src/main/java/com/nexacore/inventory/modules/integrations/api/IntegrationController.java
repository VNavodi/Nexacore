package com.nexacore.inventory.modules.integrations.api;

import com.nexacore.inventory.modules.integrations.application.ExternalOrderService;
import com.nexacore.inventory.modules.integrations.dto.ExternalOrderResponse;
import com.nexacore.inventory.modules.integrations.dto.IntegrationStatusResponse;
import com.nexacore.inventory.modules.integrations.dto.RetryOrderRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The Integrations screen. */
@RestController
@RequestMapping("/api/v1/integrations")
@RequiredArgsConstructor
public class IntegrationController {

    private final ExternalOrderService externalOrderService;

    @GetMapping("/status")
    public ResponseEntity<IntegrationStatusResponse> getStatus() {
        return ResponseEntity.ok(externalOrderService.getStatus());
    }

    @GetMapping("/orders")
    public ResponseEntity<List<ExternalOrderResponse>> getOrders() {
        return ResponseEntity.ok(externalOrderService.getOrders());
    }

    /** The answer can again be a conflict. */
    @PostMapping("/orders/{id}/retry")
    public ResponseEntity<ExternalOrderResponse> retry(@PathVariable Long id, @RequestBody RetryOrderRequest request) {
        return ResponseEntity.ok(externalOrderService.retry(id, request.acceptTotal()));
    }

    @PostMapping("/orders/{id}/dismiss")
    public ResponseEntity<ExternalOrderResponse> dismiss(@PathVariable Long id) {
        return ResponseEntity.ok(externalOrderService.dismiss(id));
    }
}
