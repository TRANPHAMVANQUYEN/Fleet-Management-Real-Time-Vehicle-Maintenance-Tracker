# VietFleet

**Fleet Management & Real-Time Vehicle Maintenance Tracker — Đề tài 17, môn Công nghệ phần mềm.**
Ứng dụng web quản lý đội xe, phân công tài xế, theo dõi vận hành, bảo dưỡng và chi phí cho đơn vị vận tải vừa và nhỏ.

## 1. Tài khoản test

Mật khẩu mẫu là **`Fleet@123`**. 
| Tên đăng nhập | Mật khẩu mẫu | Vai trò | Trạng thái demo hiện tại |
| --- | --- | --- | --- |
| `admin` | `Fleet@123` | Quản trị viên hệ thống | Hoạt động |
| `quanly` | `Fleet@123` | Quản lý đội xe | Hoạt động |
| `dispatcher` | `Fleet@123` | Điều phối viên | Hoạt động |
| `accountant` | `Fleet@123` | Kế toán | Hoạt động |
| `garage` | `Fleet@123` | Gara đối tác | Hoạt động |
| `driver1` | `Fleet@123` | Tài xế | **Đang khóa, không đăng nhập được** |
| `driver2` | `Fleet@123` | Tài xế | Hoạt động |
| `driver3` | `Fleet@123` | Tài xế | Hoạt động |
| `driver4` | `Fleet@123` | Tài xế | Hoạt động |
| `driver5` | `Fleet@123` | Tài xế | Hoạt động |
| `driver6` | `Fleet@123` | Tài xế | Hoạt động |
| `driver7` | `Fleet@123` | Tài xế | Hoạt động |
| `driver8` | `Fleet@123` | Tài xế | Hoạt động |
| `driver9` | `Fleet@123` | Tài xế | Hoạt động |
| `driver10` | `Fleet@123` | Tài xế | Hoạt động |

Đã đối chiếu với CSDL XAMPP và Docker ngày **05/12/2026**. Nếu đã đổi mật khẩu hoặc trạng thái trên môi trường của bạn, dùng thông tin mới. Dữ liệu tạo bằng seed có thể có trạng thái khác bản demo đã xuất.

`admin` chỉ quản trị hệ thống; dùng `quanly` để điều hành đội xe. Các tên cũ `sysadmin` và `manager` không dùng để đăng nhập bản demo hiện tại.

## 2. Cách chạy

Chạy lệnh từ **thư mục gốc dự án**, nơi có `compose.yaml` và `start.ps1`.

### Cách A — Docker

Yêu cầu Docker Desktop đang chạy ở chế độ **Linux containers**, Docker Compose và cổng `8080` còn trống.

```powershell
docker compose up -d --build
docker compose ps
```

Mở **http://localhost:8080** và đăng nhập bằng tài khoản ở trên. Project Docker tên `vietfleet`, gồm Apache/PHP và MariaDB. Khi CSDL còn trống, Docker tự import **`database/quan_ly_doi_xe.sql`**.

```powershell
# Xem nhật ký
docker compose logs --tail=100 web db

# Dừng ứng dụng, giữ dữ liệu
docker compose down
```

CSDL và ảnh được giữ trong volume `vietfleet_database_data` và `vietfleet_uploaded_data`. Restart, build lại image hoặc `docker compose down` không xóa dữ liệu. **`docker compose down -v` xóa volume và mất dữ liệu đã phát sinh trong Docker.** File SQL chỉ khởi tạo lần đầu, không tự import lại khi volume đã có dữ liệu.

Chi tiết về đổi cổng, mật khẩu CSDL và dữ liệu: [Hướng dẫn Docker](docker/README.md).

### Cách B — XAMPP

Yêu cầu PHP 8.1 trở lên với `pdo_mysql`, `mbstring` và MariaDB 10.4 trở lên. Phương án này dùng Apache và MySQL/MariaDB của XAMPP.

1. Bật **Apache** và **MySQL** trong XAMPP Control Panel.
2. Kiểm tra kết nối tại [backend/config/config.php](backend/config/config.php). CSDL cần có cấu trúc và dữ liệu VietFleet; máy mới làm theo [phần khởi tạo CSDL](#khởi-tạo-csdl-xampp-trên-máy-mới).
3. Với XAMPP cài ở `C:\xampp`, chạy một lần để tạo liên kết tới mã nguồn:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-xampp.ps1
   ```

4. Mở **http://localhost/vietfleet/**.

Script tạo junction `C:\xampp\htdocs\vietfleet` trỏ tới thư mục dự án, không chép mã nguồn. Nếu XAMPP nằm ở đường dẫn khác, điều chỉnh đường dẫn trong script hoặc cấu hình Apache tương ứng. Khi Apache đã chạy thì không cần chạy `start.ps1`.

### Cách C — PHP server cục bộ

Không dùng Apache: bật **MySQL**, chuẩn bị CSDL như cách B, sau đó chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Mở **http://127.0.0.1:8000/fontend/**. Nhấn `Ctrl+C` trong terminal để dừng. Script mặc định dùng PHP tại `C:\xampp\php\php.exe`.

### Live Server trong VS Code

Bật Apache và MySQL, thiết lập đường dẫn `/vietfleet` như cách B, rồi dùng Live Server mở **http://127.0.0.1:5500/fontend/index.html**. Với cổng `5500`, frontend gọi API Apache tại `/vietfleet/backend/api.php` trên cùng hostname. Live Server không chạy PHP. Không mở ứng dụng bằng `file://`.

**Docker và XAMPP dùng hai CSDL riêng.** Thao tác trên một môi trường không tự đồng bộ sang môi trường còn lại hoặc ghi ngược vào file SQL. Có thể chạy cả hai đồng thời với cổng mặc định.

## 3. Giới thiệu và luồng sử dụng

VietFleet tập trung hồ sơ phương tiện, tài xế, lịch phân công, công tơ, nhiên liệu, sự cố, bảo dưỡng và chi phí trên một ứng dụng web. Mỗi vai trò có menu, trang tổng quan và quyền thao tác phù hợp.

1. Quản lý chuẩn bị hồ sơ xe, giấy tờ và tài xế.
2. Quản lý hoặc điều phối tạo phân công; tài xế xác nhận nhận chuyến.
3. Tài xế ghi quãng đường, nhiên liệu, báo sự cố hoặc gửi yêu cầu bảo dưỡng trong phạm vi chuyến được giao.
4. Quản lý duyệt yêu cầu, trao đổi với gara và chốt lịch bảo dưỡng.
5. Gara tiếp nhận, ghi kết quả và báo hoàn thành; quản lý kiểm tra an toàn, xác nhận nhận lại xe.
6. Kế toán ghi nhận, đối soát chi phí; quản lý và kế toán xem, xuất báo cáo theo kỳ.

## 4. Vai trò và chức năng

| Vai trò | Chức năng chính |
| --- | --- |
| Quản trị viên hệ thống | Tổng quan hệ thống; duyệt, tạo, cập nhật, khóa/mở khóa, xóa mềm tài khoản; phân quyền; đổi mật khẩu tài khoản; cấu hình và tra cứu nhật ký. |
| Quản lý đội xe | Quản lý thành viên, xe, giấy tờ, tài xế; phân công; theo dõi vận hành và sự cố; chu kỳ và quy trình bảo dưỡng; chi phí, đối soát và báo cáo. |
| Điều phối viên | Xem hồ sơ, trạng thái xe/tài xế; tạo, sửa, hủy phân công chưa nhận; xác nhận hoàn tất chuyến; theo dõi vận hành và bảo dưỡng. |
| Tài xế | Xem và nhận chuyến của mình; ghi km, nhiên liệu, báo sự cố, tạo yêu cầu bảo dưỡng khi có chuyến đã nhận đang hiệu lực; xem hồ sơ cá nhân. |
| Kế toán | Tổng quan chi phí theo kỳ; ghi khoản chi, đối soát, xem và xuất CSV; tra cứu dữ liệu vận hành được cấp quyền. |
| Gara đối tác | Tổng quan công việc của gara mình; tiếp nhận xe, xem nội dung, ghi kết quả và báo hoàn thành để chờ quản lý bàn giao. |

Admin không điều hành đội xe. Gara không duyệt yêu cầu, phân công xe hoặc xác nhận bàn giao cuối cùng.

### Các nhóm chức năng

- **Hồ sơ:** tìm kiếm, xem thông tin xe/tài xế, thêm/sửa xe, thêm giấy tờ và hạn hiệu lực, thêm hồ sơ tài xế và giấy phép; lưu trữ xe ngừng sử dụng để giữ lịch sử.
- **Thành viên:** quản lý thêm tài khoản có sẵn, tạo thành viên điều phối/kế toán/tài xế hoặc gỡ liên kết. Mỗi thành viên chỉ thuộc một quản lý; gỡ liên kết không xóa tài khoản.
- **Phân công:** kiểm tra lịch xe/tài xế/gara, tình trạng xe, hạng bằng lái và hạn giấy tờ. Sửa/xóa chỉ dành cho phân công chưa nhận, chưa có nhật ký liên quan; xóa chuyển sang đã hủy và giữ lịch sử.
- **Quãng đường và nhiên liệu:** ghi km cuối theo công tơ hiện tại, gắn chuyến của tài xế; phiếu nhiên liệu tự tạo khoản chi, chống trùng mã nguồn; tính tiêu hao giữa hai mốc đầy bình khi đủ dữ liệu.
- **Bảo dưỡng:** chu kỳ theo km, tháng hoặc giờ vận hành; cảnh báo gần/đến/quá hạn; yêu cầu kèm hạng mục và ảnh; duyệt, chốt lịch, tiếp nhận, hoàn thành và bàn giao an toàn.
- **Giám sát và sự cố:** hiển thị vị trí gần nhất, nguồn và thời điểm cập nhật; mở Google Maps; tự tải lại trang giám sát mỗi 15 giây khi được bật; báo sự cố và xác nhận xử lý.
- **Chi phí và báo cáo:** ghi khoản chi, đối soát, lọc kỳ, biểu đồ theo loại chi/xe, xuất CSV. Báo cáo tổng hợp khoản đã đối soát; chi phí/km ước tính từ các mốc km trong cùng kỳ.
- **Hồ sơ cá nhân:** xem thông tin, đổi ảnh đại diện và mật khẩu. Yêu cầu bảo dưỡng hỗ trợ tối đa 10 ảnh, 3 MB/ảnh; ảnh đại diện tối đa 10 MiB, định dạng JPG/PNG/WebP.

### Đăng nhập nhiều tài khoản theo tab

Mỗi tab VietFleet có phiên đăng nhập riêng: có thể dùng admin, quản lý và tài xế
đồng thời trong cùng trình duyệt/profile. Tải lại trang giữ tài khoản của tab;
đăng xuất hoặc đổi sang tài khoản khác ở một tab không đổi tài khoản ở tab còn lại.
Tab mới không tự lấy tài khoản đang mở ở tab khác. Đổi mật khẩu vẫn thu hồi các
phiên cũ của cùng tài khoản, giữ phiên đang tự đổi.

Sau khi cập nhật từ bản dùng chung phiên, tải lại các tab và đăng nhập lại.
Docker cần chạy `docker compose up -d --build` để nhận mã mới.

### Đổi mật khẩu

| Người thao tác | Nơi sử dụng | Phạm vi |
| --- | --- | --- |
| Mọi tài khoản đã đăng nhập | **Hồ sơ cá nhân → Đổi mật khẩu** | Tài khoản của mình; phải nhập đúng mật khẩu hiện tại. |
| Admin | **Tài khoản → Đổi mật khẩu** | Mọi tài khoản chưa xóa, gồm tài khoản đang khóa/chờ duyệt. |
| Quản lý đội xe | **Thành viên → Đổi mật khẩu** | Thành viên còn thuộc danh sách của mình; không đổi cho quản trị viên/quản lý khác. |

Mật khẩu mới cần ít nhất 8 ký tự, tối đa 72 byte, khác mật khẩu cũ và khớp phần xác nhận. Khoảng trắng được giữ nguyên. Đổi mật khẩu không tự mở khóa hay duyệt tài khoản. Phiên đăng nhập cũ hết hiệu lực ở lần gọi API tiếp theo; phiên đang tự đổi được giữ lại. Nhật ký không chứa mật khẩu hoặc mật khẩu băm.

### Quy trình bảo dưỡng

**Yêu cầu:** Chờ duyệt → Đã duyệt → Đã đặt lịch → Đang thực hiện → Hoàn tất. Quản lý có thể từ chối ở bước duyệt.

**Lệnh bảo dưỡng:** Đang thực hiện → Chờ bàn giao → Hoàn tất. “Chờ bàn giao” thuộc lệnh; yêu cầu vẫn đang thực hiện đến khi quản lý xác nhận nhận xe an toàn.

Tạo yêu cầu chưa tự chuyển xe sang đang bảo dưỡng. Xe chỉ vào trạng thái bảo dưỡng khi tiếp nhận thực tế; trường hợp mất an toàn được khóa vận hành ngay. Báo hoàn thành chưa đưa xe về sẵn sàng; còn phải kiểm tra sự cố và công việc liên quan. Bàn giao cập nhật mốc của chu kỳ được liên kết với yêu cầu.

## 5. Công nghệ và cấu trúc

| Thành phần | Công nghệ |
| --- | --- |
| Giao diện | HTML5, CSS, JavaScript thuần, ES Modules, Fetch API; biểu đồ SVG |
| Backend | PHP thuần, tổ chức theo MVC, API JSON |
| CSDL | MySQL/MariaDB qua PDO; bộ SQL hiện có dùng cú pháp MariaDB, CTE, hàm cửa sổ, view và trigger |
| Xác thực | PHP Session, CSRF, `password_hash`/`password_verify`, kiểm tra quyền phía server |
| Môi trường | XAMPP hoặc Docker Compose với PHP 8.3/Apache và MariaDB 10.11 |
| Kiểm thử | PHP CLI, Node.js và Chrome headless |

```text
VietFleet/
├── README.md
├── index.php                   # Chuyển tới giao diện
├── start.ps1                   # PHP server tại cổng 8000
├── Dockerfile
├── compose.yaml
├── docker/                     # Cấu hình và hướng dẫn Docker
├── backend/
│   ├── api.php                 # API JSON, phiên đăng nhập và CSRF
│   ├── config/                 # Kết nối CSDL cho môi trường cục bộ
│   ├── core/                   # Database, Validation, Media
│   ├── controllers/            # Tiếp nhận và phân quyền thao tác
│   ├── models/                 # Xác thực, thành viên, xe, vận hành, bảo dưỡng, quản trị
│   ├── database/               # Schema và các bản bổ sung CSDL
│   └── scripts/                # Seed và nâng cấp CSDL cũ
├── fontend/                    # Tên thư mục hiện có trong mã nguồn
│   ├── index.html
│   ├── css/style.css
│   └── js/                     # Trang, biểu mẫu, API, phân quyền và sự kiện
├── database/                   # Bản xuất SQL và dữ liệu địa điểm
├── data/                       # Ảnh mẫu và ảnh tải lên
├── scripts/                    # Thiết lập XAMPP và kiểm thử
└── Document/                   # Tài liệu dự án
```

## 6. CSDL và dữ liệu

### Cấu hình kết nối

XAMPP/PHP server đọc [backend/config/config.php](backend/config/config.php). Các biến môi trường hỗ trợ: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`. Kiểm tra giá trị trong file theo máy của bạn; tên CSDL mặc định là `quan_ly_doi_xe`.

Docker dùng [docker/config.php](docker/config.php), kết nối tới dịch vụ `db` và không đóng gói file cấu hình XAMPP riêng của máy vào image.

### Các file dữ liệu

- [database/quan_ly_doi_xe.sql](database/quan_ly_doi_xe.sql): bản xuất có cấu trúc và dữ liệu demo, Docker dùng khi khởi tạo lần đầu. Bản hiện có 8 xe, 10 hồ sơ tài xế cùng dữ liệu vận hành và tài khoản demo.
- [backend/database/schema.sql](backend/database/schema.sql): cấu trúc CSDL mới; sau khi import, dùng seed để thêm dữ liệu mẫu.
- [backend/scripts/seed.php](backend/scripts/seed.php): thêm dữ liệu demo trên CSDL đã có schema; nếu đã có tài khoản/xe, chuyển sang bổ sung giao diện thay vì xóa dữ liệu để seed lại.
- [backend/scripts/upgrade-ui.php](backend/scripts/upgrade-ui.php): bổ sung các phần còn thiếu cho CSDL cũ; có thể cập nhật dữ liệu mẫu, chỉ chạy khi cần nâng cấp sau khi đã sao lưu.

Bản xuất `database/quan_ly_doi_xe.sql` hiện có lỗi cú pháp ở ba view. Docker xử lý trên bản tạm bằng [docker/init-db.sh](docker/init-db.sh), giữ nguyên SQL nguồn. Với XAMPP mới, dùng schema + seed bên dưới để tránh import trực tiếp bản xuất bị lỗi.

### Khởi tạo CSDL XAMPP trên máy mới

1. Trong phpMyAdmin, tạo CSDL **mới, trống** tên `quan_ly_doi_xe`, charset `utf8mb4`, collation `utf8mb4_unicode_ci`.
2. Import `backend/database/schema.sql` vào CSDL đó.
3. Cập nhật kết nối tại `backend/config/config.php`, sau đó chạy:

   ```powershell
   C:\xampp\php\php.exe backend/scripts/seed.php
   ```

4. Thiết lập liên kết Apache và mở ứng dụng theo cách B ở đầu README.

Không import schema vào CSDL đang có dữ liệu. Khi chuyển dữ liệu đã thao tác từ Docker sang XAMPP hoặc máy khác, cần xuất CSDL và sao lưu ảnh; Git chỉ chứa mã nguồn và bản SQL được lưu trong repository.

Nguồn ảnh: [data/README.md](data/README.md). Thiết lập vị trí demo: [database/monitoring-locations-README.md](database/monitoring-locations-README.md).

## 7. Kiểm thử

Bộ kiểm tra chung: `node scripts/check-all.mjs --static`. Kiểm thử nghiệp vụ,
đo hiệu năng và thử khôi phục trên Docker riêng: `node scripts/ops.mjs verify`.
Chi tiết cùng lệnh sao lưu: [Vận hành và kiểm chứng](docker/README.md#vận-hành-và-kiểm-chứng).

Node.js chỉ cần khi chạy script kiểm thử JavaScript; ứng dụng PHP không cần Node.js để chạy. Kiểm thử giao diện cần Chrome; một số script hỗ trợ `CHROME_PATH` nếu Chrome không nằm ở đường dẫn mặc định.

Ví dụ chạy trên XAMPP:

```powershell
$env:FLEET_URL = 'http://127.0.0.1/vietfleet'

# API và phân quyền cơ bản
node scripts/check-api.mjs

# Đổi mật khẩu: model, HTTP và giao diện
C:\xampp\php\php.exe scripts/check-passwords.php
node scripts/check-passwords.mjs
node scripts/check-ui-passwords.mjs

# Thành viên, quản trị và phân công
C:\xampp\php\php.exe scripts/check-members.php
C:\xampp\php\php.exe scripts/check-system-management.php
C:\xampp\php\php.exe scripts/check-pending-assignments.php
```

Kiểm thử mật khẩu qua HTTP trên Docker:

```powershell
$env:FLEET_URL = 'http://127.0.0.1:8080'
$env:FLEET_TEST_DOCKER = '1'
node scripts/check-passwords.mjs
```

Các script PHP nêu trên dùng giao dịch rollback. Kiểm thử mật khẩu HTTP tạo tài khoản thử riêng, xóa mềm khi dọn để giữ nhật ký; kiểm thử giao diện mật khẩu mô phỏng thao tác ghi. Các bộ test khác có cách tạo/dọn dữ liệu riêng; dùng môi trường thử khi chạy toàn bộ. Ảnh kiểm tra nằm trong `tmp/` hoặc `.qa/` tùy script.

Một kiểm thử cũ trong `scripts/check-admin-boundary.php` còn yêu cầu admin không nhận danh mục `groups`, trong khi model hiện có trả danh mục này để tạo hồ sơ tài xế. Đây là điểm chưa đồng bộ giữa bộ test đó và mã nguồn hiện tại.

## 8. Phạm vi hiện tại

- Vị trí là bản tin gần nhất hoặc địa điểm gán thủ công, có phân biệt nguồn; chưa tích hợp luồng GPS từ thiết bị thật. Google Maps cần Internet. Đây chưa phải theo dõi xe trực tiếp liên tục.
- Cảnh báo bảo dưỡng tính từ dữ liệu hiện có; chưa có dịch vụ gửi email/SMS/thông báo đẩy hoặc tác vụ tự động xóa lịch sử vị trí.
- Quản lý chốt lịch với gara sau khi trao đổi thủ công; chưa có chức năng gara đề xuất/xác nhận lịch riêng hoặc nhật ký tiến độ nhiều lần.
- Báo cáo xuất CSV; chưa có xuất PDF/Excel trực tiếp, đồng bộ kế toán ngoài hay quản lý chứng từ đầy đủ.
- Danh sách thành viên giới hạn theo từng quản lý; chưa cách ly toàn bộ dữ liệu xe, phân công và chi phí theo đơn vị/chi nhánh.
- Chưa có quên mật khẩu qua email, xác thực đa yếu tố hoặc kết quả kiểm thử tải chứng minh quy mô hàng nghìn xe.
