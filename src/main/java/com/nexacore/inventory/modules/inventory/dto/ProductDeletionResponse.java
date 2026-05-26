package com.nexacore.inventory.modules.inventory.dto;

/** deactivated is true when the product has history and was therefore kept. */
public record ProductDeletionResponse(boolean deactivated) {
}
