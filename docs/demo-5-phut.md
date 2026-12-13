# Kịch bản demo TROHN trong 5 phút

## Chuẩn bị trước giờ báo cáo

Mở sẵn [GitHub Actions – TROHN CI/CD #1](https://github.com/hachatchoi/trohn/actions/runs/49104805591) và một cửa sổ **Git Bash** tại thư mục gốc của repo `trohn`. Trên máy demo của nhóm, có thể vào thư mục này bằng `cd "/d/Chuyên đề tổng hợp/trohn"`. Khởi động Docker và chạy các lệnh dưới đây để ứng dụng sẵn sàng ở cổng `15175`. Giữ nguyên cửa sổ này để chạy demo.

```bash
export COMPOSE_PROJECT_NAME=trohn-ci TROHN_WEB_PORT=15175
docker compose up -d --build
```

## 0:00–0:30 · Giới thiệu luồng duyệt tin

**Mở** trang tổng quan của lượt chạy **#1**, chỉ vào commit `1ada345` và hai job `test`, `demo` có dấu tích xanh.

**Lời nói** — “Nhóm em chọn luồng duyệt tin để minh họa quy trình. Chủ trọ được đăng tin, còn quyền duyệt tin thuộc về quản trị viên. Với cùng một thay đổi mã nguồn, nhóm kiểm tra quy tắc này ở hai mức: unit test trong backend và yêu cầu HTTP gửi đến ứng dụng đang chạy.”

## 0:30–1:25 · Giải thích 5 unit test

**Mở** job **test → Run mvn -B -f backend/pom.xml verify**. Tìm dòng `Tests run: 5` trong log, chỉ vào `Failures: 0` và `Errors: 0`. Đây là lệnh Maven mà CI đã chạy:

```bash
mvn -B -f backend/pom.xml verify
```

**Lời nói** — “Năm ca kiểm thử gồm: người chưa đăng nhập, chủ trọ, khách thuê, quản trị viên duyệt thành công và quản trị viên gửi yêu cầu với phiên bản tin đã cũ. Hai vai trò chủ trọ và khách thuê dùng chung một hàm test nhưng được chạy thành hai ca riêng. Các test gọi logic duyệt tin thật và mô phỏng lớp truy cập cơ sở dữ liệu. Nhờ vậy, nhóm kiểm tra được cả quyết định phân quyền lẫn việc backend chỉ yêu cầu ghi nhật ký khi duyệt thành công.”

## 1:25–2:15 · Chỉ ra CI và CD trên GitHub Actions

**Mở** job **demo**. Lần lượt chỉ vào ba bước sau:

| Bước trên GitHub Actions | Ý cần nói |
|---|---|
| `Build and start demo` | “Sau khi unit test đạt, runner build hai Docker image và khởi động frontend, API, MySQL bằng Compose.” |
| `Verify web and listing approval API` | “Pipeline gửi yêu cầu HTTP qua nginx đến backend và kiểm tra kết quả trong MySQL. Đây cũng là kịch bản nhóm sẽ chạy trực tiếp.” |
| `Save tested images for delivery` | “Với lần push lên main, pipeline đóng gói đúng hai image vừa kiểm thử. Bước upload kế tiếp lưu chúng thành artifact gắn với commit.” |

**Câu chốt** — “Phần CI tự động build và kiểm thử. Phần CD của đồ án triển khai bản demo tạm thời trên runner và bàn giao image đã kiểm chứng. Môi trường trên runner được thu hồi sau lượt chạy.”

## 2:15–4:15 · Demo RBAC trực tiếp trên cùng một tin

**Chuyển sang Git Bash** đã chuẩn bị và chạy:

```bash
bash scripts/demo-approval.sh
```

**Lời dẫn** — “Mỗi lần chạy, script tạo một tin mới ở trạng thái chờ duyệt, phiên bản 0. Ta giữ nguyên tin và thao tác duyệt, rồi thay đổi người gửi yêu cầu.”

| Dòng trên terminal | Giải thích khi trình bày |
|---|---|
| `anonymous -> HTTP 401` | “Chưa có phiên đăng nhập, nên API yêu cầu xác thực.” |
| `owner -> HTTP 403` | “Chủ trọ đã đăng nhập và sở hữu chính tin này, nhưng vai trò CHU_TRO không có quyền duyệt. Script kiểm tra trong MySQL rằng tin vẫn chờ duyệt ở phiên bản 0.” |
| `admin -> HTTP 200` | “Cùng yêu cầu đó, tài khoản ADMIN duyệt thành công. Tin chuyển sang hiển thị và tăng lên phiên bản 1.” |
| `replay -> HTTP 409` | “Quản trị viên gửi lại yêu cầu dùng phiên bản 0. Người này vẫn có quyền, nhưng dữ liệu đã thay đổi nên backend trả về xung đột phiên bản.” |

**Chỉ vào dòng cuối** `Listing … approved, version 1, one admin audit entry.` và nói: “Script đã đối chiếu MySQL. Tin ở phiên bản 1 và chỉ có một bản ghi DUYET_TIN của quản trị viên. Lần gửi lại không làm phát sinh lượt duyệt thứ hai.”

## 4:15–5:00 · Kết thúc bằng minh chứng

**Quay lại** trang tổng quan [lượt chạy #1](https://github.com/hachatchoi/trohn/actions/runs/49104805591), kéo xuống **Artifacts** và chỉ vào `junit-results` cùng `trohn-images-…`.

**Lời kết** — “Từ một commit, nhóm có thể truy lại kết quả unit test, log kiểm tra phân quyền qua API và đúng bản build đã vượt qua kiểm thử. Nếu cần kiểm chứng lại, nhóm có thể chạy cùng một script với một tin mới. Đây là quy trình nhóm dùng để phát hiện lỗi trước khi bàn giao bản demo.”

Nếu Docker trên máy trình chiếu khởi động chậm, mở **demo → Verify web and listing approval API** và trình bày bốn mã HTTP từ log của lượt chạy đã thành công.
