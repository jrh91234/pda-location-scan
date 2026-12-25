// 📝 หมายเหตุของคนนับสต๊อก → มุมสีที่ช่องในผัง / กอง-พาเลท + รายการให้ผู้ตรวจไล่ตรวจ + ปุ่ม "✔ ตรวจแล้ว"
// ข้อความมาจาก CountScans.note (it.nt) · ผลตรวจอยู่ที่ชีต CountNoteChecks → KD.count.nchk { scan_id: [หมายเหตุตอนตรวจ, ผล, รายละเอียด, คน, เวลา] }
// สีตามเรื่อง เรียงจากสำคัญสุด: ช่องที่มีหลายเรื่องใช้สีของเรื่องแรกที่ยังไม่ตรวจ
var NOTE_KINDS = [['ng', 'NG'], ['qr', 'ไม่มี QR code'], ['lot', 'ไม่มี Lot'], ['pilot', 'Pilot run'], ['other', 'อื่นๆ']];
// ข้อความที่ระบบเติมเองตอนบันทึก (ป้ายซ้ำ / Lot+Pkg ซ้ำ / แทนป้ายเดิม / ย้ายจาก) ไม่ใช่เรื่องที่คนนับเขียนถึงผู้ตรวจ
var NOTE_AUTO_RE = /^(คนละกล่อง|ยืนยัน Lot\+Pkg|แทนป้ายเดิม|ย้ายจาก |ดึงจากนับรอบก่อน )/;
var NOTE_RESULTS = ['ตรงตามหมายเหตุ', 'แก้ไขแล้ว', 'ไม่พบปัญหา', 'Material code ตรง'];

function noteHuman(nt) {
  return String(nt || '').split(' · ').map(function (x) { return x.trim(); }).filter(function (x) { return x && !NOTE_AUTO_RE.test(x); });
}
function noteKind(x) {
  return /^NG\b/i.test(x) ? 'ng' : /^ไม่มี QR/i.test(x) ? 'qr' : /^ไม่มี Lot/i.test(x) ? 'lot' : /^Pilot/i.test(x) ? 'pilot' : 'other';
}
function noteKindName(k) { return NOTE_KINDS.filter(function (x) { return x[0] === k; })[0][1]; }
// { ช่อง: { open, n, kind, list: [{ it, texts, kinds, chk }] } }
function noteIndex() {
  var out = {}, chks = (KD.count && KD.count.nchk) || {}, order = NOTE_KINDS.map(function (x) { return x[0]; }), adopt = (KD.count && KD.count.adopt) || {};
  var raw = stockAllRawItems(), maxP = {}, used = {};
  raw.forEach(function (it) { if (!isTestUser(it.by) && (it.pass || 1) > (maxP[it.loc] || 0)) maxP[it.loc] = it.pass || 1; });
  // ครั้งที่ใช้ยอดของช่อง: แอดมินยึดครั้งไหนใช้ครั้งนั้น · ช่องจบแล้ว (ตรงกัน) ใช้ครั้งล่าสุด · ยังไม่จบ = 0 (ตรวจทุกครั้ง)
  function usedPass(loc) {
    if (used[loc] !== undefined) return used[loc];
    var ad = adopt[loc] && Number(adopt[loc][0]), u = 0;
    if (ad) u = ad; else { try { if (kdLocDone(loc)) u = maxP[loc] || 0; } catch (e) { u = 0; } }
    return (used[loc] = u);
  }
  raw.forEach(function (it) {
    if (!it.nt || isTestUser(it.by)) return;
    // ยอดของช่องตัดสินแล้ว (ยึดยอด / นับซ้ำตรงกัน) → ตรวจเฉพาะหมายเหตุของครั้งที่ใช้ยอด (ครั้งอื่นไม่ใช้แล้ว ไม่ต้องตรวจ)
    var up = usedPass(it.loc); if (up && (it.pass || 1) !== up) return;
    var texts = noteHuman(it.nt); if (!texts.length) return;
    var kinds = order.filter(function (k) { return texts.some(function (t) { return noteKind(t) === k; }); });
    var c = chks[it.id]; if (c && c[0] !== it.nt) c = null; // แก้หมายเหตุหลังตรวจ → ต้องตรวจใหม่
    var o = out[it.loc] || (out[it.loc] = { open: 0, n: 0, kind: '', list: [] });
    o.list.push({ it: it, texts: texts, kinds: kinds, chk: c || null });
    o.n++; if (!c) o.open++;
  });
  Object.keys(out).forEach(function (l) {
    out[l].kind = !out[l].open ? 'done' : order.filter(function (k) { return out[l].list.some(function (x) { return !x.chk && x.kinds.indexOf(k) >= 0; }); })[0];
  });
  return out;
}
function noteCap(o) { return o ? '<i class="ncap ncap-' + o.kind + '"></i>' : ''; }
// โหมด blind: ข้อความที่พิมพ์เองอาจมียอดของคนก่อน → คนนับซ้ำเห็นแค่เรื่อง จนกว่าช่องนั้นจะจบ
function noteHidden(x) { return x.kinds.indexOf('other') >= 0 && stkBlindLoc(x.it.loc) && !stkMine(x.it); }
function noteText(x) {
  return !noteHidden(x) ? x.texts.join(' · ') : x.texts.map(function (t) { return noteKind(t) === 'other' ? 'อื่นๆ 🔒' : t; }).join(' · ');
}
function noteTitle(o) { return !o ? '' : ' · 📝 ' + (o.open ? '' : '(ตรวจแล้ว) ') + o.list.slice(0, 3).map(noteText).join(' | '); }
function noteRowHtml(x) {
  var it = x.it, c = x.chk, own = stkMine(it) && !adminOn(), hid = noteHidden(x);
  return '<div class="note-row' + (c ? ' done' : '') + '"><div>' + x.kinds.map(function (k) { return '<i class="ndot ncap-' + (c ? 'done' : k) + '"></i>'; }).join('') + ' <b>' + esc(noteText(x)) + '</b></div>' +
    '<div class="small muted">' + esc(it.part) + (it.lot ? ' · Lot ' + esc(it.lot) : '') + ' · 👤 ' + esc(it.by || '-') + ' · ' + esc(String(it.at || '').slice(5, 16)) + ' · ครั้งที่ ' + (it.pass || 1) + '</div>' +
    (c ? '<div class="small note-ok">✔ ' + esc(c[1]) + (c[2] ? ' — ' + esc(c[2]) : '') + ' · 👤 ' + esc(c[3]) + ' · ' + esc(String(c[4]).slice(5, 16)) + (KD.viewRound ? '' : ' <button type="button" class="linkbtn" data-nundo="' + esc(it.id) + '">ยกเลิก</button>') + '</div>'
      : KD.viewRound || it.pending ? ''
      : own ? '<div class="small muted">รอคนอื่นตรวจ</div>'
      : hid ? '<div class="small muted">🔒 ดูข้อความได้เมื่อช่องนี้นับจบ หรือเข้าโหมดแอดมิน</div>'
      : '<button type="button" class="btn small" data-nchk="' + esc(it.id) + '">✔ ตรวจแล้ว</button>' +
        (x.texts.indexOf('ไม่มี Lot') >= 0 && !String(it.lot || '').trim() ? ' <button type="button" class="btn small" data-lfid="' + esc(it.id) + '">📷 เติม Lot</button>' : '')) +
    (adminOn() && !KD.viewRound && !it.pending ? ' <button type="button" class="linkbtn" data-nedit="' + esc(it.id) + '">✏️ แก้หมายเหตุ (แอดมิน)</button>' : '') + '</div>';
}
// ✏️ แอดมินแก้หมายเหตุของรายการนับ (ของใครก็ได้) · ผลตรวจเดิมจะกลายเป็น "รอตรวจใหม่" เพราะข้อความเปลี่ยน
function noteAdminEdit(id) {
  if (!S.user) { openUserModal(); return; }
  if (!adminOn()) { toast('ต้องเข้าโหมดแอดมินก่อน', 3000); return; }
  var it = stockAllRawItems().filter(function (x) { return x.id === id; })[0];
  if (!it) { toast('ไม่พบรายการนี้ (อาจถูกลบแล้ว)', 3000); return; }
  var np = noteParts(it.nt), sp = remarkSplit(np.remark), sel = sp.sel;
  openModal('<h3>✏️ แก้หมายเหตุ (แอดมิน)</h3><div class="muted small">' + esc(it.part) + (it.lot ? ' · Lot ' + esc(it.lot) : '') + ' @ ' + esc(virtName(it.loc)) + ' · 👤 ' + esc(it.by || '-') + ' · ครั้งที่ ' + (it.pass || 1) + '</div>' +
    '<label class="small">หมายเหตุ (เลือกได้หลายข้อ · ไม่เลือก = ไม่มีหมายเหตุ)</label>' + remarkChipsHtml(sel, sp.other, 'nae') +
    '<label class="small">ข้อความอื่นที่ติดมากับรายการ (แก้/ลบได้)</label><input id="naeRest" class="field" maxlength="200" autocomplete="off" value="' + esc(np.rest) + '">' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="mOk">บันทึก</button></div>');
  remarkChipsBind('nae', sel);
  $('mCancel').onclick = closeModal;
  $('mOk').onclick = function () {
    var rm = remarkJoin(sel, $('naeTxt').value);
    if (rm === null) { beep(false); toast('เลือก "อื่นๆ" แล้ว กรุณาพิมพ์หมายเหตุ', 3000); $('naeTxt').focus(); return; }
    var note = [rm, $('naeRest').value.trim()].filter(function (x) { return x && String(x).trim(); }).join(' · ');
    if (note === String(it.nt || '')) { closeModal(); return; }
    var b = this; b.disabled = true;
    api('updateCountNote', id, note, S.user, ADMIN_PIN).then(function () {
      (KD.countItemsRaw || []).concat(KD.countItems || []).forEach(function (r) { if (String(r[8]) === id) r[13] = note; });
      S.countRecent.forEach(function (r) { if (r.scan_id === id) r.note = note; }); saveCountRecent();
      kdCompute.key = null; closeModal(); toast('แก้หมายเหตุแล้ว', 1800);
      try { loadCountScans(true); kdRefreshViews(); } catch (e) { /* ไม่อยู่หน้านับ */ }
    }, function (err) { b.disabled = false; beep(false); toast(err.message, 4000); });
  };
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-nedit]');
  if (b) { e.preventDefault(); e.stopPropagation(); noteAdminEdit(b.getAttribute('data-nedit')); }
}, true); // capture: บางการ์ดหยุด event ก่อนถึง document
function noteSorted(list) { return list.slice().sort(function (a, b) { return (a.chk ? 1 : 0) - (b.chk ? 1 : 0) || (a.it.at < b.it.at ? 1 : -1); }); }
function noteFind(id) {
  var idx = noteIndex(), hit = null;
  Object.keys(idx).some(function (l) { hit = idx[l].list.filter(function (x) { return x.it.id === id; })[0] || null; return hit; });
  return hit;
}
function noteBind(root, back) {
  Array.prototype.forEach.call(root.querySelectorAll('[data-nchk]'), function (b) { b.onclick = function () { noteCheckModal(b.getAttribute('data-nchk'), back); }; });
  Array.prototype.forEach.call(root.querySelectorAll('[data-lfid]'), function (b) { b.onclick = function () { lotFillStart(b.getAttribute('data-lfid')); }; });
  Array.prototype.forEach.call(root.querySelectorAll('[data-nundo]'), function (b) {
    b.onclick = function () { if (!S.user) { openUserModal(); return; } b.disabled = true; noteSend(b.getAttribute('data-nundo'), '', '', back, function () { b.disabled = false; }); };
  });
}
function noteSend(id, result, detail, back, fail) {
  api('saveNoteCheck', id, result, detail, S.user, adminOn() ? ADMIN_PIN : '').then(function (d) {
    setKdCount(d); beep(true); toast(result ? '✔ บันทึกผลตรวจแล้ว' : 'ยกเลิกผลตรวจแล้ว', 1800);
    kdRefreshViews(); (back || closeModal)();
  }, function (err) { beep(false); toast(err.message, 4000); if (/ไม่พบรายการ|ถูกลบ|คนละรอบ/.test(err.message || '')) { kdCompute.key = null; loadCountScans(true); } if (fail) fail(); }); // ข้อมูลในเครื่องเก่า → ดึงใหม่
}
function noteCheckModal(id, back) {
  if (!S.user) { openUserModal(); return; }
  var x = noteFind(id); if (!x) { toast('ไม่พบรายการนับนี้', 2500); return; }
  openModal('<h3>✔ ตรวจหมายเหตุ <span class="loc-pill">' + esc(virtName(x.it.loc)) + '</span></h3>' +
    '<div class="msg">📝 <b>' + esc(noteText(x)) + '</b><br><span class="small">' + esc(x.it.part) + (x.it.lot ? ' · Lot ' + esc(x.it.lot) : '') + ' · 👤 ' + esc(x.it.by || '-') + '</span></div>' +
    '<div class="note-res">' + NOTE_RESULTS.map(function (r, i) { return '<label><input type="radio" name="nres" value="' + esc(r) + '"' + (i ? '' : ' checked') + '> ' + esc(r) + '</label>'; }).join('') + '</div>' +
    '<input id="nDet" class="field" maxlength="200" autocomplete="off" placeholder="รายละเอียด (ถ้ามี)">' +
    '<div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="nOk">บันทึก</button></div>');
  $('mCancel').onclick = back || closeModal;
  $('nOk').onclick = function () {
    var b = this; b.disabled = true;
    noteSend(id, document.querySelector('input[name=nres]:checked').value, $('nDet').value.trim(), back, function () { b.disabled = false; });
  };
}
// แถบบนสุดเมื่อเปิดช่อง / กอง
function noteLocHtml(loc) {
  var o = loc && noteIndex()[loc]; if (!o) return '';
  return '<div class="note-loc ' + (o.open ? 'nk-' + o.kind : 'nk-done') + '"><div class="small"><b>📝 หมายเหตุจากคนนับ</b> · รอตรวจ ' + o.open + ' / ' + o.n + '</div>' + noteSorted(o.list).map(noteRowHtml).join('') + '</div>';
}
function noteLocBar(el, loc) {
  var bar = $('noteLocBar'), html = noteLocHtml(loc);
  if (!html) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'noteLocBar'; el.parentNode.insertBefore(bar, el); }
  if (bar._html === html) return;
  bar._html = html; bar.innerHTML = html; noteBind(bar);
}
// ปุ่ม "📝 หมายเหตุ" เหนือผัง → ใบเดินตรวจ
function renderNoteBar() {
  var el = $('noteBar'); if (!el) return;
  var idx = noteIndex(), n = 0, open = 0;
  Object.keys(idx).forEach(function (l) { n += idx[l].n; open += idx[l].open; });
  el.innerHTML = !n ? '' : '<button type="button" class="btn note-btn' + (open ? ' has' : '') + '" id="noteOpen">📝 หมายเหตุจากคนนับ · รอตรวจ <b>' + open + '</b> / ' + n + '</button>' +
    '<div class="note-lg small">' + NOTE_KINDS.map(function (k) { return '<span><i class="ndot ncap-' + k[0] + '"></i>' + esc(k[1]) + '</span>'; }).join('') + '<span><i class="ndot ncap-done"></i>ตรวจแล้ว</span></div>';
  if ($('noteOpen')) $('noteOpen').onclick = function () { noteList.f = 'open'; noteList(); };
}
function noteList() {
  var idx = noteIndex(), f = noteList.f || 'open', cnt = { open: 0, done: 0 }, all = [];
  Object.keys(idx).forEach(function (l) { idx[l].list.forEach(function (x) { all.push(x); if (x.chk) cnt.done++; else { cnt.open++; x.kinds.forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; }); } }); });
  if (f !== 'open' && !cnt[f]) f = 'open';
  var show = {}; all.forEach(function (x) { if (f === 'done' ? x.chk : !x.chk && (f === 'open' || x.kinds.indexOf(f) >= 0)) (show[x.it.loc] = show[x.it.loc] || []).push(x); });
  var locs = Object.keys(show).sort(function (a, b) { return (isVirtLoc(a) ? 1 : 0) - (isVirtLoc(b) ? 1 : 0) || (a < b ? -1 : 1); });
  var chips = [['open', 'รอตรวจ']].concat(NOTE_KINDS, [['done', 'ตรวจแล้ว']]).filter(function (c) { return c[0] === 'open' || cnt[c[0]]; });
  var keep = $('noteListBox') ? $('modal').querySelector('.sheet').scrollTop : 0;
  openModal('<h3>📝 หมายเหตุจากคนนับ</h3><div class="kd-chips" id="noteListBox">' + chips.map(function (c) { return '<button type="button" class="find-zone' + (f === c[0] ? ' on' : '') + '" data-nf="' + c[0] + '">' + esc(c[1]) + ' (' + (cnt[c[0]] || 0) + ')</button>'; }).join('') + '</div>' +
    (locs.length ? locs.map(function (l) {
      return '<div class="note-grp"><button type="button" class="note-go" data-ngo="' + esc(l) + '"><span class="loc-pill">' + esc(virtName(l)) + '</span>' + tagDeptTag(l) + '<span class="small"> ไปที่ผัง ›</span></button>' + noteSorted(show[l]).map(noteRowHtml).join('') + '</div>';
    }).join('') : '<div class="muted small center pad">' + (f === 'open' ? '✔ ตรวจครบแล้ว' : 'ไม่มีรายการ') + '</div>') +
    '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
  $('mCancel').onclick = closeModal;
  $('modal').querySelector('.sheet').scrollTop = keep;
  noteBind($('modal'), noteList);
  Array.prototype.forEach.call($('modal').querySelectorAll('[data-nf]'), function (b) { b.onclick = function () { noteList.f = b.getAttribute('data-nf'); noteList(); }; });
  Array.prototype.forEach.call($('modal').querySelectorAll('[data-ngo]'), function (b) { b.onclick = function () { closeModal(); noteGoto(b.getAttribute('data-ngo')); }; });
}
function noteGoto(loc) {
  if (!isVirtLoc(loc)) { mapGotoCell(loc); return; }
  if (S.view !== 'stock') { S.view = 'stock'; render(); }
  if (isTagLoc(loc)) { store('pda_stk_tag', '1'); KD.tagDeptF = ''; renderStockTags(); }
  setTimeout(function () {
    var t = document.querySelector('[data-tagno="' + loc + '"]');
    if (!t) { if (!KD.viewRound) startCountCell(loc); return; } // งาน Public ไม่มีช่องในผัง → เปิดงานนั้น
    t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.remove('note-flash'); void t.offsetWidth; t.classList.add('note-flash');
  }, 150);
}
