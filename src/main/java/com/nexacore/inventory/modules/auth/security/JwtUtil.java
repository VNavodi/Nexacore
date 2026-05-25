package com.nexacore.inventory.modules.auth.security;

import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.Optional;

@Component
@Slf4j
public class JwtUtil {

    private static final long EXPIRATION_MILLIS = 1000L * 60 * 60 * 10;
    private static final int MIN_SECRET_BYTES = 32;

    private final Key key;

    public JwtUtil(@Value("${app.jwt.secret:}") String secret) {
        this.key = createKey(secret.trim());
    }

    private static Key createKey(String secret) {
        if (secret.isEmpty()) {
            log.warn("NEXACORE_JWT_SECRET is not set. Everyone will be logged out when the server restarts.");
            return Keys.secretKeyFor(SignatureAlgorithm.HS256);
        }
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("NEXACORE_JWT_SECRET must have at least " + MIN_SECRET_BYTES + " characters");
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public String generateToken(String username) {
        return Jwts.builder()
            .setSubject(username)
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_MILLIS))
            .signWith(key)
            .compact();
    }

    /** Returns the username, or empty when the token is damaged, expired or signed with another key. */
    public Optional<String> extractUsername(String token) {
        try {
            return Optional.ofNullable(Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody().getSubject());
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
