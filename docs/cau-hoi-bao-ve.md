# 15 câu hỏi vấn đáp khi bảo vệ TROHN

Mỗi câu có lời đáp mẫu trong khoảng 20–30 giây và link mở đúng dòng code ở commit `61236c5`. Nếu thời gian ôn ngắn, ưu tiên câu **2, 5, 6, 8, 10 và 14**.

## I. Quy trình thực hiện đồ án

### 1. Em hãy lấy một yêu cầu nghiệp vụ và chỉ ra nhóm đã biến nó thành code như thế nào?

**Em có thể trả lời:** “Em lấy yêu cầu chủ trọ được đăng tin, quản trị viên được duyệt tin. Khi tạo tin, backend xác nhận người gọi là `CHU_TRO`. MySQL đặt tin mới ở trạng thái `CHO_DUYET`, phiên bản `0`. Khi duyệt, backend yêu cầu vai trò `ADMIN` và chỉ chuyển tin đang chờ sang `DANG_HIEN_THI`. Như vậy em có thể lần từ yêu cầu đến ba chỗ cụ thể: người được thao tác, trạng thái ban đầu và điều kiện chuyển trạng thái.”

**Mở theo thứ tự:** [Listings.java dòng 19–33 · tạo tin](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Listings.java#L19-L33) → [01_create_tables.sql dòng 58–62 · giá trị mặc định](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/Database/SQL/01_create_tables.sql#L58-L62) → [Actions.java dòng 60–70 · duyệt tin](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L60-L70)

### 2. Ở lần báo cáo cuối, nhóm bổ sung gì? Em chứng minh bằng cách nào?

**Em có thể trả lời:** “Trước lần báo cáo cuối, backend đã có chức năng duyệt tin và kiểm tra vai trò. Trong commit `1ada345`, nhóm bổ sung unit test, một script gọi API với MySQL thật và workflow tự động chạy cả hai. Em có thể mở phần thay đổi của commit để chỉ ra code mới, rồi mở lượt chạy GitHub Actions để chứng minh code đó đã chạy thành công.”

**Thao tác:** Trong commit, chọn `ListingApprovalTest.java`. Sau đó mở lượt chạy **#1 → demo → Verify web and listing approval API**. Nếu thầy hỏi *riêng em làm phần nào*, hãy nêu đúng phần em thực hiện hoặc trực tiếp kiểm tra và một quyết định em giải thích được. [Commit bổ sung CI/CD và test](https://github.com/hachatchoi/trohn/commit/1ada345) · [ci-cd.yml dòng 28–38](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/.github/workflows/ci-cd.yml#L28-L38) · [Lượt chạy #1](https://github.com/hachatchoi/trohn/actions/runs/49104805591)

## II. Đọc code từ nút “Duyệt” đến MySQL

### 3. Bấm nút Duyệt thì dòng nào thực sự gửi yêu cầu?

**Em có thể trả lời:** “Lần bấm đầu ở dòng 467 chỉ chọn hành động ‘Đang hiển thị’. Sau khi người dùng xác nhận, dòng 504 mới gọi `changePost()`. Hàm này lấy ID và phiên bản tin đang hiển thị, rồi gửi trạng thái, lý do và phiên bản đến `POST /api/admin/listings/{id}`. Sau khi API thành công, frontend tải lại dữ liệu để hiển thị kết quả từ server.”

**Mở theo thứ tự:** [AdminPages.tsx dòng 467 · chọn hành động](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/pages/AdminPages.tsx#L467) → [dòng 504 · xác nhận](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/pages/AdminPages.tsx#L504) → [dòng 64–69 · tạo yêu cầu](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/pages/AdminPages.tsx#L64-L69) → [usePreview.tsx dòng 6 · gọi fetch](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/hooks/usePreview.tsx#L6) → [dòng 105–108 · tải lại dữ liệu](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/hooks/usePreview.tsx#L105-L108)

### 4. Server biết ai đang gửi yêu cầu bằng cách nào?

**Em có thể trả lời:** “Sau khi đăng nhập thành công, server cấp cookie `trohn_session`. Khi nhận yêu cầu mới, server lấy mã phiên từ cookie, băm mã đó và tra phiên trong MySQL. Phiên phải còn hạn, chưa bị thu hồi và tài khoản phải đang hoạt động. Truy vấn này trả về cả ID và vai trò của người dùng, nên server tự xác định được ai đang thao tác.”

**Mở:** [Accounts.java dòng 31–46 · đọc cookie và tra phiên](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Accounts.java#L31-L46) · [dòng 65–78 · đăng nhập và cấp cookie](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Accounts.java#L65-L78)

### 5. RBAC nằm ở đâu? Vì sao chính chủ tin vẫn nhận 403?

**Em có thể trả lời:** “RBAC là cấp quyền theo vai trò. Ở dòng 62, hàm duyệt yêu cầu `ADMIN`. Chủ trọ có quyền sửa tin thuộc sở hữu của mình, nhưng nghiệp vụ duyệt thuộc quản trị viên. Trong `Accounts.require()`, nếu thiếu phiên hợp lệ thì trả `401`; nếu đã xác định được người dùng nhưng sai vai trò thì trả `403`. Frontend cũng kiểm tra vai trò để điều hướng, còn backend kiểm tra lại trước khi cho ghi dữ liệu.”

**Mở:** [Actions.java dòng 60–62 · quyền cần có](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L60-L62) · [Accounts.java dòng 48–54 · phân biệt 401 và 403](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Accounts.java#L48-L54) · [Listings.java dòng 35–37 · kiểm tra chủ sở hữu khi sửa](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Listings.java#L35-L37)

### 6. Hai quản trị viên cùng mở một tin và cùng bấm duyệt thì sao?

**Em có thể trả lời:** “Giả sử cả hai đang xem phiên bản `0`. Câu `UPDATE` kiểm tra ba điều kiện cùng lúc: đúng ID, đúng phiên bản và đúng trạng thái đang chờ. Lần duyệt đầu cập nhật một dòng và tăng phiên bản lên `1`. Yêu cầu thứ hai vẫn mang phiên bản `0`, nên cập nhật được `0` dòng. Hàm `changed()` thấy kết quả khác `1` thì trả `409`. Cả hai đều có quyền; xung đột nằm ở dữ liệu đã thay đổi.”

**Khi mở code, chỉ tay vào** `WHERE id=? AND version=? AND trangThai=?`, sau đó chỉ `version=version+1`. Đây là cách giải thích **khóa lạc quan** bằng tình huống cụ thể. [Actions.java dòng 70 · cập nhật có điều kiện](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L70) · [dòng 19 · xử lý số dòng cập nhật](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L19)

### 7. Nếu đã đổi trạng thái tin nhưng ghi nhật ký lỗi thì dữ liệu có bị lệch không?

**Em có thể trả lời:** “Hàm `moderate()` có `@Transactional`. Lệnh cập nhật tin và lệnh thêm vào `NhatKyXuLy` nằm trong cùng giao dịch. Nếu lệnh ghi nhật ký phát sinh lỗi cơ sở dữ liệu làm giao dịch thất bại, thay đổi trạng thái cũng được hoàn tác. Nhờ đó, một lần duyệt thành công có thông tin người duyệt, tin nào được duyệt và trạng thái trước, sau.”

**Nếu thầy hỏi đã test lỗi rollback chưa:** “Bộ test hiện tại kiểm tra ghi log khi thành công và không ghi log khi xung đột. Nhóm chưa có ca chủ động gây lỗi ghi nhật ký để kiểm chứng rollback.” [Actions.java dòng 60–72](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L60-L72) · [ListingApprovalTest.java dòng 48–63](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/test/java/vn/trohn/ListingApprovalTest.java#L48-L63)

## III. Kiểm thử và CI/CD

### 8. Em chọn một unit test và đọc cho thầy nghe từng bước.

**Em có thể trả lời:** “Em chọn `nonAdminCannotApprove`. Đầu tiên, `signIn(role)` chuẩn bị request có cookie và mô phỏng kết quả tra phiên của vai trò đang xét. Tiếp theo, `expectFailure(403)` gọi hàm `moderate()` thật và kiểm tra mã lỗi. Cuối cùng, `verify(db, never()).update(...)` xác nhận backend đã dừng trước khi ghi dữ liệu. Bài test cùng lúc kiểm tra kết quả trả về và tác động lên dữ liệu.”

**Mở theo thứ tự:** [ListingApprovalTest.java dòng 23–32 · chuẩn bị và gọi hàm](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/test/java/vn/trohn/ListingApprovalTest.java#L23-L32) → [dòng 40–46 · ca sai vai trò](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/test/java/vn/trohn/ListingApprovalTest.java#L40-L46)

### 9. Sao nhìn có bốn hàm test mà báo cáo ghi năm test?

**Em có thể trả lời:** “Có ba hàm chạy mỗi hàm một lần: chưa đăng nhập, admin duyệt thành công và yêu cầu dùng phiên bản cũ. Riêng hàm sai vai trò có `@ParameterizedTest`, danh sách đầu vào gồm `CHU_TRO` và `KHACH_THUE`, nên chạy hai lần độc lập. Tổng là `1 + 2 + 1 + 1 = 5` ca.”

**Mở:** [ListingApprovalTest.java dòng 34–63](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/test/java/vn/trohn/ListingApprovalTest.java#L34-L63). Trên GitHub Actions, mở **test → Run mvn -B -f backend/pom.xml verify** và tìm `Tests run: 5`. [Log lượt chạy](https://github.com/hachatchoi/trohn/actions/runs/49104805591)

### 10. Unit test đã xanh, vì sao còn cần script gọi API?

**Em có thể trả lời:** “Unit test dùng lớp `Actions` và `Accounts` thật, nhưng mô phỏng `JdbcTemplate`. Nó cho biết logic Java phản ứng đúng với tình huống đã chuẩn bị. Script thì đăng nhập qua HTTP, nhận cookie thật, gọi API và kiểm tra dữ liệu trong MySQL. Ví dụ, sau khi admin duyệt và gửi lại yêu cầu cũ, script xác nhận tin ở phiên bản `1` và chỉ có đúng một bản ghi duyệt.”

**Điểm dễ bị hỏi sâu:** Script **tạo tin mẫu trực tiếp bằng SQL** ở dòng 17–18. Vì vậy, phạm vi được kiểm tra là luồng duyệt qua API; thao tác điền form tạo tin trên trình duyệt là một luồng khác. [ListingApprovalTest.java dòng 17–26](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/test/java/vn/trohn/ListingApprovalTest.java#L17-L26) · [demo-approval.sh dòng 15–24 · chuẩn bị dữ liệu và đăng nhập](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/scripts/demo-approval.sh#L15-L24) · [dòng 35–43 · đối chiếu kết quả](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/scripts/demo-approval.sh#L35-L43)

### 11. CI/CD của nhóm chạy khi nào? Nếu test lỗi thì chuyện gì xảy ra?

**Em có thể trả lời:** “Workflow chạy khi có pull request, khi push lên `main` hoặc khi chạy thủ công. Job `test` dùng Java 17 và chạy Maven. Job `demo` khai báo `needs: test`, nên nếu test thất bại thì bước dựng ứng dụng và kiểm tra API sẽ không chạy. Nhóm vẫn yêu cầu upload báo cáo unit test với `if: always()` để có kết quả chẩn đoán nếu Maven đã sinh báo cáo.”

**Mở:** [ci-cd.yml dòng 2–6 · điều kiện kích hoạt](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/.github/workflows/ci-cd.yml#L2-L6) · [dòng 16–29 · lệnh test, báo cáo và điều kiện chạy job demo](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/.github/workflows/ci-cd.yml#L16-L29)

### 12. Bản deploy của nhóm nằm ở đâu? Sau khi pipeline kết thúc còn mở được web đó không?

**Em có thể trả lời:** “Pipeline triển khai bản demo tạm thời trên máy chạy GitHub Actions bằng `docker compose up --build -d`. Khi kiểm tra xong, workflow thu hồi các container và volume. Với lần push thành công lên `main`, nhóm lưu hai Docker image của API và web thành artifact gắn với mã commit. Thứ nhóm có thể mở lại để báo cáo là log và artifact của lượt chạy. Muốn trình diễn web trực tiếp, nhóm dựng bản demo bằng Compose.”

**Mở:** [ci-cd.yml dòng 35–38 · dựng và kiểm tra demo](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/.github/workflows/ci-cd.yml#L35-L38) · [dòng 42–52 · lưu image và thu hồi môi trường](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/.github/workflows/ci-cd.yml#L42-L52)

## IV. Phân tích và tự đánh giá code

### 13. Backend của em có tách Controller, Service, Repository không?

**Em có thể trả lời:** “Ở luồng duyệt tin hiện tại, `Actions` vừa nhận HTTP, vừa quyết định trạng thái, vừa gọi `JdbcTemplate`. Phần xác định tài khoản và quyền đã được tách sang `Accounts`. Với luồng ngắn, em có thể đọc một hàm để hiểu toàn bộ thao tác. Nếu quy tắc duyệt mở rộng, em sẽ tách phần quyết định chuyển trạng thái thành hàm hoặc service riêng để test nghiệp vụ độc lập với SQL.”

**Mở:** [Actions.java dòng 11–19 · phụ thuộc của lớp](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L11-L19) · [dòng 60–72 · ba trách nhiệm trong cùng hàm](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L60-L72)

### 14. Chỉ ra một điểm em chưa hài lòng trong code. Nếu sửa thì sửa gì?

**Em có thể trả lời:** “Frontend đang gửi chữ tiếng Việt `'Đang hiển thị'` làm giá trị điều khiển nghiệp vụ. Backend cũng so khớp chính chuỗi đó trong `switch`. Nếu đổi nhãn giao diện thành ‘Đã duyệt’ và gửi luôn nhãn mới, backend sẽ trả `400`. Em sẽ cho hai bên trao đổi bằng mã ổn định như `APPROVE`, còn chữ hiển thị do frontend quyết định. Khi thay đổi, em cũng cập nhật test và script vì cả hai đang gửi giá trị cũ.”

**Mở hai tab cạnh nhau:** [AdminPages.tsx dòng 467 · giá trị phía giao diện](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/frontend/src/pages/AdminPages.tsx#L467) · [Actions.java dòng 64–68 · giá trị backend chấp nhận](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L64-L68)

### 15. Nếu ngày mai chỉ được viết thêm một bài test, em chọn ca nào?

**Em có thể trả lời:** “Em chọn admin từ chối một tin nhưng bỏ trống lý do. Quy tắc ở dòng 66 yêu cầu lý do cho hành động từ chối. Em sẽ chuẩn bị phiên admin hợp lệ, gửi trạng thái ‘Bị từ chối’ cùng lý do rỗng, mong đợi `400` và xác nhận không có lệnh cập nhật hay ghi nhật ký. Ca này kiểm tra được một ý khác với sai quyền: người dùng có đủ quyền nhưng dữ liệu nghiệp vụ chưa hợp lệ.”

**Mở:** [Actions.java dòng 64–70 · quy tắc bắt buộc lý do](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L64-L70) · [Accounts.java dòng 24–27 · kiểm tra chuỗi bắt buộc](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Accounts.java#L24-L27)

## Tập vấn đáp theo cặp

Mở [Actions.java dòng 60–72](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/backend/src/main/java/vn/trohn/Actions.java#L60-L72), che toàn bộ đáp án rồi nhờ một bạn hỏi liên tiếp: **“Ai được duyệt? Tin nào được duyệt? Vì sao admin vẫn nhận 409? Làm sao biết chỉ ghi nhật ký một lần?”** Ba câu đầu trả lời ngay trên hàm `moderate()`; câu cuối chuyển sang [hai dòng đối chiếu MySQL trong script](https://github.com/hachatchoi/trohn/blob/61236c5a6c88da4f53a33d73a5086c77aa00dfbf/scripts/demo-approval.sh#L42-L43).
