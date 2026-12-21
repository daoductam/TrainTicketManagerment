-- Reset dữ liệu local và seed tuyến metro 3.1 Nhổn - Cầu Giấy.
--
-- Nguồn tham chiếu:
--   https://metrohanoi.vn/line/map
--   https://metrohanoi.vn/fares/ticket-policy
--
-- Phạm vi dữ liệu:
--   * Xóa toàn bộ ga, tàu, lịch trình, loại vé, booking, order,
--     payment transaction và gate event hiện có trong các database local.
--   * Giữ nguyên tài khoản auth-service và payment gateways.
--   * Seed 8 ga đang khai thác S1-S8 của đoạn Nhổn - Cầu Giấy.
--   * Sinh lịch trong 14 ngày kế tiếp, từ 05:00 đến 21:00 tại ga đầu;
--     thời gian đến cuối tuyến luôn trước 22:00.
--   * Mỗi lịch trình có ga đi khác ga đến.
--
-- Giá vé lượt tiền mặt theo biểu giá hiện hành của Hanoi Metro cho 8 ga:
--   1 ga:  9.000; 2 ga: 10.000; 3 ga: 11.000; 4 ga: 12.000;
--   5 ga: 13.000; 6 ga: 14.000; 7 ga: 15.000 VNĐ.

SET NAMES utf8mb4;
SET time_zone = '+07:00';
SET FOREIGN_KEY_CHECKS = 0;

-- Dọn dữ liệu phụ thuộc trước.
TRUNCATE TABLE `tickets-service`.`gate_events`;
TRUNCATE TABLE `tickets-service`.`bookings`;
TRUNCATE TABLE `payment-service`.`transactions`;
TRUNCATE TABLE `orders-service`.`orders`;
TRUNCATE TABLE `tickets-service`.`tickets`;
TRUNCATE TABLE `schedules-service`.`schedules`;
TRUNCATE TABLE `trains-service`.`trains`;
TRUNCATE TABLE `stations-service`.`stations`;

-- Không cho phép trùng tên ga ở tầng database khi tạo mới về sau.
SET @station_index_sql = IF(
    EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = 'stations-service'
          AND table_name = 'stations'
          AND index_name = 'uk_stations_name'
    ),
    'SELECT 1',
    'ALTER TABLE `stations-service`.`stations` ADD UNIQUE INDEX `uk_stations_name` (`name`)'
);
PREPARE station_index_stmt FROM @station_index_sql;
EXECUTE station_index_stmt;
DEALLOCATE PREPARE station_index_stmt;

-- 8 ga đang khai thác trên cao của tuyến 3.1.
INSERT INTO `stations-service`.`stations` (`id`, `name`, `address`, `is_active`, `created_at`)
VALUES
    (1, 'Nhổn', 'Ga S1 Nhổn, tuyến metro 3.1, Quốc lộ 32, Hà Nội', b'1', NOW()),
    (2, 'Minh Khai', 'Ga S2 Minh Khai, tuyến metro 3.1, Quốc lộ 32, Hà Nội', b'1', NOW()),
    (3, 'Phú Diễn', 'Ga S3 Phú Diễn, tuyến metro 3.1, Quốc lộ 32, Hà Nội', b'1', NOW()),
    (4, 'Cầu Diễn', 'Ga S4 Cầu Diễn, tuyến metro 3.1, Hà Nội', b'1', NOW()),
    (5, 'Lê Đức Thọ', 'Ga S5 Lê Đức Thọ, tuyến metro 3.1, Hà Nội', b'1', NOW()),
    (6, 'Đại học Quốc gia Hà Nội', 'Ga S6 Đại học Quốc gia Hà Nội, tuyến metro 3.1, Hà Nội', b'1', NOW()),
    (7, 'Chùa Hà', 'Ga S7 Chùa Hà, tuyến metro 3.1, Hà Nội', b'1', NOW()),
    (8, 'Cầu Giấy', 'Ga S8 Cầu Giấy, tuyến metro 3.1, Hà Nội', b'1', NOW());

-- Các đoàn tàu mô phỏng cho các lượt chạy trong ngày.
INSERT INTO `trains-service`.`trains` (`id`, `name`, `train_number`, `status`, `created_at`)
VALUES
    (1, 'Metro 3.1 Nhổn - Cầu Giấy 05:00', 'M3O-0500', 'active', NOW()),
    (2, 'Metro 3.1 Cầu Giấy - Nhổn 05:00', 'M3I-0500', 'active', NOW()),
    (3, 'Metro 3.1 Nhổn - Cầu Giấy 09:00', 'M3O-0900', 'active', NOW()),
    (4, 'Metro 3.1 Cầu Giấy - Nhổn 09:00', 'M3I-0900', 'active', NOW()),
    (5, 'Metro 3.1 Nhổn - Cầu Giấy 13:00', 'M3O-1300', 'active', NOW()),
    (6, 'Metro 3.1 Cầu Giấy - Nhổn 13:00', 'M3I-1300', 'active', NOW()),
    (7, 'Metro 3.1 Nhổn - Cầu Giấy 17:00', 'M3O-1700', 'active', NOW()),
    (8, 'Metro 3.1 Cầu Giấy - Nhổn 17:00', 'M3I-1700', 'active', NOW()),
    (9, 'Metro 3.1 Nhổn - Cầu Giấy 20:30', 'M3O-2030', 'active', NOW()),
    (10, 'Metro 3.1 Cầu Giấy - Nhổn 20:30', 'M3I-2030', 'active', NOW());

USE `schedules-service`;

DROP TEMPORARY TABLE IF EXISTS `metro_run_seed`;
CREATE TEMPORARY TABLE `metro_run_seed` (
    `train_number` VARCHAR(20) NOT NULL,
    `direction` VARCHAR(10) NOT NULL,
    `base_time` TIME NOT NULL,
    PRIMARY KEY (`train_number`)
);

INSERT INTO `metro_run_seed` (`train_number`, `direction`, `base_time`)
VALUES
    ('M3O-0500', 'OUTBOUND', '05:00:00'),
    ('M3I-0500', 'INBOUND',  '05:00:00'),
    ('M3O-0900', 'OUTBOUND', '09:00:00'),
    ('M3I-0900', 'INBOUND',  '09:00:00'),
    ('M3O-1300', 'OUTBOUND', '13:00:00'),
    ('M3I-1300', 'INBOUND',  '13:00:00'),
    ('M3O-1700', 'OUTBOUND', '17:00:00'),
    ('M3I-1700', 'INBOUND',  '17:00:00'),
    ('M3O-2030', 'OUTBOUND', '20:30:00'),
    ('M3I-2030', 'INBOUND',  '20:30:00');

DROP TEMPORARY TABLE IF EXISTS `metro_date_seed`;
CREATE TEMPORARY TABLE `metro_date_seed` (
    `service_date` DATE NOT NULL PRIMARY KEY
);

INSERT INTO `metro_date_seed` (`service_date`)
WITH RECURSIVE `date_series` (`service_date`, `day_no`) AS (
    SELECT DATE_ADD(CURDATE(), INTERVAL 1 DAY), 1
    UNION ALL
    SELECT DATE_ADD(`service_date`, INTERVAL 1 DAY), `day_no` + 1
    FROM `date_series`
    WHERE `day_no` < 14
)
SELECT `service_date`
FROM `date_series`;

-- Mỗi chuyến chạy qua toàn tuyến; tạo các cặp ga khác nhau để hành khách
-- có thể tìm từ bất kỳ ga nào đến bất kỳ ga nào theo đúng thứ tự tuyến.
INSERT INTO `schedules-service`.`schedules`
    (`train_ref_id`, `train_number_snapshot`,
     `departure_station_ref_id`, `departure_station_name_snapshot`,
     `arrival_station_ref_id`, `arrival_station_name_snapshot`,
     `departure_time`, `arrival_time`, `status`, `created_at`)
SELECT
    tr.`id`, tr.`train_number`,
    dep.`id`, dep.`name`,
    arr.`id`, arr.`name`,
    DATE_ADD(
        CAST(CONCAT(ds.`service_date`, ' ', TIME_FORMAT(run.`base_time`, '%H:%i:%s')) AS DATETIME),
        INTERVAL CASE
            WHEN run.`direction` = 'OUTBOUND' THEN (dep.`id` - 1) * 5
            ELSE (8 - dep.`id`) * 5
        END MINUTE
    ),
    DATE_ADD(
        CAST(CONCAT(ds.`service_date`, ' ', TIME_FORMAT(run.`base_time`, '%H:%i:%s')) AS DATETIME),
        INTERVAL CASE
            WHEN run.`direction` = 'OUTBOUND' THEN (arr.`id` - 1) * 5
            ELSE (8 - arr.`id`) * 5
        END MINUTE
    ),
    'scheduled', NOW()
FROM `metro_date_seed` ds
CROSS JOIN `metro_run_seed` run
JOIN `trains-service`.`trains` tr ON tr.`train_number` = run.`train_number`
CROSS JOIN `stations-service`.`stations` dep
CROSS JOIN `stations-service`.`stations` arr
WHERE (
        run.`direction` = 'OUTBOUND'
        AND dep.`id` < arr.`id`
    ) OR (
        run.`direction` = 'INBOUND'
        AND dep.`id` > arr.`id`
    );

-- Vé lượt theo số ga di chuyển, dùng biểu giá tiền mặt hiện hành.
INSERT INTO `tickets-service`.`tickets`
    (`schedule_ref_id`, `name`, `price`, `total_quantity`, `sold_quantity`,
     `description`, `status`, `departure_date`, `departure_time_snapshot`,
     `from_station`, `to_station`, `train_number`, `train_number_snapshot`,
     `route_snapshot`, `created_at`)
SELECT
    s.`id`,
    CONCAT('Vé lượt Metro 3.1 ', s.`departure_station_name_snapshot`, ' - ', s.`arrival_station_name_snapshot`),
    CASE ABS(dep.`id` - arr.`id`)
        WHEN 1 THEN 9000
        WHEN 2 THEN 10000
        WHEN 3 THEN 11000
        WHEN 4 THEN 12000
        WHEN 5 THEN 13000
        WHEN 6 THEN 14000
        WHEN 7 THEN 15000
    END,
    300, 0,
    CONCAT('Vé lượt tiền mặt Metro 3.1; ', ABS(dep.`id` - arr.`id`), ' ga; chỉ dùng cho đúng hành trình.'),
    'active', DATE(s.`departure_time`), s.`departure_time`,
    s.`departure_station_name_snapshot`, s.`arrival_station_name_snapshot`,
    s.`train_number_snapshot`, s.`train_number_snapshot`,
    CONCAT(s.`departure_station_name_snapshot`, ' → ', s.`arrival_station_name_snapshot`), NOW()
FROM `schedules-service`.`schedules` s
JOIN `stations-service`.`stations` dep ON dep.`id` = s.`departure_station_ref_id`
JOIN `stations-service`.`stations` arr ON arr.`id` = s.`arrival_station_ref_id`;

-- Dọn temporary tables.
DROP TEMPORARY TABLE IF EXISTS `metro_date_seed`;
DROP TEMPORARY TABLE IF EXISTS `metro_run_seed`;

SET FOREIGN_KEY_CHECKS = 1;
