package com.example.tickets_service.service.impl;

import com.example.tickets_service.dto.BookingRequest;
import com.example.tickets_service.dto.BookingResponse;
import com.example.tickets_service.dto.BookingIssueRequest;
import com.example.tickets_service.dto.PassengerBookingIssueRequest;
import com.example.tickets_service.dto.QrResponse;
import com.example.tickets_service.config.QrTokenProperties;
import com.example.tickets_service.entity.Booking;
import com.example.tickets_service.exception.NotFoundException;
import com.example.tickets_service.repository.BookingRepository;
import com.example.tickets_service.service.BookingService;
import com.example.tickets_service.service.QrTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final QrTokenService qrTokenService;
    private final QrTokenProperties qrTokenProperties;

    @Override
    public BookingResponse createBooking(BookingRequest request) {
        Booking booking = new Booking();
        
        booking.setOrderRefId(request.getOrderRefId());
        booking.setUserRefId(request.getUserRefId());
        booking.setScheduleRefId(request.getScheduleRefId());
        booking.setTicketRefId(request.getTicketRefId());
        
        booking.setPassengerName(request.getPassengerName());
        booking.setPassengerEmail(request.getPassengerEmail());
        booking.setPassengerPhone(request.getPassengerPhone());
        booking.setPassengerIdNumber(request.getPassengerIdNumber());
        
        booking.setSeatNumber(request.getSeatNumber());
        booking.setPrice(request.getPrice());
        
        // Generate unique ticket code
        String ticketCode = Booking.generateTicketCode(
            request.getScheduleRefId(), 
            request.getSeatNumber()
        );
        booking.setTicketCode(ticketCode);
        
        // Snapshot data
        booking.setTrainNumberSnapshot(request.getTrainNumberSnapshot());
        booking.setDepartureStationSnapshot(request.getDepartureStationSnapshot());
        booking.setArrivalStationSnapshot(request.getArrivalStationSnapshot());
        booking.setDepartureTimeSnapshot(request.getDepartureTimeSnapshot());
        booking.setArrivalTimeSnapshot(request.getArrivalTimeSnapshot());
        
        booking.setStatus(Booking.Status.confirmed);
        
        Booking saved = bookingRepository.save(booking);
        return mapToResponse(saved);
    }

    @Override
    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public BookingResponse getBookingById(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Booking not found with id: " + id));
        return mapToResponse(booking);
    }

    @Override
    public List<BookingResponse> getBookingsByUser(Integer userRefId) {
        return bookingRepository.findByUserRefIdOrderByBookingDateDesc(userRefId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<BookingResponse> getBookingsByOrder(Integer orderRefId) {
        return bookingRepository.findByOrderRefId(orderRefId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public BookingResponse getBookingByTicketCode(String ticketCode) {
        Booking booking = bookingRepository.findByTicketCode(ticketCode)
                .orElseThrow(() -> new NotFoundException("Booking not found with ticket code: " + ticketCode));
        return mapToResponse(booking);
    }

    @Override
    public BookingResponse cancelBooking(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Booking not found with id: " + id));
        
        booking.setStatus(Booking.Status.cancelled);
        Booking saved = bookingRepository.save(booking);
        return mapToResponse(saved);
    }

    @Override
    public void deleteBooking(Long id) {
        if (!bookingRepository.existsById(id)) {
            throw new NotFoundException("Booking not found with id: " + id);
        }
        bookingRepository.deleteById(id);
    }

    @Override
    @Transactional
    public List<BookingResponse> issueBookings(BookingIssueRequest request) {
        if (request == null || request.getOrderId() == null || request.getUserRefId() == null
                || request.getScheduleRefId() == null || request.getTicketRefId() == null
                || request.getPassengers() == null || request.getPassengers().isEmpty()) {
            throw new IllegalArgumentException("Order and passenger data are required");
        }

        List<BookingResponse> responses = new ArrayList<>();
        for (int position = 0; position < request.getPassengers().size(); position++) {
            PassengerBookingIssueRequest passenger = request.getPassengers().get(position);
            int passengerIndex = passenger.getPassengerIndex() != null
                    ? passenger.getPassengerIndex() : position;
            String issuanceKey = request.getOrderId() + ":" + passengerIndex;

            Booking booking = bookingRepository.findByIssuanceKey(issuanceKey)
                    .orElseGet(() -> createIssuedBooking(request, passenger, passengerIndex, issuanceKey));
            ensureQrMetadata(booking, request.getDepartureTimeSnapshot());
            responses.add(mapToResponse(booking, true));
        }
        return responses;
    }

    private Booking createIssuedBooking(BookingIssueRequest request,
                                        PassengerBookingIssueRequest passenger,
                                        int passengerIndex,
                                        String issuanceKey) {
        Booking booking = new Booking();
        booking.setOrderRefId(request.getOrderId());
        booking.setUserRefId(request.getUserRefId());
        booking.setScheduleRefId(request.getScheduleRefId());
        booking.setTicketRefId(request.getTicketRefId());
        booking.setPassengerIndex(passengerIndex);
        booking.setIssuanceKey(issuanceKey);
        booking.setPassengerName(requireText(passenger.getFullName(), "Passenger name is required"));
        booking.setPassengerEmail(passenger.getEmail());
        booking.setPassengerPhone(passenger.getPhoneNumber());
        booking.setPassengerIdNumber(passenger.getIdNumber());
        booking.setSeatNumber(passenger.getSeatNumber());
        booking.setPrice(passenger.getPrice());
        booking.setTicketCode(Booking.generateTicketCode(request.getScheduleRefId(), passenger.getSeatNumber()));
        booking.setTrainNumberSnapshot(request.getTrainNumberSnapshot());
        booking.setDepartureStationSnapshot(request.getDepartureStationSnapshot());
        booking.setArrivalStationSnapshot(request.getArrivalStationSnapshot());
        booking.setDepartureTimeSnapshot(request.getDepartureTimeSnapshot());
        booking.setArrivalTimeSnapshot(request.getArrivalTimeSnapshot());
        booking.setStatus(Booking.Status.confirmed);
        return bookingRepository.save(booking);
    }

    private void ensureQrMetadata(Booking booking, LocalDateTime departureTime) {
        if (booking.getQrJti() != null && booking.getQrValidFrom() != null && booking.getQrValidUntil() != null) {
            return;
        }

        LocalDateTime departure = departureTime != null
                ? departureTime
                : booking.getDepartureTimeSnapshot();
        if (departure == null) {
            throw new IllegalArgumentException("Departure time is required to issue a QR");
        }

        booking.setQrJti(UUID.randomUUID().toString());
        booking.setQrValidFrom(departure.minusMinutes(qrTokenProperties.getScanEarlyMinutes()));
        booking.setQrValidUntil(departure.plusMinutes(qrTokenProperties.getScanLateMinutes()));
        booking.setIssuedAt(LocalDateTime.now());
        bookingRepository.save(booking);
    }

    @Override
    @Transactional
    public List<BookingResponse> getBookingsByOrderForUser(Integer orderRefId, Integer userRefId, boolean admin) {
        List<Booking> bookings = bookingRepository.findByOrderRefId(orderRefId);
        if (!admin && bookings.stream().anyMatch(booking -> !booking.getUserRefId().equals(userRefId))) {
            throw new org.springframework.security.access.AccessDeniedException("Booking does not belong to user");
        }
        return bookings.stream().map(booking -> mapToResponse(booking, false)).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public QrResponse getQrForUser(Long bookingId, Integer userRefId, boolean admin) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new NotFoundException("Booking not found with id: " + bookingId));
        if (!admin && !booking.getUserRefId().equals(userRefId)) {
            throw new org.springframework.security.access.AccessDeniedException("Booking does not belong to user");
        }
        if (booking.getStatus() == Booking.Status.cancelled || booking.getStatus() == Booking.Status.expired
                || booking.getUsedAt() != null) {
            throw new IllegalStateException("QR is not available for this booking status");
        }
        ensureQrMetadata(booking, booking.getDepartureTimeSnapshot());
        String token = qrTokenService.issue(
                booking.getId(),
                booking.getQrJti(),
                booking.getQrValidFrom().atZone(ZoneId.systemDefault()).toInstant(),
                booking.getQrValidUntil().atZone(ZoneId.systemDefault()).toInstant());
        return new QrResponse(booking.getId(), booking.getTicketCode(), token,
                booking.getStatus().name(), booking.getQrValidFrom(), booking.getQrValidUntil());
    }

    // Helper: Map Entity -> Response
    private BookingResponse mapToResponse(Booking entity) {
        BookingResponse response = new BookingResponse();
        
        response.setId(entity.getId());
        response.setOrderRefId(entity.getOrderRefId());
        response.setUserRefId(entity.getUserRefId());
        response.setScheduleRefId(entity.getScheduleRefId());
        response.setTicketRefId(entity.getTicketRefId());
        
        response.setPassengerName(entity.getPassengerName());
        response.setPassengerEmail(entity.getPassengerEmail());
        response.setPassengerPhone(entity.getPassengerPhone());
        response.setPassengerIdNumber(entity.getPassengerIdNumber());
        
        response.setSeatNumber(entity.getSeatNumber());
        response.setTicketCode(entity.getTicketCode());
        response.setPrice(entity.getPrice());
        
        response.setTrainNumberSnapshot(entity.getTrainNumberSnapshot());
        response.setDepartureStationSnapshot(entity.getDepartureStationSnapshot());
        response.setArrivalStationSnapshot(entity.getArrivalStationSnapshot());
        response.setDepartureTimeSnapshot(entity.getDepartureTimeSnapshot());
        response.setArrivalTimeSnapshot(entity.getArrivalTimeSnapshot());
        response.setPassengerIndex(entity.getPassengerIndex());
        response.setIssuanceKey(entity.getIssuanceKey());
        response.setQrJti(entity.getQrJti());
        response.setQrValidFrom(entity.getQrValidFrom());
        response.setQrValidUntil(entity.getQrValidUntil());
        response.setIssuedAt(entity.getIssuedAt());
        response.setUsedAt(entity.getUsedAt());
        response.setUsedGateId(entity.getUsedGateId());
        
        response.setStatus(entity.getStatus() != null ? entity.getStatus().name() : null);
        response.setBookingDate(entity.getBookingDate());
        response.setCreatedAt(entity.getCreatedAt());
        
        return response;
    }

    private BookingResponse mapToResponse(Booking entity, boolean includeQr) {
        BookingResponse response = mapToResponse(entity);
        if (includeQr && entity.getQrJti() != null && entity.getQrValidFrom() != null && entity.getQrValidUntil() != null) {
            response.setQrToken(qrTokenService.issue(
                    entity.getId(),
                    entity.getQrJti(),
                    entity.getQrValidFrom().atZone(ZoneId.systemDefault()).toInstant(),
                    entity.getQrValidUntil().atZone(ZoneId.systemDefault()).toInstant()));
        }
        return response;
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value;
    }
}
