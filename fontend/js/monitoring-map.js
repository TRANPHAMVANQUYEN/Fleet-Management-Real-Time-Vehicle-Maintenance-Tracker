import { icon } from './components.js';
import { modal } from './dom.js';
import { state } from './state.js';
import { date_time, e } from './utils/format.js';

// Kiểm tra và chuyển tọa độ vị trí xe thành cặp vĩ độ, kinh độ hợp lệ.
function coordinates(row) {
  if ([row.vi_do, row.kinh_do].some(value => value === null || value === undefined || String(value).trim() === '')) return null;
  const lat = Number(row.vi_do), lng = Number(row.kinh_do);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

// Tạo liên kết Google Maps đánh dấu đúng tọa độ của xe.
function map_link(row) {
  const point = coordinates(row);
  return point ? `https://www.google.com/maps/search/?api=1&query=${point[0]},${point[1]}` : '';
}

// Mở popup Google Maps bằng iframe cho xe trong phạm vi người dùng được xem.
function show_vehicle_map(id) {
  // Lookup only in the current user's scoped snapshot.
  const row = state.data?.monitoring.find(vehicle => String(vehicle.ma_xe) === String(id));
  const point = row && coordinates(row);
  if (!point) return;
  const params = new URLSearchParams({ q: point.join(','), z: '16', hl: 'vi', output: 'embed' });
  const iframe_url = `https://maps.google.com/maps?${params}`;
  modal.classList.add('vehicle-map-modal');
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">Vị trí xe ${e(row.bien_so)}</h2><button type="button" class="button icon" data-action="close_modal" aria-label="Đóng bản đồ">${icon('close')}</button></div>
    <div class="vehicle-map-content"><div class="vehicle-map-address">${row.ten_dia_diem ? `<strong>${e(row.ten_dia_diem)}</strong><span>${e(row.dia_chi)}</span>` : ''}<span>${point.join(', ')}</span><small>${row.location_source === 'assigned' ? 'Địa điểm được gán' : 'Bản tin thiết bị'} · ${e(date_time(row.location_updated_at || row.vi_tri_luc))}</small></div>
    <iframe class="vehicle-map-frame" title="Bản đồ vị trí xe ${e(row.bien_so)}" src="${e(iframe_url)}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    <p class="vehicle-map-note">Cần kết nối Internet để tải bản đồ.</p></div>
    <div class="modal-footer"><a class="button" href="${map_link(row)}" target="_blank" rel="noopener noreferrer">Mở bản đồ trong tab mới ↗</a><button type="button" class="button" data-action="close_modal">Đóng</button></div>`;
  modal.addEventListener('close', () => {
    modal.classList.remove('vehicle-map-modal');
    // Stop the embedded document after closing; don't leave an active map behind.
    modal.querySelector('iframe')?.remove();
  }, { once: true });
  modal.showModal();
}

export { coordinates, map_link, show_vehicle_map };
