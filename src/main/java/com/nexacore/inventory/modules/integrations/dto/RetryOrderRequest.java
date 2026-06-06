package com.nexacore.inventory.modules.integrations.dto;

/** acceptTotal makes the invoice even when its total differs from the order's. */
public record RetryOrderRequest(boolean acceptTotal) {
}
