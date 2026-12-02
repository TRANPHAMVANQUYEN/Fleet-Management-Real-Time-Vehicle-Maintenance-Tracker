# Vị trí phương tiện

Chạy `php scripts/set-monitoring-locations.php` trên máy sử dụng cấu hình DB của dự án.
Script bổ sung bảng `vi_tri_xe_thu_cong` và gán 6 địa điểm công cộng cho đúng biển số trong JSON; không thay dữ liệu vận hành, thiết bị hoặc bản tin GPS. Xe 50H97531 và 51D86420 không được gán vị trí. Chạy lại không ghi đè vị trí đã có.

Nguồn tọa độ: OpenStreetMap (ODbL), tra cứu ngày 02/12/2026, đường dẫn từng đối tượng và nguồn địa chỉ có trong JSON. Tọa độ là điểm đại diện của địa điểm; không chứng minh xe đang ở đó. GPS thiết bị, khi có, được ưu tiên hơn địa điểm gán.

Giao diện mở Google Maps bằng iframe khi bấm vào vị trí gần nhất. Popup có nút × và nút Đóng, không đóng khi rê chuột ra ngoài; có liên kết mở tab mới. Cần Internet để tải bản đồ. Không yêu cầu API key hoặc cài thư viện bản đồ.
