package com.nexacore.inventory.modules.integrations.domain;

public enum OrderStatus {
    /** Stored, but not processed yet. Retried automatically. */
    PENDING,
    /** The invoice was made and stock was reduced. */
    SUCCESS,
    /** A person has to decide, for example because the SKU is unknown or stock is short. */
    CONFLICT,
    /** Kept failing for a technical reason. */
    FAILED,
    /** A person decided not to make an invoice. */
    DISMISSED,
    /** From before orders created invoices. */
    LEGACY
}
