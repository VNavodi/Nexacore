package com.nexacore.inventory.modules.shared.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {

    private CurrentUser() {
    }

    /** The logged-in username, or "system" for background work and webhooks. */
    public static String name() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null || "anonymousUser".equals(authentication.getName())
            ? "system"
            : authentication.getName();
    }
}
