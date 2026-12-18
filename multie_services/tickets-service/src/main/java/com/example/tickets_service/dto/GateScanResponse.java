package com.example.tickets_service.dto;

import com.example.tickets_service.entity.GateEvent;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class GateScanResponse {
    private Long scanId;
    private String idempotencyKey;
    private GateEvent.GateDecision decision;
    private Long bookingId;
    private String gateId;
    private LocalDateTime receivedAt;
    private String reasonCode;
    private String message;
}
