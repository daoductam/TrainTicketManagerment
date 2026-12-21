package com.example.tickets_service.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class BookingIssueRequest {
    private Integer orderId;
    private Integer userRefId;
    private Long scheduleRefId;
    private Long ticketRefId;
    private List<PassengerBookingIssueRequest> passengers;
    private String trainNumberSnapshot;
    private String departureStationSnapshot;
    private String arrivalStationSnapshot;
    private LocalDateTime departureTimeSnapshot;
    private LocalDateTime arrivalTimeSnapshot;
}
