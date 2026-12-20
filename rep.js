/* ---------- BÁO CÁO DOANH SỐ TDV (từ file báo cáo chỉ số PDF/Excel của công ty) ---------- */
'use strict';
const PDFJS_BASE = window.PDFJS_BASE || 'vendor/pdfjs/';
let pdfjsP = null;
function loadPdfjs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfjsP) pdfjsP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS_BASE + 'pdf.min.js'; s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + 'pdf.worker.min.js'; res(window.pdfjsLib); }; s.onerror = () => { pdfjsP = null; rej(new Error('pdfjs')); }; document.head.appendChild(s); });
  return pdfjsP;
}
const mShort = m => 'T' + (+m.slice(5)) + '/' + m.slice(2, 4);
const mRange = (per, n) => { const a = []; for (let i = n - 1; i >= 0; i--) a.push(mAdd(per, -i)); return a; };
const pctTxt = (a, b) => b > 0 ? Math.round((a - b) / b * 100) : null;
const chg = (a, b) => { const p = pctTxt(a, b); return p == null ? '' : `<span class="pill ${p >= 0 ? 'ok' : 'bad'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>`; };
const MCPW = {T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, CN: 0};
let RV = {tab: 'tq', q: '', mcp: '', sort: 'cur', tdv: null, sel: []};
/* kỳ đang xem: một hoặc nhiều tháng (mặc định tháng của báo cáo mới nhất) */
function selMs(D) { const ms = (RV.sel || []).filter(m => D.months.includes(m)).sort(); return ms.length ? ms : [D.reps[D.reps.length - 1].period]; }
function selPer(D) { const ms = selMs(D); return ms[ms.length - 1]; }
const isRun = ms => ms.every((m, i) => !i || mAdd(ms[i - 1], 1) === m);
function prevMs(ms) { return isRun(ms) ? ms.map(m => mAdd(m, -ms.length)) : null; }
function selLabel(ms) {
  if (ms.length === 1) return mLabel(ms[0]);
  if (isRun(ms)) return 'T' + (+ms[0].slice(5)) + (ms[0].slice(0, 4) !== ms[ms.length - 1].slice(0, 4) ? '/' + ms[0].slice(0, 4) : '') + ' – T' + (+ms[ms.length - 1].slice(5)) + '/' + ms[ms.length - 1].slice(0, 4);
  return ms.length + ' tháng: ' + ms.map(m => 'T' + (+m.slice(5))).join(', ') + '/' + ms[ms.length - 1].slice(0, 4);
}
const sumMs = (o, ms) => ms.reduce((a, m) => a + ((o && o[m]) || 0), 0);
function togMonth(m) { const D = repData(); const cur = selMs(D); const set = new Set(RV.sel && RV.sel.length ? RV.sel : cur); set.has(m) ? set.delete(m) : set.add(m); RV.sel = [...set]; render(); }
function setRange() { const a = $('#rmf').value, b = $('#rmt').value; if (!a || !b) return; const [x, y] = a <= b ? [a, b] : [b, a]; const D = repData(); RV.sel = D.months.filter(m => m >= x && m <= y); render(); }
function quickSel(k) { const D = repData(); const last = D.months[D.months.length - 1];
  if (k === 'year') { const y = selPer(D).slice(0, 4); RV.sel = D.months.filter(m => m.startsWith(y)); }
  else if (k === 'q') { const per = selPer(D); const q0 = Math.floor((+per.slice(5) - 1) / 3) * 3 + 1; const st = per.slice(0, 4) + '-' + pad(q0); RV.sel = [st, mAdd(st, 1), mAdd(st, 2)].filter(m => D.months.includes(m)); }
  else if (k === '6') RV.sel = mRange(last, 6).filter(m => D.months.includes(m));
  else if (k === 'all') RV.sel = D.months.slice();
  else RV.sel = [];
  render(); }
function monthPicker(D) {
  const ms = selMs(D), sel = new Set(ms); const has = new Set(D.months); const repM = new Set(D.reps.map(r => r.period));
  const years = [...new Set(D.months.map(m => m.slice(0, 4)))].sort().reverse();
  const opt = v => D.months.map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${mLabel(m)}</option>`).join('');
  return `<div class="card"><h2>Chọn tháng</h2>
    <p class="m" style="margin:0 0 4px">Bấm để chọn hoặc bỏ từng tháng (chọn được nhiều tháng). Số liệu sẽ cộng dồn các tháng đã chọn.</p>
    ${years.map(y => `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><b style="width:44px">${y}</b><div class="chips">${Array.from({length: 12}, (_, i) => { const m = y + '-' + pad(i + 1); const ok = has.has(m);
    return `<button type="button" class="chip ${sel.has(m) ? 'on' : ''}" ${ok ? `onclick="togMonth('${m}')"` : 'disabled style="opacity:.35;cursor:default"'} aria-pressed="${sel.has(m)}">T${i + 1}${repM.has(m) ? ' •' : ''}</button>`; }).join('')}</div></div>`).join('')}
    <div class="ctl" style="margin-top:10px"><span class="m">Từ</span><select id="rmf">${opt(ms[0])}</select><span class="m">đến</span><select id="rmt">${opt(ms[ms.length - 1])}</select><button class="btn sm" type="button" onclick="setRange()">Chọn khoảng</button></div>
    <div class="chips"><button type="button" class="chip" onclick="quickSel('q')">Quý</button><button type="button" class="chip" onclick="quickSel('year')">Cả năm</button><button type="button" class="chip" onclick="quickSel('6')">6 tháng gần nhất</button><button type="button" class="chip" onclick="quickSel('all')">Tất cả</button><button type="button" class="chip" onclick="quickSel('')">Về tháng mới nhất</button></div>
    <p class="m" style="margin:8px 0 0">Đang xem: <b style="color:var(--ink)">${selLabel(ms)}</b>. Dấu • là tháng có chỉ số làm việc (tháng của file báo cáo).</p></div>`;
}

/* gộp dữ liệu các báo cáo của một TDV (tháng nào lấy theo báo cáo mới nhất có tháng đó) */
function repData() {
  const reps = (S.reps || []).filter(r => !RV.tdv || r.tdv === RV.tdv).sort((a, b) => a.period.localeCompare(b.period));
  const owner = {}; reps.forEach(r => mRange(r.period, 6).forEach(m => { owner[m] = r; }));
  const months = Object.keys(owner).sort();
  const K = {}, TD = {};
  reps.forEach(r => { Object.entries(r.td || {}).forEach(([m, v]) => { TD[m] = v; });
    r.lines.forEach(l => { const k = K[l.kh] = K[l.kh] || {kh: l.kh, ten: l.ten, mcp: l.mcp, ds24: 0, ds25: 0, m: {}, sp: {}, tai: {}, mo: {}};
      k.ten = l.ten; k.mcp = l.mcp; k.ds24 = l.ds24; k.ds25 = l.ds25;
      const s = k.sp[l.sp] = k.sp[l.sp] || {sp: l.sp, tsp: l.tsp, m: {}}; s.tsp = l.tsp;
      Object.entries(l.m).forEach(([m, v]) => { if (owner[m] === r) { s.m[m] = (s.m[m] || 0) + v; } });
      if (l.tai) { (k.tai[r.period] = k.tai[r.period] || []).push(l.tsp); } if (l.mo) { (k.mo[r.period] = k.mo[r.period] || []).push(l.tsp); } }); });
  Object.values(K).forEach(k => { k.m = {}; Object.values(k.sp).forEach(s => Object.entries(s.m).forEach(([m, v]) => { k.m[m] = (k.m[m] || 0) + v; })); });
  return {reps, months, K: Object.values(K), TD};
}
function compFlag(label, val) {
  const l = norm(label), v = String(val || ''); const n = numIn(v.replace('(', '-')) ;
  if (/chua thuc hien|khong/.test(norm(v))) return 'bad';
  if (/ty le ghe tham|ti le ghe tham/.test(l)) return n < 90 ? 'bad' : n < 95 ? 'warn' : 'ok';
  if (/tra loi dung/.test(l) && /%/.test(v)) return n < 80 ? 'bad' : n < 90 ? 'warn' : 'ok';
  if (/call khong th/.test(l)) return n < 0 || /\(/.test(v) ? 'bad' : 'ok';
  if (/tre|call<|nghi|phep|khong lam|tra loi sai/.test(l)) return n > 0 ? 'warn' : 'ok';
  if (/da thuc hien|hoan thanh/.test(norm(v))) return 'ok';
  return '';
}
/* gộp chỉ số làm việc của nhiều tháng: số đếm cộng lại, tỉ lệ / thời gian TB lấy trung bình, chữ lấy tháng mới nhất */
function compAgg(reps) {
  if (reps.length === 1) return reps[0].comp.map(([l, v]) => [l, v, '']);
  /* cùng chỉ số nhưng tên đổi giữa các tháng (vd "Phép TCHC" → "Ngày nghỉ TCHC", "Call<40% KP" → "Call<50% KP") */
  const ck = l => norm(l).replace(/^phep tchc/, 'ngay nghi tchc').replace(/call<\d+% ?kp/, 'call<kp');
  const keys = [], name = {}; reps.forEach(r => r.comp.forEach(([l]) => { const k = ck(l); if (!keys.includes(k)) keys.push(k); name[k] = l; }));
  return keys.map(k => { const l = name[k];
    const vals = reps.map(r => (r.comp.find(c => ck(c[0]) === k) || [])[1]).filter(v => v != null && v !== '');
    const nums = vals.map(v => String(v).trim()).filter(v => /^\(?-?[\d.,]+\)?%?$/.test(v));
    if (!nums.length || nums.length < vals.length) return [l, vals[vals.length - 1] || '', 'tháng mới nhất'];
    const pct = nums.some(v => v.includes('%')); const avg = pct || /tgtb|thoi gian|ty le|ti le/.test(norm(l));
    const n = nums.map(v => (/^\(.*\)$/.test(v) ? -1 : 1) * numIn(v.replace(/[()%]/g, '').replace(',', '.').replace(/\.(?=\d{3})/g, '')));
    const t = n.reduce((a, b) => a + b, 0);
    if (avg) { const x = t / n.length; return [l, (pct ? Math.round(x) + '%' : x.toLocaleString('vi-VN', {maximumFractionDigits: 1})), 'TB ' + n.length + ' tháng']; }
    return [l, String(Math.round(t)), 'cộng ' + n.length + ' tháng'];
  });
}
R['p-rep'] = function () {
  const tdvs = [...new Set((S.reps || []).map(r => r.tdv || '(không tên)'))];
  if (RV.tdv && !tdvs.includes(RV.tdv)) RV.tdv = null;
  if (RV.tdv == null && tdvs.length) RV.tdv = tdvs[0];
  const D = repData(); const reps = D.reps;
  const head = `<div class="card"><h2>Báo cáo doanh số TDV</h2>
    ${(S.reps || []).length ? `<p class="m" style="margin:0 0 6px">Đã tải ${(S.reps || []).length} báo cáo: ${(S.reps || []).slice().sort((a, b) => a.period.localeCompare(b.period)).map(r => `<span class="pill">${esc(mLabel(r.period))}${tdvs.length > 1 ? ' · ' + esc(r.tdv) : ''} <button class="del" style="font-size:13px" aria-label="Xóa báo cáo" onclick="confirmTap('rp${r.id}',()=>{S.reps=S.reps.filter(x=>x.id!=='${r.id}');save();render()})">×</button></span>`).join(' ')}</p>`
      : '<p class="m" style="margin-top:0">Tải file "Chỉ số tuân thủ & Bảng chỉ số SP OTC" hằng tháng (PDF hoặc Excel). Tải nhiều tháng để xem xu hướng, mỗi file thay thế file cùng tháng.</p>'}
    <div class="ctl"><label class="btn" style="cursor:pointer">⬆ Tải báo cáo (PDF/Excel)<input type="file" id="rpf" accept=".pdf,.xlsx,.xls" multiple hidden></label>
    ${tdvs.length > 1 ? `<select id="rpt">${tdvs.map(t => `<option ${t === RV.tdv ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
    ${D.K.length ? `<button class="btn ghost" type="button" onclick="repSyncPh()">↻ Đồng bộ ${D.K.length} KH vào Nhà thuốc</button>` : ''}</div>
    <p class="m" id="rpmsg" style="margin:0"></p></div>`;
  if (!reps.length) { $('#p-rep').innerHTML = head; bindRepHead(); return; }
  const tabs = [['tq', 'Tổng quan'], ['kh', 'Khách hàng'], ['sp', 'Sản phẩm'], ['mcp', 'Tuyến MCP'], ['gy', 'Gợi ý bán hàng']];
  $('#p-rep').innerHTML = head + `${monthPicker(D)}<div class="chips" style="margin-bottom:12px">${tabs.map(([k, l]) => `<button type="button" class="chip ${RV.tab === k ? 'on' : ''}" onclick="RV.tab='${k}';RV.q='';render()">${l}</button>`).join('')}</div><div id="rpv"></div>`;
  bindRepHead();
  ({tq: repTQ, kh: repKH, sp: repSP, mcp: repMCP, gy: repGY})[RV.tab](D);
};
function bindRepHead() {
  $('#rpf').onchange = e => repImport([...e.target.files]);
  if ($('#rpt')) $('#rpt').onchange = e => { RV.tdv = e.target.value; render(); };
}
async function repImport(files) {
  const msg = t => { const m = $('#rpmsg'); if (m) m.textContent = t; };
  let ok = 0, err = [];
  for (const f of files) {
    msg('Đang đọc ' + f.name + '…');
    try {
      let R;
      if (/\.pdf$/i.test(f.name)) { const lib = await loadPdfjs(); R = await ReportParse.fromPdf(new Uint8Array(await f.arrayBuffer()), lib); }
      else { if (!window.XLSX) throw new Error('xlsx'); const wb = XLSX.read(await f.arrayBuffer(), {type: 'array'}); const ws = wb.Sheets[wb.SheetNames[0]]; R = ReportParse.fromRows(XLSX.utils.sheet_to_json(ws, {header: 1, defval: '', raw: true}), f.name); }
      if (!R.lines.length || !R.period) throw new Error('empty');
      S.reps = (S.reps || []).filter(r => !(r.period === R.period && r.tdv === R.tdv));
      S.reps.push(Object.assign({id: uid(), file: f.name, at: Date.now()}, R)); ok++;
      RV.tdv = R.tdv;
    } catch (e) { err.push(f.name); }
  }
  save(); render();
  toast((ok ? 'Đã đọc ' + ok + ' báo cáo. ' : '') + (err.length ? 'Không đọc được: ' + err.join(', ') : ''));
}
function repSyncPh() {
  const D = repData(); let add = 0, upd = 0;
  D.K.forEach(k => {
    let p = S.ph.find(x => x.code === k.kh) || S.ph.find(x => !x.code && norm(x.name) === norm(k.ten));
    const route = MCPW[k.mcp] != null ? String(MCPW[k.mcp]) : '';
    if (p) { p.code = k.kh; if (!p.route && route) p.route = route; upd++; }
    else { S.ph.push({id: uid(), created: todayS(), code: k.kh, name: k.ten, owner: '', phone: '', addr: '', area: '', route, tier: k.ds25 >= 100e6 ? 'A' : k.ds25 >= 30e6 ? 'B' : k.ds25 > 0 ? 'C' : 'D', dob: '', note: 'MCP ' + k.mcp}); add++; }
  });
  save(); render(); toast('Đã thêm ' + add + ' nhà thuốc, cập nhật ' + upd + '. Tuyến lấy theo MCP, hạng tạm xếp theo DS 2025.');
}
function lastMonths(D, n) { return D.months.slice(-n); }
function repTQ(D) {
  const ms = selMs(D), pm = prevMs(ms), per = ms[ms.length - 1]; const tdvName = (D.reps[0] || {}).tdv || '';
  const tot = m => D.K.reduce((s, k) => s + (k.m[m] || 0), 0);
  const cur = ms.reduce((a, m) => a + tot(m), 0), pv = pm ? pm.reduce((a, m) => a + tot(m), 0) : 0;
  const buyers = D.K.filter(k => sumMs(k.m, ms) > 0).length;
  const tdHas = ms.filter(m => D.TD[m]); const td = {tdP: 0, tdV: 0, mmP: 0, mmV: 0}; tdHas.forEach(m => Object.keys(td).forEach(x => { td[x] += D.TD[m][x] || 0; }));
  const trend = D.months.map(m => [mLabel(m).replace('Tháng ', 'T'), tot(m)]);
  const tdm = Object.keys(D.TD).sort(); const selSet = new Set(ms);
  const reps = D.reps.filter(r => selSet.has(r.period)); const comp = reps.length ? compAgg(reps) : [];
  const many = ms.length > 1;
  $('#rpv').innerHTML = `
  <div class="hero-sum"><div style="font-size:12px;opacity:.8;text-transform:uppercase;letter-spacing:.06em;font-weight:700">${esc(tdvName)} · ${esc(selLabel(ms))}</div>
    <div class="big">${money(cur)}</div><div style="font-size:13px;opacity:.9">Doanh số ${many ? ms.length + ' tháng' : 'tháng ' + (+per.slice(5))} ${pm && pctTxt(cur, pv) != null ? `· <b>${cur >= pv ? '▲' : '▼'} ${Math.abs(pctTxt(cur, pv))}%</b> so với ${many ? ms.length + ' tháng liền trước' : 'tháng trước'}` : ''}</div>
    <div class="tiles"><div><b>${tdHas.length ? td.tdP : '–'}</b><span>Điểm Tái đơn · ${moneyS(td.tdV)}</span></div><div><b>${tdHas.length ? td.mmP : '–'}</b><span>Điểm Mở mới · ${moneyS(td.mmV)}</span></div>
    <div><b>${buyers}/${D.K.length}</b><span>KH có đơn trong kỳ</span></div>${many ? `<div><b>${moneyS(cur / ms.length)}</b><span>Trung bình mỗi tháng</span></div>` : `<div><b>${moneyS(D.months.filter(m => m.slice(0, 4) === per.slice(0, 4) && m <= per).reduce((s, m) => s + tot(m), 0))}</b><span>Lũy kế từ đầu năm ${per.slice(0, 4)}</span></div>`}</div>
    ${many && tdHas.length < ms.length ? `<div style="font-size:12px;opacity:.85;margin-top:8px">Điểm Tái đơn/Mở mới có cho ${tdHas.length}/${ms.length} tháng đã chọn.</div>` : ''}</div>
  <div id="spbox"></div>
  <div class="card"><h2>Chỉ số làm việc ${esc(selLabel(ms))}</h2>${!reps.length ? `<p class="m" style="margin:0">Các tháng đã chọn chưa có file báo cáo nên chưa có chỉ số làm việc. Chọn tháng có dấu • hoặc tải thêm báo cáo.</p>` : many ? `<p class="m" style="margin:0 0 8px">Tổng hợp từ ${reps.length} tháng có báo cáo: ${reps.map(r => 'T' + (+r.period.slice(5))).join(', ')}. Số ngày, số lần được cộng lại; tỉ lệ và thời gian lấy trung bình.</p>` : ''}
    <div class="fgrid">${comp.map(([l, v, note]) => { const f = compFlag(l, v); return `<div class="alert ${f}" style="margin:0;cursor:default${f ? '' : ';--k:var(--line)'}"><span style="flex:1">${esc(l)}${note && many ? `<br><span class="m" style="font-size:11px">${esc(note)}</span>` : ''}</span><b>${esc(v)}</b></div>`; }).join('')}</div>
</div>
  <div class="card"><h2>Tái đơn & Mở mới theo tháng</h2><div class="scroll"><table><thead><tr><th>Tháng</th><th class="r">Điểm Tái đơn</th><th class="r">DT Tái đơn</th><th class="r">Điểm Mở mới</th><th class="r">DT Mở mới</th></tr></thead>
    <tbody>${tdm.map(m => `<tr style="${selSet.has(m) ? 'background:color-mix(in srgb,var(--pri) 12%,transparent);font-weight:700' : ''}"><td>${mLabel(m)}</td><td class="r">${D.TD[m].tdP ?? ''}</td><td class="r">${money(D.TD[m].tdV || 0)}</td><td class="r">${D.TD[m].mmP ?? ''}</td><td class="r">${money(D.TD[m].mmV || 0)}</td></tr>`).join('')}</tbody></table></div>
    <h3>Điểm Tái đơn</h3>${bars(tdm.map(m => [mShort(m), D.TD[m].tdP || 0]), v => v, 12)}<h3>Điểm Mở mới</h3>${bars(tdm.map(m => [mShort(m), D.TD[m].mmP || 0]), v => v, 12)}</div>
  <div class="card"><h2>Doanh số các tháng năm ${per.slice(0, 4)}</h2><div class="scroll"><table><thead><tr><th>Tháng</th><th class="r">Doanh số</th><th class="r">So tháng trước</th><th class="r">KH có đơn</th><th class="r">Điểm Tái đơn</th><th class="r">Điểm Mở mới</th><th class="r">Tỉ lệ ghé thăm</th></tr></thead>
    <tbody>${D.months.filter(m => m.slice(0, 4) === per.slice(0, 4)).map(m => { const rr = D.reps.find(x => x.period === m); const g = rr && rr.comp.find(c => /ghe tham/.test(norm(c[0])) && /ty le|ti le/.test(norm(c[0]))); const t = D.TD[m] || {};
      return `<tr style="cursor:pointer;${selSet.has(m) ? 'background:color-mix(in srgb,var(--pri) 12%,transparent);font-weight:700' : ''}" onclick="togMonth('${m}')"><td>${mLabel(m)}${rr ? ' •' : ''}</td><td class="r">${money(tot(m))}</td><td class="r">${D.months.includes(mAdd(m, -1)) ? chg(tot(m), tot(mAdd(m, -1))) : ''}</td><td class="r">${D.K.filter(k => k.m[m] > 0).length}</td><td class="r">${t.tdP ?? ''}</td><td class="r">${t.mmP ?? ''}</td><td class="r">${g ? esc(g[1]) : ''}</td></tr>`; }).join('')}
    <tr style="font-weight:700"><td>Cộng</td><td class="r">${money(D.months.filter(m => m.slice(0, 4) === per.slice(0, 4)).reduce((a, m) => a + tot(m), 0))}</td><td colspan="5"></td></tr></tbody></table></div>
    <p class="m">Bấm một dòng để chọn hoặc bỏ tháng đó.</p>${bars(trend, moneyS, 24)}</div>`;
  repSP(D, "#spbox");
}
function khRow(k, ms, pm) {
  const per = ms[ms.length - 1]; const six = mRange(per, 6).reduce((s, m) => s + (k.m[m] || 0), 0);
  const last = Object.keys(k.m).filter(m => k.m[m] > 0).sort().pop();
  const nt = ms.reduce((a, m) => a + ((k.tai[m] || []).length), 0), nm = ms.reduce((a, m) => a + ((k.mo[m] || []).length), 0);
  return {k, cur: sumMs(k.m, ms), prev: pm ? sumMs(k.m, pm) : 0, six, last, nt, nm, nsp: Object.values(k.sp).filter(s => sumMs(s.m, ms) > 0).length};
}
function repKH(D) {
  const ms = selMs(D), pm = prevMs(ms), per = ms[ms.length - 1]; const lb = ms.length > 1 ? 'kỳ chọn' : 'tháng ' + (+per.slice(5));
  const mcps = [...new Set(D.K.map(k => k.mcp))].sort();
  let L = D.K.filter(k => (!RV.mcp || k.mcp === RV.mcp) && (!RV.q || norm(k.ten + ' ' + k.kh).includes(norm(RV.q)))).map(k => khRow(k, ms, pm));
  const sorts = {cur: (a, b) => b.cur - a.cur, six: (a, b) => b.six - a.six, ds25: (a, b) => b.k.ds25 - a.k.ds25, down: (a, b) => (a.cur - a.prev) - (b.cur - b.prev), name: (a, b) => a.k.ten.localeCompare(b.k.ten, 'vi')};
  L.sort(sorts[RV.sort] || sorts.cur);
  $('#rpv').innerHTML = `<div class="ctl"><input id="rkq" placeholder="Tìm tên hoặc mã khách hàng" value="${esc(RV.q)}">
    <select id="rkm"><option value="">Tất cả tuyến</option>${mcps.map(m => `<option ${m === RV.mcp ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
    <select id="rks">${[['cur', 'DS ' + lb + ' cao nhất'], ['six', 'DS 6 tháng cao nhất'], ['ds25', 'DS 2025 cao nhất'], ['down', 'Giảm mạnh nhất'], ['name', 'Tên A–Z']].map(([k, l]) => `<option value="${k}" ${RV.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="card"><p class="m" style="margin:0 0 4px">${L.length} khách hàng · DS ${esc(selLabel(ms))}: <b>${money(L.reduce((s, x) => s + x.cur, 0))}</b></p>
  ${L.map(x => `<div class="row" style="cursor:pointer" onclick="repKHD('${esc(x.k.kh)}')"><div class="main">
    <div class="t"><span class="pill">${esc(x.k.mcp)}</span> ${esc(x.k.ten)} ${x.nt ? `<span class="pill" style="background:#ffe7a3;color:#0f2530">Tái đơn ${x.nt}</span>` : ''} ${x.nm ? `<span class="pill" style="background:#cfe6f7;color:#0f2530">Mở mới ${x.nm}</span>` : ''}</div>
    <div class="m">${esc(x.k.kh)} · DS 2024 ${moneyS(x.k.ds24)} · DS 2025 ${moneyS(x.k.ds25)} · 6 tháng ${moneyS(x.six)}</div>
    <div class="m">${ms.length > 1 ? 'Kỳ chọn' : 'Tháng ' + (+per.slice(5))}: <b style="color:var(--ink)">${money(x.cur)}</b> ${pm && (x.cur || x.prev) ? chg(x.cur, x.prev) : ''} · ${x.nsp} SP${!x.cur && x.last ? ' · lần mua cuối ' + mLabel(x.last).toLowerCase() : ''}</div></div></div>`).join('') || '<div class="empty">Không có khách hàng.</div>'}</div>`;
  $('#rkq').oninput = e => { RV.q = e.target.value; const p = e.target.selectionStart; repKH(D); const i = $('#rkq'); i.focus(); i.setSelectionRange(p, p); };
  $('#rkm').onchange = e => { RV.mcp = e.target.value; repKH(D); };
  $('#rks').onchange = e => { RV.sort = e.target.value; repKH(D); };
}
function repKHD(kh) {
  const D = repData(); const k = D.K.find(x => x.kh === kh); if (!k) return; const per = selPer(D);
  const ms = mRange(selPer(D), 6); const sps = Object.values(k.sp).map(s => Object.assign({t: ms.reduce((a, m) => a + (s.m[m] || 0), 0)}, s)).filter(s => s.t > 0).sort((a, b) => b.t - a.t);
  const miss = sps.filter(s => !s.m[per] && ms.filter(m => s.m[m] > 0).length >= 2);
  modal(k.ten, `<p class="m" style="margin-top:0">Mã KH ${esc(k.kh)} · Tuyến ${esc(k.mcp)} · DS 2024 ${money(k.ds24)} · DS 2025 ${money(k.ds25)}</p>
    <h3>Doanh số theo tháng</h3>${bars(D.months.map(m => [mShort(m), k.m[m] || 0]), moneyS, 24)}
    ${miss.length ? `<h3>Gợi ý tái đơn tháng ${+per.slice(5)}</h3><p class="m" style="margin-top:0">Sản phẩm khách đã mua từ 2 tháng trở lên trong 6 tháng nhưng tháng này chưa lấy:</p>${miss.map(s => `<div class="alert warn" style="cursor:default"><span style="flex:1">${esc(s.tsp)}</span><span class="m">${ms.filter(m => s.m[m] > 0).length}/6 tháng · TB ${moneyS(s.t / ms.filter(m => s.m[m] > 0).length)}</span></div>`).join('')}` : ''}
    ${k.tai[per] ? `<h3>Tái đơn tháng ${+per.slice(5)} (${k.tai[per].length} SP)</h3><div class="chips">${k.tai[per].map(t => `<span class="pill" style="background:#ffe7a3;color:#0f2530">${esc(t)}</span>`).join('')}</div>` : ''}${k.mo[per] ? `<h3>Mở mới tháng ${+per.slice(5)} (${k.mo[per].length} SP)</h3><div class="chips">${k.mo[per].map(t => `<span class="pill" style="background:#cfe6f7;color:#0f2530">${esc(t)}</span>`).join('')}</div>` : ''}
    <h3>Sản phẩm 6 tháng</h3><div class="scroll"><table><thead><tr><th>Sản phẩm</th>${ms.map(m => `<th class="r">${mShort(m)}</th>`).join('')}<th class="r">Tổng</th></tr></thead>
    <tbody>${sps.map(s => { const c = (k.mo[per] || []).includes(s.tsp) ? 'background:#cfe6f7;color:#0f2530' : (k.tai[per] || []).includes(s.tsp) ? 'background:#ffe7a3;color:#0f2530' : ''; return `<tr><td style="white-space:normal;min-width:140px;${c}">${esc(s.tsp)}</td>${ms.map(m => `<td class="r">${s.m[m] ? moneyS(s.m[m]) : ''}</td>`).join('')}<td class="r"><b>${moneyS(s.t)}</b></td></tr>`; }).join('')}</tbody></table></div><p class="m"><span class="pill" style="background:#ffe7a3;color:#0f2530">Vàng</span> Tái đơn T${+per.slice(5)} · <span class="pill" style="background:#cfe6f7;color:#0f2530">Xanh</span> Mở mới T${+per.slice(5)} (khách lấy lần đầu)</p>
    <div class="ctl"><button class="btn ghost" type="button" onclick="repToOrder('${esc(k.kh)}')">🛒 Tạo đơn từ gợi ý</button></div>`);
}
function repToOrder(kh) {
  const D = repData(); const k = D.K.find(x => x.kh === kh); const per = selPer(D); const ms = mRange(selPer(D), 6);
  let p = S.ph.find(x => x.code === kh) || S.ph.find(x => norm(x.name) === norm(k.ten));
  if (!p) { p = {id: uid(), created: todayS(), code: kh, name: k.ten, owner: '', phone: '', addr: '', area: '', route: MCPW[k.mcp] != null ? String(MCPW[k.mcp]) : '', tier: 'C', dob: '', note: 'MCP ' + k.mcp}; S.ph.push(p); save(); }
  closeModal(); orderForm(null, p.id);
  const miss = Object.values(k.sp).filter(s => !s.m[per] && ms.filter(m => s.m[m] > 0).length >= 2);
  setTimeout(() => miss.forEach(s => { const pr = S.prods.find(x => x.code === s.sp || norm(x.name) === norm(s.tsp)); const q = $('#osq'); if (!q) return; q.value = pr ? pr.name : s.tsp; q.dispatchEvent(new Event('input')); const b = pr ? document.querySelector(`#osl .pitem[data-id="${pr.id}"]`) : document.querySelector('#osl .pitem[data-free]'); if (b) b.click(); }), 50);
}
const SPC = ['#13878f', '#f2a13b', '#7a6ff0', '#21a06b', '#d6453a', '#2f7fc1', '#c2569b', '#8a6d3b'];
let spAll = false;
function spAgg(D, sel) {
  const P = {};
  D.K.forEach(k => Object.values(k.sp).forEach(s => { const v = sumMs(s.m, sel); if (!v) return;
    const o = P[s.sp] = P[s.sp] || {sp: s.sp, tsp: s.tsp, v: 0, kh: 0, tai: 0, mo: 0}; o.v += v; o.kh++;
    sel.forEach(m => { if ((k.tai[m] || []).includes(s.tsp)) o.tai++; if ((k.mo[m] || []).includes(s.tsp)) o.mo++; }); }));
  return Object.values(P).sort((a, b) => b.v - a.v);
}
function repSP(D, target) {
  const sel = selMs(D); const L0 = spAgg(D, sel); const tot = L0.reduce((a, o) => a + o.v, 0);
  const L = L0.filter(o => !RV.q || norm(o.tsp + ' ' + o.sp).includes(norm(RV.q)));
  const show = spAll || RV.q ? L : L.slice(0, 6);
  const box = target ? $(target) : $('#rpv');
  box.innerHTML = `<div class="card"><h2>Doanh số theo thuốc, ${esc(selLabel(sel))}</h2>
    <p class="m" style="margin-top:0">Tổng doanh số <b style="color:var(--ink)">${money(tot)}</b> · ${L0.length} thuốc. Bấm vào thẻ thuốc để xem khách hàng đã mua và doanh số từng tháng. Chọn nhiều tháng ở mục Chọn tháng để cộng dồn.</p>
    <input id="rsq" placeholder="Tìm thuốc theo tên hoặc mã" value="${esc(RV.q)}" style="margin-bottom:10px">
    <div class="dcards">${show.map((o, i) => { const c = SPC[L0.indexOf(o) % SPC.length]; const pct = tot ? o.v / tot * 100 : 0; return `<div class="dcard" style="--c:${c}" role="button" tabindex="0" onclick="spDetail('${esc(o.sp)}')" onkeydown="if(event.key==='Enter')spDetail('${esc(o.sp)}')">
      <div class="dtop"><i class="ddot"></i><div class="dname">${esc(o.tsp)}<small>Mã ${esc(o.sp)}</small></div></div>
      <div class="dnum">${moneyS(o.v)}</div>
      <div class="dbar"><i style="width:${Math.max(pct, 1.5)}%"></i></div>
      <div class="dmeta"><span>${pct < 1 ? pct.toFixed(1) : Math.round(pct)}% doanh số</span><span>${o.kh} khách hàng</span></div>
      <div class="dmeta">${o.tai ? `<span><b style="color:#a26a00">${o.tai}</b> lượt Tái đơn</span>` : '<span></span>'}${o.mo ? `<span><b style="color:#2f7fc1">${o.mo}</b> lượt Mở mới</span>` : ''}</div></div>`; }).join('') || '<div class="empty">Không có thuốc phù hợp.</div>'}</div>
    ${!RV.q && L.length > 6 ? `<button class="fold-btn" type="button" onclick="spAll=!spAll;repSP(repData()${target ? `,'${target}'` : ''})">${spAll ? 'Thu gọn ▴' : 'Xem thêm ' + (L.length - 6) + ' thuốc ▾'}</button>` : ''}</div>`;
  $('#rsq').oninput = e => { RV.q = e.target.value; const p = e.target.selectionStart; repSP(D, target); const i = $('#rsq'); i.focus(); i.setSelectionRange(p, p); };
}
function spDetail(sp) {
  const D = repData(); const sel = selMs(D);
  const rows = []; let tsp = '';
  D.K.forEach(k => { const s = k.sp[sp]; if (!s) return; tsp = s.tsp; const v = sumMs(s.m, sel); if (!v) return;
    rows.push({k, s, v, tai: sel.some(m => (k.tai[m] || []).includes(s.tsp)), mo: sel.some(m => (k.mo[m] || []).includes(s.tsp))}); });
  rows.sort((a, b) => b.v - a.v);
  const tot = rows.reduce((a, r) => a + r.v, 0); const allTot = spAgg(D, sel).reduce((a, o) => a + o.v, 0);
  const mT = sel.map(m => rows.reduce((a, r) => a + (r.s.m[m] || 0), 0)); const mx = Math.max(...mT, 1);
  const idx = spAgg(D, sel).findIndex(o => o.sp === sp); const c = SPC[(idx < 0 ? 0 : idx) % SPC.length];
  modal(tsp || sp, `<div style="--c:${c}"><p class="m" style="margin-top:0">Mã ${esc(sp)} · ${esc(selLabel(sel))} · xếp hạng #${idx + 1} trong ${spAgg(D, sel).length} thuốc</p>
    <div class="kpis"><div class="kpi" style="--k:${c}"><b>${moneyS(tot)}</b><span>Tổng doanh số</span></div><div class="kpi"><b>${allTot ? (tot / allTot * 100).toFixed(1) : 0}%</b><span>Tỉ trọng doanh số</span></div><div class="kpi"><b>${rows.length}</b><span>Khách hàng mua</span></div><div class="kpi"><b>${rows.length ? moneyS(tot / rows.length) : 0}</b><span>TB mỗi khách</span></div></div>
    ${sel.length > 1 ? `<h3>Doanh số từng tháng</h3><div style="display:flex;align-items:flex-end;gap:4px;height:110px;border-bottom:1px solid var(--line)">${sel.map((m, i) => `<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><span style="font-size:9.5px;color:var(--mut);white-space:nowrap">${mT[i] ? moneyS(mT[i]).replace(' ', '') : ''}</span><i style="display:block;width:75%;max-width:34px;height:${Math.max(mT[i] / mx * 85, mT[i] ? 2 : 0)}px;background:${c};border-radius:5px 5px 1px 1px"></i></div>`).join('')}</div>
      <div style="display:flex;gap:4px">${sel.map(m => `<span style="flex:1;text-align:center;font-size:11px;color:var(--mut)">${mShort(m)}</span>`).join('')}</div>` : ''}
    <h3>Khách hàng mua (${rows.length})</h3>
    <div class="scroll" style="max-height:60vh"><table class="mtab"><thead><tr><th>#</th><th>Khách hàng</th>${sel.map(m => `<th class="r">${mShort(m)}</th>`).join('')}<th class="r">Tổng</th><th class="r">%</th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr><td class="m">${i + 1}</td><td style="white-space:normal;min-width:150px;${r.mo ? 'background:#cfe6f7;color:#0f2530' : r.tai ? 'background:#ffe7a3;color:#0f2530' : ''}"><b>${esc(r.k.ten)}</b><br><span class="m">${esc(r.k.kh)} · ${esc(r.k.mcp)}</span></td>${sel.map(m => `<td class="r">${r.s.m[m] ? money(r.s.m[m]).replace(' đ', '') : ''}</td>`).join('')}<td class="r"><b>${money(r.v).replace(' đ', '')}</b></td><td class="r">${tot ? Math.round(r.v / tot * 100) : 0}%</td></tr>`).join('')}
    <tr class="mtot" style="font-weight:800"><td></td><td>Tổng cộng</td>${mT.map(v => `<td class="r">${v ? money(v).replace(' đ', '') : ''}</td>`).join('')}<td class="r">${money(tot).replace(' đ', '')}</td><td class="r">100%</td></tr></tbody></table></div>
    <p class="m">Đơn vị: đồng. <span class="pill" style="background:#ffe7a3;color:#0f2530">Vàng</span> khách Tái đơn thuốc này · <span class="pill" style="background:#cfe6f7;color:#0f2530">Xanh</span> khách Mở mới (lấy lần đầu) trong kỳ.</p></div>`);
}
function repMCP(D) {
  const sel = selMs(D), pm = prevMs(sel), per = sel[sel.length - 1]; const ms = mRange(per, 6); const G = {}; const lb = sel.length > 1 ? 'Kỳ chọn' : 'Tháng ' + (+per.slice(5));
  D.K.forEach(k => { const g = G[k.mcp] = G[k.mcp] || {mcp: k.mcp, n: 0, buy: 0, cur: 0, prev: 0, six: 0}; g.n++; const c = sumMs(k.m, sel); if (c > 0) g.buy++; g.cur += c; g.prev += pm ? sumMs(k.m, pm) : 0; g.six += ms.reduce((a, m) => a + (k.m[m] || 0), 0); });
  const L = Object.values(G).sort((a, b) => a.mcp.localeCompare(b.mcp));
  $('#rpv').innerHTML = `<div class="card"><h2>Doanh số ${esc(selLabel(sel))} theo tuyến</h2>${bars(L.map(g => [g.mcp + (MCPW[g.mcp] != null ? ' (' + WD[MCPW[g.mcp]] + ')' : ''), g.cur]), moneyS, 12)}</div>
  <div class="card"><div class="scroll"><table><thead><tr><th>Tuyến</th><th class="r">Số KH</th><th class="r">KH có đơn</th><th class="r">${lb}</th><th class="r">So kỳ trước</th><th class="r">6 tháng</th></tr></thead>
  <tbody>${L.map(g => `<tr style="cursor:pointer" onclick="RV.tab='kh';RV.mcp='${esc(g.mcp)}';render()"><td><b>${esc(g.mcp)}</b></td><td class="r">${g.n}</td><td class="r">${g.buy} (${Math.round(g.buy / g.n * 100)}%)</td><td class="r">${moneyS(g.cur)}</td><td class="r">${pm ? chg(g.cur, g.prev) : ''}</td><td class="r">${moneyS(g.six)}</td></tr>`).join('')}</tbody></table></div><p class="m">Bấm một tuyến để xem danh sách khách hàng.</p></div>`;
}
function repGY(D) {
  const per = selPer(D); const p3 = [1, 2, 3].map(i => mAdd(per, -i)); const ms = mRange(selPer(D), 6);
  const avg3 = k => p3.reduce((s, m) => s + (k.m[m] || 0), 0) / 3;
  const lost = D.K.filter(k => !(k.m[per] > 0) && p3.some(m => k.m[m] > 0)).sort((a, b) => avg3(b) - avg3(a));
  const down = D.K.filter(k => k.m[per] > 0 && avg3(k) > 0 && k.m[per] < avg3(k) * 0.7).sort((a, b) => (avg3(b) - b.m[per]) - (avg3(a) - a.m[per]));
  const yr = D.K.filter(k => k.ds24 > 0 && k.ds25 < k.ds24 * 0.8).sort((a, b) => (b.ds24 - b.ds25) - (a.ds24 - a.ds25));
  const re = []; D.K.forEach(k => Object.values(k.sp).forEach(s => { const n = ms.filter(m => s.m[m] > 0).length; if (n >= 2 && !s.m[per]) re.push({k, s, n, avg: ms.reduce((a, m) => a + (s.m[m] || 0), 0) / n}); }));
  re.sort((a, b) => b.avg - a.avg);
  const blk = (title, sub, arr, f) => `<div class="card"><h2>${title} (${arr.length})</h2><p class="m" style="margin-top:0">${sub}</p>${arr.slice(0, 30).map(f).join('') || '<p class="m">Không có.</p>'}${arr.length > 30 ? `<p class="m">… và ${arr.length - 30} mục khác</p>` : ''}</div>`;
  $('#rpv').innerHTML = (selMs(D).length > 1 ? `<p class="m">Gợi ý tính theo tháng cuối của kỳ chọn: <b>${mLabel(per)}</b>.</p>` : '') +
    blk('Khách chưa có đơn tháng ' + (+per.slice(5)), 'Có mua trong 3 tháng trước nhưng tháng này chưa có đơn, xếp theo doanh số trung bình.', lost, k => `<div class="alert bad" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b> <span class="m">· ${esc(k.mcp)}</span></span><span class="m">TB 3T ${moneyS(avg3(k))}</span></div>`)
    + blk('Khách giảm doanh số', 'Tháng này thấp hơn 70% trung bình 3 tháng trước.', down, k => `<div class="alert warn" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b> <span class="m">· ${esc(k.mcp)}</span></span><span class="m">${moneyS(k.m[per])} / TB ${moneyS(avg3(k))}</span></div>`)
    + blk('Sản phẩm cần tái đơn', 'Khách đã mua từ 2 tháng trở lên trong 6 tháng nhưng tháng này chưa lấy.', re, x => `<div class="alert info" onclick="repKHD('${esc(x.k.kh)}')"><span style="flex:1"><b>${esc(x.s.tsp)}</b> · ${esc(x.k.ten)}</span><span class="m">${x.n}/6 tháng · TB ${moneyS(x.avg)}</span></div>`)
    + blk('Khách giảm so với năm trước', 'DS 2025 thấp hơn 80% DS 2024.', yr, k => `<div class="alert warn" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b></span><span class="m">${moneyS(k.ds24)} → ${moneyS(k.ds25)}</span></div>`);
}
