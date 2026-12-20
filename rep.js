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
let RV = {tab: 'tq', q: '', mcp: '', sort: 'cur', tdv: null, month: ''};
/* tháng đang xem: mặc định tháng của báo cáo mới nhất */
function selPer(D) { return D.months.includes(RV.month) ? RV.month : D.reps[D.reps.length - 1].period; }
function monthPicker(D) {
  const per = selPer(D); const has = new Set(D.months); const repM = new Set(D.reps.map(r => r.period));
  const years = [...new Set(D.months.map(m => m.slice(0, 4)))].sort().reverse();
  return `<div class="card"><h2>Chọn tháng</h2>${years.map(y => `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><b style="width:44px">${y}</b><div class="chips">${Array.from({length: 12}, (_, i) => { const m = y + '-' + pad(i + 1); const ok = has.has(m);
    return `<button type="button" class="chip ${m === per ? 'on' : ''}" ${ok ? `onclick="RV.month='${m}';render()"` : 'disabled style="opacity:.35;cursor:default"'} title="${ok ? (repM.has(m) ? 'Có doanh số và chỉ số làm việc' : 'Có doanh số') : 'Chưa có dữ liệu'}">T${i + 1}${repM.has(m) ? ' •' : ''}</button>`; }).join('')}</div></div>`).join('')}
    <p class="m" style="margin:8px 0 0">Dấu • là tháng có đủ chỉ số làm việc (tháng của file báo cáo). Tháng khác chỉ có doanh số lấy từ cột các tháng trước trong báo cáo.</p></div>`;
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
  const per = selPer(D), prev = mAdd(per, -1); const r = D.reps.find(x => x.period === per); const tdvName = (D.reps[0] || {}).tdv || '';
  const tot = m => D.K.reduce((s, k) => s + (k.m[m] || 0), 0);
  const cur = tot(per), pv = tot(prev);
  const buyers = D.K.filter(k => k.m[per] > 0).length;
  const td = D.TD[per] || {};
  const trend = D.months.map(m => [mLabel(m).replace('Tháng ', 'T'), tot(m)]);
  const tdm = Object.keys(D.TD).sort();
  $('#rpv').innerHTML = `
  <div class="hero-sum"><div style="font-size:12px;opacity:.8;text-transform:uppercase;letter-spacing:.06em;font-weight:700">${esc(tdvName)} · ${mLabel(per)}</div>
    <div class="big">${money(cur)}</div><div style="font-size:13px;opacity:.9">Doanh số tháng ${+per.slice(5)} ${pctTxt(cur, pv) != null ? `· <b>${cur >= pv ? '▲' : '▼'} ${Math.abs(pctTxt(cur, pv))}%</b> so với tháng trước` : ''}</div>
    <div class="tiles"><div><b>${td.tdP ?? '–'}</b><span>Điểm Tái đơn · ${moneyS(td.tdV || 0)}</span></div><div><b>${td.mmP ?? '–'}</b><span>Điểm Mở mới · ${moneyS(td.mmV || 0)}</span></div>
    <div><b>${buyers}/${D.K.length}</b><span>KH có đơn tháng này</span></div><div><b>${moneyS(D.months.filter(m => m.slice(0, 4) === per.slice(0, 4) && m <= per).reduce((s, m) => s + tot(m), 0))}</b><span>Lũy kế từ đầu năm ${per.slice(0, 4)}</span></div></div></div>
  <div class="card"><h2>Chỉ số làm việc ${mLabel(per)}</h2>${!r ? `<p class="m" style="margin:0">Chưa có file báo cáo ${mLabel(per).toLowerCase()} nên chưa có chỉ số làm việc. Tải file báo cáo tháng này để xem.</p>` : ''}<div class="fgrid">${(r ? r.comp : []).map(([l, v]) => { const f = compFlag(l, v); return `<div class="alert ${f}" style="margin:0;cursor:default${f ? '' : ';--k:var(--line)'}"><span style="flex:1">${esc(l)}</span><b>${esc(v)}</b></div>`; }).join('')}</div>
</div>
  <div class="card"><h2>Tái đơn & Mở mới theo tháng</h2><div class="scroll"><table><thead><tr><th>Tháng</th><th class="r">Điểm Tái đơn</th><th class="r">DT Tái đơn</th><th class="r">Điểm Mở mới</th><th class="r">DT Mở mới</th></tr></thead>
    <tbody>${tdm.map(m => `<tr><td>${mLabel(m)}</td><td class="r">${D.TD[m].tdP ?? ''}</td><td class="r">${money(D.TD[m].tdV || 0)}</td><td class="r">${D.TD[m].mmP ?? ''}</td><td class="r">${money(D.TD[m].mmV || 0)}</td></tr>`).join('')}</tbody></table></div>
    <h3>Điểm Tái đơn</h3>${bars(tdm.map(m => [mShort(m), D.TD[m].tdP || 0]), v => v, 12)}<h3>Điểm Mở mới</h3>${bars(tdm.map(m => [mShort(m), D.TD[m].mmP || 0]), v => v, 12)}</div>
  <div class="card"><h2>Doanh số các tháng năm ${per.slice(0, 4)}</h2><div class="scroll"><table><thead><tr><th>Tháng</th><th class="r">Doanh số</th><th class="r">So tháng trước</th><th class="r">KH có đơn</th><th class="r">Điểm Tái đơn</th><th class="r">Điểm Mở mới</th><th class="r">Tỉ lệ ghé thăm</th></tr></thead>
    <tbody>${D.months.filter(m => m.slice(0, 4) === per.slice(0, 4)).map(m => { const rr = D.reps.find(x => x.period === m); const g = rr && rr.comp.find(c => /ghe tham/.test(norm(c[0])) && /ty le|ti le/.test(norm(c[0]))); const t = D.TD[m] || {};
      return `<tr style="cursor:pointer;${m === per ? 'background:color-mix(in srgb,var(--pri) 12%,transparent);font-weight:700' : ''}" onclick="RV.month='${m}';render()"><td>${mLabel(m)}${rr ? ' •' : ''}</td><td class="r">${money(tot(m))}</td><td class="r">${D.months.includes(mAdd(m, -1)) ? chg(tot(m), tot(mAdd(m, -1))) : ''}</td><td class="r">${D.K.filter(k => k.m[m] > 0).length}</td><td class="r">${t.tdP ?? ''}</td><td class="r">${t.mmP ?? ''}</td><td class="r">${g ? esc(g[1]) : ''}</td></tr>`; }).join('')}
    <tr style="font-weight:700"><td>Cộng</td><td class="r">${money(D.months.filter(m => m.slice(0, 4) === per.slice(0, 4)).reduce((a, m) => a + tot(m), 0))}</td><td colspan="5"></td></tr></tbody></table></div>
    <p class="m">Bấm một dòng để xem tháng đó.</p>${bars(trend, moneyS, 24)}</div>`;
}
function khRow(k, per) {
  const prev = mAdd(per, -1); const six = mRange(per, 6).reduce((s, m) => s + (k.m[m] || 0), 0);
  const last = Object.keys(k.m).filter(m => k.m[m] > 0).sort().pop();
  return {k, cur: k.m[per] || 0, prev: k.m[prev] || 0, six, last, nsp: Object.values(k.sp).filter(s => s.m[per] > 0).length};
}
function repKH(D) {
  const per = selPer(D);
  const mcps = [...new Set(D.K.map(k => k.mcp))].sort();
  let L = D.K.filter(k => (!RV.mcp || k.mcp === RV.mcp) && (!RV.q || norm(k.ten + ' ' + k.kh).includes(norm(RV.q)))).map(k => khRow(k, per));
  const sorts = {cur: (a, b) => b.cur - a.cur, six: (a, b) => b.six - a.six, ds25: (a, b) => b.k.ds25 - a.k.ds25, down: (a, b) => (a.cur - a.prev) - (b.cur - b.prev), name: (a, b) => a.k.ten.localeCompare(b.k.ten, 'vi')};
  L.sort(sorts[RV.sort] || sorts.cur);
  $('#rpv').innerHTML = `<div class="ctl"><input id="rkq" placeholder="Tìm tên hoặc mã khách hàng" value="${esc(RV.q)}">
    <select id="rkm"><option value="">Tất cả tuyến</option>${mcps.map(m => `<option ${m === RV.mcp ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
    <select id="rks">${[['cur', 'DS tháng ' + (+per.slice(5)) + ' cao nhất'], ['six', 'DS 6 tháng cao nhất'], ['ds25', 'DS 2025 cao nhất'], ['down', 'Giảm mạnh nhất'], ['name', 'Tên A–Z']].map(([k, l]) => `<option value="${k}" ${RV.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="card"><p class="m" style="margin:0 0 4px">${L.length} khách hàng · DS tháng ${+per.slice(5)}: <b>${money(L.reduce((s, x) => s + x.cur, 0))}</b></p>
  ${L.map(x => `<div class="row" style="cursor:pointer" onclick="repKHD('${esc(x.k.kh)}')"><div class="main">
    <div class="t"><span class="pill">${esc(x.k.mcp)}</span> ${esc(x.k.ten)} ${x.k.tai[per] ? `<span class="pill" style="background:#ffe7a3;color:#0f2530">Tái đơn ${x.k.tai[per].length}</span>` : ''} ${x.k.mo[per] ? `<span class="pill" style="background:#cfe6f7;color:#0f2530">Mở mới ${x.k.mo[per].length}</span>` : ''}</div>
    <div class="m">${esc(x.k.kh)} · DS 2024 ${moneyS(x.k.ds24)} · DS 2025 ${moneyS(x.k.ds25)} · 6 tháng ${moneyS(x.six)}</div>
    <div class="m">Tháng ${+per.slice(5)}: <b style="color:var(--ink)">${money(x.cur)}</b> ${x.cur || x.prev ? chg(x.cur, x.prev) : ''} · ${x.nsp} SP${!x.cur && x.last ? ' · lần mua cuối ' + mLabel(x.last).toLowerCase() : ''}</div></div></div>`).join('') || '<div class="empty">Không có khách hàng.</div>'}</div>`;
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
function repSP(D) {
  const per = selPer(D); const ms = mRange(selPer(D), 6); const P = {};
  D.K.forEach(k => Object.values(k.sp).forEach(s => { const o = P[s.sp] = P[s.sp] || {tsp: s.tsp, sp: s.sp, cur: 0, six: 0, nb: 0, ever: 0, tai: 0, mo: 0}; if ((k.tai[per] || []).includes(s.tsp)) o.tai++; if ((k.mo[per] || []).includes(s.tsp)) o.mo++; o.cur += s.m[per] || 0; o.six += ms.reduce((a, m) => a + (s.m[m] || 0), 0); if (s.m[per] > 0) o.nb++; if (ms.some(m => s.m[m] > 0)) o.ever++; }));
  const L = Object.values(P).filter(o => o.six > 0 && (!RV.q || norm(o.tsp + ' ' + o.sp).includes(norm(RV.q)))).sort((a, b) => b.cur - a.cur || b.six - a.six);
  $('#rpv').innerHTML = `<div class="ctl"><input id="rsq" placeholder="Tìm sản phẩm" value="${esc(RV.q)}"></div>
  <div class="card"><h2>Top sản phẩm tháng ${+per.slice(5)}</h2>${bars(L.filter(o => o.cur > 0).map(o => [o.tsp, o.cur]), moneyS, 12)}</div>
  <div class="card"><div class="scroll"><table><thead><tr><th>Sản phẩm</th><th class="r">Tháng ${+per.slice(5)}</th><th class="r">KH mua T${+per.slice(5)}</th><th class="r">Tái đơn</th><th class="r">Mở mới</th><th class="r">KH mua 6T</th><th class="r">DS 6 tháng</th></tr></thead>
  <tbody>${L.map(o => `<tr><td style="white-space:normal;min-width:150px">${esc(o.tsp)}<br><span class="m">${esc(o.sp)}</span></td><td class="r">${moneyS(o.cur)}</td><td class="r">${o.nb}</td><td class="r" style="background:${o.tai ? '#ffe7a3' : ''};color:${o.tai ? '#0f2530' : ''}">${o.tai || ''}</td><td class="r" style="background:${o.mo ? '#cfe6f7' : ''};color:${o.mo ? '#0f2530' : ''}">${o.mo || ''}</td><td class="r">${o.ever}</td><td class="r">${moneyS(o.six)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#rsq').oninput = e => { RV.q = e.target.value; const p = e.target.selectionStart; repSP(D); const i = $('#rsq'); i.focus(); i.setSelectionRange(p, p); };
}
function repMCP(D) {
  const per = selPer(D), prev = mAdd(per, -1); const ms = mRange(selPer(D), 6); const G = {};
  D.K.forEach(k => { const g = G[k.mcp] = G[k.mcp] || {mcp: k.mcp, n: 0, buy: 0, cur: 0, prev: 0, six: 0}; g.n++; if (k.m[per] > 0) g.buy++; g.cur += k.m[per] || 0; g.prev += k.m[prev] || 0; g.six += ms.reduce((a, m) => a + (k.m[m] || 0), 0); });
  const L = Object.values(G).sort((a, b) => a.mcp.localeCompare(b.mcp));
  $('#rpv').innerHTML = `<div class="card"><h2>Doanh số tháng ${+per.slice(5)} theo tuyến</h2>${bars(L.map(g => [g.mcp + (MCPW[g.mcp] != null ? ' (' + WD[MCPW[g.mcp]] + ')' : ''), g.cur]), moneyS, 12)}</div>
  <div class="card"><div class="scroll"><table><thead><tr><th>Tuyến</th><th class="r">Số KH</th><th class="r">KH có đơn</th><th class="r">Tháng ${+per.slice(5)}</th><th class="r">So T${+prev.slice(5)}</th><th class="r">6 tháng</th></tr></thead>
  <tbody>${L.map(g => `<tr style="cursor:pointer" onclick="RV.tab='kh';RV.mcp='${esc(g.mcp)}';render()"><td><b>${esc(g.mcp)}</b></td><td class="r">${g.n}</td><td class="r">${g.buy} (${Math.round(g.buy / g.n * 100)}%)</td><td class="r">${moneyS(g.cur)}</td><td class="r">${chg(g.cur, g.prev)}</td><td class="r">${moneyS(g.six)}</td></tr>`).join('')}</tbody></table></div><p class="m">Bấm một tuyến để xem danh sách khách hàng.</p></div>`;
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
  $('#rpv').innerHTML =
    blk('Khách chưa có đơn tháng ' + (+per.slice(5)), 'Có mua trong 3 tháng trước nhưng tháng này chưa có đơn, xếp theo doanh số trung bình.', lost, k => `<div class="alert bad" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b> <span class="m">· ${esc(k.mcp)}</span></span><span class="m">TB 3T ${moneyS(avg3(k))}</span></div>`)
    + blk('Khách giảm doanh số', 'Tháng này thấp hơn 70% trung bình 3 tháng trước.', down, k => `<div class="alert warn" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b> <span class="m">· ${esc(k.mcp)}</span></span><span class="m">${moneyS(k.m[per])} / TB ${moneyS(avg3(k))}</span></div>`)
    + blk('Sản phẩm cần tái đơn', 'Khách đã mua từ 2 tháng trở lên trong 6 tháng nhưng tháng này chưa lấy.', re, x => `<div class="alert info" onclick="repKHD('${esc(x.k.kh)}')"><span style="flex:1"><b>${esc(x.s.tsp)}</b> · ${esc(x.k.ten)}</span><span class="m">${x.n}/6 tháng · TB ${moneyS(x.avg)}</span></div>`)
    + blk('Khách giảm so với năm trước', 'DS 2025 thấp hơn 80% DS 2024.', yr, k => `<div class="alert warn" onclick="repKHD('${esc(k.kh)}')"><span style="flex:1"><b>${esc(k.ten)}</b></span><span class="m">${moneyS(k.ds24)} → ${moneyS(k.ds25)}</span></div>`);
}
