package com.example.tickets_service.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class GateScanRequest {
    private String qrToken;
    private String gateId;
    private String deviceId;
    private String idempotencyKey;
    private String mode;
    private LocalDateTime scannedAt;
}
