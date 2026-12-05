# VietFleet trên Docker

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

Đã kiểm tra khởi tạo CSDL sạch từ bản SQL (8 xe), đăng nhập/đọc dữ liệu/đăng xuất
cho sáu vai trò, kiểm thử API hiện có (`scripts/check-api.mjs` từ mã nguồn gốc),
tải trang và ảnh, quyền ghi thư mục ảnh, và chặn truy cập HTTP vào mã backend.
