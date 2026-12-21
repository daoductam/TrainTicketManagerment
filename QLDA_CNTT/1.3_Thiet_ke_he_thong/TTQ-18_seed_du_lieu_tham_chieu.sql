-- VQR-2026-NGHN | TTQ-18 | Dữ liệu tham chiếu ban đầu | phiên bản 1.0
-- Nguồn ga và giá: dữ liệu công khai Hanoi Metro thu thập 19/10/2026 (data/ga_nhon_2026-10-19).
-- Phiên bản giá được nạp ở trạng thái DRAFT; chỉ duyệt sau khi XN01 được xác nhận.
SET NAMES utf8mb4;
SET time_zone = '+00:00';
USE vqr_nghn;

INSERT INTO station (station_id, name, sequence_no, status, sellable) VALUES
  ('HN31_01', 'Nhổn', 1, 'ACTIVE', 1),
  ('HN31_02', 'Minh Khai', 2, 'ACTIVE', 1),
  ('HN31_03', 'Phú Diễn', 3, 'ACTIVE', 1),
  ('HN31_04', 'Cầu Diễn', 4, 'ACTIVE', 1),
  ('HN31_05', 'Lê Đức Thọ', 5, 'ACTIVE', 1),
  ('HN31_06', 'Đại học Quốc gia Hà Nội', 6, 'ACTIVE', 1),
  ('HN31_07', 'Chùa Hà', 7, 'ACTIVE', 1),
  ('HN31_08', 'Cầu Giấy', 8, 'ACTIVE', 1);

INSERT INTO staff_role (role_code, name, description) VALUES
  ('SELLER', 'Nhân viên bán vé', 'Tra cứu giao dịch, xác nhận tiền mặt mô phỏng, đối chiếu, hỗ trợ tại ga được cấp'),
  ('INSPECTOR', 'Nhân viên soát vé', 'Quét vé trên thiết bị của ga được cấp, xem lịch sử quét'),
  ('REPORTER', 'Người xem báo cáo', 'Xem tổng quan, báo cáo và xuất dữ liệu theo ga được cấp'),
  ('CATALOG_ADMIN', 'Quản trị ga và bảng giá', 'Quản lý ga, thiết bị, lập và duyệt phiên bản giá (người duyệt khác người lập)'),
  ('ACCOUNT_ADMIN', 'Quản trị tài khoản', 'Quản lý tài khoản, vai trò, phạm vi ga; xem nhật ký kiểm toán');

INSERT INTO qr_key (key_id, status, activated_at, note) VALUES ('k1', 'ACTIVE', CURRENT_TIMESTAMP(3), 'Khóa ký đầu tiên; giá trị khóa đặt trong biến môi trường QR_KEYS');

INSERT INTO fare_version (version_code, effective_from, status, source_note) VALUES
  ('CASH-2025-08-REF', '2025-07-31 17:00:00.000', 'DRAFT', 'Giá vé lượt tiền mặt công bố áp dụng 01/08/2025, thu thập 19/10/2026; chờ XN01');
SET @fv := LAST_INSERT_ID();
INSERT INTO fare_rule (fare_version_id, origin_station_id, destination_station_id, payment_method, ticket_type, amount_vnd) VALUES
  (@fv, 'HN31_01', 'HN31_02', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_01', 'HN31_03', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_01', 'HN31_04', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_01', 'HN31_05', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_01', 'HN31_06', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_01', 'HN31_07', 'CASH', 'SINGLE', 14000),
  (@fv, 'HN31_01', 'HN31_08', 'CASH', 'SINGLE', 15000),
  (@fv, 'HN31_02', 'HN31_01', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_02', 'HN31_03', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_02', 'HN31_04', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_02', 'HN31_05', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_02', 'HN31_06', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_02', 'HN31_07', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_02', 'HN31_08', 'CASH', 'SINGLE', 14000),
  (@fv, 'HN31_03', 'HN31_01', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_03', 'HN31_02', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_03', 'HN31_04', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_03', 'HN31_05', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_03', 'HN31_06', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_03', 'HN31_07', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_03', 'HN31_08', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_04', 'HN31_01', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_04', 'HN31_02', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_04', 'HN31_03', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_04', 'HN31_05', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_04', 'HN31_06', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_04', 'HN31_07', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_04', 'HN31_08', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_05', 'HN31_01', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_05', 'HN31_02', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_05', 'HN31_03', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_05', 'HN31_04', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_05', 'HN31_06', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_05', 'HN31_07', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_05', 'HN31_08', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_06', 'HN31_01', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_06', 'HN31_02', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_06', 'HN31_03', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_06', 'HN31_04', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_06', 'HN31_05', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_06', 'HN31_07', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_06', 'HN31_08', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_07', 'HN31_01', 'CASH', 'SINGLE', 14000),
  (@fv, 'HN31_07', 'HN31_02', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_07', 'HN31_03', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_07', 'HN31_04', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_07', 'HN31_05', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_07', 'HN31_06', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_07', 'HN31_08', 'CASH', 'SINGLE', 9000),
  (@fv, 'HN31_08', 'HN31_01', 'CASH', 'SINGLE', 15000),
  (@fv, 'HN31_08', 'HN31_02', 'CASH', 'SINGLE', 14000),
  (@fv, 'HN31_08', 'HN31_03', 'CASH', 'SINGLE', 13000),
  (@fv, 'HN31_08', 'HN31_04', 'CASH', 'SINGLE', 12000),
  (@fv, 'HN31_08', 'HN31_05', 'CASH', 'SINGLE', 11000),
  (@fv, 'HN31_08', 'HN31_06', 'CASH', 'SINGLE', 10000),
  (@fv, 'HN31_08', 'HN31_07', 'CASH', 'SINGLE', 9000);

-- Kiosk và thiết bị mẫu ở trạng thái DISABLED; cấp mã bí mật và kích hoạt bằng chức năng quản trị (TTQ-22).
INSERT INTO kiosk (kiosk_id, station_id, label, status, credential_hash) VALUES ('KIOSK-HN31_01-01', 'HN31_01', 'Kiosk demo ga Nhổn', 'DISABLED', '!unset');
INSERT INTO scanner_device (device_id, station_id, direction, device_type, status, credential_hash) VALUES
  ('GATE-HN31_01-IN', 'HN31_01', 'IN', 'WEBCAM', 'DISABLED', '!unset'),
  ('GATE-HN31_08-OUT', 'HN31_08', 'OUT', 'WEBCAM', 'DISABLED', '!unset');
