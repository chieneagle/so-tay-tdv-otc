/* ---------- TỔNG HỢP: gom dữ liệu từ Báo cáo DS, Công nợ, Đơn hàng, Lịch thăm, Ghi chú ---------- */
'use strict';
let sumPicked = false;
function sumCollect(m) {
  const t = todayS();
  const D = (S.reps || []).length ? repData() : null;
  const hasRep = D && D.months.includes(m);
  const repTot = mm => D ? D.K.reduce((a, k) => a + (k.m[mm] || 0), 0) : 0;
  const app = monthStats(m), appPrev = monthStats(mAdd(m, -1));
  const rev = hasRep ? repTot(m) : app.rev;
  const revPrev = hasRep ? (D.months.includes(mAdd(m, -1)) ? repTot(mAdd(m, -1)) : null) : appPrev.rev;
  const rp = D && D.reps.find(r => r.period === m);
  const td = D && D.TD[m];
  const custN = hasRep ? D.K.length : S.ph.length;
  const buyers = hasRep ? D.K.filter(k => k.m[m] > 0).length : app.buyers.size;
  const ytd = hasRep ? D.months.filter(x => x.slice(0, 4) === m.slice(0, 4) && x <= m).reduce((a, x) => a + repTot(x), 0) : S.orders.filter(o => o.status !== 'cancel' && o.date.slice(0, 4) === m.slice(0, 4) && ym(o.date) <= m).reduce((a, o) => a + orderTotal(o), 0);
  // công nợ: file Excel (theo TDV đang chọn ở mục Công nợ) + đơn trong app
  const fr = debtRows().filter(r => !S.debtTdv || r.tdv === S.debtTdv);
  const debtFile = fr.reduce((a, r) => a + r.amt, 0), overFile = fr.filter(r => r.late > 0);
  const debtApp = S.orders.reduce((a, o) => a + orderDebt(o), 0), overApp = S.orders.filter(o => o.due && o.due < t && orderDebt(o) > 0);
  const byC = {}; overFile.forEach(r => { const k = r.code || norm(r.c); const g = byC[k] = byC[k] || {c: r.c, v: 0, max: 0}; g.v += r.amt; g.max = Math.max(g.max, r.late); });
  return {t, D, hasRep, rep: rp, td, app, rev, revPrev, custN, buyers, ytd, fr, debtFile, overFile, overFileV: overFile.reduce((a, r) => a + r.amt, 0), debtApp, overApp, overAppV: overApp.reduce((a, o) => a + orderDebt(o), 0), topOver: Object.values(byC).sort((a, b) => b.v - a.v)};
}
R['p-sum'] = function () {
  const t = todayS();
  const D0 = (S.reps || []).length ? repData() : null;
  const months = [...new Set([ym(t), ...(D0 ? D0.months : []), ...S.orders.map(o => ym(o.date)), ...S.visits.map(v => ym(v.date))])].sort().reverse();
  if (!sumPicked || !months.includes(sumM)) sumM = D0 && D0.reps.length ? D0.reps[D0.reps.length - 1].period : ym(t);
  const m = sumM, X = sumCollect(m), D = X.D;
  const tg = +S.profile.target || 0, pct = tg ? Math.round(X.rev / tg * 100) : 0;
  const [yy, mm] = m.split('-').map(Number); const dim = new Date(yy, mm, 0).getDate();
  const timePct = m === ym(t) ? Math.round(+t.slice(8) / dim * 100) : (m < ym(t) ? 100 : 0);
  const ch = X.revPrev ? Math.round((X.rev - X.revPrev) / X.revPrev * 100) : null;
  // ----- cảnh báo
  const al = [];
  if (X.overFile.length) al.push(['bad', `Công nợ quá hạn ${X.overFile.length > 0 ? '(' + X.topOver.length + ' khách)' : ''}: ${moneyS(X.overFileV)}. Lâu nhất: ${X.topOver.slice(0, 3).map(g => g.c + ' ' + g.max + ' ngày').join(', ')}`, 'p-debt']);
  if (X.overApp.length) al.push(['bad', `${X.overApp.length} đơn trong app quá hạn thanh toán: ${moneyS(X.overAppV)}`, 'p-debt']);
  if (tg && m === ym(t) && pct < timePct) al.push(['warn', `Doanh số đạt ${pct}% chỉ tiêu, chậm hơn tiến độ thời gian (${timePct}%). Cần thêm ${moneyS(tg - X.rev)}.`, 'p-rep']);
  if (X.hasRep) {
    const p3 = [1, 2, 3].map(i => mAdd(m, -i)); const lost = D.K.filter(k => !(k.m[m] > 0) && p3.some(x => k.m[x] > 0));
    if (lost.length) al.push(['warn', `${lost.length} khách có mua 3 tháng trước nhưng ${mLabel(m).toLowerCase()} chưa có đơn: ${lost.slice(0, 4).map(k => k.ten).join(', ')}${lost.length > 4 ? '…' : ''}`, 'p-rep', 'gy']);
  }
  if (X.rep) X.rep.comp.forEach(([l, v]) => { if (compFlag(l, v) === 'bad') al.push(['bad', `Chỉ số làm việc: ${l} = ${v}`, 'p-rep', 'tq']); });
  const keyNo = S.ph.filter(p => (p.tier === 'A' || p.tier === 'B') && !(X.hasRep && p.code ? (D.K.find(k => k.kh === p.code) || {m: {}}).m[m] > 0 : X.app.buyers.has(p.id)));
  if (keyNo.length && S.ph.length) al.push(['warn', `${keyNo.length} nhà thuốc hạng A/B chưa có đơn ${mLabel(m).toLowerCase()}`, 'p-ph']);
  const bd = upcomingBirthdays(7); if (bd.length) al.push(['info', `🎂 ${bd.length} sinh nhật trong 7 ngày tới: ${bd.map(b => (b.p.owner || b.p.name) + (b.days ? ' (' + b.days + ' ngày)' : ' (hôm nay)')).join(', ')}`, 'p-ph']);
  const lateTodo = S.notes.filter(n => n.todo && !n.done && n.due && n.due < t); if (lateTodo.length) al.push(['bad', `${lateTodo.length} việc cần làm đã quá hạn`, 'p-note']);
  const lateV = S.visits.filter(v => !v.done && v.date < t); if (lateV.length) al.push(['warn', `${lateV.length} lịch thăm đã qua chưa đánh dấu`, 'p-sched']);
  if (tg && pct >= 100) al.push(['ok', `Đã đạt ${pct}% chỉ tiêu ${mLabel(m).toLowerCase()}.`, '']);
  // ----- doanh số chi tiết
  const trendMs = []; for (let i = 5; i >= 0; i--) trendMs.push(mAdd(m, -i));
  const trend = trendMs.map(x => [mShort(x), X.D && X.D.months.includes(x) ? X.D.K.reduce((a, k) => a + (k.m[x] || 0), 0) : monthStats(x).rev]);
  let topKH = [], topSP = [], byRoute = [];
  if (X.hasRep) {
    topKH = D.K.map(k => [k.ten, k.m[m] || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const P = {}; D.K.forEach(k => Object.values(k.sp).forEach(s => { if (s.m[m]) P[s.tsp] = (P[s.tsp] || 0) + s.m[m]; })); topSP = Object.entries(P).sort((a, b) => b[1] - a[1]);
    const G = {}; D.K.forEach(k => { G[k.mcp] = (G[k.mcp] || 0) + (k.m[m] || 0); }); byRoute = Object.entries(G).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k + (MCPW[k] != null ? ' (' + WD[MCPW[k]] + ')' : ''), v]);
  } else {
    const P = {}, Q = {}, G = {}; X.app.O.forEach(o => { const p = phOf(o.pid); const f = 1 - (o.disc || 0) / 100; Q[p.name] = (Q[p.name] || 0) + orderTotal(o); G[p.area || '(chưa có khu vực)'] = (G[p.area || '(chưa có khu vực)'] || 0) + orderTotal(o); o.lines.forEach(l => { P[l.name] = (P[l.name] || 0) + lineTotal(l) * f; }); });
    topKH = Object.entries(Q).sort((a, b) => b[1] - a[1]); topSP = Object.entries(P).sort((a, b) => b[1] - a[1]); byRoute = Object.entries(G).sort((a, b) => b[1] - a[1]);
  }
  const vis = X.app.V, visDone = X.app.done.length;
  $('#p-sum').innerHTML = `
  <div class="hero-sum"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
    <div><div style="font-size:12px;opacity:.8;text-transform:uppercase;letter-spacing:.06em;font-weight:700">Tổng hợp ${esc(S.profile.name || (D && D.reps[0] && D.reps[0].tdv) || '')}</div><div class="big">${money(X.rev)}</div>
    <div style="font-size:13px;opacity:.9">Doanh số ${mLabel(m).toLowerCase()}${ch != null ? ` · <b>${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch)}%</b> so với tháng trước` : ''} · <span style="opacity:.85">${X.hasRep ? 'theo báo cáo công ty' : 'theo đơn tạo trong app'}</span></div></div>
    <select id="smm" aria-label="Chọn tháng">${months.map(x => `<option value="${x}" ${x === m ? 'selected' : ''}>${mLabel(x)}</option>`).join('')}</select></div>
    ${tg ? `<div style="margin-top:10px;font-size:13px">Chỉ tiêu ${money(tg)} · đạt <b>${pct}%</b>${m === ym(t) ? ' · thời gian ' + timePct + '%' : ''}</div><div class="prog"><i style="width:${Math.min(pct, 100)}%"></i></div>` : `<div style="margin-top:8px;font-size:12.5px;opacity:.85">Đặt chỉ tiêu tháng ở Cài đặt để theo dõi % hoàn thành.</div>`}
    <div class="tiles">
      <div><b>${X.td ? X.td.tdP : '–'}</b><span>Điểm Tái đơn${X.td ? ' · ' + moneyS(X.td.tdV) : ''}</span></div>
      <div><b>${X.td ? X.td.mmP : '–'}</b><span>Điểm Mở mới${X.td ? ' · ' + moneyS(X.td.mmV) : ''}</span></div>
      <div><b>${X.buyers}/${X.custN}</b><span>Khách có đơn (${X.custN ? Math.round(X.buyers / X.custN * 100) : 0}%)</span></div>
      <div><b>${moneyS(X.debtFile + X.debtApp)}</b><span>Công nợ hiện tại</span></div>
      <div><b>${moneyS(X.overFileV + X.overAppV)}</b><span>Nợ quá hạn</span></div>
      <div><b>${moneyS(X.ytd)}</b><span>Lũy kế năm ${m.slice(0, 4)}</span></div></div>
    <div class="ctl" style="margin-top:12px"><button class="btn sm" style="background:#f2a13b;color:#2b1a00" type="button" onclick="copyReport()">📋 Sao chép báo cáo tổng hợp</button></div></div>
  ${al.length ? `<div class="card"><h2>Cần chú ý</h2>${al.map(a => `<div class="alert ${a[0]}" ${a[2] ? `onclick="${a[3] ? `RV.tab='${a[3]}';` : ''}goTab('${a[2]}')"` : ''}><span>${esc(a[1])}</span></div>`).join('')}</div>` : ''}
  <div class="card"><h2>Doanh số</h2>
    ${yearBlock(m, X)}
    <h3>${X.hasRep ? 'Theo tuyến MCP' : 'Theo khu vực'}</h3>${bars(byRoute, moneyS, 10)}
    <h3>Top khách hàng</h3>${bars(topKH, moneyS, 8)}
    <h3>Top sản phẩm</h3>${bars(topSP, moneyS, 8)}
    ${X.hasRep && X.app.O.length ? `<p class="m">Đơn tạo trong app ${mLabel(m).toLowerCase()}: ${X.app.O.length} đơn · ${money(X.app.rev)}</p>` : ''}
    ${!X.hasRep ? `<p class="m">Tải báo cáo tháng ở mục Báo cáo DS để xem doanh số chính thức của công ty.</p>` : ''}</div>
  <div class="card"><h2>Công nợ</h2>
    <div class="kpis" style="margin-bottom:8px"><div class="kpi"><b>${moneyS(X.debtFile)}</b><span>Theo file công nợ${S.debtTdv ? ' · ' + esc(S.debtTdv) : ''}</span></div><div class="kpi" style="--k:var(--bad)"><b style="color:var(--bad)">${moneyS(X.overFileV)}</b><span>Quá hạn (sau ${termDays()} ngày)</span></div>${X.debtApp ? `<div class="kpi"><b>${moneyS(X.debtApp)}</b><span>Từ đơn trong app</span></div>` : ''}</div>
    ${X.fr.length ? ageBar(X.fr) : `<p class="m">${S.debts ? 'Không còn công nợ.' : 'Chưa tải file công nợ. Vào mục Công nợ để tải file Excel.'}</p>`}
    ${X.topOver.length ? `<h3>Khách quá hạn nhiều nhất</h3>${bars(X.topOver.map(g => [g.c + ' · ' + g.max + ' ngày', g.v]), moneyS, 6)}` : ''}</div>
  <div class="card"><h2>Chỉ số bán hàng & làm việc</h2>
    ${X.td ? `<div class="kpis" style="margin-bottom:8px"><div class="kpi"><b>${X.td.tdP}</b><span>Điểm Tái đơn · ${moneyS(X.td.tdV)}</span></div><div class="kpi"><b>${X.td.mmP}</b><span>Điểm Mở mới · ${moneyS(X.td.mmV)}</span></div><div class="kpi"><b>${X.custN ? Math.round(X.buyers / X.custN * 100) : 0}%</b><span>Độ phủ khách hàng</span></div><div class="kpi"><b>${X.buyers ? moneyS(X.rev / X.buyers) : '0'}</b><span>DS TB mỗi khách có đơn</span></div></div>` : ''}
    ${X.rep ? `<h3>Chỉ số làm việc ${mLabel(m)}</h3><div class="fgrid">${X.rep.comp.map(([l, v]) => { const f = compFlag(l, v); return `<div class="alert ${f}" style="margin:0;cursor:default${f ? '' : ';--k:var(--line)'}"><span style="flex:1">${esc(l)}</span><b>${esc(v)}</b></div>`; }).join('')}</div>` : `<p class="m">${mLabel(m)} chưa có file báo cáo nên chưa có chỉ số làm việc.</p>`}
    <h3>Hoạt động trong app ${mLabel(m).toLowerCase()}</h3>
    <div class="kpis" style="margin-bottom:0"><div class="kpi"><b>${visDone}/${vis.length}</b><span>Lượt thăm hoàn thành</span></div><div class="kpi"><b>${vis.filter(v => v.done && S.orders.some(o => o.pid === v.pid && o.date === v.date && o.status !== 'cancel')).length}</b><span>Lượt thăm có đơn</span></div><div class="kpi"><b>${X.app.O.length}</b><span>Đơn tạo trong app</span></div><div class="kpi"><b>${S.notes.filter(n => n.todo && !n.done).length}</b><span>Việc chưa xong</span></div></div></div>`;
  $('#smm').onchange = e => { sumM = e.target.value; sumPicked = true; render(); };
};
/* doanh số 12 tháng của năm đang xem, so với năm trước (DS 2025/DS 2024 trong báo cáo) */
function yearBlock(m, X) {
  const y = m.slice(0, 4), D = X.D;
  const val = x => D && D.months.includes(x) ? D.K.reduce((a, k) => a + (k.m[x] || 0), 0) : monthStats(x).rev;
  const has = x => (D && D.months.includes(x)) || monthStats(x).O.length > 0;
  const ms = Array.from({length: 12}, (_, i) => y + '-' + pad(i + 1));
  const rows = ms.map(x => ({x, v: val(x), ok: has(x)}));
  const done = rows.filter(r => r.ok); const tot = done.reduce((a, r) => a + r.v, 0);
  const mx = Math.max(...rows.map(r => r.v), 1); const tg = +S.profile.target || 0;
  const lastY = D ? D.K.reduce((a, k) => a + (+y - 1 === 2025 ? k.ds25 : +y - 1 === 2024 ? k.ds24 : 0), 0) : 0;
  const best = done.slice().sort((a, b) => b.v - a.v)[0];
  return `<h3>Doanh số cả năm ${y}</h3>
    <div class="kpis" style="margin-bottom:10px"><div class="kpi"><b>${moneyS(tot)}</b><span>Tổng ${done.length} tháng đã có số liệu</span></div>
    <div class="kpi"><b>${done.length ? moneyS(tot / done.length) : '0'}</b><span>Trung bình mỗi tháng</span></div>
    ${lastY ? `<div class="kpi"><b>${moneyS(lastY)}</b><span>Cả năm ${+y - 1} · năm nay đạt ${Math.round(tot / lastY * 100)}%</span></div>` : ''}
    ${tg ? `<div class="kpi"><b>${Math.round(tot / (tg * 12) * 100)}%</b><span>Chỉ tiêu năm ${moneyS(tg * 12)}</span></div>` : ''}
    ${best ? `<div class="kpi"><b>${mShort(best.x)}</b><span>Tháng cao nhất · ${moneyS(best.v)}</span></div>` : ''}</div>
    <div style="display:flex;align-items:flex-end;gap:4px;height:150px;padding:4px 0;border-bottom:1px solid var(--line)">${rows.map(r => `<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:pointer" onclick="sumM='${r.x}';sumPicked=true;render()" title="${mLabel(r.x)}: ${money(r.v)}">
      <span style="font-size:9.5px;color:var(--mut);white-space:nowrap">${r.ok && r.v ? (r.v >= 1e9 ? (r.v / 1e9).toFixed(1) + 'tỷ' : Math.round(r.v / 1e6) + 'tr') : ''}</span>
      <i style="display:block;width:78%;max-width:34px;height:${r.ok ? Math.max(r.v / mx * 120, 2) : 0}px;border-radius:5px 5px 1px 1px;background:${r.x === m ? 'var(--acc)' : 'linear-gradient(180deg,var(--pri2),var(--pri))'}"></i></div>`).join('')}</div>
    <div style="display:flex;gap:4px">${rows.map(r => `<span style="flex:1;text-align:center;font-size:11px;color:${r.x === m ? 'var(--ink)' : 'var(--mut)'};font-weight:${r.x === m ? 800 : 500}">T${+r.x.slice(5)}</span>`).join('')}</div>
    <div class="scroll" style="margin-top:10px"><table><thead><tr><th>Tháng</th><th class="r">Doanh số</th><th class="r">So tháng trước</th><th class="r">Lũy kế</th>${tg ? '<th class="r">% chỉ tiêu</th>' : ''}</tr></thead><tbody>
    ${(() => { let acc = 0; return rows.map((r, i) => { acc += r.ok ? r.v : 0; const pv = i ? rows[i - 1] : null;
      return `<tr style="cursor:pointer;${r.x === m ? 'background:color-mix(in srgb,var(--pri) 12%,transparent);font-weight:700' : ''}" onclick="sumM='${r.x}';sumPicked=true;render()"><td>${mLabel(r.x)}</td><td class="r">${r.ok ? money(r.v) : '<span class="m">–</span>'}</td><td class="r">${r.ok && pv && pv.ok && pv.v ? chg(r.v, pv.v) : ''}</td><td class="r">${r.ok ? moneyS(acc) : ''}</td>${tg ? `<td class="r">${r.ok ? Math.round(r.v / tg * 100) + '%' : ''}</td>` : ''}</tr>`; }).join(''); })()}
    <tr style="font-weight:800"><td>Cả năm ${y}</td><td class="r">${money(tot)}</td><td></td><td></td>${tg ? `<td class="r">${Math.round(tot / (tg * 12) * 100)}%</td>` : ''}</tr></tbody></table></div>
    <p class="m">Bấm vào cột hoặc dòng để xem tháng đó. ${D ? 'Tháng có báo cáo lấy theo báo cáo công ty, tháng khác lấy theo đơn tạo trong app.' : 'Số liệu theo đơn tạo trong app.'}</p>`;
}
function copyReport() {
  const m = sumM, X = sumCollect(m); const tg = +S.profile.target || 0;
  const lines = ['BÁO CÁO TỔNG HỢP ' + mLabel(m).toUpperCase() + (S.profile.name ? ' – ' + S.profile.name : '') + (S.profile.area ? ' – ' + S.profile.area : ''),
    '• Doanh số: ' + money(X.rev) + (tg ? ' / chỉ tiêu ' + money(tg) + ' (' + Math.round(X.rev / tg * 100) + '%)' : '') + (X.revPrev ? ' · ' + (X.rev >= X.revPrev ? '+' : '') + Math.round((X.rev - X.revPrev) / X.revPrev * 100) + '% so tháng trước' : ''),
    '• Lũy kế năm ' + m.slice(0, 4) + ': ' + money(X.ytd),
    X.td ? '• Tái đơn: ' + X.td.tdP + ' điểm – ' + money(X.td.tdV) + ' · Mở mới: ' + X.td.mmP + ' điểm – ' + money(X.td.mmV) : '',
    '• Khách có đơn: ' + X.buyers + '/' + X.custN,
    '• Công nợ: ' + money(X.debtFile + X.debtApp) + ' · quá hạn ' + money(X.overFileV + X.overAppV),
    X.rep ? 'Chỉ số làm việc: ' + X.rep.comp.map(([l, v]) => l + ' ' + v).join('; ') : ''].filter(Boolean);
  copyText(lines.join('\n'));
}
