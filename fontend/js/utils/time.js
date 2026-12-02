
// Chuyển ngày giờ lưu trong hệ thống sang thời gian mili giây theo múi giờ Việt Nam.
function garage_timestamp(value) {
  if (!value) return NaN;
  return new Date(String(value).replace(' ','T') + '+07:00').getTime();
}
// Lấy ngày theo định dạng năm-tháng-ngày tại múi giờ Việt Nam.
function dashboard_day(value) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}

// Kiểm tra hai ngày hợp lệ và ngày bắt đầu không sau ngày kết thúc.
function validate_date_range(from, to) {
  // Kiểm tra chuỗi ngày đúng định dạng và tồn tại trên lịch.
  const valid = value => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value + 'T00:00:00Z'))
    && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  if (!valid(from) || !valid(to) || from > to) throw new Error('Chọn ngày hợp lệ; ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
}

export { garage_timestamp, dashboard_day, validate_date_range };
