package com.nexacore.inventory.modules.integrations.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;

/** Checks that a webhook was sent by someone who knows the shared secret. */
@Service
public class HmacVerificationService {

    private static final String ALGORITHM = "HmacSHA256";
    private static final int MIN_SECRET_LENGTH = 32;

    private final SecretKeySpec key;

    public HmacVerificationService(@Value("${app.webhook.secret:}") String secret) {
        String trimmed = secret.trim();
        if (!trimmed.isEmpty() && trimmed.length() < MIN_SECRET_LENGTH) {
            throw new IllegalStateException("NEXACORE_WEBHOOK_SECRET must have at least " + MIN_SECRET_LENGTH + " characters");
        }
        this.key = trimmed.isEmpty() ? null : new SecretKeySpec(trimmed.getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    public boolean isEnabled() {
        return key != null;
    }

    /** The signature is the Base64 HMAC-SHA256 of the request body, byte for byte as it was sent. */
    public boolean isValid(byte[] body, String signature) {
        if (key == null || signature == null) {
            return false;
        }
        return MessageDigest.isEqual(
            sign(body).getBytes(StandardCharsets.UTF_8), signature.trim().getBytes(StandardCharsets.UTF_8));
    }

    String sign(byte[] body) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return Base64.getEncoder().encodeToString(mac.doFinal(body));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
