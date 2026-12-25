// ======================= PDA Location Scan — หน้าจอหลัก =======================
// ใช้กับ Zebra DataWedge แบบ Keystroke output + ENTER: ค่าที่สแกนจะถูก "พิมพ์" ลงช่องสแกนแล้วกด Enter ให้เอง

var APP_VERSION = '20261225-1840'; // ตั้งโดย tools/bump-version.py
var MAX_RECENT = 200;
var SYNC_BATCH = 20;

var S = {
  view: ['scan', 'manual', 'count', 'map', 'kd', 'stock', 'mywh', 'cycle', 'sale', 'scrap', 'history', 'label', 'blankqr', 'prodreport'].indexOf(store('pda_view')) >= 0 ? store('pda_view') : 'scan', // เปิดแอป / รีเฟรช → อยู่หน้าเดิม
  user: validName(store('pda_user')) ? store('pda_user') : '', // ชื่อ "0" ฯลฯ ที่ตั้งไว้กันแอบอ้าง = ถือว่ายังไม่มีชื่อ
  device: store('pda_device') || '',
  location: locLocked(store('pda_loc')) ? '' : (store('pda_loc') || ''),
  recent: storeJson('pda_recent') || [],
  countRecent: storeJson('pda_count_recent') || [],
  saleRecent: storeJson('pda_sale_recent') || [], // นับงานขาย (ขึ้นรถ) · js/sale.js
  backTo: store('pda_back_to') || '',
  draft: storeJson('pda_draft'),
  syncing: false,
  countSyncing: false,
  online: true,
  photoQueue: storeJson('pda_photo_queue') || [], // [{photo_id, scan_id}] รูปที่ยังไม่ได้อัปโหลด (ตัวรูปอยู่ใน IndexedDB)
  photoSyncing: false,
  photoCache: {},
  msg: null,
  hist: { filter: { dateFrom: '', dateTo: '', shift: '', location: '', user: '', q: '', includeDeleted: false }, auto: true, users: storeJson('pda_users') || [], lots: storeJson('pda_lots') || [], data: null, loading: false, error: '' }
};

// ---------- helpers ----------
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function pad(n) { return (n < 10 ? '0' : '') + n; }
// วันทำงานตัดที่ 08:00 (08:00 – 07:59 ของอีกวัน) · กะเช้า 08:00–19:59 · กะดึก 20:00–07:59
var WD_DAY_START = 8, WD_NIGHT_START = 20;
var SHIFT_TEXT = { day: 'เช้า', night: 'ดึก' };
function workDay(d) {
  d = d ? new Date(d) : new Date();
  if (d.getHours() < WD_DAY_START) d.setDate(d.getDate() - 1);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function currentShift() { var h = new Date().getHours(); return h >= WD_DAY_START && h < WD_NIGHT_START ? 'day' : 'night'; }
function shiftOf(at) { // 'yyyy-MM-dd HH:mm:ss' → { date, shift }
  var m = String(at || '').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d)/);
  if (!m) return { date: '', shift: '' };
  var h = Number(m[4]);
  return { date: workDay(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), h)), shift: h >= WD_DAY_START && h < WD_NIGHT_START ? 'day' : 'night' };
}
// ---------- BOM: รหัสสินค้า → ชื่อ / Specification (js/bom.js) ----------
function bomInfo(code) {
  var c = code ? String(code).trim() : '', b = window.BOM && c ? window.BOM[c] : null, p = (c && typeof PLN !== 'undefined' && PLN && PLN.m && PLN.m[c]) || null;   // p = ชื่อ/spec จาก Material Planner (สำรองเมื่อ BOM ไม่มี/ว่าง)
  if (!b && !p) return null;
  return { name: (b && b[0]) || (p && p[0]) || '', spec: (b && b[1]) || (p && p[1]) || '', org: b ? ((window.BOM_ORG || [])[b[2]] || '') : '', wh: b ? ((window.BOM_WH || [])[b[3]] || '') : '' };
}
function bomLine(code) {
  var b = bomInfo(code); if (!b || !(b.name || b.spec)) return '';
  return '<div class="bom-line">' + (b.name ? '<span class="bom-name">' + esc(b.name) + '</span>' : '') + (b.spec ? '<span class="bom-spec">' + esc(b.spec) + '</span>' : '') + '</div>';
}
// บรรทัด 2–6 ของแต่ละรายการ: ชื่อ / Spec / จำนวน / Lot / Location (บรรทัด 1 = รหัส อยู่ใน row-top)
function itemLines(r, qtyHtml, locHtml) {
  var b = bomInfo(r.part_code) || {};
  function line(k, v, cls) { return '<div class="il' + (cls ? ' ' + cls : '') + '"><span class="il-k">' + k + '</span><span class="il-v">' + (v || '<span class="muted">-</span>') + '</span></div>'; }
  return '<div class="ilines">' + partThumbHtml(r.part_code) +
    line('ชื่อ', ((b.name || partNameSpec(r.part_code)[0]) ? esc(b.name || partNameSpec(r.part_code)[0]) : '') + (r.part_code ? pkwBtnHtml(r.part_code) : ''), 'il-name') +
    line('Spec', (b.spec || kdSpecOf(r.part_code)) ? esc(b.spec || kdSpecOf(r.part_code)) : '', 'il-spec') + // BOM ก่อน ไม่มี → ใช้ Spec จาก Kingdee
    line('จำนวน', qtyHtml !== undefined ? qtyHtml : esc(fmtQty(r.qty, kdU(r)))) +
    line('Lot', (r.lot_no ? esc(r.lot_no) + lotKdTag(r) : '') + (r.pkg_ref ? ' <span class="muted small">· Pkg ' + esc(r.pkg_ref) + '</span>' : '')) +
    line('Location', locHtml !== undefined ? locHtml : (r.location ? '<span class="loc-pill">' + esc(r.location) + '</span>' : '')) +
    (r.note ? line('หมายเหตุ', '<span class="note-v">📝 ' + esc(r.note) + '</span>') : '') +
  '</div>';
}

// รหัสสินค้าที่ชื่อหรือ Specification มีคำค้นนี้ (ส่งไปให้เซิร์ฟเวอร์ค้นต่อ)
function bomSearch(q) {
  q = String(q || '').trim().toLowerCase(); if (q.length < 2 || !window.BOM) return [];
  var out = [];
  for (var k in window.BOM) {
    var b = window.BOM[k];
    if ((b[0] + ' ' + b[1]).toLowerCase().indexOf(q) >= 0) { out.push(k); if (out.length >= 500) break; }
  }
  return out;
}
// "วันนี้" = วันทำงาน (08:00 – 07:59 ของอีกวัน) · calToday = วันตามปฏิทิน (ใช้แสดงเวลา)
function today() { return workDay(); }
function calToday() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function hhmm(iso) {
  if (!iso) return '';
  if (/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(iso)) return iso.slice(11, 19);
  var d = new Date(iso); return isNaN(d) ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}
function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
function fmtQty(q, u) { return q === '' || q == null ? '' : (Number(q).toLocaleString('en-US', { maximumFractionDigits: 3 }) + (u ? ' ' + u : '')); }

function saveRecent() {
  var keep = [], others = 0;
  S.recent.forEach(function (r) {
    if (r.status === 'pending') keep.push(r);
    else if (others++ < MAX_RECENT) keep.push(r);
  });
  S.recent = keep;
  storeJson('pda_recent', S.recent);
}
function saveCountRecent() {
  var keep = [], others = 0;
  S.countRecent.forEach(function (r) {
    if (r.status === 'pending') keep.push(r);
    else if (others++ < MAX_RECENT) keep.push(r);
  });
  S.countRecent = keep;
  storeJson('pda_count_recent', S.countRecent);
}
function isStockScan() { return S.view === 'scan' && S.backTo === 'stock'; }
function setBackTo(v) { S.backTo = v || ''; store('pda_back_to', S.backTo); }
function activeRecent() { return isStockScan() ? S.countRecent : S.recent; }
function saveActiveRecent() { if (isStockScan()) saveCountRecent(); else saveRecent(); }

function toast(text, ms) {
  var t = $('toast'); t.textContent = text; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add('hidden'); }, ms || 2200);
}

// ---------- เสียง / สั่น ----------
var audioCtx = null;
function beep(ok) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    var seq = ok ? [[1800, 0.09]] : [[400, 0.18], [300, 0.25]];
    var t = audioCtx.currentTime;
    seq.forEach(function (s) {
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = s[0]; o.type = 'square'; g.gain.value = 0.15;
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + s[1]); t += s[1] + 0.04;
    });
  } catch (e) { /* ไม่มีเสียงก็ไม่เป็นไร */ }
  if (navigator.vibrate) navigator.vibrate(ok ? 60 : [200, 80, 200]);
}

function setMsg(type, text, camFor) { S.msg = { type: type, text: text, at: Date.now(), camFor: camFor || '' }; renderMsg(); }

// ======================= Layout =======================
var VIEWS = [['scan', '📷', 'สแกน'], ['manual', '⌨️', 'กรอกเอง'], ['map', '🗺', 'ผัง'], ['kd', '📊', 'Kingdee'], ['stock', '📋', 'นับสต๊อก'], ['mywh', '🏭', 'คลังของฉัน'], ['cycle', '🔄', 'Cycle count'], ['sale', '🚚', 'นับงานขาย'],
  ['history', '🕘', 'ประวัติ / ลบ'], ['count', '🔢', 'นับรูป'], ['scrap', '♻️', 'Scrap'], ['label', '🎞', 'นับลาเบล'], ['blankqr', '🏷️', 'QR เปล่า / งานเศษ'], ['prodreport', '🏭', 'Report ผลผลิต'], ['parts', '📐', 'ตั้งค่าพาร์ท']];
function viewInfo(v) { return VIEWS.filter(function (x) { return x[0] === v; })[0] || VIEWS[0]; }
function pendingCount() {
  return S.recent.filter(function (r) { return r.status === 'pending'; }).length +
    S.countRecent.filter(function (r) { return r.status === 'pending'; }).length +
    S.saleRecent.filter(function (r) { return r.status === 'pending'; }).length;
}

function render() {
  store('pda_view', S.view);
  if (window.lcStopInline) { window.lcStopInline(); window.lcStopInline = null; } // ออกจากหน้านับลาเบล/วาดใหม่ → ปิดกล้อง
  if (window.prStopPoll) window.prStopPoll();
  if (!isMapView()) closeRackZoom();
  if (!htOk()) { HT.mode = false; HT.sel = {}; HT.pin = ''; htBarRemove(); }
  var pending = pendingCount(), cur = viewInfo(S.view);
  $('app').innerHTML =
    '<header class="top">' +
      '<button class="icon burger" id="btnMenu" aria-label="เมนู" aria-expanded="false">☰' + (pending ? '<b class="badge burger-badge">' + pending + '</b>' : '') + '</button>' +
      '<div class="brand"><span class="view-title">' + esc(isStockScan() ? viewInfo('stock')[2] : cur[2]) + '</span> <span class="ver">v' + esc(APP_VERSION) + '</span></div>' +
      '<button class="chip" id="btnUser">' + (S.user ? '👤 ' + esc(S.user) : '👤 ใส่ชื่อ') + '</button>' +
      '<span id="net" class="dot ' + (S.online ? 'on' : 'off') + '" title="สถานะเครือข่าย"></span>' +
      '<button class="icon adm-btn' + (adminOn() ? ' on' : '') + '" id="btnAdmin" aria-label="โหมดแอดมิน" title="' + (adminOn() ? 'อยู่ในโหมดแอดมิน — แตะเพื่อออก' : 'เข้าโหมดแอดมิน') + '">' + (adminOn() ? '🔓' : '🔒') + '</button>' +
      '<button class="icon" id="btnSettings" aria-label="ตั้งค่า">⚙</button>' +
    '</header>' +
    '<div id="drawer" class="drawer hidden" aria-hidden="true"><nav class="drawer-panel" aria-label="เมนู">' +
      '<div class="drawer-head">PDA Scan <span class="ver">v' + esc(APP_VERSION) + '</span></div>' +
      (window.I18N ? I18N.pickerHtml() : '') +
      VIEWS.map(function (v) {
        return '<button data-view="' + v[0] + '" class="' + ((isStockScan() ? 'stock' : S.view) === v[0] ? 'active' : '') + '"><span class="dv-ico">' + v[1] + '</span>' + esc(v[2]) +
          (v[0] === 'scan' && pending ? ' <b class="badge">' + pending + '</b>' : '') + (v[0] === 'cycle' && window.cycLeft && cycLeft() ? ' <b class="badge">' + cycLeft() + '</b>' : '') + '</button>';
      }).join('') +
      (adminOn() ? '<button id="drUsers" class="dr-adm"><span class="dv-ico">👥</span>จัดการผู้ใช้ (แอดมิน)</button>' : '') +
    '</nav></div>' +
    '<main id="main" class="view-' + (isKdView() ? 'map view-kd' + (S.view === 'stock' ? ' view-stock' : '') : S.view) + '"></main>';
  var vkey = S.view + '|' + (isStockScan() ? 1 : 0); // เปลี่ยนหน้า (เช่น เลือกช่องจากผังนับสต๊อก → หน้าสแกน) → เลื่อนกลับบนสุด ไม่ค้างตำแหน่งเดิม
  if (render.lastKey !== undefined && render.lastKey !== vkey) window.scrollTo(0, 0);
  render.lastKey = vkey;
  $('btnUser').onclick = openUserModal;
  $('btnSettings').onclick = openSettings;
  $('btnAdmin').onclick = adminToggle;
  $('btnMenu').onclick = function () { toggleDrawer(); };
  $('drawer').onclick = function (e) { if (e.target === $('drawer')) toggleDrawer(false); };
  if ($('drUsers')) $('drUsers').onclick = function () { toggleDrawer(false); if (window.openUserAdmin) openUserAdmin(); };
  Array.prototype.forEach.call(document.querySelectorAll('#drawer [data-view]'), function (b) {
    b.onclick = function () {
      toggleDrawer(false);
      var v = b.getAttribute('data-view');
      if (v === 'scan') setBackTo('');
      if (v === S.view) { if (v === 'scan') render(); return; }
      if (v !== S.view) { SDB.on = false; SDB.full = false; document.body.classList.remove('sdb-full-on'); } S.view = v; render(); if (S.view !== 'history' && S.view !== 'count' && S.view !== 'scrap' && S.view !== 'label' && S.view !== 'blankqr' && S.view !== 'prodreport' && S.view !== 'sale' && S.view !== 'mywh' && S.view !== 'cycle' && !isMapView()) syncRecent();
    };
  });
  sideSplitApply();
  if (S.view === 'scan') renderScan(); else if (S.view === 'manual') renderManual(); else if (S.view === 'count') renderCount(); else if (isMapView()) renderMap(); else if (S.view === 'scrap') renderScrap(); else if (S.view === 'label') renderLabel(); else if (S.view === 'blankqr') renderBlankQr(); else if (S.view === 'prodreport') renderProdReport(); else if (S.view === 'parts') renderPartSet(); else if (S.view === 'sale') renderSale(); else if (S.view === 'mywh') renderMyWh(); else if (S.view === 'cycle') renderCycle(); else renderHistory();
}

function toggleDrawer(open) {
  var d = $('drawer'); if (!d) return;
  if (open === undefined) open = d.classList.contains('hidden');
  d.classList.toggle('hidden', !open);
  d.setAttribute('aria-hidden', open ? 'false' : 'true');
  $('btnMenu').setAttribute('aria-expanded', open ? 'true' : 'false');
  if (!open) setTimeout(focusScan, 50);
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('drawer') && !$('drawer').classList.contains('hidden')) toggleDrawer(false); });

function refreshHeader() {
  var pending = pendingCount();
  var bm = $('btnMenu');
  if (bm) bm.innerHTML = '☰' + (pending ? '<b class="badge burger-badge">' + pending + '</b>' : '');
  var tab = document.querySelector('#drawer [data-view="scan"]');
  if (tab) tab.innerHTML = '<span class="dv-ico">📷</span>สแกน' + (pending ? ' <b class="badge">' + pending + '</b>' : '');
  var n = $('net'); if (n) n.className = 'dot ' + (S.online ? 'on' : 'off');
}

// ======================= หน้าสแกน =======================
// ช่องสแกนสร้างครั้งเดียว ส่วนอื่นอัปเดตแยก — กันตัวอักษรหายระหว่าง DataWedge กำลังพิมพ์
function renderScan() {
  var stMode = isStockScan();
  if (stMode) { S.outMode = false; S.moveMode = false; }
  if (S.outMode) S.moveMode = false;
  $('main').innerHTML =
    (stMode
      ? '<div class="stock-mode-bar"><span>📋 <b>โหมดนับสต๊อก</b> · <b id="stockPassBadge">' + esc(kdPassText(kdCurrentPass(S.location))) + '</b> — <code>CountScans</code></span>' +
          '<button type="button" class="btn small" id="exitStockMode">← กลับผัง</button></div>'
      : '<div class="seg io-seg"><button type="button" data-io="in" class="' + (S.outMode || S.moveMode ? '' : 'active') + '">📥 เก็บเข้า</button>' +
          '<button type="button" data-io="move" class="' + (S.moveMode ? 'active mv' : '') + '">🔁 ย้าย</button>' +
          '<button type="button" data-io="out" class="' + (S.outMode ? 'active out' : '') + '">📤 เอาออก</button></div>') +
    (S.outMode ? '<section class="out-card"><b>📤 โหมดเอาออก</b><div class="small">สแกน QR กล่องที่จะเอาออกจาก Location (เบิกไปผลิต / ย้ายไปคลังอื่น ฯลฯ) · ไม่ต้องเลือก Location</div></section>'
      : (S.moveMode ? '<section class="move-card"><b>🔁 โหมดย้าย Location</b><div class="small">① สแกน QR กล่อง → ระบบหา<b>ต้นทาง</b>ให้ ② สแกน/เลือกช่อง<b>ปลายทาง</b> ③ กด <b>ย้าย</b></div>' +
          '<button type="button" class="btn small mv-src-btn" id="mvSrcPick">📍 ไม่มี QR? เลือกช่องต้นทาง แล้วเลือกพาร์ทในช่อง</button></section>' : '') +
        '<section id="locCard" class="loc-card"></section>') +
    '<div id="kdLoc"></div>' +
    '<section class="scan-box">' +
      '<div class="ac-wrap scan-ac">' +
      '<input id="scanInput" class="scan-input" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + (stMode ? 'สแกน หรือกด ⌨ แล้วพิมพ์ รหัส / ชื่อพาร์ท' : 'กดปุ่มสแกน หรือกด ⌨ พิมพ์ รหัส / ชื่อ / Spec') + '">' +
      '<div id="scanSug" class="ac-list hidden" role="listbox"></div></div>' +
      '<button id="btnType" class="btn ghost" title="พิมพ์รหัสเอง">⌨</button>' +
    '</section>' +
    '<button id="btnCam" class="btn cam-btn">📸 สแกนด้วยกล้อง (โทรศัพท์)</button>' +
    '<div id="draft"></div>' +
    '<div id="msg"></div>' +
    '<div id="sync"></div>' +
    '<section><div class="sec-title"><span>' + (stMode ? 'รายการนับสต๊อกล่าสุด (เครื่องนี้)' : 'รายการล่าสุด (เครื่องนี้)') + '</span><span id="count" class="muted"></span></div>' +
    '<div id="recent"></div></section>';

  if ($('mvSrcPick')) $('mvSrcPick').onclick = pickMoveSource;
  if ($('exitStockMode')) $('exitStockMode').onclick = function () { leaveCellGuard(function () { var loc = S.location; setBackTo(''); setDraft(null); S.view = 'stock'; render(); if (loc) setTimeout(function () { mapGotoCell(loc); }, 300); }); };
  var inp = $('scanInput');
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === 'Tab' || e.keyCode === 13) {
      e.preventDefault();
      commitScanInput();
    }
  });
  // ไม่ต้องรอ Enter: DataWedge พิมพ์ทั้ง QR เสร็จในเสี้ยววินาที ถ้าเงียบไป SCAN_IDLE_MS ถือว่าสแกนจบ
  // การสแกนครั้งถัดไปจึงเริ่มในช่องว่างเสมอ ไม่ไปต่อท้ายครั้งก่อน
  var lastInputAt = 0;
  inp.addEventListener('input', function () {
    clearTimeout(scanIdleTimer);
    var now = Date.now(), gap = now - lastInputAt; lastInputAt = now;
    // แตะช่องแล้วพิมพ์เอง (iPhone แป้นพิมพ์ขึ้นแม้ไม่ได้กด ⌨): ตัวอักษรมาทีละตัวห่างกัน ต่างจากเครื่องสแกนที่ส่งทั้งชุดในเสี้ยววินาที
    //  → เปลี่ยนเป็นโหมดพิมพ์ + แสดงรายการค้นหาเหมือนหน้า Kingdee (ไม่ส่งเป็นการสแกนทีละตัว)
    if (inp.getAttribute('inputmode') !== 'text' && inp.value.length >= 2 && inp.value.length <= 4 && gap > 60 && !looksLikeScan(inp.value)) inp.setAttribute('inputmode', 'text');
    if (inp.getAttribute('inputmode') === 'text') { scanSuggestShow(inp.value); return; } // พิมพ์เอง → แสดงรายการพาร์ท แล้วรอเลือก / Enter
    if (inp.value.trim().length < 4) return; // สั้นเกินกว่าจะเป็น QR / ช่อง → รอตัวถัดไป หรือ Enter
    scanIdleTimer = setTimeout(commitScanInput, SCAN_IDLE_MS);
  });
  $('btnCam').onclick = function () { openCameraScanner(handleScan, S.outMode || S.moveMode ? {} : { onEach: camContinuous }); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-io]'), function (b) {
    b.onclick = function () {
      var io = b.getAttribute('data-io'), out = io === 'out', mv = io === 'move';
      if (out === !!S.outMode && mv === !!S.moveMode) return;
      S.outMode = out; S.moveMode = mv; if (out) setDraft(null);
      S.msg = out ? { type: 'warn', text: '📤 โหมดเอาออก — สแกน QR กล่องที่จะเอาออก', at: Date.now() }
        : mv ? { type: 'warn', text: '🔁 โหมดย้าย — สแกน QR กล่องที่จะย้าย ระบบจะบอกว่าอยู่ช่องไหน (ต้นทาง) แล้วเลือกช่องปลายทาง', at: Date.now() } : null;
      renderScan();
    };
  });
  inp.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== inp) scanSuggestHide(); }, 200); });
  $('btnType').onclick = function () {
    inp.setAttribute('inputmode', 'text');
    inp.blur(); setTimeout(function () { inp.focus(); }, 30);
    toast('พิมพ์รหัสแล้วกด Enter');
  };
  if (stMode && !KD.countItemsLoadedAt && !KD.countItemsLoading) loadCountScans();
  renderLoc(); renderDraft(); renderMsg(); renderSync(); renderRecent();
  focusScan();
}

var SCAN_IDLE_MS = 350;
var scanIdleTimer = null;

// หน้านับสต๊อก: พิมพ์รหัส / ชื่อ / Spec เพื่อหาพาร์ท (เหมือนหน้ากรอกเอง) → เลือกแล้วใส่ยอดนับ
function scanSuggestHide() { var b = $('scanSug'); if (b) { b.classList.add('hidden'); b.innerHTML = ''; } }
function scanSuggestShow(q) {
  var box = $('scanSug'); if (!box) return;
  q = String(q || '');
  if (looksLikeScan(q)) { scanSuggestHide(); return; }
  var list = scanSuggestList(q, 8), nw = scanNewCode(q);
  if (nw && list.some(function (e) { return String(e.part).toUpperCase() === nw; })) nw = '';
  if (!list.length && !nw) { scanSuggestHide(); return; }
  box.innerHTML = list.map(function (e, i) {
    var code = e.part, b = partNameSpec(code), name = e.name || b[0], spec = e.spec || b[1];
    return '<button type="button" class="ac-item' + (i === 0 ? ' active' : '') + '" data-code="' + esc(code) + '">' +
      '<span class="ac-code">' + markQ(code, q) + (e.n ? ' <span class="small muted">· Kingdee ' + e.n + ' ช่อง</span>' : '') + '</span>' + (name ? '<span class="ac-name">' + markQ(name, q) + '</span>' : '') +
      (spec ? '<span class="ac-spec">' + markQ(spec, q) + '</span>' : '') + pkwChipHtml(code, q) + '</button>';
  }).join('') +
    (nw ? '<button type="button" class="ac-item ac-new' + (list.length ? '' : ' active') + '" data-code="' + esc(nw) + '" data-new="1">' +
      '<span class="ac-code">➕ ใช้รหัส <b>' + esc(nw) + '</b> ตามที่พิมพ์</span><span class="ac-name small muted">' + (list.length ? 'ไม่ใช่รายการด้านบน' : 'ไม่พบในระบบ') + ' · ไม่มี QR code → พิมพ์รหัส + ใส่จำนวนเอง</span></button>' : '');
  box.classList.remove('hidden');
  Array.prototype.forEach.call(box.querySelectorAll('.ac-item'), function (b) {
    b.onmousedown = function (e) { e.preventDefault(); };
    b.onclick = function () { if (b.getAttribute('data-new')) scanPickNewCode(b.getAttribute('data-code')); else pickScanPart(b.getAttribute('data-code')); };
  });
  scanSuggestReveal(box);
}
// แป้นพิมพ์มือถือบังรายการค้นหา → เลื่อนช่องพิมพ์ขึ้นใต้แถบหัว และจำกัดความสูงรายการให้พอดีพื้นที่เหนือแป้นพิมพ์
function scanSuggestReveal(box) {
  var inp = $('scanInput'); if (!inp) return;
  var vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight;
  var r = inp.getBoundingClientRect(), top = 60; // เผื่อแถบหัวที่ติดบนจอ
  if (r.top > top + 4 || r.top < top - 4) window.scrollBy({ top: r.top - top, behavior: 'auto' });
  var free = vh - (top + r.height) - 12;
  box.style.maxHeight = Math.max(120, Math.min(free, vh * 0.5)) + 'px';
}
if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { var b = $('scanSug'); if (b && !b.classList.contains('hidden')) scanSuggestReveal(b); });
// รายการค้นหาแบบหน้า Kingdee: ค้นจากยอด Kingdee (รหัส · ชื่อ · Spec · บอกจำนวนช่อง) ก่อน แล้วเติมพาร์ทจาก BOM ที่ Kingdee ไม่มี
function scanSuggestList(q, max) {
  q = String(q || '').trim(); if (q.length < 2) return [];
  var out = kdPartSearch(q, max), seen = {};
  out.forEach(function (e) { seen[String(e.part).toUpperCase()] = 1; });
  if (out.length < max) suggestParts(q, max).forEach(function (c) { if (out.length < max && !seen[String(c).toUpperCase()]) { seen[String(c).toUpperCase()] = 1; out.push({ part: c, n: 0 }); } });
  return out;
}
// นับสต๊อก: พิมพ์รหัสที่หาในระบบไม่เจอ (ไม่มีใน BOM / Kingdee) และไม่มี QR → ใช้รหัสตามที่พิมพ์ได้ (ยืนยันก่อน กันพิมพ์ผิด)
function scanNewCode(q) {
  if (!isStockScan()) return '';
  var c = String(q || '').trim().toUpperCase().replace(/\s+/g, '');
  return c.length >= 3 && c.length <= 40 && /^[A-Z0-9][A-Z0-9._\-\/#+()]*$/.test(c) ? c : '';
}
function scanPickNewCode(code) {
  var inp = $('scanInput'); scanSuggestHide();
  if (inp) inp.blur();
  if (partKnown(code)) { pickScanPart(code); return; }
  openModal('<h3>➕ ใช้รหัสที่พิมพ์เอง</h3>' +
    '<p>รหัส <b style="font-size:1.2em">' + esc(code) + '</b><br><span class="warn-text small">⚠ ไม่พบรหัสนี้ในระบบ (BOM / Kingdee)</span></p>' +
    '<p class="small muted">ตรวจตัวสะกดให้ถูกต้องก่อน — กดยืนยันแล้วใส่จำนวนที่นับได้ ระบบจะใส่หมายเหตุ "ไม่มี QR code" ให้อัตโนมัติ (แก้ได้)</p>' +
    '<div class="actions"><button class="btn primary" id="snYes">✔ ใช้รหัสนี้</button><button class="btn" id="snNo">แก้รหัส</button></div>');
  $('snYes').onclick = function () { closeModal(); pickScanPart(code, { remark: 'ไม่มี QR code' }); };
  $('snNo').onclick = function () {
    closeModal();
    if (inp) { inp.value = code; inp.setAttribute('inputmode', 'text'); setTimeout(function () { inp.focus(); scanSuggestShow(code); }, 30); }
  };
}
function pickScanPart(code, opt) {
  var inp = $('scanInput'); scanSuggestHide();
  if (inp) { inp.value = ''; inp.setAttribute('inputmode', 'none'); inp.blur(); }
  if (S.view === 'sale') { salePickPart(code); return; }
  if (!isStockScan()) { pickPartForMode(code); return; }
  var id = uid();
  setDraft({ qr_raw: ['MANUAL', code, '', '', '', id.slice(0, 8)].join('|'), part_code: code, lot_no: '', qty: '', unit: '', pkg_ref: '',
    scanned_at: new Date().toISOString(), dupChecked: false, dup: null, remark: (opt && opt.remark) || '' });
  beep(true);
  setMsg('warn', 'เลือก <b>' + esc(code) + '</b> แล้ว' + (opt && opt.remark ? ' <span class="small">(รหัสพิมพ์เอง · ไม่พบในระบบ)</span>' : '') + ' — ใส่ยอดที่นับได้ แล้วกด <b>บันทึก</b>');
  editDraftQty();
}
function commitScanInput() {
  clearTimeout(scanIdleTimer);
  var inp = $('scanInput'); if (!inp) return;
  if (inp.getAttribute('inputmode') === 'text') {
    var t = inp.value.trim();
    if (t.length >= 2 && !looksLikeScan(t)) {
      var act = document.querySelector('#scanSug .ac-item.active'), one = scanSuggestList(t, 2);
      if (act && act.getAttribute('data-new')) { scanPickNewCode(act.getAttribute('data-code')); return; }
      var code = act ? act.getAttribute('data-code') : (partKnown(t.toUpperCase()) ? t.toUpperCase() : (one.length === 1 ? one[0].part : ''));
      if (code) { pickScanPart(code); return; }
      if (isStockScan() || one.length) { scanSuggestShow(t); return; } // ยังไม่ชัดเจน → เลือกจากรายการ
    }
  }
  var v = inp.value; inp.value = '';
  if (inp.getAttribute('inputmode') === 'text') { inp.setAttribute('inputmode', 'none'); inp.blur(); setTimeout(focusScan, 50); }
  if (S.view === 'sale') saleHandleScan(v); else handleScan(v);
}

// พิมพ์แล้วเลือกพาร์ท (โหมดเก็บเข้า / ย้าย / เอาออก)
// เก็บเข้า → สร้างรายการรอบันทึกแบบกรอกเอง แล้วใส่ยอด
// ย้าย / เอาออก → แสดงกล่องของพาร์ทนี้ที่อยู่ในแอปให้เลือก (เหมือนสแกน QR กล่องนั้น) · ไม่มีในแอป: ย้ายตามต้นทาง Kingdee ได้
function pickPartForMode(code) {
  if (!S.moveMode && !S.outMode) {
    var id = uid();
    setDraft({ qr_raw: ['MANUAL', code, '', '', '', id.slice(0, 8)].join('|'), part_code: code, lot_no: '', qty: '', unit: '', pkg_ref: '',
      scanned_at: new Date().toISOString(), dupChecked: true, dup: null });
    beep(true);
    setMsg('warn', 'เลือก <b>' + esc(code) + '</b> แล้ว — ใส่ยอด ' + (S.location ? 'แล้วกด <b>บันทึก</b>' : 'เลือก Location แล้วกด <b>บันทึก</b>'));
    editDraftQty(); return;
  }
  var out = S.outMode;
  setMsg('idle', '🔎 กำลังหากล่องของ <b>' + esc(code) + '</b> ในแอป…');
  api('getPartPackages', code).then(function (d) {
    var rows = (d && d.rows) || [];
    if (rows.length === 1) { closeModal(); usePartBox(rows[0]); return; }
    if (!rows.length) {
      if (out) { beep(false); setMsg('err', '❌ ไม่มีกล่องของ <b>' + esc(code) + '</b> ใน Location ใดในแอป' + kdWhereHtml(code)); return; }
      var id = uid(); // ไม่มีในแอป → ย้ายตาม Kingdee (เลือกช่องต้นทางจาก Kingdee หรือเลือกเอง)
      setDraft({ qr_raw: ['MANUAL', code, '', '', '', id.slice(0, 8)].join('|'), part_code: code, lot_no: '', qty: '', unit: '', pkg_ref: '',
        scanned_at: new Date().toISOString(), dupChecked: true, dup: null });
      moveScanMsg(); return;
    }
    openModal('<h3>' + (out ? '📤 เลือกกล่องที่จะเอาออก' : '🔁 เลือกกล่องที่จะย้าย') + '</h3>' +
      '<div class="small muted">' + esc(code) + ' · ' + rows.length + ' กล่อง ใน ' + d.locationCount + ' Location</div>' +
      '<div class="pkg-list">' + rows.map(function (r, i) {
        return '<button class="pkg-row" data-pbox="' + i + '"><span class="loc-pill">' + esc(r.location) + '</span>' +
          '<span class="pkg-mid">' + (r.lot_no ? 'Lot ' + esc(r.lot_no) + lotKdTag(r) : '') + (r.pkg_ref ? ' · Pkg ' + esc(r.pkg_ref) : '') + '</span>' +
          '<b>' + esc(fmtQty(r.qty, kdU(r)) || '-') + '</b></button>';
      }).join('') + '</div>' +
      '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button></div>');
    $('mCancel').onclick = function () { closeModal(); setMsg('idle', 'ยกเลิกแล้ว'); };
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-pbox]'), function (b) {
      b.onclick = function () { closeModal(); usePartBox(rows[Number(b.getAttribute('data-pbox'))]); };
    });
    setMsg('warn', 'เลือกกล่องของ <b>' + esc(code) + '</b> ที่จะ' + (out ? 'เอาออก' : 'ย้าย'));
  }, function (err) { beep(false); setMsg('err', 'ค้นหาไม่ได้: ' + esc(err.message)); });
}
// เลือกกล่องจากรายการ = เหมือนสแกน QR ของกล่องนั้น
function usePartBox(r) {
  if (S.outMode) { outLookup(r.qr_raw, null); return; }
  if (/^MANUAL\|/.test(r.qr_raw)) { // กล่องที่กรอกเอง: parse QR ไม่ได้ → ใช้ข้อมูลจากชีตตรงๆ
    setDraft({ qr_raw: r.qr_raw, part_code: r.part_code, lot_no: r.lot_no, qty: r.qty, unit: r.unit, pkg_ref: r.pkg_ref,
      scanned_at: new Date().toISOString(), dupChecked: true, dup: r });
    moveScanMsg(); return;
  }
  handleScan(r.qr_raw);
}
// โหมดย้าย ไม่มี QR ให้สแกน: เลือกช่องต้นทางก่อน → แสดงของในช่องนั้น (กล่องในแอป + ยอด Kingdee ที่ยังไม่มีในแอป) ให้เลือก
function pickMoveSource() {
  openLocationPicker({ title: '📍 เลือกช่องต้นทาง (ของอยู่ที่ไหนตอนนี้)', current: (S.draft && S.draft.kdSrc) || '', onPick: openSrcItems });
}
function openSrcItems(loc) {
  openModal('<h3>📦 ของในช่อง <span class="loc-pill">' + esc(loc) + '</span></h3><div class="center muted pad">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  var kdRows = (KD.rows || []).filter(function (r) { return r[0] === loc && r[1]; });
  function draw(app) {
    if ($('modal').classList.contains('hidden')) return;
    var have = {};
    app.forEach(function (r) { have[String(r.part_code).toUpperCase() + '|' + String(r.lot_no || '').toUpperCase()] = 1; have[String(r.part_code).toUpperCase() + '|'] = 1; });
    var kd = kdRows.filter(function (r) {
      var p = String(r[1]).toUpperCase(); return !have[p + '|' + String(r[2] || '').toUpperCase()] && !(!r[2] && have[p + '|']);
    });
    var items = app.map(function (r, i) {
      var b = partNameSpec(r.part_code);
      return { key: 'a' + i, hay: [r.part_code, r.lot_no, b[0], b[1]].join(' ').toUpperCase(),
        html: '<button class="pkg-row src-row" data-src="a' + i + '"><span class="src-main"><b>' + esc(r.part_code) + '</b>' + (b[0] ? ' <span class="small muted">' + esc(b[0]) + '</span>' : '') +
          '<br><span class="small">' + (r.lot_no ? 'Lot ' + esc(r.lot_no) : 'ไม่มี Lot') + (r.pkg_ref ? ' · Pkg ' + esc(r.pkg_ref) : '') + '</span></span><b>' + esc(fmtQty(r.qty, kdU(r)) || '-') + '</b></button>' };
    }).concat(kd.map(function (r, i) {
      return { key: 'k' + i, hay: [r[1], r[2], r[5], r[6]].join(' ').toUpperCase(),
        html: '<button class="pkg-row src-row" data-src="k' + i + '"><span class="src-main"><b>' + esc(r[1]) + '</b>' + (r[5] ? ' <span class="small muted">' + esc(r[5]) + '</span>' : '') +
          '<br><span class="small">' + (r[2] ? 'Lot ' + esc(r[2]) : 'ไม่มี Lot') + ' · 📊 Kingdee</span></span><b>' + esc(fmtQty(r[3], r[4]) || '-') + '</b></button>' };
    }));
    var sh = $('modal').querySelector('.sheet');
    sh.innerHTML = '<h3>📦 ของในช่อง <span class="loc-pill">' + esc(loc) + '</span></h3>' +
      '<div class="small muted">แตะรายการที่จะย้าย · 📦 ในแอป ' + app.length + ' กล่อง · 📊 Kingdee (ยังไม่มีในแอป) ' + kd.length + ' รายการ</div>' +
      (items.length > 6 ? '<input id="srcQ" class="field" placeholder="กรองรหัส / Lot / ชื่อ" autocomplete="off">' : '') +
      '<div class="pkg-list" id="srcList">' + (items.length ? items.map(function (x) { return x.html; }).join('') : '<div class="empty-list muted">ไม่มีของในช่องนี้ทั้งในแอปและ Kingdee</div>') + '</div>' +
      '<div class="actions"><button class="btn" id="srcBack">← เลือกช่องใหม่</button><button class="btn" id="mCancel">ปิด</button></div>';
    $('mCancel').onclick = closeModal;
    $('srcBack').onclick = pickMoveSource;
    if ($('srcQ')) $('srcQ').addEventListener('input', function () {
      var q = this.value.trim().toUpperCase();
      items.forEach(function (x) { var b = sh.querySelector('[data-src="' + x.key + '"]'); if (b) b.style.display = !q || x.hay.indexOf(q) >= 0 ? '' : 'none'; });
    });
    Array.prototype.forEach.call(sh.querySelectorAll('[data-src]'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-src'), i = Number(k.slice(1)); closeModal();
        if (!S.moveMode) { S.moveMode = true; S.outMode = false; }
        if (k.charAt(0) === 'a') { usePartBox(app[i]); return; }
        var r = kd[i], id = uid(); // ตาม Kingdee: สร้างกล่องใหม่ที่ปลายทาง พร้อมบันทึกว่าย้ายมาจากช่องนี้
        setDraft({ qr_raw: ['MANUAL', r[1], r[2] || '', '', '', id.slice(0, 8)].join('|'), part_code: String(r[1]), lot_no: String(r[2] || ''),
          qty: r[3] === '' || r[3] == null ? '' : Number(r[3]), unit: String(r[4] || ''), pkg_ref: '',
          scanned_at: new Date().toISOString(), dupChecked: true, dup: null, kdSrc: loc, srcManual: false });
        beep(true); moveScanMsg();
      };
    });
  }
  if (!apiUrl()) { draw([]); return; }
  api('listScans', { location: loc, limit: 300 }).then(function (d) {
    draw(((d && d.rows) || []).filter(function (r) { return r.location === loc && !/^(deleted|out|moved)/.test(String(r.status || '')); }));
  }, function (err) { toast('โหลดกล่องในแอปไม่ได้: ' + err.message, 3500); draw([]); });
}
function kdWhereHtml(code) {
  var ks = moveKdSrc({ part_code: code });
  return ks.length ? '<br><span class="small">📊 ตาม Kingdee อยู่ที่ ' + ks.slice(0, 5).map(function (x) { return esc(x.loc); }).join(', ') + (ks.length > 5 ? ' …' : '') + '</span>' : '';
}

function focusScan() {
  var inp = $('scanInput');
  if (!inp || !$('modal').classList.contains('hidden')) return;
  if (document.activeElement === inp) return;
  // iPhone/Safari ไม่สนใจ preventScroll → จำตำแหน่งจอไว้ แล้วดึงกลับหลังโฟกัส (ไม่ให้จอเด้งไปหาช่องสแกน)
  var x = window.scrollX, y = window.scrollY;
  inp.focus({ preventScroll: true });
  function back() { if (window.scrollY !== y || window.scrollX !== x) window.scrollTo(x, y); }
  back(); requestAnimationFrame(back); setTimeout(back, 120); setTimeout(back, 350);
}

function renderLoc() {
  var el = $('locCard'); if (!el) return;
  // กอง/พาเลท (TAG-) และงาน Public (PUB-) เป็นช่องเสมือนของการนับสต๊อกเท่านั้น → หน้าสแกนปกติไม่ใช้ต่อ (กันข้อมูลนับโผล่ / บันทึกของเข้าป้ายกอง)
  if (S.view === 'scan' && !isStockScan() && isVirtLoc(S.location)) { S.location = ''; store('pda_loc', ''); }
  var mv = S.moveMode && !isStockScan();
  el.innerHTML = S.location
    ? '<div class="loc-label">' + (mv ? '📍 ปลายทาง (ย้ายไปที่)' : 'Location ปัจจุบัน') + '</div><div class="loc-code">' + esc(S.location) + '</div>' +
      '<button class="btn" id="btnLoc">' + (mv ? 'เปลี่ยนปลายทาง' : 'เปลี่ยน Location') + '</button>' +
      (isStockScan() ? ' <button class="btn" id="btnLocMap">📍 ดูตำแหน่ง' + (isTagLoc(S.location) ? 'พาเลท' : '') + '</button>' : '') + gpsChipHtml()
    : '<div class="loc-label warn-text">' + (mv ? 'ยังไม่ได้เลือกปลายทาง' : 'ยังไม่ได้เลือก Location') + '</div><div class="loc-hint">สแกน QR ของ Location ' + (mv ? 'ที่จะย้ายไป' : '') + 'หรือกดเลือก</div>' +
      '<button class="btn primary" id="btnLoc">' + (mv ? 'เลือกปลายทาง' : 'เลือก Location') + '</button>';
  el.className = 'loc-card' + (S.location ? '' : ' empty');
  $('btnLoc').onclick = openLocationPicker;
  if ($('btnLocMap')) $('btnLocMap').onclick = function () { openGpsMap(S.location); };
  if (isStockScan()) { countGpsStart(); gpsChipPaint(); }
  renderKdLoc();
}

function renderMsg() {
  var el = $('msg'); if (!el) return;
  if (!S.msg) { el.innerHTML = '<div class="msg idle">พร้อมสแกน — สแกน QR สินค้า เลือก Location แล้วกด บันทึก</div>'; return; }
  el.innerHTML = '<div class="msg ' + S.msg.type + '">' + S.msg.text +
    (S.msg.camFor || S.msg.moveFor ? '<div class="msg-act">' + (S.msg.camFor ? '<button class="btn small" data-cam="' + esc(S.msg.camFor) + '">📷 ถ่ายรูปรายการนี้</button>' : '') +
      (S.msg.moveFor ? ' <button class="btn small warn" id="msgMove">🔁 ย้ายไปช่องอื่น</button>' : '') + '</div>' : '') + '</div>';
  bindPhotoButtons(el, function () { return null; });
  if ($('msgMove')) $('msgMove').onclick = function () { startMoveFor(S.msg.moveFor); };
}

function renderSync() {
  var el = $('sync'); if (!el) return;
  var stMode = isStockScan(), list = activeRecent(), syncing = stMode ? S.countSyncing : S.syncing;
  var pending = list.filter(function (r) { return r.status === 'pending'; }).length;
  var pPhotos = S.photoQueue.length;
  var parts = [];
  if (pending) parts.push((syncing ? '⏳ กำลังส่ง ' : '⏸ รอส่ง ') + pending + ' รายการ');
  if (pPhotos) parts.push((S.photoSyncing ? '📤 กำลังอัปโหลดรูปเบื้องหลัง ' : '🖼 รูปรออัปโหลด ') + pPhotos + ' รูป');
  var pMarks = markQueue().length;
  if (pMarks) parts.push('🔒 รอส่ง "นับเสร็จ" ' + pMarks + ' ช่อง (เครื่องอื่นยังไม่เห็น)');
  var stale = (stMode || S.view === 'stock') && KD.countItemsLoadedAt ? Math.floor((Date.now() - KD.countItemsLoadedAt) / 60000) : 0;
  if (stale >= 1) parts.push('⚠ ข้อมูลการนับของคนอื่นไม่อัปเดตมา ' + stale + ' นาที (เน็ต/เซิร์ฟเวอร์ช้า)');
  if (pMarks || stale >= 1) pending = pending || 0;
  el.innerHTML = pending || pPhotos || pMarks || stale >= 1
    ? '<div class="sync-bar"><span>' + parts.join(' · ') + (S.online ? '' : ' (ออฟไลน์)') +
        (pPhotos && !pending ? '<br><span class="muted small">สแกนต่อได้เลย รูปจะส่งเองเมื่อมีสัญญาณ</span>' : '') + '</span>' +
      '<button class="btn small" id="btnSync"' + (syncing ? ' disabled' : '') + '>ส่งตอนนี้</button></div>'
    : '';
  if ($('btnSync')) $('btnSync').onclick = function () { if (stMode || S.view === 'stock') { flushCount(true); flushPhotos(true); flushMarks(); stkSync(true); } else { flush(true); flushPhotos(true); } };
  refreshHeader();
}

var STATUS_TEXT = { pending: 'รอส่ง', saved: 'บันทึกแล้ว', duplicate: 'ซ้ำ', error: 'ผิดพลาด', deleted: 'ลบแล้ว', out: 'เอาออกแล้ว' };

function renderRecent() {
  var el = $('recent'); if (!el) return;
  var stMode = isStockScan(), list = activeRecent();
  var t = today();
  var savedToday = list.filter(function (r) {
    var d = new Date(r.scanned_at);
    return r.status === 'saved' && !isNaN(d) && workDay(d) === t;
  }).length;
  if ($('count')) $('count').textContent = (stMode ? 'นับวันนี้ ' : 'วันนี้บันทึก ') + savedToday + ' รายการ';
  renderKdLoc();
  // รายการที่ลบแล้วไม่ต้องแสดงในหน้าสแกน (ดูได้ที่หน้าประวัติ → แสดงรายการที่ลบแล้ว)
  var shown = list.filter(function (r) { return r.status !== 'deleted' && r.status !== 'out'; });
  if (!shown.length) { el.innerHTML = '<div class="empty-list muted">ยังไม่มีรายการ</div>'; return; }
  el.innerHTML = shown.slice(0, 60).map(function (r) {
    var extra = '';
    if (r.status === 'duplicate' && r.existing) {
      extra = '<div class="dup">QR นี้บันทึกแล้วที่ <b>' + esc(r.existing.location) + '</b> โดย ' + esc(r.existing.scanned_by) +
        ' (' + esc(r.existing.scanned_at) + ')' +
        (r.existing.location !== r.location ? '<button class="btn small warn" data-move="' + esc(r.scan_id) + '">ย้ายมาที่ ' + esc(r.location) + '</button>' : '') +
        '<button class="btn small" data-dropdup="' + esc(r.scan_id) + '">ยกเลิก</button>' +
        '</div>';
    } else if (r.status === 'error' && r.error) {
      extra = '<div class="dup">' + esc(r.error) + '</div>';
    }
    if (!stMode && r.pkgWarn && r.pkgWarn.length && r.status !== 'deleted') extra += '<div class="dup">⚠ Package เดียวกันมีอยู่แล้วที่ <b>' + esc(r.pkgWarn.join(', ')) + '</b> — ถ้าเป็นกล่องเดิม ให้ลบรายการใดรายการหนึ่ง</div>';
    if (stMode) {   // การ์ดนับสต๊อก: แสดงหมายเหตุ (remark) เสมอ + ปุ่มแก้ไขเมื่อเป็นรายการของตัวเอง
      var np = noteParts(r.note), mine = (r.status === 'pending' || r.status === 'saved') && S.user && String(r.scanned_by || '').trim().toLowerCase() === String(S.user).trim().toLowerCase();
      extra += '<div class="rmk-line"><span class="small">📝 หมายเหตุ: ' + (np.remark ? '<b>' + esc(np.remark) + '</b>' : '<span class="muted">— ไม่มี —</span>') + '</span>' +
        (mine ? ' <button type="button" class="btn small" data-rmk="' + esc(r.scan_id) + '">✏️ แก้</button>' : '') +
        ((r.status === 'pending' || r.status === 'saved') && !String(r.lot_no || '').trim() && r.part_code ? ' <button type="button" class="btn small" data-lfid="' + esc(r.scan_id) + '">📷 เติม Lot</button>' : '') + '</div>' +
        (np.rest ? '<div class="small muted">' + esc(np.rest) + '</div>' : '');
    } else if (r.note) extra += '<div class="small muted">📝 ' + esc(r.note) + '</div>';
    var canDelete = r.status !== 'deleted';
    var delLabel = r.status === 'saved' ? 'ลบ' : 'ลบออก';
    return '<div class="row st-' + r.status + '">' +
      '<div class="row-main">' +
        '<div class="row-top">' + partLink(r, !stMode && r.status === 'saved') +
          (stMode ? '<span class="tag pass-tag">ครั้งที่ ' + (r.count_pass || 1) + '</span>' : '') +
          '<span class="tag ' + r.status + '">' + STATUS_TEXT[r.status] + '</span></div>' +
        itemLines(stMode ? Object.assign({}, r, { note: '' }) : r, qtyChip(r, r.status === 'pending' || r.status === 'saved', 'data-qty'), locChip(r, r.status === 'pending' || r.status === 'saved', 'data-loc-edit')) +
        '<div class="row-sub muted small">' +
          '<span>🕘 ' + hhmm(r.scanned_at) + '</span>' +
          (stMode && r.scanned_by ? '<span>👤 ' + esc(r.scanned_by) + '</span>' : '') +
          photoChip(r.scan_id, null) +
        '</div>' + extra +
      '</div>' +
      '<div class="row-actions">' +
        ((r.status === 'pending' || r.status === 'saved') ? '<button class="btn small" data-cam="' + esc(r.scan_id) + '" aria-label="ถ่ายรูป">📷</button>' : '') +
        (canDelete ? '<button class="btn small danger" data-del="' + esc(r.scan_id) + '">' + delLabel + '</button>' : '') +
      '</div>' +
    '</div>';
  }).join('');
  Array.prototype.forEach.call(el.querySelectorAll('[data-del]'), function (b) {
    b.onclick = function () { deleteRecent(b.getAttribute('data-del')); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-move]'), function (b) {
    b.onclick = function () { moveDuplicate(b.getAttribute('data-move')); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-dropdup]'), function (b) {
    b.onclick = function () { dropLocal(b.getAttribute('data-dropdup')); };
  });
  bindPhotoButtons(el, function () { return null; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-qty]'), function (b) {
    b.onclick = function () { editRecentQty(b.getAttribute('data-qty')); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-rmk]'), function (b) {
    b.onclick = function () { editRecentRemark(b.getAttribute('data-rmk')); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-lfid]'), function (b) {
    b.onclick = function () { lotFillStart(b.getAttribute('data-lfid')); };
  });
  bindTimelineLinks(el);
  Array.prototype.forEach.call(el.querySelectorAll('[data-loc-edit]'), function (b) {
    b.onclick = function () { editRecentLocation(b.getAttribute('data-loc-edit')); };
  });
}

function refreshScanParts() { if (S.view === 'scan' || S.view === 'manual') { renderSync(); renderRecent(); if (S.draft) renderDraft(); } else refreshHeader(); }

// ---------- รับค่าสแกน ----------
// สแกนสินค้า → ขึ้นเป็น "รอบันทึก" (draft) ยังไม่บันทึก
// สแกนใหม่อีกครั้ง → แทนที่ draft เดิม (ครั้งแรกไม่ถูกบันทึก) / เลือก Location แล้วกดปุ่ม "บันทึก"
function handleScan(raw) {
  if (window.isBlankQrCode && window.resolveBlankQrForScan && window.isBlankQrCode(raw)) {
    setMsg('warn', '⏳ กำลังดึงข้อมูลล่าสุดของ QR เปล่า...');
    window.resolveBlankQrForScan(raw).then(function (resolvedText) {
      if (resolvedText) {
        handleScan(resolvedText);
      } else {
        beep(false);
        setMsg('err', '❌ QR เปล่านี้ยังไม่ได้ผูกข้อมูลงานเศษ (กรุณาไปที่เมนู "QR เปล่า / งานเศษ" เพื่อใส่ข้อมูลก่อน)');
      }
    }).catch(function (err) {
      beep(false);
      setMsg('err', '❌ ดึงข้อมูล QR เปล่าไม่สำเร็จ: ' + esc(err && err.message || err));
    });
    return;
  }
  var chk = checkScan(raw);
  var text = chk.text;
  var tg = String(text || raw || '').replace(/\s+/g, '').toUpperCase();
  if (/^TAG-[A-Z0-9][A-Z0-9_-]{0,24}$/.test(tg) && tagImpWanted(tg)) { if (document.querySelector('.tagimp-wait')) { toast('กำลังหายอดอยู่ รอสักครู่'); return; } tagImpStart(tg); return; } // อยู่ในกองปัจจุบัน แล้วสแกนป้ายกองเก่า → ถามดึงยอดนับรอบก่อน
  if (/^TAG-[A-Z0-9][A-Z0-9_-]{0,24}$/.test(tg)) { // ป้ายกอง/พาเลท → เข้านับกองนั้น (เช็คว่าเป็นป้ายของรอบนี้)
    tagCode.err = ''; var tc = tagCode(tg);
    if (!tc) { beep(false); setMsg('err', '❌ ' + esc(tagCode.err || 'ป้ายกองไม่ถูกต้อง')); return; }
    beep(true); startCountCell(tc); return;
  }
  if (!text) return;

  var loc = asLocation(text);
  if (loc && locLocked(loc)) { setLocation(loc); return; }
  if (loc) {
    setLocation(loc);
    beep(true);
    if (S.moveMode && S.view === 'scan') setMsg('ok', '📍 ปลายทาง: <b>' + esc(loc) + '</b>' + (S.draft ? ' — กด <b>🔁 ย้าย</b> เพื่อยืนยัน' : ' — สแกน QR กล่องที่จะย้าย'));
    else setMsg('ok', '📍 Location: <b>' + esc(loc) + '</b>' + (S.draft ? ' — กด <b>บันทึก</b> เพื่อยืนยัน' : ''));
    return;
  }
  if (S.view !== 'scan') return;
  if (S.outMode) { outLookup(text, chk); return; }

  if (chk.error) {
    beep(false);
    setDraft(null);
    setMsg('err', '❌ ' + esc(chk.error) + '<br><span class="small">ค่าที่อ่านได้: ' + esc(text.slice(0, 120)) + '</span>');
    return;
  }

  var p = parseQr(text);
  var replaced = S.draft && S.draft.qr_raw !== p.qr_raw ? S.draft : null;
  setDraft({
    qr_raw: p.qr_raw, part_code: p.part_code, lot_no: p.lot_no, qty: p.qty, unit: p.unit, pkg_ref: p.pkg_ref,
    scanned_at: new Date().toISOString(), dupChecked: false, dup: null
  });
  checkDraftDup();
  if (S.moveMode && !isStockScan()) { moveScanMsg(); return; }
  if (S.location && lotPkgCandidate(S.draft)) draftLotPkg(S.draft, S.location).then(function (list) {
    if (list.length && S.draft && S.draft._lp && S.draft._lp.loc === S.location) setMsg('warn', '⚠ Lot ' + esc(S.draft.lot_no) + ' · Pkg ' + esc(S.draft.pkg_ref) + ' ซ้ำกับ <b>' + esc(list.map(function (r) { return r.part_code; }).join(', ')) + '</b> ในช่อง ' + esc(S.location) + ' — ตรวจป้ายก่อนบันทึก');
  });
  var dup = draftDup(S.draft);
  if (dup) { beep(false); setMsg('err', dupMsg(dup)); return; }
  if (draftSamePkg(S.draft).length) { beep(false); setMsg('err', pkgDupMsg(draftSamePkg(S.draft))); return; }
  beep(true);
  setMsg('warn', (chk.fixed ? 'อ่านค่าซ้ำ 2 รอบในครั้งเดียว ระบบตัดให้เหลือ 1 แล้ว · ' : '') +
    (replaced ? 'แทนที่รายการก่อนหน้า (' + esc(replaced.part_code) + ') · ' : '') +
    (S.location ? 'ตรวจสอบแล้วกด <b>บันทึก</b>' : 'เลือก Location แล้วกด <b>บันทึก</b>'));
}

// โหมดสแกนต่อเนื่อง (กล้องเปิดค้าง): สแกน Location → ตั้งช่อง · สแกนกล่อง → บันทึกเข้าช่องปัจจุบันทันที (ไม่ต้องกดบันทึก)
// คืน { cls: ok | warn | err | loc, html } เพื่อแสดงในรายการใต้กล้อง
function camContinuous(raw) {
  var chk = checkScan(raw), text = chk.text;
  if (!text) return null;
  var loc = asLocation(text);
  if (loc && locLocked(loc)) { setLocation(loc); return { cls: 'err', html: esc(lockedLocMsg(loc)) }; }
  if (loc) {
    setLocation(loc); beep(true);
    setMsg('ok', '📍 Location: <b>' + esc(loc) + '</b>');
    return { cls: 'loc', html: '📍 ตั้ง Location เป็น <b>' + esc(loc) + '</b>' };
  }
  if (chk.error) { beep(false); return { cls: 'err', html: '❌ ' + esc(chk.error) }; }
  if (!S.user) { beep(false); return { cls: 'err', html: '❌ ยังไม่ได้ใส่ชื่อผู้สแกน — ปิดกล้องแล้วใส่ชื่อก่อน' }; }
  if (!S.location) { beep(false); return { cls: 'err', html: '❌ ยังไม่ได้เลือก Location — <b>สแกน QR ของ Location ก่อน</b>' }; }
  if (isStockScan() && kdLocDone(S.location)) { beep(false); return { cls: 'err', html: '✅ ' + esc(S.location) + ' ตรงกันแล้ว จบงาน — ไม่ต้องนับเพิ่ม' }; }
  if (isStockScan() && kdRoundEnded()) { beep(false); return { cls: 'err', html: esc(KD_ENDED_MSG) }; }
  if (isStockScan() && kdSameCounter(S.location)) { beep(false); return { cls: 'err', html: kdSameMsg(S.location) }; }
  var p = parseQr(text);
  var d = { qr_raw: p.qr_raw, part_code: p.part_code, lot_no: p.lot_no, qty: p.qty, unit: p.unit, pkg_ref: p.pkg_ref,
            scanned_at: new Date().toISOString(), dupChecked: false, dup: null };
  var oc = kdPkgOtherCounter(d);
  if (oc) { beep(false); return { cls: 'err', html: kdPkgOtherMsg(oc, d) }; }
  var dup = draftDup(d);
  if (dup) {
    beep(false);
    return { cls: 'err', html: '⚠ <b>' + esc(p.part_code || p.qr_raw) + '</b> ซ้ำ — บันทึกแล้วที่ <b>' + esc(dup.location) + '</b> ไม่ได้บันทึกซ้ำ' +
      '<br><span class="small">ถ้าเป็นคนละกล่องที่ป้ายเหมือนกัน: ปิดกล้องแล้วสแกนแบบปกติ แล้วกด "คนละกล่อง — บันทึกเพิ่ม" (ยืนยัน 2 รอบ) จะบันทึกชุดที่ซ้ำเข้าไปได้</span>' };
  }
  var sp = localSamePkg(d);
  if (sp.length) {
    beep(false);
    return { cls: 'err', html: '⚠ <b>' + esc(p.part_code) + '</b> Package ' + esc(p.pkg_ref) + ' มีอยู่แล้วที่ <b>' + sp.map(function (r) { return esc(r.location); }).join(', ') +
      '</b> — ไม่ได้บันทึก · ปิดกล้องแล้วสแกนแบบปกติเพื่อเลือก "แบ่งกล่อง" หรือ "แทนที่"' };
  }
  var lp = S.location ? localLotPkg(S.location, d) : [];
  if (lp.length) {
    beep(false);
    return { cls: 'err', html: '⚠ <b>' + esc(p.part_code) + '</b> Lot ' + esc(p.lot_no) + ' · Pkg ' + esc(p.pkg_ref) + ' ซ้ำกับ <b>' + esc(lp.map(function (r) { return r.part_code; }).join(', ')) +
      '</b> ในช่องนี้ — ไม่ได้บันทึก · ปิดกล้องแล้วสแกนแบบปกติเพื่อยืนยัน' };
  }
  d.lotPkgChoice = 'local'; // สแกนต่อเนื่อง: เช็คในเครื่องแล้ว ไม่เปิดหน้าต่างยืนยันระหว่างกล้องเปิด
  S.draft = d;
  saveDraft(); // บันทึก + ปี๊บ + ส่งขึ้นเซิร์ฟเวอร์เบื้องหลัง
  // เช็คกับชีตตามหลัง (ข้อมูลจากเครื่องอื่น) → ติดคำเตือนที่รายการ
  var saved = S.recent[0];
  if (PKG_RULE_ON && saved && saved.qr_raw === d.qr_raw && pkgKey(d.pkg_ref) && apiUrl()) {
    api('findSamePkg', d.part_code, d.lot_no, d.pkg_ref, d.qr_raw).then(function (list) {
      list = (list || []).filter(function (r) { return r.scan_id !== saved.scan_id; });
      if (!list.length) return;
      saved.pkgWarn = list.map(function (r) { return r.location; }); saveRecent(); refreshScanParts();
      beep(false); setMsg('err', '⚠ <b>' + esc(d.part_code) + '</b> Package ' + esc(d.pkg_ref) + ' มีอยู่แล้วที่ <b>' + esc(saved.pkgWarn.join(', ')) + '</b> (เครื่องอื่นสแกนไว้) — ตรวจว่าแบ่งกล่องหรือซ้ำ');
    }, function () {});
  }
  var b = bomInfo(p.part_code) || {};
  return { cls: p.qty === '' ? 'warn' : 'ok',
    html: '✔ <b>' + esc(p.part_code || p.qr_raw) + '</b>' + (b.name ? ' <span class="muted">' + esc(b.name) + '</span>' : '') +
      (p.qty !== '' ? ' × ' + esc(fmtQty(p.qty, kdU(p))) : ' <span class="warn-text">(ไม่มียอด — แก้ทีหลังได้)</span>') +
      (p.lot_no ? ' · Lot ' + esc(p.lot_no) : '') + ' → <b>' + esc(S.location) + '</b>' };
}

// รหัส + Lot + Package เดียวกัน แต่ QR ต่างกัน (ป้ายใหม่หลังแบ่งกล่อง / สแกนกล่องเดิมซ้ำด้วยป้ายใหม่)
// กติกา Package ซ้ำ (เปิดใช้งาน) — false = ปิด
var PKG_RULE_ON = true;
function pkgKey(v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/^0+(?=\w)/, ''); }
function samePkgOf(a, b) {
  return !!(a && b && pkgKey(a.pkg_ref) && String(a.part_code || '').toUpperCase() === String(b.part_code || '').toUpperCase() &&
    String(a.lot_no || '') === String(b.lot_no || '') && pkgKey(a.pkg_ref) === pkgKey(b.pkg_ref) && a.qr_raw !== b.qr_raw);
}
// นับสต๊อก: Pkg เดียวกันถูกคนอื่นบันทึกไว้ในช่อง/ครั้งนี้แล้ว (ยังไม่ปิด) → ห้ามสแกนซ้ำข้ามคน (กันยอดเบิ้ลจากผู้นับ 2 คนซ้อนกัน)
function kdPkgOtherCounter(d) {
  if (!isStockScan() || !d || !S.location || !S.user || !pkgKey(d.pkg_ref)) return null;
  var loc = S.location, pass = kdCurrentPass(loc), me = String(S.user).trim().toLowerCase(), hit = null;
  stockAllRawItems().some(function (it) {
    if (it.loc !== loc || it.pass !== pass || isTestUser(it.by) || String(it.by || '').trim().toLowerCase() === me) return false;
    if (String(it.part || '').toUpperCase() !== String(d.part_code || '').toUpperCase() || String(it.lot || '') !== String(d.lot_no || '')) return false;
    var pk = ''; if (it.qr && !/^MANUAL\|/.test(it.qr)) { try { pk = (parseQr(it.qr) || {}).pkg_ref || ''; } catch (e) { /* QR อ่านไม่ได้ */ } }
    if (pkgKey(pk) !== pkgKey(d.pkg_ref)) return false;
    hit = it; return true;
  });
  return hit;
}
function kdPkgOtherMsg(it, d) {
  return '⛔ <b>' + esc(d.part_code) + '</b> Pkg ' + esc(d.pkg_ref) + ' ถูก <b>' + esc(it.by) + '</b> บันทึกไว้ในช่อง ' + esc(S.location) + ' ' + esc(kdPassText(it.pass)) + ' แล้ว (ยังไม่ปิด) — ไม่ได้บันทึกซ้ำ<br><span class="small">ให้ ' + esc(it.by) + ' กด "นับเสร็จ" ก่อน แล้วค่อยนับครั้งที่ ' + (it.pass + 1) + ' · หรือแจ้งแอดมิน</span>';
}
function localSamePkg(d) {
  if (!PKG_RULE_ON) return [];
  return S.recent.filter(function (r) { return (r.status === 'pending' || r.status === 'saved') && samePkgOf(r, d); });
}
// รวมผลในเครื่อง + ชีต (ไม่ซ้ำ scan_id · ตัดรายการที่ในเครื่องรู้ว่าถูกลบแล้ว)
function draftSamePkg(d) {
  if (isStockScan()) return [];
  if (!PKG_RULE_ON || !d || !pkgKey(d.pkg_ref)) return [];
  var out = localSamePkg(d), seen = {};
  out.forEach(function (r) { seen[r.scan_id] = 1; });
  (d.pkgDup || []).forEach(function (r) {
    if (seen[r.scan_id]) return;
    var loc = findRecent(r.scan_id); if (loc && (loc.status === 'deleted' || loc.status === 'out')) return;
    seen[r.scan_id] = 1; out.push(r);
  });
  return out;
}
function samePkgLine(r) {
  return '<span class="loc-pill">' + esc(r.location) + '</span> ' + (r.qty !== '' ? esc(fmtQty(r.qty, kdU(r))) : '<span class="muted">ไม่มียอด</span>') +
    ' <span class="muted small">' + (r.status === 'pending' ? 'รอส่ง (เครื่องนี้)' : esc(r.scanned_by || '') + ' · ' + esc(String(r.scanned_at || '').replace('T', ' ').slice(0, 16))) + '</span>';
}
// ===== Lot + Package + ชื่อ + Spec ซ้ำในช่องเดียวกัน (รหัสสินค้าต่างกัน) =====
// เตือนเฉพาะเมื่อ ชื่อ และ Spec (จาก BOM) เหมือนกันทั้งคู่ — ต่างกันอย่างใดอย่างหนึ่ง = คนละชิ้น
// (เช่น Box assembly 900 / 75503721AA 160AA กับ COVER 250EZ 900 / 75170160AA บนพาเลทเดียวกัน) ไม่ถือว่าซ้ำ · ไม่รู้ชื่อหรือ Spec = ไม่เตือน
function normTxt(v) { return String(v || '').trim().toUpperCase().replace(/\s+/g, ' '); }
function specKey(part) { var b = bomInfo(part); return b && b.spec && b.name ? normTxt(b.name) + '|' + normTxt(b.spec) : ''; }
function specText(part) { var b = bomInfo(part) || {}; return (b.name || '') + (b.spec ? ' · ' + b.spec : ''); }
function lotPkgSame(a, loc, b) {
  if (!(a && b && a.location === loc && String(b.lot_no || '') && pkgKey(b.pkg_ref) && String(a.lot_no || '') === String(b.lot_no || '') &&
    pkgKey(a.pkg_ref) === pkgKey(b.pkg_ref) && String(a.part_code || '').toUpperCase() !== String(b.part_code || '').toUpperCase() && a.qr_raw !== b.qr_raw)) return false;
  var sa = specKey(a.part_code), sb = specKey(b.part_code);
  return !!sa && sa === sb;
}
function localLotPkg(loc, d) {
  return S.recent.filter(function (r) { return (r.status === 'pending' || r.status === 'saved') && lotPkgSame(r, loc, d); });
}
function lotPkgCandidate(d) { return !!(d && d.lot_no && pkgKey(d.pkg_ref) && specKey(d.part_code)); }
// เช็คในเครื่อง + ชีต (ถ้าต่อเน็ตได้) → Promise<รายการที่ซ้ำ>
function checkLotPkg(loc, d) {
  var local = localLotPkg(loc, d);
  if (!lotPkgCandidate(d) || !apiUrl()) return Promise.resolve(local);
  return api('findLotPkgAt', loc, d.lot_no, d.pkg_ref, d.part_code, d.qr_raw).then(function (list) {
    var seen = {}, out = [];
    local.concat((list || []).filter(function (r) { var sr = specKey(r.part_code); return !!sr && sr === specKey(d.part_code); })).forEach(function (r) {
      if (seen[r.scan_id]) return; seen[r.scan_id] = 1;
      var lr = findRecent(r.scan_id); if (lr && (lr.status === 'deleted' || lr.status === 'out')) return;
      out.push(r);
    });
    return out;
  }, function () { return local; }); // เน็ตหลุด → ใช้ผลในเครื่อง
}
// เริ่มเช็คตั้งแต่ตอนสแกน (ถ้ามี Location แล้ว) → กดบันทึกแล้วได้ผลทันที ไม่ต้องรอเซิร์ฟเวอร์
function draftLotPkg(d, loc) {
  // _lp อาจมาจาก draft ที่เก็บใน localStorage (Promise กลายเป็น {}) → เริ่มใหม่
  if (!d._lp || d._lp.loc !== loc || !d._lp.p || typeof d._lp.p.then !== 'function') d._lp = { loc: loc, p: checkLotPkg(loc, d) };
  return d._lp.p;
}
function lotPkgConfirm(loc, d, list, onOk) {
  beep(false);
  confirmModal('⚠ สินค้าซ้ำในช่อง ' + esc(loc),
    'ช่องนี้มีกล่อง <b>Lot ' + esc(d.lot_no) + ' · Pkg ' + esc(d.pkg_ref) + '</b> ชื่อ/Spec เดียวกัน (<b>' + esc(specText(d.part_code)) + '</b>) อยู่แล้ว แต่รหัสสินค้าต่างกัน:' +
    '<div class="card-lite small">' + list.map(function (r) { return '<b>' + esc(r.part_code) + '</b> ' + (r.qty !== '' ? esc(fmtQty(r.qty, kdU(r))) : '') + ' <span class="muted">' + esc(r.scanned_by || '') + '</span>'; }).join('<br>') + '</div>' +
    'กำลังจะบันทึก <b>' + esc(d.part_code) + '</b>' + (d.qty !== '' ? ' ' + esc(fmtQty(d.qty, kdU(d))) : '') +
    '<br><span class="small">ชื่อและ Spec เดียวกันแต่รหัสต่างกัน — ตรวจป้ายว่าไม่ได้สแกนซ้ำ / ผิดรหัส ถ้าถูกต้องจริง กด "บันทึกต่อ"</span>',
    'บันทึกต่อ (คนละสินค้า)', onOk);
}

// นับสต๊อก: เทียบซ้ำเฉพาะรอบนับปัจจุบัน (ไม่เทียบกับรอบนับที่แล้ว) + ครั้งที่นับเดียวกัน
function curRoundStart() { return (KD.count && KD.count.round && KD.count.round.start) || ''; }
function sameRound(r) { var rs = curRoundStart(); return !rs || r.round_start == null || String(r.round_start || '') === rs; }
function findSavedDuplicate(qr) {
  var stMode = isStockScan(), curPass = stMode ? kdCurrentPass(S.location) : 1;
  var list = activeRecent();
  var hit = list.filter(function (r) {
    return r.qr_raw === qr && (r.status === 'pending' || r.status === 'saved') && (!stMode || ((r.count_pass || 1) === curPass && sameRound(r)));
  })[0];
  if (hit) return hit;
  if (stMode && KD.countItems && KD.countItems.length && !KD.viewRound && (!curRoundStart() || !KD.countItemsRound || KD.countItemsRound === curRoundStart())) {
    var row = KD.countItems.filter(function (r) { return r[9] === qr && (r[10] || 1) === curPass; })[0];
    if (row) return { scan_id: row[8] || '', location: row[0], part_code: row[1], lot_no: row[2], scanned_at: row[3], qty: row[4], unit: row[5], scanned_by: row[6], status: 'saved', qr_raw: row[9], count_pass: row[10] || 1 };
  }
  return null;
}

function setDraft(d) {
  var old = S.draft;
  if (old && old !== d && old.scan_id && !findRecent(old.scan_id) && !(d && d.scan_id === old.scan_id)) discardPhotosOf(old.scan_id); // ทิ้งรายการ → ทิ้งรูปที่ถ่ายแนบไว้
  if (d && d.part_code) d.unit = kdU(d); // หน่วยบนการ์ด = ตาม BOM
  S.draft = d; storeJson('pda_draft', d);
  renderDraft();
}

function discardPhotosOf(id) {
  var q = S.photoQueue.filter(function (x) { return x.scan_id === id; });
  if (!q.length) return;
  q.forEach(function (x) { PhotoStore.del(x.photo_id); });
  S.photoQueue = S.photoQueue.filter(function (x) { return x.scan_id !== id; });
  storeJson('pda_photo_queue', S.photoQueue);
}
function renderDraft() {
  var el = $('draft'); if (!el) return;
  var d = S.draft;
  if (!d) { el.innerHTML = ''; return; }
  var dup = draftDup(d), pkgList = dup ? [] : draftSamePkg(d), lfList = dup || pkgList.length ? [] : lotFillCands(d);
  var checking = !d.dupChecked && !!apiUrl() && !dup;
  var ae = document.activeElement; renderDraft.noteFocus = ae && ae.id === 'dNote' ? [ae.selectionStart, ae.selectionEnd] : null; // วาดใหม่ระหว่างพิมพ์ → คืนโฟกัส
  if (S.moveMode && !isStockScan()) { renderMoveDraft(el, d, dup, checking); bindDraftNote(); return; }
  el.innerHTML = '<section class="draft-card' + (dup || (pkgList.length && !d.pkgChoice) ? ' bad' : '') + '">' +
    '<div class="draft-head"><span>สแกนแล้ว · ยังไม่บันทึก</span><button class="link" id="dCancel">ยกเลิก</button></div>' +
    '<div class="draft-part">' + esc(d.part_code || d.qr_raw) + '</div>' +
    itemLines(d, '<button class="qty-btn" id="dQty">' + (d.qty !== '' ? esc(fmtQty(d.qty, kdU(d))) : 'ใส่ยอด') + ' ✏️</button>',
      S.location ? '<span class="loc-pill">' + esc(S.location) + '</span> <span class="muted small">(จะบันทึกที่นี่)</span>' : '<span class="muted">ยังไม่เลือก</span>') +
    '<div class="draft-photo"><button type="button" class="btn small" id="dCam">📷 ถ่ายรูปแนบ</button> ' + (d.scan_id ? photoChip(d.scan_id, d) : '') + '</div>' +
    (isStockScan() ? draftRemarkHtml(d) : draftNoteHtml(d)) +
    (!isStockScan() ? draftSuggestHtml(d) : '') + // แสดงแม้ซ้ำ (แจ้งเตือนแดง) — เลือกช่องเพื่อย้ายได้
    (dup
      ? '<div class="dup-box">⚠ QR นี้บันทึกแล้วที่ <b>' + esc(dup.location) + '</b>' +
          '<div class="small">' + (dup.status === 'pending' ? 'รายการรอส่งในเครื่องนี้' : esc(dup.scanned_by || '') + (dup.scanned_at ? ' · ' + esc(String(dup.scanned_at).replace('T', ' ').slice(0, 16)) : '')) + '</div></div>' +
        DUP_SAVE_NOTE + '<div class="actions dup-actions">' +
          (!S.location ? '<button class="btn warn" id="dPickLoc">📍 เลือก Location เพื่อย้าย</button>'
            : dup.location !== S.location ? '<button class="btn warn" id="dMove">📍 ย้ายมาที่ ' + esc(S.location) + '</button>'
            : '<span class="muted small">อยู่ที่ Location นี้อยู่แล้ว</span>') +
          '<button class="btn primary" id="dDupOk">➕ คนละกล่อง — บันทึกเพิ่ม (1/2)</button>' +
          '<button class="btn" id="dCancel2">ยกเลิก</button>' +
        '</div>'
      : (pkgList.length && !d.pkgChoice)
        ? '<div class="dup-box pkg-box">⚠ <b>Package นี้มีอยู่แล้ว</b> (รหัส + Lot + Package เดียวกัน แต่ป้ายคนละใบ)' +
            '<div class="pkg-list">' + pkgList.map(function (r) { return '<div>' + samePkgLine(r) + '</div>'; }).join('') + '</div>' +
            '<div class="small muted">ป้ายนี้: ' + (d.qty !== '' ? esc(fmtQty(d.qty, kdU(d))) : 'ไม่มียอด') + ' · Package ' + esc(d.pkg_ref) + '</div></div>' +
          '<div class="actions pkg-actions">' +
            '<button class="btn" id="dSplit">✂ แบ่งกล่อง / คนละกล่อง — บันทึกเพิ่ม</button>' +
            (pkgList.length === 1 ? '<button class="btn warn" id="dReplace">🔁 กล่องเดิม ป้ายใหม่ — แทนที่รายการที่ ' + esc(pkgList[0].location) + '</button>' : '') +
            '<button class="btn" id="dCancel3">ยกเลิก</button></div>'
      : lfList.length
        ? lotFillBoxHtml(d, lfList)
      : (S.location
        ? '<button class="btn primary save-btn" id="dSave">💾 บันทึก → ' + esc(S.location) + '</button>'
        : '<button class="btn warn save-btn" id="dPickLoc">📍 เลือก Location ก่อนบันทึก</button>') +
        (checking ? '<div class="muted small center">กำลังตรวจซ้ำกับระบบ…</div>' : '')) +
  '</section>';
  $('dCancel').onclick = function () { setDraft(null); setMsg('idle', 'ยกเลิกแล้ว — สแกนรายการใหม่ได้เลย'); focusScan(); };
  if ($('dCancel2')) $('dCancel2').onclick = $('dCancel').onclick;
  if ($('dMove')) $('dMove').onclick = moveDraftDup;
  if ($('dDupOk')) $('dDupOk').onclick = function () {
    var d0 = S.draft, dp = draftDup(d0); if (!d0 || !dp) return;
    beep(false);
    confirmModal('⚠ ยืนยันอีกครั้ง (2/2)',
      'QR <b>' + esc(d0.part_code || d0.qr_raw) + '</b> บันทึกแล้วที่ <b>' + esc(dp.location) + '</b>' + (dp.scanned_by ? ' โดย ' + esc(dp.scanned_by) : '') +
      '<br>ยืนยันว่าเป็น<b>คนละกล่อง</b>ที่ป้ายเหมือนกัน และต้องการ<b>บันทึกข้อมูลชุดที่ซ้ำเพิ่มเข้าไป</b>?' +
      '<br><span class="small muted">ถ้าเป็นกล่องเดิมที่สแกนซ้ำ ให้กดยกเลิก — ไม่อย่างนั้นยอดจะเกินจริง</span>',
      'ใช่ คนละกล่อง — บันทึกเพิ่ม', function () {
        if (S.draft !== d0) return;
        d0.dupOk = true; d0.dupNote = 'คนละกล่อง ป้ายซ้ำ (ยืนยัน 2 รอบ)';
        setDraft(d0); setMsg('warn', '➕ บันทึกเป็นอีกกล่อง (QR ซ้ำ) — ' + (isStockScan() ? 'ใส่ยอด/ถ่ายรูปแล้ว' : 'ตรวจยอดแล้ว') + 'กด <b>บันทึก</b>');
      });
  };
  if ($('dSave')) $('dSave').onclick = saveDraft;
  if ($('dCancel3')) $('dCancel3').onclick = $('dCancel').onclick;
  if ($('dCancel4')) $('dCancel4').onclick = $('dCancel').onclick;
  if ($('dLfSkip')) $('dLfSkip').onclick = function () { var d0 = S.draft; if (!d0) return; d0.lfSkip = true; setDraft(d0); setMsg('warn', '➕ บันทึกเป็นอีกกล่อง — กด <b>บันทึก</b>'); };
  Array.prototype.forEach.call(document.querySelectorAll('#draft [data-lf]'), function (b) {
    b.onclick = function () {
      var d0 = S.draft, t = lotFillCands(d0).filter(function (x) { return x.id === b.getAttribute('data-lf'); })[0]; if (!d0 || !t) return;
      lotFillConfirm(t, d0, function () { if (S.draft === d0) setDraft(null); setMsg('ok', '🔁 เติม Lot ' + esc(d0.lot_no) + ' ให้รายการเดิมแล้ว — สแกนรายการถัดไปได้เลย'); focusScan(); });
    };
  });
  if ($('dSplit')) $('dSplit').onclick = function () {
    if (!S.location) { openLocationPicker(); return; }
    S.draft.pkgChoice = 'split'; S.draft.pkgNote = 'คนละกล่อง/แบ่งกล่อง: Package เดียวกันอยู่ที่ ' + pkgList.map(function (r) { return r.location; }).join(', ');
    saveDraft();
  };
  if ($('dReplace')) $('dReplace').onclick = function () { replaceSamePkg(pkgList[0]); };
  $('dQty').onclick = editDraftQty;
  $('dCam').onclick = function () { if (!S.draft) return; if (!S.draft.scan_id) { S.draft.scan_id = uid(); setDraft(S.draft); } pickPhoto(S.draft.scan_id, true, S.draft); };
  bindPhotoButtons(el, function () { return S.draft; });
  if ($('dPickLoc')) $('dPickLoc').onclick = openLocationPicker;
  Array.prototype.forEach.call(el.querySelectorAll('[data-sugmore]'), function (b) {
    b.onclick = function () { if (!S.draft) return; var k = b.getAttribute('data-sugmore') === 'same' ? 'sugSame' : 'sugEmpty'; S.draft[k] = !S.draft[k]; renderDraft(); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-sugloc]'), function (b) {
    b.onclick = function () { var c = b.getAttribute('data-sugloc'); setLocation(c); if (S.location === c) setMsg('ok', '📍 Location: <b>' + esc(c) + '</b> (ช่องแนะนำ) — ตรวจแล้วกด <b>บันทึก</b>'); };
  });
  bindDraftRemark(); bindDraftNote();
}
// หมายเหตุพิมพ์เอง (หน้าสแกนเก็บเข้า / ย้าย) — บันทึกไปกับรายการ
// หน้าสแกนเก็บเข้า: เลือกหมายเหตุจากรายการ (อื่นๆ = พิมพ์เอง) · หน้าย้าย: พิมพ์เอง
var SCAN_NOTES = ['ไม่มี QR code', 'งานทดลอง / งานตัวอย่าง', 'NG', 'อื่นๆ'];
function draftNoteHtml(d) {
  if (!S.moveMode) {
    var v = d.noteSel || '';
    return '<div class="draft-note"><label for="dNoteSel" class="small">📝 หมายเหตุ</label><select id="dNoteSel" class="field"><option value="">— ไม่มี —</option>' +
      SCAN_NOTES.map(function (x) { return '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
      (v === 'อื่นๆ' ? '<input id="dNote" class="field" autocomplete="off" maxlength="150" enterkeyhint="done" placeholder="พิมพ์หมายเหตุ" value="' + esc(d.userNote || '') + '">' : '') + '</div>';
  }
  return '<div class="draft-note"><label for="dNote" class="small">📝 หมายเหตุ</label><input id="dNote" class="field" autocomplete="off" maxlength="150" enterkeyhint="done" placeholder="' + (S.moveMode ? 'เช่น เหตุผลที่ย้าย / ต้นทางจริง' : 'ใส่หมายเหตุ (ถ้ามี)') + '" value="' + esc(d.userNote || '') + '"></div>';
}
function bindDraftNote() {
  var sel = $('dNoteSel');
  if (sel) sel.onchange = function () { if (!S.draft) return; S.draft.noteSel = sel.value; setDraft(S.draft); var t2 = $('dNote'); if (t2) t2.focus(); };
  var t = $('dNote'); if (!t) return;
  t.oninput = function () { if (!S.draft) return; S.draft.userNote = t.value; storeJson('pda_draft', S.draft); };
  t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } });
  var f = renderDraft.noteFocus; renderDraft.noteFocus = null;
  if (f) { t.focus(); try { t.setSelectionRange(f[0], f[1]); } catch (e) {} }
}
function draftUserNote(d) {
  if (!d) return '';
  var t = d.userNote ? String(d.userNote).trim() : '';
  if (d.noteSel && !S.moveMode) return d.noteSel === 'อื่นๆ' ? (t ? 'อื่นๆ: ' + t : 'อื่นๆ') : d.noteSel;
  return S.moveMode ? t : ''; // หน้าเก็บเข้า: ใช้หมายเหตุจากรายการเท่านั้น
}

// ---------- ช่องแนะนำตอนสแกนกล่อง (หน้าสแกนงาน) ----------
// 1) ช่องที่มีพาร์ทนี้อยู่แล้ว (ในแอป + Kingdee) · 2) ช่องว่างในคลังของพาร์ท (ตามที่แอดมินกำหนดคลังให้ช่อง) ที่สูงพอ เรียงใกล้ช่องเดิมก่อน
function draftSuggest(part) {
  part = String(part || '').toUpperCase(); if (!part) return null;
  var ok = function (c) { return c && LOCATION_SET[c] && !locLocked(c); };
  var have = {}, order = [];
  function add(c, k, src) { if (!ok(c)) return; if (!have[c]) { have[c] = { n: 0, app: 0, kd: 0 }; order.push(c); } have[c].n += k; have[c][src] += k; }
  mapAllItems().forEach(function (r) { if (r.part.toUpperCase() === part) add(r.loc, 1, 'app'); });
  (KD.rows || []).forEach(function (r) { if (String(r[1]).toUpperCase() === part) add(r[0], 1, 'kd'); });
  var same = order.sort(function (a, b) { return have[b].n - have[a].n || (a < b ? -1 : 1); });
  var w = whOfPart(part), need = HT.parts[part] || 0, wOn = w && (window.LOCATIONS || []).some(function (c) { return whOf(c) === w; });
  var empty = [], noFit = false;
  if (wOn) {
    empty = whEmptyCells(w, need);
    if (need && !empty.length) { empty = whEmptyCells(w); noFit = empty.length > 0; }
  } else if (same.length || need) { // ยังไม่กำหนดคลัง: ช่องว่างในโซนเดียวกับที่พาร์ทนี้อยู่ (หรือทั้งคลังถ้าไม่มี) ที่สูงพอ
    var map = (MAP.data && MAP.data.map) || {}, pend = mapPendingByLoc(), kdUse = {}, zs = {};
    (KD.rows || []).forEach(function (r) { kdUse[r[0]] = 1; });
    same.forEach(function (c) { zs[locZone(c)] = 1; });
    empty = (window.LOCATIONS || []).filter(function (c) {
      var m = map[c]; if ((m && m.n) || pend[c] || kdUse[c] || !ok(c)) return false;
      if (same.length && !zs[locZone(c)]) return false;
      return !need || (HT.cells[c] && HT.cells[c] >= need);
    });
  }
  // ใกล้ช่องที่มีพาร์ทนี้: ชั้นวางเดียวกันก่อน → โซนเดียวกัน → อื่น ๆ
  var near = same[0] || '', rk = near.split('-').slice(0, 2).join('-'), zn = locZone(near);
  function dist(c) { return !near ? 2 : c.indexOf(rk + '-') === 0 ? 0 : locZone(c) === zn ? 1 : 2; }
  empty.sort(function (a, b) { return dist(a) - dist(b) || (need && HT.cells[a] && HT.cells[b] ? HT.cells[a] - HT.cells[b] : 0) || (a < b ? -1 : 1); });
  return { same: same, have: have, empty: empty, w: wOn ? w : '', need: need, noFit: noFit };
}
// พาร์ทที่บันทึกความสูงพาเลทไว้: แนะนำช่องว่างที่สูงพอและเหลือที่ว่างน้อยสุด (ใกล้ช่องที่มีพาร์ทนี้ก่อน) + บอกว่าช่องที่เลือกอยู่สูงพอไหม
function draftFitHtml(g) {
  if (!g.need) return '';
  var out = '', best = !g.noFit && g.empty.length ? g.empty[0] : '';
  if (best) {
    var hb = HT.cells[best], left = Math.round((hb - g.need) * 10) / 10;
    out += '<div class="sug-best">⭐ แนะนำวางที่ <button type="button" class="loc-pill sug-pill sug-best-pill' + (best === S.location ? ' on' : '') + '" data-sugloc="' + esc(best) + '">' + esc(best) + '</button>' +
      '<span class="small"> ช่องสูง <b>' + hb + '</b> ซม. · พาเลทสูง <b>' + g.need + '</b> ซม. · เหลือ ' + left + ' ซม.</span></div>';
  } else out += '<div class="small warn-text">📏 พาร์ทนี้สูง ' + g.need + ' ซม. — ' + (g.noFit ? 'ไม่มีช่องว่างที่บันทึกความสูงไว้และสูงพอ' : 'ไม่พบช่องว่างที่สูงพอ') + '</div>';
  var loc = S.location, hl = loc && HT.cells[loc];
  if (loc && loc !== best) out += '<div class="small">' + (hl ? (hl >= g.need ? '✅ ช่องที่เลือก ' + esc(loc) + ' สูง ' + hl + ' ซม. — วางได้' : '❌ ช่องที่เลือก ' + esc(loc) + ' สูง ' + hl + ' ซม. <b>ต่ำกว่าพาเลท (' + g.need + ' ซม.)</b>') : '<span class="muted">ช่องที่เลือก ' + esc(loc) + ' ยังไม่ได้บันทึกความสูง</span>') + '</div>';
  return out;
}
function draftSuggestHtml(d) {
  var g = draftSuggest(d.part_code); if (!g || (!g.same.length && !g.empty.length && !g.w)) return '';
  function more(k, open, n) { return '<button type="button" class="btn small sug-more" data-sugmore="' + k + '">' + (open ? '▲ ย่อ' : '▼ ดูทั้งหมด (+' + n + ')') + '</button>'; }
  function pill(c, extra) { return '<button type="button" class="loc-pill sug-pill' + (c === S.location ? ' on' : '') + '" data-sugloc="' + esc(c) + '">' + esc(c) + (extra ? ' <span class="small muted">' + extra + '</span>' : '') + '</button>'; }
  return '<div class="draft-sug"><div class="small"><b>📍 ช่องแนะนำ</b>' + (g.w ? ' · คลัง <span class="wh-tag" style="background:' + whColor(g.w) + '">' + esc(whShort(g.w)) + '</span>' : '') +
      (g.need ? ' · สูง ' + g.need + ' ซม.' : '') + ' <span class="muted">(แตะเพื่อเลือก)</span></div>' +
    draftFitHtml(g) +
    (g.same.length ? '<div class="sug-row' + (d.sugSame ? ' sug-all' : '') + '"><span class="small muted">มีพาร์ทนี้อยู่แล้ว (' + g.same.length + '):</span> ' + g.same.slice(0, d.sugSame ? g.same.length : 4).map(function (c) {
      var h = g.have[c]; return pill(c, h.app ? h.app + ' กล่อง' : 'Kingdee');
    }).join(' ') + (g.same.length > 4 ? ' ' + more('same', d.sugSame, g.same.length - 4) : '') + '</div>' : '') +
    (g.empty.length ? '<div class="sug-row' + (d.sugEmpty ? ' sug-all' : '') + '"><span class="small muted">ช่องว่าง' + (g.w ? 'ในคลังนี้' : g.same.length ? 'ในโซนเดียวกัน' : '') + ' (' + g.empty.length + ')' + (g.noFit ? ' (ไม่มีช่องที่สูงพอ — ไม่ดูความสูง)' : '') + ':</span> ' +
      g.empty.slice(0, d.sugEmpty ? g.empty.length : 6).map(function (c) { return pill(c, HT.cells[c] ? HT.cells[c] + ' ซม.' : ''); }).join(' ') + (g.empty.length > 6 ? ' ' + more('empty', d.sugEmpty, g.empty.length - 6) : '') + '</div>'
      : g.w ? '<div class="small warn-text">ไม่มีช่องว่างในคลังนี้</div>' : '') +
  '</div>';
}

// ---------- หมายเหตุตอนนับสต๊อก (dropdown + อื่นๆ พิมพ์เอง) ----------
var COUNT_REMARKS = ['ไม่มี QR code', 'ไม่มี Lot', 'Pilot run (งานทดลอง)', 'NG', 'อื่นๆ'];
// ไม่มีเลข Lot → ติ๊กหมายเหตุ "ไม่มี Lot" ให้เองครั้งแรก (ผู้นับกดเอาออกได้ ไม่ใส่กลับซ้ำ)
function draftAutoRemarks(d) {
  if (!d || d.noLotAuto || String(d.lot_no || '').trim()) return;
  d.remark = remarkList(d.remark);
  if (d.remark.indexOf('ไม่มี Lot') < 0) { d.remark.push('ไม่มี Lot'); d.remark.sort(function (a, c) { return COUNT_REMARKS.indexOf(a) - COUNT_REMARKS.indexOf(c); }); }
  d.noLotAuto = 1;
}
// เลือกได้หลายข้อ (แตะเพื่อเลือก/เอาออก) · d.remark = array (ของเดิมเป็นข้อความเดียว → แปลงให้)
function remarkList(v) { return (Array.isArray(v) ? v : v ? [v] : []).filter(function (x) { return COUNT_REMARKS.indexOf(x) >= 0; }); }
function remarkChipsHtml(sel, other, idp) {
  return '<div class="rmk-chips" id="' + idp + 'Chips">' + COUNT_REMARKS.map(function (x) {
    var on = sel.indexOf(x) >= 0;
    return '<button type="button" class="rmk-chip' + (on ? ' on' : '') + '" data-rmk="' + esc(x) + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(x) + '</button>';
  }).join('') + '</div>' +
  '<input id="' + idp + 'Txt" class="field' + (sel.indexOf('อื่นๆ') >= 0 ? '' : ' hidden') + '" autocomplete="off" maxlength="150" placeholder="พิมพ์หมายเหตุ (อื่นๆ)" value="' + esc(other || '') + '">';
}
// ผูกปุ่มเลือกหลายข้อ · onChange(list) ทุกครั้งที่เปลี่ยน
function remarkChipsBind(idp, sel, onChange) {
  var box = $(idp + 'Chips'); if (!box) return;
  Array.prototype.forEach.call(box.querySelectorAll('[data-rmk]'), function (b) {
    b.onclick = function () {
      var x = b.getAttribute('data-rmk'), i = sel.indexOf(x);
      if (i >= 0) sel.splice(i, 1); else sel.push(x);
      sel.sort(function (a, c) { return COUNT_REMARKS.indexOf(a) - COUNT_REMARKS.indexOf(c); });
      var on = i < 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = (on ? '✓ ' : '') + x;
      var t = $(idp + 'Txt'); if (t) { t.classList.toggle('hidden', sel.indexOf('อื่นๆ') < 0); if (x === 'อื่นๆ' && on) t.focus(); }
      if (onChange) onChange(sel);
    };
  });
}
// ข้อความหมายเหตุจากรายการที่เลือก ('' = ไม่มี · null = เลือกอื่นๆ แต่ยังไม่พิมพ์)
function remarkJoin(sel, other) {
  var out = sel.filter(function (x) { return x !== 'อื่นๆ'; });
  if (sel.indexOf('อื่นๆ') >= 0) { var t = String(other || '').trim(); if (!t) return null; out.push('อื่นๆ: ' + t); }
  return out.join(' · ');
}
// แยกข้อความหมายเหตุที่บันทึกไว้ → { sel, other } (ใช้ตอนแก้)
function remarkSplit(txt) {
  var sel = [], other = [];
  String(txt || '').split(' · ').map(function (x) { return x.trim(); }).filter(String).forEach(function (x) {
    if (x.indexOf('อื่นๆ:') === 0) { if (sel.indexOf('อื่นๆ') < 0) sel.push('อื่นๆ'); other.push(x.replace(/^อื่นๆ:\s*/, '')); }
    else if (COUNT_REMARKS.indexOf(x) >= 0 && sel.indexOf(x) < 0) sel.push(x);
  });
  sel.sort(function (a, c) { return COUNT_REMARKS.indexOf(a) - COUNT_REMARKS.indexOf(c); });
  return { sel: sel, other: other.join(', ') };
}
function draftRemarkHtml(d) {
  if (isStockScan()) draftAutoRemarks(d);
  return '<div class="draft-remark"><label>📝 หมายเหตุ <span class="small muted">(เลือกได้หลายข้อ)</span></label>' + remarkChipsHtml(remarkList(d.remark), d.remarkText, 'dRemark') + '</div>';
}
function bindDraftRemark() {
  if (!$('dRemarkChips') || !S.draft) return;
  S.draft.remark = remarkList(S.draft.remark);
  remarkChipsBind('dRemark', S.draft.remark, function () { if (S.draft) storeJson('pda_draft', S.draft); });
  var txt = $('dRemarkTxt');
  if (txt) txt.oninput = function () { if (!S.draft) return; S.draft.remarkText = txt.value; storeJson('pda_draft', S.draft); };
}
function draftRemarkText(d) {
  if (!d) return '';
  return remarkJoin(remarkList(d.remark), d.remarkText);
}

function saveDraft() {
  var d = S.draft; if (!d) return;
  if (locLocked(S.location)) { beep(false); setMsg('err', lockedLocMsg(S.location)); S.location = ''; store('pda_loc', ''); renderLoc(); return; }
  if (!S.user) { beep(false); setMsg('err', 'กรุณาใส่ชื่อผู้สแกนก่อน'); openUserModal(); return; }
  if (!S.location) { beep(false); openLocationPicker(); return; }
  var stMode = isStockScan();
  if (stMode && kdLocDone(S.location)) { beep(false); setMsg('err', '✅ ' + esc(S.location) + ' ตรงกันแล้ว จบงาน — ไม่ต้องนับเพิ่ม'); return; }
  if (stMode && kdRoundEnded()) { beep(false); setMsg('err', esc(KD_ENDED_MSG)); return; }
  if (stMode && kdSameCounter(S.location)) { beep(false); setMsg('err', kdSameMsg(S.location)); return; }
  if (stMode && !stkPhotoOff() && !(d.scan_id && photosFor(d.scan_id, d).length)) {
    beep(false); setMsg('err', '📷 นับสต๊อกต้องถ่ายรูปแนบอย่างน้อย 1 รูปก่อนบันทึก');
    var cb = $('dCam'); if (cb) { cb.classList.add('warn'); cb.focus(); }
    return;
  }
  if (stMode) draftAutoRemarks(d);
  var remark = stMode ? draftRemarkText(d) : '';
  if (remark === null) {
    beep(false); setMsg('err', '📝 เลือกหมายเหตุ "อื่นๆ" แล้ว — กรุณาพิมพ์หมายเหตุก่อนบันทึก');
    var rt = $('dRemarkTxt'); if (rt) rt.focus();
    return;
  }
  var oc = kdPkgOtherCounter(d);
  if (oc) { beep(false); setMsg('err', kdPkgOtherMsg(oc, d)); return; }
  var dup = draftDup(d);
  if (dup) { beep(false); setMsg('err', dupMsg(dup)); return; }
  if (lotFillCands(d).length) { beep(false); setMsg('warn', '⚠ มีรายการรหัสนี้ที่บันทึกไว้แบบไม่มี Lot — เลือก <b>เติม Lot ให้รายการเดิม</b> หรือ <b>คนละกล่อง</b>'); renderDraft(); return; }
  if (stMode && !d.sameOk) {
    var same = stkSameFor(S.location, d);
    if (same.length) {
      beep(false); setMsg('warn', '⚠ เช็คหน่อย — ช่องนี้มีการบันทึกซ้ำ (รหัส / Lot / Pkg / ยอด เหมือนกัน ' + same.length + ' รายการ)');
      confirmModal('⚠ เช็คหน่อย — ช่องนี้มีการบันทึกซ้ำ',
        'ใน <b>' + esc(S.location) + '</b> (' + esc(kdPassText(kdCurrentPass(S.location))) + ') มีรายการที่ <b>รหัส / Lot / Pkg / ยอด</b> เหมือนกันบันทึกไว้แล้ว:<br>' +
        same.map(function (it) { return '• ' + stkSameLine(it) + ' <span class="muted">— ' + esc(it.by || '-') + ' ' + esc(String(it.at || '').slice(11, 16)) + (it.pending ? ' (รอส่ง)' : '') + '</span>'; }).join('<br>') +
        '<br><br>ถ้าเป็น <b>กล่องเดียวกัน</b> ที่สแกนซ้ำ กด <b>ยกเลิก</b> · ถ้าเป็น <b>คนละกล่อง</b> จริง กดบันทึกต่อ',
        'คนละกล่อง — บันทึกต่อ', function () {
          if (S.draft !== d) return;
          d.sameOk = 1; d.sameNote = 'ยืนยันคนละกล่อง (รหัส/Lot/Pkg/ยอดซ้ำในช่อง)'; saveDraft();
        });
      return;
    }
  }
  if (!stMode && !d.pkgChoice && draftSamePkg(d).length) { beep(false); setMsg('err', pkgDupMsg(draftSamePkg(d))); renderDraft(); return; }
  if (!stMode && !d.lotPkgChoice) {
    var loc0 = S.location;
    if (!(d._lp && d._lp.loc === loc0)) setMsg('idle', '🔎 ตรวจ Lot + Package ในช่อง ' + esc(loc0) + '…');
    draftLotPkg(d, loc0).then(function (list) {
      if (S.draft !== d || S.location !== loc0) return; // เปลี่ยนรายการ/ช่องระหว่างรอ
      d.lotPkgChoice = list.length ? '' : 'ok';
      if (!list.length) { saveDraft(); return; }
      setMsg('warn', '⚠ Lot ' + esc(d.lot_no) + ' · Pkg ' + esc(d.pkg_ref) + ' ซ้ำกับ <b>' + esc(list.map(function (r) { return r.part_code; }).join(', ')) + '</b> ในช่องนี้ — ตรวจป้ายก่อนบันทึก');
      lotPkgConfirm(loc0, d, list, function () { if (S.draft === d) { d.lotPkgChoice = 'confirmed'; d.pkgNote = [d.pkgNote, 'ยืนยัน Lot+Pkg ซ้ำกับ ' + list.map(function (r) { return r.part_code; }).join(', ')].filter(function (x) { return x && String(x).trim(); }).join(' · '); saveDraft(); } });
    });
    return;
  }
  var roundStart = stMode && KD.count && KD.count.round && KD.count.round.start ? KD.count.round.start : '';
  var roundName = stMode && KD.count && KD.count.round && KD.count.round.name ? KD.count.round.name : '';
  var countPass = stMode ? kdCurrentPass(S.location) : 1;
  var item = {
    scan_id: d.scan_id || uid(), photos: (d.photos || []).slice(), round_start: roundStart, round_name: roundName, count_pass: countPass,
    scanned_at: d.scanned_at || new Date().toISOString(), location: S.location,
    qr_raw: d.qr_raw, part_code: d.part_code, lot_no: d.lot_no, qty: d.qty, unit: d.unit, pkg_ref: d.pkg_ref,
    scanned_by: S.user, device: S.device, status: 'pending', allow_dup: d.dupOk ? 1 : '', gps: stMode ? (countGpsStart(), countGpsText()) : '', gpsNeed: stMode && !countGpsText() ? 1 : '', note: [remark, d.pkgNote, d.dupOk ? d.dupNote : '', d.sameOk ? d.sameNote : '', d.calcNote, stMode ? '' : draftUserNote(d)].filter(function (x) { return x && String(x).trim(); }).join(' · ')
  };
  if (stMode) {
    S.countRecent.unshift(item);
    saveCountRecent();
  } else {
    S.recent.unshift(item);
    saveRecent();
  }
  setDraft(null);
  var htw = stMode ? '' : [htWarnText(item.location, item.part_code), whWarnText(item.location, item.part_code)].filter(String).join('<br>');
  beep(!htw);
  setMsg(htw ? 'warn' : 'ok', '✔ ' + (stMode ? 'นับ ' : S.moveMode && d.kdSrc ? 'ย้าย (จาก ' + esc(d.kdSrc) + (d.srcManual ? ' เลือกเอง' : ' ตาม Kingdee') + ') ' : 'บันทึก ') + '<b>' + esc(item.part_code) + '</b>' + (item.qty !== '' ? ' × ' + esc(fmtQty(item.qty, kdU(item))) : '') +
    ' → <b>' + esc(item.location) + '</b>' + (stMode && isPubLoc(item.location) ? pubPairText(item.part_code, item.lot_no) : '') + (htw ? '<br>' + htw : ''), stMode ? '' : item.scan_id);
  if (!stMode && whWarnText(item.location, item.part_code)) { S.msg.moveFor = item.scan_id; renderMsg(); }
  if (htw) toast(htw.replace(/<[^>]+>/g, ''), 4000);
  refreshScanParts();
  if (stMode) flushCount(); else flush();
  focusScan();
}

// กล่องเดิม ป้ายใหม่: ลบรายการเดิม (เหตุผลระบุชัด) แล้วบันทึกป้ายใหม่เข้าช่องปัจจุบัน
function replaceSamePkg(old) {
  if (!S.user) { openUserModal(); return; }
  if (!S.location) { openLocationPicker(); return; }
  var d = S.draft; if (!d || !old) return;
  var note = 'แทนป้ายเดิมที่ ' + old.location + (old.qty !== '' ? ' (' + fmtQty(old.qty, kdU(old)) + ')' : '');
  function done() { if (!S.draft) return; S.draft.pkgChoice = 'replace'; S.draft.pkgNote = note; saveDraft(); }
  if (old.status === 'pending') {
    if (S.syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
    S.recent = S.recent.filter(function (x) { return x.scan_id !== old.scan_id; }); saveRecent(); done(); return;
  }
  confirmModal('แทนที่รายการเดิม?', 'ลบ <b>' + esc(old.part_code) + '</b> Package ' + esc(old.pkg_ref) + ' ที่ <b>' + esc(old.location) + '</b>' +
    (old.qty !== '' ? ' (' + esc(fmtQty(old.qty, kdU(old))) + ')' : '') + '<br>แล้วบันทึกป้ายใหม่ ' + (d.qty !== '' ? esc(fmtQty(d.qty, kdU(d))) : '') + ' → <b>' + esc(S.location) + '</b>',
    'แทนที่', function () {
      return api('deleteScan', old.scan_id, S.user, 'ป้ายใหม่แทน (กล่องเดิม) → ' + S.location).then(function () {
        var r = findRecent(old.scan_id); if (r) { r.status = 'deleted'; saveRecent(); }
        done();
      }, function (err) { toast('ลบรายการเดิมไม่ได้: ' + err.message, 3500); });
    });
}

// กันลืมกด "นับเสร็จ": ในโหมดนับสต๊อก ถ้าช่องปัจจุบันมีรายการที่นับในรอบนี้แล้วแต่ยังไม่กดนับเสร็จ → ถามก่อนออกจากช่อง
function cellUnfinished() {
  if (!isStockScan() || !S.location) return 0;
  var loc = S.location, pass = kdCurrentPass(loc), rs = (KD.count && KD.count.round && KD.count.round.start) || '';
  return S.countRecent.filter(function (r) {
    return r.location === loc && (r.status === 'pending' || r.status === 'saved') && (r.round_start || '') === rs && (Number(r.count_pass) || 1) === pass;
  }).length;
}
function leaveCellGuard(proceed) {
  var n = cellUnfinished();
  if (!n) { proceed(); return; }
  var loc = S.location, label = virtName(loc);
  openModal('<h3>⚠ ' + esc(label) + ' นับเสร็จแล้วหรือยัง?</h3>' +
    '<p>ช่องนี้นับ <b>' + esc(kdPassText(kdCurrentPass(loc))) + '</b> ไปแล้ว <b>' + n + '</b> รายการ แต่ยัง<b>ไม่ได้กด "นับเสร็จ"</b> — ถ้าออกตอนนี้ช่องนี้จะยังไม่ถูกบันทึกว่านับเสร็จ</p>' +
    '<div class="actions"><button class="btn primary" id="lvDone">✔ นับช่องนี้เสร็จ</button><button class="btn" id="lvGo">ไปต่อ (ยังไม่เสร็จ)</button><button class="btn" id="lvStay">อยู่ช่องนี้ต่อ</button></div>');
  $('lvStay').onclick = closeModal;
  $('lvGo').onclick = function () { closeModal(); proceed(); };
  $('lvDone').onclick = function () { closeModal(); var b = $('kdBackStock'); if (b) b.click(); else openKdCellModal(loc); };
}
function setLocation(loc) {
  if (locLocked(loc)) { beep(false); toast(lockedLocMsg(loc), 3500); setMsg('err', lockedLocMsg(loc)); return; }
  if (loc !== S.location && cellUnfinished()) { leaveCellGuard(function () { setLocation2(loc); }); return; }
  setLocation2(loc);
}
// ===== พิกัด GPS ตอนบันทึกยอดนับ (ต่อรายการ → รู้ว่าช่อง/กองพาเลทนั้นนับที่ไหน) =====
// ใช้ตำแหน่งจากระบบพื้นที่ใช้งาน (GEO) ถ้ามี ไม่งั้นเปิดติดตามตำแหน่งเอง · ไม่มี GPS / ไม่อนุญาต → เว้นว่าง (บันทึกได้ตามปกติ)
var CGPS = { fix: null, watch: null, err: '' };
function countGpsStart() {
  if (CGPS.watch != null || !navigator.geolocation) return;
  try {
    CGPS.watch = navigator.geolocation.watchPosition(function (p) {
      CGPS.fix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0), t: Date.now() }; CGPS.err = '';
      gpsChipPaint(); gpsBackfill();
    }, function (e) { CGPS.err = e && e.code === 1 ? 'denied' : 'nofix'; gpsChipPaint(); }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 60000 });
  } catch (e) { CGPS.err = 'nofix'; }
}
// รายการที่บันทึกก่อนเครื่องหาตำแหน่งได้ (gpsNeed) → เติมพิกัดเมื่อได้ตำแหน่งภายใน 5 นาที
// ยังไม่ส่ง → ใส่ในรายการแล้วส่งพร้อมกัน · ส่งแล้ว → setCountGps เติมทีหลัง (เซิร์ฟเวอร์เขียนเฉพาะช่องที่ยังว่าง)
function gpsBackfill() {
  var g = countGpsText(); if (!g) return;
  var now = Date.now(), list = [], dirty = false;
  S.countRecent.forEach(function (r) {
    if (r.gpsNeed && !r.gps) {
      delete r.gpsNeed; dirty = true;
      if (now - new Date(r.scanned_at).getTime() > 5 * 60000) return;
      r.gps = g; r.gpsLate = 1;
    }
    if (r.gpsLate && r.status === 'saved' && r.gps) { list.push({ id: r.scan_id, gps: r.gps }); delete r.gpsLate; dirty = true; }
  });
  if (dirty) storeJson('pda_count_recent', S.countRecent);
  if (list.length && apiUrl()) api('setCountGps', list).then(function () { /* เติมแล้ว */ }, function () {
    list.forEach(function (x) { S.countRecent.forEach(function (r) { if (r.scan_id === x.id) r.gpsLate = 1; }); }); // ส่งไม่ผ่าน → ลองใหม่รอบหน้า
  });
}
function gpsChipHtml() { return isStockScan() ? '<div class="gps-chip" id="gpsChip"></div>' : ''; }
function gpsChipPaint() {
  var el = $('gpsChip'); if (!el) return;
  var g = countGpsText(), m = g.match(/,(\d+)$/);
  el.className = 'gps-chip ' + (g ? 'ok' : CGPS.err === 'denied' ? 'bad' : 'wait');
  el.textContent = g ? '📍 GPS พร้อม (±' + (m ? m[1] : '?') + ' ม.) — บันทึกพิกัดกับทุกรายการ'
    : !navigator.geolocation ? '⚠ เครื่องนี้ไม่มี GPS — บันทึกได้แต่ไม่มีพิกัด'
    : CGPS.err === 'denied' ? '⚠ ไม่ได้อนุญาตตำแหน่ง — เปิดที่ ตั้งค่า › Safari/Chrome › ตำแหน่ง แล้วรีเฟรช'
    : '⏳ กำลังหาตำแหน่ง GPS… (ออกไปใกล้ประตู/หน้าต่างจะเร็วขึ้น)';
}
function countGpsText() {
  var g = window.GEO && GEO.fix, c = CGPS.fix, f = g && (!c || g.t >= c.t) ? g : c;
  if (!f || !(f.lat || f.lng) || Date.now() - (f.t || 0) > 3 * 60000) return ''; // เก่ากว่า 3 นาที = ไม่ใช้
  return f.lat.toFixed(6) + ',' + f.lng.toFixed(6) + ',' + Math.round(f.acc || 0);
}
function gpsMapUrl(g) { var m = String(g || '').match(/^(-?[\d.]+),(-?[\d.]+)/); return m ? 'https://www.google.com/maps?q=' + m[1] + ',' + m[2] : ''; }
function gpsShow(g) { return String(g || '').replace(/,±?(\d+)$/, ' (±$1 ม.)'); }
function setLocation2(loc) {
  if (isStockScan()) countGpsStart();
  S.location = loc; store('pda_loc', loc);
  renderLoc(); renderDraft(); renderManualLoc();
}

// ---------- ส่งขึ้นเซิร์ฟเวอร์ ----------
function flush(manual) {
  if (S.syncing) return;
  var pending = S.recent.filter(function (r) { return r.status === 'pending'; });
  if (!pending.length) return;
  if (!apiUrl()) { if (manual) toast('ยังไม่ได้ตั้งค่า API URL (กด ⚙)'); return; }
  var batch = pending.slice(-SYNC_BATCH).reverse(); // เก่าสุดก่อน
  S.syncing = true; renderSync();
  var payload = batch.map(function (r) {
    return { scan_id: r.scan_id, scanned_at: r.scanned_at, location: r.location, qr_raw: r.qr_raw, part_code: r.part_code,
      lot_no: r.lot_no, qty: r.qty, unit: r.unit, pkg_ref: r.pkg_ref, scanned_by: r.scanned_by, device: r.device, note: r.note || '', allow_dup: r.allow_dup ? 1 : '' };
  });
  api('saveScans', payload).then(function (results) {
    S.online = true;
    var dupCount = 0;
    results.forEach(function (res) {
      var r = findRecent(res.scan_id); if (!r) return;
      if (res.result === 'saved' || res.result === 'exists') { r.status = 'saved'; delete r.error; }
      else if (res.result === 'duplicate') { r.status = 'duplicate'; r.existing = res.existing; dupCount++; }
      else { r.status = 'error'; r.error = res.error || 'บันทึกไม่ได้'; dupCount++; }
    });
    if (dupCount) {
      beep(false);
      setMsg('err', '⚠ มี ' + dupCount + ' รายการที่บันทึกไม่ได้ (QR ซ้ำในระบบ) — ดูในรายการด้านล่าง');
    }
    S.syncing = false; saveRecent(); refreshScanParts();
    if (S.recent.some(function (r) { return r.status === 'pending'; })) setTimeout(flush, 200);
    else flushPhotos();
  }, function (err) {
    S.syncing = false;
    if (err.network) S.online = false;
    else setMsg('err', 'ส่งข้อมูลไม่สำเร็จ: ' + esc(err.message));
    if (manual) toast(err.message);
    refreshScanParts();
  });
}

function flushCount(manual) {
  if (S.countSyncing) return;
  var pending = S.countRecent.filter(function (r) { return r.status === 'pending'; });
  if (!pending.length) return;
  if (!apiUrl()) { if (manual) toast('ยังไม่ได้ตั้งค่า API URL (กด ⚙)'); return; }
  var batch = pending.slice(-SYNC_BATCH).reverse();
  S.countSyncing = true; renderSync();
  var roundStart = (KD.count && KD.count.round && KD.count.round.start) || '';
  var roundName = (KD.count && KD.count.round && KD.count.round.name) || '';
  var payload = batch.map(function (r) {
    if (r.gps) delete r.gpsLate; // ส่งพิกัดไปพร้อมรายการแล้ว
    return { scan_id: r.scan_id, round_start: r.round_start != null ? r.round_start : roundStart,
      round_name: r.round_name != null ? r.round_name : roundName, count_pass: r.count_pass || 1,
      scanned_at: r.scanned_at, location: r.location, qr_raw: r.qr_raw, part_code: r.part_code,
      lot_no: r.lot_no, qty: r.qty, unit: r.unit, pkg_ref: r.pkg_ref, scanned_by: r.scanned_by, device: r.device, note: r.note || '', allow_dup: r.allow_dup ? 1 : '', gps: r.gps || '' };
  });
  api('saveCountScans', payload, roundStart, roundName).then(function (results) {
    S.online = true;
    var dupCount = 0, movedPass = [];
    results.forEach(function (res) {
      var r = S.countRecent.filter(function (x) { return x.scan_id === res.scan_id; })[0]; if (!r) return;
      if (res.result === 'saved' || res.result === 'exists') {
        r.status = 'saved'; r.savedAt = Date.now(); delete r.error;
        if (res.pass && res.pass_from) { r.count_pass = res.pass; movedPass.push(r.location + ' → ครั้งที่ ' + res.pass); }
      }
      else if (res.result === 'duplicate') { r.status = 'duplicate'; r.existing = res.existing; dupCount++; }
      else { r.status = 'error'; r.error = res.error || 'บันทึกไม่ได้'; dupCount++; }
    });
    if (dupCount) {
      beep(false);
      setMsg('err', '⚠ มี ' + dupCount + ' รายการที่บันทึกไม่ได้ (QR ซ้ำในรอบนับนี้) — ดูในรายการด้านล่าง');
    }
    if (movedPass.length) {
      var mp = movedPass.filter(function (x, i) { return movedPass.indexOf(x) === i; });
      toast('ℹ ครั้งก่อนของช่องนี้ปิดไปแล้ว — บันทึกเป็นครั้งถัดไปให้อัตโนมัติ (' + mp.slice(0, 3).join(', ') + ')', 5000);
      stkSync(true);
    }
    S.countSyncing = false; saveCountRecent(); kdCompute.key = null; refreshScanParts(); gpsBackfill();
    if (S.countRecent.some(function (r) { return r.status === 'pending'; })) setTimeout(flushCount, 200);
    else loadCountScans(true);
  }, function (err) {
    S.countSyncing = false;
    if (err.network) S.online = false;
    else if (err.busy) setTimeout(flushCount, 8000); // เซิร์ฟเวอร์ยุ่ง → ส่งใหม่เองเงียบ ๆ (ยังอยู่ในคิวรอส่ง ไม่หาย)
    else setMsg('err', 'ส่งข้อมูลนับสต๊อกไม่สำเร็จ: ' + esc(err.message));
    if (manual) toast(err.message);
    refreshScanParts();
  });
}

function findRecent(id) { return activeRecent().concat(isStockScan() ? [] : S.countRecent, S.saleRecent).filter(function (r) { return r.scan_id === id; })[0]; }

// ---------- แก้ยอด ----------
// ก่อนบันทึก (draft / รอส่ง) แก้ในเครื่องได้เลย · หลังบันทึก ส่งไปเซิร์ฟเวอร์พร้อมเหตุผล (เก็บยอดเดิมไว้ตรวจสอบ)
var QTY_REASONS = ['นับจริงไม่ตรงป้าย', 'ป้ายพิมพ์ยอดผิด', 'เบิก/แบ่งออกไปบางส่วน', 'อื่นๆ'];

function qtyChip(r, editable, attr) {
  var label = r.qty !== '' && r.qty != null ? esc(fmtQty(r.qty, kdU(r))) : (editable ? '+ ใส่ยอด' : '');
  var edited = r.edited_by && r.qty_original !== '' && r.qty_original != null
    ? '<span class="muted small">(เดิม ' + esc(fmtQty(r.qty_original, kdU(r))) + ')</span>' : '';
  if (!label) return edited;
  return (editable ? '<button class="qty-btn small" ' + attr + '="' + esc(r.scan_id) + '">' + label + ' ✏️</button>' : '<span>' + label + '</span>') + edited;
}

function parseQtyInput(v) {
  var s = String(v || '').replace(/,/g, '').trim();
  if (s === '' || isNaN(Number(s)) || Number(s) < 0) return null;
  return Number(s);
}

// opts: { rec, needReason, onSave(qty, note) → Promise|void }
function openQtyModal(opts) {
  var rec = opts.rec;
  var cur = rec.qty !== '' && rec.qty != null ? String(rec.qty) : '';
  openModal('<h3>แก้ยอด</h3>' +
    '<div class="card-lite"><b>' + esc(rec.part_code || rec.qr_raw) + '</b>' +
      (rec.lot_no ? '<br>Lot ' + esc(rec.lot_no) + lotKdTag(rec) : '') +
      (rec.location ? '<br>Location <b>' + esc(rec.location) + '</b>' : '') +
      (cur !== '' ? '<br><span class="muted">ยอดปัจจุบัน ' + esc(fmtQty(rec.qty, kdU(rec))) + '</span>' : '') + '</div>' +
    '<label>ยอดใหม่' + (kdU(rec) ? ' (' + esc(kdU(rec)) + ')' : '') + '</label>' +
    '<div class="qty-edit"><button class="btn" id="qMinus">−</button>' +
      '<input id="qIn" class="field big" inputmode="decimal" autocomplete="off" value="' + esc(cur) + '">' +
      '<button class="btn" id="qPlus">+</button></div>' +
    (opts.calc ? '<div class="qcalc"><div class="small muted">🧮 คำนวณยอดจากกล่อง (กล่อง × ' + esc(kdU(rec) || 'ชิ้น') + '/กล่อง + เศษ)</div><div class="qcalc-row">' +
      '<input id="qcBox" type="number" inputmode="numeric" min="0" placeholder="กล่อง"><span>×</span>' +
      '<input id="qcPer" type="number" inputmode="decimal" min="0" placeholder="' + esc(kdU(rec) || 'ชิ้น') + '/กล่อง"><span>+</span>' +
      '<input id="qcRem" type="number" inputmode="decimal" min="0" placeholder="เศษ"></div></div>' : '') +
    (opts.needReason
      ? '<label>เหตุผล</label><div class="reasons">' +
        QTY_REASONS.map(function (x, i) { return '<label class="radio"><input type="radio" name="qreason" value="' + esc(x) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x) + '</label>'; }).join('') +
        '</div><input id="qOther" class="field hidden" placeholder="ระบุเหตุผล">' +
        '<p class="muted small">ระบบเก็บยอดเดิม ผู้แก้ไข และเวลาไว้ในชีตเพื่อตรวจสอบย้อนหลัง</p>'
      : '') +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">บันทึกยอด</button></div>');
  var inp = $('qIn');
  if (opts.prefill != null) { inp.value = String(opts.prefill); }
  setTimeout(function () { inp.focus(); inp.select(); }, 50);
  function step(d) { formula = ''; manual = true; var n = parseQtyInput(inp.value) || 0; inp.value = String(Math.max(0, Math.round((n + d) * 1000) / 1000)); }
  var confirmSig = ''; // ยอด+เหตุผลที่ผู้ใช้เห็นหน้ายืนยันแล้ว
  var formula = '', manual = false; // manual = ผู้ใช้พิมพ์ยอดเองหลังคำนวณ → ยึดยอดที่พิมพ์
  function recalc() {
    manual = false; // ใช้ช่องคำนวณทีหลังการพิมพ์แก้ → ช่องใหญ่ตามช่องคำนวณ (ทำล่าสุดชนะ)
    var bx = Number($('qcBox').value), pr = Number($('qcPer').value), rm = Number($('qcRem').value);
    if (!bx && !pr && !rm) { formula = ''; return; }
    inp.value = String(Math.round(((bx || 0) * (pr || 0) + (rm || 0)) * 1000) / 1000);
    formula = (bx && pr ? bx + '×' + pr : '') + (rm ? (bx && pr ? '+' : '') + rm : '');
  }
  if (opts.calc) ['qcBox', 'qcPer', 'qcRem'].forEach(function (id) { $(id).oninput = recalc; });
  inp.addEventListener('input', function () { formula = ''; manual = inp.value.trim() !== ''; });
  if (opts.prefill != null) { manual = true; formula = 'กล้องนับลาเบล ' + opts.prefill; }
  $('qMinus').onclick = function () { step(-1); };
  $('qPlus').onclick = function () { step(1); };
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('mOk').click(); } });
  Array.prototype.forEach.call(document.querySelectorAll('input[name=qreason]'), function (x) {
    x.onchange = function () { $('qOther').classList.toggle('hidden', x.value !== 'อื่นๆ' || !x.checked); };
  });
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    if (opts.calc && !manual) recalc(); // ช่องคำนวณมีค่า → ใช้ยอดจากช่องคำนวณเสมอ ไม่ให้ยอดกับช่องคำนวณไม่ตรงกัน
    var q = parseQtyInput(inp.value);
    if (q === null) { toast('กรุณาใส่ยอดเป็นตัวเลข'); inp.focus(); return; }
    var note = '';
    if (opts.needReason) {
      note = document.querySelector('input[name=qreason]:checked').value;
      if (note === 'อื่นๆ') { note = $('qOther').value.trim(); if (!note) { toast('กรุณาระบุเหตุผล'); return; } }
    }
    if (cur !== '' && q === Number(cur)) { closeModal(); return; }
    var btn = $('mOk');
    // ยืนยันยอดก่อนบันทึกจริง (กดครั้งแรก = ขอยืนยัน, กดอีกครั้ง = บันทึก)
    var sig = q + '|' + note;
    if (confirmSig !== sig) {
      confirmSig = sig;
      var cb = $('qConfirm');
      if (!cb) { cb = document.createElement('div'); cb.id = 'qConfirm'; cb.className = 'msg warn'; var ac = $('mOk').parentNode; ac.parentNode.insertBefore(cb, ac); }
      var unit = unitFor(q, kdU(rec));
      cb.innerHTML = '⚠ ยืนยันยอด <b>' + esc(fmtQty(q, unit)) + '</b>' + (cur !== '' ? ' <span class="muted">(เดิม ' + esc(fmtQty(rec.qty, kdU(rec))) + ')</span>' : '') + ' ใช่หรือไม่?' + (formula ? '<br><span class="small">คำนวณ ' + esc(formula) + '</span>' : '');
      btn.textContent = '✔ ยืนยัน บันทึกยอด';
      return;
    }
    var p = opts.onSave(q, note, formula);
    if (!p || !p.then) { closeModal(); return; }
    btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    p.then(function () { closeModal(); toast('แก้ยอดแล้ว'); },
      function (err) { btn.disabled = false; btn.textContent = 'บันทึกยอด'; toast(err.message, 3500); });
  };
}

// ===== นับลาเบลม้วนด้วยกล้อง: ตั้งกล้องจ่อลาเบลที่วิ่งผ่าน (ม้วนต้นทาง → แกนปลายทาง) แล้วนับแผ่นที่ผ่านหน้ากล้อง =====
function openLabelCounter(onUse, prevQty, host) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเปิดผ่าน https)', 3500); return; }
  var horiz = store('pda_lc_dir') === 'h';                  // true = ลาเบลเคลื่อนที่แนวนอนในภาพ
  var lc = new LabelCounter({ sens: Number(store('pda_lc_sens2') || 0.7), perRow: Number(store('pda_lc_per') || 1), auto: store('pda_lc_auto') !== '0', shape: store('pda_lc_shape') !== '0', inv: store('pda_lc_inv') !== '0' }), prevProf = null;
  var running = false, stream = null, alive = true, lastCount = 0, manual = 0;
  var lcHtml = ('<h3>🎞 นับลาเบลด้วยกล้อง</h3>' +
    '<div class="cam-wrap" id="lcWrap"><video id="lcV" playsinline muted autoplay></video><div class="lc-band" id="lcBand"></div><canvas id="lcOv" class="lc-ov"></canvas></div>' +
    '<div class="lc-count"><b id="lcN">0</b> <span class="muted">แผ่น</span><div class="small" id="lcDirTxt">— รอการเคลื่อนที่</div><div class="small muted" id="lcUD"></div></div>' +
    '<canvas id="lcSig" width="320" height="50" class="lc-sig"></canvas>' +
    '<div class="actions wrap"><button class="btn primary" id="lcGo">▶ เริ่มนับ</button><button class="btn" id="lcMinus">−1</button><button class="btn" id="lcPlus">+1</button><button class="btn" id="lcReset">รีเซ็ต</button></div>' +
    '<div class="lc-row"><label><input type="checkbox" id="lcAuto"' + (lc.auto ? ' checked' : '') + '> แยกคอลัมน์อัตโนมัติ (ดวงที่หลุดไม่ถูกนับ)</label><div class="small muted" id="lcCols"></div>' +
    '<label><input type="checkbox" id="lcShape"' + (lc.shape ? ' checked' : '') + '> ตรวจรูปร่าง (ตัดตัวหนังสือ/บาร์โค้ดที่ทำให้นับเกิน — ถ้านับขาดให้ปิด)</label></div>' +
    '<div class="lc-row" id="lcPerRow"><label>ดวงต่อแถว (เรียงขวางหน้ากว้าง · ใช้เมื่อปิดอัตโนมัติ) <span class="lc-per"><button type="button" class="btn small" id="lcPerM">−</button><input type="number" id="lcPer" min="1" max="30" inputmode="numeric" value="' + lc.perRow + '"><button type="button" class="btn small" id="lcPerP">+</button></span></label></div>' +
    '<div class="lc-row"><label>ความไว <input type="range" id="lcSens" min="0.2" max="3" step="0.1" value="' + lc.sens + '"></label>' +
      '<button class="btn small" id="lcDir">' + (horiz ? '↔ ลาเบลวิ่งแนวนอน' : '↕ ลาเบลวิ่งแนวตั้ง') + '</button>' +
      '<button class="btn small" id="lcFlip">↺ สลับทิศหมุน</button></div>' +
    '<p class="muted small" id="lcHint">จ่อกล้องให้ <b>เส้นแถบสีเหลือง</b> พาดขวางลาเบลที่วิ่งผ่าน · ยึดมือถือให้นิ่ง (ใช้ขาตั้ง) · เปิดไฟให้สว่าง · หมุนม้วนช้าๆ สม่ำเสมอ · ม้วนที่เรียงหลายดวงต่อแถว (เช่น 4 ดวง): กล้องนับ <b>แถว</b> ที่ผ่านเส้นเหลือง แล้วคูณด้วย <b>ดวงต่อแถว</b> — แถวท้ายที่ขาดดวงให้กด −1 ชดเชย · เส้นประส้มบนกราฟ = เกณฑ์ที่สัญญาณต้องข้าม (ลงต่ำกว่าเส้นล่างแล้วขึ้นข้ามเส้นบน = 1 แผ่น) · ถ้านับขาด เพิ่มความไว / นับเกินให้ลดความไว · ทิศแรกที่หมุน = ไปข้างหน้า (นับเพิ่ม) · ถ้าหมุนกลับ ตัวเลขจะนับถอยหลังเอง (ถ้าทิศผิดกด ↺ สลับทิศหมุน)</p>' +
    (prevQty ? '<p class="muted small">ยอดเดิมในรายการ: ' + esc(String(prevQty)) + '</p>' : '') +
    (host ? '' : '<div class="actions"><button class="btn" id="lcCancel">ยกเลิก</button><button class="btn primary" id="lcUse">ใช้ยอดนี้</button></div>')); if (host) host.innerHTML = lcHtml; else openModal(lcHtml, true);
  var video = $('lcV'), cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
  function total() { return lc.count + manual; }
  function paint() {
    $('lcN').textContent = total();
    var ud = $('lcUD'); if (ud) ud.textContent = 'เพิ่ม ▲ ' + lc.up + ' · ถอย ▼ ' + lc.down + (!lc.auto && lc.perRow > 1 ? ' · ' + lc.perRow + ' ดวง/แถว' : '') + (manual ? ' · แก้มือ ' + (manual > 0 ? '+' : '') + manual : '') + (lc.shape ? ' · ตัดทิ้ง ' + (lc.rej + (lc.subs ? lc.subs.reduce(function (n, x) { return n + x.rej; }, 0) : 0)) : '') + (' · ช่อง' + FN[feat] + (lc.amp ? ' · ความต่างภาพ ' + Math.round(lc.amp) + (lc.amp < lc.minAmp() ? ' (ต่ำไป — เพิ่มความไว/ปรับแสง)' : '') : ''));
    var cc = $('lcCols'); if (cc) cc.textContent = !lc.auto ? '' : lc.subs ? '✓ พบ ' + lc.subs.length + ' คอลัมน์ — นับแยกแต่ละคอลัมน์' : lc.groups ? '✓ พบ 1 คอลัมน์' : 'กำลังตรวจคอลัมน์… (หมุนม้วนต่อเนื่องสักครู่)';
    var pr = $('lcPerRow'); if (pr) pr.style.opacity = lc.auto ? 0.45 : 1;
    overlay();
    var sg = $('lcSig'), g = sg && sg.getContext('2d'); if (!g) return;
    g.clearRect(0, 0, 320, 50);
    var a = lc.series, n = a.length, mx = Math.max(8, (lc.amp || 0) * 0.8), i;
    if (lc.amp >= lc.minAmp()) {       // เส้นประ = เกณฑ์ที่ต้องข้าม (ต่ำกว่าเส้นล่าง แล้วขึ้นข้ามเส้นบน = 1 แผ่น)
      g.strokeStyle = '#e67e22'; g.setLineDash([4, 3]);
      [lc.h, -lc.h].forEach(function (y) { var py = 25 - y / mx * 22; g.beginPath(); g.moveTo(0, py); g.lineTo(320, py); g.stroke(); });
      g.setLineDash([]);
    }
    g.strokeStyle = '#2563eb'; g.beginPath();
    for (i = 0; i < n; i++) { var x = i * 320 / 240, y = 25 - Math.max(-mx, Math.min(mx, a[i])) / mx * 22; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  // วาดทับภาพกล้อง: กรอบคอลัมน์ที่ตรวจพบ (เขียวเมื่อนับได้ · แดงเมื่อตัดทิ้งเพราะรูปร่างไม่ใช่ขอบลาเบล) + จำนวนต่อคอลัมน์
  function overlay() {
    var cvs = $('lcOv'); if (!cvs) return;
    var w = cvs.clientWidth, h = cvs.clientHeight; if (!w || !h) return;
    if (cvs.width !== w) cvs.width = w; if (cvs.height !== h) cvs.height = h;
    var g = cvs.getContext('2d'); g.clearRect(0, 0, w, h);
    if (!lc.auto || !lc.groups || !lc.cross) return;
    var m = lc.cross.length, vw = video.videoWidth || 1, vh = video.videoHeight || 1;
    var sc0 = Math.max(w / vw, h / vh), dw = vw * sc0, dh = vh * sc0, ox = (w - dw) / 2, oy = (h - dh) / 2;   // object-fit: cover
    function px(f) { return ox + f * dw; } function py(f) { return oy + f * dh; }
    g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.lineWidth = 2;
    lc.groups.forEach(function (gr, i) {
      var sc = lc.subs ? lc.subs[i] : lc, ok = sc.n - sc.lastOk < 8, bad = sc.n - sc.lastRej < 8, a = gr[0] / m, b = gr[1] / m;
      var rx = horiz ? px(0.46) : px(a), ry = horiz ? py(a) : py(0.46), rw = horiz ? dw * 0.08 : dw * (b - a), rh = horiz ? dh * (b - a) : dh * 0.08;
      g.strokeStyle = bad ? '#ff3b30' : ok ? '#34c759' : 'rgba(255,255,255,.85)'; g.fillStyle = bad ? 'rgba(255,59,48,.35)' : ok ? 'rgba(52,199,89,.4)' : 'rgba(255,255,255,.1)';
      g.fillRect(rx, ry, rw, rh); g.strokeRect(rx, ry, rw, rh);
      g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 4;
      g.fillText(String(sc.count), rx + rw / 2, horiz ? ry + rh / 2 + 5 : ry - 6); g.shadowBlur = 0;
    });
  }
  function band() { var b = $('lcBand'); if (b) b.className = 'lc-band' + (horiz ? ' h' : ''); }
  band();
  function stop() { alive = false; running = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); }
  if (host) { window.lcStopInline = stop; window.lcApi = { total: total, reset: function () { lc.reset(); manual = 0; paint(); } }; }
  // ดึงค่าความสว่างเฉลี่ยของแถบแคบกลางภาพ (ขวางทิศที่ลาเบลวิ่ง) + โปรไฟล์ความสว่างตามแนวเคลื่อนที่ (ใช้หาทิศ)
  // ช่องสัญญาณที่ใช้วัด: 0 = ความสว่าง, 1 = แดง, 2 = เขียว, 3 = น้ำเงิน — เลือกช่องที่ภาพตัดกันมากที่สุดเอง
  // (เช่น ลาเบลเหลืองบนพื้นเทา สว่างพอ ๆ กัน แต่ช่องน้ำเงินต่างกันมาก)
  var FN = ['สว่าง', 'แดง', 'เขียว', 'น้ำเงิน'], feat = 0, fc = [0, 0, 0, 0], fcN = 0;
  function sample() {
    var vw = video.videoWidth, vh = video.videoHeight; if (!vw || !vh) return null;
    var W = 160, H = Math.round(160 * vh / vw); if (cv.width !== W) { cv.width = W; cv.height = H; }
    ctx.drawImage(video, 0, 0, W, H);
    var d = ctx.getImageData(0, 0, W, H).data, n = horiz ? W : H, m = horiz ? H : W, x, f, i, j, q;
    var lo = Math.round(m * 0.25), hi = Math.round(m * 0.75), bw = Math.max(1, Math.round(n * 0.03)), c0 = Math.round(n / 2 - bw / 2), c1 = c0 + bw;
    function val(k, ff) { return ff === 0 ? 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2] : d[k + ff - 1]; }
    var profs = [], res = [];
    for (f = 0; f < 4; f++) {
      var prof = new Array(n);
      for (i = 0; i < n; i++) {
        var sum = 0;
        for (j = lo; j < hi; j++) sum += val(((horiz ? j : i) * W + (horiz ? i : j)) * 4, f);
        prof[i] = sum / (hi - lo);
      }
      profs.push(prof);
      var srt = prof.slice().sort(function (a1, b1) { return a1 - b1; });
      fc[f] += ((srt[Math.floor(0.95 * (n - 1))] - srt[Math.floor(0.05 * (n - 1))]) - fc[f]) * (fcN ? 0.08 : 1);
    }
    fcN++;
    var best = 0; for (f = 1; f < 4; f++) if (fc[f] > fc[best]) best = f;
    if (best !== feat && fc[best] > fc[feat] * 1.4 + 6 && fcN > 20) { feat = best; lc.retarget(); prevProf = null; }
    var prof0 = profs[feat], bs = 0;
    for (x = c0; x < c1; x++) bs += prof0[x];
    var cross = new Array(m);
    for (q = 0; q < m; q++) {
      var cs = 0;
      for (x = c0; x < c1; x++) cs += val(((horiz ? q : x) * W + (horiz ? x : q)) * 4, feat);
      cross[q] = cs / bw;
    }
    return { v: bs / bw, prof: prof0, cross: cross };
  }
  function tick() {
    if (!alive) return;
    if (running) {
      var sm = sample();
      if (sm) {
        lc.motion(LabelCounter.estimateShift(prevProf, sm.prof, 8)); prevProf = sm.prof;
        lc.setCross(sm.cross);
        if (lc.push(sm.v, performance.now() / 1000) && navigator.vibrate && total() % 10 === 0) try { navigator.vibrate(15); } catch (e) { /* ไม่รองรับ */ }
        var dt = $('lcDirTxt'); if (dt) dt.textContent = !lc.fwd ? '— รอการเคลื่อนที่' : !lc.moving ? '⏸ หยุดนิ่ง' : lc.dir > 0 ? '▶ ไปข้างหน้า (นับเพิ่ม)' : '◀ หมุนกลับ (นับถอยหลัง)';
      }
      paint();
    }
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
  }
  // ลองเงื่อนไขกล้องจากละเอียด/เร็วไปหยาบ (เฟรมเรตสูง = จับลาเบลที่วิ่งเร็วได้ดีกว่า)
  var tries = [{ facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } }, { facingMode: { ideal: 'environment' } }, true];
  (function open(i) {
    navigator.mediaDevices.getUserMedia({ video: tries[i], audio: false }).then(function (st) {
      if (!alive) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = st; video.srcObject = st; video.play().catch(function () {}); tick();
      try { var fr = st.getVideoTracks()[0].getSettings().frameRate; if (fr && fr < 24 && $('lcHint')) $('lcHint').insertAdjacentHTML('afterbegin', '<b style="color:#c62f2f">⚠ กล้องนี้ได้เพียง ' + Math.round(fr) + ' เฟรม/วินาที — หมุนม้วนให้ช้าลง</b><br>'); } catch (e) { /* ไม่มีข้อมูล */ }
    }, function (err) { if (i + 1 < tries.length) open(i + 1); else toast('เปิดกล้องไม่ได้: ' + (err && err.message || err), 3500); });
  })(0);
  $('lcGo').onclick = function () { running = !running; this.textContent = running ? '⏸ หยุดชั่วคราว' : '▶ เริ่มนับ'; if (running) { lc.base = null; lc.state = 0; prevProf = null; lc.fwd = 0; lc.m = 0; } };
  $('lcMinus').onclick = function () { manual--; paint(); };
  $('lcPlus').onclick = function () { manual++; paint(); };
  $('lcReset').onclick = function () { lc.reset(); manual = 0; lastCount = 0; paint(); };
  function setPer(n) { n = Math.max(1, Math.min(30, Math.round(Number(n) || 1))); lc.perRow = n; $('lcPer').value = n; store('pda_lc_per', String(n)); paint(); }
  $('lcAuto').onchange = function () { lc.auto = this.checked; store('pda_lc_auto', this.checked ? '1' : '0'); lc.groups = null; lc.subs = null; lc.cand = ''; lc.candN = 0; paint(); };
  $('lcShape').onchange = function () { lc.shape = this.checked; store('pda_lc_shape', this.checked ? '1' : '0'); paint(); };
  $('lcPer').onchange = function () { setPer(this.value); };
  $('lcPerM').onclick = function () { setPer(lc.perRow - 1); };
  $('lcPerP').onclick = function () { setPer(lc.perRow + 1); };
  $('lcSens').oninput = function () { lc.sens = Number(this.value); store('pda_lc_sens2', String(lc.sens)); };
  $('lcDir').onclick = function () { horiz = !horiz; store('pda_lc_dir', horiz ? 'h' : 'v'); this.textContent = horiz ? '↔ ลาเบลวิ่งแนวนอน' : '↕ ลาเบลวิ่งแนวตั้ง'; band(); lc.reset(); lc.fwd = 0; prevProf = null; manual = 0; paint(); };
  $('lcFlip').onclick = function () { lc.inv = !lc.inv; store('pda_lc_inv', lc.inv ? '1' : '0'); lc.flipDir(); toast(lc.fwd ? 'สลับทิศไปข้างหน้าแล้ว' : 'ยังไม่รู้ทิศ — หมุนม้วนก่อน', 1800); };
  if ($('lcCancel')) $('lcCancel').onclick = function () { stop(); closeModal(); onUse(null); };
  if ($('lcUse')) $('lcUse').onclick = function () { var n = total(); stop(); closeModal(); if (!n) { toast('ยังไม่มียอดที่นับ', 2000); onUse(null); return; } onUse(n); };
}
// ===== เมนู "นับลาเบล" (แยกทดสอบ — ยังไม่รวมกับหน้านับสต๊อก) =====
var LC_LOG_KEY = 'pda_lc_log';
function lcLog() { try { return JSON.parse(localStorage.getItem(LC_LOG_KEY) || '[]'); } catch (e) { return []; } }
function lcLogSave(a) { try { localStorage.setItem(LC_LOG_KEY, JSON.stringify(a.slice(0, 50))); } catch (e) { /* เต็ม */ } }
function renderLabel() {
  $('main').innerHTML = '<section class="lc-page"><div id="lcHost"></div>' +
    '<div class="card-lite"><b>💾 เก็บผลนับ (เทียบกับของจริง)</b>' +
      '<div class="lc-save"><input id="lcName" class="field" placeholder="ชื่อม้วน / พาร์ท (ไม่บังคับ)">' +
      '<input id="lcReal" class="field" type="number" inputmode="numeric" placeholder="จำนวนจริง (ถ้ารู้)">' +
      '<button class="btn primary" id="lcSave">เก็บผลนับ</button></div>' +
      '<p class="muted small">เก็บในเครื่องนี้ไว้ดูความแม่นยำ (ยังไม่ส่งขึ้นเซิร์ฟเวอร์) · ใส่จำนวนจริงเพื่อดูว่าคลาดกี่ %</p></div>' +
    '<div id="lcLogBox"></div></section>';
  openLabelCounter(function () {}, '', $('lcHost'));
  function paintLog() {
    var a = lcLog();
    $('lcLogBox').innerHTML = a.length ? '<div class="card-lite"><b>ผลที่เก็บไว้ (' + a.length + ')</b><div class="kd-scroll"><table class="kd-table"><thead><tr><th>เวลา</th><th>ชื่อ</th><th class="num">นับได้</th><th class="num">จริง</th><th class="num">คลาด</th><th></th></tr></thead><tbody>' +
      a.map(function (r, i) {
        var d = r.real ? r.n - r.real : null;
        return '<tr><td class="small">' + esc(r.at) + '</td><td>' + esc(r.name || '-') + '</td><td class="num"><b>' + r.n + '</b></td><td class="num">' + (r.real || '-') + '</td>' +
          '<td class="num">' + (d == null ? '-' : (d > 0 ? '+' : '') + d + ' (' + (Math.round(d / r.real * 1000) / 10) + '%)') + '</td><td><button class="btn small" data-lcdel="' + i + '">✕</button></td></tr>';
      }).join('') + '</tbody></table></div></div>' : '';
    Array.prototype.forEach.call(document.querySelectorAll('[data-lcdel]'), function (b) {
      b.onclick = function () { var x = lcLog(); x.splice(Number(b.getAttribute('data-lcdel')), 1); lcLogSave(x); paintLog(); };
    });
  }
  $('lcSave').onclick = function () {
    var n = window.lcApi ? window.lcApi.total() : 0;
    if (n <= 0) { toast('ยังไม่มียอดที่นับ', 2000); return; }
    var d = new Date(), z = function (v) { return ('0' + v).slice(-2); };
    var a = lcLog(); a.unshift({ at: z(d.getDate()) + '/' + z(d.getMonth() + 1) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()), name: $('lcName').value.trim(), n: n, real: Number($('lcReal').value) || 0 });
    lcLogSave(a); $('lcReal').value = ''; window.lcApi.reset(); paintLog(); toast('เก็บผลนับ ' + n + ' แล้ว', 1800);
  };
  paintLog();
}
// หน่วยต่อรหัสสินค้า: อิงตาม BOM (js/bom-unit.js) → ไม่มีใน BOM ใช้หน่วยสต๊อก Kingdee · ป้าย QR ส่วนใหญ่ไม่มีหน่วย (เคยเดาว่าเลขเต็ม = EA)
var BOM_UNIT_M = null;
function bomUnit(part) {
  if (!BOM_UNIT_M) { BOM_UNIT_M = {}; Object.keys(window.BOM_UNIT || {}).forEach(function (u) { window.BOM_UNIT[u].split(' ').forEach(function (c) { BOM_UNIT_M[c] = u; }); }); }
  return BOM_UNIT_M[String(part || '').trim().toUpperCase()] || '';
}
// หน่วยเดียวกันไหม (ไม่สนตัวพิมพ์ · EA / Each / Item(s) / PCS = นับเป็นชิ้นเหมือนกัน)
function unitSame(a, b) { function n(u) { u = String(u || '').trim().toUpperCase(); return /^(EA|EACH|ITEM\(S\)|PCS)$/.test(u) ? 'EA' : u; } return n(a) === n(b); }
var KD_UNIT = { sig: '', m: {} };
function kdUnitOf(part) {
  var bu = bomUnit(part); if (bu) return bu;
  if (typeof KD === 'undefined' || !part) return '';
  var sig = (KD.rows || []).length + '|' + (KD.pub || []).length + '|' + (KD.pubX || []).length + '|' + (KD.other || []).length + '|' + (KD.snapshotAt || '');
  if (KD_UNIT.sig !== sig) {
    var m = {};
    (KD.rows || []).concat(KD.pub || [], KD.pubX || []).forEach(function (r) { if (r[4] && !m[r[1]]) m[r[1]] = String(r[4]); });
    (KD.other || []).forEach(function (r) { if (r[5] && !m[r[1]]) m[r[1]] = String(r[5]); });
    KD_UNIT = { sig: sig, m: m };
  }
  return KD_UNIT.m[String(part).trim()] || '';
}
function kdU(o) { return (o && kdUnitOf(o.part_code || o.part)) || (o && o.unit) || ''; }
function unitFor(q, u) { return u || (Math.floor(q) === q ? 'EA' : 'KG'); }

function editDraftQty() {
  var d = S.draft; if (!d) return;
  openQtyModal({ rec: d, calc: isStockScan(), onSave: function (q, note, f) {
    d.qty = q; d.unit = unitFor(q, d.unit); d.calcNote = f ? 'นับ ' + f : ''; setDraft(d);
    setMsg('warn', 'แก้ยอดเป็น <b>' + esc(fmtQty(q, d.unit)) + '</b> แล้ว — กด <b>บันทึก</b> เพื่อยืนยัน');
  } });
}

function applyServerQty(rec) {
  var r = findRecent(rec.scan_id);
  if (r) { r.qty = rec.qty; r.unit = rec.unit; r.qty_original = rec.qty_original; r.edited_by = rec.edited_by; r.edited_at = rec.edited_at; saveActiveRecent(); }
  var rows = S.hist.data && S.hist.data.rows;
  if (rows) rows.forEach(function (x) { if (x.scan_id === rec.scan_id) Object.assign(x, rec, { photos: x.photos }); });
}

// ===== 🔁 เติม Lot ให้รายการที่บันทึกแบบไม่มี Lot (เจอ QR ทีหลัง) =====
// t = รายการจาก stockAllRawItems() · p = ข้อมูลจาก QR (qr_raw, part_code, lot_no, qty, unit, pkg_ref)
function lotFillCands(d) {
  if (!d || !isStockScan() || d.lfSkip || !String(d.lot_no || '').trim() || !d.part_code || !S.location) return [];
  var pass = kdCurrentPass(S.location), pc = String(d.part_code).toUpperCase();
  return stockAllRawItems().filter(function (it) {
    return it.loc === S.location && it.pass === pass && it.id && !String(it.lot || '').trim() && String(it.part || '').toUpperCase() === pc && !isTestUser(it.by);
  }).slice(0, 5);
}
function lotFillBoxHtml(d, list) {
  return '<div class="dup-box lf-box">🔁 <b>พบ ' + esc(d.part_code) + ' ที่บันทึกไว้แบบไม่มี Lot</b> ในช่องนี้ — QR นี้ (Lot ' + esc(d.lot_no) + ') คือกล่องเดียวกันหรือไม่?' +
    '<div class="lf-list">' + list.map(function (t) {
      return '<div class="lf-it"><span>' + (t.qty !== '' && t.qty != null ? esc(fmtQty(t.qty, t.unit)) : 'ไม่มียอด') + ' <span class="muted small">· ' + esc(t.by || '-') + ' · ' + esc(String(t.at || '').slice(5, 16)) + (t.pending ? ' · รอส่ง' : '') + '</span></span>' +
        '<button type="button" class="btn small primary" data-lf="' + esc(t.id) + '">🔁 เติม Lot ให้รายการนี้</button></div>';
    }).join('') + '</div></div>' +
    '<div class="actions"><button class="btn" id="dLfSkip">➕ คนละกล่อง — บันทึกเพิ่ม</button><button class="btn" id="dCancel4">ยกเลิก</button></div>';
}
// ครั้งนั้นปิดแล้ว (มีครั้งถัดไป) หรือแอดมินยึดยอดช่องนี้แล้ว → ต้องเป็นแอดมิน
function lotFillLocked(t) { var ad = ((KD.count && KD.count.adopt) || {})[t.loc]; return !!(ad && ad[0]) || (t.pass || 1) < kdCurrentPass(t.loc); }
function lotFillConfirm(t, p, done) {
  if (!S.user) { openUserModal(); return; }
  if (lotFillLocked(t) && !adminOn()) { adminAsk(function () { setTimeout(function () { lotFillConfirm(t, p, done); }, 50); }); return; }
  if (String(p.part_code || '').toUpperCase() !== String(t.part || '').toUpperCase()) { beep(false); toast('รหัสใน QR (' + (p.part_code || '-') + ') ไม่ตรงกับรายการ (' + t.part + ')', 3500); return; }
  if (!String(p.lot_no || '').trim()) { beep(false); toast('QR นี้ไม่มีเลข Lot', 3000); return; }
  var dupQ = stockAllRawItems().filter(function (x) { return x.id !== t.id && x.qr === p.qr_raw && x.pass === t.pass; })[0];
  if (dupQ) { beep(false); toast('QR นี้บันทึกแล้วที่ ' + virtName(dupQ.loc) + ' (' + (dupQ.by || '-') + ')', 3500); return; }
  var qOld = t.qty, qNew = p.qty, diff = qNew !== '' && qNew != null && qOld !== '' && qOld != null && !kdQtyEq(Number(qOld), Number(qNew));
  openModal('<h3>🔁 เติม Lot ให้รายการเดิม</h3>' +
    '<div class="msg"><b>' + esc(t.part) + '</b> @ <span class="loc-pill">' + esc(virtName(t.loc)) + '</span> · ครั้งที่ ' + (t.pass || 1) + '<br>' +
      'Lot: <b>' + esc(p.lot_no) + '</b>' + (p.pkg_ref ? ' · Pkg <b>' + esc(p.pkg_ref) + '</b>' : '') + '<br>' +
      '<span class="small">ยอดเดิม ' + (qOld !== '' && qOld != null ? esc(fmtQty(qOld, t.unit)) : '-') + ' · คนนับ ' + esc(t.by || '-') + '</span></div>' +
    (diff ? '<div class="msg warn small">⚠ ยอดใน QR = <b>' + esc(fmtQty(qNew, p.unit || t.unit)) + '</b> ไม่ตรงกับยอดที่นับไว้ — เลือกว่าจะใช้ยอดไหน</div>' : '') +
    '<div class="small muted">หมายเหตุ "ไม่มี Lot"' + (p.qr_raw ? ' / "ไม่มี QR code"' : '') + ' จะถูกลบออก · บันทึกประวัติการเติมไว้</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button>' +
      (diff ? '<button class="btn" id="lfQr">ใช้ยอด QR ' + esc(fmtQty(qNew, p.unit || t.unit)) + '</button>' : '') +
      '<button class="btn primary" id="lfOk">' + (diff ? 'ใช้ยอดเดิม ' + esc(fmtQty(qOld, t.unit)) : '🔁 เติม Lot') + '</button></div>');
  $('mCancel').onclick = closeModal;
  function go(useQr, btn) {
    btn.disabled = true;
    lotFillApply(t, p, useQr).then(function () { closeModal(); beep(true); toast('🔁 เติม Lot ' + p.lot_no + ' แล้ว', 2500); if (done) done(); },
      function (err) { beep(false); toast(err.message, 4000); btn.disabled = false; });
  }
  $('lfOk').onclick = function () { go(false, this); };
  if ($('lfQr')) $('lfQr').onclick = function () { go(true, this); };
}
function lotFillNote(note, hasQr) {
  return String(note || '').split(' · ').map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== 'ไม่มี Lot' && !(hasQr && x === 'ไม่มี QR code'); }).join(' · ');
}
function lotFillApply(t, p, useQr) {
  var r = S.countRecent.filter(function (x) { return x.scan_id === t.id; })[0];
  function local(rec) {
    if (!r) return;
    r.lot_no = rec ? rec.lot_no : p.lot_no; if (p.qr_raw) r.qr_raw = p.qr_raw; if (p.pkg_ref) r.pkg_ref = p.pkg_ref;
    if (rec) { r.qty = rec.qty; r.note = rec.note; r.edited_by = rec.edited_by; r.edited_at = rec.edited_at; }
    else { if (useQr) r.qty = p.qty; r.note = lotFillNote(r.note, !!p.qr_raw); }
    saveCountRecent();
  }
  if (r && r.status === 'pending') { local(null); kdCompute.key = null; refreshScanParts(); try { kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านี้ */ } return Promise.resolve(); }
  if (S.countSyncing && r && r.status !== 'saved') return Promise.reject(new Error('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'));
  return api('fillCountLot', t.id, { part: t.part, lot: p.lot_no, qr: p.qr_raw || '', pkg: p.pkg_ref || '', qty: useQr ? p.qty : '' }, S.user, adminOn() ? ADMIN_PIN : '').then(function (rec) {
    local(rec); kdCompute.key = null; loadCountScans(true); refreshScanParts(); try { kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านี้ */ }
  });
}
// ปุ่ม 📷 เติม Lot: สแกน QR ของกล่องนี้ (เครื่อง PDA ยิงเข้าช่อง หรือเปิดกล้อง)
function lotFillStart(id) {
  var t = stockAllRawItems().filter(function (x) { return x.id === id; })[0];
  if (!t) { toast('ไม่พบรายการนี้', 2500); return; }
  if (String(t.lot || '').trim()) { toast('รายการนี้มี Lot แล้ว', 2500); return; }
  if (!S.user) { openUserModal(); return; }
  openModal('<h3>📷 เติม Lot จาก QR</h3><div class="msg small"><b>' + esc(t.part) + '</b> @ <span class="loc-pill">' + esc(virtName(t.loc)) + '</span> · ' +
      (t.qty !== '' && t.qty != null ? esc(fmtQty(t.qty, t.unit)) : 'ไม่มียอด') + ' · ' + esc(t.by || '-') + '</div>' +
    '<label>สแกน QR ของกล่องนี้</label><input id="lfIn" class="field" autocomplete="off" placeholder="ยิงเครื่องสแกน / วางข้อความ QR แล้วกด Enter">' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn" id="lfCam">📷 เปิดกล้อง</button><button class="btn primary" id="lfGo">ตกลง</button></div>');
  $('mCancel').onclick = closeModal;
  function use(raw) {
    var c = checkScan(raw); if (!c.text) return;
    if (c.error) { beep(false); toast(c.error, 3500); return; }
    lotFillConfirm(t, parseQr(c.text));
  }
  $('lfGo').onclick = function () { use($('lfIn').value); };
  $('lfIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); use($('lfIn').value); } });
  $('lfCam').onclick = function () { openCameraScanner(use); };
  setTimeout(function () { if ($('lfIn')) $('lfIn').focus(); }, 60);
}

function editRecentQty(id) {
  var r = findRecent(id); if (!r) return;
  var stMode = isStockScan(), syncing = stMode ? S.countSyncing : S.syncing;
  if (r.status === 'pending') {
    if (syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
    openQtyModal({ rec: r, calc: stMode, onSave: function (q, n, f) {
      if (r.status !== 'pending') { toast('รายการนี้ส่งไปแล้ว กรุณาแก้อีกครั้ง'); return; }
      if (f && stMode) r.note = [r.note, 'นับ ' + f].filter(function (x) { return x && String(x).trim(); }).join(' · ');
      r.qty = q; r.unit = unitFor(q, kdU(r)); saveActiveRecent(); kdCompute.key = null; refreshScanParts();
    } });
    return;
  }
  if (r.status !== 'saved') return;
  if (!S.user) { openUserModal(); return; }
  openQtyModal({ rec: r, needReason: true, calc: stMode, onSave: function (q, note, f) {
    if (f && stMode) note = [note, 'นับ ' + f].filter(function (x) { return x && String(x).trim(); }).join(' · ');
    return api(stMode ? 'updateCountQty' : 'updateQty', r.scan_id, q, S.user, note).then(function (rec) {
      applyServerQty(rec);
      if (stMode) loadCountScans(true);
      refreshScanParts();
    });
  } });
}

// ---------- หมายเหตุ (remark) ของรายการนับ: แยกส่วน remark ออกจากข้อความอื่นใน note (· คั่น) ----------
function isRemarkPart(x) { x = String(x || '').trim(); return (COUNT_REMARKS.indexOf(x) >= 0 && x !== 'อื่นๆ') || x.indexOf('อื่นๆ:') === 0; }
function noteParts(note) {
  var parts = String(note || '').split(' · ').map(function (x) { return x.trim(); }).filter(String), rm = [], rest = [];
  parts.forEach(function (x) { (isRemarkPart(x) ? rm : rest).push(x); });
  return { remark: rm.join(' · '), rest: rest.join(' · ') };
}
function editRecentRemark(id) {
  var r = findRecent(id); if (!r) return;
  if (!S.user) { openUserModal(); return; }
  if (String(r.scanned_by || '').trim().toLowerCase() !== String(S.user).trim().toLowerCase()) { toast('แก้ได้เฉพาะรายการที่ตัวเองนับ', 3000); return; }
  var np = noteParts(r.note), sp = remarkSplit(np.remark), sel = sp.sel;
  openModal('<h3>📝 แก้หมายเหตุ</h3><div class="muted small">' + esc(r.part_code || '') + ' @ ' + esc(r.location || '') + ' · เลือกได้หลายข้อ</div>' +
    remarkChipsHtml(sel, sp.other, 'rm') +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">บันทึก</button></div>');
  remarkChipsBind('rm', sel);
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    var rm = remarkJoin(sel, $('rmTxt').value);
    if (rm === null) { beep(false); toast('เลือก "อื่นๆ" แล้ว กรุณาพิมพ์หมายเหตุ', 3000); $('rmTxt').focus(); return; }
    var note = [rm, noteParts(r.note).rest].filter(function (x) { return x && String(x).trim(); }).join(' · ');
    function done() { r.note = note; saveActiveRecent(); kdCompute.key = null; closeModal(); toast('แก้หมายเหตุแล้ว', 1800); refreshScanParts(); try { loadCountScans(true); } catch (e) { /* ไม่ใช่หน้านับ */ } }
    if (r.status === 'pending') { done(); return; }   // ยังไม่ส่ง → แก้ในเครื่อง ส่งพร้อมรายการ
    $('mOk').disabled = true;
    api('updateCountNote', r.scan_id, note, S.user).then(done, function (err) { $('mOk').disabled = false; beep(false); toast(err.message, 4000); });
  };
}

function editHistoryQty(row) {
  if (!row || row.status === 'deleted' || row.status === 'out') return;
  if (!S.user) { openUserModal(); return; }
  openQtyModal({ rec: row, needReason: true, onSave: function (q, note) {
    return api('updateQty', row.scan_id, q, S.user, note).then(function (rec) { applyServerQty(rec); renderHistoryList(); });
  } });
}

// ---------- ย้าย Location หลังบันทึก ----------
// ยังไม่ส่ง (รอส่ง) → เปลี่ยนในเครื่องได้เลย · บันทึกแล้ว → ส่งไปเซิร์ฟเวอร์พร้อมเหตุผล (เก็บ Location แรกไว้ตรวจสอบ)
var LOC_REASONS = ['สแกนผิด Location', 'ย้ายของไปที่ใหม่', 'อื่นๆ'];

function locChip(r, editable, attr) {
  var moved = r.location_original && r.location_original !== r.location
    ? '<span class="muted small">(เดิม ' + esc(r.location_original) + ')</span>' : '';
  if (!editable) return '<span class="loc-pill">' + esc(r.location) + '</span>' + moved;
  return '<button class="loc-pill loc-edit" ' + attr + '="' + esc(r.scan_id) + '">' + esc(r.location) + ' ✏️</button>' + moved;
}

function confirmMoveModal(rec, newLoc, onSave) {
  var def = S.moveMode && S.view === 'scan' ? 1 : 0, ww = whWarnText(newLoc, rec.part_code);
  openModal('<h3>ย้าย Location</h3>' +
    '<div class="card-lite"><b>' + esc(rec.part_code || rec.qr_raw) + '</b>' + (rec.qty !== '' ? ' · ' + esc(fmtQty(rec.qty, kdU(rec))) : '') +
      '<div class="move-line"><span class="small muted">ต้นทาง</span> <span class="loc-pill">' + esc(rec.location) + '</span> → <span class="small muted">ปลายทาง</span> <span class="loc-pill new">' + esc(newLoc) + '</span></div>' +
      (ww ? '<div class="small warn-text">' + ww.split('<br>')[0] + '</div>' : '') + '</div>' +
    '<label>เหตุผล</label><div class="reasons">' +
      LOC_REASONS.map(function (x, i) { return '<label class="radio"><input type="radio" name="lreason" value="' + esc(x) + '"' + (i === def ? ' checked' : '') + '> ' + esc(x) + '</label>'; }).join('') +
    '</div><input id="lOther" class="field hidden" placeholder="ระบุเหตุผล">' +
    '<p class="muted small">ระบบเก็บ Location เดิม ผู้แก้ไข และเวลาไว้ในชีตเพื่อตรวจสอบย้อนหลัง</p>' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">ยืนยันย้าย</button></div>');
  Array.prototype.forEach.call(document.querySelectorAll('input[name=lreason]'), function (x) {
    x.onchange = function () { $('lOther').classList.toggle('hidden', x.value !== 'อื่นๆ' || !x.checked); };
  });
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    var note = document.querySelector('input[name=lreason]:checked').value;
    if (note === 'อื่นๆ') { note = $('lOther').value.trim(); if (!note) { toast('กรุณาระบุเหตุผล'); return; } }
    var btn = $('mOk'); btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    onSave(note).then(function () { closeModal(); toast('ย้าย Location แล้ว'); },
      function (err) { btn.disabled = false; btn.textContent = 'ยืนยันย้าย'; toast(err.message, 3500); });
  };
}

function applyServerLocation(rec) {
  var r = findRecent(rec.scan_id);
  if (r) { r.location = rec.location; r.location_original = rec.location_original; r.edited_by = rec.edited_by; r.edited_at = rec.edited_at; saveActiveRecent(); }
  var rows = S.hist.data && S.hist.data.rows;
  if (rows) rows.forEach(function (x) { if (x.scan_id === rec.scan_id) Object.assign(x, rec, { photos: x.photos }); });
}

function pickNewLocation(rec, then) {
  openLocationPicker({ current: rec.location, title: 'ย้าย ' + (rec.part_code || '') + ' ไป Location ใหม่', onPick: function (code) {
    if (code === rec.location) { toast('เป็น Location เดิม'); return; }
    then(code);
  } });
}

function editRecentLocation(id) {
  var r = findRecent(id); if (!r) return;
  var stMode = isStockScan(), syncing = stMode ? S.countSyncing : S.syncing;
  if (r.status === 'pending') {
    if (syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
    pickNewLocation(r, function (code) {
      if (r.status !== 'pending') { toast('รายการนี้ส่งไปแล้ว กรุณาแก้อีกครั้ง'); return; }
      r.location = code; saveActiveRecent(); kdCompute.key = null; refreshScanParts(); toast('เปลี่ยนเป็น ' + code + ' แล้ว');
    });
    return;
  }
  if (r.status !== 'saved') return;
  if (!S.user) { openUserModal(); return; }
  pickNewLocation(r, function (code) {
    confirmMoveModal(r, code, function (note) {
      return api(stMode ? 'updateCountLocation' : 'updateLocation', r.scan_id, code, S.user, note).then(function (rec) {
        applyServerLocation(rec);
        if (stMode) loadCountScans(true);
        refreshScanParts();
      });
    });
  });
}

function editHistoryLocation(row) {
  if (!row || row.status === 'deleted' || row.status === 'out') return;
  if (!S.user) { openUserModal(); return; }
  pickNewLocation(row, function (code) {
    confirmMoveModal(row, code, function (note) {
      return api('updateLocation', row.scan_id, code, S.user, note).then(function (rec) { applyServerLocation(rec); renderHistoryList(); });
    });
  });
}

// ---------- ตรวจซ้ำกับ cloud + ซิงก์รายการในเครื่อง ----------
// หน้าสแกนเก็บรายการล่าสุดไว้ในเครื่อง แต่สถานะจริงอยู่ในชีต: เครื่องอื่นอาจลบ/ย้าย/แก้ยอดไปแล้ว
// → ตรวจ QR กับชีตทันทีหลังสแกน และดึงสถานะล่าสุดของรายการในเครื่องเป็นระยะ

// รายการซ้ำของ draft: รายการ "รอส่ง" ในเครื่องมาก่อน (ยังไม่ถึงชีต) → ผลจากชีต → (ยังไม่ได้เช็ค) รายการในเครื่อง
function draftDup(d) {
  if (!d) return null;
  var stMode = isStockScan(), curPass = stMode ? kdCurrentPass(S.location) : 1;
  if (d.dupOk) return null; // ผู้สแกนยืนยันแล้ว (2 รอบ) ว่าเป็นคนละกล่อง ป้ายเหมือนกัน → บันทึกชุดซ้ำได้
  var localPending = activeRecent().filter(function (r) {
    return r.qr_raw === d.qr_raw && r.status === 'pending' && (!stMode || ((r.count_pass || 1) === curPass && sameRound(r)));
  })[0];
  if (localPending) return localPending;
  if (!stMode && d.dupChecked) return d.dup || null;
  return findSavedDuplicate(d.qr_raw) || null;
}

// หมายเหตุใต้กล่อง QR ซ้ำ (หน้าสแกน): บอกว่าเลือกบันทึกชุดที่ซ้ำได้
var DUP_SAVE_NOTE = '<div class="msg small dup-note">📝 <b>หมายเหตุ:</b> QR Code ซ้ำ — ถ้าเป็น<b>คนละกล่องที่ป้ายเหมือนกัน</b> กดเลือก <b>"➕ คนละกล่อง — บันทึกเพิ่ม"</b> แล้วยืนยันอีกครั้ง จะ<b>บันทึกข้อมูลชุดที่ซ้ำเข้าไปได้</b> (รายการจะมีหมายเหตุ "คนละกล่อง ป้ายซ้ำ") · ถ้าเป็นกล่องเดิมที่สแกนซ้ำ ให้กด <b>ยกเลิก</b></div>';
function pkgDupMsg(list) {
  return '⚠ Package นี้ (รหัส + Lot + Package เดียวกัน) มีอยู่แล้วที่ <b>' + list.map(function (r) { return esc(r.location); }).join(', ') +
    '</b> — แบ่งกล่อง หรือ สแกนกล่องเดิมซ้ำ? เลือกด้านล่าง';
}
function dupMsg(dup) {
  return '⚠ QR นี้บันทึกแล้วที่ <b>' + esc(dup.location) + '</b>' +
    (dup.scanned_by ? ' โดย ' + esc(dup.scanned_by) : '') +
    (S.location && dup.location !== S.location ? ' — กด <b>ย้ายมาที่ ' + esc(S.location) + '</b> หรือ <b>ยกเลิก</b>' : ' — กด <b>ยกเลิก</b>') +
    (S.moveMode || S.outMode ? '' : '<br><span class="small">ถ้าเป็นคนละกล่องที่ป้ายเหมือนกัน กด <b>➕ คนละกล่อง — บันทึกเพิ่ม</b> (ยืนยัน 2 รอบ) เพื่อบันทึกชุดที่ซ้ำ</span>');
}

var SYNC_FIELDS = ['location', 'location_original', 'qty', 'unit', 'qty_original', 'part_code', 'lot_no', 'pkg_ref',
                   'edited_by', 'edited_at', 'deleted_by', 'deleted_at', 'delete_reason', 'out_by', 'out_at', 'out_reason', 'out_qty'];

// อัปเดตรายการในเครื่องจากข้อมูลในชีต — คืน true ถ้ามีอะไรเปลี่ยน
function upsertRecent(rec, addIfMissing) {
  if (!rec || !rec.scan_id) return false;
  var st = rec.status === 'deleted' || rec.status === 'out' ? rec.status : 'saved';
  var r = findRecent(rec.scan_id);
  if (!r) {
    if (!addIfMissing) return false;
    var item = { status: st, photos: (rec.photos || []).slice() };
    ['scan_id', 'scanned_at', 'qr_raw', 'scanned_by', 'device'].concat(SYNC_FIELDS).forEach(function (k) { item[k] = rec[k] == null ? '' : rec[k]; });
    S.recent.unshift(item);
    return true;
  }
  if (r.status !== 'saved' && r.status !== 'deleted' && r.status !== 'out') return false; // รอส่ง/ซ้ำ/ผิดพลาด = สถานะของเครื่อง
  var changed = r.status !== st;
  r.status = st;
  SYNC_FIELDS.forEach(function (k) {
    if (rec[k] === undefined) return;
    if (String(r[k] == null ? '' : r[k]) !== String(rec[k])) { r[k] = rec[k]; changed = true; }
  });
  return changed;
}

function syncRecent() {
  if (S.recentSyncing || !apiUrl()) return;
  var ids = S.recent.filter(function (r) { return r.status === 'saved'; }).map(function (r) { return r.scan_id; }).slice(0, 300);
  if (!ids.length) return;
  S.recentSyncing = true;
  var key = ids.join('|'), old = syncRecent.old;
  (old ? api('getScans', ids).then(function (l) { return { list: l }; }) : api('getScansSync', ids, syncRecent.key === key ? (syncRecent.ver || '') : '').then(null, function (err) {
    if (!/ไม่รู้จักคำสั่ง/.test(String(err && err.message))) throw err;
    syncRecent.old = true; // เซิร์ฟเวอร์รุ่นเก่า
    return api('getScans', ids).then(function (l) { return { list: l }; });
  })).then(function (d) {
    S.online = true; S.recentSyncing = false;
    if (d.ver) { syncRecent.ver = d.ver; syncRecent.key = key; }
    if (d.same) return;
    var changed = false, list = d.list || [];
    list.forEach(function (rec) { if (upsertRecent(rec, false)) changed = true; });
    if (changed) { saveRecent(); refreshScanParts(); renderDraft(); }
  }, function (err) { S.recentSyncing = false; if (err.network) S.online = false; });
}

function checkDraftDup() {
  var d = S.draft; if (!d || !apiUrl() || isStockScan()) return;
  var qr = d.qr_raw;
  if (PKG_RULE_ON && pkgKey(d.pkg_ref)) {
    var before = draftSamePkg(d).length;
    api('findSamePkg', d.part_code, d.lot_no, d.pkg_ref, qr).then(function (list) {
      if (!S.draft || S.draft.qr_raw !== qr) return;
      S.draft.pkgDup = list || []; S.draft.pkgChecked = true; storeJson('pda_draft', S.draft);
      renderDraft();
      var now = draftSamePkg(S.draft);
      if (now.length > before && !draftDup(S.draft) && !S.draft.pkgChoice) { beep(false); setMsg('err', pkgDupMsg(now)); }
    }, function () {});
  }
  api('findByQr', qr).then(function (rec) {
    S.online = true;
    var shown = S.draft && S.draft.qr_raw === qr ? draftDup(S.draft) : null;
    var shownLoc = shown ? shown.location : null; // ค่าที่แสดงไปก่อนเช็ค (ก่อนอัปเดตข้อมูลในเครื่อง)
    if (rec && upsertRecent(rec, false)) saveRecent();
    // รายการในเครื่องที่ชีตบอกว่าไม่ได้ใช้งานแล้ว (ถูกลบ/แทนที่) → ซิงก์ใหม่
    if (S.recent.some(function (r) { return r.qr_raw === qr && r.status === 'saved' && (!rec || r.scan_id !== rec.scan_id); })) syncRecent();
    if (!S.draft || S.draft.qr_raw !== qr) return;
    S.draft.dupChecked = true; S.draft.dup = rec || null; storeJson('pda_draft', S.draft);
    var after = draftDup(S.draft);
    renderDraft(); refreshScanParts();
    if (S.moveMode) { if (!after || after.location !== shownLoc) moveScanMsg(); return; }
    if (after && after.location !== shownLoc) { beep(false); setMsg('err', dupMsg(after)); }
    else if (!after && shownLoc) { beep(true); setMsg('warn', 'ตรวจกับระบบแล้ว ไม่ซ้ำ — กด <b>บันทึก</b>'); }
  }, function (err) { if (err.network) S.online = false; });
}

// ---------- โหมดย้าย: ต้นทาง (ช่องที่กล่องอยู่ตอนนี้) → ปลายทาง (S.location) ----------
function moveScanMsg() {
  var d = S.draft; if (!d) return;
  var dup = draftDup(d);
  if (dup) {
    beep(true);
    setMsg('ok', '🔁 <b>' + esc(dup.part_code || d.part_code) + '</b> อยู่ที่ <b>' + esc(dup.location) + '</b> (ต้นทาง) — ' +
      (!S.location ? 'สแกน/เลือกช่อง<b>ปลายทาง</b>' : dup.location === S.location ? 'อยู่ที่ปลายทางนี้แล้ว เลือกช่องอื่น' : 'กด <b>🔁 ย้าย → ' + esc(S.location) + '</b>'));
  } else if (!d.dupChecked && apiUrl()) setMsg('warn', '🔎 กำลังหาต้นทางของ <b>' + esc(d.part_code || d.qr_raw) + '</b>…');
  else if (d.kdSrc && d.srcManual) setMsg('warn', '✋ ต้นทาง (เลือกเอง): <b>' + esc(d.kdSrc) + '</b> — ' + (S.location ? 'กด <b>🔁 ย้าย</b>' : 'เลือกช่อง<b>ปลายทาง</b>'));
  else if (moveKdSrc(d).length) {
    var ks = moveKdSrc(d); beep(true);
    setMsg('warn', '📊 ไม่พบในแอป — ตาม <b>Kingdee</b> ' + esc(d.part_code) + ' อยู่ที่ <b>' + ks.slice(0, 4).map(function (x) { return esc(x.loc); }).join(', ') + '</b>' + (ks.length > 4 ? ' …' : '') +
      ' — ' + (d.kdSrc ? (S.location ? 'กด <b>🔁 ย้าย</b>' : 'เลือกช่อง<b>ปลายทาง</b>') : 'เลือกช่องต้นทาง'));
  }
  else { beep(false); setMsg('err', '❓ ไม่พบ <b>' + esc(d.part_code || d.qr_raw) + '</b> ทั้งในแอปและ Kingdee — กด <b>📍 เลือกต้นทางเอง</b> ถ้ารู้ว่าอยู่ช่องไหน'); }
}
// ต้นทางตาม Kingdee (เมื่อกล่องยังไม่เคยบันทึกในแอป): ช่องที่มีพาร์ทนี้ · Lot ตรงขึ้นก่อน (ถ้ามี Lot ตรงจะแสดงเฉพาะที่ตรง)
function moveKdSrc(d) {
  var part = String(d.part_code || '').toUpperCase(), lot = String(d.lot_no || '').toUpperCase(), by = {}, order = [];
  if (!part) return [];
  (KD.rows || []).forEach(function (r) {
    if (String(r[1]).toUpperCase() !== part || !r[0]) return;
    var c = r[0]; if (!by[c]) { by[c] = { loc: c, qty: 0, unit: r[4] || '', lot: false }; order.push(by[c]); }
    by[c].qty += Number(r[3]) || 0; if (lot && String(r[2] || '').toUpperCase() === lot) by[c].lot = true;
  });
  var lm = order.filter(function (x) { return x.lot; });
  return (lm.length ? lm : order).sort(function (a, b) { return b.qty - a.qty || (a.loc < b.loc ? -1 : 1); });
}
function renderMoveDraft(el, d, dup, checking) {
  var ks = !dup && !checking ? moveKdSrc(d) : [];
  if (ks.length === 1 && !d.kdSrc) d.kdSrc = ks[0].loc;
  if (d.kdSrc && !d.srcManual && !ks.some(function (x) { return x.loc === d.kdSrc; })) d.kdSrc = '';
  var kd = !dup && !!d.kdSrc && !d.srcManual, man = !dup && !checking; // man = หาต้นทางในแอปไม่เจอ → เลือกต้นทางเองได้
  var src = dup ? dup.location : (d.kdSrc || ''), dst = S.location, pw = whOfPart(d.part_code);
  function side(lbl, c, cls, empty) {
    var w = c ? whOf(c) : '';
    return '<div class="mr-side"><div class="mr-lbl">' + lbl + '</div>' + (c ? '<span class="loc-pill' + cls + '">' + esc(c) + '</span>' : '<span class="muted small">' + empty + '</span>') +
      (w ? '<div class="mr-wh small" style="color:' + whColor(w) + '">' + esc(whShort(w)) + '</div>' : '') +
      (w && pw ? (w === pw ? '<div class="small ok-text">✔ ตรงคลังพาร์ท</div>' : '<div class="small warn-text">⚠ ผิดคลังพาร์ท</div>') : '') +
      (c && kd && lbl === 'ต้นทาง' ? '<div class="small muted">📊 ตาม Kingdee</div>' : '') +
      (c && d.srcManual && !dup && lbl === 'ต้นทาง' ? '<div class="small muted">✋ เลือกเอง</div>' : '') +
      (man && lbl === 'ต้นทาง' ? '<button type="button" class="btn small mr-pick" id="dPickSrc">📍 ' + (c ? 'เปลี่ยนต้นทาง' : 'เลือกต้นทางเอง') + '</button>' : '') + '</div>';
  }
  var kdBox = ks.length ? '<div class="dup-box kd-src-box">📊 ไม่พบกล่องนี้ในแอป — <b>ตาม Kingdee</b> พาร์ทนี้' + (ks.some(function (x) { return x.lot; }) ? ' (Lot ' + esc(d.lot_no) + ')' : '') + ' อยู่ที่:' +
      '<div class="sug-row">' + ks.slice(0, 12).map(function (x) {
        return '<button type="button" class="loc-pill sug-pill' + (x.loc === d.kdSrc ? ' on' : '') + '" data-kdsrc="' + esc(x.loc) + '">' + esc(x.loc) + ' <span class="small muted">' + esc(fmtQty(x.qty, kdU(x))) + '</span></button>';
      }).join('') + '</div><div class="small muted">' + (ks.length > 1 ? 'แตะเลือกช่องต้นทาง · ' : '') + 'กดย้ายแล้วจะบันทึกกล่องนี้เข้าช่องปลายทางในแอป (หมายเหตุ: ย้ายจากช่องต้นทาง) — ยอดใน Kingdee ต้องโอนในระบบ Kingdee เอง</div></div>' : '';
  var ww = dst && (dup || d.kdSrc) && dst !== src ? whWarnText(dst, d.part_code) : '';
  el.innerHTML = '<section class="draft-card move-draft' + (!dup && !checking && !ks.length && !d.kdSrc ? ' bad' : '') + '">' +
    '<div class="draft-head"><span>🔁 ย้ายกล่อง</span><button class="link" id="dCancel">ยกเลิก</button></div>' +
    '<div class="draft-part">' + esc(d.part_code || d.qr_raw) + '</div>' +
    itemLines(d, d.qty !== '' ? esc(fmtQty(d.qty, kdU(d))) : '', dup ? '<span class="loc-pill">' + esc(src) + '</span>' : '') +
    (pw ? '<div class="small muted">คลังของพาร์ท: <b style="color:' + whColor(pw) + '">' + esc(whShort(pw)) + '</b></div>' : '') +
    draftNoteHtml(d) +
    '<div class="move-route">' + side('ต้นทาง', src, '', checking ? 'กำลังหา…' : 'ไม่พบ') + '<div class="mr-arrow">➜</div>' + side('ปลายทาง', dst, ' new', 'ยังไม่เลือก') + '</div>' +
    kdBox +
    (ww ? '<div class="dup-box">' + ww + '</div>' : '') +
    (dup || ks.length || d.kdSrc ? draftSuggestHtml(d) : '') +
    (!dup && !checking && !ks.length && !d.kdSrc ? '<div class="dup-box">❓ ไม่พบกล่องนี้ทั้งในแอปและ Kingdee — กด <b>📍 เลือกต้นทางเอง</b> ถ้ารู้ว่าอยู่ช่องไหน หรือใช้ 📥 เก็บเข้า</div>' : '') +
    (checking ? '<div class="muted small center">🔎 กำลังหาต้นทางจากระบบ…</div>'
      : !dup && (ks.length || d.kdSrc) ? (!d.kdSrc ? '<div class="muted small center">เลือกช่องต้นทางด้านบน หรือกด 📍 เลือกต้นทางเอง</div>'
        : !dst ? '<button class="btn warn save-btn" id="dPickLoc">📍 เลือกช่องปลายทาง</button>'
        : dst === src ? '<div class="muted small center">ต้นทางกับปลายทางเป็นช่องเดียวกัน — เลือกปลายทางอื่น</div><button class="btn save-btn" id="dPickLoc">📍 เปลี่ยนปลายทาง</button>'
        : '<button class="btn primary save-btn" id="dKdMove">🔁 ย้าย ' + esc(src) + ' → ' + esc(dst) + '</button>')
      : !dup ? '<div class="actions"><button class="btn" id="dToIn">📥 ไปโหมดเก็บเข้า</button><button class="btn" id="dCancel2">ยกเลิก</button></div>'
      : !dst ? '<button class="btn warn save-btn" id="dPickLoc">📍 เลือกช่องปลายทาง</button>'
      : dst === src ? '<div class="muted small center">อยู่ที่ ' + esc(dst) + ' อยู่แล้ว — เลือกช่องปลายทางอื่น</div><button class="btn save-btn" id="dPickLoc">📍 เปลี่ยนปลายทาง</button>'
      : '<button class="btn primary save-btn" id="dMove">🔁 ย้าย ' + esc(src) + ' → ' + esc(dst) + '</button>') +
  '</section>';
  $('dCancel').onclick = function () { setDraft(null); setMsg('idle', 'ยกเลิกแล้ว — สแกนกล่องที่จะย้ายได้เลย'); focusScan(); };
  if ($('dCancel2')) $('dCancel2').onclick = $('dCancel').onclick;
  if ($('dMove')) $('dMove').onclick = moveDraftDup;
  if ($('dKdMove')) $('dKdMove').onclick = function () {
    var x = S.draft; if (!x || !x.kdSrc) return;
    x.pkgNote = [String(x.pkgNote || '').replace(/ย้ายจาก \S+ \(ต้นทาง(ตาม Kingdee|เลือกเอง)\)( · )?/, ''), 'ย้ายจาก ' + x.kdSrc + (x.srcManual ? ' (ต้นทางเลือกเอง)' : ' (ต้นทางตาม Kingdee)')].filter(function (y) { return y && String(y).trim(); }).join(' · ');
    saveDraft();
  };
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdsrc]'), function (b) {
    b.onclick = function () { if (!S.draft) return; S.draft.kdSrc = b.getAttribute('data-kdsrc'); S.draft.srcManual = false; setDraft(S.draft); moveScanMsg(); };
  });
  if ($('dPickSrc')) $('dPickSrc').onclick = function () {
    openLocationPicker({ title: '📍 เลือกช่องต้นทาง (กล่องอยู่ที่ไหนตอนนี้)', current: (S.draft && S.draft.kdSrc) || S.location, onPick: function (c) {
      if (!S.draft) return;
      S.draft.kdSrc = c; S.draft.srcManual = !ks.some(function (x) { return x.loc === c; });
      setDraft(S.draft); moveScanMsg();
    } });
  };
  if ($('dPickLoc')) $('dPickLoc').onclick = openLocationPicker;
  if ($('dToIn')) $('dToIn').onclick = function () { S.moveMode = false; S.msg = null; renderScan(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-sugmore]'), function (b) {
    b.onclick = function () { if (!S.draft) return; var k = b.getAttribute('data-sugmore') === 'same' ? 'sugSame' : 'sugEmpty'; S.draft[k] = !S.draft[k]; renderDraft(); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-sugloc]'), function (b) {
    b.onclick = function () { var c = b.getAttribute('data-sugloc'); setLocation(c); if (S.location === c) moveScanMsg(); };
  });
}
// หลังบันทึก (เช่น ผิดคลัง) → กด "ย้ายไปช่องอื่น" → เข้าโหมดย้าย พร้อมกล่องนั้นเป็นต้นทาง
function startMoveFor(id) {
  var r = findRecent(id); if (!r) { toast('ไม่พบรายการ'); return; }
  S.outMode = false; S.moveMode = true; S.msg = null;
  S.draft = { qr_raw: r.qr_raw, part_code: r.part_code, lot_no: r.lot_no, qty: r.qty, unit: kdU(r), pkg_ref: r.pkg_ref,
    scanned_at: new Date().toISOString(), dupChecked: false, dup: null };
  storeJson('pda_draft', S.draft);
  S.location = ''; store('pda_loc', '');
  if (S.view !== 'scan') { S.view = 'scan'; render(); } else renderScan();
  checkDraftDup(); moveScanMsg();
}

// ย้ายรายการเดิม (ที่ซ้ำ) มาที่ Location ปัจจุบัน — แก้ Location ของรายการเดิม ไม่สร้างรายการใหม่
function moveDraftDup() {
  var d = S.draft, dup = draftDup(d), target = S.location;
  if (!d || !dup || !target) return;
  if (!S.user) { openUserModal(); return; }
  var stMode = isStockScan(), syncing = stMode ? S.countSyncing : S.syncing;
  if (dup.status === 'pending') {
    if (syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
    dup.location = target; if (draftUserNote(d)) dup.note = [dup.note, draftUserNote(d)].filter(function (x) { return x && String(x).trim(); }).join(' · ');
    saveActiveRecent(); setDraft(null);
    setMsg('ok', '✔ ย้าย <b>' + esc(dup.part_code) + '</b> → <b>' + esc(target) + '</b>');
    kdCompute.key = null; refreshScanParts(); focusScan();
    return;
  }
  confirmMoveModal(dup, target, function (note) {
    if (draftUserNote(d)) note = (note + ' · ' + draftUserNote(d)).slice(0, 200);
    return api(stMode ? 'updateCountLocation' : 'updateLocation', dup.scan_id, target, S.user, note).then(function (rec) {
      if (!stMode) upsertRecent(rec, true);
      if (MAP.items && MAP.items.length) { MAP.items.forEach(function (x) { if (x[9] === rec.scan_id) x[0] = rec.location; }); }
      applyServerLocation(rec); saveActiveRecent();
      if (stMode) loadCountScans(true);
      setDraft(null);
      beep(true);
      setMsg('ok', '✔ ย้าย <b>' + esc(rec.part_code) + '</b> จาก ' + esc(dup.location) + ' → <b>' + esc(rec.location) + '</b>', stMode ? '' : rec.scan_id);
      refreshScanParts();
    });
  });
}

// รายการที่เซิร์ฟเวอร์ตอบว่าซ้ำหลังส่ง (เช่น ส่งตอนออฟไลน์) → ย้ายรายการเดิม / ยกเลิก
function moveDuplicate(id) {
  var r = findRecent(id); if (!r || !r.existing) return;
  if (!S.user) { openUserModal(); return; }
  var stMode = isStockScan();
  confirmMoveModal(r.existing, r.location, function (note) {
    return api(stMode ? 'updateCountLocation' : 'updateLocation', r.existing.scan_id, r.location, S.user, note).then(function (rec) {
      if (stMode) {
        S.countRecent = S.countRecent.filter(function (x) { return x.scan_id !== r.scan_id; });
        saveCountRecent(); loadCountScans(true); refreshScanParts();
        return;
      }
      upsertRecent(rec, true); applyServerLocation(rec);
      var keep = findRecent(rec.scan_id);
      // ย้ายรูปที่แนบกับรายการซ้ำไปไว้กับรายการเดิม
      (r.photos || []).forEach(function (pid) { if (keep && keep.photos.indexOf(pid) < 0) keep.photos.push(pid); });
      S.photoQueue.forEach(function (q) { if (q.scan_id === r.scan_id) q.scan_id = rec.scan_id; });
      storeJson('pda_photo_queue', S.photoQueue);
      S.recent = S.recent.filter(function (x) { return x.scan_id !== r.scan_id; });
      saveRecent(); refreshScanParts(); flushPhotos();
    });
  });
}

function dropLocal(id) {
  if (isStockScan()) {
    S.countRecent = S.countRecent.filter(function (x) { return x.scan_id !== id; });
    saveCountRecent(); refreshScanParts(); toast('ยกเลิกแล้ว');
    return;
  }
  S.recent = S.recent.filter(function (x) { return x.scan_id !== id; });
  S.photoQueue.filter(function (q) { return q.scan_id === id; }).forEach(function (q) { PhotoStore.del(q.photo_id); });
  S.photoQueue = S.photoQueue.filter(function (q) { return q.scan_id !== id; });
  storeJson('pda_photo_queue', S.photoQueue);
  saveRecent(); refreshScanParts(); toast('ยกเลิกแล้ว');
}

// ---------- ลบ ----------
// ======================= เอาออกจาก Location =======================
// ต่างจาก "ลบ" (บันทึกผิด): เอาออก = ของออกจากช่องจริง (เบิกไปผลิต / ย้ายไปคลังอื่น) · เอาออกบางส่วนได้ (ลดยอด กล่องยังอยู่)
var OUT_REASONS = ['เบิกไปผลิต', 'ย้ายไปคลังอื่น', 'ส่งคืน Supplier', 'ของเสีย / Scrap', 'อื่นๆ'];
// Job order ที่ยังไม่ปิด (จากชีต Plan ของระบบ Job order tracking) — [เลข Job, รุ่น, Plan, Actual, วันที่]
var OUTJ = { list: storeJson('pda_open_jobs') || [], at: 0, loading: null };
function loadOpenJobs() {
  if (Date.now() - OUTJ.at < 5 * 60000) return Promise.resolve(OUTJ.list);
  if (OUTJ.loading) return OUTJ.loading;
  OUTJ.loading = api('getOpenJobs').then(function (d) {
    OUTJ.list = d.jobs || []; OUTJ.at = Date.now(); OUTJ.loading = null;
    storeJson('pda_open_jobs', OUTJ.list); return OUTJ.list;
  }, function (err) { OUTJ.loading = null; throw err; });
  return OUTJ.loading;
}
function jobInfo(no) { no = String(no || '').trim().toUpperCase(); return OUTJ.list.filter(function (j) { return String(j[0]).toUpperCase() === no; })[0] || null; }
function jobLine(j) { return esc(j[1] || '-') + (j[2] !== '' ? ' · Plan ' + esc(fmtQty(j[2])) : '') + (j[3] !== '' ? ' · ทำแล้ว ' + esc(fmtQty(j[3])) : ''); }
function bindJobPicker() {
  var inp = $('oJob'), box = $('oJobSug'), info = $('oJobInfo');
  function hide() { box.classList.add('hidden'); box.innerHTML = ''; }
  function showInfo() {
    var v = inp.value.trim(), j = jobInfo(v);
    info.innerHTML = !v ? (OUTJ.list.length ? OUTJ.list.length + ' Job ที่ยังไม่ปิด — แตะช่องเพื่อเลือก' : '')
      : j ? '✅ ' + jobLine(j) : '<span class="warn-text small">⚠ ไม่อยู่ในรายการ Job ที่ยังไม่ปิด (บันทึกได้ แต่ตรวจเลขอีกครั้ง)</span>';
  }
  function show() {
    var q = inp.value.trim().toUpperCase();
    var hits = OUTJ.list.filter(function (j) { return !q || String(j[0]).toUpperCase().indexOf(q) >= 0 || String(j[1]).toUpperCase().indexOf(q) >= 0; }).slice(0, 30);
    if (!hits.length) { hide(); return; }
    box.innerHTML = hits.map(function (j) {
      return '<button type="button" class="ac-item" data-job="' + esc(j[0]) + '"><b>' + markQ(j[0], q) + '</b><span class="small muted">' + jobLine(j) + (j[4] ? ' · ' + esc(j[4]) : '') + '</span></button>';
    }).join('');
    box.classList.remove('hidden');
    Array.prototype.forEach.call(box.querySelectorAll('[data-job]'), function (b) {
      b.onmousedown = function (e) { e.preventDefault(); };
      b.onclick = function () { inp.value = b.getAttribute('data-job'); hide(); showInfo(); };
    });
  }
  inp.addEventListener('focus', show);
  inp.addEventListener('input', function () { show(); showInfo(); });
  inp.addEventListener('blur', function () { setTimeout(hide, 150); });
  info.innerHTML = '⏳ กำลังโหลด Job ที่ยังไม่ปิด…';
  loadOpenJobs().then(function () { if ($('oJob') === inp) { showInfo(); if (document.activeElement === inp) show(); } },
    function (err) { if ($('oJob') === inp) info.innerHTML = '<span class="warn-text small">โหลดรายการ Job ไม่ได้ (' + esc(err.message) + ') — พิมพ์เลขเองได้</span>'; });
}

function outLookup(text, chk) {
  if (chk && chk.error) { beep(false); setMsg('err', '❌ ' + esc(chk.error)); return; }
  var p = parseQr(text);
  var pend = S.recent.filter(function (r) { return r.status === 'pending' && r.qr_raw === p.qr_raw; })[0];
  if (pend) { beep(false); setMsg('err', 'กล่องนี้ยัง "รอส่ง" อยู่ในเครื่อง — รอให้ส่งขึ้นระบบก่อน แล้วสแกนเอาออกอีกครั้ง'); return; }
  setMsg('idle', '🔎 กำลังหากล่อง ' + esc(p.part_code || p.qr_raw) + '…');
  api('findByQr', p.qr_raw).then(function (rec) {
    if (!rec) { beep(false); setMsg('err', '❌ ไม่พบกล่องนี้ใน Location ใดเลย (ยังไม่ได้เก็บเข้า หรือเอาออก/ลบไปแล้ว)<br><span class="small">' + esc(p.part_code || p.qr_raw) + (p.lot_no ? ' · Lot ' + esc(p.lot_no) : '') + '</span>'); return; }
    beep(true);
    setMsg('warn', 'พบที่ <b>' + esc(rec.location) + '</b> — ยืนยันการเอาออก');
    openOutModal(rec, function (res) {
      setMsg('ok', (res.partial ? '📤 เอาออกบางส่วนแล้ว · เหลือ <b>' + esc(fmtQty(res.qty, kdU(res))) + '</b>' : '📤 เอาออกแล้ว') + ' — ' + esc(res.part_code) + ' จาก <b>' + esc(res.location) + '</b>');
    });
  }, function (err) { beep(false); setMsg('err', 'ค้นหาไม่ได้: ' + esc(err.message)); });
}

// onBack: กลับไปหน้าก่อน (เช่น หน้าช่องในผัง) ทั้งตอนยกเลิกและหลังบันทึก — ไม่ปิดหน้าต่างทิ้ง
function openOutModal(rec, onDone, onBack) {
  if (!S.user) { openUserModal(); return; }
  var hasQty = rec.qty !== '' && rec.qty != null;
  openModal('<h3>📤 เอาออกจาก <span class="loc-pill">' + esc(rec.location) + '</span></h3>' +
    '<div class="card-lite"><b>' + esc(rec.part_code || rec.qr_raw) + '</b>' + itemLines(rec) + '</div>' +
    (hasQty ? '<label>จำนวนที่เอาออก <span class="muted small">(ในกล่องมี ' + esc(fmtQty(rec.qty, kdU(rec))) + ')</span></label>' +
      '<div class="out-qty"><input id="oQty" class="field big" type="number" inputmode="decimal" min="0" step="any" value="' + esc(rec.qty) + '">' +
      '<button type="button" class="btn" id="oAll">ทั้งหมด</button></div>' +
      '<p class="muted small" id="oHint">เอาออกทั้งกล่อง — กล่องจะหายจาก Location นี้</p>' : '<p class="muted small">กล่องนี้ไม่มียอด — เอาออกทั้งกล่อง</p>') +
    '<label>เหตุผล</label>' + OUT_REASONS.map(function (x, i) {
      return '<label class="radio"><input type="radio" name="oWhy" value="' + esc(x) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x) + '</label>';
    }).join('') +
    '<label>Job order / MO <span class="muted small">(เลือกจาก Job ที่ยังไม่ปิด)</span></label>' +
    '<div class="ac-wrap"><input id="oJob" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="พิมพ์หรือแตะเพื่อเลือก เลข Job / รุ่น"><div id="oJobSug" class="ac-list hidden"></div></div>' +
    '<div id="oJobInfo" class="small muted job-info"></div>' +
    '<input id="oNote" class="field" placeholder="รายละเอียดอื่น เช่น ปลายทาง (ถ้ามี)">' +
    '<div class="actions"><button class="btn" id="mCancel">' + (onBack ? '← กลับ' : 'ยกเลิก') + '</button><button class="btn warn" id="mOk">📤 ยืนยันเอาออก</button></div>');
  $('mCancel').onclick = onBack || closeModal;
  bindJobPicker();
  function readQty() {
    if (!hasQty) return { full: true, q: '' };
    var q = parseQtyInput($('oQty').value);
    return { q: q, full: q != null && q >= Number(rec.qty) - 1e-9 };
  }
  if (hasQty) {
    var hint = function () {
      var r = readQty();
      $('oHint').textContent = r.q == null || r.q <= 0 ? 'ใส่จำนวนที่เอาออก' : r.q > Number(rec.qty) + 1e-9 ? 'เกินยอดในกล่อง (' + fmtQty(rec.qty, kdU(rec)) + ')'
        : r.full ? 'เอาออกทั้งกล่อง — กล่องจะหายจาก Location นี้' : 'เอาออกบางส่วน — กล่องยังอยู่ เหลือ ' + fmtQty(Math.round((Number(rec.qty) - r.q) * 1000) / 1000, kdU(rec));
    };
    $('oQty').addEventListener('input', hint);
    $('oAll').onclick = function () { $('oQty').value = rec.qty; hint(); };
  }
  $('mOk').onclick = function () {
    var r = readQty();
    if (hasQty && (r.q == null || r.q <= 0 || r.q > Number(rec.qty) + 1e-9)) { toast('จำนวนไม่ถูกต้อง'); $('oQty').focus(); return; }
    var c = document.querySelector('input[name="oWhy"]:checked');
    var why = [c ? c.value : '', $('oNote').value.trim()].filter(String).join(': ');
    var btn = $('mOk'); btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    var job = $('oJob').value.trim().toUpperCase();
    api('outScan', rec.scan_id, S.user, { qty: r.full ? '' : r.q, reason: why, job: job }).then(function (res) {
      beep(true);
      upsertRecent(res, false); saveRecent();
      // ผังโหลดใหม่เบื้องหลัง (ไม่ล้างข้อมูลเดิม กันหน้าผังกระโดดกลับไปบนสุด)
      MAP.loadedAt = 0; if (isMapView()) loadMap();
      if (!onBack) closeModal();
      toast(res.partial ? '📤 เอาออก ' + fmtQty(r.q, kdU(rec)) + ' · เหลือ ' + fmtQty(res.qty, kdU(res)) : '📤 เอาออกจาก ' + res.location + ' แล้ว', 3000);
      refreshScanParts();
      // เอาออกทั้งกล่องแล้ว → ช่องเดียวกันยังมีกล่องรหัส/จำนวนเดียวกันที่น่าจะเป็นกล่องนับซ้ำ? เตือนก่อนกลับหน้าเดิม
      if (!res.partial) outDupCheck(rec, function () { if (onDone) onDone(res); }); else if (onDone) onDone(res);
    }, function (err) { beep(false); btn.disabled = false; btn.textContent = '📤 ยืนยันเอาออก'; toast(err.message, 3500); });
  };
}

// กล่องที่น่าจะเป็น "กล่องเดียวกันที่ถูกนับ/สแกนซ้ำ": ช่องเดียวกัน · รหัสเดียวกัน · จำนวนเท่ากัน · Lot ไม่ขัดกัน
// และ (กล่องหนึ่งไม่มี Lot หรือทั้งคู่มาจากการโอนยอดนับสต๊อก (CX…) โดยคนนับต่างกัน)
function isDupBox(a, b) {
  if (!a || !b || a.scan_id === b.scan_id) return false;
  if (String(a.location) !== String(b.location) || String(a.part_code) !== String(b.part_code)) return false;
  if (a.qty === '' || b.qty === '' || Number(a.qty) !== Number(b.qty)) return false;
  var la = String(a.lot_no || ''), lb = String(b.lot_no || '');
  if (la && lb && la !== lb) return false;
  var diffBy = String(a.scanned_by || '').toLowerCase() !== String(b.scanned_by || '').toLowerCase();
  if (!la && !lb) return diffBy;   // ไม่มี Lot ทั้งคู่: คนเดียวกันมักเป็นของจริง 2 กล่อง
  if (!la || !lb) return true;     // กล่องหนึ่งมี Lot อีกกล่องไม่มี = มักเป็นกล่องเดียวกันสแกน 2 แบบ
  return /^CX/.test(a.scan_id) && /^CX/.test(b.scan_id) && diffBy;
}
function outDupCheck(rec, next) {
  if (!apiUrl()) { next(); return; }
  api('listScans', { location: rec.location, limit: 200 }).then(function (d) {
    var list = (d.rows || []).filter(function (r) { return r.status !== 'out' && r.status !== 'deleted' && isDupBox(rec, r); });
    if (!list.length) { next(); return; }
    openModal('<h3>⚠ อาจเป็นกล่องนับซ้ำ</h3>' +
      '<p class="small">ใน <span class="loc-pill">' + esc(rec.location) + '</span> ยังมีกล่อง <b>' + esc(rec.part_code) + '</b> จำนวนเท่ากัน (' + esc(fmtQty(rec.qty, kdU(rec))) + ') เหลืออยู่ — ' +
        'ถ้าเป็นกล่องเดียวกับที่เพิ่งเอาออก (เช่น นับ/สแกนซ้ำ คนหนึ่งมี Lot อีกคนไม่มี) ของจริงไม่มีแล้ว ให้กด <b>เอาออกด้วย</b></p>' +
      '<p class="small muted">เพิ่งเอาออก: Lot ' + esc(rec.lot_no || '-') + ' · 👤 ' + esc(rec.scanned_by || '-') + '</p>' +
      list.map(function (r) {
        return '<div class="card-lite" data-dupc="' + esc(r.scan_id) + '"><b>' + esc(r.part_code) + '</b>' + itemLines(r) +
          '<div class="row-sub muted small"><span>' + esc(fmtWhen(r.scanned_at)) + '</span><span>👤 ' + esc(r.scanned_by) + '</span></div>' +
          '<button class="btn small warn" data-dupout="' + esc(r.scan_id) + '">📤 เอาออกด้วย (กล่องนับซ้ำ)</button></div>';
      }).join('') +
      '<div class="actions"><button class="btn" id="dupNo">ไม่ใช่ — ยังมีของจริง</button></div>');
    $('dupNo').onclick = function () { closeModal(); next(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-dupout]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-dupout'); b.disabled = true; b.textContent = 'กำลังล้าง…';
        api('outScan', id, S.user, { qty: '', reason: 'กล่องนับซ้ำ (ซ้ำกับกล่องที่เอาออกแล้ว ' + rec.scan_id + ')', job: '' }).then(function (res) {
          upsertRecent(res, false); saveRecent(); MAP.loadedAt = 0; if (isMapView()) loadMap(); refreshScanParts();
          var c = b.closest('[data-dupc]'); if (c) c.innerHTML = '✅ เอาออก ' + esc(res.part_code || '') + ' แล้ว';
          toast('📤 เอาออกกล่องนับซ้ำแล้ว', 2500);
          if (!document.querySelector('[data-dupout]:not([disabled])')) setTimeout(function () { closeModal(); next(); }, 700);
        }, function (err) { b.disabled = false; b.textContent = '📤 เอาออกด้วย (กล่องนับซ้ำ)'; toast(err.message, 3500); });
      };
    });
  }, function () { next(); });
}
// ยกเลิกการเอาออก (ทั้งกล่อง) → กล่องกลับเข้าช่องเดิม
function openUndoOutModal(rec, onDone) {
  if (!S.user) { openUserModal(); return; }
  var needPin = String(rec.out_by || '') !== String(S.user); // ของคนอื่น / เอาออกอัตโนมัติ → แอดมินเท่านั้น
  openModal('<h3>↩️ ยกเลิกการเอาออก</h3>' +
    '<div class="card-lite"><b>' + esc(rec.part_code || rec.qr_raw) + '</b> · ' + esc(fmtQty(rec.out_qty !== '' ? rec.out_qty : rec.qty, kdU(rec))) +
      '<div class="small out-text">📤 ' + esc(rec.out_by) + ' · ' + esc(rec.out_at) + ' · ' + esc(rec.out_reason) + (rec.out_job ? ' · Job ' + esc(rec.out_job) : '') + '</div></div>' +
    '<p>กล่องจะกลับเข้า <span class="loc-pill">' + esc(rec.location) + '</span> ด้วยยอดเดิม · ประวัติการเอาออกยังเก็บไว้</p>' +
    (needPin ? '<p class="small warn-text">เอาออกโดย <b>' + esc(rec.out_by || '-') + '</b> — ต้องใช้รหัสแอดมิน</p><input id="uPin" class="field" type="password" inputmode="numeric" placeholder="รหัสแอดมิน">' : '') +
    '<label>เหตุผล</label>' + ['เอาออกผิดกล่อง', 'ยังไม่ได้เบิกจริง', 'ของกลับมาที่เดิม', 'อื่นๆ'].map(function (x, i) {
      return '<label class="radio"><input type="radio" name="uWhy" value="' + esc(x) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x) + '</label>';
    }).join('') + '<input id="uNote" class="field" placeholder="รายละเอียด (ถ้ามี)">' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">↩️ ยืนยัน กลับเข้าช่อง</button></div>');
  $('mCancel').onclick = function () { if (onDone && onDone.back) onDone.back(); else closeModal(); };
  $('mOk').onclick = function () {
    var c = document.querySelector('input[name="uWhy"]:checked');
    var why = [c ? c.value : '', $('uNote').value.trim()].filter(function (x) { return x; }).join(': ');
    var pin = needPin ? $('uPin').value.trim() : '';
    if (needPin && !pin) { toast('กรุณาใส่รหัสแอดมิน'); $('uPin').focus(); return; }
    var btn = $('mOk'); btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
    api('undoOut', rec.scan_id, S.user, why, pin).then(function (res) {
      beep(true);
      upsertRecent(res, false); saveRecent();
      MAP.loadedAt = 0; if (isMapView()) loadMap();
      toast('↩️ ' + res.part_code + ' กลับเข้า ' + res.location + ' แล้ว', 3000);
      if (onDone) onDone(res); else closeModal();
    }, function (err) { beep(false); btn.disabled = false; btn.textContent = '↩️ ยืนยัน กลับเข้าช่อง'; if ($('uPin')) $('uPin').value = ''; toast(err.message, 4000); });
  };
}

function deleteRecent(id) {
  var r = findRecent(id); if (!r) return;
  var stMode = isStockScan(), syncing = stMode ? S.countSyncing : S.syncing;
  if (r.status === 'saved') {
    openDeleteModal(r, function () { r.status = 'deleted'; saveActiveRecent(); if (stMode) loadCountScans(true); refreshScanParts(); }, stMode);
    return;
  }
  if (r.status === 'pending' && syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
  // รายการที่ยังไม่ถึงเซิร์ฟเวอร์ (รอส่ง / ซ้ำ / ผิดพลาด) — ลบจากเครื่องได้เลย
  confirmModal('ลบรายการนี้ออกจากเครื่อง?', esc(r.part_code || r.qr_raw) + ' @ ' + esc(r.location) +
    '<br><span class="muted">รายการนี้ยังไม่ได้บันทึกในระบบ</span>', 'ลบออก', function () {
    if (stMode) {
      S.countRecent = S.countRecent.filter(function (x) { return x.scan_id !== id; });
      saveCountRecent(); refreshScanParts(); toast('ลบออกแล้ว');
      return;
    }
    S.recent = S.recent.filter(function (x) { return x.scan_id !== id; });
    S.photoQueue.filter(function (q) { return q.scan_id === id; }).forEach(function (q) { PhotoStore.del(q.photo_id); });
    S.photoQueue = S.photoQueue.filter(function (q) { return q.scan_id !== id; });
    storeJson('pda_photo_queue', S.photoQueue);
    saveRecent(); refreshScanParts(); toast('ลบออกแล้ว');
  });
}

var DELETE_REASONS = ['สแกนผิด Location', 'สแกนซ้ำ', 'สแกนผิดสินค้า', 'อื่นๆ'];

// รายการที่ลบไปแล้ว (ในเครื่องรู้ หรือเซิร์ฟเวอร์ตอบว่าเคยลบ) → แจ้งว่าใครลบ เมื่อไร เหตุผล
function alreadyDeletedMsg(rec, res) {
  var by = (res && res.deleted_by) || (rec && rec.deleted_by) || '', at = (res && res.deleted_at) || (rec && rec.deleted_at) || '', why = (res && res.delete_reason) || (rec && rec.delete_reason) || '';
  return '⚠ รายการนี้ถูกลบไปแล้ว' + (by ? ' โดย ' + by : '') + (at ? ' เมื่อ ' + String(at).replace('T', ' ').slice(0, 16) : '') + (why ? ' (' + why + ')' : '') + ' — ไม่ต้องลบซ้ำ';
}
function openDeleteModal(rec, onDone, isCount) {
  if (!S.user) { openUserModal(); return; }
  if (rec && (rec.status === 'deleted' || (isCount && KD.delIds && KD.delIds[String(rec.scan_id || '')]))) { beep(false); toast(alreadyDeletedMsg(rec), 4500); return; }
  openModal(
    '<h3>ลบรายการที่บันทึกแล้ว</h3>' +
    '<div class="card-lite"><b>' + esc(rec.part_code || rec.qr_raw) + '</b><br>' +
      'Location <b>' + esc(rec.location) + '</b>' + (rec.qty !== '' ? ' · ' + esc(fmtQty(rec.qty, kdU(rec))) : '') +
      '<br><span class="muted">' + esc(rec.scanned_by) + ' · ' + esc(rec.scanned_at.replace('T', ' ').slice(0, 19)) + '</span></div>' +
    '<label>เหตุผล</label><div class="reasons">' +
      DELETE_REASONS.map(function (x, i) { return '<label class="radio"><input type="radio" name="reason" value="' + esc(x) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x) + '</label>'; }).join('') +
    '</div>' +
    '<input id="reasonOther" class="field hidden" placeholder="ระบุเหตุผล">' +
    '<p class="muted small">ข้อมูลจะถูกทำเครื่องหมาย "ลบ" ในชีต (ไม่หายจริง) เพื่อตรวจสอบย้อนหลังได้</p>' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn danger" id="mOk">ยืนยันลบ</button></div>');
  Array.prototype.forEach.call(document.querySelectorAll('input[name=reason]'), function (x) {
    x.onchange = function () { $('reasonOther').classList.toggle('hidden', x.value !== 'อื่นๆ' || !x.checked); };
  });
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    var reason = document.querySelector('input[name=reason]:checked').value;
    if (reason === 'อื่นๆ') { reason = $('reasonOther').value.trim(); if (!reason) { toast('กรุณาระบุเหตุผล'); return; } }
    var btn = $('mOk'); btn.disabled = true; btn.textContent = 'กำลังลบ…';
    api(isCount ? 'deleteCountScan' : 'deleteScan', rec.scan_id, S.user, reason).then(function (res) {
      closeModal();
      if (res && res.already) { // มีคนลบไปก่อนแล้ว (อีกเครื่อง / กดซ้ำ) → แจ้ง แล้วเอาออกจากจอเหมือนลบ
        beep(false); toast(alreadyDeletedMsg(rec, res), 5000);
        if (isCount) countMarkDeleted([rec.scan_id]);
        onDone && onDone(); return;
      }
      if (isCount) countMarkDeleted([rec.scan_id]); // หายจากผัง/รายการทันที ไม่ต้องรอซิงก์
      if (isCount && res && res.countState) { setKdCount(res.countState); kdRefreshViews(); }
      toast(isCount && res && res.reopened ? 'ลบแล้ว · เปิด ' + kdPassText(res.reopened) + ' ของช่อง ' + rec.location + ' กลับเป็นยังไม่ปิด (ต้องกดนับเสร็จใหม่)' : 'ลบแล้ว', isCount && res && res.reopened ? 4500 : undefined);
      onDone && onDone();
    }, function (err) { btn.disabled = false; btn.textContent = 'ยืนยันลบ'; toast(err.message, 3500); });
  };
}

// ======================= หน้าประวัติ =======================
function renderHistory() {
  // ยังไม่ได้เลือกตัวกรองเอง → ใช้วันทำงานและกะปัจจุบัน (อัปเดตทุกครั้งที่เข้าหน้านี้ เผื่อข้ามกะ)
  // ค่าเริ่มต้น (ยังไม่ได้เลือกตัวกรองเอง) = วันทำงานวันนี้ + กะปัจจุบัน (อัปเดตทุกครั้งที่เข้าหน้านี้ เผื่อข้ามกะ)
  if (S.hist.auto) {
    var wd = workDay(), cs = currentShift(), cf = S.hist.filter;
    if (cf.dateFrom !== wd || cf.dateTo !== wd || cf.shift !== cs) { cf.dateFrom = cf.dateTo = wd; cf.shift = cs; S.hist.data = null; }
  }
  // ช่วงวันที่: 2 แบบเท่านั้น — 📅 เลือกช่วงเวลา (จากวันที่ – ถึงวันที่) / ทั้งหมด
  var f = S.hist.filter, rng = !!(f.dateFrom || f.dateTo || S.hist.range);
  $('main').innerHTML =
    '<section class="filters">' +
      '<div class="seg quick-seg span2">' + [['range', '📅 เลือกช่วงเวลา'], ['all', 'ทั้งหมด']].map(function (o) {
        return '<button type="button" data-quick="' + o[0] + '" class="' + ((o[0] === 'range') === rng ? 'active' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
      '<label class="flabel' + (rng ? '' : ' hidden') + '">จากวันที่<input type="date" id="fFrom" class="field" value="' + esc(f.dateFrom) + '"></label>' +
      '<label class="flabel' + (rng ? '' : ' hidden') + '">ถึงวันที่<input type="date" id="fTo" class="field" value="' + esc(f.dateTo) + '"></label>' +
      '<div class="seg shift-seg">' + [['', 'ทุกกะ'], ['day', '☀️ กะเช้า'], ['night', '🌙 กะดึก']].map(function (o) {
        return '<button type="button" data-shift="' + o[0] + '" class="' + (f.shift === o[0] ? 'active' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
      '<p class="muted small span2">วันทำงานตัดรอบ 08:00 – 07:59 ของอีกวัน · กะเช้า 08:00–19:59 · กะดึก 20:00–07:59 (สแกนตี 3 ของวันที่ 16 = วันที่ 15 กะดึก)</p>' +
      '<input id="fLoc" class="field" placeholder="Location (เช่น CO-01)" value="' + esc(f.location) + '">' +
      '<select id="fUser" class="field">' + userOptions(f.user) + '</select>' +
      '<div class="ac-wrap"><input id="fQ" class="field" placeholder="ค้นหา รหัส / ชื่อ / Spec / Lot (พิมพ์บางส่วนได้)" autocomplete="off" value="' + esc(f.q) + '">' +
        '<div id="fQSug" class="ac-list hidden"></div></div>' +
      '<label class="radio"><input type="checkbox" id="fDel"' + (f.includeDeleted ? ' checked' : '') + '> แสดงที่ลบ / เอาออกแล้ว</label>' +
      '<button class="btn primary" id="fGo">ค้นหา</button>' +
      '<button class="btn export-btn" id="fXlsx">⬇️ Export Excel (ตามตัวกรอง)</button>' +
    '</section>' +
    '<div id="histOut"></div>';
  $('fGo').onclick = function () {
    S.hist.filter = readHistFilter(); S.hist.auto = false;
    loadHistory();
  };
  $('fXlsx').onclick = exportExcel;
  Array.prototype.forEach.call(document.querySelectorAll('[data-shift]'), function (b) {
    b.onclick = function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-shift]'), function (x) { x.classList.toggle('active', x === b); });
      $('fGo').click();
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-quick]'), function (b) {
    b.onclick = function () {
      var q = b.getAttribute('data-quick'), on = q === 'range';
      Array.prototype.forEach.call(document.querySelectorAll('[data-quick]'), function (x) { x.classList.toggle('active', x === b); });
      $('fFrom').parentNode.classList.toggle('hidden', !on); $('fTo').parentNode.classList.toggle('hidden', !on);
      S.hist.range = on;
      if (on) { // เลือกช่วงเวลา: เริ่มที่วันทำงานวันนี้ แล้วแก้วันที่เอง
        if (!$('fFrom').value && !$('fTo').value) $('fFrom').value = $('fTo').value = workDay();
        $('fFrom').focus();
      } else { // ทั้งหมด = ทุกวัน + ทุกกะ
        $('fFrom').value = $('fTo').value = '';
        Array.prototype.forEach.call(document.querySelectorAll('[data-shift]'), function (x) { x.classList.toggle('active', x.getAttribute('data-shift') === ''); });
      }
      $('fGo').click();
    };
  });
  $('fUser').onchange = function () { $('fGo').click(); };
  // จำค่าที่เลือก/พิมพ์ไว้ทันที (ยังไม่กดค้นหาก็ไม่เด้งกลับค่าเริ่มต้นเวลาหน้าวาดใหม่)
  ['fLoc', 'fQ', 'fDel'].forEach(function (id) {
    $(id).addEventListener(id === 'fDel' ? 'change' : 'input', function () { var keep = S.hist.filter; S.hist.filter = readHistFilter(); S.hist.filter.qParts = keep.qParts; S.hist.auto = false; });
  });
  // พิมพ์วันที่ทีละหลัก (เช่น ปี 2 → 20 → 202 → 2026) ช่องวันที่ส่ง change ทุกหลัก → รอให้เป็นวันที่ครบก่อน ค่อยค้นหา (ไม่สลับ/เด้งค่า)
  function dateOk(v) { return /^\d{4}-\d\d-\d\d$/.test(v) && v >= '2020-01-01' && v <= '2099-12-31'; }
  var dateTimer = 0;
  function dateChanged() {
    clearTimeout(dateTimer);
    var a = $('fFrom').value, b = $('fTo').value;
    if ((a && !dateOk(a)) || (b && !dateOk(b))) return;
    dateTimer = setTimeout(function () { $('fGo').click(); }, 600);
  }
  $('fFrom').onchange = dateChanged; $('fTo').onchange = dateChanged;
  $('fLoc').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('fGo').click(); } });
  bindHistSuggest();
  if (S.hist.data) renderHistoryList(); else loadHistory();
}

// ช่องค้นหา: แนะนำ Lot ที่มีในระบบ (พิมพ์บางส่วนได้) + รหัสสินค้าจาก BOM
function histLotList() {
  var seen = {}, out = [];
  S.recent.forEach(function (r) { if (r.lot_no && r.status !== 'deleted' && !seen[r.lot_no]) { seen[r.lot_no] = 1; out.push([String(r.lot_no), r.part_code, 0]); } });
  S.hist.lots.forEach(function (l) { if (!seen[l[0]]) { seen[l[0]] = 1; out.push(l); } else out.forEach(function (o) { if (o[0] === l[0]) o[2] = l[2]; }); });
  return out;
}
function histSuggestList(q) {
  q = String(q || '').trim().toUpperCase(); if (!q) return [];
  var pre = [], mid = [];
  histLotList().forEach(function (l) {
    var i = l[0].toUpperCase().indexOf(q);
    if (i === 0) pre.push(l); else if (i > 0) mid.push(l);
  });
  var lots = pre.concat(mid).slice(0, 8).map(function (l) { return { kind: 'lot', value: l[0], part: l[1], n: l[2] }; });
  var parts = q.length >= 2 ? suggestParts(q, lots.length >= 6 ? 3 : 6).map(function (c) { return { kind: 'part', value: c }; }) : [];
  return lots.concat(parts);
}
function bindHistSuggest() {
  var inp = $('fQ'), box = $('fQSug'); if (!inp || !box) return;
  function hide() { box.classList.add('hidden'); box.innerHTML = ''; }
  function pick(v) { inp.value = v; hide(); $('fGo').click(); }
  function show() {
    var q = inp.value, list = histSuggestList(q);
    if (!list.length || (list.length === 1 && list[0].value.toUpperCase() === q.trim().toUpperCase())) { hide(); return; }
    box.innerHTML = list.map(function (it, i) {
      var b = it.kind === 'part' ? (window.BOM[it.value] || ['', '']) : (bomInfo(it.part) || {});
      return '<button type="button" class="ac-item' + (i === 0 ? ' active' : '') + '" data-v="' + esc(it.value) + '">' +
        (it.kind === 'lot'
          ? '<span class="ac-code"><span class="ac-kind">Lot</span> ' + markQ(it.value, q) + '</span>' +
            '<span class="ac-name">' + esc(it.part || '') + (b.name ? ' · ' + esc(b.name) : '') + (it.n ? ' · ' + it.n + ' กล่อง' : '') + '</span>'
          : '<span class="ac-code"><span class="ac-kind part">รหัส</span> ' + markQ(it.value, q) + '</span>' +
            (b[0] ? '<span class="ac-name">' + markQ(b[0], q) + '</span>' : '') + (b[1] ? '<span class="ac-spec">' + markQ(b[1], q) + '</span>' : '')) +
        '</button>';
    }).join('');
    box.classList.remove('hidden');
    Array.prototype.forEach.call(box.querySelectorAll('.ac-item'), function (b) {
      b.onmousedown = function (e) { e.preventDefault(); };
      b.onclick = function () { pick(b.getAttribute('data-v')); };
    });
  }
  function move(d) {
    var items = Array.prototype.slice.call(box.querySelectorAll('.ac-item')); if (!items.length) return false;
    var i = items.findIndex(function (x) { return x.classList.contains('active'); });
    i = (i + d + items.length) % items.length;
    items.forEach(function (x, k) { x.classList.toggle('active', k === i); });
    items[i].scrollIntoView({ block: 'nearest' });
    return true;
  }
  inp.addEventListener('input', show);
  inp.addEventListener('focus', function () { if (inp.value.trim()) show(); });
  inp.addEventListener('blur', function () { setTimeout(hide, 150); });
  inp.addEventListener('keydown', function (e) {
    var open = !box.classList.contains('hidden');
    if (e.key === 'ArrowDown' && open) { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') hide();
    else if (e.key === 'Enter') {
      e.preventDefault();
      var a = open && box.querySelector('.ac-item.active');
      // Enter = ค้นหาตามที่พิมพ์ (บางส่วนก็ได้) · เลือกรายการด้วยลูกศรแล้ว Enter = ใช้รายการนั้น
      if (a && move.used) pick(a.getAttribute('data-v')); else { hide(); $('fGo').click(); }
      move.used = false;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') move.used = true;
  });
}

// dropdown ผู้บันทึก: ทุกคน + ชื่อจากประวัติ (ล่าสุดก่อน) — ชื่อที่เลือกอยู่แต่ไม่อยู่ในรายการก็ยังแสดง
function userOptions(sel) {
  var names = S.hist.users.slice();
  if (sel && names.indexOf(sel) < 0) names.unshift(sel);
  return '<option value="">👤 ผู้บันทึก: ทุกคน</option>' + names.map(function (n) {
    return '<option value="' + esc(n) + '"' + (n === sel ? ' selected' : '') + '>' + esc(n) + '</option>';
  }).join('');
}

function readHistFilter() {
  var sh = document.querySelector('[data-shift].active');
  var from = $('fFrom').value, to = $('fTo').value;
  if (/^(19|20)\d\d-/.test(from) && /^(19|20)\d\d-/.test(to) && from > to) { var t = from; from = to; to = t; $('fFrom').value = from; $('fTo').value = to; }
  var qv = $('fQ').value.trim();
  return { qParts: bomSearch(qv), dateFrom: from, dateTo: to, shift: sh ? sh.getAttribute('data-shift') : '', location: $('fLoc').value.trim().toUpperCase(), user: $('fUser').value, userExact: true,
    q: $('fQ').value.trim(), includeDeleted: $('fDel').checked };
}

// ---------- Export Excel ----------
// ดึงทุกรายการตามตัวกรอง (ไม่จำกัด 300 แถวเหมือนหน้าจอ) แล้วสร้างไฟล์ .xlsx ในเบราว์เซอร์ด้วย SheetJS
var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
var XLSX_COLS = [
  ['scanned_at', 'วันเวลาสแกน', 19], ['work_date', 'วันทำงาน', 11], ['shift', 'กะ', 6], ['location', 'Location', 12], ['mv_type', 'การย้าย', 10], ['mv_from', 'ย้ายจาก', 12], ['part_code', 'รหัสสินค้า', 16], ['bom_name', 'Child Item Name', 32], ['bom_spec', 'Specification', 16], ['bom_org', 'Issuing Organization', 40], ['bom_wh', 'Default Issuing Warehouse', 40], ['kd_wh_part', 'คลัง Kingdee (ตาม Material code)', 40], ['lot_no', 'Lot', 13], ['pkg_ref', 'Pkg', 10],
  ['qty', 'จำนวน', 9], ['unit', 'หน่วย', 7], ['scanned_by', 'ผู้สแกน', 14], ['device', 'เครื่อง', 10],
  ['status', 'สถานะ', 9], ['photos', 'จำนวนรูป', 8],
  ['mv_wh_from', 'คลังต้นทาง', 22], ['mv_wh_to', 'คลังปลายทาง', 22], ['mv_wh_part', 'คลังของพาร์ท', 22], ['mv_wh_ok', 'ปลายทางตรงคลังพาร์ท', 12], ['mv_src', 'ที่มาของต้นทาง', 18], ['mv_by', 'ย้ายโดย', 14], ['mv_at', 'วันเวลาย้าย', 19], ['mv_note', 'เหตุผลย้าย', 20],
  ['qty_original', 'ยอดเดิม', 9],
  ['edited_by', 'แก้ไขล่าสุดโดย', 14], ['edited_at', 'แก้ไขล่าสุดเมื่อ', 19], ['edit_note', 'เหตุผลแก้ไข', 20], ['note', 'หมายเหตุ', 24],
  ['deleted_by', 'ลบโดย', 12], ['deleted_at', 'ลบเมื่อ', 19], ['delete_reason', 'เหตุผลลบ', 16],
  ['out_by', 'เอาออกโดย', 12], ['out_at', 'เอาออกเมื่อ', 19], ['out_reason', 'เหตุผลเอาออก', 20], ['out_qty', 'จำนวนที่เอาออก', 10], ['out_job', 'Job order', 18], ['qr_raw', 'QR', 40], ['scan_id', 'scan_id', 38]
];

// ชื่อผู้บันทึกที่เป็นการทดสอบ (ทดสอบระบบ, test, Test01 …) — ไม่นำไปใน Excel
var TEST_USER_RE = /test|ทดสอบ/i;
function isTestUser(name) { return TEST_USER_RE.test(String(name || '')); }

// ===== สถานะ Report / รับเข้าคลัง Kingdee (Production Report จาก Material Planner) — โหลดเฉพาะตอน Export Excel =====
var RPT_URL = 'https://somrudeebanthao09.github.io/OnHand-Inventory-Planner/ProductionExecutionSeed.js';
var RPT = null;   // { at, snap, ok, rep: { รหัส|Lot: {r, qc, sc, rc, doc, dr, t} }, prod, oh: { รหัส|Lot: [คลัง / ช่อง (จำนวน)] }, fi: { start, m: { รหัส|Lot: [เวลา, ช่อง] } } } · เก็บในหน่วยความจำ 10 นาที
function rptFetchJson_(url) {
  return fetch(url, { cache: 'default' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(function (t) { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); });
}
function loadRptIdx() {
  if (RPT && Date.now() - RPT.at < 10 * 60000) return Promise.resolve(RPT);
  if (loadRptIdx.p) return loadRptIdx.p;
  toast('กำลังโหลดข้อมูล Report / คลัง Kingdee…', 2500);
  var slot = Math.floor(Date.now() / 300000), nul = function () { return null; };
  return (loadRptIdx.p = Promise.all([
    rptFetchJson_(RPT_URL + '?t=' + slot).catch(nul),
    rptFetchJson_(KD_URL + (KD_URL.indexOf('?') < 0 ? '?' : '&') + 'x=' + slot).catch(nul),
    api('getLotFirstIn').catch(nul)
  ]).then(function (res) {
    var d = res[0], rep = {}, prod = {}, oh = {};
    if (d) {
      var mos = d.executionByMo || {};
      Object.keys(mos).forEach(function (k) {
        var m = mos[k], part = String(m.productCode || m.materialCode || '').trim(); if (!part) return;
        prod[part] = 1;
        (m.reportLots || []).forEach(function (l) {
          var lot = String(l.lotNumber || '').trim(); if (!lot) return;
          var e = rep[part + '|' + lot] || (rep[part + '|' + lot] = { r: 0, qc: 0, sc: 0, rc: 0, doc: [], dr: 0, t: '' });
          e.r += Number(l.reportQty) || 0; e.qc += Number(l.qcQty) || 0; e.sc += Number(l.scrapQty) || 0; e.rc += Number(l.receiptQty) || 0;
          if (l.docNo && e.doc.indexOf(l.docNo) < 0) e.doc.push(l.docNo);
          if (String(l.status || '') !== 'Approved') e.dr = 1;
          var t = String(l.createdAt || ''); if (t > e.t) e.t = t;
        });
      });
    }
    if (res[1] && res[1].inventory) res[1].inventory.forEach(function (r) {
      var lot = String(r.lotNumber || '').trim(), q = Number(r.onHandQty != null ? r.onHandQty : r.onHand) || 0; if (!lot || !(q > 0)) return;
      var k = String(r.partCode || r.materialCode || '').trim() + '|' + lot, l = oh[k] || (oh[k] = []);
      if (l.length < 6) l.push((r.warehouse || '-') + (r.storage ? ' / ' + r.storage : '') + ' (' + kdFmt(q) + (r.unit ? ' ' + r.unit : '') + ')' + (r.status && r.status !== 'Available' ? ' [' + r.status + ']' : ''));
    });
    if (!d) toast('โหลดข้อมูล Report ไม่ได้ — Export ต่อโดยไม่มีสถานะ Report', 3000);
    RPT = { at: Date.now(), snap: d ? d.snapshotAt || '' : '', ok: !!d, rep: rep, prod: prod, oh: res[1] ? oh : null, ohSnap: res[1] ? res[1].snapshotAt || '' : '', fi: res[2] || null };
    loadRptIdx.p = null; return RPT;
  }));
}
// สถานะของ รหัส + Lot: inKd = Kingdee มียอดของนี้ในช่อง → [ข้อความ, เลข Report]
function rptStatus(part, lot, inKd) {
  if (!RPT || !RPT.ok) return ['', ''];
  part = String(part || '').trim(); lot = String(lot || '').trim();
  if (!lot) return [inKd ? '🟢 มียอดใน Kingdee' : '⚪ ไม่มี Lot (ตรวจไม่ได้)', ''];
  var e = RPT.rep[part + '|' + lot], f = function (n) { return kdFmt(n); };
  inKd = inKd || !!(RPT.oh && RPT.oh[part + '|' + lot]);
  if (e) {
    var doc = e.doc.join(', ');
    if (e.dr && e.qc <= 0) return ['🟠 Report ยังเป็น Draft (ยังไม่อนุมัติ)', doc];
    if (e.r > 0 && e.rc >= e.r - e.sc) return ['🟢 Report แล้ว · รับเข้าคลัง Kingdee แล้ว', doc];
    if (e.qc + e.sc >= e.r) return ['🔵 Report แล้ว · QC ผ่าน · รอรับเข้าคลัง (ค้าง ' + f(Math.max(0, e.r - e.sc - e.rc)) + ')', doc];
    return ['🟣 Report แล้ว · รอ QC Confirm (ค้าง ' + f(e.r - e.qc - e.sc) + ')', doc];
  }
  if (inKd) return ['🟢 มียอดใน Kingdee (ไม่มีข้อมูล Report)', ''];
  if (RPT.prod[part]) return ['🟠 ยังไม่ Report ใน Kingdee', ''];
  return ['⚪ ไม่ใช่งานผลิต (ของซื้อ / วัตถุดิบ) หรือไม่มีข้อมูล Report', ''];
}
// หลาย Lot (เทียบระดับรหัส) → รวมสถานะที่ต่างกัน
function rptStatusLots(part, lots, inKd) {
  if (!RPT || !RPT.ok) return ['', ''];
  if (!lots.length) return rptStatus(part, '', inKd);
  var st = {}, docs = {};
  lots.forEach(function (l) { var r = rptStatus(part, l, inKd); st[r[0]] = 1; if (r[1]) r[1].split(', ').forEach(function (d) { docs[d] = 1; }); });
  return [Object.keys(st).join(' | '), Object.keys(docs).join(', ')];
}
// คลังที่อยู่ใน Kingdee ตอนนี้ / เข้า Kingdee ครั้งแรกเมื่อไร (ระบบตรวจทุก 10 นาที) / เวลากด Report → ใส่ลง row
var RPT_K = ['สถานะ Report (Kingdee)', 'เลข Report', 'คลัง Kingdee (ตาม Material code)', 'คลัง Kingdee (ตอนนี้)', 'เข้า Kingdee ครั้งแรก', 'เวลา Report'];
var RPT_W = [40, 24, 44, 44, 30, 17];
// คลังใน Kingdee ของ Material code (ไม่สน Lot) — ทุกคลังที่มีรหัสนี้ (ในช่อง + Public area) เรียงคลังที่มียอดมาก → น้อย เช่น "CK0021 FG-Autopart | CK0024 Reject" (ไม่แสดงจำนวน)
function kdPartWhText(part) {
  var rows = KD.rows || [], pub = KD.pub || [], sig = rows.length + '|' + pub.length + '|' + (KD.snapshotAt || '');
  if (kdPartWhText.sig !== sig) {
    var ix = {}; rows.concat(pub).forEach(function (r) { var c = String(r[1] || '').toUpperCase(), w = r[7] || ''; if (!c || !w) return; var o = ix[c] || (ix[c] = {}); o[w] = (o[w] || 0) + (Number(r[3]) || 0); });
    kdPartWhText.ix = ix; kdPartWhText.sig = sig;
  }
  if (!rows.length) return '';
  var o = kdPartWhText.ix[String(part || '').trim().toUpperCase()]; if (!o) return '— ไม่มีใน Kingdee';
  return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (w) { return kdPubWhShort(w); }).join(' | ');
}
function rptExtra(row, part, lots) {
  part = String(part || '').trim();
  lots = (lots || []).map(function (l) { return String(l || '').trim(); }).filter(String);
  var wh = [], fi = [], rt = [], one = lots.length > 1;
  lots.forEach(function (l) {
    var k = part + '|' + l, pre = one ? l + ': ' : '';
    if (RPT && RPT.oh) { var o = RPT.oh[k]; if (o) wh.push(pre + o.join(', ')); }
    if (RPT && RPT.fi && RPT.fi.m) {
      var f = RPT.fi.m[k];
      if (f) fi.push(pre + String(f[0]).slice(0, 16) + ' (' + f[1] + ')');
      else if (RPT.oh && RPT.oh[k] && RPT.fi.start) fi.push(pre + 'ก่อน ' + String(RPT.fi.start).slice(0, 10) + ' (ก่อนเริ่มเก็บประวัติ)');
    }
    var e = RPT && RPT.rep[k]; if (e && e.t) rt.push(pre + String(e.t).slice(0, 16));
  });
  row[RPT_K[2]] = kdPartWhText(part);
  row[RPT_K[3]] = wh.join(' | ') || (RPT && RPT.oh && lots.length ? '— ไม่มียอดใน Kingdee' : '');
  row[RPT_K[4]] = fi.join(' | ');
  row[RPT_K[5]] = rt.join(' | ');
  return row;
}
// ย้ายคอลัมน์ Report / คลัง ไปไว้ถัดจาก Lot (แก้ rows ในที่) · w = ความกว้างของคอลัมน์อื่น (ไม่รวมคอลัมน์ Report) ตามลำดับ → คืนความกว้างตามลำดับใหม่
// ใส่คอลัมน์เพิ่มต่อจากคอลัมน์ after (ทุกแถว) + แทรกความกว้างตามตำแหน่ง · คีย์ที่ขึ้นต้นด้วย _ = ข้อมูลช่วยคำนวณ ไม่ออกในไฟล์
function xpAddAfter(rows, w, after, add, addW) {
  if (!rows.length) return w;
  var ks = Object.keys(rows[0]).filter(function (k) { return RPT_K.indexOf(k) < 0 && k.charAt(0) !== '_'; }), at = ks.indexOf(after);
  rows.forEach(function (r, i) {
    var ext = at >= 0 ? add(r) : {}, o = {};
    Object.keys(r).forEach(function (k) { if (k.charAt(0) === '_') return; o[k] = r[k]; if (k === after) Object.keys(ext).forEach(function (x) { o[x] = ext[x]; }); });
    rows[i] = o;
  });
  if (at < 0) return w;
  w = (w || []).slice(); Array.prototype.splice.apply(w, [at + 1, 0].concat(addW)); return w;
}
function rptAfterLot(rows, w) {
  w = w || [];
  if (!rows.length || Object.keys(rows[0]).indexOf('Lot') < 0) return w;
  var wk = {}, j = 0; // ความกว้างตามชื่อคอลัมน์ (ลำดับเดิม ไม่นับคอลัมน์ Report)
  Object.keys(rows[0]).forEach(function (k) { if (RPT_K.indexOf(k) < 0) wk[k] = w[j++] || 12; });
  var pk = Object.keys(rows[0]).filter(function (k) { return /^Pkg\b/.test(k); }); // 'Pkg' / 'Pkg (ที่นับได้)' …
  rows.forEach(function (r, i) {
    var o = {};
    Object.keys(r).forEach(function (k) {
      if (RPT_K.indexOf(k) >= 0 || pk.indexOf(k) >= 0) return; o[k] = r[k];
      if (k === 'Lot') { pk.forEach(function (x) { if (x in r) o[x] = r[x]; }); RPT_K.forEach(function (x) { if (x in r) o[x] = r[x]; }); } // Lot · Pkg ติดกัน แล้วตามด้วยคอลัมน์ Report
    });
    rows[i] = o;
  });
  return Object.keys(rows[0]).map(function (k) { var x = RPT_K.indexOf(k); return x >= 0 ? RPT_W[x] : (wk[k] || 12); });
}
function rptSnapText() { return RPT && RPT.snap ? new Date(RPT.snap).toLocaleString('th-TH') : '(โหลดไม่ได้)'; }
function exportExcel() {
  var f = readHistFilter();
  var btn = $('fXlsx'); btn.disabled = true; btn.textContent = 'กำลังเตรียมไฟล์…';
  function done() { btn.disabled = false; btn.textContent = '⬇️ Export Excel (ตามตัวกรอง)'; }
  Promise.all([loadScriptOnce(XLSX_URL), api('listScans', Object.assign({}, f, { limit: 20000, export: true }))]).then(function (res) {
    var d = res[1];
    // ไม่ส่งออกข้อมูลทดสอบ (ผู้บันทึกชื่อมีคำว่า ทดสอบ / test)
    var all = d.rows.length;
    d.rows = d.rows.filter(function (r) { return !isTestUser(r.scanned_by); });
    var skipped = all - d.rows.length;
    if (!d.rows.length) { done(); toast(skipped ? 'มีแต่ข้อมูลทดสอบ (' + skipped + ' รายการ) — ไม่ได้ส่งออก' : 'ไม่มีข้อมูลตามตัวกรอง', 3000); return; }
    // ข้อมูลการย้าย (ย้ายในแอป · ต้นทางตาม Kingdee · ต้นทางจากหมายเหตุ) รวมไว้ในชีตรายการเลย — กรองคอลัมน์ "การย้าย" เพื่อดูเฉพาะที่ย้าย
    var SRC_TEXT = { app: 'ย้ายในแอป', kd: 'ต้นทางตาม Kingdee', note: 'ต้นทางจากหมายเหตุ', manual: 'ต้นทางเลือกเอง' }, nMove = 0;
    var rows = d.rows.slice().reverse().map(function (r) { // เก่า → ใหม่
      var o = {}, mv = histMove(r), mx = {};
      if (mv) {
        nMove++;
        var wf = whOf(String(mv.from).toUpperCase()), wt = whOf(String(mv.to).toUpperCase()), pw = whOfPart(r.part_code);
        mx = { mv_type: wf && wt && wf !== wt ? 'ย้ายคลัง' : 'ย้ายช่อง', mv_from: mv.from, mv_wh_from: wf ? kdPubWhShort(wf) : '', mv_wh_to: wt ? kdPubWhShort(wt) : '',
          mv_wh_part: pw ? kdPubWhShort(pw) : '', mv_wh_ok: pw && wt ? (pw === wt ? 'ตรง' : 'ผิดคลัง') : '', mv_src: SRC_TEXT[mv.kd ? 'kd' : mv.src || 'app'],
          mv_by: mv.by || '', mv_at: mv.at || '', mv_note: mv.note || '' };
      }
      XLSX_COLS.forEach(function (c) {
        var k = c[0], v = k.indexOf('mv_') === 0 ? mx[k] : r[k];
        if (k === 'status') v = r.status === 'deleted' ? 'ลบแล้ว' : r.status === 'out' ? 'เอาออกแล้ว' : 'ใช้งาน';
        if (k === 'photos') v = (r.photos || []).length;
        if ((k === 'pkg_ref' || k === 'lot_no') && !v && r.qr_raw) { var pq = parseQr(r.qr_raw); v = pq[k] || ''; } // รายการเก่าที่ไม่ได้เก็บ Lot/Pkg แยก → ดึงจาก QR
        if (k === 'work_date') v = shiftOf(r.scanned_at).date;
        if (k.indexOf('bom_') === 0) { var bi = bomInfo(r.part_code) || {}; v = bi[k.slice(4)] || ''; }
        if (k === 'unit') v = kdU(r);
        if (k === 'shift') v = SHIFT_TEXT[shiftOf(r.scanned_at).shift] || '';
        if (k === 'kd_wh_part') v = kdPartWhText(r.part_code);
        o[c[1]] = v === undefined || v === null ? '' : v;
      });
      return o;
    });
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(rows, { header: XLSX_COLS.map(function (c) { return c[1]; }) });
    ws['!cols'] = XLSX_COLS.map(function (c) { return { wch: c[2] }; });
    ws['!autofilter'] = { ref: ws['!ref'] };
    XLSX.utils.book_append_sheet(wb, ws, 'รายการ');

    // สรุปตามพาร์ท (เฉพาะรายการที่ใช้งาน)
    var sum = {};
    d.rows.forEach(function (r) {
      if (r.status === 'deleted' || r.status === 'out') return;
      var u = kdU(r), key = r.part_code + '|' + u;
      var s = sum[key] || (sum[key] = { part: r.part_code, unit: u, n: 0, qty: 0, locs: {} });
      s.n++; if (typeof r.qty === 'number') s.qty += r.qty; s.locs[r.location] = 1;
    });
    var srows = Object.keys(sum).sort().map(function (k) {
      var s = sum[k];
      var bi = bomInfo(s.part) || {};
      return { 'รหัสสินค้า': s.part, 'Child Item Name': bi.name || '', 'Specification': bi.spec || '', 'Issuing Organization': bi.org || '', 'Default Issuing Warehouse': bi.wh || '', 'จำนวนกล่อง': s.n, 'ยอดรวม': Math.round(s.qty * 1000) / 1000, 'หน่วย': s.unit,
               'จำนวน Location': Object.keys(s.locs).length, 'Location': Object.keys(s.locs).sort().join(', ') };
    });
    var ws2 = XLSX.utils.json_to_sheet(srows.length ? srows : [{ 'รหัสสินค้า': '(ไม่มีรายการที่ใช้งาน)' }]);
    ws2['!cols'] = [{ wch: 16 }, { wch: 32 }, { wch: 16 }, { wch: 40 }, { wch: 40 }, { wch: 11 }, { wch: 10 }, { wch: 7 }, { wch: 14 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'สรุปตามพาร์ท');

    var now = new Date();
    var range = f.dateFrom || f.dateTo ? (f.dateFrom || '…').replace(/-/g, '') + (f.dateTo && f.dateTo !== f.dateFrom ? '-' + f.dateTo.replace(/-/g, '') : '') : 'ทั้งหมด';
    var name = 'PDA-Scan_' + range + (f.shift ? '_กะ' + SHIFT_TEXT[f.shift] : '') + (f.location ? '_' + f.location : '') +
      '_' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + pad(now.getHours()) + pad(now.getMinutes()) + '.xlsx';
    XLSX.writeFile(wb, name);
    done();
    toast('ดาวน์โหลด ' + d.rows.length + ' รายการ' + (nMove ? ' · ย้าย ' + nMove + ' รายการ (กรองคอลัมน์ การย้าย)' : '') + (skipped ? ' · ไม่รวมข้อมูลทดสอบ ' + skipped + ' รายการ' : '') + (all < d.total ? ' (ตัดที่ 20,000 แถว)' : ''), 3500);
  }, function (err) { done(); toast(err.message === 'load failed' ? 'โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)' : err.message, 3500); });
}

function loadHistory() {
  S.hist.loading = true; S.hist.error = ''; renderHistoryList();
  // ยอด Kingdee + ผัง (ยอดรวมในช่องของแอป) สำหรับสถานะ "ตรงกับ Kingdee"
  if (!KD.loading && (!KD.loadedAt || Date.now() - KD.loadedAt > KD_TTL)) loadKd();
  if (!MAP.loading && (!MAP.items.length || Date.now() - (MAP.loadedAt || 0) > 60000)) loadMap();
  api('listScans', Object.assign({ limit: 300 }, S.hist.filter)).then(function (d) {
    S.online = true; S.hist.data = d; S.hist.loading = false;
    if (d.lots) { S.hist.lots = d.lots; storeJson('pda_lots', d.lots); }
    if (d.users && d.users.join('|') !== S.hist.users.join('|')) {
      S.hist.users = d.users; storeJson('pda_users', d.users);
      if ($('fUser')) $('fUser').innerHTML = userOptions($('fUser').value);
    }
    renderHistoryList(); refreshHeader();
  }, function (err) {
    if (err.network) S.online = false;
    S.hist.loading = false; S.hist.error = err.message; renderHistoryList(); refreshHeader();
  });
}

// เทียบรายการในประวัติกับยอด Kingdee: ช่อง + รหัส (+ Lot ถ้าเทียบระดับ Lot) · ยอดรวมในช่องของแอป = ทุกกล่องของรหัส/Lot นี้ในช่อง (ผัง)
function histKd(r, x) {
  var part = String(r.part_code || ''), loc = String(r.location || ''); if (!part || !loc || !KD.rows.length) return null;
  var P = part.toUpperCase(), lot = String(r.lot_no || ''), useLot = KD.mode === 'lot' && !!lot;
  var b = (x || kdCompute()).bins[loc], y = b && b.keys.filter(function (k) { return String(k.part).toUpperCase() === P && (!useLot || String(k.lot || '') === lot); })[0];
  if (y && y.eq) return { st: 'ok', y: y };
  if (y && y.k) return { st: 'diff', y: y };
  var other = {};
  KD.rows.forEach(function (k) { if (k[0] !== loc && String(k[1]).toUpperCase() === P && (!useLot || String(k[2]) === lot)) other[k[0]] = 1; });
  var o = Object.keys(other).sort();
  if (o.length) return { st: 'other', locs: o };
  // ไม่มีในช่องไหนเลย → ดู Public area (รับเข้า Kingdee แล้วแต่ยังไม่ได้ย้ายเข้าช่อง) ก่อนสรุปว่า "ยังไม่มีใน Kingdee"
  var pq = 0, pu = '', pw = {};
  (KD.pub || []).concat(KD.pubX || []).forEach(function (k) {
    if (String(k[1]).toUpperCase() !== P || (useLot && String(k[2]) !== lot)) return;
    pq += Number(k[3]) || 0; pu = pu || k[4]; if (k[7]) pw[k[7]] = 1;
  });
  return pq ? { st: 'pub', q: pq, unit: pu, whs: Object.keys(pw) } : { st: 'none' };
}
function histKdHtml(r, x) {
  var k = histKd(r, x); if (!k) return '';
  if (k.st === 'ok') return '<div class="hkd ok">✅ ตรงกับ Kingdee แล้ว <span class="muted">(' + esc(r.location) + ' · ' + kdFmt(k.y.k.q) + ' ' + esc(k.y.k.unit) + ')</span></div>';
  if (k.st === 'diff') return '<div class="hkd diff">🟡 Kingdee มีที่ ' + esc(r.location) + ' แต่ยอดไม่ตรง — Kingdee ' + kdFmt(k.y.k.q) + ' · แอป ' + (k.y.a ? kdFmt(k.y.a.q) : '0') + ' ' + esc(k.y.k.unit) + '</div>';
  if (k.st === 'other') return '<div class="hkd other">📦 Kingdee ยังอยู่ช่องอื่น: ' + k.locs.slice(0, 4).map(esc).join(', ') + (k.locs.length > 4 ? ' …' : '') + '</div>';
  if (k.st === 'pub') return '<div class="hkd pub">📥 Kingdee ยังอยู่ Public area <span class="muted">(' + kdFmt(k.q) + ' ' + esc(k.unit) + (k.whs.length ? ' · ' + k.whs.map(kdPubWhShort).map(esc).join(', ') : '') + ')</span> — ยังไม่ได้ย้ายเข้าช่องใน Kingdee</div>';
  return '<div class="hkd none">⚪ ยังไม่มีใน Kingdee</div>';
}
// ประวัติการย้าย: ย้ายในแอป (location_original → location) หรือ ย้ายจากช่องตาม Kingdee (หมายเหตุตอนบันทึก)
function histMove(r) {
  if (!r) return null;
  if (r.location_original && r.location_original !== r.location)
    return { from: r.location_original, to: r.location, by: r.edited_by || '', at: r.edited_at || '', note: r.edit_note || '', kd: false };
  var m = /ย้ายจาก (\S+) \(ต้นทาง(ตาม Kingdee|เลือกเอง)\)/.exec(String(r.note || ''));
  if (m && m[1] !== r.location) return { from: m[1], to: r.location, by: r.scanned_by || '', at: r.scanned_at || '', note: '', kd: m[2] !== 'เลือกเอง', src: m[2] === 'เลือกเอง' ? 'manual' : '' };
  // กรอกเองแล้วเขียนช่องเดิมไว้ในหมายเหตุ (เช่น "ไม่มี QR code, CA-02-03B" หรือ "CA-02-02B~~CA-07-03B") → ถือเป็นย้ายจากช่องนั้น
  var cur = String(r.location || '').toUpperCase(), src = '';
  (String(r.note || '').toUpperCase().match(/[A-Z]{1,3}\d*-\d{1,3}-\d{1,3}[A-Z]?/g) || []).some(function (c) { if (c !== cur && LOCATION_SET[c]) { src = c; return true; } return false; });
  if (src) return { from: src, to: r.location, by: r.scanned_by || '', at: r.scanned_at || '', note: '', src: 'note' };
  return null;
}
function histMoveHtml(mv, part) {
  if (!mv) return '';
  var wf = whOf(String(mv.from).toUpperCase()), wt = whOf(String(mv.to).toUpperCase()), pw = whOfPart(part);
  function wtag(w) { return w ? '<span class="hmv-wh" style="color:' + whColor(w) + ';border-color:' + whColor(w) + '">' + esc(whShort(w)) + '</span>' : ''; }
  var cross = wf && wt && wf !== wt;
  return '<div class="hmove' + (cross ? ' cross' : '') + '"><div class="hmv-t">🔁 <b>' + (cross ? 'ย้ายคลัง' : 'ย้ายช่อง') + '</b>' + (mv.kd ? ' <span class="small muted">(ต้นทางตาม Kingdee)</span>' : mv.src === 'note' ? ' <span class="small muted">(ต้นทางจากหมายเหตุ)</span>' : mv.src === 'manual' ? ' <span class="small muted">(ต้นทางเลือกเอง)</span>' : '') +
    (pw && wt ? (wt === pw ? ' <span class="small ok-text">✔ ตรงคลังพาร์ท</span>' : ' <span class="small warn-text">⚠ ปลายทางผิดคลังพาร์ท</span>') : '') + '</div>' +
    '<div class="hmv-r"><span class="hmv-s"><span class="loc-pill">' + esc(mv.from) + '</span>' + wtag(wf) + '</span><span class="hmv-a">➜</span>' +
      '<span class="hmv-s"><span class="loc-pill new">' + esc(mv.to) + '</span>' + wtag(wt) + '</span></div>' +
    '<div class="small muted">' + [mv.by ? '👤 ' + esc(mv.by) : '', mv.at ? esc(String(mv.at).replace('T', ' ').slice(0, 16)) : '', mv.note ? '📝 ' + esc(mv.note) : ''].filter(String).join(' · ') + '</div></div>';
}
function renderHistoryList() {
  var el = $('histOut'); if (!el) return;
  if (S.hist.loading) { el.innerHTML = '<div class="center muted pad">กำลังโหลด…</div>'; return; }
  if (S.hist.error) { el.innerHTML = '<div class="msg err">' + esc(S.hist.error) + '</div>'; return; }
  var d = S.hist.data; if (!d) { el.innerHTML = ''; return; }
  var head = '<div class="stats"><div><b>' + d.total + '</b><span>รายการ</span></div><div><b>' + d.partCount + '</b><span>รหัสสินค้า</span></div>' +
    '<div><b>' + d.locationCount + '</b><span>Location</span></div></div>';
  if (!d.rows.length) { el.innerHTML = head + '<div class="empty-list muted">ไม่พบรายการ</div>'; return; }
  var mvN = 0, mvX = 0;
  d.rows.forEach(function (r) { var mv = histMove(r); if (!mv) return; mvN++; var a = whOf(String(mv.from).toUpperCase()), b = whOf(String(mv.to).toUpperCase()); if (a && b && a !== b) mvX++; });
  if (mvN || S.hist.onlyMove) head += '<div class="hist-mv-bar"><button type="button" class="btn small' + (S.hist.onlyMove ? ' primary' : '') + '" id="hOnlyMove">🔁 ' + (S.hist.onlyMove ? 'แสดงทั้งหมด' : 'ดูเฉพาะที่ย้าย') + '</button>' +
    '<span class="small">ย้าย <b>' + mvN + '</b> รายการ' + (mvX ? ' · ข้ามคลัง <b>' + mvX + '</b>' : '') + '</span></div>';
  if (KD.rows.length) {
    var hs = { ok: 0, diff: 0, other: 0, pub: 0, none: 0 };
    var kx = kdCompute(); d.rows.forEach(function (r) { if (r.status === 'deleted' || r.status === 'out') return; var k = histKd(r, kx); if (k) hs[k.st]++; });
    head += '<div class="small hist-kd-sum">เทียบ Kingdee (ยอด ณ ' + esc(fmtWhen(kdSnapText())) + '): <span class="hkd ok">✅ ตรง ' + hs.ok + '</span> <span class="hkd diff">🟡 ยอดไม่ตรง ' + hs.diff + '</span> <span class="hkd other">📦 Kingdee อยู่ช่องอื่น ' + hs.other + '</span> <span class="hkd pub">📥 Kingdee ยังอยู่ Public ' + hs.pub + '</span> <span class="hkd none">⚪ Kingdee ยังไม่มี ' + hs.none + '</span></div>';
  } else head += '<div class="small muted">' + (KD.loading ? '⏳ กำลังดึงยอด Kingdee เพื่อเทียบ…' : 'ยังไม่มียอด Kingdee สำหรับเทียบ') + '</div>';
  var kx0 = KD.rows.length ? kdCompute() : null; // คำนวณครั้งเดียวต่อการวาด (kdCompute สร้าง key ด้วย JSON.stringify)
  var shownRows = S.hist.onlyMove ? d.rows.filter(function (r) { return histMove(r); }) : d.rows;
  el.innerHTML = head + (d.rows.length < d.total ? '<p class="muted small">แสดง ' + d.rows.length + ' รายการล่าสุด</p>' : '') +
    (!shownRows.length ? '<div class="empty-list muted">ไม่มีรายการที่ย้ายในช่วงนี้</div>' : '') +
    shownRows.map(function (r) {
      var isOut = r.status === 'out', del = r.status === 'deleted' || isOut;
      return '<div class="row ' + (isOut ? 'st-out' : del ? 'st-deleted' : '') + '">' +
        '<div class="row-main">' +
          '<div class="row-top">' + partLink(r, true) + (isOut ? '<span class="tag out">เอาออกแล้ว</span>' : del ? '<span class="tag deleted">ลบแล้ว</span>' : '') + '</div>' +
          (del ? '' : histKdHtml(r, kx0)) +
          histMoveHtml(histMove(r), r.part_code) +
          itemLines(r, qtyChip(r, !del, 'data-hqty'), locChip(r, !del, 'data-hloc')) +
          '<div class="row-sub muted small"><span>👤 ' + esc(r.scanned_by) + '</span><span>' + esc(r.scanned_at) + '</span>' + photoChip(r.scan_id, r) +
            (shiftOf(r.scanned_at).shift ? '<span class="shift-tag ' + shiftOf(r.scanned_at).shift + '">กะ' + SHIFT_TEXT[shiftOf(r.scanned_at).shift] + '</span>' : '') + '</div>' +
          (isOut ? '<div class="row-sub small out-text">📤 เอาออกโดย ' + esc(r.out_by) + ' · ' + esc(r.out_at) + ' · ' + esc(r.out_reason) +
              (r.out_qty !== '' ? ' · ' + esc(fmtQty(r.out_qty, kdU(r))) : '') + (r.out_job ? ' · Job <b>' + esc(r.out_job) + '</b>' : '') + '</div>'
            : del ? '<div class="row-sub muted small">ลบโดย ' + esc(r.deleted_by) + ' · ' + esc(r.deleted_at) + ' · ' + esc(r.delete_reason) + '</div>' : '') +
        '</div>' +
        (isOut ? '<div class="row-actions"><button class="btn small" data-hundo="' + esc(r.scan_id) + '" title="ยกเลิกการเอาออก">↩️</button></div>' : '') +
        (del ? '' : '<div class="row-actions"><button class="btn small" data-cam="' + esc(r.scan_id) + '" aria-label="ถ่ายรูป">📷</button>' +
          '<button class="btn small warn" data-hout="' + esc(r.scan_id) + '">ออก</button>' +
          '<button class="btn small danger" data-hdel="' + esc(r.scan_id) + '">ลบ</button></div>') +
      '</div>';
    }).join('');
  bindPhotoButtons(el, function (id) { return d.rows.filter(function (x) { return x.scan_id === id; })[0] || null; });
  bindTimelineLinks(el);
  if ($('hOnlyMove')) $('hOnlyMove').onclick = function () { S.hist.onlyMove = !S.hist.onlyMove; renderHistoryList(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-hloc]'), function (b) {
    b.onclick = function () { editHistoryLocation(d.rows.filter(function (x) { return x.scan_id === b.getAttribute('data-hloc'); })[0]); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-hqty]'), function (b) {
    b.onclick = function () { editHistoryQty(d.rows.filter(function (x) { return x.scan_id === b.getAttribute('data-hqty'); })[0]); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-hundo]'), function (b) {
    b.onclick = function () { openUndoOutModal(d.rows.filter(function (x) { return x.scan_id === b.getAttribute('data-hundo'); })[0], function () { closeModal(); loadHistory(); }); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-hout]'), function (b) {
    b.onclick = function () { openOutModal(d.rows.filter(function (x) { return x.scan_id === b.getAttribute('data-hout'); })[0], function () { loadHistory(); }); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-hdel]'), function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-hdel');
      var rec = d.rows.filter(function (x) { return x.scan_id === id; })[0];
      openDeleteModal(rec, function () {
        var local = findRecent(id); if (local) { local.status = 'deleted'; saveRecent(); }
        loadHistory();
      });
    };
  });
}

// ======================= Modals =======================
// locked = ปิดด้วยการแตะพื้นหลังไม่ได้ (ใช้กับหน้ากรอกชื่อที่บังคับ)
function openModal(html, locked) {
  var m = $('modal');
  m.innerHTML = '<div class="sheet">' + html + '</div>';
  m.classList.remove('hidden');
  sheetX(m, locked);
  m._openedAt = Date.now();
  // กันแตะทะลุ: หลังเปลี่ยนหน้าต่าง ช่วง 0.6 วินาทีแรกไม่รับการแตะใดๆ ในหน้าต่างใหม่ (ปุ่มหรือพื้นหลัง)
  // เช่น แตะ "ยืนยันเอาออก" แล้วนิ้ว/คลิกซ้ำไปโดนปุ่ม "ตั้งเป็น Location ปัจจุบัน" ที่ขึ้นมาตรงตำแหน่งเดิม → เด้งไปหน้าสแกน
  if (!m._guard) {
    m._guard = true;
    m.addEventListener('click', function (e) { if (Date.now() - (m._openedAt || 0) < 600) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  m.onclick = function (e) { if (e.target === m && !locked) closeModal(); };
  adminFillPins(m);
}
// ===== โหมดแอดมินแบบรวม (ปุ่ม 🔒 ที่หัวแอป): ใส่รหัสครั้งเดียว → ทุกหน้าต่างที่ถามรหัสแอดมินจะใส่ให้เองและซ่อนช่องรหัส =====
// จำไว้ในแท็บนี้ (sessionStorage) · ออกเองเมื่อไม่ได้ใช้ ADMIN_IDLE_MS · เซิร์ฟเวอร์ยังตรวจรหัสทุกครั้งเหมือนเดิม
var ADMIN_IDLE_MS = 2 * 3600000;
function adminOn() {
  var t = 0; try { t = Number(sessionStorage.getItem('pda_admin_until')) || 0; } catch (e) {}
  return t > Date.now();
}
function adminTouch() { try { sessionStorage.setItem('pda_admin_until', String(Date.now() + ADMIN_IDLE_MS)); } catch (e) {} }
function adminSet(on) {
  try { if (on) adminTouch(); else sessionStorage.removeItem('pda_admin_until'); } catch (e) {}
  if (!on) { HT.mode = false; HT.sel = {}; HT.pin = ''; htBarRemove(); }
  render();
}
function adminToggle() {
  if (adminOn()) { confirmModal('🔓 ออกจากโหมดแอดมิน?', 'เครื่องมือแอดมินจะกลับมาถามรหัสทุกครั้ง', 'ออกจากโหมดแอดมิน', function () { adminSet(false); toast('ออกจากโหมดแอดมินแล้ว'); }); return; }
  adminAsk(function () { toast('🔓 เข้าโหมดแอดมินแล้ว', 2500); });
}
function adminAsk(then) {
  openModal('<h3>🔒 เข้าโหมดแอดมิน</h3><p class="small muted">ใส่รหัสครั้งเดียว ใช้เครื่องมือแอดมินได้ทุกอย่างโดยไม่ต้องใส่รหัสซ้ำ (ความสูงช่อง · รอบนับ · ย้าย/แก้รายการนับ ฯลฯ) · ออกเองเมื่อไม่ได้ใช้ 2 ชั่วโมง</p>' +
    '<label>🔒 รหัสแอดมิน</label><input id="admInPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="admInOk">เข้าโหมดแอดมิน</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  function go() {
    if ($('admInPin').value.trim() !== ADMIN_PIN) { beep(false); toast('รหัสแอดมินไม่ถูกต้อง', 2500); $('admInPin').value = ''; $('admInPin').focus(); return; }
    closeModal(); adminSet(true); if (then) then();
  }
  $('admInOk').onclick = go;
  $('admInPin').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  setTimeout(function () { if ($('admInPin')) $('admInPin').focus(); }, 50);
}
function adminFillPins(root) {
  if (!adminOn()) return;
  var pins = root.querySelectorAll('input[type="password"][id$="Pin"]:not(#admInPin)');
  if (!pins.length) return;
  adminTouch();
  Array.prototype.forEach.call(pins, function (inp) {
    inp.value = ADMIN_PIN; inp.style.display = 'none';
    var lb = inp.parentNode && inp.parentNode.tagName === 'LABEL' ? inp.parentNode : (inp.previousElementSibling && inp.previousElementSibling.tagName === 'LABEL' ? inp.previousElementSibling : null);
    if (lb) lb.style.display = 'none';
    var note = document.createElement('div'); note.className = 'adm-note small'; note.textContent = '🔓 โหมดแอดมิน — ใส่รหัสให้แล้ว';
    inp.parentNode.insertBefore(note, lb && lb !== inp.parentNode ? lb : inp);
  });
}
// ปุ่ม ✕ มุมขวาบน (ติดอยู่ด้านบนแม้เลื่อนดูรายการยาว) → กดปุ่ม "ปิด" ของหน้าต่างนั้น (ให้งานตอนปิดทำงานครบ เช่น ปิดกล้อง)
// หน้าต่างที่ล็อกไว้ (ต้องเลือกก่อน) แสดง ✕ เฉพาะเมื่อมีปุ่มปิดอยู่แล้ว
function sheetCloseBtn(sh) {
  var b = sh.querySelector('#mCancel, #camClose');
  if (b) return b;
  return Array.prototype.filter.call(sh.querySelectorAll('.actions button'), function (x) { return x.textContent.trim() === 'ปิด'; })[0] || null;
}
function sheetX(m, locked) {
  var sh = m.querySelector('.sheet'); if (!sh || sh.querySelector('.sheet-x')) return;
  if (locked && !sheetCloseBtn(sh)) return;
  var x = document.createElement('button');
  x.type = 'button'; x.className = 'sheet-x'; x.setAttribute('aria-label', 'ปิด'); x.textContent = '✕';
  x.onclick = function (e) {
    e.stopPropagation();
    var b = sheetCloseBtn(sh);
    if (b && !b.disabled) b.click(); else if (!locked) closeModal();
  };
  sh.insertBefore(x, sh.firstChild);
}
function closeModal() {
  var m = $('modal'); m.classList.add('hidden'); m.innerHTML = '';
  setTimeout(focusScan, 50);
}

function confirmModal(title, body, okText, onOk) {
  openModal('<h3>' + title + '</h3><p>' + body + '</p>' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn danger" id="mOk">' + esc(okText) + '</button></div>');
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () { closeModal(); onOk(); };
}

// ถ้ายังไม่มีชื่อ = บังคับกรอก: ไม่มีปุ่มยกเลิก ปิดไม่ได้จนกว่าจะใส่ชื่อ
// ชื่อที่ใช้ไม่ได้: ว่าง, สั้นกว่า 2 ตัว, หรือมีแต่ 0 / - / . / _ / ช่องว่าง (เช่น "0" ที่ใช้ปิดชื่อหลังเลิกงาน)
function validName(v) {
  v = String(v || '').trim();
  return v.length >= 2 && !/^[0\-._\s]+$/.test(v);
}

// ถ้ายังไม่มีชื่อ = บังคับกรอก: ไม่มีปุ่มยกเลิก ปิดไม่ได้จนกว่าจะใส่ชื่อ
function openUserModal() {
  var required = !S.user;
  openModal('<h3>' + (required ? 'กรุณากรอกชื่อก่อนเริ่มใช้งาน' : 'ชื่อผู้สแกน') + '</h3>' +
    '<p class="muted small">ใช้บันทึกว่าใครเป็นคนสแกน / แก้ยอด / ลบ (จำไว้ในเครื่องนี้)</p>' +
    '<input id="uName" class="field big" placeholder="ชื่อ หรือ รหัสพนักงาน" autocomplete="off" value="' + esc(S.user) + '">' +
    '<div class="actions">' + (required ? '' : '<button class="btn" id="mCancel">ยกเลิก</button>') +
    '<button class="btn primary" id="mOk">' + (required ? 'เริ่มใช้งาน' : 'บันทึก') + '</button></div>' +
    (required ? '' : '<hr class="sep"><button class="btn danger logout-btn" id="uLogout">🚪 จบงาน (ออกจากระบบ)</button>' +
      '<p class="muted small center">คนถัดไปต้องกรอกชื่อของตัวเองก่อนสแกน</p>'), required);
  var inp = $('uName'); setTimeout(function () { inp.focus(); }, 50);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('mOk').click(); } });
  if ($('mCancel')) $('mCancel').onclick = closeModal;
  if ($('uLogout')) $('uLogout').onclick = logout;
  $('mOk').onclick = function () {
    var v = inp.value.trim();
    if (!validName(v)) { toast('กรุณาใส่ชื่อหรือรหัสพนักงานของตัวเอง (อย่างน้อย 2 ตัว ห้ามใช้ 0)', 3000); inp.focus(); return; }
    S.user = v; store('pda_user', v); closeModal(); render();
  };
}

// จบงาน: ล้างชื่อ + รายการที่ยังไม่ได้กดบันทึก → คนถัดไปต้องกรอกชื่อใหม่ (รายการรอส่งยังส่งต่อด้วยชื่อคนเดิม)
function logout() {
  var who = S.user;
  S.user = ''; store('pda_user', null);
  setDraft(null);
  S.msg = null;
  closeModal();
  render();
  openUserModal();
  toast('จบงานแล้ว (' + who + ')');
}

function appLink() { return location.origin + location.pathname; }

function loadScriptOnce(src) {
  loadScriptOnce.cache = loadScriptOnce.cache || {};
  if (!loadScriptOnce.cache[src]) loadScriptOnce.cache[src] = new Promise(function (res, rej) {
    var sc = document.createElement('script'); sc.src = src; sc.onload = res;
    sc.onerror = function () { delete loadScriptOnce.cache[src]; rej(new Error('load failed')); };
    document.head.appendChild(sc);
  });
  return loadScriptOnce.cache[src];
}

function renderLinkQr(el) {
  var url = appLink();
  loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js').then(function () {
    var qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
    el.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }, function () { el.textContent = 'สร้าง QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต) — ใช้ลิงก์ด้านล่างแทน'; });
}

function openSettings() {
  openModal('<h3>ตั้งค่า</h3>' +
    '<label>ลิงก์เว็บ — ให้เครื่องอื่นสแกน QR นี้เพื่อเปิดใช้งาน</label>' +
    '<div id="sQr" class="qr-box muted small">กำลังสร้าง QR…</div>' +
    '<div class="qr-url"><code>' + esc(appLink()) + '</code><button class="btn small" id="sCopy">คัดลอก</button></div>' +
    '<label>ชื่อเครื่อง (เช่น TN28-01)</label><input id="sDev" class="field" value="' + esc(S.device) + '">' +
    '<label>API URL (Apps Script /exec)</label><input id="sUrl" class="field" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(store('pda_api_url') || '') + '">' +
    '<p class="muted small">เว้นว่าง = ใช้ค่าใน js/config.js' + (window.PDA_CONFIG.API_URL ? '' : ' (ยังไม่ได้ตั้ง)') + '</p>' +
    '<p class="muted small">เวอร์ชัน v' + esc(APP_VERSION) + ' <button class="btn small" id="sUpd">🔄 เช็คเวอร์ชันใหม่</button></p>' +
    '<div class="actions wrap"><button class="btn" id="sTest">ทดสอบเชื่อมต่อ</button><button class="btn" id="sClear">ล้างรายการที่ส่งแล้ว</button>' + (adminOn() ? '<button class="btn" id="sGeo">📍 พื้นที่ใช้งาน (GPS)</button><button class="btn" id="sUsers">👥 จัดการผู้ใช้</button>' : '') + '</div>' +
    (adminOn() ? '' : '<p class="muted small">📍 พื้นที่ใช้งาน (GPS) · 👥 จัดการผู้ใช้ — เฉพาะแอดมิน (เข้าโหมดแอดมิน 🔒 ที่หัวแอปก่อน)</p>') +
    '<div id="sOut" class="muted small"></div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button><button class="btn primary" id="mOk">บันทึก</button></div>');
  function apply() {
    S.device = $('sDev').value.trim(); store('pda_device', S.device || null);
    store('pda_api_url', $('sUrl').value.trim() || null);
  }
  $('sUpd').onclick = function () {
    var btn = this; btn.disabled = true; btn.textContent = 'กำลังเช็ค…';
    fetch('version.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.version && d.version !== APP_VERSION) { updateReady = d.version; doUpdateReload(); }
      else { btn.disabled = false; btn.textContent = '✅ เป็นเวอร์ชันล่าสุดแล้ว'; }
    }, function () { btn.disabled = false; btn.textContent = 'เช็คไม่ได้ (ต่อเน็ตก่อน)'; });
  };
  $('sTest').onclick = function () {
    apply(); $('sOut').textContent = 'กำลังทดสอบ…';
    api('ping').then(function (d) { S.online = true; $('sOut').textContent = '✔ เชื่อมต่อได้ เวลาเซิร์ฟเวอร์ ' + d.time; refreshHeader(); flush(); },
      function (err) { $('sOut').textContent = '✖ ' + err.message; });
  };
  if ($('sUsers')) $('sUsers').onclick = function () { if (window.openUserAdmin) openUserAdmin(); };
  if ($('sGeo')) $('sGeo').onclick = function () { if (window.openGeoSettings) openGeoSettings(); };
  $('sClear').onclick = function () {
    S.recent = S.recent.filter(function (r) { return r.status === 'pending'; });
    saveRecent(); refreshScanParts(); $('sOut').textContent = 'ล้างแล้ว (คงรายการรอส่งไว้)';
  };
  renderLinkQr($('sQr'));
  $('sCopy').onclick = function () {
    var url = appLink();
    var done = function () { toast('คัดลอกลิงก์แล้ว'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt('คัดลอกลิงก์', url); });
    else prompt('คัดลอกลิงก์', url);
  };
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () { apply(); closeModal(); toast('บันทึกแล้ว'); flush(); };
}

// ---------- เลือก Location ----------
var LOC_TREE = (function () {
  var tree = {};
  (window.LOCATIONS || []).forEach(function (code) {
    var m = code.match(/^([A-Z0-9]+)-(\d+)-(.+)$/), m2 = !m && (code.match(/^([A-Z0-9]+)-(\d+)$/) || code.match(/^([A-Z])(\d+)$/)); // MB-01 / CL-01 / A01 = โซนที่ไม่มีแถว
    var zone = m ? m[1] : m2 ? m2[1] : 'อื่นๆ', rack = m ? m[2] : '*';
    tree[zone] = tree[zone] || {};
    (tree[zone][rack] = tree[zone][rack] || []).push(code);
  });
  return tree;
})();

// opts (ไม่บังคับ): { current, title, onPick(code) } — ไม่ส่ง = เปลี่ยน Location ปัจจุบันของเครื่อง
function openLocationPicker(opts) {
  opts = opts && typeof opts.onPick === 'function' ? opts : null;
  var curLoc = opts ? (opts.current || '') : S.location;
  var cur = (curLoc || '').match(/^([A-Z0-9]+)-(\d+)-/), cur2 = !cur && ((curLoc || '').match(/^([A-Z0-9]+)-\d+$/) || (curLoc || '').match(/^([A-Z])\d+$/));
  var zones = Object.keys(LOC_TREE);
  var st = { zone: cur ? cur[1] : cur2 ? cur2[1] : zones[0], rack: cur ? cur[2] : cur2 ? '*' : null, q: '' };
  openModal('<h3>' + esc(opts && opts.title || 'เลือก Location') + '</h3>' +
    '<input id="locQ" class="field" placeholder="พิมพ์ค้นหา เช่น CO-01-05" autocomplete="off">' +
    '<div id="locBody"></div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  $('locQ').addEventListener('input', function () { st.q = this.value.trim().toUpperCase(); draw(); });
  $('locQ').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    var exact = asLocation(this.value);
    if (exact) choose(exact);
  });

  function choose(code) {
    if (locLocked(code)) { beep(false); toast(lockedLocMsg(code), 3500); return; }   // อยู่ในหน้าต่างเลือก ไม่ปิด ให้เลือกช่องอื่นต่อ
    if (opts) { closeModal(); opts.onPick(code); return; }
    closeModal(); setLocation(code); beep(true); setMsg('ok', '📍 Location: <b>' + esc(code) + '</b>');
  }

  function draw() {
    var body = $('locBody'); var html = '';
    if (st.q) {
      var hits = (window.LOCATIONS || []).filter(function (c) { return c.indexOf(st.q) >= 0; }).slice(0, 80);
      html = hits.length ? '<div class="grid">' + hits.map(function (c) { return btn(c, c); }).join('') + '</div>' : '<div class="muted pad">ไม่พบ</div>';
    } else {
      html += '<div class="seg">' + zones.map(function (z) { return '<button data-zone="' + z + '" class="' + (z === st.zone ? 'active' : '') + '">' + z + '</button>'; }).join('') + '</div>';
      var racks = Object.keys(LOC_TREE[st.zone] || {});
      html += '<div class="seg">' + racks.map(function (r) { return '<button data-rack="' + r + '" class="' + (r === st.rack ? 'active' : '') + '">' + st.zone + (r === '*' ? ' ทั้งหมด' : '-' + r) + '</button>'; }).join('') + '</div>';
      if (st.rack && LOC_TREE[st.zone][st.rack]) {
        html += '<div class="grid">' + LOC_TREE[st.zone][st.rack].map(function (c) { return btn(c, st.rack === '*' ? c.slice(st.zone.length).replace(/^-/, '') : c.split('-').slice(2).join('-')); }).join('') + '</div>';
      } else html += '<div class="muted pad center">เลือกแถว (Rack)</div>';
    }
    body.innerHTML = html;
    Array.prototype.forEach.call(body.querySelectorAll('[data-zone]'), function (b) { b.onclick = function () { st.zone = b.getAttribute('data-zone'); st.rack = null; draw(); }; });
    Array.prototype.forEach.call(body.querySelectorAll('[data-rack]'), function (b) { b.onclick = function () { st.rack = b.getAttribute('data-rack'); draw(); }; });
    Array.prototype.forEach.call(body.querySelectorAll('[data-loc]'), function (b) { b.onclick = function () { choose(b.getAttribute('data-loc')); }; });
  }
  function btn(code, label) { return '<button data-loc="' + esc(code) + '" class="' + (code === curLoc ? 'active' : '') + '">' + esc(label) + '</button>'; }
  draw();
}

// ======================= สแกนด้วยกล้อง (โทรศัพท์) =======================
// ลำดับตัวอ่าน: 1) ตัวอ่านในเบราว์เซอร์ (Android Chrome / iPhone ที่เปิด Shape Detection API) → 2) zxing (WebAssembly) → 3) jsQR
// อ่านภาพต่อเนื่องทุกเฟรม · ขอภาพ 1920×1080 · อ่านเฉพาะกรอบกลางจอแบบเต็มความละเอียด · ซูม/โฟกัส/ไฟฉาย ถ้าเครื่องรองรับ
var ZXING_URL = 'https://cdn.jsdelivr.net/npm/barcode-detector@2.2.2/dist/es/pure.min.js';
var JSQR_URL = 'js/vendor/jsqr.js?v=2'; // jsQR ในเครื่อง (เปิดส่วนภายในให้ตัวกู้ QR ใช้)
var PARTIALQR_URL = 'js/partialqr.js?v=4';
var SCAN_FORMATS = ['qr_code', 'code_128', 'code_39', 'ean_13', 'data_matrix'];
var CROP_RATIO = 0.7; // ขนาดกรอบกลางจอ (สัดส่วนของด้านสั้น)
var IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function firstValue(r) { return r && r.length ? r[0].rawValue : null; }

// ตัวอ่านแต่ละตัว: { name, label, src: 'video' | 'full' | 'crop', detect(src) → Promise<text|null> }
function makeNativeEngine() {
  if (!(window.BarcodeDetector && window.BarcodeDetector.getSupportedFormats)) return Promise.reject(new Error('no native'));
  return window.BarcodeDetector.getSupportedFormats().then(function (f) {
    if (f.indexOf('qr_code') < 0) throw new Error('no qr');
    var d = new window.BarcodeDetector({ formats: SCAN_FORMATS.filter(function (x) { return f.indexOf(x) >= 0; }) });
    // iPhone (ฟีเจอร์ทดลอง): ส่งเป็นภาพนิ่ง (canvas) เผื่ออ่านจาก video ไม่ได้
    return { name: 'native', label: IS_IOS ? 'Apple' : 'เบราว์เซอร์', src: IS_IOS ? 'full' : 'video',
             detect: function (src) { return d.detect(src).then(firstValue); } };
  });
}
function makeZxingEngine() {
  return import(ZXING_URL).then(function (m) {
    var d = new m.BarcodeDetector({ formats: SCAN_FORMATS });
    return { name: 'zxing', label: 'zxing', src: 'crop', detect: function (src) { return d.detect(src).then(firstValue); } };
  });
}
function makeJsqrEngine() {
  return loadScriptOnce(JSQR_URL).then(function () {
    return { name: 'jsqr', label: 'jsQR', src: 'crop', detect: function (src) {
      var g = src.getContext('2d', { willReadFrequently: true });
      var r = window.jsQR(g.getImageData(0, 0, src.width, src.height).data, src.width, src.height, { inversionAttempts: 'attemptBoth' });
      return Promise.resolve(r && r.data ? r.data : null);
    } };
  });
}

// ตัวกู้ QR มุมขาด (ป้ายพิมพ์ตกขอบ): หาสี่เหลี่ยมมุมที่เหลือ 2 มุม → คำนวณมุมที่หาย → ให้ Error Correction ของ QR กู้ข้อมูล
// ใช้ CPU มากกว่า → เว้นระยะตามเวลาที่ใช้จริง (อย่างน้อย 250 ms) และย่อภาพไม่เกิน 480 px
function makePartialEngine() {
  return loadScriptOnce(JSQR_URL).then(function () { return loadScriptOnce(PARTIALQR_URL); }).then(function () {
    if (!window.jsQR || !window.jsQR._i || !window.decodePartialQR) throw new Error('no partial');
    var last = 0, gap = 250, cv = document.createElement('canvas');
    return { name: 'partial', label: 'กู้ QR', src: 'crop', detect: function (src) {
      var now = Date.now(); if (now - last < gap) return Promise.resolve(null); last = now;
      var k = Math.min(1, 480 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k);
      cv.width = w; cv.height = h;
      var g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
      var r = window.decodePartialQR(window.jsQR, g.getImageData(0, 0, w, h).data, w, h);
      gap = Math.max(250, (Date.now() - now) * 3); // เครื่องช้า → เว้นนานขึ้น กล้องไม่หน่วง
      return Promise.resolve(r && r.data ? r.data : null);
    } };
  });
}

// ตัวอ่านป้ายงอ/พับตรงมุมกล่อง (js/bentqr.js ใน js/qrworker.js): QR ที่หักเป็นสองระนาบหรือโค้ง ซึ่งตัวอ่านปกติอ่านไม่ได้
// ใช้ CPU มาก → ทำในเธรดแยก ไม่รอผล (คืน null ทันที ผลมาเฟรมถัดไป) · เริ่มหลังเปิดกล้อง 1.5 วินาที (ป้ายปกติอ่านได้ก่อนแล้ว)
function makeBentEngine() {
  if (!window.Worker) return Promise.reject(new Error('no worker'));
  var wk = null, busy = false, found = null, sid = 0, start = 0, seq = 0, cv = document.createElement('canvas');
  function worker() {
    if (wk) return wk;
    wk = new Worker('js/qrworker.js?v=' + APP_VERSION);
    wk.onmessage = function (e) { busy = false; if (e.data && e.data.data && e.data.id === sid) found = e.data.data; };
    wk.onerror = function () { busy = false; };
    return wk;
  }
  return Promise.resolve({ name: 'bent', label: 'ป้ายงอ', src: 'crop',
    reset: function () { sid = ++seq; found = null; start = Date.now(); },
    detect: function (src) {
      if (found) { var t = found; found = null; return Promise.resolve(t); }
      if (busy || Date.now() - start < 1500) return Promise.resolve(null);
      var k = Math.min(1, 720 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k);
      cv.width = w; cv.height = h;
      var g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
      var buf = g.getImageData(0, 0, w, h).data.buffer;
      busy = true; worker().postMessage({ id: sid, w: w, h: h, buf: buf }, [buf]);
      return Promise.resolve(null);
    } });
}

// Android ที่มีตัวอ่านในเบราว์เซอร์ → ใช้ตัวนั้นตัวเดียว
// iPhone / อื่นๆ → zxing (สำรอง jsQR) และถ้ามีตัวอ่าน Apple ให้สลับใช้คู่กันทุกเฟรม (ตัวทดลองอาจอ่านไม่ได้)
function getDetectors() {
  if (getDetectors.p) return getDetectors.p;
  getDetectors.p = makeNativeEngine().catch(function () { return null; }).then(function (nat) {
    var part = makePartialEngine().catch(function () { return null; });
    var bent = makeBentEngine().catch(function () { return null; });
    if (nat && !IS_IOS) return Promise.all([part, bent]).then(function (pb) { return [nat, pb[0], pb[1]].filter(Boolean); });
    return Promise.all([makeZxingEngine().catch(function () { return makeJsqrEngine(); }).catch(function () { return null; }), part, bent]).then(function (zz) {
      var z = zz[0], list = [nat, z, zz[1], zz[2]].filter(Boolean);
      if (!list.length) throw new Error('โหลดตัวอ่าน QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต)');
      return list;
    });
  });
  getDetectors.p.catch(function () { getDetectors.p = null; });
  return getDetectors.p;
}

var camCanvas = null;
var camCropSide = 0; // ด้านของกรอบเล็งในหน่วยพิกเซลของภาพกล้อง (คำนวณจากกรอบที่เห็นบนจอ)
var camLuma = -1;    // ความสว่างเฉลี่ยในกรอบ (0–255) — ใช้เตือนแสงน้อย
// แต่ละเฟรมสลับวิธีเตรียมภาพ เพื่อให้อ่านได้ทั้งตอนภาพชัด / เบลอ / แสงน้อย:
// 0 = กรอบกลางเต็มความละเอียด · 1 = กรอบกลางย่อครึ่ง (ภาพเบลอ/สั่น ย่อแล้วขอบ QR คมขึ้น)
// 2 = ย่อครึ่ง + เร่งความต่างสี (แสงน้อย ภาพหม่น) · 3 = ทั้งภาพ (เผื่อ QR อยู่นอกกรอบ)
function grabVariant(src, v) {
  if (v === 3) return grabFrame(src, true);
  var c = grabFrame(src, false, v === 0 ? 1 : 0.5);
  if (c && v === 2) stretchContrast(c);
  return c;
}
// ยืดช่วงความสว่าง (ตัด 2% มืดสุด/สว่างสุด) → ขาวดำชัดขึ้นตอนแสงน้อย + วัดความสว่างเฉลี่ย
function stretchContrast(c) {
  var g = c.getContext('2d', { willReadFrequently: true }), img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  var hist = new Uint32Array(256), n = d.length / 4, sum = 0, i, y;
  for (i = 0; i < d.length; i += 4) { y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = y; hist[y]++; sum += y; }
  camLuma = sum / n;
  var lo = 0, hi = 255, acc = 0, cut = n * 0.02;
  while (lo < 255 && (acc += hist[lo]) < cut) lo++;
  acc = 0; while (hi > 0 && (acc += hist[hi]) < cut) hi--;
  if (hi - lo < 8) return;
  var lut = new Uint8ClampedArray(256), k = 255 / (hi - lo);
  for (i = 0; i < 256; i++) lut[i] = (i - lo) * k;
  for (i = 0; i < d.length; i += 4) { y = lut[d[i]]; d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(img, 0, 0);
}
// ตัดกรอบกลางภาพ (scale = อัตราย่อ) · full = ทั้งภาพ ย่อไม่เกิน 1280
function grabFrame(src, full, scale) {
  var w = src.videoWidth || src.width, h = src.videoHeight || src.height;
  if (!w || !h) return null;
  var sx = 0, sy = 0, sw = w, sh = h, ow, oh;
  if (full) { var k = Math.min(1, 1280 / Math.max(w, h)); ow = Math.round(w * k); oh = Math.round(h * k); }
  else {
    var side = camCropSide || Math.round(Math.min(w, h) * CROP_RATIO);
    sx = Math.round((w - side) / 2); sy = Math.round((h - side) / 2); sw = sh = side;
    ow = oh = Math.round(Math.min(side, 1000) * (scale || 1));
  }
  camCanvas = camCanvas || document.createElement('canvas');
  camCanvas.width = ow; camCanvas.height = oh;
  camCanvas.getContext('2d', { willReadFrequently: true }).drawImage(src, sx, sy, sw, sh, 0, 0, ow, oh);
  return camCanvas;
}

function openCameraScanner(onResult, opts) {
  opts = opts || {};
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเปิดผ่าน https)', 3500); return;
  }
  var canCont = !!opts.onEach;
  openModal('<h3>สแกนด้วยกล้อง</h3>' +
    (canCont ? '<div class="cam-mode"><label class="cam-switch"><input type="checkbox" id="camCont"' + (store('pda_cam_cont') === '1' ? ' checked' : '') + '>' +
      '<span class="cam-switch-ui"></span>🔁 สแกนต่อเนื่อง</label><span class="small">' + esc(opts.locLabel || 'Location') + ': <span class="loc-pill" id="camLoc"></span></span></div>' : '') +
    '<div class="cam-wrap" id="camWrap"><video id="camV" playsinline muted autoplay></video><div class="cam-frame" id="camFrame"></div>' +
      '<div class="cam-flash" id="camFlash"></div><div class="cam-count hidden" id="camCount"></div></div>' +
    '<div class="cam-tools" id="camTools"></div>' +
    '<p class="center small" id="camHint">กำลังเปิดกล้อง…</p>' +
    (canCont ? '<div class="cam-log" id="camLog"></div>' : '') +
    '<p class="muted small center" id="camInfo"></p>' +
    '<div class="actions"><button class="btn hidden" id="camType">⌨ พิมพ์ข้อความใต้ QR</button><button class="btn" id="camClose">ปิด</button></div>', true);
  var video = $('camV'), stream = null, done = false, track = null;
  var log = [], saved = 0, lastText = '', lastAt = 0, ready = false;
  function stop() { done = true; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); }
  function cont() { return canCont && $('camCont') && $('camCont').checked; }
  $('camClose').onclick = function () {
    stop(); closeModal(); if (opts.onClose) opts.onClose();
    if (saved) toast(opts.doneText ? opts.doneText(saved) : 'บันทึกจากกล้อง ' + saved + ' รายการ', 2500);
  };
  // สแกนไม่ติด (ป้ายงอตรงมุมกล่อง / ยับ / ขาด) → พิมพ์ข้อความที่พิมพ์ไว้ข้าง QR แทน (เป็นข้อความเดียวกับใน QR) แล้วทำงานเหมือนสแกนได้
  $('camType').onclick = function () {
    stop();
    openModal('<h3>⌨ พิมพ์ข้อความใต้ QR</h3><p class="small muted">พิมพ์ตามตัวหนังสือที่อยู่ข้าง QR บนป้าย ให้ครบทุกตัว รวมเครื่องหมาย <b>*</b> เช่น <b>6001ZZ00096*2026121708*24*0001</b></p>' +
      '<input id="camTxt" class="field big" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="รหัส*ล็อต*จำนวน*แพ็ค">' +
      '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">ใช้ข้อความนี้</button></div>');
    var inp = $('camTxt'); setTimeout(function () { inp.focus(); }, 50);
    $('mCancel').onclick = closeModal;
    function go() {
      var v = inp.value.replace(/\s+/g, '').toUpperCase();
      if (!v) { beep(false); inp.focus(); return; }
      closeModal(); onResult(v);
    }
    $('mOk').onclick = go;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  };
  function hint() {
    var el = $('camHint'); if (!el || !ready) return;
    el.innerHTML = cont()
      ? opts.contHint || '<b>โหมดต่อเนื่อง:</b> สแกน QR Location ก่อน แล้วสแกนกล่องต่อกันได้เลย — <b>บันทึกอัตโนมัติ</b> ไม่ต้องกดบันทึก'
      : 'เล็ง QR ให้อยู่ในกรอบ' + (IS_IOS ? ' · <b>ถือห่างประมาณ 20–30 ซม.</b>' : '');
  }
  function renderCont() {
    if (!canCont) return;
    var on = cont();
    $('camWrap').classList.toggle('cont', on);
    var cl = opts.locText ? opts.locText() : S.location;
    if ($('camLoc')) { $('camLoc').textContent = cl || 'ยังไม่เลือก'; $('camLoc').classList.toggle('none', !cl); }
    var c = $('camCount'); if (c) { c.textContent = '✔ ' + saved; c.classList.toggle('hidden', !on || !saved); }
    var el = $('camLog');
    if (el) el.innerHTML = on ? (log.length ? log.slice(0, 6).map(function (r, i) {
      return '<div class="cam-log-row ' + r.cls + (i === 0 ? ' new' : '') + '">' + r.html + '</div>';
    }).join('') : '<div class="muted small center">ยังไม่มีรายการ</div>') : '';
    $('camClose').textContent = on && saved ? (opts.doneText ? 'เสร็จ' : 'เสร็จ (บันทึก ' + saved + ' รายการ)') : 'ปิด';
    hint();
  }
  if (canCont) $('camCont').onchange = function () { store('pda_cam_cont', this.checked ? '1' : '0'); renderCont(); };
  renderCont();
  function flash(cls) {
    var f = $('camFlash'); if (!f) return;
    f.className = 'cam-flash ' + cls; void f.offsetWidth; f.classList.add('on');
  }

  var cam = navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false
  });
  Promise.all([cam, getDetectors()]).then(function (res) {
    stream = res[0];
    var engines = res[1].map(function (e) { e.frames = 0; e.hits = 0; e.errors = 0; e.fails = 0; e.lastErr = ''; if (e.reset) e.reset(); return e; });
    if (done) { stop(); return; }
    track = stream.getVideoTracks()[0];
    video.srcObject = stream;
    return video.play().then(function () {
      sizeFrame();
      setupCamTools(track);
      ready = true; hint();
      var all = engines.slice(), n = 0, lastInfo = 0;
      // ข้อมูลวินิจฉัย: ตัวอ่าน · จำนวนเฟรมที่อ่าน · ข้อผิดพลาด
      function info(force) {
        var now = Date.now(); if (!force && now - lastInfo < 500) return; lastInfo = now;
        var el = $('camInfo'); if (!el) return;
        el.innerHTML = video.videoWidth + '×' + video.videoHeight + ' · ' + all.map(function (e) {
          var off = engines.indexOf(e) < 0;
          return '<span class="' + (off ? 'eng-off' : '') + '">' + esc(e.label) + ' ' + e.frames + ' เฟรม' +
            (e.errors ? ' · ผิดพลาด ' + e.errors + (e.lastErr ? ' (' + esc(String(e.lastErr).slice(0, 60)) + ')' : '') : '') +
            (off ? ' · ปิดแล้ว' : '') + '</span>';
        }).join(' | ');
      }
      info(true);
      // อ่านไม่ได้นานเกิน 4 วินาที → แนะนำวิธีแก้ (แสงน้อย = เปิดไฟฉาย)
      var startAt = Date.now(), tipShown = '';
      function lowLightTip() {
        if (Date.now() - startAt > 4000 && $('camType')) $('camType').classList.remove('hidden');
        var el = $('camHint'); if (!el || cont()) return;
        var dark = camLuma >= 0 && camLuma < 80, slow = Date.now() - startAt > 4000, torch = $('camTorch');
        var tip = dark && torch ? 'dark' : slow ? 'slow' : '';
        if (tip === tipShown) return; tipShown = tip;
        if (torch) torch.classList.toggle('pulse', tip === 'dark' && !torch.classList.contains('active'));
        if (tip === 'dark') el.innerHTML = '🌙 <b>แสงน้อย</b> — กด <b>🔦 ไฟฉาย</b> แล้วถือให้นิ่ง';
        else if (tip === 'slow') el.innerHTML = 'ยังอ่านไม่ได้: <b>ถือให้นิ่ง</b> · ถอยออกเล็กน้อยให้ภาพชัด' + (torch ? ' · ที่มืดให้เปิด <b>🔦 ไฟฉาย</b>' : '') + ' · ให้ QR อยู่กลางกรอบ' +
          '<br>📦 <b>ป้ายงอตรงมุมกล่อง:</b> เอียงกล้องไปทางสันมุม ให้เห็นป้ายสองด้านเท่า ๆ กัน หรือใช้นิ้วรีดป้ายให้เรียบ · ยังไม่ได้ กด <b>⌨ พิมพ์ข้อความใต้ QR</b>';
        if (tip === 'slow' && $('camType')) $('camType').classList.remove('hidden'); // แสดงแล้วไม่ซ่อนอีก
        else hint();
      }
      function next() {
        if (done) return;
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(function () { tick(); });
        else requestAnimationFrame(tick);
      }
      function tick() {
        if (done) return;
        var e = engines[n++ % engines.length];
        var src = e.src === 'video' ? video : e.src === 'full' ? grabFrame(video, true) : grabVariant(video, e.frames % 4);
        if (!src) { next(); return; }
        e.frames++;
        e.detect(src).then(function (text) {
          e.fails = 0;
          if (done) return;
          if (text) {
            e.hits++;
            if (cont()) { onCont(text); return; }
            stop(); closeModal(); onResult(text); return;
          }
          info(); lowLightTip(); next();
        }, function (err) {
          e.errors++; e.fails++; e.lastErr = (err && (err.message || err.name)) || String(err);
          // ผิดพลาดติดกัน 5 ครั้ง → เลิกใช้ตัวนี้ (ถ้ายังมีตัวอื่นเหลือ)
          if (e.fails >= 5 && engines.length > 1) engines.splice(engines.indexOf(e), 1);
          info(true); setTimeout(next, 50);
        });
      }
      // โหมดต่อเนื่อง: QR เดิมที่ยังอยู่หน้ากล้องไม่นับซ้ำ (ต้องหายไปจากกล้องอย่างน้อย 2.5 วินาที) · พักสั้นๆ หลังอ่านได้
      function onCont(text) {
        var now = Date.now();
        if (text === lastText && now - lastAt < 2500) { lastAt = now; setTimeout(next, 120); return; }
        lastText = text; lastAt = now;
        var r = opts.onEach(text);
        if (r) {
          log.unshift(r); if (log.length > 30) log.pop();
          if (r.cls === 'ok' || r.cls === 'warn') saved++;
          flash(r.cls === 'err' ? 'err' : r.cls === 'loc' ? 'loc' : 'ok');
          renderCont();
        }
        setTimeout(next, 700);
      }
      next();
    });
  }).catch(function (err) {
    cam.then(function (s) { s.getTracks().forEach(function (t) { t.stop(); }); }, function () {});
    stop();
    var name = err && err.name;
    var msg = name === 'NotAllowedError' ? 'ไม่ได้รับอนุญาตให้ใช้กล้อง — กดอนุญาตกล้องที่แถบที่อยู่ของเบราว์เซอร์แล้วลองใหม่'
      : name === 'NotFoundError' ? 'ไม่พบกล้องในเครื่องนี้'
      : 'เปิดกล้องไม่ได้: ' + ((err && (err.message || err.name)) || err);
    if ($('camHint')) $('camHint').textContent = msg; else toast(msg, 4000);
  });

  // กรอบเล็งกลางกล่องกล้อง + แปลงขนาดกรอบเป็นพิกเซลของภาพกล้อง (video ใช้ object-fit: cover → ภาพถูกขยายเท่ากันรอบจุดกลาง)
  function sizeFrame() {
    var f = $('camFrame'), wrap = video.parentNode; if (!f || !wrap) return;
    var W = wrap.clientWidth, H = wrap.clientHeight, vw = video.videoWidth, vh = video.videoHeight;
    var side = Math.round(Math.min(W, H) * CROP_RATIO);
    f.style.width = f.style.height = side + 'px';
    if (vw && vh && W && H) {
      var scale = Math.max(W / vw, H / vh);
      camCropSide = Math.min(Math.round(side / scale), vw, vh);
    }
  }
  camCropSide = 0; camLuma = -1;
  video.addEventListener('loadedmetadata', sizeFrame);
  video.addEventListener('resize', sizeFrame);
  window.addEventListener('resize', function onR() { if (done) { window.removeEventListener('resize', onR); return; } sizeFrame(); });
}

// ซูม / โฟกัสต่อเนื่อง / ไฟฉาย — แสดงเฉพาะที่เครื่องและเบราว์เซอร์รองรับ
function setupCamTools(track) {
  var box = $('camTools'); if (!box || !track || !track.getCapabilities) return;
  var caps = {};
  try { caps = track.getCapabilities() || {}; } catch (e) { return; }
  if (caps.focusMode && caps.focusMode.indexOf('continuous') >= 0) {
    track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
  }
  var html = '';
  var zooms = [];
  if (caps.zoom && caps.zoom.max > caps.zoom.min) {
    zooms = [1, 1.5, 2, 3].filter(function (z) { return z >= caps.zoom.min && z <= caps.zoom.max; });
    if (zooms.length > 1) html += zooms.map(function (z) { return '<button class="btn small" data-zoom="' + z + '">' + z + 'x</button>'; }).join('');
  }
  if (caps.torch) html += '<button class="btn small" id="camTorch">🔦 ไฟฉาย</button>';
  box.innerHTML = html;
  function setZoom(z) {
    track.applyConstraints({ advanced: [{ zoom: z }] }).then(function () {
      store('pda_cam_zoom', String(z));
      Array.prototype.forEach.call(box.querySelectorAll('[data-zoom]'), function (b) { b.classList.toggle('active', Number(b.getAttribute('data-zoom')) === z); });
    }, function () {});
  }
  if (zooms.length > 1) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-zoom]'), function (b) { b.onclick = function () { setZoom(Number(b.getAttribute('data-zoom'))); }; });
    var saved = Number(store('pda_cam_zoom'));
    setZoom(zooms.indexOf(saved) >= 0 ? saved : (zooms.indexOf(1.5) >= 0 ? 1.5 : zooms[0]));
  }
  var torchOn = false;
  if ($('camTorch')) $('camTorch').onclick = function () {
    torchOn = !torchOn;
    track.applyConstraints({ advanced: [{ torch: torchOn }] }).catch(function () {});
    $('camTorch').classList.toggle('active', torchOn);
    if (torchOn) $('camTorch').classList.remove('pulse');
  };
}

// ======================= หน้ากรอกเอง =======================
var manualSrc = null; // QR ที่ใช้เติมฟอร์ม (ถ้ารหัส/Lot/Pkg ไม่ถูกแก้ จะใช้ QR เดิมเพื่อกันบันทึกซ้ำ)
var UNITS = ['EA', 'KG', 'm', 'roll', 'box', 'set'];
var NOTE_PRESETS = ['ไม่มี QR code', 'ไม่รู้จำนวน', 'งานตัวอย่าง'];
var NOTE_NOQTY = 'ไม่รู้จำนวน';
function manualNotePicks() {
  return Array.prototype.filter.call(document.querySelectorAll('#mfNoteList input:checked'), function (c) { return true; }).map(function (c) { return c.value; });
}
function manualNoteText() {
  var t = $('mfNote') ? $('mfNote').value.trim() : '';
  return manualNotePicks().concat(t ? [t] : []).join(', ');
}
function renderNoteSel() {
  var el = $('mfNoteSel'); if (!el) return;
  var p = manualNotePicks();
  el.className = p.length ? '' : 'muted';
  el.innerHTML = p.length ? p.map(function (n) { return '<span class="note-chip">' + esc(n) + '</span>'; }).join('') : 'เลือกหมายเหตุ (ได้หลายข้อ)';
  if ($('mfQty')) $('mfQty').placeholder = p.indexOf(NOTE_NOQTY) >= 0 ? 'เว้นว่างได้' : '';
}
function bindManualNote() {
  var dd = $('mfNoteDd'), list = $('mfNoteList');
  dd.onclick = function (e) { e.stopPropagation(); list.classList.toggle('hidden'); dd.classList.toggle('open', !list.classList.contains('hidden')); };
  list.addEventListener('click', function (e) { e.stopPropagation(); });
  list.addEventListener('change', renderNoteSel);
  document.addEventListener('click', function close() {
    if (!document.body.contains(list)) { document.removeEventListener('click', close); return; }
    list.classList.add('hidden'); dd.classList.remove('open');
  });
  renderNoteSel();
}

function renderManual() {
  $('main').innerHTML =
    '<section class="card-form">' +
      '<div class="sec-title"><span>กรอกข้อมูลเอง</span><button class="btn small" id="mfCam">📸 สแกนเติมข้อมูล</button></div>' +
      '<label>Location *</label><button class="btn loc-pick" id="mfLoc"></button>' +
      '<label>รหัสสินค้า *</label>' +
      '<div class="ac-wrap"><input id="mfPart" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="พิมพ์รหัส / ชื่อ / Spec หรือสแกนป้าย">' +
        '<div id="mfSug" class="ac-list hidden" role="listbox"></div></div>' +
      '<div id="mfPartInfo" class="ac-info"></div>' +
      '<div class="grid2">' +
        '<div><label>Lot</label><input id="mfLot" class="field" autocomplete="off" spellcheck="false"></div>' +
        '<div><label>Package</label><input id="mfPkg" class="field" autocomplete="off" spellcheck="false"></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div><label>จำนวน *</label><input id="mfQty" class="field big-num" inputmode="decimal" autocomplete="off"></div>' +
        '<div><label>หน่วย</label><select id="mfUnit" class="field">' + UNITS.map(function (u) { return '<option>' + u + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<label>หมายเหตุ</label>' +
      '<div class="note-wrap"><button type="button" class="field note-dd" id="mfNoteDd" aria-haspopup="listbox"><span id="mfNoteSel" class="muted">เลือกหมายเหตุ (ได้หลายข้อ)</span><span class="note-caret">▾</span></button>' +
        '<div id="mfNoteList" class="note-list hidden" role="listbox" aria-multiselectable="true">' + NOTE_PRESETS.map(function (n) {
          return '<label class="note-opt"><input type="checkbox" value="' + esc(n) + '"> ' + esc(n) + '</label>';
        }).join('') + '</div></div>' +
      '<input id="mfNote" class="field" autocomplete="off" maxlength="150" placeholder="พิมพ์หมายเหตุเพิ่มเติม (ถ้ามี)">' +
      '<div class="draft-photo"><button type="button" class="btn small" id="mfPhoto">📷 ถ่ายรูปแนบ</button> <span id="mfPhotoChip"></span></div>' +
      '<div class="actions"><button class="btn" id="mfClear">ล้าง</button><button class="btn primary save-btn" id="mfSave">💾 บันทึก</button></div>' +
    '</section>' +
    '<div id="msg"></div>' +
    '<div id="sync"></div>' +
    '<section><div class="sec-title"><span>รายการล่าสุด (เครื่องนี้)</span><span id="count" class="muted"></span></div>' +
    '<div id="recent"></div></section>';
  S.msg = null;
  renderManualLoc();
  $('mfLoc').onclick = openLocationPicker;
  $('mfCam').onclick = function () { openCameraScanner(fillManualFromScan); };
  var part = $('mfPart');
  part.addEventListener('keydown', function (e) {
    var sug = $('mfSug'), open = sug && !sug.classList.contains('hidden');
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); moveSuggest(e.key === 'ArrowDown' ? 1 : -1); return; }
    if (e.key === 'Escape') { hideSuggest(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (looksLikeScan(part.value)) { hideSuggest(); fillManualFromScan(part.value); return; }
    var act = open && sug.querySelector('.ac-item.active');
    if (act) { pickSuggest(act.getAttribute('data-code')); return; }
    hideSuggest(); $('mfQty').focus();
  });
  part.addEventListener('input', function () { showSuggest(part.value); updatePartInfo(); });
  part.addEventListener('focus', function () { if (part.value.trim().length >= 2) showSuggest(part.value); });
  part.addEventListener('blur', function () { setTimeout(hideSuggest, 200); });
  part.addEventListener('change', function () { if (looksLikeScan(part.value)) { hideSuggest(); fillManualFromScan(part.value); } updatePartInfo(); });
  $('mfQty').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveManual(); } });
  $('mfClear').onclick = function () { clearManual(); part.focus(); };
  $('mfSave').onclick = saveManual;
  $('mfPhoto').onclick = function () { if (!manualPh.sid) manualPh.sid = uid(); pickPhoto(manualPh.sid, true, manualPh.row); };
  renderManualPhoto();
  bindManualNote();
  renderMsg(); renderSync(); renderRecent();
}

function looksLikeScan(v) { v = String(v || ''); return v.indexOf('*') >= 0 || v.charAt(0) === '{' || /:\s*\S+\|/.test(v) || !!asLocation(v); }

function renderManualLoc() {
  var el = $('mfLoc'); if (!el) return;
  el.innerHTML = S.location ? '📍 <b>' + esc(S.location) + '</b> <span class="muted small">แตะเพื่อเปลี่ยน</span>' : '📍 เลือก Location';
  el.classList.toggle('warn', !S.location);
}

function setUnit(u) {
  var sel = $('mfUnit'); if (!sel || !u) return;
  var hit = Array.prototype.filter.call(sel.options, function (o) { return o.value.toUpperCase() === String(u).toUpperCase(); })[0];
  if (!hit) { hit = new Option(u, u); sel.appendChild(hit); }
  sel.value = hit.value;
}
// หน้ากรอกเอง: รหัสที่รู้หน่วยจาก BOM → ใส่ให้และล็อก · ไม่รู้ → เลือกเองได้
function manualUnitByBom(part) {
  var sel = $('mfUnit'); if (!sel) return;
  var u = kdUnitOf(part);
  if (u) setUnit(u); else if (sel.disabled) setUnit('EA');
  sel.disabled = !!u; sel.title = u ? 'หน่วยตาม BOM' : '';
}

function fillManualFromScan(raw) {
  var chk = checkScan(raw);
  if (!chk.text) return;
  if (chk.error) { beep(false); setMsg('err', '❌ ' + esc(chk.error)); return; }
  var loc = asLocation(chk.text);
  if (loc && locLocked(loc)) { setLocation(loc); return; }
  if (loc) {
    setLocation(loc); beep(true);
    if (asLocation($('mfPart').value)) $('mfPart').value = '';
    setMsg('ok', '📍 Location: <b>' + esc(loc) + '</b>');
    return;
  }
  var p = parseQr(chk.text);
  $('mfPart').value = p.part_code; $('mfLot').value = p.lot_no; $('mfPkg').value = p.pkg_ref; updatePartInfo();
  $('mfQty').value = p.qty === '' ? '' : String(p.qty);
  if (!kdUnitOf(p.part_code)) setUnit(p.unit);
  manualSrc = { qr_raw: p.qr_raw, part_code: p.part_code, lot_no: p.lot_no, pkg_ref: p.pkg_ref };
  beep(true);
  setMsg('warn', 'เติมข้อมูลจาก QR แล้ว — ตรวจสอบ/แก้ไข แล้วกด <b>บันทึก</b>');
  var q = $('mfQty'); q.focus(); q.select();
}

// รูปแนบของหน้ากรอกเอง (ก่อนกดบันทึก): scan_id ล่วงหน้า + row จำลองเก็บรหัสรูป
var manualPh = { sid: null, row: { photos: [] } };
function renderManualPhoto() {
  var el = $('mfPhotoChip'); if (!el) return;
  el.innerHTML = manualPh.sid ? photoChip(manualPh.sid, manualPh.row) : '';
  bindPhotoButtons(el, function () { return manualPh.row; });
  var b = $('mfPhoto'); if (b) b.textContent = manualPh.row.photos.length ? '📷 ถ่ายเพิ่ม' : '📷 ถ่ายรูปแนบ';
}
function manualPhReset(dropQueued) {   // dropQueued = ล้างฟอร์ม → ทิ้งรูปที่ยังไม่ได้ผูกกับรายการ
  if (dropQueued && manualPh.sid) {
    var sid = manualPh.sid;
    S.photoQueue.filter(function (q) { return q.scan_id === sid && !(S.photoSyncing && S.photoQueue[0] === q); }).forEach(function (q) { PhotoStore.del(q.photo_id); delete S.photoCache[q.photo_id]; });
    S.photoQueue = S.photoQueue.filter(function (q) { return q.scan_id !== sid || (S.photoSyncing && S.photoQueue[0] === q); });
    storeJson('pda_photo_queue', S.photoQueue);
  }
  manualPh = { sid: null, row: { photos: [] } };
  renderManualPhoto();
}
function clearManual(keepPhotos) {
  if (!keepPhotos) manualPhReset(true);
  ['mfPart', 'mfLot', 'mfPkg', 'mfQty', 'mfNote'].forEach(function (id) { if ($(id)) $(id).value = ''; });
  Array.prototype.forEach.call(document.querySelectorAll('#mfNoteList input'), function (c) { c.checked = false; });
  renderNoteSel();
  manualSrc = null;
  hideSuggest(); updatePartInfo();
}

// ---------- เดารหัสสินค้าจาก BOM + Kingdee (หน้ากรอกเอง / ช่องสแกนตอนนับสต๊อก) ----------
// BOM หลายตัวไม่มี Spec (เช่น Resi9) → เติมชื่อ / Spec จากยอด Kingdee · พาร์ทที่มีใน Kingdee แต่ไม่มีใน BOM ก็ค้นเจอ
function kdPartIndex() {
  var rows = (window.KD && KD.rows) || [];
  if (kdPartIndex.rows === rows && kdPartIndex.n === rows.length) return kdPartIndex.map;
  var m = {};
  rows.forEach(function (r) {
    var e = m[r[1]] || (m[r[1]] = { name: '', specs: [] });
    if (!e.name && r[5]) e.name = String(r[5]);
    if (r[6] && e.specs.indexOf(String(r[6])) < 0) e.specs.push(String(r[6]));
  });
  kdPartIndex.rows = rows; kdPartIndex.n = rows.length; kdPartIndex.map = m;
  return m;
}
// [ชื่อ, Spec] — BOM ก่อน ช่องไหนว่างใช้ของ Kingdee
function partNameSpec(code) {
  var b = (window.BOM && window.BOM[code]) || ['', ''], k = kdPartIndex()[code], p = (PLN && PLN.m && PLN.m[code]) || ['', ''];
  return [b[0] || (k ? k.name : '') || p[0] || '', b[1] || (k && k.specs[0]) || p[1] || ''];
}
// ===== ชื่อ / Spec จาก Material Planner (repo OnHand-Inventory-Planner — snapshot On-Hand ที่ซิงก์จาก Kingdee ทุก 10 นาที) =====
var kdActLoading = false;
var PLN_URL = 'https://raw.githubusercontent.com/somrudeebanthao09/OnHand-Inventory-Planner/main/OnHandSeed.js';
var PLN = storeJson('pda_pln');   // { at, snap, m: { รหัส: [ชื่อ, spec] } } — เก็บเฉพาะชื่อ/spec (เล็ก) ไม่เก็บทั้งไฟล์
var plnLoading = null;
function loadPlanner(force) {
  if (plnLoading) return plnLoading;
  if (!force && PLN && Date.now() - (PLN.at || 0) < 6 * 3600 * 1000) return Promise.resolve(PLN);   // ไฟล์ ~5MB → ดึงไม่เกิน 6 ชม./ครั้ง
  plnLoading = fetch(PLN_URL).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) {
    var i = t.indexOf('{'), j = t.lastIndexOf('}'), d = JSON.parse(t.slice(i, j + 1)), m = {};
    (d.inventory || []).forEach(function (r) {
      var c = String(r.partCode || r.materialCode || '').trim(); if (!c) return;
      var n = String(r.partName || r.materialName || '').trim(), sp = String(r.specification || '').trim();
      if (!m[c]) m[c] = [n, sp]; else { if (!m[c][0] && n) m[c][0] = n; if (!m[c][1] && sp) m[c][1] = sp; }
    });
    PLN = { at: Date.now(), snap: d.snapshotAt || '', m: m }; storeJson('pda_pln', PLN);
    try { renderRecent(); } catch (e) { /* ยังไม่อยู่หน้านี้ */ }
    return PLN;
  }).catch(function () { if (PLN) { PLN.at = Date.now() - 5 * 3600 * 1000; } return PLN; }).then(function (x) { plnLoading = null; return x; });   // พลาด → ลองใหม่อีกใน ~1 ชม.
  return plnLoading;
}
// ===== รูป Part จาก WHSYS (ใช้ Apps Script ตัวเดียวกับที่แอป H9 ดึง) — เทียบด้วย Spec ก่อน แล้วค่อยรหัส =====
var WH_API = 'https://script.google.com/macros/s/AKfycby923XbLtP0TxMmKNG1JyhmtZeMNNALNCCJLXWr1GI70NYH0h7AI27c7yP2-L3h9Ne_zQ/exec';
var WHIMG = storeJson('pda_whimg');   // { at, checked, ver, img: { wkey(spec|รหัส): [fileId, ...] } }
function wkey(s) { return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function whVersion() {
  return fetch(WH_API + '?action=checkVersion&t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) { return (j && j.lastUpdated) || 0; });
}
var whImgLoading = null;
function loadWhImg(force) {
  if (whImgLoading) return whImgLoading;
  if (!force && WHIMG && Date.now() - (WHIMG.checked || WHIMG.at || 0) < 60000) return Promise.resolve(WHIMG);
  whImgLoading = (force || !WHIMG ? Promise.resolve(-1) : whVersion().catch(function () { return 0; })).then(function (v) {
    if (v !== -1 && WHIMG && (!v || v === WHIMG.ver)) { WHIMG.checked = Date.now(); storeJson('pda_whimg', WHIMG); return WHIMG; }   // ไม่เปลี่ยน / ออฟไลน์
    return fetch(WH_API + '?action=getImages&t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
      var img = {}, old = WHIMG ? JSON.stringify(WHIMG.img) : '';
      Object.keys((j && j.images) || {}).forEach(function (k) {
        var a = (j.images[k] || []).map(function (x) { return x && x.fileId; }).filter(Boolean);
        if (a.length) img[wkey(k)] = a;
      });
      var changed = old !== JSON.stringify(img);
      WHIMG = { at: Date.now(), checked: Date.now(), ver: v > 0 ? v : 0, img: img }; storeJson('pda_whimg', WHIMG);
      if (changed) { try { renderRecent(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ } }
      return WHIMG;
    });
  }).then(function (x) { whImgLoading = null; return x; }, function () { whImgLoading = null; return WHIMG; });
  return whImgLoading;
}
function partImgIds(code) {
  if (!WHIMG || !WHIMG.img || !code) return [];
  var sp = (partNameSpec(code) || [])[1] || (typeof kdSpecOf === 'function' ? kdSpecOf(code) : '');
  return (sp && WHIMG.img[wkey(sp)]) || WHIMG.img[wkey(code)] || [];
}
function whImgSrc(fid, size) { return 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(fid) + '=w' + size; }
// โหลดรูปจาก lh3 ไม่ได้ (บางเครื่อง/บางเครือข่าย โดยเฉพาะรูปขนาดใหญ่) → ลองลิงก์ thumbnail ของ Drive · ไม่ได้อีก = ซ่อน/แจ้ง
function whImgErr(fid, size, hide) {
  return 'onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'https://drive.google.com/thumbnail?id=' + esc(encodeURIComponent(fid)) + '&sz=w' + size + '\'}else{' +
    (hide ? 'this.style.display=\'none\'' : 'this.outerHTML=\'<div class=&quot;small muted pad&quot;>โหลดรูปไม่ได้</div>\'') + '}"';
}
// รูปย่อ (แตะเพื่อดูใหญ่) — คืน '' ถ้าไม่มีรูปของ part นี้
function partThumbHtml(code) {
  var ids = partImgIds(code); if (!ids.length) return '';
  return '<img class="part-thumb" loading="lazy" alt="" data-whimg="' + esc(code) + '" src="' + esc(whImgSrc(ids[0], 120)) + '" ' + whImgErr(ids[0], 120, true) + '>';
}
function openPartImgs(code) {
  var ids = partImgIds(code); if (!ids.length) return;
  var ns = partNameSpec(code);
  openModal('<h3>' + esc(code) + '</h3><div class="muted small">' + esc(ns[0] || '') + (ns[1] ? ' · ' + esc(ns[1]) : '') + '</div>' +
    '<div class="photo-grid">' + ids.map(function (f) { return '<div class="photo"><a href="https://drive.google.com/file/d/' + esc(encodeURIComponent(f)) + '/view" target="_blank" rel="noopener"><img alt="" src="' + esc(whImgSrc(f, 1000)) + '" ' + whImgErr(f, 1000) + '></a></div>'; }).join('') + '</div>' +
    '<div class="small muted">แตะรูปเพื่อเปิดขนาดเต็ม (Google Drive)</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
}
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest && e.target.closest('[data-whimg]');
  if (t) { e.preventDefault(); e.stopPropagation(); openPartImgs(t.getAttribute('data-whimg')); }
}, true);
// ===== คีเวิร์ดค้นหาพาร์ท (แอดมินเพิ่ม) — เก็บกลางในชีต PartKeywords · แคชในเครื่อง + เช็คเวอร์ชัน =====
var PKW = storeJson('pda_pkw') || { ver: 0, kw: {} };
function pkwList(code) { return (PKW.kw && PKW.kw[code]) || []; }
function pkwNormQ(s) { return String(s || '').toUpperCase().replace(/[\s\-_.\/]/g, ''); }
// คีเวิร์ดแรกของพาร์ทที่ตรงกับคำค้น ('' ถ้าไม่มี)
function pkwMatch(code, q) {
  var qn = pkwNormQ(q); if (!qn) return '';
  var a = pkwList(code), i;
  for (i = 0; i < a.length; i++) if (pkwNormQ(a[i]).indexOf(qn) === 0) return a[i];
  for (i = 0; i < a.length; i++) if (pkwNormQ(a[i]).indexOf(qn) >= 0) return a[i];
  return '';
}
var pkwChecked = 0;
function loadPartKw() {
  if (Date.now() - pkwChecked < 60000) return;
  pkwChecked = Date.now();
  api('getPartKeywords', PKW.ver || 0).then(function (d) {
    if (!d || d.unchanged) return;
    PKW = { ver: d.ver || 0, kw: d.kw || {} }; storeJson('pda_pkw', PKW);
  }, function () { /* ออฟไลน์ / เซิร์ฟเวอร์ยังเป็นรุ่นเก่า */ });
}
function pkwBtnHtml(code) {
  if (!code) return '';
  var n = pkwList(code).length;
  return ' <button type="button" class="pkw-btn" data-pkw="' + esc(code) + '" title="คีเวิร์ดค้นหาพาร์ท">🔑' + (n ? ' ' + n : '') + '</button>';
}
function pkwChipHtml(code, q) {
  var m = pkwMatch(code, q);
  return m ? '<span class="ac-kw">🔑 ' + markQ(m, q) + '</span>' : '';
}
function openPkwModal(code) {
  var ns = partNameSpec(code);
  function body() {
    var a = pkwList(code);
    return '<h3>🔑 คีเวิร์ด · ' + esc(code) + '</h3><div class="muted small">' + esc(ns[0] || '') + (ns[1] ? ' · ' + esc(ns[1]) : '') + '</div>' +
      '<p class="small muted">คำที่ใช้ค้นหาพาร์ทนี้ (ชื่อเรียกในไลน์ รหัสเก่า คำไทย ฯลฯ) · เพิ่ม/ลบต้องใช้รหัสแอดมิน</p>' +
      '<div class="pkw-list">' + (a.length ? a.map(function (k, i) { return '<span class="pkw-chip">' + esc(k) + ' <button type="button" class="pkw-x" data-pkwdel="' + i + '" aria-label="ลบ">✕</button></span>'; }).join('') : '<span class="muted small">ยังไม่มีคีเวิร์ด</span>') + '</div>' +
      '<label>➕ เพิ่มคีเวิร์ด (คั่นหลายคำด้วย , )</label><input id="pkwIn" class="field" maxlength="200" autocomplete="off" placeholder="เช่น กล่องเทา, กล่องใหญ่">' +
      '<label>🔒 รหัสแอดมิน</label><input id="pkwPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
      '<div class="actions"><button class="btn primary" id="pkwAdd">เพิ่ม</button><button class="btn" id="mCancel">ปิด</button></div>';
  }
  function bind() {
    $('mCancel').onclick = function () { closeModal(); try { renderRecent(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ } };
    var pin0 = function () { var p = $('pkwPin').value.trim(); if (!p) { toast('กรุณาใส่รหัสแอดมิน'); $('pkwPin').focus(); return null; } return p; };
    function applied(d, msg) {
      if (d && d.kw) { PKW.kw[code] = d.kw; if (!d.kw.length) delete PKW.kw[code]; PKW.ver = d.ver || PKW.ver; storeJson('pda_pkw', PKW); }
      if (msg) toast(msg, 3500);
      openModal(body()); bind();
    }
    $('pkwAdd').onclick = function () {
      var pin = pin0(); if (!pin) return;
      var arr = $('pkwIn').value.split(/[,\n]/).map(function (x) { return x.trim(); }).filter(String);
      if (!arr.length) { toast('ยังไม่ได้ใส่คีเวิร์ด'); $('pkwIn').focus(); return; }
      if (!S.user) { openUserModal(); return; }
      var b = this; b.disabled = true;
      api('addPartKeywords', code, arr, S.user, pin).then(function (d) {
        var sh = d.shared ? Object.keys(d.shared) : [];
        applied(d, '✔ เพิ่ม ' + ((d.added || []).length) + ' คำ' + (sh.length ? ' · คำที่มีพาร์ทอื่นใช้ด้วย: ' + sh.map(function (k) { return k + ' (' + d.shared[k] + ')'; }).join(', ') : ''));
      }, function (err) { b.disabled = false; beep(false); toast(err.message, 3500); $('pkwPin').value = ''; });
    };
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-pkwdel]'), function (x) {
      x.onclick = function () {
        var k = pkwList(code)[Number(x.getAttribute('data-pkwdel'))], pin = pin0(); if (!pin || !k) return;
        if (!S.user) { openUserModal(); return; }
        api('deletePartKeyword', code, k, S.user, pin).then(function (d) { applied(d, 'ลบ "' + k + '" แล้ว'); }, function (err) { beep(false); toast(err.message, 3500); $('pkwPin').value = ''; });
      };
    });
  }
  openModal(body()); bind();
}
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest && e.target.closest('[data-pkw]');
  if (t) { e.preventDefault(); e.stopPropagation(); openPkwModal(t.getAttribute('data-pkw')); }
}, true);
function partKnown(code) { return !!((window.BOM && window.BOM[code]) || kdPartIndex()[code] || (typeof PLN !== 'undefined' && PLN && PLN.m && PLN.m[code])); }
// ลำดับ: รหัสที่เพิ่งใช้ในเครื่องนี้ → รหัสขึ้นต้นด้วยคำที่พิมพ์ → รหัสมีคำนั้น → Spec ขึ้นต้น → ชื่อ / Spec มีคำนั้น (ไม่สนขีด/ช่องว่าง)
function suggestParts(q, max) {
  q = String(q || '').trim().toUpperCase(); if (q.length < 2) return [];
  var bom = window.BOM || {}, kd = kdPartIndex(), qn = kdNorm(q), pln = (typeof PLN !== 'undefined' && PLN && PLN.m) || {};   // pln = พาร์ทจาก Material Planner (On-Hand)
  var recent = [], seen = {};
  S.recent.concat(S.countRecent || []).forEach(function (r) { if (r.part_code && !seen[r.part_code]) { seen[r.part_code] = 1; recent.push(r.part_code); } });
  var tiers = [[], [], [], [], []];
  function score(code) {
    var c = code.toUpperCase();
    if (c.indexOf(q) === 0) return 1;
    if (c.indexOf(q) > 0) return 2;
    var b = bom[code] || ['', ''], k = kd[code], pl = pln[code] || ['', ''], specs = [b[1], pl[1]].concat(k ? k.specs : []).filter(String);
    if (qn && specs.some(function (x) { return kdNorm(x).indexOf(qn) === 0; })) return 3;
    if (pkwMatch(code, q)) return 3;                 // คีเวิร์ดที่แอดมินเพิ่ม
    var hay = [b[0], pl[0], k ? k.name : ''].concat(specs).join(' ').toUpperCase();
    if (hay.indexOf(q) >= 0) return 4;
    if (qn && kdNorm(hay).indexOf(qn) >= 0) return 4;
    return 0;
  }
  recent.forEach(function (code) { if ((partKnown(code) || pkwList(code).length) && score(code)) tiers[0].push(code); });
  var all = {}; Object.keys(bom).forEach(function (c) { all[c] = 1; }); Object.keys(kd).forEach(function (c) { all[c] = 1; }); Object.keys(PKW.kw || {}).forEach(function (c) { all[c] = 1; }); Object.keys(pln).forEach(function (c) { all[c] = 1; });
  for (var code in all) {
    if (seen[code]) continue;
    var sc = score(code); if (sc) tiers[sc].push(code);
    if (tiers[1].length >= max * 6) break;
  }
  return tiers[0].concat(tiers[1].sort(), tiers[2].sort(), tiers[3].sort(), tiers[4]).slice(0, max);
}

function markQ(text, q) {
  var t = String(text || ''), i = t.toUpperCase().indexOf(String(q).trim().toUpperCase());
  if (q && i < 0) { // ไม่เจอตรงตัว → ลองแบบไม่สนขีด/ช่องว่าง (เช่น พิมพ์ R9XPH115S เจอ R9XPH115-S)
    var re = /[\s\-\u2010-\u2015\u2212\uFF0D_.\/]/, qn = String(q).toUpperCase().replace(new RegExp(re.source, 'g'), ''), idx = [], tn = '';
    for (var k = 0; k < t.length; k++) if (!re.test(t.charAt(k))) { idx.push(k); tn += t.charAt(k).toUpperCase(); }
    var j = qn ? tn.indexOf(qn) : -1;
    if (j >= 0) { var a = idx[j], z = idx[j + qn.length - 1] + 1; return esc(t.slice(0, a)) + '<mark>' + esc(t.slice(a, z)) + '</mark>' + esc(t.slice(z)); }
  }
  if (!q || i < 0) return esc(t);
  return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.trim().length)) + '</mark>' + esc(t.slice(i + q.trim().length));
}

function showSuggest(q) {
  var box = $('mfSug'); if (!box) return;
  if (looksLikeScan(q)) { hideSuggest(); return; }
  var list = suggestParts(q, 8);
  if (!list.length || (list.length === 1 && list[0] === q.trim().toUpperCase())) { hideSuggest(); return; }
  var used = {}; S.recent.forEach(function (r) { used[r.part_code] = 1; });
  box.innerHTML = list.map(function (code, i) {
    var b = partNameSpec(code);
    return '<button type="button" class="ac-item' + (i === 0 ? ' active' : '') + '" data-code="' + esc(code) + '">' +
      '<span class="ac-code">' + markQ(code, q) + (used[code] ? ' <span class="ac-recent">ใช้ล่าสุด</span>' : '') + '</span>' +
      (b[0] ? '<span class="ac-name">' + markQ(b[0], q) + '</span>' : '') +
      (b[1] ? '<span class="ac-spec">' + markQ(b[1], q) + '</span>' : '') + pkwChipHtml(code, q) + '</button>';
  }).join('');
  box.classList.remove('hidden');
  Array.prototype.forEach.call(box.querySelectorAll('.ac-item'), function (b) {
    b.onmousedown = function (e) { e.preventDefault(); }; // กันช่องหลุดโฟกัสก่อนกด
    b.onclick = function () { pickSuggest(b.getAttribute('data-code')); };
  });
}
function hideSuggest() { var box = $('mfSug'); if (box) { box.classList.add('hidden'); box.innerHTML = ''; } }
function moveSuggest(d) {
  var items = Array.prototype.slice.call(document.querySelectorAll('#mfSug .ac-item')); if (!items.length) return;
  var i = items.findIndex(function (x) { return x.classList.contains('active'); });
  i = (i + d + items.length) % items.length;
  items.forEach(function (x, k) { x.classList.toggle('active', k === i); });
  items[i].scrollIntoView({ block: 'nearest' });
}
function pickSuggest(code) {
  $('mfPart').value = code; hideSuggest(); updatePartInfo();
  ($('mfLot').value ? $('mfQty') : $('mfLot')).focus();
}
// ใต้ช่องรหัส: แสดงชื่อ / Spec ของรหัสที่กรอก หรือเตือนถ้าไม่พบใน BOM
function updatePartInfo() {
  var el = $('mfPartInfo'), inp = $('mfPart'); if (!el || !inp) return;
  var v = inp.value.trim().toUpperCase(), b = bomInfo(v);
  manualUnitByBom(looksLikeScan(v) ? '' : v);
  if (!v || looksLikeScan(v)) { el.innerHTML = ''; return; }
  el.innerHTML = b ? '<span class="ok">✓ ' + esc(b.name || '') + '</span>' + (b.spec ? ' <span class="bom-spec">' + esc(b.spec) + '</span>' : '')
    : (v.length >= 6 ? '<span class="warn-text">⚠ ไม่พบรหัสนี้ใน BOM — ตรวจสอบอีกครั้ง (บันทึกได้)</span>' : '');
}

function manualDirty() { return ['mfPart', 'mfLot', 'mfPkg', 'mfQty'].some(function (id) { return $(id) && $(id).value.trim(); }); }

function saveManual() {
  if (!S.user) { openUserModal(); return; }
  if (locLocked(S.location)) { beep(false); toast(lockedLocMsg(S.location), 3500); S.location = ''; store('pda_loc', ''); renderManualLoc(); return; }
  if (!S.location) { beep(false); toast('กรุณาเลือก Location'); openLocationPicker(); return; }
  var part = $('mfPart').value.trim().toUpperCase(), lot = $('mfLot').value.trim(), pkg = $('mfPkg').value.trim();
  var qty = parseQtyInput($('mfQty').value), unit = kdUnitOf(part) || $('mfUnit').value;
  if (!part) { beep(false); toast('กรุณากรอกรหัสสินค้า'); $('mfPart').focus(); return; }
  var note = manualNoteText(), noQty = manualNotePicks().indexOf(NOTE_NOQTY) >= 0;
  if (qty === null && noQty && !$('mfQty').value.trim()) qty = '';
  if (qty === null) { beep(false); toast(noQty ? 'จำนวนต้องเป็นตัวเลข หรือเว้นว่าง' : 'กรุณากรอกจำนวนเป็นตัวเลข (ถ้าไม่รู้ ให้เลือกหมายเหตุ "ไม่รู้จำนวน")'); $('mfQty').focus(); return; }
  var id = manualPh.sid || uid();
  var fromQr = manualSrc && manualSrc.part_code.toUpperCase() === part && manualSrc.lot_no === lot && manualSrc.pkg_ref === pkg;
  var qr = fromQr ? manualSrc.qr_raw : ['MANUAL', part, lot, qty, pkg, id.slice(0, 8)].join('|');
  var dup = findSavedDuplicate(qr);
  if (dup) { beep(false); setMsg('err', '⚠ QR นี้บันทึกแล้วที่ <b>' + esc(dup.location) + '</b>'); return; }
  var probe = { part_code: part, lot_no: lot, pkg_ref: pkg, qty: qty, unit: unit, qr_raw: qr };
  var okKey = [part, lot, pkg, qty, S.location].join('|'); // ไม่ใช้ qr (กรอกเองสร้าง qr ใหม่ทุกครั้ง)
  if (saveManual.okFor !== okKey) {
    var loc0 = S.location, btn = $('mfSave');
    if (btn) btn.disabled = true;
    checkLotPkg(loc0, probe).then(function (list) {
      if (btn) btn.disabled = false;
      if (!list.length) { saveManual.okFor = okKey; saveManual(); return; }
      lotPkgConfirm(loc0, probe, list, function () { saveManual.okFor = okKey; saveManual.lpNote = 'ยืนยัน Lot+Pkg ซ้ำกับ ' + list.map(function (r) { return r.part_code; }).join(', '); saveManual(); });
    });
    return;
  }
  saveManual.okFor = '';
  if (saveManual.lpNote) { note = [note, saveManual.lpNote].filter(function (x) { return x && String(x).trim(); }).join(' · '); saveManual.lpNote = ''; }
  var item = {
    scan_id: id, scanned_at: new Date().toISOString(), location: S.location,
    qr_raw: qr, part_code: part, lot_no: lot, qty: qty, unit: unit, pkg_ref: pkg,
    scanned_by: S.user, device: S.device, status: 'pending', note: note, photos: manualPh.row.photos.slice()
  };
  S.recent.unshift(item);
  saveRecent();
  manualPhReset(false);
  clearManual(true);
  var htw = [htWarnText(item.location, part), whWarnText(item.location, part)].filter(String).join('<br>');
  beep(!htw);
  setMsg(htw ? 'warn' : 'ok', '✔ บันทึก <b>' + esc(part) + '</b> × ' + esc(qty === '' ? 'ไม่รู้จำนวน' : fmtQty(qty, unit)) + ' → <b>' + esc(item.location) + '</b>' + (htw ? '<br>' + htw : ''), item.scan_id);
  if (htw) toast(htw.replace(/<[^>]+>/g, ''), 4000);
  refreshScanParts();
  flush();
  $('mfPart').focus();
}

// ======================= ผัง Location =======================
// แสดงทุก Location ตามแถวชั้นวาง (โซน → แถว → ช่อง 01–16 × ชั้น A/B) ว่าช่องไหนสแกนของเข้าไปแล้ว
var MAP = { data: (function () { var c = storeJson('pda_map_data'); return c && c.map ? c : null; })(), // ผังล่าสุดที่เก็บในเครื่อง → แสดงทันที แล้วค่อยอัปเดตจากเซิร์ฟเวอร์
   loading: false, zone: store('pda_map_zone') || '', mode: 'all', err: '', more: false, trail: store('pda_map_trail') !== '0',
  from: store('pda_map_from') || '', to: store('pda_map_to') || '' };
MAP.items = storeJson('pda_map_items') || []; MAP.itemsSig = MAP.items.length ? (store('pda_map_sig') || '') : '';
MAP.q = ''; MAP.findAll = false;
var TRAIL_N = 10;
MAP.live = store('pda_map_live') !== '0'; MAP.loadedAt = 0; MAP.fresh = {};
var MAP_LIVE_MS = 30000;
var MAP_EV = { create: '🟢 บันทึก', qty: '🔵 แก้ยอด', move: '🟠 ย้าย', move_out: '🟠 ย้ายออก', delete: '🔴 ลบ', out: '📤 เอาออก', out_part: '📤 เอาออกบางส่วน', out_undo: '↩️ ยกเลิกเอาออก', photo_add: '🖼 แนบรูป', photo_delete: '🗑 ลบรูป' };
var RECENT_MIN = 60; // เคลื่อนไหวภายในกี่นาที = ติดจุดส้มในผัง

// เวลาจากชีต (เวลาไทย 'yyyy-MM-dd HH:mm:ss') → ms
function bkkMs(at) { var t = Date.parse(String(at).replace(' ', 'T') + '+07:00'); return isNaN(t) ? 0 : t; }
function agoText(at) {
  var t = bkkMs(at); if (!t) return '';
  var m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'เมื่อสักครู่';
  if (m < 60) return m + ' นาทีที่แล้ว';
  if (m < 24 * 60) return Math.floor(m / 60) + ' ชม. ที่แล้ว';
  return fmtWhen(at);
}

function locZone(c) { c = String(c || ''); var m = c.match(/^([A-Z])\d+$/); return m ? m[1] : c.split('-')[0]; } // A01 → A · CO-01-05A → CO
function mapCode(zone, rk, b, lv) { return rk === '~' ? zone + b : zone + (rk ? '-' + rk : '') + '-' + b + (lv || ''); }
function mapRackName(zone, rk) { return zone + (rk && rk !== '~' ? '-' + rk : ''); }
function mapLayout() {
  // { CO: { '01': { '01': ['A','B'], ... } } }
  if (mapLayout.v) return mapLayout.v;
  var z = {};
  (window.LOCATIONS || []).forEach(function (code) {
    // CO-01-05A = โซน-แถว-ช่องชั้น · CN-01-05 = ไม่มีชั้น · MB-05 = โซนที่ไม่มีแถว (แถว '')
    var m = String(code).match(/^([A-Z]+)-(?:(\d+)-)?(\d+)([A-Z]?)$/), m1 = !m && String(code).match(/^([A-Z])(\d+)$/);
    if (m1) m = [code, m1[1], '~', m1[2], '']; // A01 = โซน A ช่อง 01 (ไม่มีขีด · แถว '~')
    if (!m) return;
    var rk = m[2] || '', rack = ((z[m[1]] = z[m[1]] || {})[rk] = z[m[1]][rk] || {});
    (rack[m[3]] = rack[m[3]] || []).push(m[4] || '');
  });
  mapLayout.v = z;
  return z;
}

// จอคอม: แสดง CO (ซ้าย) คู่กับ CQ (ขวา) ในหน้าเดียว
var MAP_PAIR = ['CO', 'CQ'];
var MAP_WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1000px)') : null;
function mapWide() { return !!(MAP_WIDE_MQ && MAP_WIDE_MQ.matches); }
function mapPairOn() { var l = mapLayout(); return mapWide() && MAP_PAIR.every(function (z) { return l[z]; }); }
function mapShown() { return mapPairOn() && MAP_PAIR.indexOf(MAP.zone) >= 0 ? MAP_PAIR : [MAP.zone]; }
function mapZoneShown(z) { return mapShown().indexOf(z) >= 0; }
if (MAP_WIDE_MQ) {
  var onWideChange = function () { if (isMapView()) renderMap(); };
  if (MAP_WIDE_MQ.addEventListener) MAP_WIDE_MQ.addEventListener('change', onWideChange); else if (MAP_WIDE_MQ.addListener) MAP_WIDE_MQ.addListener(onWideChange);
}

// ===== ความสูงช่อง / พาร์ท (ซม.) — แอดมินใส่ · เลือกทีละหลายช่องบนผัง · เตือนตอนเก็บของสูงเกินช่อง · หาช่องว่างที่สูงพอ =====
var HT = { cells: {}, parts: {}, packs: {}, whs: {}, skip: {}, nocnt: {}, sel: {}, mode: false, at: 0 };
(function () { try { var h = JSON.parse(store('pda_heights') || 'null'); if (h) { HT.cells = h.cells || {}; HT.parts = h.parts || {}; HT.packs = h.packs || {}; HT.whs = h.whs || {}; HT.skip = h.skip || {}; HT.nocnt = h.nocnt || {}; HT.dgrps = h.dgrps || {}; window.LOC_HIDDEN = h.hide || {}; locHideApply.sig = Object.keys(window.LOC_HIDDEN).sort().join(','); window.LOCATIONS = (window.LOCATIONS_ALL || window.LOCATIONS || []).filter(function (c) { return !locLocked(c); }); Object.keys(LOCATION_SET).forEach(function (k) { delete LOCATION_SET[k]; }); window.LOCATIONS.forEach(function (c) { LOCATION_SET[c] = true; }); } } catch (e) { /* ไม่มีแคช */ } })();
function htApply(d) { HT.cells = (d && d.cells) || {}; HT.parts = (d && d.parts) || {}; HT.packs = (d && d.packs) || {}; HT.whs = (d && d.whs) || {}; HT.skip = (d && d.skip) || {}; HT.nocnt = (d && d.nocnt) || {}; HT.dgrps = (d && d.dgrps) || {}; whCanonAll(); whMis.key = null; HT.at = Date.now(); store('pda_heights', JSON.stringify({ cells: HT.cells, parts: HT.parts, packs: HT.packs, whs: HT.whs, skip: HT.skip, nocnt: HT.nocnt, dgrps: HT.dgrps, hide: (d && d.hide) || {} })); locHideApply((d && d.hide) || {}); if (S.view === 'parts') renderPartSetList(); }
// Location ที่แอดมินลบ → ใช้กลไก "ช่องไม่มีจริงแล้ว" (locLocked): หายจากผัง / ตัวเลือกช่อง / ตัวหาร · สแกนป้ายช่องนั้นจะแจ้งว่าเลือกไม่ได้
function locHideApply(h) {
  var sig = Object.keys(h).sort().join(',');
  if (sig === locHideApply.sig) return; locHideApply.sig = sig;
  window.LOC_HIDDEN = h;
  window.LOCATIONS = (window.LOCATIONS_ALL || window.LOCATIONS || []).filter(function (c) { return !locLocked(c); });
  Object.keys(LOCATION_SET).forEach(function (k) { delete LOCATION_SET[k]; });
  window.LOCATIONS.forEach(function (c) { LOCATION_SET[c] = true; });
  mapLayout.v = null; if (typeof kdCompute !== 'undefined') kdCompute.key = null;
  Object.keys(HT.sel).forEach(function (c) { if (h[c]) delete HT.sel[c]; });
  if (isMapView()) { var lay = mapLayout(); if (!lay[MAP.zone]) MAP.zone = Object.keys(lay).sort()[0] || MAP.zone; renderMap(); }
}
function htLoad(force) {
  if (!apiUrl() || (!force && Date.now() - HT.at < 300000)) return Promise.resolve();
  return api('getHeights').then(function (d) { htApply(d); if (HT.mode && htOk()) renderMapGrid(); }, function () { /* เซิร์ฟเวอร์ยังไม่อัปเดต */ });
}
setTimeout(function () { htLoad(); }, 4000); // โหลดไว้ใช้เตือนตอนเก็บของ
// เข้าโหมดใส่ความสูงได้เฉพาะแอดมิน: ใส่รหัสครั้งเดียวตอนเข้าโหมด (จำไว้จนกดปิด / ออกจากหน้า)
function htEnter() {
  if (adminOn()) { HT.pin = ADMIN_PIN; HT.mode = true; HT.sel = {}; htLoad(true); renderMap(); return; }
  adminAsk(function () { htEnter(); }); return;
}
function htExit() { HT.mode = false; HT.sel = {}; HT.pin = ''; renderMap(); }
// กดค้างแล้วลาก = เลือกเป็นกรอบสี่เหลี่ยม (ช่วงช่อง × ช่วงชั้น ในชั้นวางเดียวกัน) · ถ้าช่องแรกถูกเลือกอยู่ = ลากเพื่อยกเลิกเลือก
// มือถือ: ต้องกดค้าง ~0.35 วิ ก่อนลาก (ถ้าลากทันที = เลื่อนจอตามปกติ) · เมาส์: กดแล้วลากได้เลย
var HTD = { on: false, timer: 0, start: null, add: true, base: null, x: 0, y: 0, endAt: 0, last: '' };
function htParse(code) { var m = /^([A-Z]+-\d+|[A-Z]+)-(\d+)([A-Z]?)$/.exec(code || '') || /^([A-Z])(\d+)()$/.exec(code || ''); return m ? { rack: m[1], bay: Number(m[2]), lv: m[3] } : null; }
function htCellAt(x, y) { var el = document.elementFromPoint(x, y); el = el && el.closest ? el.closest('.cell.ht[data-cell]') : null; return el ? el.getAttribute('data-cell') : ''; }
function htDragApply(cur) {
  if (!cur || cur === HTD.last) return; HTD.last = cur;
  var a = htParse(HTD.start), b = htParse(cur), codes;
  if (a && b && a.rack === b.rack) {
    var b1 = Math.min(a.bay, b.bay), b2 = Math.max(a.bay, b.bay), l1 = a.lv < b.lv ? a.lv : b.lv, l2 = a.lv < b.lv ? b.lv : a.lv;
    codes = Array.prototype.map.call(document.querySelectorAll('.cell.ht[data-cell^="' + a.rack + '-"]'), function (x) { return x.getAttribute('data-cell'); })
      .filter(function (c) { var p = htParse(c); return p && p.bay >= b1 && p.bay <= b2 && p.lv >= l1 && p.lv <= l2; });
  } else codes = [HTD.start, cur];
  var next = {}; Object.keys(HTD.base).forEach(function (k) { next[k] = 1; });
  codes.forEach(function (c) { if (HTD.add) next[c] = 1; else delete next[c]; });
  HT.sel = next;
  Array.prototype.forEach.call(document.querySelectorAll('.cell.ht[data-cell]'), function (x) { x.classList.toggle('ht-sel', !!HT.sel[x.getAttribute('data-cell')]); });
  htBarRender();
}
function htDragBegin(code) {
  HTD.on = true; HTD.start = code; HTD.add = !HT.sel[code]; HTD.last = ''; HTD.base = {};
  Object.keys(HT.sel).forEach(function (k) { HTD.base[k] = 1; });
  document.body.classList.add('ht-dragging'); try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
  htDragApply(code);
}
function htDragEnd() {
  clearTimeout(HTD.timer); HTD.timer = 0;
  if (HTD.on) { HTD.on = false; HTD.endAt = Date.now(); document.body.classList.remove('ht-dragging'); }
}
function htDragInit(out) {
  if (out._htDrag) return; out._htDrag = true;
  out.addEventListener('pointerdown', function (e) {
    if (!HT.mode || !htOk()) return;
    var c = e.target.closest && e.target.closest('.cell.ht[data-cell]'); if (!c) return;
    var code = c.getAttribute('data-cell'); HTD.x = e.clientX; HTD.y = e.clientY;
    clearTimeout(HTD.timer);
    if (e.pointerType === 'mouse') { HTD.timer = -1; HTD.pending = code; return; }
    HTD.timer = setTimeout(function () { HTD.timer = 0; htDragBegin(code); }, 350);
  });
  document.addEventListener('pointermove', function (e) {
    if (HTD.on) { htDragApply(htCellAt(e.clientX, e.clientY)); return; }
    if (!HTD.timer) return;
    var moved = Math.abs(e.clientX - HTD.x) + Math.abs(e.clientY - HTD.y) > 8;
    if (!moved) return;
    if (HTD.timer === -1) { HTD.timer = 0; htDragBegin(HTD.pending); htDragApply(htCellAt(e.clientX, e.clientY)); }
    else { clearTimeout(HTD.timer); HTD.timer = 0; } // ลากก่อนครบเวลากดค้าง = เลื่อนจอ
  });
  // ระหว่างลากเลือก: ห้ามจอเลื่อน (iOS ต้องกันที่ touchmove แบบ passive:false)
  document.addEventListener('touchmove', function (e) {
    if (!HTD.on) return; e.preventDefault();
    var t = e.touches[0]; if (t) htDragApply(htCellAt(t.clientX, t.clientY));
  }, { passive: false });
  ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (ev) { document.addEventListener(ev, function () { if (HTD.timer === -1) HTD.timer = 0; htDragEnd(); }); });
  out.addEventListener('contextmenu', function (e) { if (HT.mode && e.target.closest && e.target.closest('.cell.ht')) e.preventDefault(); });
}
// ===== หน้า "ตั้งค่าพาร์ท": Packing std (ชิ้น/กล่อง) จากป้าย QR ที่สแกน + ความสูงพาเลทเต็ม 1 พาเลท (ซม.) =====
// Packing std จากป้าย = จำนวนต่อกล่องที่พบบ่อยที่สุดของกล่องที่อยู่ในคลังตอนนี้ · แอดมินแก้ทับได้ (เก็บในชีต Heights ชนิด pack)
var PSET = { q: '', f: 'all', lim: 60, loc: '' };
// สแกนในหน้าตั้งค่าพาร์ท: ป้ายของ → ค้นรหัสพาร์ท · ป้ายช่อง → แสดงพาร์ทในช่องนั้น (ทั้งในแอปและ Kingdee)
function psetScan(raw) {
  raw = normalizeScan(raw); if (!raw) return;
  var loc = asLocation(raw);
  if (loc) { PSET.loc = loc; PSET.q = ''; }
  else { var p = parseQr(raw); PSET.q = String(p.part_code || raw).toUpperCase(); PSET.loc = ''; }
  PSET.f = 'all'; PSET.lim = 60; beep(true); renderPartSet();
  window.scrollTo(0, 0); // ผลสแกนสั้นกว่ารายการเดิม → ถ้าค้างตำแหน่งเลื่อนเดิมจะเห็นจอว่าง
}
function psetData() {
  var parts = {};
  function P(code) { code = String(code || '').trim().toUpperCase(); if (!code) return null; return parts[code] || (parts[code] = { code: code, qty: {}, boxes: 0, unit: '', name: '', kd: 0 }); }
  mapAllItems().forEach(function (it) {
    if (isTestUser(it.by)) return;
    var q = Number(it.qty); var o = P(it.part); if (!o) return;
    if (q > 0) { o.qty[q] = (o.qty[q] || 0) + 1; o.boxes++; }
    if (!o.unit && it.unit) o.unit = it.unit;
  });
  (KD.rows || []).forEach(function (r) { var o = P(r[1]); if (!o) return; o.kd++; if (!o.name) o.name = r[5] || ''; if (!o.unit) o.unit = r[4] || ''; });
  Object.keys(HT.parts).concat(Object.keys(HT.packs || {})).forEach(function (c) { P(c); });
  return Object.keys(parts).map(function (k) {
    var o = parts[k], vals = Object.keys(o.qty).map(Number).sort(function (a, b) { return o.qty[b] - o.qty[a] || b - a; });
    o.vals = vals; o.lbl = vals.length ? vals[0] : 0; o.pack = (HT.packs || {})[k] || o.lbl; o.h = HT.parts[k] || '';
    var b = bomInfo(k) || {}; o.name = b.name || o.name; o.spec = b.spec || kdSpecOf(k) || '';
    return o;
  });
}
function renderPartSet() {
  if (!MAP.items.length && !MAP.loading) loadMap();
  if (!KD.rows.length && !KD.loading) loadKd(true);
  htLoad(true);
  $('main').innerHTML = '<section class="card"><h2>📐 ตั้งค่าพาร์ท</h2>' +
    '<p class="small muted">Packing std (ชิ้น/กล่อง) คำนวณจากป้าย QR ที่สแกนเข้าคลัง (ค่าที่พบบ่อยที่สุด) · ความสูงพาเลท = ความสูงเมื่อวางเต็ม 1 พาเลท ใช้เตือนตอนเก็บของสูงเกินช่อง และหาช่องว่างที่สูงพอ</p>' +
    (adminOn() ? '<div class="adm-note small">🔓 โหมดแอดมิน — แก้ค่าได้</div>' : '<div class="msg warn small">🔒 ดูได้อย่างเดียว — กด 🔒 ที่หัวแอปเพื่อเข้าโหมดแอดมินก่อนแก้ค่า</div>') +
    '<div class="kdf-bar"><input id="psQ" class="field" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="search" placeholder="🔍 สแกน / พิมพ์ รหัส · ชื่อ · Spec · Location" value="' + esc(PSET.q) + '">' +
      '<button class="btn primary" id="psCam" title="เปิดกล้องสแกนป้ายของหรือป้ายช่อง">📸 สแกน</button></div>' +
    (PSET.loc ? '<div class="small ps-loc">📍 พาร์ทใน <b>' + esc(PSET.loc) + '</b> <button type="button" class="btn small" id="psLocX">✕ ล้าง</button></div>' : '') +
    '<div class="seg ps-seg">' + [['all', 'ทั้งหมด'], ['scan', 'มีป้ายที่สแกน'], ['noh', 'ยังไม่มีความสูง'], ['mix', 'Packing ไม่เท่ากัน']].map(function (x) {
      return '<button type="button" data-psf="' + x[0] + '" class="' + (PSET.f === x[0] ? 'active' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<div id="psList"></div></section>';
  var t = 0;
  $('psQ').oninput = function () { var v = $('psQ').value; if (looksLikeScan(v)) return; clearTimeout(t); t = setTimeout(function () { PSET.q = v; PSET.loc = ''; PSET.lim = 60; renderPartSetList(); }, 200); };
  $('psQ').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var v = $('psQ').value; if (looksLikeScan(v)) psetScan(v); else { PSET.q = v; PSET.loc = ''; renderPartSetList(); } $('psQ').blur(); } });
  $('psCam').onclick = function () { openCameraScanner(function (raw) { psetScan(raw); }); };
  if ($('psLocX')) $('psLocX').onclick = function () { PSET.loc = ''; renderPartSet(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-psf]'), function (b) { b.onclick = function () { PSET.f = b.getAttribute('data-psf'); PSET.lim = 60; renderPartSet(); }; });
  renderPartSetList();
}
function renderPartSetList() {
  var el = $('psList'); if (!el) return;
  try { renderPartSetList_(el); } catch (e) { el.innerHTML = '<div class="msg err small">แสดงรายการไม่ได้: ' + esc(e.message) + '</div>'; }
  // รายการสั้นลง (ค้นหา/สแกน/กรอง) แต่จอยังเลื่อนอยู่ล่าง → เลื่อนกลับให้เห็นผล
  var r = el.getBoundingClientRect(); if (r.bottom < 80) window.scrollTo(0, Math.max(0, window.scrollY + r.top - 80));
}
function renderPartSetList_(el) {
  var q = PSET.q.trim().toUpperCase().split(/\s+/).filter(String), adm = adminOn();
  var inLoc = null;
  if (PSET.loc) { inLoc = {}; mapAllItems().forEach(function (it) { if (it.loc === PSET.loc && !isTestUser(it.by)) inLoc[String(it.part).toUpperCase()] = 1; }); (KD.rows || []).forEach(function (r) { if (r[0] === PSET.loc) inLoc[String(r[1]).toUpperCase()] = 1; }); }
  var all = psetData(), list = all.filter(function (o) {
    if (inLoc && !inLoc[o.code]) return false;
    if (PSET.f === 'scan' && !o.boxes) return false;
    if (PSET.f === 'noh' && o.h) return false;
    if (PSET.f === 'mix' && o.vals.length < 2) return false;
    if (!q.length) return true;
    var hay = (o.code + ' ' + o.name + ' ' + o.spec).toUpperCase();
    return q.every(function (w) { return hay.indexOf(w) >= 0; });
  }).sort(function (a, b) { return b.boxes - a.boxes || b.kd - a.kd || (a.code < b.code ? -1 : 1); });
  // ค้นไม่เจอในคลัง (ยังไม่เคยมีของในแอป / Kingdee) → หาใน BOM / Material Planner แล้วแสดงให้ตั้งค่าล่วงหน้าได้ · ถ้าไม่มีเลยแต่พิมพ์รหัสเต็ม ให้ตั้งค่ารหัสนั้นได้
  var extra = 0;
  if (!list.length && q.length && !inLoc && PSET.f === 'all') {
    var have = {}; all.forEach(function (o) { have[o.code] = 1; });
    var codes = suggestParts(PSET.q.trim(), 20).map(function (c) { return String(c).toUpperCase(); }).filter(function (c) { return !have[c]; });
    var raw = PSET.q.trim().toUpperCase();
    if (!codes.length && /^[A-Z0-9][A-Z0-9._\/-]{3,}$/.test(raw)) codes = [raw];
    list = codes.map(function (c) { var b = bomInfo(c) || {}; return { code: c, qty: {}, boxes: 0, unit: '', name: b.name || '', spec: b.spec || kdSpecOf(c) || '', kd: 0, vals: [], lbl: 0, pack: 0, h: '', extra: 1 }; });
    extra = list.length;
  }
  var nH = all.filter(function (o) { return o.h; }).length;
  var loading = (MAP.loading && !MAP.items.length) || (KD.loading && !KD.rows.length);
  el.innerHTML = '<div class="small muted ps-sum">' + (loading ? '⏳ กำลังโหลดข้อมูล… · ' : '') + (inLoc && !list.length ? '<span class="err-text">ไม่มีพาร์ทในช่องนี้</span> · ' : '') + 'พาร์ท ' + all.length.toLocaleString('en-US') + ' รหัส · ใส่ความสูงแล้ว ' + nH + ' · แสดง ' + Math.min(list.length, PSET.lim) + ' / ' + list.length + '</div>' +
    (extra ? '<div class="msg warn small">ไม่พบ "' + esc(PSET.q.trim()) + '" ในของที่อยู่ในคลังตอนนี้ (แอป + Kingdee) — แสดงจาก BOM / รหัสที่พิมพ์ ตั้งค่าล่วงหน้าได้</div>'
      : (!list.length && q.length ? '<div class="msg warn small">ไม่พบ "' + esc(PSET.q.trim()) + '"' + (PSET.f !== 'all' ? ' ในตัวกรองนี้ — ลองกด <b>ทั้งหมด</b>' : '') + '</div>' : '')) +
    list.slice(0, PSET.lim).map(function (o) {
      var lblTxt = o.lbl ? '<b>' + kdFmt(o.lbl) + '</b> ' + esc(o.unit || '') + '/กล่อง <span class="muted">(จาก ' + o.qty[o.lbl] + ' / ' + o.boxes + ' กล่อง)</span>' +
          (o.vals.length > 1 ? '<div class="small muted">พบหลายค่า: ' + o.vals.slice(0, 5).map(function (v) { return kdFmt(v) + ' × ' + o.qty[v]; }).join(' · ') + '</div>' : '')
        : '<span class="muted">ยังไม่มีป้ายที่สแกนในคลัง</span>';
      var ov = (HT.packs || {})[o.code];
      return '<div class="ps-row" data-psc="' + esc(o.code) + '">' +
        '<div class="ps-h"><b>' + esc(o.code) + '</b> <span class="small">' + esc(o.name) + '</span>' + (o.spec ? ' <span class="small muted">' + esc(o.spec) + '</span>' : '') + '</div>' +
        '<div class="ps-g"><div><div class="small muted">📦 Packing std จากป้าย</div><div class="small">' + lblTxt + '</div></div>' +
        (adm ? '<label class="small">แก้ Packing std<input class="field ps-pk" type="number" inputmode="decimal" min="0" placeholder="' + (o.lbl ? kdFmt(o.lbl) : 'ชิ้น/กล่อง') + '" value="' + (ov || '') + '"></label>' +
              '<label class="small">ความสูงพาเลท (ซม.)<input class="field ps-h1" type="number" inputmode="decimal" min="1" max="2000" value="' + (o.h || '') + '"></label>' +
              '<button type="button" class="btn small primary ps-save">💾 บันทึก</button>'
          : '<div class="small">Packing std ที่ใช้: <b>' + (o.pack ? kdFmt(o.pack) : '-') + '</b>' + (ov ? ' <span class="muted">(แอดมินแก้)</span>' : '') + '<br>ความสูงพาเลท: <b>' + (o.h ? o.h + ' ซม.' : '-') + '</b></div>') +
        '</div></div>';
    }).join('') +
    (list.length > PSET.lim ? '<button type="button" class="btn small" id="psMore">ดูเพิ่ม (' + (list.length - PSET.lim) + ')</button>' : '');
  if ($('psMore')) $('psMore').onclick = function () { PSET.lim += 100; renderPartSetList(); };
  Array.prototype.forEach.call(el.querySelectorAll('.ps-save'), function (b) {
    b.onclick = function () {
      var row = b.closest('.ps-row'), code = row.getAttribute('data-psc');
      if (!adminOn()) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)'); renderPartSet(); return; }
      adminTouch();
      var pk = row.querySelector('.ps-pk').value.trim(), h = row.querySelector('.ps-h1').value.trim();
      var oldPk = String((HT.packs || {})[code] || ''), oldH = String(HT.parts[code] || '');
      var jobs = [];
      if (pk !== oldPk) jobs.push(['pack', pk]);
      if (h !== oldH) jobs.push(['part', h]);
      if (!jobs.length) { toast('ไม่มีอะไรเปลี่ยน'); return; }
      b.disabled = true;
      jobs.reduce(function (p, j) { return p.then(function () { return api('setHeights', j[0], [code], j[1], S.user || '', ADMIN_PIN); }); }, Promise.resolve())
        .then(function (d) { beep(true); toast('บันทึก ' + code + ' แล้ว', 2500); htApply(d); }, function (err) { b.disabled = false; beep(false); toast(err.message, 3500); });
    };
  });
}
function locHideSend(codes, on, done) {
  if (!adminOn()) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)'); return; }
  adminTouch();
  api('setHeights', 'hide', codes, on ? 1 : '', S.user || '', ADMIN_PIN).then(function (d) {
    beep(true); toast((on ? 'ลบ ' : 'กู้คืน ') + codes.length + ' Location แล้ว', 3000); HT.sel = {}; htApply(d); htBarRender(); if (done) done();
  }, function (err) { beep(false); toast(err.message, 3500); });
}
// สรุปช่องที่เลือกเป็นแถว (ชั้นวาง): "CP-07 ทั้งแถว (32)" หรือ "CP-05 5 ช่อง"
function locRackSummary(codes) {
  var by = {}; codes.forEach(function (c) { var k = c.replace(/-\d+[A-Z]$/, ''); (by[k] = by[k] || []).push(c); });
  var all = {}; (window.LOCATIONS_ALL || []).forEach(function (c) { var k = c.replace(/-\d+[A-Z]$/, ''); all[k] = (all[k] || 0) + 1; });
  return Object.keys(by).sort().map(function (k) { return '<b>' + esc(k) + '</b> ' + (by[k].length >= (all[k] || 0) ? 'ทั้งแถว' : '') + ' (' + by[k].length + ' ช่อง)'; }).join(' · ');
}
function locHideAsk(codes) {
  if (!codes.length) return;
  var map = (MAP.data && MAP.data.map) || {}, kdUse = {};
  (KD.rows || []).forEach(function (r) { kdUse[r[0]] = 1; });
  var busy = codes.filter(function (c) { return (map[c] && map[c].n) || kdUse[c]; });
  openModal('<h3>🚫 ลบ Location ' + codes.length + ' ช่อง?</h3><p class="small">' + locRackSummary(codes) + '</p>' +
    '<p class="small muted">ช่องที่ลบจะหายจากผัง ตัวเลือกช่อง และตัวหารความคืบหน้า · สแกนป้ายช่องนี้จะแจ้งว่า "ไม่มีจริงแล้ว" · ข้อมูลเดิมไม่ถูกลบ กู้คืนได้ที่ 🗂 ที่ลบแล้ว</p>' +
    (busy.length ? '<div class="msg warn small">⚠ มีของอยู่ ' + busy.length + ' ช่อง (ในแอปหรือ Kingdee): ' + esc(busy.slice(0, 8).join(', ') + (busy.length > 8 ? ' …' : '')) + ' — ควรย้ายของออกก่อน</div>' : '') +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn danger" id="mOk">🚫 ลบ ' + codes.length + ' ช่อง</button></div>');
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () { this.disabled = true; locHideSend(codes, true, closeModal); };
}
function locHiddenModal() {
  var h = Object.keys(window.LOC_HIDDEN || {}).sort(), by = {};
  h.forEach(function (c) { var k = c.replace(/-\d+[A-Z]$/, ''); (by[k] = by[k] || []).push(c); });
  openModal('<h3>🗂 Location ที่ลบแล้ว (' + h.length + ')</h3>' +
    (h.length ? '<div class="find-list">' + Object.keys(by).sort().map(function (k) {
      return '<div class="loc-hid-row"><span><b>' + esc(k) + '</b> <span class="small muted">' + by[k].length + ' ช่อง</span></span><button type="button" class="btn small" data-lhr="' + esc(k) + '">↩ กู้คืนแถวนี้</button></div>';
    }).join('') + '</div>' : '<p class="muted small">ยังไม่มี</p>') +
    '<div class="actions">' + (h.length ? '<button class="btn" id="lhAll">↩ กู้คืนทั้งหมด</button>' : '') + '<button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  if ($('lhAll')) $('lhAll').onclick = function () { locHideSend(h, false, closeModal); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-lhr]'), function (b) { b.onclick = function () { locHideSend(by[b.getAttribute('data-lhr')], false, locHiddenModal); }; });
}
function htOk() { return S.view === 'map' || S.view === 'kd'; } // ผัง + หน้า Kingdee (ไม่ใช่หน้านับสต๊อก)
function htSelList() { return Object.keys(HT.sel).sort(); }
// คลังปัจจุบันของช่องที่เลือก (สรุปสั้น)
function whSelText(sel) {
  var n = {}, none = 0; sel.forEach(function (c) { var w = whOf(c); if (w) n[w] = (n[w] || 0) + 1; else none++; });
  var t = Object.keys(n).map(function (w) { return whShort(w) + ' ' + n[w]; }); if (none) t.push('ยังไม่กำหนด ' + none);
  return 'คลังตอนนี้: ' + esc(t.join(' · '));
}
function htToggle(codes) {
  var allOn = codes.every(function (c) { return HT.sel[c]; });
  codes.forEach(function (c) { if (allOn) delete HT.sel[c]; else HT.sel[c] = 1; });
  codes.forEach(function (c) { Array.prototype.forEach.call(document.querySelectorAll('[data-cell="' + c + '"]'), function (b) { b.classList.toggle('ht-sel', !!HT.sel[c]); }); });
  htBarRender();
}
function htBarRender() {
  var bar = $('htBar');
  if (!HT.mode || !htOk()) { htBarRemove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'htBar'; bar.className = 'ht-bar'; document.body.appendChild(bar); }
  var sel = htSelList(), hs = sel.map(function (c) { return HT.cells[c]; }).filter(Boolean), same = hs.length === sel.length && hs.every(function (h) { return h === hs[0]; });
  var keep = { cm: $('htCm') ? $('htCm').value : '', wh: htBarRender.wh || '' };
  bar.innerHTML = '<button type="button" class="ht-x" id="htOff" aria-label="ปิด" title="ปิด">✕</button><div class="ht-row"><b>📏 ความสูง / 🏭 คลังช่อง</b> <span class="ht-adm">🔓 แอดมิน</span> <span class="small">เลือกแล้ว <b>' + sel.length + '</b> ช่อง' + (sel.length ? ' <span class="muted">(' + esc(sel.slice(0, 4).join(', ') + (sel.length > 4 ? ' …' : '')) + ')</span>' : ' — แตะช่อง / <b>กดค้างแล้วลาก</b> = เลือกเป็นกรอบ / แตะเลขชั้น (A, B) = ทั้งแถว / แตะชื่อชั้นวาง = ทั้งชั้นวาง') + '</span></div>' +
    '<div class="ht-row"><input id="htCm" class="field" type="number" inputmode="decimal" min="1" max="2000" placeholder="สูง (ซม.)" value="' + esc(keep.cm || (same && hs.length ? hs[0] : '')) + '">' +
    '<button class="btn small primary" id="htSave"' + (sel.length ? '' : ' disabled') + '>💾 บันทึก</button><button class="btn small" id="htClr"' + (sel.length ? '' : ' disabled') + '>🗑 ลบค่า</button>' +
    '<button class="btn small" id="htNone"' + (sel.length ? '' : ' disabled') + '>ยกเลิกเลือก</button><button class="btn small" id="htFit">🔍 หาช่องว่างที่สูงพอ</button>' +
    '<button class="btn small danger" id="htDel"' + (sel.length ? '' : ' disabled') + ' title="ลบ Location ที่เลือกออกจากผัง (แตะชื่อชั้นวาง = เลือกทั้งแถว)">🚫 ลบ Location</button>' +
    '<button class="btn small" id="htHid">🗂 ที่ลบแล้ว (' + Object.keys(window.LOC_HIDDEN || {}).length + ')</button>' +
    '</div>' +
    '<div class="ht-row"><b>🏭 คลัง</b><select id="htWh" class="field ht-whsel"><option value="">— เลือกคลัง —</option>' +
      whNames().map(function (w) { return '<option value="' + esc(w) + '"' + (keep.wh === w ? ' selected' : '') + '>' + esc(whShort(w)) + (!whCk(w) && whShort(w) !== w ? ' — ' + esc(w) : '') + '</option>'; }).join('') +
      '<option value="__new">＋ พิมพ์ชื่อคลังใหม่…</option></select>' +
      '<button class="btn small primary" id="htWhSave"' + (sel.length ? '' : ' disabled') + '>🏭 ตั้งคลังให้ช่องที่เลือก</button>' +
      '<button class="btn small" id="htWhClr"' + (sel.length ? '' : ' disabled') + '>ล้างคลัง</button>' +
      (sel.length ? '<span class="small muted">' + whSelText(sel) + '</span>' : '') + '</div>';
  function saveWh(w) {
    var pin = adminOn() ? ADMIN_PIN : ''; if (!pin) { htExit(); toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)'); return; } adminTouch();
    var n = sel.length; $('htWhSave').disabled = true;
    api('setHeights', 'wh', sel, w, S.user || '', pin).then(function (d) {
      htApply(d); HT.sel = {}; beep(true); toast((w ? 'ตั้งคลัง ' + whShort(w) + ' ให้ ' : 'ล้างคลัง ') + n + ' ช่องแล้ว', 3000); renderMapGrid(); htBarRender();
    }, function (err) { beep(false); toast(err.message, 3500); if ($('htWhSave')) $('htWhSave').disabled = false; });
  }
  $('htWh').onchange = function () {
    if (this.value !== '__new') { htBarRender.wh = this.value; return; }
    var nm = (window.prompt('ชื่อคลัง (เช่น ชื่อคลังใน Kingdee)') || '').trim();
    if (!nm) { this.value = htBarRender.wh || ''; return; }
    htBarRender.wh = nm; var o = document.createElement('option'); o.value = nm; o.textContent = nm; this.insertBefore(o, this.lastChild); this.value = nm;
  };
  $('htWhSave').onclick = function () { var w = $('htWh').value; if (!w || w === '__new') { toast('เลือกคลังก่อน'); return; } saveWh(w); };
  $('htWhClr').onclick = function () { saveWh(''); };
  function save(cm) {
    var pin = adminOn() ? ADMIN_PIN : ''; if (!pin) { htExit(); toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)'); return; } adminTouch();
    if (cm !== '' && !(Number(cm) > 0)) { toast('ใส่ความสูงเป็น ซม.'); $('htCm').focus(); return; }
    var n = sel.length; $('htSave').disabled = true;
    api('setHeights', 'cell', sel, cm, S.user || '', pin).then(function (d) {
      htApply(d); HT.sel = {}; beep(true); toast((cm === '' ? 'ลบความสูง ' : 'ตั้งความสูง ' + cm + ' ซม. ให้ ') + n + ' ช่องแล้ว', 3000); renderMapGrid(); htBarRender();
    }, function (err) { beep(false); toast(err.message, 3500); if ($('htSave')) $('htSave').disabled = false; });
  }
  $('htSave').onclick = function () { save($('htCm').value.trim()); };
  $('htClr').onclick = function () { save(''); };
  $('htNone').onclick = function () { HT.sel = {}; renderMapGrid(); htBarRender(); };
  $('htOff').onclick = htExit;
  $('htFit').onclick = function () { htFitModal(''); };
  $('htDel').onclick = function () { locHideAsk(sel); };
  $('htHid').onclick = locHiddenModal;
  htBarPad();
}
// แถบแอดมินลอยทับด้านล่างจอ → เว้นที่ท้ายหน้าเท่าความสูงแถบ ไม่งั้นแถวล่างสุด (เช่น CP-07, CP-08) เลื่อนขึ้นมาไม่ได้ / แตะไม่ได้
function htBarPad() { var bar = $('htBar'); document.body.style.paddingBottom = bar ? (bar.offsetHeight + 16) + 'px' : ''; }
function htBarRemove() { var bar = $('htBar'); if (bar) bar.remove(); document.body.style.paddingBottom = ''; }
window.addEventListener('resize', function () { if ($('htBar')) htBarPad(); });
// เตือนตอนเก็บของ: ความสูงพาร์ทเกินความสูงช่อง
function htWarnText(loc, part) {
  var c = HT.cells[String(loc || '').toUpperCase()], h = HT.parts[String(part || '').toUpperCase()];
  return c && h && h > c ? '⚠ ' + esc(part) + ' สูง ' + h + ' ซม. เกินช่อง ' + esc(loc) + ' (สูง ' + c + ' ซม.)' : '';
}
// ===== คลังของช่อง (แอดมินกำหนดบนผัง: โหมด 📏 → ลากเลือกช่อง → เลือกคลัง) =====
// ใช้: ไฮไลต์ช่องของคลังที่เลือก · แถบสีคลังใต้ช่อง + ป้ายชื่อคลังที่หัวแถว · เตือนของผิดคลัง (Kingdee) · แนะนำช่องว่างในคลังเดียวกันตอนเก็บของ
function whOf(c) { return (HT.whs || {})[c] || ''; }
function whAny() { for (var k in (HT.whs || {})) return true; return false; }
function whShort(w) { return whIcon(w) + ' ' + kdPubWhShort(w); }
// โลโก้คลัง = สายผลิตภัณฑ์ (🚗 Automobile · ⚡ Electric/Electronic) + ประเภท (📦 รอแพ็ค · ✅ FG · 🔧 รอประกอบ · 🤝 ลูกค้าส่งมา · 🛒 ซื้อมา · 🧱 วัตถุดิบ …)
function whIcon(w) {
  var n = String(w || '').toLowerCase(), a = '', b = '';
  if (/auto/.test(n)) a = '🚗'; else if (/electr/.test(n)) a = '⚡';
  if (/assembl/.test(n)) b = '🔧'; else if (/packag/.test(n)) b = '📦'; else if (/\bfg\b|finished/.test(n) && !/semi-finished/.test(n)) b = '✅';
  else if (/customer/.test(n)) b = '🤝'; else if (/purchas/.test(n)) b = '🛒'; else if (/raw/.test(n)) b = '🧱';
  else if (/scrap/.test(n)) b = '♻️'; else if (/return|reject|defect|\bng\b/.test(n)) b = '⛔'; else if (/semi/.test(n)) b = '⚙️';
  return (a + b) || '🏭';
}
// สีคลัง: ไล่จากชุดสีที่ต่างกันชัด ตามลำดับชื่อคลัง (คลังที่เรียงติดกันได้สีต่างกันมาก) · ชื่อที่ไม่อยู่ในรายการ ใช้ hash
var WH_PAL = ['#1565c0', '#d32f2f', '#2e7d32', '#ef6c00', '#6a1b9a', '#00838f', '#ad1457', '#5d4037', '#283593', '#827717', '#37474f', '#e91e63', '#00695c', '#212121'];
function whColor(w) {
  if (whColor.rows !== KD.rows || whColor.whs !== HT.whs) { // ผังเรียกทุกช่อง: คำนวณรายชื่อใหม่เมื่อข้อมูลเปลี่ยนเท่านั้น
    whColor.rows = KD.rows; whColor.whs = HT.whs; whColor.names = whNames();
  }
  var names = whColor.names, key = names.join('|');
  if (whColor.key !== key) { whColor.key = key; whColor.map = {}; names.forEach(function (x, i) { whColor.map[x] = WH_PAL[i % WH_PAL.length]; }); }
  if (whColor.map[w]) return whColor.map[w];
  var h = 0; String(w).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 9973; }); return WH_PAL[h % WH_PAL.length];
}
// รายชื่อคลัง: จาก Kingdee + ที่กำหนดไว้แล้ว
function whNames() {
  var o = {};
  (KD.rows || []).forEach(function (r) { if (r[7]) o[r[7]] = 1; });
  Object.keys(HT.whs || {}).forEach(function (c) { o[HT.whs[c]] = 1; });
  (typeof WH_LIST !== 'undefined' && WH_LIST || []).forEach(function (x) { var hit = Object.keys(o).some(function (k) { return whCk(k) && whCk(k)[0] === x[1]; }); if (!hit) o[x[0]] = 1; }); // คลังตามไฟล์ Warehouse ครบทุกคลัง
  (typeof WH_KD_ONLY !== 'undefined' && WH_KD_ONLY || []).forEach(function (w) { o[w] = 1; }); // + คลังใน Kingdee ที่ยังไม่มีรหัส CK
  return Object.keys(o).sort(function (a, b) { return whCkNum(a) - whCkNum(b) || (kdPubWhShort(a) < kdPubWhShort(b) ? -1 : 1); });
}
function whCellBar(c) { var w = whOf(c); return w ? '<i class="whb" style="background:' + whColor(w) + '"></i>' : ''; }
// ป้ายชื่อคลังที่หัวแถวชั้นวาง (จำนวนช่องต่อคลัง)
function whRackTags(rackCodes) {
  var n = {}; rackCodes.forEach(function (c) { var w = whOf(c); if (w) n[w] = (n[w] || 0) + 1; });
  return Object.keys(n).map(function (w) { return '<span class="wh-tag" style="background:' + whColor(w) + '" title="' + esc(w) + ' · ' + n[w] + ' ช่อง">' + esc(whShort(w)) + (Object.keys(n).length > 1 ? ' ' + n[w] : '') + '</span>'; }).join('');
}
// คลังของพาร์ท: คลังที่พาร์ทนี้มีของมากที่สุดใน Kingdee
function whOfPart(part) {
  part = String(part || '').toUpperCase(); if (!part) return '';
  var n = {}; (KD.rows || []).concat(KD.pub || []).forEach(function (r) { if (String(r[1]).toUpperCase() === part && r[7]) n[r[7]] = (n[r[7]] || 0) + 1; });
  return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; })[0] || '';
}
// ช่องว่างของคลัง: ไม่มีของทั้งในแอป (ผัง + รอส่ง) และใน Kingdee · need = ความสูงขั้นต่ำ (ซม., ถ้ามี)
function whEmptyCells(w, need) {
  var only = kdOnly(), map = (!only && MAP.data && MAP.data.map) || {}, pend = only ? {} : mapPendingByLoc(), kdUse = {};
  (KD.rows || []).forEach(function (r) { kdUse[r[0]] = 1; });
  return (window.LOCATIONS || []).filter(function (c) {
    if (whOf(c) !== w) return false;
    var m = map[c]; if ((m && m.n) || pend[c] || kdUse[c]) return false;
    return !need || (HT.cells[c] && HT.cells[c] >= need);
  });
}
// ของผิดคลัง: ช่องที่กำหนดเป็นคลัง A แต่มีของของคลังอื่นอยู่ → { ช่อง: { want, got: {คลัง: [พาร์ท…]}, kd: {คลัง: [พาร์ท…]}, app: {คลัง: [พาร์ท…]} } }
// แหล่งที่เช็ค (เลือกได้ · จำในเครื่อง): kd = ยอด Kingdee (คลังตามแถว Kingdee) · app = รายการที่แอปสแกนในผัง (คลังของพาร์ท+Lot จาก Kingdee ไม่มีใช้คลังหลักของพาร์ท) · both = ทั้ง 2
var WHM_SRC = { kd: '📦 Kingdee', app: '📱 แอปสแกน', both: 'ทั้ง 2' };
function whMisSrc() { if (kdOnly()) return 'kd'; var v = whMisSrc.v || store('pda_whmis_src'); return WHM_SRC[v] ? v : 'both'; } // จำในหน่วยความจำด้วย (localStorage เต็มจากยอด Kingdee → บันทึกไม่ได้)
function whMis() {
  // จำผลตามตัวข้อมูล (KD.rows / HT.whs / MAP.items ถูกแทนทั้งก้อนเมื่อโหลดใหม่) — เรียกทุกช่องบนผัง ห้าม JSON.stringify ทุกครั้ง (เคยทำให้ iPhone ค้าง)
  var src = whMisSrc(), nRec = S.recent.length;
  if (whMis.key !== null && whMis.rows === KD.rows && whMis.whs === HT.whs && whMis.snap === KD.snapshotAt && whMis.src === src && whMis.items === MAP.items && whMis.nRec === nRec) return whMis.v;
  whMis.rows = KD.rows; whMis.whs = HT.whs; whMis.snap = KD.snapshotAt; whMis.src = src; whMis.items = MAP.items; whMis.nRec = nRec; var key = 1;
  var out = {};
  function add(loc, want, wh, part, kind) {
    var o = out[loc] || (out[loc] = { want: want, got: {}, kd: {}, app: {} });
    [o.got, o[kind]].forEach(function (g) { var a = g[wh] || (g[wh] = []); if (a.indexOf(part) < 0) a.push(part); });
  }
  if (src !== 'app') (KD.rows || []).forEach(function (r) {
    var want = whOf(r[0]); if (!want || !r[7] || r[7] === want) return;
    add(r[0], want, r[7], r[1], 'kd');
  });
  if (src !== 'kd') {
    // คลังของพาร์ทจาก Kingdee (สร้างดัชนีครั้งเดียว — whOfPart ทีละรายการช้าเกินไปเมื่อมีหลายพันรายการ)
    var byPL = {}, byP = {};
    (KD.rows || []).concat(KD.pub || [], KD.pubX || []).forEach(function (r) {
      if (!r[7]) return; var pc = String(r[1]).toUpperCase(), pl = pc + '|' + String(r[2] || '');
      (byPL[pl] = byPL[pl] || {})[r[7]] = ((byPL[pl] || {})[r[7]] || 0) + 1;
      (byP[pc] = byP[pc] || {})[r[7]] = ((byP[pc] || {})[r[7]] || 0) + 1;
    });
    var top = function (m) { return m ? Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })[0] : ''; };
    mapAllItems().forEach(function (it) {
      if (!it.loc || isTestUser(it.by)) return;
      var want = whOf(it.loc); if (!want) return;
      var pc = String(it.part).toUpperCase(), wh = top(byPL[pc + '|' + String(it.lot || '')]) || top(byP[pc]);
      if (!wh || wh === want) return;
      add(it.loc, want, wh, it.part, 'app');
    });
  }
  whMis.key = key; whMis.v = out; return out;
}
// เตือนตอนเก็บของ: ช่องนี้กำหนดเป็นคลังอื่น → บอกช่องว่างในคลังของพาร์ทนี้
function whWarnText(loc, part) {
  if (!whAny()) return '';
  var lw = whOf(String(loc || '').toUpperCase()), pw = whOfPart(part);
  if (!lw || !pw || lw === pw) return '';
  var free = whEmptyCells(pw, HT.parts[String(part || '').toUpperCase()]);
  return '⚠ ช่อง ' + esc(loc) + ' เป็นคลัง <b>' + esc(whShort(lw)) + '</b> แต่ ' + esc(part) + ' อยู่คลัง <b>' + esc(whShort(pw)) + '</b>' +
    (free.length ? '<br>ช่องว่างในคลัง ' + esc(whShort(pw)) + ': ' + free.slice(0, 6).map(esc).join(', ') + (free.length > 6 ? ' … (' + free.length + ' ช่อง)' : '') : '');
}
// รายการของผิดคลัง (แตะเพื่อเปิดช่อง)
function whMisModal() {
  var mis = whMis(), cells = Object.keys(mis).sort(), src = whMisSrc();
  openModal('<h3>⚠ ของผิดคลัง (' + cells.length + ' ช่อง)</h3><p class="small muted">ช่องที่กำหนดเป็นคลังหนึ่ง แต่มีของของคลังอื่นอยู่</p>' +
    (kdOnly() ? '<p class="small muted">เช็คจากยอด Kingdee อย่างเดียว</p>' : '<div class="small">เช็คจาก: <span class="seg whm-seg">' + Object.keys(WHM_SRC).map(function (k) { return '<button type="button" data-whsrc="' + k + '" class="' + (k === src ? 'active' : '') + '">' + WHM_SRC[k] + '</button>'; }).join('') + '</span></div>' +
    '<p class="small muted">📦 Kingdee = คลังตามยอด Kingdee ของช่อง · 📱 แอปสแกน = ของที่สแกนเก็บในแอป (คลังของพาร์ท + Lot ตาม Kingdee)</p>') +
    (cells.length ? '<div class="find-list">' + cells.map(function (c) {
      var o = mis[c];
      return '<button type="button" class="find-item" data-whmc="' + esc(c) + '"><span class="find-main"><span class="find-top"><span class="loc-pill">' + esc(c) + '</span> กำหนดเป็น <b>' + esc(whShort(o.want)) + '</b></span>' +
        ['kd', 'app'].map(function (kind) { return Object.keys(o[kind]).map(function (w) { return '<span class="find-sub">' + (kind === 'kd' ? '📦 Kingdee' : '📱 แอป') + ' มีของคลัง <b>' + esc(whShort(w)) + '</b>: ' + esc(o[kind][w].slice(0, 4).join(', ')) + (o[kind][w].length > 4 ? ' …' : '') + '</span>'; }).join(''); }).join('') + '</span></button>';
    }).join('') + '</div>' : '<div class="muted small center pad">ไม่มี</div>') +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  Array.prototype.forEach.call($('modal').querySelectorAll('[data-whsrc]'), function (b) {
    b.onclick = function () { whMisSrc.v = b.getAttribute('data-whsrc'); store('pda_whmis_src', whMisSrc.v); whMisModal(); if (isMapView()) renderMap(); };
  });
  Array.prototype.forEach.call($('modal').querySelectorAll('[data-whmc]'), function (b) {
    b.onclick = function () { var c = b.getAttribute('data-whmc'); closeModal(); var z = locZone(c); if (isMapView() && !mapZoneShown(z) && mapLayout()[z]) { MAP.zone = z; renderMap(); } (isKdView() ? openKdCell : openMapCell)(c); };
  });
}
// ช่องว่างที่สูงพอ: ไม่มีของ · ความสูงช่อง ≥ ที่ต้องการ · เรียงจากพอดีที่สุด
function htFitModal(q) {
  openModal('<h3>🔍 หาช่องว่างที่สูงพอ</h3>' +
    '<div class="form-grid"><label>รหัสพาร์ท หรือ ความสูง (ซม.) <input id="hfQ" class="field" autocomplete="off" autocapitalize="characters" placeholder="เช่น 5001ZZ00291 หรือ 80" value="' + esc(q) + '"></label></div>' +
    '<div class="actions"><button class="btn primary" id="hfGo">ค้นหา</button></div><div id="hfOut"></div>' +
    (adminOn() ? '<details class="small"><summary>📐 ตั้งความสูงพาร์ท (แอดมิน)</summary><div class="form-grid"><label>รหัสพาร์ท <input id="hpP" class="field" autocapitalize="characters" value="' + esc(/^\d+(\.\d+)?$/.test(q) ? '' : q) + '"></label>' +
    '<label>สูง (ซม.) <input id="hpCm" class="field" type="number" inputmode="decimal"></label></div>' +
    '<button class="btn small primary" id="hpSave">💾 บันทึกความสูงพาร์ท</button></details>' : '') +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  function run() {
    var v = $('hfQ').value.trim().toUpperCase(), need = /^\d+(\.\d+)?$/.test(v) ? Number(v) : HT.parts[v], el = $('hfOut');
    if (!v) { el.innerHTML = ''; return; }
    // พาร์ทที่รู้คลัง และคลังนั้นกำหนดช่องไว้แล้ว → แนะนำเฉพาะช่องว่างในคลังนั้น
    var pw = /^\d/.test(v) ? '' : whOfPart(v), pwOn = pw && (window.LOCATIONS || []).some(function (c) { return whOf(c) === pw; });
    var whHead = pwOn ? '<div class="small"><span class="wh-tag" style="background:' + whColor(pw) + '">' + esc(whShort(pw)) + '</span> ' + esc(v) + ' อยู่คลัง ' + esc(pw) + ' → แสดงเฉพาะช่องของคลังนี้</div>' : '';
    if (!need && pwOn) {
      var fl = whEmptyCells(pw);
      el.innerHTML = whHead + '<div class="small">ยังไม่มีความสูงของพาร์ทนี้ (ไม่ดูความสูง) · ช่องว่างในคลังนี้ <b>' + fl.length + '</b> ช่อง</div>' +
        (fl.length ? '<div class="ht-fit">' + fl.slice(0, 60).map(function (c) { return '<button type="button" class="loc-pill" data-hfc="' + esc(c) + '">' + esc(c) + '</button>'; }).join(' ') + '</div>' : '<div class="msg warn small">ไม่มีช่องว่างในคลังนี้</div>');
      bindHf(); return;
    }
    if (!need) { el.innerHTML = '<div class="msg warn small">ยังไม่มีความสูงของพาร์ท ' + esc(v) + ' — ใส่ด้านล่าง (แอดมิน) หรือพิมพ์ความสูงเป็น ซม.</div>'; if ($('hpP')) $('hpP').value = v; return; }
    var map = (MAP.data && MAP.data.map) || {}, pend = mapPendingByLoc(), kdUse = {};
    (KD.rows || []).forEach(function (r) { kdUse[r[0]] = 1; }); // ว่าง = ไม่มีของทั้งในแอปและใน Kingdee
    var noH = 0, list = (window.LOCATIONS || []).filter(function (c) { var m = map[c]; if ((m && m.n) || pend[c] || kdUse[c]) return false; if (pwOn && whOf(c) !== pw) return false; if (!HT.cells[c]) { noH++; return false; } return HT.cells[c] >= need; })
      .sort(function (a, b) { return HT.cells[a] - HT.cells[b] || (a < b ? -1 : 1); });
    el.innerHTML = whHead + '<div class="small">ต้องการสูงอย่างน้อย <b>' + need + ' ซม.</b>' + (/^\d/.test(v) ? '' : ' (' + esc(v) + ')') + ' · ช่องว่าง (ไม่มีของทั้งในแอปและ Kingdee) ที่สูงพอ <b>' + list.length + '</b> ช่อง' +
      (noH ? ' <span class="muted">· ช่องว่างที่ยังไม่ใส่ความสูง ' + noH + ' ช่อง (ไม่นับ)</span>' : '') + '</div>' +
      (list.length ? '<div class="ht-fit">' + list.slice(0, 60).map(function (c) { return '<button type="button" class="loc-pill" data-hfc="' + esc(c) + '">' + esc(c) + ' <span class="small muted">' + HT.cells[c] + '</span></button>'; }).join(' ') + '</div>' +
        (list.length > 60 ? '<div class="small muted">… อีก ' + (list.length - 60) + ' ช่อง</div>' : '') : '<div class="msg warn small">ไม่มีช่องว่างที่สูงพอ</div>');
    bindHf();
  }
  function bindHf() {
    Array.prototype.forEach.call($('hfOut').querySelectorAll('[data-hfc]'), function (b) { b.onclick = function () { var c = b.getAttribute('data-hfc'); closeModal(); var z = locZone(c); if (isMapView() && !mapZoneShown(z) && mapLayout()[z]) { MAP.zone = z; renderMap(); } (isKdView() ? openKdCell : openMapCell)(c); }; });
  }
  $('hfGo').onclick = run;
  $('hfQ').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  if ($('hpSave')) $('hpSave').onclick = function () {
    var part = $('hpP').value.trim().toUpperCase(), cm = $('hpCm').value.trim(), pin = adminOn() ? ADMIN_PIN : '';
    if (!part) { toast('ใส่รหัสพาร์ท'); return; } if (!pin) { toast('ต้องเข้าโหมดแอดมินก่อน'); return; }
    api('setHeights', 'part', [part], cm, S.user || '', pin).then(function (d) { htApply(d); beep(true); toast(cm ? 'ตั้งความสูง ' + part + ' = ' + cm + ' ซม.' : 'ลบความสูง ' + part, 3000); $('hfQ').value = part; run(); },
      function (err) { beep(false); toast(err.message, 3500); });
  };
  if (q) run(); else setTimeout(function () { $('hfQ').focus(); }, 50);
}
function renderMap() {
  var zones = Object.keys(mapLayout()).sort(); // เรียงโซนตามตัวอักษร (CA … CJ, CO, CP, CQ)
  if (!MAP.zone || zones.indexOf(MAP.zone) < 0) MAP.zone = (S.location && zones.indexOf(locZone(S.location)) >= 0) ? locZone(S.location) : zones[0];
  store('pda_map_zone', MAP.zone);
  var KDV = isKdView(), STV = S.view === 'stock';
  if (STV && SDB.on) { renderStockDash(); return; }
  if (!STV) document.body.classList.remove('tv-mode');
  // แท็บ Kingdee / นับสต๊อก: แถบสรุป + ปุ่มเลือกโซนอยู่ติดผัง (ไม่ต้องเลื่อนขึ้นไปบนสุด)
  var zoneHead = '<div id="mapSum" class="map-sum muted small">กำลังโหลด…</div>';
  var zoneSeg = '<div class="seg">' + zones.filter(function (z) { return !(mapPairOn() && z === MAP_PAIR[1]); }).map(function (z) {
    var pair = mapPairOn() && z === MAP_PAIR[0];
    var act = pair ? MAP_PAIR.indexOf(MAP.zone) >= 0 : z === MAP.zone;
    return '<button data-zone="' + z + '" class="' + (act ? 'active' : '') + '">' + (pair ? MAP_PAIR.join(' | ') : z) + '</button>';
  }).join('') + '</div>';
  $('main').innerHTML =
    '<section class="map-top">' +
      (KDV ? '' : zoneHead) +
      '<div class="map-bar">' +
        (KDV ? '' : zoneSeg) +
        (KDV ? '' : '<div class="seg">' +
          MAP_MODES.map(function (o) { return '<button data-mode="' + o[0] + '" class="' + (MAP.mode === o[0] ? 'active' : '') + '">' + o[1] + '</button>'; }).join('') +
        '</div>') +
        (!KDV && MAP.mode === 'custom' ? '<div class="kdm-dates map-dates"><label>ตั้งแต่ <input type="date" id="mapFrom" class="field" value="' + esc(MAP.from) + '" max="' + workDay() + '"></label>' +
          '<label>ถึง <input type="date" id="mapTo" class="field" value="' + esc(MAP.to) + '" max="' + workDay() + '"></label></div>' : '') +
        '<button class="btn small live-btn' + (MAP.live ? ' active' : '') + '" id="mapLive" title="โหลดผังใหม่เองทุก 30 วินาที (เฉพาะตอนเปิดหน้าผังอยู่)">' +
          '<i class="live-dot"></i>อัปเดตอัตโนมัติ</button><span id="mapAge" class="muted small map-age"></span>' +
        (KDV ? '' : '<button class="btn small' + (MAP.trail ? ' active' : '') + '" id="mapTrail" title="แสดงลูกศร 10 Action ล่าสุด (บันทึก / ย้าย / แก้ยอด / ลบ)">➜ ' + TRAIL_N + ' Action ล่าสุด</button>') +
        (STV ? '' : '<button class="btn small' + (HT.mode ? ' active' : '') + '" id="mapHt" title="ใส่ความสูงช่อง / กำหนดคลังของช่อง (เลือกทีละหลายช่อง) · หาช่องว่างที่สูงพอ">📏 ความสูง / 🏭 คลังช่อง</button>') +
        '<button class="btn small" id="mapReload">🔄</button>' +
      '</div>' +
      (STV ? stockTopHtml() : KDV ? kdTopHtml() :
      '<div class="map-search ac-wrap"><input id="mapQ" class="field" placeholder="🔍 ค้นหาของ: Lot / รหัส / ชื่อ / Location (พิมพ์บางส่วนได้)" autocomplete="off" value="' + esc(MAP.q) + '">' +
        '<button type="button" id="mapQx" class="map-qx' + (MAP.q ? '' : ' hidden') + '" title="ล้างการค้นหา">✕</button>' +
        '<div id="mapQSug" class="ac-list hidden"></div></div>' +
      '<button type="button" class="btn map-scan-btn" id="mapScanCam">📸 สแกนเช็ค <span class="muted small">(หรือยิงหัวสแกน PDA ได้เลย)</span></button>' +
      '<div id="mapScanOut">' + (MAP.scanMsg || '') + '</div>' +
      '<div id="mapFind"></div>' +
      '<div id="rpPanel"></div>') +
    '</section>' +
    // คำอธิบายสีช่อง (legend) อยู่ใต้การ์ดความเคลื่อนไหวล่าสุด ติดกับผัง
    (STV ? '<div id="tvPanel"></div>' : '') +
    (KDV ? (STV ? '<div id="stkTagCard" class="stk-tag-side"></div>' : '') + '<div class="map-zone-dock">' + zoneHead + '<div class="map-bar">' + zoneSeg + '</div></div><div id="mapOut"></div>' : '<div id="mapRecent"></div>' +
      '<div id="noteBar"></div><div id="mapLegend" class="map-legend small"><span><i class="lg empty"></i>ว่าง</span><span><i class="lg used"></i>มีของ</span>' +
        '<span><i class="lg today"></i>สแกน/แก้ ' + esc(mapRangeLabel()) + '</span><span><i class="lg cur"></i>Location ปัจจุบัน</span>' +
        '<span><i class="lg hot"></i>เคลื่อนไหวใน 1 ชม.</span><span><i class="lg latest"></i>ล่าสุด</span>' +
        (MAP.trail ? '<span><i class="lg-trail"></i><i class="trail-badge">1</i>' + TRAIL_N + ' Action ล่าสุด เรียงตามเวลา (1 = ล่าสุด, จาง = เก่ากว่า)</span><span><i class="lg-move"></i>ย้ายของ: ต้นทาง → ปลายทาง</span>' : '') +
        (whAny() ? '<span><i class="lg-mk"></i>ของผิดคลัง</span>' : '') + '<span><i class="neq-dot">≠</i>ไม่ตรง Kingdee</span></div>' +
      '<div id="mapOut"></div><div id="rpDock" class="rp-dock"></div>');
  Array.prototype.forEach.call(document.querySelectorAll('[data-zone]'), function (b) {
    b.onclick = function () { MAP.zone = b.getAttribute('data-zone'); renderMap(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) {
    b.onclick = function () {
      MAP.mode = b.getAttribute('data-mode');
      if (MAP.mode === 'custom' && !MAP.from) { MAP.from = MAP.to = workDay(); }
      renderMap();
    };
  });
  ['mapFrom', 'mapTo'].forEach(function (id) {
    var e = $(id); if (!e) return;
    e.onchange = function () {
      if (!this.value) return;
      if (id === 'mapFrom') { MAP.from = this.value; if (!MAP.to || MAP.to < MAP.from) MAP.to = MAP.from; }
      else { MAP.to = this.value; if (!MAP.from || MAP.from > MAP.to) MAP.from = MAP.to; }
      store('pda_map_from', MAP.from); store('pda_map_to', MAP.to); renderMap();
    };
  });
  $('mapReload').onclick = function () { loadMap(true); if (KDV) { loadKd(true); loadCount(); } if (STV) loadCountScans(true); };
  $('mapLive').onclick = function () {
    MAP.live = !MAP.live; store('pda_map_live', MAP.live ? '1' : '0');
    this.classList.toggle('active', MAP.live); mapAgeTick();
    if (MAP.live && Date.now() - MAP.loadedAt > MAP_LIVE_MS) loadMap();
    toast(MAP.live ? 'เปิดอัปเดตอัตโนมัติ (ทุก 30 วินาที)' : 'ปิดอัปเดตอัตโนมัติ');
  };
  if ($('mapHt')) $('mapHt').onclick = function () { if (HT.mode) { htExit(); return; } htEnter(); };
  htBarRender(); htLoad();
  if ($('mapTrail')) $('mapTrail').onclick = function () { MAP.trail = !MAP.trail; store('pda_map_trail', MAP.trail ? '1' : '0'); renderMap(); };
  if (STV) { stkTvInit(); stkHelpInit(); renderKdSnap(); renderKdRound(); bindKdFind(); $('stkPick').onclick = function () { openLocationPicker({ title: 'เลือกช่องที่จะนับ', current: S.location, onPick: startCountCell }); }; kdCheck(); loadCount(); loadCountScans(); } else if (KDV) { bindKdTop(); kdCheck(); loadCount(); }
  bindMapSearch();
  if ($('mapScanCam')) $('mapScanCam').onclick = function () { openCameraScanner(mapScanCheck); };
  bindMapScanOut();
  renderRpPanel();
  if (MAP.data) renderMapGrid();
  loadMap();
}

function loadMap(manual, live) { // live = รีเฟรชอัตโนมัติ (ยอมรับผลที่เก่าไม่เกิน 15 วิ)
  if (MAP.loading) return;
  if (!apiUrl()) { MAP.err = 'ยังไม่ได้ตั้งค่า API URL (กด ⚙)'; renderMapGrid(); return; }
  MAP.loading = true;
  if ($('mapReload')) $('mapReload').disabled = true;
  api('getLocationMap', { sig: MAP.itemsSig, ver: MAP.data ? (MAP.ver || '') : '', live: live ? 1 : 0 }).then(function (d) {
    if (d.ver) MAP.ver = d.ver;
    if (d.same) d = MAP.data; // ผังไม่เปลี่ยน → ใช้ข้อมูลเดิม (เซิร์ฟเวอร์ไม่ต้องอ่านชีต)
    if (d.items) { MAP.items = d.items; MAP.itemsSig = d.sig || ''; storeJson('pda_map_items', d.items); store('pda_map_sig', MAP.itemsSig); }
    // ช่องที่มีความเคลื่อนไหวใหม่ตั้งแต่โหลดครั้งก่อน → กระพริบให้เห็น
    var old = MAP.data && MAP.data.map, fresh = {};
    if (old) Object.keys(d.map || {}).forEach(function (code) {
      var a = old[code], b = d.map[code];
      if (b && b.last && (!a || a.last !== b.last || a.n !== b.n)) fresh[code] = 1;
    });
    MAP.fresh = fresh;
    MAP.loading = false; MAP.data = d; MAP.err = ''; S.online = true; MAP.loadedAt = Date.now();
    try { var dc = {}; Object.keys(d).forEach(function (k) { if (k !== 'items') dc[k] = d[k]; }); storeJson('pda_map_data', dc); } catch (e) { /* พื้นที่เครื่องเต็ม → ไม่เก็บ */ }
    if (S.view === 'parts') renderPartSetList();
    if (S.view === 'history') { kdCompute.key = null; renderHistoryList(); }
    if (isMapView()) {
      renderMapGrid(); MAP.fresh = {};
      var nf = Object.keys(fresh).length;
      if (manual) toast('อัปเดตผังแล้ว'); else if (nf) toast('มีความเคลื่อนไหวใหม่ ' + nf + ' ช่อง', 2000);
    }
    mapAgeTick();
  }, function (err) {
    MAP.loading = false; MAP.err = err.message;
    if (err.network) S.online = false;
    if (isMapView()) renderMapGrid();
  });
}

// อัปเดตอัตโนมัติ: ทุก 30 วินาที เฉพาะตอนอยู่หน้าผัง + หน้าจอไม่ได้ซ่อน + ไม่ได้เล่นย้อนหลัง
function mapLiveDue() {
  return MAP.live && isMapView() && document.visibilityState !== 'hidden' && !RP.open && !MAP.loading &&
    $('modal').classList.contains('hidden') && Date.now() - MAP.loadedAt >= MAP_LIVE_MS;
}
function mapAgeTick() {
  var el = $('mapAge'); if (!el) return;
  if (!MAP.loadedAt) { el.textContent = ''; return; }
  var sec = Math.round((Date.now() - MAP.loadedAt) / 1000);
  el.textContent = 'อัปเดต ' + (sec < 5 ? 'เมื่อสักครู่' : sec < 60 ? sec + ' วิ.ที่แล้ว' : Math.floor(sec / 60) + ' นาทีที่แล้ว') +
    (MAP.live && RP.open ? ' · หยุดระหว่างเล่นย้อนหลัง' : '');
}
setInterval(function () {
  if (!isMapView()) return;
  mapAgeTick();
  if (mapLiveDue()) { loadMap(false, true); if (isKdView()) loadCount(); }
}, 5000);
// นับสต๊อก: ซิงก์ (ทุก 5 วินาที) รอบ/สถานะ "นับเสร็จ"/รายการนับของทุกคนอัตโนมัติ ทั้งหน้าผังและหน้าสแกน (เดิมซิงก์เฉพาะผัง Kingdee → คนที่สองยังเห็นสถานะเก่า สีผังไม่เปลี่ยน)
var STK_SYNC_MS = 5000;
function stkSyncWanted() { return document.visibilityState !== 'hidden' && (S.view === 'stock' || isStockScan()) && !!apiUrl(); }
function stkSync(force) {
  if (!stkSyncWanted()) return;
  if (!force && Date.now() - (stkSync.at || 0) < (KD.noSync ? STK_SYNC_MS : stkSyncInterval()) - 1000) return;
  stkSync.at = Date.now();
  flushMarks(); renderSync();
  if (!KD.noSync) { countSync(!!force); return; }
  loadCountOld();
  if (!KD.countItemsLoading) loadCountScansOld(true);
}
// หน้าผังนับสต๊อก: บอกชัด ๆ เมื่อข้อมูลของคนอื่นไม่อัปเดต / มี "นับเสร็จ" ที่ยังส่งไม่ถึงเซิร์ฟเวอร์
function stkStaleTick() {
  var ms = $('mapSum'), el = $('stkStale');
  if (!ms || S.view !== 'stock') { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'stkStale'; el.className = 'msg warn small'; ms.parentNode.insertBefore(el, ms); }
  var pm = markQueue().length, st = KD.countItemsLoadedAt ? Math.floor((Date.now() - KD.countItemsLoadedAt) / 60000) : 0, t = [];
  if (st >= 1) t.push('⚠ ข้อมูลการนับของคนอื่นไม่อัปเดตมา <b>' + st + ' นาที</b> (เน็ต/เซิร์ฟเวอร์ช้า) — สีช่องอาจไม่ตรงกับเครื่องอื่น');
  if (pm) t.push('🔒 มี "นับเสร็จ" รอส่ง <b>' + pm + ' ช่อง</b> — เครื่องอื่นจะเห็นหลังส่งสำเร็จ');
  el.style.display = t.length ? '' : 'none'; el.innerHTML = t.join('<br>');
}
setInterval(function () { stkSync(); stkStaleTick(); }, 2500);
document.addEventListener('visibilitychange', function () { stkSync(true); });
// กลับมาเปิดหน้าจอ (ปลดล็อกมือถือ / สลับแท็บกลับมา) → โหลดทันทีถ้าข้อมูลเก่าเกิน 30 วินาที
document.addEventListener('visibilitychange', function () { if (mapLiveDue()) loadMap(); });

// ===== ค้นหาบนผัง: "ของอยู่ไหน" + FIFO (ของเข้าก่อน = ลำดับ 1) =====
// ค้นจากรายการกล่องที่โหลดมากับผัง (อัปเดตทุกรอบ 30 วินาที) + รายการรอส่งในเครื่อง → ผลขึ้นทันที
// เวลา ISO (ในเครื่อง) → 'yyyy-MM-dd HH:mm' เวลาไทย เหมือนในชีต
function bkkMin(at) {
  at = String(at || '');
  if (at.indexOf('T') < 0) return at.slice(0, 16);
  var t = Date.parse(at); if (isNaN(t)) return '';
  var d = new Date(t + 7 * 3600000);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
}
// Lot ที่เซิร์ฟเวอร์เติมให้จาก Kingdee (กล่องสแกนเข้าโดยไม่มี Lot · ช่อง+รหัส+ยอดตรงกับ Kingdee) — note มีคำว่า "Lot ดึงจาก Kingdee"
var LOT_KD_HTML = '<span class="lot-kd" title="กล่องนี้สแกนเข้าโดยไม่มี Lot — ระบบเติม Lot ให้จาก Kingdee เพราะช่อง รหัส และยอดตรงกัน">(ดึงจาก Kingdee)</span>';
function lotKdTag(r) { return r && String(r.note || '').indexOf('Lot ดึงจาก Kingdee') >= 0 ? ' ' + LOT_KD_HTML : ''; }
function mapAllItems() {
  var seen = {};
  var out = MAP.items.map(function (r) {
    seen[r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3]] = 1;
    return { loc: r[0], part: String(r[1] || ''), lot: String(r[2] || ''), at: r[3], qty: r[4], unit: kdUnitOf(r[1]) || r[5], by: String(r[6] || ''), ed: String(r[7] || ''), lotKd: !!r[8] };
  });
  // รายการรอส่ง + ที่เครื่องนี้เพิ่งส่งขึ้นไปแต่ผังยังไม่ได้โหลดใหม่
  S.recent.forEach(function (r) {
    if (!r.location || (r.status !== 'pending' && r.status !== 'saved')) return;
    var part = String(r.part_code || r.qr_raw || ''), lot = String(r.lot_no || ''), at = bkkMin(r.scanned_at);
    if (r.status === 'saved' && seen[r.location + '|' + part + '|' + lot + '|' + at]) return;
    if (r.status === 'saved' && !MAP.items.length) return;
    out.push({ loc: r.location, part: part, lot: lot, at: at, qty: r.qty, unit: kdUnitOf(part) || r.unit, by: String(r.scanned_by || ''), pending: r.status === 'pending' });
  });
  return out;
}
function mapIsLocQ(q) { return /^[A-Z]{2}-?\d/.test(q) || /^[A-Z]{2}-/.test(q); }
function mapFind() {
  var q = String(MAP.q || '').trim().toUpperCase(); if (!q) return null;
  var hits = [];
  if (mapIsLocQ(q)) {
    // CO1 / CO-1 → CO-01 · CO12 → CO-12 (ชั้นวางเป็นเลข 2 หลัก)
    var qq = q.replace(/^([A-Z]{2})-?(\d)(?!\d)/, '$1-0$2').replace(/^([A-Z]{2})(\d)/, '$1-$2');
    var codes = (window.LOCATIONS || []).filter(function (c) { return c.indexOf(qq) === 0; });
    var set = {}; codes.forEach(function (c) { set[c] = 1; });
    hits = mapAllItems().filter(function (it) { return set[it.loc]; });
    var res = mapFindGroup(hits);
    codes.forEach(function (c) { if (!res.cells[c]) res.cells[c] = { n: 0, rank: 99, items: [] }; });
    res.locMode = true; res.locCount = codes.length;
    return res;
  }
  hits = mapAllItems().filter(function (it) {
    if (it.lot.toUpperCase().indexOf(q) >= 0 || it.part.toUpperCase().indexOf(q) >= 0) return true;
    var b = bomInfo(it.part);
    return !!(b && ((b.name || '').toUpperCase().indexOf(q) >= 0 || (b.spec || '').toUpperCase().indexOf(q) >= 0));
  });
  return mapFindGroup(hits);
}
// รวมผลตามช่อง · เรียงช่องตามกล่องที่เข้าเก่าสุดก่อน (FIFO)
function mapFindGroup(hits) {
  var cells = {}, list = [];
  hits.forEach(function (it) {
    var c = cells[it.loc];
    if (!c) { c = cells[it.loc] = { loc: it.loc, n: 0, items: [], oldest: it.at || '9' }; list.push(c); }
    c.n++; c.items.push(it);
    if ((it.at || '9') < c.oldest) c.oldest = it.at || '9';
  });
  list.sort(function (a, b) { return a.oldest < b.oldest ? -1 : a.oldest > b.oldest ? 1 : a.loc < b.loc ? -1 : 1; });
  list.forEach(function (c, i) {
    c.rank = i + 1;
    c.items.sort(function (a, b) { return (a.at || '9') < (b.at || '9') ? -1 : 1; });
  });
  var zones = {};
  list.forEach(function (c) { var z = locZone(c.loc); zones[z] = (zones[z] || 0) + c.n; });
  return { cells: cells, list: list, total: hits.length, zones: zones };
}
// รวมยอดตามหน่วย เช่น "1,250 EA" หรือ "1,250 EA + 3.5 kg" · กล่องที่ไม่มีจำนวน = นับแยก
function findQtyText(items) {
  var by = {}, order = [], noQ = 0;
  items.forEach(function (x) {
    var q = x.qty === '' || x.qty == null ? NaN : Number(x.qty);
    if (isNaN(q)) { noQ++; return; }
    var u = String(x.unit || '').trim().toUpperCase() || '';
    if (!(u in by)) { by[u] = 0; order.push(u); }
    by[u] += q;
  });
  var t = order.map(function (u) { return fmtQty(Math.round(by[u] * 1000) / 1000, u); }).join(' + ');
  return t + (noQ ? (t ? ' ' : '') + '(ไม่ระบุจำนวน ' + noQ + ' กล่อง)' : '');
}
function renderMapFind(find) {
  var el = $('mapFind'); if (!el) return;
  var top = document.querySelector('.map-top'); if (top) top.classList.toggle('tall', !!find);
  if ($('mapQx')) $('mapQx').classList.toggle('hidden', !MAP.q);
  if (!find) { el.innerHTML = ''; return; }
  var q = MAP.q.trim();
  if (!find.list.length) {
    el.innerHTML = '<div class="find-box"><div class="find-sum">' + (find.locMode
      ? 'Location <b>' + esc(q.toUpperCase()) + '</b>: ' + (find.locCount ? find.locCount + ' ช่อง · ว่างทั้งหมด' : 'ไม่พบ Location นี้')
      : 'ไม่พบ "<b>' + esc(q) + '</b>" ในคลัง') + '</div></div>';
    return;
  }
  var zs = Object.keys(find.zones).sort();
  var shownCells = MAP.findAll ? find.list : find.list.slice(0, 8);
  el._html = null; el.innerHTML = '<div class="find-box">' +
    (find.locMode ? '' : '<div class="find-total">รวม <b>' + esc(findQtyText(find.list.reduce(function (a, c) { return a.concat(c.items); }, []))) + '</b></div>') +
    '<div class="find-sum">พบ <b>' + find.total + '</b> กล่อง ใน <b>' + find.list.length + '</b> ช่อง' +
      (zs.length > 1 || !mapZoneShown(zs[0]) ? ' · ' + zs.map(function (z) {
        return '<button type="button" class="find-zone' + (mapZoneShown(z) ? ' on' : '') + '" data-fz="' + z + '">' + esc(z) + ' ' + find.zones[z] + '</button>';
      }).join('') : '') + '</div>' +
    (find.locMode ? '' : '<div class="muted small">เรียงตาม FIFO: <i class="fifo-badge first inline">1</i> = ของเข้าก่อน ควรหยิบก่อน</div>') +
    '<div class="find-list">' + shownCells.map(function (c) {
      var it = c.items[0], b = bomInfo(it.part) || {}, lots = {};
      c.items.forEach(function (x) { if (x.lot) lots[x.lot] = 1; });
      var lotList = Object.keys(lots);
      return '<button type="button" class="find-item" data-fc="' + esc(c.loc) + '">' +
        (find.locMode ? '' : '<i class="fifo-badge' + (c.rank === 1 ? ' first' : '') + ' inline">' + c.rank + '</i>') +
        '<span class="find-main"><span class="find-top"><span class="loc-pill">' + esc(c.loc) + '</span> ' + (find.locMode ? '' : '<b class="find-qty">' + esc(findQtyText(c.items)) + '</b> · ') + '<b>' + c.n + '</b> กล่อง' +
          (c.items.some(function (x) { return x.pending; }) ? ' <span class="tag pending">รอส่ง</span>' : '') + '</span>' +
        '<span class="find-sub">' + markQ(it.part, q) + (b.name ? ' · ' + markQ(b.name, q) : '') +
          (lotList.length ? ' · Lot ' + lotList.slice(0, 2).map(function (l) { return markQ(l, q); }).join(', ') + (lotList.length > 2 ? ' +' + (lotList.length - 2) : '') : '') + '</span>' +
        '<span class="find-sub muted">เข้า ' + esc(fmtWhen(it.at)) + '</span></span></button>';
    }).join('') + '</div>' +
    (find.list.length > 8 ? '<button type="button" class="btn small" id="findMore">' + (MAP.findAll ? 'ย่อ' : 'ดูทั้งหมด ' + find.list.length + ' ช่อง') + '</button>' : '') +
  '</div>';
  Array.prototype.forEach.call(el.querySelectorAll('[data-fz]'), function (b) {
    b.onclick = function () { MAP.zone = b.getAttribute('data-fz'); renderMap(); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-fc]'), function (b) {
    b.onclick = function () { mapGotoCell(b.getAttribute('data-fc')); };
  });
  if ($('findMore')) $('findMore').onclick = function () { MAP.findAll = !MAP.findAll; renderMapGrid(); };
}
// ===== สแกนเช็คในหน้าผัง =====
// สแกนป้าย Location → เลื่อนไปที่ช่อง + เปิดช่อง · สแกนป้ายกล่อง → หาว่าอยู่ช่องไหน → เลื่อนไปที่ช่อง + เปิดรายละเอียดกล่อง
// ไม่พบ (ยังไม่ได้เก็บ / เอาออก/ลบไปแล้ว) → บอกผล + ปุ่มไปเก็บเข้า Location
// เก็บข้อความไว้ใน MAP.scanMsg — ผังวาดใหม่ (เปลี่ยนโซน) แล้วข้อความยังอยู่
function mapScanOut(cls, html) { MAP.scanMsg = '<div class="msg ' + cls + ' small">' + html + '</div>'; var el = $('mapScanOut'); if (el) el.innerHTML = MAP.scanMsg; bindMapScanOut(); }
function bindMapScanOut() { var b = $('mapScanStore'); if (b && MAP.scanRaw) b.onclick = function () { var raw = MAP.scanRaw; MAP.scanMsg = ''; S.view = 'scan'; S.outMode = false; render(); handleScan(raw); }; }
function mapScanCheck(raw) {
  var chk = checkScan(raw), text = chk.text;
  if (!text) return;
  MAP.scanRaw = raw;
  if (chk.error) { beep(false); mapScanOut('err', '❌ ' + esc(chk.error)); return; }
  var loc = asLocation(text);
  if (loc) { beep(true); mapScanOut('ok', '📍 สแกน Location <b>' + esc(loc) + '</b>'); mapGotoCell(loc); setTimeout(function () { openMapCell(loc); }, 250); return; }
  var p = parseQr(text);
  var pend = S.recent.filter(function (r) { return r.status === 'pending' && r.qr_raw === p.qr_raw; })[0];
  if (pend) { beep(true); mapScanOut('warn', '⏳ <b>' + esc(p.part_code) + '</b> รอส่งจากเครื่องนี้ → <b>' + esc(pend.location) + '</b>'); mapGotoCell(pend.location); return; }
  mapScanOut('idle', '🔎 กำลังหา <b>' + esc(p.part_code || p.qr_raw) + '</b>' + (p.lot_no ? ' · Lot ' + esc(p.lot_no) : '') + '…');
  api('findPackage', p.qr_raw, p.part_code, p.lot_no, p.pkg_ref).then(function (list) {
    var hit = (list || []).filter(function (r) { return r.exact; })[0] || (list || [])[0];
    if (!hit) {
      beep(false);
      mapScanOut('err', '❌ ไม่พบ <b>' + esc(p.part_code || p.qr_raw) + '</b>' + (p.lot_no ? ' Lot ' + esc(p.lot_no) : '') + (p.pkg_ref ? ' · Pkg ' + esc(p.pkg_ref) : '') +
        ' ใน Location ใดเลย (ยังไม่ได้เก็บเข้า หรือเอาออก/ลบไปแล้ว) <button class="btn small" id="mapScanStore">📥 ไปเก็บเข้า Location</button>');
      return;
    }
    beep(true);
    var more = list.length > 1 ? ' · มี ' + list.length + ' รายการที่ตรงกัน: ' + list.map(function (r) { return esc(r.location); }).join(', ') : '';
    mapScanOut('ok', '✅ <b>' + esc(hit.part_code) + '</b> ' + (hit.qty !== '' ? esc(fmtQty(hit.qty, kdU(hit))) : '') + ' อยู่ที่ <b>' + esc(hit.location) + '</b>' +
      (hit.exact ? '' : ' <span class="small">(Package เดียวกัน คนละป้าย)</span>') + more);
    mapGotoCell(hit.location);
    setTimeout(function () { openTimeline(hit.scan_id); }, 300);
  }, function (err) { beep(false); mapScanOut('err', 'ค้นหาไม่ได้: ' + esc(err.message)); });
}
// หัวสแกน PDA ในหน้าผัง: ตัวอักษรที่เข้ามาตอนไม่ได้อยู่ในช่องพิมพ์ → เก็บไว้ แล้วเช็คเมื่อ Enter หรือเงียบ 0.35 วินาที
var mapScanBuf = '', mapScanTimer = 0;
document.addEventListener('keydown', function (e) {
  if (S.view !== 'map' || !$('modal').classList.contains('hidden')) return;
  var a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return;
  if (e.key === 'Enter') { if (mapScanBuf) { e.preventDefault(); clearTimeout(mapScanTimer); var t = mapScanBuf; mapScanBuf = ''; mapScanCheck(t); } return; }
  if (!e.key || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && !mapScanBuf) return; // Space = เล่น/หยุด ตอนเล่นย้อนหลัง
  e.preventDefault();
  mapScanBuf += e.key;
  clearTimeout(mapScanTimer);
  mapScanTimer = setTimeout(function () { var t = mapScanBuf; mapScanBuf = ''; if (t.length >= 4) mapScanCheck(t); }, SCAN_IDLE_MS);
}, true);

function mapGotoCell(code) {
  var z = locZone(code);
  if (!mapZoneShown(z)) { MAP.zone = z; renderMap(); }
  setTimeout(function () {
    var c = document.querySelector('[data-cell="' + code + '"]'); if (!c) return;
    c.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    c.classList.remove('fresh'); void c.offsetWidth; c.classList.add('fresh');
  }, 60);
}
// แนะนำตอนพิมพ์: Lot / รหัส ที่มีอยู่ในคลังจริง (พร้อมจำนวนกล่อง) — prefix ก่อน แล้วค่อยที่มีคำอยู่ข้างใน
function mapSuggest(q) {
  q = String(q || '').trim().toUpperCase(); if (!q || mapIsLocQ(q)) return [];
  var lots = {}, parts = {};
  mapAllItems().forEach(function (it) {
    if (it.lot) { var l = lots[it.lot] || (lots[it.lot] = { kind: 'lot', value: it.lot, part: it.part, n: 0 }); l.n++; }
    if (it.part) { var p = parts[it.part] || (parts[it.part] = { kind: 'part', value: it.part, n: 0 }); p.n++; }
  });
  function pick(obj, max, alsoName) {
    var pre = [], mid = [];
    Object.keys(obj).forEach(function (k) {
      var i = k.toUpperCase().indexOf(q);
      if (i === 0) pre.push(obj[k]);
      else if (i > 0) mid.push(obj[k]);
      else if (alsoName) { var b = bomInfo(k); if (b && ((b.name || '').toUpperCase().indexOf(q) >= 0 || (b.spec || '').toUpperCase().indexOf(q) >= 0)) mid.push(obj[k]); }
    });
    return pre.concat(mid).slice(0, max);
  }
  var L = pick(lots, 6, false), P = pick(parts, L.length >= 4 ? 3 : 6, true);
  return L.concat(P);
}
function bindMapSearch() {
  var inp = $('mapQ'), box = $('mapQSug'), timer = 0; if (!inp) return;
  function hide() { box.classList.add('hidden'); box.innerHTML = ''; }
  function apply(v) {
    MAP.q = v; MAP.findAll = false;
    renderMapGrid();
    // ผลอยู่โซนอื่นทั้งหมด → สลับไปโซนแรกที่เจอ
    var f = mapFind();
    if (f && f.list.length && !f.list.some(function (c) { return mapZoneShown(locZone(c.loc)); })) { MAP.zone = locZone(f.list[0].loc); renderMap(); }
  }
  function show() {
    var list = mapSuggest(inp.value), q = inp.value.trim();
    if (!list.length || (list.length === 1 && list[0].value.toUpperCase() === q.toUpperCase())) { hide(); return; }
    box.innerHTML = list.map(function (it) {
      var b = bomInfo(it.kind === 'lot' ? it.part : it.value) || {};
      return '<button type="button" class="ac-item" data-v="' + esc(it.value) + '">' +
        '<span class="ac-code"><span class="ac-kind' + (it.kind === 'part' ? ' part' : '') + '">' + (it.kind === 'lot' ? 'Lot' : 'รหัส') + '</span> ' + markQ(it.value, q) + '</span>' +
        '<span class="ac-name">' + (it.kind === 'lot' ? esc(it.part || '') + (b.name ? ' · ' : '') : '') + (b.name ? markQ(b.name, q) : '') + ' · ' + it.n + ' กล่อง</span></button>';
    }).join('');
    box.classList.remove('hidden');
    Array.prototype.forEach.call(box.querySelectorAll('.ac-item'), function (b) {
      b.onmousedown = function (e) { e.preventDefault(); };
      b.onclick = function () { inp.value = b.getAttribute('data-v'); hide(); apply(inp.value); inp.blur(); };
    });
  }
  inp.addEventListener('input', function () {
    show(); clearTimeout(timer);
    timer = setTimeout(function () { apply(inp.value); }, 200);
  });
  inp.addEventListener('focus', function () { if (inp.value.trim()) show(); });
  inp.addEventListener('blur', function () { setTimeout(hide, 150); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); hide(); clearTimeout(timer); apply(inp.value); inp.blur(); }
    else if (e.key === 'Escape') { hide(); inp.value = ''; apply(''); }
  });
  $('mapQx').onclick = function () { inp.value = ''; hide(); apply(''); };
}

// รายการในเครื่องที่ยังไม่ได้ส่งขึ้นเซิร์ฟเวอร์ → นับรวมในผังด้วย
function mapPendingByLoc() {
  var out = {};
  S.recent.forEach(function (r) { if (r.status === 'pending' && r.location) out[r.location] = (out[r.location] || 0) + 1; });
  return out;
}

// ช่วงวันบนผัง: ทั้งหมด / วันนี้ / เมื่อวาน / 7 วัน / เลือกวัน (วันทำงานตัด 08:00)
var MAP_MODES = [['all', 'ทั้งหมด'], ['today', 'วันนี้'], ['yday', 'เมื่อวาน'], ['7d', '7 วัน'], ['custom', '📅 เลือกวัน']];
function mapRange() {
  var t = workDay(), day = 86400000;
  if (MAP.mode === 'today') return { from: t, to: t };
  if (MAP.mode === 'yday') { var y = workDay(Date.now() - day); return { from: y, to: y }; }
  if (MAP.mode === '7d') return { from: workDay(Date.now() - 6 * day), to: t };
  if (MAP.mode === 'custom' && MAP.from) return { from: MAP.from, to: MAP.to || MAP.from };
  return null;
}
function mapRangeLabel() {
  var r = mapRange();
  if (!r || MAP.mode === 'today') return 'วันนี้';
  if (MAP.mode === 'yday') return 'เมื่อวาน';
  if (MAP.mode === '7d') return '7 วัน';
  return r.from === r.to ? fmtDay(r.from) : fmtDay(r.from) + ' – ' + fmtDay(r.to);
}
function fmtDay(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? Number(m[3]) + '/' + Number(m[2]) + '/' + String(Number(m[1]) + 543).slice(2) : d; }
// ของที่ยังอยู่ในช่อง ซึ่ง "สแกนเข้า" ในช่วงที่เลือก → { loc: จำนวนกล่อง }
// นับตามเวลาสแกนเข้า (เหมือนหน้าประวัติ) ไม่นับการแก้ยอด / ย้ายของเก่า → ยอดตรงกับหน้าประวัติ (ไม่รวมที่ลบ / เอาออกแล้ว)
function mapRangeCounts(r) {
  var out = {};
  mapAllItems().forEach(function (it) {
    var d = workShiftDate(it.at);
    if (d && d >= r.from && d <= r.to) out[it.loc] = (out[it.loc] || 0) + 1;
  });
  return out;
}
// ผังแอป: ช่องที่ของในแอปอยู่ผิดคลัง (คลังของพาร์ท ≠ คลังที่กำหนดให้ช่อง) + ช่องที่ของในแอปไม่ตรงยอด Kingdee
function mapMarks() {
  var out = { bad: {}, neq: {}, nBad: 0, nNeq: 0, kdWait: false };
  if (whAny()) mapAllItems().forEach(function (it) {
    if (isTestUser(it.by)) return;
    var cw = whOf(it.loc), pw = cw && whOfPart(it.part); if (!pw || pw === cw) return;
    var o = out.bad[it.loc] || (out.bad[it.loc] = { parts: [], want: cw, got: {} });
    if (o.parts.indexOf(it.part) < 0) o.parts.push(it.part); o.got[pw] = 1;
  });
  out.nBad = Object.keys(out.bad).length;
  if (KD.rows.length) {
    var x = kdCompute();
    Object.keys(x.bins).forEach(function (c) { var b = x.bins[c]; if (b.na && b.st !== 'match' && b.st !== 'todo') { out.neq[c] = b.st; out.nNeq++; } });
  } else {
    out.kdWait = !!KD.loading;
    if (!KD.loading && apiUrl() && !mapMarks.tried) { mapMarks.tried = 1; loadKd(); } // ครั้งเดียว — กันวนถ้า Kingdee ว่าง
  }
  return out;
}
function mapMarkModal(kind) {
  var mk = mapMarks(), bad = kind === 'bad', cells = Object.keys(bad ? mk.bad : mk.neq).sort(), x = bad ? null : kdCompute();
  openModal('<h3>' + (bad ? '⚠ ของในแอปอยู่ผิดคลัง' : '≠ ของในแอปไม่ตรง Kingdee') + ' (' + cells.length + ' ช่อง)</h3>' +
    '<p class="small muted">' + (bad ? 'ช่องที่กำหนดเป็นคลังหนึ่ง แต่ของที่สแกนเก็บไว้เป็นพาร์ทของคลังอื่น' : 'ช่องที่มีของในแอป แต่รหัส / Lot / จำนวน ไม่ตรงยอด Kingdee (ณ ' + esc(fmtWhen(kdSnapText())) + ')') + '</p>' +
    (cells.length ? '<div class="find-list">' + cells.map(function (c) {
      var sub;
      if (bad) { var o = mk.bad[c]; sub = '<span class="find-sub">กำหนดเป็น <b>' + esc(whShort(o.want)) + '</b> · มีของคลัง ' + Object.keys(o.got).map(function (w) { return '<b>' + esc(whShort(w)) + '</b>'; }).join(', ') + '</span><span class="find-sub muted">' + esc(o.parts.slice(0, 4).join(', ')) + (o.parts.length > 4 ? ' …' : '') + '</span>'; }
      else { var b = x.bins[c]; sub = '<span class="find-sub">' + kdLabel(b) + ' · Kingdee ' + b.nk + ' รายการ · แอป ' + b.na + ' รายการ' + (b.nd && b.st === 'diff' ? ' · ต่าง ' + b.nd : '') + '</span>'; }
      return '<button type="button" class="find-item" data-mmc="' + esc(c) + '"><span class="find-main"><span class="find-top"><span class="loc-pill">' + esc(c) + '</span></span>' + sub + '</span></button>';
    }).join('') + '</div>' : '<div class="muted small center pad">ไม่มี</div>') +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  Array.prototype.forEach.call($('modal').querySelectorAll('[data-mmc]'), function (b) {
    b.onclick = function () { var c = b.getAttribute('data-mmc'); closeModal(); var z = locZone(c); if (!mapZoneShown(z) && mapLayout()[z]) { MAP.zone = z; renderMap(); } mapGotoCell(c); setTimeout(function () { openMapCell(c); }, 350); };
  });
}
function renderMapGrid() {
  var out = $('mapOut'); if (!out) return;
  if ($('mapReload')) $('mapReload').disabled = MAP.loading;
  if (!MAP.data) {
    out.innerHTML = MAP.err ? '<div class="msg err">' + esc(MAP.err) + '</div>' : '<div class="center muted pad">กำลังโหลดผัง…</div>';
    if ($('mapSum')) $('mapSum').textContent = '';
    return;
  }
  var map = MAP.data.map || {}, pend = mapPendingByLoc(), lay = mapLayout();
  var rng = isKdView() ? null : mapRange(), rc = isKdView() ? null : mapRangeCounts(rng || { from: workDay(), to: workDay() });
  function info(code) {
    var m = map[code] || { n: 0, today: 0 }, p = pend[code] || 0;
    return { n: m.n + p, today: rc ? (rc[code] || 0) : m.today + p, last: m.last, by: m.by, ev: m.ev };
  }
  renderMapRecent();
  var latestLoc = (MAP.data.recent && MAP.data.recent[0]) ? (MAP.data.recent[0].to || MAP.data.recent[0].from) : '';
  var hotSince = Date.now() - RECENT_MIN * 60000, noteLoc = {};
  try { noteLoc = noteIndex(); renderNoteBar(); } catch (e) { /* ไม่มีข้อมูลนับ */ }
  var KDV = isKdView(), kdx = KDV ? kdCompute() : null;
  if (kdx) kdx.moved = kdmLatestSet();
  var find = KDV ? null : mapFind(); // ผลค้นหา (null = ไม่ได้ค้นหา)
  var mk = KDV ? null : mapMarks(); // ผังแอป: ช่องที่มีของผิดคลัง / ไม่ตรง Kingdee
  renderMapFind(find);
  // สรุปทั้งคลัง + โซนนี้
  var shown = mapShown();
  var all = 0, used = 0, usedToday = 0, zAll = 0, zUsed = 0, zToday = 0, nToday = 0, zN = 0;
  (window.LOCATIONS || []).forEach(function (c) {
    var i = info(c), inZone = mapZoneShown(locZone(c));
    all++; if (i.n) used++; if (i.today) { usedToday++; nToday += i.today; }
    if (inZone) { zAll++; if (i.n) zUsed++; if (i.today) { zToday++; zN += i.today; } }
  });
  if (KDV) renderKdSummary(kdx); else $('mapSum').innerHTML = 'ทั้งคลัง: มีของ <b>' + used + '</b> / ' + all + ' Location · ' + esc(mapRangeLabel()) + ' สแกนเข้า <b>' + nToday + '</b> รายการ · <b>' + usedToday + '</b> Location' +
    ' &nbsp;|&nbsp; โซน ' + esc(shown.join(' + ')) + ': <b>' + zUsed + '</b> / ' + zAll + ' · ' + esc(mapRangeLabel()) + ' <b>' + zN + '</b> รายการ · <b>' + zToday + '</b> Location' +
    (mk.nBad || mk.nNeq ? '<div class="map-mk-bar">' + (mk.nBad ? '<button type="button" class="btn small warn" data-mapmk="bad">⚠ ผิดคลัง ' + mk.nBad + ' ช่อง</button>' : '') +
      (mk.nNeq ? '<button type="button" class="btn small" data-mapmk="neq"><i class="neq-dot">≠</i> ไม่ตรง Kingdee ' + mk.nNeq + ' ช่อง</button>' : '') + '</div>'
      : (mk.kdWait ? ' <span class="small muted">· ⏳ กำลังดึงยอด Kingdee เพื่อเทียบ…</span>' : '')) +
    (MAP.err ? ' <span class="err-text">(อัปเดตไม่ได้: ' + esc(MAP.err) + ')</span>' : '');
  if (!KDV) Array.prototype.forEach.call($('mapSum').querySelectorAll('[data-mapmk]'), function (b) { b.onclick = function () { mapMarkModal(b.getAttribute('data-mapmk')); }; });

  function zoneHtml(zone) {
  var racks = lay[zone] || {};
  return Object.keys(racks).sort().map(function (rk) {
    var bays = Object.keys(racks[rk]).sort();
    var levels = [];
    bays.forEach(function (b) { racks[rk][b].forEach(function (l) { if (levels.indexOf(l) < 0) levels.push(l); }); });
    levels.sort();
    var rUsed = 0, rAll = 0;
    var rows = levels.map(function (lv) {
      return '<tr><th class="lv"' + (HT.mode && htOk() ? ' data-htlv="1" title="เลือกทั้งแถว"' : '') + '>' + (lv || '·') + '</th>' + bays.map(function (b) {
        if (racks[rk][b].indexOf(lv) < 0) return '<td></td>';
        var code = mapCode(zone, rk, b, lv), i = info(code);
        rAll++; if (kdOnly() ? kdx.bins[code] : i.n) rUsed++;
        if (HT.mode && htOk()) return '<td><button class="cell ht' + (HT.sel[code] ? ' ht-sel' : '') + (HT.cells[code] ? ' ht-has' : '') + '" data-cell="' + code + '" title="' + code + (HT.cells[code] ? ' · สูง ' + HT.cells[code] + ' ซม.' : ' · ยังไม่ใส่ความสูง') + (whOf(code) ? ' · คลัง ' + esc(whOf(code)) : '') + '">' + (HT.cells[code] ? '<span class="ht-v' + (String(HT.cells[code]).length > 3 ? ' ht-sm' : '') + '">' + HT.cells[code] + '</span>' : '') + whCellBar(code) + '</button></td>';
        if (KDV) return kdCellHtml(code, kdx, S.view === 'stock' ? noteLoc[code] : null);
        var show = rng ? i.today : i.n;
        var cls = !show ? 'empty' : (i.today ? 'today' : 'used');
        if (code === S.location) cls += ' cur';
        if (i.last && bkkMs(i.last) >= hotSince) cls += ' hot';
        if (code === latestLoc) cls += ' latest';
        if (MAP.fresh[code]) cls += ' fresh';
        var nl = noteLoc[code];
        var fc = find && find.cells[code];
        if (find) cls += fc ? ' hit' : ' dim';
        var mb = mk.bad[code], mn = i.n && mk.neq[code];
        if (mb) cls += ' wh-bad'; if (mn) cls += ' kd-neq';
        return '<td><button class="cell ' + cls + '" data-cell="' + code + '" title="' + code + (fc ? ' · พบ ' + fc.n + ' กล่อง · FIFO ลำดับ ' + fc.rank : '') + (i.last ? ' · ล่าสุด ' + esc(i.last) : '') + esc(noteTitle(nl)) + (whOf(code) ? ' · คลัง ' + esc(whOf(code)) : '') + (mb ? ' · ⚠ มีของคลังอื่น: ' + esc(mb.parts.slice(0, 3).join(', ')) : '') + (mn ? ' · ≠ ' + esc(KD_ST[mn][1]) + ' Kingdee' : '') + '">' +
          noteCap(nl) + (mn ? '<i class="neq-badge">≠</i>' : '') +
          (fc ? (fc.n > 1 ? fc.n : '') + (fc.rank <= 20 && !find.locMode ? '<i class="fifo-badge' + (fc.rank === 1 ? ' first' : '') + '">' + fc.rank + '</i>' : '') : (show > 1 ? show : '')) + whCellBar(code) + '</button></td>';
      }).join('') + '</tr>';
    }).join('');
    var rCodes = []; bays.forEach(function (b) { racks[rk][b].forEach(function (lv) { rCodes.push(mapCode(zone, rk, b, lv)); }); });
    return '<div class="rack" data-rack="' + esc(mapRackName(zone, rk)) + '"><div class="rack-head"><b>' + esc(mapRackName(zone, rk)) + whRackTags(rCodes) + '</b><span class="muted small">' + rUsed + ' / ' + rAll + '</span></div>' +
      '<div class="rack-scroll"><table class="rack-grid"><thead><tr><th></th>' +
      bays.map(function (b) { return '<th>' + Number(b) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }).join('');
  }
  out.classList.toggle('pair', shown.length > 1);
  out.classList.toggle('stack', shown.length === 1 && shown[0] === 'CP'); // CP = ชั้นซ้อนกันขึ้นไป → เรียงแนวตั้งแถวเดียว
  // เก็บตำแหน่งเลื่อนแนวนอนของแต่ละแถว (มือถือ) ไว้ เพื่อไม่ให้เด้งกลับตอนอัปเดตอัตโนมัติ
  var keepScroll = {};
  Array.prototype.forEach.call(out.querySelectorAll('.rack-scroll'), function (el, i) { if (el.scrollLeft) keepScroll[i] = el.scrollLeft; });
  out.innerHTML = (KDV ? kdWhBarHtml() : '') + (shown.length > 1 ? shown.map(function (z) {
    return '<div class="zone-col"><div class="zone-head">โซน ' + esc(z) + '</div>' + zoneHtml(z) + '</div>';
  }).join('') : zoneHtml(MAP.zone)) + (S.view === 'stock' ? '<p class="muted small center">ตัวเลขในช่อง = นับไปแล้วกี่ครั้ง · เขียว = ตรง Kingdee (จบ) · แตะช่องเพื่อเริ่มสแกนนับ</p>' : kdOnly() ? '<p class="muted small center">ตัวเลขในช่อง = จำนวนรายการใน Kingdee (ถ้ามากกว่า 1) · แตะช่องเพื่อดูยอด Kingdee</p>' : KDV ? '<p class="muted small center">ตัวเลขในช่อง: ⚪ = จำนวนรายการใน Kingdee · 🟡 = จำนวนรายการที่ไม่ตรง · 🟣 = จำนวนรายการที่เกิน · แตะช่องเพื่อดูตารางเทียบ</p>'
    : '<p class="muted small center">ตัวเลขในช่อง = จำนวนกล่อง (ถ้ามากกว่า 1) · แตะช่องเพื่อดูของในช่องนั้น</p>');
  Array.prototype.forEach.call(out.querySelectorAll('.rack-scroll'), function (el, i) { if (keepScroll[i]) el.scrollLeft = keepScroll[i]; });
  Array.prototype.forEach.call(out.querySelectorAll('[data-cell]'), function (b) {
    b.onclick = function () {
      var code = b.getAttribute('data-cell');
      if (HT.mode && htOk()) { if (Date.now() - HTD.endAt < 400) return; htToggle([code]); return; }
      if (window.innerWidth < 1000 && !RP.open) {
        var rk = b.closest('.rack');
        if (rk) { openRackZoom(rk, code); return; }
      }
      (KDV ? openKdCell : openMapCell)(code);
    };
  });
  if (HT.mode && htOk()) {
    Array.prototype.forEach.call(out.querySelectorAll('[data-htlv]'), function (th) { th.onclick = function () { htToggle(Array.prototype.map.call(th.parentNode.querySelectorAll('[data-cell]'), function (x) { return x.getAttribute('data-cell'); })); }; });
    htDragInit(out);
    Array.prototype.forEach.call(out.querySelectorAll('.rack-head'), function (h) { h.classList.add('ht-rackhead'); h.title = 'เลือกทั้งแถวชั้นวาง'; h.onclick = function () { htToggle(Array.prototype.map.call(h.parentNode.querySelectorAll('[data-cell]'), function (x) { return x.getAttribute('data-cell'); })); }; });
  }
  refreshRackZoom();
  rpPaint();
}

function closeRackZoom() {
  var rz = $('rackZoom'); if (rz) rz.remove();
}
function refreshRackZoom() {
  var rz = $('rackZoom'); if (!rz) return;
  var name = rz.getAttribute('data-rack');
  var src = document.querySelector('#mapGrid .rack[data-rack="' + name + '"]');
  if (!src) return; // ผังกำลังโหลดใหม่ชั่วคราว — ไม่ปิดป๊อบอัพเอง ให้ผู้ใช้กดปิดเอง
  var body = rz.querySelector('.rack-zoom-body');
  if (body) {
    var prevScroll = body.querySelector('.rack-scroll');
    var sl = prevScroll ? prevScroll.scrollLeft : 0;
    body.innerHTML = src.innerHTML;
    var ns = body.querySelector('.rack-scroll');
    if (ns && sl) ns.scrollLeft = sl;
    bindRackZoomCells(rz);
  }
}
function bindRackZoomCells(rz) {
  Array.prototype.forEach.call(rz.querySelectorAll('[data-cell]'), function (b) {
    b.onclick = function () {
      var code = b.getAttribute('data-cell');
      (isKdView() ? openKdCell : openMapCell)(code);
    };
  });
}
function openRackZoom(rackEl, focusCode) {
  closeRackZoom();
  var name = rackEl.getAttribute('data-rack') || '';
  var rz = document.createElement('div');
  rz.id = 'rackZoom';
  rz.className = 'rack-zoom';
  rz.setAttribute('data-rack', name);
  rz.innerHTML = '<div class="rack-zoom-card">' +
    '<div class="rack-zoom-head"><span>🔍 <b>' + esc(name) + '</b> — แตะช่องที่ต้องการ</span>' +
      '<button type="button" class="btn small" id="rzClose">✕ ปิด</button></div>' +
    '<div class="rack-zoom-body">' + rackEl.innerHTML + '</div>' +
  '</div>';
  document.body.appendChild(rz);
  $('rzClose').onclick = closeRackZoom;
  rz.onclick = function (e) { if (e.target === rz) closeRackZoom(); };
  bindRackZoomCells(rz);
  // วางกล่องขยายให้อยู่ตรงตำแหน่งแถวที่แตะ (ไม่ใช่บนสุดของจอ) · กล่องสูงพอดีเนื้อหา
  var card = rz.firstChild, rr = rackEl.getBoundingClientRect(), ch = card.offsetHeight, vh = window.innerHeight;
  var top = Math.max(8, Math.min(rr.top + rr.height / 2 - ch / 2, vh - ch - 8));
  card.style.marginTop = Math.max(0, top - 8) + 'px';
  if (focusCode) {
    var fc = rz.querySelector('[data-cell="' + focusCode + '"]');
    if (fc) {
      fc.classList.add('rz-focus');
      // เลื่อนเฉพาะแนวนอนในแถว (scrollIntoView บน iPhone พาทั้งหน้าเลื่อนไปด้วย)
      var sc = fc.closest('.rack-scroll');
      if (sc) setTimeout(function () {
        var a = fc.getBoundingClientRect(), b = sc.getBoundingClientRect();
        var left = sc.scrollLeft + (a.left + a.width / 2) - (b.left + b.width / 2);
        if (sc.scrollTo) sc.scrollTo({ left: left, behavior: 'smooth' }); else sc.scrollLeft = left;
      }, 40);
    }
  }
}

// ลูกศร 10 Action ล่าสุด (บันทึก / ย้าย / แก้ยอด / ลบ · นับย้อนหลังไม่จำกัดวัน · แสดงตลอดเมื่อไม่ได้เล่นย้อนหลัง)
// เลขกลม 1 = ล่าสุด · การย้าย = ลูกศรประแดงจากช่องต้นทาง → ปลายทาง (ไม่มีเส้นเชื่อมตามลำดับเวลา)
function mapActions() {
  var d = MAP.data || {};
  if (d.actions) return d.actions.slice(0, TRAIL_N);
  var out = []; // เซิร์ฟเวอร์รุ่นเก่า: รวมจาก recent
  (d.recent || []).forEach(function (e) {
    var loc = e.to || e.from, last = out[out.length - 1];
    if (!loc || out.length > TRAIL_N) return;
    if (last && last.loc === loc && e.ev !== 'move' && last.ev !== 'move') { last.n++; last.first = e.at; return; }
    if (out.length < TRAIL_N) out.push({ at: e.at, first: e.at, ev: e.ev, from: e.from, to: e.to, loc: loc, part: e.part, by: e.by, n: 1 });
  });
  return out;
}
function mapTrailPaint() {
  var out = $('mapOut'); if (!out) return;
  var old = $('trailSvg'); if (old) old.parentNode.removeChild(old);
  var KDV = S.view === 'kd';
  if (!(KDV ? KDM.trail : MAP.trail) || !MAP.data || (!KDV && MAP.q) || (RP.open && RP.events && RP.events.length)) return;
  var list = KDV ? kdTrailActions() : mapActions(); if (!list.length) return;
  var box = out.getBoundingClientRect();
  function pt(code) {
    var c = code && out.querySelector('[data-cell="' + code + '"]'); if (!c) return null;
    var r = c.getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width, h: r.height };
  }
  var n = list.length;
  function op(rank) { return (1 - (rank - 1) / Math.max(n - 1, 1) * 0.65).toFixed(2); } // rank 1 = ล่าสุด
  function curve(a, b, k) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
    return 'M' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ' Q' + (mx - dy * k).toFixed(1) + ',' + (my + dx * k).toFixed(1) + ' ' + b.x.toFixed(1) + ',' + b.y.toFixed(1);
  }
  function tip(e, rank) {
    return '<title>' + esc('#' + rank + ' ' + (MAP_EV[e.ev] || e.ev) + ' ' + (e.ev === 'move' ? e.from + ' → ' + e.to : e.loc) +
      (e.n > 1 ? ' · ' + e.n + ' รายการ' : ' · ' + e.part) + (e.by ? ' · ' + e.by : '') + ' · ' + agoText(e.at)) + '</title>';
  }
  var moves = '', badges = '', seen = {};
  for (var i = n - 1; i >= 0; i--) { // เก่า → ใหม่ (ใหม่วาดทับด้านบน)
    var e = list[i], rank = i + 1, o = op(rank), here = pt(e.loc);
    var start = e.ev === 'move' ? pt(e.from) : null;
    // ไม่วาดเส้นเชื่อมตามลำดับเวลาแล้ว (ดูเหมือนการย้ายของ ทำให้สับสน) · เหลือเลขกลม + ลูกศรประแดงของการย้ายจริงเท่านั้น
    if (start && here) {
      moves += '<circle class="trail-from" cx="' + start.x.toFixed(1) + '" cy="' + start.y.toFixed(1) + '" r="' + (Math.min(start.w, start.h) / 2 - 1).toFixed(1) + '" opacity="' + o + '"/>' +
        '<path class="trail-move' + (rank === 1 ? ' trail-new' : '') + '" d="' + curve(start, here, -0.18) + '" opacity="' + o + '" marker-end="url(#trailMoveArrow)">' + tip(e, rank) + '</path>';
    }
  }
  list.forEach(function (e, i) { // เลขกลม: ช่องละเลขเดียว (ครั้งล่าสุด)
    if (seen[e.loc]) return; seen[e.loc] = 1;
    var c = pt(e.loc); if (!c) return;
    var x = c.x + c.w / 2 - 2, y = c.y - c.h / 2 + 2;
    badges += '<g class="trail-badge-g' + (i === 0 ? ' new' : '') + '" opacity="' + op(i + 1) + '">' + tip(e, i + 1) +
      '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8"/><text x="' + x.toFixed(1) + '" y="' + (y + 3.5).toFixed(1) + '">' + (i + 1) + '</text></g>';
  });
  if (!moves && !badges) return;
  var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.id = 'trailSvg'; svg.setAttribute('class', 'trail-svg');
  svg.setAttribute('width', out.scrollWidth); svg.setAttribute('height', out.scrollHeight);
  svg.innerHTML = '<defs><marker id="trailArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#d9480f"/></marker>' +
    '<marker id="trailMoveArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#c62f2f"/></marker></defs>' +
    moves + badges;
  out.appendChild(svg);
}

function renderMapRecent() {
  var el = $('mapRecent'); if (!el || !MAP.data) return;
  var list = MAP.data.recent || [];
  if (!list.length) { el.innerHTML = ''; return; }
  var shown = list.slice(0, MAP.more ? 30 : 5);
  el.innerHTML = '<div class="rack recent-box"><div class="rack-head"><b>⏱ ความเคลื่อนไหวล่าสุด</b>' +
    (list.length > 5 ? '<button class="linkbtn small" id="mapMore">' + (MAP.more ? 'ย่อ' : 'ดูเพิ่ม (' + list.length + ')') + '</button>' : '') + '</div>' +
    shown.map(function (e) {
      var locs = e.ev === 'move' ? '<button class="loc-pill" data-goto="' + esc(e.from) + '">' + esc(e.from) + '</button> → <button class="loc-pill" data-goto="' + esc(e.to) + '">' + esc(e.to) + '</button>'
        : '<button class="loc-pill" data-goto="' + esc(e.to || e.from) + '">' + esc(e.to || e.from) + '</button>';
      // แตะแถว = เปิดรายละเอียดกล่อง (ข้อมูล + ประวัติทุกขั้น) · แตะป้าย Location = เปิดช่อง
      return '<div class="ev-row' + (e.id ? ' ev-tap' : '') + '"' + (e.id ? ' data-evid="' + esc(e.id) + '" role="button" tabindex="0"' : '') + '><span class="ev-when">' + esc(agoText(e.at)) + '</span>' +
        '<span class="ev-what">' + (MAP_EV[e.ev] || esc(e.ev)) + ' ' + locs + '</span>' +
        '<span class="muted small ev-who">' + esc(e.part) + (e.by ? ' · 👤 ' + esc(e.by) : '') + '</span>' + (e.id ? '<span class="ev-go" aria-hidden="true">›</span>' : '') + '</div>';
    }).join('') + '</div>';
  if ($('mapMore')) $('mapMore').onclick = function () { MAP.more = !MAP.more; renderMapRecent(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-evid]'), function (row) {
    row.onclick = function (ev) { if (ev.target.closest('[data-goto]')) return; openTimeline(row.getAttribute('data-evid')); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-goto]'), function (b) {
    b.onclick = function (ev) {
      ev.stopPropagation();
      var code = b.getAttribute('data-goto'), z = locZone(code);
      if (!mapZoneShown(z) && mapLayout()[z]) { MAP.zone = z; renderMap(); }
      openMapCell(code);
    };
  });
}

// ---------- ผัง: เล่นย้อนหลังลำดับการบันทึก + เส้นทางเดินของแต่ละคน ----------
var RP = { open: false, date: '', shift: '', user: '', events: null, total: 0, idx: 0, playing: false, speed: 2, timer: null, loading: false, err: '' };
var RP_SPEEDS = [1, 2, 5, 10];
var RP_STEP_MS = 900; // 1x = 0.9 วินาทีต่อรายการ

function rpLocOf(e) { return e.to || e.from; }
function rpZoneOf(loc) { return locZone(loc || ''); }

function renderRpPanel() {
  var el = $('rpPanel'); if (!el) return;
  var dock = $('rpDock');
  var top = document.querySelector('.map-top'); if (top) top.classList.toggle('rp-on', RP.open);
  if (dock) dock.innerHTML = '';
  if (!RP.open) {
    el.innerHTML = '<button class="btn rp-open" id="rpOpen">▶ เล่นย้อนหลัง / เส้นทางเดิน</button>';
    $('rpOpen').onclick = function () {
      RP.open = true;
      if (!RP.date) { RP.date = workDay(); RP.shift = currentShift(); }
      renderRpPanel(); rpLoad();
    };
    return;
  }
  var users = S.hist.users.slice();
  if (RP.user && users.indexOf(RP.user) < 0) users.unshift(RP.user);
  var n = RP.events ? RP.events.length : 0;
  el.innerHTML = '<div class="rp-box">' +
    '<div class="rp-head"><b>▶ เล่นย้อนหลัง</b><button class="linkbtn" id="rpClose">✕ ปิด</button></div>' +
    '<div class="rp-filters">' +
      '<input type="date" id="rpDate" class="field" value="' + esc(RP.date) + '">' +
      '<select id="rpUser" class="field"><option value="">👤 ทุกคน</option>' + users.map(function (u) {
        return '<option value="' + esc(u) + '"' + (u === RP.user ? ' selected' : '') + '>' + esc(u) + '</option>';
      }).join('') + '</select>' +
      '<div class="seg">' + [['', 'ทุกกะ'], ['day', '☀️ เช้า'], ['night', '🌙 ดึก']].map(function (o) {
        return '<button data-rpshift="' + o[0] + '" class="' + (RP.shift === o[0] ? 'active' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
    '</div>' +
    (RP.loading ? '<div class="muted small center">กำลังโหลด…</div>'
      : RP.err ? '<div class="msg err">' + esc(RP.err) + '</div>'
      : !RP.events ? ''
      : !n ? '<div class="muted small center">ไม่มีการเคลื่อนไหวในช่วงนี้</div>'
      : '<div class="rp-sum small" id="rpSum"></div>' +
        (RP.total > n ? '<div class="muted small">แสดง ' + n + ' จาก ' + RP.total + ' รายการแรก</div>' : '') +
        rpLegend()) +
    '</div>';
  if (dock && n && !RP.loading && !RP.err) dock.innerHTML =
        '<div class="rp-player">' +
          '<button class="btn small" id="rpStart" aria-label="เริ่มใหม่">⏮</button>' +
          '<button class="btn small rp-step" id="rpPrev" aria-label="ย้อน 1 รายการ" title="ย้อน 1 รายการ (←)">◀ 1</button>' +
          '<button class="btn small primary" id="rpPlay">' + (RP.playing ? '⏸' : '▶') + '</button>' +
          '<button class="btn small rp-step" id="rpNext" aria-label="ไปต่อ 1 รายการ" title="ไปต่อ 1 รายการ (→)">1 ▶</button>' +
          '<button class="btn small" id="rpEnd" aria-label="ไปท้ายสุด">⏭</button>' +
          '<div class="seg rp-speed">' + RP_SPEEDS.map(function (sp) {
            return '<button data-rpspeed="' + sp + '" class="' + (RP.speed === sp ? 'active' : '') + '">' + sp + 'x</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<input type="range" id="rpSlider" min="0" max="' + n + '" value="' + RP.idx + '" class="rp-slider">' +
        '<div class="rp-cap" id="rpCap"></div>';
  $('rpClose').onclick = function () { rpPause(); RP.open = false; RP.events = null; renderRpPanel(); rpPaint(); };
  $('rpDate').onchange = function () { RP.date = this.value; rpLoad(); };
  $('rpUser').onchange = function () { RP.user = this.value; rpLoad(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-rpshift]'), function (b) {
    b.onclick = function () { RP.shift = b.getAttribute('data-rpshift'); rpLoad(); };
  });
  if (!n || !dock || !dock.innerHTML) { rpPaint(); return; }
  $('rpPlay').onclick = function () { RP.playing ? rpPause() : rpPlay(); };
  $('rpStart').onclick = function () { rpPause(); rpGo(0); };
  $('rpEnd').onclick = function () { rpPause(); rpGo(n); };
  $('rpPrev').onclick = function () { rpPause(); rpGo(RP.idx - 1); };
  $('rpNext').onclick = function () { rpPause(); rpGo(RP.idx + 1); };
  Array.prototype.forEach.call(dock.querySelectorAll('[data-rpspeed]'), function (b) {
    b.onclick = function () {
      RP.speed = Number(b.getAttribute('data-rpspeed'));
      Array.prototype.forEach.call(dock.querySelectorAll('[data-rpspeed]'), function (x) { x.classList.toggle('active', x === b); });
    };
  });
  $('rpSlider').oninput = function () { rpPause(); rpGo(Number(this.value)); };
  rpSummary();
  rpGo(RP.idx, true);
}

// คำอธิบายสีระหว่างเล่นย้อนหลัง
function rpLegend() {
  var it = [
    ['<i class="lg rp-l-now"></i>', 'รายการที่กำลังเล่น'],
    ['<i class="lg rp-l-t1"></i><i class="lg rp-l-t3"></i>', '3 รายการก่อนหน้า (เข้ม → จาง)'],
    ['<i class="lg rp-l-done"></i>', 'ช่องที่บันทึก/ย้ายของเข้าแล้ว'],
    ['<i class="lg rp-l-out"></i>', 'ช่องที่ของถูกย้ายออกไป'],
    ['<i class="lg rp-l-del"></i>', 'ช่องที่ลบรายการ'],
    ['<i class="lg rp-l-from"></i><i class="rp-l-arrow"></i>', 'ย้ายของ: ช่องต้นทาง → ลูกศรแดงชี้ช่องปลายทาง']
  ];
  if (RP.user) it.push(['<i class="rp-l-path"></i>', 'เส้นทางเดินของ ' + esc(RP.user) + ' ตามลำดับเวลา'],
    ['<i class="lg rp-l-seq">3</i>', 'เลขในช่อง = ลำดับที่ไปช่องนั้น']);
  return '<div class="rp-legend small"><div class="rp-legend-h">คำอธิบาย</div>' +
    it.map(function (x) { return '<span>' + x[0] + x[1] + '</span>'; }).join('') +
    (RP.user ? '' : '<div class="muted">💡 เลือกชื่อคน เพื่อดูเส้นทางเดินและลำดับช่อง</div>') + '</div>';
}

// ประโยคบรรยายรายการที่กำลังเล่น
function rpNarrate(cur, prev) {
  var b = bomInfo(cur.part) || {};
  var who = cur.by ? '<b>' + esc(cur.by) + '</b>' : 'มีคน';
  var part = '<b>' + esc(cur.part) + '</b>' + (b.name ? ' (' + esc(b.name) + ')' : '');
  var q = cur.qt !== '' && cur.qt != null ? ' จำนวน <b>' + esc(fmtQty(cur.qt, cur.unit)) + '</b>' : '';
  var s = cur.ev === 'create' ? who + ' บันทึกกล่องใหม่ ' + part + q + ' ลงช่อง <b>' + esc(rpLocOf(cur)) + '</b>'
    : cur.ev === 'move' ? who + ' ย้าย ' + part + q + ' จากช่อง <b>' + esc(cur.from) + '</b> ไปช่อง <b>' + esc(cur.to) + '</b>'
    : cur.ev === 'qty' ? who + ' แก้ยอด ' + part + ' ที่ช่อง <b>' + esc(rpLocOf(cur)) + '</b> จาก ' + esc(fmtQty(cur.qf, cur.unit)) + ' เป็น <b>' + esc(fmtQty(cur.qt, cur.unit)) + '</b>'
    : cur.ev === 'delete' ? who + ' ลบรายการ ' + part + ' ออกจากช่อง <b>' + esc(rpLocOf(cur)) + '</b>'
    : cur.ev === 'out' ? who + ' เอา ' + part + ' ออกจากช่อง <b>' + esc(rpLocOf(cur)) + '</b>'
    : cur.ev === 'out_undo' ? who + ' ยกเลิกการเอาออก ' + part + ' กลับเข้าช่อง <b>' + esc(rpLocOf(cur)) + '</b>'
    : cur.ev === 'out_part' ? who + ' เอา ' + part + ' ออกบางส่วนที่ช่อง <b>' + esc(rpLocOf(cur)) + '</b> เหลือ <b>' + esc(fmtQty(cur.qt, cur.unit)) + '</b>'
    : who + ' ' + esc(cur.ev) + ' ' + part;
  var notes = [];
  if (prev) {
    var gap = Math.round((bkkMs(cur.at) - bkkMs(prev.at)) / 60000);
    notes.push(gap < 1 ? 'ต่อจากรายการก่อนทันที' : 'ห่างจากรายการก่อน ' + (gap >= 60 ? Math.floor(gap / 60) + ' ชม. ' + (gap % 60) + ' นาที' : gap + ' นาที'));
    var rk = function (e) { return String(rpLocOf(e)).split('-').slice(0, 2).join('-'); };
    if (rk(cur) !== rk(prev)) notes.push('เปลี่ยนไปแถว ' + esc(rk(cur)));
  } else notes.push('รายการแรกของรอบนี้');
  return '<div class="rp-say">' + s + '</div><div class="muted small">' + notes.join(' · ') + '</div>';
}

function rpLoad() {
  rpPause();
  if (!S.hist.users.length) {
    api('listScans', { limit: 1 }).then(function (d) {
      if (d.users && d.users.length) { S.hist.users = d.users; storeJson('pda_users', d.users); if (RP.open && !RP.loading) renderRpPanel(); }
    }, function () {});
  }
  RP.loading = true; RP.err = ''; RP.events = null; RP.idx = 0;
  renderRpPanel(); rpPaint();
  var want = [RP.date, RP.shift, RP.user].join('|');
  api('getLocationEvents', { date: RP.date, shift: RP.shift, user: RP.user }).then(function (d) {
    if (want !== [RP.date, RP.shift, RP.user].join('|')) return; // เปลี่ยนตัวกรองไปแล้ว
    RP.loading = false; RP.events = d.events; RP.total = d.total; RP.idx = 0;
    renderRpPanel();
    if (RP.events.length) rpPlay();
  }, function (err) {
    RP.loading = false; RP.err = err.message; renderRpPanel();
  });
}

function rpPlay() {
  if (!RP.events || !RP.events.length) return;
  if (RP.idx >= RP.events.length) RP.idx = 0;
  RP.playing = true;
  if ($('rpPlay')) $('rpPlay').textContent = '⏸';
  (function tick() {
    if (!RP.playing) return;
    if (RP.idx >= RP.events.length || S.view !== 'map') { rpPause(); return; }
    rpGo(RP.idx + 1);
    RP.timer = setTimeout(tick, RP_STEP_MS / RP.speed);
  })();
}
function rpPause() {
  RP.playing = false; clearTimeout(RP.timer);
  if ($('rpPlay')) $('rpPlay').textContent = '▶';
}

// ไปที่ลำดับ idx (= เล่นไปแล้ว idx รายการ)
function rpGo(idx, noScroll) {
  if (!RP.events) return;
  RP.idx = Math.max(0, Math.min(RP.events.length, idx));
  var cur = RP.events[RP.idx - 1];
  // ข้ามโซนเองตามรายการที่กำลังเล่น
  var z = cur && rpZoneOf(rpLocOf(cur));
  if (z && !mapZoneShown(z) && mapLayout()[z]) {
    MAP.zone = z;
    Array.prototype.forEach.call(document.querySelectorAll('[data-zone]'), function (b) { var bz = b.getAttribute('data-zone'); b.classList.toggle('active', bz === z || (mapPairOn() && bz === MAP_PAIR[0] && MAP_PAIR.indexOf(z) >= 0)); });
    renderMapGrid(); // จะเรียก rpPaint ต่อเอง
  } else rpPaint();
  if ($('rpSlider')) $('rpSlider').value = RP.idx;
  var cap = $('rpCap');
  if (cap) {
    if (!cur) cap.innerHTML = '<span class="muted">กด ▶ เพื่อเริ่ม · ' + RP.events.length + ' รายการ</span>';
    else {
      cap.innerHTML = '<div class="rp-cap-top"><span class="rp-n">' + RP.idx + ' / ' + RP.events.length + '</span>' +
        '<span class="rp-time">' + esc(cur.at.slice(11, 16)) + ' น.</span><span>' + (MAP_EV[cur.ev] || esc(cur.ev)) + '</span></div>' +
        rpNarrate(cur, RP.events[RP.idx - 2]);
    }
  }
  if (!noScroll && RP.playing && cur) {
    var cell = document.querySelector('[data-cell="' + rpLocOf(cur) + '"]');
    if (cell) cell.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

// ระบายสีช่องตามลำดับที่เล่นถึง + วาดเส้นทาง/ลูกศร
function rpPaint() {
  var out = $('mapOut'); if (!out) return;
  var on = RP.open && RP.events && RP.events.length;
  out.classList.toggle('replaying', !!on);
  mapTrailPaint();
  Array.prototype.forEach.call(out.querySelectorAll('.cell.rp-done, .cell.rp-out, .cell.rp-del, .cell.rp-now, .cell.rp-t1, .cell.rp-t2, .cell.rp-t3, .cell.rp-from, .cell[data-seq]'), function (c) {
    c.classList.remove('rp-done', 'rp-out', 'rp-del', 'rp-now', 'rp-t1', 'rp-t2', 'rp-t3', 'rp-from');
    c.removeAttribute('data-seq');
  });
  var svg = $('rpSvg'); if (svg) svg.parentNode.removeChild(svg);
  if (!on) return;
  var state = {}, seq = {}, n = 0, cells = {};
  function cell(code) { if (!(code in cells)) cells[code] = out.querySelector('[data-cell="' + code + '"]'); return cells[code]; }
  for (var i = 0; i < RP.idx; i++) {
    var e = RP.events[i];
    if (e.ev === 'create' || e.ev === 'qty') { state[e.to || e.from] = 'rp-done'; }
    if (e.ev === 'move') { if (e.from) state[e.from] = 'rp-out'; state[e.to] = 'rp-done'; }
    if (e.ev === 'delete') state[e.from || e.to] = 'rp-del';
    if (e.ev === 'create' || e.ev === 'move') { n++; seq[e.to] = n; }
  }
  Object.keys(state).forEach(function (code) { var c = cell(code); if (c) c.classList.add(state[code]); });
  if (RP.user) Object.keys(seq).forEach(function (code) { var c = cell(code); if (c) c.setAttribute('data-seq', seq[code]); });
  // หาง: รายการล่าสุด 4 รายการ
  ['rp-now', 'rp-t1', 'rp-t2', 'rp-t3'].forEach(function (cls, k) {
    var e = RP.events[RP.idx - 1 - k]; if (!e) return;
    var c = cell(rpLocOf(e)); if (c) c.classList.add(cls);
    if (k === 0 && e.ev === 'move' && e.from) { var f = cell(e.from); if (f) f.classList.add('rp-from'); }
  });

  // เส้นทาง (เมื่อเลือกคน) + ลูกศรย้ายของรายการปัจจุบัน
  var box = out.getBoundingClientRect();
  function pt(code) {
    var c = cell(code); if (!c) return null;
    var r = c.getBoundingClientRect();
    return [Math.round(r.left - box.left + r.width / 2), Math.round(r.top - box.top + r.height / 2)];
  }
  var paths = [], segs = [], prev = null;
  if (RP.user) {
    for (var j = 0; j < RP.idx; j++) {
      var ev = RP.events[j];
      if (ev.ev !== 'create' && ev.ev !== 'move') continue;
      var p = pt(ev.to);
      if (p && prev) segs.push(p); else if (p) segs = [p];
      if (!p && segs.length) { paths.push(segs); segs = []; }
      prev = p;
    }
    if (segs.length) paths.push(segs);
  }
  var cur = RP.events[RP.idx - 1], arrow = null;
  if (cur && cur.ev === 'move' && cur.from && cur.to) { var a = pt(cur.from), b = pt(cur.to); if (a && b) arrow = [a, b]; }
  if (!paths.length && !arrow) return;
  var NS = 'http://www.w3.org/2000/svg';
  svg = document.createElementNS(NS, 'svg');
  svg.id = 'rpSvg'; svg.setAttribute('class', 'rp-svg');
  svg.setAttribute('width', out.scrollWidth); svg.setAttribute('height', out.scrollHeight);
  svg.innerHTML = '<defs><marker id="rpArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
    '<path d="M0,0 L10,5 L0,10 z" fill="#c62f2f"/></marker>' +
    '<marker id="rpDot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5"><circle cx="5" cy="5" r="4" fill="#7a3db8"/></marker></defs>' +
    paths.map(function (ps) {
      return ps.length > 1 ? '<polyline class="rp-path" points="' + ps.map(function (p) { return p.join(','); }).join(' ') + '" marker-end="url(#rpArrow)"/>' : '';
    }).join('') +
    (arrow ? '<line class="rp-move" x1="' + arrow[0][0] + '" y1="' + arrow[0][1] + '" x2="' + arrow[1][0] + '" y2="' + arrow[1][1] + '" marker-end="url(#rpArrow)"/>' : '');
  out.appendChild(svg);
}

// สรุปของคนที่เลือก (ทั้งรอบ ไม่ขึ้นกับตำแหน่งที่เล่น)
function rpSummary() {
  var el = $('rpSum'); if (!el || !RP.events) return;
  var ev = RP.events, boxes = 0, moves = 0, dels = 0, edits = 0, back = 0, seen = {}, last = '', who = {};
  ev.forEach(function (e) {
    if (e.ev === 'create') boxes++; else if (e.ev === 'move') moves++; else if (e.ev === 'delete') dels++; else if (e.ev === 'qty') edits++;
    if (e.by) who[e.by] = (who[e.by] || 0) + 1;
    if (e.ev !== 'create' && e.ev !== 'move') return;
    var rack = String(e.to).split('-').slice(0, 2).join('-');
    if (rack !== last) { if (seen[rack]) back++; seen[rack] = 1; last = rack; }
  });
  var span = ev.length > 1 ? (bkkMs(ev[ev.length - 1].at) - bkkMs(ev[0].at)) / 60000 : 0;
  var parts = ['🟢 บันทึก <b>' + boxes + '</b>', '🟠 ย้าย <b>' + moves + '</b>', '🔵 แก้ยอด <b>' + edits + '</b>', '🔴 ลบ <b>' + dels + '</b>',
    '⏱ ' + esc(ev[0].at.slice(11, 16)) + '–' + esc(ev[ev.length - 1].at.slice(11, 16))];
  if (RP.user) {
    if (boxes > 1 && span) parts.push('เฉลี่ย <b>' + (Math.round(span / boxes * 10) / 10) + '</b> นาที/กล่อง');
    parts.push('↩ ย้อนกลับแถวเดิม <b>' + back + '</b> ครั้ง');
  } else {
    parts.push('👤 ' + Object.keys(who).sort(function (a, b) { return who[b] - who[a]; }).map(function (u) { return esc(u) + ' ' + who[u]; }).join(', '));
  }
  el.innerHTML = parts.map(function (x) { return '<span>' + x + '</span>'; }).join('');
}

var CELL_CACHE = {}; // รายการกล่องล่าสุดของแต่ละช่อง — กลับมาหน้าช่องแล้วแสดงทันที (ไม่ต้องรอโหลด หน้าต่างไม่หด)
function openMapCell(code, scrollTop, dropId) {
  var local = S.recent.filter(function (r) { return r.status === 'pending' && r.location === code; });
  var mi = MAP.data && MAP.data.map && MAP.data.map[code];
  openModal('<h3>Location <span class="loc-pill">' + esc(code) + '</span></h3>' +
    (mi && mi.last ? '<p class="small" id="cellLast">เคลื่อนไหวล่าสุด: <b>' + esc(agoText(mi.last)) + '</b> · ' + (MAP_EV[mi.ev] || esc(mi.ev || '')) +
      (mi.part ? ' · ' + esc(mi.part) : '') + (mi.by ? ' · 👤 ' + esc(mi.by) : '') + '</p>' : '') +
    (HT.cells[code] ? '<p class="small">📏 ความสูงช่อง <b>' + HT.cells[code] + ' ซม.</b></p>' : '') +
    (whOf(code) ? '<p class="small">🏭 คลังของช่อง <span class="wh-tag" style="background:' + whColor(whOf(code)) + '">' + esc(whShort(whOf(code))) + '</span> ' + esc(whOf(code)) + '</p>' : '') +
    '<div id="cellNotes">' + noteLocHtml(code) + '</div><div id="cellOut" class="center muted pad">กำลังโหลด…</div>' +
    '<details class="cell-histd"><summary class="small">📥📤 ประวัติรับเข้า / จ่ายออกของช่องนี้</summary><div id="kdHist" class="kd-hist"><div class="small muted">กำลังโหลด…</div></div></details>' +
    '<div class="actions"><button class="btn" id="cellUse">📍 ตั้งเป็น Location ปัจจุบัน</button><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  noteBind($('cellNotes'), function () { openMapCell(code); });
  $('cellUse').onclick = function () {
    S.location = code; store('pda_loc', code);
    closeModal(); S.view = 'scan'; render(); toast('ตั้ง Location เป็น ' + code);
  };
  function draw(rows, keepScroll) {
    var el = $('cellOut'); if (!el) return;
    var sh0 = $('modal').querySelector('.sheet'), prevTop = sh0 ? sh0.scrollTop : 0;
    var byId = {};
    local.concat(rows).forEach(function (r) { byId[r.scan_id] = r; });
    function thumbs(r) {
      var ids = photosFor(r.scan_id, r);
      return ids.length ? '<div class="cell-photos">' + ids.map(function (id) {
        return '<img class="loading" data-cpid="' + esc(id) + '" data-sid="' + esc(r.scan_id) + '" alt="">';
      }).join('') + '</div>' : '';
    }
    var items = local.map(function (r) {
      return '<div class="row"><div class="row-main"><div class="row-top"><b class="part">' + esc(r.part_code || r.qr_raw) + '</b><span class="tag pending">รอส่ง</span></div>' + itemLines(r) + thumbs(r) + '</div></div>';
    }).concat(rows.map(function (r) {
      return '<div class="row"><div class="row-main"><div class="row-top">' + partLink(r, true) + '</div>' + itemLines(r) + thumbs(r) +
        '<div class="row-sub muted small"><span>' + fmtWhen(r.scanned_at) + '</span><span>👤 ' + esc(r.scanned_by) + '</span></div>' +
        '<div class="row-sub"><button class="btn small warn" data-cout="' + esc(r.scan_id) + '">📤 เอาออก</button></div></div></div>';
    }));
    el.className = '';
    el.innerHTML = items.length ? '<p class="muted small">' + items.length + ' กล่อง</p>' + items.join('') : '<div class="empty-list muted">ยังไม่มีของในช่องนี้</div>';
    var shx = $('modal').querySelector('.sheet');
    if (shx) shx.scrollTop = keepScroll ? prevTop : (scrollTop || 0); // กลับมาที่ตำแหน่งเดิมในรายการ
    bindTimelineLinks(el);
    Array.prototype.forEach.call(el.querySelectorAll('[data-cout]'), function (b) {
      b.onclick = function () {
        var sh = $('modal').querySelector('.sheet'), top = sh ? sh.scrollTop : 0;
        var id = b.getAttribute('data-cout');
        openOutModal(byId[id], function (res) { openMapCell(code, top, res && !res.partial ? id : ''); }, function () { openMapCell(code, top); });
      };
    });
    // รูปของแต่ละกล่อง: โหลดทีละรูป · แตะเพื่อดูเต็มจอ/ซูม แล้ว "กลับ" มาหน้าช่องนี้
    Array.prototype.forEach.call(el.querySelectorAll('img[data-cpid]'), function (img) {
      loadPhoto(img.getAttribute('data-cpid')).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; else img.classList.add('fail'); },
        function () { img.classList.remove('loading'); img.classList.add('fail'); });
      img.onclick = function () {
        if (!img.src) return;
        var sid = img.getAttribute('data-sid');
        viewPhoto(img.src, sid, byId[sid], function () { openMapCell(code); });
      };
    });
  }
  var cached = CELL_CACHE[code];
  if (cached) draw(cached.filter(function (r) { return r.scan_id !== dropId; }), false);
  api('listScans', { location: code, limit: 200 }).then(function (d) {
    var rows = d.rows.filter(function (r) { return r.location === code; });
    CELL_CACHE[code] = rows;
    draw(rows, !!cached); // มีรายการเดิมแสดงอยู่แล้ว → อัปเดตโดยคงตำแหน่งเลื่อน
    cellLastFix(code);
  }, function (err) {
    var el = $('cellOut'); if (el && !cached) { el.className = 'msg err'; el.textContent = err.message; }
  });
  // ประวัติของช่อง: ใช้บอก "เคลื่อนไหวล่าสุด" ให้ละเอียด (กล่องไหน · Lot · จำนวน) + รายการเต็มในหัวข้อพับได้
  KDH.part = ''; KDH.src = ''; KDH.all = false;
  if (KDH.cache[code]) { drawKdHist(code, KDH.cache[code]); cellLastFix(code); }
  if (apiUrl()) api('getCellHistory', code, 400).then(function (d) { KDH.cache[code] = d; if ($('cellLast') || $('kdHist')) { drawKdHist(code, d); cellLastFix(code); } },
    function (err) { if (!KDH.cache[code]) drawKdHist(code, null, err.message); });
}
// "เคลื่อนไหวล่าสุด" เดิมบอกแค่รหัส → ถ้าเป็นการเอาออก/ย้ายออกของรหัสที่ยังมีกล่องอื่นเหลือในช่อง ดูเหมือนข้อมูลขัดกัน
// → บอกให้ชัดว่าเอาออกกล่องไหน (Lot · จำนวน) และในช่องยังเหลือกล่องของรหัสนี้อีกกี่กล่อง
function cellLastFix(code) {
  var el = $('cellLast'), d = KDH.cache[code], rows = CELL_CACHE[code];
  if (!el || !d || !rows) return;
  var e = (d.events || []).filter(function (x) { return x.src !== 'kd' && !isTestUser(x.by); })[0]; if (!e) return;
  var lbl = MAP_EV[e.ev === 'move' && e.kind === 'out' ? 'move_out' : e.ev] || esc(e.ev);
  var same = rows.filter(function (r) { return r.part_code === e.part; }), still = e.id && rows.some(function (r) { return r.scan_id === e.id; });
  var note = '';
  if (e.kind === 'out' && e.ev !== 'out_part' && same.length) {
    var q = same.reduce(function (t, r) { return t + (Number(r.qty) || 0); }, 0);
    note = still ? '⚠ กล่องนี้ยังแสดงอยู่ในช่อง (อาจถูกยกเลิกการเอาออก / รอซิงก์)' : 'เป็นกล่องอื่น — ในช่องยังเหลือรหัสนี้ ' + same.length + ' กล่อง' + (q ? ' · ' + kdFmt(q) + ' ' + esc(same[0].unit || '') : '');
  } else if (e.ev === 'out_part' && still) {
    var cur = rows.filter(function (r) { return r.scan_id === e.id; })[0];
    note = 'เอาออกบางส่วน — กล่องนี้ยังเหลือ ' + kdFmt(cur.qty) + ' ' + esc(cur.unit || '');
  }
  el.innerHTML = 'เคลื่อนไหวล่าสุด: <b>' + esc(agoText(e.at)) + '</b> · ' + lbl + ' · <b>' + esc(e.part) + '</b>' + (e.lot ? ' Lot ' + esc(e.lot) : '') +
    (e.qty !== '' ? ' · ' + (e.kind === 'in' ? '+' : '−') + kdFmt(e.qty) + ' ' + esc(e.unit || '') : '') + (e.by ? ' · 👤 ' + esc(e.by) : '') +
    (e.kind === 'out' && e.to ? ' → ' + esc(e.to) : '') + (note ? '<br><span class="cell-last-note">' + note + '</span>' : '');
}

// ======================= Timeline ประวัติของแต่ละรายการ =======================
var TL_EVENTS = {
  create: { icon: '🟢', cls: 'ev-create', label: 'บันทึก' },
  qty: { icon: '🔵', cls: 'ev-qty', label: 'แก้ยอด' },
  move: { icon: '🟠', cls: 'ev-move', label: 'ย้าย Location' },
  delete: { icon: '🔴', cls: 'ev-delete', label: 'ลบ' },
  out: { icon: '📤', cls: 'ev-out', label: 'เอาออก' },
  out_part: { icon: '📤', cls: 'ev-out', label: 'เอาออกบางส่วน' },
  out_undo: { icon: '↩️', cls: 'ev-create', label: 'ยกเลิกการเอาออก' },
  photo_add: { icon: '🖼', cls: 'ev-photo', label: 'แนบรูป' },
  photo_delete: { icon: '🗑', cls: 'ev-photo', label: 'ลบรูป' }
};

function partLink(r, clickable) {
  var name = esc(r.part_code || r.qr_raw);
  return clickable ? '<button class="part part-link" data-tl="' + esc(r.scan_id) + '">' + name + ' <span class="tl-ico">🕘</span></button>' : '<b class="part">' + name + '</b>';
}

function bindTimelineLinks(el) {
  Array.prototype.forEach.call(el.querySelectorAll('[data-tl]'), function (b) {
    b.onclick = function () { openTimeline(b.getAttribute('data-tl')); };
  });
}

function tlDetail(e) {
  var u = e.unit || '';
  switch (e.event) {
    case 'create': return 'ที่ <b>' + esc(e.location_to) + '</b>' + (e.qty_to !== '' ? ' · ' + esc(fmtQty(e.qty_to, u)) : '');
    case 'qty': return esc(fmtQty(e.qty_from, u)) + ' → <b>' + esc(fmtQty(e.qty_to, u)) + '</b>';
    case 'move': return esc(e.location_from) + ' → <b>' + esc(e.location_to) + '</b>';
    case 'delete': return e.location_from ? 'จาก ' + esc(e.location_from) : '';
    case 'out': return 'จาก <b>' + esc(e.location_from) + '</b>' + (e.qty_from !== '' ? ' · ' + esc(fmtQty(e.qty_from, u)) : '');
    case 'out_undo': return 'กลับเข้า <b>' + esc(e.location_to) + '</b>' + (e.qty_to !== '' ? ' · ' + esc(fmtQty(e.qty_to, u)) : '');
    case 'out_part': return 'ที่ <b>' + esc(e.location_from) + '</b> · ' + esc(fmtQty(e.qty_from, u)) + ' → <b>' + esc(fmtQty(e.qty_to, u)) + '</b>';
    default: return '';
  }
}

function fmtWhen(at) {
  if (!at) return 'ไม่ทราบเวลา';
  var m = String(at).match(/^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/);
  if (!m) return esc(at);
  var mon = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(m[2]) - 1];
  return Number(m[3]) + ' ' + mon + ' ' + (Number(m[1]) + 543) % 100 + ' · ' + m[4];
}

function openTimeline(scanId, back) {
  openModal('<h3>ประวัติรายการ</h3><div class="center muted pad">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  api('getTimeline', scanId).then(function (d) {
    if ($('modal').classList.contains('hidden')) return;
    var r = d.record, del = r.status === 'deleted' || r.status === 'out';
    var head = '<div class="tl-head' + (del ? ' deleted' : '') + '">' +
      '<div class="tl-part">' + esc(r.part_code || r.qr_raw) + '</div>' + bomLine(r.part_code) +
      '<div class="row-sub">' + (r.lot_no ? '<span>Lot ' + esc(r.lot_no) + lotKdTag(r) + '</span>' : '') + (r.pkg_ref ? '<span>Pkg ' + esc(r.pkg_ref) + '</span>' : '') + '</div>' +
      '<div class="tl-now">' + (del ? (r.status === 'out' ? '<span class="tag out">เอาออกแล้ว</span>' : '<span class="tag deleted">ลบแล้ว</span>')
        : 'ตอนนี้อยู่ <button class="loc-pill" id="tlCell">' + esc(r.location) + '</button> · <b>' + esc(fmtQty(r.qty, kdU(r)) || '-') + '</b>') + '</div>' +
      (r.status === 'out' ? '<div class="small out-text">📤 ' + esc(r.out_by) + ' · ' + esc(r.out_at) + ' · ' + esc(r.out_reason) + (r.out_job ? ' · Job <b>' + esc(r.out_job) + '</b>' : '') + '</div>' : '') +
      (r.status === 'deleted' ? '<div class="small muted">🔴 ' + esc(r.deleted_by) + ' · ' + esc(r.deleted_at) + ' · ' + esc(r.delete_reason) + '</div>' : '') +
      '<div class="small muted">🟢 บันทึก ' + esc(fmtWhen(r.scanned_at)) + ' · 👤 ' + esc(r.scanned_by) + (r.device ? ' · ' + esc(r.device) : '') + (r.note ? ' · 📝 ' + esc(r.note) : '') + '</div>' +
      ((r.photos || []).length ? '<div class="cell-photos">' + r.photos.map(function (id) { return '<img class="loading" data-tlpid="' + esc(id) + '" alt="">'; }).join('') + '</div>' : '') +
      '</div>';
    var list = d.events.map(function (e) {
      var t = TL_EVENTS[e.event] || { icon: '•', cls: '', label: e.event };
      return '<li class="tl-item ' + t.cls + '"><span class="tl-dot">' + t.icon + '</span>' +
        '<div class="tl-body"><div class="tl-top"><b>' + t.label + '</b><span class="muted small">' + fmtWhen(e.at) + '</span></div>' +
        (tlDetail(e) ? '<div>' + tlDetail(e) + '</div>' : '') +
        '<div class="muted small">' + (e.by ? '👤 ' + esc(e.by) : '') + (e.note ? ' · ' + esc(e.note) : '') + (e.legacy ? ' · <i>ข้อมูลย้อนหลัง</i>' : '') + '</div>' +
        '</div></li>';
    }).join('');
    $('modal').querySelector('.sheet').innerHTML = '<h3>ประวัติรายการ</h3>' + head +
      '<ul class="timeline">' + (list || '<li class="muted">ไม่มีประวัติ</li>') + '</ul>' +
      (d.legacy ? '<p class="muted small">รายการนี้บันทึกก่อนเริ่มเก็บประวัติเต็ม — การแก้ไขระหว่างทางก่อนหน้านั้นอาจไม่ครบ</p>' : '') +
      '<div class="actions wrap">' + (r.status === 'out' ? '<button class="btn warn" id="tlUndoOut">↩️ ยกเลิกการเอาออก</button>' : '') +
        (r.part_code ? '<button class="btn" id="tlPart">📦 ดูทุกกล่องของพาร์ทนี้</button>' : '') + '</div>' +
      '<div class="actions">' + (back ? '<button class="btn" id="tlBack">← กลับ</button>' : '') + '<button class="btn" id="mCancel">ปิด</button></div>';
    $('mCancel').onclick = closeModal;
    if ($('tlBack')) $('tlBack').onclick = back;
    if ($('tlPart')) $('tlPart').onclick = function () { openPartPackages(r.part_code, function () { openTimeline(scanId, back); }); };
    if ($('tlUndoOut')) $('tlUndoOut').onclick = function () {
      var again = function () { openTimeline(scanId, back); };
      again.back = again;
      openUndoOutModal(r, again);
    };
    if ($('tlCell')) $('tlCell').onclick = function () {
      var z = locZone(r.location);
      if (isMapView() && !mapZoneShown(z) && mapLayout()[z]) { MAP.zone = z; renderMap(); }
      openMapCell(r.location);
    };
    // รูปของกล่อง: แตะเพื่อดูเต็มจอ แล้ว "กลับ" มาหน้านี้
    Array.prototype.forEach.call($('modal').querySelectorAll('img[data-tlpid]'), function (img) {
      loadPhoto(img.getAttribute('data-tlpid')).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; else img.classList.add('fail'); },
        function () { img.classList.remove('loading'); img.classList.add('fail'); });
      img.onclick = function () { if (img.src) viewPhoto(img.src, r.scan_id, r, function () { openTimeline(scanId, back); }); };
    });
  }, function (err) {
    var sh = $('modal').querySelector('.sheet');
    if (sh) sh.innerHTML = '<h3>ประวัติรายการ</h3><div class="msg err">' + esc(err.message) + '</div><div class="actions"><button class="btn" id="mCancel">ปิด</button></div>';
    if ($('mCancel')) $('mCancel').onclick = closeModal;
  });
}

function openPartPackages(partCode, back) {
  openModal('<h3>ทุกกล่องของ ' + esc(partCode) + '</h3><div class="center muted pad">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  api('getPartPackages', partCode).then(function (d) {
    if ($('modal').classList.contains('hidden')) return;
    var totals = Object.keys(d.totals).map(function (u) { return esc(fmtQty(d.totals[u], u === '-' ? '' : u)); }).join(' + ') || '-';
    var rows = d.rows.map(function (r) {
      return '<button class="pkg-row" data-pkg="' + esc(r.scan_id) + '">' +
        '<span class="loc-pill">' + esc(r.location) + '</span>' +
        '<span class="pkg-mid">' + (r.lot_no ? 'Lot ' + esc(r.lot_no) + lotKdTag(r) : '') + (r.pkg_ref ? ' · Pkg ' + esc(r.pkg_ref) : '') + '</span>' +
        '<b>' + esc(fmtQty(r.qty, kdU(r)) || '-') + '</b></button>';
    }).join('');
    $('modal').querySelector('.sheet').innerHTML = '<h3>ทุกกล่องของ ' + esc(d.part_code) + '</h3>' +
      '<div class="stats"><div><b>' + d.rows.length + '</b><span>กล่อง</span></div><div><b>' + d.locationCount + '</b><span>Location</span></div>' +
      '<div><b class="small-num">' + totals + '</b><span>ยอดรวม</span></div></div>' +
      (rows ? '<div class="pkg-list">' + rows + '</div><p class="muted small">แตะกล่องเพื่อดูประวัติ</p>' : '<div class="empty-list muted">ไม่มีกล่องที่ใช้งานอยู่</div>') +
      '<div class="actions">' + (back ? '<button class="btn" id="tlBack">← กลับ</button>' : '') + '<button class="btn" id="mCancel">ปิด</button></div>';
    $('mCancel').onclick = closeModal;
    if ($('tlBack')) $('tlBack').onclick = back;
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-pkg]'), function (b) {
      b.onclick = function () { openTimeline(b.getAttribute('data-pkg'), function () { openPartPackages(partCode, back); }); };
    });
  }, function (err) { toast(err.message, 3500); closeModal(); });
}

// ======================= รูปถ่าย =======================
// ถ่ายด้วยกล้องเครื่อง (capture=environment) หรือเลือกจากแกลเลอรี → ย่อเป็น JPEG ≤1024px → เก็บใน IndexedDB → อัปโหลดทีละรูป
var PhotoStore = (function () {
  var dbp = null, mem = {};
  function db() {
    if (!dbp) dbp = new Promise(function (res) {
      setTimeout(function () { res(null); }, 2500); // iPhone: indexedDB.open บางครั้งไม่ตอบเลย → ไม่รอ ใช้หน่วยความจำแทน
      try {
        var r = indexedDB.open('pda_photos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('p'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
    return dbp;
  }
  function run(mode, fn) {
    return db().then(function (d) {
      if (!d) return null;
      return new Promise(function (res, rej) {
        setTimeout(function () { rej(new Error('IndexedDB timeout')); }, 4000); // กันค้าง (iPhone)
        var t = d.transaction('p', mode), req = fn(t.objectStore('p'));
        t.oncomplete = function () { res(req ? req.result : null); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('IndexedDB abort')); };
      });
    });
  }
  return {
    put: function (id, v) { mem[id] = v; return run('readwrite', function (s) { return s.put(v, id); }).catch(function () {}); },
    get: function (id) { return mem[id] ? Promise.resolve(mem[id]) : run('readonly', function (s) { return s.get(id); }).then(function (v) { return v || null; }, function () { return null; }); },
    del: function (id) { delete mem[id]; return run('readwrite', function (s) { return s.delete(id); }).catch(function () {}); }
  };
})();

function isPhotoPending(id) { return S.photoQueue.some(function (q) { return q.photo_id === id; }); }

function photosFor(scanId, row) {
  var local = (findRecent(scanId) || {}).photos || [];
  var server = (row && row.photos) || [];
  var seen = {}, out = [];
  local.concat(server).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } });
  return out;
}

function photoChip(scanId, row) {
  var ids = photosFor(scanId, row);
  if (!ids.length) return '';
  var pend = ids.filter(isPhotoPending).length;
  return '<button class="pchip' + (pend && S.photoErr ? ' pchip-err' : '') + '" data-photos="' + esc(scanId) + '">🖼 ' + ids.length + ' รูป' + (pend ? ' · รอส่ง ' + pend + (S.photoErr ? ' ⚠️' : '') : '') + '</button>';
}

function bindPhotoButtons(el, rowOf) {
  Array.prototype.forEach.call(el.querySelectorAll('[data-cam]'), function (b) {
    b.onclick = function (e) { e.stopPropagation(); var id = b.getAttribute('data-cam'); pickPhoto(id, true, rowOf(id)); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-photos]'), function (b) {
    b.onclick = function (e) { e.stopPropagation(); var id = b.getAttribute('data-photos'); openPhotos(id, rowOf(id)); };
  });
}

function pickPhoto(scanId, useCamera, row) {
  pickPhotoFiles(useCamera, function (list) { addPhotos(scanId, list, row); });
}

// เปิดกล้อง / แกลเลอรี แล้วคืนไฟล์ที่ได้ให้ onFiles (ใช้ทั้งแนบรูปรายการที่มีอยู่ และฟอร์มที่ยังไม่บันทึก)
function pickPhotoFiles(useCamera, onFiles) {
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  if (useCamera) inp.setAttribute('capture', 'environment'); else inp.multiple = true;
  // iPhone: input ที่ display:none บางครั้งไม่ส่ง change หลังถ่ายรูป → ซ่อนไว้นอกจอแทน และเก็บอ้างอิงไว้จนได้รูป
  inp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
  if (pickPhoto.inp && pickPhoto.inp.parentNode) pickPhoto.inp.parentNode.removeChild(pickPhoto.inp);
  pickPhoto.inp = inp;
  document.body.appendChild(inp);
  var done = false;
  function got() {
    var list = Array.prototype.slice.call(inp.files || []);
    if (done || !list.length) return;
    done = true;
    setTimeout(function () { if (inp.parentNode) inp.parentNode.removeChild(inp); if (pickPhoto.inp === inp) pickPhoto.inp = null; }, 1000);
    onFiles(list);
  }
  inp.addEventListener('change', got);
  inp.addEventListener('input', got);
  inp.click();
}

function addPhotos(scanId, files, row) {
  if (files.length) toast('📷 กำลังบันทึกรูป…', 1200);
  return files.reduce(function (p, f) { return p.then(function () { return addPhoto(scanId, f, row); }); }, Promise.resolve())
    .then(function () {
      if (!files.length) return;
      toast('บันทึกรูปแล้ว ' + files.length + ' รูป · อัปโหลดเบื้องหลัง ใช้งานต่อได้เลย', 2500);
      flushPhotos();
      // ถ่ายจากปุ่ม 📷 ในรายการ → เปิดหน้ารูปของรายการนั้นต่อ เพื่อกด "ถ่ายเพิ่ม" ได้ทันที
      if (!openPhotos.current && $('modal').classList.contains('hidden')) openPhotos(scanId, row);
    }).catch(function (err) { toast('บันทึกรูปไม่สำเร็จ: ' + ((err && err.message) || err), 5000); });
}

function compressImage(file) {
  if (window.createImageBitmap) {
    var bmpP;
    try { bmpP = createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { return compressImageEl(file); }
    // iPhone: createImageBitmap กับรูปกล้องใหญ่ ๆ บางครั้งไม่ตอบ → ครบ 8 วิ ใช้วิธีสำรอง
    bmpP = Promise.race([bmpP, new Promise(function (res, rej) { setTimeout(function () { rej(new Error('timeout')); }, 8000); })]);
    return bmpP.then(function (bmp) {
      var max = 1024, w = bmp.width, h = bmp.height, k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      if (bmp.close) bmp.close();
      return c.toDataURL('image/jpeg', 0.65);
    }).catch(function () { return compressImageEl(file); });
  }
  return compressImageEl(file);
}
function compressImageEl(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var max = 1024, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.65));
    };
    img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('อ่านไฟล์รูปไม่ได้')); };
    img.src = url;
  });
}

function addPhoto(scanId, file, row) {
  return compressImage(file).then(function (dataUrl) {
    if (!dataUrl || dataUrl.length < 100) throw new Error('ย่อรูปไม่ได้ (รูปว่าง)');
    var id = uid();
    S.photoCache[id] = dataUrl;
    return PhotoStore.put(id, dataUrl).then(function () {
      S.photoQueue.push({ photo_id: id, scan_id: scanId });
      storeJson('pda_photo_queue', S.photoQueue);
      var r = findRecent(scanId);
      if (r) { r.photos = (r.photos || []).concat(id); if (S.countRecent.indexOf(r) >= 0) saveCountRecent(); else if (S.saleRecent.indexOf(r) >= 0) saleSaveRecent(); else saveRecent(); }
      if (row) row.photos = (row.photos || []).concat(id);
      // Scrap: row ที่ส่งมาอาจเป็นสำเนา (เช่น หน้าพาเลทที่เพิ่งสร้าง) ไม่ใช่แถวในรายการ → ใส่รูปให้แถวในรายการด้วย ไม่งั้นกด "เสร็จ" แล้วรูปหาย
      var sr = typeof scrapRowOf === 'function' ? scrapRowOf(scanId) : null;
      if (sr && sr !== row && (sr.photos || []).indexOf(id) < 0) sr.photos = (sr.photos || []).concat(id);
      afterPhotoChange(scanId, row);
    });
  }, function (err) { toast(err.message); });
}

function afterPhotoChange(scanId, row) {
  if (manualPh.sid === scanId && S.view === 'manual') renderManualPhoto();
  if (S.view === 'scan' || S.view === 'manual') { renderSync(); renderRecent(); } else if (S.view === 'sale') renderSaleParts(); else if (S.view === 'scrap') { renderScrapList(); refreshHeader(); } else { renderHistoryList(); refreshHeader(); }
  if (openPhotos.current && openPhotos.current.scanId === scanId) openPhotos(scanId, row || openPhotos.current.row);
}

// ส่งรูปเบื้องหลังแบบไม่แย่งงานสำคัญ:
// 1) ข้อมูลไปก่อน — มียอดนับ / Active / นับเสร็จ รอส่งอยู่ → พักรูปไว้ก่อน (ยกเว้นรูปป้าย Active ซึ่งขึ้นหน้าคิว)
// 2) ส่งครั้งละหลายรูป (uploadPhotos ≤ 4 รูป/คำขอ) 3) เซิร์ฟเวอร์ตอบช้า → เว้นระยะก่อนส่งชุดถัดไป
var PHOTO_BATCH = 4;
function photoIsTagAct(q) { return /^TAGACT~/.test(String(q.scan_id || '')); }
function photoDataBusy() {
  if (S.syncing || S.countSyncing || pendingCount()) return true;
  try { if (markQueue().length || tagActQ().length) return true; } catch (e) {}
  return false;
}
function flushPhotosLater(ms) {
  if (flushPhotos.t) return;
  flushPhotos.t = setTimeout(function () { flushPhotos.t = null; flushPhotos(); }, ms);
}
function flushPhotos(manual) {
  if (S.photoSyncing || !S.photoQueue.length || !apiUrl()) return;
  if (!manual && flushPhotos.waitUntil && Date.now() < flushPhotos.waitUntil) { flushPhotosLater(flushPhotos.waitUntil - Date.now()); return; }
  // เลือกรูปแรกที่พร้อมส่ง (รูปที่ยังต้องรอ ไม่ขวางรูปอื่นในคิว — เช่น รูปพาเลท Scrap ไม่ต้องรอรายการสแกนที่ค้าง)
  function waiting(q) {
    var rec = findRecent(q.scan_id);
    if (rec && rec.status === 'pending') return true; // รอให้รายการสแกนขึ้นเซิร์ฟเวอร์ก่อน เพื่อให้ชื่อไฟล์มี Location / รหัสสินค้า
    if (manualPh.sid === q.scan_id && !rec) return true; // รูปแนบหน้ากรอกเองที่ยังไม่กดบันทึก → รอก่อน
    if (S.draft && S.draft.scan_id === q.scan_id && !rec) return true; // รูปแนบรายการที่ยังไม่กดบันทึก → รอก่อน
    return false;
  }
  var ready = S.photoQueue.filter(function (x) { return !waiting(x); });
  if (!ready.length) { if (manual) toast('รูปที่ค้างรอให้รายการสแกนของรูปนั้นส่งขึ้นระบบก่อน', 3000); return; }
  var tagFirst = ready.filter(photoIsTagAct), busy = !manual && photoDataBusy();
  if (busy && !tagFirst.length) { flushPhotosLater(3000); return; } // ข้อมูลสำคัญรอส่งอยู่ → ให้ไปก่อน
  var batch = (busy ? tagFirst : tagFirst.concat(ready.filter(function (x) { return !photoIsTagAct(x); }))).slice(0, flushPhotos.single ? 1 : PHOTO_BATCH);
  S.photoSyncing = true; renderSync();
  var t0 = Date.now();
  function drop(q) { S.photoQueue = S.photoQueue.filter(function (x) { return x.photo_id !== q.photo_id; }); PhotoStore.del(q.photo_id); }
  Promise.all(batch.map(function (q) { return PhotoStore.get(q.photo_id); })).then(function (urls) {
    var send = [], lost = [];
    batch.forEach(function (q, i) {
      if (!urls[i]) { lost.push(q); return; }
      var rec = findRecent(q.scan_id); // ส่ง Location / รหัสไปด้วย → เซิร์ฟเวอร์ไม่ต้องค้นทั้งชีต (เร็วขึ้นมากตอนคนนับเยอะ)
      send.push({ q: q, p: { photo_id: q.photo_id, scan_id: q.scan_id, data: urls[i].split(',')[1], mime: 'image/jpeg', uploaded_by: S.user, loc: rec && rec.location || '', part: rec && rec.part_code || '' } });
    });
    lost.forEach(function (q) { drop(q); var r = findRecent(q.scan_id); if (r) { r.photos = (r.photos || []).filter(function (x) { return x !== q.photo_id; }); saveRecent(); } afterPhotoChange(q.scan_id, null); });
    if (!send.length) return [];
    var call = flushPhotos.single
      ? api('uploadPhoto', send[0].p).then(function (r) { return [r]; })
      : api('uploadPhotos', send.map(function (x) { return x.p; })).then(null, function (err) {
          if (/ไม่รู้จักคำสั่ง/.test(String(err && err.message))) { flushPhotos.single = true; return api('uploadPhoto', send[0].p).then(function (r) { return [r]; }); } // เซิร์ฟเวอร์รุ่นเก่า
          throw err;
        });
    return call.then(function (res) { return { send: send, res: res || [] }; });
  }).then(function (o) {
    S.online = true; S.photoSyncing = false;
    var ms = Date.now() - t0, errs = [], again = false;
    ((o && o.send) || []).forEach(function (x) {
      var r = o.res.filter(function (y) { return y && y.photo_id === x.q.photo_id; })[0];
      if (r && (r.result === 'saved' || r.result === 'exists')) { drop(x.q); afterPhotoChange(x.q.scan_id, null); return; }
      if (!r || r.result === 'skipped' || r.busy) { again = true; return; } // ยังอยู่ในคิว ส่งใหม่ภายหลัง
      errs.push(r.error || 'อัปโหลดรูปไม่สำเร็จ'); // ส่งไม่ผ่าน → ย้ายไปท้ายคิว (ไม่ขวางรูปอื่น)
      S.photoQueue = S.photoQueue.filter(function (y) { return y.photo_id !== x.q.photo_id; }).concat([x.q]);
    });
    storeJson('pda_photo_queue', S.photoQueue);
    if (errs.length) {
      var em = errs[0];
      if (!manual && (em !== S.photoErr || Date.now() - (flushPhotos.errAt || 0) > 60000)) { flushPhotos.errAt = Date.now(); toast('🖼 ส่งรูปไม่สำเร็จ: ' + em, 5000); }
      S.photoErr = em;
    } else S.photoErr = '';
    renderSync();
    // เซิร์ฟเวอร์ช้า → เว้นระยะให้งานอื่นได้คิวก่อน (ต่อรูป ≈ ms / จำนวนรูป)
    var per = ms / Math.max(1, ((o && o.send) || []).length), gap = again ? 8000 : per > 8000 ? 10000 : per > 4000 ? 5000 : per > 2500 ? 2000 : 300;
    flushPhotos.waitUntil = Date.now() + gap;
    if (S.photoQueue.length) flushPhotosLater(gap);
  }, function (err) {
    S.photoSyncing = false;
    if (err.network) S.online = false;
    else if (err.busy) { flushPhotos.waitUntil = Date.now() + 8000; flushPhotosLater(8000); } // เซิร์ฟเวอร์ยุ่ง → ส่งรูปใหม่เองเงียบ ๆ
    else {
      setMsg('err', 'อัปโหลดรูปไม่สำเร็จ: ' + esc(err.message));
      var ids = batch.map(function (q) { return q.photo_id; });
      S.photoQueue = S.photoQueue.filter(function (x) { return ids.indexOf(x.photo_id) < 0; }).concat(batch); storeJson('pda_photo_queue', S.photoQueue);
      var em = String(err.message || '');
      if (!manual && (em !== S.photoErr || Date.now() - (flushPhotos.errAt || 0) > 60000)) { flushPhotos.errAt = Date.now(); toast('🖼 ส่งรูปไม่สำเร็จ: ' + em, 5000); }
      S.photoErr = em; afterPhotoChange(batch[0].scan_id, null);
    }
    if (manual) toast('🖼 ส่งรูปไม่สำเร็จ: ' + err.message, 5000);
    refreshScanParts();
  });
}

function loadPhoto(id) {
  if (S.photoCache[id]) return Promise.resolve(S.photoCache[id]);
  var p = isPhotoPending(id) ? PhotoStore.get(id) : api('getPhoto', id).then(function (d) { return d.data; });
  return p.then(function (data) { if (data) S.photoCache[id] = data; return data; });
}

function openPhotos(scanId, row) {
  // วาดหน้ารูปเดิมใหม่ (เช่น รูปส่งขึ้นเสร็จ) → ไม่ต้องกันแตะ 0.6 วิ ไม่งั้นกด "เสร็จ" ตอนนั้นแล้วไม่ติด
  var redraw = openPhotos.current && openPhotos.current.scanId === scanId && !$('modal').classList.contains('hidden'), keepAt = $('modal')._openedAt;
  openPhotos.current = { scanId: scanId, row: row };
  var r = findRecent(scanId) || row || {};
  var ids = photosFor(scanId, row);
  openModal('<h3>รูปถ่าย' + (ids.length ? ' <span class="muted small">(' + ids.length + ' รูป)</span>' : '') + '</h3>' +
    '<div class="muted small">' + esc(r.part_code || r.qr_raw || '') + (r.location ? ' @ ' + esc(r.location) : '') + '</div>' +
    (ids.some(isPhotoPending) ? '<div class="msg ' + (S.photoErr ? 'err' : 'warn') + ' small">' + (S.photoErr ? '⚠️ ส่งรูปไม่สำเร็จ: ' + esc(S.photoErr) : '⏳ รูปรอส่งขึ้นเซิร์ฟเวอร์ (ส่งเองอัตโนมัติ)') +
      ' <button type="button" class="btn small" id="phRetry">📤 ส่งตอนนี้</button></div>' : '') +
    (ids.length ? '<div class="photo-grid">' + ids.map(function (id) {
      return '<div class="photo"><img data-pid="' + esc(id) + '" alt="">' +
        (isPhotoPending(id) ? '<span class="ptag">รอส่ง</span>' : '') +
        '<button class="pdel" data-pdel="' + esc(id) + '" aria-label="ลบรูป">✕</button></div>';
    }).join('') + '</div>' : '<div class="empty-list muted">ยังไม่มีรูป</div>') +
    '<div class="actions wrap"><button class="btn primary" id="pCam">📷 ' + (ids.length ? 'ถ่ายเพิ่ม' : 'ถ่ายรูป') + '</button><button class="btn" id="pGal">🖼 เลือกจากเครื่อง (ได้หลายรูป)</button></div>' +
    '<div class="actions"><button class="btn" id="mCancel">' + (ids.length ? 'เสร็จ' : 'ปิด') + '</button></div>');
  var m = $('modal');
  if (redraw) m._openedAt = keepAt;
  m.onclick = function (e) { if (e.target === m) closePhotos(); };
  $('mCancel').onclick = closePhotos;
  if ($('phRetry')) $('phRetry').onclick = function () { this.disabled = true; this.textContent = 'กำลังส่ง…'; S.photoErr = ''; flushPhotos(true); };
  $('pCam').onclick = function () { pickPhoto(scanId, true, row); };
  $('pGal').onclick = function () { pickPhoto(scanId, false, row); };
  Array.prototype.forEach.call(m.querySelectorAll('img[data-pid]'), function (img) {
    var id = img.getAttribute('data-pid');
    img.classList.add('loading');
    loadPhoto(id).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; },
      function () { img.classList.remove('loading'); img.alt = 'โหลดไม่ได้'; });
    img.onclick = function () { if (img.src) viewPhoto(img.src, scanId, row); };
  });
  Array.prototype.forEach.call(m.querySelectorAll('[data-pdel]'), function (b) {
    b.onclick = function () { deletePhotoUi(b.getAttribute('data-pdel'), scanId, row); };
  });
}

function closePhotos() { openPhotos.current = null; closeModal(); }

function viewPhoto(src, scanId, row, back) {
  openPhotos.current = null;
  // รูปอื่นในหน้าเดิม (ก่อนเปิดรูปนี้) → ปุ่ม ‹ › / ปัดซ้ายขวา ดูรูปถัดไปได้เลย ไม่ต้องกด "กลับ" แล้วรอโหลดหน้ารูปใหม่
  var nav = [], at = -1, seen = {};
  Array.prototype.forEach.call(document.querySelectorAll('#modal img[data-pid],#modal img[data-cpid],#modal img[data-tlpid]'), function (im) {
    var id = im.getAttribute('data-pid') || im.getAttribute('data-cpid') || im.getAttribute('data-tlpid');
    if (!id || seen[id]) return; seen[id] = 1;
    if (at < 0 && im.getAttribute('src') && im.src === src) at = nav.length;
    nav.push(id);
  });
  if (at < 0 || nav.length < 2) nav = [];
  openModal('<div class="zoom-box" id="zBox"><img class="zoom-img" id="zImg" src="' + src + '" alt="" draggable="false">' +
    (nav.length ? '<button type="button" class="zoom-arrow prev" id="zPrev" aria-label="รูปก่อนหน้า">‹</button><button type="button" class="zoom-arrow next" id="zNext" aria-label="รูปถัดไป">›</button><span class="zoom-idx" id="zIdx"></span>' : '') + '</div>' +
    '<div class="zoom-bar"><button class="btn small" id="zOut" aria-label="ซูมออก">➖</button><span id="zPct" class="muted small">100%</span>' +
    '<button class="btn small" id="zIn" aria-label="ซูมเข้า">➕</button><button class="btn small" id="zReset">พอดีจอ</button></div>' +
    '<p class="muted small center">ใช้สองนิ้วถ่าง หรือแตะสองครั้งเพื่อซูม · ลากเพื่อเลื่อนดู' + (nav.length ? ' · ปัดซ้าย/ขวา หรือกด ‹ › ดูรูปอื่น' : '') + '</p>' +
    '<div class="actions"><button class="btn" id="mBack">กลับ</button></div>');
  $('mBack').onclick = function () { if (back) back(); else openPhotos(scanId, row); };
  var img = $('zImg'), zm = setupZoom($('zBox'), img, nav.length ? function (d) { show(at + d); } : null);
  function show(i) {
    if (!nav.length || !$('zImg')) return;
    at = (i + nav.length) % nav.length; zm.reset();
    $('zIdx').textContent = (at + 1) + ' / ' + nav.length;
    var id = nav[at], want = at;
    if (S.photoCache[id]) img.src = S.photoCache[id];
    else { img.removeAttribute('src'); $('zBox').classList.add('zoom-loading'); }
    loadPhoto(id).then(function (d) { if (want === at && d) { img.src = d; $('zBox').classList.remove('zoom-loading'); } }, function () { if (want === at) $('zBox').classList.remove('zoom-loading'); });
    [at + 1, at - 1].forEach(function (j) { loadPhoto(nav[(j + nav.length) % nav.length]).catch(function () {}); }); // โหลดรูปข้าง ๆ ไว้ก่อน
  }
  if (nav.length) {
    $('zPrev').onclick = function (e) { e.stopPropagation(); show(at - 1); };
    $('zNext').onclick = function (e) { e.stopPropagation(); show(at + 1); };
    ['zPrev', 'zNext'].forEach(function (b) { $(b).addEventListener('pointerdown', function (e) { e.stopPropagation(); }); });
    show(at);
  }
}

// ซูมรูป: สองนิ้วถ่าง / แตะสองครั้ง / ปุ่ม +- / ล้อเมาส์ · ลากเลื่อนเมื่อซูมอยู่
function setupZoom(box, img, onSwipe) {
  var z = 1, x = 0, y = 0, MAX = 6, pts = {}, start = null, lastTap = 0;
  function clamp() {
    var w = box.clientWidth, h = box.clientHeight;
    var mx = (w * z - w) / 2, my = (h * z - h) / 2;
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
  }
  function apply(anim) {
    if (z <= 1) { z = 1; x = 0; y = 0; }
    clamp();
    img.style.transition = anim ? 'transform .2s' : 'none';
    img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')';
    box.classList.toggle('zoomed', z > 1);
    if ($('zPct')) $('zPct').textContent = Math.round(z * 100) + '%';
  }
  // ซูมโดยให้จุด (cx, cy) บนจอค้างอยู่ที่เดิม
  function zoomAt(nz, cx, cy, anim) {
    nz = Math.max(1, Math.min(MAX, nz));
    var r = box.getBoundingClientRect();
    var px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
    x = px - (px - x) * nz / z; y = py - (py - y) * nz / z; z = nz;
    apply(anim);
  }
  function center() { var r = box.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  $('zIn').onclick = function () { var c = center(); zoomAt(z * 1.6, c[0], c[1], true); };
  $('zOut').onclick = function () { var c = center(); zoomAt(z / 1.6, c[0], c[1], true); };
  $('zReset').onclick = function () { z = 1; apply(true); };
  box.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY); }, { passive: false });
  box.addEventListener('pointerdown', function (e) {
    box.setPointerCapture(e.pointerId);
    pts[e.pointerId] = [e.clientX, e.clientY];
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]];
      start = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: z, x: x, y: y, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 };
    } else if (ids.length === 1) {
      start = { px: e.clientX, py: e.clientY, x: x, y: y, moved: false };
    }
  });
  box.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId] || !start) return;
    pts[e.pointerId] = [e.clientX, e.clientY];
    var ids = Object.keys(pts);
    if (ids.length === 2 && start.d) {
      var a = pts[ids[0]], b = pts[ids[1]];
      var d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      z = start.z; x = start.x; y = start.y;
      zoomAt(start.z * d / start.d, start.cx, start.cy);
      x += (a[0] + b[0]) / 2 - start.cx; y += (a[1] + b[1]) / 2 - start.cy; apply();
    } else if (ids.length === 1 && start.px !== undefined) {
      var dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (Math.abs(dx) + Math.abs(dy) > 6) start.moved = true;
      if (z > 1) { x = start.x + dx; y = start.y + dy; apply(); }
    }
  });
  function up(e) {
    var wasTap = start && start.px !== undefined && !start.moved && Object.keys(pts).length === 1;
    // ปัดซ้าย/ขวา (ไม่ได้ซูมอยู่) → รูปถัดไป/ก่อนหน้า
    if (onSwipe && e.type === 'pointerup' && z <= 1 && start && start.px !== undefined && !start.pinch && Object.keys(pts).length === 1) {
      var sdx = e.clientX - start.px, sdy = e.clientY - start.py;
      if (Math.abs(sdx) > 50 && Math.abs(sdx) > Math.abs(sdy) * 1.5) { delete pts[e.pointerId]; start = null; onSwipe(sdx < 0 ? 1 : -1); return; }
    }
    delete pts[e.pointerId];
    if (wasTap && e.type === 'pointerup') {
      var now = Date.now();
      if (now - lastTap < 320) { if (z > 1) { z = 1; apply(true); } else zoomAt(2.5, e.clientX, e.clientY, true); lastTap = 0; }
      else lastTap = now;
    }
    var ids = Object.keys(pts);
    start = ids.length === 1 ? { px: pts[ids[0]][0], py: pts[ids[0]][1], x: x, y: y, moved: true, pinch: true } : null;
  }
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  apply();
  return { reset: function () { z = 1; pts = {}; start = null; apply(); } };
}

function deletePhotoUi(id, scanId, row) {
  if (!confirm('ลบรูปนี้?')) return;
  function drop() {
    var r = findRecent(scanId);
    if (r) { r.photos = (r.photos || []).filter(function (x) { return x !== id; }); saveRecent(); }
    if (row) row.photos = (row.photos || []).filter(function (x) { return x !== id; });
    delete S.photoCache[id];
    afterPhotoChange(scanId, row);
    toast('ลบรูปแล้ว');
  }
  if (isPhotoPending(id)) {
    if (S.photoSyncing && S.photoQueue[0] && S.photoQueue[0].photo_id === id) { toast('กำลังอัปโหลดรูปนี้ รอสักครู่'); return; }
    S.photoQueue = S.photoQueue.filter(function (q) { return q.photo_id !== id; });
    storeJson('pda_photo_queue', S.photoQueue);
    PhotoStore.del(id); drop(); return;
  }
  if (!S.user) { openUserModal(); return; }
  api('deletePhoto', id, S.user).then(drop, function (err) { toast(err.message, 3500); });
}

// ======================= เริ่มต้น =======================
// วาดลูกศร/เส้นทางบนผังใหม่เมื่อจอ "กว้าง" เปลี่ยนเท่านั้น · iPhone Safari ยิง resize รัว ๆ ตอนเลื่อนหน้า (แถบที่อยู่ยุบ/ขยาย ความสูงเปลี่ยน)
// เดิมวาด SVG ทั้งผังใหม่ทุกครั้ง → หน้าค้าง/ผังหายตอนเลื่อนลง
var rpResizeW = window.innerWidth, rpResizeT = 0;
window.addEventListener('resize', function () {
  if (window.innerWidth === rpResizeW) return;
  rpResizeW = window.innerWidth;
  clearTimeout(rpResizeT); rpResizeT = setTimeout(function () { if (isMapView()) rpPaint(); }, 200);
});
// เล่นย้อนหลัง: ลูกศรซ้าย/ขวา = ทีละ 1 รายการ · Space = เล่น/หยุด (บนคอม)
document.addEventListener('keydown', function (e) {
  if (S.view !== 'map' || !RP.open || !RP.events || !RP.events.length) return;
  if (!$('modal').classList.contains('hidden')) return;
  var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); rpPause(); rpGo(RP.idx - 1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); rpPause(); rpGo(RP.idx + 1); }
  else if (e.key === ' ') { e.preventDefault(); RP.playing ? rpPause() : rpPlay(); }
});
// เลื่อนแถวชั้นวางแนวนอน (มือถือ) → วาดลูกศรใหม่ให้ตรงช่อง
var trailRaf = 0;
document.addEventListener('scroll', function (e) {
  if (!isMapView() || !e.target.classList || !e.target.classList.contains('rack-scroll')) return;
  cancelAnimationFrame(trailRaf); trailRaf = requestAnimationFrame(rpPaint);
}, true);

// ======================= เทียบ Kingdee (ตรวจนับสต๊อก) =======================
// ยอด Kingdee: ดึงจาก OnHand-Inventory-Planner (ระบบดึงจาก Kingdee ทุก 10 นาที) ไฟล์บีบอัดราว 200 KB · เก็บเฉพาะช่องที่มีในแอป
// ของที่นับได้: รายการในแอปตอนนี้ (ผัง) + รายการรอส่งในเครื่อง · รอบนับ / "นับช่องนี้เสร็จ" เก็บที่เซิร์ฟเวอร์ (ทุกเครื่องเห็นเหมือนกัน)
function isMapView() { return S.view === 'map' || isKdView(); }
function isKdView() { return S.view === 'kd' || S.view === 'stock'; }
// สีช่อง: หน้านับสต๊อกใช้สีเทียบยอดเสมอ
function kdColor() { return S.view === 'stock' ? 'cmp' : KD.color; }
var KD_URL = (window.PDA_CONFIG && window.PDA_CONFIG.KINGDEE_ONHAND_URL) || 'https://somrudeebanthao09.github.io/OnHand-Inventory-Planner/OnHandSeed.js';
var KD_TTL = 10 * 60000;
var KD = {
  resv: storeJson('pda_kd_resv'), // ยอดที่ถูกจองใน Kingdee [loc, part, lot, reserved, unit, name, spec, warehouse, onHand] · null = ยังไม่เคยโหลด
  rows: storeJson('pda_kd_rows') || [], pub: storeJson('pda_kd_pub') || [], pubX: storeJson('pda_kd_pubx') || [], pubOk: !!storeJson('pda_kd_pub') && !!storeJson('pda_kd_pubx'), snapshotAt: store('pda_kd_snap') || '', loadedAt: 0, loading: false, err: '',
  mode: store('pda_kd_mode') === 'part' ? 'part' : 'lot', filter: store('pda_kd_filter') || 'diff', all: false, only: store('pda_kd_only') === '1',
  count: storeJson('pda_kd_count') || { round: null, marks: {} },
  countItems: storeJson('pda_kd_count_items') || [], countItemsRound: store('pda_kd_count_round') || '', countItemsSig: '', countItemsLoadedAt: 0, countItemsLoading: false,
  lastMod: store('pda_kd_lm') || '', checkedAt: 0, checking: false
};
// ทุก 1 นาที ถามแค่ "ไฟล์ต้นทางแก้ไขล่าสุดเมื่อไร" (HEAD ~0.5 KB) → เปลี่ยนแล้วค่อยโหลดไฟล์จริง
// เช็คเฉพาะตอนเปิดแท็บ Kingdee หรือหน้าสแกน (มี Location) และหน้าจอไม่ได้ซ่อน
var KD_CHECK_MS = 60000;
function kdCheckWanted() {
  return document.visibilityState !== 'hidden' && (isKdView() || S.view === 'mywh' || (S.view === 'scan' && !!S.location));
}
function kdCheck() {
  if (KD.checking || KD.loading) return;
  if (!KD.rows.length || !KD.lastMod || !KD.pubOk) { KD.checkedAt = Date.now(); loadKd(true); return; } // pub ว่าง = เครื่องที่โหลดยอดไว้ก่อนมี Public area
  KD.checking = true;
  fetch(KD_URL + '?h=' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
    KD.checking = false; KD.checkedAt = Date.now();
    var lm = r.ok && r.headers.get('Last-Modified');
    // ใหม่กว่าเดิมเกิน 5 วินาทีจริงๆ ถึงโหลด (เซิร์ฟเวอร์ GitHub แต่ละตัวอาจบอกเวลาต่างกัน 1–2 วินาที)
    var tNew = Date.parse(lm || ''), tOld = Date.parse(KD.lastMod || '');
    if (tNew && (!tOld || tNew - tOld > 5000)) loadKd(true); else renderKdSnap();
  }, function () { KD.checking = false; KD.checkedAt = Date.now(); });
}
setInterval(function () { if (kdCheckWanted() && Date.now() - KD.checkedAt >= KD_CHECK_MS - 1000) kdCheck(); }, 15000);
document.addEventListener('visibilitychange', function () { if (kdCheckWanted() && Date.now() - KD.checkedAt >= KD_CHECK_MS) kdCheck(); });
var KD_ST = {
  todo: ['⚪', 'ยังไม่นับ', 'ระบบมีของ ยังไม่ได้นับในรอบนี้'],
  match: ['🟢', 'ตรง', 'รหัส / Lot / จำนวน ตรงกับ Kingdee'],
  diff: ['🟡', 'ไม่ตรง', 'มีของแต่จำนวนหรือรายการไม่ตรง'],
  missing: ['🔴', 'หาไม่เจอ', 'Kingdee มี แต่นับเสร็จแล้วไม่เจอของ'],
  extra: ['🟣', 'เกิน', 'นับเจอ แต่ Kingdee ไม่มีในช่องนี้']
};
// นับซ้ำ: รอบแรกกด "นับเสร็จ" แล้วไม่ตรง → ให้อีกคนนับซ้ำ · ยังไม่ตรงก็นับซ้ำอีกจนกว่าจะตรง
var KD_STAGE = {
  recount: ['🔁', 'ต้องนับซ้ำ', 'นับรอบแรกแล้วไม่ตรง Kingdee — ให้อีกคนไปนับซ้ำ'],
  fixed: ['🟢', 'ตรงหลังนับซ้ำ', 'นับซ้ำแล้วตรงกับ Kingdee']
};
// แท็บ Kingdee: "Kingdee อย่างเดียว" = ซ่อนข้อมูลที่มาจากผังแอปทั้งหมด (จำไว้ในเครื่อง · ไม่มีผลกับหน้านับสต๊อก / ผัง)
function kdOnly() { return S.view === 'kd' && !!KD.only; }
var KD_HAS = ['📦', 'Kingdee มีของ', 'ยอดจาก Kingdee อย่างเดียว (ซ่อนข้อมูลจากผังแอป)'];
function kdSt(st) { return st === 'has' ? KD_HAS : KD_ST[st]; }
function kdIco(b) { if (b.st === 'has') return KD_HAS[0]; return b.stage === 'recount' ? KD_STAGE.recount[0] : KD_ST[b.st][0]; }
function kdLabel(b) { if (b.st === 'has') return KD_HAS[1]; return b.adopted && b.adopted[0] ? (kdLive() ? '📌 ยึดครั้งที่ ' + b.adopted[0] + ' → ' + KD_ST[b.st][1] : '📌 แอดมินตัดสิน (ยึดครั้งที่ ' + b.adopted[0] + ')') : b.agree ? '✅ นับซ้ำตรงกับครั้งที่ ' + b.agree : b.stage === 'recount' ? 'ต้องนับซ้ำ' + (b.rc ? ' (ครั้งที่ ' + (b.rc + 1) + ')' : '') : b.stage ? KD_STAGE[b.stage][1] : KD_ST[b.st][1]; }
function kdLastBy(b) { return b.marked2 ? b.marked2[b.marked2.length - 1] : b.marked; } // คนนับล่าสุด [at, by]
// ===== คิว "นับเสร็จ" ที่ยังส่งไม่ถึงเซิร์ฟเวอร์ (เซิร์ฟเวอร์ช้า/ยุ่ง) → ปิดในเครื่องก่อน แล้วส่งตามไปเอง (mid กันบันทึกซ้ำ)
var MARKQ_KEY = 'pda_mark_queue';
function markQueue() { return storeJson(MARKQ_KEY) || []; }
function markQueueSet(q) { storeJson(MARKQ_KEY, q.length ? q : null); }
function markOverlay(c) {
  var q = markQueue(); if (!q.length || !c) return c;
  var rs = c.round && c.round.start || '';
  q.forEach(function (m) {
    if (m.rs && rs && m.rs !== rs) return; // คนละรอบนับ
    if (m.pass === 2) { var l = c.marks2[m.loc] || (c.marks2[m.loc] = []); if (!l.some(function (x) { return x[2] === m.mid; })) l.push([m.at, m.by, m.mid]); }
    else if (!c.marks[m.loc]) c.marks[m.loc] = [m.at, m.by];
  });
  return c;
}
function kdMarkDone(loc, pass12, cb) {
  // ปิดในเครื่องทันที (ไม่ต้องรอเซิร์ฟเวอร์) แล้วส่งตามไปเบื้องหลัง · mid กันบันทึกซ้ำ · ส่งไม่ผ่านเพราะเน็ต/เซิร์ฟเวอร์ยุ่ง → ส่งใหม่เอง
  var rs = (KD.count && KD.count.round && KD.count.round.start) || '';
  var m = { loc: loc, pass: pass12 === 2 ? 2 : 1, by: S.user, mid: 'M' + uid(), at: kdNowText(), rs: rs };
  var q = markQueue(); q.push(m); markQueueSet(q);
  setKdCount(KD.count || { round: null }); cb(null, false);
  flushMarks();
}
function kdNowText() { var d = new Date(Date.now() + 7 * 3600000); return d.toISOString().slice(0, 19).replace('T', ' '); }
var flushMarksT = null;
function flushMarksSoon() { clearTimeout(flushMarksT); flushMarksT = setTimeout(flushMarks, 8000); }
function flushMarks() {
  var q = markQueue(); if (!q.length || flushMarks.busy || !apiUrl()) return;
  var m = q[0], crs = (KD.count && KD.count.round && KD.count.round.start) || '';
  if (m.rs && crs && m.rs !== crs) { markQueueSet(q.slice(1)); flushMarks(); return; } // รอบนับเปลี่ยนแล้ว → ทิ้ง
  // ยังมีรายการสแกนของกอง/ช่องนี้ค้างส่ง → ส่งรายการก่อน แล้วค่อยส่ง "นับเสร็จ" (คนอื่นจะได้เห็นยอดพร้อมกับสถานะปิด)
  if ((S.countRecent || []).some(function (r) { return r.status === 'pending' && r.location === m.loc; }) && (flushMarks.wait = (flushMarks.wait || 0) + 1) <= 20) {
    flushCount(); clearTimeout(flushMarksT); flushMarksT = setTimeout(flushMarks, 1500); return;
  }
  flushMarks.wait = 0;
  flushMarks.busy = true;
  api('markBinCounted', m.loc, true, m.by, m.pass, m.mid, 1).then(function (d) {
    flushMarks.busy = false; flushMarks.fail = 0;
    markQueueSet(markQueue().filter(function (x) { return x.mid !== m.mid; }));
    if (d.lite) { if (!markQueue().length) countSync(true); } else { setKdCount(d); kdRefreshViews(); } // lite: ช่องปิดในเครื่องอยู่แล้ว → ส่งครบคิวค่อยซิงก์ครั้งเดียว
    renderSync();
    if (markQueue().length) flushMarks();
  }, function (err) {
    flushMarks.busy = false;
    if (!(err.network || err.busy || /ช้า/.test(err.message))) { markQueueSet(markQueue().filter(function (x) { return x.mid !== m.mid; })); setKdCount(KD.count); kdRefreshViews(); beep(false); setMsg('err', 'ส่ง "นับเสร็จ" ของ ' + esc(m.loc) + ' ไม่สำเร็จ: ' + esc(err.message)); toast('⚠ ส่ง "นับเสร็จ" ของ ' + m.loc + ' ไม่สำเร็จ: ' + err.message, 6000); if (markQueue().length) flushMarks(); return; }
    flushMarks.fail = (flushMarks.fail || 0) + 1; clearTimeout(flushMarksT); flushMarksT = setTimeout(flushMarks, Math.min(15000, 2000 * flushMarks.fail));
  });
}
function setKdCount(d) {
  KD.count = markOverlay({ round: d.round, marks: d.marks || {}, marks2: d.marks2 || {}, adopt: d.adopt || {}, outs: d.outs || [], spot: d.spot || {}, nchk: d.nchk || {}, base: d.base === 'first' || d.base === 'mixed' || d.base === 'kdlive' ? d.base : 'kingdee' }); if (!KD.viewRound) storeJson('pda_kd_count', KD.count); kdCompute.key = null;
}

// ชื่อช่องใน Kingdee บางรายการไม่เติม 0 (A7 / B6 / Y4) แต่ผังใช้ A07 / B06 / Y04 → แปลงให้ตรงผัง (ไม่งั้นยอดช่องนั้นหาย → ใบปรับยอดแนะนำ 盘盈/盘亏 ผิด)
function kdLocNorm(loc, set) {
  if (!loc || set[loc]) return loc;
  var u = loc.toUpperCase(); if (set[u]) return u;
  var m = /^([A-Z]+)-?0*(\d+)$/.exec(u); if (!m) return loc;
  var c = m[1] + (m[2].length < 2 ? '0' + m[2] : m[2]);
  return set[c] ? c : loc;
}
function loadKd(force) {
  if (KD.loading) return;
  KD.loading = true; KD.err = ''; renderKdSnap();
  fetch(KD_URL + (force ? '?t=' + Date.now() : ''), { cache: force ? 'no-store' : 'default' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var lm = r.headers.get('Last-Modified'); if (lm) { KD.lastMod = lm; store('pda_kd_lm', lm); }
    return r.text();
  }).then(function (t) {
    var d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)), set = {};
    // ไฟล์ที่ได้มาเก่ากว่าที่มีอยู่ (แคชของเบราว์เซอร์ / CDN คนละตัว) → ไม่ใช้ ไม่งั้นสีช่องเด้งกลับไปกลับมา
    var sNew = Date.parse(d.snapshotAt || ''), sOld = Date.parse(KD.snapshotAt || '');
    if (sNew && sOld && sNew < sOld && KD.rows.length) { KD.loadedAt = Date.now(); KD.loading = false; renderKdSnap(); return; }
    (window.LOCATIONS || []).forEach(function (c) { set[c] = 1; });
    var rows = [], pubAll = [], whs = {}, other = [], resv = [];
    (d.inventory || []).forEach(function (r) {
      var loc = kdLocNorm(String(r.storage || '').trim(), set), isPub = /^public area$/i.test(loc);
      var q = Number(r.onHandQty != null ? r.onHandQty : r.onHand); if (!q) return;
      if (Number(r.reserved) > 0) resv.push([isPub ? 'Public area' : loc, String(r.partCode || r.materialCode || '').trim(), String(r.lotNumber || '').trim(), Number(r.reserved), String(r.unit || ''),
                 String(r.partName || r.materialName || ''), String(r.specification || ''), String(r.warehouse || ''), q]);
      if (!set[loc] && !isPub) { other.push([loc, String(r.partCode || r.materialCode || '').trim(), String(r.lotNumber || '').trim(), q, String(r.warehouse || ''), String(r.unit || '')]); return; } // นอกผัง (ผู้รับจ้าง / Sealed / ช่องที่ไม่มีในผัง) — ใช้เป็นคำใบ้ในใบปรับยอด
      var row = [isPub ? 'Public area' : loc, String(r.partCode || r.materialCode || '').trim(), String(r.lotNumber || '').trim(), q, String(r.unit || ''),
                 String(r.partName || r.materialName || ''), String(r.specification || ''), String(r.warehouse || '')];
      if (isPub) pubAll.push(row); else { rows.push(row); whs[row[7]] = 1; }
    });
    // Public area เฉพาะคลังที่มีช่องในผัง (ไม่เอา Scrap / Defective / คลังที่ไม่เกี่ยว)
    KD.pub = pubAll.filter(function (r) { return whs[r[7]]; }); storeJson('pda_kd_pub', KD.pub); KD.pubOk = true;
    KD.pubX = pubAll.filter(function (r) { return !whs[r[7]]; }); storeJson('pda_kd_pubx', KD.pubX.length ? KD.pubX : []); // Public ของคลังอื่น (ใช้ใน Dashboard ยอดรวมต่อพาร์ท)
    KD.resv = resv; storeJson('pda_kd_resv', resv);
    KD.other = other; KD.rows = rows; KD.snapshotAt = d.snapshotAt || ''; KD.loadedAt = Date.now(); KD.loading = false; kdCompute.key = null;
    if (KDF.q) kdfRun(KDF.q, false);
    storeJson('pda_kd_rows', rows); store('pda_kd_snap', KD.snapshotAt);
    kdRefreshViews(); if (S.view === 'parts') renderPartSetList();
  }).catch(function (err) {
    KD.loading = false; KD.err = 'ดึงยอด Kingdee ไม่ได้: ' + err.message;
    kdRefreshViews();
  });
}
// ===== ซิงก์นับสต๊อกแบบคำขอเดียว (getCountSync): ถามแค่ "เวอร์ชันเปลี่ยนไหม" → เปลี่ยนค่อยรับข้อมูล · เซิร์ฟเวอร์รุ่นเก่า → ใช้วิธีเดิม
function loadCount() { if (KD.noSync) loadCountOld(); else countSync(true); }
function loadCountScans(force) { if (KD.noSync) loadCountScansOld(force); else countSync(true); }
function applyCountState(d) {
  var oldRound = (KD.count.round && KD.count.round.start) || '';
  var changed = JSON.stringify([d.round, d.marks, d.marks2 || {}, d.adopt || {}, d.nchk || {}]) !== JSON.stringify([KD.count.round, KD.count.marks, KD.count.marks2 || {}, KD.count.adopt || {}, KD.count.nchk || {}]);
  setKdCount(d);
  return { changed: changed, roundChanged: oldRound !== ((d.round && d.round.start) || '') };
}
// ===== ลบยอดแล้วหายทันที =====
// เซิร์ฟเวอร์อาจส่งข้อมูลชุดก่อนลบกลับมาอีกสักพัก (แคชกันชีตโหลดหนักตอนคนนับพร้อมกัน ≤ 45 วิ + รอบซิงก์)
// → จำ scan_id ที่ลบไว้ 3 นาที แล้วกรองออกจาก KD.countItems ทุกครั้งที่รับข้อมูล (KD.countItemsRaw = ของจริงจากเซิร์ฟเวอร์)
KD.delIds = {};
function countDelFilter(list) {
  var now = Date.now(), ids = Object.keys(KD.delIds), has = {};
  if (!ids.length) return list;
  list.forEach(function (r) { var id = String(r[8] || ''); if (KD.delIds[id]) has[id] = 1; });
  ids.forEach(function (id) { if (now - KD.delIds[id] > 180000 || !has[id]) delete KD.delIds[id]; }); // หมดเวลา / เซิร์ฟเวอร์ตามทันแล้ว
  return Object.keys(KD.delIds).length ? list.filter(function (r) { return !KD.delIds[String(r[8] || '')]; }) : list;
}
function countItemsSet(list) { KD.countItemsRaw = list; KD.countItems = countDelFilter(list); }
function countMarkDeleted(ids) {
  var now = Date.now(); (ids || []).forEach(function (id) { if (id) KD.delIds[String(id)] = now; });
  var hit = 0; S.countRecent.forEach(function (r) { if (r.status === 'saved' && KD.delIds[r.scan_id]) { r.status = 'deleted'; hit++; } }); if (hit) saveCountRecent(); // สำเนาในเครื่องของรายการที่ลบ
  var raw = KD.countItemsRaw || KD.countItems || [];
  KD.countItems = raw.filter(function (r) { return !KD.delIds[String(r[8] || '')]; }); // ยังไม่ล้าง delIds จนกว่าเซิร์ฟเวอร์ตามทัน
  kdCompute.key = null;
  try { kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านับ */ }
}
function applyCountScans(d, ver) {
  if (d.same && d.sig === KD.countItemsSig && (d.roundStart || '') === KD.countItemsRound) { KD.countItemsLoadedAt = Date.now(); if (ver) KD.itemsVer = ver; return false; }
  if (d.same) return false;
  if (d.delta) { // ได้มาเฉพาะแถวที่เปลี่ยน → ประกอบเข้ากับข้อมูลเดิมในเครื่อง
    if (d.base !== KD.itemsVer || (d.roundStart || '') !== KD.countItemsRound) return null;
    var idx = {}, list = (KD.countItemsRaw || KD.countItems).slice(), rm = {};
    (d.rm || []).forEach(function (id) { rm[id] = 1; });
    list = list.filter(function (r) { return !rm[String(r[8] || '')]; });
    list.forEach(function (r, i) { idx[String(r[8] || '')] = i; });
    (d.up || []).forEach(function (r) { var id = String(r[8] || ''), i = idx[id]; if (i === undefined) { idx[id] = list.length; list.push(r); } else list[i] = r; });
    if (typeof d.n === 'number' && list.length !== d.n) return null; // จำนวนไม่ตรง → ข้อมูลในเครื่องเพี้ยน ขอเต็มใหม่
    countItemsSet(list); KD.countItemsSig = d.sig || ''; KD.countItemsLoadedAt = Date.now(); KD.itemsVer = ver || '';
    storeJson('pda_kd_count_items', KD.countItemsRaw);
    kdCompute.key = null;
    return true;
  }
  if (ver) KD.itemsVer = ver;
  var sameSig = d.sig && d.sig === KD.countItemsSig && (d.roundStart || '') === KD.countItemsRound && KD.countItemsLoadedAt && !loadCountScans.forceRender;
  KD.countItemsLoadedAt = Date.now();
  if (sameSig) return false;
  countItemsSet(d.items || []); KD.countItemsRound = d.roundStart || ''; KD.countItemsSig = d.sig || '';
  if (!KD.viewRound) { storeJson('pda_kd_count_items', KD.countItemsRaw); store('pda_kd_count_round', KD.countItemsRound); }
  kdCompute.key = null;
  return true;
}
// สถานะรอบนับจากเซิร์ฟเวอร์: เต็ม หรือเฉพาะช่องที่เปลี่ยนจากชุดก่อน (KD.stRaw = ชุดล่าสุดที่ยังไม่ปนคิว "นับเสร็จ" ในเครื่อง) · null = ประกอบไม่ได้ ต้องขอเต็ม
function countStateMerge(s) {
  var raw = KD.stRaw, big = ['marks', 'marks2', 'adopt', 'nchk'], out = Object.assign({}, s);
  if (s.delta) {
    if (!raw || raw.sid !== s.base) { KD.stRaw = null; return null; }
    big.forEach(function (k) { var m = Object.assign({}, raw[k]), d = s[k] || {}; (d.rm || []).forEach(function (l) { delete m[l]; }); out[k] = Object.assign(m, d.up || {}); });
  }
  KD.stRaw = s.sid ? { sid: s.sid, marks: out.marks || {}, marks2: out.marks2 || {}, adopt: out.adopt || {}, nchk: out.nchk || {} } : null;
  var m2 = {}; Object.keys(out.marks2 || {}).forEach(function (l) { m2[l] = out.marks2[l].slice(); });
  out.marks = Object.assign({}, out.marks); out.marks2 = m2; out.adopt = Object.assign({}, out.adopt); // คิวในเครื่องแก้สำเนา ไม่แก้ชุดต้นฉบับ
  return out;
}
function countSync(force) {
  if (!apiUrl() || KD.viewRound) return; // กำลังดูรอบเก่า → หยุดซิงก์รอบปัจจุบันไว้ก่อน
  if (countSync.busy) { if (force) countSync.again = true; return; }
  countSync.busy = true;
  var t0 = Date.now(), verify = force || Date.now() - (countSync.verifyAt || 0) > 60000; // ทุก 1 นาทีตรวจซ้ำ (เผื่อมีคนแก้ชีตตรง ๆ)
  if (verify) countSync.verifyAt = Date.now();
  var known = KD.countItemsLoadedAt && !loadCountScans.forceRender ? KD.countItemsSig : '';
  var base = known && KD.itemsVer ? KD.itemsVer : '';
  api('getCountSync', verify ? '' : (KD.syncVer || ''), known, base, (KD.stRaw && KD.stRaw.sid) || '').then(function (d) {
    countSync.busy = false; countSync.lastMs = Date.now() - t0; countSync.fail = 0; S.online = true;
    if (d.same) { KD.countItemsLoadedAt = Date.now(); }
    else {
      KD.syncVer = d.ver || '';
      var ms = d.state ? countStateMerge(d.state) : null;
      if (d.state && !ms) countSync.again = true;
      var st = ms ? applyCountState(ms) : { changed: false };
      var sc = d.scans ? applyCountScans(d.scans, d.ver) : false;
      if (sc === null) { countSync.again = true; KD.itemsVer = ''; KD.countItemsSig = ''; } // ประกอบแถวที่เปลี่ยนไม่ลงตัว → ขอข้อมูลเต็มใหม่
      if (st.changed || sc) kdRefreshViews();
    }
    renderSync(); stkStaleTick();
    if (countSync.again) { countSync.again = false; countSync(true); }
  }, function (err) {
    countSync.busy = false; countSync.lastMs = Date.now() - t0; countSync.fail = (countSync.fail || 0) + 1;
    if (/ไม่รู้จักคำสั่ง/.test(err.message || '')) { KD.noSync = true; loadCountOld(); loadCountScansOld(true); return; } // Apps Script ยังไม่ได้ deploy รุ่นใหม่
    if (err.network) S.online = false;
    if (countSync.again) { countSync.again = false; setTimeout(function () { countSync(true); }, 2000); }
  });
}
// ความถี่ซิงก์: หน้าผัง 5 วิ · หน้าสแกน 15 วิ · เซิร์ฟเวอร์ช้า/ผิดพลาด → ห่างขึ้นเรื่อย ๆ (สูงสุด 30 วิ) เพื่อไม่ให้รุมเซิร์ฟเวอร์
function stkSyncInterval() {
  // คนนับพร้อมกันเยอะ: ถามเซิร์ฟเวอร์ห่างขึ้น + สุ่มเหลื่อมเวลา ไม่ให้ทุกเครื่องยิงพร้อมกัน · เซิร์ฟเวอร์ช้า → ถอยห่างอัตโนมัติ
  var base = S.view === 'stock' ? 8000 : 20000, ms = countSync.lastMs || 0;
  if (countSync.fail) base = Math.min(60000, base * Math.pow(2, countSync.fail));
  else if (ms > 8000) base = Math.min(60000, base * 3);
  else if (ms > 3000) base = Math.min(60000, base * 2);
  if (!stkSyncInterval.j || Date.now() - stkSyncInterval.jt > 60000) { stkSyncInterval.j = Math.random() * 0.3; stkSyncInterval.jt = Date.now(); }
  return Math.round(base * (1 + stkSyncInterval.j));
}
function loadCountOld() {
  if (!apiUrl() || loadCount.busy) return;
  loadCount.busy = true;
  api('getCountState').then(function (d) {
    loadCount.busy = false;
    var oldRound = (KD.count.round && KD.count.round.start) || '';
    var newRound = (d.round && d.round.start) || '';
    var changed = JSON.stringify([d.round, d.marks, d.marks2 || {}]) !== JSON.stringify([KD.count.round, KD.count.marks, KD.count.marks2 || {}]);
    setKdCount(d);
    if (oldRound !== newRound || !KD.countItemsLoadedAt) loadCountScans(true);
    if (changed) kdRefreshViews();
  }, function () { loadCount.busy = false; });
}
function loadCountScansOld(force) {
  if (!apiUrl() || (KD.countItemsLoading && !force)) return;
  var roundStart = (KD.count && KD.count.round && KD.count.round.start) || '';
  KD.countItemsLoading = true;
  var known = KD.countItemsLoadedAt && KD.countItemsRound === roundStart && !loadCountScans.forceRender ? KD.countItemsSig : '';
  api('getCountScans', roundStart, known).then(function (d) {
    KD.countItemsLoading = false;
    if (d && d.same && known && d.sig === known) { KD.countItemsLoadedAt = Date.now(); renderSync(); return; } // เหมือนเดิม (เซิร์ฟเวอร์ไม่ส่งรายการมา)
    var sameSig = d && d.sig && d.sig === KD.countItemsSig && (d.roundStart || '') === KD.countItemsRound && KD.countItemsLoadedAt && !loadCountScans.forceRender;
    if (sameSig) { KD.countItemsLoadedAt = Date.now(); return; } // ไม่มีอะไรเปลี่ยน ไม่ต้องวาดผังซ้ำ
    countItemsSet((d && d.items) || []);
    KD.countItemsRound = (d && d.roundStart) || '';
    KD.countItemsSig = (d && d.sig) || '';
    KD.countItemsLoadedAt = Date.now(); renderSync();
    storeJson('pda_kd_count_items', KD.countItemsRaw);
    store('pda_kd_count_round', KD.countItemsRound);
    kdCompute.key = null;
    kdRefreshViews();
  }, function () { KD.countItemsLoading = false; });
}
// ===== 🎯 สุ่มเช็คสต๊อก: แอดมินสุ่มช่องที่นับจบแล้ว → อีกคนนับซ้ำแบบ blind → เทียบกับยอดเดิม (ผ่าน / ไม่ผ่าน) =====
function spotMap() { return (KD.count && KD.count.spot) || {}; }
var SPOT_IDX = null;   // รายการนับแยกตามช่อง — แคชแค่ภายในรอบการวาดเดียว (ล้างทิ้งใน tick ถัดไป จึงไม่ค้างของเก่า)
function spotPassData(loc) {
  var ck = typeof kdCompute !== 'undefined' && kdCompute.key;   // ข้อมูลนับเปลี่ยน → kdCompute.key ถูกล้าง → สร้างใหม่
  if (!SPOT_IDX || !ck || SPOT_IDX.k !== ck) { var m = {}; stockAllRawItems().forEach(function (it) { (m[it.loc] || (m[it.loc] = [])).push(it); }); SPOT_IDX = { k: ck, m: m }; setTimeout(function () { SPOT_IDX = null; }, 0); }
  var lot = KD.mode === 'lot', P = {};
  (SPOT_IDX.m[loc] || []).forEach(function (it) {
    if (isTestUser(it.by)) return;
    var p = P[it.pass] || (P[it.pass] = { tot: {}, t0: '', t1: '', n: 0, by: {} }), q = kdNum(it.qty), k = lot ? it.part + '|' + it.lot : it.part;
    if (q != null) p.tot[k] = (p.tot[k] || 0) + q; else if (!(k in p.tot)) p.tot[k] = 0;
    var t = String(it.at || '').slice(0, 16); if (t) { if (!p.t0 || t < p.t0) p.t0 = t; if (t > p.t1) p.t1 = t; }
    p.n++; if (it.by) p.by[it.by] = 1;
  });
  return P;
}
function spotPassBy(loc, pass) {
  var c = KD.count || {}, m = pass === 1 ? (c.marks || {})[loc] : ((c.marks2 || {})[loc] || [])[pass - 2];
  return m ? String(m[1] || '') : '';
}
// สถานะสุ่มเช็คของช่อง → null (ไม่ได้ถูกสุ่ม) | { st: wait / pass / fail / adopt, base, at, by, origBy, auditBy, diffs }
function spotState(loc) {
  var s = spotMap()[loc]; if (!s) return null;
  var c = KD.count || {}, o = { base: Number(s[0]) || 1, at: s[1], by: s[2], st: 'wait', diffs: [] };
  o.origBy = spotPassBy(loc, o.base);
  var closed = (c.marks || {})[loc] ? kdCurrentPass(loc) - 1 : 0, ad = (c.adopt || {})[loc];
  if (closed <= o.base) { if (ad && ad[0]) o.st = 'adopt'; return o; }
  o.auditBy = spotPassBy(loc, o.base + 1);
  var P = spotPassData(loc), a = P[o.base] || { tot: {} }, b = P[o.base + 1] || { tot: {} }, base = {};
  Object.keys(a.tot).forEach(function (k) { base[k] = a.tot[k]; });
  stockOuts().forEach(function (x) {   // ตัดออกหลังนับครั้งเดิม แต่ก่อนผู้ตรวจนับ → หักจากยอดเดิมก่อนเทียบ
    if (x.loc !== loc) return; var t = String(x.at).slice(0, 16), k = KD.mode === 'lot' ? x.part + '|' + x.lot : x.part;
    if (a.t1 && t >= a.t1 && (!b.t0 || t < b.t0) && k in base) base[k] = Math.round((base[k] - x.q) * 1e6) / 1e6;
  });
  Object.keys(base).concat(Object.keys(b.tot)).forEach(function (k) {
    if (o.diffs.some(function (d) { return d.k === k; })) return;
    var x = base[k] || 0, y = b.tot[k] || 0; if (!kdQtyEq(x, y) && (x || y)) o.diffs.push({ k: k, a: x, b: y });
  });
  o.st = o.diffs.length ? 'fail' : 'pass';
  return o;
}
var SPOT_ST = { wait: ['🎯', 'รอตรวจ'], pass: ['✅', 'ผ่าน'], fail: ['❌', 'ไม่ผ่าน'], adopt: ['📌', 'แอดมินยึดยอด'] };
function spotAll() {
  var m = spotMap();
  return Object.keys(m).sort().map(function (loc) { var o = spotState(loc); o.loc = loc; return o; });
}
function kdCurrentPass(loc) {
  var cnt = KD.count || {}, marks = cnt.marks || {}, marks2 = cnt.marks2 || {};
  if (!loc || !marks[loc]) return 1;
  var m2 = marks2[loc];
  return 2 + (Array.isArray(m2) ? m2.length : 0);
}
// ยอดรวมต่อครั้ง (รหัส[|Lot] → จำนวน) ของ Location นี้ — ไว้เทียบว่าครั้งล่าสุดตรงกับครั้งก่อนหน้าไหม
// สร้างดัชนีทุกช่องครั้งเดียว แล้วใช้ซ้ำภายในรอบการวาดเดียวกัน (ล้างทิ้งใน tick ถัดไป) — เดิมไล่รายการทั้งหมดใหม่ทุกช่อง ทำให้ช้ามากตอนมีหลายพันรายการ
var PT_IDX = null;
function kdPassTotals(loc) {
  if (!PT_IDX || PT_IDX.mode !== KD.mode) {
    var lotMode = KD.mode === 'lot', m = {};
    stockAllRawItems().forEach(function (it) {
      if (isTestUser(it.by)) return;
      var q = kdNum(it.qty); if (q == null) return;
      var PP = m[it.loc] || (m[it.loc] = {}), a = PP[it.pass] || (PP[it.pass] = {}), k = lotMode ? it.part + '|' + it.lot : it.part;
      a[k] = (a[k] || 0) + q;
    });
    PT_IDX = { mode: KD.mode, m: m }; setTimeout(function () { PT_IDX = null; }, 0);
  }
  return PT_IDX.m[loc] || {};
}
function kdSamePass(x, y) {
  x = x || {}; y = y || {};
  return Object.keys(x).concat(Object.keys(y)).every(function (k) { return kdQtyEq(x[k] || 0, y[k] || 0) || (!x[k] && !y[k]); });
}
// Location นี้ "ตรงแล้ว จบงาน" ไหม: นับซ้ำแล้วตรงกับครั้งก่อนหน้า / ตรง Kingdee / แอดมินยึดยอด → { text } · ไม่ใช่ → null
function kdLocDone(loc) {
  if (!loc) return null;
  var cnt = KD.count || {}, ad = (cnt.adopt || {})[loc];
  if (!(cnt.marks || {})[loc]) return null;                 // ยังไม่ปิดครั้งที่ 1
  var spt = spotState(loc); if (spt && spt.st === 'wait') return null;   // 🎯 ถูกสุ่มเช็ค → ต้องมีอีกคนนับซ้ำก่อน
  if (ad && ad[0]) return { text: 'แอดมินยึดยอดครั้งที่ ' + ad[0] + (ad[2] ? ' (โดย ' + ad[2] + ')' : '') };
  var rd = kdCurrentPass(loc) - 1;                          // จำนวนครั้งที่ปิดแล้ว
  if (isVirtLoc(loc)) {
    if (rd < 2) return null;
    var PP = kdPassTotals(loc), pq;
    if (!PP[rd]) return null;
    for (pq = 1; pq < rd; pq++) if (PP[pq] && kdSamePass(PP[pq], PP[rd])) return { text: 'ครั้งที่ ' + rd + ' ตรงกับครั้งที่ ' + pq };
    return null;
  }
  var b = kdCompute().bins[loc];
  if (b && b.st === 'match' && b.marked) return { text: rd >= 2 ? 'นับซ้ำแล้วตรงกัน' : 'ตรงกับ Kingdee' };
  return null;
}
// กติกา: ครั้งที่ 2 ขึ้นไป ต้องเป็นคนละคนกับคนที่นับครั้งก่อนหน้า (ห้ามนับ / ห้ามกดนับเสร็จ)
function kdSameCounter(loc) {
  if (!loc || !S.user || kdCurrentPass(loc) < 2) return null;
  var x = kdCompute(), b = x.bins[loc], lb = b && kdLastBy(b);
  if (!b && isVirtLoc(loc)) { var c = KD.count || {}, m2 = (c.marks2 || {})[loc]; lb = Array.isArray(m2) && m2.length ? m2[m2.length - 1] : (c.marks || {})[loc]; } // งาน Public: ไม่มีช่องในผัง ใช้ทะเบียนกดเสร็จตรง ๆ
  return lb && String(lb[1]).trim().toLowerCase() === String(S.user).trim().toLowerCase() ? lb : null;
}
function kdSameMsg(loc) {
  var pass = kdCurrentPass(loc);
  return '⛔ ' + esc(loc) + ' ครั้งที่ ' + (pass - 1) + ' คุณ (' + esc(S.user) + ') เป็นคนนับ — ครั้งที่ ' + pass + ' ต้องเป็น<b>คนละคน</b> ให้คนอื่นมานับ';
}
function kdPassText(pass) {
  pass = Math.max(1, Number(pass) || 1);
  return pass === 1 ? 'ครั้งที่ 1 (รอบแรก)' : 'ครั้งที่ ' + pass + ' (นับซ้ำรอบ ' + (pass - 1) + ')';
}
// สูตรกล่องที่พิมพ์เองจากหมายเหตุ "นับ 14×1000+964" (ตรงกับ countFormula_ ฝั่งเซิร์ฟเวอร์)
function kdNoteFormula(note) {
  var re = /นับ\s*([0-9.]+(?:\s*[×x*+]\s*[0-9.]+)+)/g, m, last = '';
  while ((m = re.exec(String(note || '')))) last = m[1].replace(/\s+/g, '');
  return last;
}
// Pkg ของรายการนับ: เก็บไว้ในรายการ (รอส่ง) หรือแยกจาก QR (รายการจากเซิร์ฟเวอร์ไม่มีช่อง Pkg แยก)
function itPkg(it) { if (it.pkg) return it.pkg; var q = it.qr || ''; return q ? (parseQr(q).pkg_ref || '') : ''; }
// Pkg ที่นับได้ ต่อ ช่อง + คีย์ (รหัส หรือ รหัส|Lot ตามโหมดเทียบ) → 'PK1, PK2'
function stockPkgMap() {
  var lot = KD.mode === 'lot', m = {};
  stockAllRawItems().forEach(function (it) { var pk = itPkg(it); if (!pk) return; var k = it.loc + '||' + (lot ? it.part + '|' + it.lot : it.part); (m[k] || (m[k] = {}))[pk] = 1; });
  return function (loc, key) { return Object.keys(m[loc + '||' + key] || {}).sort().join(', '); };
}
// Pkg ที่นับได้ ต่อ ช่อง + รหัส (เลือกเฉพาะ Lot ที่ให้มา) — ใช้กับสรุปกอง/พาเลท
function stockPkgByPart() {
  var m = {};
  stockAllRawItems().forEach(function (it) { var pk = itPkg(it); if (!pk) return; var k = it.loc + '||' + it.part; ((m[k] || (m[k] = {}))[it.lot || ''] || (m[k][it.lot || ''] = {}))[pk] = 1; });
  return function (loc, part, lots) { var e = m[loc + '||' + part] || {}, o = {}; Object.keys(e).forEach(function (l) { if (!lots || (Object.keys(lots).length ? lots[l] : !l)) Object.keys(e[l]).forEach(function (pk) { o[pk] = 1; }); }); return Object.keys(o).sort().join(', '); };
}
function stockAllRawItems() {
  var roundStart = (KD.count && KD.count.round && KD.count.round.start) || '';
  var seenId = {}, seenKey = {}, all = [];
  var base = KD.countItemsRound === roundStart ? KD.countItems : [];
  base.forEach(function (r) {
    if (r[8]) seenId[r[8]] = 1;
    var p = Math.max(1, Number(r[10]) || 1);
    seenKey[r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3] + '|' + p] = 1;
    all.push({ loc: r[0], part: String(r[1] || ''), lot: String(r[2] || ''), at: r[3], qty: r[4], unit: kdUnitOf(r[1]) || r[5], unitLbl: r[5], by: String(r[6] || ''), ed: String(r[7] || ''), qr: String(r[9] || ''), pass: p, id: String(r[8] || ''), nph: r[11] == null ? null : Number(r[11]) || 0, f: String(r[12] || ''), nt: String(r[13] || ''), gps: String(r[14] || '') });
  });
  S.countRecent.forEach(function (r) {
    if (!r.location || (r.status !== 'pending' && r.status !== 'saved')) return;
    if ((r.round_start || '') !== roundStart) return;
    if (r.status === 'saved' && seenId[r.scan_id]) return;
    var part = String(r.part_code || r.qr_raw || ''), lot = String(r.lot_no || ''), at = bkkMin(r.scanned_at);
    var p = Math.max(1, Number(r.count_pass) || 1);
    if (r.status === 'saved' && seenKey[r.location + '|' + part + '|' + lot + '|' + at + '|' + p]) return;
    if (r.status === 'saved' && !KD.countItemsLoadedAt) return;
    // บันทึกแล้วแต่ไม่อยู่ในข้อมูลเซิร์ฟเวอร์ที่โหลดหลังบันทึกเกิน 3 นาที (พ้นช่วงแคช) → ถูกลบ/ย้ายรอบไปแล้ว ไม่ต้องแสดงสำเนาในเครื่อง
    if (r.status === 'saved' && (KD.delIds[r.scan_id] || KD.countItemsLoadedAt - (r.savedAt || Date.parse(r.scanned_at) || 0) > 180000)) return;
    all.push({ loc: r.location, part: part, lot: lot, at: at, qty: r.qty, unit: kdUnitOf(part) || r.unit, unitLbl: r.unit, by: String(r.scanned_by || ''), qr: String(r.qr_raw || ''), pkg: String(r.pkg_ref || ''), pending: r.status === 'pending', pass: p, id: String(r.scan_id || ''), nph: (r.photos || []).length, gps: String(r.gps || ''), f: kdNoteFormula(r.note), nt: String(r.note || '').replace(/นับ\s*[0-9.]+(?:\s*[×x*+]\s*[0-9.]+)+/g, '').split('·').map(function (x) { return x.trim(); }).filter(String).join(' · ') });
  });
  return all.filter(function (it) { return !locLocked(it.loc); }); // ช่องที่ล็อก (ไม่มีจริงแล้ว) → ซ่อนยอดเดิมที่ค้างอยู่ (ไม่ลบข้อมูลบนเซิร์ฟเวอร์)
}
function stockAllItems() {
  var all = stockAllRawItems(), maxPass = {};
  all.forEach(function (it) { if (!maxPass[it.loc] || it.pass > maxPass[it.loc]) maxPass[it.loc] = it.pass; });
  // ต่อช่อง: ใช้ยอดของการนับครั้งล่าสุดที่มีการสแกนในช่องนั้น (รอบแรก = 1, นับซ้ำ = 2, 3, ...)
  var ad = (KD.count && KD.count.adopt) || {};
  return all.filter(function (it) { var a = ad[it.loc]; return it.pass === (a && a[0] ? a[0] : (maxPass[it.loc] || 1)); }); // แอดมินยึดครั้งไหน ใช้ครั้งนั้น
}
// ===== ตัดยอดออกหลังนับ (ขาย / เบิก / โอน ของที่นับแล้ว) — เก็บแยกที่ชีต CountOut · ไม่แก้ยอดที่นับ =====
// หักเฉพาะรายการที่ตัดออก "หลัง" การสแกนครั้งล่าสุดของช่องนั้น (ถ้ามีการนับซ้ำหลังตัดออก ยอดนับใหม่สะท้อนของที่เหลือจริงแล้ว → ไม่หักซ้ำ)
function stockOuts() {
  return ((KD.count && KD.count.outs) || []).map(function (o) { return { id: o[0], loc: o[1], part: o[2], lot: o[3], q: Number(o[4]) || 0, unit: o[5], at: o[6], by: o[7], note: o[8], qr: o[9] }; });
}
function stockOutsActive(items) {
  var outs = stockOuts(); if (!outs.length) return [];
  var last = {};
  (items || stockAllItems()).forEach(function (it) { var t = String(it.at || '').slice(0, 16); if (!last[it.loc] || t > last[it.loc]) last[it.loc] = t; });
  return outs.filter(function (o) { o.active = !!last[o.loc] && String(o.at).slice(0, 16) >= last[o.loc]; return o.active; });
}
// ยอดที่ตัดออกหลังนับของช่อง/กอง → { 'รหัส|Lot': จำนวน }
function stockOutsAt(loc) {
  var m = {}; stockOutsActive().forEach(function (o) { if (o.loc === loc) { var k = o.part + '|' + (o.lot || ''); m[k] = Math.round(((m[k] || 0) + o.q) * 1e6) / 1e6; } });
  return m;
}
// ช่องจำนวนของแต่ละแถวที่นับ (หน้ากอง / งาน Public): แถวเดียวต่อรหัส+Lot → แสดงยอดเหลือเลย · หลายแถว → สรุปไว้ใต้แถวสุดท้าย
function outQtyCells(items, outs) {
  var tot = {}, last = {}, n = {};
  items.forEach(function (it, i) { var k = it.part + '|' + (it.lot || ''); tot[k] = Math.round(((tot[k] || 0) + (kdNum(it.qty) || 0)) * 1e6) / 1e6; last[k] = i; n[k] = (n[k] || 0) + 1; });
  return items.map(function (it, i) {
    var k = it.part + '|' + (it.lot || ''), o = outs[k], u = ' <span class="small muted">' + esc(it.unit || '') + '</span>';
    var q = (it.qty === '' ? '—' : kdFmt(kdNum(it.qty))) + u;
    if (!o || last[k] !== i) return q;
    var rest = kdFmt(Math.round((tot[k] - o) * 1e6) / 1e6), tag = '<br><span class="co-tag">📤 ตัดออกหลังนับ −' + kdFmt(o) + ' <span class="small muted">(นับได้ ' + kdFmt(tot[k]) + ')</span></span>';
    return n[k] === 1 ? '<b>' + rest + '</b>' + u + tag : q + tag + '<br><span class="small">เหลือ <b>' + rest + '</b></span>';
  });
}
function stockOutsSig() { var o = (KD.count && KD.count.outs) || []; return o.length + ':' + (o.length ? o[o.length - 1][0] : ''); }
// ===== โหมด blind (นับสต๊อก): คนนับเห็นเฉพาะยอดที่ตัวเองสแกนในครั้งปัจจุบันของแต่ละช่อง — ไม่เห็นยอดของคนอื่น / ครั้งก่อน · แอดมินเห็นทั้งหมด =====
function stkBlind() { return !adminOn() && !KD.viewRound && !stkBlindOff(); }
// แอดมินปลดโหมด blind ให้ทุกคนในรอบนี้ (เก็บที่เซิร์ฟเวอร์ใน round.blindOff · ทุกเครื่องได้ตามรอบซิงก์)
function stkBlindOff() { var r = KD.count && KD.count.round; return !!(r && r.blindOff); }
// แอดมินปิดการบังคับถ่ายรูปตอนนับสต๊อก (เก็บที่เซิร์ฟเวอร์ใน round.photoOff · ทุกเครื่องได้ตามรอบซิงก์)
function stkPhotoOff() { var r = KD.count && KD.count.round; return !!(r && r.photoOff); }
function stkPhotoToggle(off) {
  if (!S.user) { openUserModal(); return; }
  confirmModal(off ? '📷 ปิดการบังคับถ่ายรูป?' : '📷 กลับมาบังคับถ่ายรูป?',
    off ? 'ทุกคนบันทึกยอดนับ / ปิดช่องว่างได้โดยไม่ต้องถ่ายรูป (ยังถ่ายแนบได้ตามปกติ) · มีผลกับทุกเครื่องภายในไม่กี่วินาที' : 'ทุกรายการนับและช่องว่างต้องถ่ายรูปแนบอย่างน้อย 1 รูปก่อนบันทึกอีกครั้ง',
    off ? 'ปิดการบังคับ' : 'บังคับถ่ายรูป', function () {
      api('setRoundPhoto', off, S.user, ADMIN_PIN).then(function (d) {
        setKdCount(d); kdRefreshViews(); render(); toast(off ? '📷 ปิดการบังคับถ่ายรูปแล้ว' : '📷 กลับมาบังคับถ่ายรูปแล้ว');
      }, function (err) { toast(err.message, 3500); });
    });
}
function stkBlindToggle(off) {
  if (!S.user) { openUserModal(); return; }
  confirmModal(off ? '👁 ปลดโหมด Blind ให้ทุกคน?' : '🙈 กลับมาใช้โหมด Blind?',
    off ? 'ทุกคนจะเห็นยอดที่คนอื่นนับ · Dashboard · รายงาน ของรอบนี้ (มีผลกับทุกเครื่องภายในไม่กี่วินาที)' : 'คนนับจะเห็นเฉพาะยอดที่ตัวเองนับอีกครั้ง · Dashboard / รายงาน / ยอดของคนอื่น เห็นได้เฉพาะแอดมิน',
    off ? 'ปลด Blind' : 'ใช้ Blind', function () {
      api('setRoundBlind', off, S.user, ADMIN_PIN).then(function (d) {
        setKdCount(d); kdRefreshViews(); render(); toast(off ? '👁 ปลดโหมด Blind ให้ทุกคนแล้ว' : '🙈 กลับมาใช้โหมด Blind แล้ว');
      }, function (err) { toast(err.message, 3500); });
    });
}
// Blind count: ทุกคนเห็นยอด Kingdee · ไม่เห็นยอดที่คนอื่นนับ (ช่องที่จบงานแล้ว = เปิดยอดให้ทุกคนเห็น · แอดมินเห็นทั้งหมด)
function stkBlindLoc(loc) { return stkBlind() && !kdLocDone(loc); }
var BLIND_LOCK = '<span class="small muted blind-lock">🔒 ซ่อนยอด</span>';
function stkMine(it) { return !!S.user && String(it.by || '').trim().toLowerCase() === String(S.user).trim().toLowerCase(); }
// ===== บันทึกซ้ำในช่องเดียวกัน: รหัส (Spec ตามรหัส) + Lot + Pkg + ยอด เหมือนกันทุกอย่าง ในครั้งนับเดียวกัน =====
// โหมดซ่อนยอด → เทียบเฉพาะรายการของตัวเอง (ไม่เผยยอดของคนอื่น)
function stkSameKey(part, lot, pkg, qty) { return [String(part || '').trim().toUpperCase(), String(lot || '').trim().toUpperCase(), String(pkg || '').trim().toUpperCase(), qty === '' || qty == null ? '' : String(Number(qty))].join('|'); }
function stkSameItems(loc) {
  var p = kdCurrentPass(loc), blind = stkBlindLoc(loc);
  return stockAllRawItems().filter(function (it) { return it.loc === loc && (it.pass || 1) === p && !isTestUser(it.by) && (!blind || stkMine(it)); });
}
function stkSameFor(loc, d) {
  var k = stkSameKey(d.part_code || d.qr_raw, d.lot_no, d.pkg_ref || (d.qr_raw ? parseQr(d.qr_raw).pkg_ref : ''), d.qty);
  return stkSameItems(loc).filter(function (it) { return it.id !== d.scan_id && stkSameKey(it.part, it.lot, itPkg(it), it.qty) === k; });
}
function stkSameGroups(loc) {
  var g = {};
  stkSameItems(loc).forEach(function (it) { var k = stkSameKey(it.part, it.lot, itPkg(it), it.qty); (g[k] || (g[k] = [])).push(it); });
  return Object.keys(g).filter(function (k) { return g[k].length > 1; }).map(function (k) { return g[k]; });
}
function stkSameLine(it) { return esc(it.part) + (it.lot ? ' · Lot ' + esc(it.lot) : '') + (itPkg(it) ? ' · Pkg ' + esc(itPkg(it)) : '') + ' · ' + esc(fmtQty(it.qty, it.unit)); }
function stkSameNoteApply() {
  var el = $('kdLoc'); if (!el || !el.parentNode) return;
  var n = $('kdSameNote'), groups = isStockScan() && S.location ? stkSameGroups(S.location) : [];
  if (groups.length && !n) { n = document.createElement('div'); n.id = 'kdSameNote'; n.className = 'msg warn kd-same-note'; el.parentNode.insertBefore(n, el); }
  if (!n) return;
  n.style.display = groups.length ? '' : 'none';
  if (groups.length) n.innerHTML = '⚠ <b>เช็คหน่อย — ช่องนี้มีการบันทึกซ้ำ</b> (รหัส / Lot / Pkg / ยอด เหมือนกัน)<br>' +
    groups.map(function (g) { return '<span class="small">• ' + stkSameLine(g[0]) + ' — <b>' + g.length + ' ครั้ง</b> (' + esc(g.map(function (it) { return (it.by || '-') + ' ' + String(it.at || '').slice(11, 16); }).join(', ')) + ')</span>'; }).join('<br>') +
    '<br><span class="small muted">ถ้าเป็นกล่องเดียวกันที่สแกนซ้ำ ให้ลบรายการที่เกินออก · ถ้าคนละกล่องจริงไม่ต้องทำอะไร</span>';
}
function stkMineItems(loc) { var p = kdCurrentPass(loc); return stockAllRawItems().filter(function (it) { return it.loc === loc && (it.pass || 1) === p && stkMine(it) && !isTestUser(it.by); }); }
var BLIND_NOTE = '<div class="msg small blind-note">🙈 <b>Blind count</b> — เห็นยอด <b>Kingdee</b> ได้ แต่<b>ไม่เห็นยอดที่คนอื่นนับ</b> · คอลัมน์ "นับได้" = เฉพาะที่<b>คุณ</b>นับ (ช่องที่จบงานแล้วจะเปิดยอดทั้งหมด · แอดมินเห็นทั้งหมด)</div>';
// กอง / งาน Public แบบ blind: รายการของฉันในครั้งปัจจุบัน (รูปแบบเดียวกับ tagCompute / pubCompute)
function stkMineAgg(loc) { var a = stkMineItems(loc); return a.length ? { loc: loc, n: a.length, items: a } : null; }
// ช่องในผังแบบ blind: ยอด Kingdee เหมือนเดิม · "นับได้" = เฉพาะของฉันในครั้งปัจจุบัน
function kdBinMine(loc) {
  var b0 = kdCompute().bins[loc], lot = KD.mode === 'lot', A = {}, K = {};
  (b0 ? b0.keys : []).forEach(function (y) { if (y.k) K[y.key] = y.k; });
  stkMineItems(loc).forEach(function (it) {
    var x = lot ? it.part + '|' + it.lot : it.part;
    var e = A[x] || (A[x] = { part: it.part, lot: lot ? it.lot : '', q: 0, unit: it.unit || '', n: 0, noQty: 0, pending: 0, lots: {} });
    var q = kdNum(it.qty); if (q == null) e.noQty++; else e.q += q;
    e.n++; if (it.pending) e.pending++; e.lots[it.lot] = 1;
    if (it.by) { e.by = it.by; e.bys = [it.by]; }
    if (it.at) { if (!e.at || it.at > e.at) e.at = it.at; if (!e.at0 || it.at < e.at0) e.at0 = it.at; }
  });
  var keys = [], nd = 0;
  Object.keys(K).concat(Object.keys(A)).forEach(function (x) {
    if (keys.some(function (y) { return y.key === x; })) return;
    var ke = K[x] || null, ae = A[x] || null;
    var unitBad = !!(ke && ae && ae.unit && ke.unit && !unitSame(ae.unit, ke.unit));
    var eq = !!(ke && ae && !ae.noQty && !unitBad && kdQtyEq(ke.q, ae.q)); if (!eq) nd++;
    keys.push({ key: x, part: (ke || ae).part, lot: (ke || ae).lot, k: ke, a: ae, eq: eq, unitBad: unitBad });
  });
  keys.sort(function (p, q) { return p.eq - q.eq || (p.part < q.part ? -1 : p.part > q.part ? 1 : p.lot < q.lot ? -1 : 1); });
  return { loc: loc, st: Object.keys(A).length ? (nd ? 'diff' : 'match') : 'todo', keys: keys, nk: Object.keys(K).length, na: Object.keys(A).length, nd: nd, blind: true };
}
// ===== Public area: ป้ายเลขงาน (PUB-<เลขงาน>) สแกน/พิมพ์ → ใช้เป็นช่องเสมือน นับรายการแล้วจับคู่กับยอด Public ของ Kingdee =====
function isPubLoc(c) { return /^PUB-/.test(String(c || '').toUpperCase()); }
// ===== กอง / พาเลท: ป้ายเลข + QR (TAG-<เลข>) แปะที่ของที่ไม่มีช่อง → ใช้เป็นช่องเสมือน (ไม่เทียบยอด Kingdee) =====
function isTagLoc(c) { return /^TAG-/.test(String(c || '').toUpperCase()); }
function isVirtLoc(c) { return isPubLoc(c) || isTagLoc(c); }
// ป้ายกองผูกกับรอบนับ: TAG-<รหัสรอบ YYMMDDHHmm>-<เลข> (ป้ายเก่าแบบ TAG-<เลข> ยังใช้ได้)
function tagRoundBase() { var r = KD.count && KD.count.round; var m = r && String(r.start || '').match(/^\d\d(\d\d)-(\d\d)-(\d\d) (\d\d):(\d\d)/); return m ? m.slice(1).join('') : ''; }
// ป้ายผูกกับรอบนี้ · รอบนี้ยังไม่เคยสร้างป้าย → ใช้ชุดป้ายของรอบก่อน (ยังแปะอยู่) ไปก่อน · สร้างป้ายของรอบนี้แล้ว → ผังแสดง/สแกนได้เฉพาะรอบนี้
function tagRoundKey() { return tagRoundBase(); }
function tagPrevKey() { var rk = tagRoundBase(), t = KD.tagRanges; return (rk && t && t.rk === rk && !(t.ranges || []).length && t.pk) || ''; }
function tagKeyOf(loc) { var m = String(loc || '').match(/^TAG-(\d{10})-/i); return m ? m[1] : ''; }
function tagInRanges(rg, n) { return (rg || []).some(function (r) { return n >= r.from && n <= r.to; }); }
function tagSetRanges(rk, d) { KD.tagRanges = { rk: rk, ranges: (d && d.ranges) || [], pk: (d && d.prev_key) || '', pranges: (d && d.prev_ranges) || [] }; }
function tagRoundText(rk) { var m = String(rk || '').match(/^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/); return m ? m[3] + '/' + m[2] + '/' + String(Number(m[1]) + 43).slice(-2) + ' ' + m[4] + ':' + m[5] : ''; } // แสดงปี พ.ศ. 2 หลัก
function tagNo(loc) { var m = String(loc || '').match(/^TAG-(?:(\d{10})-)?(.+)$/i); return m ? m[2] : String(loc || ''); }
function virtName(loc) { return isPubLoc(loc) ? 'งาน ' + String(loc).replace(/^PUB-/i, '') : isTagLoc(loc) ? 'กอง ' + tagNo(loc) : String(loc || ''); }
function tagCode(text) {
  var t = normalizeScan(text).toUpperCase().replace(/\s+/g, '');
  if (!t) return null;
  var rk = tagRoundKey(), m = t.match(/^TAG-(\d{10})-([A-Z0-9][A-Z0-9_-]{0,12})$/);
  if (m) {
    if (rk && m[1] !== rk && m[1] !== tagPrevKey()) { tagCode.err = 'ป้ายนี้เป็นของรอบนับ ' + tagRoundText(m[1]) + ' — ไม่ใช่รอบปัจจุบัน (' + tagRoundText(rk) + ') ใช้ป้ายของรอบนี้แทน'; return null; }
    return t;
  }
  if (/^TAG-[A-Z0-9][A-Z0-9_-]{0,24}$/.test(t)) return t; // ป้ายแบบเก่า (ไม่มีรหัสรอบ)
  if (/^\d{1,8}$/.test(t) && rk) { // พิมพ์แค่เลข → ใช้รอบปัจจุบัน + เติมศูนย์ตามจำนวนหลักของรอบ
    var pk = tagPrevKey(), tr = KD.tagRanges || {}, nn = Number(t), useP = pk && tagInRanges(tr.pranges, nn) && !tagInRanges(tr.ranges, nn), kk = useP ? pk : rk;
    var dg = (useP ? tr.pranges[0].digits : tr.ranges && tr.ranges[0] && tr.ranges[0].digits) || Number(store('pda_tag_dig_' + rk)) || (tr.pranges && tr.pranges[0] && tr.pranges[0].digits) || 4; while (t.length < dg) t = '0' + t;
    return 'TAG-' + kk + '-' + t;
  }
  return /^[A-Z0-9][A-Z0-9_-]{0,24}$/.test(t) ? 'TAG-' + t : null;
}
function tagCompute() {
  var tags = {};
  stockAllItems().forEach(function (it) {
    if (!isTagLoc(it.loc) || isTestUser(it.by)) return;
    var t = tags[it.loc] || (tags[it.loc] = { loc: it.loc, n: 0, by: {}, items: [] });
    t.n++; t.by[it.by] = 1; t.items.push(it);
  });
  return tags;
}
// แอดมิน: รอบนี้ใช้ป้ายกองของรอบก่อนต่อหรือไม่ (เลือกตอนเริ่มรอบ · เปลี่ยนภายหลังได้ที่นี่ ถ้ารอบนี้ยังไม่ได้พิมพ์ป้ายเอง)
function tagPrevBarHtml() {
  var r = KD.count && KD.count.round, t = KD.tagRanges;
  if (!r || !adminOn() || !t || t.rk !== tagRoundBase() || (t.ranges || []).length) return '';
  var on = r.tagPrev !== false, pk = tagPrevKey();
  return '<div class="small tag-prevbar">🏷️ ป้ายกองรอบก่อน: ' + (on ? (pk ? '<b>ใช้ต่ออยู่</b> (ชุด ' + esc(tagRoundText(pk)) + ')' : 'ใช้ต่อ (ไม่มีชุดก่อนหน้า)') : '<b>ไม่ใช้</b> — เริ่มผังกองว่าง') +
    ' <button type="button" class="btn small" id="tagPrevTgl" data-on="' + (on ? '0' : '1') + '">' + (on ? '🚫 ไม่ใช้ป้ายรอบก่อน' : '↩ กลับมาใช้ป้ายรอบก่อน') + '</button></div>';
}
function tagPrevToggle(on) {
  if (!S.user) { openUserModal(); return; }
  confirmModal(on ? '↩ กลับมาใช้ป้ายกองรอบก่อน?' : '🚫 ไม่ใช้ป้ายกองรอบก่อน?',
    on ? 'ผังกองจะแสดงป้ายชุดรอบก่อน (สถานะ Active · แผนก) อีกครั้ง' : 'ผังกองของรอบนี้จะเริ่มว่าง (ป้าย สถานะ Active และแผนกของรอบก่อนไม่ติดมา) · ยอดที่นับกองของรอบนี้ไปแล้วไม่หาย',
    on ? 'ใช้ป้ายรอบก่อน' : 'ไม่ใช้', function () {
      api('setRoundTagPrev', on, S.user, ADMIN_PIN).then(function (d) {
        setKdCount(d); KD.tagRanges = null; KD.tagActive = null; KD.tagDepts = null;
        renderStockTags(); kdRefreshViews(); toast(on ? 'ใช้ป้ายกองรอบก่อนแล้ว' : 'ไม่ใช้ป้ายกองรอบก่อนแล้ว');
      }, function (err) { toast(err.message, 3500); });
    });
}
// ผังกอง/พาเลท: ช่องสี่เหลี่ยมต่อป้ายเลขที่ออกไว้ในรอบนี้ (+ ป้ายที่นับแล้วแต่ไม่อยู่ในทะเบียน) · สี = ยังไม่นับ / กำลังนับ / นับเสร็จ
// แผนกที่กำหนดให้กอง/พาเลทนี้ (แสดงคู่เลขกอง ให้รู้ว่ากองอยู่ตรงไหน)
function tagDeptOf(loc) { return isTagLoc(loc) ? String(tagDeptMapNow()[loc] || '') : ''; }
function tagDeptTag(loc, plain) { var d = tagDeptOf(loc); return !isTagLoc(loc) ? '' : plain ? (d ? ' · 🏢 ' + d : ' · ไม่ระบุแผนก') : d ? ' <span class="tag-dept">🏢 ' + esc(d) + '</span>' : ' <span class="tag-dept none">ไม่ระบุแผนก</span>'; }
// แผนกใหญ่: ตัดรหัสหน้าชื่อออก (เช่น "66114 หลอม", "NCN546 หลอม" → "หลอม") · เปิด/ปิดด้วยปุ่ม 🗂 (จำต่อเครื่อง)
function deptBig(d) { var m = String(d || '').trim().match(/^[A-Za-z]{0,4}\d{3,}[A-Za-z]{0,2}\s+(.+)$/); return m ? m[1].trim() : String(d || '').trim(); }
function deptBigOn() { return store('pda_tag_dbig') === '1'; }
// กลุ่มแผนกที่แอดมินตั้งเอง (ชีต Heights kind 'dgrp' · ใช้ร่วมทุกเครื่อง) — ไม่ได้ตั้ง = รวมอัตโนมัติตามชื่อ (ตัดรหัสหน้า)
function deptGrp(d) { var m = HT.dgrps || {}; return m[String(d || '').trim().toUpperCase()] || ''; }
function deptKey(d) { return d && deptBigOn() ? (deptGrp(d) || deptBig(d)) : d; }
function deptGrpEdit() {
  if (!adminOn()) { adminAsk(function () { setTimeout(deptGrpEdit, 50); }); return; } // ยังไม่ได้เข้าโหมดแอดมิน → ขอรหัสก่อน แล้วเปิดต่อ
  var dm = tagDeptMapNow(), seen = {}, list = [];
  Object.keys(dm).forEach(function (l) { var d = String(dm[l] || '').trim(); if (d && !seen[d.toUpperCase()]) { seen[d.toUpperCase()] = 1; list.push(d); } });
  Object.keys(HT.dgrps || {}).forEach(function (k) { if (!seen[k]) { seen[k] = 1; list.push(k); } }); // กลุ่มที่ตั้งไว้ของแผนกที่ไม่มีกองแล้ว
  list.sort(function (a, b) { return deptBig(a).localeCompare(deptBig(b)) || a.localeCompare(b); });
  if (!list.length) { toast('ยังไม่มีแผนกให้จัดกลุ่ม — กำหนดแผนกให้กองก่อน', 3000); return; }
  var names = {}; list.forEach(function (d) { var g = deptGrp(d) || deptBig(d); if (g) names[g] = 1; });
  openModal('<h3>🗂 ตั้งกลุ่มแผนกใหญ่</h3>' +
    '<div class="small muted">พิมพ์ชื่อกลุ่มให้แต่ละแผนก (แผนกที่ชื่อกลุ่มเดียวกันจะรวมกัน) · เว้นว่าง = รวมอัตโนมัติตามชื่อ (ตัดรหัสหน้า) · ใช้ร่วมทุกเครื่อง</div>' +
    '<div class="dgrp-bulk"><input id="dgBulk" class="field" list="dgNames" placeholder="ชื่อกลุ่ม" autocomplete="off"><button type="button" class="btn small" id="dgBulkGo">ใส่ให้แผนกที่ติ๊ก</button></div>' +
    '<datalist id="dgNames">' + Object.keys(names).sort().map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist>' +
    '<div class="dgrp-list">' + list.map(function (d, i) {
      return '<label class="dgrp-row"><input type="checkbox" data-dgck="' + i + '"><span class="dgrp-n">' + esc(d) + '</span>' +
        '<input class="field dgrp-in" data-dgi="' + i + '" list="dgNames" value="' + esc(deptGrp(d)) + '" placeholder="' + esc(deptBig(d)) + '" autocomplete="off"></label>';
    }).join('') + '</div>' +
    '<div class="actions"><button class="btn" id="dgCancel">ยกเลิก</button><button class="btn primary" id="dgSave">💾 บันทึก</button></div>');
  $('dgCancel').onclick = closeModal;
  $('dgBulkGo').onclick = function () {
    var v = $('dgBulk').value.trim(), n = 0;
    Array.prototype.forEach.call(document.querySelectorAll('[data-dgck]'), function (c) { if (c.checked) { document.querySelector('[data-dgi="' + c.getAttribute('data-dgck') + '"]').value = v; c.checked = false; n++; } });
    toast(n ? 'ใส่กลุ่มให้ ' + n + ' แผนก — กดบันทึก' : 'ยังไม่ได้ติ๊กแผนก', 2000);
  };
  $('dgSave').onclick = function () {
    var by = {}, nCh = 0;
    list.forEach(function (d, i) {
      var v = document.querySelector('[data-dgi="' + i + '"]').value.trim().slice(0, 60);
      if (v.toUpperCase() === deptBig(d).toUpperCase() && !deptGrp(d)) v = ''; // ตรงกับรวมอัตโนมัติอยู่แล้ว
      if (v === deptGrp(d)) return;
      (by[v] = by[v] || []).push(d.toUpperCase()); nCh++;
    });
    if (!nCh) { closeModal(); return; }
    var pin = adminOn() ? ADMIN_PIN : ''; if (!pin) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)', 3000); return; } adminTouch();
    this.disabled = true; var btn = this;
    Object.keys(by).reduce(function (p, v) { return p.then(function () { return api('setHeights', 'dgrp', by[v], v, S.user || '', pin); }); }, Promise.resolve(null)).then(function (d) {
      if (d) htApply(d); store('pda_tag_dbig', '1'); KD.tagDeptF = ''; closeModal(); beep(true); toast('🗂 บันทึกกลุ่มแผนก ' + nCh + ' แผนกแล้ว', 2500);
      renderStockTags(); try { kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านี้ */ }
    }, function (err) { beep(false); toast(err.message, 3500); btn.disabled = false; });
  };
}
function tagDeptMapNow() { var rk = tagRoundKey(); return (KD.tagDepts && KD.tagDepts.rk === rk && KD.tagDepts.map) || {}; }
function tagGridHtml(tags, open) {
  var rk = tagRoundKey(), rg = KD.tagRanges && KD.tagRanges.rk === rk ? KD.tagRanges.ranges : null, pk = tagPrevKey(), marks = (KD.count && KD.count.marks) || {}, marks2 = (KD.count && KD.count.marks2) || {}, locs = {}, i;
  if (!rk) return '';
  function addR(key) { return function (r) {
    for (i = r.from; i <= r.to && i - r.from < 2000; i++) { var no = String(i); while (no.length < (r.digits || 4)) no = '0' + no; locs['TAG-' + key + '-' + no] = 1; }
  }; }
  if (pk) (KD.tagRanges.pranges || []).forEach(addR(pk)); // ชุดป้ายของรอบก่อนที่ยังแปะอยู่
  (rg || []).forEach(addR(rk));
  Object.keys(tags).forEach(function (l) { locs[l] = 1; });
  var act0 = (KD.tagActive && KD.tagActive.rk === rk && KD.tagActive.map) || {}, act = {}, nAct = 0;
  Object.keys(act0).forEach(function (l) { var k = tagKeyOf(l); if (!k || k === rk || k === pk) act[l] = act0[l]; }); // รอบนี้มีป้ายเองแล้ว → ไม่เอาป้าย Active ของรอบก่อน
  Object.keys(act).forEach(function (l) { locs[l] = 1; });
  // ยอดแต่ละครั้งที่นับ ต่อกอง (รหัส|Lot → จำนวน) ไว้เทียบว่าครั้งที่ปิดล่าสุดตรงกับครั้งก่อนหน้าหรือไม่
  var PP = {}, lotMode = KD.mode === 'lot';
  stockAllRawItems().forEach(function (it) {
    if (!isTagLoc(it.loc) || isTestUser(it.by)) return;
    var q = kdNum(it.qty); if (q == null) return;
    var a = PP[it.loc] || (PP[it.loc] = {}), b = a[it.pass] || (a[it.pass] = {}), k = lotMode ? it.part + '|' + it.lot : it.part;
    b[k] = (b[k] || 0) + q;
  });
  function sameP(x, y) {
    x = x || {}; y = y || {};
    var ks = Object.keys(x).concat(Object.keys(y));
    return ks.every(function (k) { return kdQtyEq(x[k] || 0, y[k] || 0) || (!x[k] && !y[k]); });
  }
  var list = Object.keys(locs).sort(function (a, b) { var x = tagNo(a), y = tagNo(b); return x.length - y.length || (x < y ? -1 : x > y ? 1 : 0); });
  if (!list.length) return rg === null ? '<div class="small muted">กำลังโหลดทะเบียนป้าย…</div>' : '';
  // สี/กฎเดียวกับผังช่องบนชั้นวาง: เขียว = ตรง (จบ) เท่านั้น · นับครั้งเดียวยังไม่มีใครยืนยัน = ครั้งที่ 1 (น้ำเงิน) ต้องมีคนอื่นนับซ้ำ
  // นับซ้ำแล้วตรงกับครั้งก่อนหน้า = เขียว · ไม่ตรง = ส้ม/แดง/ม่วงตามจำนวนครั้ง · ตัวเลข = ครั้งที่นับ
  var done = 0, prog = 0, none = 0, bad = 0;
  var dmap = tagDeptMapNow(), dF = KD.tagDeptF || '', dCnt = {}, nNoD = 0, sel = (KD.tagSel && KD.tagSel.on && KD.tagSel.set) || null;
  // ⚠ กอง/พาเลทที่มีพาร์ทบันทึกนับอยู่แล้ว แต่ยังไม่ได้กำหนดแผนก → แจ้งเตือน (กรองดูได้)
  function noDeptHasPart(l) { return !dmap[l] && !!(tags[l] && tags[l].n); }
  var nWarn = 0;
  var big = deptBigOn(), dSub = {};
  list.forEach(function (l) { var d0 = dmap[l], d = deptKey(d0); if (d) { dCnt[d] = (dCnt[d] || 0) + 1; (dSub[d] = dSub[d] || {})[d0] = 1; } else nNoD++; if (noDeptHasPart(l)) nWarn++; });
  if (dF && !(dF === '-' ? nNoD : dF === '!' ? nWarn : dCnt[dF])) dF = KD.tagDeptF = '';
  var dKeys = Object.keys(dCnt).sort();
  if (dF) list = list.filter(function (l) { return dF === '-' ? !dmap[l] : dF === '!' ? noDeptHasPart(l) : deptKey(dmap[l]) === dF; });
  var notes = noteIndex();
  var tiles = list.map(function (l) {
    var t = tags[l], n = t ? t.n : 0, mk = marks[l], m2 = marks2[l], rd = mk ? 1 + (Array.isArray(m2) ? m2.length : 0) : 0, mp = 0;
    if (t) t.items.forEach(function (it) { if (it.pass > mp) mp = it.pass; });
    var cls, txt, tip, ad = (KD.count && KD.count.adopt || {})[l];
    if (ad && ad[0]) { cls = 'kd-rd-ok'; txt = '📌 ครั้ง ' + ad[0]; tip = 'แอดมินยึดยอดครั้งที่ ' + ad[0] + ' (โดย ' + (ad[2] || '-') + ')'; done++; }
    else if (rd && rd >= mp) {                       // ปิดครั้งล่าสุดแล้ว
      var okm = false, pp = PP[l] || {}, pq;
      for (pq = 1; pq < rd; pq++) if (sameP(pp[pq], pp[rd])) okm = true;
      if (okm) { cls = 'kd-rd-ok'; txt = '✔ ครั้ง ' + rd; tip = 'ตรง (จบ) · นับ ' + rd + ' ครั้ง'; done++; }
      else { cls = 'kd-rd' + Math.min(rd, 4); txt = 'ครั้ง ' + rd; tip = (rd === 1 ? 'นับครั้งที่ 1 แล้ว — ต้องให้อีกคนนับซ้ำ' : 'ครั้งที่ ' + rd + ' ยังไม่ตรง — ต้องนับซ้ำอีก (ครั้งที่ ' + (rd + 1) + ')'); bad++; }
    } else if (n) { cls = 'kd-prog'; txt = 'ครั้ง ' + Math.max(mp, rd + 1); tip = 'กำลังนับ ครั้งที่ ' + Math.max(mp, rd + 1); prog++; }
    else if (act[l]) { cls = 'kd-act'; txt = '🏷'; tip = 'แปะป้ายแล้ว (Active โดย ' + (act[l][1] || '-') + ')' + (act[l][2] ? ' 📷' : '') + (act[l][3] ? ' · ' + act[l][3] : '') + ' · ยังไม่นับ'; nAct++; }
    else { cls = 'kd-stk-todo'; txt = '·'; tip = 'ยังไม่นับ'; none++; }
    var dp = dmap[l] || '', wn = noDeptHasPart(l);
    return '<button type="button" class="tag-t ' + cls + (wn ? ' tag-nodept' : '') + (sel && sel[l] ? ' tag-sel' : '') + '" data-tagno="' + esc(l) + '" title="' + esc(virtName(l) + ' · ' + tip + (dp ? ' · แผนก ' + dp : wn ? ' · ⚠ มีพาร์ทแล้วแต่ยังไม่ได้กำหนดแผนก' : '') + noteTitle(notes[l])) + '">' + noteCap(notes[l]) + '<b>' + esc(tagNo(l)) + '</b><span>' + txt + '</span>' + (dp ? '<i class="tag-dp">' + esc(dp) + '</i>' : wn ? '<i class="tag-dp tag-dpw">⚠ แผนก?</i>' : '') + '</button>';
  }).join('');
  var wBar = nWarn ? '<div class="tag-nodept-warn small">⚠ มี <b>' + nWarn + '</b> กอง/พาเลทที่บันทึกพาร์ทแล้วแต่<b>ยังไม่ได้กำหนดแผนก</b>' +
    (open ? ' <button type="button" class="tag-chip' + (dF === '!' ? ' on' : '') + '" data-tdf="' + (dF === '!' ? '' : '!') + '">' + (dF === '!' ? 'แสดงทั้งหมด' : 'ดูเฉพาะกองเหล่านี้') + '</button>' : '') +
    '<br><span class="muted">กด 🏢 เลือกกอง → กำหนดแผนก</span></div>' : '';
  var dBar = open && dKeys.length ? '<div class="tag-dfil small">แผนก: <button type="button" class="tag-chip' + (!dF ? ' on' : '') + '" data-tdf="">ทั้งหมด</button>' +
    dKeys.map(function (d) { var ns = Object.keys(dSub[d] || {}).length; return '<button type="button" class="tag-chip' + (dF === d ? ' on' : '') + '" data-tdf="' + esc(d) + '"' + (big && ns > 1 ? ' title="' + esc(Object.keys(dSub[d]).sort().join(', ')) + '"' : '') + '>' + esc(d) + ' (' + dCnt[d] + ')' + (big && ns > 1 ? ' <span class="muted">· ' + ns + ' แผนก</span>' : '') + '</button>'; }).join('') +
    (nNoD ? '<button type="button" class="tag-chip' + (dF === '-' ? ' on' : '') + '" data-tdf="-">ไม่ระบุ (' + nNoD + ')</button>' : '') +
    ' <button type="button" class="tag-chip tag-dbig' + (big ? ' on' : '') + '" id="tagDBig" title="รวมแผนกที่ชื่อเดียวกัน (ตัดรหัสหน้าชื่อ) เป็นแผนกใหญ่">🗂 ' + (big ? 'แยกแผนกย่อย' : 'รวมเป็นแผนกใหญ่') + '</button>' +
    (!KD.viewRound ? ' <button type="button" class="tag-chip" id="tagDGrp" title="แอดมินเลือกเองว่าแผนกไหนอยู่กลุ่มใหญ่ไหน">✏️ ตั้งกลุ่มแผนก</button>' : '') + '</div>' : '';
  return '<div class="small tag-sum">ผังกอง/พาเลท · 🟢 ตรง(จบ) <b>' + done + '</b> · 🔁 ต้องนับซ้ำ <b>' + bad + '</b> · 🔵 กำลังนับ <b>' + prog + '</b> · 🏷 แปะแล้วยังไม่นับ <b>' + nAct + '</b> · ⬜ ยังไม่แปะ <b>' + none + '</b>' + (open ? ' <span class="muted">(สีเหมือนผังช่อง: เขียว = ตรงกัน · น้ำเงิน/ส้ม/แดง/ม่วง = นับครั้งที่ 1/2/3/4+ ยังไม่ตรง ต้องนับซ้ำ · ตัวเลข = ครั้งที่นับ · แตะเพื่อนับ/ดูต่อ · กด 🏢 เลือกกอง แล้วกดค้างลาก = เลือกหลายกองเพื่อกำหนดแผนก)</span>' : '') + '</div>' + wBar + dBar + (open ? '<div class="tag-grid' + (sel ? ' tag-selmode' : '') + '" id="tagGrid">' + tiles + '</div>' : '');
}
// ✏️ แก้รูปก่อนแนบ: วงด้วยนิ้ว / ขีดเส้น (แดง เหลือง น้ำเงิน) + ข้อความบนรูป → คืน Promise<{file, text}|null> (null = ยกเลิก)
function annotatePhoto(file) {
  return compressImage(file).then(function (dataUrl) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var ov = document.createElement('div'); ov.className = 'annot-ov';
        ov.innerHTML = '<div class="annot-bar"><button type="button" class="btn small" id="anUndo">↩ ย้อน</button><button type="button" class="btn small" id="anClear">🗑 ล้าง</button>' +
          '<span class="annot-cols"><button type="button" class="annot-c on" data-c="#ef4444" style="background:#ef4444"></button><button type="button" class="annot-c" data-c="#facc15" style="background:#facc15"></button><button type="button" class="annot-c" data-c="#3b82f6" style="background:#3b82f6"></button></span></div>' +
          '<div class="annot-wrap"><canvas id="anCv"></canvas></div>' +
          '<div class="annot-foot"><input id="anTxt" class="field" maxlength="80" placeholder="ข้อความบนรูป เช่น ชั้น 2 ใกล้เสา · พาเลทที่วง" autocomplete="off">' +
          '<div class="actions"><button type="button" class="btn primary" id="anOk">✔ ใช้รูปนี้</button><button type="button" class="btn" id="anNo">ยกเลิก</button></div></div>';
        document.body.appendChild(ov);
        var cv = $('anCv'), W = img.naturalWidth, H = img.naturalHeight; cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d'), strokes = [], cur = null, color = '#ef4444', lw = Math.max(4, Math.round(Math.max(W, H) / 150));
        function redraw() {
          ctx.clearRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);
          ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw;
          strokes.concat(cur ? [cur] : []).forEach(function (st) {
            ctx.strokeStyle = st.c; ctx.beginPath();
            st.pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
            if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] + 0.1, st.pts[0][1]);
            ctx.stroke();
          });
        }
        function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
        cv.style.touchAction = 'none';
        cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ไม่รองรับ */ } cur = { c: color, pts: [pt(e)] }; redraw(); });
        cv.addEventListener('pointermove', function (e) { if (!cur) return; e.preventDefault(); cur.pts.push(pt(e)); redraw(); });
        function end() { if (cur) { strokes.push(cur); cur = null; redraw(); } }
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
        redraw();
        $('anUndo').onclick = function () { strokes.pop(); redraw(); };
        $('anClear').onclick = function () { strokes = []; redraw(); };
        Array.prototype.forEach.call(ov.querySelectorAll('.annot-c'), function (b) {
          b.onclick = function () { color = b.getAttribute('data-c'); Array.prototype.forEach.call(ov.querySelectorAll('.annot-c'), function (x) { x.classList.toggle('on', x === b); }); };
        });
        function close(v) { if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(v); }
        $('anNo').onclick = function () { close(null); };
        $('anOk').onclick = function () {
          var text = $('anTxt').value.trim();
          if (text) {   // เบิร์นข้อความลงรูป (แถบล่าง) ให้ติดไปกับไฟล์
            var fs = Math.max(18, Math.round(W / 22)); ctx.font = 'bold ' + fs + 'px sans-serif';
            ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, H - fs * 1.9, W, fs * 1.9);
            ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(text, fs * 0.5, H - fs * 0.95, W - fs);
          }
          cv.toBlob(function (blob) { close({ file: new File([blob], 'loc.jpg', { type: 'image/jpeg' }), text: text }); }, 'image/jpeg', 0.82);
        };
      };
      img.onerror = function () { resolve({ file: file, text: '' }); };
      img.src = dataUrl;
    });
  });
}
// 🏷 Active ป้ายกอง: ต้องถ่ายรูปว่าแปะไว้ตรงไหน แล้วค่อยจดว่า Active (รูปผูกกับ scan_id TAGACT~ป้าย~id)
function tagActivateFlow(loc, done) {
  var rk = tagRoundKey();
  if (!S.user) { openUserModal(); return; }
  var cur = KD.tagActive && KD.tagActive.rk === rk && KD.tagActive.map && KD.tagActive.map[loc];
  var addMode = !!(cur && !cur[2] && tagActivateFlow.addPhoto === loc); tagActivateFlow.addPhoto = '';
  if (cur && !addMode) { beep(true); toast('🏷 ป้าย ' + tagNo(loc) + ' เคย Active แล้ว (โดย ' + (cur[1] || '-') + ')', 2500); if (done) done(); return; }
  var sid = 'TAGACT~' + loc + '~' + uid(), notes = [];
  openModal('<h3>' + (addMode ? '📷 เพิ่มรูปตำแหน่งป้าย ' : '🏷 Active ป้าย ') + esc(tagNo(loc)) + '</h3>' +
    (addMode ? '<div class="msg warn small">ป้ายนี้ Active โดย ' + esc(cur[1] || '-') + ' แต่ยังไม่มีรูปตำแหน่ง — ถ่ายเพิ่มได้เลย</div>' : '') +
    '<p class="small">ถ่ายรูปให้เห็นว่าป้ายนี้แปะไว้ที่ <b>ตำแหน่งไหน</b> (เห็นป้ายและของ/พื้นที่รอบ ๆ) เพื่อให้คนนับหาเจอ' + (addMode ? '' : ' <span class="muted">— ไม่บังคับ กด Active ได้เลย</span>') + '</p>' +
    '<div class="draft-photo"><button type="button" class="btn" id="taCam">📷 ถ่ายรูปตำแหน่ง' + (addMode ? '' : ' (ไม่บังคับ)') + '</button> <button type="button" class="btn" id="taGal">🖼 เลือกรูป (หลายรูป)</button> <span id="taN" class="small muted">ยังไม่มีรูป</span></div>' +
    '<div id="taThumbs" class="ta-thumbs"></div><div class="small muted">ถ่ายได้หลายรูป — กดปุ่มถ่ายซ้ำเพื่อเพิ่ม · หลังถ่ายจะวงด้วยนิ้ว / ใส่ข้อความบนรูปได้ว่างานอยู่ไหน</div>' +
    '<div class="actions"><button class="btn primary" id="taYes"' + (addMode ? ' disabled' : '') + '>' + (addMode ? '✔ บันทึกรูป' : '✔ Active ป้ายนี้') + '</button><button class="btn" id="taNo">ยกเลิก</button></div>');
  function cnt() { return S.photoQueue.filter(function (q) { return q.scan_id === sid; }).length; }
  function upd() {
    if (!$('taYes')) return; var k = cnt(); $('taYes').disabled = addMode && !k; $('taN').textContent = k ? '✅ แนบแล้ว ' + k + ' รูป' : 'ยังไม่มีรูป';
    $('taCam').textContent = k ? '📷 ถ่ายเพิ่ม' : '📷 ถ่ายรูปตำแหน่ง' + (addMode ? '' : ' (ไม่บังคับ)');
    $('taThumbs').innerHTML = S.photoQueue.filter(function (q) { return q.scan_id === sid; }).map(function (q) {
      return S.photoCache[q.photo_id] ? '<img class="ta-thumb" alt="" src="' + S.photoCache[q.photo_id] + '">' : '';
    }).join('');
  }
  function pick(useCam) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    if (useCam) inp.setAttribute('capture', 'environment'); else inp.multiple = true;
    document.body.appendChild(inp);
    inp.onchange = function () {
      var list = Array.prototype.slice.call(inp.files || []);
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      if (!list.length) return;
      $('taN').textContent = '✏️ แก้รูป…';
      list.reduce(function (p, f) {
        return p.then(function () {
          return annotatePhoto(f).then(function (r) {
            if (!r) return;
            if (r.text) notes.push(r.text);
            $('taN').textContent = '📷 กำลังบันทึกรูป…';
            return addPhoto(sid, r.file, null);
          });
        });
      }, Promise.resolve()).then(upd);
    };
    inp.click();
  }
  $('taNo').onclick = closeModal;
  $('taCam').onclick = function () { pick(true); };
  $('taGal').onclick = function () { pick(false); };
  $('taYes').onclick = function () {
    if (addMode && !cnt()) { beep(false); toast('📷 ถ่ายรูปตำแหน่งก่อน', 3000); return; }
    if (!cnt()) sid = ''; // ไม่ได้ถ่ายรูป → Active ได้เลย (เพิ่มรูปภายหลังได้จากปุ่ม "เพิ่มรูปตำแหน่ง")
    $('taYes').disabled = true;
    // เข้าคิวส่ง: ขึ้น Active ในเครื่องทันที แล้วส่งเซิร์ฟเวอร์เบื้องหลัง (เน็ตช้า/หลุด ส่งซ้ำให้เอง) — ไม่ต้องรอ
    var it = { rk: rk, lk: tagKeyOf(loc) || rk, loc: loc, by: S.user, sid: sid, note: notes.join(' / ').slice(0, 200), add: addMode, at: Date.now() };
    var q = tagActQ(); q.push(it); tagActQ(q);
    var mp = (KD.tagActive && KD.tagActive.rk === rk && KD.tagActive.map) || {};
    if (addMode) { if (mp[loc]) mp[loc][2] = sid; } else mp[loc] = tagActRec(it);
    KD.tagActive = { rk: rk, map: mp };
    beep(true); closeModal(); flushPhotos();
    toast(addMode ? '📷 บันทึกรูปตำแหน่งป้าย ' + tagNo(loc) + ' แล้ว (กำลังส่ง)' : '🏷 ป้าย ' + tagNo(loc) + ' Active แล้ว (ยังไม่นับ) · กำลังส่งในคิว', 2500);
    if (done) done();
    tagActFlush();
  };
}
// ----- คิวส่ง Active ป้าย (เก็บในเครื่อง pda_tagact_q) -----
function tagActQ(v) { if (v === undefined) return storeJson('pda_tagact_q') || []; storeJson('pda_tagact_q', v.length ? v : null); }
function tagActRec(it) { var d = new Date(it.at), z = function (n) { return (n < 10 ? '0' : '') + n; }; return [d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()), it.by, it.sid, it.note]; }
function tagActPending(loc) { return tagActQ().some(function (x) { return x.loc === loc; }); }
// ทะเบียนจากเซิร์ฟเวอร์ยังไม่มีป้ายที่รอส่งในคิว → เติมจากคิวไว้ ไม่ให้ป้ายที่เพิ่งกดหายไปจากผัง
function tagActMerge(rk, map) {
  map = map || {};
  tagActQ().forEach(function (x) { if (x.rk !== rk) return; if (x.add) { if (map[x.loc] && !map[x.loc][2]) map[x.loc][2] = x.sid; } else if (!map[x.loc]) map[x.loc] = tagActRec(x); });
  return map;
}
function tagActFlush() {
  if (tagActFlush.busy) return;
  var q = tagActQ(); if (!q.length || !apiUrl()) return;
  var it = q[0]; tagActFlush.busy = true;
  function next(ok) { tagActQ(tagActQ().filter(function (x) { return !(x.loc === it.loc && x.at === it.at); })); tagActFlush.busy = false; if (ok) tagActFlush(); }
  (it.add ? api('setTagActPhoto', it.lk, it.loc, it.by, it.sid) : api('activateTag', it.lk, it.loc, it.by, it.sid, it.note)).then(function (d) {
    var na = (d && d.active) || {};
    if (KD.tagActive && KD.tagActive.rk === it.rk) { var mp = KD.tagActive.map || (KD.tagActive.map = {}); Object.keys(na).forEach(function (l) { mp[l] = na[l]; }); }
    if (!it.add && d && d.new === false && na[it.loc] && na[it.loc][1] !== it.by) toast('🏷 ป้าย ' + tagNo(it.loc) + ' ถูก Active ไว้ก่อนแล้วโดย ' + na[it.loc][1], 3500);
    next(true); tagActRedraw();
  }, function (err) {
    if (err && err.network) { tagActFlush.busy = false; return; }   // เน็ตหลุด/ช้า → เก็บไว้ในคิว ส่งใหม่รอบถัดไป
    next(true);   // เซิร์ฟเวอร์ปฏิเสธ (ข้อมูลไม่ถูกต้อง) → เอาออกจากคิว แล้วถอน Active ในเครื่อง
    if (!it.add && KD.tagActive && KD.tagActive.rk === it.rk && KD.tagActive.map && KD.tagActive.map[it.loc] && KD.tagActive.map[it.loc][2] === it.sid) delete KD.tagActive.map[it.loc];
    beep(false); toast('❌ Active ป้าย ' + tagNo(it.loc) + ' ไม่สำเร็จ: ' + err.message, 5000); tagActRedraw();
  });
}
function tagActRedraw() {
  try { if ($('stkTagCard')) renderStockTags(); } catch (e) { /* ไม่อยู่หน้าผัง */ }
  try { if (isTagLoc(S.location) && $('kdLoc')) renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านับ */ }
}
// ยกเลิก Active ป้าย: คนที่ Active ไว้ยกเลิกเองได้ · คนอื่นต้องอยู่โหมดแอดมินหรือใส่รหัสแอดมิน · ป้ายที่นับแล้วยกเลิกไม่ได้
function tagDeactivate(loc, done) {
  if (!S.user) { openUserModal(); return; }
  var rk = tagRoundKey(), rec = KD.tagActive && KD.tagActive.map && KD.tagActive.map[loc]; if (!rk || !rec) { toast('ป้ายนี้ไม่ได้ Active อยู่'); return; }
  if (tagActPending(loc)) { tagActFlush(); toast('⏳ Active ป้ายนี้ยังส่งไม่ถึงเซิร์ฟเวอร์ — รอสักครู่แล้วลองใหม่', 3500); return; }
  if (stockAllRawItems().some(function (it) { return it.loc === loc && !isTestUser(it.by); })) { toast('กองนี้เริ่มนับแล้ว — ยกเลิก Active ไม่ได้ (ลบรายการนับก่อน)', 4000); return; }
  var owner = rec[1] || '', mine = !owner || owner === S.user;
  openModal('<h3>🧹 ทำเป็นป้ายว่าง · กอง ' + esc(tagNo(loc)) + '</h3>' +
    '<p class="small muted">Active โดย <b>' + esc(owner || '-') + '</b>' + (rec[0] ? ' · ' + esc(String(rec[0]).slice(0, 16)) : '') + '<br>ป้ายนี้จะกลับเป็น<b>ป้ายว่าง ไม่มีแผนก</b> (ยกเลิก Active + ล้างแผนก ไม่นับรวมในความคืบหน้า) · เก็บประวัติไว้ในชีต TagActiveLog / TagDept</p>' +
    '<input id="tdeWhy" class="field" maxlength="200" placeholder="เหตุผล (ไม่บังคับ) เช่น แปะผิดกอง / ไม่ได้ใช้ป้ายนี้" autocomplete="off">' +
    (!mine && !adminOn() ? '<input id="tdePin" class="field" type="password" inputmode="numeric" placeholder="ป้ายนี้ Active โดย ' + esc(owner) + ' — ใส่รหัสแอดมิน" autocomplete="off" style="margin-top:8px">' : '') +
    '<div class="actions"><button class="btn danger" id="tdeYes">🧹 ทำเป็นป้ายว่าง</button><button class="btn" id="mCancel">ไม่ใช่</button></div>');
  $('mCancel').onclick = closeModal;
  $('tdeYes').onclick = function () {
    var b = this, pin = adminOn() ? ADMIN_PIN : ($('tdePin') ? $('tdePin').value.trim() : '');
    if (!mine && !pin) { toast('ใส่รหัสแอดมินก่อน'); $('tdePin').focus(); return; }
    if (adminOn()) adminTouch();
    b.disabled = true; b.textContent = 'กำลังล้าง…';
    api('deactivateTag', rk, loc, S.user, pin, $('tdeWhy').value.trim()).then(function (d) {
      KD.tagActive = { rk: rk, map: tagActMerge(rk, d && d.active) }; if (d && d.depts) KD.tagDepts = { rk: rk, map: d.depts };
      closeModal(); beep(true); toast('ทำกอง ' + tagNo(loc) + ' เป็นป้ายว่างแล้ว', 3000); kdCompute.key = null;
      if (done) done();
    }, function (err) { b.disabled = false; b.textContent = '🧹 ทำเป็นป้ายว่าง'; beep(false); toast(err.message, 4500); });
  };
}
// ลบรูปตำแหน่งป้าย Active: เจ้าของรูป (ชื่อตรงกับผู้ลง) หรือใส่รหัสแอดมิน
function tagActPhotoDelete(id, loc) {
  if (!S.user) { openUserModal(); return; }
  var rec = KD.tagActive && KD.tagActive.map && KD.tagActive.map[loc], owner = rec && rec[1];
  function done() { delete S.photoCache[id]; toast('ลบรูปแล้ว'); tagActPhotosView(loc); }
  if (isPhotoPending(id)) {
    if (S.photoSyncing && S.photoQueue[0] && S.photoQueue[0].photo_id === id) { toast('กำลังอัปโหลดรูปนี้ รอสักครู่'); return; }
    if (!confirm('ลบรูปนี้?')) return;
    S.photoQueue = S.photoQueue.filter(function (q) { return q.photo_id !== id; });
    storeJson('pda_photo_queue', S.photoQueue); PhotoStore.del(id); done(); return;
  }
  var pin = '';
  if (owner && owner !== S.user) {
    pin = prompt('รูปนี้ลงโดย ' + owner + ' — ใส่รหัสแอดมินเพื่อลบ') || '';
    if (!pin) return;
  } else if (!confirm('ลบรูปนี้?')) return;
  api('deletePhoto', id, S.user, pin).then(function () {
    if (rec && rec[2]) { /* ทะเบียน Active ยังอยู่ แค่รูปถูกลบ */ }
    done();
  }, function (err) { beep(false); toast(err.message, 4000); });
}
// ดูรูปตำแหน่งของป้ายที่ Active ไว้
function tagActPhotosView(loc) {
  var rec = KD.tagActive && KD.tagActive.map && KD.tagActive.map[loc], sid = rec && rec[2];
  if (!rec) { toast('ป้ายนี้ยังไม่ได้ Active', 2500); return; }
  var pre = 'TAGACT~' + loc + '~', key = sid || pre + '*';   // ทะเบียนไม่มีรหัสรูป → ค้นรูปทุกชุดของป้ายนี้
  var pend = S.photoQueue.filter(function (q) { return sid ? q.scan_id === sid : String(q.scan_id).indexOf(pre) === 0; }).map(function (q) { return q.photo_id; });
  api('getScanPhotos', [key]).then(function (d) { return ((d && d.photos && d.photos[key]) || []); }, function () { return []; }).then(function (srv) {
    var ids = srv.concat(pend.filter(function (x) { return srv.indexOf(x) < 0; }));
    if (!ids.length && !sid) { tagActivateFlow.addPhoto = loc; tagActivateFlow(loc, function () { render(); }); return; } // ไม่มีรูปเลย → ถ่ายเพิ่ม
    openModal('<h3>📍 ตำแหน่งป้าย ' + esc(tagNo(loc)) + '</h3><div class="muted small">แปะโดย ' + esc(rec[1] || '-') + ' · ' + esc(rec[0] || '') + '</div>' + (rec[3] ? '<div class="small">📝 ' + esc(rec[3]) + '</div>' : '') +
      (ids.length ? '<div class="photo-grid">' + ids.map(function (id) { return '<div class="photo"><img data-pid="' + esc(id) + '" alt=""><button class="pdel" data-tadel="' + esc(id) + '" aria-label="ลบรูป">✕</button></div>'; }).join('') + '</div>' : '<div class="empty-list muted">ยังไม่มีรูป (อาจกำลังอัปโหลด)</div>') +
      '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
    $('mCancel').onclick = closeModal;
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-tadel]'), function (b) {
      b.onclick = function () { tagActPhotoDelete(b.getAttribute('data-tadel'), loc); };
    });
    Array.prototype.forEach.call($('modal').querySelectorAll('img[data-pid]'), function (img) {
      img.classList.add('loading');
      loadPhoto(img.getAttribute('data-pid')).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; }, function () { img.classList.remove('loading'); img.alt = 'โหลดไม่ได้'; });
      img.onclick = function () { if (img.src) viewPhoto(img.src, sid, null, function () { tagActPhotosView(loc); }); };
    });
  });
}
// โหลดทะเบียนป้ายที่ปริ้นในรอบนี้ (ช่วงเลข) + สถานะ Active/แผนก — ใช้ทั้งผังกองและ Dashboard
function tagRegLoad(after) {
  var rk0 = tagRoundBase(); if (!rk0 || renderStockTags.loading || !apiUrl()) return;
  renderStockTags.loading = true;
    api('getTagLabels', rk0).then(function (d) { tagSetRanges(rk0, d); }, function () { tagSetRanges(rk0, null); })
      .then(function () { return api('getTagActive', rk0).then(function (d) { KD.tagActive = { rk: rk0, map: tagActMerge(rk0, d && d.active) }; KD.tagDepts = { rk: rk0, map: (d && d.depts) || {} }; }, function () { /* เซิร์ฟเวอร์ยังเป็นรุ่นเก่า */ }); })
      .then(function () { renderStockTags.loading = false; if (after) after(); });
}
// วาดการ์ดใหม่ (ซิงก์ทุกไม่กี่วินาที) โดยไม่ให้หน้าจอเด้ง: คงค่าที่พิมพ์ค้าง / ช่องที่กำลังพิมพ์ (คีย์บอร์ดไม่ปิด) / ตำแหน่งเลื่อนในกล่อง / ตำแหน่งหน้าจอ
function keepUi(el, fn) {
  if (!el) return fn();
  var act = document.activeElement, actId = act && el.contains(act) && act.id ? act.id : '', sel = null;
  try { if (actId && act.selectionStart != null) sel = [act.selectionStart, act.selectionEnd]; } catch (e) { /* ช่องชนิดนี้ไม่มี selection */ }
  var vals = {}; Array.prototype.forEach.call(el.querySelectorAll('input[id], textarea[id], select[id]'), function (x) { if (x.type !== 'checkbox' && x.type !== 'radio' && x.type !== 'file') vals[x.id] = x.value; });
  var sc = Array.prototype.map.call(el.querySelectorAll('*'), function (x) { return x.scrollTop || x.scrollLeft ? [x.id || x.className, x.scrollTop, x.scrollLeft] : null; }).filter(Boolean);
  var y = window.scrollY;
  fn();
  Object.keys(vals).forEach(function (id) { var x = document.getElementById(id); if (x && el.contains(x) && !x.value && vals[id]) x.value = vals[id]; });
  sc.forEach(function (v) {
    var x = v[0] && (document.getElementById(v[0]) || el.querySelector('.' + String(v[0]).trim().split(/\s+/).join('.')));
    if (x && el.contains(x)) { x.scrollTop = v[1]; x.scrollLeft = v[2]; }
  });
  if (actId) { var a2 = document.getElementById(actId); if (a2 && el.contains(a2)) { try { a2.focus({ preventScroll: true }); if (sel) a2.setSelectionRange(sel[0], sel[1]); } catch (e) { /* โฟกัสไม่ได้ */ } } }
  if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
}
function renderStockTags() { var el = $('stkTagCard'); keepUi(el, renderStockTags0); }
function renderStockTags0() {
  var el = $('stkTagCard'); if (!el) return;
  var rk0 = tagRoundBase();
  if (rk0 && (!KD.tagRanges || KD.tagRanges.rk !== rk0) && !renderStockTags.loading) tagRegLoad(renderStockTags);   // โหลดทะเบียนป้ายที่ออกในรอบนี้ครั้งเดียว แล้ววาดผังใหม่
  var tags = tagCompute(), list = Object.keys(tags).sort(), open = store('pda_stk_tag') === '1';
  el.innerHTML = '<div class="find-box stk-pubbox"><button type="button" class="kd-loc-head" id="stkTagT"><span>🏷️ <b>กอง / พาเลท</b> — นับตามป้ายเลข · นับแล้ว ' + list.length + ' กอง</span><span>' + (open ? '▲' : '▼') + '</span></button>' + (open && !KD.viewRound && tagRoundKey() ? '<div class="tag-selbar" id="tagSelBar"></div>' : '') + tagGridHtml(tags, open) +
    (open && !KD.viewRound ? '<div class="small muted">ของที่ไม่มีช่องบนชั้นวาง: แปะป้ายเลข + QR ที่กอง/พาเลท แล้วสแกนป้าย (หรือพิมพ์เลข) → สแกน/ใส่จำนวนของในกองนั้น · ใช้กติการอบนับและคนละคนเหมือนช่องปกติ</div>' +
      tagPrevBarHtml() +
      '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="tagNo" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="สแกน / พิมพ์ เลขกอง"></div>' +
      '<button class="btn primary" id="tagGo">นับกองนี้</button><button class="btn" id="tagCam" title="สแกนด้วยกล้อง">📸</button><button class="btn" id="tagMap" title="แผนที่ตำแหน่งกอง/พาเลท">🗺</button></div>' +
      '<div class="kd-loc"><div class="small"><b>🏷 สแกนตอนแปะป้าย (Active)</b> — สแกนป้ายหนึ่งครั้งตอนแปะ เพื่อให้รู้ว่าเลขนี้ถูกใช้แล้วแต่ยังไม่ได้นับ <span class="muted">(ไม่ใช่การนับ)</span></div>' +
        '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="tagAct" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="สแกนป้ายที่แปะ (ต่อเนื่อง)"></div><button class="btn" id="tagActCam" title="สแกนด้วยกล้อง">📸</button></div>' +
        '<div class="small muted" id="tagActInfo"></div></div>' +
      '<div class="actions"><button type="button" class="btn small" id="tagVoidOpen">🧹 ล้างป้ายที่ไม่ได้ใช้ (แอดมิน)</button></div>' +
      '<div class="actions"><button type="button" class="btn small" id="tagPrint">🖨️ พิมพ์ป้ายเลข + QR</button></div>' +
      '' : '') + '</div>';
  $('stkTagT').onclick = function () { store('pda_stk_tag', open ? '0' : '1'); renderStockTags(); };
  if ($('tagPrevTgl')) $('tagPrevTgl').onclick = function () { tagPrevToggle(this.getAttribute('data-on') === '1'); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-tdf]'), function (b) { b.onclick = function () { KD.tagDeptF = b.getAttribute('data-tdf'); renderStockTags(); }; });
  if ($('tagDGrp')) $('tagDGrp').onclick = deptGrpEdit;
  if ($('tagDBig')) $('tagDBig').onclick = function () { store('pda_tag_dbig', deptBigOn() ? '' : '1'); KD.tagDeptF = ''; renderStockTags(); try { kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านี้ */ } };
  if (open && !KD.viewRound && $('tagGrid')) tagSelWire(el); else Array.prototype.forEach.call(el.querySelectorAll('[data-tagno]'), function (b) { b.onclick = function () { startCountCell(b.getAttribute('data-tagno')); }; });
  if (!open || KD.viewRound) return;
  function go(v) { tagCode.err = ''; var c = tagCode(v); if (!c) { beep(false); toast(tagCode.err || 'เลขกองไม่ถูกต้อง', 4500); return; } startCountCell(c); }
  $('tagGo').onclick = function () { go($('tagNo').value); };
  $('tagNo').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(this.value); } });
  $('tagCam').onclick = function () { openCameraScanner(function (raw) { go(checkScan(raw).text || raw); }); };
  if ($('tagMap')) $('tagMap').onclick = function () { openGpsMap(null, 'tag'); };
  $('tagPrint').onclick = openTagPrint;
  function actInfo() {
    var m0 = (KD.tagActive && KD.tagActive.rk === tagRoundKey() && KD.tagActive.map) || {}, m = {}, pk = tagPrevKey();
    Object.keys(m0).forEach(function (l) { var k = tagKeyOf(l); if (!k || k === tagRoundKey() || k === pk) m[l] = m0[l]; });
    var n = Object.keys(m).length, cnt = tagCompute(), c = Object.keys(m).filter(function (l) { return cnt[l]; }).length;
    $('tagActInfo').innerHTML = 'แปะป้าย (Active) แล้ว <b>' + n + '</b> ใบ · นับแล้ว <b>' + c + '</b> · <b>ยังไม่นับ ' + (n - c) + '</b>';
  }
  actInfo();
  function activate(v) {
    tagCode.err = ''; var c = tagCode(v);
    if (!c || !isTagLoc(c)) { beep(false); toast(tagCode.err || 'เลขกองไม่ถูกต้อง', 4500); return; }
    if (!S.user) { openUserModal(); return; }
    $('tagAct').value = '';
    tagActivateFlow(c, function () { renderStockTags(); if ($('tagAct')) $('tagAct').focus(); });
  }
  $('tagAct').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); activate(this.value); } });
  $('tagActCam').onclick = function () { openCameraScanner(function (raw) { activate(checkScan(raw).text || raw); }); };
  if ($('tagVoidOpen')) $('tagVoidOpen').onclick = function () { openTagVoid(); };
}
// ===== 🗑 แอดมินไล่สแกนป้ายที่ไม่ได้ใช้ → รวมเป็นรายการ (เก็บในเครื่อง) แล้วยกเลิก Active ทีเดียว =====
// กองที่มีงานนับอยู่ → ฟ้องทันที (เสียงเตือน + หน้าต่างแจ้ง) และไม่ใส่ในรายการ · เซิร์ฟเวอร์เช็กซ้ำอีกชั้น
function tagVoidQ(v) {
  if (v === undefined) { if (!tagVoidQ.mem) tagVoidQ.mem = storeJson('pda_tag_void') || []; return tagVoidQ.mem.slice(); }
  tagVoidQ.mem = v.slice();
  storeJson('pda_tag_void', v.length ? v : null);
}
function tagVoidBusy(loc) { return stockAllRawItems().filter(function (it) { return it.loc === loc && !isTestUser(it.by); }).length; }
function tagVoidState(loc) {
  var rk = tagRoundKey(), m = (KD.tagActive && KD.tagActive.rk === rk && KD.tagActive.map) || {}, n = tagVoidBusy(loc);
  if (n) return { cls: 'err', msg: 'มีงานนับอยู่ ' + n + ' รายการ' };
  if (tagActPending(loc)) return { cls: 'warn', msg: 'Active ยังส่งไม่ถึงเซิร์ฟเวอร์' };
  var dp = tagDeptMapNow()[loc] || '';
  return { cls: 'ok', msg: [m[loc] ? 'Active' : '', dp].filter(String).join(' · ') || 'ป้ายว่าง (ล้างแผนก)' };
}
function tagVoidListHtml() {
  var q = tagVoidQ(); if (!q.length) return '<div class="small muted">ยังไม่ได้สแกน</div>';
  var ok = q.filter(function (l) { return tagVoidState(l).cls === 'ok'; }).length;
  return '<div class="kdp-chips">' + q.map(function (l) { var st = tagVoidState(l);
      return '<button type="button" class="kda-chip tv-' + st.cls + '" data-tvdel="' + esc(l) + '" title="แตะเพื่อเอาออกจากรายการ">' + (st.cls === 'err' ? '⚠ ' : '') + esc(tagNo(l)) + (st.msg ? ' <span class="small">' + esc(st.msg) + '</span>' : '') + ' ✕</button>'; }).join('') + '</div>' +
    '<div class="actions"><button type="button" class="btn danger" id="tagVoidGo"' + (ok ? '' : ' disabled') + '>🧹 ทำเป็นป้ายว่าง ' + ok + ' ป้าย</button><button type="button" class="btn small" id="tagVoidClr">ล้างรายการ (' + q.length + ')</button></div>';
}
// คืน { cls, html } (ใช้ทั้งช่องสแกนและกล้องโหมดต่อเนื่อง)
function tagVoidAdd(raw) {
  tagCode.err = ''; var c = tagCode(raw);
  if (!c || !isTagLoc(c)) { beep(false); return { cls: 'err', html: '❌ ' + esc(tagCode.err || 'เลขกองไม่ถูกต้อง') }; }
  var q = tagVoidQ(), st = tagVoidState(c);
  if (st.cls === 'err') { beep(false); return { cls: 'err', busy: 1, loc: c, html: '⚠ กอง <b>' + esc(tagNo(c)) + '</b> ' + esc(st.msg) + ' — ล้างไม่ได้ (ลบรายการนับก่อน)' }; }
  if (q.indexOf(c) >= 0) { beep(false); return { cls: 'warn', html: 'กอง <b>' + esc(tagNo(c)) + '</b> สแกนไปแล้ว' }; }
  if (st.cls === 'warn') { beep(false); return { cls: 'warn', html: 'กอง <b>' + esc(tagNo(c)) + '</b> ' + esc(st.msg) }; }
  q.push(c); tagVoidQ(q); beep(true);
  return { cls: 'ok', html: '🗑 กอง <b>' + esc(tagNo(c)) + '</b> · รวม ' + q.length + ' ป้าย' };
}
function tagVoidRedraw() { if ($('tagVoidList')) { $('tagVoidList').innerHTML = tagVoidListHtml(); tagVoidWireList(); } }
// หน้าต่างสแกนป้ายที่ไม่ได้ใช้ (เปิดจากปุ่มในกลุ่ม Public area หรือในการ์ดกอง/พาเลท) · ต้องเป็นแอดมิน
function openTagVoid(banner) {
  if (!S.user) { openUserModal(); return; }
  if (!adminOn()) { adminAsk(function () { openTagVoid(); }); return; }
  var rk = tagRoundKey(); if (!rk) { toast('ยังไม่ได้ตั้งรอบนับ', 3000); return; }
  openModal('<h3>🧹 ล้างป้ายที่ไม่ได้ใช้</h3>' +
    '<p class="small muted">สแกนป้ายกอง/พาเลทที่ไม่ได้ใช้ทีละใบ (ยิง PDA / 📸 กล้อง) หรือพิมพ์หลายเลข / ช่วง เช่น <code>0001-0020</code> หรือ <code>1, 2, 5</code> → กด <b>🧹 ทำเป็นป้ายว่าง</b> ทีเดียว · ป้ายยังอยู่ในผัง แต่กลับเป็น<b>ป้ายว่าง ไม่มีแผนก</b> · <b>กองที่มีงานนับอยู่จะเตือนและไม่ล้าง</b></p>' +
    '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="tagVoid" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="สแกน / พิมพ์เลขป้าย หรือ 0001-0020"></div><button class="btn primary" id="tagVoidAddBtn" type="button">เพิ่ม</button><button class="btn" id="tagVoidCam" title="สแกนด้วยกล้อง (ต่อเนื่อง)">📸</button></div>' +
    '<div id="tvAlert">' + (banner || '') + '</div>' +
    '<div id="tagVoidList">' + tagVoidListHtml() + '</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  tagVoidWire();
  api('getTagActive', rk).then(function (d) { KD.tagActive = { rk: rk, map: tagActMerge(rk, d && d.active) }; KD.tagDepts = { rk: rk, map: (d && d.depts) || {} }; tagVoidRedraw(); }, function () {});
  setTimeout(function () { if ($('tagVoid')) $('tagVoid').focus(); }, 50);
}
function tagVoidExpand(raw) {
  var out = [];
  String(raw || '').trim().split(/[\s,;]+/).filter(String).forEach(function (tok) {
    var m = tok.match(/^(\d{1,8})-(\d{1,8})$/);
    if (m) {
      var a = Number(m[1]), b = Number(m[2]), w = m[1].length > 1 && m[1][0] === '0' ? m[1].length : 0;
      if (a <= b && b - a < 500) {
        for (var i = a; i <= b; i++) { var s = String(i); while (w && s.length < w) s = '0' + s; out.push(s); }
        return;
      }
    }
    out.push(tok);
  });
  return out;
}
function tagVoidWire() {
  var inp = $('tagVoid');
  function one(v) {
    inp = $('tagVoid'); if (inp) inp.value = '';
    var toks = tagVoidExpand(v), al = $('tvAlert');
    if (toks.length <= 1) {
      var r = tagVoidAdd(toks[0] || v); tagVoidRedraw();
      if (al) al.innerHTML = r.busy   // ฟ้อง: กองนี้มีงานนับ
        ? '<div class="msg err tv-alert">⚠ <b>กองนี้มีงานนับอยู่</b><br>' + r.html + ' <button type="button" class="btn small" id="tvOpen">เปิดกองนี้</button></div>'
        : '<div class="msg ' + (r.cls === 'ok' ? 'ok' : r.cls === 'warn' ? 'warn' : 'err') + ' small">' + r.html + '</div>';
      if (r.busy && $('tvOpen')) $('tvOpen').onclick = function () { closeModal(); startCountCell(r.loc); };
    } else {
      var nOk = 0, busys = [], nWarn = 0, nErr = 0;
      toks.forEach(function (t) {
        var r = tagVoidAdd(t);
        if (r.cls === 'ok') nOk++;
        else if (r.busy) busys.push(tagNo(r.loc));
        else if (r.cls === 'warn') nWarn++;
        else nErr++;
      });
      tagVoidRedraw(); beep(!busys.length && !nErr && nOk > 0);
      if (al) al.innerHTML = '<div class="msg ' + (busys.length ? 'err tv-alert' : nOk ? 'ok' : 'warn') + ' small">' +
        (nOk ? '✅ เพิ่มแล้ว <b>' + nOk + '</b> ป้าย' : 'ไม่มีป้ายที่เพิ่มได้') +
        (busys.length ? ' · ⚠ <b>มีงานนับอยู่ ' + busys.length + ' กอง</b> (' + esc(busys.slice(0, 10).join(', ')) + (busys.length > 10 ? '…' : '') + ')' : '') +
        (nWarn ? ' · ข้ามซ้ำ/รอส่ง ' + nWarn : '') + (nErr ? ' · เลขไม่ถูกต้อง ' + nErr : '') + '</div>';
    }
    if (inp) inp.focus();
  }
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); if (this.value.trim()) one(this.value); } });
  if ($('tagVoidAddBtn')) $('tagVoidAddBtn').onclick = function () { if (inp && inp.value.trim()) one(inp.value); };
  $('tagVoidCam').onclick = function () {
    var last = '';
    openCameraScanner(function (raw) { openTagVoid(); one(checkScan(raw).text || raw); }, { locLabel: 'สแกนป้ายที่ไม่ใช้', onClose: function () { openTagVoid(last); },
      onEach: function (raw) { var r = tagVoidAdd(checkScan(raw).text || raw); if (r.busy) last = '<div class="msg err tv-alert">⚠ <b>กองนี้มีงานนับอยู่</b><br>' + r.html + '</div>'; return r; } });
  };
  tagVoidWireList();
}
function tagVoidWireList() {
  var box = $('tagVoidList'); if (!box) return;
  Array.prototype.forEach.call(box.querySelectorAll('[data-tvdel]'), function (b) { b.onclick = function () { var l = b.getAttribute('data-tvdel'); tagVoidQ(tagVoidQ().filter(function (x) { return x !== l; })); tagVoidRedraw(); }; });
  if ($('tagVoidClr')) $('tagVoidClr').onclick = function () { tagVoidQ([]); tagVoidRedraw(); if ($('tvAlert')) $('tvAlert').innerHTML = ''; };
  if ($('tagVoidGo')) $('tagVoidGo').onclick = tagVoidSubmit;
}
function tagVoidSubmit() {
  if (!S.user) { openUserModal(); return; }
  if (!adminOn()) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)', 3000); return; }
  var rk = tagRoundKey(), q = tagVoidQ(), go = q.filter(function (l) { return tagVoidState(l).cls === 'ok'; }), busy = q.filter(function (l) { return tagVoidState(l).cls === 'err'; });
  if (!go.length) { toast('ไม่มีป้ายที่ยกเลิกได้'); return; }
  openModal('<h3>🧹 ทำเป็นป้ายว่าง ' + go.length + ' ป้าย</h3><p class="small">' + go.map(function (l) { return esc(tagNo(l)); }).join(', ') + '</p>' +
    (busy.length ? '<p class="small" style="color:#c62828">⚠ ข้าม ' + busy.length + ' กองที่มีงานนับอยู่: ' + busy.map(function (l) { return esc(tagNo(l)); }).join(', ') + '</p>' : '') +
    '<p class="small muted">ป้ายยังอยู่ในผัง แต่กลับเป็นป้ายว่าง: ยกเลิก Active (ไม่นับรวมในความคืบหน้า) + ล้างแผนก · เก็บประวัติในชีต TagActiveLog / TagDept</p>' +
    '<input id="tvWhy" class="field" maxlength="200" placeholder="เหตุผล (ไม่บังคับ) เช่น ป้ายไม่ได้ใช้ / กองไม่มีของ" autocomplete="off">' +
    '<div class="actions"><button class="btn danger" id="tvYes">🧹 ทำเป็นป้ายว่าง</button><button class="btn" id="mCancel">กลับ</button></div>');
  $('mCancel').onclick = function () { openTagVoid(); };
  $('tvYes').onclick = function () {
    var b = this; b.disabled = true; b.textContent = 'กำลังล้าง…'; adminTouch();
    api('deactivateTags', rk, go, S.user, ADMIN_PIN, $('tvWhy').value.trim()).then(function (d) {
      KD.tagActive = { rk: rk, map: tagActMerge(rk, d && d.active) }; if (d && d.depts) KD.tagDepts = { rk: rk, map: d.depts };
      var sk = (d && d.skipped) || {}, done = (d && d.done) || [], gone = {}; done.forEach(function (l) { gone[l] = 1; });
      tagVoidQ(tagVoidQ().filter(function (l) { return !gone[l]; }));
      kdCompute.key = null;
      var bad = Object.keys(sk).filter(function (l) { return !gone[l]; });
      beep(!bad.length);
      openTagVoid(bad.length
        ? '<div class="msg err tv-alert">✅ ทำเป็นป้ายว่างแล้ว ' + done.length + ' ป้าย · ⚠ <b>ข้าม ' + bad.length + '</b><ul class="small">' + bad.map(function (l) { return '<li><b>' + esc(tagNo(l)) + '</b> — ' + esc(sk[l]) + '</li>'; }).join('') + '</ul></div>'
        : '<div class="msg ok">✅ ทำเป็นป้ายว่างแล้ว ' + done.length + ' ป้าย</div>');
      renderStockTags(); kdRefreshViews();
    }, function (err) { b.disabled = false; b.textContent = '🧹 ทำเป็นป้ายว่าง'; beep(false); toast(err.message, 4500); });
  };
}
// 🏢 เลือกหลายกองในผัง (แตะทีละกอง / ทั้งแถว / กดค้างแล้วลาก) → กำหนดแผนก
function tagSelWire(card) {
  var grid = $('tagGrid'), bar = $('tagSelBar');
  function S0() { return KD.tagSel || (KD.tagSel = { on: false, row: false, set: {} }); }
  function tiles() { return Array.prototype.slice.call(grid.querySelectorAll('[data-tagno]')); }
  function nSel() { return Object.keys(S0().set).length; }
  function paint() { var st = S0(); tiles().forEach(function (b) { b.classList.toggle('tag-sel', !!(st.on && st.set[b.getAttribute('data-tagno')])); }); grid.classList.toggle('tag-selmode', st.on); drawBar(); }
  function drawBar() {
    var st = S0();
    if (!st.on) { bar.innerHTML = '<button type="button" class="btn small" id="tsOn">🏢 เลือกกอง → กำหนดแผนก' + (adminOn() ? ' / หมายเหตุ / ทำเป็นป้ายว่าง' : '') + '</button>'; $('tsOn').onclick = function () { st.on = true; st.set = {}; paint(); }; return; }
    bar.innerHTML = '<div class="tag-selbox"><div class="small"><b>เลือกแล้ว ' + nSel() + ' กอง</b> <span class="muted">· แตะเพื่อเลือก/เอาออก · กดค้างแล้วลากเพื่อเลือกต่อกัน</span></div>' +
      '<div class="tag-selbtns"><span class="tag-seg"><button type="button" class="tag-chip' + (!st.row ? ' on' : '') + '" id="tsOne">ทีละกอง</button><button type="button" class="tag-chip' + (st.row ? ' on' : '') + '" id="tsRow">ทั้งแถว</button></span>' +
      '<button type="button" class="btn small" id="tsAll">เลือกทั้งหมด</button><button type="button" class="btn small" id="tsClr">ล้าง</button>' +
      '<button type="button" class="btn small primary" id="tsDept"' + (nSel() ? '' : ' disabled') + '>🏢 กำหนดแผนก</button>' +
      (adminOn() ? '<button type="button" class="btn small" id="tsNote"' + (nSel() ? '' : ' disabled') + '>📝 หมายเหตุ (แอดมิน)</button>' +
        '<button type="button" class="btn small danger" id="tsVoid"' + (nSel() ? '' : ' disabled') + '>🧹 ทำเป็นป้ายว่าง (แอดมิน)</button>' : '') +
      '<button type="button" class="btn small" id="tsOff">✕ เสร็จ</button></div></div>';
    $('tsOne').onclick = function () { st.row = false; drawBar(); };
    $('tsRow').onclick = function () { st.row = true; drawBar(); };
    $('tsAll').onclick = function () { tiles().forEach(function (b) { st.set[b.getAttribute('data-tagno')] = 1; }); paint(); };
    $('tsClr').onclick = function () { st.set = {}; paint(); };
    $('tsOff').onclick = function () { st.on = false; st.set = {}; paint(); };
    $('tsDept').onclick = function () { tagDeptPick(Object.keys(st.set)); };
    if ($('tsNote')) $('tsNote').onclick = function () { tagNotePick(Object.keys(st.set)); };
    if ($('tsVoid')) $('tsVoid').onclick = function () { tagSelVoid(Object.keys(st.set)); };
  }
  function rowOf(b) { var top = b.offsetTop; return tiles().filter(function (x) { return Math.abs(x.offsetTop - top) < 4; }); }
  function tap(b) {
    var st = S0(), l = b.getAttribute('data-tagno');
    if (st.row) { var r = rowOf(b), all = r.every(function (x) { return st.set[x.getAttribute('data-tagno')]; }); r.forEach(function (x) { var k = x.getAttribute('data-tagno'); if (all) delete st.set[k]; else st.set[k] = 1; }); }
    else if (st.set[l]) delete st.set[l]; else st.set[l] = 1;
    paint();
  }
  // ลาก: เลือกทุกกองตามลำดับจากกองแรกถึงกองที่นิ้วอยู่ (ลากผ่านทั้งแถว = เลือกทั้งแถว) · เริ่มจากกองที่เลือกไว้แล้ว = ลากเพื่อเอาออก
  var drag = null, lpT = 0, sx = 0, sy = 0, sup = false;
  function tileAt(x, y) { var e = document.elementFromPoint(x, y); e = e && e.closest && e.closest('[data-tagno]'); return e && grid.contains(e) ? e : null; }
  function dragStart(b) {
    var st = S0(); if (!st.on) return;
    var all = tiles(); drag = { all: all, i0: all.indexOf(b), add: !st.set[b.getAttribute('data-tagno')], base: Object.assign({}, st.set) };
    sup = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* ไม่รองรับ */ }
    dragTo(b);
  }
  function dragTo(b) {
    if (!drag || !b) return; var st = S0(), i1 = drag.all.indexOf(b); if (i1 < 0) return;
    st.set = Object.assign({}, drag.base);
    for (var i = Math.min(drag.i0, i1); i <= Math.max(drag.i0, i1); i++) { var k = drag.all[i].getAttribute('data-tagno'); if (drag.add) st.set[k] = 1; else delete st.set[k]; }
    paint();
  }
  function down(x, y, t) { var b = t && t.closest && t.closest('[data-tagno]'); if (!b || !S0().on) return; /* ยังไม่ได้กด 🏢 เลือกกอง → กดค้างไม่เข้าโหมดเลือก (คนชอบกดค้าง) */ sx = x; sy = y; clearTimeout(lpT); lpT = setTimeout(function () { lpT = 0; dragStart(b); }, 380); }
  function move(x, y, e) {
    if (lpT && (Math.abs(x - sx) > 8 || Math.abs(y - sy) > 8)) { clearTimeout(lpT); lpT = 0; }
    if (drag) { if (e.cancelable) e.preventDefault(); dragTo(tileAt(x, y)); }
  }
  function up() { clearTimeout(lpT); lpT = 0; if (drag) { drag = null; setTimeout(function () { sup = false; }, 50); } }
  grid.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (e.touches.length === 1) down(t.clientX, t.clientY, e.target); else up(); }, { passive: true });
  grid.addEventListener('touchmove', function (e) { var t = e.touches[0]; move(t.clientX, t.clientY, e); }, { passive: false });
  grid.addEventListener('touchend', up); grid.addEventListener('touchcancel', up);
  grid.addEventListener('mousedown', function (e) { if (e.button === 0) down(e.clientX, e.clientY, e.target); });
  grid.addEventListener('mousemove', function (e) { if (e.buttons & 1) move(e.clientX, e.clientY, e); else if (drag || lpT) up(); });
  grid.addEventListener('mouseup', up);
  grid.addEventListener('contextmenu', function (e) { if (S0().on || drag || sup) e.preventDefault(); });
  tiles().forEach(function (b) {
    b.onclick = function (e) {
      if (sup) { e.preventDefault(); return; }
      if (S0().on) tap(b); else startCountCell(b.getAttribute('data-tagno'));
    };
  });
  paint();
}
// 🧹 แอดมินเลือกหลายกองในผัง → ทำเป็นป้ายว่าง ไม่มีแผนก พร้อมกันทีเดียว (กองที่มีงานนับอยู่จะเตือนและข้าม)
function tagSelVoid(locs) {
  if (!locs.length) return;
  if (!S.user) { openUserModal(); return; }
  if (!adminOn()) { adminAsk(function () { tagSelVoid(locs); }); return; }
  var rk = tagRoundKey(); if (!rk) { toast('ยังไม่ได้ตั้งรอบนับ', 3000); return; }
  var go = [], busy = [], pend = [];
  locs.forEach(function (l) {
    var st = tagVoidState(l);
    if (st.cls === 'err') busy.push(l);
    else if (st.cls === 'warn') pend.push(l);
    else go.push(l);
  });
  if (!go.length) {
    beep(false);
    openModal('<h3>🧹 ทำเป็นป้ายว่าง</h3>' +
      (busy.length ? '<div class="msg err tv-alert">⚠ <b>ทุกกองที่เลือกมีงานนับอยู่ (' + busy.length + ' กอง) — ล้างไม่ได้ (ลบรายการนับก่อน)</b><br><span class="small">' + esc(busy.slice(0, 40).map(tagNo).join(', ')) + (busy.length > 40 ? ' …' : '') + '</span></div>' : '') +
      (pend.length ? '<div class="msg warn small">⏳ Active ยังส่งไม่ถึงเซิร์ฟเวอร์ ' + pend.length + ' กอง</div>' : '') +
      '<div class="actions"><button type="button" class="btn" id="mCancel">ปิด</button></div>');
    $('mCancel').onclick = closeModal;
    return;
  }
  openModal('<h3>🧹 ทำเป็นป้ายว่าง ' + go.length + ' ป้าย</h3>' +
    '<p class="small">' + esc(go.slice(0, 40).map(tagNo).join(', ')) + (go.length > 40 ? ' …' : '') + '</p>' +
    (busy.length ? '<div class="msg err tv-alert small">⚠ <b>ข้าม ' + busy.length + ' กองที่มีงานนับอยู่</b> (ลบรายการนับก่อน): ' + esc(busy.slice(0, 30).map(tagNo).join(', ')) + (busy.length > 30 ? ' …' : '') + '</div>' : '') +
    (pend.length ? '<p class="small muted">⏳ ข้าม ' + pend.length + ' กองที่ Active ยังส่งไม่ถึงเซิร์ฟเวอร์</p>' : '') +
    '<p class="small muted">ป้ายยังอยู่ในผัง แต่กลับเป็น<b>ป้ายว่าง ไม่มีแผนก</b> (ยกเลิก Active + ล้างแผนก) · เก็บประวัติในชีต TagActiveLog / TagDept</p>' +
    '<input id="tsvWhy" class="field" maxlength="200" placeholder="เหตุผล (ไม่บังคับ) เช่น ป้ายไม่ได้ใช้ / กองไม่มีของ" autocomplete="off">' +
    '<div class="actions"><button type="button" class="btn danger" id="tsvYes">🧹 ทำเป็นป้ายว่าง ' + go.length + ' ป้าย</button><button type="button" class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('tsvYes').onclick = function () {
    var b = this; b.disabled = true; b.textContent = 'กำลังล้าง…'; adminTouch();
    api('deactivateTags', rk, go, S.user, ADMIN_PIN, $('tsvWhy').value.trim()).then(function (d) {
      KD.tagActive = { rk: rk, map: tagActMerge(rk, d && d.active) }; if (d && d.depts) KD.tagDepts = { rk: rk, map: d.depts };
      var sk = (d && d.skipped) || {}, done = (d && d.done) || [], bad = Object.keys(sk).filter(function (l) { return done.indexOf(l) < 0; });
      if (KD.tagSel) { KD.tagSel.on = false; KD.tagSel.set = {}; }
      kdCompute.key = null; closeModal(); beep(!bad.length);
      toast(bad.length ? '✅ ทำเป็นป้ายว่างแล้ว ' + done.length + ' ป้าย · ⚠ ข้าม ' + bad.length + ' ป้ายที่มีงานนับ' : '✅ ทำเป็นป้ายว่างแล้ว ' + done.length + ' ป้าย', 4500);
      renderStockTags(); kdRefreshViews();
    }, function (err) { b.disabled = false; b.textContent = '🧹 ทำเป็นป้ายว่าง ' + go.length + ' ป้าย'; beep(false); toast(err.message, 4500); });
  };
}
// 📝 แอดมินใส่หมายเหตุให้ทุกรายการที่นับแล้วของหลายกองพร้อมกัน (รอบนับปัจจุบัน · ทุกครั้งที่นับ) · ล้างได้
function tagNotePick(locs) {
  if (!locs.length) return;
  if (!S.user) { openUserModal(); return; }
  if (!adminOn()) { toast('เฉพาะแอดมิน — กด 🔒 ที่หัวแอปก่อน', 3000); return; }
  var want = {}; locs.forEach(function (l) { want[l] = 1; });
  var items = stockAllRawItems().filter(function (it) { return want[it.loc] && it.id && !it.pending; }), got = {};
  items.forEach(function (it) { got[it.loc] = 1; });
  var nHas = Object.keys(got).length, nEmpty = locs.length - nHas;
  openModal('<h3>📝 หมายเหตุ · ' + locs.length + ' กอง</h3>' +
    '<div class="small muted">' + locs.slice(0, 40).map(tagNo).map(esc).join(', ') + (locs.length > 40 ? ' …' : '') + '</div>' +
    '<div class="small">จะใส่ให้ <b>' + items.length + '</b> รายการใน <b>' + nHas + '</b> กอง' + (nEmpty ? ' <span class="muted">(อีก ' + nEmpty + ' กองยังไม่มีรายการที่นับ — ไม่มีผล)</span>' : '') + ' · หมายเหตุเดิมจะถูกแทนที่ (ข้อความอื่น เช่นสูตรนับกล่อง คงไว้)</div>' +
    '<label>หมายเหตุ <span class="small muted">(เลือกได้หลายข้อ)</span></label>' + remarkChipsHtml([], '', 'tn') +
    '<div class="actions"><button type="button" class="btn primary" id="tnOk">📝 ใส่หมายเหตุ</button><button type="button" class="btn" id="tnClr">ล้างหมายเหตุ</button><button type="button" class="btn" id="tnX">ปิด</button></div>');
  $('tnX').onclick = closeModal;
  var tnSel = []; remarkChipsBind('tn', tnSel);
  var busy = false;
  function save(note) {
    if (busy) return; if (!items.length) { toast('กองที่เลือกยังไม่มีรายการที่นับ', 3000); return; }
    busy = true; $('tnOk').disabled = $('tnClr').disabled = true; toast('กำลังบันทึก…', 1500);
    api('adminSetCountNotes', locs, note, S.user, ADMIN_PIN, COUNT_REMARKS).then(function (d) {
      if (KD.tagSel) { KD.tagSel.on = false; KD.tagSel.set = {}; }
      closeModal(); beep(true);
      toast((note ? '📝 ใส่หมายเหตุ "' + note + '"' : 'ล้างหมายเหตุ') + ' แล้ว ' + ((d && d.updated) || 0) + ' รายการ · ' + ((d && d.locs) || 0) + ' กอง', 3500);
      loadCountScans(true); renderStockTags();
    }, function (e) { busy = false; if ($('tnOk')) $('tnOk').disabled = $('tnClr').disabled = false; beep(false); toast('บันทึกไม่ได้: ' + e.message, 5000); });
  }
  $('tnOk').onclick = function () {
    var v = remarkJoin(tnSel, $('tnTxt').value);
    if (v === null) { toast('เลือก "อื่นๆ" แล้ว กรุณาพิมพ์หมายเหตุ'); $('tnTxt').focus(); return; }
    if (!v) { toast('ยังไม่ได้เลือกหมายเหตุ'); return; }
    save(v);
  };
  $('tnClr').onclick = function () { save(''); };
}
function tagDeptPick(locs) {
  if (!locs.length) return;
  if (!S.user) { openUserModal(); return; }
  var rk = tagRoundKey(), cur = tagDeptMapNow(), have = {};
  locs.forEach(function (l) { if (cur[l]) have[cur[l]] = (have[cur[l]] || 0) + 1; });
  openModal('<h3>🏢 กำหนดแผนก · ' + locs.length + ' กอง</h3>' +
    '<div class="small muted">' + locs.slice(0, 40).map(tagNo).map(esc).join(', ') + (locs.length > 40 ? ' …' : '') + '</div>' +
    (Object.keys(have).length ? '<div class="small">ตอนนี้: ' + Object.keys(have).map(function (d) { return esc(d) + ' ' + have[d]; }).join(' · ') + '</div>' : '') +
    '<div id="tdList" class="tag-dlist small muted">กำลังโหลดรายชื่อแผนก…</div>' +
    '<div class="kdf-bar"><input id="tdNew" class="field" maxlength="80" placeholder="หรือพิมพ์ชื่อแผนกใหม่" autocomplete="off"><button type="button" class="btn" id="tdAdd">ใช้แผนกนี้</button></div>' +
    '<div class="actions"><button type="button" class="btn" id="tdClr">ล้างแผนก</button><button type="button" class="btn" id="tdX">ปิด</button></div>');
  $('tdX').onclick = closeModal;
  var busy = false;
  function save(dept) {
    if (busy) return; busy = true;
    toast('กำลังบันทึก…', 1500);
    api('setTagDepts', rk, locs, dept, S.user).then(function (d) {
      KD.tagDepts = { rk: rk, map: (d && d.depts) || {} };
      if (KD.tagSel) { KD.tagSel.on = false; KD.tagSel.set = {}; }
      closeModal(); beep(true); toast(dept ? 'กำหนดแผนก ' + dept + ' ให้ ' + locs.length + ' กองแล้ว' : 'ล้างแผนก ' + locs.length + ' กองแล้ว', 3000); renderStockTags();
    }, function (e) { busy = false; beep(false); toast('บันทึกไม่ได้: ' + e.message, 5000); });
  }
  $('tdClr').onclick = function () { save(''); };
  function addNew() { var v = $('tdNew').value.trim(); if (!v) { $('tdNew').focus(); return; } save(v); api('scrapAddDepartment', v, S.user).catch(function () { /* รายชื่อแผนกกลาง: ไม่สำคัญ */ }); }
  $('tdAdd').onclick = addNew;
  $('tdNew').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addNew(); } });
  api('scrapDepartments').then(function (list) {
    var el = $('tdList'); if (!el) return;
    list = (list || []).slice(); Object.keys(cur).forEach(function (l) { if (list.indexOf(cur[l]) < 0) list.push(cur[l]); });
    el.className = 'tag-dlist';
    el.innerHTML = list.length ? list.map(function (d) { return '<button type="button" class="btn small" data-tdp="' + esc(d) + '">' + esc(d) + '</button>'; }).join('') : '<span class="small muted">ยังไม่มีรายชื่อแผนก — พิมพ์ชื่อด้านล่าง</span>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-tdp]'), function (b) { b.onclick = function () { save(b.getAttribute('data-tdp')); }; });
  }, function () { var el = $('tdList'); if (el) el.innerHTML = '<span class="small muted">โหลดรายชื่อแผนกไม่ได้ — พิมพ์ชื่อด้านล่าง</span>'; });
}
// 🖨️ ป้ายกอง: ออกเลขใหม่จากเซิร์ฟเวอร์ (ทะเบียนกลาง แยกตามรอบนับ → ไม่ซ้ำแม้หลายเครื่อง) หรือพิมพ์ซ้ำเลขที่ออกไปแล้ว
function openTagPrint() {
  var rk = tagRoundKey();
  if (!rk) { toast('ยังไม่ได้ตั้งรอบนับ — กด "เริ่มรอบนับ" ก่อน แล้วค่อยสร้างป้าย', 4000); return; }
  openModal('<h3>🖨️ ป้ายเลขกอง + QR · รอบ ' + esc(tagRoundText(rk)) + '</h3>' +
    '<div id="tpHist" class="small muted">กำลังโหลดเลขที่สร้างไปแล้ว…</div>' +
    '<div class="form-grid"><label>สร้างป้ายใหม่ (ใบ) <input id="tpN" class="field" type="number" min="1" max="2000" value="24"></label>' +
    '<label>จำนวนหลัก <input id="tpDig" class="field" type="number" min="1" max="8" value="4"></label>' +
    '<label>ขนาดป้าย <select id="tpCols" class="field"><option value="2">ใหญ่ (2 ใบต่อแถว)</option><option value="3" selected>กลาง (3 ใบต่อแถว)</option><option value="4">เล็ก (4 ใบต่อแถว)</option></select></label></div>' +
    '<p class="small muted">ระบบออกเลขต่อจากเลขล่าสุดของรอบนี้ให้เอง และจดไว้ที่เซิร์ฟเวอร์ ทุกเครื่องเห็นตรงกัน · QR = TAG-' + esc(rk) + '-เลข · เมื่อรอบนี้สร้างป้ายแล้ว ผังกองแสดงเฉพาะป้ายของรอบนี้ (ป้ายรอบก่อนสแกนไม่ได้)</p>' +
    '<details class="small"><summary>พิมพ์ซ้ำ (ป้ายหาย/เสีย)</summary><div class="form-grid"><label>จากเลข <input id="tpRf" class="field" type="number" min="1"></label><label>ถึงเลข <input id="tpRt" class="field" type="number" min="1"></label></div>' +
    '<button class="btn small" id="tpRe">🖨️ พิมพ์ซ้ำ (ไม่ออกเลขใหม่)</button></details>' +
    '<div class="actions"><button class="btn primary" id="tpGo">สร้างป้ายใหม่</button><button class="btn" id="tpX">ปิด</button></div>');
  $('tpX').onclick = closeModal;
  var issued = { last: 0, digits: 0, own: [], prev: [], pk: '' };
  function showHist(ranges, prev, pk) {
    if (prev) { issued.prev = prev; issued.pk = pk || ''; }
    if (ranges.length) { issued.prev = []; issued.pk = ''; } // รอบนี้มีป้ายเองแล้ว → ไม่ใช้ชุดรอบก่อน
    issued.own = ranges;
    issued.last = ranges.reduce(function (m, r) { return Math.max(m, r.to); }, 0);
    issued.digits = ranges.length ? ranges[0].digits : issued.prev.length ? issued.prev[0].digits : 0;
    if (issued.digits) { $('tpDig').value = issued.digits; $('tpDig').disabled = true; store('pda_tag_dig_' + rk, String(issued.digits)); }
    var pd = function (n) { n = String(n); while (n.length < (issued.digits || 4)) n = '0' + n; return n; };
    var li = function (r) { return '• ' + pd(r.from) + '–' + pd(r.to) + ' · ' + esc(r.by) + ' · ' + esc(String(r.at).slice(5, 16)); };
    $('tpHist').innerHTML = (issued.prev.length ? '<b>ตอนนี้ใช้ชุดป้ายรอบก่อน (' + esc(tagRoundText(issued.pk)) + ') ไปก่อน</b> — เมื่อสร้างป้ายของรอบนี้ ผังกองจะแสดงเฉพาะป้ายรอบนี้<br>' + issued.prev.map(li).join('<br>') + '<br>' : '') +
      (ranges.length ? '<b>รอบนี้ (' + esc(tagRoundText(rk)) + ') สร้างไปแล้ว</b><br>' + ranges.map(li).join('<br>') + '<br>' : 'รอบนี้ยังไม่เคยสร้างป้าย<br>') +
      '<b>ถัดไปคือเลข ' + pd(issued.last + 1) + '</b>';
  }
  api('getTagLabels', rk).then(function (d) {
    tagSetRanges(rk, d);
    if ($('tpHist')) showHist((d && d.ranges) || [], (d && d.prev_ranges) || [], d && d.prev_key);
  }, function (e) { if ($('tpHist')) $('tpHist').innerHTML = '<span class="err-text">โหลดทะเบียนป้ายไม่ได้: ' + esc(e.message) + '</span>'; });
  function keyOf(n) { return issued.pk && !issued.own.length && tagInRanges(issued.prev, n) ? issued.pk : rk; }
  function print(a, b, dg) {
    var cols = Number($('tpCols').value) || 3, w = window.open('', '_blank');
    if (!w) { toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาต Pop-up ก่อน', 3500); return; }
    w.document.write('<p style="font-family:sans-serif">กำลังสร้างป้าย…</p>');
    loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js').then(function () {
      var cells = [], rt = tagRoundText(rk);
      for (var n = a; n <= b; n++) {
        var no = String(n); while (no.length < dg) no = '0' + no;
        var kk = keyOf(n), qr = window.qrcode(0, 'M'); qr.addData('TAG-' + kk + '-' + no); qr.make();
        cells.push('<div class="lb"><div class="no">' + no + '</div>' + qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + '<div class="tx">กอง/พาเลท · รอบนับ ' + tagRoundText(kk) + '</div></div>');
      }
      w.document.open();
      w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>ป้ายกอง รอบ ' + rt + ' ' + a + '-' + b + '</title><style>' +
        '@page{size:A4;margin:8mm}body{margin:0;font-family:sans-serif}.g{display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:4mm}' +
        '.lb{border:1px dashed #999;padding:4mm;text-align:center;break-inside:avoid;page-break-inside:avoid}' +
        '.no{font-size:' + (cols >= 4 ? 30 : cols === 3 ? 40 : 56) + 'pt;font-weight:800;line-height:1.1}.lb svg{width:' + (cols >= 4 ? 26 : cols === 3 ? 34 : 46) + 'mm;height:auto;margin:2mm auto;display:block}' +
        '.tx{font-size:9pt;color:#444}@media print{.np{display:none}}</style></head><body>' +
        '<div class="np" style="padding:8px"><button onclick="window.print()" style="font-size:16px;padding:6px 14px">🖨️ พิมพ์</button> ป้าย ' + cells.length + ' ใบ · รอบนับ ' + rt + '</div>' +
        '<div class="g">' + cells.join('') + '</div><script>setTimeout(function(){window.print()},400)<\/script></body></html>');
      w.document.close();
    }, function () { w.close(); toast('โหลดตัวสร้าง QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
  }
  $('tpGo').onclick = function () {
    var n = Math.floor(Number($('tpN').value)), dg = Math.max(1, Math.min(8, Number($('tpDig').value) || 4));
    if (!(n >= 1 && n <= 2000)) { toast('จำนวนป้าย 1–2000 ใบต่อครั้ง (สร้างเพิ่มได้อีกเรื่อยๆ เลขต่อกันไป)', 3500); return; }
    var btn = this; btn.disabled = true; btn.textContent = 'กำลังออกเลข…';
    api('issueTagLabels', rk, n, dg, S.user || '').then(function (d) {
      store('pda_tag_dig_' + rk, String(d.digits)); showHist(d.ranges || []);
      if (KD.tagRanges && KD.tagRanges.rk === rk) KD.tagRanges.ranges = d.ranges || []; // ผังกองแสดงป้ายใหม่ทันที
      renderStockTags();
      btn.disabled = false; btn.textContent = 'สร้างป้ายใหม่';
      print(d.from, d.to, d.digits);
      toast('ออกเลขป้าย ' + d.from + '–' + d.to + ' แล้ว', 3000);
    }, function (e) { btn.disabled = false; btn.textContent = 'สร้างป้ายใหม่'; toast('ออกเลขไม่ได้: ' + e.message, 4000); });
  };
  $('tpRe').onclick = function () {
    var a = Math.floor(Number($('tpRf').value)), b = Math.floor(Number($('tpRt').value));
    if (!(a >= 1) || !(b >= a)) { toast('ช่วงเลขไม่ถูกต้อง'); return; }
    var mx = issued.own.length ? issued.last : issued.prev.reduce(function (m, r) { return Math.max(m, r.to); }, 0);
    if (b > mx) { toast('พิมพ์ซ้ำได้เฉพาะเลขที่ออกไปแล้ว (ถึง ' + mx + ')', 3500); return; }
    print(a, b, issued.digits || 4);
  };
}
function pubJobCode(text) {
  var t = normalizeScan(text).toUpperCase().replace(/\s+/g, '');
  if (!t) return null;
  if (/^PUB-[A-Z0-9][A-Z0-9_-]{0,30}$/.test(t)) return t;
  return /^[A-Z0-9][A-Z0-9_-]{0,30}$/.test(t) ? 'PUB-' + t : null; // พิมพ์เฉพาะเลขงาน → เติม PUB- ให้
}
function pubKey(part, lot) { return String(part || '').toUpperCase() + '|' + String(lot || '').toUpperCase(); }
function pubCompute() {
  var K = {}, A = {}, jobs = {};
  KD.pub.forEach(function (r) {
    if (whSkipped(r[7])) return;
    var k = pubKey(r[1], r[2]), e = K[k] || (K[k] = { part: r[1], lot: r[2], q: 0, unit: r[4], name: r[5], wh: r[7] });
    e.q += Number(r[3]) || 0;
  });
  stockAllItems().forEach(function (it) {
    if (!isPubLoc(it.loc) || isTestUser(it.by)) return;
    var k = pubKey(it.part, it.lot), q = kdNum(it.qty);
    var e = A[k] || (A[k] = { part: it.part, lot: it.lot, q: 0, unit: it.unit, jobs: {} });
    if (q != null) e.q += q; e.jobs[it.loc] = 1;
    var j = jobs[it.loc] || (jobs[it.loc] = { loc: it.loc, n: 0, by: {}, items: [] });
    j.n++; j.by[it.by] = 1; j.items.push(it);
  });
  stockOutsActive().forEach(function (o) {   // ตัดยอดออกหลังนับ (งาน Public)
    if (!isPubLoc(o.loc)) return;
    var e = A[pubKey(o.part, o.lot)]; if (e) { e.q = Math.round((e.q - o.q) * 1e6) / 1e6; e.out = (e.out || 0) + o.q; }
  });
  var rows = Object.keys(K).concat(Object.keys(A).filter(function (k) { return !K[k]; })).map(function (k) {
    var kk = K[k], aa = A[k];
    var st = !aa ? 'todo' : !kk ? 'extra' : kdQtyEq(kk.q, aa.q) ? 'ok' : 'diff';
    return { key: k, k: kk || null, a: aa || null, st: st };
  });
  return { K: K, A: A, jobs: jobs, rows: rows };
}
// ===== คลังที่ไม่ต้องนับสต๊อก (แอดมินเลือก · เก็บในชีต Heights kind 'skip' ใช้ร่วมทุกเครื่อง) =====
// ผล: ไม่นับยอด Kingdee ของคลังนั้นใน Dashboard / ผังนับสต๊อก / Public area · ช่องที่มีแต่ของคลังนั้นไม่ต้องนับ
function whSkipKey(w) { var c = whCk(w); return c ? c[0] : String(w || '').trim().toUpperCase().slice(0, 60); }
function whSkipped(w) { return !!w && !!(HT.skip || {})[whSkipKey(w)]; }
function whSkipSig() { return Object.keys(HT.skip || {}).sort().join(','); }
var WSK = { open: false, sel: null };
function whSkipList() {
  var o = {}; whNames().forEach(function (w) { o[w] = 1; });
  KD.pub.concat(KD.pubX || []).forEach(function (r) { if (r[7]) o[r[7]] = 1; });
  return Object.keys(o).sort(function (a, b) { return whCkNum(a) - whCkNum(b) || (kdPubWhShort(a) < kdPubWhShort(b) ? -1 : 1); });
}
function whSkipBoxHtml() {
  var n = Object.keys(HT.skip || {}).length, names = whSkipList().filter(whSkipped).map(kdPubWhShort);
  var head = '<summary>🚫 <b>คลังที่ไม่ต้องนับ</b> ' + (n ? '<b>' + n + '</b> คลัง: ' + esc(names.join(', ')) : '<span class="muted">— นับทุกคลัง</span>') + '</summary>';
  if (!WSK.open) return '<details class="kdp sdb-skip" id="wskD">' + head + '</details>';
  var parts = {}; KD.rows.concat(KD.pub, KD.pubX || []).forEach(function (r) { var w = r[7]; if (!w) return; (parts[w] = parts[w] || {})[r[1]] = 1; });
  var sel = WSK.sel || (WSK.sel = {}); if (!WSK.init) { whSkipList().forEach(function (w) { sel[w] = whSkipped(w); }); WSK.init = true; }
  return '<details class="kdp sdb-skip" id="wskD" open>' + head +
    '<div class="small muted">ติ๊กคลังที่<b>ไม่ต้องนับ</b> → ยอด Kingdee ของคลังนั้นจะไม่นำมาคิดใน Dashboard / ผังนับสต๊อก / Public area และช่องที่มีแต่ของคลังนั้นจะไม่ต้องนับ · ใช้ร่วมกันทุกเครื่อง (ต้องเข้าโหมดแอดมิน 🔒)</div>' +
    '<div class="sdb-skip-list">' + whSkipList().map(function (w) {
      var np = parts[w] ? Object.keys(parts[w]).length : 0;
      return '<label class="sdb-skip-i"><input type="checkbox" data-wsk="' + esc(w) + '"' + (sel[w] ? ' checked' : '') + '> ' + esc(whIcon(w) + ' ' + kdPubWhShort(w)) + ' <span class="small muted">' + (np ? np + ' พาร์ท' : 'ไม่มีของ') + '</span></label>';
    }).join('') + '</div>' +
    '<div class="actions"><button type="button" class="btn primary small" id="wskSave">💾 บันทึก</button><button type="button" class="btn small" id="wskReset">คืนค่า</button></div></details>';
}
function bindWhSkipBox() {
  var d = $('wskD'); if (!d) return;
  d.addEventListener('toggle', function () { if (WSK.open !== d.open) { WSK.open = d.open; WSK.init = false; WSK.sel = null; renderStockDash(); } });
  Array.prototype.forEach.call(d.querySelectorAll('[data-wsk]'), function (b) { b.onchange = function () { WSK.sel[b.getAttribute('data-wsk')] = b.checked; }; });
  if ($('wskReset')) $('wskReset').onclick = function () { WSK.init = false; WSK.sel = null; renderStockDash(); };
  if ($('wskSave')) $('wskSave').onclick = function () {
    var pin = adminOn() ? ADMIN_PIN : ''; if (!pin) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)', 3000); return; } adminTouch();
    var add = [], rem = [];
    Object.keys(WSK.sel || {}).forEach(function (w) { var k = whSkipKey(w), on = !!WSK.sel[w], was = !!(HT.skip || {})[k]; if (on && !was && add.indexOf(k) < 0) add.push(k); if (!on && was && rem.indexOf(k) < 0) rem.push(k); });
    if (!add.length && !rem.length) { toast('ไม่มีอะไรเปลี่ยน'); return; }
    var b = this; b.disabled = true;
    (add.length ? api('setHeights', 'skip', add, 1, S.user || '', pin) : Promise.resolve(null)).then(function (d1) {
      return rem.length ? api('setHeights', 'skip', rem, '', S.user || '', pin) : d1;
    }).then(function (d2) {
      htApply(d2); kdCompute.key = null; WSK.init = false; WSK.sel = null; beep(true);
      toast('บันทึกคลังที่ไม่ต้องนับแล้ว (' + Object.keys(HT.skip || {}).length + ' คลัง)', 3000); renderStockDash();
    }, function (err) { b.disabled = false; beep(false); toast(err.message, 3500); });
  };
}
// ===== Dashboard นับสต๊อก: ยอดรวมต่อพาร์ท (รวมทุก Lot · ทุกช่อง · Public area ทุกคลัง) เทียบกับยอดที่นับได้ในรอบนี้ =====
// นับได้ = รวมทุกช่อง + งาน Public (PUB-) + กอง (TAG-) · ช่องที่นับซ้ำใช้ยอดครั้งล่าสุดของช่องนั้น (ไม่บวกซ้ำ)
var SDB = { on: false, cust: store('pda_sdb_cust') === '1', f: store('pda_sdb_f') || 'all', q: '', n: 60, sort: store('pda_sdb_sort') || 'diff', tv: store('pda_sdb_tv') === '1' };
// โหมด TV ของ Dashboard: เต็มจอ ซ่อนหัวแอป/ตั้งค่า · จอกว้างแบ่ง 2 คอลัมน์ (ความคืบหน้า | ยอดรวมต่อพาร์ท) · อัปเดตเองตามการซิงก์
function sdbTvOn() { return SDB.tv && SDB.on && S.view === 'stock'; }
function sdbTvApply(fs) {
  var on = sdbTvOn(), b = document.body; b.classList.toggle('sdb-tv', on);
  b.style.setProperty('--tv-zoom', (Number(store('pda_tv_zoom') || 100) / 100).toString());
  if (fs && on && document.documentElement.requestFullscreen && !document.fullscreenElement) { try { document.documentElement.requestFullscreen().catch(function () {}); } catch (e) { /* ไม่รองรับ (iPhone) */ } }
  if (!on && document.fullscreenElement && document.exitFullscreen && !stkTvOn()) { try { document.exitFullscreen(); } catch (e2) { /* ignore */ } }
}
function sdbClock() { var d = new Date(), z = function (n) { return ('0' + n).slice(-2); }; return z(d.getHours()) + ':' + z(d.getMinutes()); }
setInterval(function () { sdbTvApply(false); var c = $('sdbClock'); if (c) c.textContent = sdbClock(); }, 1000);
var SDB_ST = { todo: ['○', 'ยังไม่นับ'], short: ['🔻', 'ขาด'], over: ['🔺', 'เกิน'], ok: ['✅', 'ตรง'] };
// แยกยอดตามคลัง (breakdown ในตาราง Dashboard)
function sdbW(m, w, q) { var k = w ? kdPubWhShort(w) : 'ไม่ระบุคลัง'; m[k] = (m[k] || 0) + q; }
// ยอดต่อ Location / กอง / งาน Public ของพาร์ท (แตะแถวย่อยใน breakdown → ดูว่าอยู่ช่องไหน / พาเลทเลขอะไร)
function sdbL(e, loc, wh, k, a) {
  var w = wh ? kdPubWhShort(wh) : 'ไม่ระบุคลัง', key = loc === 'Public area' ? 'Public area|' + w : loc;
  var o = e.lc[key] || (e.lc[key] = { loc: loc, w: w, k: 0, a: 0, c: 0 });
  o.k += k; o.a += a; if (a) o.c = 1;
}
function sdbLocName(o) { return o.loc === 'Public area' ? 'Public area' : isTagLoc(o.loc) ? '🏷 พาเลท ' + tagNo(o.loc) + tagDeptTag(o.loc, true) : isPubLoc(o.loc) ? '📋 ' + virtName(o.loc) : '📍 ' + o.loc; }
function sdbLocsHtml(e, w, cols) {
  var dfc = function (d) { return '<b class="' + (kdQtyEq(d, 0) ? 'sdb-ok' : d < 0 ? 'sdb-short' : 'sdb-over') + '">' + (d > 0 ? '+' : '') + kdFmt(d) + '</b>'; };
  var L = Object.keys(e.lc || {}).map(function (k) { return e.lc[k]; }).filter(function (o) { return (!w || o.w === w) && (o.k || o.c); })
    .sort(function (a, b) { return Math.abs(b.a - b.k) - Math.abs(a.a - a.k) || (a.loc < b.loc ? -1 : 1); });
  var body = L.length ? '<table class="sdb-loc-t"><thead><tr><th>📍 อยู่ที่ (' + esc(e.part) + ')</th><th class="num">Kingdee</th><th class="num">นับได้</th><th class="num">Diff</th></tr></thead><tbody>' +
    L.map(function (o) {
      return '<tr><td>' + esc(sdbLocName(o)) + ((!w || o.loc === 'Public area') && !isVirtLoc(o.loc) ? '<div class="muted small">' + esc(o.w) + '</div>' : '') + '</td>' +
        '<td class="num">' + (o.k ? kdFmt(o.k) : '<span class="sdb-z">–</span>') + '</td><td class="num">' + (o.c ? kdFmt(o.a) : '<span class="sdb-z">–</span>') + '</td><td class="num">' + (o.c || o.k ? dfc(o.a - o.k) : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="muted small">ไม่มีข้อมูลช่อง</div>';
  return '<tr class="sdb-sub"><td colspan="' + cols + '">' + body + '</td></tr>';
}
function sdbLocWh(loc) {
  if (isPubLoc(loc)) return 'Public area (งาน)'; if (isTagLoc(loc)) return 'กอง / พาเลท';
  if (whOf(loc)) return whOf(loc);
  if (sdbLocWh.n !== KD.rows) { sdbLocWh.n = KD.rows; sdbLocWh.m = {}; KD.rows.forEach(function (r) { if (r[7] && !sdbLocWh.m[r[0]]) sdbLocWh.m[r[0]] = r[7]; }); } // ช่องที่ไม่ได้ผูกคลัง → คลังตาม Kingdee ของช่องนั้น
  return sdbLocWh.m[loc] || '';
}
function stkDashCompute() {
  var items = stockAllItems(), xs = KD.pub.concat(KD.pubX || []);
  var key = [stockOutsSig(), KD.rows.length, xs.length, KD.snapshotAt, KD.countItemsSig, KD.countItemsLoadedAt, items.length, S.countRecent.length, JSON.stringify((KD.count && KD.count.adopt) || {}), whSkipSig(), nocntSig(), SDB.cust ? 'c1' : 'c0'].join('|');
  if (stkDashCompute.key === key && stkDashCompute.v) return stkDashCompute.v;
  var P = {};
  function g(part) {
    var k = String(part || '').trim().toUpperCase(); if (!k) return null;
    return P[k] || (P[k] = { part: k, name: '', spec: '', unit: '', kLoc: 0, kPub: 0, aLoc: 0, aPub: 0, aTag: 0, n: 0, locs: {}, clocs: {}, whs: {}, kw: {}, aw: {}, lc: {} });
  }
  function meta(e, r) { if (!e.name) e.name = r[5] || ''; if (!e.spec) e.spec = r[6] || ''; if (!e.unit) e.unit = r[4] || ''; if (r[7]) e.whs[r[7]] = 1; }
  var xb = kdCompute().bins; function npl(loc) { return locNoCount(loc) && !(xb[loc] && xb[loc].outPlan); } // ไม่นับ และไม่มีใครนับนอกผัง
  KD.rows.forEach(function (r) {
    if (r[0] === 'Public area' || !LOCATION_SET[r[0]] || whSkipped(r[7]) || npl(r[0])) return;
    var e = g(r[1]); if (!e) return; e.kLoc += Number(r[3]) || 0; e.locs[r[0]] = 1; meta(e, r); sdbW(e.kw, r[7], Number(r[3]) || 0); sdbL(e, r[0], r[7], Number(r[3]) || 0, 0);
  });
  xs.forEach(function (r) { if (whSkipped(r[7])) return; var e = g(r[1]); if (!e) return; e.kPub += Number(r[3]) || 0; meta(e, r); sdbW(e.kw, r[7], Number(r[3]) || 0); sdbL(e, 'Public area', r[7], Number(r[3]) || 0, 0); });
  items.forEach(function (it) {
    if (isTestUser(it.by) || whSkipped(whOf(it.loc)) || npl(it.loc)) return; // ช่องที่กำหนดเป็นคลังที่ไม่ต้องนับ (นับนอกผัง → รวมด้วย)
    var q = kdNum(it.qty), e = g(it.part); if (q == null || !e) return;
    if (isPubLoc(it.loc)) e.aPub += q; else if (isTagLoc(it.loc)) e.aTag += q; else e.aLoc += q;
    sdbW(e.aw, sdbLocWh(it.loc), q); sdbL(e, it.loc, sdbLocWh(it.loc), 0, q);
    e.n++; if (!isVirtLoc(it.loc)) e.clocs[it.loc] = 1; if (!e.unit) e.unit = it.unit || '';
  });
  stockOutsActive(items).forEach(function (o) {   // ตัดยอดออกหลังนับ
    if (whSkipped(whOf(o.loc)) || npl(o.loc)) return;
    var e = g(o.part); if (!e) return;
    if (isPubLoc(o.loc)) e.aPub -= o.q; else if (isTagLoc(o.loc)) e.aTag -= o.q; else e.aLoc -= o.q;
    sdbW(e.aw, sdbLocWh(o.loc), -o.q); sdbL(e, o.loc, sdbLocWh(o.loc), 0, -o.q);
    e.out = (e.out || 0) + o.q;
  });
  var nCust = 0;
  var rows = Object.keys(P).map(function (k) {
    var e = P[k]; e.k = e.kLoc + e.kPub; e.a = e.aLoc + e.aPub + e.aTag; e.diff = e.a - e.k;
    e.st = !e.n ? 'todo' : kdQtyEq(e.k, e.a) ? 'ok' : e.a < e.k ? 'short' : 'over';
    e.cust = isCustPart(e); if (e.cust) nCust++;
    return e;
  }).filter(function (e) { return SDB.cust || !e.cust; }); // ค่าเริ่มต้น: ไม่รวมพาร์ทลูกค้า (คลัง CK003 Customer Supplied)
  var v = { rows: rows, nCust: nCust, cnt: { all: rows.length, todo: 0, short: 0, over: 0, ok: 0 }, k: 0, a: 0 };
  rows.forEach(function (e) { v.cnt[e.st]++; v.k += e.k; v.a += e.a; });
  stkDashCompute.key = key; stkDashCompute.v = v; return v;
}
// พาร์ทลูกค้า (ลูกค้าส่งมา): Kingdee อยู่คลัง CK003 Customer Supplied · ไม่มีใน Kingdee → ดูคลังตั้งต้นใน BOM
function isCustPart(e) {
  var ws = Object.keys(e.whs || {});
  if (ws.length) return ws.some(function (w) { var c = whCk(w); return (c && c[0] === 'CK003') || /customer/i.test(w); });
  return /customer/i.test((bomInfo(e.part) || {}).wh || '');
}
function stkDashRows(v) {
  var q = SDB.q.trim().toUpperCase().split(/\s+/).filter(String);
  var rows = v.rows.filter(function (e) {
    if (SDB.f !== 'all' && (SDB.f === 'bad' ? !(e.st === 'short' || e.st === 'over') : e.st !== SDB.f)) return false;
    if (!q.length) return true;
    var hay = (e.part + ' ' + e.name + ' ' + e.spec + ' ' + Object.keys(e.whs).join(' ')).toUpperCase();
    return q.every(function (w) { return hay.indexOf(w) >= 0; });
  });
  if (SDB.sort === 'proc') rows.forEach(function (e) { e.proc = bomProc(e.part); });
  if (SDB.sort === 'specg') { // ผลรวมของพาร์ทที่ Spec เดียวกัน (หน่วยเดียวกัน) · รวมจากทุกพาร์ท ไม่ขึ้นกับตัวกรองสถานะ
    var G = sdbSpecGroups(v);
    rows.forEach(function (e) { e.sg = G[sdbSpecKey(e)]; });
    return rows.sort(function (a, b) {
      var x = a.sg, y = b.sg;
      if (x !== y) return (x.spec ? 0 : 1) - (y.spec ? 0 : 1) || (x.nc ? 0 : 1) - (y.nc ? 0 : 1) || Math.abs(y.nc ? y.diff : y.k) - Math.abs(x.nc ? x.diff : x.k) || (x.key < y.key ? -1 : 1);
      return (a.n ? 0 : 1) - (b.n ? 0 : 1) || Math.abs(b.n ? b.diff : b.k) - Math.abs(a.n ? a.diff : a.k) || (a.part < b.part ? -1 : 1);
    });
  }
  function byTxt(f) { return function (a, b) { var x = String(a[f] || ''), y = String(b[f] || ''); return (x ? 0 : 1) - (y ? 0 : 1) || x.localeCompare(y, 'th', { numeric: true, sensitivity: 'base' }) || (a.part < b.part ? -1 : 1); }; } // ว่างไว้ท้าย
  return rows.sort(SDB.sort === 'part' ? function (a, b) { return a.part < b.part ? -1 : 1; }
    : SDB.sort === 'name' ? byTxt('name') : SDB.sort === 'spec' ? byTxt('spec')
    : SDB.sort === 'proc' ? function (a, b) { return a.proc[0] - b.proc[0] || byTxt('name')(a, b); }
    : SDB.sort === 'k' ? function (a, b) { return b.k - a.k || (a.part < b.part ? -1 : 1); }
    : function (a, b) { return (a.n ? 0 : 1) - (b.n ? 0 : 1) || Math.abs(b.n ? b.diff : b.k) - Math.abs(a.n ? a.diff : a.k) || (a.part < b.part ? -1 : 1); }); // นับแล้วขึ้นก่อน (Diff มากสุด) แล้วค่อยยังไม่นับ
}
// ขั้นตอนผลิตจาก BOM (Default Issuing Warehouse = คลังที่รอเข้าขั้นตอนถัดไป) → [ลำดับ, ป้ายสั้น] · ไม่มีใน BOM ไว้ท้าย
var BOM_PROC = [['Raw Material', 'วัตถุดิบ'], ['Purchased parts', 'ของซื้อ'], ['Customer Supplied', 'ลูกค้าส่งมา'], ['Waiting Stamping', 'รอปั๊ม'], ['Waiting Bending', 'รอพับ'],
  ['Waiting Welding', 'รอเชื่อม'], ['Waiting Outsourcing', 'รอส่งนอก'], ['After Plating', 'ชุบแล้ว'], ['Waiting Powder Coating', 'รอพ่นสี'], ['Waiting CNC', 'รอ CNC'],
  ['Waiting Assembly', 'รอประกอบ'], ['Automobile Semi-finished Product Warehouse-Waiting Packaging', 'รอแพ็ค Auto'], ['Electric Semi-finished Product Warehouse-Waiting Packaging', 'รอแพ็ค ไฟฟ้า'],
  ['Aluminum Die Casting Semi-Finished Product Warehouse-Waiting Packaging', 'รอแพ็ค ADC'], ['Waiting Packaging', 'รอแพ็ค']];
function bomProc(code) {
  var wh = (bomInfo(code) || {}).wh || '';
  if (wh) for (var i = 0; i < BOM_PROC.length; i++) if (wh.indexOf(BOM_PROC[i][0]) >= 0) return [i, BOM_PROC[i][1]];
  return wh ? [BOM_PROC.length, wh] : [BOM_PROC.length + 1, ''];
}
function sdbNewTag(e) { var o = SDB.newPer && SDB.newPer[e.part]; return o ? ' <span class="sdb-newb" title="นับเพิ่มล่าสุด ' + esc(o.last) + '">🆕 ' + (o.q >= 0 ? '+' : '') + kdFmt(o.q) + '</span>' : ''; }
function sdbProcTag(e) { return SDB.sort === 'proc' && e.proc && e.proc[1] ? ' <span class="sdb-proc">' + esc(e.proc[1]) + '</span>' : ''; }
function sdbSortOpts() { return '<option value="diff"' + (SDB.sort === 'diff' ? ' selected' : '') + '>เรียง: Diff มากสุด</option><option value="k"' + (SDB.sort === 'k' ? ' selected' : '') + '>เรียง: ยอด Kingdee มากสุด</option><option value="part"' + (SDB.sort === 'part' ? ' selected' : '') + '>เรียง: รหัส</option><option value="name"' + (SDB.sort === 'name' ? ' selected' : '') + '>เรียง: ชื่อพาร์ท</option><option value="spec"' + (SDB.sort === 'spec' ? ' selected' : '') + '>เรียง: Spec</option><option value="proc"' + (SDB.sort === 'proc' ? ' selected' : '') + '>เรียง: ขั้นตอน (BOM)</option><option value="specg"' + (SDB.sort === 'specg' ? ' selected' : '') + '>จัดกลุ่ม: Spec เดียวกัน (ผลรวม)</option>'; }
function sdbCompact() { return !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches); }
// ===== ผลรวมตาม Spec (พาร์ทต่างรหัสแต่ Spec เดียวกัน) =====
function sdbSpecOf(e) { return String(e.spec || kdSpecOf(e.part) || '').trim(); }
function sdbSpecKey(e) { return sdbSpecOf(e).toUpperCase().replace(/\s+/g, '') + '|' + String(e.unit || '').toUpperCase(); }
function sdbSpecGroups(v) {
  if (sdbSpecGroups.v === v && sdbSpecGroups.g) return sdbSpecGroups.g;
  var G = {};
  v.rows.forEach(function (e) {
    var key = sdbSpecKey(e), g = G[key] || (G[key] = { key: key, spec: sdbSpecOf(e), unit: e.unit || '', parts: [], k: 0, a: 0, nc: 0 });
    g.parts.push(e.part); (g.rows || (g.rows = [])).push(e); g.k += e.k; g.a += e.a; if (e.n) g.nc++;
  });
  Object.keys(G).forEach(function (k) { var g = G[k]; g.diff = g.a - g.k; g.st = !g.nc ? 'todo' : kdQtyEq(g.k, g.a) ? 'ok' : g.a < g.k ? 'short' : 'over'; });
  sdbSpecGroups.v = v; sdbSpecGroups.g = G; return G;
}
function sdbGroupHtml(g, no) {
  var head = '<span class="kd-spec">' + (g.spec ? esc(g.spec) : 'ไม่มี Spec') + '</span> <span class="sdb-gn">' + g.parts.length + ' พาร์ท' + (g.nc < g.parts.length ? ' · นับแล้ว ' + g.nc : '') + '</span>';
  var df = g.nc ? '<b>' + (g.diff > 0 ? '+' : '') + kdFmt(g.diff) + '</b>' : '<span class="sdb-z">–</span>';
  if (sdbCompact()) return '<tr class="sdb-grp sdbg-' + g.st + (SDB.open === 'G:' + g.key ? ' sdb-open' : '') + '" data-sdbg="' + esc(g.key) + '"><td class="sdb-no">' + (no ? '<b>' + no + '</b>' : 'Σ') + '</td><td class="sdb-part">' + head + '</td><td class="num sdb-tot">' + kdFmt(g.k) + '</td>' + sdbCmpTd(sdbCmpGrp(g), g.k) + '<td class="num sdb-tot">' + (g.nc ? kdFmt(g.a) : '<span class="sdb-z">–</span>') + '</td>' +
    '<td class="num sdb-diff">' + df + '<div class="sdb-unit">' + esc(g.unit) + ' ' + SDB_ST[g.st][0] + '</div></td></tr>';
  return '<tr class="sdb-grp sdbg-' + g.st + (SDB.open === 'G:' + g.key ? ' sdb-open' : '') + '" data-sdbg="' + esc(g.key) + '"><td class="sdb-no">' + (no ? '<b>' + no + '</b>' : 'Σ') + '</td><td colspan="4" class="sdb-part">' + head + '</td><td class="num sdb-tot">' + kdFmt(g.k) + '</td>' + sdbCmpTd(sdbCmpGrp(g), g.k) + '<td colspan="3"></td>' +
    '<td class="num sdb-tot">' + (g.nc ? kdFmt(g.a) : '<span class="sdb-z">–</span>') + '</td><td class="num sdb-diff">' + df + '</td><td class="sdb-unit">' + esc(g.unit) + '</td><td colspan="2"><span class="sdb-pill sdb-pill-' + g.st + '">' + SDB_ST[g.st][1] + '</span></td></tr>';
}
// แตะแถวพาร์ท / หัวกลุ่ม Σ → breakdown: พาร์ท Spec เดียวกันแยกตาม Process (Material code) + ยอดของพาร์ทนี้แยกตามคลัง
function sdbProcOf(e) { var p = bomProc(e.part); return [p[0], p[1] || kdPubWhShort(Object.keys(e.whs)[0] || '') || '—']; }
function sdbDetailRow(e, g) {
  if (!g) { var v = stkDashCompute(); g = sdbSpecGroups(v)[sdbSpecKey(e)]; }
  var dfc = function (d, has) { return has ? '<b class="' + (kdQtyEq(d, 0) ? 'sdb-ok' : d < 0 ? 'sdb-short' : 'sdb-over') + '">' + (d > 0 ? '+' : '') + kdFmt(d) + '</b>' : '<span class="sdb-z">–</span>'; };
  var list = (g && g.spec ? g.rows : [e]).slice().sort(function (a, b) { return sdbProcOf(a)[0] - sdbProcOf(b)[0] || (a.part < b.part ? -1 : 1); });
  var unit = esc((e || list[0]).unit || '');
  var h = '<div class="sdb-bd-h">⚙ แยกตาม Process (Material code)' + (g && g.spec ? ' · Spec <span class="kd-spec">' + esc(g.spec) + '</span>' : '') + '</div>' +
    '<table class="sdb-bd-t sdb-bd-proc"><thead><tr><th>Process / Material code</th><th class="num">Kingdee</th><th class="num">นับได้</th><th class="num">Diff</th></tr></thead><tbody>' +
    list.map(function (x) {
      return '<tr data-sdbsub="' + esc(x.part) + '" class="' + (e && x.part === e.part ? 'cur' : '') + (SDB.sub === x.part ? ' sub-open' : '') + '"><td><span class="sdb-proc">' + esc(sdbProcOf(x)[1]) + '</span><div class="mono">' + esc(x.part) + '</div></td><td class="num">' + kdFmt(x.k) + '</td><td class="num">' + (x.n ? kdFmt(x.a) : '<span class="sdb-z">–</span>') + '</td><td class="num">' + dfc(x.diff, x.n) + '</td></tr>' + (SDB.sub === x.part ? sdbLocsHtml(x, '', 4) : '');
    }).join('') +
    (list.length > 1 ? '<tr class="sum"><td>Σ รวม ' + list.length + ' code</td><td class="num">' + kdFmt(g.k) + '</td><td class="num">' + (g.nc ? kdFmt(g.a) : '–') + '</td><td class="num">' + dfc(g.diff, g.nc) + '</td></tr>' : '') +
    '</tbody></table>';
  if (e) {
    var ws = {}; Object.keys(e.kw).concat(Object.keys(e.aw)).forEach(function (w) { ws[w] = 1; });
    var wl = Object.keys(ws).sort(function (a, b) { return Math.abs((e.aw[b] || 0) - (e.kw[b] || 0)) - Math.abs((e.aw[a] || 0) - (e.kw[a] || 0)); });
    if (wl.length) h += '<div class="sdb-bd-h">🏭 ' + esc(e.part) + ' แยกตามคลัง</div><table class="sdb-bd-t sdb-bd-wh"><thead><tr><th>คลัง</th><th class="num">Kingdee</th><th class="num">นับได้</th><th class="num">Diff</th></tr></thead><tbody>' +
      wl.map(function (w) { var k = e.kw[w] || 0, a = e.aw[w] || 0; return '<tr data-sdbsw="' + esc(w) + '"' + (SDB.subw === w ? ' class="sub-open"' : '') + '><td>' + esc(w) + '</td><td class="num">' + (k ? kdFmt(k) : '<span class="sdb-z">–</span>') + '</td><td class="num">' + (w in e.aw ? kdFmt(a) : '<span class="sdb-z">–</span>') + '</td><td class="num">' + dfc(a - k, e.n) + '</td></tr>' + (SDB.subw === w ? sdbLocsHtml(e, w, 4) : ''); }).join('') + '</tbody></table>';
  }
  return '<tr class="sdb-bd-row"><td colspan="' + ((sdbCompact() ? 5 : 14) + (SDB.cmp ? 1 : 0)) + '"><div class="sdb-bd">' + h + '<div class="sdb-bd-u muted small">หน่วย ' + unit + ' · แตะ code / คลัง เพื่อดูว่าอยู่ช่องไหน · แตะแถวพาร์ทอีกครั้งเพื่อปิด</div></div></td></tr>';
}
function sdbRowsHtml(rows) {
  var last = null, gi = 0, ci = 0, grp = SDB.sort === 'specg';
  return rows.map(function (e, i) {
    var h = '';
    if (grp && e.sg && e.sg !== last) { last = e.sg; gi++; ci = 0; h = sdbGroupHtml(e.sg, gi); if (SDB.open === 'G:' + e.sg.key) h += sdbDetailRow(null, e.sg); }
    ci++; // จัดกลุ่ม Spec: หัวกลุ่ม = 1, 2, … · ลูกในกลุ่ม = 1.1, 1.2, …
    return h + stkDashRowHtml(e, i, grp && e.sg ? gi + '.' + ci : null) + (SDB.open === e.part ? sdbDetailRow(e, null) : '');
  }).join('');
}
// Spec งาน: บรรทัดของตัวเองใต้ชื่อ (Kingdee ก่อน → BOM)
function sdbSpecLine(e) { var sp = e.spec || kdSpecOf(e.part); return sp ? '<div class="sdb-spec" title="' + esc(sp) + '"><span class="kd-spec">' + esc(sp) + '</span></div>' : ''; }
function stkDashRowHtml(e, i, lbl) {
  var z = function (n) { return n ? kdFmt(n) : '<span class="sdb-z">–</span>'; };
  if (sdbCompact()) return '<tr class="sdbr-' + e.st + (SDB.open === e.part ? ' sdb-open' : '') + '" data-sdbp="' + esc(e.part) + '"><td class="sdb-no' + (lbl ? ' sub' : '') + '">' + (lbl || (i + 1)) + '</td>' +
    '<td class="sdb-part"><b>' + esc(e.part) + '</b>' + sdbNewTag(e) + sdbProcTag(e) + (e.name ? '<div class="sdb-name">' + esc(e.name) + '</div>' : '') + sdbSpecLine(e) + '</td>' +
    '<td class="num sdb-tot">' + kdFmt(e.k) + '</td>' + sdbCmpTd(sdbCmpVal(e), e.k) + '<td class="num sdb-tot">' + (e.n ? kdFmt(e.a) : '<span class="sdb-z">–</span>') + '</td>' +
    '<td class="num sdb-diff">' + (e.n ? '<b>' + (e.diff > 0 ? '+' : '') + kdFmt(e.diff) + '</b>' : '<span class="sdb-z">–</span>') + '<div class="sdb-unit">' + esc(e.unit) + ' ' + SDB_ST[e.st][0] + '</div></td></tr>';
  var whs = Object.keys(e.whs), wc = whs.map(function (w) { var c = whCk(w); return c ? c[0] : kdPubWhShort(w); });
  var pct = e.k > 0 ? Math.min(100, Math.round(e.a / e.k * 100)) : (e.a ? 100 : 0);
  var nk = Object.keys(e.locs).length, nc = Object.keys(e.clocs).length;
  return '<tr class="sdbr-' + e.st + (SDB.open === e.part ? ' sdb-open' : '') + '" data-sdbp="' + esc(e.part) + '"><td class="sdb-no' + (lbl ? ' sub' : '') + '">' + (lbl || (i + 1)) + '</td>' +
    '<td class="sdb-part"><b>' + esc(e.part) + '</b>' + sdbNewTag(e) + sdbProcTag(e) + (e.name ? '<div class="sdb-name" title="' + esc(e.name) + '">' + esc(e.name) + '</div>' : '') + sdbSpecLine(e) + '</td>' +
    '<td class="sdb-wh" title="' + esc(whs.map(kdPubWhShort).join('\n')) + '">' + (sdbTvOn() ? esc(wc.join(', ')) : esc(wc.slice(0, 2).join(', ')) + (wc.length > 2 ? ' <span class="muted">+' + (wc.length - 2) + '</span>' : '')) + '</td>' +
    '<td class="num sdb-k">' + z(e.kLoc) + '</td><td class="num sdb-k">' + z(e.kPub) + '</td><td class="num sdb-k sdb-tot">' + kdFmt(e.k) + '</td>' + sdbCmpTd(sdbCmpVal(e), e.k) +
    '<td class="num sdb-a">' + (e.n ? z(e.aLoc) : '') + '</td><td class="num sdb-a">' + (e.n ? z(e.aPub) : '') + '</td><td class="num sdb-a">' + (e.n ? z(e.aTag) : '') + '</td>' +
    '<td class="num sdb-a sdb-tot">' + (e.n ? kdFmt(e.a) : '<span class="sdb-z">–</span>') + '</td>' +
    '<td class="num sdb-diff">' + (e.n ? '<b>' + (e.diff > 0 ? '+' : '') + kdFmt(e.diff) + '</b>' : '<span class="sdb-z">–</span>') + '</td>' +
    '<td class="sdb-unit">' + esc(e.unit) + '</td>' +
    '<td class="sdb-pc"><span class="sdb-bar"><i style="width:' + pct + '%"></i></span><span class="small muted">' + (e.n || nk ? nc + '/' + nk + ' ช่อง' : '') + '</span></td>' +
    '<td><span class="sdb-pill sdb-pill-' + e.st + '">' + SDB_ST[e.st][1] + '</span></td></tr>';
}
// เทียบกับรอบก่อน: เลือกรอบ → ดึงยอดนับของรอบนั้น (อ่านอย่างเดียว) มาเป็นอีกคอลัมน์ข้าง "นับได้ (รอบนี้)"
// ยอดรอบก่อนต่อพาร์ท = ครั้งนับที่ยึด/ล่าสุดของแต่ละช่อง − ตัดออกหลังนับ (หลักเดียวกับรอบปัจจุบัน)
function sdbCmpLabel() { var c = SDB.cmp; if (!c) return ''; return c.name || ('รอบ ' + String(c.start || '').slice(8, 10) + '/' + String(c.start || '').slice(5, 7)); }
function sdbCmpCompute(d, r) {
  var st = d.state || {}, ad = st.adopt || {}, maxP = {}, all = [];
  (((d.scans || {}).items) || []).forEach(function (x) {
    var it = { loc: x[0], part: String(x[1] || '').trim().toUpperCase(), at: String(x[3] || ''), qty: x[4], by: String(x[6] || ''), pass: Math.max(1, Number(x[10]) || 1) };
    if (!it.part || isTestUser(it.by)) return; all.push(it); if (!maxP[it.loc] || it.pass > maxP[it.loc]) maxP[it.loc] = it.pass;
  });
  var m = {}, n = {}, last = {};
  all.forEach(function (it) {
    var a = ad[it.loc]; if (it.pass !== (a && a[0] ? a[0] : maxP[it.loc])) return;
    if (whSkipped(whOf(it.loc))) return;
    var q = kdNum(it.qty); if (q == null) return;
    m[it.part] = (m[it.part] || 0) + q; n[it.part] = (n[it.part] || 0) + 1;
    var t = it.at.slice(0, 16); if (!last[it.loc] || t > last[it.loc]) last[it.loc] = t;
  });
  (st.outs || []).forEach(function (o) {
    var loc = o[1], pc = String(o[2] || '').toUpperCase();
    if (!last[loc] || String(o[6] || '').slice(0, 16) < last[loc] || !(pc in m)) return;
    m[pc] -= Number(o[4]) || 0;
  });
  Object.keys(m).forEach(function (k) { m[k] = Math.round(m[k] * 1e6) / 1e6; });
  return { start: r.start, name: r.name || '', m: m, n: n, items: (r.items || 0) };
}
function sdbCmpVal(e) { var c = SDB.cmp; return c && (e.part in c.n) ? c.m[e.part] : null; }
function sdbCmpGrp(g) { var c = SDB.cmp, has = false, t = 0; if (!c) return null; (g.rows || []).forEach(function (e) { var v = sdbCmpVal(e); if (v != null) { has = true; t += v; } }); return has ? Math.round(t * 1e6) / 1e6 : null; }
function sdbCmpTd(v, k) {
  if (!SDB.cmp) return '';
  if (v == null) return '<td class="num sdb-c"><span class="sdb-z">–</span></td>';
  var d = Math.round((v - k) * 1e6) / 1e6;
  return '<td class="num sdb-c">' + kdFmt(v) + '<div class="sdb-cmpd ' + (kdQtyEq(d, 0) ? 'sdb-ok' : d < 0 ? 'sdb-short' : 'sdb-over') + '">' + (d > 0 ? '+' : '') + kdFmt(d) + '</div></td>';
}
function sdbRoundBarHtml() {
  var list = (SDB.rounds || []).filter(function (r) { return !r.current && r.items; }), c = SDB.cmp;
  var opts = '<option value="">— ไม่เทียบ (ดูแค่รอบปัจจุบัน) —</option>' + list.map(function (r) {
    return '<option value="' + esc(r.start) + '"' + (c && c.start === r.start ? ' selected' : '') + '>🗂 ' + esc(r.name || 'รอบเริ่ม ' + fmtWhen(r.start)) + ' · ' + r.items.toLocaleString('en-US') + ' รายการ</option>';
  }).join('');
  return '<div class="sdb-round' + (c ? ' on' : '') + '"><label class="small">⚖ เทียบกับรอบ</label><select id="sdbRound" class="field">' + opts + '</select>' +
    (SDB.cmpBusy ? '<span class="small muted">กำลังโหลดยอดรอบ…</span>' : '') +
    (SDB.roundsErr ? '<span class="small err-text">' + esc(SDB.roundsErr) + '</span>' : SDB.rounds ? '' : '<span class="small muted">กำลังโหลดรายชื่อรอบ…</span>') +
    (c ? '<div class="small sdb-round-note">คอลัมน์ <b>' + esc(sdbCmpLabel()) + '</b> = ยอดนับของรอบนั้น (ตัวเล็กใต้ยอด = ต่างจาก Kingdee ล่าสุด) · <b>นับได้ (รอบนี้)</b> และ Diff = รอบปัจจุบัน</div>' : '') + '</div>';
}
function sdbRoundLoad(force) {
  if ((SDB.rounds && !force) || SDB.roundsBusy || !apiUrl()) return;
  SDB.roundsBusy = true; SDB.roundsErr = '';
  api('listCountRounds').then(function (d) { SDB.roundsBusy = false; SDB.rounds = d.rounds || []; if (SDB.on) renderStockDash(); },
    function (err) { SDB.roundsBusy = false; SDB.rounds = []; SDB.roundsErr = 'โหลดรายชื่อรอบไม่ได้: ' + err.message; if (SDB.on) renderStockDash(); });
}
function sdbRoundWire() {
  var sel = $('sdbRound'); if (!sel) return;
  sdbRoundLoad();
  sel.onchange = function () {
    var v = sel.value;
    if (!v) { SDB.cmp = null; renderStockDash(); return; }
    var r = (SDB.rounds || []).filter(function (x) { return x.start === v; })[0] || { start: v, name: '' };
    SDB.cmpBusy = true; sel.disabled = true; renderStockDash();
    api('getCountRoundView', r.start).then(function (d) {
      SDB.cmpBusy = false; SDB.cmp = sdbCmpCompute(d, r); if (SDB.on) renderStockDash();
    }, function (err) { SDB.cmpBusy = false; SDB.cmp = null; toast(err.message, 3000); if (SDB.on) renderStockDash(); });
  };
}
function renderStockDash() {
  var main = $('main'); if (!main) return;
  var v = stkDashCompute(), rows = stkDashRows(v), c = v.cnt, done = c.all - c.todo;
  var ni = sdbNewInfo(); SDB.newPer = ni.per;
  if (SDB.newN != null && ni.sum.n > SDB.newN && !document.hidden) toast('🆕 นับเพิ่ม ' + (ni.sum.n - SDB.newN) + ' รายการ', 3000);
  SDB.newN = ni.sum.n;
  var hadFocus = document.activeElement && document.activeElement.id === 'sdbQ';
  var chips = [['all', 'ทั้งหมด', c.all], ['todo', '○ ยังไม่นับ', c.todo], ['bad', '⚠ Diff (ขาด+เกิน)', c.short + c.over], ['short', '🔻 ขาด', c.short], ['over', '🔺 เกิน', c.over], ['ok', '✅ ตรง', c.ok]];
  var r = KD.count && KD.count.round, osc = main.querySelector('.sdb-scroll'), keepTop = osc ? osc.scrollTop : 0, keepLeft = osc ? osc.scrollLeft : 0;
  main.innerHTML = '<section class="sdb">' +
    '<div class="sdb-head"><button type="button" class="btn small sdb-back" id="sdbBack">←</button><h2>📊 Dashboard นับสต๊อก</h2>' +
      (SDB.tv ? '<span class="sdb-clock" id="sdbClock">' + sdbClock() + '</span><span class="sdb-tvtools"><select id="sdbSortTv" class="field sdb-sort" title="เรียงลำดับ">' + sdbSortOpts() + '</select><button type="button" class="btn small" id="sdbZm">A−</button><button type="button" class="btn small" id="sdbZp">A+</button><button type="button" class="btn small" id="sdbTvX">✕ ออก TV</button></span>'
        : '<button type="button" class="btn small sdb-tvbtn" id="sdbTv">📺 TV</button>') + '</div>' +
    '<details class="sdb-info"><summary>🕘 Kingdee ' + esc(kdSnapText() || '-') + (r ? ' · รอบเริ่ม ' + esc(String(r.start || '').slice(0, 16)) : ' · ยังไม่ได้เปิดรอบนับ') + ' <span class="sdb-i">ⓘ</span></summary>' +
      '<div>ยอด Kingdee รวมทุก Lot ทุกช่อง และ Public area ทุกคลัง · ยอดนับได้บวกเพิ่มทุกครั้งที่สแกน (ช่องที่นับซ้ำใช้ยอดครั้งล่าสุด)</div></details>' +
    (SDB.tv ? '' : sdbRoundBarHtml()) +
    (SDB.tv ? '' : sdbNewBarHtml(ni, true)) +
    '<div class="sdb-cols"><div class="sdb-col">' +
    (function () { var sp = stkProgHtml(kdCompute(), { ringOut: true }); // วงแหวน % อยู่เหนือกรอบ ข้างหัวข้อ
      return '<div class="sdb-sec sdb-sec-ring">' + sp.ring + '</div>' + '<div class="sdb-prog">' + sp.html + '</div>'; })() +
    '</div><div class="sdb-col sdb-col-parts' + (SDB.full ? ' sdb-full' : '') + '">' +
    '<div class="sdb-sec sdb-sec-parts">📦 ยอดรวมต่อพาร์ท<button type="button" class="btn small sdb-fullbtn" id="sdbFull">' + (SDB.full ? '✕ ย่อ' : '⛶ เต็มจอ') + '</button></div>' + sdbNewBarHtml(ni) +
    '<div class="stats sdb-stats"><div><b>' + c.all.toLocaleString('en-US') + '</b><span>พาร์ททั้งหมด</span></div>' +
      '<div><b>' + done.toLocaleString('en-US') + '</b><span>นับแล้ว (' + (c.all ? Math.floor(done * 100 / c.all) : 0) + '%)</span></div>' +
      '<div><b class="sdb-ok">' + c.ok.toLocaleString('en-US') + '</b><span>ตรง</span></div>' +
      '<div><b class="sdb-short">' + c.short.toLocaleString('en-US') + '</b><span>ขาด</span></div>' +
      '<div><b class="sdb-over">' + c.over.toLocaleString('en-US') + '</b><span>เกิน</span></div>' +
      '<div><b class="muted">' + c.todo.toLocaleString('en-US') + '</b><span>ยังไม่นับ</span></div></div>' +
    '<div class="sdb-bar sdb-bar-big"><i style="width:' + (c.all ? done / c.all * 100 : 0) + '%"></i></div>' +
    '<div class="kdp-chips">' + chips.map(function (x) { return '<button type="button" class="kda-chip' + (SDB.f === x[0] ? ' on' : '') + '" data-sdbf="' + x[0] + '">' + x[1] + ' ' + x[2].toLocaleString('en-US') + '</button>'; }).join('') +
      (v.nCust ? '<button type="button" class="kda-chip sdb-cust' + (SDB.cust ? ' on' : '') + '" id="sdbCust" title="พาร์ทลูกค้า = คลัง CK003 Customer Supplied">🤝 ' + (SDB.cust ? 'รวมพาร์ทลูกค้า ' : 'ไม่รวมพาร์ทลูกค้า ') + v.nCust.toLocaleString('en-US') + '</button>' : '') + '</div>' +
    '<div class="kdp-bar sdb-bar2"><input id="sdbQ" class="field" placeholder="กรอง รหัส · ชื่อ · Spec · คลัง" value="' + esc(SDB.q) + '" autocomplete="off">' +
      '<select id="sdbSort" class="field sdb-sort">' + sdbSortOpts() + '</select>' +
      '<button type="button" class="btn small" id="sdbXlsx">⬇ Excel</button></div>' +
    '<div class="small muted">' + rows.length.toLocaleString('en-US') + ' พาร์ท · Diff = นับได้ − Kingdee</div>' +
    (rows.length ? '<div class="sdb-scroll"><table class="sdb-t"><thead>' + (sdbCompact() ? '<tr class="sdb-h1"><th class="sdb-no">#</th><th class="sdb-part">รหัส / ชื่อ</th><th class="num">Kingdee</th>' + (SDB.cmp ? '<th class="num sdb-c">' + esc(sdbCmpLabel()) + '</th><th class="num">นับได้<br><span class="small">(รอบนี้)</span></th>' : '<th class="num">นับได้</th>') + '<th class="num">Diff</th></tr></thead><tbody>' :
      '<tr class="sdb-h1"><th rowspan="2" class="sdb-no">#</th><th rowspan="2" class="sdb-part">รหัส / ชื่อ</th><th rowspan="2">คลัง</th><th colspan="3" class="sdb-k">Kingdee</th>' + (SDB.cmp ? '<th rowspan="2" class="num sdb-c">นับได้<br>' + esc(sdbCmpLabel()) + '</th>' : '') + '<th colspan="4" class="sdb-a">นับได้' + (SDB.cmp ? ' (รอบนี้)' : '') + '</th><th rowspan="2" class="num">Diff</th><th rowspan="2">หน่วย</th><th rowspan="2">ช่องที่นับ</th><th rowspan="2">สถานะ</th></tr>' +
      '<tr class="sdb-h2"><th class="num sdb-k">ในช่อง</th><th class="num sdb-k">Public</th><th class="num sdb-k sdb-tot">รวม</th><th class="num sdb-a">ในช่อง</th><th class="num sdb-a">Public</th><th class="num sdb-a">กอง</th><th class="num sdb-a sdb-tot">รวม</th></tr></thead><tbody>') +
      sdbRowsHtml(rows.slice(0, sdbTvOn() ? rows.length : SDB.n)) + '</tbody></table></div>' : '<div class="muted small center pad">ไม่มีรายการ</div>') +
    (rows.length > SDB.n && !sdbTvOn() ? '<button type="button" class="btn small" id="sdbMore">ดูเพิ่ม (เหลือ ' + (rows.length - SDB.n).toLocaleString('en-US') + ')</button>' : '') +
    '</div></div>' +
    (adminOn() ? '<div class="sdb-sec sdb-setsec">⚙ ตั้งค่าการนับ <span class="sp-hint">แอดมิน</span></div><div class="sdb-set">' + noCntBoxHtml() + whSkipBoxHtml() + '</div>' : '') +
  '</section>';
  sdbRoundWire();
  $('sdbBack').onclick = function () { SDB.on = false; SDB.full = false; document.body.classList.remove('sdb-full-on'); sdbTvApply(false); renderMap(); window.scrollTo(0, 0); };
  sdbTvApply(false);
  var nsc = main.querySelector('.sdb-scroll'); if (nsc && (keepTop || keepLeft)) { nsc.scrollTop = keepTop; nsc.scrollLeft = keepLeft; } // ข้อมูลอัปเดต → ตารางไม่เด้งกลับบนสุด
  function sdbTvSet(on) { SDB.tv = on; store('pda_sdb_tv', on ? '1' : '0'); sdbTvApply(on); renderStockDash(); window.scrollTo(0, 0); }
  if ($('sdbTv')) $('sdbTv').onclick = function () { sdbTvSet(true); };
  if ($('sdbTvX')) $('sdbTvX').onclick = function () { sdbTvSet(false); };
  function zoom(dv) { var f = Math.max(60, Math.min(200, Number(store('pda_tv_zoom') || 100) + dv)); store('pda_tv_zoom', String(f)); sdbTvApply(false); }
  if ($('sdbZm')) { $('sdbZm').onclick = function () { zoom(-10); }; $('sdbZp').onclick = function () { zoom(10); }; }
  Array.prototype.forEach.call(main.querySelectorAll('[data-sdbf]'), function (b) { b.onclick = function () { SDB.f = b.getAttribute('data-sdbf'); store('pda_sdb_f', SDB.f); SDB.n = 60; renderStockDash(); }; });
  if ($('sdbSortTv')) $('sdbSortTv').onchange = function () { SDB.sort = this.value; store('pda_sdb_sort', SDB.sort); renderStockDash(); };
  $('sdbSort').onchange = function () { SDB.sort = this.value; store('pda_sdb_sort', SDB.sort); SDB.n = 60; renderStockDash(); };
  if ($('sdbMore')) $('sdbMore').onclick = function () { SDB.n += 200; renderStockDash(); };
  document.body.classList.toggle('sdb-full-on', !!SDB.full);
  Array.prototype.forEach.call(main.querySelectorAll('[data-sdbnew]'), function (b) {
    b.onclick = function () {
      if (b.getAttribute('data-sdbnew') === 'list') { NEWC.rng = ni.sum.n ? 'seen' : 'today'; openStkReport('new'); return; }
      newMarkSeen(); SDB.newN = 0; renderStockDash(); toast('✓ บันทึกจุดดูล่าสุดแล้ว');
    };
  });
  $('sdbFull').onclick = function () { SDB.full = !SDB.full; var sc = main.querySelector('.sdb-scroll'); if (sc) { sc.scrollTop = 0; } renderStockDash(); if (!SDB.full) { var el = main.querySelector('.sdb-col-parts'); if (el) el.scrollIntoView({ block: 'start' }); } };
  Array.prototype.forEach.call(main.querySelectorAll('[data-sdbp],[data-sdbg]'), function (tr) {
    tr.onclick = function () { var k = tr.getAttribute('data-sdbp') || 'G:' + tr.getAttribute('data-sdbg'); SDB.open = SDB.open === k ? '' : k; SDB.sub = SDB.subw = ''; renderStockDash(); };
  });
  Array.prototype.forEach.call(main.querySelectorAll('[data-sdbsub],[data-sdbsw]'), function (tr) {
    tr.onclick = function (ev) {
      ev.stopPropagation();
      var p = tr.getAttribute('data-sdbsub'), w = tr.getAttribute('data-sdbsw');
      if (p != null) { SDB.sub = SDB.sub === p ? '' : p; } else { SDB.subw = SDB.subw === w ? '' : w; }
      renderStockDash();
    };
  });
  $('sdbXlsx').onclick = function () { exportStockDash(rows); };
  if ($('sdbCust')) $('sdbCust').onclick = function () { SDB.cust = !SDB.cust; store('pda_sdb_cust', SDB.cust ? '1' : ''); SDB.n = 60; renderStockDash(); };
  bindWhSkipBox(); bindNoCntBox();
  var q = $('sdbQ'), tm = 0;
  q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { SDB.q = q.value; SDB.n = 60; renderStockDash(); }, 300); });
  if (hadFocus) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function exportStockDash(rows) {
  if (!rows.length) { toast('ไม่มีรายการ'); return; }
  loadScriptOnce(XLSX_URL).then(function () {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(rows.map(function (e, i) {
      var o = { 'ลำดับ': i + 1, 'รหัส': e.part, 'ชื่อ': e.name, 'Spec': e.spec || kdSpecOf(e.part), 'คลัง': Object.keys(e.whs).join(', '), 'หน่วย': e.unit,
        'Kingdee ในช่อง': e.kLoc, 'Kingdee Public': e.kPub, 'Kingdee รวม': e.k,
        'นับได้ ในช่อง': e.aLoc, 'นับได้ Public': e.aPub, 'นับได้ กอง': e.aTag, 'นับได้ รวม': e.n ? e.a : '',
        'Diff (นับได้−Kingdee)': e.n ? e.diff : '', 'สถานะ': SDB_ST[e.st][1], 'ช่องที่นับแล้ว': Object.keys(e.clocs).length, 'ช่องใน Kingdee': Object.keys(e.locs).length };
      if (SDB.cmp) { var cv = sdbCmpVal(e); o['นับได้ ' + sdbCmpLabel()] = cv == null ? '' : cv; o['Diff ' + sdbCmpLabel() + ' (−Kingdee ล่าสุด)'] = cv == null ? '' : Math.round((cv - e.k) * 1e6) / 1e6; o['รอบนี้ − ' + sdbCmpLabel()] = cv == null || !e.n ? '' : Math.round((e.a - cv) * 1e6) / 1e6; }
      return o;
    }));
    ws['!cols'] = [6, 14, 28, 16, 30, 6, 12, 12, 12, 12, 12, 10, 12, 14, 10, 10, 10, 14, 16, 14].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'ยอดรวมต่อพาร์ท');
    var G = sdbSpecGroups(stkDashCompute()), gs = Object.keys(G).map(function (k) { return G[k]; }).filter(function (g) { return g.spec; })
      .sort(function (x, y) { return (x.nc ? 0 : 1) - (y.nc ? 0 : 1) || Math.abs(y.diff) - Math.abs(x.diff); });
    var ws2 = XLSX.utils.json_to_sheet(gs.map(function (g, i) {
      return { 'ลำดับ': i + 1, 'Spec': g.spec, 'หน่วย': g.unit, 'จำนวนพาร์ท': g.parts.length, 'นับแล้ว (พาร์ท)': g.nc, 'Kingdee รวม': g.k, 'นับได้ รวม': g.nc ? g.a : '', 'Diff (นับได้−Kingdee)': g.nc ? g.diff : '', 'สถานะ': SDB_ST[g.st][1], 'รหัสพาร์ท': g.parts.join(', ') };
    }));
    ws2['!cols'] = [6, 22, 6, 10, 10, 12, 12, 14, 10, 60].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws2, 'รวมตาม Spec');
    XLSX.writeFile(wb, 'StockDashboard_' + workDay() + '.xlsx');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}
document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('#stkOutBtn'); if (t) openCountOut(); });
// ===== หน้าต่าง "ตัดยอดออกหลังนับ": สแกน/พิมพ์ของที่จะขาย-เบิกออก → เลือกช่องที่นับไว้ → บันทึกแยก (ชีต CountOut) =====
var CO_REASONS = ['ขาย', 'เบิกผลิต', 'โอนคลัง', 'อื่นๆ'];
function openCountOut(scanRaw) {   // scanRaw = ผลจากกล้อง (กล้องเปิด popup ของตัวเองทับ จึงต้องเปิดหน้านี้ใหม่พร้อมค่าที่สแกน)
  if (!S.user) { openUserModal(); return; }
  var round = KD.count && KD.count.round;
  if (!round || !round.start) { toast('ยังไม่ได้เริ่มรอบนับ'); return; }
  var CO = { p: null, cands: [], val: {}, ids: {}, idx: null, why: CO_REASONS[0] }, coT = 0;
  openModal('<h3>📤 ตัดยอดออกหลังนับ</h3>' +
    '<p class="small muted">ของที่<b>นับไปแล้ว</b>ในรอบนี้แต่ต้องขาย / เบิกออก → บันทึกแยกไว้ ระบบหักออกจากยอดนับให้ (ยอดที่นับไว้ไม่ถูกแก้ ดูย้อนหลังได้) · ถ้านับช่องนั้นซ้ำ<b>หลัง</b>ตัดออก ระบบใช้ยอดนับใหม่ ไม่หักซ้ำ</p>' +
    (kdRoundEnded() ? '<div class="msg warn small">รอบนับนี้จบแล้ว — ตัดยอดเพิ่มไม่ได้ (ดูรายการได้อย่างเดียว)</div>' :
    '<div class="kdf-bar"><input id="coQ" class="field" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="สแกน QR / ป้ายกอง / พิมพ์รหัส ชื่อ Spec"><button class="btn primary" id="coCam" type="button">📸</button></div>') +
    '<div id="coPick"></div><div id="coList"></div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  function f(n) { return kdFmt(n); }
  function list() {
    var all = stockOuts(); stockOutsActive();
    var act = {}; stockOutsActive().forEach(function (o) { act[o.id] = 1; });
    $('coList').innerHTML = !all.length ? '<p class="small muted center">ยังไม่มีรายการตัดออกในรอบนี้</p>' :
      '<h4>รายการตัดออกในรอบนี้ (' + all.length + ')</h4><div class="co-list">' + all.slice().reverse().slice(0, 80).map(function (o) {
        return '<div class="co-row' + (act[o.id] ? '' : ' co-off') + '"><div><b>' + esc(o.loc) + '</b> · ' + esc(o.part) + (o.lot ? ' · Lot ' + esc(o.lot) : '') +
          '<br><span class="small muted">' + esc(String(o.at).slice(5, 16)) + ' · 👤 ' + esc(o.by) + (o.note ? ' · ' + esc(o.note) : '') + (act[o.id] ? '' : ' · <i>ไม่หัก (นับช่องนี้ซ้ำหลังตัดออกแล้ว)</i>') + '</span></div>' +
          '<div class="co-q">−' + f(o.q) + ' <span class="small muted">' + esc(kdU(o)) + '</span>' + (kdRoundEnded() ? '' : ' <button class="btn small" data-codel="' + esc(o.id) + '" title="ยกเลิกรายการนี้">✕</button>') + '</div></div>';
      }).join('') + '</div>';
    Array.prototype.forEach.call($('coList').querySelectorAll('[data-codel]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-codel'), o = stockOuts().filter(function (x) { return x.id === id; })[0]; if (!o) return;
        if (o.by !== S.user && !adminOn()) { toast('ยกเลิกได้เฉพาะคนที่บันทึก (' + o.by + ') หรือแอดมิน', 3000); return; }
        if (!window.confirm('ยกเลิกการตัดออก ' + o.part + ' −' + f(o.q) + ' ที่ช่อง ' + o.loc + ' ?')) return;
        b.disabled = true;
        api('deleteCountOut', id, S.user, adminOn() ? ADMIN_PIN : '').then(function (d) { setKdCount(d); kdRefreshViews(); CO.idx = null; list(); if (CO.p) pick(); toast('ยกเลิกแล้ว'); },
          function (err) { b.disabled = false; toast(err.message, 3000); });
      };
    });
  }
  function cands(p) {
    var part = String(p.part_code || '').trim().toUpperCase(), lot = String(p.lot_no || '').trim().toUpperCase(), g = {};
    if (!part && !p.loc) return [];   // p.loc = สแกน/พิมพ์เลขกองหรือช่อง → ทุกรายการที่นับไว้ที่นั่น
    var items = stockAllItems().filter(function (it) { return !isTestUser(it.by) && (p.loc ? String(it.loc).toUpperCase() === p.loc : String(it.part).toUpperCase() === part) && (!lot || String(it.lot).toUpperCase() === lot); });
    items.forEach(function (it) {
      var k = key(it), e = g[k] || (g[k] = { loc: it.loc, part: it.part, lot: it.lot, q: 0, out: 0, unit: it.unit || '', box: false });
      var q = kdNum(it.qty); if (q != null) e.q += q;
      if (p.qr_raw && it.qr && it.qr === p.qr_raw) e.box = true;
    });
    stockOutsActive().forEach(function (o) { var e = g[key(o)]; if (e) e.out += o.q; });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return (b.box ? 1 : 0) - (a.box ? 1 : 0) || (key(a) < key(b) ? -1 : 1); });
  }
  // ===== ไม่มี QR: พิมพ์รหัส / ชื่อ / Spec บางส่วน → รายการของที่นับไว้ในรอบนี้ให้แตะเลือก =====
  function partIdx() {
    if (CO.idx) return CO.idx;
    var m = {}, seen = {}; CO.locs = {};
    stockAllItems().forEach(function (it) {
      if (!it.part || isTestUser(it.by)) return;
      if (!seen[key(it)]) { seen[key(it)] = 1; CO.locs[it.loc] = (CO.locs[it.loc] || 0) + 1; }
      var e = m[it.part]; if (!e) { var ns = partNameSpec(it.part); e = m[it.part] = { part: it.part, name: ns[0], spec: ns[1] || kdSpecOf(it.part), locs: {}, q: 0, unit: it.unit || '' }; }
      e.locs[it.loc] = 1; var q = kdNum(it.qty); if (q != null) e.q += q;
    });
    stockOutsActive().forEach(function (o) { if (m[o.part]) m[o.part].q -= o.q; });
    CO.idx = Object.keys(m).sort().map(function (k) { var e = m[k]; e.s = (e.part + ' ' + e.name + ' ' + e.spec).toUpperCase(); return e; });
    return CO.idx;
  }
  function find(txt) {
    var t = String(txt || '').trim().toUpperCase(), w = t.split(/\s+/);
    if (t.length < 2) return [];
    return partIdx().filter(function (e) { return w.every(function (x) { return e.s.indexOf(x) >= 0; }); })
      .sort(function (a, b) { return (b.part.toUpperCase().indexOf(t) === 0 ? 1 : 0) - (a.part.toUpperCase().indexOf(t) === 0 ? 1 : 0); }); // รหัสที่ขึ้นต้นตรงก่อน
  }
  // เลขกอง / ช่องที่มีของนับไว้: พิมพ์เต็ม · ต้นรหัส · หรือเลขท้าย เช่น 0248
  function findLoc(txt) {
    var t = String(txt || '').trim().toUpperCase(); if (t.length < 3) return [];
    partIdx();
    return Object.keys(CO.locs).sort().filter(function (l) { var u = l.toUpperCase(); return u.indexOf(t) === 0 || u.slice(-t.length) === t; });
  }
  function chooseLoc(l) { choose({ qr_raw: '', part_code: '', loc: l.toUpperCase(), lot_no: '', qty: '', unit: '', format: 'text' }); }
  function suggest(txt, entered) {
    var el = $('coPick'), hit = find(txt), locs = findLoc(txt), t = String(txt || '').trim(); CO.p = null; CO.val = {};
    if (!hit.length && !locs.length) { el.innerHTML = t.length < 2 ? '' : '<div class="msg warn small">ไม่พบ <b>' + esc(t) + '</b> ในยอดที่นับรอบนี้ — ตัดออกได้เฉพาะของที่นับแล้ว</div>'; if (entered) beep(false); return; }
    el.innerHTML = '<div class="co-pick"><div class="small muted">แตะเลือกสินค้าที่จะตัดออก</div><div class="co-sug">' + locs.slice(0, 15).map(function (l) {
      return '<button type="button" data-coloc="' + esc(l) + '"><b>' + esc(locName(l)) + '</b><br><span class="small muted">' + CO.locs[l] + ' รายการ</span></button>';
    }).join('') + hit.slice(0, 40).map(function (e) {
      return '<button type="button" data-copart="' + esc(e.part) + '"><b>' + esc(e.part) + '</b>' + (e.name ? ' · ' + esc(e.name) : '') + (e.spec ? ' <span class="kd-spec">' + esc(e.spec) + '</span>' : '') +
        '<br><span class="small muted"><span>' + Object.keys(e.locs).length + ' ช่อง</span>' + (stkBlind() ? '' : ' · <span>เหลือ</span> <span>' + f(e.q) + ' ' + esc(e.unit) + '</span>') + '</span></button>';
    }).join('') + '</div>' + (hit.length > 40 || locs.length > 15 ? '<div class="small muted center">ยังมีอีก — พิมพ์เพิ่มเพื่อกรอง</div>' : '') + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-coloc]'), function (b) {
      b.onclick = function () { var l = b.getAttribute('data-coloc'); $('coQ').value = l; $('coQ').blur(); chooseLoc(l); };
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-copart]'), function (b) {
      b.onclick = function () { var c = b.getAttribute('data-copart'); $('coQ').value = c; $('coQ').blur(); choose({ qr_raw: '', part_code: c, lot_no: '', qty: '', unit: '', format: 'text' }); };
    });
  }
  function choose(p) { CO.p = p; CO.val = {}; CO.ids = {}; CO.auto = true; pick(); }
  function key(c) { return c.loc + '|' + String(c.part).toUpperCase() + '|' + c.lot; }
  function locName(l) { return (isTagLoc(l) ? '🏷 กอง ' + tagNo(l) + ' · ' : '📍 ') + l; }
  function left(c) { return Math.round((c.q - c.out) * 1e6) / 1e6; }
  function pick() {
    var p = CO.p, el = $('coPick'); CO.cands = cands(p);
    if (!CO.cands.length) { el.innerHTML = '<div class="msg warn small">ไม่พบ <b>' + esc(p.loc || p.part_code) + (p.lot_no ? ' · Lot ' + esc(p.lot_no) : '') + '</b> ในยอดที่นับรอบนี้ — ตัดออกได้เฉพาะของที่นับแล้ว</div>'; beep(false); return; }
    // สแกน QR ที่มีจำนวน และรู้ช่องแน่นอน → ใส่จำนวนให้เลย
    if (CO.auto && p.qty !== '' && p.qty != null && (CO.cands.length === 1 || CO.cands[0].box)) CO.val[key(CO.cands[0])] = String(p.qty);
    CO.auto = false;
    el.innerHTML = '<div class="co-pick"><div class="small"><b>' + esc(p.loc ? locName(CO.cands[0].loc) : p.part_code) + '</b>' + (p.lot_no ? ' · Lot ' + esc(p.lot_no) : '') + (bomInfo(p.part_code) && bomInfo(p.part_code).name ? ' · ' + esc(bomInfo(p.part_code).name) : '') + '</div>' +
      '<div class="small muted">' + (p.loc ? 'ใส่จำนวนที่จะตัดออกของแต่ละรายการ' : 'ใส่จำนวนที่จะตัดออกในแต่ละช่อง (แบ่งจากหลายช่องได้)') + '</div><div class="co-cands">' + CO.cands.map(function (c, i) {
        var no = left(c) <= 0;
        return '<div class="co-cand' + (no ? ' co-off' : '') + '"><label for="coQ' + i + '"><b>' + esc(p.loc ? c.part : c.loc) + '</b>' + (p.loc && partNameSpec(c.part)[0] ? ' · ' + esc(partNameSpec(c.part)[0]) : '') + (c.lot ? ' · Lot ' + esc(c.lot) : '') + (c.box ? ' <span class="badge">📦 กล่องนี้นับอยู่ที่นี่</span>' : '') +
          '<br><span class="small muted">' + (stkBlind() ? 'มีในยอดที่นับ' + (c.out ? ' · ตัดออกแล้ว ' + f(c.out) : '') : 'นับได้ ' + f(c.q) + (c.out ? ' · ตัดออกแล้ว ' + f(c.out) + ' · เหลือ <b>' + f(left(c)) + '</b>' : '') + ' ' + esc(c.unit)) + '</span></label>' +
          '<input id="coQ' + i + '" data-coqty="' + i + '" class="field" type="number" inputmode="decimal" min="0" step="any" placeholder="จำนวน" value="' + esc(CO.val[key(c)] || '') + '"' + (no ? ' disabled' : '') + '>' +
          (stkBlind() ? '' : '<button type="button" class="btn small" data-coall="' + i + '"' + (no ? ' disabled' : '') + '>ทั้งหมด</button>') + '</div>';
      }).join('') + '</div><div id="coSum" class="co-sum"></div>' +
      '<div class="seg co-why">' + CO_REASONS.map(function (r) { return '<button type="button" data-cowhy="' + esc(r) + '" class="' + (CO.why === r ? 'active' : '') + '">' + esc(r) + '</button>'; }).join('') + '</div>' +
      '<input id="coNote" class="field" maxlength="150" placeholder="หมายเหตุ (เช่น เลขใบส่งของ / ทะเบียนรถ)">' +
      '<div class="actions"><button class="btn primary" id="coOk" type="button">📤 ตัดออก</button></div></div>';
    var ins = el.querySelectorAll('[data-coqty]');
    function sum() {
      var t = 0, n = 0, us = {};
      CO.cands.forEach(function (c, i) {
        var q = Number(CO.val[key(c)]) || 0; if (q > 0) { t += q; n++; us[c.unit] = 1; }
        ins[i].classList.toggle('co-over', q < 0 || q > left(c) + 1e-9);
      });
      $('coSum').innerHTML = n ? '<span>รวมตัดออก</span> ' + (Object.keys(us).length > 1 ? '' : '<b>' + f(Math.round(t * 1e6) / 1e6) + '</b> ' + esc(Object.keys(us)[0]) + ' · ') + '<span>' + n + (p.loc ? ' รายการ' : ' ช่อง') + '</span>' : '';
    }
    Array.prototype.forEach.call(ins, function (x) { x.oninput = function () { CO.val[key(CO.cands[Number(x.getAttribute('data-coqty'))])] = x.value; sum(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-coall]'), function (b) {
      b.onclick = function () { var i = Number(b.getAttribute('data-coall')); ins[i].value = left(CO.cands[i]); ins[i].oninput(); };
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-cowhy]'), function (b) {
      b.onclick = function () { CO.why = b.getAttribute('data-cowhy'); Array.prototype.forEach.call(el.querySelectorAll('[data-cowhy]'), function (x) { x.classList.toggle('active', x === b); }); };
    });
    sum();
    $('coOk').onclick = function () {
      var note = $('coNote').value.trim(), recs = [], bad = -1, tot = 0;
      CO.cands.forEach(function (c, i) {
        var v = String(CO.val[key(c)] || '').trim(), q = Number(v); if (!v || q === 0) return;
        if (!(q > 0) || q > left(c) + 1e-9) { if (bad < 0) bad = i; return; }
        var k = key(c) + '|' + q; // ส่งซ้ำหลังเน็ตหลุด = id เดิม → ไม่ตัดซ้ำ
        tot += q; recs.push({ id: CO.ids[k] || (CO.ids[k] = 'CO' + uid()), loc: c.loc, part: c.part, lot: c.lot, qty: q, unit: c.unit, qr: p.qr_raw || '', note: CO.why + (note ? ' · ' + note : '') });
      });
      if (bad >= 0) { toast('ตัดออกเกินยอดที่นับได้ในช่องนี้: ' + CO.cands[bad].loc + (p.loc ? ' · ' + CO.cands[bad].part : '') + (stkBlind() ? '' : ' (เหลือ ' + f(left(CO.cands[bad])) + ')'), 3500); ins[bad].focus(); beep(false); return; }
      if (!recs.length) { toast('ใส่จำนวนที่ออก'); if (CO.cands.length === 1) ins[0].focus(); return; }
      if (recs.length > 100) { toast('ตัดออกได้ครั้งละไม่เกิน 100 ช่อง', 3000); return; }
      var btn = this; btn.disabled = true; Array.prototype.forEach.call(ins, function (x) { x.disabled = true; });
      api('saveCountOuts', recs, S.user).then(function (d) {
        setKdCount(d); kdRefreshViews(); beep(true); toast(p.loc && recs.length > 1 ? '📤 ตัดออก ' + recs.length + ' รายการ จากช่อง ' + recs[0].loc + ' แล้ว' : '📤 ตัดออก ' + recs[0].part + ' −' + f(Math.round(tot * 1e6) / 1e6) + (recs.length > 1 ? ' จาก ' + recs.length + ' ช่องแล้ว' : ' จากช่อง ' + recs[0].loc + ' แล้ว'), 3000);
        CO.p = null; CO.idx = null; if (!$('coQ')) return;
        el.innerHTML = ''; list(); $('coQ').value = ''; $('coQ').focus();
      }, function (err) {
        btn.disabled = false; Array.prototype.forEach.call(ins, function (x, i) { x.disabled = left(CO.cands[i]) <= 0; });
        beep(false); toast(err.message, 3500);
      });
    };
  }
  function go(raw) {
    raw = String(raw || '').trim(); if (!raw) return;
    var p = parseQr(raw); p.part_code = String(p.part_code || '').trim(); if (p.format === 'text') p.part_code = p.part_code.toUpperCase();
    if (p.format === 'text' && !cands(p).length) { // ไม่ใช่รหัสเต็ม → ค้นหา · เจอตัวเดียวเลือกให้เลย
      partIdx();
      var up = asLocation(raw) || normalizeScan(raw), ex = Object.keys(CO.locs).filter(function (l) { return l.toUpperCase() === String(up).toUpperCase(); })[0];
      if (ex) { chooseLoc(ex); return; } // ป้ายกอง / QR ของช่อง
      var h = find(raw), hl = findLoc(raw); if (!h.length && hl.length === 1) { chooseLoc(hl[0]); return; }
      if (h.length !== 1 || hl.length) { suggest(raw, true); return; }
      p.part_code = h[0].part; p.qr_raw = '';
    }
    choose(p);
  }
  if ($('coQ')) {
    $('coQ').oninput = function () { var v = this.value; clearTimeout(coT); coT = setTimeout(function () { if ($('coQ') && $('coQ').value === v) suggest(v); }, 250); };
    $('coQ').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(coT); go(this.value); } };
    $('coCam').onclick = function () { openCameraScanner(function (raw) { openCountOut(raw); }, { onClose: function () { openCountOut(); } }); };
    if (scanRaw) { $('coQ').value = scanRaw; go(scanRaw); }
    else setTimeout(function () { if ($('coQ')) $('coQ').focus(); }, 50);
  }
  list();
}
document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('#stkDashBtn'); if (t) { SDB.on = true; renderStockDash(); window.scrollTo(0, 0); } });
var PUB_ST = { ok: ['✅', 'ตรง'], diff: ['⚠', 'ไม่ตรง'], todo: ['○', 'ยังไม่นับ'], extra: ['➕', 'เกิน (Kingdee Public ไม่มี)'] };
function pubPairText(part, lot) {
  var x = pubCompute(), r = x.rows.filter(function (y) { return y.key === pubKey(part, lot); })[0];
  if (!r) return '';
  return '<br><span class="small">📥 จับคู่ Public: Kingdee ' + (r.k ? '<b>' + kdFmt(r.k.q) + '</b>' : 'ไม่มี') + ' · นับรวมทุกงาน <b>' + kdFmt(r.a ? r.a.q : 0) + '</b> ' + PUB_ST[r.st][0] + ' ' + PUB_ST[r.st][1] + '</span>';
}
// ===== 🎯 สุ่มเช็ค: แอดมินสุ่มช่องที่ "ตรงแล้ว จบงาน" ให้อีกคนนับซ้ำแบบ blind =====
// คะแนนความเสี่ยงของช่อง (ใช้ถ่วงน้ำหนักตอนสุ่ม) → { w, why[] }
function spotRisk(loc, ctx) {
  var why = [], w = 1, rd = kdCurrentPass(loc) - 1, st = ctx.loc[loc] || { n: 0, q: 0, t0: '', t1: '', parts: {} };
  var nk = Object.keys(st.parts).length;
  if (nk >= 3) { w += Math.min(nk, 10) / 2; why.push(nk + ' รายการ'); }
  if (st.q >= ctx.q75 && st.q > 0) { w += 2; why.push('ยอดสูง'); }
  if (rd <= 1) { w += 1.5; why.push('นับครั้งเดียวจบ'); }
  if (st.t0 && st.t1 && st.n >= 3) {
    var sec = (Date.parse(st.t1.replace(' ', 'T') + ':00') - Date.parse(st.t0.replace(' ', 'T') + ':00')) / 1000;
    if (sec >= 0 && sec / st.n < 8) { w += 1.5; why.push('นับเร็วมาก'); }
  }
  var rc = Object.keys(st.parts).filter(function (k) { return ctx.recPart[k]; }).length;
  if (rc) { w += 2; why.push('พาร์ทนี้เคยนับผิดที่ช่องอื่น'); }
  return { w: w, why: why };
}
function spotCtx() {
  var c = KD.count || {}, loc = {}, recPart = {};
  stockAllItems().forEach(function (it) {
    if (isTestUser(it.by)) return;
    var e = loc[it.loc] || (loc[it.loc] = { n: 0, q: 0, t0: '', t1: '', parts: {} }), q = kdNum(it.qty), t = String(it.at || '').slice(0, 16);
    e.n++; if (q != null) e.q += Math.abs(q); e.parts[it.part] = 1;
    if (t) { if (!e.t0 || t < e.t0) e.t0 = t; if (t > e.t1) e.t1 = t; }
  });
  stockAllRawItems().forEach(function (it) { var m2 = (c.marks2 || {})[it.loc]; if (m2 && m2.length && !isTestUser(it.by)) recPart[it.part] = 1; }); // ช่องที่ต้องนับซ้ำ (เคยไม่ตรง)
  var qs = Object.keys(loc).map(function (l) { return loc[l].q; }).sort(function (a, b) { return a - b; });
  return { loc: loc, recPart: recPart, q75: qs.length ? qs[Math.floor(qs.length * 0.75)] : 0 };
}
// ช่องที่สุ่มได้: ช่องจริงในผัง · กดนับเสร็จแล้ว · ตรงแล้วจบงาน · ไม่ใช่แอดมินยึดยอด · ยังไม่เคยถูกสุ่ม
function spotCandidates(o) {
  o = o || {}; var c = KD.count || {}, sp = spotMap(), zone = String(o.zone || '').trim().toUpperCase();
  return Object.keys(c.marks || {}).filter(function (loc) {
    if (isVirtLoc(loc) || sp[loc] || ((c.adopt || {})[loc] || [])[0]) return false;
    if (zone && String(loc).toUpperCase().indexOf(zone) !== 0) return false;
    if (o.wh && whOf(loc) !== o.wh) return false;
    return !!kdLocDone(loc);
  }).sort();
}
// สุ่ม n ช่อง · risk = ถ่วงน้ำหนักตามความเสี่ยง (Efraimidis–Spirakis: key = u^(1/w) เลือก key มากสุด)
function spotSample(cands, n, risk, rnd) {
  rnd = rnd || Math.random; var ctx = spotCtx();
  return cands.map(function (loc) { var r = spotRisk(loc, ctx), w = risk ? r.w : 1; return { loc: loc, why: r.why, key: Math.pow(rnd() || 1e-9, 1 / w) }; })
    .sort(function (a, b) { return b.key - a.key; }).slice(0, Math.max(0, n)).sort(function (a, b) { return a.loc < b.loc ? -1 : 1; });
}
// ความแม่นยำจากการสุ่มเช็ค: ต่อคนนับ (คนที่นับครั้งที่ถูกตรวจ) และต่อโซน (ตัวอักษรนำหน้าของช่อง)
function spotStats(all) {
  var by = {}, zn = {}, t = { n: 0, ok: 0, bad: 0, wait: 0 };
  all.forEach(function (o) {
    if (o.st === 'wait') { t.wait++; return; } if (o.st !== 'pass' && o.st !== 'fail') return;
    t.n++; o.st === 'pass' ? t.ok++ : t.bad++;
    var z = String(o.loc).replace(/[0-9].*$/, '') || o.loc;
    [[by, o.origBy || '(ไม่ทราบ)'], [zn, z]].forEach(function (p) { var e = p[0][p[1]] || (p[0][p[1]] = { n: 0, ok: 0 }); e.n++; if (o.st === 'pass') e.ok++; });
  });
  function arr(m) { return Object.keys(m).map(function (k) { return { k: k, n: m[k].n, ok: m[k].ok }; }).sort(function (a, b) { return a.ok / a.n - b.ok / b.n || b.n - a.n; }); }
  return { t: t, by: arr(by), zone: arr(zn) };
}
function spotPct(ok, n) { return n ? Math.round(ok / n * 1000) / 10 + '%' : '—'; }
function openSpotCheck() {
  if (!adminOn()) { toast('สุ่มเช็คได้เฉพาะแอดมิน (กด 🔒 ที่หัวแอป)', 3000); return; }
  var round = KD.count && KD.count.round;
  if (!round || !round.start) { toast('ยังไม่ได้เริ่มรอบนับ'); return; }
  var SP = { prev: null, zone: '', wh: '', n: store('pda_spot_n') || '10', risk: store('pda_spot_risk') !== '0' };
  openModal('<h3>🎯 สุ่มเช็คสต๊อก</h3>' +
    '<p class="small muted">สุ่มช่องที่<b>ตรงแล้ว จบงาน</b> → ช่องนั้นกลับมาเปิดให้<b>อีกคน</b>นับซ้ำแบบ blind (คนนับไม่รู้ว่าถูกสุ่ม และไม่เห็นยอดเดิม) → ระบบเทียบกับยอดเดิมให้ · ✅ ตรง = ผ่าน · ❌ ไม่ตรง = ช่องกลับไปต้องนับซ้ำตามปกติจนกว่าจะตรง</p>' +
    '<div id="spForm"></div><div id="spPrev"></div><div id="spRes"></div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  function form() {
    var el = $('spForm'); if (!el) return;
    if (kdRoundEnded()) { el.innerHTML = '<div class="msg warn small">รอบนับนี้จบแล้ว — สุ่มเพิ่มไม่ได้ (ดูผลได้อย่างเดียว)</div>'; return; }
    var all = spotCandidates(), whs = {}; all.forEach(function (l) { var w = whOf(l); if (w) whs[w] = 1; });
    var cands = spotCandidates({ zone: SP.zone, wh: SP.wh });
    el.innerHTML = '<div class="sp-form"><div class="small">ช่องที่ตรงแล้วจบงาน (สุ่มได้) <b>' + all.length.toLocaleString() + '</b> ช่อง' + (cands.length !== all.length ? ' · ตามเงื่อนไข <b>' + cands.length + '</b>' : '') + '</div>' +
      '<div class="sp-row"><label>จำนวน<input id="spN" class="field" inputmode="decimal" value="' + esc(SP.n) + '" placeholder="10 หรือ 5%"></label>' +
      '<label>โซน (ขึ้นต้นด้วย)<input id="spZone" class="field" autocapitalize="characters" value="' + esc(SP.zone) + '" placeholder="เช่น A, H9"></label>' +
      (Object.keys(whs).length ? '<label>คลัง<select id="spWh" class="field"><option value="">ทุกคลัง</option>' + Object.keys(whs).sort().map(function (w) { return '<option' + (w === SP.wh ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select></label>' : '') + '</div>' +
      '<label class="chk"><input type="checkbox" id="spRisk"' + (SP.risk ? ' checked' : '') + '> เน้นช่องเสี่ยง (หลายรายการ · ยอดสูง · นับครั้งเดียวจบ · นับเร็ว · พาร์ทที่เคยนับผิด)</label>' +
      '<div class="actions"><button class="btn primary" id="spGo" type="button"' + (cands.length ? '' : ' disabled') + '>🎲 สุ่ม</button></div></div>';
    $('spN').oninput = function () { SP.n = this.value; };
    $('spZone').onchange = function () { SP.zone = this.value.trim(); SP.prev = null; form(); prev(); };
    if ($('spWh')) $('spWh').onchange = function () { SP.wh = this.value; SP.prev = null; form(); prev(); };
    $('spRisk').onchange = function () { SP.risk = this.checked; };
    $('spGo').onclick = function () {
      var c = spotCandidates({ zone: SP.zone, wh: SP.wh }), v = String(SP.n).trim(), n = /%$/.test(v) ? Math.ceil(c.length * (parseFloat(v) || 0) / 100) : Math.floor(Number(v) || 0);
      n = Math.min(Math.max(n, 0), 500, c.length); if (!n) { toast('ใส่จำนวนที่จะสุ่ม'); return; }
      store('pda_spot_n', v); store('pda_spot_risk', SP.risk ? '1' : '0');
      SP.prev = spotSample(c, n, SP.risk); prev();
    };
  }
  function prev() {
    var el = $('spPrev'); if (!el) return;
    if (!SP.prev || !SP.prev.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<h4>สุ่มได้ ' + SP.prev.length + ' ช่อง</h4><div class="sp-list">' + SP.prev.map(function (o, i) {
      return '<label class="sp-item"><input type="checkbox" data-spi="' + i + '" checked> <b>' + esc(o.loc) + '</b> <span class="small muted">ครั้งที่ ' + (kdCurrentPass(o.loc) - 1) + ' · 👤 ' + esc(spotPassBy(o.loc, kdCurrentPass(o.loc) - 1)) + (o.why.length ? ' · ' + esc(o.why.join(' · ')) : '') + '</span></label>';
    }).join('') + '</div><div class="actions"><button class="btn" id="spRe" type="button">🎲 สุ่มใหม่</button><button class="btn primary" id="spOk" type="button">🎯 ส่งไปตรวจ</button></div>';
    $('spRe').onclick = function () { $('spGo').click(); };
    $('spOk').onclick = function () {
      var add = []; Array.prototype.forEach.call(el.querySelectorAll('[data-spi]'), function (c) { if (c.checked) { var l = SP.prev[Number(c.getAttribute('data-spi'))].loc; add.push([l, kdCurrentPass(l) - 1]); } });
      if (!add.length) { toast('ยังไม่ได้เลือกช่อง'); return; }
      var b = this; b.disabled = true;
      api('setRoundSpot', { add: add }, S.user, ADMIN_PIN).then(function (d) {
        setKdCount(d); kdRefreshViews(); SP.prev = null; form(); prev(); res(); toast('🎯 ส่ง ' + add.length + ' ช่องไปตรวจแล้ว');
      }, function (err) { b.disabled = false; toast(err.message, 3500); });
    };
  }
  function res() {
    var el = $('spRes'); if (!el) return;
    var all = spotAll(); if (!all.length) { el.innerHTML = '<p class="small muted center">ยังไม่มีช่องที่ถูกสุ่มในรอบนี้</p>'; return; }
    var S2 = spotStats(all), t = S2.t;
    function tbl(title, rows) {
      return rows.length ? '<details><summary>' + title + '</summary><table class="kd-table"><thead><tr><th></th><th class="num">ตรวจ</th><th class="num">ผ่าน</th><th class="num">แม่นยำ</th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr class="' + (r.ok === r.n ? 'ok' : 'bad') + '"><td>' + esc(r.k) + '</td><td class="num">' + r.n + '</td><td class="num">' + r.ok + '</td><td class="num"><b>' + spotPct(r.ok, r.n) + '</b></td></tr>';
      }).join('') + '</tbody></table></details>' : '';
    }
    el.innerHTML = '<h4>ผลสุ่มเช็ครอบนี้</h4><div class="sp-sum">🎯 ทั้งหมด <b>' + all.length + '</b> · ⏳ รอตรวจ <b>' + t.wait + '</b> · ✅ ผ่าน <b>' + t.ok + '</b> · ❌ ไม่ผ่าน <b>' + t.bad + '</b>' + (t.n ? ' · ความแม่นยำ <b>' + spotPct(t.ok, t.n) + '</b>' : '') + '</div>' +
      tbl('👤 แยกตามคนนับ (คนที่ถูกตรวจ)', S2.by) + tbl('🗺 แยกตามโซน', S2.zone) +
      '<div class="sp-list">' + all.map(function (o) {
        var ic = SPOT_ST[o.st] || ['', o.st];
        return '<div class="sp-res sp-' + o.st + '"><div><b>' + esc(o.loc) + '</b> ' + ic[0] + ' ' + ic[1] +
          '<br><span class="small muted">ครั้งที่ ' + o.base + ' 👤 ' + esc(o.origBy || '—') + (o.auditBy ? ' → ตรวจโดย 👤 ' + esc(o.auditBy) : '') + ' · สุ่มโดย ' + esc(o.by || '') + '</span>' +
          (o.diffs.length ? '<br><span class="small">' + o.diffs.slice(0, 6).map(function (d) { return esc(d.k.replace('|', ' · Lot ')) + ': เดิม ' + kdFmt(d.a) + ' → ตรวจ ' + kdFmt(d.b); }).join('<br>') + (o.diffs.length > 6 ? '<br>… อีก ' + (o.diffs.length - 6) : '') + '</span>' : '') + '</div>' +
          (o.st === 'wait' && !kdRoundEnded() ? '<button class="btn small" data-spdel="' + esc(o.loc) + '" title="ยกเลิกการสุ่มช่องนี้">✕</button>' : '') + '</div>';
      }).join('') + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-spdel]'), function (b) {
      b.onclick = function () {
        var l = b.getAttribute('data-spdel'); if (!window.confirm('ยกเลิกการสุ่มเช็คช่อง ' + l + ' ?')) return;
        b.disabled = true;
        api('setRoundSpot', { del: [l] }, S.user, ADMIN_PIN).then(function (d) { setKdCount(d); kdRefreshViews(); form(); res(); toast('ยกเลิกแล้ว'); },
          function (err) { b.disabled = false; toast(err.message, 3000); });
      };
    });
  }
  form(); prev(); res();
}
// การ์ด "🎯 ช่องที่ต้องนับตรวจ" สำหรับคนนับ: แสดงเฉพาะชื่อช่อง (ไม่บอกยอดเดิม) · แตะเพื่อเริ่มนับ
function renderStockSpot() {
  var el = $('stkSpotCard'); if (!el) return;
  var wait = KD.viewRound || kdRoundEnded() ? [] : spotAll().filter(function (o) { return o.st === 'wait'; });
  var h = !wait.length ? '' : '<div class="find-box sp-card"><div><b>🎯 ช่องที่ต้องนับตรวจ (' + wait.length + ')</b> <span class="small muted">— ต้องเป็นคนละคนกับคนที่นับครั้งก่อน</span></div><div class="kd-chips">' +
    wait.map(function (o) { var mine = S.user && String(o.origBy).trim().toLowerCase() === String(S.user).trim().toLowerCase(); return '<button type="button" class="find-zone sp-chip' + (mine ? ' sp-mine' : '') + '" data-spgo="' + esc(o.loc) + '"' + (mine ? ' title="คุณนับครั้งก่อน — ให้คนอื่นนับ"' : '') + '>🎯 ' + esc(o.loc) + '</button>'; }).join('') + '</div></div>';
  if (el._h === h) return; el._h = h; el.innerHTML = h;
  Array.prototype.forEach.call(el.querySelectorAll('[data-spgo]'), function (b) { b.onclick = function () { startCountCell(b.getAttribute('data-spgo')); }; });
}
document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('#stkSpotBtn'); if (t) openSpotCheck(); });
function renderStockPub() {
  var el = $('stkPubCard'); if (!el) return;
  var x = pubCompute(), jobs = Object.keys(x.jobs).sort(), open = store('pda_stk_pub') === '1', BLD = stkBlind(); // ค่าเริ่มต้น = หุบ
  var cnt = { ok: 0, diff: 0, todo: 0, extra: 0 }; x.rows.forEach(function (r) { cnt[r.st]++; });
  var rows = x.rows.slice().sort(function (a, b) { var o = { diff: 0, extra: 1, todo: 2, ok: 3 }; return o[a.st] - o[b.st] || (a.key < b.key ? -1 : 1); });
  var lim = KD.pubAll ? 999 : 30;
  el.innerHTML = '<div class="find-box stk-pubbox"><button type="button" class="kd-loc-head" id="stkPubT"><span>📥 <b>Public area</b> — นับตามเลขงาน · Kingdee ' + KD.pub.length + ' รายการ' + (BLD ? '' : ' · ✅ ' + cnt.ok + ' · ⚠ ' + cnt.diff + ' · ○ ' + cnt.todo + (cnt.extra ? ' · ➕ ' + cnt.extra : '')) + '</span><span>' + (open ? '▲' : '▼') + '</span></button>' +
    (open ? '<div class="small muted">สแกน QR ป้ายงาน หรือพิมพ์เลขงาน แล้วสแกน/ใส่จำนวนของในงานนั้น — ระบบบันทึกเข้าเลขงานนั้นและจับคู่กับยอด Public ของ Kingdee ให้</div>' +
      '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="pubJob" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="สแกน / พิมพ์ เลขงาน"></div>' +
      '<button class="btn primary" id="pubGo">นับงานนี้</button><button class="btn" id="pubCam" title="สแกนด้วยกล้อง">📸</button></div>' +
      (jobs.length ? '<div class="small muted">งานที่นับแล้ว:</div><div class="kd-chips">' + jobs.map(function (j) {
        var ps = kdCurrentPass(j), mk = (KD.count && KD.count.marks || {})[j];
        return '<button type="button" class="find-zone" data-pubjob="' + esc(j) + '">' + esc(j.replace(/^PUB-/, '')) + ' (' + x.jobs[j].n + ')' + (mk ? ' ✔ รอบ ' + (ps - 1) + ' เสร็จ' : ' · ยังไม่กดเสร็จ') + '</button>';
      }).join('') + '</div>' : '') +
      (rows.length ? '<table class="kd-table"><thead><tr><th>รหัส · Lot</th><th class="num">Kingdee</th>' + (BLD ? '' : '<th class="num">นับได้</th><th></th>') + '</tr></thead><tbody>' + rows.slice(0, lim).map(function (r) {
        var e = r.k || r.a, pairs = r.a ? Object.keys(r.a.jobs).join(', ') : '';
        if (BLD) return r.k ? '<tr><td><b>' + esc(e.part) + '</b>' + (e.lot ? '<br><span class="small">Lot ' + esc(e.lot) + '</span>' : '') + (r.k.name ? '<br><span class="small muted">' + esc(r.k.name) + '</span>' : '') + '</td>' +
          '<td class="num">' + kdFmt(r.k.q) + ' <span class="small muted">' + esc(r.k.unit) + '</span></td></tr>' : ''; // Blind count: แสดงยอด Kingdee · ไม่แสดงยอดนับ / สถานะ / รายการที่คนอื่นนับเกิน
        return '<tr class="' + (r.st === 'ok' ? 'ok' : 'bad') + '"><td><b>' + esc(e.part) + '</b>' + (e.lot ? '<br><span class="small">Lot ' + esc(e.lot) + '</span>' : '') +
          (r.k && r.k.name ? '<br><span class="small muted">' + esc(r.k.name) + '</span>' : '') + (pairs ? '<br><span class="small muted">' + esc(pairs) + '</span>' : '') + '</td>' +
          '<td class="num">' + (r.k ? kdFmt(r.k.q) + ' <span class="small muted">' + esc(r.k.unit) + '</span>' : '—') + '</td>' +
          '<td class="num">' + (r.a ? kdFmt(r.a.q) + ' <span class="small muted">' + esc(r.a.unit) + '</span>' : '—') + '</td>' +
          '<td>' + PUB_ST[r.st][0] + '</td></tr>';
      }).join('') + '</tbody></table>' + (rows.length > lim ? '<button type="button" class="btn small" id="pubMore">ดูทั้งหมด ' + rows.length + ' รายการ</button>' : '') : '<div class="muted small center pad">ไม่มีรายการ Public ใน Kingdee</div>') : '') + '</div>';
  $('stkPubT').onclick = function () { store('pda_stk_pub', open ? '0' : '1'); renderStockPub(); };
  if (!open) return;
  function go(v) { var c = pubJobCode(v); if (!c) { toast('เลขงานไม่ถูกต้อง'); return; } startCountCell(c); }
  $('pubGo').onclick = function () { go($('pubJob').value); };
  $('pubJob').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(this.value); } });
  $('pubCam').onclick = function () { openCameraScanner(function (raw) { go(checkScan(raw).text || raw); }); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-pubjob]'), function (b) { b.onclick = function () { startCountCell(b.getAttribute('data-pubjob')); }; });
  if ($('pubMore')) $('pubMore').onclick = function () { KD.pubAll = true; renderStockPub(); };
}
function kdRefreshViews() {
  if (S.view === 'stock' && SDB.on) { renderStockDash(); return; }
  if (isKdView()) { renderKdSnap(); renderKdRound(); if (MAP.data) renderMapGrid(); }
  else if (S.view === 'map' && MAP.data) renderMapGrid();
  if (S.view === 'scan') renderKdLoc();
  if (S.view === 'history') renderHistoryList();
}
// เวลา snapshot (ISO UTC) → 'yyyy-MM-dd HH:mm' เวลาไทย
function kdSnapText() {
  var t = Date.parse(KD.snapshotAt); if (!t) return '';
  var d = new Date(t + 7 * 3600000);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
}
function kdQtyEq(a, b) { return a != null && b != null && Math.abs(a - b) <= Math.max(1, Math.abs(a)) * 0.0005; }
function kdNum(v) { var n = Number(v); return v === '' || v == null || isNaN(n) ? null : n; }
function kdFmt(n) { return n == null ? '—' : (Math.round(n * 1000) / 1000).toLocaleString('en-US'); }

// เทียบทั้งคลัง: ต่อช่อง → { st, keys:[{key, part, lot, k, a, eq}], nk, na, nd, marked }
function kdBase() { var b = KD.count && KD.count.base; return b === 'first' || b === 'mixed' || b === 'kdlive' ? b : 'kingdee'; }
// โหมด "Kingdee จริง": เขียวเฉพาะช่องที่ยอดนับตรง Kingdee ตอนนี้ · 📌 ยึดยอด = เลือกว่าจะเอาครั้งไหนไปเทียบ (ไม่ปิดช่องให้เอง)
function kdLive() { return kdBase() === 'kdlive'; }
function kdBaseName(b) { return b === 'first' ? 'รอบแรก' : b === 'mixed' ? 'รอบผสม' : b === 'kdlive' ? 'Kingdee จริง' : 'Kingdee'; }
function kdTickMemo(qk) {
  kdCompute.tq = qk; kdCompute.tc = KD.count; kdCompute.tk = kdCompute.key;
  if (!kdTickMemo.t) kdTickMemo.t = setTimeout(function () { kdTickMemo.t = 0; kdCompute.tq = null; }, 0);
}
function kdCompute() {
  // นับสต๊อก (stock / โหมดนับ) ใช้ชีต CountScans แยกต่างหาก · แท็บ Kingdee ใช้ชีต Scans หลัก
  var stockMode = S.view === 'stock' || isStockScan(), only = !stockMode && kdOnly();
  // เรียกซ้ำในรอบการวาดเดียวกัน (หน้าหนึ่งเรียกหลายสิบครั้ง) → ใช้ผลเดิมทันที ไม่ต้องสร้างคีย์ใหม่ (สร้างคีย์ทีละ ~20 ms ตอนข้อมูลเยอะ = ตัวการจอกระตุก)
  var qk = [S.view, stockMode, only, KD.mode, KD.rows.length, KD.countItems.length, S.countRecent.length, (S.recent || []).length, kdBase()].join('|');
  if (kdCompute.key && kdCompute.v && kdCompute.tq === qk && kdCompute.tc === KD.count && kdCompute.tk === kdCompute.key) return kdCompute.v;
  var items = (stockMode ? stockAllItems() : only ? [] : mapAllItems()).filter(function (it) { return !isTestUser(it.by); });
  var cnt = S.view === 'kd' ? {} : KD.count || {}, round = cnt.round, marks = cnt.marks || {}, marks2 = cnt.marks2 || {}; // แท็บ Kingdee = เทียบยอดล้วน ไม่สนรอบนับ
  var key = [stockMode ? stockOutsSig() : '', stockMode ? 'S' : only ? 'O' : 'K', KD.rows.length, KD.snapshotAt, KD.mode, stockMode ? KD.countItemsSig : MAP.itemsSig, items.length, JSON.stringify([round, marks, marks2, kdBase(), cnt.adopt || {}]), stockMode ? whSkipSig() + '|' + nocntSig() : '', stockMode ? KD.countItemsLoadedAt : MAP.loadedAt].join('|');
  if (kdCompute.key === key && kdCompute.v) { kdTickMemo(qk); return kdCompute.v; }
  var lot = KD.mode === 'lot', K = {}, A = {};
  function kk(part, l) { return lot ? part + '|' + l : part; }
  KD.rows.forEach(function (r) {
    if (stockMode && whSkipped(r[7])) return; // คลังที่แอดมินตั้งว่าไม่ต้องนับ
    if (r[0] !== 'Public area' && !LOCATION_SET[r[0]]) return; // ยอดที่เก็บไว้ในเครื่องจากก่อนตัดช่อง (เช่นชั้น C–F) → ไม่นับ
    var b = K[r[0]] || (K[r[0]] = {}), x = kk(r[1], r[2]);
    var e = b[x] || (b[x] = { part: r[1], lot: lot ? r[2] : '', q: 0, unit: r[4], name: r[5], spec: r[6], wh: r[7], lots: {} });
    e.q += r[3]; e.lots[r[2]] = 1;
  });
  items.forEach(function (it) {
    var b = A[it.loc] || (A[it.loc] = {}), x = kk(it.part, it.lot);
    var e = b[x] || (b[x] = { part: it.part, lot: lot ? it.lot : '', q: 0, unit: it.unit || '', n: 0, noQty: 0, pending: 0, lots: {} });
    var q = kdNum(it.qty); if (q == null) e.noQty++; else e.q += q;
    e.n++; if (it.pending) e.pending++; e.lots[it.lot] = 1; if (it.lotKd) e.lotKd = 1;
    if (it.by) { var bl = e.bys || (e.bys = []); if (bl.indexOf(it.by) < 0) bl.push(it.by); }
    if (it.at) { if (!e.at || it.at > e.at) { e.at = it.at; e.by = it.by; } if (!e.at0 || it.at < e.at0) e.at0 = it.at; }
  });
  // ตัดยอดออกหลังนับ → หักจากยอดที่นับได้ (เก็บยอดก่อนหักไว้ใน q0)
  if (stockMode) stockOutsActive(items).forEach(function (o) {
    var e = A[o.loc] && A[o.loc][kk(o.part, o.lot)]; if (!e) return;
    if (e.q0 == null) e.q0 = e.q;
    e.q = Math.round((e.q - o.q) * 1e6) / 1e6; e.out = Math.round(((e.out || 0) + o.q) * 1e6) / 1e6; (e.outs || (e.outs = [])).push(o);
  });
  // โหมด "รอบแรกเป็นหลัก": ยอดรอบแรกของแต่ละช่อง/รหัส (F) ใช้เป็นตัวเทียบแทน Kingdee
  var baseFirst = stockMode && kdBase() === 'first', F = {};
  if (baseFirst) stockAllRawItems().forEach(function (it) {
    if (it.pass !== 1 || isTestUser(it.by)) return;
    var q = kdNum(it.qty); if (q == null) return;
    var fb = F[it.loc] || (F[it.loc] = {}), fx = kk(it.part, it.lot); fb[fx] = (fb[fx] || 0) + q;
  });
  if (baseFirst) stockOuts().forEach(function (o) { var fb = F[o.loc], fx = kk(o.part, o.lot); if (fb && fb[fx] != null) fb[fx] = Math.round((fb[fx] - o.q) * 1e6) / 1e6; }); // รอบแรกเป็นหลัก: หักของที่ออกไปแล้ว
  // รอบผสม (คลังเท่านั้น): ครั้งแรกเทียบ Kingdee · ไม่ตรง → นับซ้ำ · ครั้งล่าสุดตรง Kingdee หรือตรงกับครั้งก่อนหน้าครั้งใดก็ได้ = จบ
  var baseMix = stockMode && kdBase() === 'mixed', PM = {};
  if (baseMix) {
    stockAllRawItems().forEach(function (it) {
      if (isTestUser(it.by) || isVirtLoc(it.loc)) return;
      var q = kdNum(it.qty), pl = PM[it.loc] || (PM[it.loc] = {}), pp = pl[it.pass || 1] || (pl[it.pass || 1] = {}), fx = kk(it.part, it.lot);
      pp[fx] = q == null || pp[fx] === null ? null : (pp[fx] || 0) + q; // ไม่มียอด = เทียบไม่ได้
    });
    stockOuts().forEach(function (o) { var pl = PM[o.loc]; if (pl) Object.keys(pl).forEach(function (n) { var fx = kk(o.part, o.lot); if (pl[n][fx] != null) pl[n][fx] = Math.round((pl[n][fx] - o.q) * 1e6) / 1e6; }); });
  }
  var map = (MAP.data && MAP.data.map) || {}, out = {}, sum = { has: 0, todo: 0, match: 0, diff: 0, missing: 0, extra: 0, kBins: 0, kHave: 0, counted: 0, recount: 0, fixed: 0, check: 0, outPlan: 0 };
  // นับสต๊อก: ต้องนับทุกช่องจริง (รวมช่องที่ Kingdee ไม่มีของ เพราะอาจมีของวางอยู่) · แท็บ Kingdee: เฉพาะช่องที่ Kingdee มีของ
  var allLocs = stockMode ? (window.LOCATIONS || []) : [];
  Object.keys(K).concat(Object.keys(A), allLocs).forEach(function (loc) {
    if (out[loc] || isVirtLoc(loc)) return; // ป้ายงาน Public ไม่ใช่ช่องชั้นวาง — ไม่ปนในสถิติผัง
    // ช่องที่ตั้งว่าไม่ต้องนับ: ยังไม่มีใครนับ → ข้าม · มีคนนับ (นอกผัง) → เทียบยอดปกติ แต่ไม่รวมในความคืบหน้า (sum) · Dashboard บอกจำนวนแยก
    var outPlan = stockMode && locNoCount(loc);
    if (outPlan && !A[loc] && !marks[loc]) return;
    var k = K[loc] || {}, a = A[loc] || {}, keys = [], nd = 0;
    Object.keys(k).concat(Object.keys(a)).forEach(function (x) {
      if (keys.some(function (y) { return y.key === x; })) return;
      var ke = k[x], ae = a[x];
      var unitBad = ke && ae && ae.unit && ke.unit && !unitSame(ae.unit, ke.unit);
      var eq = !!(ke && ae && !ae.noQty && !unitBad && kdQtyEq(ke.q, ae.q));
      if (!eq) nd++;
      keys.push({ key: x, part: (ke || ae).part, lot: (ke || ae).lot, k: ke || null, a: ae || null, eq: eq, unitBad: unitBad });
    });
    keys.sort(function (p, q) { return p.eq - q.eq || (p.part < q.part ? -1 : p.part > q.part ? 1 : p.lot < q.lot ? -1 : 1); });
    var nk = Object.keys(k).length, na = Object.keys(a).length, marked = marks[loc] || null;
    var last = stockMode ? null : (map[loc] && map[loc].last);
    var counted = stockMode ? (!round || !!marked || na > 0) : (!round || !!marked || !!(last && last >= round.start) || keys.some(function (y) { return y.a && y.a.pending; }));
    var st = !nk ? (na ? 'extra' : marked ? 'match' : 'todo') : !na ? (marked ? 'missing' : 'todo') : nd ? 'diff' : 'match'; // Kingdee ว่าง + นับแล้วว่าง = ตรง
    if (round && !counted) st = 'todo';
    if (only) { st = 'has'; last = null; }
    var marked2 = marks2[loc] && marks2[loc].length && Array.isArray(marks2[loc][0]) ? marks2[loc] : null;
    if (baseFirst && marked && !na && !nk) { if (!marked2) { st = 'diff'; nd = Math.max(nd, 1); } } // ช่องว่างตามรอบแรก → ต้องมีคนอื่นยืนยัน
    else if (baseFirst && marked && na) {
      if (!marked2) { st = 'diff'; nd = Math.max(nd, 1); } // รอบแรกเป็นตัวตั้ง: ยังไม่มีอะไรมายืนยัน → ต้องมีคนอื่นนับซ้ำ
      else { // นับซ้ำแล้ว → เทียบยอดล่าสุดกับรอบแรก
        var fl = F[loc] || {}, seenK = {}, nd2 = 0;
        keys.forEach(function (y) { seenK[y.key] = 1; var fq = fl[y.key]; y.eq = !!(fq != null && y.a && !y.a.noQty && kdQtyEq(fq, y.a.q)); if (!y.eq) nd2++; });
        Object.keys(fl).forEach(function (x) { if (!seenK[x]) nd2++; });
        nd = nd2; st = nd ? 'diff' : 'match';
      }
    }
    var agree = 0;
    if (baseMix && marked2 && na && st !== 'match' && st !== 'todo' && PM[loc]) {
      var pl = PM[loc], ps = Object.keys(pl).map(Number).sort(function (p, q) { return p - q; }), lp = ps[ps.length - 1], la = pl[lp];
      ps.slice(0, -1).some(function (n) {
        var pv = pl[n], ks = Object.keys(la);
        var eq = ks.length === Object.keys(pv).length && ks.every(function (x) { return la[x] != null && pv[x] != null && kdQtyEq(la[x], pv[x]); });
        if (eq) agree = n; return eq;
      });
      if (agree) { st = 'match'; nd = 0; }
    }
    var adopted = (cnt.adopt || {})[loc] || null;
    if (adopted && adopted[0] && (marked || na) && !(stockMode && kdLive())) { st = 'match'; nd = 0; } // แอดมินตัดสินยึดยอดครั้งที่ N แล้ว → จบ (โหมด Kingdee จริง: ใช้ยอดครั้งนั้นเทียบ Kingdee ตามปกติ)
    var bad = st === 'diff' || st === 'missing' || st === 'extra';
    // ขั้นนับซ้ำ: ไม่ตรง + กดนับรอบแรกแล้ว → ต้องนับซ้ำ (ไม่ตรงอีกก็นับซ้ำต่อจนกว่าจะตรง) · ตรงหลังนับซ้ำ = เสร็จ
    var stage = bad ? (marked ? 'recount' : null) : (st === 'match' && (marked2 || (adopted && adopted[0])) ? 'fixed' : null);
    var sc = stockMode ? LOCATION_SET[loc] || nk > 0 : nk > 0; // อยู่ในขอบเขตที่ต้องนับ (ตัวหารความคืบหน้า)
    out[loc] = { loc: loc, st: st, keys: keys, nk: nk, na: na, nd: nd, marked: marked, marked2: marked2, adopted: adopted, rc: marked2 ? marked2.length : 0, agree: agree, stage: stage, counted: counted, last: last, sc: !!sc && !outPlan, outPlan: outPlan };
    if (outPlan) { sum.outPlan++; return; }
    sum[st]++; if (stage) sum[stage]++; else if (bad) sum.check++;
    if (nk) sum.kHave++;
    if (sc) { sum.kBins++; if (st !== 'todo') sum.counted++; }
  });
  kdCompute.key = key;
  kdTickMemo(qk);
  return (kdCompute.v = { bins: out, sum: sum });
}

function kdTopHtml() {
  // ตัวเลือกการแสดงผลพับไว้ในบรรทัดเดียว (summary บอกค่าที่เลือกอยู่) — ไม่ให้หน้าจอรก
  return '<div class="kd-bar">' +
      '<div id="kdSnap" class="small muted kd-snap"></div>' +
      '<div class="seg kd-src"><button type="button" data-kdonly="0" class="' + (KD.only ? '' : 'active') + '">Kingdee + ผังแอป</button>' +
        '<button type="button" data-kdonly="1" class="' + (KD.only ? 'active' : '') + '">📦 Kingdee อย่างเดียว</button></div>' +
      '<details class="kd-opts" id="kdOpts"' + (store('pda_kd_opts') === '1' ? ' open' : '') + '><summary>⚙ <span id="kdOptsSum">' + kdOptsSummary() + '</span></summary>' +
        '<div class="kd-opt"><span class="small">เทียบระดับ</span><div class="seg"><button data-kdmode="lot" class="' + (KD.mode === 'lot' ? 'active' : '') + '">รหัส + Lot</button>' +
          '<button data-kdmode="part" class="' + (KD.mode === 'part' ? 'active' : '') + '">รหัสอย่างเดียว</button></div></div>' +
        '<div class="kd-opt"><span class="small">สีช่อง</span><div class="seg"><button data-kdcolor="cmp" class="' + (KD.color === 'cmp' ? 'active' : '') + '">' + (KD.only ? 'มีของ / ว่าง' : 'เทียบยอด') + '</button>' +
          '<button data-kdcolor="age" class="' + (KD.color === 'age' ? 'active' : '') + '">🕒 อายุในช่อง</button></div></div>' +
        '<div class="kd-opt"><span class="small">ลูกศร</span><div class="seg"><button class="' + (KDM.trail ? 'active' : '') + '" id="kdTrail" title="ลูกศร 10 ความเคลื่อนไหว Kingdee ล่าสุด">➜ ความเคลื่อนไหว ' + (KDM.trail ? 'เปิด' : 'ปิด') + '</button></div></div>' +
      '</details>' +
    '</div>' +
    '<div id="kdCap"></div><div id="kdStale"></div><div id="kdPub"></div><div id="kdXfer"></div>' +
    '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="kdfQ" class="field" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="สแกน / พิมพ์ รหัส · Lot · ชื่อพาร์ท · Spec" value="' + esc(KDF.q) + '">' +
      '<div id="kdfSug" class="ac-list hidden" role="listbox"></div></div>' +
      '<button class="btn primary" id="kdfCam" title="เปิดกล้องสแกนป้าย">📸 สแกน</button></div>' +
    '<div id="kdFind"></div>' +
    (KD.color === 'age'
      ? '<div class="map-legend small">' + KDA_BANDS.map(function (b, i) { return '<span><i class="lg kd-age' + i + '"></i>' + b[1] + '</span>'; }).join('') +
        '<span>เลขในช่อง = จำนวนวันของที่อยู่นานสุดในช่อง</span></div>'
      : '<div class="map-legend small">' + (KD.only ? '<span><i class="lg kd-has"></i>Kingdee มีของ</span><span><i class="lg empty"></i>ว่าง</span>' : Object.keys(KD_ST).map(function (k) {
      return '<span title="' + esc(KD_ST[k][2]) + '"><i class="lg kd-' + k + '"></i>' + KD_ST[k][1] + '</span>';
    }).join('')) + '<span><i class="lg kd-moved-lg"></i>Kingdee เปลี่ยน (ช่วงที่เลือก)</span></div>') +
    '<div id="kdList"></div><div id="kdMoves"></div>';
}
// หน้า "นับสต๊อก" (แยกจากแท็บ Kingdee): รอบนับ + ความคืบหน้า + รายการต้องตรวจ / ต้องนับซ้ำ + ผังสีตามผลนับ
// คำอธิบายวิธีใช้ในหน้านับสต๊อก ซ่อนได้ (จำค่าไว้) — ตารางสีช่องแสดงเสมอ
// ===== เดสก์ท็อป: ลากเส้นแบ่งปรับความกว้างแถบซ้าย / ผังขวา (หน้าผัง / Kingdee / นับสต๊อก · จำค่าแยกแต่ละหน้า) =====
// ดับเบิลคลิกที่เส้นแบ่ง = กลับขนาดเดิม
var SIDE_MIN = 260;
function sideSplitKey() { return 'pda_side_w_' + (S.view === 'stock' ? 'stock' : isKdView() ? 'kd' : 'map'); }
function sideSplitMax() { return Math.max(SIDE_MIN, Math.round(window.innerWidth * 0.65)); }
function sideSplitApply() {
  var main = $('main'), on = !!main && isMapView() && window.innerWidth >= 1000;
  document.body.classList.toggle('has-side-split', on);
  var h = $('sideSplit');
  if (!h) {
    h = document.createElement('div'); h.id = 'sideSplit'; h.className = 'side-split'; h.title = 'ลากเพื่อปรับความกว้าง · ดับเบิลคลิก = ขนาดเดิม';
    document.body.appendChild(h); sideSplitBind(h);
  }
  if (!on) return;
  var w = Number(store(sideSplitKey())) || 0;
  if (w) main.style.setProperty('--side-w', Math.min(sideSplitMax(), Math.max(SIDE_MIN, w)) + 'px'); else main.style.removeProperty('--side-w');
  sideSplitPos();
}
// วางเส้นแบ่งไว้กลางช่องว่างระหว่างคอลัมน์ (คำนวณจากคอลัมน์จริงของ grid)
function sideSplitPos() {
  var main = $('main'), h = $('sideSplit'); if (!main || !h || !document.body.classList.contains('has-side-split')) return;
  var cs = getComputedStyle(main), r = main.getBoundingClientRect();
  var col = parseFloat(String(cs.gridTemplateColumns).split(' ')[0]) || 0, gap = parseFloat(cs.columnGap) || 18;
  var hd = document.querySelector('header'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
  h.style.left = Math.round(r.left + (parseFloat(cs.paddingLeft) || 0) + col + gap / 2 - 7) + 'px';
  h.style.top = top + 'px'; h.style.height = (window.innerHeight - top) + 'px';
}
function sideSplitBind(h) {
  var drag = null;
  h.addEventListener('pointerdown', function (e) {
    var main = $('main'); if (!main) return;
    var cs = getComputedStyle(main);
    drag = { x: e.clientX, w: parseFloat(String(cs.gridTemplateColumns).split(' ')[0]) || 340 };
    h.classList.add('on'); document.body.classList.add('side-dragging');
    try { h.setPointerCapture(e.pointerId); } catch (er) {}
    e.preventDefault();
  });
  h.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var w = Math.min(sideSplitMax(), Math.max(SIDE_MIN, Math.round(drag.w + e.clientX - drag.x)));
    $('main').style.setProperty('--side-w', w + 'px'); drag.cur = w; sideSplitPos();
  });
  var end = function () {
    if (!drag) return;
    if (drag.cur) store(sideSplitKey(), String(drag.cur));
    drag = null; h.classList.remove('on'); document.body.classList.remove('side-dragging');
    window.dispatchEvent(new Event('resize')); // ผัง / ลูกศรความเคลื่อนไหว วาดตามขนาดใหม่
  };
  h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  h.addEventListener('dblclick', function () {
    try { localStorage.removeItem(sideSplitKey()); } catch (er) {}
    var m = $('main'); if (m) m.style.removeProperty('--side-w'); sideSplitPos(); window.dispatchEvent(new Event('resize'));
  });
  window.addEventListener('resize', function () { if (!drag) sideSplitApply(); });
  window.addEventListener('scroll', sideSplitPos, { passive: true });
}
// ===== โหมด TV (หน้านับสต๊อก): จอใหญ่ดูความคืบหน้า — ตัวเลขรวม + แยกตามจำนวนครั้งที่นับ (นับ 1, 2, 3, 4+) + อันดับคนนับ =====
function stkTvOn() { return S.view === 'stock' && store('pda_stk_tv') === '1'; }
function stkTvApply() {
  var on = stkTvOn(); document.body.classList.toggle('tv-mode', on);
  var f = Number(store('pda_tv_zoom') || 100); document.body.style.setProperty('--tv-zoom', (f / 100).toString());
  if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) { try { document.documentElement.requestFullscreen().catch(function () {}); } catch (e) { /* ไม่รองรับ */ } }
  if (!on && document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e2) { /* ignore */ } }
}
function stkTvInit() {
  var ab = $('stkAccBtn'); if (ab) ab.onclick = kdAccuracyModal;
  var b = $('stkTvBtn'); if (b) b.onclick = function () { store('pda_stk_tv', '1'); stkTvApply(); kdRefreshViews(); };
  document.body.classList.toggle('tv-mode', stkTvOn());
  document.body.style.setProperty('--tv-zoom', (Number(store('pda_tv_zoom') || 100) / 100).toString());
}
function tvBreakdown(x) {
  // จำนวนช่องแยกตาม "นับไปแล้วกี่ครั้ง": k = 1..3, 4 = 4+ · แต่ละกลุ่มแยก ตรง(จบ) / ยังไม่ตรง
  var g = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0] }, none = 0, prog = 0, total = 0, ok = 0;
  Object.keys(x.bins).forEach(function (c) {
    var b = x.bins[c]; if (!b.sc) return; total++;
    var rd = b.marked ? 1 + (b.marked2 ? b.marked2.length : 0) : 0;
    if (!rd) { if (b.na) prog++; else none++; return; }
    var k = Math.min(rd, 4), isOk = b.st === 'match'; g[k][isOk ? 0 : 1]++; if (isOk) ok++;
  });
  return { g: g, none: none, prog: prog, total: total, ok: ok };
}
function renderTvPanel(x, nOk) {
  var el = $('tvPanel'); if (!el) return;
  if (!stkTvOn()) { el.innerHTML = ''; return; }
  var t = tvBreakdown(x), s = x.sum, done = 0; for (var k = 1; k <= 4; k++) done += t.g[k][0] + t.g[k][1];
  var pct = t.total ? Math.floor(done * 100 / t.total) : 0;
  var d = new Date(), z = function (n) { return ('0' + n).slice(-2); };
  // แถบที่ 1 = progress รวม: ตรง(จบ) · ไม่ตรง · กำลังนับ · ยังไม่นับ
  var bad = done - t.ok;
  var seg1 = [['kd-rd-ok', 'ตรงกัน (จบ)', t.ok], ['kd-rd2', 'ไม่ตรง', bad], ['kd-prog', 'กำลังนับ', t.prog], ['kd-stk-todo', 'ยังไม่นับ', t.none]];
  // แถบที่ 2 = breakdown แยกตามจำนวนครั้งที่นับ (ทุกช่องที่นับแล้ว ไม่ว่าตรงหรือไม่): นับ 1, 2, 3, 4+ ครั้ง
  var seg2 = [1, 2, 3, 4].map(function (k) { return ['kd-rd' + k, k === 4 ? 'นับ 4+ ครั้ง' : 'นับ ' + k + ' ครั้ง', t.g[k][0] + t.g[k][1]]; });
  function barOf(segs, tot) { return segs.map(function (g) { var w = tot ? g[2] * 100 / tot : 0; return g[2] ? '<i class="' + g[0] + '" style="width:' + w + '%">' + (w >= 4 ? g[2] : '') + '</i>' : ''; }).join(''); }
  function legOf(segs) { return segs.map(function (g) { return '<span class="tv-lg"><i class="lg ' + g[0] + '"></i>' + g[1] + ' <b>' + g[2] + '</b></span>'; }).join(''); }
  var barHtml = barOf(seg1, t.total), legHtml = legOf(seg1), bar2Html = barOf(seg2, done), leg2Html = legOf(seg2);
  var ranks = stkWhoData().map(function (o) {
    var n = 0; o.locs.forEach(function (l) { n += Object.keys(o.cells[l]).length; });
    return { name: o.name, n: n, last: o.last };
  }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
  el.innerHTML = '<div class="tv-wrap"><div class="tv-main">' +
    '<div class="tv-head"><div class="tv-title">📦 นับสต๊อก <span class="muted">' + z(d.getDate()) + '/' + z(d.getMonth() + 1) + '</span></div>' +
      '<div class="tv-big"><b>' + done.toLocaleString() + '</b><span>/' + t.total.toLocaleString() + ' ช่อง</span><em>' + pct + '%</em></div>' +
      '<div class="tv-clock">' + z(d.getHours()) + ':' + z(d.getMinutes()) + '</div></div>' +
    '<div class="stk-bar tv-bar tv-seg">' + barHtml + '</div><div class="tv-legend">' + legHtml + '</div>' +
    '<div class="tv-sub">Breakdown ตามจำนวนครั้งที่นับ (ช่องที่นับแล้ว ' + done + ' ช่อง)</div>' +
    '<div class="stk-bar tv-bar tv-seg tv-bar2">' + bar2Html + '</div><div class="tv-legend">' + leg2Html + '</div>' +
    '<div class="tv-sum"><span>✔ ตรงแล้ว <b>' + t.ok + '</b></span><span>⚠ ไม่ตรง <b>' + (done - t.ok) + '</b></span><span>… กำลังนับ <b>' + t.prog + '</b></span><span>☐ ยังไม่นับ <b>' + t.none + '</b></span></div>' +
    '</div>' +
    '<div class="tv-side">' +
    '<h3>👥 ใครนับไปกี่ครั้ง</h3>' + (ranks.length ? '<ol class="tv-rank">' + ranks.map(function (r) {
      return '<li><span>' + esc(r.name) + '</span><b>' + r.n + '</b><small>' + (r.last ? esc(String(r.last).slice(11, 16)) : '') + '</small></li>';
    }).join('') + '</ol>' : '<div class="muted small">ยังไม่มีใครนับ</div>') +
    '<div class="tv-tools"><button type="button" class="btn small" id="tvZm">A−</button><button type="button" class="btn small" id="tvZp">A+</button>' +
    '<button type="button" class="btn small" id="tvExit">✕ ออก</button></div>' +
    '<div class="muted small">อัปเดตเองทุก 5 วินาที</div></div></div>';
  function zoom(dv) { var f = Math.max(60, Math.min(200, Number(store('pda_tv_zoom') || 100) + dv)); store('pda_tv_zoom', String(f)); document.body.style.setProperty('--tv-zoom', (f / 100).toString()); }
  $('tvZm').onclick = function () { zoom(-10); }; $('tvZp').onclick = function () { zoom(10); };
  $('tvExit').onclick = function () { store('pda_stk_tv', '0'); stkTvApply(); kdRefreshViews(); };
}
function stkHelpInit() {
  var b = $('stkHelpBtn'); if (!b) return;
  function paint() { var on = store('pda_stk_help') === '1'; document.body.classList.toggle('stk-help-on', on); b.textContent = on ? 'ℹ️ ซ่อนคำอธิบาย' : 'ℹ️ แสดงคำอธิบาย'; }
  b.onclick = function () { store('pda_stk_help', store('pda_stk_help') === '1' ? '0' : '1'); paint(); };
  paint();
}
function stockTopHtml() {
  return '<div id="kdSnap" class="small muted kd-snap"></div><div id="kdStale"></div>' +
    '<div id="kdRound" class="kd-round"></div>' +
    '<div class="small muted stock-how stk-help">ขั้นตอน: <b>1</b> แตะช่อง (หรือสแกน QR ช่อง / สแกน-พิมพ์ชื่อพาร์ทในช่องค้นหา) แล้วสแกนของได้เลย (บันทึกลงชีท <code>CountScans</code> แยกต่างหาก ไม่กระทบยอดเก่า) → <b>2</b> กด "✔ สแกนครบ นับช่องนี้เสร็จ" → <b>3</b> ช่องที่ไม่ตรงไปอยู่ใน 🔁 ต้องนับซ้ำ</div>' +
    (stkBlind() ? '<div class="msg small blind-note">🙈 <b>โหมด blind</b> — ทุกคนเห็นยอด Kingdee แต่เห็นเฉพาะยอดที่ตัวเองนับ (ไม่เห็นยอดของกันและกัน) · รายงาน / ยอดของคนอื่น เห็นได้เฉพาะแอดมิน (กด 🔒 ที่หัวแอป)</div>'
      : (stkBlindOff() && !KD.viewRound ? '<div class="msg small">👁 แอดมินปลดโหมด Blind แล้ว — ทุกคนเห็นยอดที่คนอื่นนับ / รายงาน' + (KD.count.round.blindBy ? ' (โดย ' + esc(KD.count.round.blindBy) + ')' : '') + '</div>' : '')) +
    (stkPhotoOff() && !KD.viewRound ? '<div class="msg small">📷 แอดมินปิดการบังคับถ่ายรูปแล้ว — บันทึกยอดนับได้โดยไม่ต้องถ่ายรูป' + (KD.count.round.photoBy ? ' (โดย ' + esc(KD.count.round.photoBy) + ')' : '') + '</div>' : '') +
    '<div id="noteBar"></div>' +
    '<button type="button" class="btn stk-dash-btn" id="stkDashBtn">📊 Dashboard — ยอดรวมต่อพาร์ท (Kingdee vs นับได้)' + (function () { var n = newSince(newSeen()).length; return n ? ' <span class="sdb-newb">🆕 ' + n + '</span>' : ''; })() + '</button>' +
    (KD.count && KD.count.round && !KD.viewRound ? '<button type="button" class="btn stk-out-btn" id="stkOutBtn">📤 ตัดยอดออกหลังนับ (ขาย / เบิก)' + (stockOuts().length ? ' <span class="badge">' + stockOuts().length + '</span>' : '') + '</button>' : '') +
    '<button type="button" class="btn primary stk-pick" id="stkPick">📍 เลือก Location ที่จะนับ' + (S.location ? ' <span class="muted small">(ล่าสุด ' + esc(S.location) + ')</span>' : '') + '</button>' +
    '<div class="kdf-bar"><div class="ac-wrap kdf-wrap"><input id="kdfQ" class="field" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="สแกน / พิมพ์ รหัส · Lot · ชื่อพาร์ท · Spec · ช่อง" value="' + esc(KDF.q) + '">' +
      '<div id="kdfSug" class="ac-list hidden" role="listbox"></div></div>' +
      '<button class="btn primary" id="kdfCam" title="เปิดกล้องสแกนป้าย">📸 สแกน</button></div>' +
    '<div id="kdFind"></div>' +
    '<div class="map-legend small"><span><i class="lg empty"></i>Kingdee ไม่มีของ</span><span><i class="lg kd-stk-todo"></i>ยังไม่นับ (Kingdee มีของ)</span><span><i class="lg kd-prog"></i>กำลังสแกน</span></div>' +
    '<div class="map-legend small"><b>ตัวเลข = นับไปแล้วกี่ครั้ง:</b><span><i class="lg kd-rd-ok"></i>ตรง (จบ)</span><span><i class="lg kd-rd1"></i>ครั้งที่ 1 ไม่ตรง</span>' +
      '<span><i class="lg kd-rd2"></i>ครั้งที่ 2 ไม่ตรง</span><span><i class="lg kd-rd3"></i>ครั้งที่ 3 ไม่ตรง</span><span><i class="lg kd-rd4"></i>ครั้งที่ 4+</span></div>' +
    '<div class="small muted stk-help">กติกา: นับครั้งที่ 1 → กดนับเสร็จ → ถ้าไม่ตรง Kingdee ให้<b>อีกคน</b>นับซ้ำ (ครั้งที่ 2, 3, 4…) จนกว่าจะตรง</div>' +
    '<div id="stkSpotCard"></div><div id="stkPubCard"></div><div id="kdList"></div>';
}
function kdOptsSummary() {
  return '<b>' + (KD.mode === 'lot' ? 'รหัส + Lot' : 'รหัสอย่างเดียว') + '</b> · <b>' + (KD.color === 'age' ? '🕒 อายุในช่อง' : KD.only ? 'มีของ / ว่าง' : 'เทียบยอด') + '</b>' + (KDM.trail ? ' · <b>➜ ความเคลื่อนไหว</b>' : '');
}
function bindKdTop() {
  $('kdOpts').addEventListener('toggle', function () { store('pda_kd_opts', this.open ? '1' : '0'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-kdmode]'), function (b) {
    b.onclick = function () { KD.mode = b.getAttribute('data-kdmode'); store('pda_kd_mode', KD.mode); kdCompute.key = null; renderMap(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-kdonly]'), function (b) {
    b.onclick = function () {
      KD.only = b.getAttribute('data-kdonly') === '1'; store('pda_kd_only', KD.only ? '1' : '0'); kdCompute.key = null; KD.more = 0;
      renderMap(); renderKdFind();
      toast(KD.only ? 'แสดงเฉพาะข้อมูล Kingdee — ซ่อนข้อมูลจากผังแอปแล้ว' : 'แสดงข้อมูลผังแอปเทียบกับ Kingdee แล้ว', 2500);
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-kdcolor]'), function (b) {
    b.onclick = function () { KD.color = b.getAttribute('data-kdcolor'); store('pda_kd_color', KD.color); KD.more = 0; renderMap(); };
  });
  loadKdAges();
  renderKdSnap(); renderKdRound(); renderKdMoves(); bindKdFind();
  $('kdTrail').onclick = function () {
    KDM.trail = !KDM.trail; store('pda_kdm_trail', KDM.trail ? '1' : '0');
    this.classList.toggle('active', KDM.trail); this.textContent = '➜ ความเคลื่อนไหว ' + (KDM.trail ? 'เปิด' : 'ปิด');
    $('kdOptsSum').innerHTML = kdOptsSummary(); rpPaint();
  };
  if (Date.now() - KDM.loadedAt > 60000) loadKdMoves();
}
// ยอด Kingdee ค้าง: ไฟล์ต้นทางยังอัปเดตเวลา แต่ตัวเลขไม่เปลี่ยนเลยเกิน 2 ชม. ทำงาน (จ.–ส. 08:00–18:00)
function kdStaleHours() {
  var t0 = kdTs(KDM.dataSince), t1 = kdTs(KDM.snapAt);
  if (!t0 || !t1 || t1 <= t0) return 0;
  var h = 0, step = 15 * 60000, end = Date.now(), t = Math.max(t0, end - 14 * 86400000);
  for (; t < end; t += step) { var d = new Date(t), hr = d.getHours(); if (d.getDay() !== 0 && hr >= 8 && hr < 18) h += 0.25; }
  return h;
}
function kdStaleHtml(short) {
  if (kdStaleHours() < 2) return '';
  return short ? '<span class="err-text"> · ⚠ ยอดไม่เปลี่ยนตั้งแต่ ' + esc(kdWhen(KDM.dataSince)) + '</span>'
    : '<div class="kd-stale">⚠ <b>ยอด Kingdee ไม่เปลี่ยนเลยตั้งแต่ ' + esc(kdWhen(KDM.dataSince)) + '</b> (' + esc(agoText(KDM.dataSince)) + ')' +
      '<br><span class="small">ไฟล์ต้นทางยังส่งมาทุก 10 นาที แต่ตัวเลขเหมือนเดิมทุกรอบ — ตัวดึงข้อมูล Kingdee ของทีมอาจหยุดทำงาน ยอดที่เห็นอาจไม่ใช่ยอดล่าสุด</span></div>';
}
// สรุปพื้นที่: Location ทั้งหมด (จากไฟล์ Location ของ Kingdee) · ใช้แล้ว = มีของใน Kingdee หรือมีกล่องที่สแกนในแอป · ว่าง = ไม่มีทั้งสองระบบ
// ไม่นับ Public area (ไม่ใช่ช่องชั้นวาง) · เลือกได้ว่าจะรวมโซน CO / CP / CQ หรือไม่ (จำไว้ในเครื่อง)
var KDCAP = { open: store('pda_kdcap_open') === '1', cpq: store('pda_kdcap_cpq') !== '0', wOpen: store('pda_kdcap_wopen') === '1' };
var KDCAP_ZONES = ['CO', 'CP', 'CQ'];
function renderKdCap() {
  var el = $('kdCap'); if (!el) return;
  var all = (window.LOCATIONS || []).filter(function (c) { return KDCAP.cpq || KDCAP_ZONES.indexOf(locZone(c)) < 0; }), set = {}, kUse = {}, aUse = {};
  all.forEach(function (c) { set[c] = 1; });
  KD.rows.forEach(function (r) { if (set[r[0]]) kUse[r[0]] = 1; });
  var appReady = !!(MAP.loadedAt || MAP.items.length);
  var only = kdOnly(), tdA = function (n) { return only ? '' : '<td>' + n + '</td>'; }, thA = only ? '' : '<th>แอป</th>';
  if (only) appReady = true; else mapAllItems().forEach(function (it) { if (set[it.loc] && !isTestUser(it.by)) aUse[it.loc] = 1; });
  var zones = {}, tot = { n: 0, used: 0, k: 0, a: 0 }, whs = {}, mis = whAny() ? whMis() : {};
  all.forEach(function (c) {
    var z = locZone(c), o = zones[z] || (zones[z] = { n: 0, used: 0, k: 0, a: 0 }), k = !!kUse[c], a = !!aUse[c];
    // แยกตามคลัง (คลังที่แอดมินกำหนดให้ช่อง)
    var w = whOf(c), q = whs[w] || (whs[w] = { n: 0, used: 0, k: 0, a: 0, bad: 0 });
    q.n++; if (k) q.k++; if (a) q.a++; if (k || a) q.used++; if (mis[c]) q.bad++;
    o.n++; tot.n++;
    if (k) { o.k++; tot.k++; }
    if (a) { o.a++; tot.a++; }
    if (k || a) { o.used++; tot.used++; }
  });
  var pct = function (x, n) { return n ? Math.floor(x * 100 / n) : 0; };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var kReady = KD.rows.length > 0;
  var html = '<div class="kd-cap">' +
    '<div class="kd-cap-h">📦 พื้นที่ Location <span class="muted small">' + (kReady ? '' : 'รอยอด Kingdee… ') + (appReady ? '' : 'รอข้อมูลสแกน…') + '</span></div>' +
    '<div class="seg kd-cap-seg"><button type="button" data-kdcpq="1" class="' + (KDCAP.cpq ? 'active' : '') + '">รวม CO CP CQ</button>' +
      '<button type="button" data-kdcpq="0" class="' + (KDCAP.cpq ? '' : 'active') + '">ไม่รวม CO CP CQ</button></div>' +
    '<div class="stats kd-cap-stats"><div><b>' + fmt(tot.n) + '</b><span>ทั้งหมด</span></div>' +
      '<div><b class="kd-cap-used">' + fmt(tot.used) + '</b><span>ใช้แล้ว (' + pct(tot.used, tot.n) + '%)</span></div>' +
      '<div><b class="kd-cap-free">' + fmt(tot.n - tot.used) + '</b><span>ว่าง (' + pct(tot.n - tot.used, tot.n) + '%)</span></div></div>' +
    '<div class="kd-cap-bar" title="ใช้แล้ว ' + pct(tot.used, tot.n) + '%"><i style="width:' + pct(tot.used, tot.n) + '%"></i></div>' +
    '<div class="small muted">' + (only ? 'ใช้แล้ว = มีของใน Kingdee · ไม่นับ Public area' : 'ใช้แล้ว = มีของใน Kingdee หรือมีกล่องที่สแกนในแอป · ไม่นับ Public area') + (KDCAP.cpq ? '' : ' · ไม่รวมโซน CO CP CQ') + ' · Kingdee มีของ ' + fmt(tot.k) + ' ช่อง' + (only ? '' : ' · แอปสแกนแล้ว ' + fmt(tot.a) + ' ช่อง') + '</div>' +
    '<details id="kdCapZ"' + (KDCAP.open ? ' open' : '') + '><summary class="small">แยกตามโซน</summary><table class="kd-cap-t"><thead><tr><th>โซน</th><th>ทั้งหมด</th><th>ใช้แล้ว</th><th>ว่าง</th><th>Kingdee</th>' + thA + '<th></th></tr></thead><tbody>' +
      Object.keys(zones).sort().map(function (z) {
        var o = zones[z], p = pct(o.used, o.n);
        return '<tr><td><b>' + esc(z) + '</b></td><td>' + o.n + '</td><td>' + o.used + '</td><td class="kd-cap-free">' + (o.n - o.used) + '</td><td>' + o.k + '</td>' + tdA(o.a) +
          '<td class="kd-cap-pc"><span class="kd-cap-mini"><i style="width:' + p + '%"></i></span>' + p + '%</td></tr>';
      }).join('') + '</tbody></table></details>' +
    '<details id="kdCapW"' + (KDCAP.wOpen ? ' open' : '') + '><summary class="small">แยกตามคลัง <span class="muted">(คลังที่กำหนดให้ช่อง)</span></summary>' +
      (!whAny() ? '<div class="small muted">ยังไม่ได้กำหนดคลังให้ช่อง — แอดมิน: 📏 ความสูง / 🏭 คลังช่อง → ลากเลือกช่อง → 🏭 ตั้งคลัง</div>' :
      '<table class="kd-cap-t"><thead><tr><th>คลัง</th><th>ทั้งหมด</th><th>ใช้แล้ว</th><th>ว่าง</th><th>Kingdee</th>' + thA + '<th></th></tr></thead><tbody>' +
      Object.keys(whs).sort(function (a, b) { return !a ? 1 : !b ? -1 : kdPubWhShort(a) < kdPubWhShort(b) ? -1 : 1; }).map(function (w) {
        var o = whs[w], p = pct(o.used, o.n);
        return '<tr' + (w ? '' : ' class="muted"') + '><td>' + (w ? '<span class="wh-tag" style="background:' + whColor(w) + ';margin-left:0" title="' + esc(w) + '">' + esc(whShort(w)) + '</span>' : 'ยังไม่กำหนด') + (o.bad ? ' <b class="err-text" title="ผิดคลัง">⚠' + o.bad + '</b>' : '') + '</td>' +
          '<td>' + fmt(o.n) + '</td><td>' + fmt(o.used) + '</td><td class="kd-cap-free">' + fmt(o.n - o.used) + '</td><td>' + o.k + '</td>' + tdA(o.a) +
          '<td class="kd-cap-pc"><span class="kd-cap-mini"><i style="width:' + p + '%"></i></span>' + p + '%</td></tr>';
      }).join('') + '</tbody></table><div class="small muted">⚠ = ช่องที่ Kingdee มีของของคลังอื่นอยู่ (ผิดคลัง)</div>') + '</details>' +
    kdWhPalHtml(set) + '</div>';
  // เนื้อหาเดิม → ไม่เขียน DOM ใหม่ (หน้านี้วาดซ้ำบ่อยจากซิงก์/ตัวจับเวลา · iPhone ค้าง/กระตุกเมื่อสร้าง dropdown + ช่องค้นหาใหม่ทุกครั้ง)
  if (el._html === html && el.firstChild) return;
  var ae = document.activeElement; if (ae && ae.id === 'kdWpQ' && el.contains(ae)) return; // กำลังพิมพ์ค้นหาคลัง → ไม่วาดทับ
  el._html = html; el.innerHTML = html;
  KDWP.set = set;
  kdWhPalBind();
  $('kdCapW').addEventListener('toggle', function () { KDCAP.wOpen = this.open; store('pda_kdcap_wopen', this.open ? '1' : '0'); });
  $('kdCapZ').addEventListener('toggle', function () { KDCAP.open = this.open; store('pda_kdcap_open', this.open ? '1' : '0'); });
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdcpq]'), function (b) {
    b.onclick = function () { KDCAP.cpq = b.getAttribute('data-kdcpq') === '1'; store('pda_kdcap_cpq', KDCAP.cpq ? '1' : '0'); renderKdCap(); };
  });
}
// จำนวนพาเลทต่อคลัง (Kingdee): 1 ช่องที่มีของ = 1 พาเลท · ช่องเดียวมีของ 2 คลัง = นับให้ทั้ง 2 คลัง · Public area ไม่มีช่อง → แสดงเป็นจำนวนรายการแยก
var KDWP = { open: store('pda_kdwp_open') === '1', q: '' };
function kdWhPallets(set, rowOk) {
  var wh = {};
  KD.rows.forEach(function (r) {
    if (!set[r[0]] || (rowOk && !rowOk(r))) return;
    var w = r[7] || '(ไม่ระบุคลัง)', o = wh[w] || (wh[w] = { locs: {}, zones: {} });
    if (!o.locs[r[0]]) { o.locs[r[0]] = 1; var z = locZone(r[0]); o.zones[z] = (o.zones[z] || 0) + 1; }
  });
  return Object.keys(wh).map(function (w) { return { wh: w, n: Object.keys(wh[w].locs).length, zones: wh[w].zones }; }).sort(function (a, b) { return b.n - a.n; });
}
function kdWhPalHtml(set) {
  return '<details id="kdWhPal"' + (KDWP.open ? ' open' : '') + '><summary class="small">🏭 จำนวนพาเลทต่อคลัง <span class="muted">(1 ช่องที่มีของ = 1 พาเลท)</span></summary>' +
    '<input id="kdWpQ" class="field kd-wpq" autocomplete="off" placeholder="ค้นหาคลัง เช่น FG, Semi, Raw · หรือโซน เช่น CA" value="' + esc(KDWP.q) + '">' +
    '<div id="kdWpOut">' + (KDWP.open ? kdWhPalBody(set) : '') + '</div>' +
    '<div class="small muted">นับจากยอด Kingdee ล่าสุด' + (KDCAP.cpq ? '' : ' · ไม่รวมโซน CO CP CQ') + ' · Public area ไม่มีช่อง จึงแสดงเป็นจำนวนรายการ ไม่นับเป็นพาเลท</div></details>';
}
// ตารางพาเลทต่อคลัง (คำนวณเฉพาะตอนกางอยู่)
function kdWhPalBody(set) {
  var list = kdWhPallets(set), q = KDWP.q.trim().toUpperCase(), pub = {};
  (KD.pub || []).forEach(function (r) { var w = r[7] || '(ไม่ระบุคลัง)'; pub[w] = (pub[w] || 0) + 1; });
  var shown = list.filter(function (x) { return !q || (x.wh + ' ' + kdPubWhShort(x.wh)).toUpperCase().indexOf(q) >= 0 || Object.keys(x.zones).some(function (z) { return z === q; }); });
  var tot = shown.reduce(function (a, x) { return a + x.n; }, 0);
  return (shown.length ? '<table class="kd-cap-t kd-wp-t"><thead><tr><th>คลัง</th><th>พาเลท</th><th>แยกโซน</th><th>Public area</th></tr></thead><tbody>' +
      shown.map(function (x) {
        var zs = Object.keys(x.zones).sort().map(function (z) { return esc(z) + ' ' + x.zones[z]; }).join(' · ');
        return '<tr><td><b>' + esc(kdPubWhShort(x.wh)) + '</b>' + (kdPubWhShort(x.wh) !== x.wh ? '<div class="small muted">' + esc(x.wh) + '</div>' : '') + '</td><td><b>' + x.n.toLocaleString('en-US') + '</b></td>' +
          '<td class="small">' + zs + '</td><td class="small muted">' + (pub[x.wh] ? pub[x.wh] + ' รายการ' : '-') + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>รวม' + (q ? 'ที่ค้นเจอ' : '') + '</td><td><b>' + tot.toLocaleString('en-US') + '</b></td><td colspan="2" class="small muted">ช่องที่มีของหลายคลังนับให้ทุกคลัง</td></tr></tfoot></table>'
      : '<div class="small muted">' + (KD.rows.length ? 'ไม่พบคลังที่ค้นหา' : 'รอยอด Kingdee…') + '</div>');
}
function kdWhPalBind() {
  var d = $('kdWhPal'), q = $('kdWpQ'); if (!d) return;
  function fill() { var o = $('kdWpOut'); if (o) o.innerHTML = KDWP.open ? kdWhPalBody(KDWP.set || {}) : ''; }
  d.addEventListener('toggle', function () {
    if (KDWP.open === d.open) return; // details ที่สร้างใหม่แบบ open ก็ยิง toggle — ไม่ต้องทำอะไร
    KDWP.open = d.open; store('pda_kdwp_open', d.open ? '1' : '0'); fill();
    var c = $('kdCap'); if (c) c._html = ''; // สถานะเปลี่ยน → รอบหน้าวาดใหม่ตามจริง
  });
  // พิมพ์ค้นหา: อัปเดตเฉพาะตาราง (ไม่สร้างช่องค้นหาใหม่ → คีย์บอร์ด iPhone ไม่เด้งปิด/เปิด)
  q.oninput = function () {
    KDWP.q = q.value; clearTimeout(KDWP.tm);
    KDWP.tm = setTimeout(function () { fill(); var c = $('kdCap'); if (c) c._html = ''; }, 150);
  };
}
function renderKdSnap() {
  var el = $('kdSnap'); if (!el) return;
  var st = $('kdStale'); if (st) st.innerHTML = kdStaleHtml();
  renderKdPub(); renderKdXfer(); renderKdCap();
  el.innerHTML = KD.loading ? '⏳ กำลังดึงยอด Kingdee…'
    : KD.err ? '<span class="err-text">' + esc(KD.err) + '</span>' + (KD.rows.length ? ' (ใช้ข้อมูลล่าสุดที่มี)' : '')
    : KD.snapshotAt ? 'ยอด Kingdee ณ <b>' + esc(fmtWhen(kdSnapText())) + '</b> · ' + KD.rows.length.toLocaleString() + ' แถว' : '';
}
// ===== 🕘 นับเพิ่มล่าสุด: รายการนับตามช่วงเวลา + แจ้งเตือนนับเพิ่มตั้งแต่ "ดูล่าสุด" ของเครื่องนี้ =====
var NEWC = { rng: 'seen', from: '' };
function nowBkkMin() { return bkkMin(new Date().toISOString()); }
function bkkMinAgo(ms) { return bkkMin(new Date(Date.now() - ms).toISOString()); }
function newCountItems() { return stockAllRawItems().filter(function (it) { return it.at && !isTestUser(it.by); }); }
// จุด "ดูล่าสุด" (ต่อรอบนับ) · ครั้งแรกตั้งเป็นรายการล่าสุดที่มี → ไม่แจ้งของเก่าทั้งหมด
function newSeen() {
  var rs = (KD.count && KD.count.round && KD.count.round.start) || '', o = storeJson('pda_new_seen');
  if (o && o.r === rs && o.at) return o.at;
  if (!KD.countItemsLoadedAt) return '';
  var mx = newCountItems().reduce(function (m, it) { return String(it.at) > m ? String(it.at) : m; }, '') || nowBkkMin();
  storeJson('pda_new_seen', { r: rs, at: mx }); return mx;
}
function newMarkSeen() {
  var rs = (KD.count && KD.count.round && KD.count.round.start) || '';
  var mx = newCountItems().reduce(function (m, it) { return String(it.at) > m ? String(it.at) : m; }, newSeen());
  storeJson('pda_new_seen', { r: rs, at: mx });
}
function newSince(from) { return from ? newCountItems().filter(function (it) { return String(it.at) > from; }) : []; }
function newSum(list) {
  var L = {}, P = {}, B = {};
  list.forEach(function (it) { L[it.loc] = 1; P[it.part] = 1; B[it.by] = 1; });
  return { n: list.length, locs: Object.keys(L).length, parts: Object.keys(P).length, by: Object.keys(B).length };
}
function newRange() {
  var t = nowBkkMin(), d = t.slice(0, 10), y = bkkMin(new Date(Date.parse(d + 'T00:00:00+07:00') - 3600000).toISOString()).slice(0, 10);
  switch (NEWC.rng) {
    case 'seen': return { from: newSeen(), gt: true, label: 'ตั้งแต่ดูล่าสุด ' + fmtWhen(newSeen()) };
    case '1h': return { from: bkkMinAgo(3600000), label: '1 ชั่วโมงล่าสุด' };
    case '3h': return { from: bkkMinAgo(3 * 3600000), label: '3 ชั่วโมงล่าสุด' };
    case 'today': return { from: d + ' 00:00', label: 'วันนี้' };
    case 'yday': return { from: y + ' 00:00', to: y + ' 23:59', label: 'เมื่อวาน' };
    case 'custom': return { from: NEWC.from || d + ' 00:00', label: 'ตั้งแต่ ' + fmtWhen(NEWC.from || d + ' 00:00') };
    default: return { from: '', label: 'ทั้งรอบนับ' };
  }
}
function newCountHtml() {
  var r = newRange(), list = newCountItems().filter(function (it) {
    var a = String(it.at); return (!r.from || (r.gt ? a > r.from : a >= r.from)) && (!r.to || a <= r.to);
  }).sort(function (a, b) { return String(b.at) < String(a.at) ? -1 : String(b.at) > String(a.at) ? 1 : 0; });
  var sm = newSum(list), cur = NEWC.from ? NEWC.from.replace(' ', 'T') : nowBkkMin().slice(0, 10) + 'T00:00';
  var chips = [['seen', '🆕 ตั้งแต่ดูล่าสุด'], ['1h', '1 ชม.'], ['3h', '3 ชม.'], ['today', 'วันนี้'], ['yday', 'เมื่อวาน'], ['all', 'ทั้งรอบ'], ['custom', 'ตั้งแต่…']];
  return '<div class="newc"><div class="kdp-chips">' + chips.map(function (c) { return '<button type="button" class="kda-chip' + (NEWC.rng === c[0] ? ' on' : '') + '" data-nr="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
    (NEWC.rng === 'custom' ? '<div class="newc-from"><input type="datetime-local" id="nrFrom" class="field" value="' + esc(cur) + '"></div>' : '') +
    '<div class="newc-sum"><b>' + esc(r.label) + '</b> · ' + sm.n.toLocaleString('en-US') + ' รายการ · ' + sm.locs + ' ช่อง · ' + sm.parts + ' พาร์ท · ' + sm.by + ' คน</div>' +
    (NEWC.rng === 'seen' && sm.n ? '<div class="actions newc-act"><button type="button" class="btn small" id="newcSeen">✓ ดูแล้ว (เริ่มนับใหม่จากตอนนี้)</button></div>' : '') +
    (list.length ? '<table class="kd-table newc-t"><thead><tr><th>เวลา</th><th>ช่อง / พาเลท</th><th>พาร์ท</th><th class="num">จำนวน</th><th>คนนับ</th></tr></thead><tbody>' +
      list.slice(0, 400).map(function (it) {
        return '<tr' + (it.pending ? ' class="newc-pend"' : '') + '><td class="small">' + esc(String(it.at).slice(5, 16).replace('-', '/')) + (it.pending ? ' ⏳' : '') + '</td>' +
          '<td><button type="button" class="btn small" data-nccell="' + esc(it.loc) + '">' + esc(isVirtLoc(it.loc) ? (isTagLoc(it.loc) ? '🏷 พาเลท ' + tagNo(it.loc) + tagDeptTag(it.loc, true) : virtName(it.loc)) : '📍 ' + it.loc) + '</button>' + (it.pass > 1 ? '<div class="small muted">ครั้งที่ ' + it.pass + '</div>' : '') + '</td>' +
          '<td><b class="mono">' + esc(it.part) + '</b>' + (it.lot ? '<div class="small muted">Lot ' + esc(it.lot) + '</div>' : '') + '</td>' +
          '<td class="num">' + (it.qty === '' || it.qty == null ? '–' : kdFmt(kdNum(it.qty))) + ' <span class="small muted">' + esc(it.unit || '') + '</span></td>' +
          '<td class="small">' + esc(it.by) + '</td></tr>';
      }).join('') + '</tbody></table>' + (list.length > 400 ? '<div class="small muted">แสดง 400 รายการล่าสุด จาก ' + list.length.toLocaleString('en-US') + '</div>' : '')
      : '<div class="muted small pad">ไม่มีรายการนับในช่วงนี้</div>') + '</div>';
}
function bindNewCount() {
  var m = $('modal');
  Array.prototype.forEach.call(m.querySelectorAll('[data-nr]'), function (b) { b.onclick = function () { NEWC.rng = b.getAttribute('data-nr'); openStkReport('new'); }; });
  if ($('nrFrom')) $('nrFrom').onchange = function () { NEWC.from = String(this.value || '').replace('T', ' ').slice(0, 16); openStkReport('new'); };
  if ($('newcSeen')) $('newcSeen').onclick = function () { newMarkSeen(); openStkReport('new'); if (S.view === 'stock' && SDB.on) renderStockDash(); toast('✓ บันทึกจุดดูล่าสุดแล้ว'); };
  Array.prototype.forEach.call(m.querySelectorAll('[data-nccell]'), function (b) { b.onclick = function () { var c = b.getAttribute('data-nccell'); if (isVirtLoc(c)) { toast(virtName(c)); return; } openKdCellModal(c); }; });
}
// แถบแจ้งเตือนใน Dashboard + ป้าย 🆕 ต่อพาร์ท
function sdbNewInfo() {
  var seen = newSeen(), list = newSince(seen), per = {};
  list.forEach(function (it) { var k = String(it.part).toUpperCase(), q = kdNum(it.qty) || 0, o = per[k] || (per[k] = { q: 0, n: 0, last: '' }); o.q += q; o.n++; if (String(it.at) > o.last) o.last = String(it.at); });
  return { seen: seen, list: list, sum: newSum(list), per: per };
}
function sdbNewBarHtml(ni, top) {
  if (!ni.seen) return '';
  if (!ni.sum.n) return top ? '' : '<div class="sdb-new none"><span>✅ ไม่มีนับเพิ่มตั้งแต่ ' + esc(fmtWhen(ni.seen)) + '</span><button type="button" class="btn small" data-sdbnew="list">🕘 นับเพิ่มล่าสุด</button></div>';
  return '<div class="sdb-new"><span>🆕 มีนับเพิ่ม <b>' + ni.sum.n.toLocaleString('en-US') + '</b> รายการ · ' + ni.sum.locs + ' ช่อง · ' + ni.sum.parts + ' พาร์ท <span class="small">ตั้งแต่ ' + esc(fmtWhen(ni.seen)) + '</span></span>' +
    '<span class="sdb-new-btns"><button type="button" class="btn small" data-sdbnew="list">ดูรายการ</button><button type="button" class="btn small" data-sdbnew="ok">✓ ดูแล้ว</button></span></div>';
}
// เมนูย่อย "รายงานการนับ": 👥 ใครนับช่องไหน · 📷 ไม่มีรูปแนบ (แยกออกจากหน้าผังให้ไม่รก)
function openStkReport(tab) {
  tab = tab || openStkReport.tab || 'who'; openStkReport.tab = tab;
  openModal('<h3>📊 รายงานการนับ</h3>' +
    '<div class="seg"><button type="button" class="' + (tab === 'who' ? 'active' : '') + '" data-rtab="who">👥 ใครนับช่องไหน</button>' +
    '<button type="button" class="' + (tab === 'photo' ? 'active' : '') + '" data-rtab="photo">📷 ไม่มีรูปแนบ</button>' +
    '<button type="button" class="' + (tab === 'new' ? 'active' : '') + '" data-rtab="new">🕘 นับเพิ่มล่าสุด</button>' +
    '<button type="button" class="' + (tab === 'fix' ? 'active' : '') + '" data-rtab="fix">🛠 ลบหลังปิด</button></div>' +
    '<div class="kd-scroll" style="max-height:60vh" id="stkRepBody">' + (tab === 'who' ? stkWhoHtml() : tab === 'photo' ? stkNoPhotoHtml() : tab === 'new' ? newCountHtml() : '<div class="muted small">⏳ กำลังตรวจ…</div>') + '</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  var m = $('modal');
  Array.prototype.forEach.call(m.querySelectorAll('[data-rtab]'), function (b) { b.onclick = function () { openStkReport(b.getAttribute('data-rtab')); }; });
  Array.prototype.forEach.call(m.querySelectorAll('[data-npcell]'), function (b) { b.onclick = function () { startCountCell(b.getAttribute('data-npcell')); }; });
  if (tab === 'fix') stkRepairLoad();
  if (tab === 'new') bindNewCount();
}
// ตามแก้ช่องที่ลบรายการหลังกด "นับเสร็จ" (ก่อนมีระบบเปิดครั้งนั้นกลับอัตโนมัติ)
function stkRepairLoad() {
  api('repairDeletedClosures', '', false, S.user).then(function (d) {
    var el = $('stkRepBody'); if (!el) return;
    var it = (d && d.items) || [];
    el.innerHTML = '<div class="small muted">ช่องที่กด "นับเสร็จ" แล้วภายหลังลบรายการของครั้งนั้นออกจนหมด — ควรเปิดครั้งนั้นกลับให้นับใหม่</div>' +
      (it.length ? '<table class="kd-table"><thead><tr><th>ช่อง</th><th>ครั้งที่ผิด</th><th>ปิดเมื่อ</th><th>ลบ</th><th>ตอนนี้</th></tr></thead><tbody>' +
        it.map(function (x) {
          return '<tr><td><button type="button" class="btn small" data-npcell="' + esc(x.loc) + '">📍 ' + esc(x.loc) + '</button></td><td>' + x.pass + '</td>' +
            '<td class="small">' + esc(String(x.closedAt).slice(5, 16)) + (x.closedBy ? '<br>👤 ' + esc(x.closedBy) : '') + '</td><td>' + x.deleted + ' รายการ</td>' +
            '<td class="small">ครั้งที่ ' + x.curPass + (x.laterPasses ? '<br><span class="muted">ปิดทับอีก ' + x.laterPasses + ' ครั้ง</span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<p class="small">กดแก้ → ยกเลิกการปิดตั้งแต่ครั้งที่ผิดขึ้นไป ช่องจะกลับเป็นครั้งนั้นและยังไม่ปิด</p>' +
        '<div class="actions"><button type="button" class="btn primary" id="stkRepFix">🛠 แก้ทั้งหมด ' + it.length + ' ช่อง (รหัสแอดมิน)</button></div>'
        : '<div class="small">✅ ไม่พบช่องที่ต้องแก้</div>');
    Array.prototype.forEach.call(el.querySelectorAll('[data-npcell]'), function (b) { b.onclick = function () { startCountCell(b.getAttribute('data-npcell')); }; });
    if ($('stkRepFix')) $('stkRepFix').onclick = function () {
      var pin = prompt('รหัสแอดมิน (ตั้งรอบนับ)'); if (!pin) return;
      var btn = this; btn.disabled = true; btn.textContent = 'กำลังแก้…';
      api('repairDeletedClosures', pin, true, S.user).then(function (r) {
        if (r && r.countState) { setKdCount(r.countState); kdRefreshViews(); }
        toast('แก้แล้ว ' + ((r && r.items) || []).length + ' ช่อง', 3000);
        stkRepairLoad();
      }, function (err) { btn.disabled = false; btn.textContent = '🛠 แก้ทั้งหมด (รหัสแอดมิน)'; toast(err.message, 3500); });
    };
  }, function (err) { var el = $('stkRepBody'); if (el) el.innerHTML = '<div class="msg err small">ตรวจไม่ได้: ' + esc(err.message) + '</div>'; });
}
function renderKdRound() {
  var el = $('kdRound'); if (!el) return;
  var r = KD.count && KD.count.round;
  el.innerHTML = (r
    ? '<span>📋 รอบนับ' + (r.name ? ' <b>' + esc(r.name) + '</b>' : '') + ' เริ่ม <b>' + esc(fmtWhen(r.start)) + '</b>' + (r.by ? ' · ตั้งโดย ' + esc(r.by) : '') + '</span>' +
      (KD.viewRound ? '<div class="msg warn small kd-ended">👁 <b>กำลังดูข้อมูลรอบเก่า</b> (เฉพาะเครื่องนี้ · ดูอย่างเดียว) — ช่วงของรอบนี้ถึง ' + esc(fmtWhen(r.end)) + ' · กด <b>✕ กลับรอบปัจจุบัน</b> ด้านล่างเมื่อดูเสร็จ</div>' : '') +
      (r.end && !KD.viewRound ? '<div class="msg ok small kd-ended">🏁 <b>จบรอบนับแล้ว</b> ' + esc(fmtWhen(r.end)) + (r.endBy ? ' · โดย ' + esc(r.endBy) : '') + ' — สแกนนับ / กดนับเสร็จเพิ่มไม่ได้ (ยังทำใบปรับยอด / โอนยอดเข้าผังได้)</div>' : '')
    : '<span class="muted">ยังไม่ได้ตั้งรอบนับ — เทียบกับของทั้งหมดในแอปตอนนี้</span>') +
    (function () { // ปุ่มจัดเป็นกลุ่ม (ไม่รก): รอบนับ · หลังจบรอบ · รายงาน · กอง/พาเลท · การแสดงผล
      var STK = S.view === 'stock', BLD = STK && stkBlind(); // โหมด blind: ปุ่มที่เห็นยอดรวม (Excel / รายงาน / ใบปรับยอด / รอบเก่า) เฉพาะแอดมิน
      function g(label, btns) { if (BLD && /^(รอบนับ|รายงาน|หลังนับ)$/.test(label)) return ''; btns = btns.filter(Boolean); return btns.length ? '<div class="kd-bgrp"><span class="kd-bgl">' + label + '</span><div class="kd-bgb">' + btns.join('') + '</div></div>' : ''; }
      return '<div class="kd-bgrps">' +
        g('รอบนับ', [KD.viewRound ? '' : '<button class="btn small" id="kdRoundBtn">' + (r ? 'เริ่มรอบใหม่' : '▶ เริ่มรอบนับ') + '</button>',
          STK && r && !KD.viewRound ? '<button class="btn small' + (r.end ? '' : ' kd-endbtn') + '" id="kdRoundEnd">' + (r.end ? '↩ เปิดรอบอีกครั้ง' : '🏁 จบรอบนับ') + '</button>' : '',
          '<button class="btn small" id="kdRoundsHist">🗂 รอบที่ผ่านมา</button>',
          '<button class="btn small" id="kdBaseBtn">⚖ เทียบกับ: <b>' + kdBaseName(kdBase()) + '</b></button>',
          STK && r && !KD.viewRound && adminOn() ? '<button class="btn small" id="stkSpotBtn">🎯 สุ่มเช็ค' + (Object.keys(spotMap()).length ? ' <span class="badge">' + Object.keys(spotMap()).length + '</span>' : '') + '</button>' : '',
          STK && r && !KD.viewRound && adminOn() ? '<button class="btn small" id="kdPhotoTgl" data-off="' + (stkPhotoOff() ? '0' : '1') + '">' + (stkPhotoOff() ? '📷 กลับมาบังคับถ่ายรูป' : '📷 ปิดบังคับถ่ายรูป') + '</button>' : '',
          STK && r && !KD.viewRound && adminOn() ? '<button class="btn small" id="kdBlindTgl" data-off="' + (stkBlindOff() ? '0' : '1') + '">' + (stkBlindOff() ? '🙈 กลับมาใช้ Blind' : '👁 ปลด Blind ให้ทุกคน') + '</button>' : '']) +
        g('รายงาน', ['<button class="btn small primary" id="kdExportStock">⬇ Excel นับสต๊อก</button>',
          STK ? '<button class="btn small" id="kdStkReport">📊 รายงานการนับ</button>' : '',
          STK ? '<button class="btn small" id="stkAccBtn">👤 สรุปคนนับผิด</button>' : '']) +
        (STK && r && !KD.viewRound ? g('หลังนับ', ['<button class="btn small" id="kdAdjust">📑 ใบปรับยอด</button>', '<button class="btn small" id="kdXferAll">📥 โอนยอดเข้าผัง</button>', '<button class="btn small" id="kdXferUndo">↩ กู้คืนที่ถูกเอาออก</button>']) : '') +
        (STK ? g('Public area', ['<button class="btn small" id="kdTagBtn">🏷️ กอง / พาเลท</button>', KD.viewRound ? '' : '<button class="btn small" id="kdTagPrint">🖨️ พิมพ์ป้ายกอง</button>', r && !KD.viewRound ? '<button class="btn small" id="kdTagVoid">🧹 ล้างป้ายที่ไม่ได้ใช้ (แอดมิน)</button>' : '']) : '') +
        (STK ? g('แสดงผล', ['<button type="button" class="btn small" id="stkGpsMap">🗺 แผนที่พิกัด</button>', '<button type="button" class="btn small stk-helpbtn" id="stkHelpBtn"></button>', '<button type="button" class="btn small" id="stkTvBtn">📺 โหมด TV</button>']) : '') +
        '</div>';
    })();
  if ($('kdRoundBtn')) $('kdRoundBtn').onclick = openKdRound;
  if ($('kdRoundsHist')) $('kdRoundsHist').onclick = openCountRounds;
  if ($('kdRoundEnd')) $('kdRoundEnd').onclick = function () { openKdRoundEnd(!!r.end); };
  if ($('kdAdjust')) $('kdAdjust').onclick = openStockAdjust;
  if ($('kdXferAll')) $('kdXferAll').onclick = function () { kdTransferToMap(''); };
  if ($('kdXferUndo')) $('kdXferUndo').onclick = kdXferRestore;
  if ($('kdStkReport')) $('kdStkReport').onclick = function () { openStkReport(); };
  if ($('kdTagPrint')) $('kdTagPrint').onclick = openTagPrint;
  if ($('kdTagVoid')) $('kdTagVoid').onclick = function () { openTagVoid(); };
  if ($('stkGpsMap')) $('stkGpsMap').onclick = function () { openGpsMap(); };
  if ($('kdTagBtn')) $('kdTagBtn').onclick = function () { // เปิดการ์ดกอง/พาเลท แล้วเลื่อนไปหา (อยู่ล่างแผงซ้าย)
    store('pda_stk_tag', '1'); renderStockTags();
    var c = $('stkTagCard'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { if ($('tagNo')) $('tagNo').focus(); }, 400); }
  };
  if ($('kdBaseBtn')) $('kdBaseBtn').onclick = openKdBase;
  if ($('kdPhotoTgl')) $('kdPhotoTgl').onclick = function () { stkPhotoToggle(this.getAttribute('data-off') === '1'); };
  if ($('kdBlindTgl')) $('kdBlindTgl').onclick = function () { stkBlindToggle(this.getAttribute('data-off') === '1'); };
  if ($('kdExportStock')) $('kdExportStock').onclick = openExportStockPick;
  if ($('stkHelpBtn')) stkHelpInit();
  if ($('stkAccBtn')) $('stkAccBtn').onclick = kdAccuracyModal;
  if ($('stkTvBtn')) $('stkTvBtn').onclick = function () { store('pda_stk_tv', '1'); stkTvApply(); kdRefreshViews(); };
  renderStockSpot();
}
// ===== รอบนับที่ผ่านมา: ดูรายการ / ส่งออก Excel / ลบทั้งรอบ (ต้องใส่รหัสแอดมิน) =====
function openCountRounds() {
  openModal('<h3>🗂 รอบนับที่ผ่านมา</h3><div id="crBody" class="center muted pad">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  api('listCountRounds').then(function (d) {
    var el = $('crBody'); if (!el) return;
    var curR = KD.count && KD.count.round;
    if (curR && curR.start && !d.rounds.some(function (r) { return r.start === curR.start; })) d.rounds.unshift({ start: curR.start, name: curR.name || '', items: 0, locs: 0, by: [], current: true, empty: true });
    if (!d.rounds.length) { el.innerHTML = '<div class="muted">ยังไม่มีข้อมูลการนับในรอบไหนเลย</div>'; return; }
    el.className = '';
    el.innerHTML = '<div class="find-list cr-list">' + d.rounds.map(function (r, i) {
      return '<div class="cr-item' + (r.current ? ' cur' : '') + '"><div><b>' + esc(r.name || '(ไม่ได้ตั้งชื่อรอบ)') + '</b>' + (r.current ? ' <span class="tag">รอบปัจจุบัน</span>' : '') +
        '<br><span class="small muted">เริ่ม ' + esc(fmtWhen(r.start)) + ' · ' + r.items.toLocaleString() + ' รายการ · ' + r.locs.toLocaleString() + ' ช่อง' +
        (r.by.length ? '<br>👤 ' + esc(r.by.join(', ')) : '') + '</span></div>' +
        '<div class="cr-act">' + (r.current || !r.items ? '' : '<button class="btn small primary" data-crv="' + i + '">👁 ดูข้อมูล</button>') +
        (r.empty || !r.items ? '' : '<button class="btn small" data-crx="' + i + '">⬇ Excel</button><button class="btn small danger" data-crd="' + i + '">🗑 ลบ</button>') + '</div></div>';
    }).join('') + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-crx]'), function (b) { b.onclick = function () { exportCountRound(d.rounds[Number(b.getAttribute('data-crx'))], b); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-crd]'), function (b) { b.onclick = function () { deleteCountRoundUi(d.rounds[Number(b.getAttribute('data-crd'))]); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-crv]'), function (b) { b.onclick = function () { viewCountRound(d.rounds[Number(b.getAttribute('data-crv'))], b); }; });
  }, function (err) { var el = $('crBody'); if (el) el.innerHTML = '<div class="err-text">' + esc(err.message) + '</div>'; });
}
// ช่วงเวลาส่งออก (เวลาที่นับ): วันที่เริ่ม/เวลาเริ่ม → วันที่สิ้นสุด/เวลาสิ้นสุด · ว่างทั้งหมด = ทั้งหมด
// มีวันที่ = ช่วงต่อเนื่อง (ไม่ใส่เวลา → 00:00 / 23:59) · ใส่แต่เวลา = ช่วงเวลาเดียวกันของทุกวัน
function xpRangeRead() {
  var g = function (id) { var e = $(id); return e ? String(e.value || '').trim() : ''; };
  var r = { df: g('xpDf'), tf: g('xpTf'), dt: g('xpDt'), tt: g('xpTt') };
  return r.df || r.tf || r.dt || r.tt ? r : null;
}
function xpRangeFn(r) {
  if (!r) return function () { return true; };
  if (r.df || r.dt) {
    var lo = (r.df || '0000-00-00') + ' ' + (r.tf || '00:00'), hi = (r.dt || '9999-99-99') + ' ' + (r.tt || '23:59');
    return function (at) { at = String(at || '').slice(0, 16); return at >= lo && at <= hi; };
  }
  var a = r.tf || '00:00', b = r.tt || '23:59';
  return function (at) { var t = String(at || '').slice(11, 16); return a <= b ? t >= a && t <= b : t >= a || t <= b; }; // ข้ามเที่ยงคืนได้ เช่น 20:00–08:00
}
function xpRangeText(r) {
  if (!r) return 'ทั้งหมด';
  var th = function (d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; };
  if (r.df || r.dt) return (r.df ? th(r.df) + ' ' + (r.tf || '00:00') : 'เริ่มรอบ') + ' – ' + (r.dt ? th(r.dt) + ' ' + (r.tt || '23:59') : 'ล่าสุด');
  return 'ทุกวัน เวลา ' + (r.tf || '00:00') + ' – ' + (r.tt || '23:59');
}
function xpRangeTag(r) { return r ? '_' + [r.df, r.tf, r.dt, r.tt].map(function (x) { return String(x || '').replace(/[^0-9]/g, ''); }).filter(String).join('-') : ''; }
// ⬇ Excel นับสต๊อก: เลือกรอบนับก่อนส่งออก · รอบปัจจุบัน = รายงานเต็ม (เทียบ Kingdee) หรือรายการนับ · รอบเก่า = รายการนับของรอบนั้น
function openExportStockPick() {
  openModal('<h3>⬇ Excel นับสต๊อก — เลือกรอบนับ</h3><div id="xpBody" class="center muted pad">กำลังโหลดรอบนับ…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  api('listCountRounds').then(function (d) {
    var el = $('xpBody'); if (!el) return;
    var cur = (KD.count && KD.count.round && KD.count.round.start) || '';
    var rounds = (d.rounds || []).slice();
    if (cur && !rounds.some(function (r) { return r.start === cur; })) rounds.unshift({ start: cur, name: (KD.count.round.name || ''), items: 0, locs: 0, by: [], current: true });
    if (!rounds.length) { el.innerHTML = '<div class="muted">ยังไม่มีรอบนับ</div>'; return; }
    el.className = '';
    el.innerHTML = '<p class="small muted">รายงานเต็ม (เทียบ Kingdee) ทำได้เฉพาะรอบปัจจุบัน เพราะใช้ยอด Kingdee ล่าสุด · รอบเก่าส่งออกเป็นรายการที่นับได้ของรอบนั้น</p>' +
      '<div class="xp-rng"><div class="xp-rh">🕒 ช่วงเวลาที่นับ <span class="small muted">(ไม่เลือก = ทั้งหมด)</span> <button type="button" class="btn small" id="xpClr">ทั้งหมด</button></div>' +
        '<div class="xp-row"><span>ตั้งแต่</span><input type="date" id="xpDf" class="field"><input type="time" id="xpTf" class="field"></div>' +
        '<div class="xp-row"><span>ถึง</span><input type="date" id="xpDt" class="field"><input type="time" id="xpTt" class="field"></div>' +
        '<div class="small muted" id="xpRt">ส่งออก: ทั้งหมด</div></div>' +
      '<div class="find-list cr-list">' + rounds.map(function (r, i) {
        var isCur = r.current || r.start === cur;
        return '<div class="cr-item' + (isCur ? ' cur' : '') + '"><div><b>' + esc(r.name || '(ไม่ได้ตั้งชื่อรอบ)') + '</b>' + (isCur ? ' <span class="tag">รอบปัจจุบัน</span>' : '') +
          '<br><span class="small muted">เริ่ม ' + esc(fmtWhen(r.start)) + (r.items ? ' · ' + r.items.toLocaleString() + ' รายการ · ' + r.locs.toLocaleString() + ' ช่อง' : '') + '</span></div>' +
          '<div class="cr-act">' + (isCur ? '<button class="btn small primary" data-xpfull="1">⬇ รายงานเต็ม</button>' : '') +
          '<button class="btn small" data-xpi="' + i + '">⬇ รายการนับ</button></div></div>';
      }).join('') + '</div>';
    function rt() { var e = $('xpRt'); if (e) e.textContent = 'ส่งออก: ' + xpRangeText(xpRangeRead()); }
    ['xpDf', 'xpTf', 'xpDt', 'xpTt'].forEach(function (id) { $(id).onchange = rt; $(id).oninput = rt; });
    $('xpClr').onclick = function () { ['xpDf', 'xpTf', 'xpDt', 'xpTt'].forEach(function (id) { $(id).value = ''; }); rt(); };
    Array.prototype.forEach.call(el.querySelectorAll('[data-xpfull]'), function (b) { b.onclick = function () { var rg = xpRangeRead(); closeModal(); exportStockCount(rg); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-xpi]'), function (b) { b.onclick = function () { exportCountRound(rounds[Number(b.getAttribute('data-xpi'))], b, xpRangeRead()); }; });
  }, function (err) { var el = $('xpBody'); if (el) el.innerHTML = '<div class="err-text">' + esc(err.message) + '</div>'; });
}
function exportCountRound(r, btn, rg) {
  btn.disabled = true;
  var inR = xpRangeFn(rg);
  Promise.all([loadScriptOnce(XLSX_URL), api('getCountScans', r.start), loadRptIdx()]).then(function (res) {
    btn.disabled = false;
    var rows = res[1].items.filter(function (it) { return inR(it[3]); }).map(function (it) {
      return rptExtra({ 'Location': it[0], 'ครั้งที่นับ': it[10], 'รหัสสินค้า': it[1], 'Lot': it[2], 'Pkg': itPkg({ qr: String(it[9] || '') }), 'จำนวน': it[4], 'หน่วย': it[5], 'คนนับ': it[6], 'เวลานับ': it[3], 'หมายเหตุ': String(it[13] || ''), 'QR': it[9], 'สถานะ Report (Kingdee)': rptStatus(it[1], it[2])[0], 'เลข Report': rptStatus(it[1], it[2])[1], 'พิกัด GPS': gpsShow(it[14]), 'แผนที่ (GPS)': gpsMapUrl(it[14]) }, it[1], [it[2]]);
    }).sort(function (a, b) { return a.Location < b.Location ? -1 : a.Location > b.Location ? 1 : a['ครั้งที่นับ'] - b['ครั้งที่นับ']; });
    var cw = rptAfterLot(rows, [12, 10, 16, 14, 10, 8, 16, 16, 30, 28]);
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'Location': '(ไม่มีรายการ)' }]);
    ws['!cols'] = cw.map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'รายการนับ');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['รอบ', r.name || ''], ['เริ่ม', r.start], ['รายการ', r.items], ['ช่อง', r.locs], ['คนนับ', r.by.join(', ')], ['ข้อมูล Report ณ', rptSnapText()], ['ช่วงเวลาที่นับ', xpRangeText(rg)], ['รายการในช่วงนี้', rows.length], ['ส่งออกโดย', S.user || ''], ['เวลา', new Date().toLocaleString('th-TH')]]), 'สรุป');
    XLSX.writeFile(wb, 'นับสต๊อก_รอบ_' + String(r.start).replace(/[^0-9]/g, '').slice(0, 12) + xpRangeTag(rg) + '.xlsx');
    toast('ดาวน์โหลด ' + rows.length + ' รายการ');
  }, function (err) { btn.disabled = false; toast(err.message === 'load failed' ? 'โหลดตัวสร้าง Excel ไม่ได้' : err.message, 3000); });
}
// 👁 ดูข้อมูลรอบนับเก่า (อ่านอย่างเดียว เฉพาะเครื่องนี้ ไม่เปลี่ยนรอบของเครื่องอื่น) · ผัง / ผังกองพาเลท / รายงาน แสดงข้อมูลรอบนั้น
function viewCountRound(r, btn) {
  if (btn) btn.disabled = true;
  api('getCountRoundView', r.start).then(function (d) {
    if (d.current) { exitCountRoundView(); closeModal(); return; }
    KD.viewRound = { start: r.start, name: r.name || '' };
    setKdCount(d.state);
    KD.countItemsSig = ''; applyCountScans(d.scans, '');
    KD.tagRanges = null; KD.tagActive = null; KD.tagDepts = null; KD.tagSel = null; renderStockTags.loading = false;
    closeModal(); countViewBar(); kdRefreshViews();
    toast('กำลังดูรอบ ' + (r.name || fmtWhen(r.start)) + ' (ดูอย่างเดียว)', 3000);
  }, function (err) { if (btn) btn.disabled = false; toast(err.message, 3000); });
}
function exitCountRoundView() {
  if (!KD.viewRound) return;
  KD.viewRound = null;
  KD.syncVer = ''; KD.itemsVer = ''; KD.countItemsSig = ''; KD.countItemsLoadedAt = 0; KD.tagRanges = null; KD.tagActive = null; KD.tagDepts = null; KD.tagSel = null; renderStockTags.loading = false;
  KD.count = storeJson('pda_kd_count') || { round: null, marks: {} }; KD.countItems = storeJson('pda_kd_count_items') || []; KD.countItemsRound = store('pda_kd_count_round') || ''; kdCompute.key = null;
  countViewBar(); kdRefreshViews(); countSync(true);
}
function countViewBar() {
  var b = $('cntViewBar');
  if (!KD.viewRound) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'cntViewBar'; b.className = 'cnt-view-bar'; document.body.appendChild(b); }
  b.innerHTML = '<span>👁 กำลังดูรอบ <b>' + esc(KD.viewRound.name || fmtWhen(KD.viewRound.start)) + '</b> · ดูอย่างเดียว</span><button type="button" class="btn small" id="cntViewExit">✕ กลับรอบปัจจุบัน</button>';
  $('cntViewExit').onclick = exitCountRoundView;
}
function deleteCountRoundUi(r) {
  if (!S.user) { openUserModal(); return; }
  openModal('<h3>🗑 ลบรอบนับ</h3>' +
    '<p>ลบทั้งรอบ <b>' + esc(r.name || '(ไม่ได้ตั้งชื่อ)') + '</b> เริ่ม ' + esc(fmtWhen(r.start)) + '<br><b>' + r.items.toLocaleString() + ' รายการ · ' + r.locs.toLocaleString() + ' ช่อง</b></p>' +
    (r.current ? '<div class="msg warn">นี่คือ<b>รอบปัจจุบัน</b> — ลบแล้วผังจะเริ่มนับใหม่ว่างเปล่า ทุกเครื่องจะเห็นผลทันที</div>' : '') +
    '<p class="small muted">ระบบไม่ลบแถวออกจากชีต แต่ทำเครื่องหมายว่า "ลบ" พร้อมชื่อผู้ลบและเวลา (กู้คืนได้จากชีต CountScans)</p>' +
    '<label>🔒 รหัสแอดมิน</label><input id="crPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn danger" id="crOk">🗑 ยืนยันลบทั้งรอบ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = function () { openCountRounds(); };
  $('crOk').onclick = function () {
    var pin = $('crPin').value.trim();
    if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('crPin').focus(); return; }
    this.disabled = true;
    api('deleteCountRound', r.start, S.user, pin).then(function (d) {
      if (d && d.state) setKdCount(d.state);
      kdCompute.key = null; loadCountScans(true); kdRefreshViews();
      toast('ลบรอบแล้ว ' + (d.deleted || 0) + ' รายการ', 3000); openCountRounds();
    }, function (err) { $('crOk').disabled = false; beep(false); toast(err.message, 3000); $('crPin').value = ''; });
  };
}
// ===== โหมดตัวเปรียบเทียบ: เทียบกับ Kingdee (ค่าเริ่มต้น) หรือยึดรอบแรกเป็นหลัก — มีผลกับทุกเครื่อง ต้องใส่รหัสแอดมิน =====
function openKdBase() {
  if (!S.user) { openUserModal(); return; }
  var cur = kdBase();
  openModal('<h3>⚖ ตัวเปรียบเทียบนับสต๊อก</h3>' +
    '<label class="radio"><input type="radio" name="kdbase" value="kingdee"' + (cur === 'kingdee' ? ' checked' : '') + '> <b>Kingdee เป็นหลัก</b><br><span class="small muted">ยอดที่นับเทียบกับยอด Kingdee · ตรงก็จบ · ไม่ตรงให้อีกคนนับซ้ำ</span></label>' +
    '<label class="radio"><input type="radio" name="kdbase" value="kdlive"' + (cur === 'kdlive' ? ' checked' : '') + '> <b>Kingdee จริง (เข้มงวด)</b><br><span class="small muted">ทุกช่องเทียบยอดนับกับยอด Kingdee ล่าสุดจริง ๆ · ตรงถึงขึ้นเขียว · 📌 ยึดยอด = เลือกครั้งที่นับไปเทียบ Kingdee (ไม่ปิดช่องให้เอง)</span></label>' +
    '<label class="radio"><input type="radio" name="kdbase" value="mixed"' + (cur === 'mixed' ? ' checked' : '') + '> <b>รอบผสม</b><br><span class="small muted">คลัง: ครั้งแรกเทียบ Kingdee · ตรงก็จบ · ไม่ตรง (ส้ม) ให้อีกคนนับซ้ำ · นับซ้ำแล้วตรง Kingdee หรือตรงกับครั้งก่อน = จบ (เขียว) · กอง/พาเลทใช้แบบเดิม</span></label>' +
    '<label class="radio"><input type="radio" name="kdbase" value="first"' + (cur === 'first' ? ' checked' : '') + '> <b>รอบแรกเป็นหลัก</b><br><span class="small muted">ยอดรอบแรกเป็นตัวตั้ง · ทุกช่องต้องมีคนอื่นนับซ้ำ · นับซ้ำตรงกับรอบแรกถึงจะจบ (ไม่ดู Kingdee)</span></label>' +
    '<p class="small muted">มีผลกับ<b>ทุกเครื่อง</b>ทันที และมีผลกับช่องที่นับไปแล้วในรอบนี้ด้วย</p>' +
    '<label>🔒 รหัสแอดมิน</label><input id="kbPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="kbOk">บันทึก</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('kbOk').onclick = function () {
    var v = document.querySelector('input[name=kdbase]:checked').value, pin = $('kbPin').value.trim();
    if (v === cur) { closeModal(); return; }
    if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('kbPin').focus(); return; }
    this.disabled = true;
    api('setCountBase', v, S.user, pin).then(function (d) {
      setKdCount(d); closeModal(); kdRefreshViews(); toast('ตั้งตัวเปรียบเทียบเป็น ' + kdBaseName(v) + ' แล้ว', 3000);
    }, function (err) { $('kbOk').disabled = false; beep(false); toast(err.message, 3000); $('kbPin').value = ''; });
  };
}
var ADMIN_PIN = '4321'; // รหัสแอดมินสำหรับเริ่มรอบนับใหม่ (ตรวจฝั่งเครื่อง)
function openKdRound() {
  if (!S.user) { openUserModal(); return; }
  var now = new Date(), v = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  openModal('<h3>เริ่มรอบนับใหม่</h3>' +
    '<p class="small">ช่องที่มีการสแกน / ย้าย / กด "นับเสร็จ" <b>ตั้งแต่เวลานี้</b> จะนับเป็นของรอบนี้ ช่องอื่นแสดงเป็น "ยังไม่นับ" · ทุกเครื่องเห็นรอบเดียวกัน</p>' +
    '<label>ชื่อรอบ (ไม่บังคับ)</label><input id="kdrName" class="field" placeholder="เช่น นับใหญ่ ธ.ค. 69">' +
    '<label>เริ่มนับตั้งแต่</label><input id="kdrStart" class="field" type="datetime-local" value="' + v + '">' +
    '<label class="kdr-chk"><input type="checkbox" id="kdrTagPrev"> 🏷️ ใช้ป้ายกอง/พาเลทของรอบก่อนต่อ</label>' +
    '<p class="small muted">ติ๊ก = ป้ายที่ยังแปะอยู่ใช้นับรอบนี้ได้เลย (เลขป้าย · สถานะ Active · แผนก ติดมาจนกว่าจะพิมพ์ป้ายของรอบนี้) · ไม่ติ๊ก = เริ่มรอบนี้ด้วยผังกองว่าง ต้องพิมพ์ป้ายใหม่</p>' +
    '<label>🔒 รหัสแอดมิน</label><input id="kdrPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมินเพื่อเริ่มรอบ">' +
    '<div class="actions"><button class="btn primary" id="kdrOk">เริ่มรอบนับ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('kdrOk').onclick = function () {
    if ($('kdrPin').value.trim() !== ADMIN_PIN) { beep(false); toast('รหัสแอดมินไม่ถูกต้อง', 2500); $('kdrPin').value = ''; $('kdrPin').focus(); return; }
    var st = $('kdrStart').value.replace('T', ' ');
    this.disabled = true;
    api('setCountRound', { start: st, name: $('kdrName').value, tagPrev: $('kdrTagPrev').checked ? 1 : 0 }, S.user).then(function (d) {
      setKdCount(d); KD.tagRanges = null; KD.tagActive = null; KD.tagDepts = null; // โหลดทะเบียนป้ายของรอบใหม่
      closeModal(); toast('เริ่มรอบนับแล้ว'); kdRefreshViews();
    }, function (err) { toast(err.message, 3000); $('kdrOk').disabled = false; });
  };
}
function kdRoundEnded() { var r = KD.count && KD.count.round; return !!(r && r.end); }
var KD_ENDED_MSG = '🏁 รอบนับนี้จบแล้ว — ดูรายการ/รูปได้อย่างเดียว บันทึกเพิ่มไม่ได้ (ให้แอดมินกด "เปิดรอบอีกครั้ง" ถ้าจำเป็น)';
// จบรอบนับ / เปิดรอบอีกครั้ง (ต้องใส่รหัสแอดมิน · ตรวจซ้ำที่เซิร์ฟเวอร์)
function openKdRoundEnd(reopen) {
  if (!S.user) { openUserModal(); return; }
  var r = KD.count && KD.count.round; if (!r) return;
  var x = kdCompute(), bins = x.bins, done = 0, rc = 0, prog = 0, tot = (x.sum && x.sum.kBins) || 0;
  Object.keys(bins).forEach(function (k) { var b = bins[k]; if (!b.sc) return; if (b.marked) done++; else if (b.na) prog++; if (b.stage === 'recount') rc++; });
  var tg = Object.keys(tagCompute()).length;
  openModal('<h3>' + (reopen ? '↩ เปิดรอบนับอีกครั้ง' : '🏁 จบรอบนับ') + '</h3>' +
    '<p class="small">รอบ' + (r.name ? ' <b>' + esc(r.name) + '</b>' : '') + ' เริ่ม <b>' + esc(fmtWhen(r.start)) + '</b>' + (reopen && r.end ? ' · จบเมื่อ ' + esc(fmtWhen(r.end)) : '') + '</p>' +
    (reopen ? '<p class="small">เปิดแล้วทุกเครื่องกลับมาสแกนนับ / กดนับเสร็จต่อได้ในรอบเดิม (ข้อมูลเดิมยังอยู่ครบ)</p>'
      : '<div class="small">สรุปตอนนี้: นับเสร็จ <b>' + done.toLocaleString() + '</b>' + (tot ? ' / ' + tot.toLocaleString() : '') + ' ช่อง' + (tot && tot > done + prog ? ' (ยังไม่นับ ' + (tot - done - prog).toLocaleString() + ')' : '') + ' · กอง/พาเลท <b>' + tg + '</b> กอง' +
          (rc ? '<br>⚠ ยังต้องนับซ้ำ <b>' + rc + '</b> ช่อง' : '') + (prog ? '<br>⚠ กำลังสแกนค้าง (ยังไม่กดนับเสร็จ) <b>' + prog + '</b> ช่อง' : '') + '</div>' +
        '<p class="small">จบรอบแล้ว <b>ทุกเครื่องสแกนนับ / กดนับเสร็จเพิ่มไม่ได้</b> (รายการที่สแกนไว้ก่อนเวลาจบแต่ยังค้างส่งยังรับได้) · ข้อมูลไม่ถูกลบ ยังดูรายงาน ทำใบปรับยอด และโอนยอดเข้าผังได้ตามปกติ · เปิดรอบอีกครั้งได้ภายหลัง</p>') +
    '<label>🔒 รหัสแอดมิน</label><input id="krePin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="kreOk">' + (reopen ? 'เปิดรอบอีกครั้ง' : '🏁 ยืนยันจบรอบ') + '</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('kreOk').onclick = function () {
    var pin = $('krePin').value.trim(), btn = this;
    if (!pin) { $('krePin').focus(); return; }
    btn.disabled = true;
    api('endCountRound', { reopen: !!reopen, start: r.start }, S.user, pin).then(function (d) {
      setKdCount(d); closeModal(); kdRefreshViews(); toast(reopen ? 'เปิดรอบนับอีกครั้งแล้ว' : '🏁 จบรอบนับแล้ว', 3000);
    }, function (err) { btn.disabled = false; beep(false); toast(err.message, 3500); $('krePin').value = ''; });
  };
}
// หน้านับสต๊อก: ใครนับช่องไหนไปแล้วบ้าง (จากรายการที่สแกน แยกตามครั้งที่นับ) → แตะช่องเพื่อไปช่องนั้น
function stkWhoData() {
  var P = {};
  stockAllRawItems().forEach(function (it) {
    if (isTestUser(it.by) || !it.loc) return;
    var name = String(it.by || '').trim() || '(ไม่ระบุชื่อ)', k = name.toLowerCase();
    var o = P[k] || (P[k] = { name: name, cells: {}, n: 0, last: '' });
    var c = o.cells[it.loc] || (o.cells[it.loc] = {}); c[it.pass] = 1; o.n++;
    if (String(it.at || '') > o.last) o.last = String(it.at || '');
  });
  var list = Object.keys(P).map(function (k) { var o = P[k]; o.locs = Object.keys(o.cells).sort(); return o; })
    .sort(function (a, b) { return b.locs.length - a.locs.length || a.name.localeCompare(b.name); });
  return list;
}
function stkWhoHtml() {
  var list = stkWhoData();
  if (!list.length) return '<div class="muted small">ยังไม่มีใครนับในรอบนี้</div>';
  var me = String(S.user || '').trim().toLowerCase();
  return '<div class="stk-who"><div class="small muted">นับแล้ว <b>' + list.length + '</b> คน</div>' +
    list.map(function (o) {
      var byP = {}; o.locs.forEach(function (l) { Object.keys(o.cells[l]).forEach(function (p) { byP[p] = (byP[p] || 0) + 1; }); });
      return '<div class="stk-who-p' + (o.name.toLowerCase() === me ? ' me' : '') + '"><div><b>👤 ' + esc(o.name) + '</b> · ' + o.locs.length + ' ช่อง · ' + o.n + ' รายการ' +
        ' <span class="small muted">(' + Object.keys(byP).sort().map(function (p) { return 'ครั้งที่ ' + p + ': ' + byP[p]; }).join(' · ') + (o.last ? ' · ล่าสุด ' + esc(o.last.slice(11, 16)) : '') + ')</span></div>' +
        '<div class="stk-who-cells">' + o.locs.map(function (l) {
          var ps = Object.keys(o.cells[l]).sort();
          return '<button type="button" class="stk-who-c" data-npcell="' + esc(l) + '">' + esc(virtName(l)) + ' <small>#' + ps.join(',') + '</small></button>';
        }).join('') + '</div></div>';
    }).join('') + '<div class="small muted">#ตัวเลข = ครั้งที่นับในช่องนั้น · แตะช่องเพื่อเปิด</div></div>';
}
// หน้านับสต๊อก: รายการที่บันทึกโดยไม่มีรูปแนบ (นับรูปจากเซิร์ฟเวอร์ + รูปที่รอส่งในเครื่อง) → แตะเพื่อไปช่องนั้น
function stkNoPhotoHtml() {
  var all = stockAllRawItems(), known = all.some(function (it) { return it.nph != null; });
  if (!all.length) return '<div class="muted small">ยังไม่มีรายการนับในรอบนี้</div>';
  if (!known) return '<div class="small muted">📷 ยังตรวจรูปแนบไม่ได้ (รอเซิร์ฟเวอร์อัปเดต)</div>';
  var list = all.filter(function (it) {
    if (isTestUser(it.by) || isPubLoc(it.loc)) return false;
    var local = (findRecent(it.id) || {}).photos || [];
    return !(it.nph || local.length);
  }).sort(function (a, b) { return String(a.loc).localeCompare(String(b.loc)) || a.pass - b.pass; });
  var cells = {}; list.forEach(function (it) { cells[it.loc] = 1; });
  return '<div class="stk-nophoto"><div class="small muted">ไม่มีรูปแนบ <b>' + list.length + '</b> รายการ · ' + Object.keys(cells).length + ' ช่อง</div>' +
    (list.length ? '<div class="kd-scroll"><table class="kd-table"><thead><tr><th>ช่อง</th><th>รหัส · Lot</th><th>ครั้งที่</th><th>คนนับ</th><th>เวลา</th></tr></thead><tbody>' +
      list.map(function (it) {
        return '<tr><td><button type="button" class="btn small" data-npcell="' + esc(it.loc) + '">📍 ' + esc(it.loc) + '</button></td><td><b>' + esc(it.part) + '</b>' + (it.lot ? '<br><span class="small">Lot ' + esc(it.lot) + '</span>' : '') + '</td>' +
          '<td>' + it.pass + '</td><td>' + esc(it.by) + '</td><td class="small muted">' + esc(String(it.at || '').slice(11, 16)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="small muted">ทุกรายการมีรูปแนบครบ ✅</div>') + '</div>';
}
// ประมาณการเวลาจบจากความเร็วปัจจุบัน โดยหักเวลาพัก/นอกเวลางาน
// เวลางาน (แก้ได้): "08:00-12:00,13:00-17:00" = พักเที่ยง 12:00-13:00 · เก็บในเครื่อง
var ETA_WORK_KEY = 'stk_work_hours', ETA_WORK_DEF = '08:00-12:00,13:00-17:00';
function etaWorkStr() { try { return localStorage.getItem(ETA_WORK_KEY) || ETA_WORK_DEF; } catch (e) { return ETA_WORK_DEF; } }
function etaWorkSpans(str) {
  var out = [];
  String(str || '').split(',').forEach(function (p) {
    var m = p.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
    if (m) { var a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4]; if (b > a) out.push([a, b]); }
  });
  return out.length ? out : [[0, 1440]];
}
function etaIsWork(t, spans) { var d = new Date(t), m = d.getHours() * 60 + d.getMinutes(); return spans.some(function (s) { return m >= s[0] && m < s[1]; }); }
// นาทีทำงานระหว่าง a..b
function etaWorkMin(a, b, spans) { var n = 0; for (var t = a - a % 60000; t < b && n < 100000; t += 60000) if (etaIsWork(t, spans)) n++; return n; }
// เดินหน้า (dir 1) / ถอยหลัง (dir -1) จาก t ไปให้ครบ mins นาทีทำงาน
function etaWalk(t, mins, dir, spans) { t = t - t % 60000; var guard = 0; while (mins > 0 && guard++ < 525600) { if (dir < 0) t -= 60000; if (etaIsWork(t, spans)) mins--; if (dir > 0) t += 60000; } return t; }
function etaCalc(times, remaining) {
  var now = Date.now(), spans = etaWorkSpans(etaWorkStr());
  var t = times.filter(function (x) { return x && !isNaN(x) && x <= now + 60000; }).sort(function (a, b) { return a - b; });
  if (!remaining) return { done: true };
  if (t.length < 2) return null;
  var from60 = etaWalk(now, 60, -1, spans), recent = t.filter(function (x) { return x >= from60; }), rate; // ชิ้น/ชม.ทำงาน
  if (recent.length >= 3) rate = recent.length;
  else { var wm = Math.max(etaWorkMin(t[0], now, spans), 10); rate = t.length / (wm / 60); }
  if (!(rate > 0)) return null;
  var need = Math.ceil(remaining / rate * 60);
  return { rate: rate, at: etaWalk(now, need, 1, spans), recent: recent.length >= 3, workMin: need };
}
function etaText(e, what, unit) {
  unit = unit || 'ช่อง';
  if (!e) return '<span class="muted">⏱ ' + what + ': ข้อมูลยังไม่พอประมาณเวลาจบ</span>';
  if (e.done) return '✅ ' + what + ': ครบแล้ว';
  var d = new Date(e.at), now = new Date(), z = function (n) { return ('0' + n).slice(-2); };
  var mins = e.workMin, dur = mins >= 60 ? Math.floor(mins / 60) + ' ชม. ' + (mins % 60) + ' นาที' : mins + ' นาที';
  var same = d.toDateString() === now.toDateString();
  var TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return '⏱ ' + what + ' คาดว่าจบ <b>' + (same ? '' : d.getDate() + ' ' + TH[d.getMonth()] + ' ') + z(d.getHours()) + ':' + z(d.getMinutes()) + '</b> (เหลือเวลางาน ~' + dur + ')' +
    ' <span class="small muted">· ความเร็ว ' + (Math.round(e.rate * 10) / 10) + ' ' + unit + '/ชม.' + (e.recent ? ' (60 นาทีทำงานล่าสุด)' : ' (เฉลี่ยตั้งแต่เริ่ม)') + '</span>';
}
function etaWorkHtml() {
  return '<button type="button" class="linkbtn small eta-work" data-etawork="1">🕘 เวลางาน ' + esc(etaWorkStr().replace(/,/g, ', ')) + ' (หักเวลาพัก/นอกเวลา) · แตะเพื่อแก้</button>';
}
// แตะลิงก์เวลางาน → หน้าต่างแก้ (ผูกที่ document ครั้งเดียว ใช้ได้แม้หน้าถูกวาดใหม่)
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest && e.target.closest('[data-etawork]');
  if (t) { e.preventDefault(); etaEditWork(); }
});
function etaEditWork() {
  var cur = etaWorkSpans(etaWorkStr());
  function hm(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function row(sp) { return '<div class="eta-wrow"><input type="time" class="eta-a" value="' + hm(sp[0]) + '"> – <input type="time" class="eta-b" value="' + hm(sp[1]) + '"> <button type="button" class="btn small eta-del">✕</button></div>'; }
  openModal('<h3>🕘 เวลางาน</h3><p class="small muted">ใส่ช่วงเวลาที่ทำงาน ช่วงที่อยู่นอกนี้ถือเป็นเวลาพัก/นอกเวลา จะไม่นับในการประมาณเวลาจบ (ตั้งค่าเฉพาะเครื่องนี้)</p>' +
    '<div id="etaRows">' + cur.map(row).join('') + '</div>' +
    '<p><button type="button" class="btn small" id="etaAdd">+ เพิ่มช่วง</button> <button type="button" class="btn small" id="etaDef">ค่าเริ่มต้น 08:00-12:00, 13:00-17:00</button></p>' +
    '<div class="actions"><button type="button" class="btn primary" id="etaOk">บันทึก</button><button type="button" class="btn" id="etaCancel">ยกเลิก</button></div>');
  var box = document.getElementById('etaRows');
  box.onclick = function (e) { if (e.target.classList.contains('eta-del')) e.target.parentNode.remove(); };
  document.getElementById('etaAdd').onclick = function () { box.insertAdjacentHTML('beforeend', row([13 * 60, 17 * 60])); };
  document.getElementById('etaDef').onclick = function () { box.innerHTML = etaWorkSpans(ETA_WORK_DEF).map(row).join(''); };
  document.getElementById('etaCancel').onclick = closeModal;
  document.getElementById('etaOk').onclick = function () {
    var parts = [], bad = false;
    Array.prototype.forEach.call(box.querySelectorAll('.eta-wrow'), function (r) {
      var x = r.querySelector('.eta-a').value, y = r.querySelector('.eta-b').value;
      if (!x || !y) return;
      if (y <= x) bad = true; else parts.push(x + '-' + y);
    });
    if (bad) { toast('เวลาสิ้นสุดต้องหลังเวลาเริ่ม', 2500); return; }
    if (!parts.length) { toast('ใส่อย่างน้อย 1 ช่วง', 2500); return; }
    parts.sort();
    try { localStorage.setItem(ETA_WORK_KEY, parts.join(',')); } catch (e2) { /* โหมดส่วนตัว */ }
    closeModal();
    toast('บันทึกเวลางานแล้ว', 1500);
    if (typeof etaRerender === 'function') etaRerender();
  };
}
function etaRerender() { kdRefreshViews(); }
function renderKdSummary(x) {
  var el = $('mapSum'); if (!el) return;
  var s = x.sum, pct = s.kBins ? Math.floor(s.counted * 100 / s.kBins) : 0;
  if (kdOnly()) { // Kingdee อย่างเดียว
    el.innerHTML = 'ช่องที่ Kingdee มีของ <b>' + s.kBins.toLocaleString() + '</b> · 📦 ไม่แสดงข้อมูลจากผังแอป' +
      (!KD.rows.length && !KD.loading ? ' <span class="err-text">· ยังไม่มียอด Kingdee</span>' : '');
    renderKdList(x); return;
  }
  if (S.view === 'kd') { // แท็บ Kingdee: เทียบยอดล้วน (การนับอยู่ในเมนู นับสต๊อก)
    el.innerHTML = 'ช่องที่ Kingdee มีของ <b>' + s.kBins.toLocaleString() + '</b> · 🟢 ตรง ' + s.match + ' · 🟡 ไม่ตรง ' + s.diff + ' · 🔴 ' + s.missing + ' · 🟣 เกิน ' + s.extra + ' · ⚪ แอปยังไม่มี ' + s.todo +
      (MAP.err ? ' <span class="err-text">(อัปเดตผังไม่ได้: ' + esc(MAP.err) + ')</span>' : '') +
      (!KD.rows.length && !KD.loading ? ' <span class="err-text">· ยังไม่มียอด Kingdee</span>' : '');
    renderKdList(x); return;
  }
  renderStockSpot(); renderStockPub(); renderStockTags();
  el.innerHTML = (MAP.err ? '<span class="err-text">(อัปเดตผังไม่ได้: ' + esc(MAP.err) + ')</span>' : '') +
    (!KD.rows.length && !KD.loading ? '<span class="err-text">ยังไม่มียอด Kingdee</span>' : '');
  renderTvPanel(x);
  renderKdList(x);
}
// กอง/พาเลท (ป้าย TAG-) ที่ Active แล้วหรือเริ่มนับแล้ว → นับรวมในความคืบหน้า (กติกาเดียวกับผังกอง/พาเลท)
function tagProgStats() {
  var out = { n: 0, done: 0, ok: 0, bad: 0, prog: 0, todo: 0, p1: 0, p1prog: 0, p2: 0, p2prog: 0, list: [] }, rk = tagRoundKey(); if (!rk) return out;
  var pk = tagPrevKey(), marks = (KD.count && KD.count.marks) || {}, marks2 = (KD.count && KD.count.marks2) || {}, adopt = (KD.count && KD.count.adopt) || {};
  var act0 = (KD.tagActive && KD.tagActive.rk === rk && KD.tagActive.map) || {}, locs = {}, tags = tagCompute(), PP = {}, lotMode = KD.mode === 'lot';
  // ฐาน = ป้ายเลขที่ปริ้นออกในรอบนี้ (+ ชุดป้ายรอบก่อนที่ใช้ต่อ) · บวกกองที่ Active/นับแล้วแต่ไม่อยู่ในทะเบียน (ป้ายเก่า/พิมพ์เอง)
  var tr = KD.tagRanges, rgOk = tr && tr.rk === tagRoundBase(), prn = {};
  if (!rgOk && tagRoundBase()) tagRegLoad(kdRefreshViews);
  function addR(key) { return function (r) { for (var i = r.from; i <= r.to && i - r.from < 5000; i++) { var no = String(i); while (no.length < (r.digits || 4)) no = '0' + no; prn['TAG-' + key + '-' + no] = 1; } }; }
  if (rgOk) { if (pk) (tr.pranges || []).forEach(addR(pk)); (tr.ranges || []).forEach(addR(rk)); }
  out.printed = Object.keys(prn).length; out.reg = !!rgOk; out.extra = 0;
  Object.keys(prn).forEach(function (l) { locs[l] = 1; });
  Object.keys(act0).forEach(function (l) { var k = tagKeyOf(l); if (!k || k === rk || k === pk) { if (!prn[l]) out.extra += locs[l] ? 0 : 1; locs[l] = 1; } });
  Object.keys(tags).forEach(function (l) { if (!prn[l] && !locs[l]) out.extra++; locs[l] = 1; });
  stockAllRawItems().forEach(function (it) {
    if (!isTagLoc(it.loc) || isTestUser(it.by)) return;
    var q = kdNum(it.qty); if (q == null) return;
    var a = PP[it.loc] || (PP[it.loc] = {}), b = a[it.pass] || (a[it.pass] = {}), k = lotMode ? it.part + '|' + it.lot : it.part;
    b[k] = (b[k] || 0) + q;
  });
  function sameP(x, y) { x = x || {}; y = y || {}; return Object.keys(x).concat(Object.keys(y)).every(function (k) { return kdQtyEq(x[k] || 0, y[k] || 0) || (!x[k] && !y[k]); }); }
  // ไม่นับเข้าความคืบหน้า: กอง/พาเลทว่าง (ยังไม่มีรายการนับ) ที่ยังไม่ได้ระบุแผนก — เช่น ป้ายที่ปริ้นเกินแต่ไม่ได้ใช้
  var dmap = tagDeptMapNow(); out.skipEmpty = 0;
  Object.keys(locs).forEach(function (l) {
    if (!dmap[l] && !(tags[l] && tags[l].n) && !(adopt[l] && adopt[l][0])) { out.skipEmpty++; return; }
    var t = tags[l], m2 = marks2[l], rd = marks[l] ? 1 + (Array.isArray(m2) ? m2.length : 0) : 0, mp = 0, e = { loc: l, doneN: 0, need: 1 };
    if (t) t.items.forEach(function (it) { if (it.pass > mp) mp = it.pass; });
    out.n++;
    // แยกตามครั้งที่นับ: นับ 1 / นับ 2 (ยึดยอดแล้ว = จบทั้งสองครั้ง)
    var adp = !!(adopt[l] && adopt[l][0]), hasP2 = t && t.items.some(function (it) { return it.pass >= 2; });
    if (adp || rd >= 1) out.p1++; else if (t && t.n) out.p1prog++;
    if (adp || rd >= 2) out.p2++; else if (rd === 1 && hasP2) out.p2prog++;
    if (adopt[l] && adopt[l][0]) { out.done++; out.ok++; e.doneN = Math.max(rd, 1); e.need = e.doneN; e.st = 'ok'; }
    else if (rd && rd >= mp) {
      var okm = false, pq; for (pq = 1; pq < rd; pq++) if (sameP((PP[l] || {})[pq], (PP[l] || {})[rd])) okm = true;
      out.done++; e.doneN = rd; if (okm) { out.ok++; e.need = rd; e.st = 'ok'; } else { out.bad++; e.need = rd + 1; e.st = 'bad'; }
    } else if (t && t.n) { out.prog++; e.st = 'prog'; }
    else { out.todo++; e.st = 'todo'; }
    out.list.push(e);
  });
  return out;
}
// ===== ช่องที่ไม่ต้องนับ (แอดมินเลือกใน Dashboard · เก็บในชีต Heights kind 'nocnt' ใช้ร่วมทุกเครื่อง) =====
// key = โซน (CA) · แถว (CA-01) · ช่อง (CA-01-03A)
function locRackKey(c) { var p = String(c || '').split('-'); return p.length >= 3 ? p[0] + '-' + p[1] : ''; }
function locNoCount(c) { var m = HT.nocnt || {}; if (!c || !Object.keys(m).length) return false; return !!(m[c] || m[locRackKey(c)] || m[locZone(c)]); }
function nocntSig() { return Object.keys(HT.nocnt || {}).sort().join(','); }
function nNoCnt() { if (nNoCnt.sig === nocntSig() && nNoCnt.len === (window.LOCATIONS || []).length) return nNoCnt.v; nNoCnt.sig = nocntSig(); nNoCnt.len = (window.LOCATIONS || []).length; nNoCnt.v = (window.LOCATIONS || []).filter(locNoCount).length; return nNoCnt.v; }
var NCB = { open: false, z: '' };
function noCntBoxHtml() {
  var m = HT.nocnt || {}, keys = Object.keys(m).sort(), n = nNoCnt();
  var head = '<summary>🚫 <b>ช่องที่ไม่ต้องนับ</b> ' + (keys.length ? '<b>' + n.toLocaleString() + '</b> ช่อง: ' + esc(keys.slice(0, 12).join(', ')) + (keys.length > 12 ? ' …' : '') : '<span class="muted">— นับทุกช่อง</span>') + '</summary>';
  if (!NCB.open) return '<details class="kdp sdb-skip" id="ncbD">' + head + '</details>';
  var lay = mapLayout(), zones = Object.keys(lay).sort(), z = NCB.z && lay[NCB.z] ? NCB.z : zones[0]; NCB.z = z;
  var cz = {}, cr = {}; (window.LOCATIONS || []).forEach(function (c) { var zz = locZone(c), r = locRackKey(c); cz[zz] = (cz[zz] || 0) + 1; if (r) cr[r] = (cr[r] || 0) + 1; });
  var racks = Object.keys(cr).filter(function (r) { return locZone(r) === z; }).sort();
  return '<details class="kdp sdb-skip" id="ncbD" open>' + head +
    '<div class="small muted">ติ๊กโซน / แถว ที่<b>ไม่ต้องนับ</b> หรือพิมพ์รหัสช่องเอง → ไม่นำมาคิดในความคืบหน้า ผังนับสต๊อก และยอดรวมต่อพาร์ท · ใช้ร่วมกันทุกเครื่อง · แตะแล้วบันทึกทันที (ต้องเข้าโหมดแอดมิน 🔒)</div>' +
    '<div class="kdp-chips">' + zones.map(function (zz) { var on = !!m[zz], part = !on && keys.some(function (k) { return k !== zz && locZone(k) === zz; });
      return '<button type="button" class="kda-chip' + (zz === z ? ' on' : '') + '" data-ncz="' + esc(zz) + '">' + (on ? '🚫 ' : part ? '◐ ' : '') + esc(zz) + ' <span class="small">' + (cz[zz] || 0) + '</span></button>'; }).join('') + '</div>' +
    '<label class="sdb-skip-i"><input type="checkbox" data-nck="' + esc(z) + '"' + (m[z] ? ' checked' : '') + '> <b>ทั้งโซน ' + esc(z) + '</b> <span class="small muted">' + (cz[z] || 0) + ' ช่อง</span></label>' +
    (racks.length ? '<div class="sdb-skip-list">' + racks.map(function (r) { return '<label class="sdb-skip-i"><input type="checkbox" data-nck="' + esc(r) + '"' + (m[r] || m[z] ? ' checked' : '') + (m[z] ? ' disabled' : '') + '> ' + esc(r) + ' <span class="small muted">' + cr[r] + ' ช่อง</span></label>'; }).join('') + '</div>' : '') +
    '<div class="kdp-bar"><input id="ncbTxt" class="field" placeholder="พิมพ์รหัสช่อง / แถว / โซน คั่นด้วย , เช่น CA-01-03A, CB-02" autocomplete="off" autocapitalize="characters"><button type="button" class="btn small primary" id="ncbAdd">🚫 ไม่นับ</button><button type="button" class="btn small" id="ncbDel">✔ กลับมานับ</button></div>' +
    (keys.length ? '<div class="small muted">ตั้งไว้: ' + keys.map(function (k) { return '<button type="button" class="kda-chip" data-ncdel="' + esc(k) + '" title="แตะเพื่อกลับมานับ">' + esc(k) + ' ✕</button>'; }).join(' ') + '</div>' : '') +
  '</details>';
}
function noCntSave(keys, on, done) {
  var pin = adminOn() ? ADMIN_PIN : ''; if (!pin) { toast('ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)', 3000); if (done) done(false); return; } adminTouch();
  keys = keys.map(function (k) { return String(k || '').trim().toUpperCase(); }).filter(String); if (!keys.length) { if (done) done(false); return; }
  api('setHeights', 'nocnt', keys, on ? 1 : '', S.user || '', pin).then(function (d) {
    htApply(d); kdCompute.key = null; beep(true); toast((on ? '🚫 ไม่นับ ' : '✔ กลับมานับ ') + keys.join(', '), 2500); if (done) done(true); renderStockDash();
  }, function (err) { beep(false); toast(err.message, 3500); if (done) done(false); renderStockDash(); });
}
function bindNoCntBox() {
  var d = $('ncbD'); if (!d) return;
  d.addEventListener('toggle', function () { if (NCB.open !== d.open) { NCB.open = d.open; renderStockDash(); } });
  Array.prototype.forEach.call(d.querySelectorAll('[data-ncz]'), function (b) { b.onclick = function () { NCB.z = b.getAttribute('data-ncz'); renderStockDash(); }; });
  Array.prototype.forEach.call(d.querySelectorAll('[data-nck]'), function (b) { b.onchange = function () { b.disabled = true; noCntSave([b.getAttribute('data-nck')], b.checked); }; });
  Array.prototype.forEach.call(d.querySelectorAll('[data-ncdel]'), function (b) { b.onclick = function () { noCntSave([b.getAttribute('data-ncdel')], false); }; });
  function txt() { return ($('ncbTxt').value || '').split(/[,\s]+/).filter(String); }
  if ($('ncbAdd')) $('ncbAdd').onclick = function () { var k = txt(); if (!k.length) { toast('พิมพ์รหัสช่องก่อน'); return; } noCntSave(k, true); };
  if ($('ncbDel')) $('ncbDel').onclick = function () { var k = txt(); if (!k.length) { toast('พิมพ์รหัสช่องก่อน'); return; } noCntSave(k, false); };
}
// คลัง (ช่องในผัง) แยกตามโลเคชั่น (โซน) → ตารางเล็ก: ช่อง · ตรง(จบ) · ต้องนับซ้ำ · กำลังนับ · ยังไม่นับ · % จบ
function whZoneBreakHtml(x) {
  var G = {};
  Object.keys(x.bins).forEach(function (c) {
    var b = x.bins[c]; if (!b.sc) return;
    var z = locZone(c) || '';
    var g = G[z] || (G[z] = { n: 0, ok: 0, bad: 0, prog: 0, todo: 0 });
    g.n++;
    if (b.marked) g[b.st === 'match' ? 'ok' : 'bad']++;
    else if (b.na) g.prog++;
    else g.todo++;
  });
  var keys = Object.keys(G).sort(function (a, b) { return (a ? 0 : 1) - (b ? 0 : 1) || G[b].n - G[a].n || (a < b ? -1 : 1); });
  if (!keys.length) return '';
  return '<div class="sp-dept"><div class="sp-dh">📍 แยกตามโลเคชั่น</div><table class="sp-dt"><thead><tr><th>โลเคชั่น</th><th class="num">ช่อง</th><th class="num">ตรง(จบ)</th><th class="num">ต้องนับซ้ำ</th><th class="num">กำลังนับ</th><th class="num">ยังไม่นับ</th><th>จบแล้ว</th></tr></thead><tbody>' +
    keys.map(function (k) {
      var g = G[k], p = g.n ? Math.floor(g.ok * 100 / g.n) : 0, pok = g.n ? g.ok * 100 / g.n : 0, pb = g.n ? g.bad * 100 / g.n : 0, pp = g.n ? g.prog * 100 / g.n : 0;
      var z = function (n, c) { return n ? '<b class="' + c + '">' + n + '</b>' : '<span class="sdb-z">–</span>'; };
      return '<tr><td class="sp-dn">' + (k ? esc(k) : '<span class="muted">ไม่ระบุ</span>') + '</td><td class="num">' + g.n + '</td><td class="num">' + z(g.ok, 'c-ok') + '</td><td class="num">' + z(g.bad, 'c-rc') + '</td><td class="num">' + z(g.prog, 'c-prog') + '</td><td class="num">' + z(g.todo, '') + '</td>' +
        '<td class="sp-dp"><span class="sp-dbar"><i class="ok" style="width:' + pok + '%"></i><i class="rc" style="width:' + pb + '%"></i><i class="prog" style="width:' + pp + '%"></i></span><b>' + p + '%</b></td></tr>';
    }).join('') + '</tbody></table></div>';
}
// กอง/พาเลท แยกตามแผนก (แผนกที่กำหนดในผังกอง/พาเลท) → ตารางเล็ก: ทั้งหมด · ตรง(จบ) · ต้องนับซ้ำ · กำลังนับ · ยังไม่นับ · % จบ
function tagDeptBreakHtml(T) {
  var dm = tagDeptMapNow(), G = {}, any = false;
  T.list.forEach(function (e) {
    var d = deptKey(dm[e.loc] || ''); if (d) any = true;
    var g = G[d] || (G[d] = { n: 0, ok: 0, bad: 0, prog: 0, todo: 0 }); g.n++; g[e.st || 'todo']++;
  });
  if (!any) return '<div class="sp-hint sp-dhint">ยังไม่ได้กำหนดแผนก — กำหนดได้ที่ผังกอง/พาเลท (🏢 เลือกกอง → กำหนดแผนก)</div>';
  var keys = Object.keys(G).sort(function (a, b) { return (a ? 0 : 1) - (b ? 0 : 1) || G[b].n - G[a].n || (a < b ? -1 : 1); });
  return '<div class="sp-dept"><div class="sp-dh">🏢 แยกตามแผนก' + (deptBigOn() ? 'ใหญ่' : '') + '</div><table class="sp-dt"><thead><tr><th>แผนก</th><th class="num">กอง</th><th class="num">ตรง(จบ)</th><th class="num">ต้องนับซ้ำ</th><th class="num">กำลังนับ</th><th class="num">ยังไม่นับ</th><th>จบแล้ว</th></tr></thead><tbody>' +
    keys.map(function (d) {
      var g = G[d], p = g.n ? Math.floor(g.ok * 100 / g.n) : 0, pb = g.n ? g.bad * 100 / g.n : 0, pp = g.n ? g.prog * 100 / g.n : 0;
      var z = function (n, c) { return n ? '<b class="' + c + '">' + n + '</b>' : '<span class="sdb-z">–</span>'; };
      return '<tr><td class="sp-dn">' + (d ? esc(d) : '<span class="muted">ไม่ระบุ</span>') + '</td><td class="num">' + g.n + '</td><td class="num">' + z(g.ok, 'c-ok') + '</td><td class="num">' + z(g.bad, 'c-rc') + '</td><td class="num">' + z(g.prog, 'c-prog') + '</td><td class="num">' + z(g.todo, '') + '</td>' +
        '<td class="sp-dp"><span class="sp-dbar"><i class="ok" style="width:' + p + '%"></i><i class="rc" style="width:' + pb + '%"></i><i class="prog" style="width:' + pp + '%"></i></span><b>' + p + '%</b></td></tr>';
    }).join('') + '</tbody></table></div>';
}
// การ์ดความคืบหน้านับสต๊อก (ใช้ทั้งผังนับสต๊อกและ Dashboard) → { html, nOk }
function stkProgHtml(x, opt) {
  opt = opt || {};
  var s = x.sum, T = tagProgStats(), TOT = s.kBins + T.n; // รวมกอง/พาเลทที่ Active แล้ว (หรือเริ่มนับแล้ว)
  var bDone = 0, bProg = 0, bOk = 0; // คลัง (ช่องในผัง) แยกจากกอง/พาเลท
  Object.keys(x.bins).forEach(function (c) { var b = x.bins[c]; if (!b.sc) return; if (b.marked) bDone++; else if (b.na) bProg++; if (b.marked && b.st === 'match') bOk++; });
  var nDone = T.done + bDone, nProg = T.prog + bProg;
  var dPct = TOT ? Math.floor(nDone * 100 / TOT) : 0;
  var nOk = T.ok;
  Object.keys(x.bins).forEach(function (c) { var b = x.bins[c]; if (b.sc && b.marked && b.st === 'match') nOk++; }); // นับเสร็จและตรง Kingdee (รวมช่องว่างที่ยืนยันแล้ว) = จบ
  var okPct = TOT ? Math.floor(nOk * 100 / TOT) : 0;
  // ความคืบหน้าแยกรอบ: รอบ 1 = ทุกช่องที่ Kingdee มีของ · รอบ k≥2 = เฉพาะช่องที่ต้องนับซ้ำถึงรอบนั้น (นับรอบก่อนหน้าแล้วไม่ตรง)
  var rdTot = {}, rdDone = {}, maxRd = 1;
  T.list.forEach(function (t) { for (var k = 1; k <= t.doneN; k++) rdDone[k] = (rdDone[k] || 0) + 1; for (var k2 = 2; k2 <= t.need; k2++) rdTot[k2] = (rdTot[k2] || 0) + 1; if (t.need > maxRd) maxRd = t.need; });
  Object.keys(x.bins).forEach(function (c) {
    var b = x.bins[c]; if (!b.sc) return;
    var rc = b.marked2 ? b.marked2.length : 0, need = b.marked ? 1 + rc + (b.stage === 'recount' ? 1 : 0) : 1, doneN = b.marked ? 1 + rc : 0;
    for (var k = 1; k <= doneN; k++) rdDone[k] = (rdDone[k] || 0) + 1;
    for (var k2 = 2; k2 <= need; k2++) rdTot[k2] = (rdTot[k2] || 0) + 1; // รอบ k≥2: เฉพาะช่องที่ต้องนับถึงรอบนั้น (รอบก่อนหน้าไม่ตรงกัน)
    if (need > maxRd) maxRd = need;
  });
  var rdHtml = '';
  for (var ri = 1; ri <= maxRd; ri++) {
    var rt = ri === 1 ? TOT : (rdTot[ri] || 0), rn = rdDone[ri] || 0, rp = rt ? Math.min(100, Math.floor(rn * 100 / rt)) : 0; // รอบ 1 = ทุกช่อง · รอบ k≥2 = ช่องที่รอบก่อน ๆ ไม่ตรงกัน
    rdHtml += '<div class="stk-rd-line"><span class="stk-rd-chip kd-rd' + Math.min(ri, 4) + '">รอบที่ ' + ri + '</span>' +
      '<div class="stk-rd-bar"><i class="kd-rd' + Math.min(ri, 4) + '" style="width:' + rp + '%"></i></div>' +
      '<span class="stk-rd-pct"><b>' + rp + '%</b> <span class="muted small">' + rn.toLocaleString() + '/' + rt.toLocaleString() + '</span></span></div>';
  }
  // ประมาณเวลาจบ: เวลาที่กด "นับเสร็จ" (รอบแรก) ของแต่ละช่อง → ความเร็ว ช่อง/ชม.
  var tMark = [], tAllM = [], mp = function (v) { return v ? Date.parse(String(v).replace(' ', 'T') + '+07:00') : 0; }, cntS = KD.count || {};
  Object.keys(x.bins).forEach(function (c) { var b = x.bins[c]; if (!b.sc) return; if (b.marked) { tMark.push(mp(b.marked[0])); tAllM.push(mp(b.marked[0])); } (b.marked2 || []).forEach(function (m) { tAllM.push(mp(m[0])); }); });
  var eta1 = etaText(etaCalc(tMark, TOT - nDone), 'รอบที่ 1 ครบทุกช่อง');
  var etaHtml = '<div class="sp-eta">' + eta1 +
    (s.recount ? '<br>' + etaText(etaCalc(tAllM, TOT - nDone + s.recount + T.bad), 'รวมนับซ้ำที่ค้าง ' + s.recount + ' ช่อง') : '') + '<div>' + etaWorkHtml() + '</div></div>';
  var nTodo = Math.max(0, TOT - nDone - nProg), f = function (n) { return Number(n || 0).toLocaleString(); };
  var pD = TOT ? nDone * 100 / TOT : 0, pP = TOT ? nProg * 100 / TOT : 0;
  var tile = function (cls, ico, n, label, sub) {
    return '<div class="sp-tile sp-' + cls + '"><div class="sp-tn"><span class="sp-ti">' + ico + '</span>' + f(n) + '</div><div class="sp-tl">' + label + '</div>' + (sub ? '<div class="sp-ts">' + sub + '</div>' : '') + '</div>';
  };
  // การ์ดวงแหวน: นับเสร็จ / กำลังนับ / ยังไม่นับ + ตรง(จบ) · ใช้แยกคลัง กับ กอง/พาเลท
  function spRing(done, prog, tot, lab, cls) {
    var d = tot ? done * 100 / tot : 0, pr = tot ? prog * 100 / tot : 0;
    return '<div class="sp-ring' + (cls ? ' ' + cls : '') + '" style="--p:' + d.toFixed(1) + ';--q:' + (d + pr).toFixed(1) + '"><div class="sp-ring-in"><b>' + (tot ? Math.floor(done * 100 / tot) : 0) + '<small>%</small></b><span>' + (lab || 'นับเสร็จ') + '</span></div></div>';
  }
  // Dashboard: ช่องในผัง (ไม่รวมกอง/พาเลท) นับ 2 รอบเต็ม · รอบ 1 = ทุกช่องกดนับเสร็จครั้งที่ 1 · รอบ 2 = ทุกช่องนับซ้ำ (ครั้งที่ 2) เสร็จ · แต่ละรอบ 0–100%
  function spRings2() {
    var b2 = 0;
    Object.keys(x.bins).forEach(function (c) { var b = x.bins[c]; if (b.sc && b.marked && b.marked2 && b.marked2.length) b2++; });
    var cap = function (n) { return '<div class="sp-rcap"><b>' + f(n) + '</b> / ' + f(s.kBins) + '</div>'; };
    return '<div class="sp-rings">' +
      '<div class="sp-rwrap">' + spRing(bDone, bProg, s.kBins, 'รอบ 1') + cap(bDone) + '</div>' +
      '<div class="sp-rwrap">' + spRing(b2, 0, s.kBins, 'รอบ 2', 'sp-ring-r2') + cap(b2) + '</div></div>';
  }
  // opt.ringOut (Dashboard): วงแหวนคลังไม่อยู่ในการ์ด → คืนแยกใน .ring ให้วางเหนือกรอบ
  function spHero(cls, title, done, prog, tot, ok, unit, extra, noRing) {
    var d = tot ? done * 100 / tot : 0, pr = tot ? prog * 100 / tot : 0, todo = Math.max(0, tot - done - prog);
    return '<div class="sp-card sp-hero sp-hero-' + cls + '">' +
      (noRing ? '' : spRing(done, prog, tot)) +
      '<div class="sp-hero-t">' +
        '<div class="sp-h">' + title + '</div>' +
        '<div class="sp-big"><b>' + f(done) + '</b><span> / ' + f(tot) + ' ' + unit + '</span></div>' +
        '<div class="sp-bar"><i class="done" style="width:' + d + '%"></i><i class="prog" style="width:' + pr + '%"></i></div>' +
        '<div class="sp-leg"><span><i class="sp-dot done"></i>นับเสร็จ <b>' + f(done) + '</b></span><span><i class="sp-dot prog"></i>กำลังนับ <b>' + f(prog) + '</b></span><span><i class="sp-dot todo"></i>ยังไม่นับ <b>' + f(todo) + '</b></span></div>' +
        '<div class="sp-fin">✅ ตรง' + (kdBase() === 'first' ? 'รอบแรก' : kdBase() === 'mixed' && cls !== 'tag' ? ' Kingdee/นับซ้ำ' : (cls === 'tag' ? 'กัน' : ' Kingdee')) + ' (จบ) <b>' + f(ok) + '</b> ' + unit + ' · ' + (tot ? Math.floor(ok * 100 / tot) : 0) + '%</div>' + (extra || '') +
      '</div></div>';
  }
  var rdBox = maxRd > 1 ? '<div class="sp-card sp-rds"><div class="sp-h">🔁 ความคืบหน้าแยกตามรอบ<div class="sp-hint">รอบ 2 ขึ้นไป = เฉพาะช่องที่รอบก่อนยังไม่ตรง</div></div>' + rdHtml + '</div>' : '';
  var html = '<div class="sp">' +
    spHero('wh', '🏬 คลัง (ช่องในผัง)', bDone, bProg, s.kBins, bOk, 'ช่อง', whZoneBreakHtml(x), opt.ringOut) +
    '<div class="sp-tiles">' +
      tile('ok', '🟢', s.match, 'ตรง') + tile('diff', '🟡', s.diff, 'ไม่ตรง') + tile('miss', '🔴', s.missing, 'หาไม่เจอ') + tile('extra', '🟣', s.extra, 'เกิน') +
      (s.recount || s.fixed ? '<div class="sp-rcbar">🔁 ต้องนับซ้ำ <b>' + f(s.recount) + '</b> ช่อง<span class="sp-rcok">นับซ้ำจนตรงแล้ว <b>' + f(s.fixed) + '</b></span></div>' : '') +
    '</div>' +
    // Dashboard: วงแหวน นับ 1 / นับ 2 ของกอง/พาเลท อยู่เหนือกรอบของตัวเอง (เหมือนวงแหวนคลัง)
    (T.n && opt.ringOut ? '<div class="sdb-sec sdb-sec-ring sp-tag-rings"><div class="sp-rings">' + [[1, T.p1, T.p1prog, ''], [2, T.p2, T.p2prog, 'sp-ring-r2']].map(function (a) {
      return '<div class="sp-rwrap">' + spRing(a[1], a[2], T.n, 'นับ ' + a[0], a[3]) + '<div class="sp-rcap"><b>' + f(a[1]) + '</b> / ' + f(T.n) + '</div></div>';
    }).join('') + '</div></div>' : '') +
    (T.n ? spHero('tag', '🏷 กอง/พาเลท (ตามป้ายที่ปริ้น)', T.done, T.prog, T.n, T.ok, 'กอง',
      '<div class="sp-chips">' + (T.bad ? '<span class="sp-chip rc">ต้องนับซ้ำ <b>' + T.bad + '</b></span>' : '') + '</div>' +
      (opt.ringOut ? [] : [[1, T.p1, T.p1prog], [2, T.p2, T.p2prog]]).map(function (a) {
        var d = a[1] * 100 / T.n, pr = a[2] * 100 / T.n;
        return '<div class="sp-pass"><div class="sp-pass-h"><b>นับ ' + a[0] + '</b> เสร็จ <b>' + f(a[1]) + '</b> / ' + f(T.n) + ' · ' + Math.floor(d) + '%' +
          (a[2] ? ' <span class="muted">· กำลังนับ ' + f(a[2]) + '</span>' : '') + '</div>' +
          '<div class="sp-bar"><i class="done' + (a[0] === 2 ? ' p2' : '') + '" style="width:' + d + '%"></i><i class="prog" style="width:' + pr + '%"></i></div></div>';
      }).join('') +
      '<div class="small muted sp-tagbase">' + (T.reg ? '🖨 ป้ายที่ปริ้น <b>' + f(T.printed) + '</b> ใบ' + (T.extra ? ' + นอกทะเบียน (ป้ายเก่า/พิมพ์เอง) ' + f(T.extra) + ' กอง' : '') : 'กำลังโหลดทะเบียนป้ายที่ปริ้น…') +
        (T.skipEmpty ? ' · ไม่นับพาเลทว่างที่ยังไม่ระบุแผนก <b>' + f(T.skipEmpty) + '</b> กอง' : '') + '</div>' + tagDeptBreakHtml(T), opt.ringOut) : '') +
    (T.n ? '<div class="sp-all">รวมทั้งหมด (คลัง + กอง/พาเลท) นับเสร็จ <b>' + f(nDone) + '</b> / ' + f(TOT) + ' · <b>' + dPct + '%</b> · ตรง(จบ) ' + f(nOk) + ' (' + okPct + '%)</div>' : '') +
    rdBox +
    etaHtml +
    (s.outPlan ? '<div class="sp-card sp-outplan"><div class="sp-h">➕ นับนอกผัง <b>' + f(s.outPlan) + '</b> ช่อง</div><div class="small">ช่องที่ตั้งว่า "ไม่ต้องนับ" แต่มีคนนับ — เทียบยอดตามปกติ (ไม่รวมในความคืบหน้าด้านบน): ' +
      Object.keys(x.bins).filter(function (l) { return x.bins[l].outPlan; }).sort().slice(0, 30).map(function (l) { var b = x.bins[l]; return '<span class="sp-op ' + esc(b.st) + '">' + esc(l) + '</span>'; }).join(' ') +
      (s.outPlan > 30 ? ' …' : '') + '</div></div>' : '') +
    '<div class="sp-meta">ช่องในผัง <b>' + f(s.kBins) + '</b> · Kingdee มีของ <b>' + f(s.kHave) + '</b> · ⚪ ยังไม่นับ ' + f(s.todo) +
      (nNoCnt() ? ' · 🚫 ไม่นับ <b>' + f(nNoCnt()) + '</b> ช่อง' : '') + (T.n ? ' · รวมกอง/พาเลท ' + T.n : '') + '</div>' +
    (MAP.err ? '<div class="err-text small">อัปเดตผังไม่ได้: ' + esc(MAP.err) + '</div>' : '') +
    (!KD.rows.length && !KD.loading ? '<div class="err-text small">ยังไม่มียอด Kingdee</div>' : '') +
  '</div>';
  return { html: html, nOk: nOk, ring: opt.ringOut ? spRings2() : '' };
}
// เลือกคลัง (Warehouse ของ Kingdee) บนผัง: ช่องที่ไม่มีของจากคลังที่เลือกจะจางลง
var KDW = { wh: store('pda_kd_wh') || '', sig: '', locs: {}, list: [] };
function kdWhIndex() {
  var sig = KD.rows.length + '|' + KD.snapshotAt;
  if (KDW.sig === sig) return KDW;
  var locs = {}, cells = {};
  KD.rows.forEach(function (r) {
    if (r[0] === 'Public area' || !LOCATION_SET[r[0]] || !r[7]) return;
    var l = locs[r[0]] = locs[r[0]] || {};
    if (!l[r[7]]) { l[r[7]] = 1; cells[r[7]] = (cells[r[7]] || 0) + 1; }
  });
  KDW.sig = sig; KDW.locs = locs; KDW.cells = cells; KDW.list = Object.keys(cells).sort(function (a, b) { return cells[b] - cells[a]; });
  KDW.wh = whCanon(KDW.wh);
  if (KDW.wh && whNames().indexOf(KDW.wh) < 0) KDW.wh = '';
  return KDW;
}
function kdWhBarHtml() {
  var w = kdWhIndex(), opts = whNames(); // ครบทุกคลัง (ไฟล์ Warehouse + Kingdee + ที่กำหนดให้ช่อง) เรียงตามรหัส CK
  if (!KD.rows.length && !whAny()) return '';
  var nMis = whAny() ? Object.keys(whMis()).length : 0;
  return '<div class="kd-whbar"><label class="small muted" for="kdWhSel">🏭 คลัง</label>' +
    '<select id="kdWhSel" class="field kd-whsel"><option value="">ทั้งหมด</option>' +
    opts.map(function (x) { var n = (w.cells || {})[x] || 0;
      return '<option value="' + esc(x) + '"' + (w.wh === x ? ' selected' : '') + '>' + esc(kdPubWhShort(x)) + (kdPubWhShort(x) !== x ? ' — ' + esc(x) : '') + (n ? ' · ' + n + ' ช่อง' : ' (ไม่มีของ)') + '</option>'; }).join('') + '</select>' +
    kdWhBarPalHtml(w) + whBarAssignHtml(w.wh) +
    (whAny() ? '<button type="button" class="btn small' + (nMis ? ' warn' : '') + '" id="whMisBtn">⚠ ของผิดคลัง ' + nMis + ' ช่อง <span class="small">(' + WHM_SRC[whMisSrc()] + ')</span></button>' : '') +
    (w.wh ? '<span class="small muted">อายุเฉลี่ยและสีนับเฉพาะคลังนี้</span>' : '') + ' <button type="button" class="btn small" id="kdMvRow">🛠 รวมแถว</button></div>';
}
// ช่องที่กำหนดเป็นคลังที่เลือก: ทั้งหมด / ว่าง (ไม่มีของทั้งในแอปและ Kingdee) · ไม่เลือกคลัง = สรุปทุกคลังที่กำหนดไว้
function whBarAssignHtml(wh) {
  if (!whAny()) return '<div class="small muted wh-note">ยังไม่ได้กำหนดคลังให้ช่อง — แอดมิน: 📏 โหมดความสูง → ลากเลือกช่อง → 🏭 ตั้งคลัง</div>';
  var tot = {}; (window.LOCATIONS || []).forEach(function (c) { var x = whOf(c); if (x) tot[x] = (tot[x] || 0) + 1; });
  if (wh) {
    if (!tot[wh]) return '<div class="small muted wh-note">คลังนี้ยังไม่ได้กำหนดช่อง</div>';
    var free = whEmptyCells(wh);
    return '<div class="small wh-note"><span class="wh-tag" style="background:' + whColor(wh) + '">' + esc(whShort(wh)) + '</span> กำหนดไว้ <b>' + tot[wh] + '</b> ช่อง · ว่าง <b>' + free.length + '</b> ช่อง' +
      (free.length ? ' <span class="muted">(' + esc(free.slice(0, 8).join(', ')) + (free.length > 8 ? ' …' : '') + ')</span>' : '') + '</div>';
  }
  return '<div class="small wh-note">ช่องที่กำหนดคลัง: ' + Object.keys(tot).sort().map(function (x) { return '<span class="wh-tag" style="background:' + whColor(x) + '">' + esc(whShort(x)) + ' ' + tot[x] + '</span>'; }).join(' ') + '</div>';
}
// จำนวนพาเลทของคลังที่เลือก (1 ช่องที่มีของ = 1 พาเลท) + แยกโซน · ไม่เลือก = ทุกคลังรวมกัน
function kdWhBarPalHtml(w) {
  var n = 0, zones = {};
  Object.keys(w.locs).forEach(function (loc) {
    if (w.wh && !w.locs[loc][w.wh]) return;
    n++; var z = locZone(loc); zones[z] = (zones[z] || 0) + 1;
  });
  var np = w.wh ? (KD.pub || []).filter(function (r) { return r[7] === w.wh; }).length : (KD.pub || []).length;
  return '<div class="kd-whpal">📦 <b>' + n.toLocaleString('en-US') + '</b> พาเลท <span class="small muted">(1 ช่องที่มีของ = 1 พาเลท' + (w.wh ? '' : ' · ทุกคลัง') + ')</span>' +
    '<div class="small muted">' + Object.keys(zones).sort().map(function (z) { return esc(z) + ' ' + zones[z]; }).join(' · ') + (np ? ' · Public area ' + np + ' รายการ (ไม่นับเป็นพาเลท)' : '') + '</div></div>';
}
document.addEventListener('click', function (e) { var t = e.target; if (t && t.id === 'kdMvRow') kdMoveRows(); if (t && t.id === 'whMisBtn') whMisModal(); });
// แอดมินรวมแถว: ย้ายรายการนับของแถวหนึ่งไปอีกแถวตามเลขช่องเดิม (เช่น CH-01-02A → CH-02-02A) · ช่องที่ชนกันจะข้าม
function kdMoveRows() {
  if (!S.user) { openUserModal(); return; }
  openModal('<h3>🛠 รวมแถว (แอดมิน)</h3>' +
    '<p class="small">ย้ายรายการนับ <b>รอบปัจจุบัน</b> จากแถวเดิมไปแถวใหม่ <b>เลขช่องเดิม</b> (เช่น CH-01-02A → CH-02-02A) · ช่องปลายทางที่มีการนับอยู่แล้วจะ<b>ข้าม</b> ไม่ผสมยอดให้</p>' +
    '<div class="grid2"><div><label>จากแถว</label><input id="mvFrom" class="field" value="CH-01-" autocapitalize="characters" autocomplete="off"></div>' +
    '<div><label>ไปแถว</label><input id="mvTo" class="field" value="CH-02-" autocapitalize="characters" autocomplete="off"></div></div>' +
    '<label class="radio"><input type="checkbox" id="mvMerge" checked> รวมช่องที่ชนกันด้วย (พาร์ทเดียวกันที่มีอยู่แล้วที่ปลายทาง → แปลงเป็นนับครั้งถัดไป: นับ 2, 3, …)</label>' +
    '<div id="mvPrev" class="small muted"></div>' +
    '<label>🔒 รหัสแอดมิน</label><input id="mvPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="mvOk">ดูตัวอย่าง</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  var stage = 0;
  ['mvFrom', 'mvTo', 'mvMerge'].forEach(function (id) { $(id).oninput = function () { stage = 0; $('mvOk').textContent = 'ดูตัวอย่าง'; $('mvPrev').textContent = ''; }; });
  $('mvOk').onclick = function () {
    var pin = $('mvPin').value.trim(); if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('mvPin').focus(); return; }
    var b = this, apply = stage === 1; b.disabled = true;
    api('adminMoveLocPrefix', { from: $('mvFrom').value.trim(), to: $('mvTo').value.trim(), apply: apply, merge: $('mvMerge').checked }, S.user, pin).then(function (res) {
      b.disabled = false;
      var mv = res.moves || [], col = res.collisions || [], mg = res.merged || [];
      if (apply) {
        closeModal(); if (res.countState) setKdCount(res.countState);
        loadCountScans(true); kdRefreshViews(); try { renderStockTags(); renderKdLoc(); } catch (e2) { /* ไม่อยู่หน้านี้ */ }
        toast('ย้ายแล้ว ' + mv.length + ' ช่อง' + (mg.length ? ' · รวม ' + mg.length + ' ช่อง' : '') + (col.length ? ' · ข้าม ' + col.length + ' ช่อง (ชน)' : ''), 4500); return;
      }
      if (!mv.length && !col.length && !mg.length) { $('mvPrev').innerHTML = '⚠ ไม่พบรายการนับในแถว ' + esc(res.from) + ' ของรอบนี้'; return; }
      $('mvPrev').innerHTML = '<b>จะย้าย ' + mv.length + ' ช่อง</b>:<br>' + mv.slice(0, 30).map(function (x) { return esc(x.from) + ' → ' + esc(x.to) + ' (' + x.n + ' รายการ)'; }).join('<br>') + (mv.length > 30 ? '<br>… อีก ' + (mv.length - 30) + ' ช่อง' : '') +
        (mg.length ? '<br><b>รวม ' + mg.length + ' ช่องที่ชน</b>:<br>' + mg.map(function (x) { return esc(x.from) + ' → ' + esc(x.to) + ' · ย้ายรวม ' + x.moved + (x.renum ? ' · แปลงเป็นนับครั้งถัดไป ' + x.renum + ' (' + (x.parts || []).slice(0, 4).map(function (q) { return esc(q.part) + ' ครั้งที่ ' + q.from + '→' + q.to; }).join(', ') + ((x.parts || []).length > 4 ? ' …' : '') + ')' : ''); }).join('<br>') : '') +
        (col.length ? '<br><b style="color:#c62f2f">ข้าม ' + col.length + ' ช่อง (ปลายทางมีข้อมูลแล้ว):</b><br>' + col.map(function (x) { return esc(x.from) + ' → ' + esc(x.to) + ' (' + x.n + ' รายการ)'; }).join('<br>') : '');
      var tot = mv.length + mg.length;
      if (tot) { stage = 1; b.textContent = '✔ ยืนยันย้าย/รวม ' + tot + ' ช่อง'; }
    }, function (err) { b.disabled = false; beep(false); toast(err.message, 3500); $('mvPin').value = ''; });
  };
}
document.addEventListener('change', function (e) {
  var t = e.target; if (!t || t.id !== 'kdWhSel') return;
  KDW.wh = t.value || ''; store('pda_kd_wh', KDW.wh);
  kdBinAge.key = null; kdRefreshViews();
});
function kdCellHtml(code, x, nl) {
  var b = x.bins[code], cls = 'cell ' + (b ? 'kd-' + b.st : 'empty');
  var ag = kdColor() === 'age' && b ? kdBinAge().bins[code] : null;
  if (kdColor() === 'age') cls = 'cell ' + (ag ? 'kd-age kd-age' + kdAgeBand(ag.days) : b ? 'kd-age-none' : 'empty');
  var stk = S.view === 'stock' && kdColor() !== 'age';
  // หน้านับสต๊อก (แบบเดียวกับ H9): ยังไม่กดนับเสร็จ = เทา/ฟ้า · กดนับเสร็จแล้ว = สีผลลัพธ์ + ✔
  // กฎรอบนับ (เหมือน H9): ตัวเลขในช่อง = นับไปแล้วกี่ครั้ง · ตรง Kingdee = เขียว (จบ) · ยังไม่ตรง = ฟ้า(1) ส้ม(2) แดง(3) ม่วง(4+) → ต้องนับครั้งถัดไป
  var rd = b && b.marked ? 1 + (b.marked2 ? b.marked2.length : 0) : 0;
  if (stk && b) {
    if (!rd) cls = 'cell ' + (b.na ? 'kd-prog' : b.nk ? 'kd-stk-todo' : 'empty kd-stk-none'); // Kingdee ไม่มีของ + ยังไม่ได้สแกน = สีขาว
    else cls = 'cell kd-rd ' + (b.st === 'match' ? 'kd-rd-ok' : 'kd-rd' + Math.min(rd, 4));
  }
  if (S.view === 'stock' && locNoCount(code)) cls += b && b.outPlan ? ' kd-outplan' : ' kd-nocnt'; // นับนอกผัง → สีผลนับปกติ + กรอบประ
  var cw = whOf(code);
  if (KDW.wh && cw === KDW.wh) cls += ' wh-own';   // ช่องที่กำหนดเป็นคลังที่เลือก
  else if (KDW.wh && (cw ? cw !== KDW.wh : b && !((kdWhIndex().locs[code] || {})[KDW.wh]))) cls += ' wh-dim';
  var wm = cw && whMis()[code]; if (wm) cls += ' wh-bad';
  if (x.moved && x.moved[code]) cls += ' kd-moved';
  if (KDF.hits && KDF.hits[code]) cls += KDF.hits[code] === 'lot' ? ' kdf-hit' : ' kdf-hit2';
  if (KDF.pkgState === 'found' && !kdOnly() && KDF.pkgRecs.some(function (x) { return x.location === code; })) cls += ' kdf-pkg-cell';
  if (code === S.location) cls += ' cur';
  var spS = stk && spotMap()[code] ? spotState(code) : null;
  if (spS) cls += ' kd-spot kd-spot-' + spS.st;
  var txt = !b ? '' : b.st === 'todo' || b.st === 'has' ? (b.nk > 1 ? b.nk : '') : b.st === 'diff' ? b.nd : b.st === 'extra' ? (b.na > 1 ? b.na : '') : '';
  if (stk && b) txt = rd ? rd : b.na ? '…' : '';
  if (kdColor() === 'age') txt = ag ? ag.days : '';
  else if (spS && spS.st === 'wait') txt = '🎯';
  return '<td><button class="' + cls + '" data-cell="' + code + '" title="' + code + (ag ? ' · อยู่ช่องนี้ ' + kdAgeText(ag) : '') + (b ? ' · ' + kdLabel(b) + ' · Kingdee ' + b.nk + ' รายการ' + ((stk && stkBlind()) || b.st === 'has' ? '' : ' · นับได้ ' + b.na + ' รายการ') : '') + (cw ? ' · คลัง ' + esc(cw) : '') + (wm ? ' · ⚠ มีของคลัง ' + esc(Object.keys(wm.got).join(', ')) : '') + esc(noteTitle(nl)) + '">' + noteCap(nl) + txt + whCellBar(code) + '</button></td>';
}
// รายการช่องที่ต้องดู (กรองตามสถานะ)
function renderKdList(x) {
  renderKdXfer(); renderKdCap();
  var el = $('kdList'); if (!el) return;
  if (kdColor() === 'age') {
    var ah = kdAgeListHtml();
    if (el._html !== ah) {
      el._html = ah; el.innerHTML = ah;
      Array.prototype.forEach.call(el.querySelectorAll('[data-kdc]'), function (b) {
        b.onclick = function () { var loc = b.getAttribute('data-kdc'); mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 350); };
      });
      if ($('kdMore')) $('kdMore').onclick = function () { KD.more = (KD.more || 0) + 30; renderKdList(kdCompute()); };
      if ($('kdLess')) $('kdLess').onclick = function () { KD.more = 0; renderKdList(kdCompute()); };
      if ($('kdaXlsx')) $('kdaXlsx').onclick = exportKdAges;
    }
    return;
  }
  if (kdOnly()) { el._html = ''; el.innerHTML = ''; return; } // รายการ ตรง/ไม่ตรง ต้องใช้ข้อมูลผังแอป
  var STV = S.view === 'stock', f = STV ? KD.sfilter : KD.filter;
  if (!STV && f === 'recount') f = 'diff';
  var list = Object.keys(x.bins).filter(function (loc) {
    var b = x.bins[loc], st = b.st;
    if (f === 'recount') return b.stage === f;
    return f === 'diff' ? (st === 'diff' || st === 'missing' || st === 'extra') && !b.stage : st === f;
  }).sort();
  var chips = STV ? [['diff', 'ต้องตรวจ (' + x.sum.check + ')'], ['recount', '🔁 ต้องนับซ้ำ (' + x.sum.recount + ')'],
    ['todo', '⚪ ยังไม่นับ (' + x.sum.todo + ')'], ['match', '🟢 ตรง (' + x.sum.match + ')']]
    : [['diff', 'ไม่ตรง (' + x.sum.check + ')'], ['todo', '⚪ แอปยังไม่มี (' + x.sum.todo + ')'], ['match', '🟢 ตรง (' + x.sum.match + ')']];
  var hint = !STV ? '' : f === 'recount' ? '<div class="small muted stk-help">ช่องที่นับรอบแรกแล้วไม่ตรง Kingdee — ให้<b>อีกคน</b>ไปนับซ้ำ แก้ในแอปให้ตรงของจริง แล้วกด "✔ นับซ้ำเสร็จ" · ถ้ายังไม่ตรงต้องนับซ้ำอีกจนกว่าจะตรง</div>'
    : f === 'diff' && list.length ? '<div class="small muted stk-help">ไม่ตรง แต่ยังไม่กด "นับรอบแรกเสร็จ" — นับให้ครบแล้วกดนับเสร็จ ช่องจะไปอยู่ใน 🔁 ต้องนับซ้ำ</div>' : '';
  var lim = (mapWide() ? 30 : 5) + (KD.more || 0); // มือถือ: แสดงน้อยก่อน ไม่ทำกล่องเลื่อนซ้อนในหน้า · กดดูเพิ่มทีละ 30
  var shown = list.slice(0, lim);
  var html = '<div class="find-box"><div class="kd-chips">' + chips.map(function (c) {
      return '<button type="button" class="find-zone' + (f === c[0] ? ' on' : '') + '" data-kdf="' + c[0] + '">' + c[1] + '</button>';
    }).join('') + (STV ? '' : '<button type="button" class="btn small" id="kdExport2">⬇ Excel ผลต่าง</button>') + '</div>' + hint +
    (list.length ? '<div class="find-list">' + shown.map(function (loc) {
      var b = x.bins[loc], first = b.keys[0];
      return '<button type="button" class="find-item" data-kdc="' + loc + '"><span class="kd-ico">' + kdIco(b) + '</span>' +
        '<span class="find-main"><span class="find-top"><span class="loc-pill">' + loc + '</span> ' + kdLabel(b) + (b.stage === 'recount' ? ' · ' + KD_ST[b.st][1] : '') + (b.marked ? ' ✔' : '') + '</span>' +
        '<span class="find-sub muted">Kingdee ' + b.nk + ' รายการ · นับได้ ' + b.na + ' รายการ' + (b.nd && b.st === 'diff' ? ' · ต่าง ' + b.nd : '') +
          (b.marked ? ' · รอบแรก ' + esc(b.marked[1]) : '') + (b.marked2 ? ' · นับซ้ำล่าสุด ' + esc(kdLastBy(b)[1]) : '') + '</span>' +
        (first ? '<span class="find-sub">' + esc(first.part) + (first.lot ? ' · ' + esc(first.lot) : '') + (b.keys.length > 1 ? ' +' + (b.keys.length - 1) : '') + (kdSpecOf(first.part) ? ' · ' + kdSpecHtml(first.part) : '') + '</span>' : '') +
        '</span></button>';
    }).join('') + '</div>' + (list.length > lim ? '<button type="button" class="btn small" id="kdMore">ดูเพิ่ม (อีก ' + (list.length - lim) + ' ช่อง)</button>' : '') +
      (KD.more ? ' <button type="button" class="btn small" id="kdLess">ย่อ</button>' : '')
    : '<div class="muted small center pad">ไม่มีรายการ</div>') + '</div>';
  if (el._html === html) return; // ไม่มีอะไรเปลี่ยน → ไม่วาดใหม่ (กันเด้ง/สะดุดตอนอัปเดตอัตโนมัติ)
  el._html = html; el.innerHTML = html;
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdf]'), function (b) { b.onclick = function () { if (STV) { KD.sfilter = b.getAttribute('data-kdf'); store('pda_kd_sfilter', KD.sfilter); } else { KD.filter = b.getAttribute('data-kdf'); store('pda_kd_filter', KD.filter); } KD.more = 0; renderKdList(kdCompute()); }; });
  if ($('kdExport2')) $('kdExport2').onclick = exportKdDiff;
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdc]'), function (b) {
    b.onclick = function () { var loc = b.getAttribute('data-kdc'); mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 350); };
  });
  if ($('kdMore')) $('kdMore').onclick = function () { KD.more = (KD.more || 0) + 30; renderKdList(kdCompute()); };
  if ($('kdLess')) $('kdLess').onclick = function () { KD.more = 0; renderKdList(kdCompute()); };
}
// วันเวลาแบบสั้น 'yyyy-MM-dd HH:mm' → '17 พ.ย. 09:29'
function kdWhen(at) { return String(fmtWhen(String(at || '').slice(0, 16))).replace(/ \d{2} · /, ' '); }
// ความเคลื่อนไหว Kingdee ล่าสุดของ รหัส(+Lot) ที่ช่องนี้
function kdLastMove(loc, part, lot) {
  for (var i = 0; i < KDM.moves.length; i++) {
    var m = KDM.moves[i];
    if ((m[4] === loc || m[5] === loc) && m[2] === part && (KD.mode !== 'lot' || m[3] === lot)) return m;
  }
  return null;
}
// Spec ของรหัส (Kingdee ก่อน → BOM)
function kdSpecOf(part) {
  if (!kdSpecOf.map || kdSpecOf.n !== KD.rows.length) {
    kdSpecOf.map = {}; kdSpecOf.n = KD.rows.length;
    KD.rows.forEach(function (r) { if (r[6] && !kdSpecOf.map[r[1]]) kdSpecOf.map[r[1]] = r[6]; });
  }
  return kdSpecOf.map[part] || (bomInfo(part) || {}).spec || '';
}
function kdSpecHtml(part) { var sp = kdSpecOf(part); return sp ? '<span class="kd-spec">' + esc(sp) + '</span>' : ''; }
// ===== อายุในช่อง: ของวางอยู่ในช่องนี้มานานแค่ไหน =====
// แหล่งข้อมูล: (1) Kingdee — ไล่ย้อนรายการเข้า/ย้ายเข้าช่อง (ของเก่าออกก่อน) จากเซิร์ฟเวอร์ getBinAges
//              (2) เวลาสแกนกล่องที่ยังอยู่ในช่องครั้งแรกในแอป  (3) วันที่ใน Lot = อายุสูงสุดที่เป็นไปได้
// ถ้าของอยู่มาก่อนเริ่มเก็บประวัติ Kingdee → แสดงเป็น "≥ X วัน" (อย่างน้อย)
var KDA = { ages: storeJson('pda_kda') || {}, start: store('pda_kda_start') || '', loadedAt: 0, loading: false, err: '' };
KD.sfilter = ['diff', 'recount', 'todo', 'match'].indexOf(store('pda_kd_sfilter')) >= 0 ? store('pda_kd_sfilter') : 'recount';
KD.color = store('pda_kd_color') === 'age' ? 'age' : 'cmp';
var KDA_BANDS = [[7, '≤ 7 วัน'], [30, '8–30 วัน'], [90, '1–3 เดือน'], [1e9, '> 3 เดือน']];
function loadKdAges(force) {
  if (KDA.loading || (!force && Date.now() - KDA.loadedAt < 10 * 60000)) return;
  KDA.loading = true;
  api('getBinAges').then(function (d) {
    KDA.loading = false; KDA.loadedAt = Date.now(); KDA.err = '';
    KDA.ages = d.ages || {}; KDA.start = d.start || '';
    storeJson('pda_kda', KDA.ages); store('pda_kda_start', KDA.start);
    kdBinAge.key = null; kdRefreshViews(); if (S.view === 'kd') renderKdList(kdCompute());
  }, function (err) { KDA.loading = false; KDA.err = err.message; });
}
function kdTs(at) { var t = Date.parse(String(at || '').slice(0, 19).replace(' ', 'T')); return isNaN(t) ? 0 : t; }
function kdLotDate(lot) {
  var m = /^(20\d\d)(\d\d)(\d\d)/.exec(String(lot || '')); if (!m) return 0;
  var t = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T00:00:00'); return isNaN(t) ? 0 : t;
}
function kdDays(t) { return Math.max(0, Math.floor((Date.now() - t) / 86400000)); }
// อายุของ 1 แถว (รหัส/Lot) ในช่อง → { t: เวลาเริ่ม, days, min: true = อย่างน้อย, lotDays }
function kdAgeOf(loc, y) {
  var lots = y.lot ? [y.lot] : Object.keys(((y.k || y.a) || {}).lots || {});
  var kdT = 0, before = false, lotT = 0;
  if (y.k) lots.forEach(function (l) {
    var v = KDA.ages[loc + '|' + y.part + '|' + l];
    if (v === '') before = true; else if (v) { var t = kdTs(v); if (t && (!kdT || t < kdT)) kdT = t; }
  });
  lots.forEach(function (l) { var t = kdLotDate(l); if (t && (!lotT || t < lotT)) lotT = t; });
  var appT = y.a && y.a.at0 ? kdTs(y.a.at0) : 0, t = 0, min = false;
  if (before) { t = lotT || kdTs(KDA.start) || 0; min = !lotT; } // เข้าช่องก่อนเริ่มติดตาม → ใช้วันที่จริงของ Lot (ไม่ใช่วันเริ่มติดตามที่ทำให้ทุกช่องขึ้น ~20 วัน)
  else if (kdT) t = kdT;
  if (appT && (!t || appT < t)) t = appT;
  if (!t) return null;
  if (lotT && lotT > t) t = lotT; // เข้าช่องก่อนผลิต Lot ไม่ได้
  return { t: t, days: kdDays(t), min: min, lotDays: lotT ? kdDays(lotT) : null };
}
function kdAgeText(g) { return g ? (g.min ? '≥ ' : '') + g.days + ' วัน' : '—'; }
function kdTsText(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function kdAgeBand(days) { for (var i = 0; i < KDA_BANDS.length; i++) if (days <= KDA_BANDS[i][0]) return i; return KDA_BANDS.length - 1; }
function kdAgeHtml(g) {
  if (!g) return '';
  return '<span class="kd-age kda-chip kd-age' + kdAgeBand(g.days) + '">🕒 อยู่ช่องนี้ ' + kdAgeText(g) + '</span>' +
    '<span class="small muted"> ' + (g.min ? 'ก่อน ' : 'ตั้งแต่ ') + esc(kdWhen(kdTsText(g.t))) +
    (g.lotDays != null ? ' · Lot ' + g.lotDays + ' วัน' : '') + '</span>';
}
// ทุกช่อง: แถวที่อยู่นานสุด (ของที่ Kingdee มี หรือแอปนับได้)
function kdBinAge() {
  var x = kdCompute(), key = kdCompute.key + '|' + KDA.loadedAt + '|' + KDA.start + '|' + Object.keys(KDA.ages).length + '|' + workDay() + '|' + (KDW.wh || '');
  if (kdBinAge.key === key && kdBinAge.v) return kdBinAge.v;
  var out = {}, rows = [];
  Object.keys(x.bins).forEach(function (loc) {
    var b = x.bins[loc], best = null;
    b.keys.forEach(function (y) {
      if (KDW.wh && !(y.k && y.k.wh === KDW.wh)) return; // เลือกคลัง: นับเฉพาะของจากคลังนั้น (อายุเฉลี่ย/สี/รายการ)
      var g = kdAgeOf(loc, y); if (!g) return;
      rows.push({ loc: loc, y: y, g: g });
      if (!best || g.days > best.days) best = g;
    });
    if (best) out[loc] = best;
  });
  rows.sort(function (a, b) { return b.g.days - a.g.days || (a.loc < b.loc ? -1 : 1); });
  kdBinAge.key = key;
  return (kdBinAge.v = { bins: out, rows: rows });
}
function kdAgeListHtml() {
  var A = kdBinAge(), rows = A.rows, n = rows.length;
  if (!n) return '<div class="find-box"><div class="muted small center pad">' + (KDA.loading ? '⏳ กำลังโหลดอายุในช่อง…' : 'ยังไม่มีข้อมูลอายุในช่อง') + '</div></div>';
  var sum = 0, nMin = 0, band = [0, 0, 0, 0];
  rows.forEach(function (r) { sum += r.g.days; if (r.g.min) nMin++; band[kdAgeBand(r.g.days)]++; });
  var lim = (mapWide() ? 30 : 8) + (KD.more || 0);
  return '<div class="find-box"><div class="kda-sum">อายุในช่องเฉลี่ย <b>' + (nMin ? '≥ ' : '') + (Math.round(sum / n * 10) / 10) + ' วัน</b> · ' + n.toLocaleString() + ' รายการ<br>' +
      KDA_BANDS.map(function (b, i) { return '<span class="kda-chip kd-age' + i + '">' + b[1] + ': ' + band[i] + '</span>'; }).join(' ') + '</div>' +
    '<div class="small muted">' + (KDA.start ? 'ประวัติ Kingdee เริ่มเก็บ ' + esc(kdWhen(KDA.start)) + ' — ของที่อยู่ก่อนนั้นแสดงเป็น "≥" (อย่างน้อย) · ' : '') + 'อายุ Lot = อายุมากสุดที่เป็นไปได้ ' +
      '<button type="button" class="btn small" id="kdaXlsx">⬇ Excel</button></div>' +
    '<div class="sec-title small"><span>อยู่นานสุด</span></div><div class="find-list">' + rows.slice(0, lim).map(function (r) {
      var nm = (r.y.k && r.y.k.name) || (bomInfo(r.y.part) || {}).name || '';
      return '<button type="button" class="find-item" data-kdc="' + r.loc + '"><span class="kda-days kd-age' + kdAgeBand(r.g.days) + '">' + (r.g.min ? '≥' : '') + r.g.days + '<small>วัน</small></span>' +
        '<span class="find-main"><span class="find-top"><span class="loc-pill">' + r.loc + '</span> <b>' + esc(r.y.part) + '</b>' + (r.y.lot ? ' · ' + esc(r.y.lot) : '') + '</span>' +
        '<span class="find-sub muted">' + esc(nm) + (kdSpecOf(r.y.part) ? ' · ' + kdSpecHtml(r.y.part) : '') + '</span>' +
        '<span class="find-sub small muted">' + (r.g.min ? 'ก่อน ' : 'ตั้งแต่ ') + esc(kdWhen(kdTsText(r.g.t))) + (r.g.lotDays != null ? ' · Lot ' + r.g.lotDays + ' วัน' : '') +
          (r.y.k ? ' · Kingdee ' + kdFmt(r.y.k.q) + ' ' + esc(r.y.k.unit) : ' · แอปนับได้ ' + (r.y.a.noQty ? '?' : kdFmt(r.y.a.q))) + '</span></span></button>';
    }).join('') + '</div>' + (n > lim ? '<button type="button" class="btn small" id="kdMore">ดูเพิ่ม (อีก ' + (n - lim) + ')</button>' : '') +
    (KD.more ? ' <button type="button" class="btn small" id="kdLess">ย่อ</button>' : '') + '</div>';
}
// ======================= รอโอนเข้า Kingdee (ดูอย่างเดียว — ยังไม่ส่งอะไรเข้า Kingdee) =======================
// กติกา: จับคู่ รหัส + Lot · จำนวน = ผลรวมกล่องที่สแกนในช่อง ลบยอดที่ Kingdee มีอยู่แล้วในช่องนั้น
// ต้นทาง: Public area ก่อน → ช่องที่แอปไม่เคยสแกนเจอ Lot นี้ → (สุดท้าย) ช่องที่สแกนเจอน้อยกว่า Kingdee · คลังปลายทาง = คลังต้นทาง
var KDX = { open: false, t: '', zone: '', q: '', per: 'all', n: 40 };
function kdxTol(q) { return Math.max(0.001, Math.abs(q || 0) * 0.0005); }
function kdXferCompute() {
  var items = mapAllItems().filter(function (it) { return !isTestUser(it.by) && it.part; });
  var key = [KD.rows.length, KD.pub.length, KD.snapshotAt, MAP.itemsSig, items.length, MAP.loadedAt].join('|');
  if (kdXferCompute.key === key && kdXferCompute.v) return kdXferCompute.v;
  var A = {}, K = {};
  items.forEach(function (it) {
    var g = A[it.part + '|' + it.lot] || (A[it.part + '|' + it.lot] = {});
    var x = g[it.loc] || (g[it.loc] = { q: 0, n: 0, noQty: 0, unit: it.unit || '', pending: 0 });
    var q = kdNum(it.qty); if (q == null) x.noQty++; else x.q += q;
    x.n++; if (it.pending) x.pending++;
    if (it.at && (!x.at || it.at > x.at)) { x.at = it.at; x.by = it.by; }
  });
  KD.rows.concat(KD.pub).forEach(function (r) {
    var g = K[r[1] + '|' + r[2]] || (K[r[1] + '|' + r[2]] = {}), id = r[0] + '|' + r[7];
    var e = g[id] || (g[id] = { loc: r[0], wh: r[7], q: 0, unit: r[4], name: r[5], spec: r[6] });
    e.q += r[3];
  });
  var lines = [], chk = [];
  Object.keys(A).forEach(function (k) {
    var a = A[k], g = K[k] || {}, kl = Object.keys(g).map(function (id) { return g[id]; });
    var part = k.split('|')[0], lot = k.slice(part.length + 1), info = kl[0] || bomInfo(part) || {};
    var base = { part: part, lot: lot, name: info.name || '', spec: info.spec || '', unit: info.unit || (a[Object.keys(a)[0]] || {}).unit || '' };
    var kAt = {}; kl.forEach(function (e) { kAt[e.loc] = (kAt[e.loc] || 0) + e.q; });
    var needs = [];
    Object.keys(a).sort().forEach(function (loc) {
      var x = a[loc], at = { to: loc, at: x.at, by: x.by, boxes: x.n, pending: x.pending };
      if (x.noQty) { chk.push(Object.assign({ why: 'noqty', qty: x.q }, base, at)); return; }
      if (kl.length && info.unit && x.unit && !unitSame(x.unit, info.unit)) {
        chk.push(Object.assign({ why: 'unit', qty: x.q, aunit: x.unit }, base, at)); return;
      }
      var need = x.q - (kAt[loc] || 0);
      if (need > kdxTol(x.q)) needs.push(Object.assign({ need: need, scanned: x.q }, at));
    });
    if (!needs.length) return;
    if (!kl.length) { needs.forEach(function (n) { chk.push(Object.assign({ why: 'nolot', qty: n.need }, base, n)); }); return; }
    var pub = kl.filter(function (e) { return e.loc === 'Public area'; });
    var free = kl.filter(function (e) { return e.loc !== 'Public area' && !a[e.loc]; }).sort(function (p, q) { return q.q - p.q; });
    var part2 = kl.filter(function (e) { return e.loc !== 'Public area' && a[e.loc] && e.q - a[e.loc].q > kdxTol(e.q); });
    var src = pub.map(function (e) { return { e: e, left: e.q, type: 'pub' }; })
      .concat(free.map(function (e) { return { e: e, left: e.q, type: 'bin' }; }))
      .concat(part2.map(function (e) { return { e: e, left: e.q - a[e.loc].q, type: 'bin', partial: true }; }));
    needs.forEach(function (n) {
      var need = n.need;
      src.forEach(function (s) {
        if (need <= kdxTol(n.need) || s.left <= kdxTol(s.e.q)) return;
        var take = Math.min(need, s.left);
        lines.push(Object.assign({}, base, n, {
          from: s.e.loc, wh: s.e.wh, qty: take, type: s.type, partial: !!s.partial, unit: s.e.unit || base.unit,
          defect: /defect|scrap/i.test(s.e.wh)
        }));
        s.left -= take; need -= take;
      });
      if (need > kdxTol(n.need)) chk.push(Object.assign({ why: 'short', qty: need }, base, n));
    });
  });
  lines.forEach(function (l) { l.hold = l.defect; });
  kdXferCompute.key = key;
  return (kdXferCompute.v = { lines: lines, chk: chk });
}
function kdxDayOk(at) {
  if (KDX.per === 'all') return true;
  var d = workShiftDate(at); if (!d) return false;
  return KDX.per === 'today' ? d === workDay() : d >= workDay(Date.now() - 6 * 86400000);
}
function kdxRows(v) {
  var q = KDX.q.trim().toUpperCase().split(/\s+/).filter(String);
  var all = v.lines.map(function (l) { return Object.assign({ kind: l.hold || l.partial ? 'chk' : l.type }, l); })
    .concat(v.chk.map(function (c) { return Object.assign({ kind: 'chk', review: true }, c); }));
  return all.filter(function (r) {
    if (KDX.zone && locZone(r.to) !== KDX.zone) return false;
    if (!kdxDayOk(r.at)) return false;
    if (!q.length) return true;
    var hay = (r.part + ' ' + r.lot + ' ' + r.name + ' ' + r.spec + ' ' + r.to + ' ' + (r.from || '')).toUpperCase();
    return q.every(function (w) { return hay.indexOf(w) >= 0; });
  });
}
var KDX_WHY = {
  nolot: '⚠ Kingdee ไม่มี Lot นี้เลย — ไม่ทำใบโอน ต้องตรวจ (รับเข้าไม่ครบ / ป้ายผิด / Lot พิมพ์ผิด)',
  short: '⚠ สแกนเจอมากกว่าที่ Kingdee มีให้โอน — ส่วนที่ขาด',
  unit: '⚠ หน่วยไม่ตรงกับ Kingdee',
  noqty: '⚠ มีกล่องที่ไม่มีจำนวน — ใส่จำนวนก่อน'
};
function kdxRowHtml(r) {
  var u = esc(r.unit || ''), whS = esc(kdPubWhShort(r.wh));
  var route = r.review ? '<span class="kdx-why">' + KDX_WHY[r.why] + (r.why === 'unit' ? ' (สแกน ' + esc(r.aunit) + ' / Kingdee ' + u + ')' : '') + '</span> → <span class="loc-pill">' + esc(r.to) + '</span>'
    : (r.type === 'pub' ? '📥 Public area' : '🔁 <span class="loc-pill">' + esc(r.from) + '</span>') + ' → <span class="loc-pill">' + esc(r.to) + '</span> <span class="small muted">' + whS + '</span>';
  var flags = [];
  if (r.defect) flags.push('⚠ คลัง Defective / Scrap — ให้คนตรวจก่อน');
  if (r.partial) flags.push('⚠ ตัดจากช่องที่สแกนเจอ Lot นี้น้อยกว่า Kingdee — อาจยังนับไม่ครบ');
  if (r.pending) flags.push('⏳ ยังไม่ส่งขึ้นเซิร์ฟเวอร์');
  return '<div class="kdp-row kdx-row' + (r.kind === 'chk' ? ' kdx-chk' : '') + '"><span class="kdp-main"><b>' + esc(r.part) + '</b> ' + esc(r.name) +
      (r.spec ? ' <span class="kd-spec">' + esc(r.spec) + '</span>' : '') + '<span class="small muted"> · Lot ' + esc(r.lot || '-') + '</span>' +
      '<div class="kdx-route">' + route + '</div>' +
      '<div class="small muted">สแกน ' + r.boxes + ' กล่อง' + (r.scanned != null ? ' รวม ' + kdFmt(r.scanned) : '') + (r.by ? ' · ' + esc(r.by) : '') + (r.at ? ' · ' + esc(kdWhen(r.at)) : '') + '</div>' +
      (flags.length ? '<div class="small kdx-flag">' + flags.join('<br>') + '</div>' : '') + '</span>' +
    '<span class="kdp-q"><b>' + kdFmt(r.qty) + '</b> <span class="small muted">' + (r.why === 'unit' ? esc(r.aunit) : u) + '</span></span></div>';
}
function renderKdXfer() {
  var el = $('kdXfer'); if (!el) return;
  if (!KD.rows.length || kdOnly()) { el.innerHTML = ''; return; }
  if (document.activeElement && document.activeElement.id === 'kdxQ') return; // กำลังพิมพ์กรอง — อย่าวาดทับ
  var v = kdXferCompute(), nPub = 0, nBin = 0, nChk = v.chk.length;
  v.lines.forEach(function (l) { if (l.hold || l.partial) nChk++; else if (l.type === 'pub') nPub++; else nBin++; });
  var head = '<summary>📝 <b>รอโอนเข้า Kingdee</b> — 📥 ' + nPub + ' · 🔁 ' + nBin + ' · ⚠ ' + nChk + ' <span class="small muted">(ดูอย่างเดียว ยังไม่ส่งเข้า Kingdee)</span></summary>';
  if (!KDX.open) { el.innerHTML = '<details class="kdp kdx" id="kdxD">' + head + '</details>'; bindKdXfer(); return; }
  var rows = kdxRows(v), cnt = { '': rows.length, pub: 0, bin: 0, chk: 0 }, zones = {};
  rows.forEach(function (r) { cnt[r.kind]++; });
  v.lines.concat(v.chk).forEach(function (r) { var z = locZone(r.to); zones[z] = (zones[z] || 0) + 1; });
  var shown = rows.filter(function (r) { return !KDX.t || r.kind === KDX.t; });
  function chip(attr, val, cur, label) { return '<button type="button" class="kda-chip' + (cur === val ? ' on' : '') + '" data-' + attr + '="' + esc(val) + '">' + label + '</button>'; }
  el.innerHTML = '<details class="kdp kdx" id="kdxD" open>' + head +
    '<div class="small muted">แอปเทียบของที่สแกนอยู่ในช่องตอนนี้กับยอด Kingdee (รหัส + Lot) · จำนวน = ผลรวมกล่องที่สแกน ลบยอดที่ Kingdee มีในช่องนั้นอยู่แล้ว · ตัดจาก Public area ก่อน · ยังไม่มีปุ่มส่ง</div>' +
    '<div class="kdp-chips">' + chip('kdxt', '', KDX.t, 'ทั้งหมด ' + cnt['']) + chip('kdxt', 'pub', KDX.t, '📥 จาก Public area ' + cnt.pub) +
      chip('kdxt', 'bin', KDX.t, '🔁 จากช่องอื่น ' + cnt.bin) + chip('kdxt', 'chk', KDX.t, '⚠ ต้องตรวจ ' + cnt.chk) + '</div>' +
    '<div class="kdp-chips">' + chip('kdxz', '', KDX.zone, 'ทุกโซน') + Object.keys(zones).sort().map(function (z) { return chip('kdxz', z, KDX.zone, esc(z) + ' ' + zones[z]); }).join('') +
      '<span class="kdx-sep"></span>' + chip('kdxp', 'all', KDX.per, 'ทุกวัน') + chip('kdxp', 'today', KDX.per, 'สแกนวันนี้') + chip('kdxp', '7d', KDX.per, '7 วัน') + '</div>' +
    '<div class="kdp-bar"><input id="kdxQ" class="field" placeholder="กรอง รหัส · Lot · ชื่อ · ช่อง" value="' + esc(KDX.q) + '" autocomplete="off">' +
      '<button type="button" class="btn small" id="kdxXlsx" title="Excel สำหรับตรวจ (ไม่ใช่ไฟล์นำเข้า Kingdee)">⬇ Excel ตรวจ</button></div>' +
    '<div class="kdp-list">' + (shown.length ? shown.slice(0, KDX.n).map(kdxRowHtml).join('') : '<div class="small muted">ไม่มีรายการ</div>') + '</div>' +
    (shown.length > KDX.n ? '<button type="button" class="btn small" id="kdxMore">ดูเพิ่ม (เหลือ ' + (shown.length - KDX.n) + ')</button>' : '') +
  '</details>';
  bindKdXfer();
}
function bindKdXfer() {
  var d = $('kdxD'); if (!d) return;
  d.addEventListener('toggle', function () { if (KDX.open !== d.open) { KDX.open = d.open; renderKdXfer(); } });
  [['kdxt', 't'], ['kdxz', 'zone'], ['kdxp', 'per']].forEach(function (p) {
    Array.prototype.forEach.call(d.querySelectorAll('[data-' + p[0] + ']'), function (b) {
      b.onclick = function () { KDX[p[1]] = b.getAttribute('data-' + p[0]); KDX.n = 40; renderKdXfer(); };
    });
  });
  if ($('kdxMore')) $('kdxMore').onclick = function () { KDX.n += 100; renderKdXfer(); };
  if ($('kdxXlsx')) $('kdxXlsx').onclick = exportKdXfer;
  var q = $('kdxQ'), tm = 0;
  if (q) q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () {
    KDX.q = q.value; KDX.n = 40; q.blur(); renderKdXfer(); var n = $('kdxQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300); });
}
function exportKdXfer() {
  var rows = kdxRows(kdXferCompute()).filter(function (r) { return !KDX.t || r.kind === KDX.t; });
  if (!rows.length) { toast('ไม่มีรายการ'); return; }
  loadScriptOnce(XLSX_URL).then(function () {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(rows.map(function (r) {
      return { 'ประเภท': r.review ? 'ต้องตรวจ' : r.type === 'pub' ? 'จาก Public area' : 'จากช่องอื่น', 'รหัส': r.part, 'ชื่อ': r.name, 'Spec': r.spec, 'Lot': r.lot,
        'คลัง': r.wh || '', 'จากช่อง': r.review ? '' : r.from, 'ไปช่อง': r.to, 'จำนวนโอน': r.qty, 'หน่วย': r.unit,
        'หมายเหตุ': r.review ? KDX_WHY[r.why].replace(/^⚠ /, '') : [r.defect ? 'คลัง Defective/Scrap' : '', r.partial ? 'ตัดจากช่องที่อาจนับไม่ครบ' : ''].filter(String).join(' · '),
        'สแกนโดย': r.by || '', 'เวลาสแกน': r.at || '' };
    }));
    ws['!cols'] = [14, 14, 28, 16, 12, 30, 12, 12, 10, 6, 36, 12, 16].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'รอโอน (ตรวจ)');
    XLSX.writeFile(wb, 'รอโอนKingdee_ตรวจ_' + workDay() + '.xlsx');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}
// ======================= Public area (ของที่ Kingdee ยังไม่ได้ลงช่อง) =======================
var KDP = { open: false, wh: '', n: 50, q: '' };
// ชื่อคลัง Kingdee → รหัสคลัง + ชื่อตามไฟล์ Warehouse (Copy of WH202612161: คอลัมน์ B รหัส · คอลัมน์ A ชื่อ)
// รายชื่อคลังตามไฟล์ Warehouse (Copy of WH202612161: คอลัมน์ B รหัส · คอลัมน์ A ชื่อ) ครบทุกคลัง → [ชื่อใน Kingdee, รหัส, ชื่อตามไฟล์]
// คลังที่ไม่พบใน Kingdee ใช้ชื่อตามไฟล์เป็นชื่อคลัง
var WH_LIST = [
  ['Raw Material Warehouse', 'CK001', 'Raw Material'],
  ['Purchased parts warehouse', 'CK002', 'Purchased Parts Warehouse'],
  ['Customer Supplied Material Warehouse', 'CK003', 'Customer-provided Warehouse'],
  ['Auxiliary Materials Warehouse', 'CK004', 'Auxiliary Materials Warehouse'],
  ['Semi-finished Product Warehouse-Waiting Stamping', 'CK005', 'Awaiting Stamping'],
  ['Semi-finished Product Warehouse-Waiting Bending', 'CK006', 'Awaiting Bending'],
  ['Semi-finished Product Warehouse-Waiting Welding', 'CK007', 'Awaiting Welding'],
  ['Semi-finished Product Warehouse-Waiting Powder Coating', 'CK008', 'Awaiting Coating'],
  ['Semi-finished Product Warehouse-Waiting Assembly', 'CK009', 'Awaiting Assembly'],
  ['Semi-finished Product Warehouse-Waiting Outsourcing', 'CK0010', 'Awaiting Outsourcing'],
  ['Aluminum Die Casting Semi-Finished Product Warehouse-Waiting Grinding', 'CK0011', 'Pending Grinding Warehouse-ADC'],
  ['Aluminum Die Casting Semi-Finished Product Warehouse-Waiting CNC', 'CK0012', 'CNC Warehouse-ADC'],
  ['Outsourcing', 'CK013', 'Outsourcing'],
  ['Semi-finished Product Warehouse After Plating', 'CK0014', 'Semi-Finished After Plating'],
  ['Electric Semi-finished Product Warehouse-Waiting Packaging', 'CK0015', 'Electrical - Pending Next Process'],
  ['Automobile Semi-finished Product Warehouse-Waiting Packaging', 'CK0016', 'Autopart - Pending Next Process'],
  ['Aluminum Die Casting Semi-Finished Product Warehouse-Waiting Packaging', 'CK0017', 'ADC - Pending Next Process'],
  ['Automobile Semi-finished Product Warehouse-Waiting Picking', 'CK0018', 'Sorting Warehouse-Autopart'],
  ['Aluminum Die Casting Semi-Finished Product Warehouse-Waiting Picking', 'CK0019', 'Sorting Warehouse-ADC'],
  ['Electronic-Finished Product Warehouse', 'CK0020', 'FG-Electrical'],
  ['Automobile-Finished Product Warehouse', 'CK0021', 'FG-Autopart'],
  ['Aluminum Die Casting-Finished Product Warehouse', 'CK0022', 'FG-ADC'],
  ['Slow-moving Parts Warehouse', 'CK0023', 'Slow-moving Parts Warehouse'],
  ['Defective Warehouse', 'CK0024', 'Reject Warehouse'],
  ['Scrap Warehouse', 'CK0025', 'Scrap Warehouse']
];
// คลังที่มีใน Kingdee แต่ไม่มีในไฟล์ Warehouse (ยังไม่มีรหัส CK) → ให้เลือกได้ด้วย ชื่อตาม Kingdee
var WH_KD_ONLY = ['Sealed Inventory Warehouse', 'Subcontract-Workshop Warehouse', 'Outsourced Sealed Warehouse', 'H9 Assembly-Workshop Warehouse', 'H9组装-线边库', 'Semi-finished Product Warehouse-Waiting Screening'];
var WH_CK = {};
WH_LIST.forEach(function (x) { WH_CK[x[0].toLowerCase()] = [x[1], x[2]]; WH_CK[(x[1] + ' ' + x[2]).toLowerCase()] = [x[1], x[2]]; });
whCanonAll(); // HT.whs จากแคชถูกโหลดก่อนมีรายชื่อคลัง
function whCk(w) { return (WH_CK || {})[String(w || '').trim().toLowerCase()] || null; }
// ชื่อคลังที่บันทึกไว้แบบอื่น (เช่น "(CK010) Awaiting Outsourcing") → ชื่อตาม Kingdee ของรหัสเดียวกัน (CK010 = CK0010)
function whCanon(w) {
  w = String(w || '').trim(); if (!w || typeof WH_LIST === 'undefined' || !WH_LIST) return w;
  var lw = w.toLowerCase(), i;
  for (i = 0; i < WH_LIST.length; i++) if (WH_LIST[i][0].toLowerCase() === lw) return WH_LIST[i][0];
  var c = whCk(w); if (c) { for (i = 0; i < WH_LIST.length; i++) if (WH_LIST[i][1] === c[0]) return WH_LIST[i][0]; }
  var m = w.match(/\bCK0*(\d+)\b/i);
  if (m) { var n = Number(m[1]); for (i = 0; i < WH_LIST.length; i++) if (Number(WH_LIST[i][1].replace(/\D/g, '')) === n) return WH_LIST[i][0]; }
  return w;
}
function whCanonAll() { var o = HT.whs || {}; Object.keys(o).forEach(function (k) { o[k] = whCanon(o[k]); }); }
function whCkNum(w) { var c = whCk(w); return c ? Number(c[0].replace(/\D/g, '')) : 1e9; }
function kdPubWhShort(w) { var c = whCk(w); if (c) return c[0] + ' ' + c[1]; return String(w || '').replace(/ ?Warehouse/ig, '').replace(/Semi-finished Product/i, 'Semi').replace(/Finished Product/i, 'FG').trim(); }
function kdPubRows() {
  var q = KDP.q.trim().toUpperCase().split(/\s+/).filter(String);
  return KD.pub.filter(function (r) {
    if (KDP.wh && r[7] !== KDP.wh) return false;
    if (!q.length) return true;
    var hay = (r[1] + ' ' + r[2] + ' ' + r[5] + ' ' + r[6]).toUpperCase();
    return q.every(function (w) { return hay.indexOf(w) >= 0; });
  }).sort(function (a, b) { return (kdLotDate(a[2]) || 9e15) - (kdLotDate(b[2]) || 9e15) || (a[1] < b[1] ? -1 : 1); });
}
function kdPubRowHtml(r) {
  var t = kdLotDate(r[2]);
  return '<div class="kdp-row"><span class="kdp-main"><b>' + esc(r[1]) + '</b> ' + esc(r[5]) + (r[6] ? ' <span class="kd-spec">' + esc(r[6]) + '</span>' : '') +
    '<span class="small muted"> · Lot ' + esc(r[2] || '-') + ' · ' + esc(kdPubWhShort(r[7])) + '</span></span>' +
    '<span class="kdp-q"><span><b>' + kdFmt(r[3]) + '</b> <span class="small muted">' + esc(r[4]) + '</span></span>' + (t ? '<span class="small muted kdp-d">Lot ' + kdDays(t) + ' วัน</span>' : '') + '</span></div>';
}
function renderKdPub() {
  var el = $('kdPub'); if (!el) return;
  if (!KD.pub.length) { el.innerHTML = ''; return; }
  var byWh = {}; KD.pub.forEach(function (r) { byWh[r[7]] = (byWh[r[7]] || 0) + 1; });
  var whs = Object.keys(byWh).sort(function (a, b) { return byWh[b] - byWh[a]; });
  var head = '<summary>📥 <b>Public area</b> — ของที่ Kingdee ยังไม่ได้ลงช่อง <b>' + KD.pub.length.toLocaleString() + '</b> รายการ · ' + whs.length + ' คลัง</summary>';
  if (!KDP.open) { el.innerHTML = '<details class="kdp" id="kdpD">' + head + '</details>'; bindKdPub(); return; }
  var rows = kdPubRows();
  el.innerHTML = '<details class="kdp" id="kdpD" open>' + head +
    '<div class="kdp-chips"><button type="button" class="kda-chip' + (KDP.wh ? '' : ' on') + '" data-kdpwh="">ทั้งหมด ' + KD.pub.length + '</button>' +
      whs.map(function (w) { return '<button type="button" class="kda-chip' + (KDP.wh === w ? ' on' : '') + '" data-kdpwh="' + esc(w) + '" title="' + esc(w) + '">' + esc(kdPubWhShort(w)) + ' ' + byWh[w] + '</button>'; }).join('') + '</div>' +
    '<div class="kdp-bar"><input id="kdpQ" class="field" placeholder="กรอง รหัส · Lot · ชื่อ · Spec" value="' + esc(KDP.q) + '" autocomplete="off">' +
      '<button type="button" class="btn small" id="kdpXlsx">⬇ Excel</button></div>' +
    '<div class="small muted">' + rows.length.toLocaleString() + ' รายการ · เรียง Lot เก่าสุดก่อน</div>' +
    '<div class="kdp-list">' + rows.slice(0, KDP.n).map(kdPubRowHtml).join('') + '</div>' +
    (rows.length > KDP.n ? '<button type="button" class="btn small" id="kdpMore">ดูเพิ่ม (เหลือ ' + (rows.length - KDP.n) + ')</button>' : '') +
  '</details>';
  bindKdPub();
}
function bindKdPub() {
  var d = $('kdpD'); if (!d) return;
  d.addEventListener('toggle', function () { if (KDP.open !== d.open) { KDP.open = d.open; renderKdPub(); } });
  Array.prototype.forEach.call(d.querySelectorAll('[data-kdpwh]'), function (b) { b.onclick = function () { KDP.wh = b.getAttribute('data-kdpwh'); KDP.n = 50; renderKdPub(); }; });
  if ($('kdpMore')) $('kdpMore').onclick = function () { KDP.n += 100; renderKdPub(); };
  if ($('kdpXlsx')) $('kdpXlsx').onclick = exportKdPub;
  var q = $('kdpQ'), tm = 0;
  if (q) q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () {
    KDP.q = q.value; KDP.n = 50; renderKdPub(); var n = $('kdpQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 300); });
}
function exportKdPub() {
  var rows = kdPubRows(); if (!rows.length) { toast('ไม่มีรายการ'); return; }
  loadScriptOnce(XLSX_URL).then(function () {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(rows.map(function (r) {
      var t = kdLotDate(r[2]);
      return { 'คลัง': r[7], 'รหัส': r[1], 'ชื่อ': r[5], 'Spec': r[6], 'Lot': r[2], 'จำนวน': r[3], 'หน่วย': r[4], 'อายุ Lot (วัน)': t ? kdDays(t) : '' };
    }));
    ws['!cols'] = [34, 14, 30, 18, 12, 10, 6, 10].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'Public area');
    XLSX.writeFile(wb, 'PublicArea_' + workDay() + '.xlsx');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}
function exportKdAges() {
  var rows = kdBinAge().rows; if (!rows.length) { toast('ยังไม่มีข้อมูล'); return; }
  loadScriptOnce(XLSX_URL).then(function () {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(rows.map(function (r) {
      var y = r.y, info = bomInfo(y.part) || {};
      return { 'Location': r.loc, 'รหัส': y.part, 'Lot': y.lot || Object.keys(((y.k || y.a) || {}).lots || {}).join(', '), 'ชื่อ': (y.k && y.k.name) || info.name || '', 'Spec': kdSpecOf(y.part),
        'อยู่ในช่อง (วัน)': r.g.days, 'อย่างน้อย': r.g.min ? 'ใช่ (อยู่ก่อนเริ่มเก็บประวัติ)' : '', 'ตั้งแต่': kdTsText(r.g.t), 'อายุ Lot (วัน)': r.g.lotDays == null ? '' : r.g.lotDays,
        'Kingdee จำนวน': y.k ? y.k.q : '', 'หน่วย': y.k ? y.k.unit : (y.a ? y.a.unit : ''), 'คลัง': y.k ? y.k.wh : '', 'นับได้ในแอป': y.a && !y.a.noQty ? y.a.q : '' };
    }));
    ws['!cols'] = [12, 14, 12, 30, 18, 10, 22, 16, 10, 12, 6, 28, 10].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'อายุในช่อง');
    XLSX.writeFile(wb, 'อายุในช่อง_' + workDay() + '.xlsx');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}
// เรียงแถวตามวันที่เข้ามาอยู่ช่องนี้ (อยู่นานสุดก่อน) · แถวที่ไม่รู้วันที่ไว้ท้าย ตามลำดับเดิม
function kdKeysByAge(b) {
  return b.keys.map(function (y, i) { var g = kdAgeOf(b.loc, y); return { y: y, t: g ? g.t : Infinity, i: i }; })
    .sort(function (a, c) { return a.t - c.t || a.i - c.i; }).map(function (x) { return x.y; });
}
// ตารางเทียบในช่อง
function kdTableHtml(b, compact) {
  if (!b || !b.keys.length) return kdOnly() ? '' : '<div class="muted small center pad">ทั้ง Kingdee และในแอปไม่มีของในช่องนี้</div>';
  // คลังของแต่ละรายการ (Kingdee ของช่องนี้ · ของที่มีแต่ในแอป = คลังหลักของพาร์ท) → แยก "ถูกคลัง / ผิดคลัง" เมื่อช่องกำหนดคลังไว้
  var cw = whOf(b.loc), whk = {};
  (KD.rows || []).forEach(function (r) { if (r[0] !== b.loc || !r[7]) return; [r[1] + '|' + r[2], r[1] + '|'].forEach(function (k) { (whk[k] = whk[k] || {})[r[7]] = 1; }); });
  function whsOf(y) { var o = whk[y.part + '|' + (KD.mode === 'lot' ? (y.lot || '') : '')]; if (o) return Object.keys(o); var w = !y.k && whOfPart(y.part); return w ? [w] : []; }
  function wrong(y) { return !!cw && whsOf(y).some(function (w) { return w !== cw; }); }
  var keys = kdKeysByAge(b), nBad = cw ? keys.filter(wrong).length : 0, only = kdOnly(), cols = only ? 2 : compact ? 3 : 4;
  if (nBad) keys = keys.filter(wrong).concat(keys.filter(function (y) { return !wrong(y); }));
  return '<table class="kd-table kd-cell-t"><thead><tr><th>รหัส' + (KD.mode === 'lot' ? ' · Lot' : '') + '</th><th class="num">Kingdee</th>' + (only ? '' : '<th class="num">นับได้</th>') + (compact || only ? '' : '<th class="num">ต่าง</th>') + '</tr></thead><tbody>' +
    keys.map(function (y, i) {
      var bad = nBad && wrong(y), ws = cw ? whsOf(y) : [];
      var grp = !nBad ? '' : i === 0 ? '<tr class="kd-grp kd-grp-bad"><td colspan="' + cols + '">⚠ ผิดคลัง ' + nBad + ' รายการ — ไม่ใช่คลัง ' + esc(whShort(cw)) + '</td></tr>'
        : i === nBad && nBad < keys.length ? '<tr class="kd-grp kd-grp-ok"><td colspan="' + cols + '">✅ ถูกคลัง ' + (keys.length - nBad) + ' รายการ</td></tr>' : '';
      var whTags = ws.length ? '<br>' + ws.map(function (w) { return '<span class="wh-tag" style="background:' + whColor(w) + ';margin-left:0" title="' + esc(w) + '">' + esc(whShort(w)) + '</span>'; }).join(' ') + (y.k ? '' : ' <span class="small muted">(คลังหลักของพาร์ท)</span>') : '';
      return grp + kdRowHtml(y, bad, whTags);
    }).join('') + '</tbody></table>';
  function kdRowHtml(y, bad, whTags) {
      var info = bomInfo(y.part) || {}, name = (y.k && y.k.name) || info.name || '';
      var diff = y.k && y.a && !y.a.noQty && !y.unitBad ? y.a.q - y.k.q : null;
      var ico = only ? '📦' : y.eq ? '✅' : !y.a ? (b.st === 'todo' ? '○' : '❌') : !y.k ? '➕' : '⚠'; // blind: เทียบ Kingdee กับยอดที่ฉันนับ (ไม่รวมของคนอื่น)
      return '<tr class="' + (only ? '' : y.eq ? 'ok' : 'bad') + (bad ? ' wh-wrong' : '') + '"><td>' + partThumbHtml(y.part) + '<span class="kd-ico">' + ico + '</span><b>' + esc(y.part) + '</b>' + pkwBtnHtml(y.part) + (y.lot ? '<br><span class="small">Lot ' + esc(y.lot) + (y.a && y.a.lotKd ? ' ' + LOT_KD_HTML : '') + '</span>' : '') +
          whTags +
          (name ? '<br><span class="small muted">' + esc(name) + '</span>' : '') +
          (kdSpecOf(y.part) ? '<br>' + kdSpecHtml(y.part) : '') +
          (function () { var g = kdAgeOf(b.loc, y); return g ? '<br>' + kdAgeHtml(g) : ''; })() + '</td>' +
        '<td class="num">' + (y.k ? kdFmt(y.k.q) + ' <span class="small muted">' + esc(y.k.unit) + '</span>' : '—') +
          (y.k ? '<br><span class="kd-when muted">ยอด ณ ' + esc(kdWhen(kdSnapText())) + '</span>' : '') + '</td>' + // แสดงเฉพาะยอดสต๊อก ไม่แสดงเข้า/ออก (สับสนว่ายังมีของหรือไม่)
        (only ? '' : '<td class="num">' + (y.a ? '<span class="kd-ph" data-kdph="' + esc(y.part + '|' + (y.lot || '')) + '"></span>' : '') + (y.a ? (y.a.noQty ? '<span class="small">ไม่ระบุจำนวน</span>' : kdFmt(y.a.q)) + ' <span class="small muted">' + esc(y.a.unit) + '</span><br><span class="small muted">' + y.a.n + ' กล่อง' + (y.a.pending ? ' · รอส่ง ' + y.a.pending : '') + '</span>' +
          (y.a.at ? '<br><span class="kd-when">' + (y.a.at0 && y.a.at0.slice(0, 10) !== y.a.at.slice(0, 10) ? esc(kdWhen(y.a.at0)) + ' – ' : '') + esc(kdWhen(y.a.at)) + '</span>' +
            (y.a.by ? '<br><span class="small muted">👤 ' + esc((y.a.bys && y.a.bys.length > 1 ? y.a.bys : [y.a.by]).join(', ')) + '</span>' : '') : '') : '—') +
          (y.a && y.a.out ? '<br><span class="co-tag" title="' + esc(y.a.outs.map(function (o) { return String(o.at).slice(5, 16) + ' ' + o.by + ' −' + kdFmt(o.q) + (o.note ? ' (' + o.note + ')' : ''); }).join('\n')) + '">📤 ตัดออกหลังนับ −' + kdFmt(y.a.out) + ' <span class="small muted">(นับได้ ' + kdFmt(y.a.q0) + ')</span></span>' : '') + '</td>') +
        (compact || only ? '' : '<td class="num">' + (y.unitBad ? '<span class="small">หน่วยต่างกัน</span>' : diff == null ? (y.k && !y.a ? '−' + kdFmt(y.k.q) : y.a && !y.k ? '+' + kdFmt(y.a.q) : '') : diff ? (diff > 0 ? '+' : '') + kdFmt(diff) : '0') + '</td>') +
      '</tr>';
  }
}
// หน้านับสต๊อก: แตะช่อง / สแกน QR ช่อง / เลือกจากผลค้นหา → เข้าโหมดสแกนนับช่องนั้นทันที (ไม่ผ่านหน้าต่างกลางทาง)
// ===== 📥 ดึงยอดนับจากกองของรอบก่อน: อยู่ในกองปัจจุบัน → สแกนป้ายกองเดิม (ชุดป้ายเก่ากว่า) → ยืนยัน → คัดลอกรายการมาเป็นรายการนับของกองนี้ =====
var TAGIMP = { rounds: null, views: {} };
function tagImpWanted(tg) {
  if (!isStockScan() || !S.location || !isTagLoc(S.location) || tg === S.location || KD.viewRound) return false;
  var ok = tagKeyOf(tg), ck = tagKeyOf(S.location) || tagRoundKey();
  return !!ok && !!ck && ok < ck; // ป้ายชุดเก่ากว่ากองที่เปิดอยู่
}
function tagImpRounds() {
  if (TAGIMP.rounds) return Promise.resolve(TAGIMP.rounds);
  return api('listCountRounds').then(function (d) { TAGIMP.rounds = d.rounds || []; return TAGIMP.rounds; });
}
function tagImpView(start) {
  if (TAGIMP.views[start]) return Promise.resolve(TAGIMP.views[start]);
  return api('getCountRoundView', start).then(function (d) { TAGIMP.views[start] = d; return d; });
}
// หากองนี้ในรอบก่อน ๆ (ใหม่ → เก่า สูงสุด 3 รอบ) → { round, pass, items }
function tagImpFind(tg) {
  var cur = (KD.count && KD.count.round && KD.count.round.start) || '', ck = tg + '|' + cur;
  if (TAGIMP.views['f:' + ck]) return Promise.resolve(TAGIMP.views['f:' + ck]);
  return api('getTagPrevCount', tg, cur).then(function (f) {
    if (f && f.items) f.items = f.items.filter(function (r) { return !isTestUser(r[6]); });
    TAGIMP.views['f:' + ck] = f; return f;
  }, function (err) {
    if (/ไม่รู้จักคำสั่ง/.test(err.message || '')) return tagImpFindOld(tg); // เซิร์ฟเวอร์ยังไม่อัปเดต
    throw err;
  });
}
function tagImpFindOld(tg) {
  var cur = (KD.count && KD.count.round && KD.count.round.start) || '';
  return tagImpRounds().then(function (rs) {
    var list = rs.filter(function (r) { return r.start && r.start < cur; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; }).slice(0, 3);
    function next(i) {
      if (i >= list.length) return null;
      return tagImpView(list[i].start).then(function (d) {
        var its = ((d.scans && d.scans.items) || []).filter(function (r) { return String(r[0]).toUpperCase() === tg && !isTestUser(r[6]); });
        if (!its.length) return next(i + 1);
        var ad = ((d.state && d.state.adopt) || {})[tg], mp = 0;
        its.forEach(function (r) { mp = Math.max(mp, Math.max(1, Number(r[10]) || 1)); });
        var pass = ad && ad[0] ? Number(ad[0]) : mp;
        return { round: list[i], pass: pass, items: its.filter(function (r) { return Math.max(1, Number(r[10]) || 1) === pass; }) };
      });
    }
    return next(0);
  });
}
function tagImpStart(tg) {
  if (!S.user) { openUserModal(); return; }
  var dest = S.location;
  if (kdSameCounter(dest)) { beep(false); toast('ครั้งนี้ต้องให้คนอื่นนับ (คนละคนกับครั้งก่อน)', 3500); return; }
  beep(true);
  var tok = TAGIMP.tok = (TAGIMP.tok || 0) + 1;
  openModal('<h3>📥 ดึงยอดนับจากรอบก่อน</h3><div class="msg tagimp-wait"><span class="tagimp-spin"></span> กำลังหายอดนับของ <b>' + esc(virtName(tg)) + '</b> จากรอบก่อน…<br><span class="small muted">อาจใช้เวลาสักครู่ — อย่าเพิ่งสแกนซ้ำ</span></div>' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = function () { TAGIMP.tok++; closeModal(); };
  tagImpFind(tg).then(function (f) {
    if (S.location !== dest || tok !== TAGIMP.tok) return;
    if (!f || !f.items.length) { closeModal(); beep(false); setMsg('err', '❌ ไม่พบยอดนับของ <b>' + esc(virtName(tg)) + '</b> ในรอบก่อน'); toast('ไม่พบยอดนับของ ' + virtName(tg) + ' ในรอบก่อน', 3500); return; }
    // เช็คซ้ำก่อนดึง: QR เดิมของกล่องเหล่านี้มีอยู่แล้วในรอบนี้หรือยัง (ครั้งเดียวกันนับซ้ำไม่ได้ · เซิร์ฟเวอร์ก็จะปัดทิ้ง)
    var qOf = function (r, i) { return String(r[9] || '') || 'IMPORT|' + tg + '|' + (r[8] || i); }, want = {}, pNow = kdCurrentPass(dest), hits = {}, skip = {};
    f.items.forEach(function (r, i) { want[qOf(r, i)] = 1; });
    stockAllRawItems().forEach(function (it) {
      if (!want[it.qr]) return;
      var hk = virtName(it.loc) + ' · ครั้งที่ ' + it.pass; hits[hk] = (hits[hk] || 0) + 1;
      if (it.pass === pNow) skip[it.qr] = 1;
    });
    var items = f.items.filter(function (r, i) { return !skip[qOf(r, i)]; }), nSkip = f.items.length - items.length;
    var dupHtml = Object.keys(hits).length ? '<div class="msg err">⚠ <b>เคยดึง/สแกนกล่องเหล่านี้แล้วในรอบนี้</b>: ' + Object.keys(hits).map(function (k) { return esc(k) + ' (' + hits[k] + ' รายการ)'; }).join(', ') +
      (nSkip ? '<br>ข้าม ' + nSkip + ' รายการที่ซ้ำในครั้งที่ ' + pNow : '') + '</div>' : '';
    if (!items.length) {
      openModal('<h3>📥 ดึงซ้ำ</h3>' + dupHtml + '<p class="small">ทุกรายการของ <b>' + esc(virtName(tg)) + '</b> ถูกดึง/สแกนไว้แล้วในครั้งที่ ' + pNow + ' — ไม่มีอะไรให้ดึงเพิ่ม</p><div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
      $('mCancel').onclick = closeModal; beep(false); return;
    }
    var tot = {};
    items.forEach(function (r) { var k = r[1] + (r[2] ? ' · Lot ' + r[2] : ''), q = kdNum(r[4]); var t = tot[k] || (tot[k] = { q: 0, u: r[5], n: 0, noq: 0 }); t.n++; if (q == null) t.noq++; else t.q += q; });
    var rn = f.round.name || f.round.start;
    openModal('<h3>📥 ดึงยอดนับจากรอบก่อน?</h3>' +
      '<div class="msg">จาก <b>' + esc(virtName(tg)) + '</b> · รอบ ' + esc(rn) + ' · ครั้งที่ ' + f.pass + ' (' + items.length + ' รายการ)<br>→ ใส่เป็นยอดนับของ <span class="loc-pill">' + esc(virtName(dest)) + '</span> ครั้งที่ ' + kdCurrentPass(dest) + '</div>' +
      '<div class="tagimp-list">' + Object.keys(tot).map(function (k) { var t = tot[k]; return '<div class="small">' + esc(k) + ' — <b>' + (t.noq === t.n ? 'ไม่มียอด' : esc(fmtQty(t.q, t.u))) + '</b>' + (t.n > 1 ? ' <span class="muted">(' + t.n + ' รายการ)</span>' : '') + '</div>'; }).join('') + '</div>' +
      dupHtml + '<p class="small muted">รายการจะถูกบันทึกเป็นของคุณ (' + esc(S.user) + ') ในกองนี้ · ตรวจของจริงให้ตรงก่อนยืนยัน</p>' +
      '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="tiOk">📥 ยืนยันดึงข้อมูล</button></div>');
    $('mCancel').onclick = closeModal;
    $('tiOk').onclick = function () {
      if (S.location !== dest) { closeModal(); return; }
      var rs = (KD.count && KD.count.round) || {}, pass = kdCurrentPass(dest), now = Date.now(), note = 'ดึงจากนับรอบก่อน ' + virtName(tg) + ' (' + rn + ' ครั้งที่ ' + f.pass + ')';
      items.slice().reverse().forEach(function (r, i) {
        S.countRecent.unshift({
          scan_id: uid(), photos: [], round_start: rs.start || '', round_name: rs.name || '', count_pass: pass,
          scanned_at: new Date(now + i).toISOString(), location: dest,
          qr_raw: qOf(r, f.items.indexOf(r)), part_code: String(r[1] || ''), lot_no: String(r[2] || ''), qty: r[4] === '' || r[4] == null ? '' : Number(r[4]), unit: String(r[5] || ''), pkg_ref: itPkg({ qr: String(r[9] || '') }) || '',
          scanned_by: S.user, device: S.device, status: 'pending', gps: (countGpsStart(), countGpsText()), gpsNeed: countGpsText() ? '' : 1, note: note
        });
      });
      saveCountRecent(); closeModal(); kdCompute.key = null;
      beep(true); setMsg('ok', '📥 ดึงยอด ' + items.length + ' รายการจาก <b>' + esc(virtName(tg)) + '</b> มาที่ <b>' + esc(virtName(dest)) + '</b> แล้ว');
      refreshScanParts(); flushCount(); focusScan();
    };
  }, function (err) { if (tok !== TAGIMP.tok) return; closeModal(); beep(false); setMsg('err', '❌ ดึงข้อมูลรอบก่อนไม่ได้: ' + esc(err.message)); toast('ดึงข้อมูลรอบก่อนไม่ได้: ' + err.message, 3500); });
}
function startCountCell(code) {
  countGpsStart(); // เริ่มหาตำแหน่งตั้งแต่กดเข้ากอง/ช่อง → ตอนกดบันทึกมีพิกัดพร้อม
  var ended = kdRoundEnded(); // จบรอบแล้ว: ยังเข้าไปดูรายการ / รูปในช่องได้ แต่บันทึก / กดนับเสร็จไม่ได้
  if (locLocked(code)) { closeModal(); beep(false); toast(lockedLocMsg(code), 3500); return; }
  closeModal();
  var ro = kdSameCounter(code); // คนเดิม: เข้าไปดูได้ แต่บันทึก / กดนับเสร็จไม่ได้
  S.location = code; store('pda_loc', code); setBackTo('stock'); setDraft(null); S.view = 'scan'; render(); stkSync(true); if (!ended) kdBinFresh(code);
  toast(ended ? '👁 ดูช่อง ' + code + ' ได้อย่างเดียว — จบรอบนับแล้ว บันทึกเพิ่มไม่ได้' : ro ? '👁 ดูช่อง ' + code + ' ได้อย่างเดียว — คุณนับครั้งก่อนแล้ว บันทึกไม่ได้' : 'นับช่อง ' + code + ' — สแกนของได้เลย', ended || ro ? 4000 : undefined);
}
// เปิดช่องแล้วถามสถานะ "นับเสร็จ" ล่าสุดจากเซิร์ฟเวอร์ทันที (เบา: อ่านแค่ชีตกดเสร็จ) — คนที่รอนับต่อจะเห็นว่าคนก่อนปิดแล้ว
// ไม่ต้องรอรอบซิงก์ถัดไป · ครั้งที่เปลี่ยน → แจ้ง และถ้าคุณเป็นคนนับครั้งก่อนเอง → ดูได้อย่างเดียว
function kdBinFresh(loc) {
  if (!apiUrl() || KD.viewRound || !loc) return;
  var before = kdCurrentPass(loc);
  api('getCountState').then(function (d) {
    if (KD.viewRound) return;
    var changed = JSON.stringify([d.round, d.marks, d.marks2 || {}]) !== JSON.stringify([KD.count.round, KD.count.marks, KD.count.marks2 || {}]);
    if (!changed) return;
    setKdCount(d); kdRefreshViews();
    if (S.view !== 'scan' || S.location !== loc) return;
    var now = kdCurrentPass(loc);
    render();
    if (now !== before) {
      if (kdSameCounter(loc)) { beep(false); toast('👁 ' + loc + ' — คุณนับครั้งที่ ' + (now - 1) + ' แล้ว ครั้งที่ ' + now + ' ต้องเป็นคนอื่น (ดูได้อย่างเดียว)', 4500); }
      else toast('ℹ ' + loc + ' ครั้งที่ ' + before + ' ปิดแล้ว — ตอนนี้คุณกำลังนับ' + kdPassText(now), 4500);
    }
  }, function () {});
}
function openKdCell(code) {
  if (locLocked(code)) { beep(false); toast(lockedLocMsg(code), 3500); return; }
  if (S.view === 'stock') { startCountCell(code); return; }
  openKdCellModal(code);
}
function openKdCellModal(code) {
  var x = kdCompute(), b = x.bins[code], st = b ? b.st : null, STV = S.view === 'stock' || isStockScan();
  openModal('<h3>' + (STV ? 'นับสต๊อก' : kdOnly() ? 'Kingdee' : 'เทียบ Kingdee') + ' <span class="loc-pill">' + esc(code) + '</span></h3>' +
    '<p class="small">' + (st ? kdSt(st)[0] + ' <b>' + kdSt(st)[1] + '</b> — ' + kdSt(st)[2] : kdOnly() ? 'Kingdee ไม่มีของในช่องนี้' : 'ไม่มีข้อมูล') +
      (b && b.stage ? '<br>' + KD_STAGE[b.stage][0] + ' <b>' + kdLabel(b) + '</b> — ' + KD_STAGE[b.stage][2] + (b.stage === 'recount' && b.rc ? ' · นับซ้ำไปแล้ว ' + b.rc + ' ครั้งยังไม่ตรง ต้องนับซ้ำอีกจนกว่าจะตรง' : '') : '') +
      (b && b.marked ? '<br>✔ นับรอบแรกโดย <b>' + esc(b.marked[1]) + '</b> · ' + esc(fmtWhen(b.marked[0])) : '') +
      (b && b.marked2 ? b.marked2.map(function (m, i) { return '<br>✔ นับซ้ำครั้งที่ ' + (i + 1) + ' โดย <b>' + esc(m[1]) + '</b> · ' + esc(fmtWhen(m[0])); }).join('') : '') +
      (b && b.last ? '<br><span class="muted">เคลื่อนไหวล่าสุดในแอป ' + esc(agoText(b.last)) + '</span>' : '') + '</p>' +
    (whOf(code) ? '<p class="small">🏭 คลังของช่อง <span class="wh-tag" style="background:' + whColor(whOf(code)) + '">' + esc(whShort(whOf(code))) + '</span> ' + esc(whOf(code)) +
      (whMis()[code] ? ['kd', 'app'].map(function (kind) { var g = whMis()[code][kind]; return Object.keys(g).length ? '<br><span class="err-text">⚠ ' + (kind === 'kd' ? 'Kingdee' : 'แอปสแกน') + ' มีของคลังอื่นอยู่ในช่องนี้: ' + esc(Object.keys(g).map(whShort).join(', ')) + '</span>' : ''; }).join('') : '') + '</p>' : '') +
    '<div id="cellNotes">' + (STV ? noteLocHtml(code) : '') + '</div>' +
    (STV && stkBlindLoc(code) ? BLIND_NOTE : '') + '<div class="kd-scroll">' + kdTableHtml(STV && stkBlindLoc(code) ? kdBinMine(code) : b) +
      (function () {
        if (STV) return ''; // หน้านับสต๊อก: ไม่แสดงความเคลื่อนไหว Kingdee / ประวัติรับเข้า-จ่ายออก
        return '<div id="kdHist" class="kd-hist"><div class="sec-title small"><span>' + kdHistTitle() + '</span></div><div class="small muted">กำลังโหลด…</div></div>';
      })() + '</div>' +
    '<p class="muted small">ยอด Kingdee ณ ' + esc(fmtWhen(kdSnapText())) + ' · ระดับ ' + (KD.mode === 'lot' ? 'รหัส + Lot' : 'รหัส') + '</p>' +
    '<div class="actions">' +
      (!STV ? '' : b && b.marked && (b.stage === 'recount' || !b.marked2) ? '<button class="btn primary" id="kdMark2" data-done="1">✔ นับซ้ำเสร็จ (' + esc(kdPassText(kdCurrentPass(code))) + ')</button>' : '') +
      (STV && b && b.marked2 ? '<button class="btn" id="kdMark2u">ยกเลิกนับซ้ำครั้งล่าสุด</button>' : '') +
      (!STV || (b && b.marked2) ? '' : '<button class="btn ' + (b && b.marked ? '' : 'primary') + '" id="kdMark">' + (b && b.marked ? 'ยกเลิก "นับรอบแรก"' : '✔ นับรอบแรกเสร็จ') + '</button>') +
      (STV ? '<button class="btn" id="cellGps">📍 ดูตำแหน่ง</button>' : '') +
      '<button class="btn" id="cellUse">' + (STV && b && b.stage === 'recount' ? '🔁 ไปนับซ้ำ (' + esc(kdPassText(kdCurrentPass(code))) + ')' : '📍 ไปนับช่องนี้') + '</button><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  noteBind($('cellNotes'), function () { openKdCellModal(code); });
  if ($('cellGps')) $('cellGps').onclick = function () { closeModal(); openGpsMap(code); };
  if (!STV) { loadKdHist(code); if (!kdOnly()) kdRowPhotos(code); }
  $('cellUse').onclick = function () { if (kdRoundEnded()) toast('👁 ดูช่อง ' + code + ' ได้อย่างเดียว — จบรอบนับแล้ว', 4000); else if (kdSameCounter(code)) toast('👁 ดูช่อง ' + code + ' ได้อย่างเดียว — คุณนับครั้งก่อนแล้ว บันทึกไม่ได้', 4000); S.location = code; store('pda_loc', code); setBackTo(STV ? 'stock' : ''); closeModal(); S.view = 'scan'; render(); toast('ตั้ง Location เป็น ' + code); };
  function mark(btn, done, pass, sure) {
    if (kdRoundEnded()) { beep(false); toast(KD_ENDED_MSG, 4000); return; }
    if (done && !sure) { kdConfirmEmpty(code, pass === 2 ? kdCurrentPass(code) : 1, function () { mark(btn, done, pass, true); }); return; }
    btn.disabled = true;
    (done ? new Promise(function (ok, no) { kdMarkDone(code, pass, function (d, queued, err) { if (err) no(err); else ok(d || KD.count); }); }) : api('markBinCounted', code, done, S.user, pass)).then(function (d) {
      if (done && !((d && d.marks) || {})[code]) { btn.disabled = false; setKdCount(d); kdRefreshViews(); beep(false); var rs = (d && d.round && d.round.start) || '', sn = (d && d.now) || '';
        toast(rs && sn && rs > sn ? '⚠ เวลาเริ่มรอบนับ (' + rs.slice(0, 16) + ') อยู่ในอนาคต — เซิร์ฟเวอร์ตอนนี้ ' + sn.slice(0, 16) + ' การกด "นับเสร็จ" ก่อนเวลาเริ่มรอบจึงไม่ถูกนับ ให้แอดมินเริ่มรอบใหม่ด้วยเวลาที่ถูกต้อง'
          : '⚠ เซิร์ฟเวอร์ยังไม่บันทึก "นับเสร็จ" ของ ' + code + ' (เริ่มรอบ ' + (rs.slice(0, 16) || '-') + ' · เวลาเซิร์ฟเวอร์ ' + (sn.slice(0, 16) || '-') + ')', 10000); return; }
      var fromScan = isStockScan();
      setKdCount(d); closeModal(); kdRefreshViews();
      if (fromScan && done) { setBackTo(''); setDraft(null); S.view = 'stock'; render(); setTimeout(function () { mapGotoCell(code); }, 300); }
      var nb = kdCompute().bins[code];
      toast(!done ? (pass === 2 ? 'ยกเลิกนับซ้ำ ' : 'ยกเลิกนับรอบแรก ') + code
        : pass === 2 ? (nb && nb.stage === 'fixed' ? '🟢 ' + code + ' นับซ้ำแล้วตรง Kingdee' : '🔁 ' + code + ' ยังไม่ตรง — ต้องนับซ้ำอีกครั้ง')
        : nb && nb.stage === 'recount' ? '🔁 ' + code + ' ไม่ตรง Kingdee — ส่งให้อีกคนนับซ้ำ' : 'บันทึก ' + code + ' นับเสร็จแล้ว', 3000);
    }, function (err) { btn.disabled = false; toast(err.message, 3000); });
  }
  if ($('kdMark')) $('kdMark').onclick = function () {
    if (!S.user) { openUserModal(); return; }
    mark(this, !(b && b.marked), 1);
  };
  if ($('kdMark2')) $('kdMark2').onclick = function () {
    if (!S.user) { openUserModal(); return; }
    var btn = this, done = true, lastBy = kdLastBy(b);
    // กติกา: คนนับซ้ำต้องเป็นคนละคนกับคนที่นับครั้งก่อน (บล็อกเลย ไม่มีปุ่มยืนยันข้าม)
    if (kdSameCounter(code)) {
      beep(false);
      var sh = $('modal').querySelector('.sheet'), w = $('kdSame') || document.createElement('div');
      w.className = 'msg err'; w.id = 'kdSame'; w.innerHTML = kdSameMsg(code).replace(/^⛔ [^ ]+ /, '⛔ ');
      if (!w.parentNode) sh.insertBefore(w, sh.querySelector('.actions'));
      return;
    }
    mark(btn, done, 2);
  };
  if ($('kdMark2u')) $('kdMark2u').onclick = function () { if (!S.user) { openUserModal(); return; } mark(this, false, 2); };
}
// รูปถ่ายของกล่องที่สแกนเข้าช่องนี้ (ชีต Scans) → ปุ่ม "🖼 N รูป" ในแถวเทียบ Kingdee (ตามรหัส / รหัส+Lot)
function kdRowPhotos(code) {
  function fill(rows) {
    var g = {};
    rows.forEach(function (r) {
      if (r.location !== code) return;
      var ids = photosFor(r.scan_id, r); if (!ids.length) return;
      [r.part_code + '|' + (r.lot_no || ''), r.part_code + '|'].forEach(function (k) { (g[k] = g[k] || []).push({ r: r, ids: ids }); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#modal [data-kdph]'), function (sp) {
      var k = sp.getAttribute('data-kdph'), list = g[k]; if (!list) { sp.innerHTML = ''; return; }
      var n = list.reduce(function (t, x) { return t + x.ids.length; }, 0);
      sp.innerHTML = '<button type="button" class="pchip kd-phbtn">🖼 ' + n + ' รูป</button><br>';
      sp.firstChild.onclick = function (e) { e.stopPropagation(); kdPhotoModal(code, k, list); };
    });
  }
  if (CELL_CACHE[code]) fill(CELL_CACHE[code]);
  if (!apiUrl()) return;
  api('listScans', { location: code, limit: 200 }).then(function (d) {
    var rows = d.rows.filter(function (r) { return r.location === code; }); CELL_CACHE[code] = rows;
    if ($('modal').querySelector('[data-kdph]')) fill(rows);
  }, function () { /* ออฟไลน์ → ไม่แสดงปุ่มรูป */ });
}
function kdPhotoModal(code, key, list) {
  var part = key.split('|')[0], lot = key.split('|')[1], ns = partNameSpec(part), byId = {};
  list.forEach(function (x) { byId[x.r.scan_id] = x.r; });
  openModal('<h3>🖼 รูป <span class="loc-pill">' + esc(code) + '</span></h3>' +
    '<div class="small"><b>' + esc(part) + '</b>' + (lot ? ' · Lot ' + esc(lot) : '') + (kdSpecOf(part) || ns[1] ? ' ' + kdSpecHtml(part) : '') + (ns[0] ? '<br><span class="muted">' + esc(ns[0]) + '</span>' : '') + '</div>' +
    list.map(function (x) {
      return '<div class="row"><div class="row-main"><div class="row-sub muted small"><span>' + esc(fmtWhen(x.r.scanned_at)) + '</span><span>👤 ' + esc(x.r.scanned_by) + '</span><span>' + (x.r.qty === '' ? 'ไม่ระบุจำนวน' : kdFmt(x.r.qty) + ' ' + esc(x.r.unit)) + '</span>' + (x.r.lot_no && !lot ? '<span>Lot ' + esc(x.r.lot_no) + '</span>' : '') + '</div>' +
        '<div class="cell-photos">' + x.ids.map(function (id) { return '<img class="loading" data-cpid="' + esc(id) + '" data-sid="' + esc(x.r.scan_id) + '" alt="">'; }).join('') + '</div></div></div>';
    }).join('') +
    '<div class="actions"><button class="btn" id="kdphBack">← กลับ</button></div>');
  $('kdphBack').onclick = function () { openKdCellModal(code); };
  Array.prototype.forEach.call(document.querySelectorAll('#modal img[data-cpid]'), function (img) {
    loadPhoto(img.getAttribute('data-cpid')).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; else img.classList.add('fail'); },
      function () { img.classList.remove('loading'); img.classList.add('fail'); });
    img.onclick = function () { if (!img.src) return; var sid = img.getAttribute('data-sid'); viewPhoto(img.src, sid, byId[sid], function () { kdPhotoModal(code, key, list); }); };
  });
}
// ประวัติรับเข้า / จ่ายออกของช่อง (จาก Log ของแอป) — แสดงในหน้าต่างเทียบ Kingdee · กรองตามพาร์ทได้
var KDH = { cache: {}, part: '', src: '', all: false };
function loadKdHist(code) {
  KDH.part = ''; KDH.src = ''; KDH.all = false;
  if (KDH.cache[code]) drawKdHist(code, KDH.cache[code]);
  if (!apiUrl()) { if (!KDH.cache[code]) drawKdHist(code, null, 'ออฟไลน์ — โหลดประวัติไม่ได้'); return; }
  api('getCellHistory', code, 400).then(function (d) { KDH.cache[code] = d; drawKdHist(code, d); },
    function (err) { if (!KDH.cache[code]) drawKdHist(code, null, /Unknown action|ไม่รู้จัก/i.test(err.message) ? 'เซิร์ฟเวอร์ยังไม่อัปเดต ลองใหม่อีกครั้งในไม่กี่นาที' : err.message); });
}
function kdHistTitle() { return '📥📤 ประวัติรับเข้า / จ่ายออก (' + (kdOnly() ? 'Kingdee' : 'แอป + Kingdee') + ')'; }
function drawKdHist(code, d, err) {
  var el = $('kdHist'); if (!el) return;
  var head = '<div class="sec-title small"><span>' + kdHistTitle() + '</span></div>', only = kdOnly();
  if (!d) { el.innerHTML = head + '<div class="small muted">' + esc(err || '') + '</div>'; return; }
  var evs = (d.events || []).filter(function (e) { return !isTestUser(e.by) && (!only || e.src === 'kd'); });
  if (only) KDH.src = 'kd';
  if (!evs.length) { el.innerHTML = head + '<div class="small muted">' + (only ? 'ยังไม่มีประวัติรับเข้า / จ่ายออกของช่องนี้ใน Kingdee' : 'ยังไม่มีประวัติรับเข้า / จ่ายออกของช่องนี้ในแอป') + '</div>'; return; }
  var parts = {}; evs.forEach(function (e) { parts[e.part] = (parts[e.part] || 0) + 1; });
  var pk = Object.keys(parts).sort();
  var nKd = evs.filter(function (e) { return e.src === 'kd'; }).length, nApp = evs.length - nKd;
  var list = evs.filter(function (e) { return (!KDH.part || e.part === KDH.part) && (!KDH.src || (KDH.src === 'kd') === (e.src === 'kd')); });
  var sum = { in: [], out: [] }, sumK = { in: [], out: [] };
  list.forEach(function (e) { (e.src === 'kd' ? sumK : sum)[e.kind].push(e); });
  function sumLine(ic, t, x) { return ic + ' ' + t + ' 📥 รับเข้า <b>' + x.in.length + '</b> ครั้ง' + (x.in.length ? ' · ' + esc(findQtyText(x.in)) : '') +
      ' &nbsp; 📤 จ่ายออก <b>' + x.out.length + '</b> ครั้ง' + (x.out.length ? ' · ' + esc(findQtyText(x.out)) : ''); }
  var lim = KDH.all ? 999 : 15;
  var inCell = !!el.closest('.cell-histd'), undoSeen = {}; // ปุ่มยกเลิกการเอาออก เฉพาะหน้าต่างช่องในผัง · กล่องละปุ่มเดียว (เอาออกครั้งล่าสุด)
  function noteOf(e) {
    var n = [];
    if (e.src === 'kd') return e.ev === 'move' ? (e.kind === 'in' ? 'ย้ายมาจาก ' + e.from : 'ย้ายไป ' + e.to) : e.kind === 'in' ? 'ยอด Kingdee เพิ่ม' : 'ยอด Kingdee ลด';
    if (e.ev === 'move') n.push(e.kind === 'in' ? 'ย้ายมาจาก ' + e.from : 'ย้ายไป ' + e.to);
    else if (e.ev === 'out_undo') n.push('ยกเลิกการเอาออก');
    else if (e.ev === 'create') n.push(e.dev === 'นับสต๊อก' ? 'โอนจากยอดนับสต๊อก' : 'สแกนรับเข้า');
    else if (e.ev === 'out_part') n.push('เอาออกบางส่วน');
    if (e.note && e.ev !== 'create') n.push(e.note.replace(/ · เอาออก [0-9.]+ .*$/, ''));
    return n.join(' · ');
  }
  el.innerHTML = head +
    (pk.length > 1 ? '<div class="kdh-chips"><button type="button" class="chip' + (KDH.part ? '' : ' on') + '" data-kdhp="">ทั้งหมด</button>' +
      pk.map(function (p) { return '<button type="button" class="chip' + (KDH.part === p ? ' on' : '') + '" data-kdhp="' + esc(p) + '">' + esc(p) + ' <span class="muted">' + parts[p] + '</span></button>'; }).join('') + '</div>' : '') +
    (only ? '' : '<div class="kdh-chips">' + [['', 'ทั้งหมด', evs.length], ['app', '📱 แอป', nApp], ['kd', '🏢 Kingdee', nKd]].map(function (o) {
      return '<button type="button" class="chip' + (KDH.src === o[0] ? ' on' : '') + '" data-kdhs="' + o[0] + '">' + o[1] + ' <span class="muted">' + o[2] + '</span></button>'; }).join('') + '</div>') +
    '<div class="small kdh-sum">' + (KDH.src !== 'kd' ? '<div>' + sumLine('📱', 'แอป:', sum) + '</div>' : '') + (KDH.src !== 'app' ? '<div>' + sumLine('🏢', 'Kingdee:', sumK) + '</div>' : '') + '</div>' +
    '<table class="kdh-tbl"><tbody>' + list.slice(0, lim).map(function (e) {
      var q = e.qty === '' ? 'ไม่ระบุ' : (e.kind === 'in' ? '+' : '−') + kdFmt(e.qty);
      var kd = e.src === 'kd';
      return '<tr class="kdh-' + e.kind + (kd ? ' kdh-kd' : '') + '"><td class="kdh-ico">' + (e.kind === 'in' ? '📥' : '📤') + '</td>' +
        '<td><span class="kdh-src ' + (kd ? 'kd' : 'app') + '">' + (kd ? 'Kingdee' : 'แอป') + '</span> <span class="kd-when">' + esc(fmtWhen(e.at)) + '</span>' + (e.part ? '<br><b>' + esc(e.part) + '</b>' : '') + (e.lot ? ' <span class="small muted">Lot ' + esc(e.lot) + '</span>' : '') +
          (function () { if (!e.part) return ''; var ns = partNameSpec(e.part), sp = kdSpecOf(e.part) || ns[1]; // รหัส + Spec + ชื่อ ทุกแถว (ไม่ใช่แค่ Lot)
            return (sp ? '<br><span class="kd-spec">' + esc(sp) + '</span>' : '') + (ns[0] ? (sp ? ' ' : '<br>') + '<span class="small muted">' + esc(ns[0]) + '</span>' : ''); })() +
          '<br><span class="small muted">' + esc(noteOf(e)) + (e.by ? ' · 👤 ' + esc(e.by) : '') + '</span>' +
          (inCell && !kd && e.ev === 'out' && e.st === 'out' && e.id && !undoSeen[e.id] && (undoSeen[e.id] = 1) ? '<br><button type="button" class="btn small warn" data-kdhundo="' + esc(e.id) + '">↩️ ยกเลิกการเอาออก</button>' : '') + '</td>' +
        '<td class="num kdh-q"><b>' + q + '</b> <span class="small muted">' + esc(e.unit) + '</span></td></tr>';
    }).join('') + '</tbody></table>' +
    (list.length > lim ? '<button type="button" class="btn small" id="kdhMore">ดูทั้งหมด ' + list.length + ' รายการ</button>' : '') +
    (d.total > (d.events || []).length ? '<div class="small muted">แสดงล่าสุด ' + d.events.length + ' จาก ' + d.total + ' รายการ</div>' : '');
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdhs]'), function (b) { b.onclick = function () { KDH.src = b.getAttribute('data-kdhs'); KDH.all = false; drawKdHist(code, d); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdhp]'), function (b) { b.onclick = function () { KDH.part = b.getAttribute('data-kdhp'); KDH.all = false; drawKdHist(code, d); }; });
  if ($('kdhMore')) $('kdhMore').onclick = function () { KDH.all = true; drawKdHist(code, d); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdhundo]'), function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-kdhundo'); b.disabled = true; b.textContent = 'กำลังโหลด…';
      api('getTimeline', id).then(function (t) {
        var r = t.record;
        if (!r || r.status !== 'out') { toast('กล่องนี้ไม่ได้อยู่ในสถานะเอาออกแล้ว', 3000); delete KDH.cache[code]; openMapCell(code); return; }
        var back = function () { openMapCell(code); }; back.back = back;
        openUndoOutModal(r, function () { delete KDH.cache[code]; delete CELL_CACHE[code]; openMapCell(code); });
        // ปุ่ม "ยกเลิก" ในหน้าต่างยืนยัน → กลับหน้าช่อง
        if ($('mCancel')) $('mCancel').onclick = back;
      }, function (err) { b.disabled = false; b.textContent = '↩️ ยกเลิกการเอาออก'; toast(err.message, 3500); });
    };
  });
}
// หน้าสแกนนับสต๊อก: ตารางยอดแยกตาม "ครั้งที่นับ" (1, 2, 3 ...) ของช่องนี้ + ใครนับ / ใครกดปิด
// สูตรกล่อง เช่น 3 กล่อง 1000 + 1 กล่อง 741 → "(3×1000+741)" (แบบเดียวกับ H9: กล่อง × ชิ้น + เศษ)
function kdBoxFormula(c) {
  var qs = c.qs || [], fs = c.fs || []; if (!qs.length && !fs.length) return '';
  var g = {}; qs.forEach(function (q) { g[q] = (g[q] || 0) + 1; });
  var ks = Object.keys(g).map(Number).sort(function (a, b) { return g[b] - g[a] || b - a; });
  var f = fs.concat(ks.map(function (q) { return g[q] > 1 ? g[q] + '×' + q : String(q); })).join('+');
  var show = fs.length || qs.length > 1; // พิมพ์สูตรเอง (แบบ H9) หรือสแกนหลายกล่อง
  return '<br><span class="small muted">' + (show ? '(' + esc(f) + ') · ' : '') + c.n + ' รายการ' + (c.noQty ? ' · ไม่ระบุจำนวน ' + c.noQty : '') + '</span>';
}
// เปิดช่องที่กด "นับเสร็จ" ไปแล้วกลับมา (ยกเลิกการปิดครั้งล่าสุด) · คนที่ปิดเองกดได้เลย · คนอื่นต้องใส่รหัสแอดมิน
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest && e.target.closest('[data-reopen]');
  if (t) { e.preventDefault(); kdReopenLast(t.getAttribute('data-reopen')); }
  var sp = e.target && e.target.closest && e.target.closest('[data-splitpass]');
  if (sp) { e.preventDefault(); kdSplitPass(sp.getAttribute('data-splitpass')); return; }
  var td = e.target && e.target.closest && e.target.closest('[data-admdel]');
  if (td) { e.preventDefault(); var dp = td.getAttribute('data-admdel').split('|'); kdAdminDelete(dp[0], Number(dp[1])); }
  var te = e.target && e.target.closest && e.target.closest('[data-admedit]');
  if (te) { e.preventDefault(); var ep = te.getAttribute('data-admedit').split('|'); kdAdminEdit(ep[0], Number(ep[1])); return; }
  var ta = e.target && e.target.closest && e.target.closest('[data-adopt]');
  if (ta) { e.preventDefault(); var ap = ta.getAttribute('data-adopt').split('|'); kdAdopt(ap[0], Number(ap[1])); }
  var tx = e.target && e.target.closest && e.target.closest('[data-xfer]');
  if (tx) { e.preventDefault(); kdTransferToMap(tx.getAttribute('data-xfer')); return; }
  var tm = e.target && e.target.closest && e.target.closest('[data-admmove]');
  if (tm) { e.preventDefault(); kdAdminMoveScans(tm.getAttribute('data-admmove')); return; }
  var tp = e.target && e.target.closest && e.target.closest('[data-cphotos]');
  if (tp) { e.preventDefault(); openCountPhotos(tp.getAttribute('data-cphotos').split(',')); }
});
// แอดมินเลือกว่าจะยึดยอดครั้งที่ไหนเป็นยอดจริงของช่อง/กอง (เมื่อแต่ละครั้งไม่ตรงกัน) · ใส่รหัสแอดมิน · ยึดซ้ำครั้งเดิม = ยกเลิก
// แอดมินลบยอดที่ผู้นับบันทึกไว้ (ของครั้งที่ N ในช่อง/กอง) · เลือกรายการได้ · ต้องใส่หมายเหตุ + รหัสแอดมิน
// แอดมิน: ผู้นับ 2 คนบันทึกซ้อนกันในครั้งที่ 1 (คนแรกยังไม่ปิด) → ย้ายคนที่ 2 ไปเป็นครั้งที่ 2 · ดูตัวอย่างก่อนยืนยัน
function kdSplitPass(loc) {
  if (!S.user) { openUserModal(); return; }
  var names = [];
  stockAllRawItems().forEach(function (it) { if (it.loc === loc && it.pass === 1 && !isTestUser(it.by) && it.by && names.indexOf(it.by) < 0) names.push(it.by); });
  if (names.length < 2) { toast('ครั้งที่ 1 ของช่องนี้มีผู้นับคนเดียว', 3000); return; }
  openModal('<h3>↪ แยกผู้นับเป็นครั้งที่ 2</h3>' +
    '<p class="small">' + esc(virtName(loc)) + ' · ครั้งที่ 1 มีผู้นับ <b>' + names.map(esc).join(', ') + '</b> บันทึกซ้อนกัน<br>เลือกคนที่จะ <b>ย้ายไปเป็นครั้งที่ 2</b> (ยอดครั้งที่ 1 จะเหลือของคนอื่น)</p>' +
    names.map(function (n, i) { return '<label class="radio"><input type="radio" name="spWho" value="' + esc(n) + '"' + (i === names.length - 1 ? ' checked' : '') + '> ย้าย <b>' + esc(n) + '</b></label>'; }).join('') +
    '<label class="radio"><input type="radio" name="spScope" value="loc" checked> เฉพาะช่องนี้</label>' +
    '<label class="radio"><input type="radio" name="spScope" value="all"> ทุกช่องในรอบนี้ที่คนนี้บันทึกซ้อนกับคนอื่น</label>' +
    '<div id="spPrev" class="small muted"></div>' +
    '<label>🔒 รหัสแอดมิน</label><input id="spPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="spOk">ดูตัวอย่าง</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  var stage = 0;
  function args(apply) {
    var who = (document.querySelector('input[name=spWho]:checked') || {}).value, sc = (document.querySelector('input[name=spScope]:checked') || {}).value;
    return { who: who, loc: sc === 'all' ? '' : loc, apply: apply };
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name=spWho],input[name=spScope]'), function (x) { x.onchange = function () { stage = 0; $('spOk').textContent = 'ดูตัวอย่าง'; $('spPrev').textContent = ''; }; });
  $('spOk').onclick = function () {
    var pin = $('spPin').value.trim(); if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('spPin').focus(); return; }
    var b = this; b.disabled = true;
    var apply = stage === 1;
    api('adminSplitPass', args(apply), S.user, pin).then(function (res) {
      b.disabled = false;
      var n = (res.locs || []).length;
      if (apply) {
        closeModal(); if (res.countState) setKdCount(res.countState);
        loadCountScans(true); kdRefreshViews(); try { renderStockTags(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ }
        toast('ย้ายแล้ว ' + n + ' ช่อง', 3500); return;
      }
      if (!n) { $('spPrev').innerHTML = '⚠ ไม่มีช่องที่ต้องย้าย' + ((res.skipped || []).length ? ' (ข้าม ' + res.skipped.length + ' ช่อง: ' + res.skipped.map(function (x) { return esc(x.loc) + ' ' + esc(x.why); }).join(', ') + ')' : ''); return; }
      $('spPrev').innerHTML = '<b>จะย้าย ' + n + ' ช่อง</b> (ผู้นับ ' + esc(res.who) + ' → ครั้งที่ 2):<br>' + res.locs.slice(0, 40).map(function (x) {
        return esc(x.loc) + ' · ย้าย ' + x.moved + ' รายการ · ครั้งที่ 1 เหลือของ ' + esc(x.others.join(', ')) + (x.closePass2 ? ' · ปิดครั้งที่ 2 ให้' : '');
      }).join('<br>') + (n > 40 ? '<br>… อีก ' + (n - 40) + ' ช่อง' : '') + ((res.skipped || []).length ? '<br>ข้าม ' + res.skipped.length + ' ช่อง (มีครั้งที่ 2 อยู่แล้ว)' : '');
      stage = 1; b.textContent = '✔ ยืนยันย้าย ' + n + ' ช่อง';
    }, function (err) { b.disabled = false; beep(false); toast(err.message, 3500); $('spPin').value = ''; });
  };
}
function kdAdminDelete(loc, pass) {
  if (!S.user) { openUserModal(); return; }
  var items = stockAllRawItems().filter(function (it) { return it.loc === loc && it.pass === pass && !isTestUser(it.by); });
  var ok = items.filter(function (it) { return it.id && !it.pending; });
  if (!ok.length) { toast('ไม่มีรายการที่บันทึกในระบบให้ลบ (รายการรอส่งให้ลบจากเครื่องผู้นับ)', 3500); return; }
  openModal('<h3>🗑 แอดมินลบยอด</h3>' +
    '<p>' + esc(virtName(loc)) + ' · <b>' + esc(kdPassText(pass)) + '</b><br><span class="small muted">เลือกรายการที่จะลบ (ข้อมูลยังเก็บในชีตเป็น "ลบ" ตรวจย้อนหลังได้)</span></p>' +
    '<div class="adm-del-list">' + ok.map(function (it, i) {
      return '<label class="radio"><input type="checkbox" class="admChk" value="' + esc(it.id) + '" checked> <b>' + esc(it.part) + '</b>' + (it.lot ? ' · ' + esc(it.lot) : '') + ' · ' + kdFmt(kdNum(it.qty)) + ' ' + esc(it.unit || '') + ' <span class="small muted">👤 ' + esc(it.by) + '</span></label>';
    }).join('') + '</div>' +
    '<label>📝 หมายเหตุ (จำเป็น)</label><input id="admNote" class="field" maxlength="150" placeholder="เช่น นับผิดช่อง / ยอดผิดชัดเจน">' +
    '<label>🔒 รหัสแอดมิน</label><input id="admPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn danger" id="admOk">🗑 ยืนยันลบ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('admOk').onclick = function () {
    var ids = Array.prototype.map.call(document.querySelectorAll('.admChk:checked'), function (x) { return x.value; });
    var note = $('admNote').value.trim(), pin = $('admPin').value.trim();
    if (!ids.length) { toast('ยังไม่ได้เลือกรายการ'); return; }
    if (!note) { toast('กรุณาใส่หมายเหตุ'); $('admNote').focus(); return; }
    if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('admPin').focus(); return; }
    var b = this; b.disabled = true; b.textContent = 'กำลังลบ…';
    api('adminDeleteCountScans', ids, S.user, pin, note).then(function (res) {
      closeModal(); if (res && res.countState) setKdCount(res.countState);
      countMarkDeleted(ids); loadCountScans(true); kdRefreshViews(); try { renderStockTags(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ }
      toast('แอดมินลบแล้ว ' + (res && res.deleted != null ? res.deleted : ids.length) + ' รายการ' + (res && res.already ? ' · ⚠ อีก ' + res.already + ' รายการเคยลบไปแล้ว (ไม่ลบซ้ำ)' : ''), 4500);
    }, function (err) { b.disabled = false; b.textContent = '🗑 ยืนยันลบ'; beep(false); toast(err.message, 3500); $('admPin').value = ''; });
  };
}
// แอดมินแก้ยอดที่ผู้นับบันทึกไว้แล้ว (ของครั้งที่ N ในช่อง/กอง) · แก้ได้หลายรายการ · ต้องใส่หมายเหตุ + รหัสแอดมิน · ยอดเดิมเก็บไว้ในชีต
function kdAdminEdit(loc, pass) {
  if (!S.user) { openUserModal(); return; }
  var ok = stockAllRawItems().filter(function (it) { return it.loc === loc && it.pass === pass && !isTestUser(it.by) && it.id && !it.pending; });
  if (!ok.length) { toast('ไม่มีรายการที่บันทึกในระบบให้แก้ (รายการรอส่งให้แก้จากเครื่องผู้นับ)', 3500); return; }
  openModal('<h3>✏️ แอดมินแก้ยอด / รหัส</h3>' +
    '<p>' + esc(virtName(loc)) + ' · <b>' + esc(kdPassText(pass)) + '</b><br><span class="small muted">แก้ตัวเลข หรือเลือกรหัส Material ใหม่ (ค่าเดิมยังเก็บในชีต ตรวจย้อนหลังได้)</span></p>' +
    '<div class="adm-del-list">' + ok.map(function (it) {
      var ns = partNameSpec(it.part);
      return '<div class="adm-edit-row"><div><b>' + esc(it.part) + '</b>' + (ns[0] ? ' <span class="small">' + esc(ns[0]) + '</span>' : '') + (ns[1] ? ' <span class="small muted">' + esc(ns[1]) + '</span>' : '') + (it.lot ? ' · ' + esc(it.lot) : '') + ' <span class="small muted">👤 ' + esc(it.by) + ' · ตอนนี้ ' + kdFmt(kdNum(it.qty)) + ' ' + esc(it.unit || '') + '</span></div>' +
        '<div class="adm-edit-f"><label class="small">รหัส Material</label><div class="ac-wrap"><input class="field admPart" autocomplete="off" autocapitalize="characters" spellcheck="false" data-id="' + esc(it.id) + '" data-old="' + esc(it.part) + '" value="' + esc(it.part) + '">' +
          '<div class="ac-list hidden admPartSug"></div></div><div class="small muted admPartInfo"></div></div>' +
        '<div class="adm-edit-f"><label class="small">จำนวน</label><input class="field admQty" type="number" inputmode="decimal" min="0" step="any" data-id="' + esc(it.id) + '" data-old="' + esc(String(kdNum(it.qty))) + '" value="' + esc(String(kdNum(it.qty))) + '"></div></div>';
    }).join('') + '</div>' +
    '<label>📝 หมายเหตุ (จำเป็น)</label><input id="aeNote" class="field" maxlength="150" placeholder="เช่น ตรวจนับซ้ำแล้ว ยอดจริง / กรอกผิด">' +
    '<label>🔒 รหัสแอดมิน</label><input id="aePin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="aeOk">✔ บันทึกยอดใหม่</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  // ช่องรหัส Material: พิมพ์บางส่วน / Spec / ชื่อ → เลือกจากรายการ (BOM / Kingdee / Planner)
  Array.prototype.forEach.call(document.querySelectorAll('.admPart'), function (inp) {
    var box = inp.parentNode.querySelector('.admPartSug'), info = inp.parentNode.parentNode.querySelector('.admPartInfo');
    function showInfo() {
      var v = inp.value.trim().toUpperCase(), ns = partNameSpec(v), ch = v !== String(inp.getAttribute('data-old')).toUpperCase();
      info.innerHTML = !v ? '<span class="err-text">ใส่รหัส</span>' : !ch ? '' : (partKnown(v) ? '✅ ' + esc(ns.filter(String).join(' · ') || 'มีในระบบ') : '<span class="err-text">⚠ ไม่พบรหัสนี้ใน BOM / Kingdee</span>') + ' · เดิม ' + esc(inp.getAttribute('data-old'));
      inp.classList.toggle('adm-changed', ch);
    }
    function sug() {
      var list = suggestParts(inp.value, 8);
      if (!list.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
      var q = inp.value;
      box.innerHTML = list.map(function (c) { var ns = partNameSpec(c); return '<button type="button" class="ac-item" data-pc="' + esc(c) + '"><span class="ac-code">' + markQ(c, q) + '</span>' + (ns[0] ? '<span class="ac-name">' + markQ(ns[0], q) + '</span>' : '') + (ns[1] ? '<span class="ac-spec">' + markQ(ns[1], q) + '</span>' : '') + '</button>'; }).join('');
      box.classList.remove('hidden');
      Array.prototype.forEach.call(box.querySelectorAll('[data-pc]'), function (b) {
        b.onmousedown = function (e) { e.preventDefault(); };
        b.onclick = function () { inp.value = b.getAttribute('data-pc'); box.classList.add('hidden'); showInfo(); };
      });
    }
    inp.oninput = function () { sug(); showInfo(); };
    inp.onfocus = function () { if (inp.value.trim() !== inp.getAttribute('data-old')) sug(); };
    inp.onblur = function () { setTimeout(function () { box.classList.add('hidden'); }, 150); inp.value = inp.value.trim().toUpperCase(); showInfo(); };
  });
  $('aeOk').onclick = function () {
    var edits = [], bad = false, byId = {}, unknown = [];
    function ed(id) { if (!byId[id]) { byId[id] = { id: id }; edits.push(byId[id]); } return byId[id]; }
    Array.prototype.forEach.call(document.querySelectorAll('.admQty'), function (x) {
      var v = x.value.trim(), q = Number(v);
      if (v === '' || !isFinite(q) || q < 0) { bad = true; x.focus(); return; }
      if (q !== Number(x.getAttribute('data-old'))) ed(x.getAttribute('data-id')).qty = q;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.admPart'), function (x) {
      var v = x.value.trim().toUpperCase();
      if (!v) { bad = true; x.focus(); return; }
      if (v !== String(x.getAttribute('data-old')).toUpperCase()) { ed(x.getAttribute('data-id')).part = v; if (!partKnown(v)) unknown.push(v); }
    });
    var note = $('aeNote').value.trim(), pin = $('aePin').value.trim();
    if (bad) { toast('จำนวน / รหัสไม่ถูกต้อง'); return; }
    if (!edits.length) { toast('ยังไม่ได้แก้รายการไหน'); return; }
    if (unknown.length && !this.getAttribute('data-sure')) { this.setAttribute('data-sure', '1'); beep(false); toast('⚠ ไม่พบรหัส ' + unknown.join(', ') + ' ใน BOM / Kingdee — กดบันทึกอีกครั้งถ้ายืนยัน', 5000); return; }
    if (!note) { toast('กรุณาใส่หมายเหตุ'); $('aeNote').focus(); return; }
    if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('aePin').focus(); return; }
    var b = this; b.disabled = true; b.textContent = 'กำลังบันทึก…';
    api('adminEditCountScans', edits, S.user, pin, note).then(function (res) {
      closeModal();
      loadCountScans(true); kdRefreshViews(); try { renderStockTags(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ }
      toast('แอดมินแก้แล้ว ' + ((res && res.edited) || edits.length) + ' รายการ', 3500);
    }, function (err) { b.disabled = false; b.textContent = '✔ บันทึกยอดใหม่'; beep(false); toast(err.message, 3500); $('aePin').value = ''; });
  };
}
function kdAdopt(loc, pass) {
  if (!S.user) { openUserModal(); return; }
  var cur = (((KD.count || {}).adopt || {})[loc] || [])[0] || 0, cancel = cur === pass;
  openModal('<h3>📌 ' + (cancel ? 'ยกเลิกการยึดยอด' : 'ยึดยอดครั้งที่ ' + pass) + '</h3>' +
    '<p>' + esc(virtName(loc)) + '<br>' + (cancel ? 'กลับไปใช้การตัดสินแบบปกติ (เทียบกันเอง/Kingdee)' : (kdLive() && !isTagLoc(loc) ? 'ใช้ยอด<b>ครั้งที่ ' + pass + '</b> ไปเทียบกับยอด Kingdee (โหมด Kingdee จริง: ตรงถึงจะขึ้นเขียว)' : 'ใช้ยอด<b>ครั้งที่ ' + pass + '</b> เป็นยอดจริงของที่นี่ แล้วถือว่าจบ (ไม่ต้องนับซ้ำ)')) + '</p>' +
    '<label>🔒 รหัสแอดมิน</label><input id="adPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="adOk">' + (cancel ? 'ยกเลิกการยึด' : 'ยึดยอดนี้') + '</button><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  $('adOk').onclick = function () {
    var pin = $('adPin').value.trim(); if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('adPin').focus(); return; }
    var b = this; b.disabled = true;
    api('setCountAdopt', loc, cancel ? 0 : pass, S.user, pin).then(function (d) {
      setKdCount(d); closeModal(); kdRefreshViews(); try { renderStockTags(); renderKdLoc(); } catch (e) { /* ไม่อยู่หน้านี้ */ } toast(cancel ? 'ยกเลิกการยึดยอดแล้ว' : 'ยึดยอดครั้งที่ ' + pass + ' แล้ว');
    }, function (err) { b.disabled = false; beep(false); toast(err.message, 3000); $('adPin').value = ''; });
  };
}
function kdReopenLast(loc) {
  if (!S.user) { openUserModal(); return; }
  var cnt = KD.count || {}, m1 = (cnt.marks || {})[loc], m2 = (cnt.marks2 || {})[loc] || [];
  if (!m1) { toast('ช่องนี้ยังไม่ได้ปิด'); return; }
  var last = m2.length ? m2[m2.length - 1] : m1, n = m2.length + 1, mine = String(last[1] || '').trim().toLowerCase() === String(S.user).trim().toLowerCase();
  openModal('<h3>🔓 เปิด ' + esc(loc) + ' กลับ?</h3>' +
    '<p>ยกเลิกการปิด <b>ครั้งที่ ' + n + '</b> (ปิดโดย <b>' + esc(last[1] || '-') + '</b> · ' + esc(fmtWhen(last[0])) + ')<br>ช่องจะกลับเป็น <b>' + esc(kdPassText(n)) + '</b> ยังไม่ปิด — รายการที่สแกนไว้ยังอยู่ ต้องกด "นับเสร็จ" ใหม่</p>' +
    (mine ? '' : '<label>รหัสแอดมิน <span class="small muted">(คุณไม่ใช่คนที่ปิดครั้งนี้)</span></label><input id="roPin" class="field" type="password" inputmode="numeric" autocomplete="off">') +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn danger" id="mOk">🔓 เปิดกลับ</button></div>');
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    if (!mine && $('roPin').value.trim() !== ADMIN_PIN) { beep(false); toast('รหัสแอดมินไม่ถูกต้อง', 2500); $('roPin').value = ''; $('roPin').focus(); return; }
    var btn = this; btn.disabled = true; btn.textContent = 'กำลังเปิด…';
    api('markBinCounted', loc, false, S.user + (mine ? '' : ' (แอดมิน)'), n > 1 ? 2 : 1).then(function (d) {
      setKdCount(d); closeModal(); kdRefreshViews();
      toast('🔓 เปิด ' + loc + ' ครั้งที่ ' + n + ' กลับแล้ว — นับต่อแล้วกด "นับเสร็จ" ใหม่', 3500);
    }, function (err) { btn.disabled = false; btn.textContent = '🔓 เปิดกลับ'; toast(err.message, 3000); });
  };
}
// ดูรูปแนบของรายการนับ (ตาราง "ยอดที่นับแต่ละครั้ง"): ดึงรหัสรูปของ scan_id จากเซิร์ฟเวอร์ แล้วโหลดรูปมาแสดง (ดูอย่างเดียว) · แตะรูปเพื่อซูม
var cpCache = {}; // รหัสรูปของ scan_id จากเซิร์ฟเวอร์ (จำไว้ในหน่วยความจำ) → กด "กลับ" จากดูรูปแล้วแสดงทันที ไม่ต้องรอโหลดใหม่
function openCountPhotos(scanIds) {
  var back = function () { openCountPhotos(scanIds); }, key = scanIds.join('|'), c = cpCache[key];
  openModal('<h3>🖼 รูปแนบ <span class="muted small" id="cpCount"></span></h3><div id="cpBody" class="muted small">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  var body = $('cpBody'), shown = '';
  function render(srv) {
    if ($('cpBody') !== body) return; // ปิด/เปลี่ยนหน้าไปแล้ว
    var local = []; scanIds.forEach(function (id) { photosFor(id, null).forEach(function (pid) { local.push([pid, id]); }); });
    var seen = {}, list = [];
    local.concat(srv).forEach(function (x) { if (!seen[x[0]]) { seen[x[0]] = 1; list.push(x); } });
    var sig = JSON.stringify(list); if (sig === shown) return; shown = sig;
    $('cpCount').textContent = '(' + list.length + ' รูป)';
    if (!list.length) { body.className = 'muted small'; body.textContent = 'ยังไม่มีรูป'; return; }
    body.className = '';
    body.innerHTML = '<div class="photo-grid">' + list.map(function (x) { return '<div class="photo"><img data-pid="' + esc(x[0]) + '" data-sid="' + esc(x[1]) + '" alt="">' + (isPhotoPending(x[0]) ? '<span class="ptag">รอส่ง</span>' : '') + '</div>'; }).join('') + '</div>';
    Array.prototype.forEach.call(body.querySelectorAll('img[data-pid]'), function (img) {
      var pid = img.getAttribute('data-pid');
      if (S.photoCache[pid]) img.src = S.photoCache[pid];
      else {
        img.classList.add('loading');
        loadPhoto(pid).then(function (data) { img.classList.remove('loading'); if (data) img.src = data; },
          function () { img.classList.remove('loading'); img.alt = 'โหลดไม่ได้'; });
      }
      img.onclick = function () { if (img.src) viewPhoto(img.src, img.getAttribute('data-sid'), null, back); };
    });
  }
  if (c) render(c.list);
  if (c && Date.now() - c.at < 120000) return; // เพิ่งโหลดมา ไม่ต้องถามเซิร์ฟเวอร์ซ้ำ
  api('getScanPhotos', scanIds).then(function (d) {
    var srv = Object.keys(d.photos || {}).reduce(function (a, sid) { return a.concat((d.photos[sid] || []).map(function (pid) { return [pid, sid]; })); }, []);
    cpCache[key] = { at: Date.now(), list: srv };
    render(srv);
  }, function (err) {
    if (c) return; // ยังมีรายการเดิมให้ดู
    if ($('cpBody') === body) body.textContent = 'โหลดรูปไม่ได้: ' + (err && err.message || err) + (/action|unknown|ไม่รู้จัก/i.test(String(err && err.message)) ? ' (เซิร์ฟเวอร์ยังไม่อัปเดต)' : '');
  });
}
// ===== สรุปความแม่นยำการนับรายคน =====
// อ้างอิงเฉพาะช่องที่ "ยืนยันตรงแล้ว" (กดนับเสร็จ + ตรงกับเกณฑ์ที่เลือก) · ยอดอ้างอิง = ยอดของครั้งสุดท้ายที่ปิดช่อง (ซึ่งตรงแล้ว)
// ทุกบรรทัด (ช่อง × ครั้งที่นับ × รหัส/Lot) ที่คนนับต่างจากยอดอ้างอิง = นับผิด 1 ครั้ง · diff = ยอดที่นับ − ยอดที่ถูก (ติดลบ = นับขาด)
function kdAccuracy() {
  var x = kdCompute(), lot = KD.mode === 'lot', per = {}, bins = 0;
  function kk(part, l) { return lot ? part + '|' + l : part; }
  var byLoc = {};
  stockAllRawItems().forEach(function (it) {
    if (isTestUser(it.by) || !it.by || isVirtLoc(it.loc)) return;
    var b = x.bins[it.loc]; if (!b || b.st !== 'match' || !b.marked) return;      // เฉพาะช่องที่ยืนยันตรงแล้ว
    var q = kdNum(it.qty); if (q == null) return;
    var L = byLoc[it.loc] || (byLoc[it.loc] = { maxP: 0, p: {} });
    var key = kk(it.part, it.lot), P = L.p[it.pass] || (L.p[it.pass] = {}), K = P[key] || (P[key] = { part: it.part, lot: it.lot, unit: it.unit || '', q: 0, by: {} });
    K.q += q; K.by[it.by] = (K.by[it.by] || 0) + q;
    if (it.pass > L.maxP) L.maxP = it.pass;
  });
  Object.keys(byLoc).sort().forEach(function (loc) {
    var L = byLoc[loc], ref = L.p[L.maxP] || {}; bins++;
    Object.keys(L.p).forEach(function (pn) {
      var P = L.p[pn], keys = {}; Object.keys(P).forEach(function (k) { keys[k] = 1; }); Object.keys(ref).forEach(function (k) { keys[k] = 1; });
      var people = {}; Object.keys(P).forEach(function (k) { Object.keys(P[k].by).forEach(function (n) { people[n] = 1; }); });
      Object.keys(keys).forEach(function (k) {
        var c = P[k], r = ref[k], cq = c ? c.q : 0, rq = r ? r.q : 0, ok = kdQtyEq(rq, cq) || (rq === 0 && cq === 0);
        var who = c ? Object.keys(c.by) : Object.keys(people);   // รหัสที่ไม่ได้บันทึกเลย (นับตก) → โทษทุกคนที่นับครั้งนั้นในช่อง
        who.forEach(function (n) {
          var o = per[n] || (per[n] = { name: n, lines: 0, wrong: 0, abs: 0, inc: [] });
          o.lines++;
          if (!ok) { o.wrong++; o.abs += Math.abs(cq - rq); o.inc.push({ loc: loc, pass: Number(pn), part: (c || r).part, lot: (c || r).lot, unit: (c || r).unit, counted: cq, right: rq, diff: cq - rq, shared: who.length > 1 }); }
        });
      });
    });
  });
  var list = Object.keys(per).map(function (n) { return per[n]; }).sort(function (a, b) { return b.wrong - a.wrong || b.abs - a.abs; });
  return { list: list, bins: bins };
}
function kdAccuracyModal() {
  var A = kdAccuracy();
  function fq(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + kdFmt(Math.abs(n)); }
  var body = !A.list.length ? '<p class="muted">ยังไม่มีช่องที่ยืนยันตรงแล้ว จึงยังสรุปไม่ได้</p>' :
    '<div class="kd-scroll"><table class="kd-table"><thead><tr><th>คนนับ</th><th class="num">ตรวจ<br>(บรรทัด)</th><th class="num">นับผิด<br>(ครั้ง)</th><th class="num">ผิด %</th><th class="num">diff รวม<br>(ค่าสัมบูรณ์)</th></tr></thead><tbody>' +
    A.list.map(function (o) {
      return '<tr><td><b>👤 ' + esc(o.name) + '</b></td><td class="num">' + o.lines + '</td><td class="num"><b' + (o.wrong ? ' style="color:#c62f2f"' : '') + '>' + o.wrong + '</b></td><td class="num">' + (o.lines ? Math.round(o.wrong / o.lines * 1000) / 10 : 0) + '%</td><td class="num">' + (o.wrong ? kdFmt(o.abs) : '—') + '</td></tr>' +
        (o.inc.length ? '<tr><td colspan="5" class="small"><details><summary>ดูรายการที่ผิด (' + o.inc.length + ')</summary>' +
          o.inc.map(function (i) { return '<div>• ' + esc(i.loc) + ' · ครั้งที่ ' + i.pass + ' · <b>' + esc(i.part) + '</b>' + (i.lot ? ' Lot ' + esc(i.lot) : '') + ' — นับ ' + kdFmt(i.counted) + ' ถูก ' + kdFmt(i.right) + ' <b style="color:#c62f2f">diff ' + fq(i.diff) + '</b> ' + esc(i.unit) + (i.shared ? ' <span class="muted">(นับร่วมกับคนอื่น)</span>' : '') + '</div>'; }).join('') +
          '</details></td></tr>' : '');
    }).join('') + '</tbody></table></div>';
  openModal('<h3>📊 สรุปความแม่นยำการนับรายคน</h3>' +
    '<p class="small muted">อิงจาก <b>' + A.bins + '</b> ช่องที่ยืนยันตรงแล้ว · ยอดถูก = ยอดของครั้งสุดท้ายที่ปิดช่อง · diff = ยอดที่นับ − ยอดที่ถูก (ติดลบ = นับขาด)</p>' + body +
    '<div class="actions"><button class="btn primary" id="mOk">ปิด</button></div>');
  if ($('mOk')) $('mOk').onclick = closeModal;
}
// เวลาที่นับของช่องในตาราง "ยอดที่นับแต่ละครั้ง": วันนี้แสดงแค่ HH:mm · วันอื่นแสดง d/M HH:mm · สแกนหลายครั้งคนละเวลา = ช่วงเวลา
function kdCntTimeHtml(c) {
  if (!c || !c.t0) return '';
  function f(t, d0) { var d = t.slice(0, 10), hm = t.slice(11, 16); return d === d0 ? hm : Number(t.slice(8, 10)) + '/' + Number(t.slice(5, 7)) + ' ' + hm; }
  var td = calToday(), a = f(c.t0, td), b = c.t1 && c.t1 !== c.t0 ? f(c.t1, c.t0.slice(0, 10)) : '';
  return '<br><span class="small muted">🕒 ' + esc(a) + (b ? '–' + esc(b) : '') + '</span>';
}
// เวลา (ไทย) รูปแบบ วัน HH:MM:SS ของรายการสแกน — ใช้ใน breakdown ทีละรายการ
function bkkSec(at) {
  at = String(at || '');
  if (at.indexOf('T') < 0) return at.slice(0, 19);
  var t = Date.parse(at); if (isNaN(t)) return '';
  var d = new Date(t + 7 * 3600000);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
}
// ยอดนี้เกิดจากการบันทึกกี่ครั้ง: แจกแจงทีละรายการ (เวลา · ผู้นับ · จำนวน · Pkg) + เตือนถ้าคนเดิมบันทึกยอดเท่ากันซ้ำ (เช่น ยังไม่ปิดการนับแล้วสแกนซ้ำ)
var KD_RECS_OPEN = {};   // จำว่าผู้ใช้กางรายการไหนไว้ — หน้านี้วาดใหม่บ่อย (ซิงก์/ตัวจับเวลา) ไม่งั้นพับกลับเอง
document.addEventListener('toggle', function (e) {
  var d = e.target;
  if (d && d.classList && d.classList.contains('kd-recs') && d.getAttribute('data-rk')) KD_RECS_OPEN[d.getAttribute('data-rk')] = d.open ? 1 : 0;
}, true);
function kdRecsHtml(c, key) {
  var rs = (c && c.recs) || [];
  if (rs.length < 1) return '';
  rs = rs.slice().sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  var dup = 0;
  var lines = rs.map(function (r, i) {
    var isDup = rs.some(function (o, j) {
      if (j >= i || o.by !== r.by || o.q !== r.q) return false;
      if (r.pkg && o.pkg) return r.pkg === o.pkg;
      var a = Date.parse(String(r.at).replace(' ', 'T')), b = Date.parse(String(o.at).replace(' ', 'T'));
      return !isNaN(a) && !isNaN(b) && Math.abs(a - b) <= 120000;
    });
    if (isDup) dup++;
    return '<div class="small' + (isDup ? ' kd-dup' : '') + '">' + (i + 1) + '. ' + esc(r.at.slice(5, 19)) + ' · 👤 ' + esc(r.by || '-') + ' · <b>' + esc(r.f || (r.q == null ? '?' : kdFmt(r.q))) + '</b>' + (r.pkg ? ' · Pkg ' + esc(r.pkg) : '') + (isDup ? ' ⚠ ซ้ำกับรายการก่อนหน้า?' : '') + (r.nt ? '<div class="kd-rec-nt">📝 ' + esc(r.nt) + '</div>' : '') + (r.id && !r.pend && !KD.viewRound && adminOn() ? ' <button type="button" class="linkbtn" data-nedit="' + esc(r.id) + '">✏️ ' + (r.nt ? 'แก้หมายเหตุ' : 'ใส่หมายเหตุ') + ' (แอดมิน)</button>' : '') + '</div>';
  }).join('');
  var nNt = rs.filter(function (r) { return r.nt; }).length;
  var op = KD_RECS_OPEN[key]; if (op == null) op = dup || nNt ? 1 : 0;
  return '<details class="kd-recs" data-rk="' + esc(key || '') + '"' + (op ? ' open' : '') + '><summary class="small' + (dup ? ' kd-dup' : ' muted') + '">' + (dup ? '⚠ อาจบันทึกซ้ำ ' + dup + ' รายการ · ' : '') + 'ดูทีละรายการ (' + rs.length + ' ครั้ง' + (nNt ? ' · 📝 หมายเหตุ ' + nNt : '') + ')</summary>' + lines + '</details>';
}
// ตาราง "ยอดที่นับแต่ละครั้ง": สูงพอเห็น 5 รายการก่อนต้องเลื่อน (แถวสูงไม่เท่ากัน → วัดจริงหลังวาด) · ไม่เกิน 5 รายการ = ไม่ต้องเลื่อนในตาราง
var KD_PASS_ROWS = 5;
function kdPassFit() {
  Array.prototype.forEach.call(document.querySelectorAll('.kd-scroll.kd-pass'), function (box) {
    var tb = box.querySelector('tbody'), th = box.querySelector('thead'); if (!tb) return;
    var rows = tb.children; if (rows.length <= KD_PASS_ROWS) { box.style.maxHeight = 'none'; return; }
    var h = th ? th.offsetHeight : 0; for (var i = 0; i < KD_PASS_ROWS; i++) h += rows[i].offsetHeight;
    box.style.maxHeight = Math.max(h + 4, window.innerHeight * 0.55) + 'px';
  });
}
function kdPassHistHtml(loc) {
  if (!loc) return '';
  var BLD = stkBlindLoc(loc); // Blind count (แบบ H9): เห็นว่าครั้งไหนใครนับ แต่ยอดของคนอื่น = 🔒 ซ่อนยอด · ปุ่มแอดมินซ่อน
  var cnt = KD.count || {}, closers = [], m1 = (cnt.marks || {})[loc], m2 = (cnt.marks2 || {})[loc];
  if (m1) closers[1] = m1;
  if (Array.isArray(m2)) m2.forEach(function (m, i) { closers[i + 2] = m; });
  var rows = {}, order = [], byP = {}, maxP = closers.length - 1;
  stockAllRawItems().forEach(function (it) {
    if (it.loc !== loc || isTestUser(it.by)) return;
    var k = it.part + '|' + it.lot, r = rows[k];
    if (!r) { r = rows[k] = { part: it.part, lot: it.lot, unit: it.unit || '', q: {}, pkgs: [] }; order.push(k); }
    if (BLD && !stkMine(it)) { var hc = r.q[it.pass] || (r.q[it.pass] = { q: 0, n: 0, noQty: 0, qs: [], fs: [], pids: [], np: 0, t0: '', t1: '', recs: [] }); hc.hid = 1;
      var hb = byP[it.pass] || (byP[it.pass] = []); if (it.by && hb.indexOf(it.by) < 0) hb.push(it.by); if (it.pass > maxP) maxP = it.pass; return; }
    if (it.qr && !/^MANUAL\|/.test(it.qr)) { try { var pk = (parseQr(it.qr) || {}).pkg_ref; if (pk && r.pkgs.indexOf(pk) < 0) r.pkgs.push(pk); } catch (e) { /* QR อ่านไม่ได้ */ } }
    var q = kdNum(it.qty), c = r.q[it.pass] || (r.q[it.pass] = { q: 0, n: 0, noQty: 0, qs: [], fs: [], pids: [], np: 0, t0: '', t1: '', recs: [] });
    var at = bkkMin(it.at); if (at) { if (!c.t0 || at < c.t0) c.t0 = at; if (!c.t1 || at > c.t1) c.t1 = at; }   // เวลาที่นับ (แรกสุด–ล่าสุด)
    if (it.id && it.nph) { c.pids.push(it.id); c.np += it.nph; }
    var pkr = ''; if (it.qr && !/^MANUAL\|/.test(it.qr)) { try { pkr = (parseQr(it.qr) || {}).pkg_ref || ''; } catch (e) { /* QR อ่านไม่ได้ */ } }
    c.recs.push({ at: bkkSec(it.at), by: it.by || '', q: q, f: it.f || '', pkg: pkr, nt: String(it.nt || '').trim(), id: it.id || '', pend: !!it.pending });
    if (q == null) c.noQty++; else { c.q += q; if (it.f) c.fs.push(it.f); else c.qs.push(q); } c.n++;
    var b = byP[it.pass] || (byP[it.pass] = []); if (it.by && b.indexOf(it.by) < 0) b.push(it.by);
    if (it.pass > maxP) maxP = it.pass;
  });
  if (maxP < 1) return '';
  var ps = []; for (var i = 1; i <= maxP; i++) ps.push(i);
  // ยอดรวมทุกพาร์ทของแต่ละครั้ง (แยกตามหน่วย) → เห็น diff ระหว่างครั้งได้ทันที
  var tot = {}, totHid = {};
  order.forEach(function (k) { var r = rows[k]; Object.keys(r.q).forEach(function (p) { var c = r.q[p];
    if (c.hid) totHid[p] = 1; if (!c.n) return; var t = tot[p] || (tot[p] = {}); t[r.unit || ''] = (t[r.unit || ''] || 0) + c.q; }); });
  function totTxt(t) { return Object.keys(t || {}).sort().map(function (u) { return kdFmt(t[u]) + (u ? ' ' + esc(u) : ''); }).join(' + ') || '0'; }
  function totHtml(p) {
    if (!byP[p] || totHid[p]) return '';
    var h = '<br><b class="pass-sum">Σ ' + totTxt(tot[p]) + '</b>', prev = null;
    for (var q = p - 1; q >= 1; q--) if (byP[q] && !totHid[q]) { prev = q; break; }
    if (prev) {
      var a = tot[p] || {}, b = tot[prev] || {}, us = {}, d = [];
      Object.keys(a).concat(Object.keys(b)).forEach(function (u) { us[u] = 1; });
      Object.keys(us).sort().forEach(function (u) { var x = Math.round(((a[u] || 0) - (b[u] || 0)) * 1000) / 1000; if (x) d.push((x > 0 ? '+' : '') + kdFmt(x) + (u ? ' ' + esc(u) : '')); });
      h += '<br><span class="small ' + (d.length ? 'pass-diff bad' : 'pass-diff ok') + '">' + (d.length ? 'Δ ' + d.join(', ') + ' จากครั้งที่ ' + prev : '= ตรงกับครั้งที่ ' + prev) + '</span>';
    }
    return h;
  }
  setTimeout(kdPassFit, 0);
  return '<div class="kd-loc"><div class="kd-loc-head"><span>🔢 ยอดที่นับแต่ละครั้ง</span></div><div class="kd-scroll kd-pass"><table class="kd-table"><thead><tr><th>รหัส · Lot</th>' +
    ps.map(function (p) {
      var cl = closers[p];
      var adp = ((cnt.adopt || {})[loc] || [])[0] === p;
      return '<th class="num">' + (adp ? '📌 ' : '') + 'ครั้งที่ ' + p + '<br><span class="small muted">' + (byP[p] ? '👤 ' + esc(byP[p].join(', ')) : '—') + '</span>' + totHtml(p) +
        '<br><span class="small ' + (cl ? '' : 'muted') + '">' + (cl ? '✔ ปิด ' + esc(String(cl[0]).slice(11, 16)) : 'ยังไม่ปิด') + '</span>' +
        (BLD ? '' : (p === 1 && byP[p] && byP[p].length > 1 ? '<br><button type="button" class="btn small" data-splitpass="' + esc(loc) + '">↪ แยกผู้นับคนที่ 2 เป็นครั้งที่ 2</button>' : '') +
        (byP[p] ? '<br><button type="button" class="btn small" data-admedit="' + esc(loc) + '|' + p + '">✏️ แก้ยอด</button>' : '') +
        (byP[p] ? '<br><button type="button" class="btn small danger" data-admdel="' + esc(loc) + '|' + p + '">🗑 ลบยอด</button>' : '') +
        (byP[p] ? '<br><button type="button" class="btn small" data-adopt="' + esc(loc) + '|' + p + '">' + (adp ? '✓ ยึดอยู่' : '📌 ยึดยอดนี้') + '</button>' : '')) + '</th>';
    }).join('') + '</tr></thead><tbody>' +
    (order.length ? order.map(function (k) {
      var r = rows[k];
      var sp = (bomInfo(r.part) || {}).spec || '';
      if (!sp) KD.rows.some(function (x) { if (x[1] === r.part && x[6]) { sp = x[6]; return true; } return false; });
      var nm = (bomInfo(r.part) || {}).name || '';
      if (!nm) KD.rows.some(function (x) { if (x[1] === r.part && x[5]) { nm = x[5]; return true; } return false; });
      return '<tr><td>' + partThumbHtml(r.part) + '<b>' + esc(r.part) + '</b>' + pkwBtnHtml(r.part) + (nm ? '<br><span class="small muted">' + esc(nm) + '</span>' : '') + (sp ? '<br><span class="small mono">' + esc(sp) + '</span>' : '') +
        (r.lot ? '<br><span class="small">Lot ' + esc(r.lot) + '</span>' : '') +
        (r.pkgs.length ? ' <span class="small muted">· Pkg ' + esc(r.pkgs.slice(0, 6).join(', ') + (r.pkgs.length > 6 ? ' +' + (r.pkgs.length - 6) : '')) + '</span>' : '') + '</td>' + ps.map(function (p) {
        var c = r.q[p];
        if (c && c.hid && !c.n) return '<td class="num">' + BLIND_LOCK + '</td>';
        return '<td class="num">' + (c && c.hid ? '<span class="small muted">ของคุณ</span> ' : '') + (c ? (c.noQty && !c.q ? '?' : kdFmt(c.q)) + ' <span class="small muted">' + esc(r.unit) + '</span>' + kdBoxFormula(c) + kdCntTimeHtml(c) + kdRecsHtml(c, loc + '|' + k + '|' + p) + (c.np ? '<br><button type="button" class="pchip" data-cphotos="' + esc(c.pids.join(',')) + '">🖼 ' + c.np + ' รูป</button>' : '') : '—') + '</td>';
      }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="' + (ps.length + 1) + '" class="muted small">ไม่มีรายการ (ปิดโดยไม่พบของ)</td></tr>') +
    '</tbody></table></div>' +
    (BLD ? '<div class="small muted">🙈 Blind count — ยอดของคนอื่นซ่อนไว้จนกว่าช่องนี้จะจบงาน (แอดมินเห็นทั้งหมด)</div>' : '') +
    '<div class="actions"' + (BLD ? ' style="display:none"' : '') + '>' + (closers.length > 1 ? '<button type="button" class="btn small" data-reopen="' + esc(loc) + '">🔓 เปิดครั้งที่ ' + (closers.length - 1) + ' กลับ (ยกเลิกการปิด)</button>' : '') +
      (order.length ? '<button type="button" class="btn small" data-admmove="' + esc(loc) + '">↪ ย้ายรายการไปช่องอื่น (แอดมิน)</button>' : '') +
      (/^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/.test(loc) ? '<button type="button" class="btn small" data-xfer="' + esc(loc) + '">📥 โอนยอดช่องนี้เข้าผัง (แอดมิน)</button>' : '') + '</div>' +
    '</div>';
}
// โอนเป็นชุด ๆ (ช่องเยอะ → เซิร์ฟเวอร์ไม่ค้างนาน คนอื่นแทรกบันทึกได้) · เน็ตหลุด/ยุ่ง → ส่งชุดเดิมซ้ำได้ ช่องที่โอนแล้วไม่ถูกแตะ
var XFER_CHUNK = 120;
function kdXferRun(locs, batch, pin, onStep) {
  var sum = { done: 0, removed: 0, added: 0 };
  function send(part, tries) {
    return api('adminTransferCountToMap', { locs: part, apply: true, batch: batch }, S.user, pin).then(null, function (err) {
      if (!(err.network || err.busy) || tries <= 0) throw err;
      if (err.network) sum.again = true; // คำตอบหาย แต่เซิร์ฟเวอร์อาจทำไปแล้ว → จำนวนรายการที่นับได้ไม่ครบ ไม่แสดง
      return new Promise(function (r) { setTimeout(r, 5000); }).then(function () { return send(part, tries - 1); });
    });
  }
  function next() {
    if (sum.done >= locs.length) return Promise.resolve(sum);
    var part = locs.slice(sum.done, sum.done + XFER_CHUNK);
    onStep(sum.done);
    return send(part, 3).then(function (res) { sum.done += part.length; sum.removed += res.removed || 0; sum.added += res.added || 0; return next(); });
  }
  return next().then(null, function (err) { err.done = sum.done; throw err; });
}
// แอดมินโอนผลนับสต๊อกเข้าผัง (ชีต Scans) · loc ว่าง = ทุกช่องที่มีการนับในรอบนี้
// แต่ละช่องใช้ครั้งที่แอดมินยึด ไม่งั้นครั้งล่าสุด → แทนที่ของเดิมในผังของช่องนั้น (ของเดิม = เอาออก ตรวจย้อนหลังได้) · ดูตัวอย่างก่อนยืนยัน
function kdTransferToMap(loc) {
  if (!S.user) { openUserModal(); return; }
  if (S.countRecent.some(function (r) { return r.status === 'pending'; })) toast('⚠ มีรายการนับในเครื่องที่ยังไม่ได้ส่ง — ส่งก่อนโอนจะครบกว่า', 4000);
  openModal('<h3>📥 โอนยอดนับเข้าผัง' + (loc ? ' · ' + esc(loc) : '') + '</h3>' +
    '<p class="small">' + (loc ? 'ช่อง <b>' + esc(loc) + '</b>' : '<b>ทุกช่องที่มีการนับในรอบนี้</b>') + ' · ใช้ยอด<b>ครั้งที่แอดมินยึด</b> ถ้าไม่มีใช้<b>ครั้งล่าสุด</b><br>' +
    'ของเดิมในผังของช่องนั้นจะถูก <b>เอาออก</b> (เหตุผล "ปรับยอดจากการนับสต๊อก" · ตรวจย้อนหลังได้) แล้วใส่กล่องจากผลนับแทน · กล่องเดียวกันที่ยังอยู่ช่องอื่นในผังจะถูกย้ายมา</p>' +
    '<div id="xfPrev" class="small muted">กดดูตัวอย่างก่อน</div>' +
    '<label>🔒 รหัสแอดมิน</label><input id="xfPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="xfOk">ดูตัวอย่าง</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  var stage = 0, todo = [];
  $('xfOk').onclick = function () {
    var pin = $('xfPin').value.trim(); if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('xfPin').focus(); return; }
    var b = this, apply = stage === 1; b.disabled = true; b.textContent = apply ? 'กำลังโอน…' : 'กำลังตรวจ…';
    if (apply) {
      kdXferRun(todo, !loc, pin, function (done) { if (b.isConnected) b.textContent = 'กำลังโอน… ' + done + '/' + todo.length + ' ช่อง'; }).then(function (res) {
        if (b.isConnected) closeModal();
        try { loadMap(); } catch (e) { /* */ }
        toast('โอนเข้าผังแล้ว ' + res.done + ' ช่อง' + (res.again ? '' : ' · เอาออก ' + res.removed + ' · ใส่ ' + res.added + ' รายการ'), 4500);
      }, function (err) {
        try { loadMap(); } catch (e) { /* */ }
        beep(false); toast('โอนได้ ' + err.done + '/' + todo.length + ' ช่อง แล้วหยุด: ' + err.message, 6000);
        if (!b.isConnected) return;
        stage = 0; b.disabled = false; b.textContent = 'ดูตัวอย่าง';
        $('xfPrev').innerHTML = '<div class="msg warn small">⚠ โอนแล้ว <b>' + err.done + '/' + todo.length + '</b> ช่อง แล้วหยุด: ' + esc(err.message) + '<br>กด "ดูตัวอย่าง" เพื่อโอนช่องที่เหลือต่อ (ช่องที่โอนแล้วไม่ซ้ำ)</div>';
      });
      return;
    }
    api('adminTransferCountToMap', { locs: loc ? [loc] : [], apply: false, batch: !loc }, S.user, pin).then(function (res) {
      b.disabled = false;
      var list = res.locs || [], ch = list.filter(function (x) { return x.remove || x.add; });
      if (!list.length) { $('xfPrev').innerHTML = '⚠ ไม่มีช่องที่มีผลนับในรอบนี้'; b.textContent = 'ดูตัวอย่าง'; return; }
      var f = function (n) { return kdFmt(kdNum(n)); };
      var nDup = list.reduce(function (t, x) { return t + ((x.dups && x.dups.length) || 0); }, 0);
      $('xfPrev').innerHTML = (nDup ? '<div class="msg warn small">⚠ พบรายการที่<b>อาจนับซ้ำ ' + nDup + ' จุด</b> (ช่องเดียวกัน รหัสเดียวกัน จำนวนเท่ากัน แต่คนละคนนับ / กล่องหนึ่งไม่มี Lot) — ถ้าโอนไป ผังจะมีของเกินจริง ควรตรวจและลบรายการที่ซ้ำในผลนับก่อน</div>' : '') +
        '<b>' + list.length + ' ช่อง</b> · ต้องเปลี่ยน <b>' + ch.length + '</b> · ตรงกับผังอยู่แล้ว ' + (list.length - ch.length) +
        (list.some(function (x) { return x.done; }) ? ' · ⚠ โอนไปแล้วบางช่อง (โอนซ้ำได้ ไม่ซ้ำซ้อน)' : '') +
        '<div class="adm-del-list"><table class="kd-table"><thead><tr><th>ช่อง</th><th>ครั้ง</th><th class="num">ผังเดิม</th><th class="num">ผลนับ</th><th>เปลี่ยน</th></tr></thead><tbody>' +
        list.slice(0, 300).map(function (x) {
          return '<tr><td>' + esc(x.loc) + (x.done ? ' ✓' : '') + '</td><td>' + (x.adopted ? '📌' : '') + x.pass + '</td><td class="num">' + f(x.mapQty) + ' <span class="muted">(' + x.mapItems + ')</span></td><td class="num">' + f(x.cntQty) + ' <span class="muted">(' + x.cntItems + ')</span></td>' +
            '<td>' + (x.remove || x.add ? '−' + x.remove + ' +' + x.add + (x.movedFrom ? ' · ย้ายมา ' + x.movedFrom : '') : '<span class="muted">ตรงแล้ว</span>') +
            (x.outQty ? '<br><span class="co-tag">📤 ตัดออกหลังนับ −' + f(x.outQty) + '</span>' : '') +
            (x.late ? '<br><span class="small">🛡 คงไว้ ' + x.late + ' (สแกนเข้าหลังนับเสร็จ)</span>' : '') +
            (x.dups && x.dups.length ? x.dups.map(function (d) { return '<br><span class="small xf-dup">⚠ อาจนับซ้ำ: <b>' + esc(d.part) + '</b> ' + f(d.qty) + ' ' + esc(d.unit || '') + ' — ' +
              d.boxes.map(function (z) { return esc(z.by || '-') + ' ' + (z.lot ? 'Lot ' + esc(z.lot) : 'ไม่มี Lot'); }).join(' / ') + '</span>'; }).join('') : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (list.length > 300 ? '… อีก ' + (list.length - 300) + ' ช่อง' : '');
      if (!ch.length) { b.textContent = 'ดูตัวอย่าง'; return; }
      stage = 1; todo = ch.map(function (x) { return x.loc; }); b.textContent = '✔ ยืนยันโอน ' + ch.length + ' ช่อง';
    }, function (err) { b.disabled = false; b.textContent = stage ? '✔ ยืนยันโอน' : 'ดูตัวอย่าง'; beep(false); toast(err.message, 3500); $('xfPin').value = ''; });
  };
}
// แอดมิน: ดู/กู้คืนรายการในผังที่ถูกเอาออกตอนโอนยอดนับ (รอบปัจจุบัน)
// ติ๊กไว้ให้ก่อน = สแกนเข้าหลังช่องนั้นนับเสร็จ (เช่น รับเข้าหลังนับ) และกล่องนั้นไม่ได้กลับเข้าผังจากผลนับ
function kdXferRestore() {
  if (!S.user) { openUserModal(); return; }
  openModal('<h3>↩ กู้คืนรายการที่ถูกเอาออกตอนโอนยอดนับ</h3>' +
    '<p class="small">แสดงรายการในผังที่ถูกเอาออกตอนกด "โอนยอดเข้าผัง" ของรอบนับนี้ · <b>🆕 หลังนับ</b> = สแกนเข้าช่องหลังเวลาที่ช่องนั้นนับเสร็จ (ไม่ได้อยู่ในผลนับ) ติ๊กไว้ให้แล้ว · ' +
    '<b>✅ อยู่ในผลนับ</b> = กล่องเดียวกันถูกใส่กลับจากผลนับแล้ว ไม่ต้องกู้ · <b>🔁</b> = กล่องที่เบิกไปบางส่วนหลังโอน แต่ถูกใส่ยอดนับเต็มกลับ → กู้ยอดหลังเบิกคืน และเอากล่องที่ใส่ซ้ำออก (ติ๊กไว้ให้)</p>' +
    '<div id="xrList" class="small muted">ใส่รหัสแอดมินแล้วกดดูรายการ</div>' +
    '<label>🔒 รหัสแอดมิน</label><input id="xrPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="xrOk">ดูรายการ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  var items = null;
  $('xrOk').onclick = function () {
    var pin = $('xrPin').value.trim(); if (!pin) { toast('กรุณาใส่รหัสแอดมิน'); $('xrPin').focus(); return; }
    var b = this;
    if (items) {
      var ids = Array.prototype.filter.call($('modal').querySelectorAll('[data-xri]'), function (c) { return c.checked; }).map(function (c) { return items[Number(c.getAttribute('data-xri'))].id; });
      if (!ids.length) { toast('ยังไม่ได้เลือกรายการ', 2500); return; }
      b.disabled = true; b.textContent = 'กำลังกู้คืน…';
      api('adminRestoreXferRemoved', { apply: true, ids: ids }, S.user, pin).then(function (r) {
        closeModal(); try { loadMap(); } catch (e) { /* */ }
        toast('กู้คืนแล้ว ' + r.restored + ' รายการ' + (r.cxOut ? ' · เอากล่องจากผลนับที่ซ้ำออก ' + r.cxOut : ''), 4500);
      }, function (err) { b.disabled = false; b.textContent = '✔ กู้คืนที่เลือก'; beep(false); toast(err.message, 3500); });
      return;
    }
    b.disabled = true; b.textContent = 'กำลังโหลด…';
    api('adminRestoreXferRemoved', { apply: false }, S.user, pin).then(function (r) {
      b.disabled = false; items = r.items || [];
      if (!items.length) { $('xrList').innerHTML = 'ไม่มีรายการที่ถูกเอาออกจากการโอนในรอบนี้'; b.textContent = 'ดูรายการ'; items = null; return; }
      var nRedo = items.filter(function (x) { return x.redo; }).length;
      var nLate = items.filter(function (x) { return x.late && !x.redo; }).length, nIn = items.filter(function (x) { return x.inCount && !x.redo && !x.late; }).length;
      $('xrList').innerHTML = 'ทั้งหมด <b>' + items.length + '</b> · 🆕 หลังนับ <b>' + nLate + '</b>' + (nRedo ? ' · 🔁 ใส่ยอดนับซ้ำ <b>' + nRedo + '</b>' : '') + ' · ✅ อยู่ในผลนับแล้ว ' + nIn + ' · อื่น ๆ ' + (items.length - nLate - nIn - nRedo) +
        '<div class="find-list">' + items.map(function (x, i) {
          var tagx = x.redo ? '🔁 ถูกใส่ยอดนับเต็มกลับ (เบิกไปแล้วหลังโอน)' : x.inCount ? '✅ อยู่ในผลนับ' : x.late ? '🆕 หลังนับ' : '⚪ ก่อนนับ';
          return '<label class="radio"><input type="checkbox" data-xri="' + i + '"' + (x.redo || (x.late && !x.inCount) ? ' checked' : '') + '> ' +
            '<b>' + esc(x.loc) + '</b> · ' + esc(x.part) + (x.lot ? ' · Lot ' + esc(x.lot) : '') + ' · <b>' + esc(x.qty === '' ? '?' : fmtQty(x.qty, kdU(x))) + '</b> · ' + tagx +
            '<br><span class="small muted">สแกนเข้า ' + esc(x.at.slice(5, 16)) + ' · 👤 ' + esc(x.by || '-') + (x.device ? ' · ' + esc(x.device) : '') +
            ' · ช่องนับเสร็จ ' + esc((x.cut || '-').slice(5, 16)) + (x.kind === 'found' ? ' · พบอยู่ที่ ' + esc(x.countLoc) : '') + (x.note ? ' · ' + esc(x.note) : '') + '</span></label>';
        }).join('') + '</div>';
      b.textContent = '✔ กู้คืนที่เลือก';
    }, function (err) { b.disabled = false; b.textContent = 'ดูรายการ'; beep(false); toast(err.message, 3500); $('xrPin').value = ''; });
  };
}
// แอดมิน: เลือกรายการนับในช่องนี้ แล้วย้ายไปช่องอื่นในผัง (เลือกครั้งที่นับปลายทางได้)
function kdAdminMoveScans(loc) {
  if (!S.user) { openUserModal(); return; }
  var items = stockAllRawItems().filter(function (it) { return it.loc === loc && !isTestUser(it.by); })
    .sort(function (a, b) { return a.pass - b.pass || (a.at < b.at ? -1 : 1); });
  if (!items.length) { toast('ช่องนี้ไม่มีรายการ', 2500); return; }
  var pend = items.some(function (it) { return it.pending; });
  openModal('<h3>↪ ย้ายรายการไปช่องอื่น</h3>' +
    '<p class="small">จาก <b>' + esc(virtName(loc)) + '</b> · เลือกรายการที่จะย้าย</p>' +
    (pend ? '<div class="msg warn small">รายการที่ยังรอส่ง (⏳) ย้ายไม่ได้ — รอส่งเสร็จก่อน</div>' : '') +
    '<div class="find-list">' + items.map(function (it, i) {
      var ok = it.id && !it.pending;
      return '<label class="radio"><input type="checkbox" data-mvi="' + i + '"' + (ok ? ' checked' : ' disabled') + '> ' + (it.pending ? '⏳ ' : '') +
        '<b>' + esc(it.part) + '</b>' + (it.lot ? ' · Lot ' + esc(it.lot) : '') + ' · <b>' + esc(it.qty === '' || it.qty == null ? '?' : fmtQty(it.qty, kdU(it))) + '</b>' +
        ' <span class="small muted">· ' + esc(kdPassText(it.pass)) + ' · 👤 ' + esc(it.by || '-') + ' · ' + esc(String(it.at || '').slice(5, 16)) + '</span></label>';
    }).join('') + '</div>' +
    '<label>ช่องปลายทาง</label><input id="amTo" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="เช่น CP-02-01A">' +
    '<div id="amInfo" class="small muted"></div>' +
    '<label>ครั้งที่นับที่ช่องปลายทาง</label><select id="amPass" class="field"></select>' +
    '<label>🔒 รหัสแอดมิน</label><input id="amPin" class="field" type="password" inputmode="numeric" autocomplete="off" placeholder="ใส่รหัสแอดมิน">' +
    '<div class="actions"><button class="btn primary" id="amOk">↪ ย้าย</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  function dest() { var v = String($('amTo').value || '').trim().toUpperCase(); return v ? (asLocation(v) || (isVirtLoc(v) ? v : '')) : ''; }
  function upd() {
    var d = dest(), sel = $('amPass');
    if (!d) { $('amInfo').textContent = $('amTo').value.trim() ? '⚠ ไม่พบช่องนี้ในผัง' : ''; sel.innerHTML = ''; return; }
    if (locLocked(d)) { $('amInfo').textContent = lockedLocMsg(d); sel.innerHTML = ''; return; }
    if (d === loc) { $('amInfo').textContent = '⚠ เป็นช่องเดิม'; sel.innerHTML = ''; return; }
    var cur = kdCurrentPass(d), n = stockAllRawItems().filter(function (it) { return it.loc === d; }).length;
    $('amInfo').textContent = '→ ' + virtName(d) + ' · ตอนนี้อยู่' + kdPassText(cur) + ' · มีรายการอยู่แล้ว ' + n + ' รายการ';
    var o = ''; for (var p = 1; p <= Math.max(cur, 1); p++) o += '<option value="' + p + '"' + (p === cur ? ' selected' : '') + '>' + esc(kdPassText(p)) + (p === cur ? ' (ครั้งปัจจุบัน)' : '') + '</option>';
    sel.innerHTML = o;
  }
  $('amTo').addEventListener('input', upd);
  $('amOk').onclick = function () {
    var d = dest(), pin = $('amPin').value.trim();
    var ids = Array.prototype.filter.call($('modal').querySelectorAll('[data-mvi]'), function (c) { return c.checked && !c.disabled; })
      .map(function (c) { return items[Number(c.getAttribute('data-mvi'))].id; });
    if (!ids.length) { toast('ยังไม่ได้เลือกรายการ', 2500); return; }
    if (!d || d === loc || locLocked(d)) { beep(false); toast('ช่องปลายทางไม่ถูกต้อง', 2500); return; }
    if (pin !== ADMIN_PIN) { beep(false); toast('รหัสแอดมินไม่ถูกต้อง', 2500); $('amPin').value = ''; $('amPin').focus(); return; }
    var pass = Number($('amPass').value) || kdCurrentPass(d);
    $('amOk').disabled = true;
    api('adminMoveCountScans', ids, d, pass, S.user, pin).then(function (r) {
      closeModal(); toast('ย้าย ' + r.moved + ' รายการ → ' + virtName(r.to) + ' (' + kdPassText(r.pass) + ') แล้ว', 3500);
      S.countRecent.forEach(function (x) { if (ids.indexOf(x.scan_id) >= 0) { x.location = r.to; x.count_pass = r.pass; } }); saveCountRecent();
      loadCountScans.forceRender = true; loadCountScans(true); setTimeout(function () { loadCountScans.forceRender = false; }, 5000);
      kdCompute.key = null; kdRefreshViews(); render();
    }, function (err) { $('amOk').disabled = false; beep(false); toast(err.message, 4000); });
  };
}
// กด "นับเสร็จ" แต่ครั้งนี้ไม่มีรายการเลย → ถามยืนยันว่าไม่พบพาร์ทในช่องนี้จริงหรือไม่
function kdConfirmEmpty(loc, pass, go) {
  var n = stockAllRawItems().filter(function (it) { return it.loc === loc && it.pass === pass && !isTestUser(it.by); }).length;
  if (n) { go(); return; }
  beep(false);
  // บังคับถ่ายรูปช่องว่างเป็นหลักฐาน (รูปผูกกับ scan_id พิเศษ EMPTY~ช่อง~ครั้งที่~id)
  // กอง/พาเลท (TAG-): รูปไม่บังคับ · ช่องในคลังยังบังคับเหมือนเดิม
  var sid = 'EMPTY~' + loc + '~' + pass + '~' + uid(), needPh = !isTagLoc(loc) && !stkPhotoOff();
  openModal('<h3>⚠ ยังไม่มีการบันทึกยอดเลย</h3>' +
    '<p>' + esc(virtName(loc)) + ' · <b>' + esc(kdPassText(pass)) + '</b> ยังไม่มีรายการที่สแกน/บันทึก</p>' +
    '<p><b>ไม่พบพาร์ทในช่องนี้ (ช่องว่าง) ใช่หรือไม่?</b><br><span class="small muted">ถ้าใช่ จะปิดครั้งนี้เป็น "ไม่พบของ" — ถ้ายังไม่ได้สแกน ให้กดกลับไปสแกนก่อน</span></p>' +
    '<div class="draft-photo"><button type="button" class="btn" id="ceCam">📷 ถ่ายรูป' + (needPh ? 'ช่องว่าง (บังคับ)' : (isTagLoc(loc) ? 'กองว่าง' : 'ช่องว่าง') + ' (ไม่บังคับ)') + '</button> <span id="ceN" class="small muted">ยังไม่มีรูป</span></div>' +
    '<div class="actions"><button class="btn primary" id="ceYes"' + (needPh ? ' disabled' : '') + '>✔ ใช่ ไม่พบพาร์ท ปิดได้เลย</button><button class="btn" id="ceNo">กลับไปสแกน</button></div>');
  function cnt() { return S.photoQueue.filter(function (q) { return q.scan_id === sid; }).length; }
  function upd() {
    if (!$('ceYes')) return;
    var k = cnt();
    $('ceYes').disabled = needPh && !k;
    $('ceN').textContent = k ? '✅ แนบแล้ว ' + k + ' รูป' : 'ยังไม่มีรูป';
  }
  $('ceNo').onclick = closeModal;
  $('ceCam').onclick = function () {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment'); inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var list = Array.prototype.slice.call(inp.files || []);
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      if (!list.length) return;
      $('ceN').textContent = '📷 กำลังบันทึกรูป…';
      list.reduce(function (p, f) { return p.then(function () { return addPhoto(sid, f, null); }); }, Promise.resolve()).then(upd);
    };
    inp.click();
  };
  $('ceYes').onclick = function () {
    if (needPh && !cnt()) { beep(false); toast('📷 ต้องถ่ายรูปช่องว่างอย่างน้อย 1 รูปก่อนปิด', 3000); return; }
    closeModal(); if (cnt()) flushPhotos(); go();
  };
}
// หน้าสแกน: Kingdee บอกว่าช่องนี้มีอะไร → ติ๊กเมื่อสแกนเจอ
function renderKdLoc() {
  // วาดใหม่ทุกครั้งที่ซิงก์ → จำตำแหน่งเลื่อนของกล่องตารางในช่องไว้ แล้วคืนให้ + ปรับความสูงกล่องทันที (ไม่ให้หน้าจอเด้ง)
  var kl = $('kdLoc'), sc = kl ? Array.prototype.map.call(kl.querySelectorAll('.kd-scroll'), function (b) { return [b.scrollTop, b.scrollLeft]; }) : [];
  renderKdLoc0();
  if (kl) {
    kdPassFit();
    Array.prototype.forEach.call(kl.querySelectorAll('.kd-scroll'), function (b, i) { if (sc[i]) { b.scrollTop = sc[i][0]; b.scrollLeft = sc[i][1]; } });
  }
  kdDoneApply();
  stkSameNoteApply();
  var el = $('kdLoc'); if (el && el.parentNode) noteLocBar(el, isStockScan() ? S.location : '');
}
// ตรงแล้วจบงาน: แสดงป้ายเขียว + ซ่อนปุ่ม "นับเสร็จครั้งถัดไป / ช่องว่าง / Active" (ไม่ต้องนับเพิ่ม)
function kdDoneApply() {
  var el = $('kdLoc'); if (!el || !el.parentNode) return;
  var info = S.backTo === 'stock' && S.location ? kdLocDone(S.location) : null;
  var ended = S.backTo === 'stock' && S.location && kdRoundEnded();
  var note = $('kdDoneNote');
  ['kdBackStock', 'kdEmptyBtn', 'kdActBtn', 'kdRoNote'].forEach(function (id) {
    var b = $(id); if (!b) return;
    if (info || (ended && !(id === 'kdActBtn' && b.classList.contains('done')))) b.style.display = 'none'; else if (id === 'kdBackStock') b.style.display = ''; // ป้าย Active แล้ว: ยังกดดูรูปตำแหน่งได้
  });
  // จบรอบนับแล้ว: ดูรายการ / รูปได้อย่างเดียว (ซ่อนปุ่มนับเสร็จ / ช่องว่าง / Active)
  var en = $('kdEndNote');
  if (ended && !en) { en = document.createElement('div'); en.id = 'kdEndNote'; en.className = 'msg warn kd-end-note'; el.parentNode.insertBefore(en, el); }
  if (en) { en.style.display = ended ? '' : 'none'; if (ended) en.innerHTML = '👁 <b>ดูได้อย่างเดียว</b> — ' + esc(KD_ENDED_MSG.replace(/^🏁 /, '')); }
  if (info && !note) { note = document.createElement('div'); note.id = 'kdDoneNote'; note.className = 'msg ok kd-done-note'; el.parentNode.insertBefore(note, el); }
  if (note) { note.style.display = info ? '' : 'none'; if (info) note.innerHTML = '✅ <b>ตรงกันแล้ว — จบงาน</b><br><span class="small">' + esc(info.text) + ' · ไม่ต้องนับเพิ่ม</span>'; }
}
function renderKdLoc0() {
  if ($('stockPassBadge')) $('stockPassBadge').textContent = kdPassText(kdCurrentPass(S.location));
  var el = $('kdLoc'); if (!el) return;
  if (!S.location || (!isStockScan() && isVirtLoc(S.location))) { el.innerHTML = ''; return; }
  if (!KD.checkedAt && !KD.loading) kdCheck();
  if (S.backTo === 'stock' && $('kdBackStock')) { // ปุ่มมีอยู่แล้ว → อัปเดตข้อความรอบให้ตรงสถานะล่าสุด (เช่น คนก่อนหน้ากดนับเสร็จไปแล้ว)
    $('kdBackStock').textContent = isVirtLoc(S.location) ? '✔ สแกนครบ' + (isTagLoc(S.location) ? 'กอง' : 'งาน') + 'นี้ นับเสร็จ (' + virtName(S.location).replace(/^\S+ /, '') + ' · ' + kdPassText(kdCurrentPass(S.location)) + ')' : '✔ สแกนครบ นับช่องนี้เสร็จ (' + S.location + ' · ' + kdPassText(kdCurrentPass(S.location)) + ')';
  }
  if (S.backTo === 'stock' && !$('kdBackStock')) {
    var bk = document.createElement('button'); bk.className = 'btn primary back-stock'; bk.id = 'kdBackStock'; bk.type = 'button';
    var pubJob = isVirtLoc(S.location);
    bk.textContent = pubJob ? '✔ สแกนครบ' + (isTagLoc(S.location) ? 'กอง' : 'งาน') + 'นี้ นับเสร็จ (' + virtName(S.location).replace(/^\S+ /, '') + ' · ' + kdPassText(kdCurrentPass(S.location)) + ')' : '✔ สแกนครบ นับช่องนี้เสร็จ (' + S.location + ' · ' + kdPassText(kdCurrentPass(S.location)) + ')';
    el.parentNode.insertBefore(bk, el);
    bk.onclick = function () {
      if (!isVirtLoc(S.location)) { openKdCellModal(S.location); return; }
      var l = S.location, pass = kdCurrentPass(l);
      if (!S.user) { openUserModal(); return; }
      if (kdSameCounter(l)) { beep(false); toast(kdSameMsg(l).replace(/<[^>]+>/g, ''), 4500); return; }
      kdConfirmEmpty(l, pass, function () {
      bk.disabled = true; bk.textContent = '⏳ กำลังปิด…';
      kdMarkDone(l, pass > 1 ? 2 : 1, function (d, queued, err) {
        bk.disabled = false;
        if (err) { render(); toast(err.message, 3000); return; }
        setBackTo(''); setDraft(null); S.view = 'stock'; render();
        toast('บันทึก' + virtName(l) + ' ' + kdPassText(pass) + ' เสร็จแล้ว' + (queued ? ' (เซิร์ฟเวอร์ช้า — จะส่งให้อัตโนมัติ)' : ''), 3000);
      });
      });
    };
  }
  // ปุ่ม "ช่องนี้ว่าง": ไม่มีของในช่อง → ถ่ายรูปเป็นหลักฐานแล้วปิดครั้งนี้ (ซ่อนเมื่อครั้งนี้มีรายการสแกนแล้ว)
  var emp = $('kdEmptyBtn');
  if (S.backTo === 'stock' && $('kdBackStock') && !isPubLoc(S.location)) {
    if (!emp) {
      emp = document.createElement('button'); emp.className = 'btn back-stock'; emp.id = 'kdEmptyBtn'; emp.type = 'button'; emp.textContent = '⬜ ช่องนี้ว่าง (ไม่มีของ)';
      el.parentNode.insertBefore(emp, el);
      emp.onclick = function () {
        var l = S.location, pass = kdCurrentPass(l);
        if (!S.user) { openUserModal(); return; }
        if (kdSameCounter(l)) { beep(false); toast(kdSameMsg(l).replace(/<[^>]+>/g, ''), 4500); return; }
        if (stockAllRawItems().some(function (it) { return it.loc === l && it.pass === pass && !isTestUser(it.by); })) { beep(false); toast('ครั้งนี้มีรายการสแกนไว้แล้ว — ลบรายการก่อน จึงจะระบุว่าช่องว่างได้', 3500); return; }
        kdConfirmEmpty(l, pass, function () {
          emp.disabled = true;
          kdMarkDone(l, pass > 1 ? 2 : 1, function (d, queued, err) {
            emp.disabled = false;
            if (err) { toast(err.message, 3000); return; }
            setBackTo(''); setDraft(null); S.view = 'stock'; render();
            toast('บันทึก ' + virtName(l) + ' = ว่าง (' + kdPassText(pass) + ') แล้ว' + (queued ? ' (เซิร์ฟเวอร์ช้า — จะส่งให้อัตโนมัติ)' : ''), 3000);
          });
        });
      };
    }
    var hasIt = stockAllRawItems().some(function (it) { return it.loc === S.location && it.pass === kdCurrentPass(S.location) && !isTestUser(it.by); });
    emp.style.display = hasIt ? 'none' : '';
  } else if (emp) emp.style.display = 'none';
  // ปุ่ม "Active ป้ายนี้": ป้ายกอง/พาเลทที่เพิ่งแปะ แตะครั้งเดียวเพื่อจดว่าใช้แล้วแต่ยังไม่นับ
  var actB = $('kdActBtn'), tl = S.location, trk = tagRoundKey();
  var isAct = isTagLoc(tl) && trk && KD.tagActive && KD.tagActive.rk === trk && KD.tagActive.map && KD.tagActive.map[tl];
  var hasAny = isTagLoc(tl) && stockAllRawItems().some(function (it) { return it.loc === tl && !isTestUser(it.by); });
  if (isTagLoc(tl) && trk && !(KD.tagActive && KD.tagActive.rk === trk) && !kdActLoading) {   // เปิดหน้านับตรง ๆ (รีเฟรชแอป) → โหลดทะเบียน Active แล้ววาดใหม่
    kdActLoading = true;
    api('getTagActive', trk).then(function (d) { KD.tagActive = { rk: trk, map: tagActMerge(trk, d && d.active) }; if (d && d.depts) KD.tagDepts = { rk: trk, map: d.depts }; }, function () { KD.tagActive = { rk: trk, map: tagActMerge(trk, {}) }; /* เซิร์ฟเวอร์รุ่นเก่า/ออฟไลน์ → ไม่วนโหลดซ้ำ */ }).then(function () { kdActLoading = false; if (S.location === tl) renderKdLoc(); });
  }
  var actHasPhoto = !!(isAct && isAct[2]);   // นับแล้วก็ยังต้องดูรูปตำแหน่งป้ายได้
  if (S.backTo === 'stock' && isTagLoc(tl) && trk && (!hasAny || isAct)) {
    if (!actB) {
      actB = document.createElement('button'); actB.className = 'btn back-stock'; actB.id = 'kdActBtn'; actB.type = 'button';
      el.parentNode.insertBefore(actB, el);
      actB.onclick = function () {
        var l = S.location;
        if (KD.tagActive && KD.tagActive.map && KD.tagActive.map[l]) { tagActPhotosView(l); return; } // Active แล้ว → ดูรูป (ไม่มีรูป → ให้ถ่ายเพิ่ม)
        tagActivateFlow(l, function () { render(); });
      };
    }
    actB.textContent = isAct ? (hasAny ? '📍 ดูรูปตำแหน่งป้าย (Active โดย ' + (isAct[1] || '-') + ')' : '🏷 ป้ายนี้ Active แล้ว ✔ — ดูรูปตำแหน่ง') : '🏷 Active ป้ายนี้ (ถ่ายรูปตำแหน่งที่แปะ)';
    actB.style.display = ''; actB.classList.toggle('done', !!isAct);
  } else if (actB) actB.style.display = 'none';
  // ปุ่ม "ยกเลิก Active": ป้ายที่ Active แล้วแต่ยังไม่มีใครนับ (แปะผิด / ไม่ได้ใช้) → กลับเป็นป้ายว่าง
  var deB = $('kdDeactBtn'), canDe = S.backTo === 'stock' && !!isAct && !hasAny;
  if (canDe && !deB) {
    deB = document.createElement('button'); deB.className = 'btn back-stock tag-deact'; deB.id = 'kdDeactBtn'; deB.type = 'button';
    (actB && actB.parentNode ? actB.parentNode : el.parentNode).insertBefore(deB, actB ? actB.nextSibling : el);
    deB.onclick = function () { tagDeactivate(S.location, function () { render(); }); };
  }
  if (deB) { deB.style.display = canDe ? '' : 'none'; if (canDe) deB.textContent = '⛔ ยกเลิก Active ป้ายนี้ (แปะผิด / ไม่ได้ใช้)'; }
  // มีคนสแกนครั้งนี้ไว้แล้วแต่ยังไม่กด "นับช่องนี้เสร็จ" → บอกชัดๆ ว่าครั้งนี้ยังไม่ปิด (ไม่ใช่รอบ 2) เพื่อไม่ให้ปนกัน
  var roNote = $('kdRoNote'), roLb = S.backTo === 'stock' ? kdSameCounter(S.location) : null;
  if (roLb && !roNote) { roNote = document.createElement('div'); roNote.id = 'kdRoNote'; roNote.className = 'msg err small'; el.parentNode.insertBefore(roNote, el); }
  if (roNote) { roNote.style.display = roLb ? '' : 'none'; if (roLb) roNote.innerHTML = '👁 <b>ดูได้อย่างเดียว</b> — ' + kdSameMsg(S.location).replace(/^⛔ /, ''); }
  var openNote = $('kdOpenNote');
  if (S.backTo === 'stock' && !isVirtLoc(S.location)) {
    var curPass = kdCurrentPass(S.location), who = {};
    stockAllRawItems().forEach(function (it) { if (it.loc === S.location && (it.pass || 1) === curPass && !isTestUser(it.by) && it.by) who[it.by] = 1; });
    var names = Object.keys(who), others = names.filter(function (n) { return String(n).trim().toLowerCase() !== String(S.user || '').trim().toLowerCase(); });
    if (!openNote) { openNote = document.createElement('div'); openNote.id = 'kdOpenNote'; openNote.className = 'msg warn small'; el.parentNode.insertBefore(openNote, el); }
    openNote.style.display = others.length ? '' : 'none';
    if (others.length) openNote.innerHTML = '⚠️ <b>' + esc(others.join(', ')) + '</b> สแกน' + esc(kdPassText(curPass)) + 'ช่องนี้ไว้แล้ว แต่<b>ยังไม่ได้กดปิด</b> "นับช่องนี้เสร็จ" — ระบบจึงยังเป็น' + esc(kdPassText(curPass)) + ' (ยังไม่ใช่ครั้งถัดไป) ถ้านับครบแล้ว ให้กดปุ่มสีน้ำเงินด้านบนเพื่อปิดครั้งนี้ก่อน จึงจะเริ่มครั้งต่อไปได้';
  } else if (openNote) openNote.style.display = 'none';
  if (isTagLoc(S.location)) { // กอง/พาเลท: ไม่มียอด Kingdee ให้เทียบ → แสดงรายการที่นับในกองนี้
    var TBL = stkBlindLoc(S.location), tg = TBL ? stkMineAgg(S.location) : tagCompute()[S.location], tq = outQtyCells(tg ? tg.items : [], TBL ? {} : stockOutsAt(S.location));
    el.innerHTML = (TBL ? BLIND_NOTE : '') + '<div class="kd-loc"><div class="kd-loc-head"><span>🏷️ <b>กอง ' + esc(tagNo(S.location)) + '</b> · ' + (TBL ? 'คุณนับแล้ว' : 'นับแล้ว') + ' <b>' + (tg ? tg.n : 0) + '</b> รายการ</span></div>' +
      (tg ? '<table class="kd-table"><thead><tr><th>รหัส · Lot</th><th class="num">จำนวน</th></tr></thead><tbody>' + tg.items.map(function (it, i) {
        var bi = bomInfo(it.part) || {};
        return '<tr><td><b>' + esc(it.part) + '</b>' + (bi.spec ? '<br><span class="small">' + esc(bi.spec) + '</span>' : '') + (it.lot ? '<br><span class="small">Lot ' + esc(it.lot) + '</span>' : '') + '</td><td class="num">' + tq[i] + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="muted small">ยังไม่มีรายการในกองนี้ — สแกนของหรือพิมพ์ชื่อพาร์ทได้เลย</div>') + kdPassHistHtml(S.location) + '</div>';
    return;
  }
  if (isPubLoc(S.location)) {
    var px = pubCompute(), BL = stkBlindLoc(S.location), jb = BL ? stkMineAgg(S.location) : px.jobs[S.location], pr = {}, jq = outQtyCells(jb ? jb.items : [], BL ? {} : stockOutsAt(S.location));
    el.innerHTML = (BL ? BLIND_NOTE : '') + '<div class="kd-loc"><div class="kd-loc-head"><span>📥 <b>Public area · งาน ' + esc(S.location.replace(/^PUB-/, '')) + '</b> · ' + (BL ? 'คุณนับแล้ว' : 'นับแล้ว') + ' <b>' + (jb ? jb.n : 0) + '</b> รายการ</span></div>' +
      (jb ? '<table class="kd-table"><thead><tr><th>รหัส · Lot</th><th class="num">นับในงานนี้</th><th class="num">Kingdee Public</th></tr></thead><tbody>' + jb.items.map(function (it, i) {
        var r = px.rows.filter(function (y) { return y.key === pubKey(it.part, it.lot); })[0];
        return '<tr class="' + (BL ? '' : r && r.st === 'ok' ? 'ok' : 'bad') + '"><td><b>' + esc(it.part) + '</b>' + (it.lot ? '<br><span class="small">Lot ' + esc(it.lot) + '</span>' : '') + '</td><td class="num">' + jq[i] + '</td>' +
          '<td class="num">' + (r && r.k ? kdFmt(r.k.q) + (BL ? '' : ' ' + PUB_ST[r.st][0]) : '—') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="muted small">ยังไม่มีรายการในงานนี้ — สแกนของหรือพิมพ์ชื่อพาร์ทได้เลย</div>') + '</div>';
    return;
  }
  if (!KD.rows.length) { el.innerHTML = ''; return; }
  if (Date.now() - KDM.loadedAt > 15 * 60000 && !KDM.loading) loadKdMoves(); // รู้ว่ายอด Kingdee ค้างหรือไม่
  var BLD = S.backTo === 'stock' && stkBlindLoc(S.location);
  var b = BLD ? kdBinMine(S.location) : kdCompute().bins[S.location], open = store('pda_kd_scan') !== '0';
  var histH = S.backTo === 'stock' ? kdPassHistHtml(S.location) : '';
  if (!b || !b.nk) { el.innerHTML = '<div class="kd-loc muted small">Kingdee: ไม่มีของในช่องนี้</div>' + (BLD && b && b.na ? BLIND_NOTE + '<div class="kd-loc">' + kdTableHtml(b, true) + '</div>' : '') + histH; return; }
  var found = b.keys.filter(function (y) { return y.k && y.a; }).length;
  el.innerHTML = (BLD ? BLIND_NOTE : '') + '<div class="kd-loc"><button type="button" class="kd-loc-head" id="kdLocT"><span>📦 Kingdee: ช่องนี้มี <b>' + b.nk + '</b> รายการ · สแกนเจอ <b>' + found + '</b>' +
      (found === b.nk && b.nd === 0 ? ' ✅ ครบ' : '') + kdStaleHtml(true) + '</span><span>' + (open ? '▲' : '▼') + '</span></button>' +
    (open ? kdTableHtml(b, true) : '') + '</div>' + histH;
  $('kdLocT').onclick = function () { store('pda_kd_scan', open ? '0' : '1'); renderKdLoc(); };
}
// Excel ผลต่าง (ทุกช่องที่ไม่ตรง + ยังไม่นับ)
function exportKdDiff() {
  var x = kdCompute();
  Promise.all([loadScriptOnce(XLSX_URL), loadRptIdx()]).then(function () {
    var rows = [], pkgOf = stockPkgMap();
    Object.keys(x.bins).sort().forEach(function (loc) {
      var b = x.bins[loc];
      b.keys.forEach(function (y) {
        if (y.eq && b.st === 'match') return;
        var info = bomInfo(y.part) || {};
        rows.push({
          'Location': loc, 'สถานะช่อง': KD_ST[b.st][1], 'รายการ': b.st === 'todo' ? 'ยังไม่นับ' : y.eq ? 'ตรง' : !y.a ? 'ไม่เจอ' : !y.k ? 'เกิน (Kingdee ไม่มี)' : y.unitBad ? 'หน่วยต่างกัน' : y.a.noQty ? 'ไม่ระบุจำนวน' : 'จำนวนไม่ตรง',
          'รหัสสินค้า': y.part, 'ชื่อ': (y.k && y.k.name) || info.name || '', 'Spec': (y.k && y.k.spec) || info.spec || '',
          'Lot': KD.mode === 'lot' ? y.lot : Object.keys((y.k || y.a).lots).join(', '),
          'Pkg (ที่นับได้)': pkgOf(loc, y.key),
          'Kingdee จำนวน': y.k ? y.k.q : '', 'Kingdee หน่วย': y.k ? y.k.unit : '',
          'นับได้ จำนวน': y.a && !y.a.noQty ? y.a.q : '', 'นับได้ หน่วย': y.a ? y.a.unit : '', 'กล่อง': y.a ? y.a.n : '',
          'ผลต่าง (นับ − Kingdee)': y.k && y.a && !y.a.noQty && !y.unitBad ? y.a.q - y.k.q : '',
          'คลัง (Kingdee)': y.k ? y.k.wh : '', 'นับรอบแรกโดย': b.marked ? b.marked[1] : '', 'นับซ้ำ (ครั้ง)': b.rc || '', 'นับซ้ำล่าสุดโดย': b.marked2 ? kdLastBy(b)[1] : '',
          'ผลสรุป': b.stage ? KD_STAGE[b.stage][1] : (b.st === 'diff' || b.st === 'missing' || b.st === 'extra') ? 'ยังไม่กดนับรอบแรก' : '',
          'นอกผัง': b.outPlan ? '➕ นับนอกผัง' : '',
          'ตัดออกหลังนับ': y.a && y.a.out ? y.a.out : ''
        });
        var rs0 = KD.mode === 'lot' ? rptStatus(y.part, y.lot, !!y.k) : rptStatusLots(y.part, Object.keys((y.a || y.k).lots), !!y.k);
        rows[rows.length - 1]['สถานะ Report (Kingdee)'] = rs0[0]; rows[rows.length - 1]['เลข Report'] = rs0[1];
        rptExtra(rows[rows.length - 1], y.part, KD.mode === 'lot' ? [y.lot] : Object.keys((y.a || y.k).lots));
      });
    });
    var s = x.sum, r = KD.count.round;
    var wb = XLSX.utils.book_new();
    var cw = rptAfterLot(rows, [12, 10, 16, 14, 30, 18, 14, 18, 12, 8, 12, 8, 6, 14, 30, 14, 14, 10, 16, 16, 14]);
    var ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'Location': '(ไม่มีผลต่าง)' }]);
    ws['!cols'] = cw.map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws, 'ผลต่าง');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['ยอด Kingdee ณ', kdSnapText()], ['ข้อมูล Report ณ', rptSnapText()], ['รอบนับ', r ? (r.name || '') + ' เริ่ม ' + r.start : '(ไม่ได้ตั้ง)'], ['เทียบระดับ', KD.mode === 'lot' ? 'รหัส + Lot' : 'รหัส'],
      ['ช่องที่ Kingdee มีของ', s.kBins], ['นับแล้ว', s.counted], ['ตรง', s.match], ['ไม่ตรง', s.diff], ['หาไม่เจอ', s.missing], ['เกิน', s.extra], ['ยังไม่นับ', s.todo],
      ['ยังต้องนับซ้ำ', s.recount], ['นับซ้ำจนตรงแล้ว', s.fixed], ['นับนอกผัง (ไม่รวมในตัวเลขด้านบน)', s.outPlan || 0],
      ['ส่งออกโดย', S.user || ''], ['เวลา', new Date().toLocaleString('th-TH')]
    ]), 'สรุป');
    var d = new Date();
    XLSX.writeFile(wb, 'เทียบKingdee_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.xlsx');
    toast('ดาวน์โหลด ' + rows.length + ' รายการ');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}

// Excel นับสต๊อกเต็มรูปแบบ: รวมทุกรายการ + ยอดนับและชื่อคนนับแยกตามครั้งที่ 1, 2, 3...
// ======================= 📑 ใบปรับยอดสต๊อก (หลังนับ) =======================
// เทียบผลนับ (ครั้งที่ยึด/ครั้งล่าสุดของแต่ละช่อง) กับยอด Kingdee ราย รหัส + Lot + ช่อง · เฉพาะช่องที่นับแล้วในรอบนี้
// หักกลบก่อน: รหัส+Lot เดียวกัน ช่องหนึ่งขาด อีกช่องเกิน = วางผิดที่ → ใบโอนย้าย (调拨) ไม่ใช่ของได้/เสีย
// ที่เหลือ: เกิน = 盘盈 (รับเข้าอื่นๆ) · ขาด = 盘亏 (จ่ายออกอื่นๆ) · Export Excel แยกชีตพร้อมคีย์/นำเข้า Kingdee
var ADJ_REASONS = ['', 'ผิดที่', 'นับผิด/ยอดเดิมผิด', 'เบิกไม่บันทึก', 'รับไม่บันทึก', 'ของเสีย/ชำรุด', 'สูญหาย', 'Lot ผิด', 'อื่นๆ'];
function stkAdjCompute() {
  var x = kdCompute();
  var counted = {}, nTodo = 0;
  Object.keys(x.bins).forEach(function (loc) { var b = x.bins[loc]; if (b.st !== 'todo') counted[loc] = 1; else if (b.sc) nTodo++; });
  var K = {}, A = {}, info = {}, whK = {}, whOfLoc = {}, unitP = {};
  function key(loc, part, lot) { return loc + '\u0001' + part + '\u0001' + lot; }
  KD.rows.forEach(function (r) {
    if (r[7] && !whOfLoc[r[0]]) whOfLoc[r[0]] = r[7];
    if (r[4] && !unitP[r[1]]) unitP[r[1]] = r[4];
    if (!info[r[1]]) info[r[1]] = { name: r[5] || '', spec: r[6] || '' };
    if (!counted[r[0]]) return;
    var k = key(r[0], r[1], r[2]);
    K[k] = (K[k] || 0) + (Number(r[3]) || 0); if (r[7]) whK[k] = r[7];
  });
  function locWh(loc, k) { return (k && whK[k]) || whOf(loc) || whOfLoc[loc] || ''; }
  var units = {}, noQty = {}, pending = 0, pubA = {}, pubAt = {};
  stockAllItems().forEach(function (it) {
    if (isTestUser(it.by)) return;
    var q = kdNum(it.qty);
    if (isVirtLoc(it.loc)) {   // ของที่นับในกอง/พาเลท + งาน Public → ใช้เทียบกับ Public area ของ Kingdee
      if (q == null) return; var pk = it.part + '\u0001' + it.lot; pubA[pk] = (pubA[pk] || 0) + q; (pubAt[pk] = pubAt[pk] || {})[virtName(it.loc)] = 1; return;
    }
    if (!counted[it.loc]) return;
    var k = key(it.loc, it.part, it.lot);
    if (q == null) noQty[k] = 1; else A[k] = (A[k] || 0) + q;
    if (!(k in A)) A[k] = A[k] || 0;
    if (it.unit) units[k] = it.unit;
    if (it.pending) pending++;
  });
  stockOutsActive().forEach(function (o) {   // ตัดยอดออกหลังนับ → ใบปรับยอดใช้ยอดสุทธิ
    if (isVirtLoc(o.loc) || !counted[o.loc]) return;
    var k = key(o.loc, o.part, o.lot); if (k in A) A[k] = Math.round((A[k] - o.q) * 1e6) / 1e6;
  });
  function r3(n) { return Math.round(n * 1000) / 1000; }
  var lines = [], seenK = {};
  Object.keys(K).concat(Object.keys(A)).forEach(function (k) {
    if (seenK[k]) return; seenK[k] = 1;
    var p = k.split('\u0001'), kq = K[k] || 0, aq = A[k] || 0, inf = info[p[1]] || bomInfo(p[1]) || {};
    var unitK = unitP[p[1]] || '', unitA = units[k] || '';
    // หน่วยบนป้ายไม่ตรง Kingdee (เช่น วัตถุดิบ Kingdee = KG แต่ป้ายพิมพ์ EA) → เตือนอย่างเดียว ยังเทียบตัวเลขตามปกติ
    var unitBad = !!(unitK && unitA && !unitSame(unitK, unitA));
    var d = r3(aq - kq);
    var eq = !noQty[k] && (kdQtyEq(kq, aq) || (kq === 0 && aq === 0));
    lines.push({ loc: p[0], part: p[1], lot: p[2], wh: locWh(p[0], k), name: inf.name || '', spec: inf.spec || '',
      unit: unitK || unitA, unitA: unitA, k: kq, a: aq, d: eq ? 0 : d, eq: eq, unitBad: unitBad, noQty: !!noQty[k], left: eq ? 0 : d, notes: [] });
  });
  lines.sort(function (a, b) { return a.part < b.part ? -1 : a.part > b.part ? 1 : a.lot < b.lot ? -1 : a.lot > b.lot ? 1 : a.loc < b.loc ? -1 : 1; });
  var act = lines.filter(function (l) { return !l.eq && !l.noQty; });
  function note(l, t) { if (l.notes.indexOf(t) < 0) l.notes.push(t); }
  // ① ในช่องเดียวกัน: นับแบบไม่มี Lot ↔ Lot ที่ Kingdee มีแต่นับไม่เจอ (รหัสเดียวกัน) → ถือว่าเป็นของเดียวกัน ไม่ต้องปรับ
  var byLocPart = {};
  act.forEach(function (l) { (byLocPart[l.loc + '\u0001' + l.part] = byLocPart[l.loc + '\u0001' + l.part] || []).push(l); });
  var fills = 0;
  Object.keys(byLocPart).forEach(function (g) {
    var arr = byLocPart[g], nl = arr.filter(function (l) { return !l.lot && l.left > 0; })[0]; if (!nl) return;
    arr.filter(function (l) { return l.lot && l.left < 0; }).sort(function (a, b) { return a.left - b.left; }).forEach(function (s) {
      if (nl.left <= 0) return; var q = r3(Math.min(-s.left, nl.left));
      s.left = r3(s.left + q); nl.left = r3(nl.left - q); fills++;
      note(s, 'นับแบบไม่มี Lot ' + kdFmt(q) + ' (ช่องเดียวกัน)'); note(nl, 'ใช้แทน Lot ' + s.lot + ' ' + kdFmt(q));
    });
  });
  // ② โอนย้ายระหว่างช่องที่นับแล้ว: รหัส+Lot เดียวกัน (ข้ามคลังได้ — 调拨 ระบุคลังต้น/ปลายแยกกัน) · ของนับไม่มี Lot จับคู่กับ Lot ใดก็ได้ของรหัสนั้น
  var moves = [], wait = [];
  function pair(shorts, overs, tag) {
    shorts.sort(function (a, b) { return a.left - b.left; }); overs.sort(function (a, b) { return b.left - a.left; });
    shorts.forEach(function (s) {
      overs.forEach(function (o) {
        if (s.left >= 0 || o.left <= 0 || s.loc === o.loc) return;
        var q = r3(Math.min(-s.left, o.left)), lot = s.lot || o.lot;
        moves.push({ part: s.part, lot: lot, name: s.name, spec: s.spec, unit: s.unit, wh: s.wh, from: s.loc, fromWh: s.wh, to: o.loc, toWh: o.wh, q: q, note: tag || '' });
        s.left = r3(s.left + q); o.left = r3(o.left - q); s.mv = (s.mv || 0) - q; o.mv = (o.mv || 0) + q;
      });
    });
  }
  var gPL = {}, gP = {};
  act.forEach(function (l) { (gPL[l.part + '\u0001' + l.lot] = gPL[l.part + '\u0001' + l.lot] || []).push(l); (gP[l.part] = gP[l.part] || []).push(l); });
  Object.keys(gPL).forEach(function (g) { pair(gPL[g].filter(function (l) { return l.left < 0; }), gPL[g].filter(function (l) { return l.left > 0; })); });
  Object.keys(gP).forEach(function (g) {
    pair(gP[g].filter(function (l) { return l.left < 0 && l.lot; }), gP[g].filter(function (l) { return l.left > 0 && !l.lot; }), 'นับไม่มี Lot — ใช้ Lot ต้นทาง');
    pair(gP[g].filter(function (l) { return l.left < 0 && !l.lot; }), gP[g].filter(function (l) { return l.left > 0 && l.lot; }), 'Kingdee ไม่มี Lot');
  });
  // ③ ของเกินในช่อง ↔ Kingdee อยู่ Public area (ยอด Public ของ Kingdee ที่ยังไม่เจอในกอง/พาเลท) → โอนจาก Public area
  var pubK = {}, pubWh = {};
  (KD.pub || []).forEach(function (r) { var pk = r[1] + '\u0001' + r[2]; pubK[pk] = (pubK[pk] || 0) + (Number(r[3]) || 0); if (r[7]) pubWh[pk] = r[7]; });
  var pubFree = {}; Object.keys(pubK).forEach(function (pk) { var v = r3(pubK[pk] - (pubA[pk] || 0)); if (v > 0) pubFree[pk] = v; });
  var pubExtra = {}; Object.keys(pubA).forEach(function (pk) { var v = r3(pubA[pk] - (pubK[pk] || 0)); if (v > 0) pubExtra[pk] = v; });
  function lotsOf(m, l) { return Object.keys(m).filter(function (pk) { var p = pk.split('\u0001'); return p[0] === l.part && (l.lot ? p[1] === l.lot : true); }).sort(function (a, b) { return m[b] - m[a]; }); }
  act.filter(function (l) { return l.left > 0; }).forEach(function (o) {
    lotsOf(pubFree, o).forEach(function (pk) {
      if (o.left <= 0 || pubFree[pk] <= 0) return; var q = r3(Math.min(o.left, pubFree[pk])), lot = pk.split('\u0001')[1];
      moves.push({ part: o.part, lot: lot, name: o.name, spec: o.spec, unit: o.unit, wh: pubWh[pk] || o.wh, from: 'Public area', fromWh: pubWh[pk] || o.wh, to: o.loc, toWh: o.wh, q: q, note: 'Kingdee อยู่ Public area' + (o.lot ? '' : ' · นับไม่มี Lot') });
      pubFree[pk] = r3(pubFree[pk] - q); o.left = r3(o.left - q); o.mv = (o.mv || 0) + q;
    });
  });
  // ④ ของขาดในช่อง ↔ นับเจอในกอง/พาเลท / งาน Public (เกิน Public ของ Kingdee) → โอนไป Public area
  act.filter(function (l) { return l.left < 0; }).forEach(function (s) {
    lotsOf(pubExtra, s).forEach(function (pk) {
      if (s.left >= 0 || pubExtra[pk] <= 0) return; var q = r3(Math.min(-s.left, pubExtra[pk])), lot = pk.split('\u0001')[1];
      moves.push({ part: s.part, lot: lot || s.lot, name: s.name, spec: s.spec, unit: s.unit, wh: s.wh, from: s.loc, fromWh: s.wh, to: 'Public area', toWh: s.wh, q: q, note: 'นับเจอที่ ' + Object.keys(pubAt[pk] || {}).slice(0, 3).join(', ') });
      pubExtra[pk] = r3(pubExtra[pk] - q); s.left = r3(s.left + q); s.mv = (s.mv || 0) - q;
    });
  });
  // ⑤ ของเกินที่ Kingdee ยังอยู่ช่องที่ "ยังไม่นับ" → ยังสรุปไม่ได้ (ไปนับช่องนั้นก่อน) · ไม่เอาไปทำ 盘盈
  var unc = {};
  KD.rows.forEach(function (r) { if (counted[r[0]]) return; var pk = r[1] + '\u0001' + r[2]; (unc[pk] = unc[pk] || []).push({ loc: r[0], q: Number(r[3]) || 0, wh: r[7] || '' }); });
  act.filter(function (l) { return l.left > 0; }).forEach(function (o) {
    lotsOf(unc, o).forEach(function (pk) {
      unc[pk].forEach(function (u) {
        if (o.left <= 0 || u.q <= 0) return; var q = r3(Math.min(o.left, u.q));
        wait.push({ part: o.part, lot: pk.split('\u0001')[1], name: o.name, spec: o.spec, unit: o.unit, from: u.loc, fromWh: u.wh, to: o.loc, toWh: o.wh, q: q });
        u.q = r3(u.q - q); o.left = r3(o.left - q); o.wait = (o.wait || 0) + q;
      });
    });
  });
  // คำใบ้ให้บรรทัดที่เหลือ
  act.forEach(function (l) {
    if (l.left > 0 && l.lot && !l.k) {
      var oth = lines.filter(function (y) { return y.loc === l.loc && y.part === l.part && y.lot !== l.lot && y.k; }).map(function (y) { return y.lot; });
      if (oth.length) note(l, 'Lot ไม่ตรง Kingdee (ช่องนี้ Kingdee มี Lot ' + oth.slice(0, 3).join(', ') + ')');
    }
    if (l.left > 0 && !l.lot) note(l, 'นับแบบไม่มี Lot — ตรวจ Lot ก่อนรับเข้า');
    if (l.left > 0) {   // Kingdee มีรหัส(+Lot) นี้ที่อื่นนอกผัง → บอกไว้ให้ตรวจก่อนทำ 盘盈
      var w = {}; (KD.other || []).concat((KD.pubX || []).map(function (r) { return ['Public area', r[1], r[2], r[3], r[7]]; })).forEach(function (r) {
        if (r[1] !== l.part || (l.lot && r[2] !== l.lot)) return; var t = (r[0] ? r[0] + ' · ' : '') + r[4]; w[t] = (w[t] || 0) + r[3];
      });
      var ws = Object.keys(w).sort(function (a, b) { return w[b] - w[a]; });
      if (ws.length) note(l, 'Kingdee มี' + (l.lot ? ' Lot นี้' : 'รหัสนี้') + 'ที่ ' + ws.slice(0, 3).map(function (t) { return t + ' (' + kdFmt(w[t]) + ')'; }).join(', ') + (ws.length > 3 ? ' +' + (ws.length - 3) : ''));
    }
  });
  lines.forEach(function (l) { if (l.unitBad) note(l, 'หน่วยบนป้าย ' + l.unitA + ' ≠ Kingdee ' + l.unit); });
  var gain = [], loss = [], check = [];
  lines.forEach(function (l) {
    if (l.noQty) { check.push(l); return; }
    if (l.left > 0) gain.push(l); else if (l.left < 0) loss.push(l);
  });
  var tot = function (arr, f) { return r3(arr.reduce(function (s, v) { return s + f(v); }, 0)); };
  return { lines: lines, moves: moves, wait: wait, gain: gain, loss: loss, check: check, nTodo: nTodo, nBins: Object.keys(counted).length, pending: pending, fills: fills,
    nEq: lines.filter(function (l) { return l.eq; }).length,
    gainQ: tot(gain, function (l) { return l.left; }), lossQ: tot(loss, function (l) { return -l.left; }), moveQ: tot(moves, function (m) { return m.q; }) };
}
function openStockAdjust() {
  if (!KD.rows.length) { toast('ยังไม่มียอด Kingdee — โหลดยอด Kingdee ก่อน', 3500); return; }
  var r = stkAdjCompute(), f = kdFmt;
  var ira = r.lines.length ? Math.round(r.nEq / r.lines.length * 1000) / 10 : 0;
  function lineRow(l, q) { return '<tr><td>' + esc(l.loc) + '</td><td><b>' + esc(l.part) + '</b>' + (l.lot ? '<br><span class="muted">' + esc(l.lot) + '</span>' : '<br><span class="err-text">ไม่มี Lot</span>') + (l.notes && l.notes.length ? '<br><span class="small adj-note">💡 ' + l.notes.map(esc).join('<br>💡 ') + '</span>' : '') + '</td><td class="num">' + f(l.k) + '</td><td class="num">' + f(l.a) + '</td><td class="num"><b>' + (q > 0 ? '+' : '') + f(q) + '</b> ' + esc(l.unit) + '</td></tr>'; }
  function tbl(head, rows, more) { return rows ? '<div class="adm-del-list"><table class="kd-table"><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>' + (more || '') : '<div class="small muted">— ไม่มี —</div>'; }
  var lh = '<th>ช่อง</th><th>รหัส · Lot</th><th class="num">Kingdee</th><th class="num">นับได้</th><th class="num">ปรับ</th>';
  var cut = function (arr) { return arr.length > 150 ? '<div class="small muted">… อีก ' + (arr.length - 150) + ' รายการ (ดูทั้งหมดใน Excel)</div>' : ''; };
  openModal('<h3>📑 ใบปรับยอดสต๊อก</h3>' +
    '<p class="small muted">เทียบผลนับ (ครั้งที่ยึด/ครั้งล่าสุด) กับยอด Kingdee' + (KD.snapshotAt ? ' ณ ' + esc(fmtWhen(KD.snapshotAt)) : '') + ' ราย รหัส + Lot + ช่อง · เฉพาะ <b>' + r.nBins + '</b> ช่องที่นับแล้ว' +
      (r.nTodo ? ' · <span class="err-text">ยังไม่นับ ' + r.nTodo + ' ช่อง (ไม่รวม)</span>' : '') + ' · ของในกอง/พาเลท + งาน Public ใช้หักกลบกับ Public area ของ Kingdee' +
      (r.fills ? ' · นับแบบไม่มี Lot จับคู่กับ Lot ของ Kingdee ในช่องเดียวกันแล้ว ' + r.fills + ' รายการ' : '') + '</p>' +
    (r.pending ? '<div class="msg warn small">⚠ มีรายการนับในเครื่องที่ยังไม่ได้ส่ง ' + r.pending + ' รายการ</div>' : '') +
    '<div class="adj-tiles"><div><b>' + ira + '%</b><span>ตรง (' + r.nEq + '/' + r.lines.length + ')</span></div>' +
      '<div><b>' + r.moves.length + '</b><span>↔️ โอนย้าย (ผิดที่)</span></div>' +
      '<div class="g"><b>' + r.gain.length + '</b><span>🔺 盘盈 เกิน +' + f(r.gainQ) + '</span></div>' +
      '<div class="l"><b>' + r.loss.length + '</b><span>🔻 盘亏 ขาด −' + f(r.lossQ) + '</span></div>' +
      (r.wait.length ? '<div class="w"><b>' + r.wait.length + '</b><span>⏳ รอนับช่องต้นทาง</span></div>' : '') +
      (r.check.length ? '<div class="w"><b>' + r.check.length + '</b><span>⚠ ต้องตรวจ (ไม่มียอด)</span></div>' : '') + '</div>' +
    '<p class="small">ขั้นตอน: ① ตรวจรายการ ② ใส่เหตุผลใน Excel ③ หัวหน้าอนุมัติ ④ ทำ <b>调拨单</b> ก่อน แล้วค่อย <b>其他入库 (盘盈)</b> / <b>其他出库 (盘亏)</b> ใน Kingdee</p>' +
    '<h4>↔️ โอนย้าย (หักกลบช่องที่ขาดกับช่องที่เกิน รหัส+Lot เดียวกัน)</h4>' +
    tbl('<th>รหัส · Lot</th><th>จากช่อง</th><th>ไปช่อง</th><th class="num">จำนวน</th>', r.moves.slice(0, 150).map(function (m) {
      return '<tr><td><b>' + esc(m.part) + '</b>' + (m.lot ? '<br><span class="muted">' + esc(m.lot) + '</span>' : '') + (m.note ? '<br><span class="small adj-note">💡 ' + esc(m.note) + '</span>' : '') + '</td><td>' + esc(m.from) + '</td><td>' + esc(m.to) + '</td><td class="num"><b>' + f(m.q) + '</b> ' + esc(m.unit) + '</td></tr>';
    }).join(''), cut(r.moves)) +
    (r.wait.length ? '<h4>⏳ Kingdee อยู่ช่องที่ยังไม่นับ — นับช่องต้นทางก่อน แล้วค่อยสรุป (ยังไม่นับเป็น 盘盈)</h4>' +
      tbl('<th>รหัส · Lot</th><th>Kingdee อยู่ช่อง</th><th>นับเจอที่</th><th class="num">จำนวน</th>', r.wait.slice(0, 150).map(function (m) {
        return '<tr><td><b>' + esc(m.part) + '</b>' + (m.lot ? '<br><span class="muted">' + esc(m.lot) + '</span>' : '') + '</td><td>' + esc(m.from) + ' <span class="err-text small">ยังไม่นับ</span></td><td>' + esc(m.to) + '</td><td class="num"><b>' + f(m.q) + '</b> ' + esc(m.unit) + '</td></tr>';
      }).join(''), cut(r.wait)) : '') +
    '<h4>🔺 盘盈 ของเกิน → รับเข้าอื่นๆ</h4>' + tbl(lh, r.gain.slice(0, 150).map(function (l) { return lineRow(l, l.left); }).join(''), cut(r.gain)) +
    '<h4>🔻 盘亏 ของขาด → จ่ายออกอื่นๆ</h4>' + tbl(lh, r.loss.slice(0, 150).map(function (l) { return lineRow(l, l.left); }).join(''), cut(r.loss)) +
    (r.check.length ? '<h4>⚠ ต้องตรวจก่อนปรับ (มีรายการที่ไม่ได้ใส่ยอด)</h4>' + tbl(lh, r.check.slice(0, 150).map(function (l) { return lineRow(l, l.d); }).join(''), cut(r.check)) : '') +
    '<div class="actions"><button class="btn primary" id="adjXls">⬇ Excel ใบปรับยอด</button><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  $('adjXls').onclick = function () { exportStockAdjust(r); };
}
function exportStockAdjust(r) {
  loadScriptOnce(XLSX_URL).then(function () {
    var round = (KD.count && KD.count.round) || {}, wb = XLSX.utils.book_new(), now = new Date().toLocaleString('th-TH');
    var rk = String(round.start || '').replace(/[^0-9]/g, '').slice(0, 12);
    var reasonHint = 'เหตุผล (' + ADJ_REASONS.filter(String).join(' / ') + ')';
    function sheet(name, rows, widths) { var ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = widths.map(function (w) { return { wch: w }; }); XLSX.utils.book_append_sheet(wb, ws, name); }
    var ira = r.lines.length ? Math.round(r.nEq / r.lines.length * 1000) / 10 : 0;
    sheet('สรุป', [
      ['ใบปรับยอดสต๊อก'], ['รอบนับ', round.name || '', round.start || ''], ['ยอด Kingdee ณ', KD.snapshotAt || ''], ['ส่งออกโดย', S.user || '', now], [],
      ['ช่องที่นับแล้ว (รวมในใบนี้)', r.nBins], ['ช่องที่ยังไม่นับ (ไม่รวม)', r.nTodo], ['รายการทั้งหมด (รหัส+Lot+ช่อง)', r.lines.length],
      ['ตรง', r.nEq, 'ความแม่นยำ (IRA) %', ira], ['โอนย้าย (ผิดที่) รายการ', r.moves.length, 'จำนวนรวม', r.moveQ],
      ['รอนับช่องต้นทาง (Kingdee อยู่ช่องที่ยังไม่นับ)', r.wait.length],
      ['盘盈 ของเกิน รายการ', r.gain.length, 'จำนวนรวม', r.gainQ], ['盘亏 ของขาด รายการ', r.loss.length, 'จำนวนรวม', r.lossQ], ['ต้องตรวจก่อนปรับ', r.check.length], [],
      ['ขั้นตอน'], ['1. ตรวจรายการในชีต "ทั้งหมด" ใส่เหตุผลทุกบรรทัดที่ต้องปรับ'], ['2. หัวหน้าตรวจ/อนุมัติ (ลงชื่อด้านล่าง)'],
      ['3. คีย์/นำเข้า Kingdee: 调拨单 (โอนย้าย) ก่อน → 其他入库单 (盘盈) → 其他出库单 (盘亏)'], ['4. หลังปรับ ดึงยอด Kingdee ใหม่ในแอป แล้วเปิดใบปรับยอดอีกครั้ง — ควรเหลือ 0 รายการ'], [],
      ['ผู้จัดทำ', '', 'วันที่', ''], ['ผู้ตรวจสอบ', '', 'วันที่', ''], ['ผู้อนุมัติ', '', 'วันที่', '']
    ], [34, 22, 20, 14]);
    var hd = ['物料编码 รหัส', '物料名称 ชื่อ', '规格型号 Spec', '批号 Lot', '单位 หน่วย'];
    sheet('ทั้งหมด', [hd.concat(['仓库 คลัง', '仓位 ช่อง', 'ยอด Kingdee', 'นับได้', 'ต่าง', 'โอนย้าย', 'ปรับได้/เสีย', 'สถานะ', reasonHint, 'หมายเหตุ'])].concat(r.lines.map(function (l) {
      var st = l.eq ? 'ตรง' : l.noQty ? 'ไม่มียอด' : l.left > 0 ? '盘盈 เกิน' : l.left < 0 ? '盘亏 ขาด' : l.wait ? 'รอนับช่องต้นทาง' : l.mv ? 'ผิดที่ (โอนย้าย)' : 'หักกลบแล้ว (นับไม่มี Lot)';
      return [l.part, l.name, l.spec, l.lot, l.unit, l.wh, l.loc, l.k, l.a, l.d, l.mv || '', l.left || '', st, l.mv && !l.left ? 'ผิดที่' : '', (l.notes || []).join(' · ')];
    })), [16, 28, 18, 14, 8, 16, 12, 11, 11, 10, 10, 11, 18, 22, 50]);
    sheet('调拨单 โอนย้าย', [hd.concat(['调出仓库 คลังต้นทาง', '调出仓位 ช่องต้นทาง', '调入仓库 คลังปลายทาง', '调入仓位 ช่องปลายทาง', '调拨数量 จำนวน', '备注 หมายเหตุ'])].concat(r.moves.map(function (m) {
      return [m.part, m.name, m.spec, m.lot, m.unit, m.fromWh || m.wh, m.from, m.toWh || m.wh, m.to, m.q, 'ปรับจากการนับสต๊อก ' + rk + ' (ผิดที่)' + (m.note ? ' · ' + m.note : '')];
    })), [16, 28, 18, 14, 8, 16, 12, 16, 12, 12, 40]);
    if (r.wait.length) sheet('รอนับช่องต้นทาง', [hd.concat(['Kingdee อยู่คลัง', 'Kingdee อยู่ช่อง (ยังไม่นับ)', 'นับเจอคลัง', 'นับเจอช่อง', 'จำนวน'])].concat(r.wait.map(function (m) {
      return [m.part, m.name, m.spec, m.lot, m.unit, m.fromWh, m.from, m.toWh, m.to, m.q];
    })), [16, 28, 18, 14, 8, 16, 14, 16, 12, 12]);
    var adjRow = function (l, q) { return [l.part, l.name, l.spec, l.lot, l.unit, l.wh, l.loc, q, '', 'ปรับจากการนับสต๊อก ' + rk + ' · Kingdee ' + l.k + ' นับได้ ' + l.a + ((l.notes || []).length ? ' · ' + l.notes.join(' · ') : '')]; };
    var ah = hd.concat(['仓库 คลัง', '仓位 ช่อง', '数量 จำนวน', reasonHint, '备注 หมายเหตุ']);
    sheet('盘盈 其他入库', [ah].concat(r.gain.map(function (l) { return adjRow(l, l.left); })), [16, 28, 18, 14, 8, 16, 12, 11, 22, 36]);
    sheet('盘亏 其他出库', [ah].concat(r.loss.map(function (l) { return adjRow(l, -l.left); })), [16, 28, 18, 14, 8, 16, 12, 11, 22, 36]);
    if (r.check.length) sheet('ต้องตรวจ', [hd.concat(['仓位 ช่อง', 'ยอด Kingdee', 'นับได้', 'ปัญหา'])].concat(r.check.map(function (l) {
      return [l.part, l.name, l.spec, l.lot, l.unit, l.loc, l.k, l.a, 'มีรายการที่ไม่ได้ใส่ยอด'];
    })), [16, 28, 18, 14, 8, 12, 11, 11, 24]);
    XLSX.writeFile(wb, 'ใบปรับยอดสต๊อก_' + (rk || 'รอบ') + '.xlsx');
    toast('ดาวน์โหลดใบปรับยอดแล้ว');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ ตรวจอินเทอร์เน็ต', 3500); });
}
function exportStockCount(rg) {
  var x = kdCompute();
  var raw = stockAllRawItems().filter(function (it) { return !isTestUser(it.by); });
  // ช่วงเวลา: ยอด/สถานะของแต่ละช่องคิดจากข้อมูลทั้งหมดเหมือนเดิม · แสดงเฉพาะช่อง/รายการสแกนที่นับในช่วงเวลาที่เลือก
  var inR = xpRangeFn(rg), rawR = rg ? raw.filter(function (it) { return inR(it.at); }) : raw, rgLocs = {};
  rawR.forEach(function (it) { rgLocs[it.loc] = 1; });
  Promise.all([loadScriptOnce(XLSX_URL), loadRptIdx()]).then(function () {
    var lot = KD.mode === 'lot';
    function kk(part, l) { return lot ? part + '|' + l : part; }
    // หมายเหตุที่ผู้นับเลือก/พิมพ์ (ไม่มี QR code · ไม่มี Lot · NG · Pilot run · อื่นๆ: …) รวมต่อ ช่อง + รหัส(+Lot) ไม่ซ้ำ
    var ntMap = {};
    raw.forEach(function (it) { if (!it.nt) return; var m = ntMap[it.loc + '||' + kk(it.part, it.lot)] || (ntMap[it.loc + '||' + kk(it.part, it.lot)] = {}); String(it.nt).split(' · ').forEach(function (x) { x = x.trim(); if (x) m[x] = 1; }); });
    function ntOf(loc, key) { return Object.keys(ntMap[loc + '||' + key] || {}).join(' · '); }
    // ผลตรวจหมายเหตุ: ต่อรายการสแกน (nckOne) และสรุปต่อช่อง+รหัส (nckSum) · เฉพาะหมายเหตุที่ต้องตรวจ (ตาม noteIndex)
    var nckNeed = {}, nckSumM = {}, nchk = (KD.count && KD.count.nchk) || {};
    try { var nix = noteIndex(); Object.keys(nix).forEach(function (l) { nix[l].list.forEach(function (x) { nckNeed[x.it.id] = x; var sk = l + '||' + kk(x.it.part, x.it.lot), m = nckSumM[sk] || (nckSumM[sk] = { n: 0, ok: 0, res: {} }); m.n++; if (x.chk) { m.ok++; m.res[x.chk[1]] = 1; } }); }); } catch (e) { /* ไม่มีข้อมูลหมายเหตุ */ }
    function nckOne(id, nt) {
      var c = nchk[id], need = nckNeed[id];
      if (c && c[0] !== nt) return { 'ผลตรวจหมายเหตุ': need ? 'รอตรวจใหม่ (แก้หมายเหตุหลังตรวจ)' : '', 'รายละเอียดผลตรวจ': '', 'ผู้ตรวจ': '', 'เวลาตรวจ': '' };
      if (c) return { 'ผลตรวจหมายเหตุ': c[1] || '', 'รายละเอียดผลตรวจ': c[2] || '', 'ผู้ตรวจ': c[3] || '', 'เวลาตรวจ': String(c[4] || '').slice(0, 16) };
      return { 'ผลตรวจหมายเหตุ': need ? 'รอตรวจ' : (nt && noteHuman(nt).length ? 'ไม่ต้องตรวจ (ไม่ได้ใช้ยอดครั้งนี้)' : ''), 'รายละเอียดผลตรวจ': '', 'ผู้ตรวจ': '', 'เวลาตรวจ': '' };
    }
    function nckSum(sk) { var m = nckSumM[sk]; return m ? 'ตรวจแล้ว ' + m.ok + '/' + m.n + (Object.keys(m.res).length ? ' · ' + Object.keys(m.res).join(', ') : '') : ''; }
    function nckRow(r) { return nckOne(r._nid, r._nt); }
    var passMap = {}, maxPass = 1;
    raw.forEach(function (it) {
      var p = it.pass || 1;
      if (p > maxPass) maxPass = p;
      var k = it.loc + '||' + kk(it.part, it.lot);
      var m = passMap[k] || (passMap[k] = {});
      var e = m[p] || (m[p] = { q: 0, hasQty: false, by: {}, qs: [], fs: [], n: 0 });
      var q = kdNum(it.qty);
      e.n++;
      if (q != null) { e.q += q; e.hasQty = true; if (it.f) e.fs.push(it.f); else e.qs.push(q); }
      if (it.by) e.by[it.by] = 1;
    });
    Object.keys(x.bins).forEach(function (loc) {
      var b = x.bins[loc], pMax = 1 + (b.rc || 0);
      if (pMax > maxPass) maxPass = pMax;
    });

    // ดัชนีข้ามช่อง: ของที่นับเจอแต่ Kingdee ไม่มี (aOnly) / Kingdee มีแต่ไม่เจอ (kOnly) / ช่องที่ Kingdee มีรหัสนี้ (kAt)
    var aOnly = {}, kOnly = {}, kAt = {};
    Object.keys(x.bins).forEach(function (loc) {
      x.bins[loc].keys.forEach(function (y) {
        if (y.a && !y.k) (aOnly[y.part] = aOnly[y.part] || []).push({ loc: loc, lot: y.lot });
        if (y.k && !y.a) (kOnly[y.part] = kOnly[y.part] || []).push({ loc: loc, lot: y.lot });
        if (y.k) (kAt[y.part] = kAt[y.part] || []).push(loc);
      });
    });
    function locList(arr, loc, lotPref) {
      var l = arr.filter(function (o) { return o.loc !== loc; });
      var same = lotPref ? l.filter(function (o) { return o.lot === lotPref; }) : [];
      var seen = {}, out = (same.length ? same : l).map(function (o) { return o.loc; }).filter(function (v) { if (seen[v]) return false; seen[v] = 1; return true; });
      return out.length ? out.slice(0, 3).join(', ') + (out.length > 3 ? ' +' + (out.length - 3) : '') : '';
    }
    // วิธีคำนวณของแต่ละครั้ง (แบบเดียวกับที่แสดงในแอป): สูตรที่พิมพ์เอง + กล่องที่สแกน จัดกลุ่ม เช่น 43×20+293 หรือ 3×100+50
    function passFormula(pe) {
      var g = {}; pe.qs.forEach(function (q) { g[q] = (g[q] || 0) + 1; });
      var ks = Object.keys(g).map(Number).sort(function (a, b) { return g[b] - g[a] || b - a; });
      var nf = function (q) { return String(Math.round(q * 1000) / 1000); };
      return pe.fs.concat(ks.map(function (q) { return g[q] > 1 ? g[q] + '×' + nf(q) : nf(q); })).join('+');
    }
    var tagAt = {}; // ของที่นับเจอในกอง/พาเลท (ป้าย TAG-) → ใช้บอก "เจอที่กอง X"
    raw.forEach(function (it) { if (isTagLoc(it.loc)) (tagAt[it.part] = tagAt[it.part] || []).push({ loc: virtName(it.loc), lot: it.lot }); });
    var reasonCount = {};
    // สาเหตุที่ไม่ตรง (ภาษาคน) + ประเภท สำหรับชีตสรุป
    function mismatchReason(loc, b, y, pm) {
      var out = [], cat = '';
      var f = function (n) { return kdFmt(n); }, un = (y.k && y.k.unit) || (y.a && y.a.unit) || '';
      if (b.st === 'todo') return { t: '', c: '' };
      if (y.a && y.a.out) out.push('ตัดออกหลังนับ −' + f(y.a.out) + ' (นับได้ ' + f(y.a.q0) + ' → เหลือ ' + f(y.a.q) + ')');
      if (y.eq) { /* ตรง */ }
      else if (y.unitBad) { cat = 'หน่วยไม่ตรง'; out.push('หน่วยไม่ตรง: Kingdee ' + y.k.unit + ' · นับ ' + y.a.unit); }
      else if (y.a && y.a.noQty) { cat = 'ไม่ระบุจำนวน'; out.push('สแกนแล้วไม่ระบุจำนวน'); }
      else if (y.k && y.a) {
        var d = y.a.q - y.k.q; cat = 'จำนวนไม่ตรง';
        out.push('จำนวนไม่ตรง: Kingdee ' + f(y.k.q) + ' · นับได้ ' + f(y.a.q) + ' ' + un + ' (' + (d < 0 ? 'ขาด ' + f(-d) : 'เกิน ' + f(d)) + ')');
      } else if (y.k && !y.a) {
        var sib = lot ? b.keys.filter(function (z) { return z.part === y.part && z.a && !z.k; }) : [];
        if (sib.length) {
          cat = 'Lot ไม่ตรง';
          var sq = sib.reduce(function (t, z) { return t + (z.a.noQty ? 0 : z.a.q); }, 0);
          out.push('Lot ไม่ตรง: Kingdee ' + (y.lot || '-') + ' · นับได้ ' + sib.map(function (z) { return z.lot || '-'; }).join(', ') +
            (sq === y.k.q ? ' (จำนวนเท่ากัน ' + f(sq) + ')' : ' (Kingdee ' + f(y.k.q) + ' · นับ ' + f(sq) + ')'));
        } else {
          var at = locList((aOnly[y.part] || []).concat(tagAt[y.part] || []), loc, y.lot); cat = at ? 'ไม่พบในช่อง (เจอที่ช่องอื่น)' : 'ไม่พบในช่อง';
          out.push('ไม่พบในช่อง (Kingdee ' + f(y.k.q) + ' ' + un + ')' + (at ? ' — เจอที่ ' + at : ''));
        }
      } else if (y.a && !y.k) {
        var sib2 = lot ? b.keys.filter(function (z) { return z.part === y.part && z.k && !z.a; }) : [];
        if (sib2.length) { cat = 'Lot ไม่ตรง'; out.push('Lot ไม่ตรง: นับได้ ' + (y.lot || '-') + ' · Kingdee ' + sib2.map(function (z) { return z.lot || '-'; }).join(', ')); }
        else {
          var kl = locList((kAt[y.part] || []).map(function (l) { return { loc: l }; }), loc);
          cat = kl ? 'Kingdee อยู่ช่องอื่น' : 'Kingdee ไม่มีรหัสนี้';
          out.push(kl ? 'Kingdee ไม่มีในช่องนี้ — ใน Kingdee อยู่ที่ ' + kl : 'Kingdee ไม่มีรหัสนี้ในคลัง');
        }
      }
      // นับแต่ละครั้งได้ไม่เท่ากัน
      var qs = [];
      for (var p = 1; pm[p]; p++) if (pm[p].hasQty) qs.push('ครั้งที่ ' + p + ' = ' + f(pm[p].q));
      var vals = qs.map(function (t) { return t.split('= ')[1]; });
      if (qs.length > 1 && vals.some(function (v) { return v !== vals[0]; })) { out.push('นับแต่ละครั้งไม่เท่ากัน: ' + qs.join(' · ')); if (!cat) cat = 'นับแต่ละครั้งไม่เท่ากัน'; }
      if (cat) reasonCount[cat] = (reasonCount[cat] || 0) + 1;
      return { t: out.join(' | '), c: cat };
    }
    var rows = [], pkgOf = stockPkgMap();
    Object.keys(x.bins).sort().forEach(function (loc) {
      var b = x.bins[loc];
      b.keys.forEach(function (y) {
        var info = bomInfo(y.part) || {};
        var rsn = mismatchReason(loc, b, y, passMap[loc + '||' + y.key] || {});
        var row = {
          'Location': loc,
          'สถานะช่อง': b.adopted ? kdLabel(b) : KD_ST[b.st][1],
          'หมายเหตุ (การตัดสินใจ)': b.adopted ? 'ยอดนี้อ้างอิงจากการตัดสินใจของแอดมิน: ยึดยอดครั้งที่ ' + b.adopted[0] + ' · ตัดสินใจโดย ' + (b.adopted[2] || '-') + (b.adopted[1] ? ' · ' + String(b.adopted[1]).slice(0, 16) : '') : '',
          'ผลเทียบ': b.st === 'todo' ? 'ยังไม่นับ' : y.eq ? 'ตรง' : !y.a ? 'ไม่เจอ' : !y.k ? 'เกิน (Kingdee ไม่มี)' : y.unitBad ? 'หน่วยต่างกัน' : y.a.noQty ? 'ไม่ระบุจำนวน' : 'จำนวนไม่ตรง',
          'สาเหตุที่ไม่ตรง': rsn.t,
          'ประเภท': rsn.c,
          'รหัสสินค้า': y.part,
          'ชื่อ': (y.k && y.k.name) || info.name || '',
          'Spec': (y.k && y.k.spec) || info.spec || '',
          'Lot': KD.mode === 'lot' ? y.lot : Object.keys((y.k || y.a).lots).join(', '),
          'Pkg (ที่นับได้)': pkgOf(loc, y.key),
          'Kingdee จำนวน': y.k ? y.k.q : '',
          'ยอดนับล่าสุด': y.a && !y.a.noQty ? y.a.q : '',
          'ตัดออกหลังนับ': y.a && y.a.out ? y.a.out : '',
          'ยอดนับก่อนตัดออก': y.a && y.a.out ? y.a.q0 : '',
          'ผลต่าง (ล่าสุด − Kingdee)': y.k && y.a && !y.a.noQty && !y.unitBad ? y.a.q - y.k.q : '',
          'หน่วย': y.k ? y.k.unit : (y.a ? y.a.unit : ''),
          'หมายเหตุ (ผู้นับ)': ntOf(loc, y.key), _nk: loc + '||' + y.key
        };
        var rs1 = KD.mode === 'lot' ? rptStatus(y.part, y.lot, !!y.k) : rptStatusLots(y.part, Object.keys((y.a || y.k).lots), !!y.k);
        row['สถานะ Report (Kingdee)'] = rs1[0]; row['เลข Report'] = rs1[1];
        rptExtra(row, y.part, KD.mode === 'lot' ? [y.lot] : Object.keys((y.a || y.k).lots));
        var pm = passMap[loc + '||' + y.key] || {};
        for (var p = 1; p <= maxPass; p++) {
          var pe = pm[p];
          var markBy = p === 1 ? (b.marked ? b.marked[1] : '') : (b.marked2 && b.marked2[p - 2] ? b.marked2[p - 2][1] : '');
          var names = pe ? Object.keys(pe.by) : [];
          if (markBy && names.indexOf(markBy) < 0) names.push(markBy + ' (กดเสร็จ)');
          row['นับครั้งที่ ' + p + ' (จำนวน)'] = pe && pe.hasQty ? pe.q : '';
          row['นับครั้งที่ ' + p + ' (รายการที่สแกน)'] = pe ? pe.n : '';
          row['นับครั้งที่ ' + p + ' (วิธีคำนวณ)'] = pe ? passFormula(pe) : '';
          row['นับครั้งที่ ' + p + ' (คนนับ)'] = names.join(', ');
        }
        row['ผลสรุป'] = b.stage ? KD_STAGE[b.stage][1] : (b.st === 'diff' || b.st === 'missing' || b.st === 'extra') ? 'ยังไม่กดนับรอบแรก' : '';
        row['นอกผัง'] = b.outPlan ? '➕ นับนอกผัง (ช่องที่ตั้งว่าไม่ต้องนับ)' : '';
        rows.push(row);
      });
    });

    var detailRows = rawR.slice().sort(function (a, b) {
      return a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : (a.pass - b.pass) || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
    }).map(function (it) {
      return rptExtra({
        'Location': it.loc,
        'ครั้งที่นับ': it.pass || 1,
        'รหัสสินค้า': it.part,
        'Lot': it.lot,
        'Pkg': itPkg(it),
        'จำนวน': it.qty,
        'หน่วย': it.unit,
        'สูตรที่พิมพ์': it.f || '',
        'คนนับ': it.by,
        'เวลานับ': it.at,
        'หมายเหตุ': it.nt || '', _nid: it.id, _nt: it.nt || '',
        'QR': it.qr || '',
        'สถานะส่ง': it.pending ? 'รอส่ง' : 'บันทึกแล้ว',
        'สถานะ Report (Kingdee)': rptStatus(it.part, it.lot)[0],
        'เลข Report': rptStatus(it.part, it.lot)[1],
        'พิกัด GPS': gpsShow(it.gps),
        'แผนที่ (GPS)': gpsMapUrl(it.gps)
      }, it.part, [it.lot]);
    });

    var s = x.sum, r = KD.count.round;
    var wb = XLSX.utils.book_new();
    var px = pubCompute(), pubRows = px.rows.map(function (y) {
      var e = y.k || y.a, bom = bomInfo(e.part) || {};
      return { 'รหัสสินค้า': e.part, 'ชื่อ': (y.k && y.k.name) || bom.name || '', 'Lot': e.lot, 'Kingdee Public': y.k ? y.k.q : '', 'นับได้ (รวมทุกงาน)': y.a ? y.a.q : '',
        'หน่วย': (y.k && y.k.unit) || (y.a && y.a.unit) || '', 'ผลต่าง (นับ − Kingdee)': y.k && y.a ? y.a.q - y.k.q : '',
        'ผล': PUB_ST[y.st][1], 'เลขงานที่นับ': y.a ? Object.keys(y.a.jobs).map(function (j) { return j.replace(/^PUB-/, ''); }).join(', ') : '' };
    });
    var pubJobRows = [], pubSheets = [];
    Object.keys(px.jobs).sort().forEach(function (j) {
      var cm = KD.count || {}, m1 = (cm.marks || {})[j], m2 = (cm.marks2 || {})[j] || [];
      px.jobs[j].items.forEach(function (it) {
        if (rg && !inR(it.at)) return;
        pubJobRows.push({ 'เลขงาน': j.replace(/^PUB-/, ''), 'ครั้งที่นับ': it.pass || 1, 'รหัสสินค้า': it.part, 'Lot': it.lot, 'Pkg': itPkg(it), 'จำนวน': it.qty, 'หน่วย': it.unit, 'คนนับ': it.by, 'เวลานับ': it.at,
          'กดเสร็จรอบแรกโดย': m1 ? m1[1] : '', 'กดเสร็จครั้งล่าสุดโดย': m2.length ? m2[m2.length - 1][1] : (m1 ? m1[1] : '') });
      });
    });
    if (pubRows.length || pubJobRows.length) {
      var wp = XLSX.utils.json_to_sheet(pubRows.length ? pubRows : [{ 'รหัสสินค้า': '(ไม่มีข้อมูล)' }]);
      wp['!cols'] = [16, 28, 14, 14, 16, 8, 16, 14, 24].map(function (w) { return { wch: w }; });
      pubSheets.push([wp, 'Public สรุป']);
      var wj = XLSX.utils.json_to_sheet(pubJobRows.length ? pubJobRows : [{ 'เลขงาน': '(ยังไม่มีงานที่นับ)' }]);
      wj['!cols'] = [14, 10, 16, 14, 10, 8, 16, 16, 18, 20].map(function (w) { return { wch: w }; });
      pubSheets.push([wj, 'Public ตามงาน']);
    }
    if (rg) rows = rows.filter(function (r0) { return rgLocs[r0['Location']]; });
    var cols1 = [12, 20, 30, 16, 48, 20, 14, 28, 18, 14, 18, 12, 14, 14, 16, 16, 8, 30];
    for (var p = 1; p <= maxPass; p++) { cols1.push(14, 12, 18, 18); }
    cols1.push(16, 30);
    cols1 = xpAddAfter(rows, cols1, 'หมายเหตุ (ผู้นับ)', function (r) { return { 'ผลตรวจหมายเหตุ': nckSum(r._nk) }; }, [28]);
    cols1 = rptAfterLot(rows, cols1);
    var ws1 = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'Location': '(ไม่มีข้อมูล)' }]);
    ws1['!cols'] = cols1.map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws1, 'ผลนับสต๊อก');
    // ➕ ช่องที่นับนอกผัง (ตั้งว่าไม่ต้องนับ แต่มีคนนับ) — แยกชีตให้ตรวจง่าย (แถวเดียวกับในชีต "ผลนับสต๊อก")
    var opRows = rows.filter(function (r0) { return r0['นอกผัง']; });
    if (opRows.length) {
      var wop = XLSX.utils.json_to_sheet(opRows);
      wop['!cols'] = cols1.map(function (w) { return { wch: w }; });
      XLSX.utils.book_append_sheet(wb, wop, 'นับนอกผัง');
    }

    var cw2 = rptAfterLot(detailRows, xpAddAfter(detailRows, [12, 10, 14, 14, 10, 8, 14, 16, 16, 16, 30, 28, 10], 'หมายเหตุ', nckRow, [18, 24, 14, 16]));
    var ws2 = XLSX.utils.json_to_sheet(detailRows.length ? detailRows : [{ 'Location': '(ยังไม่มีรายการสแกน)' }]);
    ws2['!cols'] = cw2.map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws2, 'รายการสแกนทั้งหมด');
    var outAll = stockOuts(), outAct = {}; stockOutsActive().forEach(function (o) { outAct[o.id] = 1; });
    if (outAll.length) {
      var outRows = outAll.map(function (o) { return rptExtra({ 'เวลาตัดออก': o.at, 'Location': o.loc, 'รหัสสินค้า': o.part, 'Lot': o.lot, 'สถานะ Report (Kingdee)': rptStatus(o.part, o.lot)[0], 'เลข Report': rptStatus(o.part, o.lot)[1], 'จำนวนที่ออก': o.q, 'หน่วย': o.unit, 'เหตุผล / หมายเหตุ': o.note, 'บันทึกโดย': o.by, 'หักจากยอดนับ': outAct[o.id] ? 'หัก' : 'ไม่หัก (นับช่องนี้ซ้ำหลังตัดออกแล้ว)', 'QR': o.qr }, o.part, [o.lot]); });
      var cwo = rptAfterLot(outRows, [17, 12, 16, 14, 12, 8, 30, 16, 30, 28]), wso = XLSX.utils.json_to_sheet(outRows);
      wso['!cols'] = cwo.map(function (w) { return { wch: w }; });
      XLSX.utils.book_append_sheet(wb, wso, 'ตัดออกหลังนับ');
    }
    var spAll = spotAll();
    if (spAll.length) {
      var spRows = spAll.map(function (o) { return { 'Location': o.loc, 'ผล': (SPOT_ST[o.st] || ['', o.st]).join(' '), 'ครั้งที่ถูกตรวจ': o.base, 'คนนับเดิม': o.origBy || '', 'คนตรวจนับ': o.auditBy || '', 'สุ่มโดย': o.by || '', 'เวลาสุ่ม': o.at || '', 'รายการที่ไม่ตรง': o.diffs.map(function (d) { return d.k.replace('|', ' Lot ') + ': เดิม ' + d.a + ' → ตรวจ ' + d.b; }).join('\n') }; });
      var wsp = XLSX.utils.json_to_sheet(spRows); wsp['!cols'] = [12, 16, 10, 16, 16, 14, 17, 60].map(function (w) { return { wch: w }; });
      XLSX.utils.book_append_sheet(wb, wsp, 'สุ่มเช็ค');
    }
    pubSheets.forEach(function (ps) { XLSX.utils.book_append_sheet(wb, ps[0], ps[1]); });
    // 🏷 กอง/พาเลท: จัดเรียงแบบเดียวกับชีต "ผลนับสต๊อก" (หนึ่งแถวต่อ กอง + รหัส(+Lot) · คอลัมน์นับครั้งที่ 1, 2, … พร้อมคนนับ)
    var tdm = tagDeptMapNow(), cm0 = KD.count || {}, tg = {}, tMax = 1, tagPkgOf = stockPkgByPart();
    raw.forEach(function (it) {
      if (!isTagLoc(it.loc)) return;
      var g = tg[it.loc] || (tg[it.loc] = { keys: {}, pp: {} }), k = kk(it.part, it.lot), p = it.pass || 1, q = kdNum(it.qty);
      if (p > tMax) tMax = p;
      var y = g.keys[k] || (g.keys[k] = { part: it.part, lots: {}, unit: it.unit || '', pm: {} });
      if (it.lot) y.lots[it.lot] = 1;
      var e = y.pm[p] || (y.pm[p] = { q: 0, hasQty: false, by: {}, qs: [], fs: [], n: 0 });
      e.n++; if (q != null) { e.q += q; e.hasQty = true; if (it.f) e.fs.push(it.f); else e.qs.push(q); } if (it.by) e.by[it.by] = 1;
      var pq = g.pp[p] || (g.pp[p] = {}); if (q != null) pq[k] = (pq[k] || 0) + q;
    });
    function tagSame(x1, y1) { x1 = x1 || {}; y1 = y1 || {}; return Object.keys(x1).concat(Object.keys(y1)).every(function (k) { return kdQtyEq(x1[k] || 0, y1[k] || 0) || (!x1[k] && !y1[k]); }); }
    var tagRows = [];
    Object.keys(tg).sort(function (a1, b1) { var x1 = tagNo(a1), y1 = tagNo(b1); return x1.length - y1.length || (x1 < y1 ? -1 : x1 > y1 ? 1 : 0); }).forEach(function (loc) {
      if (rg && !rgLocs[loc]) return;
      var g = tg[loc], mk = (cm0.marks || {})[loc], m2 = (cm0.marks2 || {})[loc], rd = mk ? 1 + (Array.isArray(m2) ? m2.length : 0) : 0, ad = (cm0.adopt || {})[loc], mp = 0, st, okm = false;
      Object.keys(g.pp).forEach(function (p) { if (Number(p) > mp) mp = Number(p); });
      if (ad && ad[0]) st = '📌 แอดมินตัดสิน (ยึดครั้งที่ ' + ad[0] + ')';
      else if (rd && rd >= mp) { for (var pq = 1; pq < rd; pq++) if (tagSame(g.pp[pq], g.pp[rd])) okm = true; st = okm ? 'ตรง (จบ) · นับ ' + rd + ' ครั้ง' : rd === 1 ? 'นับครั้งที่ 1 แล้ว — ต้องนับซ้ำ' : 'ครั้งที่ ' + rd + ' ยังไม่ตรง — ต้องนับซ้ำ'; }
      else st = 'กำลังนับ ครั้งที่ ' + Math.max(mp, rd + 1);
      var useP = ad && ad[0] ? Number(ad[0]) : rd || mp;
      Object.keys(g.keys).sort().forEach(function (k) {
        var y = g.keys[k], info = bomInfo(y.part) || {}, fin = y.pm[useP];
        var row = {
          'เลขกอง': tagNo(loc), 'แผนก': tdm[loc] || '', 'กลุ่มแผนก': tdm[loc] ? (deptGrp(tdm[loc]) || deptBig(tdm[loc])) : '', 'รอบป้าย': tagRoundText(tagKeyOf(loc)) || '(ป้ายเก่า)', 'สถานะกอง': st,
          'หมายเหตุ (การตัดสินใจ)': ad && ad[0] ? 'ยอดนี้อ้างอิงจากการตัดสินใจของแอดมิน: ยึดยอดครั้งที่ ' + ad[0] + ' · ตัดสินใจโดย ' + (ad[2] || '-') + (ad[1] ? ' · ' + String(ad[1]).slice(0, 16) : '') : '',
          'รหัสสินค้า': y.part, 'ชื่อ': info.name || '', 'Spec': info.spec || '', 'Lot': Object.keys(y.lots).join(', '), 'สถานะ Report (Kingdee)': rptStatusLots(y.part, Object.keys(y.lots))[0], 'เลข Report': rptStatusLots(y.part, Object.keys(y.lots))[1], 'Pkg (ที่นับได้)': tagPkgOf(loc, y.part, y.lots),
          'ยอดนับ (สรุป)': fin && fin.hasQty ? fin.q : '', 'หน่วย': y.unit, 'หมายเหตุ (ผู้นับ)': ntOf(loc, k), _nk: loc + '||' + k
        };
        rptExtra(row, y.part, Object.keys(y.lots));
        for (var p = 1; p <= tMax; p++) {
          var pe = y.pm[p], markBy = p === 1 ? (mk ? mk[1] : '') : (Array.isArray(m2) && m2[p - 2] ? m2[p - 2][1] : ''), names = pe ? Object.keys(pe.by) : [];
          if (markBy && names.indexOf(markBy) < 0) names.push(markBy + ' (กดเสร็จ)');
          row['นับครั้งที่ ' + p + ' (จำนวน)'] = pe && pe.hasQty ? pe.q : '';
          row['นับครั้งที่ ' + p + ' (รายการที่สแกน)'] = pe ? pe.n : '';
          row['นับครั้งที่ ' + p + ' (วิธีคำนวณ)'] = pe ? passFormula(pe) : '';
          row['นับครั้งที่ ' + p + ' (คนนับ)'] = names.join(', ');
        }
        tagRows.push(row);
      });
    });
    if (tagRows.length) {
      var wtg = XLSX.utils.json_to_sheet(tagRows), ctg = [10, 14, 16, 14, 26, 30, 16, 28, 18, 14, 16, 12, 8, 30];
      for (var tp = 1; tp <= tMax; tp++) ctg.push(14, 12, 18, 18);
      ctg = xpAddAfter(tagRows, ctg, 'หมายเหตุ (ผู้นับ)', function (r) { return { 'ผลตรวจหมายเหตุ': nckSum(r._nk) }; }, [28]);
      ctg = rptAfterLot(tagRows, ctg); wtg = XLSX.utils.json_to_sheet(tagRows);
      wtg['!cols'] = ctg.map(function (w) { return { wch: w }; });
      XLSX.utils.book_append_sheet(wb, wtg, 'กอง-พาเลท');
    }
    var tagScanRows = rawR.filter(function (it) { return isTagLoc(it.loc); }).sort(function (a, b) { return a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : (a.pass - b.pass) || (a.at < b.at ? -1 : 1); }).map(function (it) {
      var bi = bomInfo(it.part) || {};
      return rptExtra({ 'เลขกอง': tagNo(it.loc), 'แผนก': tdm[it.loc] || '', 'กลุ่มแผนก': tdm[it.loc] ? (deptGrp(tdm[it.loc]) || deptBig(tdm[it.loc])) : '', 'รอบป้าย': tagRoundText((it.loc.match(/^TAG-(\d{10})-/) || [])[1]) || '(ป้ายเก่า)', 'ครั้งที่นับ': it.pass || 1, 'รหัสสินค้า': it.part, 'ชื่อ': bi.name || '', 'Spec': bi.spec || '', 'Lot': it.lot, 'Pkg': itPkg(it), 'จำนวน': it.qty, 'หน่วย': it.unit, 'คนนับ': it.by, 'เวลานับ': it.at, 'หมายเหตุ': it.nt || '', _nid: it.id, _nt: it.nt || '', 'หมายเหตุ (การตัดสินใจ)': (function () { var ad = ((KD.count && KD.count.adopt) || {})[it.loc]; return ad ? (ad[0] === (it.pass || 1) ? '📌 ' : '') + 'ยอดอ้างอิงจากการตัดสินใจของแอดมิน: ยึดครั้งที่ ' + ad[0] + ' · ตัดสินใจโดย ' + (ad[2] || '-') : ''; })(), 'สถานะ Report (Kingdee)': rptStatus(it.part, it.lot)[0], 'เลข Report': rptStatus(it.part, it.lot)[1], 'พิกัด GPS': gpsShow(it.gps), 'แผนที่ (GPS)': gpsMapUrl(it.gps) }, it.part, [it.lot]);
    });
    if (tagScanRows.length) { var cwt = rptAfterLot(tagScanRows, xpAddAfter(tagScanRows, [10, 14, 16, 16, 10, 16, 28, 18, 14, 12, 10, 8, 16, 18, 30, 50], 'หมายเหตุ', nckRow, [18, 24, 14, 16])); var wt = XLSX.utils.json_to_sheet(tagScanRows); wt['!cols'] = cwt.map(function (w) { return { wch: w }; }); XLSX.utils.book_append_sheet(wb, wt, 'กอง-พาเลท (รายการสแกน)'); }

    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['ยอด Kingdee ณ', kdSnapText()],
      ['ช่วงเวลาที่นับ', xpRangeText(rg) + (rg ? ' (แสดงเฉพาะช่อง/รายการที่นับในช่วงนี้ · ตัวเลขสรุปด้านล่างเป็นของทั้งรอบ)' : '')],
      ['รอบนับ', r ? (r.name || '') + ' เริ่ม ' + r.start : '(ไม่ได้ตั้ง)'],
      ['เทียบระดับ', KD.mode === 'lot' ? 'รหัส + Lot' : 'รหัส'],
      ['จำนวนครั้งที่นับสูงสุด', maxPass],
      ['ช่องทั้งหมดที่ต้องนับ', s.kBins], ['ช่องที่ Kingdee มีของ', s.kHave], ['นับแล้ว', s.counted], ['ตรง', s.match], ['ไม่ตรง', s.diff],
      ['หาไม่เจอ', s.missing], ['เกิน', s.extra], ['ยังไม่นับ', s.todo],
      ['ยังต้องนับซ้ำ', s.recount], ['นับซ้ำจนตรงแล้ว', s.fixed],
      ['นับนอกผัง (ช่องที่ตั้งว่าไม่ต้องนับ แต่มีคนนับ · ไม่รวมในตัวเลขด้านบน)', s.outPlan || 0],
      [], ['สาเหตุที่ไม่ตรง (จำนวนรายการ)', '']
    ].concat(Object.keys(reasonCount).sort(function (a, b) { return reasonCount[b] - reasonCount[a]; }).map(function (k) { return ['  ' + k, reasonCount[k]]; }))
     .concat([[], ['ข้อมูล Report ณ', rptSnapText()], ['คลัง Kingdee (ตอนนี้) ณ', RPT && RPT.ohSnap ? new Date(RPT.ohSnap).toLocaleString('th-TH') : '(โหลดไม่ได้)'], ['เข้า Kingdee ครั้งแรก: เก็บประวัติตั้งแต่', RPT && RPT.fi ? RPT.fi.start || '-' : '(โหลดไม่ได้)'], ['สถานะ Report (Kingdee) ของที่นับได้ (จำนวนรายการ)', '']])
     .concat((function () { var c = {}; rows.forEach(function (r0) { if (r0['ยอดนับล่าสุด'] === '' && r0['ผลเทียบ'] !== 'ไม่ระบุจำนวน') return; String(r0['สถานะ Report (Kingdee)'] || '').split(' | ').forEach(function (t) { if (t) c[t] = (c[t] || 0) + 1; }); }); return Object.keys(c).sort().map(function (k) { return ['  ' + k, c[k]]; }); })())
     .concat([[],
      ['ส่งออกโดย', S.user || ''], ['เวลา', new Date().toLocaleString('th-TH')]
    ])), 'สรุป');

    var d = new Date();
    XLSX.writeFile(wb, 'นับสต๊อก_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + xpRangeTag(rg) + '.xlsx');
    toast('ดาวน์โหลดผลนับสต๊อก ' + rows.length + ' รายการ');
  }, function () { toast('โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)', 3000); });
}

// ===== ความเคลื่อนไหว Kingdee (เซิร์ฟเวอร์เทียบยอดทุก 10 นาที → ชีต KingdeeMoves) =====
// moves: [at, type(in|out|move), part, lot, from, to, qty, unit, name, match(ok|kd_only|auto)] · auto = Kingdee จ่ายออกยอดตรงกล่องในผัง เซิร์ฟเวอร์หักกล่องออกให้แล้ว
var KDM = { moves: storeJson('pda_kdm') || [], appOnly: [], lastPoll: '', snapAt: '', err: '', loadedAt: 0, loading: false,
  range: store('pda_kdm_range') || 'today', more: 0, trail: store('pda_kdm_trail') !== '0',
  from: store('pda_kdm_from') || '', to: store('pda_kdm_to') || '', rm: [], rmKey: '', rmLoading: false, rmErr: '' };
var KDM_RANGES = [['hour', '1 ชม.'], ['today', 'วันนี้'], ['yday', 'เมื่อวาน'], ['7d', '7 วัน'], ['custom', '📅 เลือกวัน'], ['all', 'ล่าสุดทั้งหมด']];
function kdmAddDay(d, n) { var t = new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000); return t.toISOString().slice(0, 10); }
// ช่วงที่ต้องถามเซิร์ฟเวอร์ (วันทำงาน 08:00 → 08:00 วันถัดไป) · null = ใช้ข้อมูลล่าสุดที่โหลดไว้
function kdmBounds() {
  var r = KDM.range, today = workDay(), a, b;
  if (r === 'yday') { a = b = kdmAddDay(today, -1); }
  else if (r === '7d') { a = kdmAddDay(today, -6); b = today; }
  else if (r === 'custom') { a = KDM.from || today; b = KDM.to || a; if (b < a) { var x = a; a = b; b = x; } }
  else return null;
  return { from: a, to: b, since: a + ' 08:00:00', until: kdmAddDay(b, 1) + ' 08:00:00', key: a + '|' + b };
}
function loadKdRange(force) {
  var bd = kdmBounds(); if (!bd || !apiUrl()) return;
  if (!force && (KDM.rmKey === bd.key || KDM.rmLoading === bd.key)) return;
  KDM.rmLoading = bd.key; KDM.rmErr = '';
  api('getKingdeeMoves', { since: bd.since, until: bd.until, limit: 3000 }).then(function (d) {
    if (KDM.rmLoading !== bd.key) return;
    var nm = d.moves || [], same = KDM.rmKey === bd.key && nm.length === KDM.rm.length && JSON.stringify(nm[0] || null) === JSON.stringify(KDM.rm[0] || null);
    KDM.rmLoading = false; KDM.rm = nm; KDM.rmKey = bd.key; KDM.rmAt = Date.now();
    if (S.view === 'kd') { renderKdMoves(); if (MAP.data && !same) renderMapGrid(); } // โหลดซ้ำทุกนาที: ไม่เปลี่ยน → ไม่วาดผังใหม่
  }, function (err) {
    if (KDM.rmLoading !== bd.key) return;
    KDM.rmLoading = false; KDM.rmErr = err.message; if (S.view === 'kd') renderKdMoves();
  });
}
var KDM_TYPE = { in: ['🟢', 'เข้า'], out: ['🔴', 'ออก'], move: ['🟠', 'ย้าย'] };
MAP_EV.kd_in = '🟢 เข้า (Kingdee)'; MAP_EV.lot_kd = '🏷 เติม Lot จาก Kingdee'; MAP_EV.kd_out = '🔴 ออก (Kingdee)';
function loadKdMoves() {
  if (KDM.loading || !apiUrl()) return;
  KDM.loading = true;
  api('getKingdeeMoves', { limit: 800 }).then(function (d) {
    KDM.loading = false; KDM.loadedAt = Date.now();
    var changed = JSON.stringify(d.moves.slice(0, 5)) !== JSON.stringify(KDM.moves.slice(0, 5)) || d.moves.length !== KDM.moves.length;
    KDM.moves = d.moves || []; KDM.appOnly = d.appOnly || []; KDM.lastPoll = d.lastPoll; KDM.snapAt = d.snapAt; KDM.err = d.err; KDM.dataSince = d.dataSince || '';
    storeJson('pda_kdm', KDM.moves.slice(0, 300));
    if (S.view === 'scan') renderKdLoc();
    if (S.view === 'kd') { renderKdSnap(); renderKdMoves(); if (changed && MAP.data) { renderMapGrid(); loadMap(); } } // เซิร์ฟเวอร์อาจหักกล่องที่ Kingdee จ่ายออกไปแล้ว → โหลดผังใหม่
  }, function (err) {
    KDM.loading = false; KDM.err = err.message;
    if (S.view === 'kd') renderKdMoves();
  });
}
setInterval(function () {
  if (S.view !== 'kd' || document.visibilityState === 'hidden') return;
  if (Date.now() - KDM.loadedAt > 60000) loadKdMoves();
  var bd = kdmBounds(); if (bd && bd.to >= workDay() && Date.now() - (KDM.rmAt || 0) > 60000) loadKdRange(true);
}, 15000);
function kdmLatestSet() {
  var s = {};
  if (KDM.range !== 'all') {
    kdmFiltered().forEach(function (m) { if (m[4]) s[m[4]] = 1; if (m[5]) s[m[5]] = 1; });
    return s;
  }
  var t = KDM.moves[0] && KDM.moves[0][0];
  if (!t || Date.now() - bkkMs(t) > 3 * 3600000) return s; // รอบล่าสุดเก่ากว่า 3 ชม. ไม่ต้องไฮไลต์
  KDM.moves.forEach(function (m) { if (m[0] === t) { if (m[4]) s[m[4]] = 1; if (m[5]) s[m[5]] = 1; } });
  return s;
}
// รายการนี้ทำผ่านไหน: 'ok' = มีคนสแกนรหัสเดียวกันที่ช่องเดียวกันในแอปวันเดียวกัน → แอป · นอกนั้น (รวมที่ระบบหักผังตาม Kingdee ให้เอง) → Kingdee
function kdmByApp(m) { return m[9] === 'ok'; }
function kdmSrcHtml(m) {
  return !m[9] ? '' : kdmByApp(m) ? ' <span class="mw-src app" title="มีคนสแกนรหัสนี้ที่ช่องนี้ในแอปวันเดียวกัน">📱 แอป</span>' : ' <span class="mw-src kd" title="ทำใน Kingdee โดยตรง ไม่มีการสแกนในแอปวันเดียวกัน">📊 Kingdee</span>';
}
function kdmFiltered() {
  var r = KDM.range, now = Date.now(), today = workDay(), bd = kdmBounds();
  if (bd) {
    if (KDM.rmKey !== bd.key) { loadKdRange(); return []; }
    return KDM.rm.filter(function (m) { return m[0] >= bd.since && m[0] < bd.until; });
  }
  return KDM.moves.filter(function (m) {
    if (r === 'hour') return now - bkkMs(m[0]) <= 3600000;
    if (r === 'today') return workShiftDate(m[0]) === today;
    return true;
  });
}
// วันทำงาน (เริ่ม 08:00) ของเวลา 'yyyy-MM-dd HH:mm:ss'
function workShiftDate(at) {
  var t = bkkMs(at); if (!t) return '';
  var d = new Date(t + 7 * 3600000 - 8 * 3600000);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}
function kdmRowHtml(m, showLoc) {
  var t = KDM_TYPE[m[1]] || ['•', m[1]], info = bomInfo(m[2]) || {};
  var where = m[1] === 'move' ? '<span class="loc-pill">' + esc(m[4]) + '</span> → <span class="loc-pill">' + esc(m[5]) + '</span>'
    : '<span class="loc-pill">' + esc(m[4] || m[5]) + '</span>';
  var sign = m[1] === 'in' ? '+' : m[1] === 'out' ? '−' : '';
  return '<button type="button" class="find-item kdm-row" data-kdmloc="' + esc(m[5] || m[4]) + '">' +
    '<span class="kd-ico">' + t[0] + '</span><span class="find-main">' +
    '<span class="find-top">' + (showLoc !== false ? where + ' ' : '') + '<b>' + t[1] + ' ' + sign + kdFmt(m[6]) + '</b> <span class="small muted">' + esc(m[7]) + '</span>' +
      kdmSrcHtml(m) + '</span>' +
    '<span class="find-sub">' + esc(m[2]) + (m[3] ? ' · Lot ' + esc(m[3]) : '') + ((m[8] || info.name) ? ' · ' + esc(m[8] || info.name) : '') + (kdSpecOf(m[2]) ? ' · ' + kdSpecHtml(m[2]) : '') + '</span>' +
    '<span class="find-sub muted">' + esc(fmtWhen(m[0])) + ' · ' + esc(agoText(m[0])) + '</span></span></button>';
}
function renderKdMoves() {
  var el = $('kdMoves'); if (!el) return;
  var list = kdmFiltered(), bd0 = kdmBounds(), lim = (mapWide() ? 30 : 5) + KDM.more, n = { in: 0, out: 0, move: 0, app: 0, kd: 0 };
  list.forEach(function (m) { n[m[1]] = (n[m[1]] || 0) + 1; if (m[9]) n[kdmByApp(m) ? 'app' : 'kd']++; });
  var status = !KDM.lastPoll && !KDM.moves.length
    ? '<div class="msg warn small">ยังไม่ได้เปิดตัวดึงความเคลื่อนไหว — ต้องกดอนุญาตใน Apps Script ครั้งแรก (ฟังก์ชัน <b>setupKingdeeTrigger</b>)</div>'
    : '<div class="muted small">เทียบยอด Kingdee ทุก 10 นาที · รอบล่าสุด ' + esc(fmtWhen(KDM.snapAt)) + (KDM.lastPoll ? ' · เช็คล่าสุด ' + esc(agoText(KDM.lastPoll)) : '') +
      (KDM.err ? '<br><span class="err-text">⚠ ' + esc(KDM.err) + '</span>' : '') + '</div>';
  var html = '<div class="find-box kdm-box"><div class="kdm-head"><b>📈 ความเคลื่อนไหว Kingdee</b>' +
      '</div><div class="kdm-ranges">' + KDM_RANGES.map(function (r) {
        return '<button type="button" data-kdmr="' + r[0] + '" class="find-zone' + (KDM.range === r[0] ? ' on' : '') + '">' + r[1] + '</button>';
      }).join('') + '</div>' +
      (KDM.range === 'custom' ? '<div class="kdm-dates"><label>ตั้งแต่ <input type="date" id="kdmFrom" class="field" value="' + esc(bd0 ? bd0.from : '') + '" max="' + workDay() + '"></label>' +
        '<label>ถึง <input type="date" id="kdmTo" class="field" value="' + esc(bd0 ? bd0.to : '') + '" max="' + workDay() + '"></label></div>' : '') +
      (bd0 ? '<div class="small kdm-rangeinfo">📅 ' + esc(fmtWhen(bd0.since)) + ' → ' + esc(fmtWhen(bd0.until)) + ' <span class="muted">(วันทำงานเริ่ม 08:00)</span>' +
        (KDM.rmLoading ? ' · ⏳ กำลังโหลด…' : '') + (KDM.rmErr ? ' <span class="err-text">⚠ ' + esc(KDM.rmErr) + '</span>' : '') + '</div>' : '') + status +
    (list.length ? '<div class="small kdm-sum">🟢 เข้า ' + n.in + ' · 🔴 ออก ' + n.out + ' · 🟠 ย้าย ' + n.move + '<br>ทำผ่าน <span class="mw-src kd">📊 Kingdee</span> <b>' + n.kd + '</b> · <span class="mw-src app">📱 แอป</span> <b>' + n.app + '</b></div>' +
      '<div class="find-list">' + list.slice(0, lim).map(function (m) { return kdmRowHtml(m); }).join('') + '</div>' +
      (list.length > lim ? '<button type="button" class="btn small" id="kdmMore">ดูเพิ่ม (อีก ' + (list.length - lim) + ')</button>' : '') +
      (KDM.more ? ' <button type="button" class="btn small" id="kdmLess">ย่อ</button>' : '')
      : '<div class="muted small center pad">' + (bd0 && KDM.rmKey !== bd0.key ? '⏳ กำลังโหลด…' : 'ไม่มีความเคลื่อนไหวในช่วงนี้') + '</div>') +
    kdmDailyHtml(list) +
    (list.length && KDM.range !== 'all' ? '<div class="small muted">ช่องที่มีความเคลื่อนไหวในช่วงนี้มีกรอบส้มประบนผัง' + (KDM.trail ? ' · ลูกศร = 10 รายการล่าสุดของช่วงนี้' : '') + '</div>' : '') +
    (KDM.appOnly.length && !kdOnly() ? '<details class="kdm-apponly"><summary>📱 แอปย้ายแล้ว แต่ Kingdee ยังไม่ทำรายการ (วันนี้ ' + KDM.appOnly.length + ')</summary>' +
      KDM.appOnly.slice(0, 50).map(function (a) {
        return '<div class="small kdm-ao"><span class="loc-pill">' + esc(a[2]) + '</span> → <span class="loc-pill">' + esc(a[3]) + '</span> ' + esc(a[1]) + ' · ' + esc(a[4]) + ' · ' + esc(fmtWhen(a[0])) + '</div>';
      }).join('') + '</details>' : '') +
    '</div>';
  if (el._html === html) return;
  el._html = html; el.innerHTML = html;
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdmr]'), function (b) {
    b.onclick = function () {
      KDM.range = b.getAttribute('data-kdmr'); store('pda_kdm_range', KDM.range); KDM.more = 0;
      if (KDM.range === 'custom' && !KDM.from) { KDM.from = KDM.to = workDay(); }
      renderKdMoves(); if (MAP.data) renderMapGrid();
    };
  });
  ['kdmFrom', 'kdmTo'].forEach(function (id) {
    if (!$(id)) return;
    $(id).onchange = function () {
      if (!this.value) return;
      if (id === 'kdmFrom') { KDM.from = this.value; if (!KDM.to || KDM.to < KDM.from) KDM.to = KDM.from; }
      else { KDM.to = this.value; if (!KDM.from || KDM.from > KDM.to) KDM.from = KDM.to; }
      store('pda_kdm_from', KDM.from); store('pda_kdm_to', KDM.to); KDM.more = 0;
      renderKdMoves(); if (MAP.data) renderMapGrid();
    };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdmloc]'), function (b) {
    b.onclick = function () { var loc = b.getAttribute('data-kdmloc'); mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 350); };
  });
  if ($('kdmMore')) $('kdmMore').onclick = function () { KDM.more += 30; renderKdMoves(); };
  if ($('kdmDaily')) $('kdmDaily').addEventListener('toggle', function () { store('pda_kdm_daily', this.open ? '1' : '0'); el._html = ''; });
  if ($('kdmMin')) $('kdmMin').onchange = function () { var v = Number(this.value); if (v > 0) { KDM.min = v; store('pda_kdm_min', v); renderKdMoves(); } };
  if ($('kdmXlsx')) $('kdmXlsx').onclick = exportKdmDaily;
  if ($('kdmLess')) $('kdmLess').onclick = function () { KDM.more = 0; renderKdMoves(); };
}
// สรุปรายวัน: เข้า / ออก / ย้าย + จำนวนเที่ยวโฟล์คลิฟท์ (ประมาณ) + เวลาที่ใช้
// เที่ยว = รายการประเภทเดียวกัน ช่องเดียวกัน ในรอบตรวจเดียวกัน (10 นาที) นับเป็น 1 เที่ยว
KDM.min = Number(store('pda_kdm_min')) || 3;
function kdmDaily(list) {
  var days = {};
  list.forEach(function (m) {
    var d = workShiftDate(m[0]), e = days[d] || (days[d] = { d: d, in: 0, out: 0, move: 0, trips: {}, hours: {}, qin: 0, qout: 0 });
    e[m[1]] = (e[m[1]] || 0) + 1;
    if (m[1] === 'in') e.qin += m[6]; else if (m[1] === 'out') e.qout += m[6];
    // จ่ายออกจากช่องเดียวกันในเวลาเดียวกัน (ออก + ย้ายออก) = 1 เที่ยว · เอาเข้าช่องเดียวกันในเวลาเดียวกัน = 1 เที่ยว
    e.trips[m[0] + '|' + (m[1] === 'in' ? 'to|' + m[5] : 'from|' + m[4])] = 1;
    var h = String(m[0]).slice(11, 13); e.hours[h] = (e.hours[h] || 0) + 1;
  });
  return Object.keys(days).sort().reverse().map(function (k) {
    var e = days[k]; e.n = e.in + e.out + e.move; e.nTrips = Object.keys(e.trips).length; e.mins = e.nTrips * KDM.min;
    e.peak = Object.keys(e.hours).sort(function (a, b) { return e.hours[b] - e.hours[a]; })[0] || '';
    return e;
  });
}
function kdmMinText(m) { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' ชม. ' + (m % 60) + ' นาที' : m + ' นาที'; }
function kdmDayText(d) { return String(fmtWhen(d + ' 00:00')).replace(/ · 00:00$/, ''); }
function kdmDailyHtml(list) {
  if (!list.length) return '';
  var rows = kdmDaily(list), t = { in: 0, out: 0, move: 0, nTrips: 0, mins: 0 };
  rows.forEach(function (e) { t.in += e.in; t.out += e.out; t.move += e.move; t.nTrips += e.nTrips; t.mins += e.mins; });
  return '<details class="kdm-daily"' + (store('pda_kdm_daily') === '1' ? ' open' : '') + ' id="kdmDaily"><summary>📊 สรุปรายวัน · เวลาโฟล์คลิฟท์ ≈ <b>' + kdmMinText(t.mins) + '</b>' + (rows.length > 1 ? ' (' + rows.length + ' วัน)' : '') + '</summary>' +
    '<div class="kdm-minrow small">เวลาต่อเที่ยว <input type="number" id="kdmMin" class="field" min="0.5" max="60" step="0.5" value="' + KDM.min + '"> นาที' +
      ' <button type="button" class="btn small" id="kdmXlsx">⬇ Excel</button></div>' +
    '<div class="kd-scroll"><table class="kd-table kdm-dtable"><thead><tr><th>วันทำงาน</th><th class="num">🟢 เข้า</th><th class="num">🔴 ออก</th><th class="num">🟠 ย้าย</th><th class="num">เที่ยว*</th><th class="num">เวลา</th><th class="num">ชม.ยุ่งสุด</th></tr></thead><tbody>' +
    rows.map(function (e) {
      return '<tr><td>' + esc(kdmDayText(e.d)) + '</td><td class="num">' + e.in + '</td><td class="num">' + e.out + '</td><td class="num">' + e.move + '</td>' +
        '<td class="num"><b>' + e.nTrips + '</b></td><td class="num">' + kdmMinText(e.mins) + '</td><td class="num">' + (e.peak ? e.peak + ':00 (' + e.hours[e.peak] + ')' : '') + '</td></tr>';
    }).join('') +
    (rows.length > 1 ? '<tr class="kdm-total"><td>รวม</td><td class="num">' + t.in + '</td><td class="num">' + t.out + '</td><td class="num">' + t.move + '</td><td class="num"><b>' + t.nTrips + '</b></td><td class="num">' + kdmMinText(t.mins) + '</td><td class="num">เฉลี่ย ' + kdmMinText(t.mins / rows.length) + '/วัน</td></tr>' : '') +
    '</tbody></table></div>' +
    '<div class="small muted">* เที่ยว = จ่ายออก (ออก/ย้ายออก) จากช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว · เอาเข้าช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว (เวลาเดียวกัน = รอบตรวจเดียวกัน ทุก 10 นาที) · นับจากยอด Kingdee ที่เปลี่ยน เฉพาะช่องในผัง (ไม่รวม Public area) · เวลา = เที่ยว × เวลาต่อเที่ยว' +
      (KDM.range === 'all' ? ' · "ล่าสุดทั้งหมด" ดึงมาแค่ 800 รายการล่าสุด — เลือก 7 วัน / เลือกวัน เพื่อข้อมูลครบ' : '') + '</div></details>';
}
function exportKdmDaily() {
  var list = kdmFiltered(); if (!list.length) { toast('ไม่มีข้อมูลในช่วงนี้'); return; }
  loadScriptOnce(XLSX_URL).then(function () {
    var rows = kdmDaily(list).slice().reverse();
    var wb = XLSX.utils.book_new();
    var s1 = rows.map(function (e) {
      return { 'วันทำงาน': e.d, 'เข้า (รายการ)': e.in, 'ออก (รายการ)': e.out, 'ย้าย (รายการ)': e.move, 'รวมรายการ': e.n, 'เที่ยว (ประมาณ)': e.nTrips,
        'นาทีต่อเที่ยว': KDM.min, 'เวลาโฟล์คลิฟท์ (นาที)': e.mins, 'เวลาโฟล์คลิฟท์ (ชม.)': Math.round(e.mins / 6) / 10, 'ชั่วโมงที่ยุ่งสุด': e.peak ? e.peak + ':00' : '', 'รายการในชั่วโมงนั้น': e.peak ? e.hours[e.peak] : 0 };
    });
    var ws1 = XLSX.utils.json_to_sheet(s1); ws1['!cols'] = [12, 12, 12, 12, 11, 14, 12, 18, 16, 14, 16].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws1, 'สรุปรายวัน');
    // ตามชั่วโมง
    var hrs = {}; list.forEach(function (m) { var k = workShiftDate(m[0]) + '|' + String(m[0]).slice(11, 13); hrs[k] = (hrs[k] || 0) + 1; });
    var ws3 = XLSX.utils.json_to_sheet(Object.keys(hrs).sort().map(function (k) { var a = k.split('|'); return { 'วันทำงาน': a[0], 'ชั่วโมง': a[1] + ':00', 'รายการ': hrs[k] }; }));
    XLSX.utils.book_append_sheet(wb, ws3, 'ตามชั่วโมง');
    var ws2 = XLSX.utils.json_to_sheet(list.slice().reverse().map(function (m) {
      return { 'เวลา': m[0], 'วันทำงาน': workShiftDate(m[0]), 'ประเภท': (KDM_TYPE[m[1]] || ['', m[1]])[1], 'รหัส': m[2], 'Lot': m[3], 'จากช่อง': m[4], 'ไปช่อง': m[5], 'จำนวน': m[6], 'หน่วย': m[7], 'ชื่อ': m[8], 'Spec': kdSpecOf(m[2]),
        'ทำผ่าน': !m[9] ? '' : kdmByApp(m) ? 'แอป' : 'Kingdee' };
    }));
    ws2['!cols'] = [19, 11, 7, 14, 12, 12, 12, 10, 6, 30, 16, 10].map(function (w) { return { wch: w }; });
    XLSX.utils.book_append_sheet(wb, ws2, 'รายการ');
    var bd = kdmBounds(), tag = bd ? bd.from + (bd.to !== bd.from ? '_' + bd.to : '') : workDay();
    XLSX.writeFile(wb, 'Kingdee-เข้าออก-' + tag + '.xlsx');
  }, function (err) { toast('โหลดตัวสร้าง Excel ไม่ได้: ' + err.message, 3000); });
}
// ลูกศรบนผัง Kingdee: 10 ความเคลื่อนไหวล่าสุด (รูปแบบเดียวกับผังสแกน)
function kdTrailActions() {
  var out = [];
  (KDM.range === 'all' ? KDM.moves : kdmFiltered()).forEach(function (m) {
    if (out.length > TRAIL_N) return;
    var ev = m[1] === 'move' ? 'move' : m[1] === 'in' ? 'kd_in' : 'kd_out', loc = m[5] || m[4], last = out[out.length - 1];
    if (last && last.loc === loc && ev !== 'move' && last.ev !== 'move') { last.n++; return; }
    if (out.length < TRAIL_N) out.push({ at: m[0], first: m[0], ev: ev, from: m[4], to: m[5], loc: loc, part: m[2], by: 'Kingdee', n: 1 });
  });
  return out;
}

// ===== หา "Kingdee บอกว่าอยู่ช่องไหน" จากการสแกนป้ายหน้างาน (กล้อง / ปืนสแกน / พิมพ์) =====
// hits: { ช่อง: 'lot' (รหัส+Lot ตรง → กระพริบแดง) | 'part' (รหัสตรงแต่คนละ Lot → กรอบส้ม) }
var KDF = { q: '', part: '', lot: '', parts: null, hits: null, list: [], appLocs: [], all: false, pkg: '', qty: '', unit: '', qr: '', pkgRec: null, pkgRecs: [], pkgState: '' };
// รหัสใน Kingdee ที่ รหัส / ชื่อ / Spec มีทุกคำที่พิมพ์ → [{ part, name, spec, bins, score }]
// ค้นหาพาร์ทจาก รหัส / ชื่อ / Spec (บรรทัดล่าง) · ไม่สนขีด ช่องว่าง จุด (R9XPH115-S = r9xph115s = R9XPH115–S)
function kdNorm(s) { return String(s || '').toUpperCase().replace(/[\s\-\u2010-\u2015\u2212\uFF0D_.\/]/g, ''); }
function kdPartSearch(q, max) {
  var words = String(q || '').trim().toUpperCase().split(/\s+/).filter(String); if (!words.length) return [];
  var by = {};
  KD.rows.forEach(function (r) {
    var e = by[r[1]] || (by[r[1]] = { part: r[1], name: r[5], spec: r[6], specs: {}, bins: {} }); e.bins[r[0]] = 1;
    if (r[6]) e.specs[String(r[6])] = 1;
    if (!e.spec && r[6]) e.spec = r[6];
  });
  // Public area (ยังไม่ลงช่อง) + พาร์ทที่ Kingdee ไม่มียอดคงเหลือ (ไม่อยู่ในไฟล์ On-hand) → หาจาก BOM / Material Planner ให้ค้นเจอด้วย
  (KD.pub || []).forEach(function (r) { var e = by[r[1]] || (by[r[1]] = { part: r[1], name: r[5], spec: r[6], specs: {}, bins: {}, pubOnly: true }); if (r[6]) e.specs[String(r[6])] = 1; if (!e.spec && r[6]) e.spec = r[6]; });
  function addM(k, nm, sp) { if (!k || by[k]) return; var e = by[k] = { part: k, name: nm || '', spec: sp || '', specs: {}, bins: {}, zero: true }; if (sp) e.specs[String(sp)] = 1; }
  if (window.BOM) Object.keys(window.BOM).forEach(function (k) { var b = window.BOM[k]; addM(k, b[0], b[1]); });
  if (typeof PLN !== 'undefined' && PLN && PLN.m) Object.keys(PLN.m).forEach(function (k) { var b = PLN.m[k] || []; addM(k, b[0], b[1]); });
  var out = [], w0 = kdNorm(words[0]);
  Object.keys(by).forEach(function (k) {
    var e = by[k], code = k.toUpperCase(), name = String(e.name || '').toUpperCase(), specs = Object.keys(e.specs).join(' ').toUpperCase();
    var kws = pkwList(k), hay = code + ' ' + name + ' ' + specs + ' ' + kws.join(' ').toUpperCase(), hayN = kdNorm(code) + ' ' + kdNorm(name) + ' ' + Object.keys(e.specs).map(kdNorm).join(' ') + ' ' + kws.map(kdNorm).join(' ');
    if (!words.every(function (w) { var n = kdNorm(w); return hay.indexOf(w) >= 0 || (n && hayN.indexOf(n) >= 0); })) return;
    var specN = Object.keys(e.specs).map(kdNorm);
    e.score = code.indexOf(words[0]) === 0 ? 0 : code.indexOf(words[0]) > 0 ? 1
      : specN.some(function (x) { return w0 && x.indexOf(w0) === 0; }) ? 2
      : name.indexOf(words[0]) === 0 ? 3 : 4;
    // แสดง Spec ที่ตรงกับคำค้น (ถ้าพาร์ทนี้มีหลาย Spec)
    var hit = Object.keys(e.specs).filter(function (x) { return w0 && kdNorm(x).indexOf(w0) >= 0; })[0];
    if (hit) e.spec = hit;
    e.n = Object.keys(e.bins).length; out.push(e);
  });
  out.sort(function (a, b) { return a.score - b.score || (a.zero ? 1 : 0) - (b.zero ? 1 : 0) || b.n - a.n || (a.part < b.part ? -1 : 1); });
  return max ? out.slice(0, max) : out;
}
// เรียงโลเคชันแบบตัวเลขธรรมชาติ (CO-2 ก่อน CO-10)
function locNatCmp(a, b) { var f = function (x) { return String(x || '').toUpperCase().replace(/\d+/g, function (d) { return ('0000000000' + d).slice(-10); }); }; var x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; }
function kdfRun(raw, jump) {
  var chk = checkScan(raw), text = (chk.text || String(raw || '')).trim();
  if (!text) { kdfClear(); return; }
  if (/^TAG-[A-Z0-9][A-Z0-9_-]{0,24}$/i.test(text.replace(/\s+/g, ''))) { // ป้ายกอง/พาเลท
    kdfClear(); tagCode.err = ''; var tc = tagCode(text);
    if (!tc) { beep(false); toast(tagCode.err || 'ป้ายกองไม่ถูกต้อง', 4500); return; }
    startCountCell(tc); return;
  }
  var loc = asLocation(text);
  if (loc) { KDF.q = ''; KDF.hits = null; KDF.list = []; renderKdFind(); if ($('kdfQ')) $('kdfQ').value = ''; mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 400); return; }
  var p = parseQr(text), part = '', lot = '', parts = null;
  KDF.pkg = ''; KDF.qty = ''; KDF.unit = ''; KDF.qr = ''; KDF.pkgRec = null; KDF.pkgRecs = []; KDF.pkgState = '';
  if (p.format !== 'text' && p.part_code) {
    part = p.part_code.toUpperCase(); lot = p.lot_no;
    KDF.pkg = p.pkg_ref || ''; KDF.qty = p.qty; KDF.unit = p.unit || ''; KDF.qr = p.qr_raw;
  }
  else {
    // ข้อความเดียว: ลองเป็นรหัส → เป็น Lot
    var u = text.toUpperCase();
    if (KD.rows.some(function (r) { return r[1].toUpperCase() === u; }) || (KD.pub || []).some(function (r) { return String(r[1]).toUpperCase() === u; }) || partKnown(u) || partKnown(text)) part = u;
    else if (KD.rows.some(function (r) { return r[2].toUpperCase() === u; })) lot = text;
    else {
      // ไม่ตรงรหัส / Lot → หาจากชื่อพาร์ท / Spec / บางส่วนของรหัส
      var found = kdPartSearch(text);
      if (found.length === 1) part = found[0].part.toUpperCase();
      else if (found.length > 1) { parts = {}; found.forEach(function (f) { parts[f.part.toUpperCase()] = 1; }); }
      else part = u;
    }
  }
  KDF.q = text; KDF.part = part; KDF.lot = lot; KDF.parts = parts; KDF.all = false; KDF.cntAll = false;
  function partOk(code) { code = String(code).toUpperCase(); return parts ? !!parts[code] : (!part || code === part); }
  var hits = {}, by = {};
  KD.rows.forEach(function (r) {
    var pOk = partOk(r[1]), lOk = !lot || r[2].toUpperCase() === lot.toUpperCase();
    var kind = pOk && lOk ? 'lot' : (part && pOk ? 'part' : '');
    if (!kind) return;
    if (hits[r[0]] !== 'lot') hits[r[0]] = kind;
    var e = by[r[0]] || (by[r[0]] = { loc: r[0], kind: kind, q: 0, unit: r[4], lots: {}, parts: {}, part: r[1], name: r[5] });
    if (kind === 'lot') e.kind = 'lot';
    e.q += r[3]; e.lots[r[2] || '-'] = (e.lots[r[2] || '-'] || 0) + r[3]; e.parts[r[1]] = 1;
  });
  KDF.hits = hits;
  KDF.pub = parts || part || lot ? KD.pub.filter(function (r) { return partOk(r[1]) && (!lot || r[2].toUpperCase() === lot.toUpperCase()); }) : [];
  KDF.list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (a.kind === 'lot' ? 0 : 1) - (b.kind === 'lot' ? 0 : 1) || locNatCmp(a.loc, b.loc); });
  // แอปสแกนไว้ที่ไหน (ของชิ้นเดียวกัน) — เทียบกับที่ Kingdee บอก
  var app = {};
  (S.view === 'stock' ? stockAllItems() : mapAllItems()).forEach(function (it) {
    if (isTestUser(it.by)) return;
    if (partOk(it.part) && (!lot || String(it.lot).toUpperCase() === lot.toUpperCase())) app[it.loc] = 1;
  });
  KDF.appLocs = Object.keys(app).sort();
  KDF.cnt = S.view === 'stock' ? kdfCountHits(text, partOk, lot, p.format !== 'text' && p.part_code) : null;
  // ตัดออกหลังนับ (ขาย / เบิก) ของรายการที่ค้น — รหัส(+Lot) ตรง หรือเป็นรหัสที่เจอในรายการนับ
  KDF.outs = null;
  if (KDF.cnt) {
    var cp = {}; KDF.cnt.forEach(function (e) { Object.keys(e.parts).forEach(function (k) { cp[k] = 1; }); });
    var act = {}; stockOutsActive().forEach(function (o) { act[o.id] = 1; });
    KDF.outs = stockOuts().filter(function (o) {
      var pc = String(o.part || '').toUpperCase();
      return ((parts || part || lot) && partOk(pc) && (!lot || String(o.lot || '').toUpperCase() === String(lot).toUpperCase())) || (!lot && cp[pc]);
    }).map(function (o) { o.active = !!act[o.id]; return o; });
  }
  if ($('kdfQ')) $('kdfQ').value = text;
  if (KDF.qr) kdfLookupPkg(KDF.qr);
  renderKdFind();
  if (MAP.data) renderMapGrid();
  // ค้นหาแล้วไม่กระโดดไปที่ผัง (เดิมเลื่อนไปช่องแรก → หารายการไม่เจอ) · เลื่อนไปที่รายการผลค้นหาซึ่งเรียงตามโลเคชัน
  // ช่องที่เจอยังกะพริบแดงบนผัง · แตะรายการเพื่อไปที่ช่องนั้น
  KDF.jump = false;
  if (jump !== false) { beep(!!(KDF.list.length || KDF.pkgRec || (KDF.cnt && KDF.cnt.length))); kdfShowResults(); }
}
function kdfShowResults() {
  setTimeout(function () {
    var el = $('kdFind'); if (!el || !el.firstChild) return;
    var r = el.getBoundingClientRect();
    if (r.top < 100 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: 'smooth', block: 'start' });   // scroll-margin-top กันแถบหัวบังกับ
  }, 60);
}
// หน้านับสต๊อก: ของที่นับไว้แล้วในรอบนี้ (ช่องในคลัง + กอง/พาเลท) ที่ตรงคำค้น — รหัส / ชื่อ / Spec / Lot (ไม่ต้องมีใน Kingdee)
function kdfCountHits(text, partOk, lot, isQr) {
  var words = isQr ? [] : String(text || '').trim().split(/\s+/).map(kdNorm).filter(String), info = {};
  function txtOk(it) {
    if (!words.length) return false;
    var b = info[it.part] || (info[it.part] = bomInfo(it.part) || {});
    var hay = kdNorm(it.part) + ' ' + kdNorm(b.name) + ' ' + kdNorm(b.spec) + ' ' + kdNorm(it.lot) + ' ' + pkwList(it.part).map(kdNorm).join(' ');
    return words.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  var by = {}, KDF_HAS_KEY = !!(KDF.parts || KDF.part || lot);
  var BLD = stkBlind();
  (BLD ? stockAllRawItems() : stockAllItems()).forEach(function (it) {
    if (isTestUser(it.by) || (BLD && (!stkMine(it) || (it.pass || 1) !== kdCurrentPass(it.loc)))) return; // โหมด blind: เฉพาะที่ฉันนับครั้งปัจจุบัน
    var ok = (partOk(it.part) && (!lot || String(it.lot).toUpperCase() === String(lot).toUpperCase()) && KDF_HAS_KEY) || txtOk(it);
    if (!ok) return;
    var e = by[it.loc] || (by[it.loc] = { loc: it.loc, items: [], parts: {}, pass: it.pass });
    e.items.push(it); e.parts[String(it.part).toUpperCase()] = 1;
  });
  var list = Object.keys(by).map(function (k) { return by[k]; });
  list.sort(function (a, b) { return (isTagLoc(a.loc) ? 1 : 0) - (isTagLoc(b.loc) ? 1 : 0) || locNatCmp(isTagLoc(a.loc) ? tagNo(a.loc) : a.loc, isTagLoc(b.loc) ? tagNo(b.loc) : b.loc); });
  return list;
}
// ตัดออกหลังนับ (ขาย / เบิก) ของรายการที่ค้น: รวม · คงเหลือหลังหัก · แยกตามช่อง
function kdfOutHtml(all) {
  var O = KDF.outs; if (!O || !O.length || stkBlind()) return '';
  var act = O.filter(function (o) { return o.active; }), old = O.length - act.length;
  function qi(list, sign) { return list.map(function (o) { return { qty: sign * o.q, unit: o.unit }; }); }
  var byLoc = {}; act.forEach(function (o) { (byLoc[o.loc] = byLoc[o.loc] || []).push(o); });
  var locs = Object.keys(byLoc).sort();
  return '<div class="kdf-out">' +
    (act.length ? '<div class="find-total">📤 ตัดออกหลังนับ (ขาย / เบิก) รวม <b>' + esc(findQtyText(qi(act, 1))) + '</b> <span class="small muted">· ' + act.length + ' รายการ · ' + locs.length + ' ที่</span></div>' +
      '<div class="find-total kdf-net">✅ คงเหลือหลังหัก <b>' + esc(findQtyText((all || []).concat(qi(act, -1)))) + '</b></div>' +
      '<details class="kdm-apponly"><summary>ดูรายการตัดออก ' + act.length + ' รายการ</summary><div class="find-list">' + locs.map(function (l) {
        var list = byLoc[l];
        return '<button type="button" class="find-item" data-kdfn="' + esc(l) + '"><span class="kd-ico">📤</span><span class="find-main"><span class="find-top"><span class="loc-pill">' + esc(isTagLoc(l) ? virtName(l) : l) + '</span> <b>-' + esc(findQtyText(qi(list, 1))) + '</b> <span class="small muted">· ' + list.length + ' รายการ</span></span>' +
          '<span class="find-sub">' + list.map(function (o) { return esc(String(o.at || '').slice(5, 16)) + ' ' + esc(o.part) + (o.lot ? ' Lot ' + esc(o.lot) : '') + ' -' + esc(String(o.q)) + (o.note ? ' · ' + esc(o.note) : '') + (o.by ? ' (' + esc(o.by) + ')' : ''); }).join('<br>') + '</span></span></button>';
      }).join('') + '</div></details>' : '') +
    (old ? '<div class="small muted">' + (act.length ? '' : '📤 ') + 'ตัดออกก่อนนับซ้ำ ' + old + ' รายการ (ไม่หัก เพราะช่องนั้นนับใหม่หลังตัดออกแล้ว)</div>' : '') +
    '</div>';
}
function kdfCountHtml() {
  var L = KDF.cnt; if (!L) return '';
  if (!L.length) return '<div class="kdf-cnt small muted">🧮 ยังไม่มีการนับรายการนี้ในรอบนี้ (ทั้งในช่องและในกอง/พาเลท)</div>' + kdfOutHtml([]);
  var all = [], bins = 0, tags = 0, parts = {};
  L.forEach(function (e) { all = all.concat(e.items); if (isTagLoc(e.loc)) tags++; else bins++; Object.keys(e.parts).forEach(function (k) { parts[k] = 1; }); });
  var pk = Object.keys(parts), multi = pk.length > 1, lim = KDF.cntAll ? 999 : 12;
  return '<div class="kdf-cnt"><div class="find-total">🧮 ' + (stkBlind() ? 'คุณนับแล้ว (ครั้งปัจจุบัน)' : 'นับแล้วรอบนี้') + ' รวม <b>' + esc(findQtyText(all)) + '</b></div>' +
    '<div class="small muted">' + all.length + ' รายการ · ' + (bins ? 'ในคลัง ' + bins + ' ช่อง' : '') + (bins && tags ? ' · ' : '') + (tags ? 'กอง/พาเลท ' + tags + ' กอง' : '') + (multi ? ' · ' + pk.length + ' รหัส' : '') + ' (ใช้ยอดการนับครั้งล่าสุด/ที่ยึดของแต่ละช่อง)</div>' +
    kdfOutHtml(all) +
    '<div class="find-list">' + L.slice(0, lim).map(function (e) {
      var tag = isTagLoc(e.loc), lots = {};
      e.items.forEach(function (it) { var l = it.lot || '-'; lots[l] = 1; });
      var lk = Object.keys(lots);
      return '<button type="button" class="find-item" data-kdfn="' + esc(e.loc) + '"><span class="kd-ico">' + (tag ? '🏷️' : '📦') + '</span><span class="find-main">' +
        '<span class="find-top"><span class="loc-pill">' + esc(tag ? virtName(e.loc) : e.loc) + '</span>' + tagDeptTag(e.loc) + ' <b class="find-qty">' + esc(findQtyText(e.items)) + '</b> <span class="small muted">· ' + e.items.length + ' รายการ · ' + esc(kdPassText(e.pass).replace(/ \(.*\)$/, '')) + '</span></span>' +
        '<span class="find-sub">' + (multi ? Object.keys(e.parts).map(function (pc) { var b = bomInfo(pc) || {}; return '<b>' + esc(pc) + '</b>' + (b.name ? ' ' + esc(b.name) : ''); }).join(', ') + ' · ' : '') +
          (lk.length > 3 ? lk.length + ' Lot' : lk.map(function (l) { return l === '-' ? 'ไม่มี Lot' : 'Lot ' + esc(l); }).join(' · ')) + '</span></span></button>';
    }).join('') + '</div>' +
    (L.length > lim ? '<button type="button" class="btn small" id="kdfCntMore">ดูทั้งหมด ' + L.length + ' ที่</button>' : '') + '</div>';
}
// Package นี้ (QR เดียวกันทั้งใบ) แอปสแกนไว้ช่องไหน — ดูในเครื่องก่อน แล้วถามเซิร์ฟเวอร์
// ตรงทั้งใบ หรือ รหัส + Lot + Package เดียวกัน (ป้ายพิมพ์ใหม่)
function kdfPkgMatch(r) {
  if (r.qr_raw === KDF.qr) return true;
  return !!(pkgKey(KDF.pkg) && String(r.part_code || '').toUpperCase() === KDF.part && String(r.lot_no || '') === String(KDF.lot || '') && pkgKey(r.pkg_ref) === pkgKey(KDF.pkg));
}
function kdfSetPkg(list) {
  var seen = {};
  KDF.pkgRecs = list.filter(function (r) { if (!r.location || seen[r.location]) return false; seen[r.location] = 1; return true; });
  KDF.pkgRec = KDF.pkgRecs[0] || null;
}
function kdfLookupPkg(qr) {
  var local = S.recent.filter(function (r) { return r.location && (r.status === 'pending' || r.status === 'saved') && kdfPkgMatch(r); })
    .map(function (r) { return { location: r.location, scanned_by: r.scanned_by, scanned_at: r.scanned_at, qty: r.qty, unit: r.unit, pkg_ref: r.pkg_ref, exact: r.qr_raw === qr, local: true }; });
  kdfSetPkg(local);
  KDF.pkgState = KDF.pkgRec ? 'found' : 'loading';
  if (!apiUrl()) { if (!KDF.pkgRec) KDF.pkgState = 'offline'; return; }
  api('findPackage', qr, KDF.part, KDF.lot, KDF.pkg).then(function (list) {
    if (KDF.qr !== qr) return;
    var had = KDF.pkgRec && KDF.pkgRec.location;
    var pend = local.filter(function (l) { return !(list || []).some(function (r) { return r.location === l.location; }); });
    kdfSetPkg(pend.concat(list || []));
    KDF.pkgState = KDF.pkgRec ? 'found' : 'none';
    renderKdFind(); if (MAP.data) renderMapGrid();
    KDF.jump = false; void had;   // ไม่กระโดดไปผังเอง — ช่องของกล่องนี้อยู่ในรายการผลค้นหาแล้ว (แตะเพื่อไป)
  }, function () { if (KDF.qr !== qr) return; if (!KDF.pkgRec) KDF.pkgState = 'offline'; renderKdFind(); });
}
function kdfPkgHtml() {
  if (!KDF.qr || kdOnly()) return '';
  var head = '<div class="kdf-pkg-line">📦 Package <b>' + (KDF.pkg ? esc(KDF.pkg) : '<span class="muted">ไม่มีบนป้าย</span>') + '</b>' +
    (KDF.qty !== '' ? ' · ป้ายนี้ <b>' + esc(fmtQty(KDF.qty, kdU(KDF))) + '</b>' : '') + '</div>';
  var r = KDF.pkgRec, body;
  function where(x, big) {
    var okK = KDF.hits && KDF.hits[x.location] === 'lot';
    return '<div class="' + (big ? 'kdf-here' : 'kdf-pkg-res') + '">' + (big ? '<span class="kdf-here-t">📍 กล่องนี้อยู่ที่</span> ' : '') +
      '<button type="button" class="loc-pill kdf-al' + (big ? ' kdf-big' : '') + '" data-kdfc="' + esc(x.location) + '">' + esc(x.location) + '</button>' +
      ' <span class="small muted">สแกนโดย ' + esc(x.scanned_by || '-') + ' · ' + esc(fmtWhen(String(x.scanned_at || '').slice(0, 16))) +
        (x.qty !== '' && x.qty != null ? ' · ' + esc(fmtQty(x.qty, kdU(x))) : '') + (x.exact === false ? ' · ป้ายคนละใบ (Package เดียวกัน)' : '') + '</span> ' +
      (okK ? '<span class="kdm-ok">✓ ตรงกับ Kingdee</span>' : '<span class="kdm-flag">Kingdee ไม่ได้บอกว่าอยู่ช่องนี้</span>') + '</div>';
  }
  if (KDF.pkgState === 'found' && r) {
    body = where(r, true) + (KDF.pkgRecs.length > 1 ? '<div class="small kdf-pkg-none">⚠ Package นี้ถูกสแกนไว้ ' + KDF.pkgRecs.length + ' ช่อง (อาจแบ่งกล่อง หรือสแกนซ้ำ):</div>' +
      KDF.pkgRecs.slice(1).map(function (x) { return where(x, false); }).join('') : '');
  } else if (KDF.pkgState === 'loading') body = '<div class="small muted">⏳ กำลังหาว่ากล่องนี้สแกนไว้ช่องไหน…</div>';
  else if (KDF.pkgState === 'none') body = '<div class="small kdf-pkg-none">กล่องนี้ยังไม่เคยสแกนเข้าแอป — ดูได้แค่ช่องที่ Kingdee บอกว่ามี Lot นี้ (ด้านล่าง)</div>';
  else if (KDF.pkgState === 'offline') body = '<div class="small muted">ออฟไลน์ — เช็คกล่องในแอปไม่ได้</div>';
  else body = '';
  return '<div class="kdf-pkg' + (KDF.pkgState === 'found' ? ' kdf-pkg-found' : '') + '">' + head + body + '</div>';
}
function kdfClear() {
  KDF.q = ''; KDF.hits = null; KDF.list = []; KDF.appLocs = []; KDF.qr = ''; KDF.parts = null; KDF.pkgRec = null; KDF.pkgRecs = []; KDF.pkgState = '';
  if ($('kdfQ')) $('kdfQ').value = '';
  renderKdFind(); if (MAP.data) renderMapGrid();
}
// ยอดรวม Kingdee ของที่ค้นหา: ในช่อง (ตรง Lot/รหัสที่ค้น) + Public area · แยกตามหน่วย · รหัสเดียวกันคนละ Lot แสดงแยก
function kdfTotalHtml(lots, others) {
  function add(m, u, q) { q = Number(q); if (isNaN(q)) return; u = String(u || '').trim() || '-'; m[u] = (m[u] || 0) + q; }
  function txt(m) { return Object.keys(m).map(function (u) { return '<b>' + kdFmt(Math.round(m[u] * 1000) / 1000) + '</b> ' + esc(u === '-' ? '' : u); }).join(' + '); }
  var cell = {}, pub = {}, all = {}, oth = {};
  lots.forEach(function (e) { add(cell, e.unit, e.q); add(all, e.unit, e.q); });
  (KDF.pub || []).forEach(function (r) { add(pub, r[4], r[3]); add(all, r[4], r[3]); });
  others.forEach(function (e) { add(oth, e.unit, e.q); });
  if (!Object.keys(all).length && !Object.keys(oth).length) return '';
  var np = (KDF.pub || []).length, ls = {};
  lots.forEach(function (e) { ls[e.loc] = 1; });
  var wp = lots.length ? kdWhPallets(ls, function (r) { var c = String(r[1]).toUpperCase(); return (KDF.parts ? !!KDF.parts[c] : (!KDF.part || c === String(KDF.part).toUpperCase())) && (!KDF.lot || String(r[2]).toUpperCase() === String(KDF.lot).toUpperCase()); }) : [];
  var wpHtml = wp.length ? '<div class="small kdf-wp">🏭 พาเลท (1 ช่อง = 1 พาเลท): ' + wp.map(function (x) { return '<b>' + esc(kdPubWhShort(x.wh)) + '</b> ' + x.n; }).join(' · ') + '</div>' : '';
  return '<div class="kdf-total">Σ ยอดรวม Kingdee ' + (Object.keys(all).length ? txt(all) : '<b>0</b>') +
    '<div class="small muted">' + [lots.length ? 'ในช่อง ' + txt(cell) + ' (' + lots.length + ' ช่อง)' : '', np ? 'Public area ' + txt(pub) + ' (' + np + ' รายการ)' : ''].filter(String).join(' · ') +
    (others.length ? (lots.length || np ? ' · ' : '') + 'รหัสเดียวกันคนละ Lot ' + txt(oth) + ' (' + others.length + ' ช่อง · ไม่รวมในยอดนี้)' : '') + '</div>' + wpHtml + '</div>';
}
function renderKdFind() {
  var el = $('kdFind'); if (!el) return;
  if (!KDF.q) { el.innerHTML = ''; return; }
  var lots = KDF.list.filter(function (e) { return e.kind === 'lot'; }), others = KDF.list.filter(function (e) { return e.kind !== 'lot'; });
  var info = bomInfo(KDF.part) || {}, name = KDF.part ? (info.name || (KDF.list[0] && KDF.list[0].name) || '') : '';
  var lim = mapWide() || KDF.all ? 999 : 5;
  function row(e) {
    var BQ = false; // Blind count: ทุกคนเห็นยอด Kingdee ได้
    var lotTxt = Object.keys(e.lots).map(function (l) { return (l === '-' ? 'ไม่มี Lot' : 'Lot ' + esc(l)) + (BQ ? '' : ' ' + kdFmt(e.lots[l])); }).join(' · ');
    var inApp = !kdOnly() && KDF.appLocs.indexOf(e.loc) >= 0;
    return '<button type="button" class="find-item" data-kdfc="' + esc(e.loc) + '"><span class="kd-ico">' + (e.kind === 'lot' ? '📍' : '🔸') + '</span><span class="find-main">' +
      '<span class="find-top"><span class="loc-pill">' + esc(e.loc) + '</span> ' + (BQ ? '' : '<b>' + kdFmt(e.q) + '</b> <span class="small muted">' + esc(e.unit) + '</span>') +
        (inApp ? ' <span class="kdm-ok">✓ แอปสแกนไว้ช่องนี้</span>' : '') + '</span>' +
      '<span class="find-sub">' + (KDF.part ? '' : Object.keys(e.parts).map(function (pc) {
          var nm = KDF.parts ? (KD.rows.filter(function (r) { return r[1] === pc; })[0] || [])[5] : '';
          return '<b>' + esc(pc) + '</b>' + (nm ? ' ' + esc(nm) : '') + (kdSpecOf(pc) ? ' ' + kdSpecHtml(pc) : '');
        }).join(', ') + ' · ') + lotTxt + '</span></span></button>';
  }
  var appOnly = kdOnly() ? [] : KDF.appLocs.filter(function (l) { return !KDF.hits[l]; });
  // ยอดรวม Kingdee ของรายการช่องด้านล่าง (แยกหน่วย) — ให้เทียบกับ "นับแล้วรอบนี้ รวม" ได้ทันที
  // รวม Public area ด้วย (ของที่ Kingdee ยังไม่ได้ลงช่อง) · แยกบรรทัดย่อยว่าในช่องเท่าไหร่ / Public เท่าไหร่
  function qsum(o, u, q) { u = u || ''; o[u] = (o[u] || 0) + (Number(q) || 0); }
  function qtxt(o) { return Object.keys(o).map(function (u) { return '<b>' + kdFmt(Math.round(o[u] * 1e6) / 1e6) + '</b>' + (u ? ' ' + esc(u) : ''); }).join(' + '); }
  var cellS = {}, pubS = {}, allS = {}, pubN = (KDF.pub || []).length;
  lots.forEach(function (e) { qsum(cellS, e.unit, e.q); qsum(allS, e.unit, e.q); });
  (KDF.pub || []).forEach(function (r) { qsum(pubS, r[4], r[3]); qsum(allS, r[4], r[3]); });
  var lsumTxt = qtxt(allS);
  var lsumHtml = lots.length || pubN ? ' · รวม ' + lsumTxt + (pubN ? ' (รวม Public area)' : '') : '';
  var ksumHtml = lots.length || pubN ? '<div class="find-total kdf-ksum">📍 Kingdee รวม ' + lsumTxt + '</div>' +
    (pubN ? '<div class="small muted">ในช่อง ' + (lots.length ? qtxt(cellS) : '<b>0</b>') + ' (' + lots.length + ' ช่อง) + Public area ' + qtxt(pubS) + ' (' + pubN + ' รายการ)</div>' : '') : '';
  el.innerHTML = '<div class="find-box kdf-box">' +
    '<div class="kdm-head"><span>' + [KDF.part ? '<b>' + esc(KDF.part) + '</b>' : '', KDF.lot ? 'Lot <b>' + esc(KDF.lot) + '</b>' : '',
        KDF.parts ? '🔎 "<b>' + esc(KDF.q) + '</b>" เจอ <b>' + Object.keys(KDF.parts).length + '</b> รหัส' : ''].filter(String).join(' · ') + (name ? ' <span class="small muted">' + esc(name) + '</span>' : '') + (KDF.part && kdSpecOf(KDF.part) ? ' ' + kdSpecHtml(KDF.part) : '') + '</span>' +
      '<button type="button" class="btn small" id="kdfX">✕ ล้าง</button></div>' + kdfTotalHtml(lots, others) + kdfPkgHtml() + kdfCountHtml() +
    (lots.length && KDF.pkgRec && !kdOnly() ? '<details class="kdm-apponly"><summary>📍 Lot นี้ทั้งหมดใน Kingdee อยู่ ' + lots.length + ' ช่อง' + lsumHtml + ' (กระพริบแดงบนผัง)</summary><div class="find-list">' + lots.map(row).join('') + '</div></details>'
      : lots.length ? ksumHtml + '<div class="small">Kingdee บอกว่า' + (KDF.lot ? ' Lot นี้' : '') + 'อยู่ <b>' + lots.length + '</b> ช่อง (กระพริบแดงบนผัง)</div><div class="find-list">' + lots.slice(0, lim).map(row).join('') + '</div>' +
        (lots.length > lim ? '<button type="button" class="btn small" id="kdfMore">ดูทั้งหมด ' + lots.length + ' ช่อง</button>' : '')
      : ksumHtml + (KDF.part && !KDF.lot && !others.length && !(KDF.pub || []).length && partKnown(KDF.part) ? '<div class="msg warn small kdf-zero">📭 Kingdee <b>ไม่มียอดคงเหลือ</b> ของรหัสนี้ (On-hand = 0 · ไม่อยู่ในไฟล์ยอด Kingdee) — มีในรายการพาร์ท (BOM / Material Planner)</div>' : '') + '<div class="msg warn small">Kingdee ไม่มี' + (KDF.lot ? ' Lot นี้' : 'รหัส / ชื่อนี้') + 'ในช่องไหนเลย' + ((KDF.pub || []).length ? ' — แต่มีใน Public area (ด้านล่าง)' : others.length ? '' : ' (หรือยอดเป็น 0)') + '</div>') +
    ((KDF.pub || []).length ? '<div class="kdf-pub"><div class="small">📥 <b>Public area</b> (Kingdee ยังไม่ได้ลงช่อง) <b>' + KDF.pub.length + '</b> รายการ</div>' +
      '<div class="kdp-list">' + KDF.pub.slice(0, 20).map(kdPubRowHtml).join('') + '</div>' + (KDF.pub.length > 20 ? '<div class="small muted">… อีก ' + (KDF.pub.length - 20) + ' รายการ</div>' : '') + '</div>' : '') +
    (others.length ? '<details class="kdm-apponly"' + (lots.length ? '' : ' open') + '><summary>🔸 รหัสเดียวกัน คนละ Lot (' + others.length + ' ช่อง · กรอบส้มบนผัง)</summary><div class="find-list">' + others.slice(0, 40).map(row).join('') + '</div></details>' : '') +
    (appOnly.length ? '<div class="small kdf-app">📱 แอปสแกนไว้ที่ ' + appOnly.map(function (l) { return '<button type="button" class="loc-pill kdf-al" data-kdfc="' + esc(l) + '">' + esc(l) + '</button>'; }).join(' ') + ' <span class="muted">— แต่ Kingdee ไม่ได้บอกว่าอยู่ช่องนี้</span></div>' : '') +
  '</div>';
  $('kdfX').onclick = kdfClear;
  if ($('kdfMore')) $('kdfMore').onclick = function () { KDF.all = true; renderKdFind(); };
  if ($('kdfCntMore')) $('kdfCntMore').onclick = function () { KDF.cntAll = true; renderKdFind(); };
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdfn]'), function (b) {
    b.onclick = function () { var loc = b.getAttribute('data-kdfn'); if (isVirtLoc(loc)) { startCountCell(loc); return; } mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 450); };
  });
  Array.prototype.forEach.call(el.querySelectorAll('[data-kdfc]'), function (b) {
    b.onclick = function () { var loc = b.getAttribute('data-kdfc'); mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 450); };
  });
}
function bindKdFind() {
  var inp = $('kdfQ'), sug = $('kdfSug'), timer = 0; if (!inp) return;
  function hide() { sug.classList.add('hidden'); sug.innerHTML = ''; }
  function show() {
    var v = inp.value.trim();
    if (v.length < 2 || looksLikeScan(v)) { hide(); return; }
    var list = kdPartSearch(v, 8);
    if (!list.length) { hide(); return; }
    sug.innerHTML = list.map(function (e) {
      return '<button type="button" class="ac-item" data-kdfp="' + esc(e.part) + '"><span class="ac-code">' + markQ(e.part, v) + ' <span class="small muted">· ' + (e.zero ? 'Kingdee ไม่มียอด (0)' : e.n ? e.n + ' ช่อง' : 'Public area') + '</span></span>' +
        (e.name ? '<span class="ac-name">' + markQ(e.name, v) + '</span>' : '') + (e.spec ? '<span class="ac-spec">' + markQ(e.spec, v) + '</span>' : '') + '</button>';
    }).join('');
    sug.classList.remove('hidden');
    Array.prototype.forEach.call(sug.querySelectorAll('[data-kdfp]'), function (b) {
      b.onmousedown = function (ev) { ev.preventDefault(); };
      b.onclick = function () { hide(); kdfRun(b.getAttribute('data-kdfp')); inp.blur(); };
    });
  }
  inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(show, 150); });
  inp.addEventListener('focus', show);
  inp.addEventListener('blur', function () { setTimeout(hide, 200); });
  inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); if (e.key === 'Enter') { e.preventDefault(); hide(); kdfRun(inp.value); inp.blur(); } });
  // ปืนสแกน (DataWedge) บางเครื่องไม่ส่ง Enter → ข้อความที่ดูเป็นป้ายให้ค้นเลย
  inp.addEventListener('change', function () { if (inp.value.trim() !== KDF.q) kdfRun(inp.value); });
  $('kdfCam').onclick = function () { openCameraScanner(function (raw) { kdfRun(raw); }); };
  renderKdFind();
}

// ======================= นับจากรูป (สอนเองที่หน้างาน) =======================
// ถ่ายรูป → ลากกรอบตัวอย่าง 1–3 ชิ้น → แอปหาชิ้นที่เหมือนทั้งรูป (js/countworker.js) → แตะเพิ่ม/ลบจุด → ยืนยัน
// ยืนยันแล้ว: จำแม่แบบไว้กับรหัสพาร์ท (ครั้งหน้าไม่ต้องลากกรอบ) + เก็บรูปและจุดไว้เทรนโมเดลภายหลัง
var CNT = { part: store('pda_cnt_part') || '', prof: null, profState: '', src: null, gray: null, sent: false, boxes: [], cands: [], removed: {}, added: [],
  thr: Number(store('pda_cnt_thr')) || 0.6, rot: store('pda_cnt_rot') !== '0', mode: 'box', zoom: 1, busy: false, err: '', res: null, undo: [], done: null };
var CNT_PROFS = storeJson('pda_cnt_prof') || {};
var CW = null, CW_SEQ = 0, CW_CB = {};
function cntWorker() {
  if (!CW) {
    CW = new Worker('js/countworker.js?v=' + APP_VERSION);
    CW.onmessage = function (e) { var cb = CW_CB[e.data.id]; delete CW_CB[e.data.id]; if (cb) cb(e.data); };
    CW.onerror = function (e) { Object.keys(CW_CB).forEach(function (k) { CW_CB[k]({ error: e.message || 'ตัวนับผิดพลาด' }); delete CW_CB[k]; }); CW = null; CNT.sent = false; };
  }
  return CW;
}
function cntCall(msg) {
  return new Promise(function (res, rej) {
    var id = ++CW_SEQ; msg.id = id;
    if (!CNT.sent && CNT.gray) { msg.gray = CNT.gray; CNT.sent = true; }
    CW_CB[id] = function (d) { if (d.error) rej(new Error(d.error)); else res(d); };
    cntWorker().postMessage(msg);
  });
}
function b64FromU8(u) { var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
function u8FromB64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function cntProfTpls(list) { return (list || []).map(function (t) { return { w: t.w, h: t.h, data: u8FromB64(t.b) }; }); }

function renderCount() {
  $('main').innerHTML =
    '<section class="card-form cnt">' +
      '<div class="sec-title"><span>📷 นับจากรูป</span><span class="small muted">ต้นแบบ · สอนเองที่หน้างาน</span></div>' +
      '<label>รหัสพาร์ท <span class="muted small">(ใส่ไว้ แอปจะจำการสอนของพาร์ทนี้)</span></label>' +
      '<div class="kdf-bar"><input id="cntPart" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="พิมพ์ / สแกนป้าย" value="' + esc(CNT.part) + '">' +
        '<button class="btn" id="cntPartScan" title="สแกนป้าย">📸</button></div>' +
      '<div id="cntProf" class="small cnt-prof"></div>' +
      '<label class="btn primary cnt-shot">📷 ถ่ายรูป / เลือกรูป<input type="file" id="cntFile" accept="image/*" capture="environment" hidden></label>' +
      '<div id="cntWork"></div>' +
    '</section>' +
    '<section class="cnt-help small muted" id="cntHelp">' +
      '<b>วิธีใช้</b><ol><li>ใส่รหัสพาร์ท แล้วถ่ายรูปให้เห็นชิ้นงานชัด ไม่ทับกัน ถ่ายตรงๆ จากด้านบนหรือด้านปลาย</li>' +
      '<li>กด <b>✏ ลากกรอบ</b> แล้วลากกรอบรอบชิ้นงาน 1–3 ชิ้น (ชิ้นที่ชัดที่สุด) → แอปนับให้</li>' +
      '<li>กด <b>👆 แก้จุด</b>: แตะชิ้นที่แอปพลาดเพื่อเพิ่ม · แตะจุดที่ผิดเพื่อลบ (ซูม 🔍 ได้)</li>' +
      '<li>กด <b>✔ ยืนยัน</b> — แอปจำการสอนไว้ ครั้งหน้าพาร์ทเดียวกันนับได้เลยไม่ต้องลากกรอบ</li></ol></section>';
  var inp = $('cntPart'), timer = 0;
  inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { cntSetPart(inp.value); }, 500); });
  inp.addEventListener('change', function () { cntSetPart(inp.value); });
  $('cntPartScan').onclick = function () {
    openCameraScanner(function (raw) {
      var p = parseQr(checkScan(raw).text || raw), code = (p.part_code || '').toUpperCase();
      if (code) { inp.value = code; cntSetPart(code); beep(true); }
    });
  };
  $('cntFile').onchange = function () { var f = this.files && this.files[0]; this.value = ''; if (f) cntLoadFile(f); };
  cntSetPart(CNT.part, true);
  renderCntWork();
}
function cntSetPart(v, quiet) {
  v = String(v || '').trim().toUpperCase();
  if (v === CNT.part && CNT.profState && !quiet) return;
  CNT.part = v; store('pda_cnt_part', v);
  CNT.prof = v && CNT_PROFS[v] ? CNT_PROFS[v] : null; CNT.profState = v ? (CNT.prof ? 'cached' : 'loading') : '';
  renderCntProf();
  if (!v || !apiUrl()) { if (v && !CNT.prof) CNT.profState = 'none'; renderCntProf(); return; }
  api('getCountProfile', v).then(function (r) {
    if (CNT.part !== v) return;
    if (r && r.profile) { CNT.prof = r.profile; CNT.prof.uses = r.uses; CNT.prof.at = r.updated_at; CNT_PROFS[v] = CNT.prof; storeJson('pda_cnt_prof', CNT_PROFS); CNT.profState = 'ok'; }
    else { CNT.profState = CNT.prof ? 'cached' : 'none'; }
    renderCntProf();
  }, function () { if (CNT.part === v) { CNT.profState = CNT.prof ? 'cached' : 'offline'; renderCntProf(); } });
}
function renderCntProf() {
  var el = $('cntProf'); if (!el) return;
  var b = bomInfo(CNT.part) || {}, p = CNT.prof;
  el.innerHTML = !CNT.part ? '<span class="muted">ไม่ใส่รหัสก็นับได้ แต่แอปจะไม่จำการสอน</span>'
    : (b.name ? '<b>' + esc(b.name) + '</b>' + (b.spec ? ' <span class="kd-spec">' + esc(b.spec) + '</span>' : '') + '<br>' : '') +
      (p ? '🧠 <b>สอนแล้ว</b> · ตัวอย่าง ' + (p.tpl || []).length + ' · ตัวที่ไม่ใช่ ' + (p.neg || []).length + (p.uses ? ' · ใช้ ' + p.uses + ' ครั้ง' : '') + ' — ถ่ายรูปแล้วนับได้เลย'
        : CNT.profState === 'loading' ? '⏳ กำลังดูว่าเคยสอนไหม…' : '🆕 ยังไม่เคยสอนพาร์ทนี้ — ถ่ายรูปแล้วลากกรอบตัวอย่าง');
}
function cntLoadFile(file) {
  var url = URL.createObjectURL(file), img = new Image();
  img.onload = function () {
    var max = 1600, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    cntSetImage(c);
  };
  img.onerror = function () { URL.revokeObjectURL(url); toast('เปิดรูปไม่ได้'); };
  img.src = url;
}
function cntSetImage(c) {
  var w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  for (var i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  CNT.src = c; CNT.gray = { w: w, h: h, data: g }; CNT.sent = false;
  CNT.boxes = []; CNT.cands = []; CNT.removed = {}; CNT.added = []; CNT.undo = []; CNT.res = null; CNT.err = ''; CNT.done = null; CNT.zoom = 1;
  CNT.mode = CNT.prof && (CNT.prof.tpl || []).length ? 'edit' : 'box';
  renderCntWork();
  if (CNT.mode === 'edit') cntRun();
}
function cntPoints() {
  var out = [];
  CNT.cands.forEach(function (c, i) { if (c.s >= CNT.thr && !CNT.removed[i]) out.push({ x: c.x, y: c.y, i: i, auto: true }); });
  CNT.added.forEach(function (p, i) { out.push({ x: p.x, y: p.y, j: i, auto: false }); });
  return out;
}
function cntRun() {
  if (!CNT.gray || CNT.busy) return;
  var prof = CNT.prof, tpls = prof ? cntProfTpls(prof.tpl) : [], negs = prof ? cntProfTpls(prof.neg) : [];
  if (!CNT.boxes.length && !tpls.length) { CNT.mode = 'box'; renderCntWork(); toast('ลากกรอบรอบชิ้นงานตัวอย่างก่อน'); return; }
  CNT.busy = true; CNT.err = ''; renderCntWork();
  cntCall({ op: 'count', boxes: CNT.boxes, tpls: tpls, negs: negs, rot: CNT.rot, minScore: 0.3, objHint: prof && prof.obj ? prof.obj * CNT.src.width / (prof.imgW || CNT.src.width) : 0 }).then(function (r) {
    CNT.busy = false; CNT.res = r; CNT.cands = r.cands; CNT.removed = {}; CNT.undo = [];
    if (!CNT.boxes.length && prof && prof.thr) { CNT.thr = prof.thr; }
    CNT.mode = 'edit'; renderCntWork();
  }, function (err) { CNT.busy = false; CNT.err = err.message; renderCntWork(); });
}
function renderCntWork() {
  var el = $('cntWork'); if (!el) return;
  if ($('cntHelp')) $('cntHelp').classList.toggle('hidden', !!CNT.src);
  if (!CNT.src) { el.innerHTML = ''; return; }
  if (CNT.done) { el.innerHTML = cntDoneHtml(); bindCntDone(); return; }
  var pts = cntPoints(), nAuto = pts.filter(function (p) { return p.auto; }).length, nRem = Object.keys(CNT.removed).length;
  el.innerHTML =
    '<div class="cnt-bar"><div class="seg">' +
      '<button type="button" data-cm="box" class="' + (CNT.mode === 'box' ? 'active' : '') + '">✏ ลากกรอบ</button>' +
      '<button type="button" data-cm="edit" class="' + (CNT.mode === 'edit' ? 'active' : '') + '">👆 แก้จุด</button></div>' +
      '<button type="button" class="btn small' + (CNT.zoom > 1 ? ' active' : '') + '" id="cntZoom">🔍 ' + (CNT.zoom > 1 ? 'x' + CNT.zoom : 'ซูม') + '</button>' +
      '<button type="button" class="btn small" id="cntUndo"' + (CNT.undo.length ? '' : ' disabled') + '>↶ ย้อน</button></div>' +
    '<div class="cnt-hint small">' + (CNT.busy ? '⏳ กำลังนับ…' : CNT.err ? '<span class="err-text">⚠ ' + esc(CNT.err) + '</span>'
      : CNT.mode === 'box' ? '✏ ลากกรอบรอบชิ้นงาน 1–3 ชิ้น (ให้พอดีชิ้น) แล้วกด ▶ นับ' : '👆 แตะชิ้นที่ยังไม่มีจุด = เพิ่ม · แตะจุด = ลบ') + '</div>' +
    '<div class="cnt-stage' + (CNT.zoom > 1 ? ' zoomed' : '') + '" id="cntStage"><canvas id="cntCv"></canvas></div>' +
    '<div class="cnt-res"><div class="cnt-num"><b id="cntNum">' + (CNT.res || CNT.added.length ? pts.length : '—') + '</b> <span>ชิ้น</span></div>' +
      '<div class="small muted" id="cntDetail">' + (CNT.res ? 'อัตโนมัติ ' + nAuto + ' · เพิ่มเอง ' + CNT.added.length + ' · ลบ ' + nRem + (CNT.res.ms ? ' · ' + (CNT.res.ms / 1000).toFixed(1) + ' วิ' : '') : '') + '</div></div>' +
    '<div class="cnt-ctl">' +
      '<label class="cnt-thr">เกณฑ์ <span class="muted small">หลวม</span><input type="range" id="cntThr" min="0.35" max="0.9" step="0.01" value="' + CNT.thr + '"><span class="muted small">เข้ม</span></label>' +
      '<label class="cnt-rot"><input type="checkbox" id="cntRot"' + (CNT.rot ? ' checked' : '') + '> ชิ้นงานวางหลายทิศ</label>' +
      '<button type="button" class="btn" id="cntRun"' + (CNT.busy ? ' disabled' : '') + '>▶ นับ' + (CNT.res ? 'ใหม่' : '') + '</button>' +
      (CNT.boxes.length ? '<button type="button" class="btn small" id="cntClearBox">ล้างกรอบ (' + CNT.boxes.length + ')</button>' : '') + '</div>' +
    '<div class="actions"><button type="button" class="btn primary" id="cntOk"' + (pts.length && !CNT.busy ? '' : ' disabled') + '>✔ ยืนยัน ' + pts.length + ' ชิ้น</button></div>';
  Array.prototype.forEach.call(el.querySelectorAll('[data-cm]'), function (b) { b.onclick = function () { CNT.mode = b.getAttribute('data-cm'); renderCntWork(); }; });
  $('cntZoom').onclick = function () { CNT.zoom = CNT.zoom >= 3 ? 1 : CNT.zoom + 1; renderCntWork(); };
  $('cntUndo').onclick = cntUndo;
  $('cntThr').oninput = function () { CNT.thr = Number(this.value); store('pda_cnt_thr', CNT.thr); cntDraw(); cntUpdateNum(); };
  $('cntRot').onchange = function () { CNT.rot = this.checked; store('pda_cnt_rot', CNT.rot ? '1' : '0'); };
  $('cntRun').onclick = cntRun;
  if ($('cntClearBox')) $('cntClearBox').onclick = function () { CNT.boxes = []; renderCntWork(); };
  $('cntOk').onclick = cntConfirm;
  cntBindCanvas();
  cntDraw();
}
function cntUpdateNum() {
  var pts = cntPoints(), nAuto = pts.filter(function (p) { return p.auto; }).length;
  if ($('cntNum')) $('cntNum').textContent = pts.length;
  if ($('cntDetail') && CNT.res) $('cntDetail').textContent = 'อัตโนมัติ ' + nAuto + ' · เพิ่มเอง ' + CNT.added.length + ' · ลบ ' + Object.keys(CNT.removed).length;
  if ($('cntOk')) { $('cntOk').textContent = '✔ ยืนยัน ' + pts.length + ' ชิ้น'; $('cntOk').disabled = !pts.length; }
  if ($('cntUndo')) $('cntUndo').disabled = !CNT.undo.length;
}
// ขนาดแสดงผล: รูป (gray) → จอ
function cntView() {
  var st = $('cntStage'), cv = $('cntCv'); if (!st || !cv || !CNT.src) return null;
  var w = Math.max(200, (st.clientWidth || 320)) * CNT.zoom, k = w / CNT.src.width;
  return { st: st, cv: cv, k: k, w: Math.round(w), h: Math.round(CNT.src.height * k) };
}
function cntDraw(tmpBox) {
  var v = cntView(); if (!v) return;
  var dpr = window.devicePixelRatio || 1, cv = v.cv;
  if (cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)) { cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
  cv.style.width = v.w + 'px'; cv.style.height = v.h + 'px';
  cv.style.touchAction = CNT.mode === 'box' ? 'none' : (CNT.zoom > 1 ? 'pan-x pan-y' : 'manipulation');
  var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(CNT.src, 0, 0, v.w, v.h);
  var k = v.k, objMin = CNT.res ? CNT.res.objMin : 30, r = Math.max(5, Math.min(16, objMin * k * 0.22));
  var pts = cntPoints();
  pts.forEach(function (p, n) {
    var x = p.x * k, y = p.y * k;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = p.auto ? 'rgba(18,183,106,.85)' : 'rgba(37,99,235,.9)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (r >= 8) { ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(r * 0.95) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n + 1), x, y + 0.5); }
  });
  ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.strokeStyle = '#f59e0b';
  CNT.boxes.concat(tmpBox ? [tmpBox] : []).forEach(function (b) { ctx.strokeRect(b.x * k, b.y * k, b.w * k, b.h * k); });
  ctx.setLineDash([]);
}
function cntBindCanvas() {
  var cv = $('cntCv'); if (!cv) return;
  var drag = null;
  function pos(e) { var v = cntView(), r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / v.k, y: (e.clientY - r.top) / v.k, k: v.k }; }
  cv.addEventListener('pointerdown', function (e) {
    if (CNT.mode !== 'box' || CNT.busy) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId); var p = pos(e); drag = { x0: p.x, y0: p.y, x: p.x, y: p.y };
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return; var p = pos(e); drag.x = p.x; drag.y = p.y;
    cntDraw({ x: Math.min(drag.x0, drag.x), y: Math.min(drag.y0, drag.y), w: Math.abs(drag.x - drag.x0), h: Math.abs(drag.y - drag.y0) });
  });
  function end() {
    if (!drag) return;
    var b = { x: Math.min(drag.x0, drag.x), y: Math.min(drag.y0, drag.y), w: Math.abs(drag.x - drag.x0), h: Math.abs(drag.y - drag.y0) };
    drag = null;
    if (b.w * cntView().k < 10 || b.h * cntView().k < 10) { cntDraw(); return; }
    CNT.boxes.push(b); if (CNT.boxes.length > 3) CNT.boxes.shift();
    renderCntWork();
    cntRun();
  }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', function () { drag = null; cntDraw(); });
  cv.addEventListener('click', function (e) {
    if (CNT.mode !== 'edit' || CNT.busy) return;
    var p = pos(e), objMin = CNT.res ? CNT.res.objMin : 30, near = null, best = Math.max(12 / p.k, objMin * 0.45);
    cntPoints().forEach(function (q) { var d = Math.hypot(q.x - p.x, q.y - p.y); if (d < best) { best = d; near = q; } });
    if (near) {
      if (near.auto) { CNT.removed[near.i] = 1; CNT.undo.push({ t: 'rem', i: near.i }); }
      else { var a = CNT.added.splice(near.j, 1)[0]; CNT.undo.push({ t: 'unadd', p: a, j: near.j }); }
    } else { CNT.added.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }); CNT.undo.push({ t: 'add' }); }
    cntDraw(); cntUpdateNum();
  });
}
function cntUndo() {
  var u = CNT.undo.pop(); if (!u) return;
  if (u.t === 'rem') delete CNT.removed[u.i];
  else if (u.t === 'add') CNT.added.pop();
  else if (u.t === 'unadd') CNT.added.splice(u.j, 0, u.p);
  cntDraw(); cntUpdateNum();
}
// ยืนยัน: จำการสอน (แม่แบบจากกรอบ + ชิ้นที่คนเพิ่ม = ตัวอย่าง · จุดที่คนลบ = ตัวที่ไม่ใช่) + เก็บข้อมูลเทรน
function cntConfirm() {
  var pts = cntPoints(), n = pts.length; if (!n) return;
  var res = CNT.res || { objW: 30, objH: 30, tplsOut: [] }, ow = res.objW, oh = res.objH;
  var added = CNT.added.slice(-3), removed = Object.keys(CNT.removed).map(Number).slice(-6).map(function (i) { return CNT.cands[i]; });
  var items = added.concat(removed).map(function (p) { return { x: p.x, y: p.y, w: ow, h: oh }; });
  var summary = { n: n, auto: pts.filter(function (p) { return p.auto; }).length, added: CNT.added.length, removed: Object.keys(CNT.removed).length };
  CNT.done = { n: n, part: CNT.part, profMsg: CNT.part ? '⏳ กำลังจำการสอน…' : 'ไม่ได้ใส่รหัสพาร์ท — ไม่ได้จำการสอน', sampleMsg: '⏳ กำลังเก็บรูปไว้เทรน…' };
  renderCntWork();
  (items.length ? cntCall({ op: 'crop', items: items }) : Promise.resolve({ patches: [] })).then(function (cr) {
    var enc = function (t) { return { w: t.w, h: t.h, b: b64FromU8(t.data) }; };
    var newPos = (res.tplsOut || []).map(enc).concat(cr.patches.slice(0, added.length).map(enc));
    var newNeg = cr.patches.slice(added.length).map(enc);
    if (CNT.part) {
      var old = CNT.prof || {}, prof = { v: 1, tn: 16, tpl: newPos.concat(old.tpl || []).slice(0, 8), neg: newNeg.concat(old.neg || []).slice(0, 16), thr: CNT.thr, rot: CNT.rot, obj: Math.round(res.objMin || 0), imgW: CNT.src.width };
      var part = CNT.part;
      api('saveCountProfile', part, prof, S.user).then(function (r) {
        prof.uses = r.uses; prof.at = r.updated_at; CNT_PROFS[part] = prof; storeJson('pda_cnt_prof', CNT_PROFS);
        if (CNT.part === part) { CNT.prof = prof; CNT.profState = 'ok'; renderCntProf(); }
        if (CNT.done) { CNT.done.profMsg = '🧠 จำการสอนของ ' + esc(part) + ' แล้ว (ครั้งที่ ' + r.uses + ')'; renderCntWork(); }
      }, function (err) {
        CNT_PROFS[part] = prof; storeJson('pda_cnt_prof', CNT_PROFS); if (CNT.part === part) CNT.prof = prof;
        if (CNT.done) { CNT.done.profMsg = '⚠ จำในเครื่องนี้แล้ว แต่ส่งขึ้นเซิร์ฟเวอร์ไม่ได้: ' + esc(err.message); renderCntWork(); }
      });
    }
  }).catch(function (err) { if (CNT.done) { CNT.done.profMsg = '⚠ ' + esc(err.message); renderCntWork(); } });
  // รูป + จุด (ข้อมูลเทรน)
  var jpg = CNT.src.toDataURL('image/jpeg', 0.85).split(',')[1];
  api('saveCountSample', { part: CNT.part, count: n, auto: summary.auto, added: summary.added, removed: summary.removed, thr: CNT.thr, by: S.user,
    w: CNT.src.width, h: CNT.src.height, objW: Math.round(ow), objH: Math.round(oh), data: jpg,
    points: pts.map(function (p) { return [Math.round(p.x), Math.round(p.y), p.auto ? 1 : 0]; }) }).then(function () {
    if (CNT.done) { CNT.done.sampleMsg = '📦 เก็บรูป + จุดไว้เทรนแล้ว'; renderCntWork(); }
  }, function (err) { if (CNT.done) { CNT.done.sampleMsg = '⚠ เก็บรูปไว้เทรนไม่ได้: ' + esc(err.message); renderCntWork(); } });
}
function cntDoneHtml() {
  var d = CNT.done;
  return '<div class="cnt-done"><div class="cnt-num"><b>' + d.n + '</b> <span>ชิ้น</span></div>' +
    (d.part ? '<div>' + esc(d.part) + '</div>' : '') +
    '<div class="small">' + d.profMsg + '</div><div class="small">' + d.sampleMsg + '</div>' +
    '<div class="actions"><button type="button" class="btn primary" id="cntToManual">📝 บันทึกจำนวนนี้ (หน้ากรอกเอง)</button>' +
      '<button type="button" class="btn" id="cntBack">← กลับไปแก้</button></div></div>';
}
function bindCntDone() {
  $('cntToManual').onclick = function () {
    var part = CNT.done.part, n = CNT.done.n;
    S.view = 'manual'; render();
    if (part && $('mfPart')) { $('mfPart').value = part; updatePartInfo(); }
    if ($('mfQty')) { $('mfQty').value = String(n); $('mfQty').focus(); }
    toast('ใส่จำนวน ' + n + ' จากการนับรูปแล้ว — เลือก Location แล้วกดบันทึก', 3500);
  };
  $('cntBack').onclick = function () { CNT.done = null; renderCntWork(); };
}
window.addEventListener('resize', function () { if (S.view === 'count' && CNT.src && !CNT.done) cntDraw(); });

function init() {
  resumeLoad(); // อัปเดต/รีเฟรช → กลับหน้าเดิม (Dashboard / โซนผัง / ตำแหน่งเลื่อน)
  render();
  loadWhImg(); loadPartKw(); loadPlanner();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { loadWhImg(); loadPartKw(); } });
  if (!S.user) openUserModal();

  // โฟกัสต้องอยู่ที่ช่องสแกนเสมอ — หลังแตะปุ่ม โฟกัสจะค้างที่ปุ่ม ถ้าไม่ดึงกลับ ค่าที่สแกนจะหาย และ Enter จะไปกดปุ่มนั้นแทน
  function isTextField(a) { return a && (a.tagName === 'INPUT' && a.type !== 'button' && a.type !== 'checkbox' && a.type !== 'radio' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); }
  document.addEventListener('click', function () { setTimeout(function () {
    if ((S.view === 'scan' || S.view === 'sale') && !isTextField(document.activeElement)) focusScan();
  }, 0); });
  document.addEventListener('keydown', function (e) {
    var a = document.activeElement, inp = $('scanInput');
    if ((S.view !== 'scan' && S.view !== 'sale') || !inp || a === inp || isTextField(a) || !$('modal').classList.contains('hidden')) return;
    if (e.key.length === 1) {
      e.preventDefault(); // ส่งตัวอักษรนี้เข้าช่องสแกนเอง ไม่ให้หายตัวแรก
      inp.focus({ preventScroll: true });
      inp.value += e.key;
      inp.dispatchEvent(new Event('input'));
    } else if (e.key === 'Enter' || e.keyCode === 13) {
      e.preventDefault(); // กัน Enter ไปกดปุ่มที่โฟกัสอยู่ (เช่น ปุ่มลบ)
      commitScanInput();
      inp.focus({ preventScroll: true });
    }
  }, true);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { focusScan(); flush(); } });
  window.addEventListener('online', function () { S.online = true; flush(); saleFlush(); tagActFlush(); refreshHeader(); });
  window.addEventListener('offline', function () { S.online = false; refreshScanParts(); });
  setInterval(function () { flush(); saleFlush(); flushPhotos(); flushMarks(); tagActFlush(); }, 8000);
  setInterval(function () { if (S.view === 'sale' && !document.hidden) saleLoad(); }, 30000); // ของเครื่องอื่นที่ขึ้นรถคันเดียวกัน
  hintInit();
  flush(); saleFlush(); flushPhotos();
  setInterval(checkUpdate, 60000);
  setInterval(syncRecent, 60000);
  setTimeout(syncRecent, 1500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncRecent(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkUpdate(); });
  setTimeout(checkUpdate, 3000);
}
// เริ่มแอปหลังโหลดไฟล์ js ครบทุกไฟล์ (mywh.js / mywh-pc.js / users.js อยู่หลังไฟล์นี้)
// ถ้าเริ่มทันที: รีเฟรชตอนอยู่หน้า "คลังของฉัน" = หน้าว่าง และส่งข้อมูล / เช็คอัปเดตอัตโนมัติไม่ทำงาน
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

// ---------- อัปเดตอัตโนมัติ ----------
// GitHub Pages ให้เบราว์เซอร์ cache ไฟล์ได้ 10 นาที → เครื่องที่เปิดค้างไว้อาจใช้โค้ดเก่า
// เช็ค version.json แบบไม่ใช้ cache ถ้ามีเวอร์ชันใหม่ ให้โหลดหน้าใหม่ด้วย URL ใหม่ (?v=) ตอนที่ไม่ได้ทำอะไรค้างอยู่
var updateReady = null;
function checkUpdate() {
  if (APP_VERSION === 'dev' || !window.fetch) return;
  fetch('version.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.version && d.version !== APP_VERSION) { updateReady = d.version; tryReload(); }
  }, function () {});
}
// รายการที่สแกนแล้วยังไม่บันทึก (S.draft) / คิวรอส่ง / รูปรอส่ง เก็บในเครื่องอยู่แล้ว → รีโหลดได้ไม่หาย จึงไม่ต้องรอ
// (เดิมรอ S.draft ด้วย ทำให้เครื่องที่มีรายการค้างไม่อัปเดตเลย) · รอเฉพาะตอนกำลังพิมพ์ / กำลังส่ง / มีหน้าต่างเปิด
function updateBusy() {
  var inp = $('scanInput');
  return manualDirty() || S.syncing || S.photoSyncing || !$('modal').classList.contains('hidden') || !!$('rackZoom') || (inp && inp.value);
}
// ===== ใบ้ขั้นตอนต่อไป: ปล่อยจอไว้นาน (ไม่แตะ ~12 วิ) → ปุ่มที่ควรกดต่อมีวงเรืองแสงกะพริบ =====
var HINT_IDLE_MS = 12000, hintTimer = null;
function hintTarget() {
  if (S.view !== 'scan' || !$('modal').classList.contains('hidden')) return null;
  var d = S.draft;
  if (d) {
    if (d.qty === '' || d.qty == null) return $('dQty');
    return $('dSave') || $('dPickLoc') || $('dMove') || $('dSplit') || null;
  }
  if (!S.location) return $('btnLoc');
  if (isStockScan() && cellUnfinished()) return $('kdBackStock');
  return $('scanInput');
}
function hintClear() { Array.prototype.forEach.call(document.querySelectorAll('.hint-pulse'), function (e) { e.classList.remove('hint-pulse'); }); }
function hintArm() {
  hintClear(); clearTimeout(hintTimer);
  hintTimer = setTimeout(function () {
    var t = hintTarget();
    if (t) { t.classList.add('hint-pulse'); try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    hintTimer = setTimeout(hintArm, HINT_IDLE_MS); // ยังไม่ทำอะไร → ประเมินใบ้ซ้ำ
  }, HINT_IDLE_MS);
}
function hintInit() { /* ปิดแล้ว: ไม่เด้งไปหาปุ่ม/ขั้นตอนต่อไปเอง */ }
// ===== อัปเดต / รีเฟรช → กลับมาหน้าเดิม: Dashboard, ตัวกรอง, แถวที่กางไว้, โซนผัง และตำแหน่งเลื่อน (เก็บใน sessionStorage ของแท็บนี้) =====
function resumeSave() {
  try {
    var sc = document.querySelector('.sdb-scroll');
    sessionStorage.setItem('pda_resume', JSON.stringify({ at: Date.now(), view: S.view, zone: MAP.zone,
      sdb: { on: !!SDB.on, full: !!SDB.full, q: SDB.q, n: SDB.n, open: SDB.open || '', sub: SDB.sub || '', subw: SDB.subw || '' },
      y: window.scrollY || 0, st: sc ? sc.scrollTop : 0, sl: sc ? sc.scrollLeft : 0 }));
  } catch (e) { /* */ }
}
function resumeLoad() {
  var r; try { r = JSON.parse(sessionStorage.getItem('pda_resume') || 'null'); sessionStorage.removeItem('pda_resume'); } catch (e) { r = null; }
  if (!r || Date.now() - r.at > 30 * 60000 || r.view !== S.view) return;
  if (r.zone) MAP.zone = r.zone;
  if (r.sdb && r.sdb.on && S.view === 'stock') { SDB.on = true; SDB.full = !!r.sdb.full; SDB.q = r.sdb.q || ''; SDB.n = Math.max(60, r.sdb.n || 60); SDB.open = r.sdb.open; SDB.sub = r.sdb.sub; SDB.subw = r.sdb.subw; }
  // ข้อมูลโหลดตามมาทีหลัง (ผัง / Kingdee) → ลองเลื่อนกลับตำแหน่งเดิมซ้ำจนหน้ายาวพอ
  var tries = 0;
  setTimeout(function again() {
    tries++;
    if (r.y && document.documentElement.scrollHeight >= r.y + 200) window.scrollTo(0, r.y);
    var sc = document.querySelector('.sdb-scroll'); if (sc && (r.st || r.sl)) { sc.scrollTop = r.st; sc.scrollLeft = r.sl; }
    var okY = !r.y || Math.abs((window.scrollY || 0) - r.y) < 5, okS = !(r.st || r.sl) || (sc && Math.abs(sc.scrollTop - r.st) < 5);
    if ((!okY || !okS) && tries < 20) setTimeout(again, 500);
  }, 300);
}
window.addEventListener('pagehide', resumeSave);
function doUpdateReload() { resumeSave(); location.replace(location.pathname + '?v=' + encodeURIComponent(updateReady)); }
function tryReload() {
  if (!updateReady) return;
  if (updateBusy()) { showUpdateBar(); setTimeout(tryReload, 5000); return; }
  doUpdateReload();
}
// แถบแจ้งเวอร์ชันใหม่ (ตอนที่ยังรีโหลดเองไม่ได้) — แตะเพื่ออัปเดตทันที
function showUpdateBar() {
  if ($('updBar')) return;
  var b = document.createElement('button');
  b.id = 'updBar'; b.className = 'upd-bar';
  b.innerHTML = '🔄 มีเวอร์ชันใหม่ (v' + esc(updateReady) + ') — แตะเพื่ออัปเดต';
  b.onclick = function () { if (S.syncing || S.photoSyncing) { toast('กำลังส่งข้อมูล รอสักครู่'); return; } doUpdateReload(); };
  document.body.appendChild(b);
}

// ===== 🗺 แผนที่พิกัด (โหมดนับสต๊อก): จุดของแต่ละช่อง / กองพาเลท จากพิกัด GPS ที่บันทึกตอนนับ =====
// พิกัดต่อที่ = รายการที่แม่นยำที่สุด (± น้อยสุด) ของที่นั้น · กดจุด → ดูรายละเอียด / ไปนับ / เปิด Google Maps
var LEAFLET_ROT_JS = 'https://cdn.jsdelivr.net/npm/leaflet-rotate@0.6.2/dist/leaflet-rotate.js';   // ปลั๊กอินหมุนแผนที่ (ถ้าโหลดไม่ได้ แผนที่ยังใช้ได้ แค่หมุนไม่ได้)
var LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
var GMAP = { f: 'all', q: '', base: store('pda_gmap_base') || 'sat', map: null, layer: null, marks: {} };
function gpsParse(g) { var m = String(g || '').match(/^(-?[\d.]+),(-?[\d.]+)(?:,±?(\d+(?:\.\d+)?))?/); return m ? { lat: Number(m[1]), lng: Number(m[2]), acc: m[3] ? Number(m[3]) : 9999 } : null; }
function gpsPoints() {
  var P = {};
  stockAllRawItems().forEach(function (it) {
    if (isTestUser(it.by)) return;
    var e = P[it.loc] || (P[it.loc] = { loc: it.loc, items: [], g: null, at: '', by: {} });
    e.items.push(it); e.by[it.by] = 1; if (String(it.at || '') > e.at) e.at = String(it.at || '');
    var g = gpsParse(it.gps); if (g && (!e.g || g.acc < e.g.acc)) e.g = g;
  });
  return P;
}
function gpsKind(loc) { return isTagLoc(loc) ? 'tag' : isPubLoc(loc) ? 'pub' : 'bin'; }
var GPS_KC = { tag: ['#f97316', '🏷 กอง/พาเลท'], bin: ['#2563eb', '📦 ช่องในคลัง'], pub: ['#9333ea', '📋 งาน Public'] };
function gpsLocName(loc) { return isTagLoc(loc) ? 'กอง ' + tagNo(loc) : isPubLoc(loc) ? virtName(loc) : loc; }
function gpsLoadLeaflet() {
  if (!document.getElementById('leafletCss')) { var l = document.createElement('link'); l.id = 'leafletCss'; l.rel = 'stylesheet'; l.href = LEAFLET_CSS; document.head.appendChild(l); }
  return loadScriptOnce(LEAFLET_JS).then(function () { return loadScriptOnce(LEAFLET_ROT_JS).catch(function () { /* หมุนไม่ได้ ใช้แผนที่ปกติ */ }); });
}
// เปิดจากกอง / ช่อง → แสดงเฉพาะจุดนั้น + ข้างเคียง ±GPS_NEAR ตามลำดับเลข (กองชนิดเดียวกัน) · จุดที่ค้นหากะพริบ
var GPS_NEAR = 3;
function gpsSortKey(loc) {
  var n = isTagLoc(loc) ? tagNo(loc) : String(loc);
  return n.toUpperCase().replace(/\d+/g, function (d) { return ('0000000000' + d).slice(-10); });
}
function gpsNearSet(focus, P) {
  var k = gpsKind(focus), locs = Object.keys(P).filter(function (l) { return gpsKind(l) === k && (P[l].g || l === focus); });
  if (locs.indexOf(focus) < 0) locs.push(focus);
  locs.sort(function (a, b) { var x = gpsSortKey(a), y = gpsSortKey(b); return x < y ? -1 : x > y ? 1 : 0; });
  var i = locs.indexOf(focus), out = {};
  locs.slice(Math.max(0, i - GPS_NEAR), i + GPS_NEAR + 1).forEach(function (l) { out[l] = 1; });
  return out;
}
function openGpsMap(focus, kind) {
  GMAP.focus = focus || '';
  if (focus) { GMAP.f = 'all'; GMAP.q = ''; } else if (kind) GMAP.f = kind;
  var ov = $('gpsMapOv');
  if (!ov) { ov = document.createElement('div'); ov.id = 'gpsMapOv'; ov.className = 'gmap-ov'; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="gmap-head"><button type="button" class="btn small" id="gmapX">← กลับ</button><b>🗺 แผนที่พิกัด (นับสต๊อก)</b>' +
      '<button type="button" class="btn small" id="gmapMe" title="ตำแหน่งปัจจุบันของฉัน">🧍 ฉัน</button><button type="button" class="btn small" id="gmapRot" title="หมุนแผนที่ตามทิศที่หันหน้า (เข็มทิศ)">🧭</button><button type="button" class="btn small" id="gmapBase">' + (GMAP.base === 'sat' ? '🗺 แผนที่ถนน' : '🛰 ดาวเทียม') + '</button></div>' +
    '<div class="gmap-bar"><div class="kdp-chips" id="gmapChips"></div><input id="gmapQ" class="field" placeholder="ค้นหา ช่อง / เลขกอง / รหัส" value="' + esc(GMAP.q) + '" autocomplete="off"></div>' +
    '<div class="gmap-info small muted" id="gmapInfo">กำลังโหลดแผนที่…</div><div class="gmap-info small" id="gmapMeInfo"></div><div id="gmapMap" class="gmap-map"></div>';
  document.body.classList.add('gmap-on');
  $('gmapX').onclick = closeGpsMap;
  $('gmapBase').onclick = function () { GMAP.base = GMAP.base === 'sat' ? 'osm' : 'sat'; store('pda_gmap_base', GMAP.base); this.textContent = GMAP.base === 'sat' ? '🗺 แผนที่ถนน' : '🛰 ดาวเทียม'; gpsBaseLayer(); };
  var qt = 0; $('gmapQ').oninput = function () { var v = this.value; clearTimeout(qt); qt = setTimeout(function () { GMAP.q = v.trim(); GMAP.focus = ''; gpsDraw(null, true); }, 200); };
  gpsLoadLeaflet().then(function () {
    if (!$('gmapMap')) return;
    if (GMAP.map) { try { GMAP.map.remove(); } catch (e) { /* แผนที่เก่า */ } }
    GMAP.canRot = typeof L.Map.prototype.setBearing === 'function';
    GMAP.map = L.map('gmapMap', GMAP.canRot ? { zoomControl: true, maxZoom: 21, rotate: true, rotateControl: false, touchRotate: false, shiftKeyRotate: false, bearing: 0 } : { zoomControl: true, maxZoom: 21 });
    GMAP.tiles = null; gpsBaseLayer(); gpsRotBind();
    GMAP.map.setView([13.75, 100.5], 6);
    gpsDraw(focus, true);
    gpsMeStart();
  }, function () { var i = $('gmapInfo'); if (i) i.innerHTML = '<span class="err-text">โหลดแผนที่ไม่ได้ (ต้องต่ออินเทอร์เน็ต)</span>'; });
}
// 🧍 ตำแหน่งปัจจุบัน: จุดน้ำเงิน + วงความแม่นยำ อัปเดตตามที่เดิน · แสดงระยะห่างถึงจุดที่ค้นหา
function gpsMeStart() {
  gpsMeStop();
  if ($('gmapMe')) $('gmapMe').onclick = function () {
    if (GMAP.meFix) { GMAP.map.setView([GMAP.meFix.lat, GMAP.meFix.lng], Math.max(GMAP.map.getZoom(), 19)); }
    else toast(GMAP.meErr === 'denied' ? '📍 ไม่ได้อนุญาตตำแหน่ง — เปิดสิทธิ์ตำแหน่งให้เบราว์เซอร์ก่อน' : '📍 กำลังหาตำแหน่งปัจจุบัน… (ออกไปที่โล่งจะเร็วขึ้น)', 3500);
  };
  var DOE0 = window.DeviceOrientationEvent; if (DOE0 && typeof DOE0.requestPermission !== 'function') gpsHeadStart();   // Android: ลูกศรทิศได้เลย · iOS ต้องกด 🧭 ก่อน
  if (!navigator.geolocation) { GMAP.meErr = 'nogps'; return; }
  var f0 = (typeof CGPS !== 'undefined' && CGPS.fix && Date.now() - CGPS.fix.t < 60000) ? CGPS.fix : null;
  if (f0) gpsMeSet(f0.lat, f0.lng, f0.acc);
  try {
    GMAP.meWatch = navigator.geolocation.watchPosition(function (p) { GMAP.meErr = ''; gpsMeSet(p.coords.latitude, p.coords.longitude, Math.round(p.coords.accuracy || 0)); },
      function (e) { GMAP.meErr = e && e.code === 1 ? 'denied' : 'nofix'; gpsMeInfo(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 60000 });
  } catch (e) { GMAP.meErr = 'nofix'; }
}
// 🧭 หมุนแผนที่ตามทิศที่หันหน้า: เข็มทิศเครื่อง (iOS ต้องกดอนุญาต) → setBearing(-ทิศ) · ลูกศรที่จุดฉันชี้ทิศที่หัน
function gpsRotBind() {
  var b = $('gmapRot'); if (!b) return;
  b.classList.toggle('on', !!GMAP.follow);
  b.onclick = function () {
    if (!GMAP.canRot) { toast('🧭 หมุนแผนที่ไม่ได้ (โหลดส่วนเสริมไม่สำเร็จ — ต้องต่ออินเทอร์เน็ต)', 3500); return; }
    if (GMAP.follow) { gpsRotOff(true); return; }
    var go = function () { GMAP.follow = true; b.classList.add('on'); gpsHeadStart(); toast('🧭 แผนที่หมุนตามทิศที่หันหน้า — กดอีกครั้งเพื่อกลับทิศเหนือขึ้นบน', 3000); };
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().then(function (r) { if (r === 'granted') go(); else toast('🧭 ไม่ได้อนุญาตเข็มทิศ — เปิดสิทธิ์ “Motion & Orientation” ให้เบราว์เซอร์', 4000); }, function () { toast('🧭 ขอสิทธิ์เข็มทิศไม่สำเร็จ', 3000); });
    } else if (DOE) go();
    else toast('🧭 เครื่องนี้ไม่มีเข็มทิศ', 3000);
  };
}
function gpsRotOff(north) {
  GMAP.follow = false; var b = $('gmapRot'); if (b) b.classList.remove('on');
  if (north && GMAP.map && GMAP.canRot) GMAP.map.setBearing(0);
  gpsHeadArrow();
}
function gpsHeadStart() {
  if (GMAP.headOn) return;
  GMAP.headOn = true; GMAP.headGot = false;
  var ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  GMAP.headEv = ev;
  GMAP.headFn = function (e) {
    var h = null;
    if (e.webkitCompassHeading != null && isFinite(e.webkitCompassHeading)) h = e.webkitCompassHeading;           // iOS: องศาตามเข็มนาฬิกาจากทิศเหนือ
    else if (e.alpha != null && isFinite(e.alpha) && (e.absolute || ev === 'deviceorientationabsolute')) h = 360 - e.alpha; // Android: alpha ทวนเข็ม
    if (h == null) return;
    var so = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
    h = ((h + so) % 360 + 360) % 360;
    GMAP.headGot = true;
    if (GMAP.head == null) GMAP.head = h;
    else { var d = ((h - GMAP.head + 540) % 360) - 180; GMAP.head = ((GMAP.head + d * 0.25) % 360 + 360) % 360; }   // กรองให้นิ่ง
    if (!GMAP.headRaf) GMAP.headRaf = requestAnimationFrame(gpsHeadApply);
  };
  window.addEventListener(ev, GMAP.headFn, true);
  setTimeout(function () { if (GMAP.headOn && !GMAP.headGot && GMAP.follow) { toast('🧭 อ่านเข็มทิศไม่ได้ — เครื่องนี้อาจไม่มีเซนเซอร์ทิศ', 4000); gpsRotOff(true); } }, 3000);
}
function gpsHeadStop() {
  if (GMAP.headFn) window.removeEventListener(GMAP.headEv, GMAP.headFn, true);
  if (GMAP.headRaf) cancelAnimationFrame(GMAP.headRaf);
  GMAP.headOn = false; GMAP.headFn = null; GMAP.headRaf = 0; GMAP.head = null; GMAP.follow = false;
}
function gpsHeadApply() {
  GMAP.headRaf = 0;
  if (!GMAP.map || GMAP.head == null) return;
  if (GMAP.follow && GMAP.canRot) {
    var want = (360 - GMAP.head) % 360, cur = GMAP.map.getBearing() || 0, d = Math.abs(((want - cur + 540) % 360) - 180);
    if (d > 1.5) GMAP.map.setBearing(want);
  }
  gpsHeadArrow();
}
// ลูกศรทิศที่หัน (กรวยสีน้ำเงิน) ที่จุดฉัน
function gpsHeadArrow() {
  if (!GMAP.map || !GMAP.meFix || GMAP.head == null) { if (GMAP.headMk) GMAP.headMk.setOpacity(0); return; }
  var ll = [GMAP.meFix.lat, GMAP.meFix.lng];
  if (!GMAP.headMk) {
    GMAP.headMk = L.marker(ll, { interactive: false, keyboard: false, zIndexOffset: -10, rotateWithView: true, rotation: 0,
      icon: L.divIcon({ className: 'gmap-hdg', html: '<i></i>', iconSize: [44, 44], iconAnchor: [22, 22] }) }).addTo(GMAP.map);
  }
  GMAP.headMk.setLatLng(ll).setOpacity(1);
  if (GMAP.canRot && GMAP.headMk.setRotation) GMAP.headMk.setRotation(GMAP.head * Math.PI / 180);
  else { var el = GMAP.headMk.getElement(); if (el && el.firstChild) el.firstChild.style.transform = 'rotate(' + GMAP.head + 'deg)'; }
}
function gpsMeStop() {
  gpsHeadStop(); GMAP.headMk = null;
  if (GMAP.meWatch != null && navigator.geolocation) { try { navigator.geolocation.clearWatch(GMAP.meWatch); } catch (e) { /* ปิดแล้ว */ } }
  GMAP.meWatch = null; GMAP.meFix = null; GMAP.meLayer = null; GMAP.meErr = '';
}
function gpsMeSet(lat, lng, acc) {
  if (!GMAP.map) return;
  GMAP.meFix = { lat: lat, lng: lng, acc: acc };
  if (!GMAP.meLayer) {
    GMAP.meLayer = {
      ring: L.circle([lat, lng], { radius: Math.max(acc, 3), color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.12, interactive: false }).addTo(GMAP.map),
      dot: L.circleMarker([lat, lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#1d4ed8', fillOpacity: 1, className: 'gmap-me' }).bindTooltip('🧍 ฉันอยู่ที่นี่', { direction: 'bottom', offset: [0, 8] }).addTo(GMAP.map)
    };
  } else { GMAP.meLayer.ring.setLatLng([lat, lng]).setRadius(Math.max(acc, 3)); GMAP.meLayer.dot.setLatLng([lat, lng]); }
  GMAP.meLayer.dot.bringToFront();
  gpsHeadArrow(); gpsMeInfo();
}
function gpsMeInfo() {
  var el = $('gmapMeInfo'); if (!el) return;
  var f = GMAP.meFix;
  if (!f) { el.innerHTML = GMAP.meErr === 'denied' ? '🧍 <span class="err-text">ไม่ได้อนุญาตตำแหน่ง</span>' : GMAP.meErr === 'nogps' ? '' : '🧍 กำลังหาตำแหน่งของฉัน…'; return; }
  var t = '🧍 ฉัน ±' + f.acc + ' ม.', fp = GMAP.focus && GMAP.marks[GMAP.focus];
  if (fp) { var d = GMAP.map.distance([f.lat, f.lng], fp.getLatLng()); t += ' · ห่างจาก ' + esc(gpsLocName(GMAP.focus)) + ' <b>' + (d < 1000 ? Math.round(d) + ' ม.' : (d / 1000).toFixed(1) + ' กม.') + '</b>'; }
  el.innerHTML = t;
}
function closeGpsMap() { gpsMeStop(); var ov = $('gpsMapOv'); if (GMAP.map) { try { GMAP.map.remove(); } catch (e) { /* ปิดแล้ว */ } GMAP.map = null; } if (ov) ov.remove(); document.body.classList.remove('gmap-on'); }
function gpsBaseLayer() {
  if (!GMAP.map) return;
  if (GMAP.tiles) GMAP.map.removeLayer(GMAP.tiles);
  GMAP.tiles = GMAP.base === 'sat'
    ? L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 19, attribution: 'Imagery © Esri' })
    : L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19, attribution: '© OpenStreetMap' });
  GMAP.tiles.addTo(GMAP.map);
}
function gpsDraw(focus, fit) {
  if (!GMAP.map) return;
  var P = gpsPoints(), all = Object.keys(P).map(function (k) { return P[k]; }), q = GMAP.q.toUpperCase();
  var cnt = { all: 0, tag: 0, bin: 0, pub: 0 }, noG = { all: 0, tag: 0, bin: 0, pub: 0 };
  all.forEach(function (e) { var k = gpsKind(e.loc); if (e.g) { cnt.all++; cnt[k]++; } else { noG.all++; noG[k]++; } });
  $('gmapChips').innerHTML = [['all', 'ทั้งหมด'], ['tag', '🏷 กอง/พาเลท'], ['bin', '📦 ช่องในคลัง'], ['pub', '📋 งาน Public']].filter(function (x) { return x[0] === 'all' || cnt[x[0]] || noG[x[0]]; })
    .map(function (x) { return '<button type="button" class="kda-chip' + (GMAP.f === x[0] ? ' on' : '') + '" data-gmf="' + x[0] + '">' + x[1] + ' ' + cnt[x[0]] + '</button>'; }).join('');
  Array.prototype.forEach.call($('gmapChips').querySelectorAll('[data-gmf]'), function (b) { b.onclick = function () { GMAP.f = b.getAttribute('data-gmf'); GMAP.focus = ''; gpsDraw(null, true); }; });
  var near = GMAP.focus ? gpsNearSet(GMAP.focus, P) : null;
  var list = all.filter(function (e) {
    if (near) return !!near[e.loc];
    if (GMAP.f !== 'all' && gpsKind(e.loc) !== GMAP.f) return false;
    if (q && (e.loc + ' ' + gpsLocName(e.loc) + ' ' + e.items.map(function (it) { return it.part; }).join(' ')).toUpperCase().indexOf(q) < 0) return false;
    return true;
  });
  var shown = list.filter(function (e) { return e.g; });
  if (GMAP.layer) GMAP.map.removeLayer(GMAP.layer);
  GMAP.layer = L.layerGroup().addTo(GMAP.map); GMAP.marks = {};
  shown.forEach(function (e) {
    var k = gpsKind(e.loc), c = GPS_KC[k][0], me = near && e.loc === GMAP.focus;
    if (me) L.circleMarker([e.g.lat, e.g.lng], { radius: 20, color: '#facc15', weight: 4, fill: false, interactive: false, className: 'gmap-blink' }).addTo(GMAP.layer);
    var m = L.circleMarker([e.g.lat, e.g.lng], { radius: me ? 12 : k === 'tag' ? 9 : 7, color: me ? '#facc15' : '#fff', weight: me ? 3 : 2, fillColor: c, fillOpacity: 0.9, className: me ? 'gmap-blink' : '' })
      .bindTooltip(esc(gpsLocName(e.loc)), near ? { permanent: true, direction: me ? 'top' : 'right', offset: me ? [0, -14] : [8, 0], className: me ? 'gmap-tip-me' : 'gmap-tip' } : { direction: 'top', offset: [0, -6] })
      .bindPopup(function () { return gpsPopupHtml(e); }, { minWidth: 220 });
    if (e.g.acc < 9999 && e.g.acc > 15 && (!near || me)) L.circle([e.g.lat, e.g.lng], { radius: Math.min(e.g.acc, 150), color: c, weight: 1, fillOpacity: 0.06, interactive: false }).addTo(GMAP.layer);
    m.addTo(GMAP.layer); GMAP.marks[e.loc] = m;
  });
  var miss = list.length - shown.length;
  if (near) {
    var nf = P[GMAP.focus];
    $('gmapInfo').innerHTML = '📍 <b>' + esc(gpsLocName(GMAP.focus)) + '</b>' + (nf && nf.g ? ' (กะพริบ)' : '') + ' + ข้างเคียง ±' + GPS_NEAR + ' · แสดง <b>' + shown.length + '</b> ที่' +
      (nf && nf.g ? '' : ' · <span class="err-text">จุดนี้ยังไม่มีพิกัด</span>') + (miss > (nf && nf.g ? 0 : 1) ? ' · ข้างเคียงยังไม่มีพิกัด ' + (miss - (nf && nf.g ? 0 : 1)) + ' ที่' : '') +
      ' <button type="button" class="btn small" id="gmapAll">🗺 แสดงทั้งหมด</button>';
    $('gmapAll').onclick = function () { GMAP.focus = ''; gpsDraw(null, true); };
    if (!(nf && nf.g)) toast('📍 ' + gpsLocName(GMAP.focus) + ' ยังไม่มีพิกัด GPS — แสดงจุดข้างเคียงแทน', 4000);
    gpsMeInfo();
    if (fit && shown.length) {
      if (nf && nf.g && shown.length === 1) GMAP.map.setView([nf.g.lat, nf.g.lng], 20);
      else GMAP.map.fitBounds(L.latLngBounds(shown.map(function (e) { return [e.g.lat, e.g.lng]; })).pad(0.3), { maxZoom: 20 });
    }
    return;
  }
  gpsMeInfo();
  $('gmapInfo').innerHTML = 'แสดง <b>' + shown.length + '</b> ที่' + (miss ? ' · ยังไม่มีพิกัด ' + miss + ' ที่ (นับก่อนเปิดบันทึก GPS / เครื่องไม่มี GPS)' : '') +
    ' · <span style="color:' + GPS_KC.tag[0] + '">●</span> กอง/พาเลท <span style="color:' + GPS_KC.bin[0] + '">●</span> ช่อง <span style="color:' + GPS_KC.pub[0] + '">●</span> งาน Public';
  if (focus) {
    var fm = GMAP.marks[focus];
    if (fm) { GMAP.map.setView(fm.getLatLng(), 20); fm.openPopup(); return; }
    toast('📍 ' + gpsLocName(focus) + ' ยังไม่มีพิกัด GPS — บันทึกยอดนับที่นั่นด้วยเครื่องที่เปิด GPS ก่อน', 4500);
  }
  if (fit && shown.length) GMAP.map.fitBounds(L.latLngBounds(shown.map(function (e) { return [e.g.lat, e.g.lng]; })).pad(0.2), { maxZoom: 20 });
}
function gpsPopupHtml(e) {
  var k = gpsKind(e.loc), url = 'https://www.google.com/maps?q=' + e.g.lat.toFixed(6) + ',' + e.g.lng.toFixed(6);
  var div = document.createElement('div'); div.className = 'gmap-pop';
  div.innerHTML = '<div><b>' + esc(gpsLocName(e.loc)) + '</b> <span class="small muted">' + GPS_KC[k][1] + '</span>' + (k === 'tag' ? tagDeptTag(e.loc) : '') + '</div>' +
    '<div class="small">นับแล้ว <b>' + esc(findQtyText(e.items)) + '</b> · ' + e.items.length + ' รายการ</div>' +
    '<div class="small muted">' + esc(Object.keys(e.by).join(', ')) + ' · ล่าสุด ' + esc(String(e.at).slice(0, 16)) + '</div>' +
    '<div class="small muted">📍 ' + e.g.lat.toFixed(6) + ', ' + e.g.lng.toFixed(6) + (e.g.acc < 9999 ? ' (±' + Math.round(e.g.acc) + ' ม.)' : '') + '</div>' +
    '<div class="gmap-act"><button type="button" class="btn small primary" data-gmgo="1">' + (k === 'tag' ? '🏷 เปิดกองนี้' : '📍 เปิดช่องนี้') + '</button><a class="btn small" href="' + url + '" target="_blank" rel="noopener">Google Maps</a></div>';
  div.querySelector('[data-gmgo]').onclick = function () { closeGpsMap(); if (isVirtLoc(e.loc)) startCountCell(e.loc); else { mapGotoCell(e.loc); setTimeout(function () { openKdCell(e.loc); }, 400); } };
  return div;
}
