# VietFleet trên Docker

Sao lưu, thử khôi phục, kiểm tra sức khỏe và kiểm thử trên CSDL riêng:
[Hướng dẫn vận hành và kiểm chứng](#vận-hành-và-kiểm-chứng).

Yêu cầu: Docker Desktop chạy Linux containers, Docker Compose; cổng 8080 còn trống.
Chạy lệnh tại thư mục gốc dự án:

```powershell
docker compose up -d --build
docker compose ps
```

Mở http://localhost:8080. Project Docker tên `vietfleet`, image ứng dụng tên
`vietfleet:local`. Docker Desktop có thể hiển thị tên bằng chữ thường theo quy
ước đặt tên của Docker. Hai dịch vụ là `web` (Apache/PHP 8.3) và `db` (MariaDB 10.11).

## Dữ liệu

Lần đầu, MariaDB tự import `database/quan_ly_doi_xe.sql`, gồm cấu trúc và dữ liệu
của bản xuất trong dự án. File SQL gốc và CSDL XAMPP không bị sửa. Container
không tự lấy dữ liệu mới hơn từ XAMPP.

Volume `database_data` giữ CSDL, volume `uploaded_data` giữ ảnh. Khi volume ảnh
còn trống, Docker chép các ảnh có sẵn trong image vào volume. Những lần build
sau không ghi đè ảnh trong volume đang có. SQL khởi tạo chỉ chạy khi CSDL còn
trống; sửa file SQL rồi restart sẽ không tự import lại.

Bản SQL hiện có ba lỗi cú pháp trong view `v_giam_sat_xe`, `v_lich_bao_duong`
và `v_tieu_hao_nhien_lieu` (dư ngoặc hoặc lặp bí danh). Script `docker/init-db.sh`
sửa đúng ba mẫu này trong bản tạm khi import, giữ nguyên file SQL nguồn.
Healthcheck chỉ báo sẵn sàng sau khi toàn bộ file đã import thành công.

Tài khoản đăng nhập lấy từ bản SQL, ví dụ `admin` và `quanly`, mật khẩu mẫu
`Fleet@123` theo README chính. Docker không đặt lại mật khẩu tài khoản.

## Cấu hình và vận hành

Ứng dụng dùng cấu hình riêng `docker/config.php` trong image; file
`backend/config/config.php` trên máy được giữ nguyên và không đưa vào image.
Mật khẩu MariaDB mặc định trong Compose dành cho demo cục bộ. Có thể đặt
`VIETFLEET_DB_PASSWORD` và `VIETFLEET_ROOT_PASSWORD` trong môi trường trước lần
khởi tạo đầu tiên. Đổi biến môi trường không tự đổi mật khẩu CSDL đã tồn tại.

Đổi cổng trong PowerShell nếu 8080 đang được sử dụng:

```powershell
$env:VIETFLEET_PORT = '8081'
docker compose up -d --build
```

Xem nhật ký và dừng ứng dụng (giữ dữ liệu):

```powershell
docker compose logs --tail=100 web db
docker compose down
```

Để chuyển sang máy khác, clone repository rồi chạy lại lệnh build ở thư mục gốc.
Repository đã chứa cấu hình Docker, mã nguồn, thư mục `data` và bản SQL khởi tạo.
Volume chứa các thay đổi
phát sinh khi chạy không nằm trong mã nguồn; cần xuất CSDL và sao lưu ảnh riêng
nếu muốn chuyển cả dữ liệu mới. Bản cấu hình này phục vụ demo cục bộ, chỉ mở web
trên localhost và không công khai cổng MariaDB.

## Chạy từ Git

```powershell
git clone https://github.com/TRANPHAMVANQUYEN/Fleet-Management-Real-Time-Vehicle-Maintenance-Tracker.git VietFleet
cd VietFleet
docker compose up -d --build
```

Mở http://localhost:8080. Không cần tải hoặc tạo file ZIP.

## Cập nhật chức năng đổi mật khẩu

Chạy `docker compose up -d --build` để dùng mã mới. Chức năng đổi mật khẩu dùng
cột mật khẩu băm và bảng liên kết thành viên đã có, không cần import lại SQL hay
xóa volume. Admin đổi tại Tài khoản, quản lý đổi tại Thành viên, mọi người tự đổi
tại Hồ sơ cá nhân. Sau cập nhật, phiên từ phiên bản cũ cần đăng nhập lại một lần.

Frontend gửi mã tab để mỗi tab chọn cookie phiên riêng. Có thể đăng nhập các tài
khoản khác nhau cùng trình duyệt, đăng xuất riêng từng tab; cookie PHP vẫn HttpOnly.
Chạy lại lệnh build phía trên và tải lại các tab khi nâng cấp từ phiên dùng chung.

Đã kiểm tra khởi tạo CSDL sạch từ bản SQL (8 xe), đăng nhập/đọc dữ liệu/đăng xuất
cho sáu vai trò, kiểm thử API hiện có (`scripts/check-api.mjs` từ mã nguồn gốc),
tải trang và ảnh, quyền ghi thư mục ảnh, và chặn truy cập HTTP vào mã backend.

## Vận hành và kiểm chứng

Các lệnh chạy tại thư mục gốc dự án. Công cụ cần Node.js 22 trở lên;
các kiểm tra Docker cần Docker Desktop/Linux containers và Docker Compose v2
hỗ trợ `--wait`. Kiểm tra cú pháp cục bộ cần PHP CLI trên PATH, hoặc đặt `PHP_BIN`.

API nội bộ và các quy tắc Session/CSRF: [Tài liệu API](../backend/API.md).
Kết quả đã chạy: [Biên bản kiểm chứng](#kết-quả-kiểm-chứng).

### Kiểm tra cú pháp

```powershell
node scripts/check-all.mjs --static
node scripts/check-all.mjs --unit
```

Kiểm tra PHP trong backend/scripts và JavaScript trong frontend/scripts.
Kết quả từng tệp, thời điểm và lỗi được lưu tại `.qa/static-results.json`.
Lệnh trả mã khác 0 nếu có lỗi. Không kết nối CSDL hoặc chạy các script nghiệp vụ.
`--unit` kiểm tra logger giữ mã đối chiếu nhưng không ghi nội dung ngoại lệ chứa
thông tin nhạy cảm, lưu kết quả tại `.qa/unit-results.json`.

### Kiểm thử trên môi trường riêng

```powershell
node scripts/ops.mjs verify
```

Lệnh tạo project Docker `vietfleet-qa-<mã ngẫu nhiên>`, CSDL/volume mới và cổng
web localhost tự cấp. Dữ liệu mẫu lấy từ bản SQL trong repository, chuẩn hóa
ba lỗi view giống luồng khởi tạo Docker chính. Không sử dụng CSDL XAMPP hoặc
volume của project `vietfleet`.

Quy trình gồm:

1. Build image kiểm thử, khởi tạo CSDL và kiểm tra health của web.
2. Chạy các script hiện có về mật khẩu và phân công: hai bộ PHP/model và hai
   bộ HTTP. Script PHP được mount chỉ đọc vào container kiểm thử.
3. Bổ sung xe giả lập đến tổng cộng 1.000 xe, đo `GET snapshot` bằng 100 phiên
   quản lý độc lập, hai lượt yêu cầu mỗi phiên.
4. Kiểm tra health trả 503 khi CSDL dừng và trở lại 200 khi CSDL hoạt động;
   kiểm tra cấu hình backend bị chặn truy cập HTTP.
5. Sao lưu, hủy sandbox nguồn rồi khôi phục vào sandbox mới; đối chiếu số dòng
   từng bảng, hash nội dung ảnh, đăng nhập và đọc dữ liệu qua API.
6. Dọn container, mạng và volume của các project kiểm thử trong `finally`.

Kết quả lưu tại `.qa/integration-results.json` và
`.qa/operations/<lần chạy>/`: `performance.json`, `health.json`, `recovery.json`.
SQL/ảnh tạm cũng ở thư mục này và được Git bỏ qua. Khi Docker lỗi hoặc tiến trình
bị buộc tắt, kiểm tra các project bắt đầu bằng `vietfleet-qa-` trước khi dọn thủ công;
không dùng `docker system prune` hoặc xóa volume của project đang sử dụng.

Phép đo hiệu năng là thử ngắn với xe giả lập và lịch sử mẫu hiện có, không mô
phỏng đầy đủ lịch sử của 1.000 xe, trình duyệt, 100 người dùng khác nhau hoặc
thiết bị thật. Phiên đăng nhập độc lập tránh khóa Session làm sai phép đo.
Kết quả báo p50/p95, số lỗi và điều kiện p95 ≤ 2 giây; vượt ngưỡng được ghi là
`p95_under_2s: false`, không che bằng kết quả đạt của kiểm thử nghiệp vụ.
Chưa thể dùng phép đo này để kết luận đạt toàn bộ NFR-01/NFR-02.

### Sao lưu dữ liệu Docker đang sử dụng

```powershell
node scripts/ops.mjs backup
# Hoặc chỉ định project và một thư mục mới:
node scripts/ops.mjs backup --project vietfleet --out backups/ban-sao-2026-12-06
```

Lệnh kiểm tra container web/db của project, tạo thư mục mới, tạm pause web,
dump CSDL bằng `--single-transaction` kèm trigger/view/routine/event và nén toàn bộ
thư mục `data`. Sau sao chép, web được unpause kể cả khi lệnh gặp lỗi.
**Trong khoảng pause, yêu cầu web sẽ chờ; nên chạy vào lúc ít sử dụng.** Không có
ứng dụng hoặc công cụ khác ghi CSDL trong thời gian sao lưu. Bản dump có thể chứa
thông tin cá nhân và hash mật khẩu; bảo quản thư mục backup ở nơi giới hạn truy cập.

Mỗi bản gồm `database.sql`, `uploads.tar.gz`, `manifest.json`. Manifest ghi thời
điểm, số dòng từng bảng, SHA-256 của hai tệp và dấu kiểm tra nội dung ảnh. Thư mục
đã tồn tại không bị ghi đè. Bản sao thiếu manifest là bản chưa hoàn tất.
Các tệp nhị phân/SQL được truyền qua Node stream, không qua chuyển mã của PowerShell.

Nếu máy hoặc tiến trình bị buộc dừng lúc pause, kiểm tra trạng thái và mở lại web:

```powershell
docker compose unpause web
```

Đây là sao lưu theo lệnh, chưa thiết lập lịch tự động, giữ bản theo ngày hoặc bản
sao ngoài máy. `backups/` được Git bỏ qua; cần chép bản hoàn tất ra thiết bị/vị trí
lưu trữ riêng theo chính sách của đơn vị.

### Thử khôi phục một bản sao

```powershell
node scripts/ops.mjs recover --backup backups/ban-sao-2026-12-06
```

Lệnh kiểm tra checksum trước khi tạo môi trường, sau đó khôi phục **chỉ vào project
Docker mới**. Lệnh không hỗ trợ ghi đè CSDL đang sử dụng. Kiểm tra gồm số dòng mỗi
bảng, nội dung ảnh, health, đăng nhập và đọc snapshot; dọn môi trường thử sau kiểm tra.
Ảnh khôi phục được đặt lại chủ sở hữu cho Apache.

Kiểm tra đăng nhập mặc định dùng `quanly` / `Fleet@123`. Nếu tài khoản trong bản
sao đã thay đổi, đặt `FLEET_SMOKE_USER` và `FLEET_SMOKE_PASSWORD` trong môi trường
terminal bằng tài khoản hoạt động của bản sao. Không đưa mật khẩu vào file Git.
Lần thử đo thời gian không tự xác nhận RPO ≤ 1 giờ hoặc RTO ≤ 4 giờ; cần lịch sao
lưu và diễn tập trên môi trường vận hành thực tế.

### Health và nhật ký lỗi

`GET /backend/health.php` trả `200 {"ok":true}` nếu PHP đọc được bảng tài khoản,
hoặc `503 {"ok":false}` khi CSDL/schema không sẵn sàng. Endpoint không tạo Session,
không trả mật khẩu, lỗi SQL hoặc số liệu người dùng. Docker kiểm tra web mỗi 30
giây và db theo healthcheck đã có. Trạng thái `unhealthy` không tự kích hoạt restart;
`restart: unless-stopped` chỉ khởi động lại khi tiến trình/container dừng.

```powershell
docker compose ps
docker compose logs --tail=100 web db
```

Lỗi API bất ngờ được ghi JSON với thời điểm UTC, mã đối chiếu `request_id`, loại
ngoại lệ, tên tệp và dòng; lỗi PDO có thêm SQLSTATE. Phản hồi có header `X-Request-ID`
để đối chiếu. Không ghi payload, mật khẩu, cookie, truy vấn SQL hoặc thông báo lỗi
thô. Các lỗi kiểm tra đầu vào/quyền thông thường vẫn giữ cách phản hồi hiện có.
Nhật ký lỗi vận hành tách với `nhat_ky_he_thong` ghi thao tác nghiệp vụ.

### Kiểm tra tự động trên GitHub

Workflow `.github/workflows/quality.yml` chạy kiểm tra cú pháp và quy trình Docker
cô lập khi push/pull request có thay đổi mã liên quan, hoặc chạy thủ công. Artifact
chỉ chứa báo cáo JSON; không tải lên SQL/ảnh sao lưu. Workflow cần được đẩy lên GitHub
mới có kết quả chạy trên GitHub Actions. Lần kiểm tra cục bộ không thay thế kết quả CI.

Các bổ sung này không thay đổi biểu mẫu, phân quyền hoặc luồng nghiệp vụ. Chưa bổ
sung MFA, HTTPS, giới hạn đăng nhập, xóa vị trí theo thời hạn hoặc thay đổi xuất CSV.

## Kết quả kiểm chứng

Ngày kiểm tra: 06/12/2026.

Kiểm tra trên project Docker và volume tạm riêng; không dùng CSDL XAMPP hoặc
volume `vietfleet`. Các project thử đã được dọn sau chạy. Image `vietfleet:qa`
được giữ lại để tái sử dụng cache build.

| Nội dung | Kết quả thực tế |
| --- | --- |
| Mật khẩu ở model | 77 kiểm tra đạt, các thay đổi trong giao dịch được rollback. |
| Phân công ở model | 50 kiểm tra đạt. |
| Mật khẩu qua HTTP | 155 assertion đạt; dữ liệu thử được dọn. |
| Phân công qua HTTP | Đạt các ca sửa, đổi tài xế, nhận chuyến, hủy, revision cũ, quyền và CSRF trong script hiện có. |
| Health khi CSDL hoạt động/dừng/hoạt động lại | Lần lượt HTTP 200/503/200; phản hồi lỗi không lộ thông tin kết nối. |
| Truy cập cấu hình backend qua HTTP | Bị chặn, HTTP 403. |
| Sao lưu và phục hồi | Đạt; khôi phục vào project mới sau khi hủy project nguồn. Số dòng của 43 bảng khớp; hash tệp sao lưu và nội dung ảnh khớp. Có một bảng đánh dấu môi trường QA trong tổng này. |
| Ứng dụng sau phục hồi | Đăng nhập và đọc snapshot thành công. |
| Bảo vệ nhật ký lỗi | Kiểm tra đơn vị đạt: giữ mã đối chiếu, không ghi thông báo ngoại lệ chứa dấu thử mật khẩu/SQL/cookie. |
| Đo tải API ngắn | 1.000 xe, 100 Session quản lý độc lập, 2 lượt/phiên: 200/200 yêu cầu thành công. p50 khoảng 1,17 giây, p95 khoảng 6,38 giây, tối đa khoảng 6,69 giây. **Chưa đạt p95 ≤ 2 giây.** |

Các Session trong phép đo dùng cùng tài khoản quản lý, không mô phỏng 100 vai trò
hay người dùng khác nhau. Xe được bổ sung giả lập nhưng lịch sử chỉ là dữ liệu mẫu;
phép đo không bao gồm trình duyệt, thiết bị gửi dữ liệu hoặc độ ổn định dài hạn.
Không dùng kết quả này để kết luận đạt toàn bộ yêu cầu phi chức năng.

Lần chạy đầy đủ: `.qa/operations/2026-12-06T09-06-07-382Z-785b68/`.
Báo cáo thô nằm trong `.qa/` được Git bỏ qua, gồm JSON kết quả và bản sao lưu thử.

Kiểm thử đã phát hiện lỗi so sánh hạng bằng lái do bản SQL có hai collation khác
nhau. Đã thống nhất collation ngay tại phép so sánh SQL, không sửa bảng/dữ liệu
hoặc quy tắc nghiệp vụ; các bộ kiểm tra phân công sau sửa đều đạt.

Workflow CI đã được cấu hình nhưng chưa chạy trên GitHub trong lần kiểm chứng này.
Sao lưu hiện chạy theo lệnh; chưa thiết lập lịch sao lưu, chưa xác nhận RPO/RTO.
Chưa bổ sung TLS, MFA, thu thập thiết bị hoặc cơ chế xóa dữ liệu theo thời hạn.
