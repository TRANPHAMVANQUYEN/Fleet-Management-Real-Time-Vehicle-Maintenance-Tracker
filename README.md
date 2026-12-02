# VietFleet — Quản lý đội xe và theo dõi bảo dưỡng phương tiện

## Tài khoản demo

Mật khẩu mặc định của bộ tài khoản mẫu là **`Fleet@123`**.

| Tên đăng nhập | Vai trò | Chức năng chính |
| --- | --- | --- |
| `admin` | Quản trị viên hệ thống | Quản lý tài khoản, cấp vai trò, cấu hình và nhật ký hệ thống |
| `quanly` | Quản lý đội xe | Quản lý thành viên, hồ sơ xe và tài xế, phân công, vận hành, bảo dưỡng, chi phí |
| `dispatcher` | Điều phối viên | Xem tình trạng xe, tạo và điều chỉnh phân công, xác nhận hoàn tất chuyến |
| `accountant` | Kế toán | Ghi nhận chi phí, đối soát, xem báo cáo và xuất CSV |
| `garage` | Đại diện gara đối tác | Xem công việc được giao, tiếp nhận xe và báo hoàn thành bảo dưỡng |
| `driver1` | Tài xế — Nguyễn Văn An | Xem chuyến của mình và ghi nhận vận hành trong phạm vi được giao |
| `driver2` | Tài xế — Trần Quốc Bình | Như trên |
| `driver3` | Tài xế — Lê Minh Châu | Như trên |
| `driver4` | Tài xế — Phạm Tiến Dũng | Như trên |
| `driver5` | Tài xế — Hoàng Gia Huy | Như trên |
| `driver6` | Tài xế — Võ Quốc Khánh | Như trên |
| `driver7` | Tài xế — Nguyễn Hữu Phúc | Như trên |
| `driver8` | Tài xế — Trần Đức Long | Như trên |
| `driver9` | Tài xế — Đặng Minh Khang | Như trên |
| `driver10` | Tài xế — Bùi Thanh Sơn | Như trên |

Đây là thông tin của bộ dữ liệu mẫu; mật khẩu, trạng thái và vai trò có thể thay đổi trong quá trình sử dụng. Bộ dữ liệu từng dùng để kiểm tra có `driver1` bị khóa; nếu tài khoản chưa được mở khóa thì không thể đăng nhập. Có thể dùng `driver2` để thử vai trò tài xế khi tài khoản này còn hoạt động.

`admin` chỉ thực hiện chức năng quản trị hệ thống. Dùng `quanly` để thao tác nghiệp vụ đội xe. Các tên tài khoản cũ `sysadmin`, `manager` không thuộc danh sách đăng nhập demo hiện hành.

## Giới thiệu

VietFleet là đồ án **Topic 17 — Fleet Management & Real-Time Vehicle Maintenance Tracker**, hỗ trợ quản lý phương tiện, tài xế, phân công chuyến, ghi nhận vận hành, theo dõi bảo dưỡng và tổng hợp chi phí.

Hệ thống có sáu vai trò: quản trị viên hệ thống, quản lý đội xe, điều phối viên, tài xế, kế toán và đại diện gara đối tác. Giao diện tổng quan và các thao tác hiển thị theo vai trò đăng nhập; backend kiểm tra quyền trước khi xử lý yêu cầu.

## Chức năng hiện có

| Nhóm chức năng | Nội dung |
| --- | --- |
| Tài khoản và hồ sơ cá nhân | Đăng ký chờ duyệt, đăng nhập, đăng xuất, xem hồ sơ, đổi ảnh đại diện JPG/PNG/WebP tối đa 10 MB |
| Quản trị hệ thống | Tạo và duyệt tài khoản, cấp vai trò, khóa/mở khóa/xóa mềm tài khoản, liên kết hồ sơ tài xế hoặc gara, quản lý cấu hình và tra cứu nhật ký |
| Thành viên và hồ sơ | Quản lý liên kết thành viên, tạo thành viên mới, quản lý xe, tra cứu tài xế, giấy phép lái xe và giấy tờ phương tiện |
| Phân công | Kiểm tra sẵn sàng, giấy tờ và trùng lịch; tạo, sửa/hủy phân công chưa nhận; tài xế xác nhận nhận chuyến; quản lý/điều phối xác nhận hoàn tất |
| Vận hành | Ghi mốc công tơ mét, tính quãng đường, ghi nhiên liệu và tạo khoản chi tương ứng, phân tích tiêu hao khi đủ dữ liệu, báo và xử lý sự cố |
| Bảo dưỡng | Thiết lập chu kỳ và ngưỡng nhắc trước; xem cảnh báo; tạo yêu cầu kèm ảnh; phê duyệt, đặt lịch, tiếp nhận, báo hoàn thành và xác nhận bàn giao |
| Giám sát | Xem vị trí gần nhất, mở Google Maps trong popup iframe, tự cập nhật dữ liệu trang giám sát mỗi 15 giây khi bật |
| Chi phí và báo cáo | Ghi nhận và đối soát chi phí, lọc theo kỳ, cập nhật biểu đồ và tổng hợp theo xe/loại chi, xuất báo cáo CSV |

### Quy tắc phân quyền và nghiệp vụ

- Chức năng cấp và thay đổi vai trò thuộc quản trị viên hệ thống. Quản lý có luồng tạo thành viên với các vai trò được backend cho phép; không được truy cập chức năng quản trị hay cấp quyền quản trị hệ thống.
- Khi duyệt hoặc tạo tài khoản tài xế, quản trị viên có thể tạo hồ sơ mới kèm thông tin bằng lái hoặc chọn hồ sơ chưa liên kết. Tài khoản gara cần liên kết đúng gara để truy cập công việc được giao.
- Mỗi thành viên chỉ thuộc một quản lý tại một thời điểm. Gỡ thành viên chỉ gỡ liên kết, không xóa tài khoản.
- Tài xế chỉ nhận chuyến của mình. Ghi quãng đường, nhiên liệu và báo sự cố phải đáp ứng điều kiện phân công có hiệu lực; backend kiểm tra lại khi lưu.
- Chỉ sửa/hủy phân công còn chờ tài xế xác nhận và chưa có dữ liệu vận hành liên quan. Hủy giữ bản ghi lịch sử. Giao dịch, khóa bản ghi và mã phiên bản giúp từ chối thao tác trên phân công vừa bị người khác thay đổi.
- Gara chỉ tiếp nhận và báo hoàn thành các công việc thuộc gara mình. Quản lý phê duyệt, chốt lịch và xác nhận nhận lại xe an toàn. Báo hoàn thành chưa đồng nghĩa đã bàn giao.
- Phiếu nạp nhiên liệu tự sinh khoản chi; không nhập lại cùng khoản dưới dạng chi phí nhiên liệu thủ công. Báo cáo chi phí đã đối soát chỉ tổng hợp các khoản được xác nhận đối soát.

### Vị trí phương tiện và bản đồ

Bấm **Vị trí gần nhất** ở trang **Giám sát & sự cố** để mở Google Maps bằng `iframe`. Popup có nút **×**, nút **Đóng** và liên kết mở bản đồ trong tab mới; rê chuột ra ngoài không làm popup biến mất.

Hệ thống ưu tiên tọa độ trong bản tin thiết bị đã nhận. Khi chưa có bản tin, có thể hiển thị địa điểm được gán trong bảng `vi_tri_xe_thu_cong`. Địa điểm gán là vị trí lưu sẵn, không phải bằng chứng xe đang phát GPS trực tiếp. Xe thiếu cả hai nguồn hiển thị **Chưa có dữ liệu GPS**.

Bộ thiết lập vị trí gồm sáu địa điểm thực tại khu vực Quận 7, TP. Hồ Chí Minh: SC VivoCity, RMIT, Đại học Tôn Đức Thắng, SECC, LOTTE Mart Nam Sài Gòn và Crescent Mall. Hai xe `50H97531`, `51D86420` được để chưa có vị trí. Xem [dữ liệu địa điểm](database/monitoring-locations.json) và [hướng dẫn thiết lập](database/monitoring-locations-README.md).

## Kiến trúc và công nghệ

Ứng dụng dùng kiến trúc **web client–server**, tổ chức thành ba lớp và theo hướng **MVC**: frontend đảm nhiệm View, Controller nhận yêu cầu và kiểm tra quyền, Model xử lý nghiệp vụ và truy cập dữ liệu. Backend là một ứng dụng PHP nguyên khối có phân lớp.

```text
Trình duyệt: HTML/CSS/JavaScript (View)
          ↓ Fetch API, HTTP, JSON
backend/api.php → Controller → Model
                                ↓ PDO
                         MariaDB/MySQL
```

| Thành phần | Công nghệ trong mã nguồn |
| --- | --- |
| Giao diện | HTML5, CSS3, JavaScript thuần và ES Modules; không cần npm hoặc bước build để chạy ứng dụng |
| Backend | PHP thuần, PDO, truy vấn có tham số, giao dịch và khóa dữ liệu |
| Cơ sở dữ liệu | MariaDB trong XAMPP; có khóa ngoại, view, trigger và các ràng buộc dữ liệu |
| Xác thực | PHP Session, cookie và CSRF token cho các yêu cầu thay đổi dữ liệu; mật khẩu được băm |
| Bản đồ | Google Maps nhúng bằng iframe theo tọa độ |
| Môi trường chạy | Apache/PHP và MariaDB trong XAMPP; có thể dùng PHP built-in server |
| Kiểm thử tự động | Các script PHP/Node.js; kiểm thử giao diện dùng Chrome DevTools Protocol |

Môi trường đã dùng cho dự án: **PHP 8.2, MariaDB 10.4, XAMPP trên Windows**. Các script Node.js dùng **Node.js 22 trở lên**. Bản SQL sử dụng cú pháp MariaDB; nếu chuyển sang MySQL cần kiểm tra tương thích view, trigger và ràng buộc. Cần Internet để tải Google Maps và font Google trên giao diện.

## Chạy dự án

Thực hiện các lệnh từ thư mục gốc chứa README này.

### Chạy bằng XAMPP

1. Bật **Apache** và **MySQL** trong XAMPP.
2. Với thư mục làm việc nằm ngoài `htdocs`, chạy một lần để tạo liên kết tới dự án:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-xampp.ps1
   ```

3. Mở **http://localhost/vietfleet/**. Trang gốc chuyển đến `fontend/`.
4. Đăng nhập bằng tài khoản mẫu sau khi cơ sở dữ liệu được chuẩn bị.

`setup-xampp.ps1` dùng đường dẫn mặc định `C:\xampp\htdocs\vietfleet` và trỏ tới thư mục dự án hiện tại. Khi chuyển dự án, cần kiểm tra lại liên kết. Không cần chạy `start.ps1` cùng Apache.

### Dùng PHP built-in server

Bật MySQL rồi chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Mở **http://127.0.0.1:8000/fontend/**. Script dùng PHP tại `C:\xampp\php\php.exe`, lưu tệp tạm/phiên trong `tmp/` và đặt giới hạn nhận dữ liệu ảnh cho tiến trình PHP. Nhấn `Ctrl+C` để dừng.

### Dùng Live Server

Bật Apache và MySQL, bảo đảm đường dẫn `/vietfleet/` đã trỏ đúng dự án, sau đó mở **http://127.0.0.1:5500/fontend/index.html** bằng Go Live. Khi chạy ở cổng 5500, frontend gọi API Apache tại **http://127.0.0.1/vietfleet/backend/api.php**. Dùng `localhost` thì giữ cùng hostname cho frontend và API.

Không mở `index.html` trực tiếp bằng `file://` vì ứng dụng cần ES Modules, API PHP và phiên đăng nhập.

## Cơ sở dữ liệu và cài đặt trên máy khác

Cấu hình kết nối tại [backend/config/config.php](backend/config/config.php):

| Biến môi trường | Giá trị mặc định |
| --- | --- |
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `quan_ly_doi_xe` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | Rỗng |

Múi giờ ứng dụng là `Asia/Ho_Chi_Minh`; kết nối PDO đặt múi giờ phiên SQL là `+07:00`. Có thể chỉnh cấu hình hoặc đặt các biến môi trường trên cho tiến trình chạy PHP.

### Tạo cơ sở dữ liệu mới

1. Trong phpMyAdmin, tạo database **`quan_ly_doi_xe`** với bộ ký tự `utf8mb4`.
2. Import [backend/database/schema.sql](backend/database/schema.sql) vào database mới, trống. File chứa cấu trúc bảng, view và trigger.
3. Tạo dữ liệu mẫu và gán địa điểm:

   ```powershell
   & 'C:\xampp\php\php.exe' backend/scripts/seed.php
   & 'C:\xampp\php\php.exe' scripts/set-monitoring-locations.php
   ```

`seed.php` gọi các bước bổ sung dữ liệu/giao diện; bộ thiết lập hướng đến 8 xe và 10 hồ sơ tài xế. Các lịch có thời hạn được tính lúc tạo dữ liệu, có thể hết hiệu lực khi sử dụng về sau. Tạo phân công mới để thực hiện các thao tác vận hành cần chuyến đang có hiệu lực.

### Dùng cơ sở dữ liệu đã có

Không import đè schema lên dữ liệu đang dùng. Khi cần cập nhật từ bản cũ, các script nâng cấp và bổ sung dữ liệu nằm trong `backend/scripts/`; lệnh tổng hợp là:

```powershell
& 'C:\xampp\php\php.exe' backend/scripts/upgrade-ui.php
& 'C:\xampp\php\php.exe' scripts/set-monitoring-locations.php
```

`upgrade-ui.php` cập nhật cấu trúc liên quan và bổ sung dữ liệu mẫu còn thiếu. Script địa điểm tạo bảng vị trí thủ công nếu thiếu, không ghi đè vị trí gán đã tồn tại và bỏ qua xe có GPS thiết bị.

[database/quan_ly_doi_xe.sql](database/quan_ly_doi_xe.sql) là bản SQL có dữ liệu được lưu trong dự án; không tự đồng bộ khi sửa cơ sở dữ liệu đang chạy. Muốn chuyển đúng dữ liệu hiện tại sang máy khác, xuất lại database từ phpMyAdmin và sao chép cả `data/` để giữ các ảnh được lưu trên máy chủ.

## Cấu trúc thư mục

```text
VietFleet/
├── index.php                     Chuyển đến giao diện
├── .htaccess                     Cấu hình Apache cho dự án
├── start.ps1                     Khởi động PHP ở cổng 8000
├── backend/
│   ├── api.php                   Điểm vào API JSON
│   ├── config/                   Cấu hình kết nối và múi giờ
│   ├── controllers/              Xử lý yêu cầu và kiểm tra quyền
│   ├── models/                   Nghiệp vụ và truy cập dữ liệu
│   ├── core/                     Database, Validation, Media
│   ├── database/                 Schema và SQL nâng cấp
│   └── scripts/                  Seed, nâng cấp và công cụ dữ liệu
├── fontend/                      Tên thư mục giao diện trong dự án
│   ├── index.html
│   ├── css/style.css
│   └── js/                       API, thành phần chung, trang, biểu mẫu
├── data/                         Ảnh hồ sơ, phương tiện và bảo dưỡng
├── database/                     Bản SQL dữ liệu và danh sách địa điểm
├── scripts/                      Công cụ cài đặt và kiểm thử
├── Document/                     Tài liệu đề tài
├── tmp/                          Tệp tạm và phiên khi dùng start.ps1
└── .qa/                          Hồ sơ Chrome và bằng chứng kiểm thử
```

Xem [hướng dẫn tổ chức frontend](fontend/README.md). Các thư mục `tmp/`, `.qa/`, `.agents/` và `AGENTS.md` được loại khỏi Git theo `.gitignore`; `.agents/` là công cụ hỗ trợ AI, không phải thành phần chạy ứng dụng. Giữ `data/` vì đường dẫn ảnh được mã nguồn và cơ sở dữ liệu sử dụng.

## Kiểm thử

Các script có phạm vi khác nhau: kiểm tra dữ liệu, kiểm thử logic bằng dữ liệu trong bộ nhớ, kiểm thử model với giao dịch hoàn tác, gọi API và thao tác giao diện thật. Một số kịch bản giao diện có chặn HTTP để cấp dữ liệu tình huống; kết quả đó cần được phân biệt với kiểm thử tích hợp cơ sở dữ liệu thật.

Kiểm tra cú pháp, không thực thi nghiệp vụ:

```powershell
Get-ChildItem backend -Recurse -Filter '*.php' | ForEach-Object { & 'C:\xampp\php\php.exe' -l $_.FullName }
Get-ChildItem fontend/js -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
```

Ví dụ kiểm thử logic tổng quan không cần server:

```powershell
node scripts/check-admin-overview.mjs
node scripts/check-garage-workload.mjs
node scripts/check-role-dashboard-data.mjs
```

Ví dụ chạy kiểm thử API/giao diện với Apache đang phục vụ tại `/vietfleet/`:

```powershell
$env:FLEET_URL = 'http://127.0.0.1/vietfleet'
node scripts/check-api.mjs
node scripts/check-ui.mjs
```

Kiểm thử PHP trực tiếp dùng cấu hình DB của dự án, ví dụ `scripts/check-system-management.php`, `scripts/check-pending-assignments.php`. Các kịch bản HTTP, đồng thời hoặc tạo fixture có thể ghi dữ liệu và nhật ký: sử dụng database kiểm thử riêng khi chạy chúng. Đọc script tương ứng để biết tài khoản, dữ liệu và địa chỉ mặc định cần có. `FLEET_URL` chỉ đổi địa chỉ HTTP; `DB_NAME` đổi kết nối của tiến trình PHP và phải được đặt cho cả server nếu dùng bản sao dữ liệu.

Các script giao diện cần Chrome; có thể đặt `CHROME_PATH` khi Chrome ở vị trí khác mặc định. Bằng chứng được lưu trong `.qa/` hoặc thư mục con của `tmp/` tùy kịch bản. Tài liệu chiến lược, testcase và kết quả kiểm thử có thể lưu riêng cùng báo cáo đồ án.

## Luồng trình diễn gợi ý

1. Dùng `quanly` xem hồ sơ xe, tài xế và tạo phân công với thời gian, giấy tờ hợp lệ.
2. Dùng đúng tài khoản tài xế được chọn để xác nhận nhận chuyến. Khi chuyến có hiệu lực, ghi km, nhiên liệu hoặc báo sự cố.
3. Dùng `accountant` chọn đúng kỳ có khoản chi, đối soát, xem biểu đồ và xuất CSV.
4. Dùng `quanly` tạo yêu cầu bảo dưỡng → duyệt → chốt lịch gara; dùng `garage` tiếp nhận → báo hoàn thành; quay lại `quanly` xác nhận bàn giao an toàn.
5. Mở Giám sát & sự cố, bấm địa điểm của xe để xem Google Maps; hai xe chưa có vị trí giữ thông báo thiếu GPS.
6. Dùng `admin` duyệt tài khoản đăng ký, cấp vai trò, tạo/liên kết hồ sơ tài xế và kiểm tra nhật ký hệ thống.

## Phạm vi hiện tại

- Giám sát sử dụng dữ liệu lưu trong cơ sở dữ liệu và cơ chế tải lại định kỳ; chưa có dịch vụ nhận GPS từ thiết bị thật hoặc WebSocket.
- Chưa tích hợp email/SMS, khôi phục mật khẩu qua email, đồng bộ phần mềm kế toán ngoài hay quản lý kho phụ tùng.
- Có tải ảnh đại diện và ảnh yêu cầu bảo dưỡng; chưa có quy trình quản lý hóa đơn/chứng từ đầy đủ hoặc tải tệp chứng từ tổng quát. Ảnh yêu cầu bảo dưỡng tối đa 10 ảnh, mỗi ảnh tối đa 3 MB.
- Gara chưa tự xác nhận/đề xuất lại lịch hoặc cập nhật nhật ký tiến độ nhiều bước qua giao diện; quản lý chốt lịch, gara tiếp nhận và báo hoàn thành.
- Phân quyền hiện áp dụng theo vai trò và các phạm vi dữ liệu được triển khai; bảng vai trò/quyền không đồng nghĩa có bộ biên tập quyền tùy ý trên giao diện.
- Một số cấu hình là chính sách lưu sẵn; chưa có tác vụ tự động xóa vị trí theo số ngày hay dịch vụ gửi thông báo theo số lần thử cấu hình.
