// ======================= 🔄 Cycle count (นับหมุนเวียนรายวัน + KPI) =======================
// งานของฉัน: รายการที่เซิร์ฟเวอร์แจกให้วันนี้ → ใส่ยอดที่นับได้ (ไม่แสดงยอด Kingdee) → ไม่ตรงนับซ้ำ 1 ครั้ง → ยังไม่ตรงเลือกสาเหตุ
// KPI: พนักงานเห็นของตัวเอง · หัวหน้า/แอดมินเห็นทุกคน · มอบหมายคลัง (โหมดแอดมิน): เปิดคลัง + ผู้รับผิดชอบ + รอบนับ + เกณฑ์คะแนน
// การแจกงาน / เทียบยอด / คิดคะแนน อยู่ที่เซิร์ฟเวอร์ทั้งหมด (appscript/code.gs หัวข้อ Cycle count)
(function () {
  var CAUSES = ['จ่ายของแล้ว ยังไม่ตัดใน Kingdee', 'รับของแล้ว ยังไม่ลงใน Kingdee', 'ของอยู่ผิดช่อง', 'จำนวนบนป้ายไม่ตรงกับของจริง', 'รหัสหรือ Lot ผิด', 'ของเสีย / ของหาย', 'ยังหาสาเหตุไม่พบ', 'อื่น ๆ'];
  var C = { tab: store('pda_cyc_tab') || 'mine', d: storeJson('pda_cyc_d'), at: 0, busy: false, err: '', q: '', draft: storeJson('pda_cyc_draft') || {}, seen: storeJson('pda_cyc_seen') || {}, bin: '', send: {}, msg: {},
    month: '', kpi: null, kErr: '', set: null, ed: {}, gen: null, sErr: '' };
  window.CYC = C;
  function pin() { return adminOn() ? ADMIN_PIN : ''; }
  // ล็อกอินด้วย PIN แล้ว และเป็นชื่อเดียวกับที่ใช้อยู่ในเครื่อง
  function logged() { var t = (store('pda_user_tok') || '').split('|'); return !!S.user && t.length === 3 && Number(t[1]) > Date.now() && t[0] === String(S.user).trim().toUpperCase(); }
  function lead() { return !!pin() || (logged() && window.userRole() !== 'staff'); }
  function mine() { return C.d && C.d.user === S.user ? C.d : null; }
  function day(s) { return String(fmtWhen(s + ' 00:00')).replace(/ · .*$/, ''); }
  function locTxt(l) { return l || 'ไม่ระบุช่อง'; }
  function todo(d) { return d.tasks.filter(function (t) { return t.st === 'open' || t.st === 'recount'; }); }
  window.cycLeft = function () { var d = mine(); return d ? todo(d).length + d.tasks.filter(function (t) { return t.st === 'diff'; }).length : 0; };

  // ---- โหลด ----
  function load(force) {
    if (!apiUrl() || !S.user || C.busy || (!force && Date.now() - C.at < 120000)) return;
    var u = S.user; C.busy = true; C.at = Date.now();
    api('getCycleTasks', u).then(function (d) {
      C.busy = false; C.err = ''; d.user = u; C.d = d; storeJson('pda_cyc_d', d);
      var ids = {}; d.tasks.forEach(function (t) { ids[t.id] = 1; });
      Object.keys(C.draft).forEach(function (k) { if (!ids[k.split('#')[0]]) delete C.draft[k]; }); storeJson('pda_cyc_draft', C.draft);
      Object.keys(C.seen).forEach(function (k) { if (!C.draft[k]) delete C.seen[k]; }); storeJson('pda_cyc_seen', C.seen);
      paintMine();
    }, function (e) { C.busy = false; C.err = e.message; paintMine(); });
  }
  setInterval(function () { if (document.visibilityState !== 'hidden' && S.view === 'cycle' && C.tab === 'mine' && !Object.keys(C.send).length) load(false); }, 15000);
  setTimeout(function () { load(false); }, 6000); // ตัวเลขงานค้างบนเมนู

  function tabs() {
    var t = [['mine', 'งานของฉัน'], ['kpi', 'KPI'], ['set', 'มอบหมายคลัง']];
    if (C.tab === 'set' && !adminOn()) C.tab = 'mine';
    return '<div class="seg cy-tabs">' + t.map(function (x) { return '<button type="button" data-cyt="' + x[0] + '" class="' + (C.tab === x[0] ? 'active' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  window.renderCycle = function () {
    $('main').innerHTML = tabs() + '<div id="cyBody"></div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-cyt]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-cyt'); if (k === 'set') { goSet(); return; } C.tab = k; store('pda_cyc_tab', C.tab); renderCycle(); }; });
    if (C.tab === 'kpi') { paintKpi(); loadKpi(); } else if (C.tab === 'set') { paintSet(); if (!C.set) loadSet(); } else {
      $('cyBody').innerHTML = '<div id="cyHead"></div><div id="cyList"></div>'; paintMine(); load(true);
    }
  };

  // ===================== งานของฉัน =====================
  function need(txt) { return '<section class="card cy-empty"><p>' + txt + '</p><button class="btn primary" id="cyLogin">เข้าสู่ระบบด้วย PIN</button>' + (adminOn() ? '' : '<p class="cy-adm"><button type="button" class="mp-link" id="cyAdm">แอดมิน: เปิดคลังและเลือกผู้รับผิดชอบ</button></p>') + '</section>'; }
  function bindLogin() { if ($('cyLogin')) $('cyLogin').onclick = function () { openUserModal(true); }; if ($('cyAdm')) $('cyAdm').onclick = goSet; }
  function goSet() { var f = function () { C.tab = 'set'; store('pda_cyc_tab', 'set'); renderCycle(); }; if (adminOn()) f(); else adminAsk(f); } // มอบหมายคลังต้องใช้รหัสแอดมิน
  function paintMine() {
    if (S.view !== 'cycle' || C.tab !== 'mine' || !$('cyHead')) return;
    var d = mine(), h = '';
    if (!logged()) { $('cyHead').innerHTML = need('ผลนับเป็น KPI รายคน จึงต้องยืนยันตัวด้วย PIN ก่อนเริ่มนับ'); $('cyList').innerHTML = ''; bindLogin(); return; }
    if (!d) { $('cyHead').innerHTML = '<section class="card cy-empty"><p>' + (C.err ? '<span class="err-text">' + esc(C.err) + '</span>' : 'กำลังโหลดงาน…') + '</p></section>'; $('cyList').innerHTML = ''; return; }
    var L = todo(d), late = L.filter(function (t) { return t.due < d.today; }).length, fin = d.tasks.filter(function (t) { return t.st !== 'open' && t.st !== 'recount' && cyDay(t.at) === d.today; }), diff = d.tasks.filter(function (t) { return t.st === 'diff'; });
    var all = L.length + fin.length;
    if (!d.tasks.length) {
      h = '<section class="card cy-empty"><p>' + (!d.on ? 'ยังไม่ได้เปิด Cycle count ให้คลังไหน<br><span class="small muted">แอดมินเลือกได้ว่าใครดูคลังอะไร</span><br><button type="button" class="btn primary" id="cyAdm">มอบหมายคลัง</button>'
        : !d.work ? 'วันนี้เป็นวันหยุด ไม่มีงานนับ' : 'วันนี้ไม่มีงานนับของคุณ<br>' + ((d.duty || []).length ? d.duty.map(function (x) { return '<b>' + esc(kdPubWhShort(x.wh)) + '</b> วันนี้นับโดย <b>' + esc(x.who) + '</b>'; }).join('<br>') + '<br>' : '') + '<span class="small muted">แต่ละคลังนับวันละ 1 คน สลับกันตามคิว · งานแจกหลัง 08:00 ของวันทำงาน</span>') + '</p></section>';
    } else {
      h = '<section class="card cy-sum"><div><b>' + fin.length + '</b> จาก ' + all + ' รายการ' + (late ? ' <span class="cy-late">เลยกำหนด ' + late + '</span>' : '') + (diff.length ? ' <span class="cy-late">รอระบุสาเหตุ ' + diff.length + '</span>' : '') + '</div>' +
        '<div class="mp-pb"><i style="width:' + (all ? Math.round(fin.length / all * 100) : 0) + '%"></i></div>' +
        (L.length ? '<div class="cy-find"><input id="cyQ" class="field" type="search" autocomplete="off" spellcheck="false" placeholder="ช่อง · รหัส · Lot" aria-label="สแกนหรือพิมพ์ ช่อง · รหัส · Lot" value="' + esc(C.q) + '"><button type="button" class="btn primary" id="cyCam">📷 สแกน</button></div>' : '') + '</section>';
    }
    if (C.err) h += '<div class="small err-text">' + esc(C.err) + ' (แสดงงานที่โหลดไว้ล่าสุด)</div>';
    if ($('cyHead')._h !== h) {
      var had = document.activeElement && document.activeElement.id === 'cyQ', hadAt = had && [document.activeElement.selectionStart, document.activeElement.selectionEnd];
      $('cyHead')._h = h; $('cyHead').innerHTML = h; bindLogin();
      if ($('cyQ')) {
        $('cyQ').oninput = function () { C.q = this.value; clearTimeout(C.qT); C.qT = setTimeout(function () { if (C.q.trim().toUpperCase() !== C.bin) C.bin = ''; }, 500); paintList(); }; // พิมพ์เอง = เลิกล็อกช่องที่สแกนไว้ (ปืนสแกนส่ง Enter มาก่อน 0.5 วิ)
        $('cyQ').onkeydown = function (e) { if (e.key !== 'Enter') return; e.preventDefault(); if (looksLikeScan(this.value)) { clearTimeout(C.qT); say(scan(this.value)); if ($('cyQ')) { $('cyQ').value = C.q; $('cyQ').focus({ preventScroll: true }); $('cyQ').select(); } } else this.select(); };
        $('cyCam').onclick = function () { cam(); };
        if (had) { $('cyQ').focus({ preventScroll: true }); if (hadAt) try { $('cyQ').setSelectionRange(hadAt[0], hadAt[1]); } catch (e) { /* เบราว์เซอร์เก่า */ } }
      }
    }
    paintList();
  }
  function cyDay(at) { var t = Date.parse(String(at || '').replace(' ', 'T') + '+07:00'); return t ? new Date(t - 3600000).toISOString().slice(0, 10) : ''; } // วันทำงานเริ่ม 08:00 (+7 −8 ชม.)
  function hit(t, q) {
    if (!q) return true;
    var s = (t.loc + ' ' + t.part + ' ' + t.name + ' ' + t.lots).toUpperCase();
    return q.split(/\s+/).every(function (w) { return s.indexOf(w) >= 0; }) || (q.length > 8 && q.indexOf(t.part.toUpperCase()) >= 0); // QR ทั้งดวง → หารหัสพาร์ทในข้อความ
  }
  function paintList() {
    var d = mine(), box = $('cyList'); if (!d || !box) return;
    var q = C.q.trim().toUpperCase(), act = document.activeElement, fid = act && act.id && box.contains(act) ? act.id : '';
    var L = todo(d).filter(function (t) { return hit(t, q); }).sort(function (a, b) { return (a.st === 'recount' ? 0 : 1) - (b.st === 'recount' ? 0 : 1) || (a.wh < b.wh ? -1 : a.wh > b.wh ? 1 : a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : a.part < b.part ? -1 : 1); });
    var D = d.tasks.filter(function (t) { return t.st === 'diff'; }), F = d.tasks.filter(function (t) { return t.st === 'ok' || t.st === 'closed'; });
    var wh = '', h = '';
    if (D.length) h += '<h2 class="cy-h">ยอดไม่ตรง ระบุสาเหตุ <span>ภายใน ' + d.fix + ' วัน</span></h2>' + D.map(diffCard).join('');
    L.forEach(function (t) { var k = t.st === 'recount' ? 'นับซ้ำ' : kdPubWhShort(t.wh); if (k !== wh) { wh = k; h += '<h2 class="cy-h">' + esc(k) + '</h2>'; } h += card(t, d); });
    if (!L.length && todo(d).length) h += '<div class="cy-empty muted">ไม่พบรายการที่ค้นหา</div>';
    var O = d.found || []; if (O.length) h += '<h2 class="cy-h">พบพาร์ทอื่น รอจัดการ <span>' + O.length + ' รายการ</span></h2>' + O.map(foundCard).join('');
    if (F.length) h += '<h2 class="cy-h">นับแล้ววันนี้</h2><section class="card cy-done">' + F.map(function (t) {
      return '<div><b>' + esc(locTxt(t.loc)) + '</b> ' + esc(t.part) + ' <span>' + kdFmt(t.q) + ' ' + esc(t.unit) + '</span>' + (t.st === 'ok' ? '<i class="ok">ตรง</i>' : '<i class="bad">ต่าง ' + sign(t.q - t.sys) + '</i>') + '</div>';
    }).join('') + '</section>';
    // ไม่ให้ช่องที่กำลังพิมพ์หลุด: จำตำแหน่งโฟกัส
    if (box._h === h) { Array.prototype.forEach.call(box.querySelectorAll('[data-cyq]'), function (i) { var v = C.draft[i.getAttribute('data-cyq')] || ''; if (i.value !== v) i.value = v; }); return; }
    box._h = h; box.innerHTML = h;
    if (fid && $(fid)) $(fid).focus();
    Array.prototype.forEach.call(box.querySelectorAll('[data-cyq]'), function (i) {
      var id = i.getAttribute('data-cyq');
      var last = i.value, base = last, at = 0; // base = ค่าก่อนปืนสแกนยิงเข้ามา (ตัวอักษรมาติดกันเร็วกว่าคนพิมพ์)
      i.oninput = function () { var now = Date.now(); if (now - at > 150) base = last; at = now; last = i.value; if (!last) base = '';
        C.draft[id] = i.value; if (!i.value.trim()) { delete C.seen[id]; storeJson('pda_cyc_seen', C.seen); } storeJson('pda_cyc_draft', C.draft); var v = calc(i.value), o = $('cyc-' + i.id); o.textContent = /[+*x×]/i.test(i.value) && v != null ? '= ' + kdFmt(v) : ''; };
      i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault();
        // ข้อความที่ยิงเข้ามา = ส่วนที่เพิ่มก่อนเคอร์เซอร์ (เคอร์เซอร์อาจอยู่ต้น/กลางตัวเลขเดิม) · ทับทั้งช่อง = ทั้งข้อความ
        var c = i.selectionStart, v = i.value, n = v.length - base.length, add = n > 0 && c >= n && v.slice(0, c - n) + v.slice(c) === base ? v.slice(c - n, c) : v;
        if (/[A-WYZ]/i.test(add) && looksLikeScan(add)) { C.draft[id] = base; storeJson('pda_cyc_draft', C.draft); say(scan(add, id)); paintList(); last = base = i.value; if ($(i.id)) $(i.id).focus({ preventScroll: true }); return; } // ยิงป้ายตอนอยู่ในช่องยอด
        box.querySelector('[data-cyok="' + id + '"]').click(); } };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cyok]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-cyok'); submit(id, box.querySelector('[data-cyq="' + id + '"]').value); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cy0]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-cy0'); confirmModal('ไม่พบของในช่องนี้?', 'บันทึกว่านับได้ 0', 'บันทึก 0', function () { submit(id, '0'); }); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cycam]'), function (b) { b.onclick = function () { cam(b.getAttribute('data-cycam')); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cyf]'), function (b) { b.onclick = function () { foundModal(b.getAttribute('data-cyf')); }; });
    bindDone(box);
    Array.prototype.forEach.call(box.querySelectorAll('[data-cyc]'), function (b) { b.onclick = function () { saveCause(b.getAttribute('data-cyc'), b); }; });
  }
  // ---- สแกน: ป้ายช่อง → แสดงเฉพาะช่องนั้น · ป้ายกล่อง → บวกจำนวนบนป้ายเข้ารายการที่ตรงกัน (ยังไม่ส่ง แก้ตัวเลขได้ก่อนกดบันทึก) ----
  // only = สแกนจากปุ่มของรายการนั้น → รับเฉพาะรหัสเดียวกัน · คืน { cls, html } ให้หน้ากล้องแสดง
  function scan(raw, only) {
    var d = mine(), bad = function (m) { beep(false); C.q = C.bin; paintMine(); return { cls: 'err', html: m }; };
    var ck = checkScan(raw), text = ck.text; if (!d || !text) return null;
    if (ck.error) return bad(esc(ck.error));
    var T = todo(d).filter(function (t) { return !C.send[dkey(t)]; }), one = only && T.filter(function (t) { return dkey(t) === only; })[0], loc = asLocation(text);
    if (loc) {
      if (one) { if (one.loc !== loc) return bad('ช่อง <b>' + esc(loc) + '</b> ไม่ตรงกับรายการนี้ (' + esc(locTxt(one.loc)) + ')'); beep(true); return { cls: 'loc', html: 'ช่อง <b>' + esc(loc) + '</b> ถูกต้อง' }; }
      var n = T.filter(function (t) { return t.loc === loc; }).length;
      if (!n) return bad('ช่อง <b>' + esc(loc) + '</b> ไม่มีในงานนับที่เหลือของคุณ');
      C.bin = loc; C.q = loc; beep(true); paintMine(); return { cls: 'loc', html: 'ช่อง <b>' + esc(loc) + '</b> · ' + n + ' รายการ' };
    }
    var p = parseQr(text), code = String(p.part_code || '').toUpperCase(), L = one ? [one] : T.filter(function (t) { return t.part.toUpperCase() === code && (!C.bin || t.loc === C.bin); });
    var alien = function (r, l) { if (l) r.found = { loc: l, part: code, lot: p.lot_no, qty: p.qty }; return r; }; // รู้ช่องแล้ว → เปิดหน้าแจ้งพบพาร์ทอื่น
    if (code && one && one.part.toUpperCase() !== code) return alien(bad('<b>' + esc(code) + '</b> ไม่ใช่รหัสของรายการนี้ (' + esc(one.part) + ')'), one.loc);
    if (!code) return bad('อ่านรหัสจากป้ายนี้ไม่ได้');
    if (!L.length) return alien(bad('<b>' + esc(code) + '</b> ไม่มีในงานนับ' + (C.bin ? 'ของช่อง ' + esc(C.bin) : 'ที่เหลือของคุณ')), C.bin);
    if (L.length > 1) { var r = bad('<b>' + esc(code) + '</b> มีหลายช่อง (' + L.map(function (t) { return esc(t.loc); }).join(', ') + ') สแกนป้ายช่องก่อน'); return r; }
    var t = L[0], k = dkey(t), q = Number(p.qty), cur = String(C.draft[k] || '').trim(), S0 = C.seen[k] || [];
    C.q = C.bin;
    if (!(q > 0)) { beep(true); paintMine(); show(t); return { cls: 'loc', html: '<b>' + esc(t.part) + '</b> ป้ายไม่มีจำนวน พิมพ์ยอดเอง' }; }
    if (p.pkg_ref && S0.indexOf(text) >= 0) return bad('กล่องนี้สแกนไปแล้ว <b>' + esc(code) + '</b> ' + esc(p.pkg_ref));
    if (cur && calc(cur) == null) return bad('แก้ตัวเลขของ <b>' + esc(code) + '</b> ให้ถูกก่อนสแกนต่อ');
    // จำนวนเท่ากันติดกัน → 540*3
    var m = /^(.*\+)?([\d.]+)(?:\*(\d+))?$/.exec(cur.replace(/[,\s]/g, ''));
    C.draft[k] = !cur ? String(q) : m && Number(m[2]) === q ? (m[1] || '') + m[2] + '*' + (Number(m[3] || 1) + 1) : cur + '+' + q;
    C.seen[k] = S0.concat(text); storeJson('pda_cyc_draft', C.draft); storeJson('pda_cyc_seen', C.seen); delete C.msg[k];
    var odd = p.lot_no && t.lots && t.lots.indexOf('…') < 0 && t.lots.split(', ').indexOf(p.lot_no) < 0;
    beep(true); paintMine(); show(t);
    return { cls: odd ? 'warn' : 'ok', html: '<b>' + esc(t.part) + '</b> +' + kdFmt(q) + ' = <b>' + kdFmt(calc(C.draft[k])) + '</b> ' + esc(t.unit) + (odd ? ' · Lot ' + esc(p.lot_no) + ' ไม่อยู่ในรายการของช่องนี้' : '') };
  }
  function show(t) { var i = $('cyi' + t.id), c = i && i.closest('.cy-card'); if (!c) return; c.scrollIntoView({ block: 'center' }); c.classList.add('hit'); setTimeout(function () { c.classList.remove('hit'); }, 1500); }
  function say(r) { if (r && r.found) { foundModal(r.found.loc, r.found); return; } if (r) { var x = document.createElement('div'); x.innerHTML = r.html; toast(x.textContent, r.cls === 'ok' ? 1800 : 3500); } }
  function cam(only) {
    openCameraScanner(function (raw) { say(scan(raw, only)); }, { onEach: function (raw) { return scan(raw, only); }, locLabel: 'ช่อง', locText: function () { var t = only && C.d.tasks.filter(function (x) { return dkey(x) === only; })[0]; return t ? t.loc : C.bin; },
      contHint: 'สแกนกล่องต่อกันได้เลย ระบบบวกจำนวนให้ · ปิดกล้องแล้วกดบันทึก', doneText: function (n) { return 'บวกแล้ว ' + n + ' กล่อง ตรวจยอดแล้วกดบันทึก'; } });
  }
  // ---- พบพาร์ทอื่นในช่อง ----
  var HOW = ['ย้ายไปช่องที่ถูกแล้ว', 'แก้ช่องใน Kingdee แล้ว', 'อื่น ๆ'];
  /** ที่อยู่ของรหัสนี้ใน Kingdee → [{ loc, wh, q, unit, name }] */
  function kdWhere(part) {
    var m = {}, add = function (loc, wh, q, unit, name) { var k = loc + '|' + wh, e = m[k] || (m[k] = { loc: loc || 'ไม่ระบุช่อง', wh: wh, q: 0, unit: unit, name: name || '' }); e.q += q; };
    (KD.rows || []).concat(KD.pub || [], KD.pubX || []).forEach(function (r) { if (String(r[1]).toUpperCase() === part) add(r[0], r[7], r[3], r[4], r[5]); });
    (KD.other || []).forEach(function (r) { if (String(r[1]).toUpperCase() === part) add(r[0], r[4], r[3], r[5]); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.q - a.q; });
  }
  function kdText(W) { return W.slice(0, 4).map(function (e) { return e.loc + ' (' + kdPubWhShort(e.wh) + ')'; }).join(', ') + (W.length > 4 ? ' และอีก ' + (W.length - 4) + ' ที่' : ''); }
  function foundModal(loc, x) {
    x = x || {}; var id = 'CF' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), W = [], here = false;
    openModal('<h3>พบพาร์ทอื่นในช่อง ' + esc(loc) + '</h3><p class="small muted">ใช้เมื่อเจอของที่ไม่อยู่ในรายการของช่องนี้ · อย่านับรวมกับพาร์ทเดิม</p>' +
      '<div class="cy-find"><input id="cfP" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="รหัสพาร์ท" aria-label="รหัสพาร์ท" value="' + esc(x.part || '') + '"><button type="button" class="btn" id="cfCam">📷 สแกน</button></div><div id="cfI" class="cy-fi"></div>' +
      '<div class="form-grid"><label>Lot <input id="cfL" class="field" autocomplete="off" spellcheck="false" value="' + esc(x.lot || '') + '"></label><label>จำนวน <input id="cfQ" class="field" type="text" inputmode="tel" autocomplete="off" placeholder="เช่น 500*3+120" value="' + esc(x.qty || '') + '"></label></div>' +
      '<label>หมายเหตุ <input id="cfN" class="field" maxlength="300" autocomplete="off" value="' + esc(x.note || '') + '"></label><div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="cfOk">บันทึก</button></div>');
    var part = function () { return $('cfP').value.trim().toUpperCase(); };
    function info() {
      var p = part(), el = $('cfI'); W = p ? kdWhere(p) : []; here = W.some(function (e) { return e.loc === loc; });
      el.className = 'cy-fi' + (p ? here ? ' ok' : ' warn' : '');
      el.textContent = !p ? '' : here ? 'Kingdee มีรหัสนี้ในช่องนี้อยู่แล้ว ไม่ต้องแจ้ง จะแจกให้นับตามรอบ' : !(KD.rows || []).length ? '' : W.length ? 'ใน Kingdee อยู่ที่ ' + kdText(W) : 'ไม่พบรหัสนี้ใน Kingdee';
      $('cfOk').disabled = here;
    }
    function label(raw) { var q = parseQr(checkScan(raw).text); if (!q.part_code) { beep(false); toast('อ่านรหัสจากป้ายนี้ไม่ได้', 2500); return null; } return { part: q.part_code.toUpperCase(), lot: q.lot_no, qty: q.qty }; }
    info(); $('cfP').oninput = info; $('mCancel').onclick = closeModal;
    $('cfP').onkeydown = function (e) { if (e.key !== 'Enter') return; e.preventDefault(); if (looksLikeScan(this.value)) { var v = label(this.value); this.value = v ? v.part : ''; if (v) { $('cfL').value = v.lot; $('cfQ').value = v.qty; } info(); } $('cfQ').focus(); };
    $('cfCam').onclick = function () { var old = { part: part(), lot: $('cfL').value, qty: $('cfQ').value, note: $('cfN').value }; openCameraScanner(function (raw) { var v = label(raw); foundModal(loc, v ? { part: v.part, lot: v.lot, qty: v.qty, note: old.note } : old); }, { onClose: function () { foundModal(loc, old); } }); };
    $('cfOk').onclick = function () {
      var b = this, p = part(), q = calc($('cfQ').value), t = mine().tasks.filter(function (y) { return y.loc === loc; })[0];
      if (!p) { beep(false); toast('ใส่รหัสพาร์ทก่อน', 2000); return; } if (!(q > 0)) { beep(false); toast('ใส่จำนวนที่พบก่อน', 2000); return; }
      b.disabled = true; b.textContent = 'กำลังบันทึก…';
      api('saveCycleFound', { id: id, wh: t ? t.wh : '', loc: loc, part: p, name: (W[0] && W[0].name) || (bomInfo(p) || {}).name || '', lot: $('cfL').value.trim(), qty: q, unit: (W[0] && W[0].unit) || bomUnit(p) || '', kd: W.length ? kdText(W) : (KD.rows || []).length ? 'ไม่มีใน Kingdee' : '', note: $('cfN').value.trim() }, S.device || '').then(function (r) {
        var d = mine(); if (d) { d.found = (d.found || []).filter(function (y) { return y.id !== r.id; }).concat(r); storeJson('pda_cyc_d', d); }
        beep(true); if ($('cfOk') === b) closeModal(); toast('บันทึกแล้ว', 1800); paintMine();
      }, function (e) { b.disabled = false; b.textContent = 'บันทึก'; beep(false); toast(e.message, 5000); });
    };
    if (!x.part) setTimeout(function () { if ($('cfP')) $('cfP').focus(); }, 50);
  }
  function foundCard(f) {
    return '<section class="card cy-card"><div class="cy-top"><b class="cy-loc">' + esc(f.loc) + '</b><span class="small muted">' + esc(fmtWhen(f.at)) + '</span></div><div class="cy-part"><b>' + esc(f.part) + '</b> ' + esc(f.name) + '</div>' +
      '<div class="small muted cy-lots">' + (f.lot ? 'Lot ' + esc(f.lot) + ' · ' : '') + 'พบ ' + kdFmt(f.q) + ' ' + esc(f.unit) + (f.note ? ' · ' + esc(f.note) : '') + '</div>' + (f.kd ? '<div class="small">' + (/^ไม่มี/.test(f.kd) ? esc(f.kd) : 'ใน Kingdee อยู่ที่ <b>' + esc(f.kd) + '</b>') + '</div>' : '') +
      '<div class="cy-sub"><button type="button" class="btn small" data-cyfd="' + esc(f.id) + '">จัดการแล้ว</button></div></section>';
  }
  function bindDone(box) { Array.prototype.forEach.call(box.querySelectorAll('[data-cyfd]'), function (b) { b.onclick = function () { doneModal(b.getAttribute('data-cyfd')); }; }); }
  function doneModal(id) {
    var kpi = C.tab === 'kpi', f = ((kpi ? C.kpi && C.kpi.found : (mine() || {}).found) || []).filter(function (x) { return x.id === id; })[0]; if (!f) return;
    openModal('<h3>จัดการ ' + esc(f.part) + ' ในช่อง ' + esc(f.loc) + '</h3><label>จัดการอย่างไร <select id="cdH" class="field"><option value="">— เลือก —</option>' + HOW.map(function (h) { return '<option>' + h + '</option>'; }).join('') + '</select></label>' +
      '<label>รายละเอียด (ถ้ามี) <input id="cdN" class="field" maxlength="300" autocomplete="off"></label><div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="cdOk">บันทึก</button></div>');
    $('mCancel').onclick = closeModal;
    $('cdOk').onclick = function () {
      var b = this; if (!$('cdH').value) { beep(false); toast('เลือกวิธีจัดการก่อน', 2000); return; }
      b.disabled = true;
      api('saveCycleFoundDone', id, $('cdH').value, $('cdN').value.trim(), pin(), S.user || '').then(function (r) {
        var d = mine(); if (d && d.found) { d.found = d.found.filter(function (y) { return y.id !== id; }); storeJson('pda_cyc_d', d); }
        if (C.kpi && C.kpi.found) C.kpi.found = C.kpi.found.map(function (y) { return y.id === id ? r : y; });
        closeModal(); toast('บันทึกแล้ว', 1800); if (C.tab === 'kpi') paintKpi(); else paintMine();
      }, function (e) { b.disabled = false; toast(e.message, 4000); });
    };
  }
  function foundTable(F) {
    var L = F.slice().sort(function (a, b) { return (a.st === 'open' ? 0 : 1) - (b.st === 'open' ? 0 : 1) || (a.at < b.at ? 1 : -1); }), n = F.filter(function (f) { return f.st === 'open'; }).length;
    return '<section class="mp-card cy-k" id="cyF"><div class="mp-head"><div><h2>พบพาร์ทอื่นในช่อง <span>รอจัดการ ' + n + ' จาก ' + F.length + '</span></h2><p>ของที่เจอจริงแต่ Kingdee ไม่มีในช่องนั้น · ไม่มีผลกับคะแนน</p></div></div><div class="mp-scroll"><table class="mp-t"><thead><tr><th>ช่อง</th><th>รหัส / ชื่อ</th><th class="r">พบ</th><th>ใน Kingdee</th><th>ผู้แจ้ง</th><th>สถานะ</th></tr></thead><tbody>' +
      L.map(function (f) { return '<tr><td><b>' + esc(f.loc) + '</b></td><td><b>' + esc(f.part) + '</b><small>' + esc([f.name, f.lot && 'Lot ' + f.lot].filter(Boolean).join(' · ')) + '</small></td><td class="r"><b>' + kdFmt(f.q) + '</b> <span class="mp-u">' + esc(f.unit) + '</span></td><td>' + esc(f.kd || '–') + '</td><td>' + esc(f.by) + '<small>' + esc(fmtWhen(f.at)) + '</small></td><td>' +
        (f.st === 'open' ? '<button type="button" class="btn small" data-cyfd="' + esc(f.id) + '">จัดการแล้ว</button>' : esc(f.how) + '<small>' + esc(f.dby) + ' · ' + esc(fmtWhen(f.dat)) + (f.dnote ? ' · ' + esc(f.dnote) : '') + '</small>') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }
  function sign(n) { return (n > 0 ? '+' : '') + kdFmt(n); }
  function dkey(t) { return t.id + '#' + (t.st === 'recount' ? 2 : 1); }
  function card(t, d) {
    var k = dkey(t), two = t.st === 'recount', busy = C.send[k], m = C.msg[k], v = C.draft[k] || '', id = 'cyi' + t.id, c = calc(v);
    return '<section class="card cy-card' + (two ? ' two' : '') + '"><div class="cy-top"><b class="cy-loc">' + esc(locTxt(t.loc)) + '</b>' + (t.due < d.today ? '<span class="cy-late">เลยกำหนด ' + esc(day(t.due)) + '</span>' : t.due > d.today ? '<span class="small muted">ภายใน ' + esc(day(t.due)) + '</span>' : '') + '</div>' +
      '<div class="cy-part"><b>' + esc(t.part) + '</b> ' + esc(t.name) + '</div>' + (t.lots ? '<div class="small muted cy-lots">Lot ' + esc(t.lots) + '</div>' : '') +
      (two ? '<div class="cy-warn">ครั้งแรกนับได้ ' + kdFmt(t.q1) + ' ยังไม่ตรงกับระบบ นับใหม่อีกครั้งให้ครบทุก Lot</div>' : '') +
      '<div class="cy-in"><input id="' + id + '" data-cyq="' + k + '" class="field" type="text" inputmode="' + (/^(ea|pcs|pc|set)/i.test(t.unit) ? 'tel' : 'text') + '" autocomplete="off" placeholder="ยอดที่นับได้ เช่น 500*3+120" aria-label="ยอดที่นับได้ ' + esc(t.part) + '" value="' + esc(v) + '"' + (busy ? ' disabled' : '') + '><span class="cy-u">' + esc(t.unit) + '</span>' +
      '<button type="button" class="btn primary" data-cyok="' + k + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'กำลังส่ง…' : 'บันทึก') + '</button></div>' +
      '<div class="cy-sub"><span class="cy-calc" id="cyc-' + id + '">' + (/[+*x×]/i.test(v) && c != null ? '= ' + kdFmt(c) : '') + '</span><button type="button" class="mp-link" data-cycam="' + k + '"' + (busy ? ' disabled' : '') + '>📷 สแกนกล่อง</button><button type="button" class="mp-link" data-cyf="' + esc(t.loc) + '">พบพาร์ทอื่น</button><button type="button" class="mp-link" data-cy0="' + k + '"' + (busy ? ' disabled' : '') + '>ไม่พบของในช่อง</button></div>' +
      (m ? '<div class="small err-text">' + esc(m) + '</div>' : '') + '</section>';
  }
  function diffCard(t) {
    return '<section class="card cy-card diff"><div class="cy-top"><b class="cy-loc">' + esc(locTxt(t.loc)) + '</b><span class="cy-late">ต่าง ' + sign(t.q - t.sys) + ' ' + esc(t.unit) + '</span></div>' +
      '<div class="cy-part"><b>' + esc(t.part) + '</b> ' + esc(t.name) + '</div>' +
      '<div class="cy-cmp"><span>นับได้ <b>' + kdFmt(t.q) + '</b></span><span>Kingdee <b>' + kdFmt(t.sys) + '</b></span></div><div class="small muted">Kingdee ณ ' + esc(fmtWhen(t.snap)) + ' · นับ ' + esc(fmtWhen(t.at)) + '</div>' +
      '<label>สาเหตุ <select class="field" id="cyr' + t.id + '"><option value="">— เลือกสาเหตุ —</option>' + CAUSES.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
      '<input class="field" id="cyn' + t.id + '" maxlength="300" autocomplete="off" placeholder="รายละเอียด (ถ้ามี)" aria-label="รายละเอียดสาเหตุ">' +
      '<button type="button" class="btn primary" data-cyc="' + t.id + '">บันทึกสาเหตุ</button></section>';
  }
  /** "500*3+120" → 1620 · รับเฉพาะตัวเลข + * x (ไม่ใช้ eval) */
  function calc(s) {
    s = String(s || '').replace(/[,\s]/g, '').replace(/[xX×]/g, '*');
    if (!/^\d*\.?\d+([+*]\d*\.?\d+)*$/.test(s)) return null;
    var n = s.split('+').reduce(function (a, p) { return a + p.split('*').reduce(function (x, y) { return x * Number(y); }, 1); }, 0);
    return isFinite(n) && n <= 1e9 ? Math.round(n * 1e6) / 1e6 : null;
  }
  window.cycCalc = calc;
  function put(t) { var d = mine(); if (!d) return; d.tasks = d.tasks.map(function (x) { return x.id === t.id ? t : x; }); storeJson('pda_cyc_d', d); }
  function submit(k, text) {
    var v = calc(text), p = k.split('#');
    if (v == null) { C.msg[k] = 'ใส่ตัวเลข หรือสูตรเช่น 500*3+120'; beep(false); paintList(); return; }
    if (!logged()) { paintMine(); return; }
    C.draft[k] = String(text); storeJson('pda_cyc_draft', C.draft); C.send[k] = 1; delete C.msg[k]; paintList();
    api('saveCycleCounts', [{ id: p[0], n: Number(p[1]), qty: v }], S.device || '').then(function (r) {
      delete C.send[k]; var t = r.tasks[0];
      if (t.err) { C.msg[k] = t.err; beep(false); paintMine(); return; }
      delete C.draft[k]; delete C.seen[k]; storeJson('pda_cyc_draft', C.draft); storeJson('pda_cyc_seen', C.seen); put(t);
      if (t.st === 'ok') { beep(true); toast('ยอดตรง ' + t.part, 1800); } else { beep(false); toast(t.st === 'recount' ? 'ยอดไม่ตรง นับซ้ำอีกครั้ง' : 'ยอดไม่ตรง เลือกสาเหตุ', 3000); }
      paintMine();
    }, function (e) { delete C.send[k]; C.msg[k] = e.message + ' — ยอดที่พิมพ์ยังอยู่ กดบันทึกอีกครั้ง'; beep(false); paintMine(); });
  }
  function saveCause(id, b) {
    var c = $('cyr' + id).value, n = $('cyn' + id).value.trim();
    if (!c) { toast('เลือกสาเหตุก่อน', 2000); return; }
    b.disabled = true; b.textContent = 'กำลังบันทึก…';
    api('saveCycleCause', id, c, n).then(function (t) { put(t); toast('บันทึกสาเหตุแล้ว', 1800); paintMine(); }, function (e) { b.disabled = false; b.textContent = 'บันทึกสาเหตุ'; toast(e.message, 4000); });
  }

  // ===================== KPI =====================
  function curMonth() { return cyDay(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 19)).slice(0, 7); }
  function loadKpi() {
    if (!logged() && !pin()) return;
    var m = C.month || (C.month = curMonth()); C.kErr = '';
    api('getCycleKpi', m, pin()).then(function (d) { if (m !== C.month) return; C.kpi = d; C.kpi.user = S.user; if (S.view === 'cycle' && C.tab === 'kpi') paintKpi(); }, function (e) { C.kErr = e.message; if (S.view === 'cycle' && C.tab === 'kpi') paintKpi(); });
  }
  function grade(s) { return s == null ? ['–', 'mu'] : s >= 95 ? ['A', 'ok'] : s >= 85 ? ['B', 'ok'] : s >= 70 ? ['C', 'mu'] : ['D', 'bad']; }
  function pct(v, a, b) { return '<td class="r">' + (v == null ? '–' : '<b>' + v + '%</b><small>' + kdFmt(a) + '/' + kdFmt(b) + '</small>') + '</td>'; }
  function ktable(L, first, k) {
    return '<div class="mp-scroll"><table class="mp-t"><thead><tr><th>' + first + '</th><th class="r">คะแนน</th><th>เกรด</th><th class="r">นับตรงเวลา</th><th class="r">ยอดตรง</th><th class="r">ปิดสาเหตุทัน</th><th class="r">วันนี้</th><th class="r">ค้างเลยกำหนด</th><th class="r">รอสาเหตุ</th>' + (adminOn() && !k ? '<th></th>' : '') + '</tr></thead><tbody>' +
      L.map(function (g) {
        var r = grade(g.score);
        return '<tr><td><b>' + esc(k ? kdPubWhShort(g.name) : g.name) + '</b></td><td class="r cy-score">' + (g.score == null ? '–' : g.score) + '</td><td class="mp-st ' + r[1] + '">' + r[0] + '</td>' + pct(g.pT, g.ontime, g.due) + pct(g.done ? g.pA : null, g.ok, g.done) + pct(g.fixDue ? g.pF : null, g.fixOk, g.fixDue) +
          '<td class="r">' + (g.tn ? g.td + '/' + g.tn : '–') + '</td><td class="r' + (g.over ? ' mp-st bad' : '') + '">' + g.over + '</td><td class="r' + (g.wait ? ' mp-st bad' : '') + '">' + g.wait + '</td>' + (adminOn() && !k ? '<td><button type="button" class="mp-link" data-cyv="' + esc(g.name) + '">ยกเว้นงาน (ลา)</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  function paintKpi() {
    var box = $('cyBody'), d = C.kpi, m = C.month || (C.month = curMonth());
    if (!logged() && !pin()) { box.innerHTML = need('เข้าสู่ระบบด้วย PIN เพื่อดู KPI ของตัวเอง'); bindLogin(); return; }
    if (d && (d.month !== m || d.user !== S.user || (d.all && !lead()))) d = null;
    box.innerHTML = '<div class="cy-kbar"><label>เดือน <input id="cyM" type="month" class="field" value="' + m + '" max="' + curMonth() + '"></label>' + (d && d.people.length ? '<button type="button" class="btn small" id="cyX">Excel</button>' : '') + '</div>' +
      (C.kErr ? '<div class="err-text">' + esc(C.kErr) + '</div>' : '') +
      (!d ? (C.kErr ? '' : '<div class="mp-card mp-empty">กำลังคำนวณ…</div>') : !d.people.length ? '<div class="mp-card mp-empty">เดือนนี้ยังไม่มีงานนับ</div>' :
        '<section class="mp-card cy-k"><div class="mp-head"><div><h2>' + (d.all ? 'รายคน' : 'KPI ของฉัน') + '</h2></div></div>' + ktable(d.people, 'ผู้รับผิดชอบ') + '</section>' +
        '<section class="mp-card cy-k"><div class="mp-head"><div><h2>รายคลัง</h2></div></div>' + ktable(d.whs, 'คลัง', 1) + '</section>') +
      (d && (d.found || []).length ? foundTable(d.found) : '') +
      (d ? '<div class="small muted cy-note">คะแนนเต็ม 100 = นับตรงเวลา ' + d.w[0] + ' + ยอดตรง ' + d.w[1] + ' + ปิดสาเหตุทัน ' + d.w[2] + ' · A ≥ 95 · B ≥ 85 · C ≥ 70 · D ต่ำกว่า 70<br>' +
        'นับตรงเวลา = นับเสร็จภายในวันครบกำหนด (วันเริ่ม 08:00) · ยอดตรง = ตรงกับ Kingdee ในครั้งแรกหรือนับซ้ำ · ปิดสาเหตุทัน = ระบุสาเหตุภายใน ' + d.fix + ' วัน ถ้าไม่มีรายการต่างได้คะแนนเต็มข้อนี้ · งานที่ยังไม่ถึงกำหนดและงานที่ยกเว้นไม่คิดคะแนน</div>' : '');
    $('cyM').onchange = function () { if (!/^\d{4}-\d\d$/.test(this.value)) return; C.month = this.value; C.kpi = null; paintKpi(); loadKpi(); };
    if ($('cyX')) $('cyX').onclick = excel; bindDone(box);
    Array.prototype.forEach.call(box.querySelectorAll('[data-cyv]'), function (b) { b.onclick = function () { voidModal(b.getAttribute('data-cyv')); }; });
  }
  function excel() {
    var b = $('cyX'), m = C.month; b.disabled = true; b.textContent = 'กำลังสร้าง…';
    var back = function () { if ($('cyX')) { $('cyX').disabled = false; $('cyX').textContent = 'Excel'; } };
    Promise.all([loadScriptOnce(XLSX_URL), api('getCycleKpi', m, pin(), true)]).then(function (r) {
      var d = r[1], ST = { open: 'ยังไม่นับ', recount: 'รอนับซ้ำ', ok: 'ตรง', diff: 'ไม่ตรง รอสาเหตุ', closed: 'ไม่ตรง ระบุสาเหตุแล้ว', void: 'ยกเว้น' }, wb = XLSX.utils.book_new();
      var kp = function (L, k) { return L.map(function (g) { var o = {}; o[k] = g.name; o['คะแนน'] = g.score; o['เกรด'] = grade(g.score)[0]; o['นับตรงเวลา %'] = g.pT; o['ยอดตรง %'] = g.done ? g.pA : null; o['ปิดสาเหตุทัน %'] = g.fixDue ? g.pF : null; o['งานที่ครบกำหนด'] = g.due; o['นับแล้ว'] = g.done; o['ตรงเวลา'] = g.ontime; o['ยอดตรง'] = g.ok; o['ตรงตั้งแต่ครั้งแรก'] = g.first; o['ไม่ตรง'] = g.diff; o['รอสาเหตุ'] = g.wait; o['ค้างเลยกำหนด'] = g.over; return o; }); };
      var add = function (rows, n) { XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), n); };
      add(kp(d.people, 'ผู้รับผิดชอบ'), 'รายคน'); add(kp(d.whs, 'คลัง'), 'รายคลัง');
      add(d.rows.map(function (t) { return { 'วันที่แจก': t.date, 'ครบกำหนด': t.due, 'ผู้รับผิดชอบ': t.who, 'คลัง': t.wh, 'ช่อง': t.loc, 'รหัส': t.part, 'ชื่อ': t.name, 'Lot': t.lots, 'หน่วย': t.unit, 'สถานะ': ST[t.st], 'นับครั้งที่ 1': t.q1, 'ยอดนับสุดท้าย': t.q, 'ยอด Kingdee': t.sys, 'ต่าง': t.q == null ? null : Math.round((t.q - t.sys) * 1e6) / 1e6, 'เวลานับ': t.at, 'Kingdee ณ': t.snap, 'สาเหตุ': t.cause, 'รายละเอียด': t.note, 'เวลาระบุสาเหตุ': t.causeAt, 'เหตุผลที่ยกเว้น': t.vr }; }), 'รายการนับ');
      if ((d.found || []).length) add(d.found.map(function (f) { return { 'เวลา': f.at, 'ผู้แจ้ง': f.by, 'คลัง': f.wh, 'ช่อง': f.loc, 'รหัส': f.part, 'ชื่อ': f.name, 'Lot': f.lot, 'พบ': f.q, 'หน่วย': f.unit, 'ใน Kingdee': f.kd, 'หมายเหตุ': f.note, 'สถานะ': f.st === 'open' ? 'รอจัดการ' : 'จัดการแล้ว', 'วิธีจัดการ': f.how, 'รายละเอียด': f.dnote, 'ผู้จัดการ': f.dby, 'เวลาจัดการ': f.dat }; }), 'พบพาร์ทอื่น');
      XLSX.writeFile(wb, 'CycleCount_KPI_' + m + '.xlsx'); back();
    }).catch(function (e) { back(); toast('สร้างไฟล์ไม่ได้: ' + e.message, 4000); });
  }
  function voidModal(name) {
    var t = (C.kpi && C.kpi.today) || calToday();
    openModal('<h3>ยกเว้นงานของ ' + esc(name) + '</h3><p class="small muted">ใช้เมื่อลาหรือป่วย · งานที่ยังไม่ได้นับและครบกำหนดในช่วงนี้จะไม่คิด KPI แล้วรายการจะถูกแจกใหม่ในรอบถัดไป</p>' +
      '<div class="form-grid"><label>ตั้งแต่ <input id="cvF" type="date" class="field" value="' + t + '"></label><label>ถึง <input id="cvT" type="date" class="field" value="' + t + '"></label></div>' +
      '<label>เหตุผล <input id="cvR" class="field" maxlength="200" autocomplete="off" placeholder="เช่น ลาป่วย"></label><div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="cvOk">ยกเว้นงาน</button></div>');
    $('mCancel').onclick = closeModal;
    $('cvOk').onclick = function () {
      var b = this; if (!$('cvR').value.trim()) { toast('ใส่เหตุผลก่อน', 2000); return; }
      b.disabled = true;
      api('adminVoidCycle', name, $('cvF').value, $('cvT').value, $('cvR').value, S.user || '', pin()).then(function (r) { closeModal(); toast(r.n ? 'ยกเว้นแล้ว ' + r.n + ' รายการ' : 'ไม่มีงานที่ยังไม่ได้นับในช่วงนี้', 3000); loadKpi(); }, function (e) { b.disabled = false; toast(e.message, 4000); });
    };
  }

  // ===================== มอบหมายคลัง (โหมดแอดมิน) =====================
  function loadSet() { C.sErr = ''; api('getCycleSettings', pin()).then(gotSet, function (e) { C.sErr = e.message; if (S.view === 'cycle' && C.tab === 'set') paintSet(); }); }
  function gotSet(d) { C.set = d; C.ed = {}; C.gen = { w: d.cfg.w.slice(), tol: d.cfg.tol, tolKg: d.cfg.tolKg, fix: d.cfg.fix, wd: d.cfg.wd.slice(), hol: d.cfg.hol.join('\n') }; if (S.view === 'cycle' && C.tab === 'set') paintSet(); }
  function row(x) { return C.ed[x.wh] || x; }
  function edit(w) { var x = C.set.whs.filter(function (y) { return y.wh === w; })[0]; return C.ed[w] || (C.ed[w] = { wh: w, n: x.n, on: x.on, days: x.days, owners: x.owners.slice() }); }
  function quota(r) { return Math.ceil(r.n / Math.max(1, r.days || 26)); }
  function paintSet() {
    var box = $('cyBody'), d = C.set;
    if (!d) { box.innerHTML = '<div class="mp-card mp-empty">' + (C.sErr ? '<span class="err-text">' + esc(C.sErr) + '</span><br><button class="btn small" id="cyRe">ลองใหม่</button>' : 'กำลังโหลด…') + '</div>'; if ($('cyRe')) $('cyRe').onclick = function () { C.sErr = ''; paintSet(); loadSet(); }; return; }
    var g = C.gen, L = d.whs, on = L.filter(function (x) { return row(x).on; }), WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'], dirty = Object.keys(C.ed).length || C.genDirty;
    var P = d.users.map(function (u) { var m = L.filter(function (x) { return row(x).owners.indexOf(u.name) >= 0; }); return { u: u, m: m }; }), perDay = function (p) { var n = p.m.reduce(function (a, x) { var r = row(x); return a + (r.on ? quota(r) : 0); }, 0); return n ? '<b>' + kdFmt(n) + '</b>' : '–'; };
    box.innerHTML = '<section class="mp-card cy-k"><div class="mp-head"><div><h2>ใครดูคลังอะไร</h2><p>กดที่ช่องคลังเพื่อเลือกคลังให้แต่ละคน แล้วกดบันทึกด้านล่าง</p></div></div>' +
      (P.length ? '<div class="mp-scroll"><table class="mp-t cy-set cy-ppl"><thead><tr><th>ผู้รับผิดชอบ</th><th>คลังที่ดูแล</th><th class="r">วันที่ถึงคิว นับ</th></tr></thead><tbody>' + P.map(function (p, i) {
        return '<tr><td><b>' + esc(p.u.name) + '</b></td><td><button type="button" class="btn small cy-own" data-cyp="' + i + '">' + (p.m.length ? p.m.map(function (x) { return esc(kdPubWhShort(x.wh)) + (row(x).on ? '' : ' <span class="muted">(ยังไม่เปิดนับ)</span>'); }).join('<br>') : 'เลือกคลัง') + '</button></td><td class="r" id="cypn' + i + '">' + perDay(p) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="mp-empty">ยังไม่มีผู้ใช้ เพิ่มที่ ☰ → จัดการผู้ใช้</p>') + '</section>' +
      '<section class="mp-card cy-k"><div class="mp-head"><div><h2>คลังและผู้รับผิดชอบ</h2><p>เปิดคลัง เลือกผู้รับผิดชอบ และจำนวนวันทำงานที่ต้องนับให้ครบทั้งคลัง · มีหลายคน ระบบสลับให้คลังละ 1 คนต่อวัน</p><p>นับเฉพาะของที่มีช่อง (Location) ใน Kingdee · ไม่รวม Public area และคลังที่ไม่มีช่อง</p></div></div>' +
      '<div class="mp-scroll"><table class="mp-t cy-set"><thead><tr><th>เปิด</th><th>คลัง</th><th class="r">รายการ</th><th>ผู้รับผิดชอบ</th><th>ครบใน (วันทำงาน)</th><th class="r">ต่อวัน</th></tr></thead><tbody>' + L.map(function (x, i) {
        var r = row(x), q = quota(r), n = r.owners.length;
        return '<tr class="' + (r.on ? '' : 'off') + '"><td><input type="checkbox" class="cy-ck" data-cyon="' + i + '" aria-label="เปิด ' + esc(x.wh) + '"' + (r.on ? ' checked' : '') + '></td><td><b>' + esc(kdPubWhShort(x.wh)) + '</b></td><td class="r">' + kdFmt(x.n) + '</td>' +
          '<td><button type="button" class="btn small cy-own' + (r.on && !n ? ' bad' : '') + '" data-cyo="' + i + '">' + (n ? esc(r.owners.join(', ')) : 'เลือกคน') + '</button>' + (r.on && n > 1 && !C.ed[x.wh] && x.next ? '<div class="small muted">' + ((x.now || []).length ? 'วันนี้ ' + (x.now.length > 1 ? x.now.length + ' คน' : esc(x.now[0])) + ' · ' : '') + 'คิวถัดไป <b>' + esc(x.next) + '</b></div>' : '') + '</td>' +
          '<td><input type="number" min="1" max="300" class="field cy-days" data-cyd="' + i + '" value="' + r.days + '" aria-label="จำนวนวันทำงาน ' + esc(x.wh) + '"></td><td class="r"><b id="cyqt' + i + '">' + kdFmt(q) + '</b><small id="cyqp' + i + '">' + (n > 1 ? 'วันละ 1 คน' : '') + '</small></td></tr>';
      }).join('') + '</tbody></table></div></section>' +
      '<section class="mp-card cy-k cy-gen"><div class="mp-head"><div><h2>เกณฑ์คะแนนและวันทำงาน</h2></div></div><div class="cy-form">' +
      '<label>นับตรงเวลา (คะแนน) <input type="number" class="field" data-cyw="0" value="' + g.w[0] + '"></label><label>ยอดตรง (คะแนน) <input type="number" class="field" data-cyw="1" value="' + g.w[1] + '"></label><label>ปิดสาเหตุทัน (คะแนน) <input type="number" class="field" data-cyw="2" value="' + g.w[2] + '"></label>' +
      '<label>ต่างได้ไม่เกิน % (นับชิ้น) <input type="number" step="0.1" class="field" data-cyg="tol" value="' + g.tol + '"></label><label>ต่างได้ไม่เกิน % (ชั่งน้ำหนัก/วัดความยาว) <input type="number" step="0.1" class="field" data-cyg="tolKg" value="' + g.tolKg + '"></label><label>ระบุสาเหตุภายใน (วัน) <input type="number" class="field" data-cyg="fix" value="' + g.fix + '"></label>' +
      '<div class="cy-wd"><span>วันทำงาน</span>' + WD.map(function (n, i) { return '<label class="chk"><input type="checkbox" data-cywd="' + i + '"' + (g.wd.indexOf(i) >= 0 ? ' checked' : '') + '> ' + n + '</label>'; }).join('') + '</div>' +
      '<label class="cy-hol">วันหยุดบริษัท (บรรทัดละวัน เช่น 2027-01-01) <textarea class="field" rows="4" data-cyg="hol" spellcheck="false">' + esc(g.hol) + '</textarea></label></div></section>' +
      '<div class="cy-save"><button type="button" class="btn primary" id="cySave"' + (dirty ? '' : ' disabled') + '>บันทึก</button><span class="small muted">เปิดอยู่ ' + on.length + ' คลัง · รายการใหม่แจกทันทีหลังบันทึก ถ้าเลยเที่ยงแล้วครบกำหนดวันทำงานถัดไป</span></div>';
    var each = function (a, f) { Array.prototype.forEach.call(box.querySelectorAll('[' + a + ']'), function (e) { f(e, e.getAttribute(a)); }); }, mark = function () { C.genDirty = true; $('cySave').disabled = false; };
    each('data-cyon', function (e, i) { e.onchange = function () { edit(L[i].wh).on = e.checked; paintSet(); }; });
    each('data-cyd', function (e, i) { e.oninput = function () { var r = edit(L[i].wh); r.days = Math.max(1, Math.min(300, Math.round(Number(e.value)) || 1)); $('cyqt' + i).textContent = kdFmt(quota(r)); $('cySave').disabled = false; P.forEach(function (p, k) { $('cypn' + k).innerHTML = perDay(p); }); }; });
    each('data-cyp', function (e, i) { e.onclick = function () { whModal(P[i].u.name); }; });
    each('data-cyo', function (e, i) { e.onclick = function () { ownModal(L[i]); }; });
    each('data-cyw', function (e, i) { e.oninput = function () { g.w[i] = Number(e.value); mark(); }; });
    each('data-cyg', function (e, k) { e.oninput = function () { g[k] = k === 'hol' ? e.value : Number(e.value); mark(); }; });
    each('data-cywd', function (e, i) { e.onchange = function () { i = Number(i); g.wd = g.wd.filter(function (x) { return x !== i; }); if (e.checked) g.wd.push(i); g.wd.sort(); mark(); }; });
    $('cySave').onclick = save;
  }
  function ownModal(x) {
    var r = row(x), U = C.set.users;
    openModal('<h3>ผู้รับผิดชอบ ' + esc(kdPubWhShort(x.wh)) + '</h3>' + (U.length ? '<div class="cy-ul">' + U.map(function (u, i) { return '<label class="chk"><input type="checkbox" class="cyU" value="' + i + '"' + (r.owners.indexOf(u.name) >= 0 ? ' checked' : '') + '> ' + esc(u.name) + (u.has_pin ? '' : ' <span class="small muted">ยังไม่ตั้ง PIN (ตั้งเองตอนเข้าครั้งแรก)</span>') + '</label>'; }).join('') + '</div>' : '<p>ยังไม่มีผู้ใช้ในทะเบียน</p>') +
      '<p class="small muted">ไม่มีชื่อ? เพิ่มที่ ☰ → จัดการผู้ใช้ · รายชื่อนี้ใช้ร่วมกับหน้า "คลังของฉัน"</p><div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="cyUok">ตกลง</button></div>');
    $('mCancel').onclick = closeModal;
    $('cyUok').onclick = function () { setOwn(x.wh, Array.prototype.map.call(document.querySelectorAll('.cyU:checked'), function (c) { return U[c.value].name; })); closeModal(); paintSet(); };
  }
  // ใส่คนแรกให้คลัง = เปิดนับให้เลย · เอาคนสุดท้ายออก = ปิดนับ (ติ๊กแก้เองได้)
  function setOwn(w, o) { var r = edit(w), had = r.owners.length; r.owners = o; if (!had && o.length) r.on = true; else if (had && !o.length) r.on = false; }
  function whModal(name) {
    var L = C.set.whs.slice().sort(function (a, b) { return kdPubWhShort(a.wh) < kdPubWhShort(b.wh) ? -1 : 1; }), has = function (x) { return row(x).owners.indexOf(name) >= 0; };
    openModal('<h3>คลังที่ ' + esc(name) + ' ดูแล</h3><div class="cy-ul cy-wl">' + L.map(function (x, i) { var o = row(x).owners.filter(function (n) { return n !== name; }); return '<label class="chk"><input type="checkbox" class="cyW" value="' + i + '"' + (has(x) ? ' checked' : '') + '> ' + esc(kdPubWhShort(x.wh)) + ' <span class="small muted">' + kdFmt(x.n) + ' รายการ' + (o.length ? ' · ' + esc(o.join(', ')) : '') + '</span></label>'; }).join('') + '</div>' +
      '<p class="small muted">เลือกคลังให้คนแรกแล้วระบบเปิดนับให้เลย · มีหลายคน ระบบสลับให้คลังละ 1 คนต่อวัน</p><div class="actions"><button class="btn" id="mCancel">ยกเลิก</button><button class="btn primary" id="cyWok">ตกลง</button></div>');
    $('mCancel').onclick = closeModal;
    $('cyWok').onclick = function () { Array.prototype.forEach.call(document.querySelectorAll('.cyW'), function (c) { var x = L[c.value]; if (c.checked === has(x)) return; setOwn(x.wh, c.checked ? row(x).owners.concat(name) : row(x).owners.filter(function (n) { return n !== name; })); }); closeModal(); paintSet(); };
  }
  function save() {
    var g = C.gen, whs = {}, bad = '';
    Object.keys(C.ed).forEach(function (w) { var r = C.ed[w]; whs[w] = { on: r.on, days: r.days, owners: r.owners }; if (r.on && !r.owners.length) bad = 'เลือกผู้รับผิดชอบของ ' + kdPubWhShort(w) + ' ก่อน'; });
    if (g.w[0] + g.w[1] + g.w[2] !== 100) bad = 'คะแนน 3 ข้อต้องรวมกันได้ 100 (ตอนนี้ ' + (g.w[0] + g.w[1] + g.w[2]) + ')';
    if (!g.wd.length) bad = 'เลือกวันทำงานอย่างน้อย 1 วัน';
    var hol = g.hol.split(/[\s,]+/).filter(Boolean), hb = hol.filter(function (x) { return !/^\d{4}-\d\d-\d\d$/.test(x) || isNaN(Date.parse(x)); }); if (hb.length) bad = 'วันหยุดไม่ถูกต้อง: ' + hb[0];
    if (bad) { beep(false); toast(bad, 3500); return; }
    var b = $('cySave'); b.disabled = true; b.textContent = 'กำลังบันทึก…';
    api('adminSaveCycle', { whs: whs, w: g.w, tol: g.tol, tolKg: g.tolKg, fix: g.fix, wd: g.wd, hol: hol }, S.user || '', pin()).then(function (d) {
      C.genDirty = false; gotSet(d); C.at = 0; toast('บันทึกแล้ว' + (d.added ? ' · แจกงานใหม่ ' + d.added + ' รายการ' : ''), 3500);
    }, function (e) { if ($('cySave')) { $('cySave').disabled = false; $('cySave').textContent = 'บันทึก'; } toast(e.message, 5000); });
  }
})();
