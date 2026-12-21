package com.example.tickets_service.service.impl;

import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.dto.GateScanRequest;
import com.example.tickets_service.dto.GateScanResponse;
import com.example.tickets_service.dto.QrTokenClaims;
import com.example.tickets_service.entity.Booking;
import com.example.tickets_service.entity.GateEvent;
import com.example.tickets_service.exception.InvalidQrTokenException;
import com.example.tickets_service.repository.BookingRepository;
import com.example.tickets_service.repository.GateEventRepository;
import com.example.tickets_service.service.GateScanService;
import com.example.tickets_service.service.QrTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class GateScanServiceImpl implements GateScanService {

    private final BookingRepository bookingRepository;
    private final GateEventRepository gateEventRepository;
    private final QrTokenService qrTokenService;
    private final QrTokenProperties qrTokenProperties;

    @Value("${gate.batch-max-size:100}")
    private int batchMaxSize;

    @Override
    @Transactional
    public GateScanResponse scan(GateScanRequest request) {
        validateRequest(request);
        GateEvent.GateScanMode mode = parseMode(request.getMode());
        LocalDateTime receivedAt = LocalDateTime.now();
        LocalDateTime scannedAt = request.getScannedAt() != null ? request.getScannedAt() : receivedAt;

        var existing = gateEventRepository.findByDeviceIdAndIdempotencyKey(
                request.getDeviceId(), request.getIdempotencyKey());
        if (existing.isPresent()) {
            GateEvent event = existing.get();
            return toResponse(event, GateEvent.GateDecision.DUPLICATE, "DUPLICATE", "Scan đã được xử lý trước đó");
        }

        QrTokenClaims claims;
        try {
            claims = qrTokenService.verify(request.getQrToken());
        } catch (InvalidQrTokenException ex) {
            GateEvent.GateDecision decision = ex.getMessage() != null
                    && ex.getMessage().toLowerCase(Locale.ROOT).contains("expired")
                    ? GateEvent.GateDecision.EXPIRED : GateEvent.GateDecision.INVALID;
            GateEvent event = saveEvent(null, null, request, mode, scannedAt, receivedAt, decision, decision.name());
            return toResponse(event, decision, decision.name(), "QR không hợp lệ hoặc đã hết hạn");
        }

        Booking booking = bookingRepository.findByQrJti(claims.jti()).orElse(null);
        if (booking == null || !claims.bookingId().equals(booking.getId())) {
            GateEvent event = saveEvent(booking != null ? booking.getId() : claims.bookingId(),
                    claims.jti(), request, mode, scannedAt, receivedAt,
                    GateEvent.GateDecision.INVALID, "QR_BOOKING_MISMATCH");
            return toResponse(event, GateEvent.GateDecision.INVALID, "QR_BOOKING_MISMATCH", "QR không khớp vé");
        }

        // Acquire the row lock before making the used/not-used decision.
        booking = bookingRepository.findByIdForUpdate(booking.getId()).orElse(booking);
        GateEvent.GateDecision decision;
        String reason;
        String message;

        if (booking.getStatus() == Booking.Status.cancelled) {
            decision = GateEvent.GateDecision.CANCELLED;
            reason = "BOOKING_CANCELLED";
            message = "Vé đã bị hủy";
        } else if (booking.getStatus() == Booking.Status.expired
                || scannedAt.isBefore(booking.getQrValidFrom())
                || scannedAt.isAfter(booking.getQrValidUntil())) {
            decision = GateEvent.GateDecision.EXPIRED;
            reason = "QR_OUTSIDE_VALID_WINDOW";
            message = "QR chưa có hiệu lực hoặc đã hết hạn";
        } else if (booking.getStatus() == Booking.Status.used || booking.getUsedAt() != null) {
            decision = mode == GateEvent.GateScanMode.OFFLINE
                    ? GateEvent.GateDecision.CONFLICT : GateEvent.GateDecision.ALREADY_USED;
            reason = "BOOKING_ALREADY_USED";
            message = mode == GateEvent.GateScanMode.OFFLINE
                    ? "Scan offline bị xung đột với event đã nhận trước" : "Vé đã được sử dụng";
        } else if (booking.getStatus() != Booking.Status.confirmed) {
            decision = GateEvent.GateDecision.INVALID;
            reason = "BOOKING_NOT_CONFIRMED";
            message = "Vé chưa ở trạng thái xác nhận";
        } else {
            booking.setStatus(Booking.Status.used);
            booking.setUsedAt(receivedAt);
            booking.setUsedGateId(request.getGateId());
            bookingRepository.save(booking);
            decision = mode == GateEvent.GateScanMode.OFFLINE
                    ? GateEvent.GateDecision.ACCEPTED_OFFLINE : GateEvent.GateDecision.ACCEPTED;
            reason = null;
            message = mode == GateEvent.GateScanMode.OFFLINE ? "Đã đồng bộ scan offline" : "Vé hợp lệ";
        }

        GateEvent event = saveEvent(booking.getId(), claims.jti(), request, mode,
                scannedAt, receivedAt, decision, reason);
        return toResponse(event, decision, reason, message);
    }

    private GateEvent saveEvent(Long bookingId, String jti, GateScanRequest request,
                                GateEvent.GateScanMode mode, LocalDateTime scannedAt,
                                LocalDateTime receivedAt, GateEvent.GateDecision decision,
                                String reason) {
        GateEvent event = new GateEvent();
        event.setBookingId(bookingId);
        event.setQrJti(jti);
        event.setGateId(request.getGateId());
        event.setDeviceId(request.getDeviceId());
        event.setMode(mode);
        event.setIdempotencyKey(request.getIdempotencyKey());
        event.setScannedAt(scannedAt);
        event.setReceivedAt(receivedAt);
        event.setDecision(decision);
        event.setReason(reason);
        event.setCreatedAt(receivedAt);
        return gateEventRepository.save(event);
    }

    private GateScanResponse toResponse(GateEvent event, GateEvent.GateDecision decision,
                                        String reason, String message) {
        return new GateScanResponse(event.getId(), event.getIdempotencyKey(), decision, event.getBookingId(), event.getGateId(),
                event.getReceivedAt(), reason, message);
    }

    private void validateRequest(GateScanRequest request) {
        if (request == null || blank(request.getQrToken()) || blank(request.getGateId())
                || blank(request.getDeviceId()) || blank(request.getIdempotencyKey())) {
            throw new IllegalArgumentException("qrToken, gateId, deviceId and idempotencyKey are required");
        }
        if (request.getQrToken().length() > 4096 || request.getIdempotencyKey().length() > 100) {
            throw new IllegalArgumentException("Scan payload is too large");
        }
        if (request.getScannedAt() != null && request.getScannedAt().isAfter(LocalDateTime.now()
                .plusSeconds(qrTokenProperties.getMaxDeviceClockSkewSeconds()))) {
            throw new IllegalArgumentException("scannedAt is too far in the future");
        }
    }

    private GateEvent.GateScanMode parseMode(String value) {
        if (value == null || value.isBlank()) {
            return GateEvent.GateScanMode.ONLINE;
        }
        try {
            return GateEvent.GateScanMode.valueOf(value.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("mode must be ONLINE or OFFLINE");
        }
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
