package com.nexacore.inventory.modules.alerts;

/** lastError is null when the last email was sent. */
public record EmailStatusResponse(boolean configured, String from, String lastError) {
}
