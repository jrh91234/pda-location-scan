// ======================= 🏭 คลังของฉัน — หน้าจอกว้าง (PC) =======================
// จอกว้าง ≥ 1100px: ตัวเลขสรุป 4 ช่อง · เมนูหัวข้อซ้าย · ตารางขวา · PDA / มือถือใช้หน้าเดิมใน mywh.js
// ใช้ข้อมูลและการคำนวณชุดเดียวกับ mywh.js (mwData / mwwData / mwMoves / mwFindList)
var MWP_MQ = window.matchMedia ? window.matchMedia('(min-width: 1100px)') : null, MWP_LIM = 100;
var MWP = { tab: store('pda_mywh_tab') || 'wmo', more: false, zero: false, cur: null, exp: {}, by: store('pda_mywh_moby') === 'mo' ? 'mo' : 'part' };
function mwPc() { return !!(MWP_MQ && MWP_MQ.matches); }
if (MWP_MQ) (function (f) { if (MWP_MQ.addEventListener) MWP_MQ.addEventListener('change', f); else MWP_MQ.addListener(f); })(function () { if (S.view === 'mywh') renderMyWh(); });

function renderMyWhPc() {
  var mine = myWhs(), w = mwPick(), all = whNames();
  $('main').innerHTML = '<div class="mp-bar"><div class="mp-name">' +
      '<select id="mwSel" class="field mp-sel" aria-label="เปลี่ยนคลัง"><option value="">— เลือกคลัง —</option>' +
      all.map(function (x) { return '<option value="' + esc(x) + '"' + (x === w ? ' selected' : '') + '>' + (mine.indexOf(x) >= 0 ? '★ ' : '') + esc(kdPubWhShort(x)) + '</option>'; }).join('') + '</select><div class="mp-sub" id="mpSub"></div><div class="mp-sub mp-snap" id="mpSnap"></div></div>' +
      (w ? '<input id="mwQ" class="field mp-q" type="search" autocomplete="off" spellcheck="false" placeholder="ค้นหา รหัส · Lot · ชื่อพาร์ท · Spec · ใบสั่งผลิต" aria-label="ค้นหาของในคลังนี้" value="' + esc(MW.q) + '"><button type="button" class="btn" id="mwMap">เปิดผังคลังนี้</button>' : '') + '</div>' +
    (mine.length > 1 ? '<div class="mw-tabs mp-mine">' + mine.map(function (x) { return '<button type="button" class="mw-tab' + (x === w ? ' on' : '') + '" data-mww="' + esc(x) + '" style="--whc:' + whColor(x) + '">' + esc(kdPubWhShort(x)) + '</button>'; }).join('') + '</div>' : '') +
    '<div id="mwBody" class="mp"></div>';
  Array.prototype.forEach.call(document.querySelectorAll('[data-mww]'), function (b) { b.onclick = function () { mwSetWh(b.getAttribute('data-mww')); }; });
  $('mwSel').onchange = function () { mwSetWh(this.value); };
  if ($('mwQ')) $('mwQ').oninput = function () { MW.q = this.value; MWP.more = false; renderMyWhPcBody(); };
  if ($('mwMap')) $('mwMap').onclick = function () { mwGoCell(''); };
  MW.sig = ''; MWP.more = false; MWP.exp = {};
  mwLoad(true);
  renderMyWhPcBody();
}

// ---- ช่องในตาราง: { t: ค่าสำหรับ Excel, h: HTML, c: class } ----
function mpT(t, c) { return { t: t == null ? '' : t, h: esc(t == null ? '' : t), c: c }; }
function mpN(n, unit) { return { t: n, h: '<b>' + kdFmt(n) + '</b>' + (unit ? ' <span class="mp-u">' + esc(unit) + '</span>' : ''), c: 'r' }; }
function mpPart(part, name) { name = name || (bomInfo(part) || {}).name || ''; return { t: part + (name ? ' ' + name : ''), h: '<b>' + esc(part) + '</b><small>' + esc(name) + '</small>' }; }
function mpLoc(l) { return LOCATION_SET[l] ? '<button type="button" class="mp-loc" data-mwloc="' + esc(l) + '" title="เปิดในผัง">' + esc(l) + '</button>' : '<span class="mp-loc off">' + esc(l) + '</span>'; }
function mpLocs(locs) {
  var c = Array.isArray(locs) ? locs : Object.keys(locs).sort(function (a, b) { return (a === 'Public area') - (b === 'Public area') || (a < b ? -1 : 1); });
  return { t: c.join(', '), h: '<span class="mp-locs">' + c.slice(0, 6).map(mpLoc).join('') + (c.length > 6 ? '<span class="mp-u" title="' + esc(c.slice(6).join(', ')) + '">+' + (c.length - 6) + ' ช่อง</span>' : '') + '</span>' };
}
function mpStatus(e) {
  if (e.q > e.have + 0.001) return { t: 'ขาด ' + kdFmt(e.q - e.have), h: '<span class="mp-st bad">ขาด ' + kdFmt(e.q - e.have) + '</span>' };
  return e.rem ? { t: 'เหลือแต่เศษ', h: '<span class="mp-st mu">เหลือแต่เศษ</span>' } : { t: 'พอ', h: '<span class="mp-st ok">พอ</span>' };
}
// รายการยาวในช่องตาราง: แสดง n อันแรก + ปุ่มขยาย / ย่อ (จำไว้ใน MWP.exp จนกว่าจะเปลี่ยนคลัง)
function mpFold(key, list, n, unit, wrap) {
  if (list.length <= n) return wrap(list);
  var on = !!MWP.exp[key];
  return wrap(on ? list : list.slice(0, n)) + '<button type="button" class="mp-link mp-exp" data-mpexp="' + esc(key) + '" aria-expanded="' + on + '">' + (on ? 'ย่อ ▴' : 'อีก ' + kdFmt(list.length - n) + ' ' + unit + ' ▾') + '</button>';
}
// ใบต่อรหัส: แสดง 3 ใบแรก กดขยายดูทั้งหมดได้
function mpDocs(k, e, line) {
  return { t: e.list.map(function (r) { return r.id || r.mo; }).join(', '), h: mpFold(k + '|' + e.part, e.list, 3, 'ใบ', function (L) { return L.map(line).join(''); }) };
}
// จ่ายไปแล้วเท่าไหร่ (รวมทุกใบที่ยังเบิกไม่ครบของรหัสนี้) · ปัดลง ไม่ให้ขึ้น 100% ทั้งที่ยังค้าง
function mpIssued(e) {
  var need = e.list.reduce(function (s, r) { return s + r.need; }, 0), got = Math.max(0, Math.round((need - e.q) * 1000) / 1000), pct = need > 0 ? Math.min(100, Math.floor(got * 100 / need)) : 0;
  return { t: got, h: '<div class="mp-iss" title="จ่ายแล้ว ' + kdFmt(got) + ' จาก ' + kdFmt(need) + ' ' + esc(e.unit || '') + '"><div><b>' + pct + '%</b> <span class="mp-u">' + kdFmt(got) + ' / ' + kdFmt(need) + '</span></div><div class="mp-pb"><i style="width:' + pct + '%"></i></div></div>' };
}
// ของขาดขึ้นก่อน (ลำดับอื่นคงเดิม)
function mpShortFirst(L) { function s(e) { return e.q > e.have + 0.001; } return L.filter(s).concat(L.filter(function (e) { return !s(e); })); }

// หัวข้อทั้งหมด: { k, g: หมวดเมนู ('kd' = Kingdee · 'app' = แอป), task: นับเป็นงานที่ต้องทำ, nav: ชื่อในเมนู (ไม่ใส่ = title), title, desc, n, u: หน่วยนับ, wait, cols: [[หัวตาราง, ตัวเลข?]], rows: [[ช่อง…]], xls: แถว Excel แบบละเอียด }
function mpTopics(w, d, ww, mv) {
  function locPart(o, list) {
    var out = [];
    list.forEach(function (c) { Object.keys(o[c]).forEach(function (p) { var x = o[c][p]; out.push([mpLocs([c]), mpPart(p), x.noQty && !x.q ? { t: '', h: '<span class="mp-u">ไม่มียอด</span>', c: 'r' } : mpN(x.q, x.unit)]); }); });
    return out;
  }
  function boxes(L) { return L.map(function (it) { var q = kdNum(it.qty); return [mpLocs([it.loc]), mpPart(it.part), mpT(it.lot), q == null ? mpT('', 'r') : mpN(q, it.unit), mpT(it.by)]; }); }
  var nOut = Object.keys(d.outside).filter(function (c) { return c !== 'Public area'; }).sort(), A = 'app', G = 'kd', kj = mwkData(w, d), bin = 'ช่อง', box = 'กล่อง';
  var boxCols = [['ช่อง'], ['รหัส / ชื่อ'], ['Lot'], ['ยอด', 1], ['ผู้บันทึก']];
  var moCols = function (h) { return [['รหัส / ชื่อ'], [h], ['รอเบิก', 1], ['ในคลังนี้', 1], ['สถานะ'], ['ช่อง']]; };
  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  var all = d.kdRows.slice().sort(function (a, b) { return cmp(a[1], b[1]) || (a[0] === 'Public area') - (b[0] === 'Public area') || cmp(a[0], b[0]) || cmp(a[2], b[2]); });
  function mvT(k, g, src, title, desc, last) {
    var L = mv.filter(function (m) { return (m.src === 'kd') === (src === 'kd'); });
    return { k: k, g: g, nav: 'ความเคลื่อนไหว', title: title, desc: desc, n: L.length, u: 'รายการ', wait: mv.loading && !L.length ? '…' : '', seg: 'range',
      cols: [['เวลา'], ['รายการ'], ['รหัส / ชื่อ'], ['จำนวน', 1], ['ช่อง'], [last]], rows: L.map(mpMove) };
  }
  return [
    { k: 'kdonly', g: A, task: 1, title: 'แอปยังไม่ได้สแกน', desc: 'Kingdee มีของ แต่ผังในแอปยังว่าง ควรสแกนเก็บเข้าให้ตรงกับของจริง', n: d.kdOnly.length, u: bin, cols: [['ช่อง'], ['รหัส / ชื่อ'], ['ยอด Kingdee', 1]], rows: locPart(d.K, d.kdOnly) },
    { k: 'diff', g: A, task: 1, title: 'ยอดไม่ตรง Kingdee', desc: 'ทั้งสองระบบมีของ แต่ยอดต่างกัน (เทียบระดับรหัส)', n: d.diff.length, u: bin, cols: [['ช่อง'], ['รหัส / ชื่อ'], ['Kingdee', 1], ['แอป', 1], ['แอปต่างจาก Kingdee', 1]],
      rows: [].concat.apply([], d.diff.map(function (x) { return x.bad.map(function (b) { var df = Math.round((b.a - b.k) * 1000) / 1000; return [mpLocs([x.loc]), mpPart(b.part), mpN(b.k, b.unit), mpN(b.a, b.unit), { t: df, h: '<span class="mp-st bad">' + (df > 0 ? '+' : '−') + kdFmt(Math.abs(df)) + '</span>', c: 'r' }]; }); })) },
    { k: 'outside', g: A, task: 1, title: 'อยู่นอกช่องของคลัง', desc: 'Kingdee บอกว่าเป็นของคลังนี้ แต่วางในช่องของคลังอื่น หรือช่องที่ยังไม่กำหนดคลัง', n: nOut.length, u: bin, cols: [['ช่อง'], ['ช่องนี้เป็นของคลัง'], ['รหัส / ชื่อ'], ['Lot'], ['ยอด Kingdee', 1]],
      rows: [].concat.apply([], nOut.map(function (c) { return d.outside[c].map(function (r) { return [mpLocs([c]), mpT(whOf(c) ? kdPubWhShort(whOf(c)) : 'ยังไม่กำหนด'), mpPart(r[1], r[5]), mpT(r[2]), mpN(r[3], r[4])]; }); })) },
    { k: 'wrong', g: A, task: 1, title: 'ของผิดคลัง', desc: 'ช่องของคลังนี้ แต่มีของของคลังอื่นอยู่', n: d.wrong.length, u: bin, cols: [['ช่อง'], ['ของของคลัง'], ['รหัส']],
      rows: [].concat.apply([], d.wrong.map(function (c) { var g = d.mis[c].got; return Object.keys(g).map(function (x) { return [mpLocs([c]), mpT(kdPubWhShort(x)), mpT(g[x].join(', '))]; }); })) },
    { k: 'apponly', g: A, task: 1, title: 'แอปมี แต่ Kingdee ไม่มี', desc: 'ของอาจออกไปแล้วแต่ยังไม่ได้กดเอาออก หรือ Kingdee ยังไม่ได้รับเข้า', n: d.appOnly.length, u: bin, cols: [['ช่อง'], ['รหัส / ชื่อ'], ['ยอดในแอป', 1]], rows: locPart(d.A, d.appOnly) },
    { k: 'noqty', g: A, task: 1, title: 'กล่องไม่มียอด', desc: 'ใส่ยอดให้ครบ ระบบถึงเทียบ / ตัดตาม Kingdee ให้ได้', n: d.noQty.length, u: box, cols: boxCols, rows: boxes(d.noQty) },
    { k: 'nolot', g: A, task: 1, title: 'กล่องไม่มี Lot', desc: 'ไม่มี Lot = ตัดตาม Lot ไม่ได้', n: d.noLot.length, u: box, cols: boxCols, rows: boxes(d.noLot) },
    { k: 'kall', g: G, title: 'ทั้งหมดในคลัง', desc: 'ของทุกรายการที่ Kingdee บอกว่าเป็นของคลังนี้ ทั้งที่อยู่ในช่องและ Public area · แยกตามรหัส Lot และช่อง', n: all.length, u: 'รายการ', cols: [['รหัส / ชื่อ'], ['Spec'], ['Lot'], ['ช่อง'], ['ยอด Kingdee', 1]],
      rows: all.map(function (r) { return [mpPart(r[1], r[5]), mpT(r[6]), mpT(r[2]), mpLocs([r[0]]), mpN(r[3], r[4])]; }) },
    { k: 'kpub', g: G, task: 1, title: 'Public', desc: d.cells.length && !/defective|scrap/i.test(w) ? 'ของคลังนี้ที่ใน Kingdee ยังอยู่ Public area ควรโอนเข้าช่องจริงใน Kingdee' : 'คลังนี้ไม่ได้เก็บตามช่องบนผัง จึงไม่นับเป็นงาน', n: kj.pub.length, u: 'รายการ', cols: [['รหัส / ชื่อ'], ['Spec'], ['Lot'], ['ยอด Kingdee', 1]],
      rows: kj.pub.map(function (r) { return [mpPart(r[1], r[5]), mpT(r[6]), mpT(r[2]), mpN(r[3], r[4])]; }) },
    { k: 'kwrong', g: G, task: 1, title: 'รับเข้าผิดคลัง', desc: 'ตาม BOM รหัสนี้ต้องอยู่คลังนี้ แต่ใน Kingdee อยู่คลังอื่น ควรโอนกลับ หรือแก้คลังใน BOM · ไม่นับของที่หน้างาน ผู้รับจ้าง คลังปิดผนึก ของเสีย และรอคัดแยก · เรียง Lot ใหม่สุดก่อน', n: kj.wrong.length, u: 'รายการ',
      cols: [['รหัส / ชื่อ'], ['Lot'], ['วันที่ตาม Lot'], ['อยู่ที่คลัง'], ['ช่อง'], ['ยอด Kingdee', 1]],
      rows: kj.wrong.map(function (r) { return [mpPart(r.part, r.name), mpT(r.lot), mpT(r.day ? r.day.split('-').reverse().join('/') : ''), mpT(kdPubWhShort(r.wh)), mpLocs([r.loc]), mpN(r.q, r.unit)]; }) },
    { k: 'kpost', g: G, task: 1, title: 'จ่ายแล้ว ยังไม่ตัด', desc: 'ใบเบิกที่จ่ายของแล้ว แต่ระบบตัดจ่ายใน Kingdee ไม่สำเร็จ และใบสั่งผลิตยังเบิกไม่ครบ ควรตรวจแล้วตัดใน Kingdee', n: kj.post.length, u: 'ใบ', wait: ww.reqWait || ww.moWait, cols: [['ใบเบิก'], ['ใบสั่งผลิต'], ['รหัส / ชื่อ'], ['จำนวน', 1], ['ช่องที่จ่าย'], ['สาเหตุ']],
      rows: kj.post.map(function (r) { return [{ t: r.id, h: '<div class="mp-doc">' + esc(r.id) + '<small>' + [r.by, r.at ? fmtWhen(r.at) : ''].filter(String).map(esc).join(' · ') + '</small></div>' }, { t: r.mo, h: '<div class="mp-doc">' + esc(r.mo) + '</div>' }, mpPart(r.part, r.name), mpN(r.q, bomUnit(r.part) || r.unit),
        mpLocs(r.locs.map(function (l) { return l.loc; }).filter(function (l, i, a) { return a.indexOf(l) === i; })), { t: r.why, h: '<span title="' + esc(r.why) + '">' + esc(mwwWhy(r.why)) + '</span>' }]; }) },
    { k: 'kdraft', g: G, task: 1, title: 'ใบสั่งผลิตรออนุมัติ', desc: 'ใบที่กำหนดให้เบิกจากคลังนี้ แต่รายการวัตถุดิบใน Kingdee ยังไม่อนุมัติ (Draft / Submitted) จึงยังเบิกไม่ได้', n: kj.draft.length, u: 'ใบ', wait: ww.moWait, cols: [['ใบสั่งผลิต'], ['ผลิต'], ['สถานะ'], ['วัตถุดิบที่ต้องใช้']],
      rows: kj.draft.map(function (e) { return [{ t: e.mo, h: '<div class="mp-doc">' + esc(e.mo) + '<small>' + esc(e.dept.replace(/ Production Line$/i, '')) + '</small></div>' }, mpPart(e.prod, e.prodName), mpT(e.st === 'Draft' ? 'ร่าง (Draft)' : 'ส่งแล้ว รออนุมัติ'),
        { t: e.list.map(function (r) { return r.part + ' × ' + r.q; }).join(', '), h: mpFold('kdraft|' + e.mo, e.list, 3, 'รหัส', function (L) { return L.map(function (r) { return '<div>' + esc(r.part) + ' <b>' + kdFmt(r.q) + '</b> <span class="mp-u">' + esc(r.unit) + '</span></div>'; }).join(''); }) }]; }),
      xls: function () { return [].concat.apply([], kj.draft.map(function (e) { return e.list.map(function (r) { return { 'ใบสั่งผลิต': e.mo, 'แผนก': e.dept, 'ผลิต': e.prod, 'ชื่อที่ผลิต': e.prodName, 'สถานะ': e.st, 'รหัส': r.part, 'ชื่อ': r.name, 'ต้องใช้': r.q, 'หน่วย': r.unit }; }); })); } },
    MWP.by === 'mo' ? mpMoTopic(ww) : { k: 'wmo', g: G, title: 'ใบสั่งผลิตเบิกไม่ครบ', desc: '1 แถว = 1 ใบสั่งผลิต · สั่งผลิต / Report / QC / รับเข้า = ยอดของสินค้าที่ใบนั้นผลิต · ในคลังนี้ = ยอดรวมของรหัส ใช้ร่วมกันทุกใบ · – = ยังไม่มีข้อมูล', n: ww.mo.length, u: 'รหัส · ' + kdFmt(ww.nMo) + ' แถว', wait: ww.moWait, cols: [['รหัส / ชื่อ'], ['ใบสั่งผลิต'], ['สั่งผลิต', 1], ['Report', 1], ['QC อนุมัติ', 1], ['รับเข้าคลัง', 1], ['จ่ายแล้ว'], ['รอเบิก', 1], ['ในคลังนี้', 1], ['ช่อง']], seg: 'mo', cls: 'mp-tight',
      rows: mpMoRows(mpShortFirst(ww.mo)),
      xls: function () { return mpXlsDocs(mpShortFirst(ww.mo), function (r) { var x = (MWW.rep.rows || {})[r.mo] || {}; return { 'ใบสั่งผลิต': r.mo, 'แผนก': r.dept, 'ผลิต': r.prod, 'ชื่อที่ผลิต': r.prodName, 'สั่งผลิต': mpOq(r), 'Report แล้ว': x.r, 'QC อนุมัติ': x.qc, 'รับเข้าคลังแล้ว': x.wh, 'ใบนี้ต้องใช้': r.need, 'ใบนี้จ่ายแล้ว': Math.max(0, Math.round((r.need - r.q) * 1000) / 1000), 'จ่ายแล้ว %': r.need ? Math.floor((r.need - r.q) * 100 / r.need) : '', 'ใบนี้รอเบิก': r.q }; }); } },
    { k: 'wresv', g: G, title: 'ถูกจองใน Kingdee', desc: 'ยอดในคลังนี้ที่ Kingdee จองไว้แล้ว (Reserved)', n: ww.resv.length, u: 'รายการ', wait: ww.resvWait, cols: [['รหัส / ชื่อ'], ['Lot'], ['จองไว้', 1], ['ยอดในช่อง', 1], ['ช่อง']],
      rows: ww.resv.map(function (e) { return [mpPart(e.part, e.name), mpT(e.lot), mpN(e.q, e.unit), mpN(e.have, e.unit), mpLocs([e.loc])]; }) },
    { k: 'wreq', g: A, title: 'ใบเบิกรอจ่าย', desc: 'ใบเบิกจากแอป Planner ที่ยังไม่จ่าย · แสดงทุกคลังที่มีรหัสนั้นอยู่', n: ww.req.length, u: 'รหัส', wait: ww.reqWait, cols: moCols('ใบเบิก'),
      rows: mpShortFirst(ww.req).map(function (e) { return [mpPart(e.part, e.name), mpDocs('wreq', e, function (r) { return '<div class="mp-doc">' + esc(r.id) + '<small>' + [r.by, r.at ? fmtWhen(r.at) : '', r.mo].filter(String).map(esc).join(' · ') + '</small></div>'; }), mpN(e.q, e.unit), mpN(e.have, e.unit), mpStatus(e), mpLocs(e.locs)]; }),
      xls: function () { return mpXlsDocs(mpShortFirst(ww.req), function (r) { return { 'ใบเบิก': r.id, 'ผู้เบิก': r.by, 'เวลา': r.at, 'ใบสั่งผลิต': r.mo, 'ใบนี้รอเบิก': r.q }; }); } },
    mvT('kmoves', G, 'kd', 'ความเคลื่อนไหวใน Kingdee', 'ยอดใน Kingdee ที่เปลี่ยน (รับเข้า / จ่ายออก / ย้าย)', 'Lot'),
    mvT('moves', A, 'app', 'ความเคลื่อนไหวในแอป', 'คนทำในแอป (บันทึก / ย้าย / เอาออก / แก้ยอด)', 'ผู้ทำ')
  ];
}
// ยอดผลิตของแต่ละใบ เรียงบรรทัดตรงกับช่อง "ใบสั่งผลิต" · k: oq สั่งผลิต / r Report / qc QC อนุมัติ / wh รับเข้าคลัง
// เลขใบสั่งผลิต → กดดู QR ของใบ (ข้อมูลใน QR = เลขใบสั่งผลิต) ให้เครื่องสแกนยิงจากหน้าจอได้
function mpMoBtn(r) { return '<button type="button" class="mp-link mp-mo" data-mpmo="' + esc(r.mo) + '" data-mpprod="' + esc(((r.prod || '') + ' ' + (r.prodName || '')).trim()) + '" title="ดู QR ใบสั่งผลิต">' + esc(r.mo) + '</button>'; }
function mpMoQr(mo, prod) {
  openModal('<div class="mp-qr"><h3>' + esc(mo) + '</h3>' + (prod ? '<p class="small muted">ผลิต ' + esc(prod) + '</p>' : '') + '<div class="mp-qr-img" id="mpQr" role="img" aria-label="QR ' + esc(mo) + '">กำลังสร้าง QR…</div><div class="actions"><button class="btn" id="mCancel">ปิด</button></div></div>');
  $('mCancel').onclick = closeModal;
  loadScriptOnce(QRGEN_URL).then(function () { if ($('mpQr')) scrapQrInto($('mpQr'), mo, 6); }, function () { if ($('mpQr')) $('mpQr').innerHTML = '<span class="err-text">สร้าง QR ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่</span>'; });
}
function mpOq(r) { return r.oq || ((MWW.rep.rows || {})[r.mo] || {}).oq || ''; } // ไฟล์รายการวัตถุดิบบางใบไม่มียอดสั่ง → ใช้จากไฟล์ Report
// 1 ใบสั่งผลิต = 1 แถว (รหัสเดียวกันอยู่ติดกัน) · จ่ายแล้ว / รอเบิก = ของใบนั้น · ในคลังนี้ = ยอดรวมของรหัส
function mpMoRows(L) {
  return [].concat.apply([], L.map(function (e) { return e.list.map(function (r) {
    return [mpPart(e.part, e.name), { t: r.mo, h: '<div class="mp-doc" title="' + esc(r.dept) + '">' + mpMoBtn(r) + '<small title="' + esc(r.prod + ' ' + r.prodName) + '">ผลิต ' + esc(r.prod) + '</small></div>' },
      mpProd(r, 'oq'), mpProd(r, 'r'), mpProd(r, 'qc'), mpProd(r, 'wh'), mpIssued({ list: [r], q: r.q, unit: e.unit }), mpN(r.q, e.unit),
      { t: e.have, h: mpN(e.have, e.unit).h + '<div>' + mpMoStatus(e, r) + '</div>', c: 'r' }, mpLocs(e.locs)];
  }); }));
}
// ===== มุมมองตามใบสั่งผลิต: 1 กลุ่ม = 1 ใบ ใต้ใบ = วัตถุดิบที่ยังเบิกไม่ครบและมีในคลังนี้ (ใบล่าสุดก่อน) =====
function mpMoGroups(L, q) {
  var m = {}; q = String(q || '').trim().toUpperCase();
  L.forEach(function (e) { e.list.forEach(function (r) { if (q && r.mo.toUpperCase().indexOf(q) < 0) return; (m[r.mo] = m[r.mo] || []).push({ e: e, r: r }); }); });
  return Object.keys(m).sort().reverse().map(function (k) {
    var I = m[k], s = I.filter(function (x) { return x.r.q > x.e.have + 0.001; });
    return { mo: k, r: I[0].r, items: s.concat(I.filter(function (x) { return s.indexOf(x) < 0; })), short: s.length };
  });
}
function mpMoTopic(ww, q) {
  var G = mpMoGroups(ww.mo, q), n = G.reduce(function (a, g) { return a + g.items.length; }, 0), P = [['สั่งผลิต', 'oq'], ['Report', 'r'], ['QC อนุมัติ', 'qc'], ['รับเข้าคลัง', 'wh']];
  return { k: 'wmo', g: 'kd', title: 'ใบสั่งผลิตเบิกไม่ครบ', desc: '1 กลุ่ม = 1 ใบสั่งผลิต ใบล่าสุดก่อน · ใต้ใบ = วัตถุดิบที่ยังเบิกไม่ครบ เฉพาะรหัสที่มีในคลังนี้ · ในคลังนี้ = ยอดรวมของรหัส ใช้ร่วมกันทุกใบ', n: ww.mo.length, hn: G.length, u: 'ใบ · ' + kdFmt(n) + ' รายการ', wait: ww.moWait, seg: 'mo', cls: 'mp-tight mp-bymo',
    cols: [['รหัส / ชื่อ'], ['จ่ายแล้ว'], ['รอเบิก', 1], ['ในคลังนี้', 1], ['ช่อง']],
    rows: [].concat.apply([], G.map(function (g) {
      var h = { grp: '<div class="mp-g"><div class="mp-g1">' + mpMoBtn(g.r) + '<span title="' + esc(g.r.dept) + '">ผลิต <b>' + esc(g.r.prod) + '</b> ' + esc(g.r.prodName) + '</span></div><div class="mp-g2">' + P.map(function (p) { return '<span>' + p[0] + ' ' + mpProd(g.r, p[1]).h + '</span>'; }).join('') +
        (g.short ? '<span class="mp-st bad">ขาด ' + g.short + ' จาก ' + g.items.length + ' รหัส</span>' : '<span class="mp-st ok">พอทุกรหัส</span>') + '</div></div>' };
      return [h].concat(g.items.map(function (x) { return [mpPart(x.e.part, x.e.name), mpIssued({ list: [x.r], q: x.r.q, unit: x.e.unit }), mpN(x.r.q, x.e.unit), { t: x.e.have, h: mpN(x.e.have, x.e.unit).h + '<div>' + mpMoStatus(x.e, x.r) + '</div>', c: 'r' }, mpLocs(x.e.locs)]; }));
    })),
    xls: function () { return [].concat.apply([], G.map(function (g) { return g.items.map(function (x) { var r = x.r, v = (MWW.rep.rows || {})[r.mo] || {}; return { 'ใบสั่งผลิต': r.mo, 'แผนก': r.dept, 'ผลิต': r.prod, 'ชื่อที่ผลิต': r.prodName, 'สั่งผลิต': mpOq(r), 'Report แล้ว': v.r, 'QC อนุมัติ': v.qc, 'รับเข้าคลังแล้ว': v.wh, 'รหัส': x.e.part, 'ชื่อ': x.e.name || '', 'ใบนี้ต้องใช้': r.need, 'ใบนี้จ่ายแล้ว': Math.max(0, Math.round((r.need - r.q) * 1000) / 1000), 'ใบนี้รอเบิก': r.q, 'ในคลังนี้': x.e.have, 'หน่วย': x.e.unit || '', 'ใบนี้ขาด': Math.max(0, Math.round((r.q - x.e.have) * 1000) / 1000), 'ช่อง': mpLocs(x.e.locs).t }; }); })); } };
}
function mpMoStatus(e, r) {
  if (r.q > e.have + 0.001) return '<span class="mp-st bad">ขาด ' + kdFmt(r.q - e.have) + '</span>';
  if (r.need && r.q < r.need * 0.01) return '<span class="mp-st mu">เหลือแต่เศษ</span>';
  if (e.q > e.have + 0.001) return '<span class="mp-st bad" title="รอเบิกรวม ' + e.list.length + ' ใบ ' + kdFmt(e.q) + ' ' + esc(e.unit || '') + '">ไม่พอทุกใบ</span>'; // พอสำหรับใบนี้ใบเดียว
  return '<span class="mp-st ok">พอ</span>';
}
function mpProd(r, k) {
  var rep = MWW.rep.rows, x = k === 'oq' ? mpOq(r) : rep && rep[r.mo] ? rep[r.mo][k] : '', o = mpOq(r);
  if (x === '') return { t: '', c: 'r', h: '<span class="mp-u">' + (k === 'oq' || rep ? '–' : MWW.rep.err ? 'โหลดไม่ได้' : '…') + '</span>' };
  return { t: x, c: 'r', h: k === 'oq' ? kdFmt(x) : '<b' + (o ? ' title="' + Math.floor(x * 100 / o) + '% ของที่สั่ง"' : '') + '>' + kdFmt(x) + '</b>' };
}
function mpXlsDocs(L, f) {
  var out = [];
  L.forEach(function (e) { e.list.forEach(function (r) { out.push(Object.assign({ 'รหัส': e.part, 'ชื่อ': e.name || '' }, f(r), { 'รอเบิกรวมทั้งรหัส': e.q, 'ในคลังนี้': e.have, 'หน่วย': e.unit || '', 'สถานะ': mpStatus(e).t, 'ช่อง': mpLocs(e.locs).t })); }); });
  return out;
}
function mpMove(m) {
  var kd = m.src === 'kd', t = kd ? (KDM_TYPE[m.type] || ['', m.type])[1] : String(MAP_EV[m.ev] || m.ev || '').replace(/<[^>]*>/g, ''), q;
  function has(x) { return x !== '' && x != null; }
  if (kd) q = { t: (m.type === 'out' ? -1 : 1) * m.q, h: '<b>' + (m.type === 'in' ? '+' : m.type === 'out' ? '−' : '') + kdFmt(m.q) + '</b>' };
  else if (has(m.qf) && has(m.qt) && m.qf !== m.qt) q = { t: kdFmt(m.qf) + ' → ' + kdFmt(m.qt), h: '<b>' + kdFmt(m.qf) + ' → ' + kdFmt(m.qt) + '</b>' };
  else { var v = has(m.qt) ? m.qt : has(m.qf) ? m.qf : ''; q = { t: v, h: v === '' ? '' : '<b>' + kdFmt(v) + '</b>' }; }
  q.c = 'r'; if (q.h && m.unit) q.h += ' <span class="mp-u">' + esc(m.unit) + '</span>';
  var ls = m.from && m.to && m.from !== m.to ? [m.from, m.to] : [m.to || m.from];
  return [{ t: m.at, h: esc(fmtWhen(m.at)) + '<small>' + esc(agoText(m.at)) + '</small>' }, mpT(t), mpPart(m.part, m.name), q,
    { t: ls.join(' → '), h: ls.map(mpLoc).join(' → ') }, mpT(kd ? m.lot : m.by)];
}

// เวลาที่ยอด Kingdee อัปเดตล่าสุด (เวลาในไฟล์ยอดของ Planner) · เก่าเกิน 2 ชม. = ตัวแดง · เรียกซ้ำจากตัวจับเวลาใน mywh.js
function mpSnapPaint() {
  var el = $('mpSnap'); if (!el) return;
  var t = kdSnapText(), ms = bkkMs(t), ago = agoText(t), old = ms && Date.now() - ms > 2 * 3600000, h;
  if (!ms) h = KD.err ? '<span class="err-text">' + esc(KD.err) + '</span>' : 'กำลังโหลดยอด Kingdee…';
  else h = '<span' + (old ? ' class="err-text"' : '') + '>Kingdee อัปเดตล่าสุด <b>' + esc(fmtWhen(t)) + '</b>' + (ago !== fmtWhen(t) ? ' (' + esc(ago) + ')' : '') + '</span>' +
    (KD.err ? '<span class="err-text"> · ' + esc(KD.err) + '</span>' : kdStaleHtml(true));
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
function renderMyWhPcBody() {
  mpSnapPaint();
  var el = $('mwBody'); if (!el) return;
  var w = mwPick();
  MW.sig = mwSig();
  if (!w) { el.innerHTML = '<div class="mp-card mp-empty">' + (myWhs().length ? '' : 'ยังไม่ได้กำหนดคลังที่รับผิดชอบ (แอดมินตั้งได้ใน เมนู → จัดการผู้ใช้ → แก้) · ') + 'เลือกคลังด้านบนเพื่อเริ่มดู</div>'; return; }
  if (!KD.rows.length) { el.innerHTML = '<div class="mp-card mp-empty">' + (KD.err ? esc(KD.err) : 'กำลังโหลดยอด Kingdee…') + '</div>'; return; }
  mwLoadMoves(false);
  var d = mwData(w), ww = mwwData(w, d), mv = mwMoves(w, d), tp = mpTopics(w, d, ww, mv);
  var free = d.cells.length - d.used, pct = d.cells.length ? Math.floor(d.used * 100 / d.cells.length) : 0, by = {};
  tp.forEach(function (t) { by[t.k] = t; });
  var tasks = tp.filter(function (t) { return t.g === 'app' && t.task; }), nApp = tasks.reduce(function (s, t) { return s + t.n; }, 0);
  var kdT = tp.filter(function (t) { return t.g === 'kd' && t.task; }), nKdT = kdT.reduce(function (s, t) { return s + t.n; }, 0), kdW = kdT.some(function (t) { return t.wait; });
  var nShort = ww.mo.filter(function (e) { return e.q > e.have + 0.001; }).length, nKd = mv.filter(function (m) { return m.src === 'kd'; }).length;
  $('mpSub').textContent = (kdPubWhShort(w) !== w ? w + ' · ' : '') + 'Kingdee ' + kdFmt(d.kdRows.length) + ' รายการ · ' + kdFmt(d.nParts) + ' รหัส' + (d.nPub ? ' · Public area ' + kdFmt(d.nPub) + ' รายการ' : '');

  var q = String(MW.q || '').trim(), cur = by[MWP.tab] || by.wmo;
  if (!cur.n && !cur.wait && !MWP.picked) cur = tp.filter(function (t) { return t.n; })[0] || cur; // หัวข้อที่จำไว้ว่าง → เปิดหัวข้อแรกที่มีงาน
  if (q.length >= 2) {
    var fl = mwFindList(d, q);
    cur = { k: '', title: 'ผลค้นหา “' + q + '”', desc: 'ของในคลังนี้ ทั้งยอด Kingdee และกล่องในแอป', n: fl.length, u: 'รหัส', cols: [['รหัส / ชื่อ'], ['Lot'], ['Kingdee', 1], ['แอป', 1], ['ช่อง']],
      rows: fl.map(function (e) { var lots = {}; Object.keys(e.locs).forEach(function (c) { Object.keys(e.locs[c].lots).forEach(function (l) { lots[l] = 1; }); }); lots = Object.keys(lots);
        return [mpPart(e.part, e.name), { t: lots.join(', '), h: esc(lots.slice(0, 3).join(', ')) + (lots.length > 3 ? ' <span class="mp-u">+' + (lots.length - 3) + '</span>' : '') }, mpN(e.kq, e.unit), mpN(e.aq, e.unit), mpLocs(e.locs)]; }) };
    if (!fl.length && !ww.moWait && q.length >= 4 && mpMoGroups(ww.mo, q).length) cur = mpMoTopic(ww, q); // ค้นด้วยเลขใบสั่งผลิต
  }
  MWP.cur = cur;
  if (cur.k === 'wmo') mwwLoadRep();

  function nav(t) {
    return '<button type="button" class="mp-nav' + (t.k === cur.k ? ' on' : '') + (t.n || t.wait ? '' : ' zero') + '" data-mpt="' + t.k + '"' + (t.k === cur.k ? ' aria-current="true"' : '') + '><span>' + (t.nav || t.title) + '</span><b>' + (t.wait ? '…' : kdFmt(t.n)) + '</b></button>';
  }
  function kpi(label, big, unit, sub) { return '<div class="mp-card mp-kpi"><span>' + label + '</span><b>' + big + (unit ? ' <i>' + unit + '</i>' : '') + '</b>' + sub + '</div>'; }
  var zero = tasks.filter(function (t) { return !t.n; }), showZero = MWP.zero || zero.some(function (t) { return t.k === cur.k; });
  var seg = function (name, on, a) { return '<span class="mp-seg">' + a.map(function (x) { return '<button type="button" data-mpseg="' + name + '" data-v="' + x[0] + '" class="' + (on === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>'; };
  var rows = cur.wait ? [] : cur.rows, lim = MWP_LIM;
  while (lim < rows.length && !rows[lim].grp && rows[lim - 1] && rows[0].grp) lim++; // มุมมองตามใบ: ไม่ตัดกลางใบ
  var show = MWP.more ? rows : rows.slice(0, lim), nLeft = rows.slice(show.length).filter(function (r) { return !r.grp; }).length;

  el.innerHTML = '<div class="mp-kpis">' +
      (d.cells.length ? kpi('พื้นที่ใช้แล้ว', pct + '%', kdFmt(d.used) + ' จาก ' + kdFmt(d.cells.length) + ' ช่อง', '<div class="mp-pb"><i style="width:' + pct + '%"></i></div>' + (free ? '<button type="button" class="mp-link" id="mwFree">ว่าง ' + kdFmt(free) + ' ช่อง</button>' : '<p>เต็มทุกช่อง</p>'))
        : kpi('พื้นที่ใช้แล้ว', '—', '', '<p>คลังนี้ยังไม่ได้กำหนดช่องบนผัง</p>')) +
      kpi('งานที่ต้องทำ', kdFmt(nApp + nKdT) + (kdW ? '…' : ''), '', '<p>ในแอป ' + kdFmt(nApp) + ' · ใน Kingdee ' + kdFmt(nKdT) + (kdW ? '…' : '') + '</p>') +
      kpi('ใบสั่งผลิตรอเบิก (' + (MWW.all ? 'ทั้งหมด' : MWW_DAYS + ' วัน') + ')', ww.moWait ? '…' : kdFmt(ww.mo.length), 'รหัส', '<p' + (nShort ? ' class="bad"' : '') + '>' + (ww.moWait ? mpWait(ww.moWait) : nShort ? 'ของไม่พอ ' + kdFmt(nShort) + ' รหัส' : 'ของพอทุกรหัส') + '</p>') +
      kpi('ความเคลื่อนไหว' + (MW.range === 'today' ? 'วันนี้' : ' 7 วัน'), mv.loading && !mv.length ? '…' : kdFmt(mv.length), '', '<p>Kingdee ' + kdFmt(nKd) + ' · แอป ' + kdFmt(mv.length - nKd) + '</p>') +
    '</div><div class="mp-main"><nav class="mp-card mp-side" aria-label="หัวข้อ">' +
      '<h2 class="kd">Kingdee</h2>' + tp.filter(function (t) { return t.g === 'kd'; }).map(nav).join('') +
      '<h2 class="app">App</h2>' + tasks.filter(function (t) { return t.n; }).map(nav).join('') + tp.filter(function (t) { return t.g === 'app' && !t.task; }).map(nav).join('') +
      (zero.length ? '<button type="button" class="mp-nav zero" id="mpZero" aria-expanded="' + showZero + '"><span>ไม่มีปัญหา ' + zero.length + ' หัวข้อ</span><b>' + (showZero ? '▴' : '▾') + '</b></button>' + (showZero ? zero.map(nav).join('') : '') : '') +
    '</nav><section class="mp-card mp-panel"><div class="mp-head"><div><h2>' + esc(cur.title) + ' <span>' + (cur.wait ? '' : kdFmt(cur.hn == null ? cur.n : cur.hn) + ' ' + cur.u) + '</span></h2><p>' + esc(cur.desc) + '</p></div>' +
      '<div class="mp-act">' + (cur.seg === 'mo' ? seg('by', q.length >= 2 ? 'mo' : MWP.by, [['part', 'ตามรหัส'], ['mo', 'ตามใบสั่งผลิต']]) + seg('mo', MWW.all ? 'all' : '', [['', MWW_DAYS + ' วัน'], ['all', 'ทั้งหมด']]) : cur.seg === 'range' ? seg('range', MW.range, [['today', 'วันนี้'], ['7d', '7 วัน']]) : '') +
      '<button type="button" class="btn small" id="mpXls"' + (rows.length ? '' : ' disabled') + '>Excel</button></div></div>' +
      (rows.length ? '<div class="mp-scroll"><table class="mp-t' + (cur.cls ? ' ' + cur.cls : '') + '"><thead><tr>' + cur.cols.map(function (c) { return '<th' + (c[1] ? ' class="r"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
          show.map(function (r) { if (r.grp) return '<tr class="mp-gr"><td colspan="' + cur.cols.length + '">' + r.grp + '</td></tr>'; return '<tr>' + r.map(function (c) { return '<td' + (c.c ? ' class="' + c.c + '"' : '') + '>' + c.h + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
          (nLeft ? '<div class="mp-foot"><button type="button" class="btn small" id="mpMore">แสดงทั้งหมด (อีก ' + kdFmt(nLeft) + ' แถว)</button></div>' : '')
        : '<div class="mp-empty">' + (cur.wait ? mpWait(cur.wait) : q.length >= 2 ? 'ไม่พบในคลังนี้' : 'ไม่มีรายการ') + '</div>') +
    '</section></div>';

  Array.prototype.forEach.call(el.querySelectorAll('[data-mpt]'), function (b) { b.onclick = function () {
    MWP.tab = b.getAttribute('data-mpt'); MWP.picked = true; MWP.more = false; store('pda_mywh_tab', MWP.tab);
    if (MW.q) { MW.q = ''; if ($('mwQ')) $('mwQ').value = ''; }
    renderMyWhPcBody();
  }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mpseg]'), function (b) { b.onclick = function () {
    var v = b.getAttribute('data-v'); MWP.more = false;
    if (b.getAttribute('data-mpseg') === 'by') { MWP.by = v; store('pda_mywh_moby', v); if (MW.q) { MW.q = ''; if ($('mwQ')) $('mwQ').value = ''; } }
    else if (b.getAttribute('data-mpseg') === 'mo') MWW.all = v === 'all'; else { MW.range = v; store('pda_mywh_range', v); }
    renderMyWhPcBody();
  }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwloc]'), function (b) { b.onclick = function () { mwGoCell(b.getAttribute('data-mwloc')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mpmo]'), function (b) { b.onclick = function () { mpMoQr(b.getAttribute('data-mpmo'), b.getAttribute('data-mpprod')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mpexp]'), function (b) { b.onclick = function () {
    var k = b.getAttribute('data-mpexp'), top = b.closest('tr').getBoundingClientRect().top;
    if (MWP.exp[k]) delete MWP.exp[k]; else MWP.exp[k] = 1;
    renderMyWhPcBody();
    var nb = Array.prototype.filter.call(document.querySelectorAll('[data-mpexp]'), function (x) { return x.getAttribute('data-mpexp') === k; })[0];
    if (nb) { nb.focus({ preventScroll: true }); if (top < 0) nb.closest('tr').scrollIntoView({ block: 'center' }); } // ย่อแล้วแถวหลุดจอ → เลื่อนกลับมาที่แถวเดิม
  }; });
  if ($('mpZero')) $('mpZero').onclick = function () { MWP.zero = !showZero; renderMyWhPcBody(); };
  if ($('mpMore')) $('mpMore').onclick = function () { MWP.more = true; renderMyWhPcBody(); };
  if ($('mwFree')) $('mwFree').onclick = function () { mwFreeModal(w); };
  $('mpXls').onclick = function () { mpExcel(w, MWP.cur); };
}
function mpWait(x) { return x === '…' ? 'กำลังโหลด…' : 'โหลดไม่ได้ จะลองใหม่เอง'; }

// Excel ของหัวข้อที่เปิดอยู่ (ทุกแถว) · ใบสั่งผลิต / ใบเบิก = 1 แถวต่อ 1 ใบ
function mpExcel(w, t) {
  var btn = $('mpXls'); if (btn) btn.disabled = true;
  loadScriptOnce(XLSX_URL).then(function () {
    var rows = t.xls ? t.xls() : t.rows.map(function (r) { var o = {}; t.cols.forEach(function (c, i) { o[c[0]] = r[i].t; }); return o; });
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'รายการ');
    XLSX.writeFile(wb, (kdPubWhShort(w) + '_' + t.title + '_' + workDay()).replace(/[\\\/:*?"<>|“”\s]+/g, '_') + '.xlsx');
    if (btn) btn.disabled = false;
  }).catch(function () { if (btn) btn.disabled = false; toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3500); });
}
