-- Dữ liệu mẫu cho môi trường local/test.
-- Script có thể chạy lại nhiều lần mà không tạo bản ghi trùng theo các khóa tự nhiên.

SET NAMES utf8mb4;

-- Tài khoản admin đã được tạo bởi Auth DataInitializer.
-- Tài khoản này dùng cho các bài test phía khách hàng.
INSERT INTO `auth-service`.`users`
    (`email`, `firstname`, `lastname`, `password`, `role`, `username`)
SELECT
    'testuser@example.com', 'Test', 'User',
    '$2a$10$uTxAeyoWERa04rnLzJsnxuVK69oRZaljAv5IpgphqjEdTTl4WhDDS',
    'USER', 'testuser'
WHERE NOT EXISTS (
    SELECT 1 FROM `auth-service`.`users`
    WHERE `username` = 'testuser' OR `email` = 'testuser@example.com'
);

-- Ga tàu
INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Hà Nội', '120 Lê Duẩn, Hoàn Kiếm, Hà Nội', b'1', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Hà Nội'
);

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Đà Nẵng', '791 Hải Phòng, Thanh Khê, Đà Nẵng', b'1', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Đà Nẵng'
);

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Huế', '02 Bùi Thị Xuân, Huế', b'1', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Huế'
);

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Sài Gòn', '01 Nguyễn Thông, Quận 3, TP. Hồ Chí Minh', b'1', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Sài Gòn'
);

-- Tàu
INSERT INTO `trains-service`.`trains` (`name`, `train_number`, `status`, `created_at`)
VALUES ('Thống Nhất 1', 'SE1', 'active', NOW())
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `status` = VALUES(`status`);

INSERT INTO `trains-service`.`trains` (`name`, `train_number`, `status`, `created_at`)
VALUES ('Thống Nhất 2', 'SE2', 'active', NOW())
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `status` = VALUES(`status`);

INSERT INTO `trains-service`.`trains` (`name`, `train_number`, `status`, `created_at`)
VALUES ('Đà Nẵng Express', 'SE3', 'active', NOW())
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `status` = VALUES(`status`);

-- Lịch trình. Ngày được đặt sau ngày hiện tại để có thể tìm kiếm/đặt vé trong môi trường test.
INSERT INTO `schedules-service`.`schedules`
    (`train_ref_id`, `train_number_snapshot`,
     `departure_station_ref_id`, `departure_station_name_snapshot`,
     `arrival_station_ref_id`, `arrival_station_name_snapshot`,
     `departure_time`, `arrival_time`, `status`, `created_at`)
SELECT
    t.`id`, t.`train_number`,
    dep.`id`, dep.`name`,
    arr.`id`, arr.`name`,
    '2027-01-10 08:00:00', '2027-01-10 20:00:00', 'scheduled', NOW()
FROM `trains-service`.`trains` t
JOIN `stations-service`.`stations` dep ON dep.`name` = 'Hà Nội'
JOIN `stations-service`.`stations` arr ON arr.`name` = 'Sài Gòn'
WHERE t.`train_number` = 'SE1'
  AND NOT EXISTS (
      SELECT 1 FROM `schedules-service`.`schedules` s
      WHERE s.`train_ref_id` = t.`id`
        AND s.`departure_time` = '2027-01-10 08:00:00'
  );

INSERT INTO `schedules-service`.`schedules`
    (`train_ref_id`, `train_number_snapshot`,
     `departure_station_ref_id`, `departure_station_name_snapshot`,
     `arrival_station_ref_id`, `arrival_station_name_snapshot`,
     `departure_time`, `arrival_time`, `status`, `created_at`)
SELECT
    t.`id`, t.`train_number`,
    dep.`id`, dep.`name`,
    arr.`id`, arr.`name`,
    '2027-01-11 07:00:00', '2027-01-11 19:00:00', 'scheduled', NOW()
FROM `trains-service`.`trains` t
JOIN `stations-service`.`stations` dep ON dep.`name` = 'Sài Gòn'
JOIN `stations-service`.`stations` arr ON arr.`name` = 'Hà Nội'
WHERE t.`train_number` = 'SE2'
  AND NOT EXISTS (
      SELECT 1 FROM `schedules-service`.`schedules` s
      WHERE s.`train_ref_id` = t.`id`
        AND s.`departure_time` = '2027-01-11 07:00:00'
  );

INSERT INTO `schedules-service`.`schedules`
    (`train_ref_id`, `train_number_snapshot`,
     `departure_station_ref_id`, `departure_station_name_snapshot`,
     `arrival_station_ref_id`, `arrival_station_name_snapshot`,
     `departure_time`, `arrival_time`, `status`, `created_at`)
SELECT
    t.`id`, t.`train_number`,
    dep.`id`, dep.`name`,
    arr.`id`, arr.`name`,
    '2027-01-12 09:00:00', '2027-01-12 15:00:00', 'scheduled', NOW()
FROM `trains-service`.`trains` t
JOIN `stations-service`.`stations` dep ON dep.`name` = 'Hà Nội'
JOIN `stations-service`.`stations` arr ON arr.`name` = 'Đà Nẵng'
WHERE t.`train_number` = 'SE3'
  AND NOT EXISTS (
      SELECT 1 FROM `schedules-service`.`schedules` s
      WHERE s.`train_ref_id` = t.`id`
        AND s.`departure_time` = '2027-01-12 09:00:00'
  );

-- Loại vé theo từng lịch trình
INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`, 'Vé tiêu chuẩn SE1', 600000.00, 100, 12,
    'Khoang ghế mềm điều hòa', 'active', DATE(s.`departure_time`),
    s.`departure_time`, s.`departure_station_name_snapshot`,
    s.`arrival_station_name_snapshot`, s.`train_number_snapshot`,
    s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
WHERE s.`train_number_snapshot` = 'SE1'
  AND s.`departure_time` = '2027-01-10 08:00:00'
  AND NOT EXISTS (
      SELECT 1 FROM `tickets-service`.`tickets` t
      WHERE t.`schedule_ref_id` = s.`id` AND t.`name` = 'Vé tiêu chuẩn SE1'
  );

INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`, 'Vé tiêu chuẩn SE2', 650000.00, 100, 5,
    'Khoang ghế mềm điều hòa', 'active', DATE(s.`departure_time`),
    s.`departure_time`, s.`departure_station_name_snapshot`,
    s.`arrival_station_name_snapshot`, s.`train_number_snapshot`,
    s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
WHERE s.`train_number_snapshot` = 'SE2'
  AND s.`departure_time` = '2027-01-11 07:00:00'
  AND NOT EXISTS (
      SELECT 1 FROM `tickets-service`.`tickets` t
      WHERE t.`schedule_ref_id` = s.`id` AND t.`name` = 'Vé tiêu chuẩn SE2'
  );

INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`, 'Vé tiêu chuẩn SE3', 350000.00, 80, 0,
    'Khoang ghế mềm điều hòa', 'active', DATE(s.`departure_time`),
    s.`departure_time`, s.`departure_station_name_snapshot`,
    s.`arrival_station_name_snapshot`, s.`train_number_snapshot`,
    s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
WHERE s.`train_number_snapshot` = 'SE3'
  AND s.`departure_time` = '2027-01-12 09:00:00'
  AND NOT EXISTS (
      SELECT 1 FROM `tickets-service`.`tickets` t
      WHERE t.`schedule_ref_id` = s.`id` AND t.`name` = 'Vé tiêu chuẩn SE3'
  );

-- Một đơn hàng mẫu đã thanh toán để kiểm tra màn hình Vé của tôi và thống kê.
INSERT INTO `orders-service`.`orders`
    (`confirmation_code`, `confirmed_at`, `created_at`, `order_status`,
     `passenger_details`, `payment_method`, `payment_status`, `quantity`,
     `schedule_info_snapshot`, `schedule_ref_id`, `ticket_type_name_snapshot`,
     `ticket_type_ref_id`, `total_amount`, `user_email_snapshot`, `user_ref_id`)
SELECT
    'SEED-ORDER-0001', NOW(), NOW(), 'confirmed',
    '[{"name":"Test User","email":"testuser@example.com","phone":"0900000000","idNumber":"012345678901"}]',
    'credit_card', 'paid', 2,
    JSON_OBJECT(
        'trainNumber', s.`train_number_snapshot`,
        'departureStation', s.`departure_station_name_snapshot`,
        'arrivalStation', s.`arrival_station_name_snapshot`,
        'departureTime', s.`departure_time`,
        'arrivalTime', s.`arrival_time`
    ),
    s.`id`, t.`name`, t.`id`, 1200000.00, u.`email`, u.`id`
FROM `auth-service`.`users` u
JOIN `schedules-service`.`schedules` s
  ON s.`train_number_snapshot` = 'SE1'
 AND s.`departure_time` = '2027-01-10 08:00:00'
JOIN `tickets-service`.`tickets` t ON t.`schedule_ref_id` = s.`id` AND t.`name` = 'Vé tiêu chuẩn SE1'
WHERE u.`username` = 'testuser'
  AND NOT EXISTS (
      SELECT 1 FROM `orders-service`.`orders` o WHERE o.`confirmation_code` = 'SEED-ORDER-0001'
  );

INSERT INTO `tickets-service`.`bookings`
    (`arrival_station_snapshot`, `booking_date`, `created_at`,
     `departure_station_snapshot`, `departure_time_snapshot`, `order_ref_id`,
     `passenger_email`, `passenger_id_number`, `passenger_name`, `passenger_phone`,
     `price`, `schedule_ref_id`, `seat_number`, `status`, `ticket_code`,
     `ticket_ref_id`, `train_number_snapshot`, `user_ref_id`)
SELECT
    s.`arrival_station_name_snapshot`, NOW(), NOW(),
    s.`departure_station_name_snapshot`, s.`departure_time`, o.`id`,
    u.`email`, '012345678901', 'Test User', '0900000000',
    600000.00, s.`id`, 'A01', 'confirmed', 'SEED-TICKET-0001',
    t.`id`, s.`train_number_snapshot`, u.`id`
FROM `orders-service`.`orders` o
JOIN `auth-service`.`users` u ON u.`username` = 'testuser'
JOIN `schedules-service`.`schedules` s ON s.`id` = o.`schedule_ref_id`
JOIN `tickets-service`.`tickets` t ON t.`id` = o.`ticket_type_ref_id`
WHERE o.`confirmation_code` = 'SEED-ORDER-0001'
  AND NOT EXISTS (
      SELECT 1 FROM `tickets-service`.`bookings` b WHERE b.`ticket_code` = 'SEED-TICKET-0001'
  );

INSERT INTO `payment-service`.`transactions`
    (`amount`, `order_id`, `payment_method`, `request_log`, `response_log`, `status`, `transaction_date`)
SELECT
    o.`total_amount`, o.`id`, 'VNPay',
    '{"source":"seed","orderCode":"SEED-ORDER-0001"}',
    '{"status":"success","transactionId":"SEED-TXN-0001"}',
    'SUCCESS', NOW()
FROM `orders-service`.`orders` o
WHERE o.`confirmation_code` = 'SEED-ORDER-0001'
  AND NOT EXISTS (
      SELECT 1 FROM `payment-service`.`transactions` p
      WHERE p.`order_id` = o.`id` AND p.`response_log` LIKE '%SEED-TXN-0001%'
  );

-- Đảm bảo hai cổng thanh toán cơ bản luôn có trong môi trường test.
INSERT INTO `payment-service`.`payment_gateways` (`name`, `api_key_public`, `is_active`)
VALUES ('VNPay', 'local-vnpay-public-key', b'1')
ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);

INSERT INTO `payment-service`.`payment_gateways` (`name`, `api_key_public`, `is_active`)
VALUES ('Momo', 'local-momo-public-key', b'1')
ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
