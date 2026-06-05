package com.nexacore.inventory.modules.integrations.application;

import com.nexacore.inventory.modules.integrations.domain.ConflictType;
import lombok.Getter;

@Getter
class OrderConflictException extends RuntimeException {

    private final ConflictType type;

    OrderConflictException(ConflictType type, String message) {
        super(message);
        this.type = type;
    }
}
