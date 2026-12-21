#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mysql_container="${MYSQL_CONTAINER:-train-ticket-mysql}"
mysql_root_password="${MYSQL_ROOT_PASSWORD:-123456}"

docker exec -i "$mysql_container" \
  mysql --default-character-set=utf8mb4 -uroot -p"$mysql_root_password" \
  < "$project_root/scripts/reset-seed-metro-nhon-cau-giay.sql"

echo "Dữ liệu Metro Nhổn - Cầu Giấy đã được reset và nạp vào container $mysql_container."
