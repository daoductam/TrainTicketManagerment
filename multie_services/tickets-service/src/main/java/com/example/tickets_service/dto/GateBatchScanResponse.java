package com.example.tickets_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class GateBatchScanResponse {
    private List<GateScanResponse> results;
}
