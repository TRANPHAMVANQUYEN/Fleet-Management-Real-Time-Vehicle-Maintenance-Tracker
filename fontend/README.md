# VietFleet — Frontend

Giao diện HTML/CSS/JavaScript thuần kết nối backend PHP và MySQL thật.

## Tổ chức JavaScript

Mã sử dụng ES Modules (`import`/`export`), không cần cài npm hoặc chạy build. `index.html` tải `js/app.js` bằng `type="module"`; mở bằng Apache/Live Server, không mở trực tiếp file HTML.

```text
js/
├── app.js                 Khởi động, khôi phục phiên đăng nhập
├── api.js                 Gọi API, CSRF, xử lý lỗi phiên
├── tab-session.js         Mã tab và Web Lock để tách phiên, xử lý tab nhân đôi
├── auth.js                Giao diện đăng nhập/đăng ký
├── permissions.js         Kiểm tra vai trò trên giao diện
├── shell.js               Menu, khung trang, điều hướng, tải dữ liệu
├── events.js              Đăng ký xử lý click/nhập liệu/đổi trang/làm mới
├── state.js               Trạng thái và bộ lọc dùng chung
├── config.js              Nhãn, menu, biểu tượng, hằng số
├── dom.js                 Phần tử app/modal
├── components.js          Bảng, nút, trạng thái, tiêu đề, thông báo
├── dialogs.js             Tạo trường nhập và hộp thoại biểu mẫu
├── charts.js              Biểu đồ SVG dùng chung
├── media.js               Ảnh đại diện, đường dẫn ảnh, xem ảnh bảo dưỡng
├── utils/
│   ├── format.js          Escape HTML, tiền, số, ngày giờ
│   └── time.js            Xử lý thời gian và ngày báo cáo
├── forms/
│   ├── index.js           Chuyển data-action tới biểu mẫu tương ứng
│   └── context.js         Lựa chọn xe/hạng mục/đội xe dùng trong biểu mẫu
└── pages/
    ├── vehicles.js        Phương tiện, giấy tờ, hồ sơ xe
    ├── drivers.js         Tài xế và hồ sơ tài xế
    ├── members.js         Thành viên của quản lý
    ├── assignments.js     Phân công, tạo và sửa phân công
    ├── mileage.js         Nhật ký quãng đường, biểu mẫu ghi km
    ├── fuel.js            Nhiên liệu
    ├── maintenance.js     Bảo dưỡng, ảnh đính kèm, bàn giao
    ├── monitoring.js      Giám sát và sự cố
    ├── expenses.js        Chi phí, báo cáo và xuất CSV
    ├── system.js          Tài khoản, phân quyền, cấu hình, nhật ký quản trị
    ├── profile.js         Hồ sơ cá nhân
    └── dashboards/
        ├── index.js       Chọn tổng quan theo vai trò
        ├── fleet.js       Tổng quan chung hiện có của quản lý/điều phối
        ├── admin.js       Tổng quan quản trị hệ thống
        ├── driver.js      Tổng quan tài xế
        ├── accountant.js  Tổng quan kế toán
        ├── garage.js      Tổng quan gara
        └── *-data.js      Tính toán số liệu từng vai trò, kiểm thử độc lập
```

Sửa giao diện hoặc biểu mẫu của chức năng nào thì mở file tương ứng trong `pages/`. Sửa quyền hiển thị menu ở `shell.js` và kiểm tra vai trò ở `permissions.js`; quyền nghiệp vụ vẫn được backend kiểm tra. Khi thêm biểu mẫu, khai báo action ở `forms/index.js`; dữ liệu trạng thái được chia sẻ bằng import từ `state.js`, không đưa hàm/biến lên `window`.

Các script kiểm tra trình duyệt dùng `scripts/browser-evaluate.mjs` và `scripts/browser-test-context.mjs` để import trạng thái module; ứng dụng không tải hai file này. Các bộ kiểm tra dữ liệu tổng quan import trực tiếp hàm từ `*-data.js`.

Kiểm tra cú pháp tất cả module và dữ liệu tổng quan từ thư mục gốc:

```powershell
Get-ChildItem fontend/js -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
node scripts/check-admin-overview.mjs
node scripts/check-garage-workload.mjs
node scripts/check-role-dashboard-data.mjs
$env:FLEET_URL='http://127.0.0.1/vietfleet'
node scripts/check-ui.mjs
```

`admin` chỉ dùng **Tổng quan hệ thống**, **Tài khoản**, **Phân quyền**, **Cấu hình hệ thống**, **Nhật ký hoạt động**, **Hồ sơ cá nhân**. Tổng quan tập trung vào tài khoản chờ duyệt, thiếu quyền/liên kết hồ sơ, phân bố vai trò, thay đổi cấu hình và nhật ký. Không có menu/dữ liệu/thao tác điều hành đội xe; các API nghiệp vụ trả 403 cho vai trò quản trị. Tài khoản đã xóa được tra cứu bằng bộ lọc riêng và không cộng vào thống kê. Xem [phạm vi quản trị và kiểm thử](../README.md#quản-trị-hệ-thống).

Tài xế và kế toán có Tổng quan riêng. Tài xế ưu tiên chuyến của mình, thao tác ghi vận hành khi chuyến đã nhận còn hiệu lực và yêu cầu do chính mình gửi. Kế toán ưu tiên kỳ báo cáo, khoản cần đối soát, số liệu đã/chưa đối soát và biểu đồ chi phí; CSV và trang báo cáo dùng kỳ đã chọn. Các Tổng quan quản lý/quản trị/điều phối/gara được giữ theo vai trò hiện có. Xem [hướng dẫn và kiểm thử hai Tổng quan](../README.md#tổng-quan-tài-xế-và-kế-toán).

Tài khoản `garage` dùng Tổng quan gara riêng, chỉ có menu **Tổng quan**, **Công việc bảo dưỡng**, **Hồ sơ cá nhân**. Tổng quan tập trung vào chờ tiếp nhận, đang sửa chữa/bảo dưỡng, chờ bàn giao và đã bàn giao trong tháng; có nút Tiếp nhận/Báo hoàn thành theo trạng thái. Chi phí đội xe, điều phối và lịch bảo dưỡng định kỳ không hiển thị cho gara. Đếm bàn giao theo ngày quản lý xác nhận, không đếm từ lúc gara báo sửa xong. Khi chưa có lịch hẹn được chốt, trang hiện thông báo chưa có công việc. Xem [hướng dẫn và kiểm thử gara](../README.md#giao-diện-gara-đối-tác).

Ghi km: tự lấy công tơ hiện tại làm km đầu, không nhập tay; chọn chuyến đã nhận đang thực hiện ở ô **Chuyến được phân công**. Tài xế chỉ ghi theo chuyến của mình, quản lý/quản trị chọn được toàn bộ xe. Sau khi lưu, công tơ mới và lịch sử gắn chuyến được cập nhật ngay.

Phân công mới chờ đúng tài xế được giao bấm **Xác nhận nhận chuyến** ở Tổng quan, Phân công hoặc Hồ sơ cá nhân. Sau đó mới được ghi km/nhiên liệu và hoàn tất chuyến. Quản lý/điều phối không xác nhận thay; lịch đang chờ vẫn chặn trùng xe và tài xế.

Điều phối/quản lý có thể **Sửa**, **Xóa** phân công khi tài xế chưa nhận chuyến. Sửa cho phép đổi xe, tài xế, thời gian và ca/chuyến, kiểm tra lại lịch và giấy tờ khi lưu. Xóa có xác nhận, chuyển chuyến thành **Đã hủy** để giải phóng lịch và giữ lịch sử. Sau khi tài xế nhận, hai thao tác bị khóa cả trên giao diện và API; nếu dữ liệu vừa thay đổi, dùng **Làm mới** rồi kiểm tra lại. Xem [hướng dẫn và kiểm thử](../README.md#sửa-và-xóa-phân-công-chưa-được-tài-xế-nhận).

Tạo yêu cầu bảo dưỡng có lựa chọn **Khác…**, cho nhập tên hạng mục/vị trí hỏng (tối đa 150 ký tự). Mỗi yêu cầu đính kèm tối đa **10 ảnh**, tối đa **3 MB/ảnh**, định dạng JPG/PNG/WebP; có xem trước, xóa từng ảnh và xem toàn bộ ảnh đã lưu. Ảnh minh họa cũng được tính trong giới hạn 10 ảnh.

Khi nâng cấp CSDL hiện có, chạy `C:\xampp\php\php.exe backend/scripts/upgrade-maintenance-images.php` từ thư mục gốc. Khi dùng Apache XAMPP, `.htaccess` tự áp dụng giới hạn nhận dữ liệu để tải nhiều ảnh.

### Khởi động nhanh

1. Mở XAMPP Control Panel, bấm **Start** cho **Apache** và **MySQL**.
2. Mở `http://localhost/vietfleet/`. **Không cần chạy `start.ps1`.**
3. Nếu dùng **Go Live** ở cổng 5500, frontend sẽ gọi API Apache tại `/vietfleet/backend/api.php`; Apache và MySQL vẫn phải chạy.

Máy hiện tại đã có liên kết `C:\xampp\htdocs\vietfleet` tới dự án, không cần chép code sang htdocs. Trên máy khác, chạy một lần `powershell -ExecutionPolicy Bypass -File .\scripts\setup-xampp.ps1` từ thư mục gốc. `start.ps1` chỉ là phương án PHP server riêng ở cổng 8000 khi không dùng Apache.

---

### Danh sách tài khoản & mật khẩu thử nghiệm

Đã đối chiếu với CSDL ngày 25/11/2026: các tài khoản chưa xóa dưới đây đều có mật khẩu `Fleet@123`. `driver1` đang bị khóa; các tài khoản còn lại đang hoạt động. `quanly` chỉ có `QUAN_LY`, `admin` chỉ có `QUAN_TRI`. Xem bảng tài khoản và trạng thái đầy đủ tại [README gốc](../README.md).

| Tên đăng nhập | Mật khẩu | Họ và tên | Vai trò | Quyền hạn kiểm thử | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`admin`** | `Fleet@123` | Quản trị hệ thống | Quản trị viên hệ thống | Chỉ quản trị tài khoản, phân quyền, cấu hình, nhật ký; không điều hành đội xe | Hoạt động |
| **`quanly`** | `Fleet@123` | Quản lý đội xe | Quản lý đội xe | Quản lý thành viên, xe, tài xế, phân công và bảo dưỡng; không có quyền quản trị hệ thống | Hoạt động |
| **`driver1`** | `Fleet@123` | Nguyễn Văn An | Tài xế | Xem chuyến của mình, ghi km, ghi đổ xăng, báo sự cố, tạo yêu cầu bảo dưỡng | **Đang khóa - không đăng nhập được** |
| **`driver2`** | `Fleet@123` | Trần Quốc Bình | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver3`** | `Fleet@123` | Lê Minh Châu | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver4`** | `Fleet@123` | Phạm Tiến Dũng | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver5`** | `Fleet@123` | Hoàng Gia Huy | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver6`** | `Fleet@123` | Võ Quốc Khánh | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver7`** | `Fleet@123` | Nguyễn Hữu Phúc | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver8`** | `Fleet@123` | Trần Đức Long | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver9`** | `Fleet@123` | Đặng Minh Khang | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver10`** | `Fleet@123` | Bùi Thanh Sơn | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`dispatcher`** | `Fleet@123` | Trần Minh Điều | Điều phối viên | Tạo phân công xe cho tài xế, xác nhận hoàn tất chuyến | Hoạt động |
| **`accountant`** | `Fleet@123` | Lê Thu Hà | Kế toán | Quản lý sổ chi phí, đối soát hóa đơn, xuất báo cáo CSV chi phí/km | Hoạt động |
| **`garage`** | `Fleet@123` | Gara An Phát | Gara đối tác | Tiếp nhận xe bảo dưỡng, cập nhật tiến độ, báo hoàn thành lệnh | Hoạt động |
