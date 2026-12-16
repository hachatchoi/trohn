# Triển khai TROHN lên EC2 từ GitHub Actions

Dành cho máy demo riêng chạy **Amazon Linux 2023 x86_64** với người dùng `ec2-user`. GitHub chạy test, dựng web và API, kiểm tra luồng duyệt tin rồi đóng gói hai image. Job `deploy` gửi gói của chính lượt chạy đó qua SSH. Máy EC2 chỉ cần chạy Docker và tải image MySQL khi khởi tạo. Lần đầu dùng volume mới sẽ có tài khoản và dữ liệu demo của repo.

Web chỉ lắng nghe trên `127.0.0.1:5175` của máy chủ. Dùng đường hầm SSH ở bước 4 để xem. Mật khẩu demo đã công bố trong repo nên giữ bản này riêng tư. Không mở cổng MySQL hoặc API ra Internet.

## 1. Chuẩn bị EC2 một lần

Mở **Git Bash** tại gốc repo trên Windows. Thay tên máy bằng Public IPv4 DNS hiện tại từ EC2. Sửa đường dẫn nếu khóa SSH cá nhân của bạn nằm ở nơi khác. Dùng khóa được cấp cho đúng máy, giữ file trên máy cá nhân.

```bash
export EC2_HOST='THAY_BANG_DNS_CONG_CONG_CUA_EC2'
export EC2_KEY_FILE="$HOME/Downloads/SIC.pem"
ssh -i "$EC2_KEY_FILE" "ec2-user@$EC2_HOST"
```

Lần đầu kết nối, đối chiếu dấu vân tay khóa máy chủ qua kênh quản trị EC2 tin cậy trước khi chấp nhận. Trong phiên EC2, chạy `uname -m`, `free -h`, `df -h /` rồi `exit` để quay lại Git Bash. Cần đủ chỗ cho MySQL, hai image, gói nén và dữ liệu. Máy phải truy cập được kho gói Amazon Linux, GitHub và Docker Hub.

Xem [script chuẩn bị](../scripts/setup-ec2.sh) trước khi chạy. Lệnh sau cài Docker, bật dịch vụ khi khởi động, cài Compose nếu thiếu và thêm `ec2-user` vào nhóm Docker. Quyền điều khiển Docker tương đương quyền quản trị máy. Chỉ thực hiện trên máy nhóm được phép quản trị.

```bash
ssh -i "$EC2_KEY_FILE" "ec2-user@$EC2_HOST" 'bash -s' < scripts/setup-ec2.sh
ssh -i "$EC2_KEY_FILE" "ec2-user@$EC2_HOST" 'docker compose version && docker info --format "{{.ServerVersion}}"'
```

## 2. Cấu hình GitHub

Trong repo, mở **Settings → Environments**, tạo môi trường `ec2`, giới hạn deployment branch ở `main`. Có thể yêu cầu duyệt trước khi triển khai. Tạo biến và secret đúng phạm vi sau.

| Phạm vi | Tên | Nội dung |
|---|---|---|
| Environment variable của `ec2` | `EC2_HOST` | DNS công cộng hiện tại của máy, không kèm giao thức, tài khoản hay cổng |
| Environment secret của `ec2` | `EC2_SSH_KEY` | Khóa SSH riêng dành cho CD, dùng được ở chế độ không tương tác. Khóa công khai tương ứng phải được quản trị viên cấp cho `ec2-user` |
| Environment secret của `ec2` | `EC2_KNOWN_HOSTS` | Dòng khóa máy chủ đã xác minh, chứa đúng tên máy trong `EC2_HOST`, loại khóa và khóa công khai |
| Repository variable | `EC2_RUNNER` | Tùy chọn, nhãn runner Linux x64 được phép kết nối SSH tới EC2. Mặc định là `ubuntu-latest` |
| Repository variable | `EC2_DEPLOY_ENABLED` | Đặt `true` sau khi hoàn thành các bước còn lại. Đặt `false` để tạm ngừng CD |

Để lấy dòng khóa máy chủ từ phiên SSH đã xác minh ở bước 1, chạy trong Git Bash rồi chép **dòng công khai** vào `EC2_KNOWN_HOSTS`.

```bash
ssh -i "$EC2_KEY_FILE" "ec2-user@$EC2_HOST" 'cat /etc/ssh/ssh_host_ed25519_key.pub' | awk -v host="$EC2_HOST" '{ print host, $1, $2 }'
```

Giữ khóa riêng trong GitHub Environment Secrets. Không gửi file PEM qua chat, đưa vào repo hay dùng khóa đăng nhập cá nhân làm khóa chung của nhóm. Với máy có IP tự gán, kiểm tra lại DNS và khóa máy chủ sau khi dừng rồi bật lại EC2.

**Điều kiện mạng.** Runner cần kết nối TCP 22 đến máy được chọn. Nếu Security Group chỉ cho phép IP của máy cá nhân, runner GitHub thông thường có thể hết thời gian chờ. Dùng runner có nguồn mạng đã được cho phép hoặc triển khai từ máy cá nhân theo bước 5. Giữ giới hạn nguồn SSH, tránh mở cổng 22 cho toàn Internet. Runner riêng cần Bash, Git, GitHub CLI, OpenSSH và tar.

## 3. Chạy CD và xem kết quả

Sau khi workflow và các file đi kèm đã có trên `main`, mở [Actions → TROHN CI/CD](https://github.com/hachatchoi/trohn/actions/workflows/ci-cd.yml) → **Run workflow** → chọn **main**. Những lần push tiếp theo lên `main` sẽ chạy cùng quy trình khi đã bật biến ở bước 2.

1. **test** chạy Maven và lưu kết quả JUnit.
2. **demo** kiểm tra web, API duyệt tin, cấu hình Compose, rồi lưu `trohn-images-<SHA>` cho nhánh `main`. Dữ liệu CI dùng volume tạm trên runner.
3. **Deploy TROHN to EC2** kiểm tra commit mới nhất của `main`, tải artifact của lượt chạy và gửi image, cấu hình, script cùng sáu file SQL qua SSH. Pull request không chạy job này.
4. Mở bước **Transfer images, start EC2 services and verify web and API**. Dòng `TROHN <SHA> is ready on EC2. Web and /api/state passed.` cho biết trang web và API trên EC2 đều đã phản hồi đúng. Job bị bỏ qua (Skipped) nghĩa là lượt chạy đó chưa triển khai lên EC2.

## 4. Mở web và theo dõi trên terminal

Trên Git Bash, dùng lại hai biến ở bước 1. Giữ cửa sổ này mở trong lúc demo rồi truy cập [TROHN qua SSH](http://127.0.0.1:15176/). Nhấn Ctrl+C để đóng đường hầm. Ứng dụng vẫn chạy trên EC2.

```bash
ssh -i "$EC2_KEY_FILE" -N -o ExitOnForwardFailure=yes -L 127.0.0.1:15176:127.0.0.1:5175 "ec2-user@$EC2_HOST"
```

Trong một phiên terminal **trên EC2**, kiểm tra mã commit gần nhất đã qua kiểm tra, trạng thái và log.

```bash
cd ~/trohn-ec2
cat deployed-sha
docker compose -p trohn-ec2 -f compose.yaml -f compose.ec2.yaml ps -a
docker compose -p trohn-ec2 -f compose.yaml -f compose.ec2.yaml logs --tail 50 api web locations
```

`locations` kết thúc mã 0 là bình thường. Nếu không đủ RAM hoặc đĩa, kiểm tra `free -h`, `df -h /`, `docker system df` và trạng thái container. Nếu CD lỗi sau khi thay container, xem log vì chưa có cơ chế tự quay lui. Tệp `deployed-sha` chỉ đánh dấu lần kiểm tra thành công gần nhất.

Mật khẩu MySQL ngẫu nhiên được tạo lần đầu trong `~/trohn-ec2/.env`. Giữ file này cùng volume `trohn-ec2_mysql-data` qua các lần cập nhật. Không dùng `down -v` trên EC2. Sao lưu DB trước khi sửa schema. SQL khởi tạo chỉ chạy trên volume trống. Script `locations` chạy lại khi cập nhật. Đây là cấu hình demo riêng, chưa có HTTPS công khai, sao lưu định kỳ hoặc tự động chuyển đổi schema.

## 5. Chạy thủ công từ Git Bash khi cần

Tải artifact `trohn-images-<SHA>` của một lần kiểm thử thành công trên `main`. Giải nén ZIP để có `trohn-images.tar.gz` tại gốc repo. Giữ nguyên file `.tar.gz`. Dùng đúng phiên bản cấu hình và script của commit tạo gói. Chạy ở Git Bash đã đặt biến và xác minh khóa máy chủ theo bước 1.

```bash
export GITHUB_SHA="$(git rev-parse HEAD)"
echo "$GITHUB_SHA"
# So sánh mã vừa in với mã trên artifact trước khi gửi.
bash scripts/deploy-ec2.sh
```

Khi cần quay lại bản trước, dùng lại gói và mã nguồn của phiên bản đã chạy tốt sau khi kiểm tra tương thích dữ liệu. Việc thay image không khôi phục dữ liệu MySQL.

## Tài liệu tham khảo

- [AWS hướng dẫn cài Docker trên Amazon Linux](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-docker.html) và [kết nối SSH tới EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/connect-linux-inst-ssh.html).
- [Docker Compose trên Linux](https://docs.docker.com/compose/install/linux/) và [bản Compose v5.1.3](https://github.com/docker/compose/releases/tag/v5.1.3) dùng khi máy chưa có plugin.
- [GitHub Environment Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) và [mạng của GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).
