package com.example.tickets_service.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class PassengerBookingIssueRequest {
    private Integer passengerIndex;
    private String fullName;
    private String email;
    private String phoneNumber;
    private String idNumber;
    private String seatNumber;
    private BigDecimal price;
}
