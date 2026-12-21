package com.example.tickets_service.repository;

import com.example.tickets_service.entity.GateEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GateEventRepository extends JpaRepository<GateEvent, Long> {
    Optional<GateEvent> findByDeviceIdAndIdempotencyKey(String deviceId, String idempotencyKey);

    Optional<GateEvent> findFirstByBookingIdOrderByReceivedAtAscIdAsc(Long bookingId);
}
