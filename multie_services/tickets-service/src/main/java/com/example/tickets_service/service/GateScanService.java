package com.example.tickets_service.service;

import com.example.tickets_service.dto.GateScanRequest;
import com.example.tickets_service.dto.GateScanResponse;

public interface GateScanService {
    GateScanResponse scan(GateScanRequest request);
}
