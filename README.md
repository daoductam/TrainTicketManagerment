# Train Ticket Management

Hệ thống quản lý và đặt vé tàu trực tuyến theo kiến trúc microservices.

README này dành cho người mới clone project lần đầu. Nội dung bao gồm:

- hiểu nghiệp vụ và luồng dữ liệu;
- cài MySQL, Redis, Java và Node.js;
- khởi động toàn bộ backend và hai frontend;
- tạo dữ liệu thật qua API hoặc giao diện quản trị;
- đăng ký khách hàng, tìm chuyến, đặt vé, lấy QR và thử check-in;
- chạy test, build và E2E test.

> Đây là cấu hình phát triển local. Mật khẩu MySQL, JWT secret, cổng thanh toán và khóa QR trong repository không được dùng cho production.

## 1. Nghiệp vụ tổng quan

Hệ thống có hai nhóm người dùng:

- **ADMIN**: tạo và quản lý ga, tàu, lịch trình, loại vé; xem thống kê; thao tác tại cổng kiểm soát.
- **USER**: đăng ký, đăng nhập, tìm lịch trình, đặt vé, xem vé của mình, lấy QR và hủy đơn của mình.

Luồng nghiệp vụ chính:

~~~text
ADMIN tạo Ga + Tàu
        ↓
ADMIN tạo Lịch trình (tàu, ga đi, ga đến, giờ đi/đến)
        ↓
ADMIN tạo Loại vé cho Lịch trình (giá, số lượng)
        ↓
USER tìm chuyến trên Client Portal
        ↓
USER tạo Order
        ↓
Orders Service kiểm tra vé/lịch trình
        ├─ tính lại tổng tiền
        ├─ giảm số lượng vé còn lại
        └─ tạo Booking cho từng hành khách và QR
        ↓
USER xem vé/QR tại “Vé của tôi”
        ↓
ADMIN hoặc GATE_OPERATOR quét QR tại cổng
~~~

Trong bản local hiện tại, POST /api/orders/create xác nhận đơn và đánh dấu đã thanh toán ngay. Payment Service có cổng mẫu VNPay và Momo, nhưng chưa kết nối cổng thanh toán thật.

## 2. Kiến trúc và các thành phần

Request từ trình duyệt đi qua Gateway:

~~~text
Admin Dashboard :5173 ─┐
                       ├──> API Gateway :8888 ───> các microservice
Client Portal :5174 ───┘                              │
                                                     ├── MySQL
                                                     └── Redis
~~~

### Backend

| Service | Port | Database | Trách nhiệm |
| --- | ---: | --- | --- |
| Gateway | 8888 | Không có | Route API, CORS, rate limit qua Redis |
| Auth Service | 5001 | auth-service | Đăng ký, đăng nhập, JWT, refresh token, user/role |
| Trains Service | 5002 | trains-service | Quản lý tàu |
| Stations Service | 5003 | stations-service | Quản lý ga |
| Tickets Service | 5004 | tickets-service | Loại vé, tồn vé, booking, QR, gate scan |
| Schedules Service | 5005 | schedules-service | Lịch trình tàu |
| Orders Service | 5006 | orders-service | Đơn hàng và điều phối đặt vé |
| Payment Service | 5007 | payment-service | Ghi transaction và mô phỏng thanh toán |

### Frontend

| Ứng dụng | Thư mục | Port | Mục đích |
| --- | --- | ---: | --- |
| Admin Dashboard | frontend/ | 5173 | CRUD dữ liệu, dashboard, thống kê, gate scanner |
| Client Portal | frontend-client/ | 5174 | Tìm chuyến, đặt vé, xem vé và QR |

### Giao tiếp giữa service

- Gateway định tuyến các request /api/** đến service tương ứng.
- Orders Service gọi trực tiếp Tickets Service, Schedules Service và Payment Service qua localhost.
- Tickets Service gọi Schedules Service khi tạo loại vé để lấy snapshot tuyến và thời gian.
- Mỗi service dùng một database riêng; các trường *_ref_id là tham chiếu logic, không phải khóa ngoại MySQL giữa các database.

## 3. Cấu trúc repository

~~~text
.
├── frontend/                  # Admin Dashboard - React 19 + Vite
├── frontend-client/           # Client Portal - React 18 + Vite
├── multie_services/
│   ├── gateway/
│   ├── auth-service/
│   ├── trains-service/
│   ├── stations-service/
│   ├── tickets-service/
│   ├── schedules-service/
│   ├── orders-service/
│   ├── payment-service/
│   └── *.bat                  # script hỗ trợ Windows
├── scripts/
├── docs/                      # tài liệu nội bộ, không phải seed database
└── README.md
~~~

Mỗi backend service là một Maven project độc lập và có mvnw riêng. Repository không có Maven parent ở thư mục gốc và không có docker-compose.yml.

## 4. Yêu cầu môi trường

| Thành phần | Phiên bản khuyến nghị | Kiểm tra |
| --- | --- | --- |
| Java JDK | 21 | java -version |
| Maven | Không bắt buộc cài global; dùng Maven Wrapper | bash multie_services/auth-service/mvnw -version |
| Node.js | 18+; nên dùng 20 LTS | node -v |
| npm | đi kèm Node.js | npm -v |
| MySQL | 8.x | mysql --version |
| Redis | 6+ | redis-cli ping |
| Git | phiên bản hiện hành | git --version |
| curl | có sẵn trên macOS/Linux; Windows 10+ thường có | curl --version |

Nếu dùng macOS/Homebrew:

~~~bash
brew install openjdk@21 node mysql redis
brew services start mysql
brew services start redis
~~~

Trên Windows, cài JDK 21, Node.js, MySQL và Redis rồi dùng mvnw.cmd thay cho ./mvnw.

## 5. Clone và chuẩn bị database

### 5.1 Clone project

Thay URL mẫu bên dưới bằng URL Git thật của project:

~~~bash
git clone https://github.com/your-org/TrainTicketManagerment.git
cd TrainTicketManagerment
~~~

### 5.2 Tạo bảy database MySQL

Hibernate tự tạo bảng khi service khởi động vì đang dùng spring.jpa.hibernate.ddl-auto=update, nhưng database phải được tạo trước.

~~~bash
mysql -u root -p
~~~

Sau đó chạy SQL:

~~~sql
CREATE DATABASE IF NOT EXISTS `auth-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `trains-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `stations-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `tickets-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `schedules-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `orders-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS `payment-service`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
SHOW DATABASES;
~~~

Cấu hình mặc định trong các file application.properties:

~~~text
MySQL host:     localhost:3306
MySQL username: root
MySQL password: 123456
~~~

Nếu MySQL dùng password khác, sửa spring.datasource.username và spring.datasource.password trong bảy file application.properties. Không commit password thật vào Git.

### 5.3 Kiểm tra Redis

Gateway dùng Redis cho rate limiting:

~~~bash
redis-cli ping
# Kết quả mong đợi: PONG
~~~

Nếu Redis chưa chạy:

~~~bash
redis-server
~~~

## 6. Khởi động backend

Mở tám terminal riêng. Dùng thứ tự dưới đây để log dễ đọc; các service có thể chạy song song sau khi MySQL và Redis đã sẵn sàng.

### macOS/Linux

~~~bash
# Terminal 1
cd multie_services/auth-service
bash mvnw spring-boot:run

# Terminal 2
cd multie_services/stations-service
bash mvnw spring-boot:run

# Terminal 3
cd multie_services/trains-service
bash mvnw spring-boot:run

# Terminal 4
cd multie_services/schedules-service
bash mvnw spring-boot:run

# Terminal 5
cd multie_services/tickets-service
bash mvnw spring-boot:run

# Terminal 6
cd multie_services/payment-service
bash mvnw spring-boot:run

# Terminal 7
cd multie_services/orders-service
bash mvnw spring-boot:run

# Terminal 8
cd multie_services/gateway
bash mvnw spring-boot:run
~~~

Dùng bash mvnw vì Maven Wrapper có thể chưa có quyền executable sau khi clone. Nếu muốn chạy trực tiếp:

~~~bash
chmod +x multie_services/*/mvnw
~~~

### Windows PowerShell/CMD

Trong từng thư mục service:

~~~bat
mvnw.cmd spring-boot:run
~~~

Các file multie_services/restart-core-services.bat và multie_services/test-services.bat chỉ hỗ trợ một phần service. Để test đặt vé, phải khởi động đủ Auth, Stations, Trains, Schedules, Tickets, Orders, Payment và Gateway.

### Dữ liệu được tạo tự động

Lần đầu Auth Service chạy trên database trống, DataInitializer tạo:

~~~text
username: admin
password: admin123
role:     ADMIN
email:    admin@example.com
~~~

Payment Service tự tạo hai payment gateway mẫu: VNPay và Momo.

Stations, trains, schedules, tickets và test user không được seed tự động. Bạn phải tạo chúng qua Admin Dashboard hoặc API ở phần 9.

## 7. Khởi động frontend

### Admin Dashboard

~~~bash
cd frontend
npm install
npm run dev -- --port 5173
~~~

Mở http://localhost:5173/signin.

Route chính:

~~~text
/signin          Đăng nhập quản trị
/admin-dashboard Dashboard
/stations        Quản lý ga
/trains          Quản lý tàu
/schedules       Quản lý lịch trình
/tickets         Quản lý loại vé
/analys          Thống kê
/gate/scanner    Quét QR tại cổng
~~~

### Client Portal

~~~bash
cd frontend-client
npm install
npm run dev -- --port 5174
~~~

Mở http://localhost:5174.

Client Portal mặc định gọi http://localhost:8888/api. Nếu cần đổi Gateway URL, tạo frontend-client/.env.local:

~~~env
VITE_API_BASE_URL=http://localhost:8888/api
~~~

Admin Dashboard ở development cũng gọi Gateway tại http://localhost:8888/api.

## 8. Kiểm tra hệ thống sau khi khởi động

Project không cấu hình Actuator health endpoint cho toàn bộ service, vì vậy hãy kiểm tra qua API thực tế:

~~~bash
curl -i http://localhost:8888/api/stations
curl -i http://localhost:8888/api/schedules
curl -i http://localhost:8888/api/tickets
~~~

Database mới có thể trả về []: service và Gateway đã chạy nhưng chưa có dữ liệu.

Nếu request lỗi:

1. xem log terminal của service tương ứng;
2. kiểm tra database đã tạo đúng tên có dấu gạch ngang chưa;
3. kiểm tra MySQL password trong application.properties;
4. kiểm tra service mà Orders/Tickets gọi trực tiếp đã chạy chưa;
5. kiểm tra Redis trước khi khởi động Gateway;
6. kiểm tra port không bị process khác chiếm.

## 9. Tạo dữ liệu thật bằng API

Phần này tạo dataset tối thiểu: admin → ga/tàu/lịch trình/vé → user → order → booking/QR.

Các lệnh dưới đây dùng macOS/Linux và cần jq để tự lấy ID. Nếu chưa có jq, cài bằng brew install jq hoặc copy ID từ JSON response rồi gán thủ công.

~~~bash
export API=http://localhost:8888/api
~~~

### 9.1 Đăng nhập admin

~~~bash
export ADMIN_TOKEN=$(curl -s -c /tmp/train-admin.cookies \
  -H 'Content-Type: application/json' \
  -X POST "$API/auth/signin" \
  -d '{"username":"admin","password":"admin123"}' \
  | jq -r '.accessToken')

test -n "$ADMIN_TOKEN" && echo "Admin token đã nhận" || echo "Đăng nhập admin thất bại"

curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "$API/auth/me" | jq
~~~

Nếu database Auth đã có dữ liệu cũ, admin có thể đã đổi password hoặc role; hãy dùng thông tin đang có.

### 9.2 Tạo hai ga

Station request hiện tại chỉ nhận name và address.

~~~bash
export HANOI_ID=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/stations" \
  -d '{"name":"Hà Nội","address":"120 Lê Duẩn, Hoàn Kiếm, Hà Nội"}' \
  | jq -r '.id')

export SAIGON_ID=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/stations" \
  -d '{"name":"Sài Gòn","address":"1 Nguyễn Thông, Quận 3, TP. Hồ Chí Minh"}' \
  | jq -r '.id')

echo "Hà Nội: $HANOI_ID; Sài Gòn: $SAIGON_ID"
~~~

### 9.3 Tạo tàu

Train request cần name, trainNumber và nên gửi status là active.

~~~bash
export TRAIN_ID=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/trains/create" \
  -d '{"name":"Thống Nhất 1","trainNumber":"SE1","status":"active"}' \
  | jq -r '.id')

echo "Train: $TRAIN_ID"
~~~

### 9.4 Tạo lịch trình

Lịch trình dùng LocalDateTime theo định dạng yyyy-MM-dd'T'HH:mm:ss. arrivalTime phải sau departureTime.

~~~bash
export SCHEDULE_ID=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/schedules/create" \
  -d "{\
    \"trainRefId\":$TRAIN_ID,\
    \"trainNumberSnapshot\":\"SE1\",\
    \"departureStationRefId\":$HANOI_ID,\
    \"departureStationNameSnapshot\":\"Hà Nội\",\
    \"arrivalStationRefId\":$SAIGON_ID,\
    \"arrivalStationNameSnapshot\":\"Sài Gòn\",\
    \"departureTime\":\"2027-01-10T08:00:00\",\
    \"arrivalTime\":\"2027-01-10T18:00:00\",\
    \"status\":\"scheduled\"\
  }" \
  | jq -r '.id')

echo "Schedule: $SCHEDULE_ID"
~~~

### 9.5 Tạo loại vé và số lượng tồn

Tickets Service gọi Schedules Service trực tiếp để kiểm tra lịch trình tồn tại và status phải là scheduled.

~~~bash
export TICKET_ID=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/tickets/create" \
  -d "{\
    \"scheduleRefId\":$SCHEDULE_ID,\
    \"name\":\"Vé tiêu chuẩn SE1\",\
    \"price\":250000,\
    \"description\":\"Vé ghế tiêu chuẩn tuyến Hà Nội - Sài Gòn\",\
    \"totalQuantity\":100,\
    \"status\":\"active\"\
  }" \
  | jq -r '.id')

echo "Ticket type: $TICKET_ID"
curl -s "$API/tickets/$TICKET_ID" | jq
~~~

Nếu một lệnh trả về null, bỏ phần jq -r '.id' để xem response đầy đủ. Lỗi thường gặp là ID sai, service phụ thuộc chưa chạy, hoặc lịch trình có status khác scheduled.

## 10. Chạy thử luồng khách hàng bằng dữ liệu thật

### 10.1 Tạo tài khoản USER

Signup công khai luôn tạo USER, không cho phép tự đặt role ADMIN.

~~~bash
curl -i -H 'Content-Type: application/json' \
  -X POST "$API/auth/signup" \
  -d '{
    "firstname":"Test",
    "lastname":"User",
    "username":"testuser",
    "email":"testuser@example.com",
    "password":"admin123"
  }'
~~~

Response signup hiện tại là text dạng “Tạo tài khoản thành công, id=...”, không phải JSON. Sau đó đăng nhập để lấy JWT:

~~~bash
export USER_TOKEN=$(curl -s -c /tmp/train-user.cookies \
  -H 'Content-Type: application/json' \
  -X POST "$API/auth/signin" \
  -d '{"username":"testuser","password":"admin123"}' \
  | jq -r '.accessToken')

export USER_ID=$(curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/auth/me" | jq -r '.id')

echo "User ID: $USER_ID"
~~~

### 10.2 Tạo đơn hàng và booking

Order request bắt buộc có passengerDetails là một chuỗi JSON chứa array hành khách.

~~~bash
export ORDER_ID=$(curl -s -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/orders/create" \
  -d "{\
    \"userRefId\":$USER_ID,\
    \"userEmailSnapshot\":\"testuser@example.com\",\
    \"scheduleRefId\":$SCHEDULE_ID,\
    \"ticketTypeRefId\":$TICKET_ID,\
    \"ticketTypeNameSnapshot\":\"Vé tiêu chuẩn SE1\",\
    \"quantity\":1,\
    \"totalAmount\":250000,\
    \"paymentMethod\":\"cash\",\
    \"passengerDetails\":\"[{\\\"fullName\\\":\\\"Test User\\\",\\\"email\\\":\\\"testuser@example.com\\\",\\\"phoneNumber\\\":\\\"0900000000\\\",\\\"idNumber\\\":\\\"012345678901\\\"}]\"\
  }" \
  | jq -r '.id')

echo "Order: $ORDER_ID"
curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/orders/$ORDER_ID" | jq
~~~

Khi tạo đơn thành công, Orders Service sẽ:

1. đọc giá và số lượng còn lại từ Tickets Service;
2. đọc lịch trình từ Schedules Service và lưu snapshot vào order;
3. tự tính lại totalAmount;
4. giảm soldQuantity của ticket;
5. tạo booking cho từng hành khách;
6. tạo mã xác nhận dạng BK-XXXXXXXX và QR metadata.

Kiểm tra booking:

~~~bash
curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/bookings/order/$ORDER_ID" | jq
~~~

Lấy QR cho booking đầu tiên:

~~~bash
export BOOKING_ID=$(curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/bookings/order/$ORDER_ID" | jq -r '.[0].id')

curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/bookings/$BOOKING_ID/qr" | jq
~~~

### 10.3 Kiểm tra trên Client Portal

1. Mở http://localhost:5174/register và tạo user, hoặc dùng testuser ở trên.
2. Đăng nhập tại http://localhost:5174/login.
3. Chọn ga đi Hà Nội, ga đến Sài Gòn, ngày 2027-01-10, giờ 08.
4. Chọn chuyến SE1.
5. Chọn số lượng vé rồi bấm Xác nhận đặt vé.
6. Mở Vé của tôi để xem trạng thái, mã vé và QR.

Nếu trang đăng ký không tự chuyển sang trạng thái đăng nhập, hãy đăng nhập lại. Backend signup chỉ trả thông báo tạo tài khoản; access token lấy ở signin.

### 10.4 Hủy order

User chỉ được hủy order thuộc về mình:

~~~bash
curl -s -H "Authorization: Bearer $USER_TOKEN" \
  -X PUT "$API/orders/$ORDER_ID/cancel" | jq
~~~

Order chuyển sang cancelled, payment status chuyển sang refunded và số lượng vé được hoàn lại.

### 10.5 Thử gate scan bằng QR

Gate endpoint yêu cầu role ADMIN hoặc GATE_OPERATOR:

~~~bash
export QR_TOKEN=$(curl -s -H "Authorization: Bearer $USER_TOKEN" \
  "$API/bookings/$BOOKING_ID/qr" | jq -r '.qrToken')

curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -X POST "$API/gate/scans" \
  -d "{\
    \"qrToken\":\"$QR_TOKEN\",\
    \"gateId\":\"GATE-HN-01\",\
    \"deviceId\":\"DEVICE-01\",\
    \"idempotencyKey\":\"scan-$BOOKING_ID-1\",\
    \"mode\":\"ONLINE\"\
  }" | jq
~~~

QR hợp lệ từ 120 phút trước giờ khởi hành đến 30 phút sau giờ khởi hành. Test ngoài khoảng thời gian đó sẽ trả về QR hết hạn/chưa có hiệu lực. Gửi lại cùng deviceId và idempotencyKey sẽ trả về DUPLICATE.

## 11. API quick reference

Tất cả URL dùng prefix Gateway http://localhost:8888.

### Authentication

| Method | Endpoint | Quyền | Ghi chú |
| --- | --- | --- | --- |
| POST | /api/auth/signup | Public | Tạo USER mới |
| POST | /api/auth/signin | Public | Trả accessToken và set refresh cookie |
| GET | /api/auth/refresh | Cookie | Lấy access token mới |
| POST | /api/auth/signout | Public | Xóa refresh token |
| GET | /api/auth/me | Authenticated | User hiện tại |
| PATCH | /api/auth/me | Authenticated | Sửa profile |
| POST | /api/auth/change-password | Authenticated | Đổi password |
| PATCH | /api/admin/users/{userId}/role | ADMIN | Đổi role |

Header cần đăng nhập:

~~~http
Authorization: Bearer <accessToken>
~~~

### Master data

| Nhóm | Endpoint chính | Quyền |
| --- | --- | --- |
| Stations | GET /api/stations, GET /api/stations/{id} | Public |
| Stations | POST /api/stations, PUT /api/stations/{id}, PATCH /api/stations/{id}/toggle, DELETE /api/stations/{id} | ADMIN |
| Trains | GET /api/trains, GET /api/trains/{id} | USER/ADMIN |
| Trains | POST /api/trains/create, PUT /api/trains/{id}, PUT /api/trains/{id}/status, DELETE /api/trains/{id} | ADMIN |
| Schedules | GET /api/schedules, GET /api/schedules/{id} | Public |
| Schedules | POST /api/schedules/create, PUT /api/schedules/{id}, DELETE /api/schedules/{id} | ADMIN |
| Tickets | GET /api/tickets, GET /api/tickets/{id} | Public trong local config |
| Tickets | POST /api/tickets/create, PATCH /api/tickets/{id}, DELETE /api/tickets/{id} | ADMIN theo nghiệp vụ |

### Booking, order, payment và gate

| Nhóm | Endpoint | Quyền |
| --- | --- | --- |
| Orders | POST /api/orders/create | USER/ADMIN |
| Orders | GET /api/orders/user/{userId} | User của mình hoặc ADMIN |
| Orders | GET /api/orders/{id} | USER/ADMIN |
| Orders | PUT /api/orders/{id}/cancel | User của mình |
| Orders | GET /api/orders | ADMIN |
| Bookings | GET /api/bookings/order/{orderId}, GET /api/bookings/{id}/qr | User sở hữu order hoặc ADMIN |
| Bookings | PATCH /api/bookings/{id}/cancel | USER/ADMIN |
| Payment | POST /api/payment/process | Flow thanh toán riêng; local đang mock |
| Gate | GET /api/gate/config | ADMIN/GATE_OPERATOR |
| Gate | POST /api/gate/scans | ADMIN/GATE_OPERATOR |
| Gate | POST /api/gate/scans/batch | ADMIN/GATE_OPERATOR |
| Analytics | /api/analytics/orders/summary và các endpoint cùng nhóm | Cần JWT |

## 12. Chạy test và build

### 12.1 Backend test

Mỗi service là một project độc lập:

~~~bash
cd multie_services/auth-service
bash mvnw test

cd ../stations-service
bash mvnw test

cd ../trains-service
bash mvnw test

cd ../schedules-service
bash mvnw test

cd ../tickets-service
bash mvnw test

cd ../orders-service
bash mvnw test

cd ../payment-service
bash mvnw test
~~~

Các service có test config dùng H2 in-memory nên không thay đổi database MySQL local. Gateway hiện chủ yếu được kiểm tra bằng API route thực tế.

Build một service:

~~~bash
cd multie_services/orders-service
bash mvnw clean package -DskipTests
~~~

### 12.2 Frontend unit test, lint và build

Admin Dashboard:

~~~bash
cd frontend
npm install
npm run test:run
npm run lint
npm run build
~~~

Client Portal hiện có script dev/build/preview:

~~~bash
cd frontend-client
npm install
npm run build
~~~

### 12.3 Playwright E2E test

Playwright test trong frontend/tests cần backend, cả hai frontend và dữ liệu test thật.

Cài browser một lần:

~~~bash
cd frontend
npx playwright install chromium
~~~

Khởi động trước:

- backend đủ tám service;
- Admin Dashboard tại http://127.0.0.1:5173;
- Client Portal tại http://127.0.0.1:5174.

Chạy test:

~~~bash
cd frontend
ADMIN_URL=http://127.0.0.1:5173 \
CLIENT_URL=http://127.0.0.1:5174 \
npm run e2e
~~~

Fixture E2E hiện tại giả định database có:

~~~text
Admin:  admin / admin123
Client: testuser / admin123
Ga:     có Hà Nội và Sài Gòn; dashboard kỳ vọng tổng cộng 4 ga
Tàu:    có SE1 / Thống Nhất 1; dashboard kỳ vọng tổng cộng 3 tàu
Lịch:   SE1, Hà Nội → Sài Gòn, ngày 2027-01-10, giờ 08:00
Vé:     Vé tiêu chuẩn SE1, còn vé active
~~~

Repository không kèm file seed database cho dataset trên. Database trống sẽ làm E2E fail vì thiếu user/dữ liệu hoặc sai số lượng bản ghi. Các test tạo/sửa/xóa trong admin.spec.js cũng làm thay đổi dữ liệu thật, nên chạy trên database test riêng.

## 13. Phân quyền và xác thực

- Access token là JWT, gửi trong header Authorization: Bearer ...
- Refresh token nằm trong HTTP-only cookie refreshToken.
- JWT secret phải giống nhau giữa Auth Service và các service verify JWT.
- Signup công khai luôn tạo role USER.
- Admin mặc định chỉ được tạo bởi DataInitializer khi username admin chưa tồn tại.
- Gateway cho phép CORS từ localhost:5173, localhost:5174 và các địa chỉ 127.0.0.1 tương ứng.

## 14. Các lỗi thường gặp

### Communications link failure hoặc Unknown database

MySQL chưa chạy, password sai hoặc chưa tạo đủ bảy database:

~~~bash
mysqladmin -u root -p ping
mysql -u root -p -e 'SHOW DATABASES;'
~~~

### Gateway không khởi động hoặc lỗi rate limiter

Redis chưa chạy ở port 6379:

~~~bash
redis-cli ping
~~~

### 401 Unauthorized

Đăng nhập lại để lấy access token mới. Token phải có dạng:

~~~http
Authorization: Bearer eyJ...
~~~

### 403 Forbidden khi tạo dữ liệu

Token phải thuộc user có role ADMIN. Tài khoản signup mới mặc định chỉ là USER.

### Tạo ticket thất bại vì schedule

Schedule phải tồn tại và có status scheduled. Tickets Service gọi trực tiếp http://localhost:5005/api/schedules/{id}, không qua Gateway.

### Đặt order thất bại vì không đủ vé

Kiểm tra availableQuantity:

~~~bash
curl -s "$API/tickets/$TICKET_ID" | jq
~~~

totalAmount nên bằng price nhân quantity; Orders Service vẫn tự tính lại từ ticket.

### Client không thấy lịch trình hoặc ga

Kiểm tra Gateway, Stations Service, Schedules Service và URL API frontend. Sau khi tạo dữ liệu, refresh trình duyệt.

### E2E login được nhưng không tìm thấy dữ liệu

Test không tự seed MySQL. Tạo testuser, ga, tàu, lịch trình và ticket trước; dashboard còn kỳ vọng số lượng cụ thể như phần 12.3.

## 15. Lưu ý khi đưa lên môi trường thật

Bản local chưa phải cấu hình production. Trước khi triển khai thật cần:

- chuyển password/database/JWT secret sang secret manager hoặc environment variables;
- bật HTTPS và đặt cookie Secure;
- dùng khóa RSA cố định cho QR thay vì ephemeral key khi để trống qr.signing-private-key và qr.signing-public-key;
- tích hợp payment gateway thật và xử lý webhook/idempotency;
- bổ sung health check, metrics, log aggregation và migration database;
- giới hạn CORS theo domain thật;
- tách database test khỏi database phát triển và không chạy E2E trên production.

## 16. Tài liệu liên quan

- frontend/README.md: ghi chú Admin Dashboard.
- frontend-client/README.md: ghi chú Client Portal.
- frontend-client/BOOKING_FLOW_SIMPLIFIED.md: mô tả flow đặt vé.
- frontend-client/ORDER_API_REFERENCE.md: tham khảo payload order.
- multie_services/gateway/CORS_FIX.md: ghi chú CORS Gateway.

