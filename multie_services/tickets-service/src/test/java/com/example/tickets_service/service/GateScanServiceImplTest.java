package com.example.tickets_service.service;

import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.dto.GateScanRequest;
import com.example.tickets_service.dto.GateScanResponse;
import com.example.tickets_service.dto.QrTokenClaims;
import com.example.tickets_service.entity.Booking;
import com.example.tickets_service.entity.GateEvent;
import com.example.tickets_service.repository.BookingRepository;
import com.example.tickets_service.repository.GateEventRepository;
import com.example.tickets_service.service.impl.GateScanServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GateScanServiceImplTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private GateEventRepository gateEventRepository;
    @Mock
    private QrTokenService qrTokenService;
    @Mock
    private QrTokenProperties qrTokenProperties;

    private GateScanService service;
    private Booking booking;

    @BeforeEach
    void setUp() {
        service = new GateScanServiceImpl(bookingRepository, gateEventRepository, qrTokenService, qrTokenProperties);
        booking = new Booking();
        booking.setId(42L);
        booking.setQrJti("jti-42");
        booking.setQrValidFrom(LocalDateTime.now().minusMinutes(10));
        booking.setQrValidUntil(LocalDateTime.now().plusMinutes(10));
        booking.setStatus(Booking.Status.confirmed);
        when(qrTokenProperties.getMaxDeviceClockSkewSeconds()).thenReturn(300L);
        when(qrTokenService.verify("signed-token"))
                .thenReturn(new QrTokenClaims(42L, "jti-42", Instant.now().minusSeconds(600), Instant.now().plusSeconds(600)));
        when(bookingRepository.findByQrJti("jti-42")).thenReturn(Optional.of(booking));
        when(bookingRepository.findByIdForUpdate(42L)).thenReturn(Optional.of(booking));
        when(gateEventRepository.findByDeviceIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(gateEventRepository.save(any(GateEvent.class))).thenAnswer(invocation -> {
            GateEvent event = invocation.getArgument(0);
            if (event.getId() == null) event.setId(1L);
            return event;
        });
    }

    @Test
    void acceptsFirstScanAndRejectsSecondScanAsAlreadyUsed() {
        GateScanResponse first = service.scan(request("first"));
        GateScanResponse second = service.scan(request("second"));

        assertEquals(GateEvent.GateDecision.ACCEPTED, first.getDecision());
        assertEquals(GateEvent.GateDecision.ALREADY_USED, second.getDecision());
        assertEquals(Booking.Status.used, booking.getStatus());
        assertEquals("GATE-01", booking.getUsedGateId());
        verify(bookingRepository, times(1)).save(booking);
        verify(gateEventRepository, times(2)).save(any(GateEvent.class));
    }

    private GateScanRequest request(String idempotencyKey) {
        GateScanRequest request = new GateScanRequest();
        request.setQrToken("signed-token");
        request.setGateId("GATE-01");
        request.setDeviceId("DEVICE-01");
        request.setIdempotencyKey(idempotencyKey);
        request.setMode("ONLINE");
        request.setScannedAt(LocalDateTime.now());
        return request;
    }
}
