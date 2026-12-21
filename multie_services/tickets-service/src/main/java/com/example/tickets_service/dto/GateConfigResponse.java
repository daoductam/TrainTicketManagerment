package com.example.tickets_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class GateConfigResponse {
    private String keyId;
    private String publicKeyPem;
    private String issuer;
    private String audience;
    private long cacheTtlSeconds;
    private long maxDeviceClockSkewSeconds;
    private int batchMaxSize;
}
