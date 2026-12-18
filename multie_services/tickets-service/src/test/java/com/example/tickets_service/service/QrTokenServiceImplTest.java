package com.example.tickets_service.service;

import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.dto.QrTokenClaims;
import com.example.tickets_service.exception.InvalidQrTokenException;
import com.example.tickets_service.service.impl.QrTokenServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class QrTokenServiceImplTest {

    private QrTokenService service;

    @BeforeEach
    void setUp() {
        QrTokenProperties properties = new QrTokenProperties();
        ReflectionTestUtils.setField(properties, "keyId", "test-key");
        ReflectionTestUtils.setField(properties, "issuer", "test-issuer");
        ReflectionTestUtils.setField(properties, "audience", "gate");
        ReflectionTestUtils.setField(properties, "clockSkewSeconds", 0L);
        ReflectionTestUtils.invokeMethod(properties, "initializeKeys");
        service = new QrTokenServiceImpl(properties);
    }

    @Test
    void issuesAndVerifiesSignedTokenWithoutPassengerData() {
        Instant from = Instant.now().minusSeconds(30);
        Instant until = Instant.now().plusSeconds(300);

        String token = service.issue(42L, "jti-42", from, until);
        QrTokenClaims claims = service.verify(token);

        assertEquals(42L, claims.bookingId());
        assertEquals("jti-42", claims.jti());
        assertFalse(token.contains("fullName"));
        assertFalse(token.contains("idNumber"));
    }

    @Test
    void rejectsTamperedToken() {
        String token = service.issue(42L, "jti-42",
                Instant.now().minusSeconds(30), Instant.now().plusSeconds(300));
        String tampered = token.substring(0, token.length() - 2) + "xx";

        assertThrows(InvalidQrTokenException.class, () -> service.verify(tampered));
    }
}
