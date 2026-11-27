# Dữ liệu hình ảnh VietFleet

Các đường dẫn ảnh được lưu trong MySQL, hiển thị bằng file cục bộ, không phụ thuộc mạng khi chạy ứng dụng.

Ảnh nền trang đăng nhập: `backgrounds/mountain-dusk.jpg`, ảnh phong cảnh tải từ [Unsplash](https://images.unsplash.com/photo-1469474968028-56623f02e42e), bản 1920 px lưu cục bộ; ảnh nền trang trí, không chứa giao diện hay chữ.

- `avatars/`: ảnh đại diện mẫu; tên nhân sự trong ứng dụng là dữ liệu giả lập, không phải danh tính người trong ảnh. Nguồn [Random User](https://randomuser.me/), các ảnh portraits men/11–15, men/32, men/46, men/51, men/60 và women/44.
- `vehicles/isuzu-npr.jpg`: ảnh mẫu Isuzu NPR, tác giả Valenz2006, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Isuzu_NPR_(New_generation).jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Bản thu nhỏ 960 px.
- `vehicles/toyota-hilux.jpg`: ảnh mẫu Toyota Hilux, tác giả Ethan Llamas, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Toyota_Hilux_J_4x4_2021.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Bản thu nhỏ 960 px, không chỉnh sửa nội dung. Ảnh minh họa mẫu xe, không đại diện cho biển số thực tế.
- `maintenance/`: các minh họa SVG do dự án tạo, có nhãn “minh họa”; ảnh JPG/PNG/WebP người dùng tải lên được lưu với tên ngẫu nhiên và liên kết đúng yêu cầu bảo dưỡng qua trường `anh`.

Chạy `C:\xampp\php\php.exe backend\scripts\upgrade-ui.php` để thêm các trường ảnh và bổ sung dữ liệu mẫu. Script có thể chạy lại mà không nhân đôi tài khoản/xe. Lần chuẩn hóa đầu tiên đổi tên sáu tài khoản tài xế mẫu cũ và đặt mật khẩu `Fleet@123` theo yêu cầu; những lần chạy sau không đặt lại mật khẩu hoặc kích hoạt lại tài khoản đã khóa/xóa.

Tài khoản tài xế mẫu: `driver1`–`driver10`, cùng mật khẩu khởi tạo `Fleet@123`. Sáu tài khoản cũ đã được đổi tên tại chỗ, giữ nguyên mã tài khoản, hồ sơ và lịch sử. Các tài khoản `admin`, `manager`, `dispatcher`, `accountant`, `garage` giữ nguyên.

Các ảnh bổ sung `driver-phuc.jpg`, `driver-long.jpg`, `driver-khang.jpg`, `driver-son.jpg` lấy từ Random User portraits men/16–19. Cả 10 hồ sơ tài xế đều có avatar, số điện thoại và giấy phép lái xe. Có 8 xe mẫu (Isuzu NPR/Toyota Hilux), mỗi xe có ảnh minh họa đúng dòng xe và giấy tờ; xe cùng dòng dùng chung ảnh mẫu.

Tài khoản `sysadmin` dùng mật khẩu `Fleet@123`, chỉ được gán vai trò `QUAN_TRI`. Ảnh hồ sơ `avatars/sysadmin.jpg` lấy từ Random User portraits men/54. Tài khoản `admin` vẫn giữ cả hai vai trò như trước.
