# API nội bộ VietFleet

API hiện tại phục vụ giao diện web, chưa phải giao thức tiếp nhận GPS/MQTT.
Đường dẫn Docker: `http://localhost:8080/backend/api.php?action=<action>`.
XAMPP dùng cùng đường dẫn dưới `/vietfleet/`. Ví dụ dưới đây dùng URL Docker.

## Phiên và CSRF

1. Frontend tạo mã tab 32 ký tự hex, lưu trong `sessionStorage` theo URL API và
   gửi header `X-Fleet-Tab` ở mọi yêu cầu. Gọi `GET ?action=session`, giữ cookie
   và lấy `data.csrf`.
2. Gửi `POST ?action=login` với JSON `username`, `password` và header
   `X-CSRF-Token` bằng token ở bước 1.
3. Giữ cookie HttpOnly `fleetops_tab_<mã tab>` trên các yêu cầu tiếp theo. Khi phản hồi có
   `data.csrf` mới, thay token cũ. Các POST, kể cả đăng nhập/đăng ký/đăng xuất,
   đều phải có CSRF token.
4. Gọi `GET ?action=snapshot` để lấy dữ liệu trong phạm vi tài khoản.
5. Gọi `POST ?action=logout` với JSON `{}` để kết thúc phiên của tab hiện tại.

Mã tab không thay thế PHP Session ID hoặc CSRF token. Web Locks tránh dùng chung
mã khi nhân đôi tab/sao chép sessionStorage. Nếu không có Web Locks, tài liệu mới
nhận mã mới, chỉ reload giữ mã cũ. Khi sessionStorage bị chặn, mã được giữ trong
bộ nhớ trang và người dùng cần đăng nhập lại sau reload.
HTTP client cũ không gửi `X-Fleet-Tab` vẫn dùng `fleetops_session`; header sai định
dạng trả 400, không chuyển ngầm sang phiên cũ. Đổi mật khẩu vô hiệu hóa các phiên
cũ của cùng tài khoản qua password stamp ở lần gọi API tiếp theo.

Không gọi API trực tiếp bằng `file://`. Ứng dụng cùng origin không cần CORS;
backend chỉ cho phép thêm các origin Live Server cục bộ được liệt kê trong mã.
Token và cookie là thông tin phiên, không ghi vào nhật ký hoặc repository.

## Phản hồi

Thành công: `{"ok":true,"data":{...}}`.
Thất bại: `{"ok":false,"message":"..."}`.

| HTTP | Ý nghĩa |
| --- | --- |
| 200 | Yêu cầu thành công; snapshot đã lọc dữ liệu theo phạm vi. |
| 400 | Mã tab trong header không hợp lệ. |
| 401 | Chưa đăng nhập, tài khoản không còn hợp lệ hoặc phiên mật khẩu cũ hết hiệu lực. |
| 403 | Không đủ quyền hoặc CSRF không hợp lệ. |
| 405 | Phương thức không được hỗ trợ. |
| 409 | Xung đột phiên bản/trạng thái phân công ở các nhánh đã triển khai. |
| 422 | Dữ liệu/điều kiện nghiệp vụ không hợp lệ. |
| 500 | Lỗi xử lý bất ngờ; dùng `X-Request-ID` nếu có để đối chiếu log server. |

Snapshot có thể trả 200 nhưng không chứa bản ghi ngoài phạm vi; không phải mọi
yêu cầu đọc ngoài phạm vi đều trả 403. GET chỉ hỗ trợ `session`, `snapshot`.
Không suy ra hợp đồng lỗi chung cho mọi nghiệp vụ chỉ từ tên mã HTTP.

## Nhóm hành động

| Nhóm | Action và quyền chính |
| --- | --- |
| Xác thực | `register`, `login`; `session`; `logout`, `update_avatar`, `change_password` cho tài khoản đã đăng nhập. |
| Quản trị | `save_system_account`, `save_system_setting`, `system_audit`, `approve_account`: QUAN_TRI. |
| Thành viên | `member_candidates`, `add_member`, `create_member`, `remove_member`: QUAN_LY. |
| Mật khẩu | `reset_password`: QUAN_TRI cho mọi tài khoản chưa xóa; QUAN_LY cho thành viên hợp lệ thuộc quyền quản lý. |
| Hồ sơ | `save_vehicle`, `archive_vehicle`, `save_driver`, `save_document`: QUAN_LY. |
| Phân công | `assign`, `update_assignment`, `delete_assignment`, `finish_assignment`: QUAN_LY/DIEU_PHOI; `confirm_assignment`: đúng TAI_XE của chuyến. |
| Vận hành | `log_mileage`, `record_fuel`, `report_incident`: QUAN_LY/TAI_XE theo điều kiện chuyến/xe; `resolve_incident`: QUAN_LY. |
| Bảo dưỡng | `create_request`: QUAN_LY/TAI_XE; `save_rule`: QUAN_LY; `transition`: QUAN_LY/GARA và giới hạn từng bước. |
| Chi phí | `record_expense`, `reconcile`: QUAN_LY/KE_TOAN. |

Backend còn kiểm tra trạng thái, liên kết, dữ liệu và quyền chi tiết. QUAN_TRI
không thực hiện nghiệp vụ điều hành đội xe. Quyền thực tế nằm tại
`controllers/FleetController.php` và các model, không phụ thuộc menu hiển thị.

## Các hợp đồng quan trọng

- `change_password`: `current_password`, `new_password`, `confirm_password`.
  Tài khoản đích lấy từ Session. Mật khẩu mới tối thiểu 8 ký tự, tối đa 72 byte,
  khác mật khẩu cũ; khoảng trắng được giữ nguyên.
- `reset_password`: `account_id`, `new_password`, `confirm_password`.
  Backend kiểm tra phạm vi admin/quản lý; không cần mật khẩu cũ của đích.
- `assign`: `vehicle_id`, `driver_id`, `start`, `end`, `route`.
  `update_assignment` thêm `id`, `revision`; `delete_assignment` dùng `id`,
  `revision`. Lấy revision từ snapshot mới nhất, không tự tính phía client.
- `confirm_assignment`: `id`, `revision` lấy từ phân công hiện tại.
- `log_mileage`: `vehicle_id`, `start_odo`, `end_odo`, `assignment_id` theo vai trò.
  Km đầu phải khớp công tơ mới nhất; tài xế chọn chuyến đã nhận đang hiệu lực.
- `transition`: `id`, `step`. Các bước `approve`, `reject`, `book`, `handover`
  dành cho quản lý; `receive`, `complete` cho quản lý/gara được cấp phạm vi.
  Bước complete cần `result`; handover cần xác nhận `safe`.

Định dạng/trường bổ sung của các form được thể hiện trong `fontend/js/pages/`;
kiểm tra dữ liệu có thẩm quyền tại `core/Validation.php` và `models/`.
Các JSON dùng UTF-8; múi giờ ứng dụng là `Asia/Ho_Chi_Minh`. Một số SQL view dùng
UTC nên cần lưu ý khi kiểm thử biên ngày. API hiện chưa có version prefix.

## Health

`GET /backend/health.php` độc lập với API nghiệp vụ: 200 và `{"ok":true}` khi PHP
đọc được bảng tài khoản; 503 và `{"ok":false}` khi không sẵn sàng. Không cần
Session/CSRF, không trả thông tin tài khoản hoặc cấu hình. Đây là readiness check,
không phải kết quả đo mức sẵn sàng theo tháng.
