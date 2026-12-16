# TROHN — Tìm phòng trọ cho sinh viên Hà Nội

TROHN giúp sinh viên tìm phòng gần trường, lưu phòng yêu thích và đặt lịch xem. Chủ trọ đăng tin, quản lý phòng và xác nhận lịch. Quản trị viên duyệt tin, xử lý tài khoản và xem nhật ký. Trang công khai chỉ hiển thị tin đã duyệt của chủ trọ đang hoạt động.

| Bạn muốn làm gì? | Bắt đầu ở đâu? |
|---|---|
| Nhận repo và chạy thử lần đầu | [Chạy bằng Docker](#bat-dau) · [Tài khoản và kịch bản demo](#tai-khoan) |
| Nhận một yêu cầu mới | [Quy trình thay đổi](#yeu-cau) · [Tra cứu mã nguồn](#ma-nguon) |
| Cài công cụ hoặc chạy từng phần | [Công nghệ và thư viện](#thu-vien) · [Chạy khi phát triển](#phat-trien) |
| Hiểu nghiệp vụ, API và cơ sở dữ liệu | [Luồng xử lý](#nghiep-vu) · [API](#api) · [MySQL](#du-lieu) |
| Kiểm thử, bàn giao hoặc xử lý lỗi | [Unit test và CI/CD](#kiem-thu) · [Xử lý lỗi](#xu-ly-loi) · [Bàn giao](#ban-giao) |

<a id="bat-dau"></a>
## Chạy bản demo bằng Docker Compose

**Trên máy mới**, chuẩn bị Git để clone repo và Docker Desktop ở chế độ Linux containers, hoặc Docker Engine kèm Compose v2 trên Linux. Cần kết nối Internet để tải image và thư viện lần đầu. Dockerfile lo việc cài Java, Maven, Node.js và pnpm trong quá trình build.

**Chạy nhanh trên Windows.** Bật Docker Desktop rồi mở PowerShell tại thư mục `trohn` và chạy [`.\start.ps1`](start.ps1). Script build, khởi động dịch vụ, kiểm tra trang chủ và API rồi in đường dẫn để mở. Nếu 5175 đang được ứng dụng khác dùng, script thử 5177. Chọn cổng riêng bằng `.\start.ps1 -Port 5180`. Khi đã có image và chưa sửa code, dùng `.\start.ps1 -NoBuild`. Tùy chọn cổng chỉ áp dụng cho lần chạy đó. Dừng bằng `docker compose stop` trong cùng thư mục.

Mở terminal tại thư mục muốn lưu dự án. Nếu đã có bản sao, vào thư mục chứa README này và bắt đầu từ lệnh `docker compose version`. Dùng [compose.yaml](compose.yaml) tại **gốc repo** để chạy đủ các dịch vụ.

```sh
git clone https://github.com/hachatchoi/trohn.git
cd trohn
docker compose version
docker compose up -d --build
docker compose ps -a
```

Mở **[trang chủ](http://127.0.0.1:5175/)** rồi thử **[API dữ liệu](http://127.0.0.1:5175/api/state)**. Khi sẵn sàng, trang chủ hiện danh sách phòng và API trả JSON có `listings`. Volume mới có 25 tin mẫu, 125 ảnh và 14 cơ sở thuộc 13 trường. Số lượng thay đổi khi nhóm thêm hoặc ẩn tin.

| Dịch vụ | Vai trò | Dấu hiệu chạy đúng |
|---|---|---|
| `db` | MySQL 8.0, lưu dữ liệu trong volume `mysql-data` | `healthy` sau khi nạp schema và dữ liệu |
| `locations` | Bổ sung địa chỉ và cơ sở trường sau khi DB sẵn sàng | `Exited (0)` là đã hoàn tất |
| `api` | Spring Boot xử lý nghiệp vụ, kết nối tới `db:3306` | Đang chạy, `/api/state` trả dữ liệu |
| `web` | Nginx phục vụ React và chuyển `/api/` đến `api:18087` | Truy cập được qua `127.0.0.1:5175` |

Nếu cổng 5175 đã có ứng dụng khác, đặt `TROHN_WEB_PORT=5177` trong file `.env` ở gốc repo rồi chạy lại `docker compose up -d --build`. Mở cổng 5177 thay cho 5175. Khi chạy hai bản sao song song, dùng cả cổng riêng và tên riêng, ví dụ `docker compose -p trohn-thu up -d --build`. Giữ cùng tham số `-p trohn-thu` cho các lệnh quản lý bản đó.

| Việc cần làm | Lệnh từ gốc repo |
|---|---|
| Xem log gần nhất | `docker compose logs --tail=80 db locations api web` |
| Tạm dừng, giữ dữ liệu | `docker compose stop` |
| Khởi động lại | `docker compose up -d` |
| Gỡ container và mạng, giữ volume dữ liệu | `docker compose down` |
| Cập nhật nhánh hiện tại khi đã lưu thay đổi cục bộ | `git pull --ff-only` rồi `docker compose up -d --build` |

**Dữ liệu trên máy** nằm trong volume của từng project Compose. Git chuyển mã nguồn và bộ dữ liệu mẫu. Các tài khoản tự tạo, ảnh tải lên và lịch hẹn phát sinh thuộc database của máy đang chạy. Tùy chọn `down -v` xóa cả volume, vì vậy hãy dùng `stop` hoặc `down` khi cần giữ dữ liệu.

<a id="tai-khoan"></a>
## Tài khoản và tin đầu tiên

Khi Docker khởi tạo volume mới, mỗi chủ trọ quản lý năm phòng. Các tài khoản dưới đây dành cho demo trên localhost. Mở [Đăng nhập](http://127.0.0.1:5175/dang-nhap) để dùng tài khoản có sẵn hoặc [Đăng ký](http://127.0.0.1:5175/dang-ky) để tạo khách thuê.

| Vai trò | Email demo | Mật khẩu demo |
|---|---|---|
| Quản trị | `admin@example.invalid` | `TrohnDemo-Admin!` |
| Chủ trọ 1 | `owner-2@example.invalid` | `TrohnDemo-Owner1!` |
| Chủ trọ 2 | `owner-3@example.invalid` | `TrohnDemo-Owner2!` |
| Chủ trọ 3 | `owner-4@example.invalid` | `TrohnDemo-Owner3!` |
| Chủ trọ 4 | `owner-5@example.invalid` | `TrohnDemo-Owner4!` |
| Chủ trọ 5 | `owner-6@example.invalid` | `TrohnDemo-Owner5!` |

### Chạy thử một luồng hoàn chỉnh

1. **Chủ trọ 1** mở [Đăng tin](http://127.0.0.1:5175/chu-tro/tin-dang/them), nhập tiêu đề dễ nhận ra, giá thuê, diện tích, địa chỉ và ít nhất một ảnh. Lưu lại và kiểm tra trạng thái **Chờ duyệt**.
2. Đăng xuất. **Quản trị viên** mở [Quản lý tin](http://127.0.0.1:5175/admin/tin-dang), tìm đúng tiêu đề và duyệt. Tin chuyển sang **Đang hiển thị**.
3. **Khách thuê** tìm tin đó ở [Tìm phòng](http://127.0.0.1:5175/tim-phong), mở chi tiết, lưu yêu thích và đặt lịch trong tương lai. Kiểm tra [Lịch hẹn của tôi](http://127.0.0.1:5175/lich-hen).
4. **Chủ trọ 1** mở [Lịch xem phòng](http://127.0.0.1:5175/chu-tro/lich-hen) và xác nhận. Đăng nhập lại bằng khách thuê để đối chiếu trạng thái. Khi demo nhiều vai trò cùng lúc, dùng các hồ sơ trình duyệt riêng để tách phiên.

<a id="yeu-cau"></a>
## Khi nhận yêu cầu mới

Trước khi sửa, xác định ai thực hiện thao tác, màn hình liên quan, điều kiện được phép, dữ liệu đổi sau khi lưu và trường hợp phải từ chối. Dùng mẫu sau cho issue hoặc yêu cầu gửi người phát triển.

```text
Mục tiêu và người sử dụng:
Màn hình, đường dẫn và các bước tái hiện:
Kết quả hiện tại → kết quả mong đợi:
Vai trò, quyền sở hữu và dữ liệu liên quan:
Điều kiện nghiệm thu khi thành công và khi có lỗi:
Ảnh thiết kế hoặc dữ liệu mẫu nếu có:
```

1. **Xác nhận đúng repo và nhánh.** Chạy `git rev-parse --show-toplevel`, `git status --short --branch` và `git remote -v`. Lưu phần đang làm trước khi đổi nhánh. Từ `main` đã cập nhật, tạo nhánh như `git switch -c feat/kiem-tra-ly-do-tu-choi`.
2. **Lần theo một thao tác đang có.** Từ đường dẫn trong `App.tsx`, tìm component, hàm gửi request, endpoint Java và câu SQL. Đối chiếu với đặc tả nếu yêu cầu liên quan đến quy tắc nghiệp vụ.
3. **Sửa theo phạm vi ảnh hưởng.** Khi đổi tên trường, kiểm tra kiểu TypeScript, JSON, Java và dữ liệu cũ. Khi đổi quyền, kiểm tra cả người đúng vai trò, sai vai trò và chủ sở hữu. Khi đổi schema, chuẩn bị đường nâng cấp cho database đã có dữ liệu.
4. **Kiểm tra và bàn giao.** Chạy các lệnh ở [phần kiểm thử](#kiem-thu), thử lại thao tác từ giao diện và ghi kết quả. Trong pull request nêu yêu cầu, phần đã sửa, cách tái hiện, ảnh trước/sau nếu sửa UI và các bước cập nhật dữ liệu nếu có.

**Ví dụ khi nhận yêu cầu “hiển thị lỗi nếu admin từ chối tin mà bỏ trống lý do”.** Kiểm tra hộp xác nhận trong `AdminPages.tsx`, cách `usePreview.tsx` hiển thị lỗi và nhánh `Bị từ chối` của `Actions.moderate()`. Backend đã gọi `required(d.reason, 1000)`. Khi nghiệm thu, thử lý do rỗng và lý do hợp lệ. Trường hợp rỗng phải báo lỗi, giữ tin ở trạng thái chờ và tránh ghi nhật ký từ chối. Đây là ví dụ về tiêu chí cần kiểm tra khi thay đổi.

<a id="ma-nguon"></a>
## Tra cứu mã nguồn theo chức năng

Các đường dẫn trong bảng là đường dẫn trình duyệt. Mọi request API của ứng dụng dùng tiền tố `/api`.

| Chức năng và đường dẫn | Giao diện React | Phần xử lý phía server |
|---|---|---|
| Đăng ký, đăng nhập, đăng xuất · `/dang-ky`, `/dang-nhap` | [AuthPage.tsx](frontend/src/pages/AuthPage.tsx) | [Accounts.java](backend/src/main/java/vn/trohn/Accounts.java) · `register`, `login`, `logout`, `session`, `require` |
| Trang chủ, bộ lọc, bản đồ và chi tiết · `/`, `/tim-phong`, `/ban-do`, `/phong/:id` | [HomePage](frontend/src/pages/HomePage.tsx), [SearchPage](frontend/src/pages/SearchPage.tsx), [MapPage](frontend/src/pages/MapPage.tsx), [RoomDetailPage](frontend/src/pages/RoomDetailPage.tsx) | [Catalog.java](backend/src/main/java/vn/trohn/Catalog.java) · `state` và [Listings.java](backend/src/main/java/vn/trohn/Listings.java) · `photo` |
| Yêu thích, đặt và hủy lịch · `/yeu-thich`, `/dat-lich/:id`, `/lich-hen` | [FavoritesPage](frontend/src/pages/FavoritesPage.tsx), [BookingPage](frontend/src/pages/BookingPage.tsx), [AppointmentsPage](frontend/src/pages/AppointmentsPage.tsx) | [Actions.java](backend/src/main/java/vn/trohn/Actions.java) · `favorite`, `unfavorite`, `book`, `visit` |
| Chủ trọ đăng/sửa/ẩn tin và xử lý lịch · `/chu-tro/tin-dang`, `/chu-tro/lich-hen` | [LandlordPages.tsx](frontend/src/pages/LandlordPages.tsx) | `Listings.save`, `Actions.hide`, `Actions.visit` |
| Quản trị tin và tài khoản · `/admin/tin-dang`, `/admin/tai-khoan` | [AdminPages.tsx](frontend/src/pages/AdminPages.tsx) | `Actions.moderate`, `Actions.account` và dữ liệu quản trị trong `Catalog.state` |

**Điểm vào frontend.** [main.tsx](frontend/src/main.tsx) khởi tạo ứng dụng. [App.tsx](frontend/src/App.tsx) khai báo route. [usePreview.tsx](frontend/src/hooks/usePreview.tsx) chứa `api()` gọi `fetch`, `refresh()` lấy trạng thái và `mutate()` tải lại dữ liệu sau khi ghi thành công. Xem thêm [kiểu dữ liệu](frontend/src/types/index.ts), [component dùng chung](frontend/src/components/), [CSS](frontend/src/styles/) và [tài nguyên tĩnh](frontend/public/).

**Điểm vào backend.** [Trohn.java](backend/src/main/java/vn/trohn/Trohn.java) khởi động Spring Boot. Các lớp xử lý HTTP hiện gọi `JdbcTemplate` trực tiếp. Khi tìm logic nghiệp vụ, mở hàm xử lý endpoint trong các lớp trên. `ApiErrors` ở cuối `Accounts.java` chuyển lỗi nghiệp vụ thành phản hồi HTTP.

<a id="thu-vien"></a>
## Công nghệ và thư viện

Các phiên bản dưới đây theo cấu hình của repo. Khi build bằng Docker, xem [Dockerfile frontend](frontend/Dockerfile) và [Dockerfile backend](backend/Dockerfile). Khi chạy trực tiếp, dùng các công cụ tương ứng bên dưới.

| Thành phần | Phiên bản dùng để build | Công dụng |
|---|---|---|
| Java, Maven | JDK 17, Maven 3.9 | Biên dịch backend, chạy test và đóng gói JAR |
| Node.js, pnpm | Node.js 22, pnpm 10 | Cài thư viện, chạy Vite và build React |
| MySQL | 8.0, schema yêu cầu từ 8.0.16 | Lưu tài khoản, tin, ảnh, lịch hẹn và nhật ký |
| Docker Compose, Nginx | Compose v2, `nginx:stable-alpine` | Dựng môi trường và phục vụ web |
| Git, Bash, curl | Git để làm việc với repo. Bash và curl dùng cho script demo API | Trên Windows có thể chạy script trong Git Bash |

### Frontend

[package.json](frontend/package.json) khai báo các phiên bản cho phép. [pnpm-lock.yaml](frontend/pnpm-lock.yaml) ghi phiên bản đã phân giải để các máy cài cùng bộ thư viện.

| Gói | Phiên bản khai báo | Vai trò |
|---|---|---|
| `react`, `react-dom` | `^19.0.0` | Component, trạng thái và hiển thị trên trình duyệt |
| `react-router-dom` | `^7.1.0` | Điều hướng theo URL |
| `leaflet` | `1.9.4` | Bản đồ và điểm đánh dấu |
| `lucide-react` | `^0.468.0` | Biểu tượng giao diện |
| `typescript` | `~5.7.2` | Kiểm tra kiểu |
| `vite`, `@vitejs/plugin-react` | `^6.0.5`, `^4.3.4` | Máy chủ phát triển và build frontend |
| `@types/leaflet`, `@types/react`, `@types/react-dom` | `^1.9.22`, `^19.0.0`, `^19.0.0` | Khai báo kiểu cho TypeScript |
| `prettier` | `3.4.0` | Định dạng mã nguồn |

### Backend

[pom.xml](backend/pom.xml) dùng Spring Boot parent `4.0.6` để quản lý phiên bản các thư viện. Maven tải các phụ thuộc khi build.

| Gói | Vai trò |
|---|---|
| `spring-boot-starter-webmvc` | Ánh xạ HTTP, đọc JSON và trả phản hồi |
| `spring-boot-starter-jdbc` | Truy vấn SQL bằng `JdbcTemplate` và hỗ trợ giao dịch |
| `spring-security-crypto` | Băm và đối chiếu mật khẩu với BCrypt |
| `mysql-connector-j` | Trình điều khiển JDBC kết nối MySQL lúc chạy |
| `spring-boot-starter-test` | JUnit Jupiter để viết test, Mockito để mô phỏng lớp truy cập dữ liệu và Spring Test để tạo request kiểm thử |
| `spring-boot-maven-plugin` | Đóng gói ứng dụng thành JAR chạy bằng Java |

<a id="phat-trien"></a>
## Chạy khi phát triển

### Chạy riêng MySQL, backend và frontend

Dùng ba terminal nếu muốn chạy từng phần. Thực hiện bước A một lần trên máy mới. Các lệnh dưới đây bắt đầu từ gốc repo, trừ khi ghi rõ thư mục khác.

**A. MySQL.** Chuẩn bị MySQL 8.0 đang chạy, tạo schema trống `trohn` dùng `utf8mb4` và tài khoản ứng dụng có quyền `SELECT`, `INSERT`, `UPDATE`, `DELETE` trên schema đó. Dùng tài khoản có quyền tạo bảng để nạp SQL theo [thứ tự khởi tạo](#du-lieu). Chọn đúng cổng của MySQL trên máy bạn.

<details>
<summary>Khởi động lại MySQL trên máy Windows đã có dữ liệu TROHN cũ</summary>

Trên máy cũ, dữ liệu nằm trong `backend/mysql-data`. Liên kết `%LOCALAPPDATA%\TrohnMySQLData` trỏ đến dữ liệu để MySQL đọc được đường dẫn có dấu. Chỉ dùng lệnh dưới đây khi thư mục dữ liệu và liên kết này đã được thiết lập, cổng 33317 đang trống và tiến trình MySQL cho bộ dữ liệu này đã dừng.

```powershell
& 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe' --no-defaults "--datadir=$env:LOCALAPPDATA/TrohnMySQLData" --bind-address=127.0.0.1 --port=33317 --mysqlx=OFF --console
```

</details>

**B. Backend.** Tạo file `backend/.env` trên máy của bạn theo mẫu sau. Thay mật khẩu và sửa cổng theo MySQL thực tế. Ví dụ dưới dùng cổng 3306. Cổng mặc định trong [application.properties](backend/src/main/resources/application.properties) là 33317 nếu bỏ `DB_URL`.

```dotenv
DB_URL=jdbc:mysql://127.0.0.1:3306/trohn?connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true
DB_USER=trohn_app
DB_PASSWORD=thay_bang_mat_khau_mysql_cua_ban
API_PORT=18087
```

Mở terminal ở gốc repo rồi chạy cả khối dưới đây. Lệnh đầu chuyển vào `backend/` để Spring tìm thấy file `.env` trong thư mục làm việc. Cấu hình này cũng nhận giá trị từ biến môi trường.

```sh
cd backend
mvn package
java -jar target/trohn-api-1.0.0.jar
```

Khi sửa Java, dừng tiến trình cũ, chạy lại `mvn package` rồi khởi động JAR mới. Kiểm tra [API trên cổng 18087](http://127.0.0.1:18087/api/state).

**C. Frontend.** Mở terminal khác tại gốc repo.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Mở [web phát triển](http://127.0.0.1:5176/) hoặc [API qua Vite](http://127.0.0.1:5176/api/state). [vite.config.ts](frontend/vite.config.ts) đặt cổng 5176 và chuyển `/api` tới `127.0.0.1:18087`. Nếu đổi cổng backend, cập nhật cả proxy `server` và `preview`.

### Phân biệt các cấu hình

| Nơi cấu hình | Biến và mục đích |
|---|---|
| `.env` ở gốc, dùng bởi Compose | `TROHN_WEB_PORT` đổi cổng web. `TROHN_DEMO_DB_PASSWORD` đặt mật khẩu ứng dụng cho DB demo khi tạo mới. Compose có mặc định cho localhost. |
| `backend/.env` khi chạy Java từ `backend/` | `DB_URL`, `DB_USER`, `DB_PASSWORD` và `API_PORT` cho backend cục bộ. |
| [compose.yaml](compose.yaml) | Cấp cấu hình DB trong mạng Docker, đặt `SERVER_ADDRESS=0.0.0.0` trong container API. Máy host truy cập qua [Nginx](frontend/nginx.conf) tại cổng web. |

Giữ thông tin đăng nhập thật trong môi trường cục bộ. Thay biến mật khẩu trong Compose sau khi đã khởi tạo volume chỉ đổi cấu hình kết nối. Tài khoản MySQL trong volume vẫn dùng mật khẩu đã thiết lập.

<a id="nghiep-vu"></a>
## Luồng xử lý và phân quyền RBAC

**Xác thực** trả lời “Ai đang thao tác?”. Đăng nhập kiểm tra mật khẩu bằng BCrypt. Server cấp cookie `trohn_session` và lưu mã phiên đã băm trong `PhienDangNhap`. `Accounts.session()` tra tài khoản đang hoạt động và phiên còn hiệu lực. Đăng xuất thu hồi phiên.

**Phân quyền theo vai trò (RBAC)** trả lời “Người này được làm gì?”. `Accounts.require()` kiểm tra vai trò trước khi xử lý. Các truy vấn sửa dữ liệu còn đối chiếu chủ sở hữu và trạng thái cần thiết.

| Người sử dụng | Phạm vi thao tác |
|---|---|
| Khách chưa đăng nhập | Xem phòng công khai, tìm kiếm, xem bản đồ, đăng ký và đăng nhập |
| `KHACH_THUE` | Lưu hoặc bỏ yêu thích, đặt lịch, xem và hủy lịch của mình |
| `CHU_TRO` | Đăng, sửa, ẩn tin của mình và xác nhận hoặc từ chối lịch của phòng mình quản lý |
| `ADMIN` | Duyệt, từ chối, ẩn tin, khóa hoặc mở khóa tài khoản người dùng và xem nhật ký |

**Ví dụ duyệt tin.** Chủ trọ tạo tin. MySQL gán `CHO_DUYET` và `version=0`. Trong `AdminPages.tsx`, `changePost()` gửi ID, trạng thái mong muốn và phiên bản đang xem. `Actions.moderate()` kiểm tra `ADMIN` rồi cập nhật theo `id`, `version` và trạng thái trước. Thành công chuyển sang `DANG_HIEN_THI`, tăng phiên bản và ghi `DUYET_TIN` vào `NhatKyXuLy` trong cùng giao dịch. Nếu hai admin cùng xem phiên bản 0, người duyệt sau nhận `409` khi bản ghi đã thay đổi.

**Sửa và ẩn tin.** Khi chủ trọ sửa được tin, tin quay về `CHO_DUYET`. Quản trị viên cần nêu lý do khi từ chối hoặc ẩn tin. Tin bị admin ẩn mang trạng thái `ADMIN_AN` và bị chặn sửa từ phía chủ trọ. Thao tác ẩn tin hủy các lịch tương lai đang chờ hoặc đã xác nhận cho tin đó.

**Đặt lịch.** Khách chọn phòng còn hiển thị và giờ hẹn trong tương lai. Backend chuyển giờ Việt Nam sang UTC để lưu. Chủ trọ xử lý lịch đang chờ của phòng mình. Khi xác nhận, backend kiểm tra xem chủ trọ đã có lịch được xác nhận cùng thời điểm hay chưa.

<a id="api"></a>
## Tra cứu API đang hoạt động

Tất cả đường dẫn trong bảng có tiền tố `/api`. Ví dụ `GET /state` tương ứng `GET /api/state`. Request có nội dung dùng JSON. Trình duyệt gửi cookie phiên khi gọi API cùng nguồn. `{id}` là ID của đối tượng đang thao tác.

| Phương thức và đường dẫn | Đầu vào hoặc kết quả chính |
|---|---|
| `GET /state` | Trả `account`, `listings`, `universities`, `favorites` và `appointments` theo quyền. Admin có thêm `users` và `logs`. |
| `GET /photos/{id}` | Đọc ảnh theo ID ảnh và quyền xem tin. |
| `POST /register` | `name`, `email`, `phone`, `password`, `role`. Vai trò tự đăng ký là `KHACH_THUE` hoặc `CHU_TRO`. |
| `POST /login`, `POST /logout` | Đăng nhập bằng `email` và `password` để nhận cookie. Đăng xuất thu hồi phiên. |
| `POST /listings`, `POST /listings/{id}` | Tạo hoặc sửa tin. Xem các trường của `Listing` trong [Listings.java](backend/src/main/java/vn/trohn/Listings.java). Khi sửa, gửi cả `version`. |
| `POST /listings/{id}/hide` | Chủ trọ gửi `version` của tin đang hiển thị để ẩn. |
| `PUT /favorites/{id}`, `DELETE /favorites/{id}` | Thêm hoặc bỏ yêu thích theo ID tin. |
| `POST /appointments` | `roomId`, `date` dạng `YYYY-MM-DD`, `time` dạng `HH:mm`, `phone`, `note`. Trả ID lịch. |
| `POST /appointments/{id}` | `status` nhận `cancelled`, `Đã xác nhận` hoặc `Đã từ chối`. Khi hủy hoặc từ chối cần `reason`. |
| `POST /admin/listings/{id}` | `status` nhận `Đang hiển thị`, `Bị từ chối` hoặc `Đã ẩn`. Gửi `version` và lý do khi cần. |
| `POST /admin/users/{id}` | `status` nhận `Đã khóa` hoặc `Hoạt động`. Gửi `version` và lý do khi khóa. |

**Ví dụ dữ liệu gửi duyệt tin** khi admin đang xem một tin chờ duyệt phiên bản 0.

```json
{
  "status": "Đang hiển thị",
  "version": 0
}
```

**Quy ước cần giữ khi sửa giao diện.** Giá trên form và API tính theo triệu đồng/tháng, DB lưu theo đồng. Tọa độ có thể bỏ trống cả hai hoặc nhập đủ vĩ độ và kinh độ. Mỗi tin có 1–8 ảnh PNG, JPEG hoặc WebP, tối đa 5 MiB/ảnh. Nginx giới hạn cả request ở 32 MiB, kể cả phần dung lượng tăng khi mã hóa Base64. Trang `/quen-mat-khau` hiện hướng dẫn liên hệ quản trị viên.

<a id="du-lieu"></a>
## MySQL và dữ liệu mẫu

[Thư mục SQL](Database/SQL/) chứa schema, chỉ mục và các bộ dữ liệu. Docker tự chạy các script khởi tạo trên volume trống. Khi dùng MySQL riêng, chọn schema `trohn` trong MySQL Workbench và chạy các file theo thứ tự sau. Với file `.gz`, giải nén ra `.sql` trước khi nhập thủ công.

| Thứ tự | File | Khi nào dùng |
|---|---|---|
| 1 | [01_create_tables.sql](Database/SQL/01_create_tables.sql) | Tạo bảng và ràng buộc trên schema trống |
| 2 | [02_create_indexes.sql](Database/SQL/02_create_indexes.sql) | Tạo chỉ mục |
| 3 | [05_photo_content.sql](Database/SQL/05_photo_content.sql) | Tạo bảng `NoiDungAnh` lưu dữ liệu nhị phân của ảnh |
| 4 | `06_demo_catalog.sql.gz` | Nạp phòng, ảnh và chủ trọ nếu cần bộ demo giống Docker |
| 5 | [07_demo_logins.sql](Database/SQL/07_demo_logins.sql) | Nạp quản trị viên và thiết lập tài khoản demo sau bước 4 |
| 6 | [08_demo_locations.sql](Database/SQL/08_demo_locations.sql) | Bổ sung trường, cơ sở và cập nhật các địa chỉ còn khớp với mẫu cũ |

Trên máy đã chạy Docker trước đây, tác vụ `locations` thực hiện bước 6 sau khi DB sẵn sàng. Khi dùng MySQL riêng với dữ liệu demo cũ, chạy bước 6 trên đúng schema. Các script `01`, `02`, `05`, `06` và `07` chỉ chạy tự động khi MySQL khởi tạo volume trống. `03_sample_data.sql` là bộ minh họa riêng, dùng tách biệt với bộ `06`–`07`. [04_verify_data.sql](Database/SQL/04_verify_data.sql) chứa truy vấn kiểm tra dữ liệu.

| Nhóm dữ liệu | Bảng và mối liên hệ |
|---|---|
| Tài khoản | `TaiKhoan` giữ vai trò và trạng thái. `PhienDangNhap` liên kết với tài khoản. |
| Tin phòng | `TinDang` thuộc một chủ trọ. `AnhPhong` giữ thông tin ảnh, `NoiDungAnh` giữ nội dung. `ChiPhiPhong` lưu chi phí, `TinDang_TienIch` nối tin với `TienIch`. |
| Tương tác | `YeuThich` nối khách và tin, `LichHen` lưu thời điểm và trạng thái. `NhatKyXuLy` ghi các quyết định quản trị. |
| Vị trí | `CoSoTruong` thuộc `TruongDaiHoc`. Giao diện tính khoảng cách đường chim bay từ phòng tới cơ sở, bản đồ chỉ ghim phòng có tọa độ. |

<details>
<summary>Cấp quản trị viên đầu tiên khi dùng schema riêng chưa có tài khoản demo</summary>

Đăng ký một tài khoản khách thuê mới dành riêng cho quản trị. Người quản trị database xác nhận đúng schema, ID và email người nhận quyền. Thay địa chỉ trong câu lệnh dưới bằng email đã xác minh, kiểm tra đúng một hàng được cập nhật, rồi đăng xuất và đăng nhập lại.

```sql
UPDATE TaiKhoan SET vaiTro='ADMIN', version=version+1
WHERE email='<email quản trị đã xác minh>' AND vaiTro='KHACH_THUE';
```

</details>

Tin và ảnh trong bộ demo là dữ liệu minh họa. Các địa chỉ làm mốc cho bản đồ, quận được phân vùng theo bộ lọc TROHN. Nguồn từng điểm được ghi trong [SQL dữ liệu vị trí](Database/SQL/08_demo_locations.sql). Dữ liệu bản đồ © [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright); điểm Phú Đô lấy từ [WorldPlaces](https://hanoi.worldplaces.me/vi/review/157084315-tiem-banh-gato-ht.html).

<a id="kiem-thu"></a>
## Demo CI/CD và phân quyền duyệt tin

### Kiểm tra trên máy phát triển

| Phạm vi | Cách chạy | Kết quả cần xem |
|---|---|---|
| Backend | Từ gốc repo chạy `mvn -B -f backend/pom.xml verify` | `BUILD SUCCESS` và báo cáo trong `backend/target/surefire-reports/` |
| Frontend | Từ `frontend/`, sau khi cài thư viện, chạy `pnpm typecheck` rồi `pnpm build` | TypeScript hợp lệ, Vite sinh `dist/`. Kiểm tra trực tiếp các màn hình đã sửa. |
| Định dạng frontend | Trong `frontend/` chạy `pnpm format:check` | Prettier liệt kê các file lệch định dạng nếu có. |
| Cấu hình Docker | Từ gốc repo chạy `docker compose config --quiet` | Compose đọc được cấu hình. |

**Unit test.** [ListingApprovalTest.java](backend/src/test/java/vn/trohn/ListingApprovalTest.java) gọi logic thật của `Actions` và `Accounts` với `JdbcTemplate` mô phỏng. Năm ca gồm chưa đăng nhập, chủ trọ, khách thuê, admin duyệt thành công và cập nhật xung đột. Hai vai trò sai quyền dùng chung một hàm test có tham số. Khi đọc test, lần lượt tìm dữ liệu chuẩn bị, lời gọi `moderate()` và các kiểm tra `assert` hoặc `verify`.

### Chạy kiểm thử API với MySQL thật

Mở **Git Bash hoặc Bash** riêng tại gốc repo. Bộ `trohn-ci` dùng volume riêng và cổng 15175. Chạy cả khối trong cùng terminal để giữ hai biến môi trường.

```bash
export COMPOSE_PROJECT_NAME=trohn-ci TROHN_WEB_PORT=15175
docker compose up -d --build
bash scripts/demo-approval.sh
```

[Script kiểm tra](scripts/demo-approval.sh) chờ web và API sẵn sàng, tạo một tin mới trực tiếp bằng SQL cho mỗi lần chạy rồi gửi yêu cầu duyệt qua HTTP. Đọc kết quả theo thứ tự sau.

| Người gọi | HTTP mong đợi | Điều cần chứng minh |
|---|---|---|
| Chưa đăng nhập | `401` | API yêu cầu phiên hợp lệ. |
| Chủ sở hữu tin | `403` | Chủ trọ thiếu quyền duyệt. Tin vẫn chờ, phiên bản 0. |
| Quản trị viên | `200` | Tin chuyển sang hiển thị và tăng phiên bản. |
| Quản trị viên gửi lại phiên bản 0 | `409` | Dữ liệu đã thay đổi. Script xác minh phiên bản 1 và một bản ghi `DUYET_TIN` của admin trong MySQL. |

Mở [bản kiểm thử](http://127.0.0.1:15175/) để xem tin. Khi xong, chạy `docker compose stop` trong cùng terminal rồi đóng terminal đó. Nếu dùng tiếp Bash cho bản thông thường, chạy `unset COMPOSE_PROJECT_NAME TROHN_WEB_PORT`.

### Chạy 69 ca kiểm thử theo thiết kế

Bộ [Playwright](qa/) gồm 57 ca API và 12 ca giao diện Chromium. [Danh mục](qa/cases.json) lưu mã TC, UC và kỳ vọng từ bảng thiết kế. Khi sửa yêu cầu, cập nhật cả danh mục và phép kiểm tra trong file `*.spec.js`. Các ca dùng tài khoản thử mới và MySQL thật. Dùng riêng dự án Compose `trohn-qa69`, không trỏ vào dữ liệu demo hoặc EC2.

Mở PowerShell ở thư mục gốc với Docker Desktop đang chạy và Node.js 22 trở lên. Đảm bảo cổng 15179 còn trống trước khi tạo bộ container. Nếu khởi động Docker lỗi, dừng tại đó.

```powershell
$env:COMPOSE_PROJECT_NAME = "trohn-qa69"
$env:TROHN_WEB_PORT = "15179"
docker compose up -d --build
Set-Location qa
npm.cmd ci
npx.cmd playwright install chromium --only-shell
curl.exe -fsS --retry 40 --retry-all-errors --retry-delay 2 http://127.0.0.1:15179/api/state -o NUL
npm.cmd test
npm.cmd run report
```

Mở báo cáo ngay cả khi lệnh test trả lỗi. Tìm theo mã như `TC045`. Dùng Ctrl+C để đóng trình xem. Trong cùng terminal, chạy riêng một ca bằng `npx.cmd playwright test -g TC045` nếu cần. Lượt chạy mới thay thế báo cáo trước, nên lưu bản cần đối chiếu trước khi chạy lại. Dừng môi trường bằng `Set-Location ..` rồi `docker compose stop`. Dữ liệu thử vẫn nằm trong volume riêng.

| File | Nhóm kiểm thử |
|---|---|
| [accounts.spec.js](qa/accounts.spec.js) | Đăng ký, đăng nhập, đăng xuất, khóa và mở khóa |
| [appointments.spec.js](qa/appointments.spec.js) | Đặt lịch, hủy, xác nhận và từ chối |
| [listings.spec.js](qa/listings.spec.js) | Ảnh, yêu thích, quản lý và kiểm duyệt tin |
| [browser.spec.js](qa/browser.spec.js) | 12 ca giao diện qua Chromium |

### GitHub Actions

[Workflow CI/CD](.github/workflows/ci-cd.yml) chạy khi có pull request, push lên `main` hoặc khi người có quyền chạy thủ công. Mở [TROHN CI/CD](https://github.com/hachatchoi/trohn/actions/workflows/ci-cd.yml) và chọn lượt chạy có đúng mã commit cần kiểm tra.

1. **CI — job `test`.** Runner Ubuntu lấy code, chuẩn bị Java 17, chạy Maven và lưu báo cáo `junit-results` nếu có. Mở bước **Run mvn -B -f backend/pom.xml verify** để xem số test đạt hoặc lỗi.
2. **Kiểm tra tích hợp — job `demo`.** Điều kiện `needs: test` yêu cầu job trước thành công. Runner dựng ứng dụng bằng Compose và chạy script. Mở **Verify web and listing approval API** để xem từng mã HTTP. Nếu lỗi, xem **Diagnose failed deployment**.
   Trong job này, **Run TC001–TC069** chạy toàn bộ Playwright. [Bước kiểm tra kết quả](qa/verify_results.py) đối chiếu 69 mã với báo cáo JUnit rồi ghi bảng PASS/FAIL lên Summary. Ca lỗi, bị bỏ qua, trùng hoặc thiếu sẽ chặn đóng gói và deploy. Tải artifact `trohn-qa-<mã commit>` để xem HTML, XML và bảng tổng hợp nếu đã tạo được báo cáo.
3. **Bàn giao bản đã kiểm thử.** Với push hoặc chạy thủ công trên `main`, bước **Save tested images for delivery** lưu image web và API trong `trohn-images.tar.gz`. Tìm gói `trohn-images-<mã commit>` ở **Artifacts**. Workflow thu hồi môi trường tạm của job `demo`.
4. **CD lên EC2 — job `deploy`.** Khi đã cấu hình môi trường `ec2` và đặt biến repository `EC2_DEPLOY_ENABLED=true`, job dùng đúng gói vừa kiểm thử, triển khai qua SSH rồi kiểm tra trang chủ và `/api/state`. Xem [lệnh terminal và cách bật CD cho Amazon Linux 2023](docs/deploy-ec2.md). Nếu job bị bỏ qua, nhóm vẫn có thể [chạy bản demo trên máy](#bat-dau).

<a id="xu-ly-loi"></a>
## Xử lý lỗi thường gặp

| Biểu hiện | Kiểm tra và xử lý |
|---|---|
| Docker báo không kết nối được engine | Bật Docker Desktop, chọn Linux containers, đợi `docker info` hiển thị phần Server. |
| Cổng đã được sử dụng hoặc web hiện dữ liệu của bản khác | Xem `docker compose ls` và `docker ps`. Đối chiếu tên project, cổng và thư mục cấu hình. Chọn cổng trống cho bản cần chạy. |
| Trang chủ mở được nhưng API báo 502 | Xem `docker compose ps -a` và `docker compose logs --tail=80 api db locations`. Đợi API khởi động xong rồi thử lại `/api/state`. |
| `locations` dừng | Mã thoát 0 là thành công. Với mã khác, xem `docker compose logs locations` và kiểm tra kết nối DB. |
| API báo 503 hoặc Java báo lỗi kết nối MySQL | Kiểm tra MySQL đã sẵn sàng, đúng schema, cổng, thông tin đăng nhập và thư mục chạy JAR. Phân biệt `db:3306` trong Compose với MySQL trên máy host. |
| Thiếu tin, tài khoản mẫu hoặc trường đại học | Kiểm tra volume đang dùng. Với dữ liệu cũ, đối chiếu các bước nạp dữ liệu trước khi bổ sung. Riêng danh mục trường xem script `08` và log `locations`. |
| API trả 400, 401, 403, 404 hoặc 409 | 400 kiểm tra dữ liệu nhập. 401 đăng nhập lại. 403 kiểm tra vai trò. 404 kiểm tra đối tượng còn khả dụng. 409 tải lại dữ liệu và kiểm tra phiên bản, email trùng hoặc lịch trùng. |
| Gửi ảnh nhận 413 | Giảm tổng dung lượng ảnh. Giới hạn request Nginx được đặt trong `frontend/nginx.conf`. |
| Máy báo thiếu `mvn` hoặc `pnpm` | Kiểm tra `mvn -v`, `java -version`, `node -v` và `pnpm -v` nếu đang chạy trực tiếp. Với demo Docker, dùng lệnh Compose ở đầu tài liệu. |

<a id="ban-giao"></a>
## Bàn giao và tài liệu đối chiếu

- **Chia sẻ dự án** bằng link repo và mã commit lấy từ `git rev-parse --short HEAD`. Nếu gửi ZIP, giữ nguyên cấu trúc thư mục và các file ẩn được Git quản lý, gồm `.github/workflows/`, `.gitattributes`, `compose.yaml`, `backend/`, `frontend/`, `Database/SQL/` và `scripts/`. Loại trừ file `.env` thật, dữ liệu MySQL cục bộ và thư mục build. Có thể xuất đúng các file đã commit bằng `git archive --format=zip --output=../trohn.zip HEAD`.
- **Trước khi gửi thay đổi**, xem `git status --short` và `git diff`, thêm đúng file đã sửa, xem `git diff --cached` rồi commit. Dùng `git push -u origin HEAD` trên nhánh tính năng, mở pull request và đối chiếu kết quả CI với commit vừa gửi.
- **Khi nhận bàn giao**, kiểm tra mã commit, chạy demo, thử luồng đăng → duyệt → đặt lịch và ghi lại kết quả. Nếu cần tái hiện lỗi, kèm vai trò, trang, thao tác, mã HTTP và thông báo lỗi đã loại bỏ dữ liệu riêng tư.
- **Thiết kế và nghiệp vụ** có trong [đặc tả 21 use case](Dac-ta/Dac_ta_21_UC_dong_bo.docx), [thiết kế API](API/API_DESIGN.md), [kiến trúc](Architecture/), [sơ đồ hoạt động](Activity/), [sơ đồ tuần tự](Sequence/) và [sơ đồ lớp](class-diagram/). Một số tài liệu ghi nhận giai đoạn thiết kế trước đây. Đối chiếu hành vi hiện tại với endpoint, schema và test của cùng phiên bản.
- **Chuẩn bị bảo vệ** bằng [kịch bản demo 5 phút](docs/demo-5-phut.md) và [15 câu hỏi vấn đáp](docs/cau-hoi-bao-ve.md).

