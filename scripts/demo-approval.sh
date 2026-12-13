#!/usr/bin/env bash
set -euo pipefail

# Use a dedicated demo database with the repository's seeded local accounts.
if [[ "${COMPOSE_PROJECT_NAME:-}" != trohn-ci ]]; then
  echo 'Run with COMPOSE_PROJECT_NAME=trohn-ci (isolated demo stack).' >&2
  exit 1
fi
base="http://127.0.0.1:${TROHN_WEB_PORT:-5175}"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/owner" "$tmp/admin" "$tmp/body"; rmdir "$tmp"' EXIT
sql() {
  docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql -N -B -u "$MYSQL_USER" trohn' <<< "$1"
}
curl -fsS --retry 40 --retry-all-errors --retry-delay 2 "$base/api/state" > /dev/null
curl -fsS "$base/" > /dev/null
id=$(sql "INSERT INTO TinDang(chuTroId,tieuDe,moTa,loaiPhong,giaThue,dienTich,diaChiChiTiet,phuongXa,thanhPho,tenLienHe,soDienThoaiLienHe)
  VALUES(2,'Demo RBAC','Test','PHONG_TRO',1000000,20,'Demo','Demo','Ha Noi','Demo','0100000001'); SELECT LAST_INSERT_ID();")
id=${id%$'\r'}
[[ "$id" =~ ^[0-9]+$ ]]

login() {
  curl -fsS -c "$tmp/$1" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$2\",\"password\":\"$3\"}" "$base/api/login" > /dev/null
}
approve() {
  local actor=$1 expected=$2 code
  shift 2
  code=$(curl -sS -o "$tmp/body" -w '%{http_code}' "$@" \
    -H 'Content-Type: application/json' -d '{"status":"Đang hiển thị","version":0}' \
    "$base/api/admin/listings/$id")
  echo "$actor -> HTTP $code (expected $expected)"
  [[ "$code" == "$expected" ]]
}
approve anonymous 401
login owner owner-2@example.invalid 'TrohnDemo-Owner1!'
approve owner 403 -b "$tmp/owner"
[[ $(sql "SELECT COUNT(*) FROM TinDang WHERE id=$id AND trangThai='CHO_DUYET' AND version=0") == 1 ]]
login admin admin@example.invalid 'TrohnDemo-Admin!'
approve admin 200 -b "$tmp/admin"
approve replay 409 -b "$tmp/admin"
[[ $(sql "SELECT COUNT(*) FROM TinDang WHERE id=$id AND trangThai='DANG_HIEN_THI' AND version=1") == 1 ]]
[[ $(sql "SELECT COUNT(*) FROM NhatKyXuLy WHERE tinDangMucTieuId=$id AND nguoiThucHienId=1 AND hanhDong='DUYET_TIN'") == 1 ]]
echo "Listing $id approved, version 1, one admin audit entry."
