/* Đọc file "Báo cáo chỉ số TDV" (PDF hoặc Excel) thành dữ liệu:
   { tdv, period:'YYYY-MM', comp:[[nhãn, giá trị]], td:{'YYYY-MM':{tdP,tdV,mmP,mmV}}, lines:[{mcp,kh,ten,ds24,ds25,sp,tsp,m:{'YYYY-MM':v},tai,mo}] }
   Dùng được cả trong trình duyệt và Node (để kiểm thử). */
(function (root) {
  'use strict';
  const nrm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  const pad = n => String(n).padStart(2, '0');
  const isNum = s => /^\(?-?[\d.]+(,\d+)?\)?%?$/.test(String(s).trim()) && /\d/.test(s);
  const num = s => { s = String(s ?? '').trim(); if (s === '-' || s === '') return 0; const neg = /^\(.*\)$/.test(s) || s.startsWith('-'); const v = +s.replace(/[()\-%\s]/g, '').replace(/\./g, '').replace(',', '.'); return (neg ? -1 : 1) * (v || 0); };
  // tháng trong báo cáo: "Tháng 6" → YYYY-MM theo kỳ báo cáo (tháng lớn hơn tháng kỳ thì thuộc năm trước)
  const monthKey = (m, per) => { const py = +per.slice(0, 4), pm = +per.slice(5); return (m > pm ? py - 1 : py) + '-' + pad(m); };
  const MCP = /^(T[2-8]|CN|TN|[A-Z]{1,3}\d?)$/;

  /* ---------- PDF: items = [{s, x, y, w, p}] (y tăng lên trên như pdf.js) ---------- */
  function fromItems(items) {
    items = items.filter(i => String(i.s).trim()).map(i => Object.assign({}, i, {s: String(i.s).trim()}));
    const R = {tdv: '', period: '', comp: [], td: {}, lines: []};
    // kỳ báo cáo
    for (const it of items) { const m = it.s.match(/T(\d{1,2})\/(\d{4})/); if (m && /chi so|tuan thu/.test(nrm(it.s))) { R.period = m[2] + '-' + pad(m[1]); break; } }
    const pages = [...new Set(items.map(i => i.p))].sort((a, b) => a - b);
    const p1 = items.filter(i => i.p === pages[0]);
    // dòng tiêu đề bảng chi tiết trên trang 1
    const hdrMaSP = p1.find(i => nrm(i.s) === 'ma sp');
    const yHead = hdrMaSP ? hdrMaSP.y : -1;
    // tên TDV: dòng chữ ở đầu trang không phải tiêu đề/[Demo]
    const top = p1.filter(i => i.y > yHead + 60 && !/\[demo\]|chi so|bang|:/i.test(nrm(i.s)) && !isNum(i.s) && i.s.split(' ').length >= 2 && !/^(tai don|mo moi|chi so|diem|d.thu)/.test(nrm(i.s))).sort((a, b) => b.y - a.y);
    if (top.length) R.tdv = top[0].s;
    // vùng chỉ số tuân thủ (bên trái bảng Tái đơn/Mở mới)
    const tdItems = p1.filter(i => /^(tai don|mo moi) t\d+/.test(nrm(i.s)));
    const xRight = tdItems.length ? Math.min(...tdItems.map(i => i.x)) - 2 : 1e9;
    const zone = p1.filter(i => i.y > yHead + 25 && i.x < xRight);
    const labels = zone.filter(i => /:$/.test(i.s));
    labels.forEach(l => {
      const nextX = Math.min(xRight, ...labels.filter(o => Math.abs(o.y - l.y) < 4 && o.x > l.x).map(o => o.x));
      const vals = zone.filter(o => o !== l && !/:$/.test(o.s) && Math.abs(o.y - l.y) <= 2.5 && o.x > l.x && o.x < nextX).sort((a, b) => a.x - b.x);
      R.comp.push([l.s.replace(/:$/, '').trim(), vals.map(v => v.s).join(' ')]);
    });
    R.comp.sort((a, b) => { const A = labels.find(l => l.s.startsWith(a[0])), B = labels.find(l => l.s.startsWith(b[0])); return (A.x - B.x) || (B.y - A.y); });
    // Tái đơn / Mở mới
    tdItems.forEach(t => {
      const m = nrm(t.s).match(/^(tai don|mo moi) t(\d+)/); const key = R.period ? monthKey(+m[2], R.period) : m[2];
      const nx = p1.filter(o => Math.abs(o.y - t.y) <= 2.5 && o.x > t.x && isNum(o.s)).sort((a, b) => a.x - b.x);
      const o = R.td[key] = R.td[key] || {}; if (m[1] === 'tai don') { o.tdP = num(nx[0] && nx[0].s); o.tdV = num(nx[1] && nx[1].s); } else { o.mmP = num(nx[0] && nx[0].s); o.mmV = num(nx[1] && nx[1].s); }
    });
    // bảng chi tiết: mỗi trang có dòng tiêu đề riêng
    pages.forEach(pn => {
      const P = items.filter(i => i.p === pn);
      const h = P.find(i => nrm(i.s) === 'ma sp'); if (!h) return;
      const near = re => P.find(i => Math.abs(i.y - h.y) < 14 && re.test(nrm(i.s)));
      const cx = i => i.x + (i.w || 0) / 2;
      const cols = [];
      const c = (k, re) => { const i = near(re); if (i) cols.push({k, cx: cx(i), x: i.x}); return i; };
      const hKH = c('kh', /^ma kh$/);
      const ds = P.filter(i => Math.abs(i.y - h.y) < 14 && /^ds 20\d\d$/.test(nrm(i.s))).sort((a, b) => a.x - b.x);
      const h24 = ds[0];
      if (ds[0]) cols.push({k: 'ds24', cx: cx(ds[0]), x: ds[0].x});
      if (ds[1]) cols.push({k: 'ds25', cx: cx(ds[1]), x: ds[1].x});
      const months = P.filter(i => Math.abs(i.y - h.y) < 14 && /^thang \d+$/.test(nrm(i.s))).sort((a, b) => a.x - b.x);
      months.forEach(mi => cols.push({k: 'm:' + nrm(mi.s).split(' ')[1], cx: cx(mi), x: mi.x}));
      c('dt', /^dt-?\d*t$/);
      const dtH = cols.find(o => o.k === 'dt');
      const tl = P.filter(i => Math.abs(i.y - h.y) < 14 && /^t\d{1,2}$/.test(nrm(i.s)) && (!dtH || i.x > dtH.x)).sort((a, b) => a.x - b.x);
      const hTai = tl[0] || near(/^(tai )?don$/), hMo = tl[1] || near(/^(mo )?moi$/);
      if (hTai) cols.push({k: 'tai', cx: cx(hTai), x: hTai.x}); if (hMo) cols.push({k: 'mo', cx: cx(hMo), x: hMo.x});
      const xM1 = months.length ? months[0].x : 1e9;
      const numCols = cols.filter(o => o.k !== 'kh');
      // neo dòng: mã SP 7 chữ số ở cột Mã SP
      const anchors = P.filter(i => i.y < h.y - 5 && /^\d{6,8}$/.test(i.s) && Math.abs(i.x - h.x) < 15);
      anchors.forEach(a => {
        const row = P.filter(i => Math.abs(i.y - a.y) <= 3.2);
        const L = {mcp: '', kh: '', ten: '', ds24: 0, ds25: 0, sp: a.s, tsp: '', m: {}, tai: 0, mo: 0};
        const ten = [], tsp = [];
        row.forEach(i => {
          if (i === a) return;
          if (hKH && i.x < hKH.x - 5) { if (MCP.test(i.s)) L.mcp = i.s; return; }
          if (hKH && /^\d{6,10}$/.test(i.s) && Math.abs(i.x - hKH.x) < 20) { L.kh = i.s; return; }
          if (i.x < a.x && (!h24 || i.x < h24.x - 4) && !isNum(i.s)) { ten.push(i); return; }
          if (i.x > a.x && i.x < xM1 - 8 && !isNum(i.s)) { tsp.push(i); return; }
          if (isNum(i.s) || i.s === '-') {
            const ic = cx(i); let best = null, bd = 1e9; numCols.forEach(o => { const d = Math.abs(o.cx - ic); if (d < bd) { bd = d; best = o; } });
            if (!best) return; const v = num(i.s);
            if (best.k.startsWith('m:')) { const mk = R.period ? monthKey(+best.k.slice(2), R.period) : best.k.slice(2); L.m[mk] = v; }
            else L[best.k] = v;
          }
        });
        L.ten = ten.sort((p, q) => p.x - q.x).map(i => i.s).join(' ');
        L.tsp = tsp.sort((p, q) => p.x - q.x).map(i => i.s).join(' ');
        if (L.kh) R.lines.push(L);
      });
    });
    return R;
  }

  /* ---------- Excel: rows = mảng các dòng (mảng ô) ---------- */
  function fromRows(rows, fname) {
    const R = {tdv: '', period: '', comp: [], td: {}, lines: []};
    const cell = v => String(v ?? '').trim();
    const allTxt = rows.slice(0, 30).map(r => r.map(cell));
    for (const r of allTxt) for (const s of r) { const m = s.match(/T(\d{1,2})\/(\d{4})/); if (m && /chi so|tuan thu/.test(nrm(s))) { R.period = m[2] + '-' + pad(m[1]); break; } }
    if (!R.period && fname) { const m = nrm(fname).match(/(\d{1,2})[ ._-](20\d\d)/); if (m) R.period = m[2] + '-' + pad(m[1]); }
    const h = rows.findIndex(r => r.some(c => nrm(c) === 'ma sp'));
    if (h < 0) return R;
    // tên TDV: ô chữ ≥2 từ ở các dòng trên không có ':' và không phải tiêu đề
    outer: for (let i = 0; i < h; i++) for (const s of allTxt[i] || []) { if (s && !/:/.test(s) && !/chi so|bang|demo|tai don|mo moi|diem|d\.thu/.test(nrm(s)) && !isNum(s) && s.split(' ').length >= 2) { R.tdv = s; break outer; } }
    for (let i = 0; i < h; i++) {
      const r = (rows[i] || []).map(cell);
      r.forEach((s, j) => {
        if (/:$/.test(s)) { let v = ''; for (let k = j + 1; k < r.length && !/:$/.test(r[k]); k++) if (r[k]) { v = r[k]; break; } R.comp.push([s.replace(/:$/, '').trim(), v]); }
        const m = nrm(s).match(/^(tai don|mo moi) t(\d+)/);
        if (m) { const nx = r.slice(j + 1).filter(x => x !== '').slice(0, 2); const key = R.period ? monthKey(+m[2], R.period) : m[2]; const o = R.td[key] = R.td[key] || {};
          if (m[1] === 'tai don') { o.tdP = num(nx[0]); o.tdV = num(nx[1]); } else { o.mmP = num(nx[0]); o.mmV = num(nx[1]); } }
      });
    }
    const H = rows[h].map(c => nrm(c)), H2 = (rows[h + 1] || []).map(c => nrm(c)), Hm = (rows[h - 1] || []).map(c => nrm(c));
    const idx = re => H.findIndex(c => re.test(c));
    const iMCP = idx(/^mcp$/), iKH = idx(/^ma kh$/), iTen = idx(/ten khach/), iSP = idx(/^ma sp$/), iTsp = idx(/ten san pham/), iDT = idx(/^dt-?\d*t$/);
    const dsI = H.map((c, i) => /^ds 20\d\d$/.test(c) ? i : -1).filter(i => i >= 0);
    const mI = H.map((c, i) => { const m = c.match(/^thang (\d+)$/); return m ? [i, +m[1]] : null; }).filter(Boolean);
    const both = (re) => { for (let i = 0; i < H.length; i++) if (re.test([Hm[i], H[i], H2[i]].join(' '))) return i; return -1; };
    const iTai = both(/tai.*don|^don/), iMo = both(/mo.*moi|^moi/);
    for (let r = h + 1; r < rows.length; r++) {
      const x = rows[r] || []; const sp = cell(x[iSP]); if (!/^\d{5,9}$/.test(sp)) continue;
      const L = {mcp: cell(x[iMCP]), kh: cell(x[iKH]), ten: cell(x[iTen]), ds24: num(x[dsI[0]]), ds25: num(x[dsI[1]]), sp, tsp: cell(x[iTsp]), m: {}, tai: num(x[iTai]), mo: num(x[iMo])};
      if (typeof x[dsI[0]] === 'number') L.ds24 = x[dsI[0]]; if (typeof x[dsI[1]] === 'number') L.ds25 = x[dsI[1]];
      mI.forEach(([i, m]) => { const v = typeof x[i] === 'number' ? x[i] : num(x[i]); if (v) L.m[R.period ? monthKey(m, R.period) : String(m)] = v; });
      if (iDT >= 0) L.dt = typeof x[iDT] === 'number' ? x[iDT] : num(x[iDT]);
      if (typeof x[iTai] === 'number') L.tai = x[iTai]; if (typeof x[iMo] === 'number') L.mo = x[iMo];
      if (L.kh) R.lines.push(L);
    }
    return R;
  }

  async function fromPdf(data, pdfjs) {
    const doc = await pdfjs.getDocument({data, disableFontFace: true, isEvalSupported: false}).promise;
    const items = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p); const tc = await pg.getTextContent();
      tc.items.forEach(it => { if (it.str && it.str.trim()) items.push({s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, p}); });
    }
    return fromItems(items);
  }
  const api = {fromItems, fromRows, fromPdf, monthKey};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ReportParse = api;
})(typeof self !== 'undefined' ? self : this);
