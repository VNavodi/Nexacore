package com.nexacore.inventory.modules.auth.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef";

    @Test
    void tokenStillWorksAfterRestartWithSameSecret() {
        String token = new JwtUtil(SECRET).generateToken("admin");
        assertThat(new JwtUtil(SECRET).extractUsername(token)).contains("admin");
    }

    @Test
    void rejectsTokenFromAnotherSecretAndDamagedTokens() {
        String token = new JwtUtil("another-secret-another-secret-12").generateToken("admin");
        JwtUtil jwtUtil = new JwtUtil(SECRET);
        assertThat(jwtUtil.extractUsername(token)).isEmpty();
        assertThat(jwtUtil.extractUsername("not-a-token")).isEmpty();
        assertThat(jwtUtil.extractUsername("")).isEmpty();
    }

    @Test
    void refusesShortSecret() {
        assertThatThrownBy(() -> new JwtUtil("short")).isInstanceOf(IllegalStateException.class);
    }
}
