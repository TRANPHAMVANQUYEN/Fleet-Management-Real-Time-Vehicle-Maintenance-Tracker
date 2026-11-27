
function garage_timestamp(value) {
  if (!value) return NaN;
  return new Date(String(value).replace(' ','T') + '+07:00').getTime();
}
function dashboard_day(value) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}

export { garage_timestamp, dashboard_day };
