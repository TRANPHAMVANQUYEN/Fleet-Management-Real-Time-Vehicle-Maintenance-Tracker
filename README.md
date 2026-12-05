# VietFleet — Topic 17

## Chạy bằng Docker

Mở Docker Desktop ở chế độ Linux containers, rồi chạy `docker compose up -d --build`
tại thư mục gốc. Mở **http://localhost:8080**. Project Docker tên `vietfleet`,
gồm Apache/PHP và MariaDB; CSDL khởi tạo từ `database/quan_ly_doi_xe.sql`.
Xem [hướng dẫn Docker](docker/README.md) để đổi cổng, quản lý dữ liệu và dừng ứng dụng.

Tài khoản chính hiện tại: **`admin` / `Fleet@123`** chỉ có vai trò quản trị hệ thống (`QUAN_TRI`); **`quanly` / `Fleet@123`** chỉ có vai trò quản lý đội xe (`QUAN_LY`). `quanly` không được vào menu/API quản trị hệ thống. `admin` không được thao tác nghiệp vụ đội xe và không nhận các tập dữ liệu xe, phân công, nhiên liệu, bảo dưỡng hoặc chi phí qua API Tổng quan.

Đã đổi trực tiếp `admin` cũ thành `quanly` để giữ nguyên mã và toàn bộ lịch sử; đổi `sysadmin` thành `admin`. Không tạo tài khoản `admin_cu`. Tài khoản `manager` trùng được xóa mềm để ngừng sử dụng và bảo toàn lịch sử riêng của nó. Các tài khoản hiện có không phải quản trị (kể cả gara và tài xế bị khóa) được đưa vào danh sách `quanly`, giữ nguyên trạng thái; danh sách ban đầu gồm 13 thành viên. Quản lý mới tạo về sau vẫn có danh sách trống.

Migration một lần: `C:\xampp\php\php.exe backend/scripts/upgrade-primary-accounts.php` (đã áp dụng trên máy hiện tại). Chạy lại không đặt lại mật khẩu hay tự thêm lại thành viên đã gỡ. `upgrade-ui.php` cũng gọi migration này và không tạo lại `sysadmin`/`quanly`.

## Sửa và xóa phân công chưa được tài xế nhận

Tại **Phân công**, điều phối viên và quản lý có nút **Sửa**, **Xóa** trên các phân công có trạng thái **Chờ tài xế xác nhận** và chưa có thời điểm nhận chuyến. Phân công đang thực hiện, đã nhận, đã hoàn tất hoặc đã hủy không có hai nút này; API cũng chặn thay đổi trực tiếp.

- **Sửa:** biểu mẫu điền sẵn xe, tài xế, giờ bắt đầu/kết thúc và ca/chuyến. Có thể đổi các thông tin này; khi lưu kiểm tra lại xe/tài xế sẵn sàng, tài khoản tài xế, bằng lái đúng hạng, giấy tờ còn hạn đến cuối chuyến, trùng lịch xe/tài xế và lịch gara. Bỏ qua chính phân công đang sửa khi kiểm tra trùng lịch. Sau khi lưu, chuyến vẫn chờ nhận; nếu đổi tài xế, chuyến chuyển sang tài xế mới.
- **Xóa:** cần xác nhận. Hệ thống chuyển thành **Đã hủy**, lưu lý do, giải phóng khung giờ xe/tài xế và giữ bản ghi trong lịch sử; không xóa nhật ký hoạt động. Chuyến đã hủy không thể nhận hoặc xóa lặp lại.
- **Thao tác đồng thời:** kiểm tra phiên bản nội dung đang hiển thị và khóa dữ liệu trong giao dịch. Nếu tài xế vừa nhận chuyến hoặc người khác vừa sửa, lưu/xóa bị từ chối và yêu cầu dùng **Làm mới**. Giao diện xác nhận nhận chuyến cũng gửi phiên bản đang hiển thị; không nhận thay lịch vừa bị sửa. Khi đổi xe/tài xế, các kiểm tra lịch đọc dữ liệu mới nhất đã được chốt trong CSDL.

Phân công chờ đã hết giờ vẫn có thể được điều phối sửa sang thời gian hợp lệ hoặc xóa. Phân công có nhật ký vận hành gắn vào không được sửa/xóa dù trạng thái cũ bị ghi không nhất quán. Tài xế, kế toán, gara và quản trị viên không có quyền sửa/xóa phân công. Không cần migration CSDL.

Kiểm thử: `C:\xampp\php\php.exe scripts/check-pending-assignments.php` (50 kiểm tra, rollback), `node scripts/check-pending-api.mjs` (HTTP thật), `node scripts/check-pending-races.mjs` (4 tình huống đồng thời bằng hai kết nối CSDL), `node scripts/check-ui-pending-assignments.mjs` (Chrome desktop/mobile). Các thử nghiệm HTTP/đồng thời chỉ tạo xe và phân công QA tạm rồi dọn, giữ nhật ký kiểm toán; kiểm thử giao diện dùng dữ liệu trong bộ nhớ. Ảnh nằm trong `tmp/pending-assignment-review/`. Nếu một lần kiểm tra đồng thời bị ngắt, có thể dọn fixture bằng `C:\xampp\php\php.exe scripts/pending-race-fixture.php cleanup`.

## Tổng quan tài xế và kế toán

**Tài xế** dùng Tổng quan tài xế riêng: số chuyến hôm nay, chuyến chờ xác nhận còn hạn, chuyến sắp tới và yêu cầu do chính mình gửi đang được xử lý. Trang ưu tiên chuyến đang thực hiện, tiếp đến chuyến chờ nhận đã đến giờ và lịch kế tiếp; có lịch hôm nay/sắp tới, cảnh báo xe được giao và danh sách yêu cầu cá nhân. Không có biểu đồ chi phí, tỷ lệ xe sẵn sàng hoặc thao tác điều phối/phê duyệt chung.

Các nút **Ghi km cuối chuyến**, **Ghi nhiên liệu**, **Báo sự cố**, **Gửi yêu cầu bảo dưỡng** chỉ khả dụng khi tài xế có chuyến đã nhận đang trong thời gian thực hiện. Biểu mẫu mở từ Tổng quan chỉ cho chọn xe của các chuyến đó; ghi km tiếp tục lấy công tơ mới nhất và gắn đúng chuyến. Backend vẫn kiểm tra quyền/thời gian khi lưu. Yêu cầu cá nhân được lọc phía server bằng người tạo, không nhầm yêu cầu do quản lý hoặc tài xế khác gửi trên cùng xe. Chưa có phân công hoặc hồ sơ liên kết thì trang có hướng dẫn rõ ràng.

**Kế toán** dùng Tổng quan kế toán riêng, có bộ lọc từ ngày–đến ngày mặc định từ đầu tháng đến hôm nay theo giờ Việt Nam. Bốn ô thống kê là tổng chi phí đã ghi nhận, tổng đã đối soát, tổng chờ đối soát và số khoản chờ đối soát. Danh sách cần đối soát ưu tiên ngày phát sinh lâu nhất; hai biểu đồ theo loại chi và theo xe chỉ cộng khoản đã đối soát; danh sách giao dịch gần đây hiển thị tối đa 10 khoản trong kỳ.

Kế toán có thể thêm chi phí, đối soát ngay tại Tổng quan, mở Chi phí & báo cáo và xuất CSV. Thống kê, danh sách, biểu đồ và CSV dùng cùng kỳ; kỳ lọc được giữ khi đối soát/làm mới và khi mở báo cáo. Chờ đối soát là khoản chưa xác nhận, không phải trạng thái thanh toán. Khoảng ngày thiếu, không hợp lệ hoặc bị đảo ngược có thông báo lỗi và không xuất CSV. Phần quản lý chứng từ/hóa đơn đầy đủ chưa được bổ sung trong thay đổi này.

Quản lý và điều phối dùng Tổng quan đội xe; quản trị viên dùng Tổng quan hệ thống; gara dùng Tổng quan gara. Không cần migration CSDL, không thay đổi mật khẩu hoặc dữ liệu nghiệp vụ mẫu.

Kiểm tra: `C:\xampp\php\php.exe scripts/check-role-dashboards.php` (20 kiểm tra backend, rollback), `node scripts/check-role-dashboard-data.mjs` (phạm vi cá nhân, chuyến qua ngày/hết hạn, biên kỳ và số tiền), `node scripts/check-ui-role-dashboards.mjs` (Chrome). Chrome kiểm tra trang thật theo vai trò và dùng tình huống HTTP trong bộ nhớ cho các thao tác ghi; CSV kiểm thử cũng ở trong bộ nhớ. Ảnh nằm trong `tmp/role-dashboard-review/`.

## Giao diện gara đối tác

Đăng nhập `garage` / `Fleet@123`. Menu của gara chỉ gồm **Tổng quan**, **Công việc bảo dưỡng**, **Hồ sơ cá nhân**. Trang Tổng quan hiển thị tên gara được liên kết và bốn số liệu: lịch hẹn chờ tiếp nhận, công việc đang sửa chữa/bảo dưỡng, xe chờ bàn giao, công việc đã bàn giao trong tháng.

Các danh sách gồm việc khẩn cấp/mất an toàn hoặc quá hạn dự kiến, lịch hẹn chờ tiếp nhận, công việc đang thực hiện, xe chờ bàn giao và lịch sử bàn giao trong tháng. Thống kê tháng dựa trên `lenh_bao_duong.ban_giao_luc` theo múi giờ Việt Nam; báo hoàn thành chưa được tính là đã bàn giao. Nội dung và kết quả sửa chữa có thể mở xem ngay trong bảng.

Gara dùng **Tiếp nhận** và **Báo hoàn thành** ngay tại Tổng quan; sau khi báo hoàn thành, xe chuyển sang chờ quản lý xác nhận bàn giao an toàn. Gara không có nút phê duyệt, đặt lịch, phân công hoặc xác nhận bàn giao. Phạm vi dữ liệu và kiểm tra thao tác vẫn giới hạn theo gara của tài khoản, kể cả khi cùng một xe từng có công việc ở gara khác.

Giao diện gara không hiển thị chi phí đội xe, xe sẵn sàng, biểu đồ điều phối, phân công tài xế hoặc lịch bảo dưỡng định kỳ toàn xe. Trang Công việc bảo dưỡng chỉ hiển thị các yêu cầu đã được giao cho gara. Chưa có công việc thì hiển thị trạng thái trống, không tạo dữ liệu mẫu. Tại thời điểm kiểm tra ngày 25/11/2026, CSDL chưa có lịch hẹn gara đã chốt nên các số liệu gara đang bằng 0.

Không cần migration CSDL cho thay đổi này. Quản lý tiếp tục dùng Tổng quan đội xe và màn hình bảo dưỡng hiện có; quản trị viên chỉ dùng phạm vi quản trị hệ thống. Chức năng gara tự xác nhận lịch hẹn và ghi cập nhật tiến độ nhiều lần chưa được bổ sung trong thay đổi này.

Kiểm tra: `C:\xampp\php\php.exe scripts/check-garage-dashboard.php` (23 tình huống backend, rollback toàn bộ dữ liệu thử), `node scripts/check-garage-workload.mjs` (trạng thái, quá hạn, ranh giới tháng theo giờ Việt Nam), `node scripts/check-ui-garage.mjs` (Chrome, mặc định localhost `/vietfleet`). Chrome kiểm tra dữ liệu thật ở trạng thái trống và dùng phản hồi HTTP trong bộ nhớ cho các tình huống có việc; không ghi công việc thử vào CSDL. Ảnh kiểm tra ở `tmp/garage-review/`.

## Thành viên của quản lý đội xe

Tài khoản có vai trò `QUAN_LY` có mục **Thành viên** riêng trong menu. Danh sách chỉ lấy tài khoản mà chính quản lý đó đã thêm; quản lý chưa thêm ai sẽ thấy **Chưa có thành viên**, không tự gán tài khoản mẫu.

- **Thêm tài khoản có sẵn:** chọn tài khoản đang hoạt động có vai trò điều phối viên, kế toán, tài xế hoặc gara và chưa thuộc quản lý nào. Tài khoản có thêm vai trò quản lý hoặc quản trị không được chọn làm thành viên.
- **Tạo thành viên mới:** nhập thông tin đăng nhập, họ tên, email và chọn một trong ba vai trò trên. Tài khoản được kích hoạt, cấp đúng vai trò và thêm vào danh sách trong cùng một giao dịch. Tạo tài xế đồng thời tạo hồ sơ tài xế, nhóm xe và giấy phép; không tự tạo chi nhánh mới.
- **Gỡ khỏi danh sách:** chỉ gỡ liên kết với quản lý hiện tại, giữ tài khoản, mật khẩu, hồ sơ và lịch sử. Sau khi gỡ, tài khoản có thể được quản lý khác thêm vào.

Mỗi tài khoản thành viên chỉ thuộc một quản lý, được ràng buộc ở CSDL và kiểm tra phía server. Quản lý không xem/gỡ thành viên của người khác qua chức năng này, không tạo tài khoản quản trị/quản lý/gara từ biểu mẫu thành viên. Các thao tác thêm, tạo và gỡ được ghi nhật ký.

Phạm vi thay đổi này là danh sách thành viên theo quản lý. Chưa áp dụng việc cách ly toàn bộ xe, lịch phân công, hồ sơ tài xế và chi phí theo chi nhánh; quyền của các màn hình nghiệp vụ hiện có được giữ nguyên.

Với CSDL có sẵn, chạy `C:\xampp\php\php.exe backend/scripts/upgrade-manager-members.php` một lần. Migration chỉ tạo bảng liên kết còn thiếu, không gán thành viên hoặc sửa dữ liệu cũ; cũng được gọi bởi `upgrade-ui.php`. CSDL mới dùng `schema.sql` đã có bảng này.

Kiểm thử: `C:\xampp\php\php.exe scripts/check-members.php` (rollback), `node scripts/check-members.mjs` (API), `node scripts/check-ui-members.mjs` (Chrome). Hai script Node mặc định dùng `http://127.0.0.1/vietfleet`, tạo tài khoản tạm rồi dọn và giữ nhật ký kiểm toán. Ảnh kiểm tra ở `tmp/members-review/`.

## Quản trị hệ thống

Tài khoản có vai trò `QUAN_TRI` (hiện là `admin`) chỉ có **6 mục menu**: **Tổng quan hệ thống**, **Tài khoản**, **Phân quyền**, **Cấu hình hệ thống**, **Nhật ký hoạt động**, **Hồ sơ cá nhân**.

- **Tổng quan hệ thống:** tổng tài khoản chưa xóa, đang hoạt động, chờ duyệt, đang khóa; danh sách đăng ký chờ duyệt theo ngày cũ trước; tài khoản hoạt động thiếu vai trò/liên kết tài xế/gara; phân bố vai trò; 10 hoạt động mới nhất và cấu hình cập nhật gần đây. Có nút mở đúng biểu mẫu để duyệt, bổ sung liên kết hoặc chỉnh cấu hình. Đếm vai trò theo từng vai trò được cấp, một tài khoản nhiều vai trò được tính ở nhiều cột và không cộng các cột thành tổng tài khoản.
- **Tài khoản:** tìm/lọc tài khoản, tạo mới, duyệt đăng ký, sửa họ tên/email, khóa/mở khóa và xóa mềm cho mọi vai trò. Xóa giữ lịch sử và không thể khôi phục; không tự khóa/xóa tài khoản đang sử dụng.
- **Phân quyền:** xem phạm vi vai trò và cấp/thu hồi một hoặc nhiều vai trò trên tài khoản. Vai trò tài xế cần liên kết một hồ sơ tài xế chưa thuộc tài khoản khác; vai trò gara cần chọn gara hoạt động. Không chuyển hồ sơ tài xế đã liên kết để bảo toàn lịch sử. Không tự thu hồi quyền quản trị hoặc làm mất quản trị viên hoạt động cuối cùng. Quyền mới được kiểm tra lại ở mỗi yêu cầu API, kể cả phiên đã đăng nhập.
- **Cấu hình hệ thống:** chỉnh ngưỡng mất kết nối (10–86400 giây), chính sách lưu vị trí (1–3650 ngày), số lần thử gửi thông báo (1–20 lần); múi giờ chỉ xem. Ngưỡng mất kết nối được dùng khi đọc trạng thái giám sát. Hai chính sách còn lại được lưu để quản trị; hệ thống hiện chưa có tác vụ tự xóa vị trí hoặc dịch vụ gửi thông báo.
- **Nhật ký hoạt động:** lọc theo tài khoản, mã hành động, khoảng ngày; phân trang 50 dòng; xem nội dung trước/sau của thay đổi tài khoản và cấu hình. Không có thao tác sửa/xóa nhật ký trên ứng dụng.
- **Hồ sơ cá nhân:** xem thông tin tài khoản quản trị đang đăng nhập.

Quản trị viên chỉ quản trị tài khoản, quyền truy cập, cấu hình và nhật ký. Menu và API không cho quản trị viên thao tác xe, tài xế, phân công, số km, nhiên liệu, sửa chữa/bảo dưỡng, chi phí hoặc danh sách thành viên của quản lý. Vai trò `QUAN_TRI` không tự cấp quyền điều hành kể cả khi tài khoản còn được gắn thêm vai trò nghiệp vụ. Quyền nghiệp vụ của quản lý/điều phối/tài xế/kế toán/gara được giữ theo vai trò tương ứng.

API Tổng quan của quản trị chỉ trả dữ liệu quản trị và danh mục liên kết tài khoản cần thiết (hồ sơ tài xế/gara), không trả các tập dữ liệu vận hành. Tài khoản đã xóa không cộng vào thống kê, mặc định không xuất hiện trong danh sách tài khoản; chọn trạng thái **Đã xóa tài khoản** để tra cứu riêng. Không đưa số người online, đăng nhập thất bại hoặc tình trạng máy chủ lên Tổng quan khi chưa có dữ liệu theo dõi. Chức năng dùng các bảng CSDL sẵn có, không cần migration mới.

Kiểm tra phần quản trị từ thư mục gốc:

```powershell
C:\xampp\php\php.exe scripts/check-system-management.php
C:\xampp\php\php.exe scripts/check-admin-boundary.php
node scripts/check-admin-overview.mjs
node scripts/check-system-management.mjs
node scripts/check-ui-system-management.mjs
node scripts/check-ui-admin-boundary.mjs
```

Kiểm tra PHP rollback toàn bộ dữ liệu thử. Kiểm tra ranh giới quyền có 94 xác nhận, gồm 25 API nghiệp vụ trả 403 cho quản trị và các tập dữ liệu vận hành không còn được trả về. Kiểm tra API/Chrome quản lý tài khoản dùng tài khoản tạm rồi dọn, giữ nhật ký kiểm toán; bài kiểm tra Chrome lưu lại giá trị cấu hình hiện có. Chrome kiểm tra Tổng quan mới dùng tình huống chờ duyệt/thiếu liên kết ở trong bộ nhớ, không thay dữ liệu thật. Đặt `FLEET_URL` nếu địa chỉ khác mặc định `http://127.0.0.1/vietfleet`. Ảnh ở `tmp/system-admin-review/` và `tmp/admin-boundary-review/`.

Ứng dụng bài tập quản lý đội xe và theo dõi bảo dưỡng, dùng **HTML/CSS/JavaScript thuần + PHP thuần + MySQL/MariaDB của XAMPP**. Frontend đọc và ghi CSDL thật qua API PHP, không còn dùng `localStorage` hay đổi vai trò giả lập.

## Chạy nhanh trên máy hiện tại

1. Mở XAMPP Control Panel, bấm **Start** cho cả **Apache** và **MySQL**.
2. Mở **http://localhost/vietfleet/** — tự chuyển tới giao diện.
3. Đăng nhập bằng một trong các tài khoản thử nghiệm bên dưới.

**Không cần chạy `start.ps1` khi dùng XAMPP Apache.** Máy hiện tại đã có liên kết `C:\xampp\htdocs\vietfleet` tới thư mục dự án này; sửa code trong `CNPM_CK` có hiệu lực ngay, không cần chép sang htdocs.

Nếu chuyển dự án sang máy/thư mục khác, chạy **một lần** `powershell -ExecutionPolicy Bypass -File .\scripts\setup-xampp.ps1` để tạo liên kết. Script không ghi đè thư mục đã tồn tại. File `.htaccess` cấu hình giới hạn ảnh riêng cho dự án; không sửa `php.ini` toàn máy.

`start.ps1` vẫn là cách chạy PHP riêng ở cổng 8000 nếu không dùng Apache. Go Live ở cổng 5500 sẽ gọi API Apache tại `/vietfleet/backend/api.php`; vẫn cần bật Apache và MySQL.

### Danh sách tài khoản & mật khẩu thử nghiệm

Danh sách được đối chiếu với CSDL ngày **25/11/2026**. Đã kiểm tra bằng `password_verify`: toàn bộ 15 tài khoản chưa xóa dưới đây đều có mật khẩu **`Fleet@123`**. Trong đó 14 tài khoản đang hoạt động; `driver1` đang bị khóa nên chưa đăng nhập được dù mật khẩu đúng.

| Tên đăng nhập | Mật khẩu | Họ và tên | Vai trò | Phạm vi thao tác chính | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`admin`** | `Fleet@123` | Quản trị hệ thống | Quản trị viên hệ thống | Chỉ quản trị tài khoản, phân quyền, cấu hình, nhật ký; không điều hành đội xe | Hoạt động |
| **`quanly`** | `Fleet@123` | Quản lý đội xe | Quản lý đội xe | Quản lý thành viên, xe, tài xế, phân công và bảo dưỡng; không có quyền quản trị hệ thống | Hoạt động |
| **`driver1`** | `Fleet@123` | Nguyễn Văn An | **Tài xế** | Xem chuyến phân công của mình, ghi km cuối chuyến, ghi đổ xăng, báo sự cố, tạo yêu cầu bảo dưỡng | **Đang khóa - không đăng nhập được** |
| **`driver2`** | `Fleet@123` | Trần Quốc Bình | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver3`** | `Fleet@123` | Lê Minh Châu | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver4`** | `Fleet@123` | Phạm Tiến Dũng | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver5`** | `Fleet@123` | Hoàng Gia Huy | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver6`** | `Fleet@123` | Võ Quốc Khánh | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver7`** | `Fleet@123` | Nguyễn Hữu Phúc | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver8`** | `Fleet@123` | Trần Đức Long | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver9`** | `Fleet@123` | Đặng Minh Khang | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`driver10`** | `Fleet@123` | Bùi Thanh Sơn | Tài xế | Xem phân công, ghi km/nhiên liệu, báo sự cố và yêu cầu bảo dưỡng trong phạm vi được giao | Hoạt động |
| **`dispatcher`** | `Fleet@123` | Trần Minh Điều | **Điều phối viên** | Tạo phân công xe cho tài xế, kiểm tra trùng lịch/hạn bằng lái, xác nhận hoàn tất chuyến | Hoạt động |
| **`accountant`** | `Fleet@123` | Lê Thu Hà | **Kế toán** | Quản lý sổ chi phí, thực hiện đối soát các khoản chi, xem tổng hợp chi phí/km và xuất báo cáo CSV | Hoạt động |
| **`garage`** | `Fleet@123` | Gara An Phát | **Gara đối tác** | Tiếp nhận xe bảo dưỡng thực tế, ghi nhận kết quả và báo hoàn thành sửa chữa | Hoạt động |

Tài khoản cũ/ngừng sử dụng:

| Tên đăng nhập | Mật khẩu / đăng nhập | Trạng thái |
| --- | --- | --- |
| `manager` | Mật khẩu đã bị vô hiệu hóa; không đăng nhập được | Đã xóa mềm, giữ bản ghi lịch sử |
| `sysadmin` | Dùng `admin` / `Fleet@123` thay thế | Đã đổi tên thành `admin`, không còn tên đăng nhập cũ |
| `admin_cu` | Không có | Không tạo tài khoản này; `admin` cũ đã đổi trực tiếp thành `quanly` và giữ nguyên lịch sử |

Danh sách **Thành viên** của `quanly` có 13 tài khoản: `driver1`–`driver10`, `dispatcher`, `accountant`, `garage`. `admin` và chính `quanly` không nằm trong danh sách này. Việc thêm `driver1` vào danh sách không tự mở khóa tài khoản.

Với PHP built-in server chỉ cần bật MySQL, không cần Apache. Nhấn `Ctrl+C` tại cửa sổ chạy server để dừng. Không mở HTML bằng `file://`.

### Mở giao diện bằng Live Server cổng 5500

Bật **Apache và MySQL** trong XAMPP, sau đó dùng **Go Live** và mở **http://127.0.0.1:5500/fontend/index.html**. Frontend tự gọi API Apache tại **http://127.0.0.1/vietfleet/backend/api.php** (hoặc cùng hostname `localhost`). PHP cho phép CORS kèm cookie chỉ từ `http://127.0.0.1:5500` và `http://localhost:5500`, hỗ trợ đăng nhập và lưu dữ liệu. Không cần server PHP cổng 8000.

Để chạy bằng Apache: đặt dự án vào `C:\xampp\htdocs\CNPM_CK`, bật **Apache + MySQL**, rồi mở `http://localhost/CNPM_CK/fontend/`. Có thể cấu hình VirtualHost trỏ vào thư mục hiện tại thay cho sao chép dự án.

## CSDL và dữ liệu mẫu

Ứng dụng đã kết nối CSDL **`quan_ly_doi_xe`** đang có trên máy. Giữ nguyên cấu trúc bảng, khóa ngoại, trigger và view của CSDL.

Cấu hình tại `backend/config/config.php`:

| Thuộc tính | Mặc định |
| --- | --- |
| Host / port | `127.0.0.1` / `3306` |
| Database | `quan_ly_doi_xe` |
| User / password | `root` / rỗng |
| Múi giờ | `Asia/Ho_Chi_Minh` |

Có thể đặt biến môi trường `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` để ghi đè cấu hình.

CSDL ban đầu chỉ có danh mục vai trò và loại chi phí. Đã thêm bộ dữ liệu mẫu gồm **4 xe, 3 tài xế, giấy tờ, chu kỳ thay dầu, công tơ, nhiên liệu, chi phí, 1 phân công và 1 yêu cầu bảo dưỡng**. Ngày mẫu được tính tại lúc chạy seed.

| Tên đăng nhập | Mật khẩu | Vai trò |
| --- | --- | --- |
| `admin` | `Fleet@123` | Chỉ quản trị viên hệ thống |
| `quanly` | `Fleet@123` | Chỉ quản lý đội xe |
| `driver1` | `Fleet@123` | Tài xế Nguyễn Văn An |
| `dispatcher` | `Fleet@123` | Điều phối viên |
| `accountant` | `Fleet@123` | Kế toán |
| `garage` | `Fleet@123` | Đại diện Gara An Phát |

Tài xế chỉ ghi vận hành cho xe có phân công đang hiệu lực. Sau khi phân công mẫu hết giờ, dùng quản lý tạo phân công mới. Gara chỉ tiếp nhận/hoàn thành yêu cầu thuộc gara mình.

### Cài trên máy khác

1. Tạo database `quan_ly_doi_xe`, charset `utf8mb4`, collation `utf8mb4_unicode_ci` trong phpMyAdmin.
2. Import `backend/database/schema.sql` vào database **mới, trống**. Bản xuất cấu trúc từ XAMPP có cả view và trigger; dùng MariaDB 10.4+ hỗ trợ CTE và hàm cửa sổ.
3. Chỉnh kết nối nếu cần rồi chạy:

   ```powershell
   C:\xampp\php\php.exe backend/scripts/seed.php
   ```

Seed chỉ chạy qua CLI, từ chối chạy nếu đã có xe hoặc tài khoản; không dùng để đặt lại/xóa dữ liệu. Seed bổ sung danh mục vai trò và loại chi phí nếu thiếu.

## Chức năng

| Màn hình | Nội dung |
| --- | --- |
| Đăng nhập / đăng ký | Session, mật khẩu băm, đăng ký chờ quản trị duyệt |
| Tổng quan | Xe, yêu cầu mở, chi phí tháng đã đối soát, cảnh báo, phân công |
| Phương tiện | Tìm/lọc, thêm/sửa, chi tiết, lưu trữ giữ lịch sử, thêm giấy tờ |
| Tài xế | Hồ sơ liên hệ, bằng lái; thêm tài xế và giấy phép |
| Phân công | Tạo chuyến, lịch sử, hoàn tất; kiểm tra trùng lịch, bằng lái, giấy tờ |
| Quãng đường | Ghi km đầu/cuối, cập nhật công tơ và km tích lũy |
| Nhiên liệu | Phiếu nạp, tự tạo chi phí, tiêu hao giữa hai mốc đầy bình |
| Bảo dưỡng | Chu kỳ km/tháng/giờ, cảnh báo, yêu cầu, duyệt, đặt lịch, tiếp nhận, hoàn thành, bàn giao |
| Giám sát & sự cố | Vị trí gần nhất, tải lại mỗi 15 giây và tạm dừng; báo/xử lý sự cố |
| Chi phí & báo cáo | Ghi chi phí, đối soát, chọn kỳ, tổng hợp theo xe, xuất CSV cho Excel |
| Quản trị | Duyệt tài khoản/cấp vai trò, xem 100 thao tác gần nhất |

### Quy tắc chính

- Chuẩn hóa biển số, kiểm tra trùng bằng ràng buộc CSDL. Không xóa lịch sử xe; không lưu trữ xe đang còn phân công hoặc yêu cầu mở.
- Km đầu bằng công tơ hiện tại, km cuối lớn hơn km đầu. Khóa dòng xe và transaction để tránh cập nhật dở dang hoặc ghi đè công tơ.
- Một phiếu nạp tạo đúng một chi phí; mã nguồn duy nhất chống trùng. View nhiên liệu loại trừ số lít tại mốc đầy bình đầu tiên.
- Chặn phân công xe không sẵn sàng; kiểm tra giao nhau lịch xe/tài xế/gara, bằng lái đúng hạng và giấy tờ còn hạn đến cuối chuyến.
- Luồng: **Chờ duyệt → Đã duyệt → Đã đặt lịch → Đang thực hiện → Chờ bàn giao → Hoàn tất**. Chờ bàn giao là trạng thái lệnh; yêu cầu vẫn đang thực hiện cho đến khi bàn giao.
- Quản lý chốt lịch thủ công với gara. Chỉ khi tiếp nhận thực tế mới chuyển xe sang đang bảo dưỡng; yêu cầu mất an toàn khóa xe ngay.
- Hoàn thành sửa chữa chưa đưa xe về sẵn sàng. Cần bàn giao an toàn và không còn sự cố mất an toàn/công việc đang thực hiện khác.
- Yêu cầu từ lịch định kỳ liên kết đúng quy tắc, khi bàn giao cập nhật mốc quy tắc đó. Sửa chữa tạo thủ công không đặt lại tất cả chu kỳ.
- Báo cáo chỉ cộng chi phí đã đối soát trong kỳ. Chi phí/km là **ước tính** từ hai mốc công tơ ghi nhận trong cùng kỳ, không nội suy biên kỳ; thiếu mốc hoặc km bằng 0 thì không tính tỷ lệ.

## MVC và nguyên tắc theo BT Buổi 8

PDF đề xuất Python/PEP 8; dự án dùng **PHP theo yêu cầu**, chuyển các nguyên tắc tổ chức và Clean Code tương ứng sang PHP.

```text
CNPM_CK/
├── index.html                   Chuyển vào fontend/
├── start.ps1                    Chạy PHP server cục bộ
├── README.md
├── backend/
│   ├── api.php                  API JSON, session, CSRF, xử lý lỗi
│   ├── config/config.php        Kết nối và múi giờ
│   ├── core/                    Database, Validation
│   ├── controllers/             AuthController, FleetController
│   ├── models/                  Auth, Fleet, Vehicle, Operation, Maintenance
│   ├── database/schema.sql      Cấu trúc CSDL xuất từ XAMPP
│   └── scripts/seed.php         Dữ liệu mẫu, chỉ chạy CLI
├── fontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── app.js               Khởi động ứng dụng (ES Modules)
│       ├── pages/               Từng trang và biểu mẫu tương ứng
│       │   └── dashboards/     Tổng quan theo vai trò và xử lý số liệu
│       ├── forms/              Điều hướng biểu mẫu, dữ liệu dùng chung
│       ├── utils/              Định dạng, thời gian
│       └── *.js                API, đăng nhập, phân quyền, menu, sự kiện, thành phần chung
└── scripts/
    ├── check-api.mjs
    └── check-ui.mjs
```

- **MVC/SRP:** Model xử lý dữ liệu/nghiệp vụ, Controller nhận thao tác và kiểm tra quyền, View hiển thị/gọi API. Tách xác thực, phương tiện, vận hành, bảo dưỡng, kết nối và validation.
- **Tên:** Biến/hàm tiếng Anh `snake_case`, lớp `PascalCase`, hằng số `UPPER_SNAKE_CASE`, chú thích tiếng Việt.
- **No Magic Numbers:** Chu kỳ/ngưỡng lưu trong CSDL; hằng số mặc định trong `MaintenanceModel`, thời gian tải lại và đánh dấu GPS cũ có tên rõ ràng trong JS.
- **Defensive Copying:** Mảng PHP trả theo giá trị với copy-on-write, không trả tham chiếu mảng nội bộ hoặc tài nguyên PDO. API trả bản sao JSON; muốn lưu phải gửi qua Controller kiểm tra lại.
- Dùng `strict_types`, PDO prepared statements, `password_hash`/`password_verify`, session, CSRF, phân quyền server và transaction. Không gửi mật khẩu băm ra frontend.

Giao diện có **3 màu gốc**: xanh đậm `#142d39`, trắng `#ffffff`, xanh ngọc `#087f72`; nền phụ/viền/chữ phụ được pha từ ba màu này. Font hệ thống và SVG nội bộ; không cần CDN, npm hay framework.

Frontend dùng `import`/`export` và `<script type="module">`. `app.js` chỉ khởi động phiên đăng nhập và đăng ký sự kiện; mã hiển thị/biểu mẫu nằm trong các module theo trang. Xem [sơ đồ file JavaScript và hướng dẫn sửa](fontend/README.md#tổ-chức-javascript). Không cần bước build; mở qua Apache hoặc Live Server như trước.

## Kiểm tra sơ bộ

Đã kiểm tra cú pháp toàn bộ PHP/JS; API xác thực, CSRF, quyền/phạm vi tài xế, chặn km lùi/phiếu trùng/lịch trùng. Đã mở Chrome thử đăng nhập, điều hướng 10 màn hình, tìm xe, mở form; desktop 1440 px và mobile 390 px không tràn ngang, không ghi nhận lỗi JavaScript. Đây là kiểm tra nhanh, chưa bao phủ mọi trường hợp.

Khi server đang chạy và vẫn có dữ liệu/tài khoản mẫu:

```powershell
Get-ChildItem fontend/js -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
Get-ChildItem backend -Recurse -Filter '*.php' | ForEach-Object { php -l $_.FullName }
node scripts/check-api.mjs
node scripts/check-ui.mjs
```

Script cần Node.js 22+; UI dùng Chrome mặc định, hồ sơ thử riêng trong `.qa/`, không dùng hồ sơ cá nhân. Đặt `CHROME_PATH` hoặc `FLEET_URL` nếu khác mặc định. API test chỉ gửi yêu cầu ghi không hợp lệ và kiểm tra không sinh thêm dữ liệu nghiệp vụ. Ảnh kiểm tra lưu trong `.qa/`.

### Demo ngắn

1. Đăng nhập `admin`, xem cảnh báo xe `51C12345` còn 200 km đến kỳ thay dầu.
2. Ghi km cuối chuyến lớn hơn km đầu; xem công tơ tại Phương tiện.
3. Nạp nhiên liệu với mã phiếu mới; kiểm tra khoản chi tự sinh.
4. Tạo yêu cầu từ lịch định kỳ → duyệt → đặt lịch → tiếp nhận → hoàn thành → bàn giao an toàn.
5. Thử phân công trùng hoặc km cuối nhỏ hơn đầu để thấy thông báo chặn.
6. Đăng ký tài khoản mới, dùng `admin` vào Quản trị để duyệt/cấp vai trò.

## Phạm vi bài tập

Ưu tiên nghiệp vụ cốt lõi Topic 17 và logic đơn giản. Chưa triển khai email/SMS, khôi phục mật khẩu qua email, tải ảnh/chứng từ, kho phụ tùng, đồng bộ kế toán ngoài, sao lưu/phục hồi qua giao diện, MFA, bản đồ ngoài hay giao thức nhận GPS thật. Giám sát đọc dữ liệu đã có trong CSDL; xe mẫu chưa có GPS nên hiển thị thiếu dữ liệu rõ ràng. Chưa phân tích thanh lý theo giá trị còn lại hoặc báo cáo chuyên sâu thời gian dừng xe.

Quyền bản đơn giản: nội bộ xem toàn đội, tài xế theo xe được phân công, gara theo lịch gara. Chưa áp dụng quyền chi tiết theo nhóm xe/từng mã quyền. Tài xế thêm qua giao diện chưa tự liên kết tài khoản; cần gắn `tai_xe.ma_tai_khoan` khi muốn cấp cổng tài xế cho hồ sơ đó. Tài khoản mới đăng ký được duyệt vai trò gara cần cấu hình riêng theo gara; giao diện duyệt chỉ cấp vai trò nội bộ.

Tài khoản mẫu phục vụ chạy bài tập cục bộ. Chưa triển khai lên máy chủ công khai.

## Cập nhật giao diện theo tài liệu nhiệm vụ

Nhật ký quãng đường hiển thị công tơ hiện tại và lịch sử theo phạm vi xe được xem: tài xế theo xe đã phân công, quản lý/quản trị xem toàn đội. Form ghi km lấy lại dữ liệu mới nhất khi mở, tự điền và khóa **Km đầu chuyến**, đặt **Chuyến được phân công** bên phải ô km cuối. Tài xế chỉ chọn xe/chuyến đã nhận, đang trong thời gian thực hiện của chính mình; quản lý/quản trị có thể ghi trực tiếp cho mọi xe hoặc gắn chuyến hợp lệ. Bản ghi liên kết qua cột có sẵn `nhat_ky_quang_duong.ma_phan_cong`, hiển thị chuyến trong lịch sử. Lưu thành công cập nhật công tơ và km tích lũy ngay; backend chặn chọn sai xe/chuyến và công tơ đầu đã cũ để tránh ghi đè dữ liệu. Không cần đổi cấu trúc CSDL cho phần này. Kiểm thử giao diện: `node scripts/check-ui-mileage.mjs`, ảnh ở `tmp/mileage-review`; kiểm thử nghiệp vụ nằm trong `scripts/check-assignment-confirmation.php` và được rollback.

Phân công mới có trạng thái **Chờ tài xế xác nhận**. Đúng tài xế được giao bấm **Xác nhận nhận chuyến** tại Tổng quan, Phân công hoặc Hồ sơ cá nhân để chuyển sang **Đã xác nhận**; hệ thống lưu `phan_cong.xac_nhan_luc`. Quản lý/điều phối không được xác nhận thay. Lịch chờ vẫn giữ xe/tài xế để chặn trùng lịch, nhưng chưa cấp quyền ghi km/nhiên liệu và chưa được hoàn tất. Khi nhận chuyến, hệ thống kiểm tra lại tình trạng xe, giấy phép, giấy tờ và lịch trùng. Xe/tài xế cần có tài khoản hoạt động để nhận phân công.

Migration: `C:\xampp\php\php.exe backend/scripts/upgrade-assignment-confirmation.php`, cũng được gọi từ `upgrade-ui.php`. Các phân công còn thời gian nhưng từng tự mang trạng thái đã xác nhận được chuyển về chờ; chuyến đã hoàn tất hoặc đã được xác nhận thật có thời điểm nhận được giữ nguyên. Kiểm thử nghiệp vụ: `C:\xampp\php\php.exe scripts/check-assignment-confirmation.php` (tất cả dữ liệu thử được rollback). Kiểm tra giao diện: `node scripts/check-ui-assignment-confirmation.mjs`, ảnh nằm ở `tmp/assignment-review`.

Menu mặc định thu gọn vào nút ba gạch cạnh logo VietFleet trên thanh đầu trang. Nội dung sử dụng toàn bộ chiều ngang; bấm nút để mở menu, chọn trang hoặc bấm bên ngoài/nhấn Esc để đóng. Menu hỗ trợ điều hướng bằng phím Tab trên máy tính và điện thoại.

Trang đăng nhập/đăng ký dùng ảnh phong cảnh toàn màn hình và form kính mờ ở giữa, có nút hiện/ẩn mật khẩu. Menu dùng nền kính mờ sáng và làm mờ nội dung phía sau. Chữ toàn giao diện màu đen; ba màu thương hiệu được giữ cho nút, viền và điểm nhấn.

Ảnh phong cảnh được dùng xuyên suốt các trang sau đăng nhập. Các ô thống kê, bảng dữ liệu, biểu đồ, thanh công cụ và cửa sổ chi tiết dùng nền kính mờ, viền sáng và bóng đổ đồng bộ với form đăng nhập. Nền ảnh cố định khi cuộn trang; menu giữ độ đục 32%.

Yêu cầu bảo dưỡng hỗ trợ hạng mục **Khác…** và nhập tên vị trí hư hỏng (tối đa 150 ký tự), lưu riêng ở `hang_muc_khac`. Các vị trí khác nhau có thể tạo yêu cầu riêng trên cùng xe; yêu cầu đang mở trùng xe và hạng mục/vị trí vẫn bị chặn. Mỗi yêu cầu có tối đa **10 ảnh JPG/PNG/WebP, 3 MB mỗi ảnh**; hỗ trợ chọn nhiều lần, xem trước, bỏ từng ảnh và xem đủ ảnh sau khi lưu. Giới hạn được kiểm tra ở cả frontend và backend. Ảnh cũ vẫn xem được. Migration: `C:\xampp\php\php.exe backend/scripts/upgrade-maintenance-images.php`, cũng được gọi từ `upgrade-ui.php`.

`start.ps1` cấu hình riêng PHP server dự án với thư mục `tmp`, `post_max_size=48M`, `memory_limit=256M` và ghi lỗi vào log thay vì phản hồi JSON. Chạy lại script sau khi nâng cấp để áp dụng cấu hình tải nhiều ảnh; không cần sửa `php.ini` XAMPP toàn máy.

Trong hồ sơ tài xế, quản lý/quản trị viên có hai nút đỏ cạnh **Đóng**: **Khóa tài khoản** (đổi thành **Mở khóa tài khoản** khi đã khóa) và **Xóa tài khoản**. Các thao tác cần xác nhận và được ghi nhật ký. Khóa/xóa chặn đăng nhập và yêu cầu API từ phiên đang sử dụng; tài xế bị ngừng nhận phân công mới. Xóa là xóa mềm (`tai_khoan.trang_thai = DA_XOA`, `xoa_luc`), vô hiệu mật khẩu và thông tin khôi phục, giữ hồ sơ cùng lịch sử. Tài khoản đã xóa không thể mở khóa. Tài khoản có thêm vai trò khác và tài khoản của chính người thao tác được bảo vệ. Hồ sơ chưa liên kết tài khoản hiển thị nút bị vô hiệu hóa.

Migration cho CSDL hiện có: `C:\xampp\php\php.exe backend/scripts/upgrade-account-actions.php` (đã được gọi trong `upgrade-ui.php`). Kiểm thử chức năng: `node scripts/check-account-actions.mjs`; kiểm thử thao tác trực tiếp bằng Chrome: `node scripts/check-ui-account-actions.mjs`. Hai script dùng tài khoản tạm và tự dọn sau khi kiểm thử, giữ lại nhật ký kiểm toán.

Sử dụng skill `.agents/skills/ui-ux-pro-max`. Ba màu lấy trực tiếp từ ảnh trong Word: xanh dương `#4D96FF`, navy `#022664`, đỏ `#EB0812`. Thêm hồ sơ cá nhân/tài xế, ảnh đại diện, ảnh mẫu xe thật và lưu ảnh bảo dưỡng trên máy chủ.

Với CSDL đã có dữ liệu, chạy `C:\xampp\php\php.exe backend/scripts/upgrade-ui.php` một lần trước khi mở giao diện mới. CSDL mới chạy `seed.php` sẽ tự bổ sung dữ liệu này. Script không xóa dữ liệu cũ.

Tài khoản tài xế dùng thứ tự `driver1`–`driver10`, mật khẩu chung `Fleet@123`; quản lý riêng dùng `quanly`. Sáu tài khoản mẫu cũ đã được đổi tên tại chỗ, giữ nguyên mã tài khoản và lịch sử. Có tổng cộng 10 hồ sơ tài xế đầy đủ ảnh, điện thoại, giấy phép và 8 xe có ảnh, giấy tờ, lịch bảo dưỡng. Xe cùng dòng dùng chung ảnh minh họa đúng dòng xe. Xem [nguồn ảnh và cấu trúc data](data/README.md).

Chạy `C:\xampp\php\php.exe backend/scripts/upgrade-ui.php` để bổ sung bộ dữ liệu này trên CSDL đã có; có thể chạy lại mà không nhân đôi tài khoản/xe. Kiểm tra dữ liệu bằng `C:\xampp\php\php.exe scripts/check-demo-data.php`.

Kiểm định yêu cầu giao diện: chạy `node scripts/check-ui-requirements.mjs` khi PHP và MySQL đang hoạt động. Script kiểm tra 11 màn hình, đăng nhập các tài khoản mẫu, ba màu tham chiếu, ảnh xe/hồ sơ, căn hàng biểu mẫu, tải ảnh bảo dưỡng và giữ ảnh sau reload, đăng xuất/đăng nhập lại, responsive ở 375/768/844/1440 px. Ảnh chụp nằm trong `.qa/review-*.png`. Bản ghi và ảnh do kiểm thử tạo được dọn tự động; nhật ký kiểm toán được giữ nguyên.
