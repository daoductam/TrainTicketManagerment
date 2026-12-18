package com.example.tickets_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class QrResponse {
    private Long bookingId;
    private String ticketCode;
    private String qrToken;
    private String status;
    private LocalDateTime validFrom;
    private LocalDateTime validUntil;
}
