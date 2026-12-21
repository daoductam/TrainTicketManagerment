package com.example.tickets_service.service.impl;

import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.dto.QrTokenClaims;
import com.example.tickets_service.exception.InvalidQrTokenException;
import com.example.tickets_service.service.QrTokenService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.SignatureException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Date;

@Service
@RequiredArgsConstructor
public class QrTokenServiceImpl implements QrTokenService {

    private final QrTokenProperties properties;

    @Override
    public String issue(Long bookingId, String jti, Instant validFrom, Instant validUntil) {
        if (bookingId == null || jti == null || validFrom == null || validUntil == null
                || !validFrom.isBefore(validUntil)) {
            throw new IllegalArgumentException("Invalid QR issuance arguments");
        }

        return Jwts.builder()
                .setIssuer(properties.getIssuer())
                .setAudience(properties.getAudience())
                .setSubject(String.valueOf(bookingId))
                .setId(jti)
                .setIssuedAt(new Date())
                .setNotBefore(Date.from(validFrom))
                .setExpiration(Date.from(validUntil))
                .setHeaderParam("kid", properties.getKeyId())
                .signWith(properties.getPrivateKey(), SignatureAlgorithm.RS256)
                .compact();
    }

    @Override
    public QrTokenClaims verify(String token) {
        if (token == null || token.isBlank()) {
            throw new InvalidQrTokenException("QR token is empty");
        }

        try {
            var parsed = Jwts.parserBuilder()
                    .setSigningKey(properties.getPublicKey())
                    .setAllowedClockSkewSeconds(properties.getClockSkewSeconds())
                    .requireIssuer(properties.getIssuer())
                    .requireAudience(properties.getAudience())
                    .build()
                    .parseClaimsJws(token);
            Claims claims = parsed.getBody();

            String keyId = parsed.getHeader().getKeyId();
            if (properties.getKeyId() != null && !properties.getKeyId().equals(keyId)) {
                throw new InvalidQrTokenException("QR key id is invalid");
            }

            Long bookingId;
            try {
                bookingId = Long.valueOf(claims.getSubject());
            } catch (NumberFormatException ex) {
                throw new InvalidQrTokenException("QR token subject is invalid", ex);
            }

            if (claims.getId() == null || claims.getId().isBlank()) {
                throw new InvalidQrTokenException("QR token id is missing");
            }

            return new QrTokenClaims(
                    bookingId,
                    claims.getId(),
                    claims.getNotBefore().toInstant(),
                    claims.getExpiration().toInstant());
        } catch (InvalidQrTokenException ex) {
            throw ex;
        } catch (SignatureException ex) {
            throw new InvalidQrTokenException("QR signature is invalid", ex);
        } catch (Exception ex) {
            throw new InvalidQrTokenException("QR token is invalid or expired", ex);
        }
    }
}
