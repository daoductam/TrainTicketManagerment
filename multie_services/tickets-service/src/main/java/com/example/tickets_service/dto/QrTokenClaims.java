package com.example.tickets_service.dto;

import java.time.Instant;

public record QrTokenClaims(
        Long bookingId,
        String jti,
        Instant validFrom,
        Instant validUntil) {
}
