import { e } from './utils/format.js';

// Tạo biểu đồ vành khuyên và chú giải từ các nhóm dữ liệu.
function render_donut_chart(slices, total, center_title, center_sub) {
  const r = 56;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const circles = slices.map(s => {
    const dash = total > 0 ? (s.count / total) * c : 0;
    const circle = `<circle cx="85" cy="85" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="round"/>`;
    offset += dash;
    return circle;
  }).join('');

  const legend = slices.map(s => `
    <div class="legend-item">
      <div class="legend-dot-label">
        <span class="legend-dot" style="background:${s.color}"></span>
        <span>${e(s.label)}</span>
      </div>
      <span class="legend-count">${s.count} xe (${total > 0 ? Math.round(s.count / total * 100) : 0}%)</span>
    </div>
  `).join('');

  return `
    <div class="chart-donut-wrap">
      <div style="position:relative; width:170px; height:170px; flex-shrink:0">
        <svg viewBox="0 0 170 170" width="170" height="170" style="transform:rotate(-90deg); overflow:visible">
          <circle cx="85" cy="85" r="${r}" fill="none" stroke="var(--wash-elevated)" stroke-width="18"/>
          ${circles}
        </svg>
        <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; pointer-events:none">
          <span style="font-size:24px; font-weight:800; color:var(--ink); line-height:1">${e(center_title)}</span>
          <span style="font-size:12px; color:var(--muted); font-weight:600; margin-top:2px">${e(center_sub)}</span>
        </div>
      </div>
      <div class="chart-legend">${legend}</div>
    </div>
  `;
}

// Tạo biểu đồ cột với nhãn, giá trị và tùy chọn cuộn ngang.
function render_bar_chart(items, height = 210, options = {}) {
  const { show_labels = true, scrollable = false } = options;
  if (!items.length) return '<div class="empty">Chưa có dữ liệu để lập biểu đồ.</div>';
  const max_val = Math.max(...items.map(i => i.val), 1);
  const baseline = height - (show_labels ? 42 : 20);
  const w = scrollable ? Math.max(320, items.length * 64 + 60) : 480;
  const padding_x = 30;
  const avail_w = w - padding_x * 2;
  const bar_w = Math.min(48, Math.max(26, Math.floor(avail_w / items.length) - 16));
  const step = avail_w / items.length;

  const bars = items.map((item, idx) => {
    const bar_h = Math.max(8, Math.round((item.val / max_val) * (height - (show_labels ? 75 : 53))));
    const x = padding_x + idx * step + (step - bar_w) / 2;
    const y = baseline - bar_h;
    return `
      <g class="bar-group"${scrollable ? ` tabindex="0" role="img" aria-label="${e(item.label)}: ${e(item.formatted)}"` : ''}>
        <title>${e(item.label)}: ${e(item.formatted)}</title>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bar_w}" height="${bar_h}" rx="5" fill="${item.color || 'var(--primary)'}" opacity="0.95">
          <title>${e(item.label)}: ${e(item.formatted)}</title>
        </rect>
        <text x="${(x + bar_w/2).toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">${e(item.formatted_short || item.formatted)}</text>
        ${show_labels ? `<text x="${(x + bar_w/2).toFixed(1)}" y="${(height - 20).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="650" fill="var(--ink-secondary)">${e(item.label)}</text>` : ''}
      </g>
    `;
  }).join('');

  return `
    <div class="bar-chart-wrap${scrollable ? ' bar-chart-wrap--scrollable' : ''}"${scrollable ? ' tabindex="0" role="region" aria-label="Biểu đồ theo phương tiện, cuộn ngang để xem các xe"' : ''}>
      <svg class="bar-chart-svg"${scrollable ? ` style="width:${w}px;min-width:100%;height:${height}px"` : ''} viewBox="0 0 ${w} ${height}" preserveAspectRatio="xMidYMid meet">
        <line x1="${padding_x}" y1="${baseline}" x2="${w - padding_x}" y2="${baseline}" stroke="var(--line-strong)" stroke-width="1.5"/>
        <line x1="${padding_x}" y1="${Math.round(height/2 - 10)}" x2="${w - padding_x}" y2="${Math.round(height/2 - 10)}" stroke="var(--line)" stroke-dasharray="4 4"/>
        ${bars}
      </svg>
    </div>
  `;
}

export { render_donut_chart, render_bar_chart };
