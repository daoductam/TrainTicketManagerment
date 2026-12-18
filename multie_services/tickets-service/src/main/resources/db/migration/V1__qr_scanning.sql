-- QR scanning schema. The current local profile still uses ddl-auto=update;
-- production deployments should run this migration before enabling Gate UI.

ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS arrival_time_snapshot DATETIME NULL,
    ADD COLUMN IF NOT EXISTS issuance_key VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS passenger_index INT NULL,
    ADD COLUMN IF NOT EXISTS qr_jti VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS qr_valid_from DATETIME NULL,
    ADD COLUMN IF NOT EXISTS qr_valid_until DATETIME NULL,
    ADD COLUMN IF NOT EXISTS issued_at DATETIME NULL,
    ADD COLUMN IF NOT EXISTS used_at DATETIME NULL,
    ADD COLUMN IF NOT EXISTS used_gate_id VARCHAR(100) NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uk_bookings_issuance_key ON bookings (issuance_key);
CREATE UNIQUE INDEX IF NOT EXISTS uk_bookings_qr_jti ON bookings (qr_jti);
CREATE INDEX IF NOT EXISTS idx_bookings_qr_jti ON bookings (qr_jti);

CREATE TABLE IF NOT EXISTS gate_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    booking_id BIGINT NULL,
    qr_jti VARCHAR(100) NULL,
    gate_id VARCHAR(100) NOT NULL,
    device_id VARCHAR(100) NOT NULL,
    mode VARCHAR(20) NOT NULL,
    idempotency_key VARCHAR(100) NOT NULL,
    scanned_at DATETIME NOT NULL,
    received_at DATETIME NOT NULL,
    decision VARCHAR(30) NOT NULL,
    reason VARCHAR(255) NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_gate_events_device_idempotency (device_id, idempotency_key),
    KEY idx_gate_events_booking_received (booking_id, received_at),
    KEY idx_gate_events_jti_received (qr_jti, received_at)
);
