package com.example.tickets_service.controller;

import com.example.tickets_service.dto.BookingRequest;
import com.example.tickets_service.dto.BookingResponse;
import com.example.tickets_service.dto.BookingIssueRequest;
import com.example.tickets_service.dto.BookingIssueResponse;
import com.example.tickets_service.dto.QrResponse;
import com.example.tickets_service.config.JwtUserPrincipal;
import com.example.tickets_service.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @Value("${gate.internal-service-token:change-me-in-local}")
    private String internalServiceToken;

    @PostMapping("/issue")
    public ResponseEntity<?> issue(@RequestHeader(value = "X-Internal-Service-Token", required = false) String token,
                                   @RequestBody BookingIssueRequest request) {
        if (token == null || !MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                internalServiceToken.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(401).body(java.util.Map.of("error", "Invalid internal service token"));
        }
        return ResponseEntity.ok(new BookingIssueResponse(bookingService.issueBookings(request)));
    }

    // 1. Create Booking - USER và ADMIN
    @PostMapping("/create")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<BookingResponse> create(@RequestBody BookingRequest request) {
        return ResponseEntity.ok(bookingService.createBooking(request));
    }

    // 2. Get All Bookings - ADMIN only
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<BookingResponse>> getAll() {
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    // 3. Get Booking By ID - USER và ADMIN
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<BookingResponse> getById(@PathVariable Long id, Authentication authentication) {
        BookingResponse response = bookingService.getBookingById(id);
        assertOwnerOrAdmin(response.getUserRefId(), authentication);
        return ResponseEntity.ok(response);
    }

    // 4. Get My Bookings - USER và ADMIN
    @GetMapping("/user/{userRefId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<List<BookingResponse>> getByUser(@PathVariable Integer userRefId, Authentication authentication) {
        assertOwnerOrAdmin(userRefId, authentication);
        return ResponseEntity.ok(bookingService.getBookingsByUser(userRefId));
    }

    // 5. Get Bookings By Order - USER và ADMIN
    @GetMapping("/order/{orderRefId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<List<BookingResponse>> getByOrder(@PathVariable Integer orderRefId, Authentication authentication) {
        JwtUserPrincipal principal = principal(authentication);
        boolean admin = isAdmin(authentication);
        return ResponseEntity.ok(bookingService.getBookingsByOrderForUser(orderRefId,
                principal != null ? principal.getUserId() : null, admin));
    }

    @GetMapping("/{id}/qr")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<QrResponse> getQr(@PathVariable Long id, Authentication authentication) {
        JwtUserPrincipal principal = principal(authentication);
        return ResponseEntity.ok(bookingService.getQrForUser(id,
                principal != null ? principal.getUserId() : null,
                isAdmin(authentication)));
    }

    // 6. Get Booking By Ticket Code - ADMIN/GATE_OPERATOR only (legacy check-in)
    @GetMapping("/ticket-code/{ticketCode}")
    @PreAuthorize("hasAnyRole('ADMIN', 'GATE_OPERATOR')")
    public ResponseEntity<BookingResponse> getByTicketCode(@PathVariable String ticketCode) {
        return ResponseEntity.ok(bookingService.getBookingByTicketCode(ticketCode));
    }

    // 7. Cancel Booking - USER và ADMIN
    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<BookingResponse> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.cancelBooking(id));
    }

    // 8. Delete Booking - ADMIN only
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> delete(@PathVariable Long id) {
        bookingService.deleteBooking(id);
        return ResponseEntity.ok("Booking deleted successfully");
    }

    private void assertOwnerOrAdmin(Integer ownerId, Authentication authentication) {
        if (isAdmin(authentication)) {
            return;
        }
        JwtUserPrincipal principal = principal(authentication);
        if (ownerId == null || principal.getUserId() == null || !ownerId.equals(principal.getUserId())) {
            throw new AccessDeniedException("Booking does not belong to user");
        }
    }

    private JwtUserPrincipal principal(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtUserPrincipal)) {
            throw new AccessDeniedException("Authentication required");
        }
        return (JwtUserPrincipal) authentication.getPrincipal();
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}
