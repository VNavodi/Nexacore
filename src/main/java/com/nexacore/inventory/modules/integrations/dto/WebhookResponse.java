package com.nexacore.inventory.modules.integrations.dto;

import com.nexacore.inventory.modules.integrations.domain.OrderStatus;

/** The sender only has to send the order again when it gets no answer or an error. */
public record WebhookResponse(
    Long eventId,
    OrderStatus status,
    boolean duplicate,
    String invoiceNumber,
    String message
) {
}
