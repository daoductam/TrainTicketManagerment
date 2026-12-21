# Tài khoản và hướng dẫn kiểm thử Train Ticket Management

Ngày cập nhật: 21/12/2026

## 1. Địa chỉ truy cập

| Thành phần | Địa chỉ |
| --- | --- |
| Admin Dashboard | http://127.0.0.1:5173/signin |
| Client Portal | http://127.0.0.1:5174 |
| API Gateway | http://127.0.0.1:8888 |
| API base URL | http://127.0.0.1:8888/api |

Toàn bộ stack hiện đã được khởi động: MySQL `3306`, Redis `6379`, backend `5001–5007`, Gateway `8888`, Admin `5173` và Client `5174`.

## 2. Tài khoản kiểm thử

### 2.1 Quản trị viên

| Trường | Giá trị |
| --- | --- |
| Username | `admin` |
| Password | `admin123` |
| Email | `admin@example.com` |
| Role | `ADMIN` |
| Đăng nhập | http://127.0.0.1:5173/signin |

Tài khoản này được tạo bởi `DataInitializer` khi username `admin` chưa tồn tại. Đã kiểm tra đăng nhập thực tế qua Gateway và nhận HTTP `200`.

### 2.2 Khách hàng kiểm thử

| Trường | Giá trị |
| --- | --- |
| Username | `testuser` |
| Password | `admin123` |
| Email | `testuser@example.com` |
| Role | `USER` |
| Đăng nhập | http://127.0.0.1:5174/login |

Tài khoản này được tạo riêng cho kiểm thử và đã đăng nhập thành công qua Gateway. Signup công khai luôn tạo role `USER`, không thể tự đăng ký role `ADMIN`.

> Không dùng hai mật khẩu trên cho production.

## 3. Kiểm tra nhanh hệ thống

Mở Terminal tại thư mục repo:

```bash
export API=http://127.0.0.1:8888/api

curl -i "$API/stations"
curl -i "$API/schedules"
curl -i "$API/tickets"
```

Kết quả mong đợi là HTTP `200`. Response `[]` chỉ có nghĩa là service đang chạy nhưng chưa có bản ghi phù hợp.

Kiểm tra hạ tầng:

```bash
redis-cli ping
mysql --socket=/tmp/mysql.sock -uroot -e "SHOW DATABASES;"
```

Kết quả Redis phải là `PONG`. MySQL phải có bảy database: `auth-service`, `trains-service`, `stations-service`, `tickets-service`, `schedules-service`, `orders-service`, `payment-service`.

## 4. Kiểm thử Admin Dashboard

1. Mở http://127.0.0.1:5173/signin.
2. Nhập `admin` / `admin123` rồi bấm **Login**.
3. Kiểm tra lần lượt:
   - **Dashboard**: đọc được số liệu tổng quan.
   - **Quản lý Ga**: xem, thêm, sửa và xóa ga.
   - **Quản lý Tàu**: xem, thêm, đổi trạng thái và xóa tàu.
   - **Quản lý Lịch trình**: xem lịch trình và tạo lịch mới.
   - **Quản lý Vé**: xem loại vé và số lượng còn lại.
   - **Thống kê**: đọc được số liệu đơn hàng.
   - **Gate Scanner**: mở được màn hình quét QR.

Khi kiểm thử CRUD, nên tạo bản ghi có tên bắt đầu bằng `TEST-`, sau đó xóa bản ghi đó để không làm bẩn dữ liệu local.

## 5. Kiểm thử Client Portal

1. Mở http://127.0.0.1:5174/login.
2. Đăng nhập bằng `testuser` / `admin123`.
3. Mở **Tài khoản** và kiểm tra tên `Test User`, email `testuser@example.com`.
4. Đăng xuất, sau đó xác nhận trang quay về trang chủ.

Để kiểm thử đầy đủ tìm chuyến và đặt vé, database phải có một lịch trình tương lai cùng loại vé còn chỗ. Có thể dùng dữ liệu mẫu ở mục 6 trước.

## 6. Dữ liệu Metro Nhổn – Cầu Giấy

Dữ liệu cũ đã được xóa khỏi các bảng ga, tàu, lịch trình, loại vé, booking, order, giao dịch thanh toán và gate event. Tài khoản đăng nhập vẫn được giữ nguyên.

Bộ dữ liệu hiện tại được nạp bằng:

```bash
cd /Users/daoductam/Projects/TrainTicketManagerment
mysql --socket=/tmp/mysql.sock -uroot < scripts/reset-seed-metro-nhon-cau-giay.sql
```

Số lượng sau khi seed:

- 8 ga đang khai thác: Nhổn, Minh Khai, Phú Diễn, Cầu Diễn, Lê Đức Thọ, Đại học Quốc gia Hà Nội, Chùa Hà, Cầu Giấy.
- 10 đoàn tàu mẫu theo hai chiều.
- 3.920 lịch trình trong 14 ngày kế tiếp.
- 3.920 vé lượt tương ứng với các cặp ga khác nhau.
- Không có ga trùng tên và không có lịch trình có ga đi trùng ga đến.
- Không seed order/booking giả; đặt vé mới sẽ tạo dữ liệu thật trong local database.

Giá vé lượt tiền mặt theo số ga di chuyển:

| Số ga | Giá |
| ---: | ---: |
| 1 | 9.000 VNĐ |
| 2 | 10.000 VNĐ |
| 3 | 11.000 VNĐ |
| 4 | 12.000 VNĐ |
| 5 | 13.000 VNĐ |
| 6 | 14.000 VNĐ |
| 7 / toàn đoạn 8 ga | 15.000 VNĐ |

Các lượt chạy được sinh trong khung 05:00–22:00; lượt cuối khởi hành 20:30 và đến ga cuối lúc 21:05. Dữ liệu dùng 8 ga đang vận hành của đoạn Nhổn–Cầu Giấy; các ga ngầm Kim Mã, Cát Linh, Văn Miếu và Ga Hà Nội chưa được seed thành ga hoạt động.

Nguồn tham khảo:

- https://metrohanoi.vn/line/map
- https://metrohanoi.vn/fares/ticket-policy
- https://vqh.hanoi.gov.vn/index.php?language=vi&nv=news&op=tin-lien-ket/metro-nhon-ga-ha-noi-doan-tren-cao-chinh-thuc-van-hanh-thuong-mai-2672.html

Kiểm thử đặt vé:

1. Đăng nhập Client Portal bằng `testuser` / `admin123`.
2. Chọn hai ga khác nhau, ví dụ **Nhổn** → **Cầu Giấy**.
3. Chọn ngày từ ngày mai đến 14 ngày tiếp theo.
4. Chọn giờ trong khoảng 05:00–21:00 rồi bấm **Tìm tàu**.
5. Chọn chuyến, đặt vé và kiểm tra tại **Vé của tôi**.

## 7. Kiểm thử API đăng nhập

Cần cài `jq` để đọc JSON dễ hơn. Có thể dùng `brew install jq` nếu máy chưa có.

```bash
export API=http://127.0.0.1:8888/api

export ADMIN_TOKEN=$(curl -sS \
  -H 'Content-Type: application/json' \
  -X POST "$API/auth/signin" \
  -d '{"username":"admin","password":"admin123"}' \
  | jq -r '.accessToken')

export USER_TOKEN=$(curl -sS \
  -H 'Content-Type: application/json' \
  -X POST "$API/auth/signin" \
  -d '{"username":"testuser","password":"admin123"}' \
  | jq -r '.accessToken')

test -n "$ADMIN_TOKEN" && echo "Admin login OK" || echo "Admin login FAILED"
test -n "$USER_TOKEN" && echo "User login OK" || echo "User login FAILED"

curl -sS -H "Authorization: Bearer $ADMIN_TOKEN" "$API/auth/me" | jq
curl -sS -H "Authorization: Bearer $USER_TOKEN" "$API/auth/me" | jq
```

Kiểm tra phân quyền:

```bash
# Request không có token phải bị từ chối ở các endpoint được bảo vệ.
curl -i "$API/orders"

# Admin có thể đọc danh sách đơn hàng.
curl -i -H "Authorization: Bearer $ADMIN_TOKEN" "$API/orders"
```

HTTP `401` hoặc `403` ở request không có token là kết quả đúng của kiểm thử bảo mật.

## 8. Kiểm thử QR và Gate Scanner

Luồng QR cần một booking chưa hết hạn:

1. Đăng nhập Client Portal và tạo booking từ lịch trình tương lai.
2. Mở **Vé của tôi**, hiển thị QR.
3. Đăng nhập Admin Dashboard bằng tài khoản admin.
4. Mở **Gate Scanner** và quét QR lần đầu.
5. Quét lại cùng QR lần thứ hai.

Kết quả mong đợi:

- Lần đầu: vé hợp lệ và được chấp nhận.
- Lần hai: bị từ chối do vé đã sử dụng hoặc trả về trạng thái `DUPLICATE`.

Có thể lấy QR bằng API nếu đã có `BOOKING_ID`:

```bash
curl -sS \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  "$API/bookings/$BOOKING_ID/qr" | jq
```

QR chỉ hợp lệ từ 120 phút trước giờ khởi hành đến 30 phút sau giờ khởi hành. Không dùng QR demo cũ trong database để kiểm tra lượt scan thành công nếu thời gian hiệu lực đã qua.

## 9. Chạy test tự động

### Frontend Admin

```bash
cd frontend
npm run test:run
npm run lint
npm run build
```

### Frontend Client

```bash
cd frontend-client
npm run build
```

### Backend

Mỗi service là một Maven project độc lập:

```bash
for service in auth-service stations-service trains-service schedules-service tickets-service orders-service payment-service gateway; do
  echo "=== $service ==="
  (cd "multie_services/$service" && bash mvnw test)
done
```

### Playwright E2E

E2E cần backend, hai frontend và dữ liệu mẫu ở mục 6:

```bash
cd frontend
npx playwright install chromium

ADMIN_URL=http://127.0.0.1:5173 \
CLIENT_URL=http://127.0.0.1:5174 \
npm run e2e
```

Các test E2E có thao tác tạo/sửa/xóa dữ liệu và tạo đơn hàng, vì vậy chỉ chạy trên database local/test, không chạy trên production.

## 10. Lỗi thường gặp

### Đăng nhập được nhưng không thấy dữ liệu

Kiểm tra đã chạy `scripts/reset-seed-metro-nhon-cau-giay.sql` hoặc đã tạo ga, tàu, lịch trình và loại vé bằng Admin Dashboard chưa.

### Client bị chuyển về trang Login

Kiểm tra Gateway `8888`, CORS và các API:

```bash
curl -i "$API/stations"
curl -i "$API/schedules"
curl -i "$API/tickets"
```

### Gateway không chạy

Kiểm tra Redis:

```bash
redis-cli ping
```

Nếu MySQL local dùng root không mật khẩu như máy hiện tại, các service cần được khởi động với biến môi trường:

```bash
SPRING_DATASOURCE_PASSWORD= mvn spring-boot:run
```

### Không dùng được QR demo

Kiểm tra `validFrom` và `validUntil`. QR hết thời gian hiệu lực phải được tạo lại từ một booking có lịch trình tương lai.
