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
  if (!KD.rows.length) loadKd(true); else kdCheck();
  htLoad(force);
  if (apiUrl()) { loadMap(false, true); loadKdMoves(); mwLoadMoves(true); }
}
setInterval(function () {
  if (S.view !== 'mywh' || document.visibilityState === 'hidden') return;
  mwLoad(false);
  var sig = mwSig();
  if (sig !== MW.sig) renderMyWhBody();
}, 3000);

function mwSig() { return [mwPick(), KD.snapshotAt, KD.rows.length, MAP.itemsSig, MAP.items.length, KDM.loadedAt, HT.at, S.recent.length, (USERS.list.users || []).length, MW.evAt || 0, MW.kd7Key].join('|'); }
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

function renderMyWhBody() {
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
    '</section>' +
    '<section class="card"><div class="sec-title"><span>📈 ความเคลื่อนไหวของคลังนี้</span>' +
      '<span class="seg mw-rg"><button type="button" data-mwr="today" class="' + (MW.range === 'today' ? 'active' : '') + '">วันนี้</button><button type="button" data-mwr="7d" class="' + (MW.range === '7d' ? 'active' : '') + '">7 วัน</button></span></div>' +
      '<div class="small muted"><span class="mw-src kd">📊 Kingdee</span> = ยอดใน Kingdee เปลี่ยน · <span class="mw-src app">📱 แอป</span> = คนทำในแอป (บันทึก / ย้าย / เอาออก / แก้ยอด)</div>' +
      '<div class="find-list mw-moves">' + (mv.length ? mv.slice(0, MW.more ? 300 : 30).map(mwMoveHtml).join('') : '<div class="empty-list muted">' + (mv.loading ? 'กำลังโหลด…' : 'ไม่มีความเคลื่อนไหว') + '</div>') + '</div>' +
      (mv.length > 30 && !MW.more ? '<button type="button" class="btn small" id="mwMore">ดูเพิ่ม (อีก ' + (mv.length - 30) + ')</button>' : '') +
    '</section>';

  Array.prototype.forEach.call(el.querySelectorAll('[data-mwt]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-mwt'); MW.open[k] = !MW.open[k]; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwr]'), function (b) { b.onclick = function () { MW.range = b.getAttribute('data-mwr'); store('pda_mywh_range', MW.range); MW.more = 0; renderMyWhBody(); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-mwloc]'), function (b) { b.onclick = function () { mwGoCell(b.getAttribute('data-mwloc')); }; });
  if ($('mwMore')) $('mwMore').onclick = function () { MW.more = 1; renderMyWhBody(); };
  if ($('mwMap')) $('mwMap').onclick = function () { mwGoCell(''); };
  if ($('mwFree')) $('mwFree').onclick = function () {
    var fr = whEmptyCells(w);
    openModal('<h3>🟩 ช่องว่างของ ' + esc(whShort(w)) + ' (' + fr.length + ')</h3><p class="small muted">ไม่มีของทั้งในแอปและ Kingdee</p>' +
      '<div class="mw-free">' + fr.map(function (c) { return '<button type="button" class="loc-pill" data-mwfree="' + esc(c) + '">' + esc(c) + '</button>'; }).join(' ') + '</div>' +
      '<div class="actions"><button class="btn" id="mCancel">ปิด</button></div>');
    $('mCancel').onclick = closeModal;
    Array.prototype.forEach.call($('modal').querySelectorAll('[data-mwfree]'), function (b) { b.onclick = function () { closeModal(); mwGoCell(b.getAttribute('data-mwfree')); }; });
  };
  renderMyWhFind(d);
}

// ค้นหาของในคลัง: ยอด Kingdee ของคลังนี้ (ทุกช่อง) + กล่องในแอปที่อยู่ในช่องของคลัง
function renderMyWhFind(d) {
  var el = $('mwFind'); if (!el) return;
  var w = mwPick(), q = String(MW.q || '').trim().toUpperCase();
  if (q.length < 2) { el.innerHTML = '<div class="small muted">พิมพ์อย่างน้อย 2 ตัว</div>'; return; }
  d = d || mwData(w);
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
  var list = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.kq - a.kq; });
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

// เปิดแท็บ Kingdee กรองคลังนี้ (+ เลื่อนไปช่อง แล้วเปิดรายละเอียดช่อง)
function mwGoCell(loc) {
  var w = mwPick();
  if (w) { KDW.wh = w; store('pda_kd_wh', w); kdBinAge.key = null; }
  S.view = 'kd'; store('pda_view', 'kd'); render();
  if (!loc || !LOCATION_SET[loc]) return;
  setTimeout(function () { mapGotoCell(loc); setTimeout(function () { openKdCell(loc); }, 400); }, 500);
}
