// ======================= 🏭 คลังของฉัน =======================
// พนักงานที่รับผิดชอบคลัง (แอดมินกำหนดใน 👥 จัดการผู้ใช้ · คลังหนึ่งมีได้หลายคน) เห็นทุกอย่างของคลังตัวเองในหน้าเดียว:
// ภาพรวม · งานที่ต้องทำ (ผิดคลัง / ยอดไม่ตรง / กล่องไม่มี Lot-ยอด / ของคลังนี้อยู่นอกช่องคลัง) · ความเคลื่อนไหว Kingdee · ค้นหาของในคลัง
// ขั้นแรก = ดูอย่างเดียว (ทุกคนเลือกดูคลังอื่นได้) · แตะช่อง → เปิดผัง Kingdee ที่ช่องนั้น (กรองคลังนี้)
// โหลดหลัง app.js → ใช้ข้อมูลเดียวกับแท็บ Kingdee: KD.rows / MAP.items / KDM.moves / HT.whs
var MW = { wh: store('pda_mywh_sel') || '', range: store('pda_mywh_range') === '7d' ? '7d' : 'today', ev: null, evKey: '', evLoading: '', kd7: null, kd7Key: '', kd7Loading: '', q: '', open: {}, sig: '', tick: 0, loadAt: 0 };

// คลังที่ผู้ใช้คนนี้รับผิดชอบ (จากทะเบียนผู้ใช้)
function myWhs() {
  var L = (window.USERS && USERS.list && USERS.list.users) || [], me = String(S.user || '').toUpperCase();
  var u = L.filter(function (x) { return String(x.name).toUpperCase() === me; })[0];
  return (u && u.whs) || [];
}
function mwPick() {
  var mine = myWhs(), all = whNames();
  if (MW.wh && (mine.indexOf(MW.wh) >= 0 || all.indexOf(MW.wh) >= 0)) return MW.wh;
  return mine[0] || '';
}
function mwSetWh(w) { MW.wh = w || ''; store('pda_mywh_sel', MW.wh); MW.sig = ''; MW.open = {}; renderMyWh(); }

function renderMyWh() {
  if (mwPc()) { renderMyWhPc(); return; } // จอกว้าง → mywh-pc.js
  var mine = myWhs(), w = mwPick(), all = whNames();
  $('main').innerHTML =
    '<section class="mw-head card">' +
      '<div class="mw-title">🏭 <b>คลังของฉัน</b>' + (S.user ? ' <span class="small muted">· ' + esc(S.user) + '</span>' : '') + '</div>' +
      (mine.length ? '<div class="mw-tabs">' + mine.map(function (x) {
        return '<button type="button" class="mw-tab' + (x === w ? ' on' : '') + '" data-mww="' + esc(x) + '" style="--whc:' + whColor(x) + '">' + esc(whShort(x)) + '</button>';
      }).join('') + '</div>' : '<div class="small muted">ยังไม่ได้กำหนดคลังที่รับผิดชอบ — ให้แอดมินตั้งใน ☰ → 👥 จัดการผู้ใช้ → ✏️ แก้ → 🏭 คลังที่รับผิดชอบ · ระหว่างนี้เลือกดูคลังด้านล่างได้</div>') +
      '<label class="small mw-other">' + (mine.length ? 'ดูคลังอื่น' : 'เลือกคลัง') + ' <select id="mwSel" class="field"><option value="">— เลือกคลัง —</option>' +
        all.map(function (x) { return '<option value="' + esc(x) + '"' + (x === w ? ' selected' : '') + '>' + esc(kdPubWhShort(x)) + (kdPubWhShort(x) !== x ? ' — ' + esc(x) : '') + (mine.indexOf(x) >= 0 ? ' ★' : '') + '</option>'; }).join('') +
      '</select></label>' +
    '</section>' +
    '<div id="mwBody"></div>' +
    (w ? '<section class="card"><div class="sec-title"><span>🔎 ค้นหาของในคลังนี้</span></div>' +
      '<input id="mwQ" class="field" autocomplete="off" spellcheck="false" placeholder="รหัส · Lot · ชื่อพาร์ท · Spec" value="' + esc(MW.q) + '"><div id="mwFind"></div></section>' : '');
  Array.prototype.forEach.call(document.querySelectorAll('[data-mww]'), function (b) { b.onclick = function () { mwSetWh(b.getAttribute('data-mww')); }; });
  $('mwSel').onchange = function () { mwSetWh(this.value); };
  if ($('mwQ')) $('mwQ').oninput = function () { MW.q = this.value; renderMyWhFind(); };
  MW.sig = '';
  mwLoad(true);
  renderMyWhBody();
}

// โหลดข้อมูลที่ต้องใช้ (ยอด Kingdee / ผังแอป / คลังของช่อง / ความเคลื่อนไหว)
function mwLoad(force) {
  if (!force && Date.now() - MW.loadAt < 60000) return;
  MW.loadAt = Date.now();
  if (!KD.rows.length || !KD.resv) loadKd(true); else kdCheck();
  htLoad(force);
  if (apiUrl()) { loadMap(false, true); loadKdMoves(); mwLoadMoves(true); }
  mwwLoad();
}
setInterval(function () {
  if (S.view !== 'mywh' || document.visibilityState === 'hidden') return;
  mwLoad(false);
  var sig = mwSig();
  if (sig !== MW.sig) renderMyWhBody(); else if (mwPc()) mpSnapPaint();
}, 3000);

function mwSig() { return [mwPick(), KD.snapshotAt, KD.rows.length, (KD.other || []).length, MAP.itemsSig, MAP.items.length, KDM.loadedAt, HT.at, S.recent.length, (USERS.list.users || []).length, MW.evAt || 0, MW.kd7Key, MWW.req.at, MWW.req.err, MWW.mo.at, MWW.mo.err, MWW.rep.at, MWW.rep.err].join('|'); }
// คำนวณทุกอย่างของคลัง w
function mwData(w) {
  var cells = (window.LOCATIONS || []).filter(function (c) { return whOf(c) === w; }), set = {};
  cells.forEach(function (c) { set[c] = 1; });
  var K = {}, A = {}, kdRows = [], outside = {}, nPub = 0;
  (KD.rows || []).forEach(function (r) {
    if (set[r[0]]) { var b = K[r[0]] || (K[r[0]] = {}); b[r[1]] = b[r[1]] || { q: 0, unit: r[4], wh: {} }; b[r[1]].q += r[3]; b[r[1]].wh[r[7]] = 1; }
    if (r[7] === w) { kdRows.push(r); if (!set[r[0]]) (outside[r[0]] || (outside[r[0]] = [])).push(r); }
  });
  (KD.pub || []).forEach(function (r) { if (r[7] === w) { kdRows.push(r); nPub++; } });
  var noLot = [], noQty = [];
  mapAllItems().forEach(function (it) {
    if (!set[it.loc] || isTestUser(it.by)) return;
    var b = A[it.loc] || (A[it.loc] = {}), e = b[it.part] || (b[it.part] = { q: 0, n: 0, noQty: 0, unit: it.unit || '' });
    var q = kdNum(it.qty); if (q == null) { e.noQty++; noQty.push(it); } else e.q += q;
    e.n++; if (!it.lot) noLot.push(it);
  });
  var used = 0, diff = [], kdOnlyC = [], appOnlyC = [];
  cells.forEach(function (c) {
    var k = K[c], a = A[c];
    if (k || a) used++;
    if (k && !a) { kdOnlyC.push(c); return; }
    if (a && !k) { appOnlyC.push(c); return; }
    if (!k) return;
    var parts = {}, bad = [];
    Object.keys(k).concat(Object.keys(a)).forEach(function (p) {
      if (parts[p]) return; parts[p] = 1;
      var kq = k[p] ? k[p].q : 0, aq = a[p] ? a[p].q : 0;
      if (a[p] && a[p].noQty) return; // กล่องไม่มียอด → อยู่ในรายการ "ไม่มียอด" แยก
      if (!kdQtyEq(kq, aq)) bad.push({ part: p, k: kq, a: aq, unit: (k[p] || a[p]).unit });
    });
    if (bad.length) diff.push({ loc: c, bad: bad });
  });
  var mis = whMis(), wrong = Object.keys(mis).filter(function (c) { return mis[c].want === w; }).sort();
  var parts = {}; kdRows.forEach(function (r) { parts[r[1]] = 1; });
  return { cells: cells, set: set, used: used, kdRows: kdRows, nParts: Object.keys(parts).length, nPub: nPub, outside: outside,
    wrong: wrong, mis: mis, diff: diff, kdOnly: kdOnlyC, appOnly: appOnlyC, noLot: noLot, noQty: noQty, K: K, A: A };
}

// ช่วงเวลา: วันนี้ / 7 วัน (วันทำงานเริ่ม 08:00)
function mwBounds() {
  var to = workDay(), from = MW.range === '7d' ? kdmAddDay(to, -6) : to;
  return { from: from, to: to, since: from + ' 08:00:00', until: kdmAddDay(to, 1) + ' 08:00:00', key: MW.range + '|' + from + '|' + to };
}
// โหลดความเคลื่อนไหวในแอป (Log) + Kingdee 7 วัน · ทุกคลังในคำขอเดียว แล้วกรองที่หน้าเว็บ
function mwLoadMoves(force) {
  if (!apiUrl()) return;
  var bd = mwBounds();
  if (force || (MW.evKey !== bd.key && MW.evLoading !== bd.key)) {
    MW.evLoading = bd.key;
    api('getLocationEvents', { dateFrom: bd.from, dateTo: bd.to }).then(function (d) {
      if (MW.evLoading !== bd.key) return;
      MW.evLoading = ''; MW.ev = d.events || []; MW.evKey = bd.key; MW.evAt = Date.now(); if (S.view === 'mywh') renderMyWhBody();
    }, function () { MW.evLoading = ''; });
  }
  if (MW.range === '7d' && (force || (MW.kd7Key !== bd.key && MW.kd7Loading !== bd.key))) {
    MW.kd7Loading = bd.key;
    api('getKingdeeMoves', { since: bd.since, until: bd.until, limit: 3000 }).then(function (d) {
      if (MW.kd7Loading !== bd.key) return;
      MW.kd7Loading = ''; MW.kd7 = d.moves || []; MW.kd7Key = bd.key; if (S.view === 'mywh') renderMyWhBody();
    }, function () { MW.kd7Loading = ''; });
  }
}
// รวมความเคลื่อนไหวของคลัง: 📊 ทำผ่าน Kingdee + 📱 ทำผ่านแอป · ใหม่ก่อน
// รายการที่ระบบหักให้อัตโนมัติตาม Kingdee (ผู้ทำ = Kingdee (อัตโนมัติ)) ไม่แสดงซ้ำ — มีรายการ Kingdee อยู่แล้ว
function mwMoves(w, d) {
  var pl = {}; d.kdRows.forEach(function (r) { pl[r[1] + '|' + r[2]] = 1; });
  var bd = mwBounds(), noBins = !d.cells.length, out = [];
  var kd = MW.range === '7d' ? (MW.kd7Key === bd.key ? MW.kd7 : null) : KDM.moves;
  (kd || []).forEach(function (m) {
    if (m[0] < bd.since || m[0] >= bd.until) return;
    if (!(d.set[m[4]] || d.set[m[5]] || (noBins && pl[m[2] + '|' + m[3]]))) return;
    out.push({ src: 'kd', at: m[0], type: m[1], part: m[2], lot: m[3], from: m[4], to: m[5], q: m[6], unit: m[7], name: m[8] });
  });
  (MW.evKey === bd.key ? MW.ev : []).forEach(function (e) {
    if (/^kingdee/i.test(e.by || '') || isTestUser(e.by)) return;
    if (!(d.set[e.from] || d.set[e.to])) return;
    out.push({ src: 'app', at: e.at, ev: e.ev, part: e.part, from: e.from, to: e.to, qf: e.qf, qt: e.qt, unit: e.unit, by: e.by });
  });
  out.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  out.loading = (MW.range === '7d' && MW.kd7Key !== bd.key) || (apiUrl() && MW.evKey !== bd.key);
  return out;
}
function mwMoveHtml(m) {
  var src = m.src === 'kd' ? '<span class="mw-src kd">📊 Kingdee</span>' : '<span class="mw-src app">📱 แอป</span>';
  var where = m.from && m.to && m.from !== m.to ? '<span class="loc-pill">' + esc(m.from) + '</span> → <span class="loc-pill">' + esc(m.to) + '</span>'
    : '<span class="loc-pill">' + esc(m.to || m.from) + '</span>';
  var what, sub;
  if (m.src === 'kd') {
    var t = KDM_TYPE[m.type] || ['•', m.type], sign = m.type === 'in' ? '+' : m.type === 'out' ? '−' : '';
    what = t[0] + ' <b>' + t[1] + ' ' + sign + kdFmt(m.q) + '</b> <span class="small muted">' + esc(m.unit || '') + '</span>';
    sub = esc(m.part) + (m.lot ? ' · Lot ' + esc(m.lot) : '') + ((m.name || (bomInfo(m.part) || {}).name) ? ' · ' + esc(m.name || bomInfo(m.part).name) : '');
  } else {
    var lab = MAP_EV[m.ev] || esc(m.ev), qty = '';
    if (m.qf !== '' && m.qt !== '' && m.qf != null && m.qt != null && m.qf !== m.qt) qty = ' ' + kdFmt(m.qf) + ' → ' + kdFmt(m.qt);
    else if (m.qt !== '' && m.qt != null) qty = ' ' + kdFmt(m.qt); else if (m.qf !== '' && m.qf != null) qty = ' ' + kdFmt(m.qf);
    what = '<b>' + lab + qty + '</b> <span class="small muted">' + esc(m.unit || '') + '</span>';
    sub = esc(m.part) + ((bomInfo(m.part) || {}).name ? ' · ' + esc(bomInfo(m.part).name) : '') + (m.by ? ' · 👤 ' + esc(m.by) : '');
  }
  return '<button type="button" class="find-item mw-mv" data-mwloc="' + esc(m.to || m.from) + '"><span class="find-main">' +
    '<span class="find-top">' + src + ' ' + where + ' ' + what + '</span>' +
    '<span class="find-sub">' + sub + '</span>' +
    '<span class="find-sub muted">' + esc(fmtWhen(m.at)) + ' · ' + esc(agoText(m.at)) + '</span></span></button>';
}

// ===== 📤 รอเบิกจากคลังนี้: ยอดจองใน Kingdee · ใบเบิกจากแอป Planner · ใบสั่งผลิตที่เบิกไม่ครบ =====
// ดึงจากไฟล์ของ OnHand-Inventory-Planner (ที่เดียวกับยอด Kingdee) เฉพาะตอนเปิดหน้านี้ · ไฟล์ไม่เปลี่ยน = เบราว์เซอร์ใช้ของเดิม (304)
// แสดงเฉพาะรหัสที่ยังมีของอยู่ในคลังนี้ · เก็บในหน่วยความจำเฉพาะแถวที่ใช้
var MWW_BASE = KD_URL.replace(/[^\/]*$/, ''), MWW_TTL = 10 * 60000, MWW_DAYS = 14;
var MWW = { all: false, req: { file: 'PartRequisitionsSeed.js', rows: null, at: 0, tryAt: 0, err: '' }, mo: { file: 'ProductionMaterialIssueSeed.js', rows: null, at: 0, tryAt: 0, err: '' },
  rep: { file: 'ProductionExecutionSeed.js', rows: null, at: 0, tryAt: 0, err: '' } }; // rep = Report / QC / รับเข้า ของใบสั่งผลิต (ไฟล์ใหญ่ → โหลดเฉพาะ PC ตอนเปิดหัวข้อใบสั่งผลิต)
function mwwLoad(force) { mwwFetch([['req', mwwReqRows], ['mo', mwwMoRows]], force); }
function mwwLoadRep() { mwwFetch([['rep', mwwRepRows]]); }
function mwwFetch(files, force) {
  files.forEach(function (x) {
    var o = MWW[x[0]];
    if (o.busy || (!force && Date.now() - o.tryAt < (o.err ? 60000 : MWW_TTL))) return;
    o.busy = true; o.tryAt = Date.now();
    fetch(MWW_BASE + o.file, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) {
      o.rows = x[1](JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)));
      o.at = Date.now(); o.err = ''; o.busy = false;
    }).catch(function (e) { o.err = e.message || 'error'; o.busy = false; }).then(function () { if (S.view === 'mywh') renderMyWhBody(); });
  });
}
// ใบสั่งผลิต → { r: Report แล้ว, qc: QC อนุมัติ, wh: คลังรับเข้า } (ยอดของสินค้าที่ใบนั้นผลิต ไม่ใช่ของวัตถุดิบ)
function mwwRepRows(d) {
  if (!d.executionByMo) throw new Error('รูปแบบไฟล์เปลี่ยน');
  var out = {}, n = function (v) { return Math.round((Number(v) || 0) * 1000) / 1000; };
  Object.keys(d.executionByMo).forEach(function (k) { var e = d.executionByMo[k]; out[k] = { oq: n(e.orderQty), r: n(e.reportQty), qc: n(e.qcConformingQty), wh: n(e.warehouseReceivedQty) }; });
  return out;
}
// ใบเบิกที่ยังไม่จ่าย (ไม่อ่านส่วนอื่นของไฟล์)
function mwwReqRows(d) {
  if (!Array.isArray(d.items)) throw new Error('รูปแบบไฟล์เปลี่ยน');
  function at(t) { var m = /^(\d\d?)\/(\d\d?)\/(\d{4}) (\d\d?:\d\d(:\d\d)?)/.exec(t || ''); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) + ' ' + (m[4].charAt(1) === ':' ? '0' : '') + m[4] : ''; }
  var out = d.items.filter(function (x) { return x.status === 'pending' && !x.deleted; }).map(function (x) {
    return { part: String(x.materialCode || '').trim(), name: x.materialName || '', q: Number(x.requestQty) || 0, unit: x.unit || '', mo: x.moNumber || '', id: x.reqId || '', by: x.requesterName || '',
      at: at(x.requestedAt || x.requestDate) };
  });
  // จ่ายของแล้ว แต่ระบบตัดจ่ายใน Kingdee ให้ไม่สำเร็จ (ไม่มีเลขใบโอน) → ต้องมีคนไปทำใน Kingdee
  out.post = d.items.filter(function (x) { return x.status === 'issued' && !x.deleted && !x.kingdeeTransferDoc && /^ข้าม/.test(x.kingdeeTransferStatus || ''); }).map(function (x) {
    return { part: String(x.materialCode || '').trim(), name: x.materialName || '', q: Number(x.requestQty) || 0, unit: x.unit || '', mo: x.moNumber || '', id: x.reqId || '', by: x.issuerName || '', at: at(x.issuedAt || x.requestedAt),
      why: String(x.kingdeeTransferStatus), onHand: String(x.onHandLocation || ''),
      locs: (Array.isArray(x.locations) ? x.locations : []).map(function (l) { return { loc: String(l.location || '').trim(), lot: String(l.lot || '').trim() }; }).filter(function (l) { return l.loc; }) };
  });
  return out;
}
// สาเหตุที่ตัดจ่ายใน Kingdee ไม่สำเร็จ (ข้อความจากระบบเป็นภาษาเทคนิค → สรุปสั้น)
function mwwWhy(s) {
  if (/ไม่พบ Storage Bin/.test(s)) return 'ไม่พบของในช่องที่จ่าย';
  if (/ไม่พอ/.test(s)) return 'ยอดใน Kingdee ไม่พอ';
  if (/timed? ?out|protocolTimeout/i.test(s)) return 'ระบบตอบช้าเกินเวลา';
  if (/ไม่พบปุ่ม|บันทึก\/อนุมัติไม่สำเร็จ/.test(s)) return 'บันทึก / อนุมัติใบไม่สำเร็จ';
  return s.replace(/^ข้าม\s*(\([^)]*\))?:?\s*/, '').slice(0, 60) || 'ไม่ทราบสาเหตุ';
}
// ใบเบิกที่จ่ายแล้วเป็นของคลังไหน: ยอด Kingdee ของช่องที่จ่าย → ข้อมูลช่องตอนเบิก → คลังของช่องบนผัง
function mwwPostWhs(r) {
  var out = {};
  r.locs.forEach(function (l) {
    var w = '';
    (KD.rows || []).concat(KD.pub || []).some(function (k) { if (k[0] === l.loc && k[1] === r.part && (!l.lot || k[2] === l.lot)) { w = k[7]; return true; } return false; });
    if (!w) r.onHand.split('|').some(function (t) { var m = /^\s*(.+?) \((.+)\)\s*$/.exec(t); if (m && m[1] === l.loc && !/defective|scrap/i.test(m[2])) { w = m[2]; return true; } return false; });
    w = w || whOf(l.loc); if (w) out[w] = 1;
  });
  return out;
}
// งานที่ต้องทำใน Kingdee ของคลัง w: ของยังไม่ระบุช่อง · จ่ายแล้วแต่ยังไม่ตัด · ใบสั่งผลิตรออนุมัติ
// รับเข้าผิดคลัง: คลังประจำของรหัสตาม BOM (Default Issuing Warehouse) = w แต่ยอด Kingdee อยู่คลังอื่น
// ไม่นับที่ที่ของไปอยู่ได้ตามปกติ: หน้างาน / ผู้รับจ้าง / คลังปิดผนึก / ของเสีย / รอคัดแยก
var MWK_OK = /sealed|defective|scrap|workshop|线边|outsourcing$|slow-moving|waiting (picking|screening)/i;
function mwkBomWh(part) { var b = (window.BOM || {})[part]; return b && b[3] ? whCanon((window.BOM_WH || [])[b[3]]) : ''; }
function mwkLotDay(lot) { var m = /^(20\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/.exec(lot || ''); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; }
function mwkWrong(w) {
  var out = [], memo = {};
  function add(loc, part, lot, q, unit, name, wh) {
    if (!wh || whCanon(wh) === w || (MWK_OK.test(wh) && !/waiting outsourcing/i.test(wh))) return;
    if (memo[part] === undefined) memo[part] = mwkBomWh(part);
    if (memo[part] === w) out.push({ loc: loc, part: part, lot: lot, q: q, unit: unit, name: name, wh: wh, day: mwkLotDay(lot) });
  }
  [KD.rows, KD.pub, KD.pubX].forEach(function (L) { (L || []).forEach(function (r) { add(r[0], r[1], r[2], r[3], r[4], r[5], r[7]); }); });
  (KD.other || []).forEach(function (r) { add(r[0], r[1], r[2], r[3], r[5], '', r[4]); }); // ช่องที่ไม่มีบนผัง
  return out.sort(function (a, b) { return a.day !== b.day ? (a.day < b.day ? 1 : -1) : a.part !== b.part ? (a.part < b.part ? -1 : 1) : a.lot < b.lot ? -1 : 1; });
}
function mwkData(w, d) {
  var open = {}, mos = {}, draft = [];
  (MWW.mo.rows || []).forEach(function (r) { open[r.mo + '|' + r.part] = 1; });
  ((MWW.mo.rows || {}).draft || []).forEach(function (r) {
    if (r.wh !== w) return;
    var e = mos[r.mo]; if (!e) { e = mos[r.mo] = { mo: r.mo, dept: r.dept, prod: r.prod, prodName: r.prodName, st: r.st, list: [] }; draft.push(e); }
    e.list.push(r);
  });
  return {
    pub: d.cells.length && !/defective|scrap/i.test(w) ? (KD.pub || []).filter(function (r) { return r[7] === w; }).sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] < b[2] ? -1 : 1; }) : [],
    // ใบสั่งผลิตยังเบิกไม่ครบเท่านั้น (ครบ / ปิดแล้ว = มีคนตัดใน Kingdee เองไปแล้ว)
    post: ((MWW.req.rows || {}).post || []).filter(function (r) { return open[r.mo + '|' + r.part] && mwwPostWhs(r)[w]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }),
    wrong: mwkWrong(w),
    draft: draft.sort(function (a, b) { return a.mo < b.mo ? 1 : -1; })
  };
}
// ใบสั่งผลิตที่อนุมัติแล้วและกำลังทำ · รอเบิก = ต้องใช้ − ที่ได้ไปแล้ว (เบิกตามใบ หรือโอนตรง ZJDB แล้วแต่อันไหนมากกว่า)
function mwwMoRows(d) {
  var ix = {}, out = []; (d.fields || []).forEach(function (f, i) { ix[f] = i; });
  ['moNumber', 'docStatus', 'taskStatus', 'materialCode', 'demandQty', 'ppbomIssuedQty', 'directTransferQty', 'issuingWarehouse'].forEach(function (f) { if (ix[f] == null) throw new Error('รูปแบบไฟล์เปลี่ยน'); });
  out.draft = [];
  (d.rows || []).forEach(function (r) {
    if (/^(Draft|Submitted)$/.test(r[ix.docStatus]) && r[ix.taskStatus] !== 'Complete') out.draft.push({ mo: r[ix.moNumber], dept: r[ix.department] || '', prod: r[ix.productCode] || '', prodName: r[ix.productName] || '', st: r[ix.docStatus],
      part: String(r[ix.materialCode] || '').trim(), name: r[ix.materialName] || '', q: Number(r[ix.demandQty]) || 0, unit: r[ix.unit] || '', wh: r[ix.issuingWarehouse] || '' });
    if (r[ix.docStatus] !== 'Approved' || !/^(Start|Partially Completed)$/.test(r[ix.taskStatus])) return;
    var need = Number(r[ix.demandQty]) || 0, got = Math.max(Number(r[ix.ppbomIssuedQty]) || 0, Number(r[ix.directTransferQty]) || 0), q = Math.round((need - got) * 1000) / 1000;
    if (q <= 0) return;
    var m = /(\d{4})(\d\d)(\d\d)/.exec(r[ix.moNumber]) || [];
    out.push({ part: String(r[ix.materialCode] || '').trim(), name: r[ix.materialName] || '', q: q, need: need, unit: r[ix.unit] || '', mo: r[ix.moNumber], dept: r[ix.department] || '', oq: Number(r[ix.orderQty]) || 0, prod: r[ix.productCode] || '', prodName: r[ix.productName] || '', day: m[1] ? m[1] + '-' + m[2] + '-' + m[3] : '' });
  });
  return out;
}
// ของที่มีในคลังนี้ต่อรหัส: { q, locs: { ช่อง: ยอด } }
function mwwStock(w, d) {
  var st = {};
  if (/defective|scrap/i.test(w)) return st; // ของเสีย / Scrap เบิกไปผลิตไม่ได้
  d.kdRows.concat((KD.pubX || []).filter(function (r) { return r[7] === w; })).forEach(function (r) {
    var e = st[r[1]] || (st[r[1]] = { q: 0, locs: {}, name: r[5], unit: r[4] }); e.q += r[3]; e.locs[r[0]] = (e.locs[r[0]] || 0) + r[3];
  });
  return st;
}
// รวมต่อรหัส: { part, name, unit, q (รอเบิกรวม), have, locs, list }
function mwwGroup(rows, st) {
  var g = {}, out = [];
  rows.forEach(function (r) {
    var s = st[r.part]; if (!s || !(s.q > 0)) return;
    var e = g[r.part]; if (!e) { e = g[r.part] = { part: r.part, name: r.name || s.name, unit: s.unit || r.unit, q: 0, have: s.q, locs: s.locs, list: [] }; out.push(e); }
    e.q += r.q; e.list.push(r);
  });
  // เบิกเกือบครบทุกใบแล้ว (เหลือไม่ถึง 1%) = เศษ → ไว้ท้ายสุด
  out.forEach(function (e) { e.rem = e.list.every(function (r) { return r.need && r.q < r.need * 0.01; }); });
  return out.filter(function (e) { return !e.rem; }).concat(out.filter(function (e) { return e.rem; }));
}
function mwwLocs(locs) {
  var c = Object.keys(locs).sort(function (a, b) { return (a === 'Public area') - (b === 'Public area') || (a < b ? -1 : 1); });
  return '<div class="mw-hit-locs">' + c.slice(0, 8).map(function (l) {
    var t = '<span class="loc-pill">' + esc(l) + '</span> ' + kdFmt(locs[l]);
    return LOCATION_SET[l] ? '<button type="button" class="mw-loc" data-mwloc="' + esc(l) + '">' + t + '</button>' : '<span class="mw-loc">' + t + '</span>';
  }).join('') + (c.length > 8 ? '<span class="small muted">… อีก ' + (c.length - 8) + ' ช่อง</span>' : '') + '</div>';
}
function mwwHtml(e, line) {
  var short = e.q > e.have + 0.001;
  return '<div class="mw-hit"><div><b>' + esc(e.part) + '</b> <span class="small muted">' + esc(e.name || '') + '</span></div>' +
    '<div class="small">รอเบิก <b>' + kdFmt(e.q) + '</b> · ในคลังนี้มี <b>' + kdFmt(e.have) + '</b> ' + esc(e.unit || '') + (short ? ' <span class="mw-short">ไม่พอ ขาด ' + kdFmt(e.q - e.have) + '</span>' : '') + (e.rem ? ' · เหลือแต่เศษ' : '') + '</div>' +
    e.list.slice(0, 3).map(function (r) { return '<div class="small muted">' + line(r) + '</div>'; }).join('') +
    (e.list.length > 3 ? '<div class="small muted">… อีก ' + (e.list.length - 3) + ' ใบ</div>' : '') + mwwLocs(e.locs) + '</div>';
}
// ข้อมูล 3 กลุ่มของคลัง w · …Wait: '' = พร้อม, '…' = กำลังโหลด, อื่น ๆ = ข้อผิดพลาด
function mwwData(w, d) {
  var st = mwwStock(w, d), from = kdmAddDay(workDay(), 1 - MWW_DAYS);
  var resv = (KD.resv || []).filter(function (r) { return r[7] === w; }).map(function (r) { return { part: r[1], name: r[5], unit: r[4], q: r[3], loc: r[0], lot: r[2], have: r[8] }; });
  var req = mwwGroup((MWW.req.rows || []).slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; }), st);
  var allMo = (MWW.mo.rows || []).filter(function (r) { return st[r.part] && st[r.part].q > 0; });
  var moR = (MWW.all ? allMo : allMo.filter(function (r) { return r.day >= from; })).sort(function (a, b) { return a.mo < b.mo ? 1 : a.mo > b.mo ? -1 : 0; }), mo = mwwGroup(moR, st);
  return { resv: resv, req: req, mo: mo, nMo: moR.length, resvWait: KD.resv ? '' : KD.err || '…', reqWait: MWW.req.rows ? '' : MWW.req.err || '…', moWait: MWW.mo.rows ? '' : MWW.mo.err || '…' };
}
function mwwCard(w, d) {
  var x = mwwData(w, d);
  var gs = [
    ['wresv', '🔒', 'ถูกจองใน Kingdee', 'ยอดในคลังนี้ที่ Kingdee จองไว้แล้ว (Reserved)', x.resv, x.resvWait, function (e) {
      return '<div class="mw-hit"><div><b>' + esc(e.part) + '</b> <span class="small muted">' + esc(e.name) + '</span></div><div class="small">จองไว้ <b>' + kdFmt(e.q) + '</b> จาก ' + kdFmt(e.have) + ' ' + esc(e.unit) + (e.lot ? ' · Lot ' + esc(e.lot) : '') + '</div>' + (function (l) { l[e.loc] = e.have; return mwwLocs(l); })({}) + '</div>';
    }],
    ['wreq', '📝', 'ใบเบิกรอจ่าย', 'ใบเบิกจากแอป Planner ที่ยังไม่จ่าย · แสดงทุกคลังที่มีรหัสนั้นอยู่', x.req, x.reqWait, function (e) {
      return mwwHtml(e, function (r) { return esc(r.id) + ' · ' + kdFmt(r.q) + ' ' + esc(r.unit) + (r.by ? ' · 👤 ' + esc(r.by) : '') + (r.at ? ' · ' + esc(fmtWhen(r.at)) : '') + (r.mo ? ' · ' + esc(r.mo) : ''); });
    }],
    ['wmo', '🏭', 'ใบสั่งผลิตที่ยังเบิกไม่ครบ', x.nMo + ' รายการ · นับเฉพาะใบที่อนุมัติแล้วและกำลังผลิต · ยอดในคลังเป็นยอดรวมของรหัส ไม่ได้กันไว้ให้ใบใดใบหนึ่ง', x.mo, x.moWait, function (e) {
      return mwwHtml(e, function (r) { return esc(r.mo) + ' · รอ ' + kdFmt(r.q) + ' จาก ' + kdFmt(r.need) + ' ' + esc(r.unit) + ' · ' + esc(r.dept.replace(/ Production Line$/i, '')); });
    }]
  ];
  return '<section class="card mw-wait"><div class="sec-title"><span>📤 รอเบิกจากคลังนี้</span>' +
    '<span class="seg mw-rg"><button type="button" data-mwwall="" class="' + (MWW.all ? '' : 'active') + '">' + MWW_DAYS + ' วัน</button><button type="button" data-mwwall="1" class="' + (MWW.all ? 'active' : '') + '">ทั้งหมด</button></span></div>' +
    '<div class="small muted">เฉพาะรหัสที่ยังมีของในคลังนี้ · ปุ่ม ' + MWW_DAYS + ' วัน / ทั้งหมด ใช้กับใบสั่งผลิต (วันที่เปิดใบ)</div>' +
    gs.map(function (g) {
      var L = g[4], wait = g[5], open = MW.open[g[0]] && L.length && !wait, lim = MW.open[g[0]] === 2 ? 1000 : 50;
      return '<div class="mw-task' + (L.length ? '' : ' none') + '"><button type="button" class="mw-task-h" data-mwwt="' + g[0] + '"' + (L.length && !wait ? '' : ' disabled') + '><span>' + g[1] + ' ' + g[2] + '</span>' +
        (wait ? '<span class="small muted">' + (wait === '…' ? 'กำลังโหลด…' : 'โหลดไม่ได้ · จะลองใหม่เอง') + '</span>' : '<b>' + L.length + '</b>') + '</button>' +
        (open ? '<div class="small muted">' + g[3] + '</div><div class="mw-task-list">' + L.slice(0, lim).map(g[6]).join('') + (L.length > lim ? '<button type="button" class="btn small" data-mwwmore="' + g[0] + '">ดูเพิ่ม (อีก ' + (L.length - lim) + ')</button>' : '') + '</div>' : '') + '</div>';
    }).join('') + '</section>';
}

function renderMyWhBody() {
  if (mwPc()) { renderMyWhPcBody(); return; }
  var el = $('mwBody'); if (!el) return;
  var w = mwPick();
  MW.sig = mwSig();
  if (!w) { el.innerHTML = ''; return; }
  if (!KD.rows.length) { el.innerHTML = '<section class="card center muted">กำลังโหลดยอด Kingdee…</section>'; return; }
  var d = mwData(w), fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var free = d.cells.length - d.used, pct = d.cells.length ? Math.floor(d.used * 100 / d.cells.length) : 0;
  var nOut = Object.keys(d.outside).filter(function (c) { return c !== 'Public area'; });
  mwLoadMoves(false);
  var mv = mwMoves(w, d), nm = { kd: 0, app: 0 };
  mv.forEach(function (m) { nm[m.src]++; });

  // งานที่ต้องทำ: [key, ไอคอน, หัวข้อ, คำอธิบาย, รายการ [{loc, html}]]
  var tasks = [
    ['wrong', '⚠', 'ของผิดคลัง', 'ช่องของคลังนี้ แต่มีของของคลังอื่นอยู่', d.wrong.map(function (c) {
      var g = d.mis[c].got; return { loc: c, html: Object.keys(g).map(function (x) { return esc(kdPubWhShort(x)) + ': ' + esc(g[x].slice(0, 3).join(', ')) + (g[x].length > 3 ? ' …' : ''); }).join(' · ') };
    })],
    ['diff', '🟡', 'ยอดแอปไม่ตรง Kingdee', 'ทั้งสองระบบมีของ แต่ยอดต่างกัน (เทียบระดับรหัส)', d.diff.map(function (x) {
      return { loc: x.loc, html: x.bad.slice(0, 3).map(function (b) { return esc(b.part) + ' Kingdee ' + kdFmt(b.k) + ' · แอป ' + kdFmt(b.a) + ' ' + esc(b.unit || ''); }).join('<br>') + (x.bad.length > 3 ? '<br>… อีก ' + (x.bad.length - 3) + ' รหัส' : '') };
    })],
    ['kdonly', '⚪', 'Kingdee มี แต่แอปยังไม่ได้สแกน', 'ควรสแกนเก็บเข้าให้ผังตรงกับของจริง', d.kdOnly.map(function (c) {
      var k = d.K[c]; return { loc: c, html: Object.keys(k).slice(0, 3).map(function (p) { return esc(p) + ' ' + kdFmt(k[p].q) + ' ' + esc(k[p].unit || ''); }).join(' · ') + (Object.keys(k).length > 3 ? ' …' : '') };
    })],
    ['apponly', '🟣', 'แอปมี แต่ Kingdee ไม่มี', 'ของอาจออกไปแล้วแต่ยังไม่ได้กดเอาออก หรือ Kingdee ยังไม่ได้รับเข้า', d.appOnly.map(function (c) {
      var a = d.A[c]; return { loc: c, html: Object.keys(a).slice(0, 3).map(function (p) { return esc(p) + ' ' + (a[p].noQty ? '(ไม่มียอด)' : kdFmt(a[p].q)) + ' ' + esc(a[p].unit || ''); }).join(' · ') + (Object.keys(a).length > 3 ? ' …' : '') };
    })],
    ['noqty', '✏️', 'กล่องที่ยังไม่มียอด', 'ใส่ยอดให้ครบ ระบบถึงเทียบ / ตัดตาม Kingdee ให้ได้', d.noQty.map(function (it) { return { loc: it.loc, html: esc(it.part) + (it.lot ? ' · Lot ' + esc(it.lot) : '') + ' · ' + esc(it.by || '') }; })],
    ['nolot', '🏷', 'กล่องที่ไม่มี Lot', 'ไม่มี Lot = ตัดตาม Lot ไม่ได้', d.noLot.map(function (it) { return { loc: it.loc, html: esc(it.part) + ' · ' + esc(fmtQty(it.qty, it.unit) || '-') + ' · ' + esc(it.by || '') }; })],
    ['outside', '📍', 'ของคลังนี้อยู่นอกช่องของคลัง', 'Kingdee บอกว่าเป็นของคลังนี้ แต่วางในช่องที่กำหนดเป็นคลังอื่น / ยังไม่กำหนด', nOut.sort().map(function (c) {
      var rs = d.outside[c]; return { loc: c, html: (whOf(c) ? 'ช่องของ ' + esc(kdPubWhShort(whOf(c))) + ' · ' : 'ช่องยังไม่กำหนดคลัง · ') + rs.slice(0, 3).map(function (r) { return esc(r[1]) + ' ' + kdFmt(r[3]); }).join(' · ') + (rs.length > 3 ? ' …' : '') };
    })]
  ];
  var nTask = tasks.reduce(function (s, t) { return s + t[4].length; }, 0);

  el.innerHTML =
    '<section class="card mw-sum"><div class="mw-sum-h"><span class="wh-tag" style="margin-left:0;background:' + whColor(w) + '">' + esc(whShort(w)) + '</span> <span class="small muted">' + esc(w) + '</span></div>' +
      (d.cells.length ? '<div class="stats kd-cap-stats"><div><b>' + fmt(d.cells.length) + '</b><span>ช่องของคลัง</span></div>' +
        '<div><b class="kd-cap-used">' + fmt(d.used) + '</b><span>ใช้แล้ว (' + pct + '%)</span></div>' +
        '<div><b class="kd-cap-free">' + fmt(free) + '</b><span>ว่าง</span></div></div>' +
        '<div class="kd-cap-bar"><i style="width:' + pct + '%"></i></div>'
        : '<div class="small muted">คลังนี้ยังไม่ได้กำหนดช่องบนผัง (แอดมิน: แท็บ Kingdee → 📏 ความสูง / 🏭 คลังช่อง) — สรุปจากยอด Kingdee อย่างเดียว</div>') +
      '<div class="small">📦 Kingdee: <b>' + fmt(d.kdRows.length) + '</b> รายการ · <b>' + fmt(d.nParts) + '</b> รหัส' + (d.nPub ? ' · Public area ' + d.nPub + ' รายการ' : '') +
        ' · ความเคลื่อนไหว' + (MW.range === 'today' ? 'วันนี้' : ' 7 วัน') + ' 📊 Kingdee ' + nm.kd + ' · 📱 แอป ' + nm.app + '</div>' +
      (d.cells.length ? '<div class="actions"><button type="button" class="btn small" id="mwMap">🗺 เปิดผัง Kingdee คลังนี้</button>' + (free ? '<button type="button" class="btn small" id="mwFree">🟩 ช่องว่าง ' + free + ' ช่อง</button>' : '') + '</div>' : '') +
    '</section>' +
    '<section class="card"><div class="sec-title"><span>📝 งานที่ต้องทำ ' + (nTask ? '<b class="mw-badge">' + nTask + '</b>' : '✅') + '</span><span class="small muted">แตะช่อง → เปิดในผัง</span></div>' +
      tasks.map(function (t) {
        var list = t[4], open = MW.open[t[0]], lim = open ? 200 : 0;
        return '<div class="mw-task' + (list.length ? '' : ' none') + '"><button type="button" class="mw-task-h" data-mwt="' + t[0] + '"' + (list.length ? '' : ' disabled') + '>' +
          '<span>' + t[1] + ' ' + t[2] + '</span><b>' + list.length + '</b></button>' +
          (open && list.length ? '<div class="small muted">' + t[3] + '</div><div class="mw-task-list">' + list.slice(0, lim).map(function (x) {
            return '<button type="button" class="find-item" data-mwloc="' + esc(x.loc) + '"><span class="loc-pill">' + esc(x.loc) + '</span><span class="find-main"><span class="find-sub">' + x.html + '</span></span></button>';
          }).join('') + (list.length > lim ? '<div class="small muted">… อีก ' + (list.length - lim) + ' รายการ</div>' : '') + '</div>' : '') + '</div>';
      }).join('') +
    '</section>' + mwwCard(w, d) +
    '<section class="card"><div class="sec-title"><span>📈 ความเคลื่อนไหวของคลังนี้</span>' +
      '<span class="seg mw-rg"><button type="button" data-mwr="today" class="' + (MW.range === 'today' ? 'active' : '') + '">วันนี้</button><button type="button" data-mwr="7d" class="' + (MW.range === '7d' ? 'active' : '') + '">7 วัน</button></span></div>' +
      '<div class="small muted"><span class="mw-src kd">📊 Kingdee</span> = ยอดใน Kingdee เปลี่ยน · <span class="mw-src app">📱 แอป</span> = คนทำในแอป (บันทึก / ย้าย / เอาออก / แก้ยอด)</div>' +
      '<div class="find-list mw-moves">' + (mv.length ? mv.slice(0, MW.more ? 300 : 30).map(mwMoveHtml).join('') : '<div class="empty-list muted">' + (mv.loading ? 'กำลังโหลด…' : 'ไม่มีความเคลื่อนไหว') + '</div>') + '</div>' +
      (mv.length > 30 && !MW.more ? '<button type="button" class="btn small" id="mwMore">ดูเพิ่ม (อีก ' + (mv.length - 30) + ')</button>' : '') +
    '</section>';

  Array.prototype.forEach.call(el.querySelectorAll('[data-mwt]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-mwt'); MW.open[k] = !MW.open[k]; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwwt]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-mwwt'); MW.open[k] = MW.open[k] ? 0 : 1; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwwmore]'), function (b) { b.onclick = function () { MW.open[b.getAttribute('data-mwwmore')] = 2; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwwall]'), function (b) { b.onclick = function () { MWW.all = !!b.getAttribute('data-mwwall'); renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwr]'), function (b) { b.onclick = function () { MW.range = b.getAttribute('data-mwr'); store('pda_mywh_range', MW.range); MW.more = 0; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwloc]'), function (b) { b.onclick = function () { mwGoCell(b.getAttribute('data-mwloc')); }; });
  if ($('mwMore')) $('mwMore').onclick = function () { MW.more = 1; renderMyWhBody(); };
  if ($('mwMap')) $('mwMap').onclick = function () { mwGoCell(''); };
  if ($('mwFree')) $('mwFree').onclick = function () { mwFreeModal(w); };
  renderMyWhFind(d);
}
function mwFreeModal(w) {
    var fr = whEmptyCells(w);
    openModal('<h3>🟩 ช่องว่างของ ' + esc(whShort(w)) + ' (' + fr.length + ')</h3><p class="small muted">ไม่มีของทั้งในแอปและ Kingdee</p>' +
      '<div class="mw-free">' + fr.map(function (c) { return '<button type="button" class="loc-pill" data-mwfree="' + esc(c) + '">' + esc(c) + '</button>'; }).join(' ') + '</div>' +
      '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
    $('mCancel').onclick = closeModal;
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-mwfree]'), function (b) { b.onclick = function () { closeModal(); mwGoCell(b.getAttribute('data-mwfree')); }; });
}

// ค้นหาของในคลัง: ยอด Kingdee ของคลังนี้ (ทุกช่อง) + กล่องในแอปที่อยู่ในช่องของคลัง
function renderMyWhFind(d) {
  var el = $('mwFind'); if (!el) return;
  var w = mwPick(), q = String(MW.q || '').trim().toUpperCase();
  if (q.length < 2) { el.innerHTML = '<div class="small muted">พิมพ์อย่างน้อย 2 ตัว</div>'; return; }
  d = d || mwData(w);
  var list = mwFindList(d, q);
  if (!list.length) { el.innerHTML = '<div class="small muted">ไม่พบในคลังนี้</div>'; return; }
  el.innerHTML = '<div class="small muted">พบ ' + list.length + ' รหัส</div>' + list.slice(0, 40).map(function (e) {
    return '<div class="mw-hit"><div><b>' + esc(e.part) + '</b> ' + (e.name ? '<span class="small muted">' + esc(e.name) + '</span>' : '') + '</div>' +
      '<div class="small">Kingdee <b>' + kdFmt(e.kq) + '</b> · แอป <b>' + kdFmt(e.aq) + '</b> ' + esc(e.unit || '') + '</div>' +
      '<div class="mw-hit-locs">' + Object.keys(e.locs).sort().map(function (c) {
        var l = e.locs[c], lots = Object.keys(l.lots);
        return '<button type="button" class="mw-loc" data-mwloc="' + esc(c) + '"><span class="loc-pill">' + esc(c) + '</span> ' + kdFmt(l.k || l.a) + (lots.length ? ' <span class="muted">Lot ' + esc(lots.slice(0, 2).join(', ')) + (lots.length > 2 ? ' …' : '') + '</span>' : '') + '</button>';
      }).join('') + '</div></div>';
  }).join('') + (list.length > 40 ? '<div class="small muted">… อีก ' + (list.length - 40) + ' รหัส — พิมพ์ให้เจาะจงขึ้น</div>' : '');
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwloc]'), function (b) { b.onclick = function () { var c = b.getAttribute('data-mwloc'); if (c !== 'Public area') mwGoCell(c); }; });
}
function mwFindList(d, q) {
  q = String(q || '').trim().toUpperCase();
  var g = {};
  function hit(part) { var b = bomInfo(part) || {}, sp = kdSpecOf(part) || ''; return [part, b.name || '', sp].join(' ').toUpperCase(); }
  d.kdRows.forEach(function (r) {
    if ((hit(r[1]) + ' ' + String(r[5] || '') + ' ' + String(r[6] || '') + ' ' + String(r[2] || '')).toUpperCase().indexOf(q) < 0) return;
    var e = g[r[1]] || (g[r[1]] = { part: r[1], name: r[5], unit: r[4], kq: 0, aq: 0, locs: {} });
    e.kq += r[3]; var l = e.locs[r[0]] || (e.locs[r[0]] = { k: 0, a: 0, lots: {} }); l.k += r[3]; if (r[2]) l.lots[r[2]] = 1;
  });
  mapAllItems().forEach(function (it) {
    if (!d.set[it.loc] || isTestUser(it.by)) return;
    if ((hit(it.part) + ' ' + String(it.lot || '')).indexOf(q) < 0) return;
    var e = g[it.part] || (g[it.part] = { part: it.part, name: (bomInfo(it.part) || {}).name || '', unit: it.unit, kq: 0, aq: 0, locs: {} });
    var n = kdNum(it.qty) || 0; e.aq += n; var l = e.locs[it.loc] || (e.locs[it.loc] = { k: 0, a: 0, lots: {} }); l.a += n; if (it.lot) l.lots[it.lot] = 1;
  });
  return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.kq - a.kq; });
}

// เปิดแท็บ Kingdee กรองคลังนี้ (+ เลื่อนไปช่อง แล้วเปิดรายละเอียดช่อง)
function mwGoCell(loc) {
  var w = mwPick();
  if (w) { KDW.wh = w; store('pda_kd_wh', w); kdBinAge.key = null; }
  S.view = 'kd'; store('pda_view', 'kd'); render();
  if (!loc || !LOCATION_SET[loc]) return;
  setTimeout(function () { mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 400); }, 500);
}
