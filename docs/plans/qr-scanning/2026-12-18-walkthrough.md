# Walkthrough: Quét QR và kiểm soát vé tại cổng

- **Ngày hoàn thành:** 2026-12-18
- **Chế độ:** Standard
- **Đặc tả:** [`2026-12-18-spec.md`](./2026-12-18-spec.md)
- **Kế hoạch:** [`2026-12-18-plan.md`](./2026-12-18-plan.md)

## Kết quả

Đã triển khai luồng QR end-to-end:

1. `auth-service` có role `GATE_OPERATOR`; public signup luôn tạo `USER`; ADMIN có endpoint đổi role.
2. `tickets-service` phát hành Booking/QR riêng cho từng passenger, QR là RS256 JWS không chứa PII, có thời hạn snapshot theo giờ khởi hành và khóa phát hành idempotent.
3. `orders-service` gọi endpoint nội bộ sau các transition confirmed/paid; request dùng `X-Internal-Service-Token`.
4. Gate API hỗ trợ scan đơn, batch tối đa 100 item, idempotency, audit `GateEvent`, row lock và các decision `ACCEPTED`, `ACCEPTED_OFFLINE`, `ALREADY_USED`, `CONFLICT`, `EXPIRED`, `CANCELLED`, `INVALID`, `DUPLICATE`.
5. Gateway route `/api/bookings/**` và `/api/gate/**` tới tickets-service.
6. Admin Dashboard có `/gate/scanner`, camera qua native `BarcodeDetector`, nhập token thủ công, xác minh local bằng Web Crypto, IndexedDB queue và batch sync.
7. Client Portal hiển thị QR riêng trên `MyTickets` cho từng passenger bằng `qrcode.react`.
8. Legacy endpoint tra cứu ticket-code được giới hạn cho `ADMIN/GATE_OPERATOR`; QR không được phát hành lại cho Booking đã dùng.

## Kiểm thử đã chạy

- Backend: `mvn -q test` pass cho cả 8 module: auth, gateway, orders, payment, schedules, stations, tickets, trains. Tickets có 4 test pass, gồm QR signing/tamper/PII và gate consume/idempotency.
- Admin Dashboard: `npm run test:run` — 4 test files, **41/41 tests pass**.
- Admin Dashboard: `npm run build` pass.
- Client Portal: `npm run build` pass.
- ESLint các file QR mới và file role guard pass.
- `git diff --check` pass.

Các test Spring Boot dùng H2 ở `src/test/resources/application.properties` và dependency test-scope để không phụ thuộc MySQL/Redis local. Runtime production vẫn dùng cấu hình MySQL hiện có.

## Sai khác có chủ đích

- Dùng native `BarcodeDetector` thay vì thêm thư viện camera riêng; manual input luôn là fallback khi browser không hỗ trợ.
- Thêm `qrcode.react` chỉ cho việc render QR ở Client Portal.
- Repository chưa có Playwright harness dùng được cho luồng này, nên bổ sung Vitest/unit coverage và build verification; E2E camera thật cần được thêm khi có harness frontend chuẩn.
- Chưa chạy smoke test với MySQL/Redis thật trong môi trường này; các context tests chạy bằng H2.

## Cấu hình vận hành

- Production cần cung cấp RSA private/public key, `QR_SIGNING_KEY_ID`, issuer/audience và token nội bộ Orders → Tickets qua secret manager/env.
- Local fallback tạo key RSA tạm thời khi chưa cấu hình PEM; restart tickets-service sẽ làm token local cũ không còn verify được.
- Migration nằm tại `multie_services/tickets-service/src/main/resources/db/migration/V1__qr_scanning.sql`; local vẫn tương thích `ddl-auto=update`.

## Lint baseline

Full `npm run lint` của Admin Dashboard vẫn báo các lỗi tồn tại trước đó ở file cũ/config (69 errors, 7 warnings). Các file mới của QR đã được lint riêng và pass; baseline này không thuộc phạm vi thay đổi QR.

## Handoff

Không đưa `.gitignore`, các file `auth-service/target/**` đã bị xóa theo yêu cầu trước đó, hoặc `TTQ_Danh_sach_cong_viec.xlsx` vào commit implementation.
