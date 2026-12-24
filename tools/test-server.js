// ทดสอบ appscript/code.gs กับบริการ Google จำลองในหน่วยความจำ:  node tools/test-server.js [ไฟล์ code.gs รุ่นเก่า เพื่อเทียบผลการโอน]
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const zlib = require('zlib'), blob = b => ({ getBytes: () => Buffer.from(b), getDataAsString: () => Buffer.from(b).toString('utf8') });
const NOW = path.join(__dirname, '../appscript/code.gs');
function load(srcFile) {
  const sheets = {}, cache = {}, props = {}, st = { reads: 0, cells: 0, locks: 0, files: 0, uid: 0 };
  function range(n, r, c, nr, nc) {
    const me = {
      getValues() { st.reads++; st.cells += nr * nc; const o = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) { const v = (sheets[n][r - 1 + i] || [])[c - 1 + j]; row.push(v === undefined ? '' : v); } o.push(row); } return o; },
      setValues(v) { assert(v.length === nr && v[0].length === nc); v.forEach((row, i) => { while (sheets[n].length < r + i) sheets[n].push([]); row.forEach((x, j) => { sheets[n][r - 1 + i][c - 1 + j] = x; }); }); return me; },
      setValue(v) { return me.setValues([[v]]); }, getValue() { return me.getValues()[0][0]; }, setNumberFormat() { return me; }, getRow() { return r; },
      createTextFinder(t) { const f = { matchEntireCell: () => f, findNext() { for (let i = 0; i < nr; i++) if (String((sheets[n][r - 1 + i] || [])[c - 1]) === t) return range(n, r + i, c, 1, 1); return null; } }; return f; }
    };
    return me;
  }
  const sheet = n => ({ getLastRow: () => sheets[n].length, getMaxRows: () => 1000, getMaxColumns: () => 40, getLastColumn: () => Math.max(0, ...sheets[n].slice(0, 2).map(r => r.length)), setFrozenRows() {}, getRange: (r, c, a, b) => range(n, r, c, a || 1, b || 1), appendRow(r) { sheets[n].push(r.map(x => typeof x === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(x) ? new Date(x.replace(' ', 'T') + (x.length === 16 ? ':00' : '') + '+07:00') : typeof x === 'string' && x[0] === "'" ? x.slice(1) : x)); } });
  const onLock = { fn: null };
  const book = { getSheetByName: n => sheets[n] ? sheet(n) : null, insertSheet: n => { sheets[n] = []; return sheet(n); }, getSpreadsheetTimeZone: () => 'Asia/Bangkok' };
  const lock = () => ({ tryLock: () => { st.locks++; return true; }, waitLock: () => { st.locks++; if (onLock.fn) { const f = onLock.fn; onLock.fn = null; f(); } st.lockReads = st.reads; st.lockCells = st.cells; }, releaseLock() { st.heldReads = st.reads - st.lockReads; st.heldCells = st.cells - st.lockCells; } });
  const file = { getId: () => 'f' + st.files, getUrl: () => 'u', setTrashed() {} };
  const box = { console, Date, SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => book },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in props ? props[k] : null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => k in cache ? cache[k] : null, put: (k, v) => { assert(Buffer.byteLength(v) <= 100000, 'cache > 100KB'); cache[k] = v; }, remove: k => { delete cache[k]; },
      getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, putAll: o => Object.keys(o).forEach(k => { assert(Buffer.byteLength(o[k]) <= 100000, 'cache > 100KB'); cache[k] = o[k]; }) }) },
    LockService: { getScriptLock: lock, getUserLock: lock, getDocumentLock: lock },
    Utilities: { formatDate: (d, tz, p) => { if (p === 'Z') return '+0700'; const t = new Date(d.getTime() + 7 * 3600000).toISOString(); return p === 'yyyy-MM-dd HH:mm:ss' ? t.slice(0, 19).replace('T', ' ') : p === 'yyyy-MM-dd' ? t.slice(0, 10) : p === 'HH' ? t.slice(11, 13) : t.replace(/\W/g, '').slice(0, 14); }, getUuid: () => 'u' + (++st.uid), DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => [...require('crypto').createHash('sha256').update(s).digest()], base64Decode: s => Buffer.from(s, 'base64'), base64Encode: b => Buffer.from(b).toString('base64'), newBlob: b => blob(b), gzip: b => blob(zlib.gzipSync(b.getBytes())), ungzip: b => blob(zlib.gunzipSync(b.getBytes())) },
    DriveApp: { createFolder: () => ({ getId: () => 'd', createFile: () => { st.files++; return file; } }), getFolderById: () => ({ createFile: () => { st.files++; return file; } }) },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => s }) } };
  vm.createContext(box); vm.runInContext(fs.readFileSync(srcFile, 'utf8'), box);
  return { onLock, box, sheets, cache, props, st, get: x => vm.runInContext(x, box),
    call(action, ...args) { const r = JSON.parse(box.doPost({ postData: { contents: JSON.stringify({ action, args, auth: this.auth || '' }) } })); if (!r.ok) throw new Error(r.error); return r.data; } };
}
function rnd(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }
const RS = '2026-12-20 08:00:00', T0 = Date.parse('2026-12-20T01:00:00Z');
function seed(e, s, nLoc, nBox) {
  const r = rnd(s), int = n => Math.floor(r() * n), H = e.get('HEADERS'), C = e.get('COUNT_SCANS_HEADERS');
  const loc = i => 'AA-' + String(1 + Math.floor(i / 60)).padStart(2, '0') + '-' + String(1 + i % 60).padStart(2, '0') + 'A';
  e.props.COUNT_ROUND = JSON.stringify({ start: RS, name: 'รอบทดสอบ' });
  e.sheets.Scans = [H.slice()]; e.sheets.CountScans = [C.slice()]; e.sheets.CountMarks = [['at', 'location', 'done', 'by', 'pass', 'mid']]; e.sheets.CountAdopt = [['at', 'location', 'pass', 'by']];
  const row = (h, o) => h.map(k => o[k] === undefined ? '' : o[k]);
  for (let i = 0; i < nBox; i++) e.sheets.Scans.push(row(H, { scan_id: 's' + i, scanned_at: new Date(T0 + (int(72) - 48) * 3600000), location: loc(int(nLoc)), qr_raw: 'QR' + int(nBox), part_code: 'P' + int(50), lot_no: 'L' + int(9), qty: 1 + int(90), unit: 'PCS', scanned_by: 'สมชาย ใจดี', status: ['active', 'active', 'active', 'out', 'deleted'][int(5)] }));
  for (let i = 0; i < nBox; i++) e.sheets.CountScans.push(row(C, { scan_id: 'c' + i, round_start: RS, count_pass: 1 + int(2), scanned_at: new Date(T0 + 3600000 + int(8) * 3600000), location: loc(int(nLoc)), qr_raw: 'QR' + int(nBox), part_code: 'P' + int(50), qty: 1 + int(90), unit: 'PCS', scanned_by: 'คน' + int(5), status: int(20) ? 'active' : 'deleted' }));
  for (let i = 0; i < nLoc; i += 3) e.sheets.CountMarks.push(['2026-12-20 1' + int(9) + ':00:00', loc(i), 1, 'x', 1, '']);
  for (let i = 0; i < nLoc; i += 7) e.sheets.CountAdopt.push(['2026-12-20 19:00:00', loc(i), 1, 'x']);
}
// ผลสุดท้ายในผัง (ไม่สนลำดับแถว / รหัสต่อท้าย / เวลา)
const mapOf = e => { const H = e.get('HEADERS'), g = (r, h) => r[H.indexOf(h)]; return e.sheets.Scans.slice(1).map(r => [String(g(r, 'scan_id')).split('_')[0], g(r, 'location'), g(r, 'qr_raw'), g(r, 'qty'), g(r, 'status')].join('|')).sort(); };
const active = e => mapOf(e).filter(x => /\|active$/.test(x));
const X = (e, o) => e.call('adminTransferCountToMap', o, 'admin', '4321');

let diff = 0;
for (let s = 1; s <= 25; s++) {
  const one = load(NOW), bat = load(NOW); seed(one, s, 40, 400); seed(bat, s, 40, 400);
  const p1 = X(one, { apply: false }), before = mapOf(one); assert.strictEqual(one.st.locks, 0, 'ดูตัวอย่างต้องไม่ล็อก');
  if (process.argv[2]) {
    const old = load(process.argv[2]); seed(old, s, 40, 400);
    p1.locs.forEach(l => { assert.strictEqual(l.outQty, 0); delete l.outQty; }); const o1 = X(old, { apply: false }); o1.locs.forEach(l => delete l.outQty); assert.deepStrictEqual(p1, o1); X(old, { apply: true }); var oldMap = mapOf(old);
  }
  assert.deepStrictEqual(mapOf(one), before); X(one, { apply: true });
  if (process.argv[2]) assert.deepStrictEqual(mapOf(one), oldMap);
  const todo = X(bat, { apply: false, batch: true }).locs.filter(x => x.add || x.remove).map(x => x.loc);
  for (let i = 0; i < todo.length; i += 7) { X(bat, { apply: true, batch: true, locs: todo.slice(i, i + 7) }); if (i === 7) assert.strictEqual(X(bat, { apply: true, batch: true, locs: todo.slice(i, i + 7) }).changed, 0, 'ส่งชุดเดิมซ้ำต้องไม่เปลี่ยนอะไร'); }
  // กล่องที่ "ถูกสแกนเข้าช่องอื่นหลังนับ แต่ช่องนั้นนับแล้วไม่เจอ" จะใส่กลับได้ในการโอนรอบถัดไป (รุ่นเก่าก็เป็นแบบนี้) → เทียบที่จุดนิ่ง
  const settle = e => { let n = 0; while (X(e, { apply: true, batch: true }).changed) assert(++n < 4, 'ต้องนิ่งใน 3 รอบ'); return n; };
  const d = active(bat).filter(x => active(one).indexOf(x) < 0).concat(active(one).filter(x => active(bat).indexOf(x) < 0)); diff += d.length;
  settle(bat); settle(one);
  assert.deepStrictEqual(active(bat), active(one), 'แบ่งชุด = โอนครั้งเดียว');
}
console.log('PASS โอนยอด 25 ชุดข้อมูล' + (process.argv[2] ? ' (ตรงกับรุ่นเก่า)' : '') + ' · ต่างกันก่อนนิ่ง ' + diff + ' กล่อง');

{ // โอนเข้าผังต้องหักยอดที่ตัดออกหลังนับ
  const L = 'AA-01-01A', T = 'AA-01-02A', mk = () => { const e = load(NOW); seed(e, 1, 1, 0); e.sheets.CountMarks.length = 1; e.sheets.CountAdopt.length = 1; const C = e.get('COUNT_SCANS_HEADERS'), H = e.get('HEADERS');
    const c = (id, qr, qty, o) => e.sheets.CountScans.push(C.map(h => (Object.assign({ scan_id: id, round_start: RS, count_pass: 1, scanned_at: new Date(T0), location: L, qr_raw: qr, part_code: 'P1', lot_no: 'L1', qty, unit: 'EA', scanned_by: 'ก', status: 'active' }, o))[h] ?? ''));
    c('a', 'QA', 100); c('b', 'QB', 40); c('d', 'QD', 60);
    e.sheets.Scans.push(H.map(h => ({ scan_id: 'old', scanned_at: new Date(T0 - 864e5), location: T, qr_raw: 'QB', part_code: 'P1', lot_no: 'L1', qty: 40, status: 'active' })[h] ?? ''));
    e.c = c; e.on = () => e.sheets.Scans.slice(1).map(r => o2(H, r)).filter(r => r.status === 'active').map(r => r.location + ':' + r.qr_raw + ':' + r.qty).sort(); return e; };
  const o2 = (H, r) => Object.fromEntries(H.map((h, i) => [h, r[i]])), out = (e, id, qty, qr, loc) => e.call('saveCountOuts', [{ id, loc: loc || L, part: 'P1', lot: 'L1', qty, unit: 'EA', qr: qr || '' }], 'ก');
  for (const batch of [false, true]) {
    const go = e => X(e, { apply: true, batch }); let e = mk();
    out(e, 'o1', 40); out(e, 'o2', 30, 'QA'); // หมดกล่อง QB (จำนวนพอดี) + ตัดบางส่วนของ QA
    const pv = X(e, { apply: false, batch }).locs[0]; assert.deepStrictEqual([pv.cntQty, pv.cntItems, pv.outQty, pv.remove], [130, 2, 70, 1]);
    go(e); assert.deepStrictEqual(e.on(), [L + ':QA:70', L + ':QD:60'], 'QB ที่ขายแล้วต้องไม่ค้างช่องอื่น'); assert.strictEqual(go(e).changed, 0, 'โอนซ้ำไม่เปลี่ยน');
    out(e, 'o3', 10, 'QA'); go(e); assert.deepStrictEqual(e.on(), [L + ':QA:60', L + ':QD:60'], 'ตัดเพิ่มหลังโอน'); assert.strictEqual(go(e).changed, 0);
    e.call('deleteCountOut', 'o1', 'ก'); e.call('deleteCountOut', 'o3', 'ก'); go(e); assert.deepStrictEqual(e.on(), [L + ':QA:70', L + ':QB:40', L + ':QD:60'], 'ยกเลิกตัดออก → กลับมา'); assert.strictEqual(go(e).changed, 0);
    const H = e.get('HEADERS'), a = e.sheets.Scans.find(r => o2(H, r).qr_raw === 'QA' && o2(H, r).status === 'active'); a[H.indexOf('qty')] = 55; out(e, 'o4', 5, 'QA'); go(e); assert(e.on().includes(L + ':QA:55'), 'แก้ในผังแล้ว → ไม่แตะ');
    e = mk(); out(e, 'p1', 150); go(e); assert.strictEqual(e.on().reduce((t, x) => t + Number(x.split(':')[2]), 0) , 50 + (e.on().some(x => x.startsWith(T)) ? 40 : 0), 'ตัดข้ามหลายกล่อง');
    e = mk(); out(e, 'p2', 40); e.c('n', 'QN', 9, { count_pass: 2, scanned_at: new Date(Date.now() + 36e5) }); go(e); assert(e.on().includes(L + ':QN:9'), 'นับซ้ำหลังตัด → ไม่หัก');
    e = mk(); out(e, 'p3', 40, '', T); go(e); assert.deepStrictEqual(e.on().filter(x => x.startsWith(L)).length, 3, 'ตัดที่ช่องอื่นไม่กระทบ');
  }
  console.log('PASS โอนเข้าผังหักยอดที่ตัดออก');
}
{ // ความเคลื่อนไหว Kingdee: ทำผ่าน App หรือ Kingdee
  const e = load(NOW), MH = e.get('KD_MOVE_HEADERS'), LH = e.get('LOG_HEADERS'), at = new Date(), later = new Date(at.getTime() + 1000), F = d => new Date(d.getTime() + 252e5).toISOString().slice(0, 19).replace('T', ' ');
  const L = n => 'AA-01-0' + n + 'A', mv = (loc, d) => [d || at, 'out', 'P1', 'L1', loc, '', 5, 'EA', 'x'];
  e.sheets[e.get('KD_MOVE_SHEET')] = [MH, mv(L(1)), mv(L(2)), mv(L(3)), mv(L(3), later), mv(L(4))];
  const lg = o => LH.map(h => Object.assign({ at, event: 'out', part_code: 'P1', by: 'ก' }, o)[h] ?? '');
  e.sheets[e.get('LOG_SHEET')] = [LH, lg({ location_from: L(1) }), lg({ location_from: L(3), ref: 'KD-AUTO', note: 'x [KD:' + [F(at), L(3), 'P1', 'L1', 5].join('|') + ']' }), lg({ location_from: L(4), note: 'ปรับยอดจากการนับสต๊อก (x) · ครั้งที่ 1' })];
  assert.deepStrictEqual(e.call('getKingdeeMoves', {}).moves.reverse().map(m => m[9]), ['ok', 'kd_only', 'auto', 'kd_only', 'kd_only']);
  console.log('PASS ทำผ่าน App / Kingdee');
}
{ // แคชผัง
  const e = load(NOW); seed(e, 3, 300, 6000);
  const a = e.call('getLocationMap', {}); let n = e.st.reads;
  assert.deepStrictEqual(e.call('getLocationMap', { ver: a.ver }), { same: true, ver: a.ver });
  assert.deepStrictEqual(e.call('getLocationMap', {}), a); assert.strictEqual(e.st.reads, n, 'ไม่เปลี่ยน → ไม่อ่านชีต');
  assert(!('items' in e.call('getLocationMap', { sig: a.sig })));
  assert.deepStrictEqual(e.call('getScansSync', ['s5'], a.ver), { same: true, ver: a.ver });
  X(e, { apply: false }); assert(e.call('getLocationMap', { ver: a.ver }).same, 'ดูตัวอย่างไม่เปลี่ยนเวอร์ชัน');
  e.call('saveScans', [{ scan_id: 'new1', location: 'AA-01-01A', qr_raw: 'NEWQR', part_code: 'P1', qty: 5, scanned_by: 'x' }]);
  const b = e.call('getLocationMap', { ver: a.ver, sig: a.sig }); assert(!b.same && b.items.length === a.items.length + 1, 'บันทึกแล้วต้องเห็นทันที');
  const g = e.call('getScansSync', ['new1', 's5990'], a.ver); assert.deepStrictEqual(g.list.map(x => x.scan_id), ['s5990', 'new1']);
  e.call('outScan', 'new1', 'x', { reason: 'ขาย' }); assert.strictEqual(e.call('getLocationMap', { ver: b.ver }).items.length, a.items.length);
  const big = { t: 'กขค😀abc'.repeat(60000) }; e.box.cachePutBig_('big', big, 60); assert.strictEqual(e.box.cacheGetBig_('big').t, big.t);
  console.log('PASS แคชผัง / รายการล่าสุด');
}
{ // รูป
  const e = load(NOW); seed(e, 3, 10, 50); const ph = (id, sid, x) => Object.assign({ photo_id: id, scan_id: sid, data: 'AAAA', uploaded_by: 'x' }, x);
  const r = e.call('uploadPhotos', [ph('p1', 's1'), ph('p2', 'c1'), ph('p3', 'zz', { loc: 'AA-01-01A', part: 'P1' }), ph('p1', 's1')]);
  assert.deepStrictEqual(r.map(x => x.result), ['saved', 'saved', 'saved', 'exists']); assert.strictEqual(e.st.locks, 0, 'ส่งรูปต้องไม่ใช้ล็อกรวม');
  Object.keys(e.cache).forEach(k => delete e.cache[k]); assert.strictEqual(e.call('uploadPhoto', ph('p1', 's1')).result, 'exists');
  assert.strictEqual(e.st.files, 3); assert.strictEqual(e.sheets.Photos.length, 4); assert(e.sheets.Photos[1][2], 'มี Location');
  assert.deepStrictEqual(e.call('getTimeline', 's1').events.filter(x => x.event === 'photo_add').length, 1);
  e.call('deletePhoto', 'p1', 'x'); assert.deepStrictEqual(e.call('getTimeline', 's1').events.filter(x => /photo/.test(x.event)).map(x => x.event).sort(), ['photo_add', 'photo_delete']);
  e.cache['ph:p9'] = 'busy'; assert(e.call('uploadPhotos', [ph('p9', 's1')])[0].busy);
  console.log('PASS ส่งรูป');
}
{ // บันทึกยอดนับ: เทียบกับรุ่นเก่า + งานที่ทำระหว่างถือล็อก
  const C = load(NOW).get('COUNT_SCANS_HEADERS');
  const strip = e => JSON.stringify(e.sheets.CountScans.map(r => r.filter((x, i) => C[i] !== 'saved_at')));
  let line = '';
  for (let s = 1; s <= 15; s++) {
    const es = [NOW, process.argv[2]].filter(Boolean).map(f => { const e = load(f); seed(e, s, 60, 600); return e; });
    const r = rnd(s + 99), int = n => Math.floor(r() * n);
    for (let b = 0; b < 6; b++) {
      const items = Array.from({ length: 6 }, (_, i) => ({ scan_id: int(6) ? 'n' + b + '_' + i : 'c' + int(600), count_pass: 1 + int(2), scanned_at: new Date(T0 + int(14) * 3600000).toISOString(), location: 'AA-01-' + String(1 + int(60)).padStart(2, '0') + 'A', qr_raw: 'QR' + int(900), part_code: 'P1', qty: int(50), scanned_by: 'คน' + int(6) }));
      const out = es.map(e => e.call('saveCountScans', items, RS, 'x').map(x => [x.scan_id, x.result, x.pass, x.existing && x.existing.scan_id]));
      if (es[1]) assert.deepStrictEqual(out[0], out[1]);
    }
    if (es[1]) assert.strictEqual(strip(es[0]), strip(es[1]));
    line = es.map(e => e.st.heldCells).join(' / รุ่นเก่า ');
  }
  // คนอื่นบันทึก / ลบ ระหว่างที่เรารอล็อก
  const e = load(NOW); seed(e, 5, 20, 100); const it = (id, qr) => ({ scan_id: id, count_pass: 1, scanned_at: new Date(T0).toISOString(), location: 'AA-09-01A', qr_raw: qr, qty: 1, scanned_by: 'x' });
  const st = C.indexOf('status'), row = (id, qr) => C.map(h => ({ scan_id: id, round_start: RS, count_pass: 1, qr_raw: qr, location: 'AA-09-02A', status: 'active' })[h] || '');
  e.onLock.fn = () => e.sheets.CountScans.push(row('other', 'RACE'));
  assert.strictEqual(e.call('saveCountScans', [it('mine', 'RACE')], RS, '')[0].result, 'duplicate', 'ต้องเห็นแถวที่คนอื่นเพิ่งเขียน');
  e.onLock.fn = () => { e.sheets.CountScans[e.sheets.CountScans.length - 1][st] = 'deleted'; };
  assert.strictEqual(e.call('saveCountScans', [it('mine', 'RACE')], RS, '')[0].result, 'saved', 'ตัวซ้ำเพิ่งถูกลบ → บันทึกได้');
  e.onLock.fn = () => e.sheets.CountScans.splice(5, 3);
  assert.strictEqual(e.call('saveCountScans', [it('mine', 'RACE')], RS, '')[0].result, 'exists', 'มีการลบแถว → อ่านใหม่');
  console.log('PASS บันทึกยอดนับ · เซลล์ที่อ่านระหว่างถือล็อก: ' + line);
}
{ // แคชแถว: ทำคำสั่งสุ่มปนกัน แล้วผลจากแคชต้องเท่ากับอ่านชีตใหม่ทั้งหมดทุกก้าว
  const now0 = Date.now; let ahead = 0; Date.now = () => now0() + ahead; // เลื่อนเวลาได้
  const clean = e => { const c = JSON.parse(JSON.stringify(e.cache)); Object.keys(e.cache).forEach(k => /^r[gdsx]:/.test(k) && delete e.cache[k]); return () => { Object.keys(e.cache).forEach(k => delete e.cache[k]); Object.assign(e.cache, c); }; };
  let steps = 0, warm = 0, cold = 0;
  for (let s = 1; s <= 12; s++) {
    const e = load(NOW), old = process.argv[2] ? load(process.argv[2]) : null; seed(e, s, 60, 500);
    const P = e.get('PHOTO_HEADERS'); e.sheets.Photos = [P.slice()];
    for (let i = 0; i < 90; i++) e.sheets.Photos.push(P.map(h => ({ photo_id: 'p' + i, scan_id: 'c' + i * 3, status: i % 9 ? 'active' : 'deleted' })[h] || ''));
    e.sheets.CountScans.slice(1, 60).forEach(r => { r[1] = '2026-11-01 08:00:00'; }); // รอบก่อน
    const r = rnd(s + 7), int = n => Math.floor(r() * n), loc = () => 'AA-01-' + String(1 + int(60)).padStart(2, '0') + 'A', any = () => String(e.sheets.CountScans[1 + int(e.sheets.CountScans.length - 1)][0]);
    const view = () => JSON.parse(JSON.stringify([e.box.getCountScans(RS), e.box.countMarks_({ start: RS })]));
    view();
    for (let i = 0; i < 40; i++) {
      const w = int(12), id = any();
      try {
        if (w < 5) e.call('saveCountScans', Array.from({ length: 1 + int(w ? 6 : 50) }, (_, j) => ({ scan_id: 'z' + s + '_' + i + '_' + j, count_pass: 1, scanned_at: new Date(T0 + 36e5).toISOString(), location: loc(), qr_raw: 'Q' + int(900), qty: int(9), scanned_by: 'ก', note: int(3) ? '' : 'นับ 2×3 · ชำรุด' })), RS, '');
        else if (w === 5) e.call('updateCountQty', id, int(99), 'ข', 'แก้');
        else if (w === 6) e.call('deleteCountScan', id, 'ข', 'ผิด');
        else if (w === 7) e.call('markBinCounted', loc(), int(4) > 0, 'ก', 1 + int(2), 'm' + s + i, 1);
        else if (w === 8) e.call('uploadPhoto', { photo_id: 'n' + s + i, scan_id: id, by: 'ก', uploaded_by: 'ก', mime: 'image/jpeg', data: 'AAAA', loc: 'AA-01-01A', part: 'P' });
        else if (w === 9) e.call('deletePhoto', 'p' + int(90), 'ก', '4321');
        else if (w === 10) e.call('adminEditCountScans', [{ id, qty: int(500) }], 'อ', '4321', 'x');
        else { e.sheets.CountScans.splice(5 + int(50), 1); e.call('saveCountScans', [{ scan_id: 'k' + s + i, scanned_at: new Date(T0).toISOString(), location: loc(), qr_raw: 'K' + i, qty: 1, scanned_by: 'ก' }], RS, ''); } // ลบแถวในชีตด้วยมือ
      } catch (x) { if (!/ไม่พบ|ถูกลบ|กรุณา|ไม่ได้|ไม่ถูกต้อง/.test(x.message)) throw x; }
      let c0 = e.st.cells; const got = view(); warm += e.st.cells - c0; const back = clean(e); c0 = e.st.cells; const want = view(); cold += e.st.cells - c0; back(); steps++;
      assert.deepStrictEqual(got, want, 'แคชไม่ตรงกับชีต ก้าว ' + i + ' คำสั่ง ' + w);
      if (old && i % 10 === 9) { Object.keys(old.cache).forEach(k => delete old.cache[k]); Object.assign(old.sheets, e.sheets); old.props.COUNT_ROUND = e.props.COUNT_ROUND; assert.deepStrictEqual(got, JSON.parse(JSON.stringify([old.box.getCountScans(RS), old.box.countMarks_({ start: RS })])), 'ต้องตรงกับรุ่นเก่า'); }
    }
    // แก้ในชีตด้วยมือ → เห็นหลังครบอายุ
    const q = e.get('COUNT_SCANS_HEADERS').indexOf('qty'), k = e.sheets.CountScans.findIndex(x => x[1] === RS && x[e.get('COUNT_SCANS_HEADERS').indexOf('status')] === 'active'); e.sheets.CountScans[k][q] = 7777;
    ahead += 241000; assert(view()[0].items.some(x => x[4] === 7777), 'ครบอายุต้องเห็นยอดที่แก้ในชีต'); ahead = 0;
  }
  Date.now = now0;
  console.log('PASS แคชแถว ' + steps + ' ก้าว · เซลล์ที่อ่าน ' + warm + ' แทน ' + cold);
}
{ // ตัดออกหลายช่อง
  const e = load(NOW); seed(e, 2, 20, 50); const o = (id, loc, qty) => ({ id, loc, part: 'P1', lot: '', qty, unit: 'PCS', note: 'ขาย' });
  const v0 = e.cache.cver; let s = e.call('saveCountOuts', [o('a', 'AA-01-01A', 3), o('b', 'AA-01-02A', 2.5)], 'ก'); assert.deepStrictEqual(s.outs.map(x => [x[0], x[1], x[4]]), [['a', 'AA-01-01A', 3], ['b', 'AA-01-02A', 2.5]]); assert.notStrictEqual(e.cache.cver, v0);
  Object.keys(e.cache).filter(k => k.startsWith('co:')).forEach(k => delete e.cache[k]);
  assert.strictEqual(e.call('saveCountOuts', [o('a', 'AA-01-01A', 3), o('c', 'AA-01-03A', 1)], 'ก').outs.length, 3, 'ส่งซ้ำไม่บันทึกซ้ำ');
  assert.throws(() => e.call('saveCountOuts', [o('d', 'AA-01-04A', 1), o('e', 'AA-01-05A', 0)], 'ก')); assert.strictEqual(e.call('getCountState').outs.length, 3, 'ผิดช่องเดียว = ไม่บันทึกเลย');
  assert.strictEqual(e.call('saveCountOut', o('f', 'AA-01-04A', 1), 'ก').outs.length, 4, 'แอปรุ่นเก่ายังใช้ได้');
  { // ชีตแปลงเวลาเป็นวันที่ (แถวที่บันทึกก่อนแก้) → ต้องยังอ่านเจอ · Lot ขึ้นต้นด้วย 0 ไม่หาย
    const n = e.sheets.CountOut.length; e.sheets.CountOut.push(['old', new Date(RS.replace(' ', 'T') + '+07:00'), new Date('2026-12-23T09:27:31+07:00'), 'AA-01-06A', 'P1', '', 4, 'EA', '', 'ก', 'ขาย', '', '']); delete e.cache['cs:latest'];
    const x = e.call('getCountState').outs.find(z => z[0] === 'old'); assert(x, 'แถวที่ชีตแปลงเป็นวันที่ต้องอ่านเจอ'); assert.strictEqual(x[6], '2026-12-23 09:27:31');
    assert.strictEqual(e.call('deleteCountOut', 'old', 'ก').outs.some(z => z[0] === 'old'), false, 'ยกเลิกแถวเก่าได้');
    assert(e.sheets.CountOut.slice(1, n).every(r => typeof r[1] === 'string' && typeof r[2] === 'string'), 'แถวใหม่เก็บเป็นข้อความ');
  }
  console.log('PASS ตัดออกหลายช่อง');
}
{ // ซิงก์สถานะเฉพาะที่เปลี่ยน (ใช้โค้ดประกอบจริงจาก js/app.js)
  const src = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'), m = /function countStateMerge\(s\) \{[\s\S]*?\n\}/.exec(src)[0];
  const KD = {}, merge = new Function('KD', m + '; return countStateMerge;')(KD);
  const e = load(NOW); seed(e, 7, 900, 3000); let shown = merge(e.call('getCountSync', '', '', '').state), full = 0, small = 0;
  const same = () => { const now = JSON.parse(JSON.stringify(e.box.getCountState())); ['marks', 'marks2', 'adopt', 'nchk'].forEach(k => assert.deepStrictEqual(shown[k], now[k])); };
  same();
  for (let i = 0; i < 12; i++) {
    const loc = 'AA-' + String(1 + i).padStart(2, '0') + '-05A';
    assert.deepStrictEqual(e.call('markBinCounted', loc, i % 4 !== 3, 'ก', i % 3 ? 1 : 2, 'm' + i, 1), { lite: true });
    if (i === 5) e.call('setCountAdopt', loc, 2, 'ก', '4321');
    Object.keys(e.cache).filter(k => k.startsWith('cs:latest')).forEach(k => delete e.cache[k]);
    if (i === 8) Object.keys(e.cache).filter(k => k.startsWith('st:')).forEach(k => delete e.cache[k]); // แคชหาย → ส่งเต็ม
    const d = e.call('getCountSync', '', '', '', KD.stRaw.sid).state; assert.strictEqual(!!d.delta, i !== 8);
    if (d.delta) small = Math.max(small, JSON.stringify(d).length); else full = JSON.stringify(d).length;
    shown = merge(d); shown.marks.LOCAL = 1; delete shown.marks.LOCAL; same();
  }
  assert.strictEqual(merge({ delta: true, base: 'zzz' }), null);
  console.log('PASS ซิงก์สถานะ · เต็ม ' + full + ' ไบต์ → เฉพาะที่เปลี่ยน ' + small + ' ไบต์');
}
{ // ผู้ตรวจกด "ตรวจแล้ว" ที่หมายเหตุ
  const e = load(NOW); seed(e, 4, 20, 60); const C = e.get('COUNT_SCANS_HEADERS'), rows = e.sheets.CountScans, at = k => C.indexOf(k);
  const r = rows.slice(1).find(x => x[at('round_start')] === RS && x[at('status')] !== 'deleted'), id = r[at('scan_id')]; r[at('note')] = 'NG · นับ 2×5'; r[at('scanned_by')] = 'สมชาย';
  const chk = (...a) => e.call('saveNoteCheck', ...a);
  assert.throws(() => chk(id, 'แก้ไขแล้ว', '', 'สมชาย'), /ตัวเอง/); assert.throws(() => chk('ไม่มี', 'x', '', 'ก'), /ไม่พบ/); assert.throws(() => chk(id, 'x', '', ''), /ชื่อ/);
  const v0 = e.cache.cver, s = chk(id, 'แก้ไขแล้ว', 'คัดออก', 'หัวหน้า'); assert.deepStrictEqual(s.nchk[id].slice(0, 4), ['NG', 'แก้ไขแล้ว', 'คัดออก', 'หัวหน้า']); assert.notStrictEqual(e.cache.cver, v0);
  assert.deepStrictEqual(e.call('getCountSync', '', '', '').state.nchk, s.nchk);
  assert.throws(() => chk(id, '', '', 'ก'), /ยกเลิกได้เฉพาะ/); assert.deepStrictEqual(chk(id, '', '', 'หัวหน้า').nchk, {});
  assert(chk(id, 'ไม่พบปัญหา', '', 'สมชาย', '4321').nchk[id], 'แอดมินตรวจได้'); assert.deepStrictEqual(e.call('setCountRound', { start: '2026-12-21 08:00' }, 'a').nchk, {}, 'รอบใหม่เริ่มว่าง');
  console.log('PASS ตรวจหมายเหตุ');
}
{ // Cycle count: แจกงาน → นับ (ไม่เห็นยอด) → นับซ้ำ → สาเหตุ → KPI
  const e = load(NOW), PIN = '4321', W1 = 'Raw Material Warehouse', W2 = 'Purchased parts warehouse';
  let now = Date.parse('2026-12-23T08:05:00+07:00'); // พุธ
  e.box.Date = class extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
  const inv = []; for (let i = 0; i < 120; i++) for (let l = 0; l < 2; l++) inv.push({ partCode: 'P' + String(i).padStart(3, '0'), partName: 'n' + i, warehouse: i < 52 ? W1 : W2, storage: 'AA-01-' + String(i % 30 + 1).padStart(2, '0') + 'A', unit: i < 10 ? 'KG' : 'EA', onHandQty: 50, lotNumber: 'L' + l });
  // ของที่ไม่มีช่อง: ต้องไม่ถูกแจกให้นับ และคลังที่ไม่มีช่องเลยต้องไม่ขึ้นในหน้ามอบหมาย
  for (let i = 0; i < 30; i++) ['Public area', '', 'HACHI CO., LTD.'].forEach(st => [W1, 'Scrap Warehouse'].forEach(w => inv.push({ partCode: 'X' + i, partName: 'x', warehouse: w, storage: st, unit: 'EA', onHandQty: 5, lotNumber: 'L' })));
  let snap = 0, fetches = 0;
  e.box.UrlFetchApp = { fetch: () => { fetches++; return { getResponseCode: () => 200, getContentText: () => 'window.X = ' + JSON.stringify({ snapshotAt: new Date(now - 60000 + snap).toISOString(), inventory: inv }) + ';' }; } };
  e.box.Utilities.DigestAlgorithm = {}; e.sheets.KingdeeSnap = [['key']]; const poll = () => { snap++; e.get('cycDaily_')(JSON.parse(e.box.UrlFetchApp.fetch().getContentText().slice(11, -1))); };
  e.call('adminImportUsers', ['ก้อย', 'ขวัญ', 'คิม'], 't', PIN);
  const tok = {}; ['ก้อย', 'ขวัญ', 'คิม'].forEach(n => { tok[n] = e.call('userLogin', n, '', 'd', '1234').token; });
  const as = (n, a, ...x) => { e.auth = n ? tok[n] : ''; try { return e.call(a, ...x); } finally { e.auth = ''; } };
  poll(); assert(!e.sheets.CycleTasks, 'ยังไม่เปิดคลัง = ไม่แจก');
  assert.throws(() => e.call('adminSaveCycle', { whs: { [W1]: { on: true, days: 26, owners: [] } } }, 'a', PIN), /ผู้รับผิดชอบ/);
  assert.throws(() => e.call('adminSaveCycle', { w: [50, 30, 30] }, 'a', PIN), /100/); assert.throws(() => e.call('adminSaveCycle', {}, 'a', '1'), /รหัส/);
  let r = e.call('adminSaveCycle', { whs: { [W1]: { on: true, days: 26, owners: ['ก้อย'] }, [W2]: { on: true, days: 17, owners: ['ขวัญ', 'คิม'] } }, tol: 0, tolKg: 1, hol: ['2026-12-25'] }, 'a', PIN);
  assert.strictEqual(r.added, 2 + 4); assert.deepStrictEqual([...e.call('getUserList').users.map(u => u.whs[0])], [W1, W2, W2]);
  assert.deepStrictEqual([...r.whs.map(x => x.wh + ':' + x.n)], [W2 + ':68', W1 + ':52'], 'เฉพาะคลังที่มีช่อง และนับเฉพาะของในช่อง');
  poll(); poll(); assert.strictEqual(e.sheets.CycleTasks.length, 7, 'วันเดียวกันไม่แจกซ้ำ');
  let t = as('ก้อย', 'getCycleTasks').tasks; assert.strictEqual(t.length, 2); assert(t.every(x => !('sys' in x) && !('q' in x) && x.due === '2026-12-23'));
  assert.strictEqual(as('ขวัญ', 'getCycleTasks').tasks.length, 4, 'คลังละ 1 คนต่อวัน'); assert.strictEqual(as('คิม', 'getCycleTasks').tasks.length, 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(as('คิม', 'getCycleTasks').duty)), [{ wh: W2, who: 'ขวัญ' }]); { const x = e.call('getCycleSettings', PIN).whs.find(y => y.wh === W2); assert.deepStrictEqual([x.now.join(), x.next], ['ขวัญ', 'คิม']); }
  assert.throws(() => e.call('saveCycleCounts', [{ id: t[0].id, n: 1, qty: 1 }]), /PIN/);
  const put = (n, id, k, q) => as(n, 'saveCycleCounts', [{ id, n: k, qty: q }], 'd').tasks[0];
  assert(/ก้อย/.test(put('ขวัญ', t[0].id, 1, 100).err)); [-1, '', 'x', null].forEach(q => assert(put('ก้อย', t[0].id, 1, q).err));
  let c = put('ก้อย', t[0].id, 1, 100.9); assert.strictEqual(c.st, 'ok', 'KG ต่าง ≤1% = ตรง'); assert.strictEqual(c.sys, 100);
  c = put('ก้อย', t[1].id, 1, 90); assert.strictEqual(c.st, 'recount'); assert(!('sys' in c), 'รอนับซ้ำต้องไม่เห็นยอด');
  c = put('ก้อย', t[1].id, 1, 90); assert.strictEqual(c.st, 'recount', 'ส่งครั้งที่ 1 ซ้ำ ไม่กลายเป็นนับซ้ำ');
  c = put('ก้อย', t[1].id, 2, 90); assert.strictEqual(c.st, 'diff'); assert.strictEqual(c.sys, 100);
  assert.throws(() => as('ขวัญ', 'saveCycleCause', t[1].id, 'ของอยู่ผิดช่อง', ''), /ก้อย/); assert.throws(() => as('ก้อย', 'saveCycleCause', t[1].id, 'อื่น ๆ', ''), /รายละเอียด/);
  const kv = as('ขวัญ', 'getCycleTasks').tasks; assert.strictEqual(put('ขวัญ', kv[0].id, 1, 99).st, 'recount'); assert.strictEqual(put('ขวัญ', kv[0].id, 2, 100).st, 'ok'); // อีก 3 งานยังไม่ได้นับ
  assert.throws(() => e.call('getCycleKpi', '2026-12'), /PIN/); const K = (n, p) => as(n, 'getCycleKpi', '2026-12', p);
  assert.deepStrictEqual([...K('ก้อย').people.map(p => p.name)], ['ก้อย'], 'พนักงานเห็นเฉพาะตัวเอง'); assert.strictEqual(K('', PIN).people.length, 2);
  let g = K('ขวัญ').people[0]; assert.deepStrictEqual([g.due, g.done, g.tn, g.td, g.over], [1, 1, 4, 1, 0], 'งานวันนี้ที่ยังไม่นับ ยังไม่หักคะแนน');
  now = Date.parse('2026-12-24T07:50:00+07:00'); poll(); assert.strictEqual(e.sheets.CycleTasks.length, 7, 'ก่อน 08:00 ยังเป็นวันทำงานเดิม');
  assert.strictEqual(put('ขวัญ', kv[1].id, 1, 100).st, 'ok'); // กะดึก ยังทันกำหนด
  now = Date.parse('2026-12-24T08:10:00+07:00'); poll(); assert.strictEqual(e.sheets.CycleTasks.length, 13);
  const H = e.get('CYC_HEADERS'), key = x => x[3] + x[4] + x[5]; assert.strictEqual(new Set(e.sheets.CycleTasks.slice(1).map(key)).size, 12, 'วันถัดไปได้รายการใหม่ ไม่ซ้ำ'); assert(H[3] === 'warehouse');
  g = K('ขวัญ').people[0]; assert.deepStrictEqual([g.due, g.done, g.ontime, g.ok, g.over, g.pT, g.pA, g.pF, g.score], [4, 2, 2, 2, 2, 50, 100, 100, 75]);
  assert.strictEqual(as('คิม', 'getCycleTasks').tasks.length, 4, 'วันถัดไปสลับคน'); assert.strictEqual(e.sheets.CycleTasks.slice(7).filter(x => x[3] === W2 && x[9] !== 'คิม').length, 0);
  as('ก้อย', 'saveCycleCause', t[1].id, 'ของอยู่ผิดช่อง', 'x'); g = K('ก้อย').people[0]; assert.deepStrictEqual([g.pT, g.pA, g.pF, g.score], [100, 50, 100, 85]);
  assert.strictEqual(e.call('adminVoidCycle', 'ขวัญ', '2026-12-23', '2026-12-23', 'ลา', 'a', PIN).n, 2); assert.strictEqual(K('ขวัญ').people[0].score, 100);
  r = e.call('adminSaveCycle', { whs: { [W1]: { on: true, days: 26, owners: ['คิม'] }, [W2]: { on: false, days: 17, owners: ['ขวัญ'] } } }, 'a', PIN); assert.strictEqual(r.added, 0); assert.strictEqual(r.moved, 2 + 4);
  assert.strictEqual(as('ก้อย', 'getCycleTasks').tasks.filter(x => x.st === 'open').length, 0); assert.strictEqual(as('คิม', 'getCycleTasks').tasks.filter(x => x.wh === W1).length, 2);
  let n = e.sheets.CycleTasks.length; now = Date.parse('2026-12-25T09:00:00+07:00'); poll(); assert.strictEqual(e.sheets.CycleTasks.length, n, 'วันหยุดบริษัทไม่แจก'); now = Date.parse('2026-12-27T09:00:00+07:00'); poll(); assert.strictEqual(e.sheets.CycleTasks.length, n, 'วันอาทิตย์ไม่แจก');
  now = Date.parse('2026-12-28T13:00:00+07:00'); poll(); assert.strictEqual(e.sheets.CycleTasks.length, n + 2); assert.strictEqual(e.sheets.CycleTasks[n][2], '2026-12-29', 'แจกหลังเที่ยง = ครบกำหนดวันถัดไป');
  for (let d = 0; d < 40; d++) { now += 86400000; poll(); if (d === 20) tok['คิม'] = e.call('userLogin', 'คิม', '1234', 'd').token; as('คิม', 'getCycleTasks').tasks.filter(x => x.st === 'open').forEach(x => put('คิม', x.id, 1, 100)); }
  const seen = new Set(e.sheets.CycleTasks.slice(1).filter(x => x[3] === W1 && /^(ok|closed)$/.test(x[10])).map(key)); assert.strictEqual(seen.size, 52, 'ครบทุกรายการของคลังภายในรอบ');
  assert(e.sheets.CycleTasks.slice(1).every(x => /^AA-01-/.test(x[4])), 'ไม่แจกของที่ไม่มีช่อง');
  { // พบพาร์ทอื่นในช่อง
    ['ก้อย', 'ขวัญ', 'คิม'].forEach(n => { tok[n] = e.call('userLogin', n, '1234', 'd').token; });
    const F = { id: 'f1', wh: W1, loc: 'AA-01-01A', part: 'zz9', name: 'z', lot: 'L', qty: 5, unit: 'EA', kd: 'A05', note: '' }, sc = K('ก้อย').people.map(g => g.score);
    assert.throws(() => e.call('saveCycleFound', F), /PIN/); assert.throws(() => as('ก้อย', 'saveCycleFound', { ...F, part: 'P000' }), /อยู่แล้ว/);
    assert.throws(() => as('ก้อย', 'saveCycleFound', { ...F, qty: 0 }), /จำนวน/); assert.throws(() => as('ก้อย', 'saveCycleFound', { ...F, loc: 'Public area' }), /ช่อง/);
    as('ก้อย', 'saveCycleFound', F); assert.strictEqual(as('ก้อย', 'saveCycleFound', F).part, 'ZZ9'); assert.strictEqual(e.sheets.CycleFound.length, 2, 'ส่งซ้ำไม่เพิ่มแถว');
    assert.strictEqual(as('ก้อย', 'getCycleTasks').found.length, 1); assert.strictEqual(as('คิม', 'getCycleTasks').found.length, 0);
    assert.strictEqual(K('คิม').found.length, 0); assert.strictEqual(e.call('getCycleKpi', '2026-12', PIN).found.length, 1); assert.deepStrictEqual(K('ก้อย').people.map(g => g.score), sc, 'ไม่กระทบคะแนน');
    assert.throws(() => as('คิม', 'saveCycleFoundDone', 'f1', 'อื่น ๆ', 'x'), /แจ้งโดย/); assert.throws(() => as('ก้อย', 'saveCycleFoundDone', 'f1', 'อื่น ๆ', ''), /รายละเอียด/);
    assert.strictEqual(e.call('saveCycleFoundDone', 'f1', 'ย้ายไปช่องที่ถูกแล้ว', '', PIN, 'หน').dby, 'หน'); assert.strictEqual(as('ก้อย', 'getCycleTasks').found.length, 0);
  }
  { // 3 คนสลับวันละคน ข้ามวันหยุดก็ยังได้คิวเท่ากัน · เปลี่ยนคนกลางวัน = ย้ายทั้งคลังให้คนเดียว
    const from = e.sheets.CycleTasks.length; e.call('adminSaveCycle', { whs: { [W2]: { on: true, days: 17, owners: ['ก้อย', 'ขวัญ', 'คิม'] } } }, 'a', PIN);
    for (let d = 0; d < 21; d++) { now += 86400000; poll(); }
    const by = {}; e.sheets.CycleTasks.slice(from).filter(x => x[3] === W2).forEach(x => { (by[x[0]] = by[x[0]] || new Set()).add(x[9]); });
    const seq = Object.keys(by).sort().map(k => { assert.strictEqual(by[k].size, 1, 'คลังละ 1 คนต่อวัน'); return [...by[k]][0]; }), cnt = {}; seq.forEach(n => { cnt[n] = (cnt[n] || 0) + 1; });
    assert(seq.length >= 15 && Object.keys(cnt).length === 3 && Math.max(...Object.values(cnt)) - Math.min(...Object.values(cnt)) <= 1, JSON.stringify(cnt)); seq.forEach((n, i) => assert(!i || n !== seq[i - 1], 'ไม่ซ้ำคนเดิมวันติดกัน'));
    const last = e.sheets.CycleTasks.filter(x => x[3] === W2).pop(), rest = ['ก้อย', 'ขวัญ', 'คิม'].filter(n => n !== last[9]); e.call('adminSaveCycle', { whs: { [W2]: { on: true, days: 17, owners: rest } } }, 'a', PIN);
    const mv = new Set(e.sheets.CycleTasks.filter(x => x[3] === W2 && x[0] === last[0]).map(x => x[9])); assert.strictEqual(mv.size, 1); assert(rest.includes([...mv][0]));
  }
  assert(e.sheets.CycleTasks.slice(1).every(x => x.length === H.length && typeof x[11] === 'string'));
  console.log('PASS Cycle count · แจก ' + (e.sheets.CycleTasks.length - 1) + ' งาน');
}
{ // ความเร็ว (เฉพาะส่วนคำนวณ ไม่รวมเวลาอ่าน/เขียนชีตจริง) + จำนวนครั้งที่เรียก Utilities.formatDate
  [NOW, process.argv[2]].filter(Boolean).forEach(f => { const e = load(f); seed(e, 9, 800, 5000); let n = 0; const o = e.box.Utilities.formatDate; e.box.Utilities.formatDate = (...a) => { n++; return o(...a); };
    const t = Date.now(); X(e, { apply: false }); console.log(path.basename(f) + ': ตัวอย่างโอน 800 ช่อง 5000 กล่อง ' + (Date.now() - t) + ' ms · เรียก formatDate ' + n + ' ครั้ง'); });
}
