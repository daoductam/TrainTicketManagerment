# Project Overview

## Business Goal / Purpose

Hệ thống quản lý và đặt vé tàu trực tuyến, phục vụ hai nhóm người dùng:

- Quản trị viên: quản lý tàu, ga, lịch trình, vé, đơn hàng và thống kê.
- Khách hàng: đăng ký, đăng nhập, tìm lịch trình, đặt vé, thanh toán và quản lý vé.

## Tech Stack

### Backend

- Java 21
- Spring Boot 3.5.8
- Spring Cloud Gateway 2025.0.0
- Spring Web, Spring Data JPA, Spring Security
- MySQL, Redis
- JWT với access token và refresh token
- Resilience4j Circuit Breaker
- Maven

### Frontend

- Admin Dashboard: React 19, Vite, TailwindCSS 4, Zustand, Axios, React Router, Vitest
- Client Portal: React 18, Vite, TailwindCSS 3, Zustand, Axios, React Router

## High-Level Architecture

Request flow:

Frontend → API Gateway (`:8888`) → Backend Microservice → MySQL database riêng.

Backend services:

- Gateway: `8888`, định tuyến API, CORS và rate limiting qua Redis.
- Auth Service: `5001`, người dùng, đăng nhập, đăng ký, JWT, refresh token.
- Trains Service: `5002`, quản lý tàu.
- Stations Service: `5003`, quản lý ga.
- Tickets Service: `5004`, vé, booking và số lượng vé.
- Schedules Service: `5005`, lịch trình tàu.
- Orders Service: `5006`, đơn hàng, thống kê và điều phối quy trình đặt vé.
- Payment Service: `5007`, xử lý giao dịch thanh toán.

Orders Service gọi trực tiếp Tickets, Schedules và Payment Service. Tickets Service gọi Schedules Service để kiểm tra lịch trình.

## Core Features

- Xác thực và phân quyền `USER` / `ADMIN`.
- Quản lý CRUD tàu, ga, lịch trình và vé.
- Tìm kiếm lịch trình và đặt vé.
- Quản lý đơn hàng và thông tin hành khách.
- Thanh toán và theo dõi giao dịch.
- Quản lý vé của khách hàng.
- Dashboard quản trị và thống kê.
- JWT authentication ở các service.
- Circuit breaker cho giao tiếp liên service.
- CORS cho frontend tại port `5173` và `5174`.

## Project Conventions

### Backend

Mỗi service tổ chức theo các package:

- `controller`: REST API
- `service` / `service.impl`: nghiệp vụ
- `repository`: truy cập dữ liệu
- `entity`: JPA entity
- `dto`: request/response model
- `config`: security, JWT và cấu hình ứng dụng
- `exception`: xử lý lỗi tập trung

Cấu hình service nằm trong `src/main/resources/application.properties`.
Mỗi service có test Spring Boot dạng `contextLoads`.

### Frontend

- `pages`: các màn hình chính.
- `components`: component tái sử dụng.
- `services`: gọi API.
- `stores`: state management bằng Zustand.
- `common` / `shared`: layout và component dùng chung.
- Authentication lưu access token và thông tin người dùng trong `localStorage`.
- API client dùng Axios interceptor để gửi JWT và xử lý lỗi `401`.

## Local Development

- Gateway: `http://localhost:8888`
- Admin Dashboard: `http://localhost:5173`
- Client Portal: `http://localhost:5174`
- Cần chạy MySQL cho các database của từng service và Redis cho Gateway.
- Backend service được khởi động riêng trong thư mục `multie_services`.
