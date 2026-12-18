package com.example.orders_service.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class BookingIssueRequest {
    private Integer orderId;
    private Integer userRefId;
    private Long scheduleRefId;
    private Long ticketRefId;
    private List<PassengerBookingIssue> passengers;
    private String trainNumberSnapshot;
    private String departureStationSnapshot;
    private String arrivalStationSnapshot;
    private LocalDateTime departureTimeSnapshot;
    private LocalDateTime arrivalTimeSnapshot;

    @Data
    public static class PassengerBookingIssue {
        private Integer passengerIndex;
        private String fullName;
        private String email;
        private String phoneNumber;
        private String idNumber;
        private String seatNumber;
        private BigDecimal price;
    }
}
