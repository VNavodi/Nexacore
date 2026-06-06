package com.nexacore.inventory.modules.integrations.dto;

import java.time.LocalDateTime;

/** enabled is false until NEXACORE_WEBHOOK_SECRET is set. needsAttention counts conflicts and failures. */
public record IntegrationStatusResponse(
    boolean enabled,
    long needsAttention,
    long pending,
    long receivedToday,
    LocalDateTime lastReceivedAt
) {
}
