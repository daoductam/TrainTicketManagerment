package com.example.tickets_service.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class BookingResponse {
    private Long id;
    private Integer orderRefId;
    private Integer userRefId;
    private Long scheduleRefId;
    private Long ticketRefId;
    private String passengerName;
    private String passengerEmail;
    private String passengerPhone;
    private String passengerIdNumber;
    private String seatNumber;
    private String ticketCode;
    private BigDecimal price;
    private String trainNumberSnapshot;
    private String departureStationSnapshot;
    private String arrivalStationSnapshot;
    private LocalDateTime departureTimeSnapshot;
    private LocalDateTime arrivalTimeSnapshot;
    private Integer passengerIndex;
    private String issuanceKey;
    private String qrJti;
    private String qrToken;
    private LocalDateTime qrValidFrom;
    private LocalDateTime qrValidUntil;
    private LocalDateTime issuedAt;
    private LocalDateTime usedAt;
    private String usedGateId;
    private String status;
    private LocalDateTime bookingDate;
    private LocalDateTime createdAt;
}
