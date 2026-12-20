/* Sổ tay TDV OTC – app hỗ trợ trình dược viên kênh nhà thuốc.
   Dữ liệu lưu trên thiết bị (localStorage). Sao lưu/khôi phục bằng file JSON ở mục Cài đặt. */
'use strict';
const $ = s => document.querySelector(s);
const KEY = 'tdv_otc_v1';
const DEF = () => ({v: 1, profile: {name: '', area: '', target: 0, term: 30}, ph: [], visits: [], prods: [], orders: [], notes: [], theme: ''});
let S = DEF();
try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(DEF(), JSON.parse(r)); } catch (e) {}

function save() {
  S.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('⚠ Bộ nhớ đầy, chưa lưu được. Hãy sao lưu và xóa bớt dữ liệu.'); }
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- tiện ích ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayS = () => dstr(new Date());
const addDays = (s, k) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + k); return dstr(d); };
const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const dlabel = s => { const d = new Date(s + 'T00:00:00'); return WD[d.getDay()] + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const dshort = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const money = n => Math.round(+n || 0).toLocaleString('vi-VN') + ' đ';
const moneyS = n => { n = +n || 0; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tỷ' : a >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + ' tr' : Math.round(n).toLocaleString('vi-VN') + ' đ'; };
const numIn = v => { if (typeof v === 'number') return v; const s = String(v ?? '').replace(/[^\d,.-]/g, ''); if (!s) return 0; const t = /\d\.\d{3}(\D|$)/.test(s) || /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); return +t || 0; };
const ym = s => (s || '').slice(0, 7);
const mLabel = m => 'Tháng ' + (+m.slice(5)) + '/' + m.slice(0, 4);
const mAdd = (m, k) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const phone = p => String(p || '').replace(/[^\d+]/g, '');
const phOf = id => S.ph.find(x => x.id === id) || {name: '(đã xóa)', addr: '', id: ''};
function toast(t) { document.querySelectorAll('.toast').forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 3200); }
function moneyInput(el) { el.addEventListener('input', () => { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('vi-VN') : ''; }); }
let pendDel = null;
function confirmTap(key, fn) { if (pendDel !== key) { pendDel = key; toast('Bấm lần nữa để xác nhận xóa'); setTimeout(() => { if (pendDel === key) pendDel = null; }, 4000); return; } pendDel = null; fn(); }

/* ---------- giao diện chung ---------- */
function applyTheme() { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; }
applyTheme();
$('#themeBtn').onclick = () => { const dark = S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; S.theme = dark ? 'light' : 'dark'; applyTheme(); save(); };
$('#today').textContent = 'Hôm nay: ' + dlabel(todayS());
function goTab(t) { document.querySelectorAll('nav button,.panel').forEach(x => x.classList.remove('on')); document.querySelector('nav button[data-t=' + t + ']').classList.add('on'); $('#' + t).classList.add('on'); document.querySelector('nav button.on').scrollIntoView({block: 'nearest', inline: 'center'}); window.scrollTo(0, 0); renderTab(t); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => goTab(b.dataset.t));
const R = {};
function renderTab(t) { (R[t] || (() => {}))(); }
function render() { renderTab(document.querySelector('.panel.on').id); }

function modal(title, html, onMount) {
  closeModal();
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal';
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><h2>${esc(title)}</h2><button class="x" type="button" aria-label="Đóng" onclick="closeModal()">✕</button></div>${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m); document.body.style.overflow = 'hidden';
  if (onMount) onMount(m);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); document.body.style.overflow = ''; }
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ô tìm nhà thuốc có danh sách gợi ý */
function phPicker(wrapSel, hiddenSel, cur) {
  const w = $(wrapSel), hid = $(hiddenSel);
  w.innerHTML = `<input autocomplete="off" placeholder="Gõ tên nhà thuốc, chủ, địa chỉ để tìm"><div class="pl hide"></div>`;
  const inp = w.querySelector('input'), box = w.querySelector('.pl');
  const set = id => { hid.value = id || ''; const p = S.ph.find(x => x.id === id); inp.value = p ? p.name : ''; hid.dispatchEvent(new Event('change')); };
  const list = all => {
    const q = all ? '' : norm(inp.value);
    const L = S.ph.filter(p => !q || norm([p.name, p.owner, p.addr, p.area].join(' ')).includes(q));
    box.innerHTML = L.slice(0, 60).map(p => `<button type="button" class="pitem" data-id="${p.id}">${esc(p.name)} <span class="m">${esc([p.owner, p.area].filter(Boolean).join(' · '))}</span></button>`).join('') || '<div class="m" style="padding:10px">Không tìm thấy. Thêm nhà thuốc ở mục Nhà thuốc.</div>';
    box.classList.remove('hide');
  };
  inp.addEventListener('focus', () => { inp.select(); list(true); });
  inp.addEventListener('input', () => list(false));
  box.addEventListener('click', e => { const b = e.target.closest('.pitem'); if (!b) return; set(b.dataset.id); box.classList.add('hide'); });
  document.addEventListener('click', e => { if (!w.contains(e.target)) { box.classList.add('hide'); const p = S.ph.find(x => x.id === hid.value); inp.value = p ? p.name : ''; } });
  set(cur);
}

/* ---------- LỊCH VIẾNG THĂM ---------- */
const KINDS = ['Viếng thăm định kỳ', 'Giới thiệu sản phẩm', 'Lấy đơn hàng', 'Thu công nợ', 'Trưng bày / CTKM', 'Chăm sóc khách hàng', 'Khác'];
let schedShowPast = false;
R['p-sched'] = function () {
  const t = todayS();
  const todayV = S.visits.filter(v => v.date === t);
  const up = S.visits.filter(v => !v.done && v.date >= t);
  const late = S.visits.filter(v => !v.done && v.date < t);
  const wd = new Date().getDay();
  const routeToday = S.ph.filter(p => String(p.route) === String(wd));
  $('#p-sched').innerHTML = `
  <div class="kpis"><div class="kpi"><b>${todayV.length}</b><span>Lịch hôm nay</span></div><div class="kpi"><b>${todayV.filter(v => v.done).length}/${todayV.length}</b><span>Đã thăm hôm nay</span></div><div class="kpi"><b>${up.length}</b><span>Lịch sắp tới</span></div><div class="kpi"><b>${routeToday.length}</b><span>NT tuyến ${WD[wd]}</span></div></div>
  <div class="grid2"><div class="side">
    <div class="card"><h2>Thêm lịch viếng thăm</h2>
      <form id="fv">
        <input type="date" id="vd" required value="${t}"><input type="time" id="vt">
        <div class="full" id="vpw"></div><input type="hidden" id="vp">
        <select id="vk" class="full">${KINDS.map(k => `<option>${k}</option>`).join('')}</select>
        <input id="vn" class="full" placeholder="Mục tiêu / ghi chú (không bắt buộc)">
        <button class="btn full">Thêm lịch</button>
      </form></div>
    <div class="card"><h2>Lập lịch theo tuyến</h2>
      <p class="m" style="margin-top:0">Tạo lịch cho tất cả nhà thuốc thuộc tuyến của một thứ trong tuần (đặt tuyến ở hồ sơ nhà thuốc).</p>
      <div class="fgrid"><select id="rw">${[1, 2, 3, 4, 5, 6, 0].map(i => `<option value="${i}" ${i === wd ? 'selected' : ''}>Tuyến ${WD[i]} (${S.ph.filter(p => String(p.route) === String(i)).length} NT)</option>`).join('')}</select>
      <input type="date" id="rd" value="${t}"><button class="btn ghost full" type="button" onclick="routePlan()">Tạo lịch theo tuyến</button></div>
    </div>
  </div><div>
    <div class="ctl"><button class="btn sm" type="button" onclick="exportIcs()">📅 Xuất lịch sắp tới (.ics)</button><button class="btn ghost sm" type="button" onclick="copySched()">Sao chép lịch</button>
      <label class="m" style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${schedShowPast ? 'checked' : ''} onchange="schedShowPast=this.checked;render()"> Hiện lịch đã qua</label></div>
    ${late.length ? `<div class="alert warn" onclick="schedShowPast=true;render()"><span>⚠</span><span>${late.length} lịch đã qua nhưng chưa đánh dấu đã thăm</span></div>` : ''}
    <div id="vlist"></div>
  </div></div>`;
  phPicker('#vpw', '#vp');
  $('#fv').onsubmit = e => {
    e.preventDefault();
    if (!$('#vp').value) { toast('Hãy chọn nhà thuốc'); $('#vpw input').focus(); return; }
    S.visits.push({id: uid(), pid: $('#vp').value, date: $('#vd').value, time: $('#vt').value, kind: $('#vk').value, note: $('#vn').value.trim(), done: false, result: ''});
    save(); toast('Đã thêm lịch'); render();
  };
  const V = S.visits.filter(v => schedShowPast || v.date >= t || !v.done).sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
  if (!V.length) { $('#vlist').innerHTML = '<div class="empty">Chưa có lịch. Chọn nhà thuốc và ngày để thêm lịch, hoặc lập lịch theo tuyến.</div>'; return; }
  const g = {}; V.forEach(v => (g[v.date] = g[v.date] || []).push(v));
  $('#vlist').innerHTML = Object.keys(g).map(d => `<div class="day">${dlabel(d)}${d === t ? ' <span class="tag">Hôm nay</span>' : ''}${d < t ? ' <span class="m" style="font-weight:400">(đã qua)</span>' : ''}</div>
    <div class="card">${g[d].map(v => { const p = phOf(v.pid);
      return `<div class="row ${v.done ? 'done' : ''}"><input type="checkbox" ${v.done ? 'checked' : ''} onchange="toggleV('${v.id}')" aria-label="Đã thăm" style="margin-top:3px">
      <div class="main"><div class="t">${v.time ? esc(v.time) + ' · ' : ''}${esc(p.name)}</div>
      <div class="m">${esc([v.kind, v.note].filter(Boolean).join(' · '))}</div>${p.addr ? `<div class="m">📍 ${esc(p.addr)}</div>` : ''}
      ${v.result ? `<div class="m">✍ Kết quả: ${esc(v.result)}</div>` : ''}
      <div class="acts">${p.phone ? `<a class="btn ghost sm" href="tel:${esc(phone(p.phone))}">📞 Gọi</a>` : ''}${p.addr ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(mapUrl(p))}">🗺 Chỉ đường</a>` : ''}
      <button class="btn ghost sm" type="button" onclick="orderForm(null,'${v.pid}')">🛒 Tạo đơn</button><button class="btn ghost sm" type="button" onclick="visitResult('${v.id}')">✍ Kết quả</button>
      <a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(gcal(v, p))}">Google Lịch</a></div></div>
      <button class="del" aria-label="Xóa lịch" onclick="confirmTap('v${v.id}',()=>delV('${v.id}'))">×</button></div>`; }).join('')}</div>`).join('');
};
function toggleV(id) { const v = S.visits.find(x => x.id === id); v.done = !v.done; save(); render(); if (v.done && !v.result) visitResult(id); }
function delV(id) { S.visits = S.visits.filter(v => v.id !== id); save(); render(); }
function visitResult(id) {
  const v = S.visits.find(x => x.id === id); const p = phOf(v.pid);
  modal('Kết quả viếng thăm', `<p class="m" style="margin-top:0">${esc(p.name)} · ${dlabel(v.date)}</p>
    <div class="chips" id="rq">${['Có đơn hàng', 'Hẹn lần sau', 'Đã thu công nợ', 'Đã trưng bày', 'Chủ NT vắng', 'Từ chối'].map(x => `<button type="button" class="chip">${x}</button>`).join('')}</div>
    <textarea id="rt" rows="4" style="margin-top:10px" placeholder="Ghi kết quả, phản hồi của nhà thuốc, đối thủ, tồn kho…">${esc(v.result)}</textarea>
    <div class="ctl"><button class="btn" type="button" id="rs">Lưu kết quả</button><button class="btn ghost" type="button" onclick="closeModal();orderForm(null,'${v.pid}')">🛒 Tạo đơn hàng</button></div>`, m => {
    m.querySelectorAll('#rq .chip').forEach(c => c.onclick = () => { const ta = $('#rt'); ta.value = (ta.value ? ta.value.trim() + '; ' : '') + c.textContent; });
    $('#rs').onclick = () => { v.result = $('#rt').value.trim(); v.done = true; save(); closeModal(); render(); toast('Đã lưu kết quả'); };
  });
}
function routePlan() {
  const w = $('#rw').value, d = $('#rd').value; if (!d) return;
  const L = S.ph.filter(p => String(p.route) === String(w));
  if (!L.length) { toast('Chưa có nhà thuốc nào thuộc tuyến này. Đặt tuyến trong hồ sơ nhà thuốc.'); return; }
  let n = 0; L.forEach(p => { if (!S.visits.some(v => v.pid === p.id && v.date === d)) { S.visits.push({id: uid(), pid: p.id, date: d, time: '', kind: 'Viếng thăm định kỳ', note: '', done: false, result: ''}); n++; } });
  save(); render(); toast('Đã tạo ' + n + ' lịch cho ' + dlabel(d) + (L.length > n ? ' (bỏ qua ' + (L.length - n) + ' NT đã có lịch)' : ''));
}
const mapUrl = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.name, p.addr].filter(Boolean).join(', '));
function vTimes(v) { const t = v.time || '08:00'; const e = new Date(v.date + 'T' + t + ':00'); e.setMinutes(e.getMinutes() + 30); return [v.date + 'T' + t + ':00', dstr(e) + 'T' + pad(e.getHours()) + ':' + pad(e.getMinutes()) + ':00']; }
function gcal(v, p) {
  const [s, e] = vTimes(v); const z = x => x.replace(/[-:]/g, '');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Thăm ' + p.name) + '&dates=' + z(s) + '/' + z(e) + '&details=' + encodeURIComponent([v.kind, v.note].filter(Boolean).join(' · ')) + '&location=' + encodeURIComponent(p.addr || '');
}
function exportIcs() {
  const t = todayS(); const L = S.visits.filter(v => !v.done && v.date >= t);
  if (!L.length) { toast('Chưa có lịch sắp tới'); return; }
  const ie = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); const z = x => x.replace(/[-:]/g, '');
  const n = new Date(), stamp = n.getUTCFullYear() + pad(n.getUTCMonth() + 1) + pad(n.getUTCDate()) + 'T' + pad(n.getUTCHours()) + pad(n.getUTCMinutes()) + '00Z';
  const ev = L.map(v => { const p = phOf(v.pid); const [s, e] = vTimes(v);
    return ['BEGIN:VEVENT', 'UID:otc-' + v.id + '@sotay-tdv-otc', 'DTSTAMP:' + stamp, 'DTSTART:' + z(s), 'DTEND:' + z(e), 'SUMMARY:' + ie('Thăm ' + p.name), 'LOCATION:' + ie(p.addr), 'DESCRIPTION:' + ie([v.kind, v.note, p.phone ? 'ĐT: ' + p.phone : ''].filter(Boolean).join('\n')), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie('Thăm ' + p.name), 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
  download('lich-tham-nha-thuoc-' + t + '.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//So tay TDV OTC//VI', 'CALSCALE:GREGORIAN', 'X-WR-TIMEZONE:Asia/Ho_Chi_Minh'].concat(ev, ['END:VCALENDAR']).join('\r\n'), 'text/calendar');
  toast('Đã tạo file lịch. Mở file để thêm vào Lịch của iPhone hoặc Google Lịch.');
}
function copySched() {
  const t = todayS();
  const L = S.visits.filter(v => !v.done && v.date >= t).sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')))
    .map(v => { const p = phOf(v.pid); return dlabel(v.date) + (v.time ? ', ' + v.time : '') + ' | ' + p.name + (p.addr ? ' | ' + p.addr : '') + ' | ' + v.kind + (v.note ? ' | ' + v.note : ''); });
  if (!L.length) { toast('Chưa có lịch sắp tới'); return; }
  copyText(L.join('\n'));
}
function copyText(txt) {
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('Đã sao chép'), () => fallbackCopy(txt)); else fallbackCopy(txt);
}
function fallbackCopy(txt) { modal('Sao chép nội dung', `<textarea rows="10" readonly>${esc(txt)}</textarea><p class="m">Chọn tất cả và sao chép.</p>`, m => { const ta = m.querySelector('textarea'); ta.focus(); ta.select(); }); }
function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], {type: type || 'application/octet-stream'});
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/* ---------- NHÀ THUỐC ---------- */
let phQ = '', phArea = '', phTier = '';
R['p-ph'] = function () {
  const areas = [...new Set(S.ph.map(p => p.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const L = S.ph.filter(p => (!phQ || norm([p.name, p.code, p.owner, p.addr, p.area, p.phone, p.note].join(' ')).includes(norm(phQ))) && (!phArea || p.area === phArea) && (!phTier || p.tier === phTier))
    .sort((a, b) => (a.area || '').localeCompare(b.area || '', 'vi') || a.name.localeCompare(b.name, 'vi'));
  const m = ym(todayS());
  const sold = new Set(S.orders.filter(o => o.status !== 'cancel' && ym(o.date) === m).map(o => o.pid));
  const bd = upcomingBirthdays(14);
  $('#p-ph').innerHTML = `
  <div class="kpis"><div class="kpi"><b>${S.ph.length}</b><span>Nhà thuốc</span></div><div class="kpi"><b>${sold.size}</b><span>Có đơn tháng này</span></div><div class="kpi"><b>${S.ph.length ? Math.round(sold.size / S.ph.length * 100) : 0}%</b><span>Độ phủ tháng</span></div><div class="kpi"><b>${bd.length}</b><span>Sinh nhật 14 ngày tới</span></div></div>
  ${bd.length ? `<div class="card"><h2>🎂 Sinh nhật sắp tới</h2>${bd.map(b => `<div class="row"><span class="pill ${b.days === 0 ? 'warn' : ''}">${b.days === 0 ? 'Hôm nay' : 'Còn ' + b.days + ' ngày'}</span><div class="main"><div class="t">${esc(b.p.owner || b.p.name)}</div><div class="m">${esc(b.p.name)} · ${dshort(b.p.dob).slice(0, 5)}</div></div>${b.p.phone ? `<a class="btn ghost sm" href="tel:${esc(phone(b.p.phone))}">📞</a>` : ''}</div>`).join('')}</div>` : ''}
  <div class="ctl"><button class="btn" type="button" onclick="phForm()">＋ Thêm nhà thuốc</button><button class="btn ghost" type="button" onclick="importDlg('ph')">⬆ Nhập từ Excel</button></div>
  <div class="ctl"><input id="phq" placeholder="Tìm tên, chủ, địa chỉ, SĐT…" value="${esc(phQ)}">
    <select id="pha"><option value="">Tất cả khu vực</option>${areas.map(a => `<option ${a === phArea ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
    <select id="pht"><option value="">Tất cả hạng</option>${['A', 'B', 'C', 'D'].map(a => `<option ${a === phTier ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
  <div class="card">${L.length ? `<p class="m" style="margin:0 0 4px">${L.length} nhà thuốc</p>` + L.map(p => `<div class="row"><div class="main">
      <div class="t">${p.tier ? `<span class="pill ${p.tier}">${p.tier}</span> ` : ''}${esc(p.name)} ${sold.has(p.id) ? '<span class="pill ok">có đơn tháng này</span>' : ''}</div>
      <div class="m">${esc([p.owner, p.phone].filter(Boolean).join(' · '))}</div>
      ${p.addr ? `<div class="m">📍 ${esc(p.addr)}</div>` : ''}<div class="m">${esc([p.area, p.route !== '' && p.route != null ? 'Tuyến ' + WD[p.route] : ''].filter(Boolean).join(' · '))}</div>
      ${debtOf(p.id) > 0 ? `<div class="m" style="color:var(--bad)">Công nợ: ${money(debtOf(p.id))}</div>` : ''}
      <div class="acts">${p.phone ? `<a class="btn ghost sm" href="tel:${esc(phone(p.phone))}">📞 Gọi</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://zalo.me/${esc(phone(p.phone))}">Zalo</a>` : ''}
      ${p.addr ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(mapUrl(p))}">🗺 Bản đồ</a>` : ''}
      <button class="btn ghost sm" type="button" onclick="phDetail('${p.id}')">Chi tiết</button><button class="btn ghost sm" type="button" onclick="planFor('${p.id}')">Hẹn lịch</button><button class="btn ghost sm" type="button" onclick="orderForm(null,'${p.id}')">🛒 Đơn</button></div></div>
      <button class="del" aria-label="Sửa" style="color:var(--pri);font-size:15px" onclick="phForm('${p.id}')">✎</button></div>`).join('')
    : '<div class="empty">Chưa có nhà thuốc. Bấm "Thêm nhà thuốc" hoặc nhập danh sách từ Excel.</div>'}</div>`;
  $('#phq').oninput = e => { phQ = e.target.value; const pos = e.target.selectionStart; R['p-ph'](); const i = $('#phq'); i.focus(); i.setSelectionRange(pos, pos); };
  $('#pha').onchange = e => { phArea = e.target.value; render(); };
  $('#pht').onchange = e => { phTier = e.target.value; render(); };
};
function upcomingBirthdays(days) {
  const t = new Date(todayS() + 'T00:00:00'); const out = [];
  S.ph.forEach(p => { if (!p.dob || p.dob.length < 10) return; let d = new Date(t.getFullYear(), +p.dob.slice(5, 7) - 1, +p.dob.slice(8, 10)); if (d < t) d.setFullYear(d.getFullYear() + 1); const k = Math.round((d - t) / 864e5); if (k <= days) out.push({p, days: k}); });
  return out.sort((a, b) => a.days - b.days);
}
function phForm(id) {
  const p = id ? S.ph.find(x => x.id === id) : {name: '', owner: '', phone: '', addr: '', area: '', route: '', tier: 'C', dob: '', note: ''};
  const areas = [...new Set(S.ph.map(x => x.area).filter(Boolean))];
  modal(id ? 'Sửa nhà thuốc' : 'Thêm nhà thuốc', `<form id="fp">
    <label class="f full">Tên nhà thuốc *<input id="pn" required value="${esc(p.name)}"></label>
    <label class="f">Mã khách hàng<input id="pcode" value="${esc(p.code || '')}"></label>
    <label class="f">Chủ nhà thuốc / dược sĩ<input id="po" value="${esc(p.owner)}"></label>
    <label class="f">Số điện thoại<input id="pp" type="tel" value="${esc(p.phone)}"></label>
    <label class="f full">Địa chỉ<input id="pa" value="${esc(p.addr)}"></label>
    <label class="f">Khu vực (quận/huyện)<input id="par" list="arl" value="${esc(p.area)}"><datalist id="arl">${areas.map(a => `<option value="${esc(a)}">`).join('')}</datalist></label>
    <label class="f">Tuyến (ngày thăm)<select id="pr"><option value="">Chưa xếp tuyến</option>${[1, 2, 3, 4, 5, 6, 0].map(i => `<option value="${i}" ${String(p.route) === String(i) ? 'selected' : ''}>${WD[i]}</option>`).join('')}</select></label>
    <label class="f">Hạng nhà thuốc<select id="pt">${[['A', 'A – trọng điểm'], ['B', 'B – tiềm năng'], ['C', 'C – thường'], ['D', 'D – nhỏ / mới']].map(([k, l]) => `<option value="${k}" ${p.tier === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f">Ngày sinh chủ NT<input id="pb" type="date" value="${esc(p.dob)}"></label>
    <label class="f full">Ghi chú<textarea id="pnote" rows="2">${esc(p.note)}</textarea></label>
    <button class="btn">Lưu</button>${id ? `<button class="btn ghost red" type="button" onclick="confirmTap('p${id}',()=>delPh('${id}'))">Xóa nhà thuốc</button>` : ''}
  </form>`, () => {
    $('#fp').onsubmit = e => {
      e.preventDefault();
      const o = {name: $('#pn').value.trim(), code: $('#pcode').value.trim(), owner: $('#po').value.trim(), phone: $('#pp').value.trim(), addr: $('#pa').value.trim(), area: $('#par').value.trim(), route: $('#pr').value, tier: $('#pt').value, dob: $('#pb').value, note: $('#pnote').value.trim()};
      if (id) Object.assign(p, o); else S.ph.push(Object.assign({id: uid(), created: todayS()}, o));
      save(); closeModal(); render(); toast('Đã lưu nhà thuốc');
    };
  });
}
function delProdFile() { const n = S.prods.filter(p => p.src === 'excel').length; S.prods = S.prods.filter(p => p.src !== 'excel'); S.prodFile = null; save(); render(); toast('Đã xóa file và ' + n + ' sản phẩm từ file'); }
function delPh(id) { S.ph = S.ph.filter(p => p.id !== id); S.visits = S.visits.filter(v => v.pid !== id); save(); closeModal(); render(); toast('Đã xóa nhà thuốc'); }
function planFor(pid) { goTab('p-sched'); const h = $('#vp'); h.value = pid; $('#vpw input').value = phOf(pid).name; $('#vn').focus(); }
function phDetail(id) {
  const p = phOf(id);
  const O = S.orders.filter(o => o.pid === id && o.status !== 'cancel').sort((a, b) => b.date.localeCompare(a.date));
  const V = S.visits.filter(v => v.pid === id).sort((a, b) => b.date.localeCompare(a.date));
  const total = O.reduce((s, o) => s + orderTotal(o), 0);
  const byM = {}; O.forEach(o => { byM[ym(o.date)] = (byM[ym(o.date)] || 0) + orderTotal(o); });
  const prodM = {}; O.forEach(o => o.lines.forEach(l => { prodM[l.name] = (prodM[l.name] || 0) + lineTotal(l) * (1 - (o.disc || 0) / 100); }));
  modal(p.name, `<p class="m" style="margin-top:0">${esc([p.owner, p.phone, p.addr].filter(Boolean).join(' · '))}</p>
    <div class="kpis"><div class="kpi"><b>${moneyS(total)}</b><span>Tổng doanh số</span></div><div class="kpi"><b>${O.length}</b><span>Đơn hàng</span></div><div class="kpi"><b>${moneyS(debtOf(id))}</b><span>Công nợ</span></div><div class="kpi"><b>${V.filter(v => v.done).length}</b><span>Lượt đã thăm</span></div></div>
    ${Object.keys(byM).length ? `<h3>Doanh số theo tháng</h3>${bars(Object.entries(byM).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6).map(([k, v]) => [mLabel(k), v]), moneyS)}` : ''}
    ${Object.keys(prodM).length ? `<h3>Sản phẩm đã lấy</h3>${bars(Object.entries(prodM).sort((a, b) => b[1] - a[1]), moneyS)}` : ''}
    <h3>Đơn hàng gần đây</h3>${O.slice(0, 8).map(o => `<div class="row"><div class="main"><div class="t">${dshort(o.date)} · ${money(orderTotal(o))}</div><div class="m">${esc(o.lines.map(l => l.name + ' x' + l.qty).join(', '))}</div></div>${statusPill(o)}</div>`).join('') || '<p class="m">Chưa có đơn.</p>'}
    <h3>Lịch sử viếng thăm</h3>${V.slice(0, 8).map(v => `<div class="row"><div class="main"><div class="t">${dshort(v.date)} · ${esc(v.kind)}</div>${v.result ? `<div class="m">${esc(v.result)}</div>` : ''}</div>${v.done ? '<span class="pill ok">Đã thăm</span>' : '<span class="pill">Chưa thăm</span>'}</div>`).join('') || '<p class="m">Chưa có lịch.</p>'}
    ${p.note ? `<h3>Ghi chú</h3><p>${esc(p.note)}</p>` : ''}
    <div class="ctl"><button class="btn" type="button" onclick="closeModal();orderForm(null,'${id}')">🛒 Tạo đơn</button><button class="btn ghost" type="button" onclick="closeModal();phForm('${id}')">✎ Sửa</button></div>`);
}

/* ---------- SẢN PHẨM ---------- */
let prQ = '';
R['p-prod'] = function () {
  const L = S.prods.filter(p => !prQ || norm([p.name, p.code, p.group, p.promo].join(' ')).includes(norm(prQ))).sort((a, b) => (a.group || '').localeCompare(b.group || '', 'vi') || a.name.localeCompare(b.name, 'vi'));
  const promos = S.prods.filter(p => p.promo);
  $('#p-prod').innerHTML = `
  <div class="kpis"><div class="kpi"><b>${S.prods.length}</b><span>Sản phẩm</span></div><div class="kpi"><b>${new Set(S.prods.map(p => p.group).filter(Boolean)).size}</b><span>Nhóm hàng</span></div><div class="kpi"><b>${promos.length}</b><span>Đang có CTKM</span></div></div>
  <div class="ctl"><button class="btn" type="button" onclick="prodForm()">＋ Thêm sản phẩm</button><button class="btn ghost" type="button" onclick="importDlg('prod')">⬆ Nhập danh mục từ Excel</button></div>
  ${S.prodFile || S.prods.length ? `<div class="card"><h2>File danh mục</h2>${S.prodFile ? `<p style="margin:0"><b>${esc(S.prodFile.name)}</b></p><p class="m" style="margin:2px 0 0">Tải lên ${new Date(S.prodFile.at).toLocaleString('vi-VN')} · ${S.prods.filter(p => p.src === 'excel').length} sản phẩm từ file</p>` : '<p class="m" style="margin:0">Chưa có file Excel danh mục.</p>'}
    <div class="ctl">${S.prodFile ? `<button class="btn ghost red" type="button" onclick="confirmTap('pfx',delProdFile)">🗑 Xóa file đã tải</button>` : ''}${S.prods.length ? `<button class="btn ghost red" type="button" onclick="confirmTap('pall',()=>{S.prods=[];S.prodFile=null;save();render();toast('Đã xóa toàn bộ sản phẩm')})">Xóa tất cả sản phẩm</button>` : ''}</div>
    <p class="m" style="margin:0">Xóa file sẽ gỡ các sản phẩm nhập từ file đó (sản phẩm thêm tay vẫn giữ). Sau đó bấm "Nhập danh mục từ Excel" để tải file mới. Đơn hàng cũ không bị ảnh hưởng.</p></div>` : ''}
  <div class="ctl"><input id="prq" placeholder="Tìm tên, mã, nhóm, CTKM…" value="${esc(prQ)}"></div>
  <div class="card">${L.length ? L.map(p => `<div class="row"><div class="main"><div class="t">${esc(p.name)}</div>
    <div class="m">${esc([p.code, p.unit, p.group].filter(Boolean).join(' · '))}</div>
    <div class="t" style="color:var(--pri)">${p.price ? money(p.price) + (p.unit ? ' / ' + esc(p.unit) : '') : '<span class="m">Chưa có giá</span>'}</div>
    ${p.promo ? `<div class="m">🎁 ${esc(p.promo)}</div>` : ''}</div>
    <button class="del" aria-label="Sửa" style="color:var(--pri);font-size:15px" onclick="prodForm('${p.id}')">✎</button></div>`).join('')
    : '<div class="empty">Chưa có sản phẩm. Thêm thủ công hoặc nhập danh mục từ file Excel (tên, mã, quy cách, giá, nhóm, CTKM).</div>'}</div>`;
  $('#prq').oninput = e => { prQ = e.target.value; const pos = e.target.selectionStart; R['p-prod'](); const i = $('#prq'); i.focus(); i.setSelectionRange(pos, pos); };
};
function prodForm(id) {
  const p = id ? S.prods.find(x => x.id === id) : {name: '', code: '', unit: '', price: 0, group: '', promo: ''};
  const groups = [...new Set(S.prods.map(x => x.group).filter(Boolean))];
  modal(id ? 'Sửa sản phẩm' : 'Thêm sản phẩm', `<form id="fpr">
    <label class="f full">Tên sản phẩm *<input id="xn" required value="${esc(p.name)}"></label>
    <label class="f">Mã SP<input id="xc" value="${esc(p.code)}"></label>
    <label class="f">Đơn vị / quy cách<input id="xu" value="${esc(p.unit)}" placeholder="Hộp 10 vỉ x 10 viên"></label>
    <label class="f">Giá bán (VNĐ)<input id="xp" inputmode="numeric" value="${p.price ? Number(p.price).toLocaleString('vi-VN') : ''}"></label>
    <label class="f">Nhóm hàng<input id="xg" list="grl" value="${esc(p.group)}"><datalist id="grl">${groups.map(a => `<option value="${esc(a)}">`).join('')}</datalist></label>
    <label class="f full">Chương trình khuyến mãi<textarea id="xm" rows="2" placeholder="VD: Mua 10 tặng 1, CK 5% đơn từ 5 triệu">${esc(p.promo)}</textarea></label>
    <button class="btn">Lưu</button>${id ? `<button class="btn ghost red" type="button" onclick="confirmTap('x${id}',()=>{S.prods=S.prods.filter(x=>x.id!=='${id}');save();closeModal();render()})">Xóa</button>` : ''}
  </form>`, () => {
    moneyInput($('#xp'));
    $('#fpr').onsubmit = e => {
      e.preventDefault();
      const o = {name: $('#xn').value.trim(), code: $('#xc').value.trim(), unit: $('#xu').value.trim(), price: numIn($('#xp').value), group: $('#xg').value.trim(), promo: $('#xm').value.trim()};
      if (id) Object.assign(p, o); else S.prods.push(Object.assign({id: uid()}, o));
      save(); closeModal(); render(); toast('Đã lưu sản phẩm');
    };
  });
}

/* ---------- ĐƠN HÀNG ---------- */
const lineTotal = l => (+l.qty || 0) * (+l.price || 0) * (1 - (+l.disc || 0) / 100);
const orderTotal = o => o.lines.reduce((s, l) => s + lineTotal(l), 0) * (1 - (+o.disc || 0) / 100);
const orderDebt = o => o.status === 'cancel' ? 0 : Math.max(0, orderTotal(o) - (+o.paid || 0));
const debtOf = pid => S.orders.filter(o => o.pid === pid).reduce((s, o) => s + orderDebt(o), 0);
const ST = {new: ['Mới', 'warn'], sent: ['Đã gửi NPP', 'warn'], delivered: ['Đã giao', 'ok'], cancel: ['Đã hủy', 'bad']};
function statusPill(o) { const s = ST[o.status] || ST.new; const pay = o.status === 'cancel' ? '' : orderDebt(o) <= 0 ? ' <span class="pill ok">Đã thanh toán</span>' : (o.paid > 0 ? ' <span class="pill warn">TT một phần</span>' : ''); return `<span class="pill ${s[1]}">${s[0]}</span>${pay}`; }
let ordM = '', ordQ = '';
R['p-ord'] = function () {
  if (!ordM) ordM = ym(todayS());
  const months = [...new Set([ym(todayS()), ...S.orders.map(o => ym(o.date))])].sort().reverse();
  const O = S.orders.filter(o => (ordM === 'all' || ym(o.date) === ordM) && (!ordQ || norm(phOf(o.pid).name + ' ' + o.lines.map(l => l.name).join(' ')).includes(norm(ordQ)))).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const valid = O.filter(o => o.status !== 'cancel');
  const tot = valid.reduce((s, o) => s + orderTotal(o), 0);
  $('#p-ord').innerHTML = `
  <div class="kpis"><div class="kpi"><b>${moneyS(tot)}</b><span>Doanh số ${ordM === 'all' ? 'tất cả' : mLabel(ordM).toLowerCase()}</span></div><div class="kpi"><b>${valid.length}</b><span>Đơn hàng</span></div><div class="kpi"><b>${new Set(valid.map(o => o.pid)).size}</b><span>Nhà thuốc mua</span></div><div class="kpi"><b>${valid.length ? moneyS(tot / valid.length) : '0'}</b><span>Giá trị TB/đơn</span></div></div>
  <div class="ctl"><button class="btn" type="button" onclick="orderForm()">＋ Tạo đơn hàng</button><button class="btn ghost" type="button" onclick="exportOrders()">⬇ Xuất Excel</button></div>
  <div class="ctl"><select id="om"><option value="all" ${ordM === 'all' ? 'selected' : ''}>Tất cả tháng</option>${months.map(m => `<option value="${m}" ${m === ordM ? 'selected' : ''}>${mLabel(m)}</option>`).join('')}</select><input id="oq" placeholder="Tìm nhà thuốc, sản phẩm…" value="${esc(ordQ)}"></div>
  <div class="card">${O.length ? O.map(o => { const p = phOf(o.pid); return `<div class="row"><div class="main">
    <div class="t">${esc(p.name)}</div><div class="m">${dshort(o.date)} · ${o.lines.length} mặt hàng${o.note ? ' · ' + esc(o.note) : ''}</div>
    <div class="m">${esc(o.lines.map(l => l.name + ' x' + l.qty).join(', '))}</div>
    <div style="margin-top:4px"><b>${money(orderTotal(o))}</b> ${statusPill(o)}</div>
    <div class="acts"><button class="btn ghost sm" type="button" onclick="orderForm('${o.id}')">✎ Sửa</button><button class="btn ghost sm" type="button" onclick="shareOrder('${o.id}')">📤 Gửi đơn</button>
    ${o.status !== 'cancel' && orderDebt(o) > 0 ? `<button class="btn ghost sm" type="button" onclick="payForm('${o.id}')">💵 Thu tiền</button>` : ''}</div></div></div>`; }).join('')
    : '<div class="empty">Chưa có đơn hàng trong kỳ này.</div>'}</div>`;
  $('#om').onchange = e => { ordM = e.target.value; render(); };
  $('#oq').oninput = e => { ordQ = e.target.value; const pos = e.target.selectionStart; R['p-ord'](); const i = $('#oq'); i.focus(); i.setSelectionRange(pos, pos); };
};
function orderForm(id, pid) {
  if (!S.ph.length) { toast('Hãy thêm nhà thuốc trước'); goTab('p-ph'); return; }
  const o = id ? JSON.parse(JSON.stringify(S.orders.find(x => x.id === id))) : {pid: pid || '', date: todayS(), lines: [], disc: 0, status: 'new', paid: 0, due: addDays(todayS(), +S.profile.term || 30), note: ''};
  modal(id ? 'Sửa đơn hàng' : 'Tạo đơn hàng', `
    <div class="fgrid"><div class="full" id="opw"></div><input type="hidden" id="op">
    <label class="f">Ngày đặt<input type="date" id="od" value="${o.date}"></label>
    <label class="f">Hạn thanh toán<input type="date" id="odue" value="${o.due || ''}"></label></div>
    <h3>Sản phẩm</h3>
    <div style="position:relative"><input id="osq" autocomplete="off" placeholder="Gõ tên sản phẩm để thêm vào đơn"><div class="pl hide" id="osl"></div></div>
    <div class="oline m" style="margin-top:10px"><span>Tên</span><span>SL</span><span>Đơn giá</span><span></span></div>
    <div id="olines"></div>
    <div class="fgrid" style="margin-top:8px"><label class="f">Chiết khấu đơn (%)<input id="odc" inputmode="decimal" value="${o.disc || ''}"></label>
    <label class="f">Trạng thái<select id="ost">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
    <label class="f">Đã thanh toán (VNĐ)<input id="opd" inputmode="numeric" value="${o.paid ? Number(o.paid).toLocaleString('vi-VN') : ''}"></label>
    <label class="f">Ghi chú<input id="onote" value="${esc(o.note)}" placeholder="NPP giao, quà tặng…"></label></div>
    <div class="otot"><span>Tổng cộng</span><span id="otot">0 đ</span></div>
    <div class="ctl"><button class="btn" type="button" id="osave">Lưu đơn</button>${id ? `<button class="btn ghost red" type="button" onclick="confirmTap('o${id}',()=>{S.orders=S.orders.filter(x=>x.id!=='${id}');save();closeModal();render()})">Xóa đơn</button>` : ''}</div>`, () => {
    phPicker('#opw', '#op', o.pid);
    moneyInput($('#opd'));
    const draw = () => {
      $('#olines').innerHTML = o.lines.map((l, i) => `<div class="oline"><span style="font-size:13.5px">${esc(l.name)}${l.unit ? `<br><span class="m">${esc(l.unit)}</span>` : ''}</span>
        <input inputmode="numeric" value="${l.qty}" data-i="${i}" data-k="qty" aria-label="Số lượng"><input inputmode="numeric" value="${l.price ? Number(l.price).toLocaleString('vi-VN') : ''}" data-i="${i}" data-k="price" aria-label="Đơn giá">
        <button class="del" type="button" data-rm="${i}" aria-label="Bỏ">×</button></div>`).join('') || '<p class="m">Chưa có sản phẩm trong đơn.</p>';
      tot();
    };
    const tot = () => { o.disc = numIn($('#odc').value); $('#otot').textContent = money(orderTotal(o)); };
    $('#olines').addEventListener('input', e => { const i = e.target.dataset.i; if (i == null) return; const k = e.target.dataset.k; o.lines[i][k] = numIn(e.target.value); if (k === 'price') { const d = e.target.value.replace(/\D/g, ''); e.target.value = d ? Number(d).toLocaleString('vi-VN') : ''; } tot(); });
    $('#olines').addEventListener('click', e => { const i = e.target.dataset.rm; if (i == null) return; o.lines.splice(+i, 1); draw(); });
    $('#odc').oninput = tot;
    const q = $('#osq'), box = $('#osl');
    const list = () => {
      const s = norm(q.value); const L = S.prods.filter(p => !s || norm(p.name + ' ' + p.code).includes(s)).slice(0, 50);
      box.innerHTML = L.map(p => `<button type="button" class="pitem" data-id="${p.id}">${esc(p.name)} <span class="m">${p.price ? money(p.price) : ''}${p.promo ? ' · 🎁 ' + esc(p.promo) : ''}</span></button>`).join('')
        + (q.value.trim() ? `<button type="button" class="pitem" data-free="1">＋ Thêm "${esc(q.value.trim())}" (ngoài danh mục)</button>` : '')
        || '<div class="m" style="padding:10px">Chưa có danh mục sản phẩm – gõ tên để thêm tự do.</div>';
      box.classList.remove('hide');
    };
    q.addEventListener('focus', list); q.addEventListener('input', list);
    box.addEventListener('click', e => {
      const b = e.target.closest('.pitem'); if (!b) return;
      if (b.dataset.free) o.lines.push({name: q.value.trim(), qty: 1, price: 0, unit: ''});
      else { const p = S.prods.find(x => x.id === b.dataset.id); const ex = o.lines.find(l => l.pid === p.id); if (ex) ex.qty = (+ex.qty || 0) + 1; else o.lines.push({pid: p.id, name: p.name, unit: p.unit, qty: 1, price: +p.price || 0}); if (p.promo) toast('🎁 ' + p.name + ': ' + p.promo); }
      q.value = ''; box.classList.add('hide'); draw();
    });
    $('#modal').addEventListener('click', e => { if (!e.target.closest('#osq') && !e.target.closest('#osl')) box.classList.add('hide'); });
    draw();
    $('#osave').onclick = () => {
      o.pid = $('#op').value; if (!o.pid) { toast('Hãy chọn nhà thuốc'); return; }
      o.lines = o.lines.filter(l => l.name && +l.qty > 0); if (!o.lines.length) { toast('Đơn chưa có sản phẩm'); return; }
      Object.assign(o, {date: $('#od').value || todayS(), due: $('#odue').value, disc: numIn($('#odc').value), status: $('#ost').value, paid: numIn($('#opd').value), note: $('#onote').value.trim()});
      if (id) { const i = S.orders.findIndex(x => x.id === id); S.orders[i] = o; } else { o.id = uid(); o.ts = Date.now(); S.orders.push(o); }
      save(); closeModal(); render(); toast('Đã lưu đơn ' + money(orderTotal(o)));
    };
  });
}
function orderText(o) {
  const p = phOf(o.pid);
  return ['ĐƠN HÀNG – ' + dshort(o.date), 'Nhà thuốc: ' + p.name, p.owner ? 'Chủ NT: ' + p.owner : '', p.phone ? 'ĐT: ' + p.phone : '', p.addr ? 'Địa chỉ: ' + p.addr : '', '',
    ...o.lines.map((l, i) => (i + 1) + '. ' + l.name + (l.unit ? ' (' + l.unit + ')' : '') + ' – SL: ' + l.qty + (l.price ? ' x ' + money(l.price) + ' = ' + money(lineTotal(l)) : '')),
    '', o.disc ? 'Chiết khấu: ' + o.disc + '%' : '', 'TỔNG: ' + money(orderTotal(o)), o.note ? 'Ghi chú: ' + o.note : '', S.profile.name ? 'TDV: ' + S.profile.name : ''].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
}
function shareOrder(id) {
  const t = orderText(S.orders.find(x => x.id === id));
  if (navigator.share) navigator.share({text: t}).catch(() => {}); else copyText(t);
}
function payForm(id) {
  const o = S.orders.find(x => x.id === id); const d = orderDebt(o);
  modal('Thu tiền đơn hàng', `<p class="m" style="margin-top:0">${esc(phOf(o.pid).name)} · đơn ${dshort(o.date)} · còn nợ <b>${money(d)}</b></p>
    <div class="fgrid"><label class="f">Số tiền thu<input id="pya" inputmode="numeric" value="${Number(Math.round(d)).toLocaleString('vi-VN')}"></label><label class="f">Ngày thu<input id="pyd" type="date" value="${todayS()}"></label></div>
    <div class="ctl"><button class="btn" type="button" id="pys">Ghi nhận</button></div>`, () => {
    moneyInput($('#pya'));
    $('#pys').onclick = () => { const a = numIn($('#pya').value); if (!(a > 0)) return; o.paid = (+o.paid || 0) + a; (o.pays = o.pays || []).push({date: $('#pyd').value, amount: a}); save(); closeModal(); render(); toast('Đã ghi nhận ' + money(a)); };
  });
}
function exportOrders() {
  if (!window.XLSX) { toast('Chưa tải xong thư viện Excel, thử lại sau giây lát'); return; }
  const rows = []; S.orders.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(o => { const p = phOf(o.pid); o.lines.forEach(l => rows.push({'Ngày': dshort(o.date), 'Nhà thuốc': p.name, 'Khu vực': p.area || '', 'Sản phẩm': l.name, 'ĐVT': l.unit || '', 'SL': +l.qty, 'Đơn giá': +l.price, 'Thành tiền': Math.round(lineTotal(l) * (1 - (o.disc || 0) / 100)), 'Trạng thái': (ST[o.status] || ST.new)[0], 'Còn nợ (cả đơn)': Math.round(orderDebt(o))})); });
  if (!rows.length) { toast('Chưa có đơn hàng'); return; }
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Don hang');
  download('don-hang-' + todayS() + '.xlsx', new Blob([XLSX.write(wb, {type: 'array', bookType: 'xlsx'})], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
}

/* ---------- CÔNG NỢ ---------- */
/* Công nợ từ file Excel (theo khách hàng, hóa đơn, trình dược viên) + công nợ từ đơn hàng tạo trong app.
   Quá hạn: quá ngày hạn thanh toán; nếu file không có cột hạn thì hạn = ngày hóa đơn + số ngày được nợ (mặc định 30). */
const termDays = () => { const n = parseInt(S.profile.term, 10); return Number.isFinite(n) ? n : 30; };
let dbQ = '';
function debtRows() {
  const t = todayS(); const k = termDays();
  return ((S.debts && S.debts.rows) || []).filter(r => !r.done && r.amt > 0).map(r => {
    const due = r.due || (r.date ? addDays(r.date, k) : '');
    const late = due ? Math.round((new Date(t + 'T00:00:00') - new Date(due + 'T00:00:00')) / 864e5) : 0;
    return Object.assign({}, r, {dueX: due, late});
  });
}
const AGE = [['Trong hạn', 'var(--ok)', l => l <= 0], ['Quá hạn 1–30 ngày', 'var(--acc)', l => l > 0 && l <= 30], ['Quá hạn 31–60 ngày', '#e8792f', l => l > 30 && l <= 60], ['Quá hạn > 60 ngày', 'var(--bad)', l => l > 60]];
function ageBar(items) {
  const v = AGE.map(a => items.filter(x => a[2](x.late)).reduce((s, x) => s + x.amt, 0));
  if (!v.some(Boolean)) return '';
  return `<div style="display:flex;height:18px;border-radius:9px;overflow:hidden;gap:2px">${AGE.map((a, i) => v[i] ? `<i style="display:block;flex:${v[i]};background:${a[1]}"></i>` : '').join('')}</div>
    <div class="chips" style="margin-top:8px;gap:6px 14px">${AGE.map((a, i) => `<span class="m"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${a[1]}"></i> ${a[0]}: <b>${moneyS(v[i])}</b></span>`).join('')}</div>`;
}
R['p-debt'] = function () {
  const t = todayS(); const k = termDays();
  const all = debtRows();
  const tdvs = [...new Set(all.map(r => r.tdv).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  if (S.debtTdv && !tdvs.includes(S.debtTdv)) S.debtTdv = '';
  const rows = all.filter(r => (!S.debtTdv || r.tdv === S.debtTdv) && (!dbQ || norm([r.c, r.code, r.inv, r.addr].join(' ')).includes(norm(dbQ))));
  const tot = rows.reduce((s, r) => s + r.amt, 0); const ov = rows.filter(r => r.late > 0); const ovT = ov.reduce((s, r) => s + r.amt, 0);
  const soon = rows.filter(r => r.late > -7 && r.late <= 0);
  const byC = {}; rows.forEach(r => { const key = r.code || norm(r.c); const g = byC[key] = byC[key] || {c: r.c, code: r.code, tdv: r.tdv, addr: r.addr, phone: r.phone, sum: 0, over: 0, max: -1e9, list: []}; g.sum += r.amt; if (r.late > 0) g.over += r.amt; g.max = Math.max(g.max, r.late); g.list.push(r); });
  const G = Object.values(byC).sort((a, b) => b.over - a.over || b.sum - a.sum);
  const f = S.debts;
  // công nợ từ đơn hàng trong app
  const O = S.orders.filter(o => orderDebt(o) > 0);
  const oT = O.reduce((s, o) => s + orderDebt(o), 0);
  const byP = {}; O.forEach(o => { const g = byP[o.pid] = byP[o.pid] || {pid: o.pid, sum: 0, over: 0, list: []}; g.sum += orderDebt(o); if (o.due && o.due < t) g.over += orderDebt(o); g.list.push(o); });
  const GP = Object.values(byP).sort((a, b) => b.over - a.over || b.sum - a.sum);
  $('#p-debt').innerHTML = `
  <div class="card"><h2>File công nợ</h2>
    ${f ? `<p style="margin:0"><b>${esc(f.name)}</b></p><p class="m" style="margin:2px 0 0">Tải lên ${new Date(f.at).toLocaleString('vi-VN')} · ${f.rows.length} dòng · ${tdvs.length} trình dược viên</p>`
      : '<p class="m" style="margin:0">Chưa có file. Tải file Excel công nợ (xuất từ phần mềm kế toán / NPP) để theo dõi theo khách hàng và theo trình dược viên.</p>'}
    <div class="ctl"><button class="btn" type="button" onclick="debtImport()">⬆ ${f ? 'Tải file mới' : 'Tải file Excel công nợ'}</button>${f ? `<button class="btn ghost red" type="button" onclick="confirmTap('dbx',()=>{S.debts=null;save();render()})">Xóa file</button>` : ''}</div>
    <p class="m" style="margin:0">Quá hạn tính sau <b>${k} ngày</b> kể từ ngày hóa đơn (nếu file không có cột hạn thanh toán). Đổi số ngày ở mục Cài đặt.</p></div>
  ${f ? `
  <div class="card"><h2>Trình dược viên</h2>
    <select id="dbt" aria-label="Chọn trình dược viên"><option value="">Tất cả trình dược viên (${all.length} hóa đơn)</option>${tdvs.map(x => `<option ${x === S.debtTdv ? 'selected' : ''} value="${esc(x)}">${esc(x)} (${all.filter(r => r.tdv === x).length})</option>`).join('')}</select>
    ${!tdvs.length ? '<p class="m">File chưa có cột trình dược viên (hoặc chưa ghép cột). Bấm "Tải file mới" để chọn cột.</p>' : ''}</div>
  <div class="kpis"><div class="kpi"><b>${moneyS(tot)}</b><span>Tổng công nợ</span></div><div class="kpi" style="--k:var(--bad)"><b style="color:var(--bad)">${moneyS(ovT)}</b><span>Quá hạn (${ov.length} HĐ)</span></div><div class="kpi"><b>${G.filter(g => g.over > 0).length}/${G.length}</b><span>Khách quá hạn / có nợ</span></div><div class="kpi"><b>${soon.length}</b><span>HĐ đến hạn 7 ngày tới</span></div></div>
  ${tot ? `<div class="card"><h2>Tuổi nợ</h2>${ageBar(rows)}</div>` : ''}
  <div class="ctl"><input id="dbq" placeholder="Tìm khách hàng, mã KH, số hóa đơn…" value="${esc(dbQ)}"><button class="btn ghost sm" type="button" onclick="copyDebtList()">📋 Sao chép danh sách quá hạn</button></div>
  <div class="card"><h2>Theo khách hàng${S.debtTdv ? ' · ' + esc(S.debtTdv) : ''}</h2>${G.length ? G.map((g, gi) => `<div class="row"><div class="main">
    <div class="t">${esc(g.c)} ${g.over > 0 ? `<span class="pill bad">Quá hạn ${moneyS(g.over)} · ${g.max} ngày</span>` : '<span class="pill ok">Trong hạn</span>'}</div>
    <div class="m">${esc([g.code, !S.debtTdv ? g.tdv : '', g.addr].filter(Boolean).join(' · '))}</div>
    <div class="m">Còn nợ <b style="color:var(--ink)">${money(g.sum)}</b> · ${g.list.length} hóa đơn</div>
    <details style="margin-top:4px"><summary class="m">Xem hóa đơn</summary>${g.list.sort((a, b) => b.late - a.late).map(r => `<div class="m" style="padding:4px 0;border-top:1px dashed var(--line)">${r.inv ? 'HĐ ' + esc(r.inv) + ' · ' : ''}${r.date ? dshort(r.date) + ' · ' : ''}<b style="color:var(--ink)">${money(r.amt)}</b>${r.dueX ? ' · hạn ' + dshort(r.dueX) : ''} ${r.late > 0 ? `<span class="pill bad">quá ${r.late} ngày</span>` : r.dueX ? `<span class="pill">còn ${-r.late} ngày</span>` : ''}
      <button class="btn ghost sm" type="button" style="padding:2px 8px" onclick="debtDone('${r.id}')">Đã thu</button></div>`).join('')}</details>
    <div class="acts">${g.phone ? `<a class="btn ghost sm" href="tel:${esc(phone(g.phone))}">📞 ${esc(g.phone)}</a>` : ''}<button class="btn ghost sm" type="button" onclick="debtRemindX(${gi})">Nhắc nợ</button></div></div></div>`).join('')
    : '<div class="empty">Không có công nợ phù hợp.</div>'}</div>` : ''}
  ${GP.length ? `<div class="card"><h2>Công nợ từ đơn hàng trong app · ${moneyS(oT)}</h2>${GP.map(g => { const p = phOf(g.pid); return `<div class="row"><div class="main">
    <div class="t">${esc(p.name)} ${g.over ? '<span class="pill bad">Quá hạn ' + moneyS(g.over) + '</span>' : ''}</div>
    <div class="m">Còn nợ ${money(g.sum)} · ${g.list.length} đơn</div>
    ${g.list.map(o => `<div class="m">• Đơn ${dshort(o.date)}: ${money(orderDebt(o))}${o.due ? ' – hạn ' + dshort(o.due) : ''}${o.due && o.due < t ? ' ⚠' : ''} <button class="btn ghost sm" type="button" style="padding:2px 8px" onclick="payForm('${o.id}')">Thu</button></div>`).join('')}
    <div class="acts">${p.phone ? `<a class="btn ghost sm" href="tel:${esc(phone(p.phone))}">📞 Gọi</a>` : ''}<button class="btn ghost sm" type="button" onclick="debtRemind('${g.pid}')">Nhắc nợ</button></div></div></div>`; }).join('')}</div>` : ''}`;
  _debtG = G;
  if ($('#dbt')) $('#dbt').onchange = e => { S.debtTdv = e.target.value; save(); render(); };
  if ($('#dbq')) $('#dbq').oninput = e => { dbQ = e.target.value; const pos = e.target.selectionStart; R['p-debt'](); const i = $('#dbq'); i.focus(); i.setSelectionRange(pos, pos); };
};
let _debtG = [];
function debtDone(id) { const r = S.debts.rows.find(x => x.id === id); if (r) { r.done = true; save(); render(); toast('Đã đánh dấu đã thu. Tải file mới sẽ cập nhật lại theo kế toán.'); } }
function shareOrCopy(t) { if (navigator.share) navigator.share({text: t}).catch(() => copyText(t)); else copyText(t); }
function debtRemindX(i) {
  const g = _debtG[i]; if (!g) return;
  const t = `Kính gửi nhà thuốc ${g.c},\nEm xin phép nhắc công nợ hiện tại:\n` + g.list.map(r => `- ${r.inv ? 'HĐ ' + r.inv + ' ' : ''}${r.date ? 'ngày ' + dshort(r.date) : ''}: ${money(r.amt)}${r.late > 0 ? ' (quá hạn ' + r.late + ' ngày)' : ''}`).join('\n') + `\nTổng: ${money(g.sum)}.\nEm cảm ơn anh/chị!${S.profile.name ? '\n' + S.profile.name : ''}`;
  shareOrCopy(t);
}
function copyDebtList() {
  const G = _debtG.filter(g => g.over > 0);
  if (!G.length) { toast('Không có khách quá hạn'); return; }
  copyText(`CÔNG NỢ QUÁ HẠN${S.debtTdv ? ' – ' + S.debtTdv : ''} (${dshort(todayS())})\n` + G.map((g, i) => `${i + 1}. ${g.c}: quá hạn ${money(g.over)} / tổng ${money(g.sum)}, lâu nhất ${g.max} ngày`).join('\n') + `\nTổng quá hạn: ${money(G.reduce((s, g) => s + g.over, 0))}`);
}
const DEBT_F = [['c', 'Tên khách hàng *', /ten (khach hang|kh|nha thuoc|nt|don vi|doi tuong)|khach hang|nha thuoc|doi tuong|ten don vi/],
  ['code', 'Mã khách hàng', /ma (khach hang|kh|nt|doi tuong|don vi)|^ma$/],
  ['inv', 'Số hóa đơn / chứng từ', /so (hoa don|hd|chung tu|ct)|hoa don|chung tu|so phieu/],
  ['date', 'Ngày hóa đơn', /ngay (hoa don|hd|chung tu|ct|xuat|ban|giao)|^ngay$/],
  ['due', 'Hạn thanh toán', /han (thanh toan|tt|no)|ngay (den han|het han)|den han/],
  ['amt', 'Số tiền còn nợ *', /con (no|lai|phai thu)|so du|du no|cong no|no cuoi|phai thu|so tien no/],
  ['tot', 'Số tiền hóa đơn (nếu không có cột còn nợ)', /tong (tien|cong)|thanh tien|so tien|gia tri|phat sinh/],
  ['paid', 'Đã thanh toán', /da (thu|tra|thanh toan)|thanh toan|tien thu/],
  ['tdv', 'Trình dược viên', /trinh duoc vien|\btdv\b|nhan vien|nv (kd|ban hang|phu trach)|nvkd|nguoi phu trach|phu trach|sale|trinh/],
  ['addr', 'Địa chỉ', /dia chi/], ['phone', 'Điện thoại', /dien thoai|sdt|phone/]];
function debtImport() {
  modal('Tải file Excel công nợ', `<p class="m" style="margin-top:0">Chọn file .xlsx, .xls hoặc .csv. App tự nhận diện cột theo tiêu đề, anh/chị kiểm tra và chỉnh lại trước khi nhập. File mới sẽ thay thế file cũ.</p>
    <input type="file" id="dbf" accept=".xlsx,.xls,.csv"><div id="dbb"></div>`, () => {
    $('#dbf').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      if (!window.XLSX) { toast('Chưa tải xong thư viện Excel, thử lại sau giây lát'); return; }
      let wb; try { wb = XLSX.read(await file.arrayBuffer(), {type: 'array'}); } catch (err) { $('#dbb').innerHTML = '<p style="color:var(--bad)">Không đọc được file.</p>'; return; }
      const show = sn => {
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, defval: ''});
        let h = raw.findIndex((r, i) => i < 30 && r.some(c => DEBT_F[0][2].test(norm(c)))); if (h < 0) h = 0;
        const head = (raw[h] || []).map((c, i) => String(c).trim() || 'Cột ' + (i + 1));
        const data = raw.slice(h + 1).filter(r => r.some(c => String(c).trim() !== ''));
        const used = new Set(), map = {};
        DEBT_F.forEach(([key, , re]) => { const i = head.findIndex((c, j) => !used.has(j) && re.test(norm(c))); if (i >= 0) { map[key] = i; used.add(i); } });
        $('#dbb').innerHTML = `${wb.SheetNames.length > 1 ? `<label class="f" style="margin-top:10px">Sheet<select id="dbs">${wb.SheetNames.map(n => `<option ${n === sn ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
          <p class="m">${data.length} dòng dữ liệu (tiêu đề ở dòng ${h + 1}). Ghép cột:</p>
          <div class="fgrid">${DEBT_F.map(([key, l]) => `<label class="f">${l}<select data-k="${key}"><option value="">— bỏ qua —</option>${head.map((c, i) => `<option value="${i}" ${map[key] === i ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`).join('')}</div>
          <div class="ctl"><button class="btn" type="button" id="dbgo">Nhập công nợ</button></div>`;
        if ($('#dbs')) $('#dbs').onchange = ev => show(ev.target.value);
        $('#dbgo').onclick = () => {
          const M = {}; document.querySelectorAll('#dbb select[data-k]').forEach(s => { if (s.value !== '') M[s.dataset.k] = +s.value; });
          if (M.c == null) { toast('Hãy chọn cột tên khách hàng'); return; }
          if (M.amt == null && M.tot == null) { toast('Hãy chọn cột số tiền còn nợ (hoặc số tiền hóa đơn)'); return; }
          const g = (r, key) => M[key] == null ? '' : r[M[key]];
          const rows = []; let skip = 0;
          data.forEach(r => {
            const c = String(g(r, 'c')).trim(); if (!c || /^(tong|cong|total)/.test(norm(c))) { skip++; return; }
            const amt = M.amt != null ? numIn(g(r, 'amt')) : numIn(g(r, 'tot')) - numIn(g(r, 'paid'));
            let ph = String(g(r, 'phone')).replace(/\D/g, ''); if (/^[1-9]\d{8}$/.test(ph)) ph = '0' + ph;
            rows.push({id: uid(), c, code: String(g(r, 'code')).trim(), inv: String(g(r, 'inv')).trim(), date: dateOf(g(r, 'date')), due: dateOf(g(r, 'due')), amt, tdv: String(g(r, 'tdv')).trim(), addr: String(g(r, 'addr')).trim(), phone: ph});
          });
          S.debts = {name: file.name, at: Date.now(), rows}; save(); closeModal(); goTab('p-debt');
          toast('Đã nhập ' + rows.length + ' dòng công nợ' + (skip ? ', bỏ qua ' + skip + ' dòng trống/tổng' : ''));
        };
      };
      show(wb.SheetNames[0]);
    };
  });
}
function debtRemind(pid) {
  const p = phOf(pid); const L = S.orders.filter(o => o.pid === pid && orderDebt(o) > 0);
  const t = `Kính gửi ${p.owner || p.name},\nEm xin phép nhắc công nợ của nhà thuốc ${p.name}:\n` + L.map(o => `- Đơn ngày ${dshort(o.date)}: ${money(orderDebt(o))}${o.due ? ' (hạn ' + dshort(o.due) + ')' : ''}`).join('\n') + `\nTổng: ${money(L.reduce((s, o) => s + orderDebt(o), 0))}.\nEm cảm ơn anh/chị!${S.profile.name ? '\n' + S.profile.name : ''}`;
  shareOrCopy(t);
}

/* ---------- GHI CHÚ ---------- */
const TAGS = [['Công việc', '#0f6b73'], ['Phản hồi NT', '#7a6ff0'], ['Đối thủ', '#d6453a'], ['Thị trường', '#f2a13b'], ['Cá nhân', '#21a06b']];
let ntTag = '', ntQ = '', ntOnlyTodo = false;
R['p-note'] = function () {
  const t = todayS();
  const todos = S.notes.filter(n => n.todo && !n.done);
  const L = S.notes.filter(n => (!ntTag || n.tag === ntTag) && (!ntOnlyTodo || (n.todo && !n.done)) && (!ntQ || norm(n.text + ' ' + (n.pid ? phOf(n.pid).name : '')).includes(norm(ntQ)))).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  $('#p-note').innerHTML = `
  <div class="kpis"><div class="kpi"><b>${S.notes.length}</b><span>Ghi chú</span></div><div class="kpi"><b>${todos.length}</b><span>Việc chưa xong</span></div><div class="kpi" style="--k:var(--bad)"><b>${todos.filter(n => n.due && n.due < t).length}</b><span>Việc quá hạn</span></div></div>
  <div class="grid2"><div class="side"><div class="card"><h2>Ghi chú mới</h2>
    <div class="fgrid"><div class="chips full" id="ntags">${TAGS.map(([k], i) => `<button type="button" class="chip ${i === 0 ? 'on' : ''}">${k}</button>`).join('')}</div>
    <div class="full" id="npw"></div><input type="hidden" id="np">
    <textarea id="ntx" class="full" rows="4" placeholder="Nội dung ghi chú…"></textarea>
    <label class="m full" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ntd"> Là việc cần làm, hạn:</label>
    <input type="date" id="ndue" class="full">
    <button class="btn full" type="button" id="nsave">Lưu ghi chú</button></div></div></div>
  <div><div class="ctl"><input id="nq" placeholder="Tìm ghi chú…" value="${esc(ntQ)}"><select id="ntf"><option value="">Tất cả nhãn</option>${TAGS.map(([k]) => `<option ${k === ntTag ? 'selected' : ''}>${k}</option>`).join('')}</select>
    <label class="m" style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${ntOnlyTodo ? 'checked' : ''} id="nto"> Chỉ việc chưa xong</label></div>
  <div class="card">${L.length ? L.map(n => { const c = (TAGS.find(x => x[0] === n.tag) || TAGS[0])[1]; return `<div class="note" style="--c:${c}">
    <div style="display:flex;gap:6px;align-items:center"><span class="pill" style="color:${c}">${esc(n.tag)}</span><span class="m">${dshort(n.date)}</span>${n.pid ? `<span class="m">· ${esc(phOf(n.pid).name)}</span>` : ''}<span style="flex:1"></span><button class="del" aria-label="Xóa" onclick="confirmTap('n${n.id}',()=>{S.notes=S.notes.filter(x=>x.id!=='${n.id}');save();render()})">×</button></div>
    <div class="tx">${esc(n.text)}</div>
    ${n.todo ? `<label class="m" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" ${n.done ? 'checked' : ''} onchange="noteDone('${n.id}')"> ${n.done ? 'Đã xong' : 'Chưa xong'}${n.due ? ' · hạn ' + dshort(n.due) : ''}${!n.done && n.due && n.due < t ? ' <span class="pill bad">Quá hạn</span>' : ''}</label>` : ''}</div>`; }).join('')
    : '<div class="empty">Chưa có ghi chú.</div>'}</div></div></div>`;
  let tag = TAGS[0][0];
  document.querySelectorAll('#ntags .chip').forEach(b => b.onclick = () => { document.querySelectorAll('#ntags .chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); tag = b.textContent; });
  phPicker('#npw', '#np');
  $('#npw input').placeholder = 'Gắn với nhà thuốc (không bắt buộc)';
  $('#nsave').onclick = () => { const tx = $('#ntx').value.trim(); if (!tx) { $('#ntx').focus(); return; } S.notes.push({id: uid(), ts: Date.now(), date: todayS(), tag, pid: $('#np').value, text: tx, todo: $('#ntd').checked || !!$('#ndue').value, due: $('#ndue').value, done: false}); save(); render(); toast('Đã lưu ghi chú'); };
  $('#nq').oninput = e => { ntQ = e.target.value; const pos = e.target.selectionStart; R['p-note'](); const i = $('#nq'); i.focus(); i.setSelectionRange(pos, pos); };
  $('#ntf').onchange = e => { ntTag = e.target.value; render(); };
  $('#nto').onchange = e => { ntOnlyTodo = e.target.checked; render(); };
};
function noteDone(id) { const n = S.notes.find(x => x.id === id); n.done = !n.done; save(); render(); }

/* ---------- TỔNG HỢP ---------- */
let sumM = '';
function bars(items, fmt, n = 8) {
  const L = items.slice(0, n); const mx = Math.max(...L.map(x => x[1]), 1);
  if (!L.length) return '<div class="empty" style="padding:10px">Chưa có dữ liệu</div>';
  return L.map(([k, v]) => `<div class="bar"><span class="n" title="${esc(k)}">${esc(k)}</span><div><div class="fl" style="width:${Math.max(v / mx * 100, 1)}%"></div></div><span class="v">${fmt(v)}</span></div>`).join('') + (items.length > n ? `<p class="m">Hiển thị ${n}/${items.length}</p>` : '');
}
function monthStats(m) {
  const O = S.orders.filter(o => o.status !== 'cancel' && ym(o.date) === m);
  const V = S.visits.filter(v => ym(v.date) === m);
  return {O, V, rev: O.reduce((s, o) => s + orderTotal(o), 0), buyers: new Set(O.map(o => o.pid)), done: V.filter(v => v.done)};
}
R['p-sum'] = function () {
  const t = todayS(); if (!sumM) sumM = ym(t);
  const months = [...new Set([ym(t), ...S.orders.map(o => ym(o.date)), ...S.visits.map(v => ym(v.date))])].sort().reverse();
  const st = monthStats(sumM), prev = monthStats(mAdd(sumM, -1));
  const tg = +S.profile.target || 0; const pct = tg ? Math.round(st.rev / tg * 100) : 0;
  const ch = prev.rev ? Math.round((st.rev - prev.rev) / prev.rev * 100) : null;
  // tiến độ theo ngày trong tháng
  const [yy, mm] = sumM.split('-').map(Number); const dim = new Date(yy, mm, 0).getDate();
  const dayN = sumM === ym(t) ? +t.slice(8) : (sumM < ym(t) ? dim : 0); const timePct = Math.round(dayN / dim * 100);
  const prodM = {}, phM = {}, areaM = {}, grpM = {};
  st.O.forEach(o => { const p = phOf(o.pid); const f = 1 - (o.disc || 0) / 100; phM[p.name] = (phM[p.name] || 0) + orderTotal(o); areaM[p.area || '(chưa có khu vực)'] = (areaM[p.area || '(chưa có khu vực)'] || 0) + orderTotal(o);
    o.lines.forEach(l => { const v = lineTotal(l) * f; prodM[l.name] = (prodM[l.name] || 0) + v; const g = (S.prods.find(x => x.id === l.pid) || {}).group || '(khác)'; grpM[g] = (grpM[g] || 0) + v; }); });
  const trend = []; for (let i = 5; i >= 0; i--) { const m = mAdd(sumM, -i); trend.push([mLabel(m).replace('Tháng ', 'T'), monthStats(m).rev]); }
  const debt = S.orders.reduce((s, o) => s + orderDebt(o), 0) + debtRows().reduce((s, r) => s + r.amt, 0), over = S.orders.filter(o => o.due && o.due < t && orderDebt(o) > 0);
  const keyNo = S.ph.filter(p => (p.tier === 'A' || p.tier === 'B') && !st.buyers.has(p.id));
  const bd = upcomingBirthdays(7); const lateTodo = S.notes.filter(n => n.todo && !n.done && n.due && n.due < t);
  const notVisited = S.ph.filter(p => !S.visits.some(v => v.pid === p.id && v.done && v.date >= addDays(t, -30)));
  const alerts = [];
  { const fr = debtRows().filter(r => r.late > 0 && (!S.debtTdv || r.tdv === S.debtTdv)); if (fr.length) alerts.push(['bad', `File công nợ${S.debtTdv ? ' (' + S.debtTdv + ')' : ''}: ${new Set(fr.map(r => r.code || r.c)).size} khách quá hạn, tổng ${moneyS(fr.reduce((s, r) => s + r.amt, 0))}`, 'p-debt']); }
  if (over.length) alerts.push(['bad', `${over.length} đơn công nợ quá hạn, tổng ${moneyS(over.reduce((s, o) => s + orderDebt(o), 0))}`, 'p-debt']);
  if (tg && sumM === ym(t) && pct < timePct) alerts.push(['warn', `Doanh số đạt ${pct}% chỉ tiêu, chậm hơn tiến độ thời gian (${timePct}%). Cần thêm ${moneyS(tg - st.rev)}.`, 'p-ord']);
  if (keyNo.length) alerts.push(['warn', `${keyNo.length} nhà thuốc hạng A/B chưa có đơn trong ${mLabel(sumM).toLowerCase()}: ${keyNo.slice(0, 4).map(p => p.name).join(', ')}${keyNo.length > 4 ? '…' : ''}`, 'p-ph']);
  if (notVisited.length && S.ph.length) alerts.push(['info', `${notVisited.length} nhà thuốc chưa được thăm trong 30 ngày qua`, 'p-sched']);
  if (bd.length) alerts.push(['info', `🎂 ${bd.length} sinh nhật trong 7 ngày tới: ${bd.map(b => (b.p.owner || b.p.name) + (b.days ? ' (' + b.days + ' ngày)' : ' (hôm nay)')).join(', ')}`, 'p-ph']);
  if (lateTodo.length) alerts.push(['bad', `${lateTodo.length} việc cần làm đã quá hạn`, 'p-note']);
  if (tg && pct >= 100) alerts.push(['ok', `Chúc mừng! Đã đạt ${pct}% chỉ tiêu ${mLabel(sumM).toLowerCase()}.`, '']);
  $('#p-sum').innerHTML = `
  <div class="hero-sum"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
    <div><div style="font-size:12px;opacity:.8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Báo cáo ${S.profile.name ? '· ' + esc(S.profile.name) : ''}</div><div class="big">${money(st.rev)}</div>
    <div style="font-size:13px;opacity:.9">Doanh số ${mLabel(sumM).toLowerCase()}${ch != null ? ` · <b>${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch)}%</b> so với tháng trước` : ''}</div></div>
    <select id="smm">${months.map(m => `<option value="${m}" ${m === sumM ? 'selected' : ''}>${mLabel(m)}</option>`).join('')}</select></div>
    ${tg ? `<div style="margin-top:10px;font-size:13px">Chỉ tiêu ${money(tg)} · đạt <b>${pct}%</b>${sumM === ym(t) ? ' · thời gian ' + timePct + '%' : ''}</div><div class="prog"><i style="width:${Math.min(pct, 100)}%"></i></div>` : `<div style="margin-top:8px;font-size:12.5px;opacity:.85">Đặt chỉ tiêu tháng ở mục Cài đặt để theo dõi % hoàn thành.</div>`}
    <div class="tiles"><div><b>${st.O.length}</b><span>Đơn hàng</span></div><div><b>${st.buyers.size}/${S.ph.length}</b><span>NT có đơn (độ phủ ${S.ph.length ? Math.round(st.buyers.size / S.ph.length * 100) : 0}%)</span></div>
    <div><b>${st.done.length}/${st.V.length}</b><span>Lượt thăm hoàn thành</span></div><div><b>${st.O.length ? moneyS(st.rev / st.O.length) : '0'}</b><span>Giá trị TB/đơn</span></div><div><b>${moneyS(debt)}</b><span>Công nợ hiện tại</span></div></div>
    <div class="ctl" style="margin-top:12px"><button class="btn sm" style="background:#f2a13b;color:#2b1a00" type="button" onclick="copyReport()">📋 Sao chép báo cáo</button></div></div>
  ${alerts.length ? `<div class="card"><h2>Cần chú ý</h2>${alerts.map(a => `<div class="alert ${a[0]}" ${a[2] ? `onclick="goTab('${a[2]}')"` : ''}><span>${esc(a[1])}</span></div>`).join('')}</div>` : ''}
  <div class="card"><h2>Xu hướng 6 tháng</h2>${bars(trend, moneyS, 6)}</div>
  <div class="card"><h2>Top sản phẩm</h2>${bars(Object.entries(prodM).sort((a, b) => b[1] - a[1]), moneyS)}</div>
  <div class="card"><h2>Top nhà thuốc</h2>${bars(Object.entries(phM).sort((a, b) => b[1] - a[1]), moneyS)}</div>
  <div class="card"><h2>Theo khu vực</h2>${bars(Object.entries(areaM).sort((a, b) => b[1] - a[1]), moneyS)}</div>
  ${Object.keys(grpM).length > 1 ? `<div class="card"><h2>Theo nhóm hàng</h2>${bars(Object.entries(grpM).sort((a, b) => b[1] - a[1]), moneyS)}</div>` : ''}`;
  $('#smm').onchange = e => { sumM = e.target.value; render(); };
};
function copyReport() {
  const st = monthStats(sumM); const tg = +S.profile.target || 0;
  const prodM = {}; st.O.forEach(o => o.lines.forEach(l => { prodM[l.name] = (prodM[l.name] || 0) + lineTotal(l) * (1 - (o.disc || 0) / 100); }));
  const t = ['BÁO CÁO ' + mLabel(sumM).toUpperCase() + (S.profile.name ? ' – ' + S.profile.name : '') + (S.profile.area ? ' – ' + S.profile.area : ''),
    '• Doanh số: ' + money(st.rev) + (tg ? ' / chỉ tiêu ' + money(tg) + ' (' + Math.round(st.rev / tg * 100) + '%)' : ''),
    '• Số đơn: ' + st.O.length + ' · NT có đơn: ' + st.buyers.size + '/' + S.ph.length,
    '• Lượt thăm: ' + st.done.length + '/' + st.V.length + ' hoàn thành',
    '• Công nợ hiện tại: ' + money(S.orders.reduce((s, o) => s + orderDebt(o), 0) + debtRows().reduce((s, r) => s + r.amt, 0)),
    'Top sản phẩm:', ...Object.entries(prodM).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v], i) => '  ' + (i + 1) + '. ' + k + ': ' + money(v))].join('\n');
  copyText(t);
}

/* ---------- CÀI ĐẶT & DỮ LIỆU ---------- */
R['p-set'] = function () {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent); const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const size = new Blob([localStorage.getItem(KEY) || '']).size;
  $('#p-set').innerHTML = `
  ${!standalone ? `<div class="card install"><h2>Cài app lên thiết bị</h2>${ios
    ? '<p style="margin:0">Trên iPhone: mở trang này bằng <b>Safari</b> → bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) → chọn <b>Thêm vào MH chính</b> → <b>Thêm</b>. App sẽ có biểu tượng riêng và chạy được cả khi không có mạng.</p>'
    : '<p style="margin:0">Trên máy tính (Chrome/Edge): bấm biểu tượng <b>Cài đặt</b> ở cuối thanh địa chỉ, hoặc menu ⋮ → <b>Cài đặt Sổ tay TDV OTC</b>. Trên iPhone: mở bằng Safari → Chia sẻ → <b>Thêm vào MH chính</b>.</p>'}
    ${deferredPrompt ? '<div class="ctl"><button class="btn" type="button" onclick="installApp()">Cài app ngay</button></div>' : ''}</div>` : ''}
  <div class="card"><h2>Thông tin trình dược viên</h2><form id="fset">
    <label class="f">Họ tên<input id="sn" value="${esc(S.profile.name)}"></label>
    <label class="f">Địa bàn phụ trách<input id="sa" value="${esc(S.profile.area)}"></label>
    <label class="f">Chỉ tiêu doanh số tháng (VNĐ)<input id="stg" inputmode="numeric" value="${S.profile.target ? Number(S.profile.target).toLocaleString('vi-VN') : ''}"></label>
    <label class="f">Số ngày được nợ, quá hạn sau (mặc định 30)<input id="stm" inputmode="numeric" value="${S.profile.term ?? 30}"></label>
    <button class="btn full">Lưu thông tin</button></form></div>
  <div class="card"><h2>Sao lưu & đồng bộ dữ liệu</h2>
    <p class="m" style="margin-top:0">Dữ liệu được lưu ngay trên thiết bị này (${(size / 1024).toFixed(0)} KB). Để chuyển dữ liệu giữa máy tính và iPhone, hãy <b>Sao lưu</b> ở máy này rồi <b>Khôi phục</b> file đó ở máy kia (gửi file qua Zalo, email hoặc iCloud Drive). Nên sao lưu định kỳ mỗi tuần.</p>
    <p class="m">Lần sao lưu gần nhất: <b>${S.lastBackup ? new Date(S.lastBackup).toLocaleString('vi-VN') : 'chưa có'}</b></p>
    <div class="ctl"><button class="btn" type="button" onclick="backup()">⬇ Sao lưu (file .json)</button>
    <label class="btn ghost" style="cursor:pointer">⬆ Khôi phục<input type="file" accept=".json,application/json" hidden onchange="restore(this.files[0])"></label></div></div>
  <div class="card"><h2>Nhập dữ liệu từ Excel</h2><div class="ctl"><button class="btn ghost" type="button" onclick="importDlg('ph')">Danh sách nhà thuốc</button><button class="btn ghost" type="button" onclick="importDlg('prod')">Danh mục sản phẩm</button></div></div>
  <div class="card"><h2>Xóa dữ liệu</h2><p class="m" style="margin-top:0">Xóa toàn bộ dữ liệu trên thiết bị này. Hãy sao lưu trước.</p><button class="btn ghost red" type="button" onclick="confirmTap('wipe',()=>{const th=S.theme;S=DEF();S.theme=th;save();render();toast('Đã xóa dữ liệu')})">Xóa tất cả dữ liệu</button></div>
  <p class="m" style="text-align:center">Sổ tay TDV OTC · phiên bản ${APP_VER}</p>`;
  moneyInput($('#stg'));
  $('#fset').onsubmit = e => { e.preventDefault(); S.profile = {name: $('#sn').value.trim(), area: $('#sa').value.trim(), target: numIn($('#stg').value), term: Math.max(0, parseInt($('#stm').value, 10) || 30)}; save(); toast('Đã lưu'); };
};
const APP_VER = '1.2.3';
function backup() { S.lastBackup = Date.now(); save(); download('so-tay-tdv-otc-' + todayS() + '.json', JSON.stringify(S, null, 1), 'application/json'); render(); }
function restore(f) {
  if (!f) return;
  f.text().then(t => {
    const d = JSON.parse(t); if (!d || !Array.isArray(d.ph) || !Array.isArray(d.orders)) throw new Error('bad');
    modal('Khôi phục dữ liệu', `<p>File có <b>${d.ph.length}</b> nhà thuốc, <b>${d.orders.length}</b> đơn hàng, <b>${(d.visits || []).length}</b> lịch thăm, <b>${(d.prods || []).length}</b> sản phẩm.</p>
      <p class="m">Thay thế: dùng hoàn toàn dữ liệu trong file. Gộp: giữ dữ liệu hiện có và thêm các mục mới từ file (mục trùng sẽ lấy bản trong file).</p>
      <div class="ctl"><button class="btn" type="button" id="rmg">Gộp</button><button class="btn ghost red" type="button" id="rrp">Thay thế</button></div>`, () => {
      $('#rrp').onclick = () => { const th = S.theme; S = Object.assign(DEF(), d); S.theme = th; save(); closeModal(); render(); toast('Đã khôi phục dữ liệu'); };
      $('#rmg').onclick = () => { ['ph', 'visits', 'prods', 'orders', 'notes'].forEach(k => { const m = new Map(); (S[k] || []).forEach(x => m.set(x.id, x)); (d[k] || []).forEach(x => m.set(x.id, x)); S[k] = [...m.values()]; }); if (!S.profile.name && d.profile) S.profile = d.profile; save(); closeModal(); render(); toast('Đã gộp dữ liệu'); };
    });
  }).catch(() => toast('File không hợp lệ'));
}

/* nhập Excel có tự nhận diện cột */
const IMP = {
  ph: {title: 'Nhập nhà thuốc từ Excel', fields: [['name', 'Tên nhà thuốc *', /ten (nha thuoc|nt|quay|khach hang|kh|cua hang)|nha thuoc|quay thuoc|khach hang|^ten$/], ['owner', 'Chủ NT / dược sĩ', /chu|duoc si|nguoi (lien he|dai dien)|lien he|ds phu trach/], ['phone', 'Số điện thoại', /dien thoai|sdt|phone|di dong|\bdt\b/], ['addr', 'Địa chỉ', /dia chi|address|so nha|duong/], ['area', 'Khu vực', /khu vuc|quan|huyen|dia ban|vung|tinh|thanh pho/], ['route', 'Tuyến (thứ)', /tuyen|ngay tham|thu/], ['tier', 'Hạng', /hang|phan loai|loai|xep loai|nhom/], ['dob', 'Ngày sinh', /ngay sinh|sinh nhat|dob|birth/], ['note', 'Ghi chú', /ghi chu|note/]]},
  prod: {title: 'Nhập danh mục sản phẩm', fields: [['name', 'Tên sản phẩm *', /ten (san pham|sp|thuoc|hang|mat hang)|san pham|mat hang|^ten$/], ['code', 'Mã SP', /^ma|ma (sp|san pham|hang)|code|sku/], ['unit', 'ĐVT / quy cách', /dvt|don vi|quy cach|dong goi/], ['price', 'Giá', /gia|don gia|price/], ['group', 'Nhóm hàng', /nhom|loai|danh muc|nganh/], ['promo', 'CTKM', /khuyen mai|ctkm|km|uu dai|chiet khau/]]}
};
function routeOf(v) { const s = norm(v); if (s === '') return ''; if (/cn|chu nhat|^8$|sun/.test(s)) return '0'; const m = s.match(/[2-7]/); return m ? String(+m[0] - 1) : ''; }
function dateOf(v) {
  if (typeof v === 'number' && v > 1000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
  const s = String(v || '').trim(); let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/); if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : '';
}
function importDlg(kind) {
  const cfg = IMP[kind];
  modal(cfg.title, `<p class="m" style="margin-top:0">Chọn file .xlsx, .xls hoặc .csv. App tự nhận diện cột theo tiêu đề, bạn có thể chỉnh lại trước khi nhập.</p>
    <input type="file" id="imf" accept=".xlsx,.xls,.csv"><div id="imb"></div>`, () => {
    $('#imf').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (!window.XLSX) { toast('Chưa tải xong thư viện Excel'); return; }
      let wb; try { wb = XLSX.read(await f.arrayBuffer(), {type: 'array'}); } catch (err) { $('#imb').innerHTML = '<p style="color:var(--bad)">Không đọc được file.</p>'; return; }
      const showSheet = sn => {
        let rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, defval: ''});
        // tìm dòng tiêu đề: dòng đầu tiên khớp được cột tên
        let h = rows.findIndex((r, i) => i < 25 && r.some(c => cfg.fields[0][2].test(norm(c))));
        if (h < 0) h = 0;
        const head = rows[h].map((c, i) => String(c).trim() || 'Cột ' + (i + 1)); const data = rows.slice(h + 1).filter(r => r.some(c => String(c).trim() !== ''));
        const used = new Set(); const map = {};
        cfg.fields.forEach(([k, , re]) => { const i = head.findIndex((c, j) => !used.has(j) && re.test(norm(c))); if (i >= 0) { map[k] = i; used.add(i); } });
        $('#imb').innerHTML = `${wb.SheetNames.length > 1 ? `<label class="f" style="margin-top:10px">Sheet<select id="ims">${wb.SheetNames.map(n => `<option ${n === sn ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
          <p class="m">${data.length} dòng dữ liệu. Ghép cột:</p>
          <div class="fgrid">${cfg.fields.map(([k, l]) => `<label class="f">${l}<select data-k="${k}"><option value="">— bỏ qua —</option>${head.map((c, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`).join('')}</div>
          ${kind === 'prod' && S.prods.some(p => p.src === 'excel') ? '<label class="m" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="imrep" checked> Thay thế danh mục từ file cũ (xóa sản phẩm của file trước)</label>' : ''}
          <div class="ctl"><button class="btn" type="button" id="imgo">Nhập dữ liệu</button></div>`;
        if ($('#ims')) $('#ims').onchange = ev => showSheet(ev.target.value);
        $('#imgo').onclick = () => {
          const M = {}; document.querySelectorAll('#imb select[data-k]').forEach(s => { if (s.value !== '') M[s.dataset.k] = +s.value; });
          if (M.name == null) { toast('Hãy chọn cột tên'); return; }
          const g = (r, k) => M[k] == null ? '' : r[M[k]];
          const keyOf = x => kind === 'ph' ? norm(x.name) + '|' + norm(x.addr) : (x.code ? 'c:' + norm(x.code) : norm(x.name));
          if (kind === 'prod' && $('#imrep') && $('#imrep').checked) { S.prods = S.prods.filter(p => p.src !== 'excel'); }
          const arr2 = kind === 'ph' ? S.ph : S.prods;
          const idx = new Map(arr2.map(x => [keyOf(x), x])); let add = 0, upd = 0;
          data.forEach(r => {
            const name = String(g(r, 'name')).trim(); if (!name) return;
            let o;
            if (kind === 'ph') { let ph = String(g(r, 'phone')).replace(/\D/g, ''); if (/^[1-9]\d{8}$/.test(ph)) ph = '0' + ph; const tr = String(g(r, 'tier')).trim().toUpperCase().match(/[ABCD]/);
              o = {name, owner: String(g(r, 'owner')).trim(), phone: ph, addr: String(g(r, 'addr')).trim(), area: String(g(r, 'area')).trim(), route: routeOf(g(r, 'route')), tier: tr ? tr[0] : 'C', dob: dateOf(g(r, 'dob')), note: String(g(r, 'note')).trim()}; }
            else o = {name, code: String(g(r, 'code')).trim(), unit: String(g(r, 'unit')).trim(), price: numIn(g(r, 'price')), group: String(g(r, 'group')).trim(), promo: String(g(r, 'promo')).trim()};
            const k = keyOf(o), ex = idx.get(k);
            if (ex) { Object.keys(o).forEach(f => { if (o[f] !== '' && o[f] !== 0) ex[f] = o[f]; }); upd++; }
            else { const n = Object.assign({id: uid(), created: todayS()}, o, kind === 'prod' ? {src: 'excel'} : {}); arr2.push(n); idx.set(k, n); add++; }
          });
          if (kind === 'prod') S.prodFile = {name: f.name, at: Date.now()};
          save(); closeModal(); goTab(kind === 'ph' ? 'p-ph' : 'p-prod'); toast('Đã thêm ' + add + (upd ? ', cập nhật ' + upd : '') + (kind === 'ph' ? ' nhà thuốc' : ' sản phẩm'));
        };
      };
      showSheet(wb.SheetNames[0]);
    };
  });
}

/* ---------- PWA ---------- */
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if ($('#p-set').classList.contains('on')) render(); });
function installApp() { if (!deferredPrompt) return; deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; render(); }); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
// nhắc sao lưu nếu lâu chưa sao lưu và đã có dữ liệu
setTimeout(() => { if ((S.ph.length + S.orders.length) > 5 && (!S.lastBackup || Date.now() - S.lastBackup > 7 * 864e5)) toast('💾 Đã hơn 7 ngày chưa sao lưu. Vào Cài đặt để sao lưu dữ liệu.'); }, 2500);
// đồng bộ giữa các tab cùng máy
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { S = Object.assign(DEF(), JSON.parse(e.newValue)); render(); } catch (err) {} } });

render();
