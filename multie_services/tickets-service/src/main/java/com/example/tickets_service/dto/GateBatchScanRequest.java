package com.example.tickets_service.dto;

import lombok.Data;

import java.util.List;

@Data
public class GateBatchScanRequest {
    private List<GateScanRequest> scans;
}
