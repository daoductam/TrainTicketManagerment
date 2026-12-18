package com.example.tickets_service.service;

import com.example.tickets_service.dto.QrTokenClaims;

import java.time.Instant;

public interface QrTokenService {
    String issue(Long bookingId, String jti, Instant validFrom, Instant validUntil);

    QrTokenClaims verify(String token);
}
