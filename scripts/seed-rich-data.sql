-- Seed dữ liệu phong phú cho môi trường local/test.
-- Có thể chạy lại nhiều lần: các bản ghi được nhận diện bằng tên, mã tàu,
-- thời gian khởi hành hoặc mã đơn hàng nên không tạo bản ghi trùng.

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- Tài khoản dùng chung cho các đơn hàng mẫu.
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

-- Các ga chính và ga trung gian.
INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Hà Nội', '120 Lê Duẩn, Hoàn Kiếm, Hà Nội', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Hà Nội');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Sài Gòn', '01 Nguyễn Thông, Quận 3, TP. Hồ Chí Minh', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Sài Gòn');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Đà Nẵng', '791 Hải Phòng, Thanh Khê, Đà Nẵng', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Đà Nẵng');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Huế', '02 Bùi Thị Xuân, TP. Huế', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Huế');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Nha Trang', '17 Thái Nguyên, Nha Trang, Khánh Hòa', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Nha Trang');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Vinh', '01 Trường Thi, TP. Vinh, Nghệ An', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Vinh');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Đồng Hới', 'Ga Đồng Hới, Quảng Bình', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Đồng Hới');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Quy Nhơn', '01 Lê Hồng Phong, Quy Nhơn, Bình Định', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Quy Nhơn');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Thanh Hóa', 'Ga Thanh Hóa, TP. Thanh Hóa', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Thanh Hóa');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Hải Phòng', '75 Lương Khánh Thiện, Hải Phòng', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Hải Phòng');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Lào Cai', 'Ga Lào Cai, TP. Lào Cai', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Lào Cai');

INSERT INTO `stations-service`.`stations` (`name`, `address`, `is_active`, `created_at`)
SELECT 'Biên Hòa', 'Ga Biên Hòa, Đồng Nai', b'1', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `stations-service`.`stations` WHERE `name` = 'Biên Hòa');

-- Đội tàu.
INSERT INTO `trains-service`.`trains` (`name`, `train_number`, `status`, `created_at`)
VALUES
    ('Thống Nhất 1', 'SE1', 'active', NOW()),
    ('Thống Nhất 2', 'SE2', 'active', NOW()),
    ('Đà Nẵng Express', 'SE3', 'active', NOW()),
    ('Thống Nhất 4', 'SE4', 'active', NOW()),
    ('Bắc Nam 5', 'SE5', 'active', NOW()),
    ('Bắc Nam 6', 'SE6', 'active', NOW()),
    ('Đà Nẵng Express 1', 'DN1', 'active', NOW()),
    ('Nha Trang Express', 'NT1', 'active', NOW()),
    ('Hải Phòng Express', 'HP1', 'active', NOW()),
    ('Lào Cai Express', 'LC1', 'active', NOW())
ON DUPLICATE KEY UPDATE
    `name` = VALUES(`name`),
    `status` = VALUES(`status`);

-- Bộ lịch trình tương lai để tìm kiếm và đặt vé trong Client Portal.
USE `schedules-service`;

DROP TEMPORARY TABLE IF EXISTS `rich_schedule_seed`;
CREATE TEMPORARY TABLE `rich_schedule_seed` (
    `train_number` varchar(20) NOT NULL,
    `departure_station` varchar(255) NOT NULL,
    `arrival_station` varchar(255) NOT NULL,
    `departure_time` datetime NOT NULL,
    `arrival_time` datetime NOT NULL
);

INSERT INTO `rich_schedule_seed`
    (`train_number`, `departure_station`, `arrival_station`, `departure_time`, `arrival_time`)
VALUES
    ('SE1', 'Hà Nội', 'Sài Gòn', '2027-01-10 08:00:00', '2027-01-10 20:00:00'),
    ('SE2', 'Sài Gòn', 'Hà Nội', '2027-01-11 07:00:00', '2027-01-11 19:00:00'),
    ('SE3', 'Hà Nội', 'Đà Nẵng', '2027-01-12 09:00:00', '2027-01-12 15:00:00'),
    ('SE4', 'Hà Nội', 'Sài Gòn', '2027-01-13 06:30:00', '2027-01-13 19:30:00'),
    ('SE5', 'Sài Gòn', 'Hà Nội', '2027-01-14 07:00:00', '2027-01-14 20:00:00'),
    ('SE6', 'Hà Nội', 'Nha Trang', '2027-01-15 08:15:00', '2027-01-15 18:00:00'),
    ('DN1', 'Đà Nẵng', 'Huế', '2027-01-16 09:00:00', '2027-01-16 11:30:00'),
    ('NT1', 'Nha Trang', 'Sài Gòn', '2027-01-17 07:30:00', '2027-01-17 13:00:00'),
    ('HP1', 'Hà Nội', 'Hải Phòng', '2027-01-18 06:00:00', '2027-01-18 08:30:00'),
    ('LC1', 'Hà Nội', 'Lào Cai', '2027-01-19 07:00:00', '2027-01-19 13:00:00'),
    ('SE3', 'Hà Nội', 'Đà Nẵng', '2027-01-20 08:00:00', '2027-01-20 20:00:00'),
    ('SE1', 'Hà Nội', 'Sài Gòn', '2027-01-22 08:00:00', '2027-01-22 20:00:00'),
    ('SE4', 'Vinh', 'Đà Nẵng', '2027-01-24 06:00:00', '2027-01-24 14:00:00'),
    ('SE5', 'Biên Hòa', 'Sài Gòn', '2027-01-25 06:30:00', '2027-01-25 08:00:00'),
    ('SE6', 'Thanh Hóa', 'Hà Nội', '2027-01-26 07:00:00', '2027-01-26 10:00:00');

INSERT INTO `schedules-service`.`schedules`
    (`train_ref_id`, `train_number_snapshot`,
     `departure_station_ref_id`, `departure_station_name_snapshot`,
     `arrival_station_ref_id`, `arrival_station_name_snapshot`,
     `departure_time`, `arrival_time`, `status`, `created_at`)
SELECT
    tr.`id`, tr.`train_number`,
    dep.`id`, dep.`name`,
    arr.`id`, arr.`name`,
    seed.`departure_time`, seed.`arrival_time`, 'scheduled', NOW()
FROM `rich_schedule_seed` seed
JOIN `trains-service`.`trains` tr ON tr.`train_number` = seed.`train_number`
JOIN `stations-service`.`stations` dep ON dep.`name` = seed.`departure_station`
JOIN `stations-service`.`stations` arr ON arr.`name` = seed.`arrival_station`
WHERE NOT EXISTS (
    SELECT 1
    FROM `schedules-service`.`schedules` existing
    WHERE existing.`train_ref_id` = tr.`id`
      AND existing.`departure_time` = seed.`departure_time`
);

-- Hai hạng vé cho mỗi lịch trình: tiêu chuẩn và thương gia.
INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`, CONCAT('Vé tiêu chuẩn ', s.`train_number_snapshot`),
    CASE s.`train_number_snapshot`
        WHEN 'DN1' THEN 220000
        WHEN 'HP1' THEN 180000
        WHEN 'LC1' THEN 350000
        WHEN 'NT1' THEN 450000
        WHEN 'SE6' THEN 520000
        ELSE 600000
    END,
    120, MOD(s.`id`, 11), 'Ghế mềm điều hòa, hành lý xách tay', 'active',
    DATE(s.`departure_time`), s.`departure_time`,
    s.`departure_station_name_snapshot`, s.`arrival_station_name_snapshot`,
    s.`train_number_snapshot`, s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
WHERE NOT EXISTS (
    SELECT 1 FROM `tickets-service`.`tickets` t
    WHERE t.`schedule_ref_id` = s.`id`
      AND t.`name` = CONCAT('Vé tiêu chuẩn ', s.`train_number_snapshot`)
);

INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`, CONCAT('Vé thương gia ', s.`train_number_snapshot`),
    CASE s.`train_number_snapshot`
        WHEN 'DN1' THEN 350000
        WHEN 'HP1' THEN 290000
        WHEN 'LC1' THEN 560000
        WHEN 'NT1' THEN 720000
        WHEN 'SE6' THEN 820000
        ELSE 950000
    END,
    40, MOD(s.`id`, 4), 'Khoang thương gia, ưu tiên lên tàu', 'active',
    DATE(s.`departure_time`), s.`departure_time`,
    s.`departure_station_name_snapshot`, s.`arrival_station_name_snapshot`,
    s.`train_number_snapshot`, s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
WHERE NOT EXISTS (
    SELECT 1 FROM `tickets-service`.`tickets` t
    WHERE t.`schedule_ref_id` = s.`id`
      AND t.`name` = CONCAT('Vé thương gia ', s.`train_number_snapshot`)
);

-- Các đơn hàng mẫu để Dashboard và Vé của tôi có nhiều trạng thái.
DROP TEMPORARY TABLE IF EXISTS `rich_order_seed`;
CREATE TEMPORARY TABLE `rich_order_seed` (
    `seq` int NOT NULL,
    `confirmation_code` varchar(50) NOT NULL,
    `train_number` varchar(20) NOT NULL,
    `departure_time` datetime NOT NULL,
    `ticket_name` varchar(100) NOT NULL,
    `passenger_name` varchar(100) NOT NULL,
    `phone` varchar(20) NOT NULL,
    `id_number` varchar(50) NOT NULL,
    `seat_number` varchar(10) NOT NULL,
    `quantity` int NOT NULL
);

INSERT INTO `rich_order_seed`
    (`seq`, `confirmation_code`, `train_number`, `departure_time`, `ticket_name`,
     `passenger_name`, `phone`, `id_number`, `seat_number`, `quantity`)
VALUES
    (1, 'RICH-ORDER-0001', 'SE4', '2027-01-13 06:30:00', 'Vé tiêu chuẩn SE4', 'Nguyễn Minh Anh', '0901000001', '012345678901', 'B01', 1),
    (2, 'RICH-ORDER-0002', 'SE5', '2027-01-14 07:00:00', 'Vé thương gia SE5', 'Trần Quốc Bảo', '0901000002', '012345678902', 'C02', 1),
    (3, 'RICH-ORDER-0003', 'SE6', '2027-01-15 08:15:00', 'Vé tiêu chuẩn SE6', 'Lê Thu Hà', '0901000003', '012345678903', 'A03', 1),
    (4, 'RICH-ORDER-0004', 'DN1', '2027-01-16 09:00:00', 'Vé thương gia DN1', 'Phạm Gia Huy', '0901000004', '012345678904', 'C04', 1),
    (5, 'RICH-ORDER-0005', 'NT1', '2027-01-17 07:30:00', 'Vé tiêu chuẩn NT1', 'Võ Ngọc Mai', '0901000005', '012345678905', 'A05', 1),
    (6, 'RICH-ORDER-0006', 'HP1', '2027-01-18 06:00:00', 'Vé thương gia HP1', 'Đỗ Hoàng Nam', '0901000006', '012345678906', 'C06', 1),
    (7, 'RICH-ORDER-0007', 'LC1', '2027-01-19 07:00:00', 'Vé tiêu chuẩn LC1', 'Bùi Khánh Linh', '0901000007', '012345678907', 'A07', 1),
    (8, 'RICH-ORDER-0008', 'SE3', '2027-01-20 08:00:00', 'Vé thương gia SE3', 'Hoàng Đức Anh', '0901000008', '012345678908', 'C08', 1),
    (9, 'RICH-ORDER-0009', 'SE1', '2027-01-22 08:00:00', 'Vé tiêu chuẩn SE1', 'Nguyễn Hải Yến', '0901000009', '012345678909', 'A09', 1),
    (10, 'RICH-ORDER-0010', 'SE4', '2027-01-24 06:00:00', 'Vé thương gia SE4', 'Đặng Tuấn Kiệt', '0901000010', '012345678910', 'C10', 1),
    (11, 'RICH-ORDER-0011', 'SE5', '2027-01-25 06:30:00', 'Vé tiêu chuẩn SE5', 'Phan Thanh Tùng', '0901000011', '012345678911', 'A11', 1),
    (12, 'RICH-ORDER-0012', 'SE6', '2027-01-26 07:00:00', 'Vé thương gia SE6', 'Mai Phương Thảo', '0901000012', '012345678912', 'C12', 1);

INSERT INTO `orders-service`.`orders`
    (`confirmation_code`, `confirmed_at`, `created_at`, `order_status`,
     `passenger_details`, `payment_method`, `payment_status`, `quantity`,
     `schedule_info_snapshot`, `schedule_ref_id`, `ticket_type_name_snapshot`,
     `ticket_type_ref_id`, `total_amount`, `user_email_snapshot`, `user_ref_id`)
SELECT
    seed.`confirmation_code`, NOW(), NOW(), 'confirmed',
    CONCAT('[{"name":"', seed.`passenger_name`,
           '","email":"testuser@example.com","phone":"', seed.`phone`,
           '","idNumber":"', seed.`id_number`, '"}]'),
    'credit_card', 'paid', seed.`quantity`,
    JSON_OBJECT(
        'trainNumber', s.`train_number_snapshot`,
        'departureStation', s.`departure_station_name_snapshot`,
        'arrivalStation', s.`arrival_station_name_snapshot`,
        'departureTime', s.`departure_time`,
        'arrivalTime', s.`arrival_time`
    ),
    s.`id`, t.`name`, t.`id`, t.`price` * seed.`quantity`, u.`email`, u.`id`
FROM `rich_order_seed` seed
JOIN `auth-service`.`users` u ON u.`username` = 'testuser'
JOIN `schedules-service`.`schedules` s
  ON s.`train_number_snapshot` = seed.`train_number`
 AND s.`departure_time` = seed.`departure_time`
JOIN `tickets-service`.`tickets` t
  ON t.`schedule_ref_id` = s.`id`
 AND t.`name` = seed.`ticket_name`
WHERE NOT EXISTS (
    SELECT 1 FROM `orders-service`.`orders` o
    WHERE o.`confirmation_code` = seed.`confirmation_code`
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
    u.`email`, seed.`id_number`, seed.`passenger_name`, seed.`phone`,
    t.`price`, s.`id`, seed.`seat_number`, 'confirmed',
    CONCAT('RICH-TICKET-', LPAD(seed.`seq`, 4, '0')),
    t.`id`, s.`train_number_snapshot`, u.`id`
FROM `rich_order_seed` seed
JOIN `orders-service`.`orders` o ON o.`confirmation_code` = seed.`confirmation_code`
JOIN `auth-service`.`users` u ON u.`username` = 'testuser'
JOIN `schedules-service`.`schedules` s ON s.`id` = o.`schedule_ref_id`
JOIN `tickets-service`.`tickets` t ON t.`id` = o.`ticket_type_ref_id`
WHERE NOT EXISTS (
    SELECT 1 FROM `tickets-service`.`bookings` b
    WHERE b.`ticket_code` = CONCAT('RICH-TICKET-', LPAD(seed.`seq`, 4, '0'))
);

INSERT INTO `payment-service`.`transactions`
    (`amount`, `order_id`, `payment_method`, `request_log`, `response_log`,
     `status`, `transaction_date`)
SELECT
    o.`total_amount`, o.`id`, 'credit_card',
    CONCAT('{"source":"seed-rich","orderCode":"', o.`confirmation_code`, '"}'),
    CONCAT('{"status":"success","transactionId":"TXN-', o.`confirmation_code`, '"}'),
    'SUCCESS', NOW()
FROM `orders-service`.`orders` o
WHERE o.`confirmation_code` LIKE 'RICH-ORDER-%'
  AND NOT EXISTS (
      SELECT 1 FROM `payment-service`.`transactions` p
      WHERE p.`order_id` = o.`id`
  );

INSERT INTO `payment-service`.`payment_gateways` (`name`, `api_key_public`, `is_active`)
VALUES ('VNPay', 'local-vnpay-public-key', b'1')
ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);

INSERT INTO `payment-service`.`payment_gateways` (`name`, `api_key_public`, `is_active`)
VALUES ('Momo', 'local-momo-public-key', b'1')
ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);

DROP TEMPORARY TABLE IF EXISTS `rich_order_seed`;
DROP TEMPORARY TABLE IF EXISTS `rich_schedule_seed`;
