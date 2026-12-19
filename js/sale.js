// ======================= นับงานขาย (สแกนของขึ้นรถ) =======================
// เหมือนหน้าสแกน แต่เลือก "รถคันไหน" แทน Location · บันทึกลงชีต SaleScans แยก (ไม่กระทบยอดในช่อง / การนับสต๊อก)
// รายการที่สแกนอยู่ในเครื่องก่อน (S.saleRecent) แล้วส่งขึ้นเซิร์ฟเวอร์เบื้องหลัง · ออฟไลน์ก็สแกนต่อได้
// โหลดก่อน app.js (หน้าแรกอาจเป็นหน้านี้) → ห้ามใช้ S / ฟังก์ชันใน app.js ตอนโหลดไฟล์ ใช้ได้เฉพาะในฟังก์ชัน
var SALE = { truck: '', trucks: null, draft: null, msg: null, syncing: false, srv: null, srvKey: '', loading: false, loadedAt: 0 };
(function () { try { SALE.truck = localStorage.getItem('pda_sale_truck') || ''; SALE.trucks = JSON.parse(localStorage.getItem('pda_sale_trucks') || 'null'); } catch (e) {} })();

function saleSetTruck(t) { SALE.truck = t || ''; store('pda_sale_truck', SALE.truck); SALE.srv = null; renderSaleTruck(); renderSaleDraft(); renderSaleList(); saleLoad(true); }
function saleSaveRecent() {
  var keep = [], others = 0;
  S.saleRecent.forEach(function (r) { if (r.status === 'pending') keep.push(r); else if (others++ < 300) keep.push(r); });
  S.saleRecent = keep; storeJson('pda_sale_recent', S.saleRecent);
}
function saleFindRecent(id) { return S.saleRecent.filter(function (r) { return r.scan_id === id; })[0]; }
function saleSetMsg(type, html) { SALE.msg = { type: type, text: html }; renderSaleMsg(); }
function saleTruckList() { return (SALE.trucks || []).map(function (t) { return t.name; }); }
function saleTruckOf(text) { // สแกน/พิมพ์ชื่อรถที่อยู่ในรายการ → เลือกรถคันนั้น
  var raw = String(text || '').trim().toUpperCase(), c = raw.replace(/^(CAR|TRUCK)[-:]/, ''), k = function (x) { return x.replace(/[\s-]/g, ''); };
  if (!c || c.length > 40) return '';
  return saleTruckList().filter(function (n) { n = n.toUpperCase(); return n === c || k(n) === k(c); })[0] || '';
}
function saleLoadTrucks() {
  if (!apiUrl()) return;
  api('getSaleTrucks').then(function (d) {
    SALE.trucks = d.trucks || []; storeJson('pda_sale_trucks', SALE.trucks);
    if (S.view === 'sale') renderSaleTruck();
  }, function () {});
}

// ---------- หน้า ----------
function renderSale() {
  $('main').innerHTML =
    '<div class="stock-mode-bar sale-bar"><span>🚚 <b>นับงานขาย</b> — สแกนของขึ้นรถ · <code>SaleScans</code></span>' +
      '<span><button type="button" class="btn small" id="saleAll">📋 ยอดทุกคัน</button> <button type="button" class="btn small" id="saleXlsx">⬇ Excel</button></span></div>' +
    '<section id="saleTruck" class="loc-card"></section>' +
    '<section class="scan-box">' +
      '<div class="ac-wrap scan-ac"><input id="scanInput" class="scan-input" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="สแกน QR หรือกด ⌨ พิมพ์ รหัส / ชื่อ / Spec">' +
      '<div id="scanSug" class="ac-list hidden" role="listbox"></div></div>' +
      '<button id="btnType" class="btn ghost" title="พิมพ์รหัสเอง">⌨</button>' +
    '</section>' +
    '<button id="btnCam" class="btn cam-btn">📸 สแกนด้วยกล้อง (โทรศัพท์)</button>' +
    '<div id="draft"></div><div id="msg"></div><div id="sync"></div>' +
    '<section><div class="sec-title"><span id="saleSumTitle">ยอดรถคันนี้ (วันนี้)</span><span id="count" class="muted"></span></div><div id="saleSum"></div></section>' +
    '<section><div class="sec-title"><span>รายการขึ้นรถคันนี้ (วันนี้)</span><span class="muted small" id="saleLoadInfo"></span></div><div id="recent"></div></section>';
  var inp = $('scanInput'), lastInputAt = 0;
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'Tab' || e.keyCode === 13) { e.preventDefault(); commitScanInput(); } });
  inp.addEventListener('input', function () {
    clearTimeout(scanIdleTimer);
    var now = Date.now(), gap = now - lastInputAt; lastInputAt = now;
    if (inp.getAttribute('inputmode') !== 'text' && inp.value.length >= 2 && inp.value.length <= 4 && gap > 60 && !looksLikeScan(inp.value)) inp.setAttribute('inputmode', 'text');
    if (inp.getAttribute('inputmode') === 'text') { scanSuggestShow(inp.value); return; }
    if (inp.value.trim().length < 4) return;
    scanIdleTimer = setTimeout(commitScanInput, SCAN_IDLE_MS);
  });
  inp.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== inp) scanSuggestHide(); }, 200); });
  $('btnType').onclick = function () { inp.setAttribute('inputmode', 'text'); inp.blur(); setTimeout(function () { inp.focus(); }, 30); toast('พิมพ์รหัส / ชื่อพาร์ท แล้วเลือกจากรายการ'); };
  $('btnCam').onclick = function () {
    openCameraScanner(saleHandleScan, { onEach: saleCamEach, locLabel: 'รถ', locText: function () { return SALE.truck; },
      contHint: '<b>โหมดต่อเนื่อง:</b> เลือกรถก่อน แล้วสแกนกล่องต่อกันได้เลย — <b>บันทึกขึ้นรถอัตโนมัติ</b>' });
  };
  $('saleAll').onclick = saleOpenAll;
  $('saleXlsx').onclick = saleExportAsk;
  if (!SALE.trucks || Date.now() - (saleLoadTrucks.at || 0) > 60000) { saleLoadTrucks.at = Date.now(); saleLoadTrucks(); }
  renderSaleTruck(); renderSaleDraft(); renderSaleMsg(); renderSaleSync(); renderSaleList();
  saleLoad();
  focusScan();
}
function renderSaleParts() { if (S.view !== 'sale') { refreshHeader(); return; } renderSaleSync(); renderSaleList(); renderSaleDraft(); }

function renderSaleTruck() {
  var el = $('saleTruck'); if (!el) return;
  var t = SALE.truck, known = !t || !SALE.trucks || saleTruckList().indexOf(t) >= 0;
  el.className = 'loc-card' + (t ? '' : ' empty');
  el.innerHTML = t
    ? '<div class="loc-label">🚚 รถที่กำลังขึ้นของ</div><div class="loc-code">' + esc(t) + '</div>' +
        (known ? '' : '<div class="small warn-text">⚠ รถคันนี้ไม่อยู่ในรายการแล้ว</div>') +
        '<button class="btn" id="saleTruckBtn">เปลี่ยนรถ</button>'
    : '<div class="loc-label warn-text">ยังไม่ได้เลือกรถ</div><div class="loc-hint">เลือกรถที่จะขึ้นของก่อนสแกน</div><button class="btn primary" id="saleTruckBtn">🚚 เลือกรถ</button>';
  $('saleTruckBtn').onclick = saleOpenTruckPicker;
}
function saleOpenTruckPicker() {
  var list = SALE.trucks || [];
  openModal('<h3>🚚 เลือกรถ</h3>' +
    (list.length ? '<div class="sale-trucks">' + list.map(function (t) {
      return '<button type="button" class="btn sale-truck' + (t.name === SALE.truck ? ' primary' : '') + '" data-truck="' + esc(t.name) + '"><b>' + esc(t.name) + '</b>' + (t.note ? '<span class="small">' + esc(t.note) + '</span>' : '') + '</button>';
    }).join('') + '</div>'
      : '<p class="muted">' + (SALE.trucks ? 'ยังไม่มีรายการรถ — ให้แอดมินเพิ่มรถก่อน' : 'กำลังโหลดรายการรถ…') + '</p>') +
    '<div class="actions">' + '<button class="btn" id="saleTrMng">⚙ จัดการรายการรถ (แอดมิน)</button><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  $('saleTrMng').onclick = function () { if (adminOn()) saleManageTrucks(); else adminAsk(saleManageTrucks); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-truck]'), function (b) {
    b.onclick = function () { closeModal(); saleSetTruck(b.getAttribute('data-truck')); beep(true); saleSetMsg('ok', '🚚 รถ: <b>' + esc(SALE.truck) + '</b> — สแกนกล่องที่ขึ้นรถได้เลย'); };
  });
}
function saleManageTrucks() {
  var list = (SALE.trucks || []).map(function (t) { return { name: t.name, note: t.note || '' }; });
  function draw() {
    openModal('<h3>⚙ รายการรถ (แอดมิน)</h3><p class="small muted">ใช้ร่วมกันทุกเครื่อง · ลบรถออกจากรายการแล้ว รายการที่สแกนไปแล้วไม่หาย</p>' +
      (list.length ? list.map(function (t, i) {
        return '<div class="sale-tr-row"><b>' + esc(t.name) + '</b>' + (t.note ? ' <span class="small muted">' + esc(t.note) + '</span>' : '') +
          ' <button type="button" class="btn small danger" data-trdel="' + i + '">ลบ</button></div>';
      }).join('') : '<p class="muted">ยังไม่มีรถ</p>') +
      '<label>เพิ่มรถ (ทะเบียน / ชื่อ)</label><input id="trName" class="field" maxlength="40" placeholder="เช่น 70-1234 หรือ รถ 6 ล้อ คันที่ 1">' +
      '<label>หมายเหตุ (ไม่บังคับ)</label><input id="trNote" class="field" maxlength="60" placeholder="เช่น คนขับ / เส้นทาง">' +
      '<div class="actions"><button class="btn" id="trAdd">➕ เพิ่ม</button><button class="btn primary" id="trSave">💾 บันทึกรายการรถ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
    $('mCancel').onclick = closeModal;
    Array.prototype.forEach.call(document.querySelectorAll('[data-trdel]'), function (b) { b.onclick = function () { list.splice(Number(b.getAttribute('data-trdel')), 1); draw(); }; });
    $('trAdd').onclick = function () {
      var n = $('trName').value.trim(), note = $('trNote').value.trim();
      if (!n) { toast('ใส่ทะเบียน / ชื่อรถ'); $('trName').focus(); return; }
      if (list.some(function (t) { return t.name.toUpperCase() === n.toUpperCase(); })) { toast('มีรถชื่อนี้แล้ว'); return; }
      list.push({ name: n, note: note }); draw(); setTimeout(function () { if ($('trName')) $('trName').focus(); }, 50);
    };
    $('trName').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('trAdd').click(); } });
    $('trSave').onclick = function () {
      var n = $('trName').value.trim();
      if (n && !list.some(function (t) { return t.name.toUpperCase() === n.toUpperCase(); })) list.push({ name: n, note: $('trNote').value.trim() }); // พิมพ์แล้วลืมกดเพิ่ม
      this.disabled = true;
      api('setSaleTrucks', list, S.user || '', ADMIN_PIN).then(function (d) {
        SALE.trucks = d.trucks || []; storeJson('pda_sale_trucks', SALE.trucks); closeModal(); renderSaleTruck(); toast('บันทึกรายการรถแล้ว (' + SALE.trucks.length + ' คัน)');
      }, function (err) { if ($('trSave')) $('trSave').disabled = false; toast(err.message, 3500); });
    };
  }
  draw();
}

// ---------- รับค่าสแกน ----------
function saleCommitInput(v) {
  if (v && String(v).trim()) saleHandleScan(v);
}
function saleHandleScan(raw) {
  if (window.isBlankQrCode && window.resolveBlankQrForScan && window.isBlankQrCode(raw)) {
    saleSetMsg('warn', '⏳ กำลังดึงข้อมูลล่าสุดของ QR เปล่า...');
    window.resolveBlankQrForScan(raw).then(function (t) {
      if (t) saleHandleScan(t); else { beep(false); saleSetMsg('err', '❌ QR เปล่านี้ยังไม่ได้ผูกข้อมูลงานเศษ'); }
    }, function (err) { beep(false); saleSetMsg('err', '❌ ดึงข้อมูล QR เปล่าไม่สำเร็จ: ' + esc((err && err.message) || err)); });
    return;
  }
  var chk = checkScan(raw), text = chk.text;
  if (!text) return;
  var tr = saleTruckOf(text);
  if (tr) { saleSetTruck(tr); beep(true); saleSetMsg('ok', '🚚 รถ: <b>' + esc(tr) + '</b>' + (SALE.draft ? ' — กด <b>บันทึกขึ้นรถ</b>' : ' — สแกนกล่องได้เลย')); return; }
  if (asLocation(text)) { beep(false); saleSetMsg('err', '📍 นี่คือ QR ของ Location (' + esc(asLocation(text)) + ') — หน้านับงานขายไม่ใช้ Location ให้เลือกรถแทน'); return; }
  if (chk.error) { beep(false); SALE.draft = null; renderSaleDraft(); saleSetMsg('err', '❌ ' + esc(chk.error)); return; }
  var p = parseQr(text), replaced = SALE.draft && SALE.draft.qr_raw !== p.qr_raw ? SALE.draft : null;
  SALE.draft = { scan_id: uid(), qr_raw: p.qr_raw, part_code: p.part_code, lot_no: p.lot_no, qty: p.qty, unit: p.unit, pkg_ref: p.pkg_ref, scanned_at: new Date().toISOString(), photos: [] };
  renderSaleDraft();
  var dup = saleDup(SALE.draft);
  if (dup) { beep(false); saleSetMsg('err', saleDupMsg(dup)); return; }
  beep(true);
  saleSetMsg('warn', (chk.fixed ? 'อ่านค่าซ้ำ 2 รอบ ระบบตัดให้เหลือ 1 แล้ว · ' : '') + (replaced ? 'แทนที่รายการก่อนหน้า (' + esc(replaced.part_code) + ') · ' : '') +
    (SALE.truck ? 'ตรวจสอบแล้วกด <b>บันทึกขึ้นรถ</b>' : 'เลือกรถแล้วกด <b>บันทึกขึ้นรถ</b>'));
}
function salePickPart(code) { // พิมพ์หาพาร์ทเอง (ไม่มี QR)
  var id = uid();
  SALE.draft = { scan_id: id, qr_raw: ['MANUAL', code, '', '', '', id.slice(0, 8)].join('|'), part_code: code, lot_no: '', qty: '', unit: '', pkg_ref: '', scanned_at: new Date().toISOString(), photos: [] };
  renderSaleDraft(); beep(true);
  saleSetMsg('warn', 'เลือก <b>' + esc(code) + '</b> แล้ว — ใส่จำนวน แล้วกด <b>บันทึกขึ้นรถ</b>');
  saleEditQty(null);
}
// QR เดียวกันขึ้นรถไปแล้ววันนี้ (เครื่องนี้ หรือที่โหลดจากระบบ)
function saleDup(d) {
  if (!d || /^MANUAL\|/.test(d.qr_raw)) return null;
  var t = today();
  var mine = S.saleRecent.filter(function (r) { return r.qr_raw === d.qr_raw && r.scan_id !== d.scan_id && (r.status === 'pending' || r.status === 'saved') && workDay(r.scanned_at) === t; })[0];
  if (mine) return mine;
  return ((SALE.srv && SALE.srv.day === t && SALE.srv.all) || []).filter(function (r) { return r.qr_raw === d.qr_raw && r.scan_id !== d.scan_id && r.status !== 'deleted'; })[0] || null;
}
function saleDupMsg(dup) {
  return '⚠ QR นี้ขึ้นรถ <b>' + esc(dup.truck) + '</b> แล้ววันนี้' + (dup.scanned_by ? ' โดย ' + esc(dup.scanned_by) : '') + ' (' + esc(hhmm(dup.scanned_at)) + ')' +
    ' — ถ้าเป็นคนละกล่อง กด <b>➕ คนละกล่อง บันทึกเพิ่ม</b>';
}
function saleCamEach(text) {
  var chk = checkScan(text); text = chk.text;
  if (!text) return null;
  var tr = saleTruckOf(text);
  if (tr) { saleSetTruck(tr); beep(true); return { cls: 'loc', html: '🚚 รถ <b>' + esc(tr) + '</b>' }; }
  if (asLocation(text)) { beep(false); return { cls: 'err', html: '📍 QR Location — หน้านี้ใช้รถแทน' }; }
  if (chk.error) { beep(false); return { cls: 'err', html: '❌ ' + esc(chk.error) }; }
  if (!S.user) { beep(false); return { cls: 'err', html: '❌ ยังไม่ได้ใส่ชื่อผู้สแกน' }; }
  if (!SALE.truck) { beep(false); return { cls: 'err', html: '❌ ยังไม่ได้เลือกรถ — ปิดกล้องแล้วเลือกรถก่อน' }; }
  var p = parseQr(text), d = { scan_id: uid(), qr_raw: p.qr_raw, part_code: p.part_code, lot_no: p.lot_no, qty: p.qty, unit: p.unit, pkg_ref: p.pkg_ref, scanned_at: new Date().toISOString(), photos: [] };
  var dup = saleDup(d);
  if (dup) { beep(false); return { cls: 'err', html: '⚠ ' + esc(d.part_code) + ' ขึ้นรถ ' + esc(dup.truck) + ' แล้ววันนี้ (ซ้ำ)' }; }
  var it = saleCommit(d);
  beep(true);
  return { cls: 'ok', html: '✔ <b>' + esc(it.part_code) + '</b>' + (it.qty !== '' ? ' × ' + esc(fmtQty(it.qty, it.unit)) : '') + ' → 🚚 ' + esc(it.truck) };
}

// ---------- รายการรอบันทึก ----------
function renderSaleDraft() {
  var el = $('draft'); if (!el) return;
  var d = SALE.draft;
  if (!d) { el.innerHTML = ''; return; }
  var dup = saleDup(d);
  el.innerHTML = '<section class="draft-card' + (dup && !d.dupOk ? ' bad' : '') + '">' +
    '<div class="draft-head"><span>สแกนแล้ว · ยังไม่บันทึก</span><button class="link" id="sdCancel">ยกเลิก</button></div>' +
    '<div class="draft-part">' + esc(d.part_code || d.qr_raw) + '</div>' +
    saleLines(d, '<button class="qty-btn" id="sdQty">' + (d.qty !== '' ? esc(fmtQty(d.qty, d.unit)) : 'ใส่จำนวน') + ' ✏️</button>',
      SALE.truck ? '🚚 <b>' + esc(SALE.truck) + '</b> <span class="muted small">(จะบันทึกขึ้นรถคันนี้)</span>' : '<span class="muted">ยังไม่เลือกรถ</span>') +
    '<div class="draft-photo"><button type="button" class="btn small" id="sdCam">📷 ถ่ายรูปแนบ</button> ' + photoChip(d.scan_id, d) + '</div>' +
    '<input id="sdNote" class="field" maxlength="150" placeholder="หมายเหตุ (ไม่บังคับ) เช่น เลขบิล / ลูกค้า" value="' + esc(d.note || '') + '">' +
    (dup && !d.dupOk
      ? '<div class="dup-box">' + saleDupMsg(dup) + '</div><div class="actions dup-actions"><button class="btn primary" id="sdDupOk">➕ คนละกล่อง (ป้ายเหมือนกัน) — บันทึกเพิ่ม</button><button class="btn" id="sdCancel2">ยกเลิก</button></div>'
      : (SALE.truck ? '<button class="btn primary save-btn" id="sdSave">💾 บันทึกขึ้นรถ → ' + esc(SALE.truck) + '</button>'
        : '<button class="btn warn save-btn" id="sdPick">🚚 เลือกรถก่อนบันทึก</button>')) +
  '</section>';
  $('sdCancel').onclick = function () { SALE.draft = null; renderSaleDraft(); saleSetMsg('idle', 'ยกเลิกแล้ว — สแกนรายการใหม่ได้เลย'); focusScan(); };
  if ($('sdCancel2')) $('sdCancel2').onclick = $('sdCancel').onclick;
  if ($('sdDupOk')) $('sdDupOk').onclick = function () { d.dupOk = true; renderSaleDraft(); saleSave(); };
  if ($('sdSave')) $('sdSave').onclick = saleSave;
  if ($('sdPick')) $('sdPick').onclick = saleOpenTruckPicker;
  $('sdQty').onclick = function () { saleEditQty(null); };
  $('sdCam').onclick = function () { pickPhoto(d.scan_id, true, d); };
  $('sdNote').oninput = function () { d.note = this.value; };
  bindPhotoButtons(el, function () { return d; });
}
function saleSave() {
  var d = SALE.draft; if (!d) return;
  if (!S.user) { beep(false); saleSetMsg('err', 'กรุณาใส่ชื่อผู้สแกนก่อน'); openUserModal(); return; }
  if (!SALE.truck) { beep(false); saleOpenTruckPicker(); return; }
  var dup = saleDup(d);
  if (dup && !d.dupOk) { beep(false); saleSetMsg('err', saleDupMsg(dup)); renderSaleDraft(); return; }
  var it = saleCommit(d);
  SALE.draft = null; renderSaleDraft();
  beep(true);
  saleSetMsg('ok', '✔ ขึ้นรถ <b>' + esc(it.part_code) + '</b>' + (it.qty !== '' ? ' × ' + esc(fmtQty(it.qty, it.unit)) : '') + ' → 🚚 <b>' + esc(it.truck) + '</b>');
  focusScan();
}
function saleCommit(d) {
  var it = { scan_id: d.scan_id || uid(), truck: SALE.truck, scanned_at: d.scanned_at || new Date().toISOString(), qr_raw: d.qr_raw, part_code: d.part_code, lot_no: d.lot_no,
    qty: d.qty, unit: d.unit, pkg_ref: d.pkg_ref, scanned_by: S.user, device: S.device, note: String(d.note || '').trim(), allow_dup: d.dupOk ? 1 : '', photos: (d.photos || []).slice(), status: 'pending' };
  S.saleRecent.unshift(it); saleSaveRecent();
  renderSaleParts();
  saleFlush();
  return it;
}

// แก้จำนวน: id = null → รายการรอบันทึก · รอส่ง → แก้ในเครื่อง · บันทึกแล้ว → ส่งเซิร์ฟเวอร์พร้อมเหตุผล
function saleEditQty(id) {
  var r = id ? (saleFindRecent(id) || saleSrvRow(id)) : SALE.draft; if (!r) return;
  var saved = id && r.status !== 'pending';
  openModal('<h3>✏️ จำนวน · ' + esc(r.part_code) + '</h3>' +
    '<label>จำนวน' + (r.unit ? ' (' + esc(r.unit) + ')' : '') + '</label><input id="sqQty" class="field" inputmode="decimal" autocomplete="off" value="' + esc(r.qty === '' ? '' : r.qty) + '" placeholder="เช่น 24 หรือ 10×24+5">' +
    '<label>หน่วย</label><input id="sqUnit" class="field" maxlength="10" value="' + esc(r.unit || '') + '" placeholder="EA / kg / กล่อง"' + (saved ? ' disabled' : '') + '>' +
    (saved ? '<label>เหตุผลที่แก้</label><input id="sqNote" class="field" maxlength="150" placeholder="เช่น นับจริงไม่ตรงป้าย">' : '') +
    '<div class="actions"><button class="btn primary" id="sqOk">บันทึก</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  setTimeout(function () { var q = $('sqQty'); if (q) { q.focus(); q.select(); } }, 50);
  $('sqQty').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('sqOk').click(); } });
  $('sqOk').onclick = function () {
    var raw = $('sqQty').value.trim().replace(/,/g, ''), q = saleCalc(raw);
    if (raw === '' && !saved) q = '';
    else if (q === null || q < 0) { toast('จำนวนไม่ถูกต้อง'); return; }
    var unit = $('sqUnit').value.trim();
    if (!saved) {
      r.qty = q; r.unit = unit || (q !== '' && !r.unit ? 'EA' : r.unit);
      if (/[×x*+]/.test(raw)) r.note = [String(r.note || '').replace(/นับ \S+/, '').trim(), 'นับ ' + raw.replace(/x/g, '×')].filter(String).join(' · ');
      if (id) saleSaveRecent();
      closeModal(); renderSaleParts(); return;
    }
    var note = $('sqNote').value.trim();
    if (!note) { toast('ใส่เหตุผลที่แก้'); $('sqNote').focus(); return; }
    this.disabled = true;
    api('updateSaleQty', id, q, S.user, note).then(function (rec) {
      var lr = saleFindRecent(id); if (lr) { lr.qty = rec.qty; saleSaveRecent(); }
      closeModal(); toast('แก้จำนวนแล้ว'); saleLoad(true); renderSaleParts();
    }, function (err) { if ($('sqOk')) $('sqOk').disabled = false; toast(err.message, 3500); });
  };
}
function saleLines(r, qtyHtml, truckHtml) { return itemLines(r, qtyHtml, truckHtml).replace('<span class="il-k">Location</span>', '<span class="il-k">รถ</span>'); }
function saleCalc(s) { // 24 · 10×24+5 · 10*24 + 5
  s = String(s || '').replace(/[×x]/g, '*').replace(/\s+/g, '');
  if (!/^\d+(\.\d+)?([*+]\d+(\.\d+)?)*$/.test(s)) return s === '' ? '' : null;
  return Math.round(s.split('+').reduce(function (a, t) { return a + t.split('*').reduce(function (m, x) { return m * Number(x); }, 1); }, 0) * 1000) / 1000;
}
function saleDelete(id) {
  var r = saleFindRecent(id) || saleSrvRow(id); if (!r) return;
  if (r.status === 'pending' || r.status === 'duplicate' || r.status === 'error') {
    if (r.status === 'pending' && SALE.syncing) { toast('กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่'); return; }
    confirmModal('ลบรายการนี้ออก?', '<b>' + esc(r.part_code) + '</b>' + (r.qty !== '' ? ' × ' + esc(fmtQty(r.qty, r.unit)) : '') + ' (ยังไม่ได้ส่งขึ้นระบบ)', 'ลบออก', function () {
      S.saleRecent = S.saleRecent.filter(function (x) { return x.scan_id !== id; }); saleSaveRecent(); renderSaleParts();
    });
    return;
  }
  openModal('<h3>ลบรายการขึ้นรถ?</h3><p><b>' + esc(r.part_code) + '</b>' + (r.qty !== '' ? ' × ' + esc(fmtQty(r.qty, r.unit)) : '') + ' · 🚚 ' + esc(r.truck) + '</p>' +
    '<label>เหตุผล</label><input id="sdReason" class="field" maxlength="150" placeholder="เช่น สแกนผิดคัน / ไม่ได้ขึ้นรถจริง">' +
    '<div class="actions"><button class="btn danger" id="sdDelOk">ลบ</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('sdDelOk').onclick = function () {
    var why = $('sdReason').value.trim();
    if (!why) { toast('ใส่เหตุผลก่อนลบ'); $('sdReason').focus(); return; }
    if (!S.user) { closeModal(); openUserModal(); return; }
    this.disabled = true;
    api('deleteSaleScan', id, S.user, why).then(function () {
      var lr = saleFindRecent(id); if (lr) { lr.status = 'deleted'; saleSaveRecent(); }
      closeModal(); toast('ลบแล้ว'); saleLoad(true); renderSaleParts();
    }, function (err) { if ($('sdDelOk')) $('sdDelOk').disabled = false; toast(err.message, 3500); });
  };
}

// ---------- ส่งขึ้นเซิร์ฟเวอร์ ----------
function saleFlush(manual) {
  if (SALE.syncing) return;
  var pending = S.saleRecent.filter(function (r) { return r.status === 'pending'; });
  if (!pending.length) return;
  if (!apiUrl()) { if (manual) toast('ยังไม่ได้ตั้งค่า API URL (กด ⚙)'); return; }
  var batch = pending.slice(-SYNC_BATCH).reverse();
  SALE.syncing = true; renderSaleSync();
  api('saveSaleScans', batch.map(function (r) {
    return { scan_id: r.scan_id, truck: r.truck, scanned_at: r.scanned_at, qr_raw: r.qr_raw, part_code: r.part_code, lot_no: r.lot_no, qty: r.qty, unit: r.unit,
      pkg_ref: r.pkg_ref, scanned_by: r.scanned_by, device: r.device, note: r.note || '', allow_dup: r.allow_dup ? 1 : '' };
  })).then(function (results) {
    S.online = true;
    var bad = 0;
    results.forEach(function (res) {
      var r = saleFindRecent(res.scan_id); if (!r) return;
      if (res.result === 'saved' || res.result === 'exists') { r.status = 'saved'; delete r.error; }
      else if (res.result === 'duplicate') { r.status = 'duplicate'; r.existing = res.existing; bad++; }
      else { r.status = 'error'; r.error = res.error || 'บันทึกไม่ได้'; bad++; }
    });
    if (bad) { beep(false); saleSetMsg('err', '⚠ มี ' + bad + ' รายการที่บันทึกไม่ได้ (QR ขึ้นรถแล้ววันนี้) — ดูในรายการด้านล่าง'); }
    SALE.syncing = false; saleSaveRecent(); renderSaleParts();
    if (S.saleRecent.some(function (r) { return r.status === 'pending'; })) setTimeout(saleFlush, 200);
    else { flushPhotos(); saleLoad(true); }
  }, function (err) {
    SALE.syncing = false;
    if (err.network) S.online = false;
    else if (err.busy) setTimeout(saleFlush, 8000);
    else saleSetMsg('err', 'ส่งข้อมูลนับงานขายไม่สำเร็จ: ' + esc(err.message));
    if (manual) toast(err.message);
    renderSaleParts();
  });
}
// รายการรถคันนี้วันนี้จากระบบ (รวมของเครื่องอื่น) · all = ทุกคันวันนี้ (ใช้ตรวจซ้ำ)
function saleLoad(force) {
  if (!apiUrl() || SALE.loading) return;
  var day = today(), key = day + '|' + SALE.truck;
  if (!force && SALE.srvKey === key && Date.now() - SALE.loadedAt < 30000) return;
  SALE.loading = true;
  var info = $('saleLoadInfo'); if (info) info.textContent = '⏳ กำลังโหลด…';
  api('listSaleScans', { dateFrom: day, dateTo: day, limit: 3000 }).then(function (d) {
    SALE.loading = false; SALE.loadedAt = Date.now(); SALE.srvKey = key;
    SALE.srv = { day: day, all: d.rows || [] };
    renderSaleList();
  }, function (err) { SALE.loading = false; var i = $('saleLoadInfo'); if (i) i.textContent = '⚠ โหลดไม่ได้: ' + err.message; });
}
function saleSrvRow(id) { return ((SALE.srv && SALE.srv.all) || []).filter(function (r) { return r.scan_id === id; })[0]; }

function renderSaleSync() {
  var el = $('sync'); if (!el) return;
  var pending = S.saleRecent.filter(function (r) { return r.status === 'pending'; }).length, pPhotos = S.photoQueue.length;
  var parts = [];
  if (pending) parts.push((SALE.syncing ? '⏳ กำลังส่ง ' : '⏸ รอส่ง ') + pending + ' รายการ');
  if (pPhotos) parts.push('🖼 รูปรออัปโหลด ' + pPhotos + ' รูป');
  el.innerHTML = parts.length ? '<div class="sync-bar"><span>' + parts.join(' · ') + (S.online ? '' : ' (ออฟไลน์)') + '</span><button class="btn small" id="btnSync"' + (SALE.syncing ? ' disabled' : '') + '>ส่งตอนนี้</button></div>' : '';
  if ($('btnSync')) $('btnSync').onclick = function () { saleFlush(true); flushPhotos(true); };
  refreshHeader();
}
function renderSaleMsg() {
  var el = $('msg'); if (!el) return;
  if (!SALE.msg) { el.innerHTML = '<div class="msg idle">พร้อมสแกน — เลือกรถ สแกน QR กล่องที่ขึ้นรถ แล้วกด บันทึกขึ้นรถ</div>'; return; }
  el.innerHTML = '<div class="msg ' + SALE.msg.type + '">' + SALE.msg.text + '</div>';
}

// รายการของรถคันนี้วันนี้: รายการในเครื่อง (รวมที่รอส่ง) + ของเครื่องอื่นจากระบบ
function saleTruckRows() {
  var t = today(), seen = {}, out = [];
  S.saleRecent.forEach(function (r) {
    if (r.truck !== SALE.truck || workDay(r.scanned_at) !== t || r.status === 'deleted') return;
    seen[r.scan_id] = 1; out.push(Object.assign({ mine: true }, r));
  });
  ((SALE.srv && SALE.srv.day === t && SALE.srv.all) || []).forEach(function (r) {
    if (r.truck !== SALE.truck || seen[r.scan_id]) return;
    out.push(Object.assign({}, r, { status: 'saved' }));
  });
  return out.sort(function (a, b) { return String(b.scanned_at) < String(a.scanned_at) ? -1 : 1; });
}
function saleSumHtml(rows) {
  var sum = {}, n = 0;
  rows.forEach(function (r) {
    if (r.status === 'duplicate' || r.status === 'error' || r.status === 'deleted') return;
    n++;
    var k = r.part_code + '|' + (r.unit || ''), s = sum[k] || (sum[k] = { part: r.part_code, unit: r.unit || '', n: 0, qty: 0 });
    s.n++; if (typeof r.qty === 'number') s.qty += r.qty;
  });
  var keys = Object.keys(sum).sort();
  return { n: n, parts: keys.length, html: keys.length ? '<table class="sale-sum"><tr><th>รหัสสินค้า</th><th>กล่อง</th><th>ยอดรวม</th></tr>' + keys.map(function (k) {
    var s = sum[k], b = bomInfo(s.part) || {}, nm = b.name || partNameSpec(s.part)[0] || '';
    return '<tr><td><b>' + esc(s.part) + '</b>' + (nm ? '<div class="small muted">' + esc(nm) + '</div>' : '') + '</td><td class="num">' + s.n + '</td><td class="num">' + esc(fmtQty(Math.round(s.qty * 1000) / 1000, s.unit)) + '</td></tr>';
  }).join('') + '</table>' : '<div class="empty-list muted">ยังไม่มีของขึ้นรถคันนี้วันนี้</div>' };
}
function renderSaleList() {
  var el = $('recent'); if (!el) return;
  var info = $('saleLoadInfo');
  if (info && !SALE.loading) info.textContent = SALE.loadedAt ? 'อัปเดต ' + hhmm(new Date(SALE.loadedAt).toISOString()) : '';
  if (!SALE.truck) { el.innerHTML = '<div class="empty-list muted">เลือกรถก่อน</div>'; if ($('saleSum')) $('saleSum').innerHTML = ''; if ($('count')) $('count').textContent = ''; return; }
  var rows = saleTruckRows(), sm = saleSumHtml(rows);
  if ($('saleSumTitle')) $('saleSumTitle').textContent = 'ยอดรถ ' + SALE.truck + ' (วันนี้)';
  if ($('count')) $('count').textContent = sm.n + ' กล่อง · ' + sm.parts + ' รหัส';
  if ($('saleSum')) $('saleSum').innerHTML = sm.html;
  if (!rows.length) { el.innerHTML = '<div class="empty-list muted">ยังไม่มีรายการ</div>'; return; }
  el.innerHTML = rows.slice(0, 200).map(function (r) {
    var can = r.status === 'pending' || r.status === 'saved' || r.status === 'duplicate' || r.status === 'error', editable = r.status === 'pending' || r.status === 'saved';
    var extra = r.status === 'duplicate' && r.existing ? '<div class="dup">QR นี้ขึ้นรถ <b>' + esc(r.existing.truck) + '</b> แล้วโดย ' + esc(r.existing.scanned_by) + ' (' + esc(r.existing.scanned_at) + ')' +
        ' <button class="btn small" data-sdup="' + esc(r.scan_id) + '">➕ คนละกล่อง ส่งใหม่</button></div>'
      : r.status === 'error' && r.error ? '<div class="dup">' + esc(r.error) + '</div>' : '';
    if (r.qty_original !== '' && r.qty_original != null && r.qty_original !== r.qty) extra += '<div class="small muted">✏️ แก้จาก ' + esc(fmtQty(r.qty_original, r.unit)) + (r.edited_by ? ' โดย ' + esc(r.edited_by) : '') + (r.edit_note ? ' · ' + esc(r.edit_note) : '') + '</div>';
    return '<div class="row st-' + r.status + '"><div class="row-main">' +
      '<div class="row-top"><span class="part"><b>' + esc(r.part_code || r.qr_raw) + '</b></span><span class="tag ' + r.status + '">' + (STATUS_TEXT[r.status] || r.status) + '</span></div>' +
      saleLines(Object.assign({}, r, { location: '' }), editable ? '<button class="qty-btn" data-sqty="' + esc(r.scan_id) + '">' + (r.qty !== '' ? esc(fmtQty(r.qty, r.unit)) : 'ใส่จำนวน') + ' ✏️</button>' : undefined, '🚚 ' + esc(r.truck)) +
      '<div class="row-sub muted small"><span>🕘 ' + hhmm(r.scanned_at) + '</span>' + (r.scanned_by ? '<span>👤 ' + esc(r.scanned_by) + '</span>' : '') + (r.mine ? '' : '<span>📱 เครื่องอื่น</span>') + photoChip(r.scan_id, r) + '</div>' + extra +
      '</div><div class="row-actions">' +
      (editable ? '<button class="btn small" data-cam="' + esc(r.scan_id) + '" aria-label="ถ่ายรูป">📷</button>' : '') +
      (can ? '<button class="btn small danger" data-sdel="' + esc(r.scan_id) + '">' + (r.status === 'saved' ? 'ลบ' : 'ลบออก') + '</button>' : '') +
      '</div></div>';
  }).join('');
  Array.prototype.forEach.call(el.querySelectorAll('[data-sdel]'), function (b) { b.onclick = function () { saleDelete(b.getAttribute('data-sdel')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-sqty]'), function (b) { b.onclick = function () { saleEditQty(b.getAttribute('data-sqty')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-sdup]'), function (b) {
    b.onclick = function () { var r = saleFindRecent(b.getAttribute('data-sdup')); if (!r) return; r.allow_dup = 1; r.status = 'pending'; delete r.existing; saleSaveRecent(); renderSaleParts(); saleFlush(); };
  });
  bindPhotoButtons(el, function (id) { return saleFindRecent(id) || saleSrvRow(id) || null; });
}

// ---------- ยอดทุกคัน / Excel ----------
function saleOpenAll() {
  var day = today();
  openModal('<h3>📋 ยอดขึ้นรถทุกคัน</h3><label>วันทำงาน</label><input id="saDay" class="field" type="date" value="' + day + '"><div id="saOut" class="muted">กำลังโหลด…</div>' +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  function load() {
    var d0 = $('saDay').value || day, out = $('saOut'); out.innerHTML = '<div class="muted">กำลังโหลด…</div>';
    api('listSaleScans', { dateFrom: d0, dateTo: d0, limit: 5000 }).then(function (d) {
      if (!$('saOut')) return;
      var by = {};
      (d.rows || []).forEach(function (r) { if (!isTestUser(r.scanned_by)) (by[r.truck] = by[r.truck] || []).push(r); });
      var trucks = Object.keys(by).sort();
      $('saOut').innerHTML = trucks.length ? trucks.map(function (t) {
        var sm = saleSumHtml(by[t]);
        return '<details class="sale-all"><summary>🚚 <b>' + esc(t) + '</b> · ' + sm.n + ' กล่อง · ' + sm.parts + ' รหัส</summary>' + sm.html + '</details>';
      }).join('') : '<div class="empty-list muted">ไม่มีของขึ้นรถวันนี้</div>';
    }, function (err) { if ($('saOut')) $('saOut').innerHTML = '<div class="msg err">' + esc(err.message) + '</div>'; });
  }
  $('saDay').onchange = load;
  load();
}
function saleExportAsk() {
  var day = today();
  openModal('<h3>⬇ Excel นับงานขาย</h3><label>ตั้งแต่วันทำงาน</label><input id="sxFrom" class="field" type="date" value="' + day + '">' +
    '<label>ถึงวันทำงาน</label><input id="sxTo" class="field" type="date" value="' + day + '">' +
    '<label>รถ</label><select id="sxTruck" class="field"><option value="">ทุกคัน</option>' + saleTruckList().map(function (n) { return '<option' + (n === SALE.truck ? '' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' +
    '<label class="kdr-chk"><input type="checkbox" id="sxDel"> รวมรายการที่ลบแล้ว</label>' +
    '<div class="actions"><button class="btn primary" id="sxOk">ดาวน์โหลด</button><button class="btn" id="mCancel">ยกเลิก</button></div>');
  $('mCancel').onclick = closeModal;
  $('sxOk').onclick = function () {
    var f = { dateFrom: $('sxFrom').value, dateTo: $('sxTo').value, truck: $('sxTruck').value, includeDeleted: $('sxDel').checked, limit: 20000, export: true };
    var btn = this; btn.disabled = true; btn.textContent = 'กำลังเตรียมไฟล์…';
    Promise.all([loadScriptOnce(XLSX_URL), api('listSaleScans', f)]).then(function (res) {
      var rows = (res[1].rows || []).filter(function (r) { return !isTestUser(r.scanned_by); }).reverse();
      if (!rows.length) { btn.disabled = false; btn.textContent = 'ดาวน์โหลด'; toast('ไม่มีข้อมูลตามที่เลือก', 3000); return; }
      var list = rows.map(function (r) {
        var b = bomInfo(r.part_code) || {};
        return { 'วันทำงาน': r.work_date, 'รถ': r.truck, 'วันเวลาสแกน': r.scanned_at, 'รหัสสินค้า': r.part_code, 'Child Item Name': b.name || partNameSpec(r.part_code)[0] || '', 'Specification': b.spec || '',
          'Lot': r.lot_no, 'จำนวน': r.qty, 'หน่วย': r.unit, 'Package': r.pkg_ref, 'ผู้สแกน': r.scanned_by, 'เครื่อง': r.device, 'สถานะ': r.status === 'deleted' ? 'ลบแล้ว' : 'ใช้งาน',
          'จำนวนรูป': (r.photos || []).length, 'หมายเหตุ': r.note, 'ยอดเดิม': r.qty_original, 'แก้ไขโดย': r.edited_by, 'แก้ไขเมื่อ': r.edited_at, 'เหตุผลแก้ไข': r.edit_note,
          'ลบโดย': r.deleted_by, 'ลบเมื่อ': r.deleted_at, 'เหตุผลลบ': r.delete_reason, 'QR': r.qr_raw, 'scan_id': r.scan_id };
      });
      var sum = {};
      rows.forEach(function (r) {
        if (r.status === 'deleted') return;
        var k = r.work_date + '|' + r.truck + '|' + r.part_code + '|' + r.unit, s = sum[k] || (sum[k] = { d: r.work_date, t: r.truck, p: r.part_code, u: r.unit, n: 0, q: 0 });
        s.n++; if (typeof r.qty === 'number') s.q += r.qty;
      });
      var srows = Object.keys(sum).sort().map(function (k) {
        var s = sum[k], b = bomInfo(s.p) || {};
        return { 'วันทำงาน': s.d, 'รถ': s.t, 'รหัสสินค้า': s.p, 'Child Item Name': b.name || partNameSpec(s.p)[0] || '', 'Specification': b.spec || '', 'จำนวนกล่อง': s.n, 'ยอดรวม': Math.round(s.q * 1000) / 1000, 'หน่วย': s.u };
      });
      var wb = XLSX.utils.book_new(), ws = XLSX.utils.json_to_sheet(list);
      ws['!cols'] = [11, 14, 19, 16, 32, 16, 13, 9, 7, 10, 14, 10, 9, 8, 24, 9, 14, 19, 20, 12, 19, 16, 40, 38].map(function (w) { return { wch: w }; });
      ws['!autofilter'] = { ref: ws['!ref'] };
      XLSX.utils.book_append_sheet(wb, ws, 'รายการขึ้นรถ');
      var ws2 = XLSX.utils.json_to_sheet(srows.length ? srows : [{ 'วันทำงาน': '(ไม่มีรายการที่ใช้งาน)' }]);
      ws2['!cols'] = [11, 14, 16, 32, 16, 11, 10, 7].map(function (w) { return { wch: w }; });
      if (srows.length) ws2['!autofilter'] = { ref: ws2['!ref'] };
      XLSX.utils.book_append_sheet(wb, ws2, 'สรุปตามรถ');
      var now = new Date();
      XLSX.writeFile(wb, 'Sale_' + f.dateFrom.replace(/-/g, '') + (f.dateTo && f.dateTo !== f.dateFrom ? '-' + f.dateTo.replace(/-/g, '') : '') + (f.truck ? '_' + f.truck.replace(/[\\\/:*?"<>|\s]/g, '') : '') +
        '_' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '-' + pad(now.getHours()) + pad(now.getMinutes()) + '.xlsx');
      closeModal(); toast('ดาวน์โหลด ' + rows.length + ' รายการ', 3000);
    }, function (err) { btn.disabled = false; btn.textContent = 'ดาวน์โหลด'; toast(err.message === 'load failed' ? 'โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต)' : err.message, 3500); });
  };
}
