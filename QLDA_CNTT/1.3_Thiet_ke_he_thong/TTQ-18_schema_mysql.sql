-- =====================================================================
-- VQR-2026-NGHN | TTQ-18 | Kịch bản tạo cấu trúc dữ liệu | phiên bản 1.0
-- Hệ quản trị: MySQL 8.0.16 trở lên (InnoDB, CHECK, cột sinh STORED)
-- Thời gian lưu theo UTC; ứng dụng hiển thị theo Asia/Bangkok
-- =====================================================================
SET NAMES utf8mb4;
SET time_zone = '+00:00';
CREATE DATABASE IF NOT EXISTS vqr_nghn CHARACTER SET utf8mb4 COLLATE utf8mb4_vi_0900_ai_ci;
USE vqr_nghn;

-- station: Danh mục ga thuộc đoạn khai thác
CREATE TABLE station (
  station_id               VARCHAR(10) NOT NULL,
  name                     VARCHAR(100) NOT NULL,
  sequence_no              TINYINT UNSIGNED NOT NULL,
  status                   ENUM('ACTIVE','SUSPENDED','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  sellable                 TINYINT(1) NOT NULL DEFAULT 1,
  row_version              INT UNSIGNED NOT NULL DEFAULT 0,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (station_id),
  UNIQUE KEY uq_station_sequence (sequence_no)
) ENGINE=InnoDB;

-- staff_account: Tài khoản nhân viên và quản trị
CREATE TABLE staff_account (
  account_id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username                 VARCHAR(50) NOT NULL,
  full_name                VARCHAR(100) NOT NULL,
  password_hash            VARCHAR(255) NOT NULL,
  status                   ENUM('ACTIVE','LOCKED','DISABLED') NOT NULL DEFAULT 'ACTIVE',
  failed_login_count       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until             DATETIME(3) NULL,
  password_changed_at      DATETIME(3) NULL,
  row_version              INT UNSIGNED NOT NULL DEFAULT 0,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (account_id),
  UNIQUE KEY uq_staff_username (username)
) ENGINE=InnoDB;

-- staff_role: Danh mục vai trò
CREATE TABLE staff_role (
  role_code                VARCHAR(30) NOT NULL,
  name                     VARCHAR(100) NOT NULL,
  description              VARCHAR(255) NULL,
  PRIMARY KEY (role_code)
) ENGINE=InnoDB;

-- account_role: Gán vai trò cho tài khoản
CREATE TABLE account_role (
  account_id               INT UNSIGNED NOT NULL,
  role_code                VARCHAR(30) NOT NULL,
  granted_by               INT UNSIGNED NULL,
  granted_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (account_id, role_code),
  CONSTRAINT fk_account_role_account_id FOREIGN KEY (account_id) REFERENCES staff_account(account_id),
  CONSTRAINT fk_account_role_role_code FOREIGN KEY (role_code) REFERENCES staff_role(role_code),
  CONSTRAINT fk_account_role_granted_by FOREIGN KEY (granted_by) REFERENCES staff_account(account_id)
) ENGINE=InnoDB;

-- account_station: Phạm vi ga của tài khoản
CREATE TABLE account_station (
  account_id               INT UNSIGNED NOT NULL,
  station_id               VARCHAR(10) NOT NULL,
  granted_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (account_id, station_id),
  CONSTRAINT fk_account_station_account_id FOREIGN KEY (account_id) REFERENCES staff_account(account_id),
  CONSTRAINT fk_account_station_station_id FOREIGN KEY (station_id) REFERENCES station(station_id)
) ENGINE=InnoDB;

-- kiosk: Thiết bị kiosk đăng ký tại ga
CREATE TABLE kiosk (
  kiosk_id                 VARCHAR(20) NOT NULL,
  station_id               VARCHAR(10) NOT NULL,
  label                    VARCHAR(100) NOT NULL,
  status                   ENUM('ACTIVE','DISABLED') NOT NULL DEFAULT 'DISABLED',
  credential_hash          VARCHAR(255) NOT NULL,
  last_seen_at             DATETIME(3) NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (kiosk_id),
  KEY ix_kiosk_station (station_id),
  CONSTRAINT fk_kiosk_station_id FOREIGN KEY (station_id) REFERENCES station(station_id)
) ENGINE=InnoDB;

-- scanner_device: Thiết bị hoặc máy soát vé
CREATE TABLE scanner_device (
  device_id                VARCHAR(20) NOT NULL,
  station_id               VARCHAR(10) NOT NULL,
  direction                ENUM('IN','OUT') NOT NULL,
  device_type              ENUM('READER','WEBCAM') NOT NULL,
  status                   ENUM('ACTIVE','DISABLED') NOT NULL DEFAULT 'DISABLED',
  credential_hash          VARCHAR(255) NOT NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (device_id),
  KEY ix_device_station (station_id),
  CONSTRAINT fk_scanner_device_station_id FOREIGN KEY (station_id) REFERENCES station(station_id)
) ENGINE=InnoDB;

-- fare_version: Phiên bản bảng giá
CREATE TABLE fare_version (
  fare_version_id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  version_code             VARCHAR(30) NOT NULL,
  effective_from           DATETIME(3) NOT NULL,
  effective_to             DATETIME(3) NULL,
  status                   ENUM('DRAFT','APPROVED','RETIRED') NOT NULL DEFAULT 'DRAFT',
  source_note              VARCHAR(255) NULL,
  created_by               INT UNSIGNED NULL,
  approved_by              INT UNSIGNED NULL,
  approved_at              DATETIME(3) NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (fare_version_id),
  UNIQUE KEY uq_fare_version_code (version_code),
  KEY ix_fare_version_effective (status, effective_from),
  CONSTRAINT ck_fare_version_period CHECK (effective_to IS NULL OR effective_to > effective_from),
  CONSTRAINT ck_fare_version_approval CHECK (status <> 'APPROVED' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT fk_fare_version_created_by FOREIGN KEY (created_by) REFERENCES staff_account(account_id),
  CONSTRAINT fk_fare_version_approved_by FOREIGN KEY (approved_by) REFERENCES staff_account(account_id)
) ENGINE=InnoDB;

-- fare_rule: Giá theo cặp ga, phương thức, loại vé trong một phiên bản
CREATE TABLE fare_rule (
  fare_rule_id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fare_version_id          INT UNSIGNED NOT NULL,
  origin_station_id        VARCHAR(10) NOT NULL,
  destination_station_id   VARCHAR(10) NOT NULL,
  payment_method           ENUM('CASH','EPAY') NOT NULL,
  ticket_type              ENUM('SINGLE') NOT NULL DEFAULT 'SINGLE',
  amount_vnd               INT UNSIGNED NOT NULL,
  PRIMARY KEY (fare_rule_id),
  UNIQUE KEY uq_fare_rule (fare_version_id, origin_station_id, destination_station_id, payment_method, ticket_type),
  KEY ix_fare_rule_route (origin_station_id, destination_station_id),
  CONSTRAINT ck_fare_rule_route CHECK (origin_station_id <> destination_station_id),
  CONSTRAINT ck_fare_rule_amount CHECK (amount_vnd > 0),
  CONSTRAINT fk_fare_rule_fare_version_id FOREIGN KEY (fare_version_id) REFERENCES fare_version(fare_version_id),
  CONSTRAINT fk_fare_rule_origin_station_id FOREIGN KEY (origin_station_id) REFERENCES station(station_id),
  CONSTRAINT fk_fare_rule_destination_station_id FOREIGN KEY (destination_station_id) REFERENCES station(station_id)
) ENGINE=InnoDB;

-- ticket_order: Đơn mua vé tại kiosk
CREATE TABLE ticket_order (
  order_id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_code               CHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  kiosk_id                 VARCHAR(20) NOT NULL,
  idempotency_key          VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  session_id               VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  origin_station_id        VARCHAR(10) NOT NULL,
  destination_station_id   VARCHAR(10) NOT NULL,
  payment_method           ENUM('CASH','EPAY') NOT NULL,
  quantity                 TINYINT UNSIGNED NOT NULL,
  fare_rule_id             BIGINT UNSIGNED NOT NULL,
  unit_price_vnd           INT UNSIGNED NOT NULL,
  total_vnd                INT UNSIGNED NOT NULL,
  status                   ENUM('PENDING_PAYMENT','VERIFYING','NEEDS_RECONCILE','PAID_ISSUING','ISSUED','CLOSED_FAILED') NOT NULL DEFAULT 'PENDING_PAYMENT',
  expires_at               DATETIME(3) NOT NULL,
  paid_at                  DATETIME(3) NULL,
  issued_at                DATETIME(3) NULL,
  closed_at                DATETIME(3) NULL,
  row_version              INT UNSIGNED NOT NULL DEFAULT 0,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (order_id),
  UNIQUE KEY uq_order_code (order_code),
  UNIQUE KEY uq_order_idem (kiosk_id, idempotency_key),
  KEY ix_order_status (status, created_at),
  KEY ix_order_paid (origin_station_id, paid_at),
  CONSTRAINT ck_order_qty CHECK (quantity >= 1),
  CONSTRAINT ck_order_total CHECK (total_vnd = unit_price_vnd * quantity),
  CONSTRAINT ck_order_route CHECK (origin_station_id <> destination_station_id),
  CONSTRAINT fk_ticket_order_kiosk_id FOREIGN KEY (kiosk_id) REFERENCES kiosk(kiosk_id),
  CONSTRAINT fk_ticket_order_origin_station_id FOREIGN KEY (origin_station_id) REFERENCES station(station_id),
  CONSTRAINT fk_ticket_order_destination_station_id FOREIGN KEY (destination_station_id) REFERENCES station(station_id),
  CONSTRAINT fk_ticket_order_fare_rule_id FOREIGN KEY (fare_rule_id) REFERENCES fare_rule(fare_rule_id)
) ENGINE=InnoDB;

-- payment_attempt: Từng lần thanh toán của đơn
CREATE TABLE payment_attempt (
  payment_id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id                 BIGINT UNSIGNED NOT NULL,
  attempt_no               TINYINT UNSIGNED NOT NULL,
  attempt_ref              CHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  method                   ENUM('CASH_SIM','EPAY_SANDBOX') NOT NULL,
  provider                 VARCHAR(30) NOT NULL,
  provider_txn_ref         VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  amount_vnd               INT UNSIGNED NOT NULL,
  currency                 CHAR(3) NOT NULL DEFAULT 'VND',
  status                   ENUM('CREATED','PENDING','SUCCEEDED','FAILED','CANCELLED','UNKNOWN','DUPLICATE_SUCCESS') NOT NULL DEFAULT 'CREATED',
  confirmed_by_account_id  INT UNSIGNED NULL,
  expires_at               DATETIME(3) NOT NULL,
  verified_at              DATETIME(3) NULL,
  success_order_id         BIGINT UNSIGNED GENERATED ALWAYS AS (IF(status = 'SUCCEEDED', order_id, NULL)) STORED,
  row_version              INT UNSIGNED NOT NULL DEFAULT 0,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (payment_id),
  UNIQUE KEY uq_payment_attempt_no (order_id, attempt_no),
  UNIQUE KEY uq_payment_attempt_ref (attempt_ref),
  UNIQUE KEY uq_payment_provider_txn (provider, provider_txn_ref),
  UNIQUE KEY uq_payment_success_once (success_order_id),
  KEY ix_payment_status (status, expires_at),
  CONSTRAINT ck_payment_currency CHECK (currency = 'VND'),
  CONSTRAINT ck_payment_cash_confirm CHECK (method <> 'CASH_SIM' OR status <> 'SUCCEEDED' OR confirmed_by_account_id IS NOT NULL),
  CONSTRAINT fk_payment_attempt_order_id FOREIGN KEY (order_id) REFERENCES ticket_order(order_id),
  CONSTRAINT fk_payment_attempt_confirmed_by_account_id FOREIGN KEY (confirmed_by_account_id) REFERENCES staff_account(account_id)
) ENGINE=InnoDB;

-- payment_event: Thông báo và kết quả truy vấn từ cổng
CREATE TABLE payment_event (
  event_id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  provider                 VARCHAR(30) NOT NULL,
  provider_event_id        VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  payment_id               BIGINT UNSIGNED NULL,
  event_type               VARCHAR(30) NOT NULL,
  amount_vnd               INT UNSIGNED NULL,
  result_code              VARCHAR(30) NULL,
  signature_valid          TINYINT(1) NOT NULL,
  processing_result        ENUM('APPLIED','DUPLICATE','REJECTED','UNMATCHED') NOT NULL,
  payload_sha256           CHAR(64) NOT NULL,
  received_at              DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (event_id),
  UNIQUE KEY uq_payment_event (provider, provider_event_id),
  KEY ix_payment_event_payment (payment_id),
  CONSTRAINT fk_payment_event_payment_id FOREIGN KEY (payment_id) REFERENCES payment_attempt(payment_id)
) ENGINE=InnoDB;

-- qr_key: Siêu dữ liệu khóa ký QR (không chứa khóa)
CREATE TABLE qr_key (
  key_id                   VARCHAR(10) NOT NULL,
  status                   ENUM('ACTIVE','VERIFY_ONLY','RETIRED') NOT NULL,
  activated_at             DATETIME(3) NULL,
  retired_at               DATETIME(3) NULL,
  note                     VARCHAR(255) NULL,
  active_flag              TINYINT GENERATED ALWAYS AS (IF(status = 'ACTIVE', 1, NULL)) STORED,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (key_id),
  UNIQUE KEY uq_qr_key_active (active_flag)
) ENGINE=InnoDB;

-- ticket: Vé lượt đã phát hành
CREATE TABLE ticket (
  ticket_id                CHAR(22) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  ticket_code              CHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  order_id                 BIGINT UNSIGNED NOT NULL,
  seq_no                   TINYINT UNSIGNED NOT NULL,
  origin_station_id        VARCHAR(10) NOT NULL,
  destination_station_id   VARCHAR(10) NOT NULL,
  status                   ENUM('UNUSED','ENTERED','COMPLETED','EXPIRED','CANCELLED') NOT NULL DEFAULT 'UNUSED',
  valid_from               DATETIME(3) NOT NULL,
  valid_until              DATETIME(3) NOT NULL,
  key_id                   VARCHAR(10) NOT NULL,
  issued_at                DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  entered_at               DATETIME(3) NULL,
  exited_at                DATETIME(3) NULL,
  row_version              INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (ticket_id),
  UNIQUE KEY uq_ticket_code (ticket_code),
  UNIQUE KEY uq_ticket_order_seq (order_id, seq_no),
  KEY ix_ticket_status (status, valid_until),
  CONSTRAINT ck_ticket_route CHECK (origin_station_id <> destination_station_id),
  CONSTRAINT ck_ticket_validity CHECK (valid_until > valid_from),
  CONSTRAINT ck_ticket_seq CHECK (seq_no >= 1),
  CONSTRAINT fk_ticket_order_id FOREIGN KEY (order_id) REFERENCES ticket_order(order_id),
  CONSTRAINT fk_ticket_origin_station_id FOREIGN KEY (origin_station_id) REFERENCES station(station_id),
  CONSTRAINT fk_ticket_destination_station_id FOREIGN KEY (destination_station_id) REFERENCES station(station_id),
  CONSTRAINT fk_ticket_key_id FOREIGN KEY (key_id) REFERENCES qr_key(key_id)
) ENGINE=InnoDB;

-- scan_event: Mọi lần quét vé, hợp lệ và bị từ chối
CREATE TABLE scan_event (
  scan_id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  operation_id             CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  device_id                VARCHAR(20) NOT NULL,
  station_id               VARCHAR(10) NOT NULL,
  direction                ENUM('IN','OUT') NOT NULL,
  staff_account_id         INT UNSIGNED NULL,
  ticket_id                CHAR(22) CHARACTER SET ascii COLLATE ascii_bin NULL,
  result                   ENUM('ACCEPTED','REJECTED') NOT NULL,
  reason_code              VARCHAR(40) NOT NULL,
  qr_fingerprint           CHAR(64) NOT NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  accepted_ticket_id       CHAR(22) CHARACTER SET ascii COLLATE ascii_bin GENERATED ALWAYS AS (IF(result = 'ACCEPTED', ticket_id, NULL)) STORED,
  PRIMARY KEY (scan_id),
  UNIQUE KEY uq_scan_operation (operation_id),
  UNIQUE KEY uq_scan_accepted (accepted_ticket_id, direction),
  KEY ix_scan_ticket (ticket_id),
  KEY ix_scan_station_time (station_id, created_at),
  CONSTRAINT fk_scan_event_device_id FOREIGN KEY (device_id) REFERENCES scanner_device(device_id),
  CONSTRAINT fk_scan_event_station_id FOREIGN KEY (station_id) REFERENCES station(station_id),
  CONSTRAINT fk_scan_event_staff_account_id FOREIGN KEY (staff_account_id) REFERENCES staff_account(account_id),
  CONSTRAINT fk_scan_event_ticket_id FOREIGN KEY (ticket_id) REFERENCES ticket(ticket_id)
) ENGINE=InnoDB;

-- support_case: Hồ sơ hỗ trợ, đối chiếu, sự cố
CREATE TABLE support_case (
  case_id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_code                CHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  order_id                 BIGINT UNSIGNED NULL,
  ticket_id                CHAR(22) CHARACTER SET ascii COLLATE ascii_bin NULL,
  case_type                ENUM('PAYMENT_UNKNOWN','ISSUE_PENDING','DUPLICATE_PAYMENT','SCAN_FAILURE','OTHER') NOT NULL,
  status                   ENUM('OPEN','IN_PROGRESS','RESOLVED','CLOSED') NOT NULL DEFAULT 'OPEN',
  opened_by                INT UNSIGNED NULL,
  assigned_to              INT UNSIGNED NULL,
  description              VARCHAR(1000) NOT NULL,
  resolution               VARCHAR(1000) NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  resolved_at              DATETIME(3) NULL,
  updated_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (case_id),
  UNIQUE KEY uq_case_code (case_code),
  KEY ix_case_status (status, created_at),
  CONSTRAINT fk_support_case_order_id FOREIGN KEY (order_id) REFERENCES ticket_order(order_id),
  CONSTRAINT fk_support_case_ticket_id FOREIGN KEY (ticket_id) REFERENCES ticket(ticket_id),
  CONSTRAINT fk_support_case_opened_by FOREIGN KEY (opened_by) REFERENCES staff_account(account_id),
  CONSTRAINT fk_support_case_assigned_to FOREIGN KEY (assigned_to) REFERENCES staff_account(account_id)
) ENGINE=InnoDB;

-- audit_log: Nhật ký kiểm toán chỉ ghi thêm
CREATE TABLE audit_log (
  audit_id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_type               ENUM('STAFF','KIOSK','DEVICE','SYSTEM','PROVIDER') NOT NULL,
  actor_account_id         INT UNSIGNED NULL,
  actor_ref                VARCHAR(30) NULL,
  action                   VARCHAR(50) NOT NULL,
  object_type              VARCHAR(30) NOT NULL,
  object_id                VARCHAR(64) NOT NULL,
  before_json              JSON NULL,
  after_json               JSON NULL,
  request_id               VARCHAR(64) NULL,
  ip_address               VARCHAR(45) NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (audit_id),
  KEY ix_audit_object (object_type, object_id),
  KEY ix_audit_actor_time (actor_account_id, created_at),
  CONSTRAINT fk_audit_log_actor_account_id FOREIGN KEY (actor_account_id) REFERENCES staff_account(account_id)
) ENGINE=InnoDB;

-- idempotency_record: Kết quả đã trả cho yêu cầu có khóa lũy đẳng
CREATE TABLE idempotency_record (
  scope                    VARCHAR(30) NOT NULL,
  idem_key                 VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  request_sha256           CHAR(64) NOT NULL,
  response_code            SMALLINT UNSIGNED NULL,
  response_body            JSON NULL,
  created_at               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at               DATETIME(3) NOT NULL,
  PRIMARY KEY (scope, idem_key),
  KEY ix_idem_expires (expires_at)
) ENGINE=InnoDB;

-- Người dùng ứng dụng với quyền tối thiểu (bỏ chú thích và đặt mật khẩu khi triển khai)
-- CREATE USER 'vqr_app'@'localhost' IDENTIFIED BY '<mat-khau-manh>';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON vqr_nghn.* TO 'vqr_app'@'localhost';
-- REVOKE UPDATE, DELETE ON vqr_nghn.audit_log FROM 'vqr_app'@'localhost';  -- nhật ký chỉ ghi thêm
