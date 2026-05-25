package com.nexacore.inventory.modules.shared.dto;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import java.time.OffsetDateTime;

public record ApiErrorResponse(
    OffsetDateTime timestamp,
    int status,
    String error,
    String message,
    String path
) {
    public static ApiErrorResponse of(HttpStatusCode status, String message, String path) {
        HttpStatus known = HttpStatus.resolve(status.value());
        return new ApiErrorResponse(
            OffsetDateTime.now(), status.value(), known == null ? "Error" : known.getReasonPhrase(), message, path);
    }
}
