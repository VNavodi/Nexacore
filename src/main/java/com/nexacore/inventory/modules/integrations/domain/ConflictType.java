package com.nexacore.inventory.modules.integrations.domain;

public enum ConflictType {
    /** The order's total differs from the invoice's. A person can accept the invoice's total. */
    TOTAL_MISMATCH,
    /** Something has to be corrected first, such as a missing item or too little stock. */
    CANNOT_SELL
}
