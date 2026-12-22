// ทดสอบ appscript/code.gs กับบริการ Google จำลองในหน่วยความจำ:  node tools/test-server.js [ไฟล์ code.gs รุ่นเก่า เพื่อเทียบผลการโอน]
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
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
  const sheet = n => ({ getLastRow: () => sheets[n].length, getMaxRows: () => 1000, getLastColumn: () => Math.max(0, ...sheets[n].slice(0, 2).map(r => r.length)), setFrozenRows() {}, getRange: (r, c, a, b) => range(n, r, c, a || 1, b || 1), appendRow(r) { sheets[n].push(r.map(x => typeof x === 'string' && x[0] === "'" ? x.slice(1) : x)); } });
  const book = { getSheetByName: n => sheets[n] ? sheet(n) : null, insertSheet: n => { sheets[n] = []; return sheet(n); }, getSpreadsheetTimeZone: () => 'Asia/Bangkok' };
  const lock = () => ({ tryLock: () => { st.locks++; return true; }, waitLock: () => { st.locks++; }, releaseLock() {} });
  const file = { getId: () => 'f' + st.files, getUrl: () => 'u', setTrashed() {} };
  const box = { console, Date, SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => book },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in props ? props[k] : null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => k in cache ? cache[k] : null, put: (k, v) => { assert(Buffer.byteLength(v) <= 100000, 'cache > 100KB'); cache[k] = v; }, remove: k => { delete cache[k]; },
      getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, putAll: o => Object.keys(o).forEach(k => { assert(Buffer.byteLength(o[k]) <= 100000, 'cache > 100KB'); cache[k] = o[k]; }) }) },
    LockService: { getScriptLock: lock, getUserLock: lock, getDocumentLock: lock },
    Utilities: { formatDate: (d, tz, p) => { const t = new Date(d.getTime() + 7 * 3600000).toISOString(); return p === 'yyyy-MM-dd HH:mm:ss' ? t.slice(0, 19).replace('T', ' ') : t.replace(/\W/g, '').slice(0, 14); }, getUuid: () => 'u' + (++st.uid), base64Decode: s => ({ length: s.length }), newBlob: () => ({}) },
    DriveApp: { createFolder: () => ({ getId: () => 'd', createFile: () => { st.files++; return file; } }), getFolderById: () => ({ createFile: () => { st.files++; return file; } }) },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => s }) } };
  vm.createContext(box); vm.runInContext(fs.readFileSync(srcFile, 'utf8'), box);
  return { box, sheets, cache, props, st, get: x => vm.runInContext(x, box),
    call(action, ...args) { const r = JSON.parse(box.doPost({ postData: { contents: JSON.stringify({ action, args }) } })); if (!r.ok) throw new Error(r.error); return r.data; } };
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
    assert.deepStrictEqual(p1, X(old, { apply: false })); X(old, { apply: true }); var oldMap = mapOf(old);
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
{ // ความเร็ว (เฉพาะส่วนคำนวณ ไม่รวมเวลาอ่าน/เขียนชีตจริง) + จำนวนครั้งที่เรียก Utilities.formatDate
  [NOW, process.argv[2]].filter(Boolean).forEach(f => { const e = load(f); seed(e, 9, 800, 5000); let n = 0; const o = e.box.Utilities.formatDate; e.box.Utilities.formatDate = (...a) => { n++; return o(...a); };
    const t = Date.now(); X(e, { apply: false }); console.log(path.basename(f) + ': ตัวอย่างโอน 800 ช่อง 5000 กล่อง ' + (Date.now() - t) + ' ms · เรียก formatDate ' + n + ' ครั้ง'); });
}
