package com.example.tickets_service.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Table(name = "gate_events", uniqueConstraints = {
        @UniqueConstraint(name = "uk_gate_events_device_idempotency", columnNames = {"device_id", "idempotency_key"})
}, indexes = {
        @Index(name = "idx_gate_events_booking_received", columnList = "booking_id,received_at"),
        @Index(name = "idx_gate_events_jti_received", columnList = "qr_jti,received_at")
})
@Data
public class GateEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id")
    private Long bookingId;

    @Column(name = "qr_jti", length = 100)
    private String qrJti;

    @Column(name = "gate_id", nullable = false, length = 100)
    private String gateId;

    @Column(name = "device_id", nullable = false, length = 100)
    private String deviceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", nullable = false, length = 20)
    private GateScanMode mode;

    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Column(name = "scanned_at", nullable = false)
    private LocalDateTime scannedAt;

    @Column(name = "received_at", nullable = false)
    private LocalDateTime receivedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, length = 30)
    private GateDecision decision;

    @Column(name = "reason", length = 255)
    private String reason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public enum GateScanMode {
        ONLINE, OFFLINE
    }

    public enum GateDecision {
        ACCEPTED, ACCEPTED_OFFLINE, ALREADY_USED, CANCELLED, EXPIRED, INVALID, CONFLICT, DUPLICATE
    }
}
