package com.example.tickets_service.controller;

import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.dto.GateBatchScanRequest;
import com.example.tickets_service.dto.GateBatchScanResponse;
import com.example.tickets_service.dto.GateConfigResponse;
import com.example.tickets_service.dto.GateScanRequest;
import com.example.tickets_service.dto.GateScanResponse;
import com.example.tickets_service.service.GateScanService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gate")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'GATE_OPERATOR')")
public class GateController {

    private final GateScanService gateScanService;
    private final QrTokenProperties qrTokenProperties;

    @Value("${gate.batch-max-size:100}")
    private int batchMaxSize;

    @Value("${gate.config-cache-ttl-seconds:3600}")
    private long cacheTtlSeconds;

    @PostMapping("/scans")
    public ResponseEntity<GateScanResponse> scan(@RequestBody GateScanRequest request) {
        return ResponseEntity.ok(gateScanService.scan(request));
    }

    @PostMapping("/scans/batch")
    public ResponseEntity<GateBatchScanResponse> scanBatch(@RequestBody GateBatchScanRequest request) {
        List<GateScanRequest> scans = request != null ? request.getScans() : null;
        if (scans == null || scans.isEmpty() || scans.size() > batchMaxSize) {
            throw new IllegalArgumentException("Batch must contain between 1 and " + batchMaxSize + " scans");
        }
        return ResponseEntity.ok(new GateBatchScanResponse(scans.stream()
                .map(gateScanService::scan)
                .toList()));
    }

    @GetMapping("/config")
    public ResponseEntity<GateConfigResponse> config() {
        return ResponseEntity.ok(new GateConfigResponse(
                qrTokenProperties.getKeyId(),
                qrTokenProperties.publicKeyPem(),
                qrTokenProperties.getIssuer(),
                qrTokenProperties.getAudience(),
                cacheTtlSeconds,
                qrTokenProperties.getMaxDeviceClockSkewSeconds(),
                batchMaxSize));
    }
}
