/**
 * PDA Location Scan — สแกน QR สินค้า + บันทึก Location (Zebra TN28 / DataWedge)
 * Backend: Google Apps Script + Google Sheets
 *
 * หน้าเว็บ (GitHub Pages) ส่ง POST { action, args: [...] } แบบ text/plain → ตอบ { ok, data } หรือ { ok:false, error }
 */

// ======================= ค่าคงที่ =======================
const SHEET_NAME = 'Scans';
const HEADERS = ['scan_id', 'scanned_at', 'saved_at', 'location', 'qr_raw', 'part_code', 'lot_no', 'qty', 'unit',
                 'pkg_ref', 'scanned_by', 'device', 'status', 'deleted_by', 'deleted_at', 'delete_reason',
                 'qty_original', 'edited_by', 'edited_at', 'edit_note', 'location_original', 'note',
                 'out_by', 'out_at', 'out_reason', 'out_qty', 'out_job'];
// รายการที่ไม่อยู่ใน Location แล้ว: deleted = ลบ (บันทึกผิด) · out = เอาออก (เบิก/ย้ายออกจริง)
function gone_(status) { status = String(status || ''); return status === 'deleted' || status === 'out'; }
// คอลัมน์ที่ต้องเก็บเป็นข้อความ (กันเลข 0 นำหน้าหาย / กัน Sheets แปลงเป็นวันที่หรือตัวเลข)
const TEXT_COLS = ['scan_id', 'location', 'location_original', 'qr_raw', 'part_code', 'lot_no', 'pkg_ref', 'scanned_by', 'device', 'out_by', 'out_job'];
const TZ = 'Asia/Bangkok';
const MAX_BATCH = 50;

// ======================= Web App =======================
const API_ACTIONS = { ping: ping, getTagCountSummary: getTagCountSummary, outScan: outScan, undoOut: undoOut, findLotPkgAt: findLotPkgAt, getOpenJobs: getOpenJobs, saveScans: saveScans, listScans: listScans, deleteScan: deleteScan, updateQty: updateQty, updateLocation: updateLocation, findByQr: findByQr, findSamePkg: findSamePkg, findPackage: findPackage, getScans: getScans, getTimeline: getTimeline, endCountRound: endCountRound, getCellHistory: getCellHistory, getPartPackages: getPartPackages, getLocationMap: getLocationMap, getScansSync: getScansSync, getLocationEvents: getLocationEvents,
  uploadPhoto: uploadPhoto, uploadPhotos: uploadPhotos, getPhoto: getPhoto, getScanPhotos: getScanPhotos, deletePhoto: deletePhoto,
  getCountState: getCountState, getCountSync: getCountSync, getTagActive: getTagActive, getPartKeywords: getPartKeywords, addPartKeywords: addPartKeywords, deletePartKeyword: deletePartKeyword, adminSplitPass: adminSplitPass, adminMoveLocPrefix: adminMoveLocPrefix, adminMoveCountScans: adminMoveCountScans, activateTag: activateTag, deactivateTag: deactivateTag, deactivateTags: deactivateTags, setTagActPhoto: setTagActPhoto, setCountAdopt: setCountAdopt, getTagPrevCount: getTagPrevCount, adminDeleteCountScans: adminDeleteCountScans, adminSetCountNotes: adminSetCountNotes, adminEditCountScans: adminEditCountScans, adminTransferCountToMap: adminTransferCountToMap, adminRestoreXferRemoved: adminRestoreXferRemoved, setCountRound: setCountRound, setRoundTagPrev: setRoundTagPrev, setRoundBlind: setRoundBlind, setRoundPhoto: setRoundPhoto, getCountRoundView: getCountRoundView, setCountBase: setCountBase, markBinCounted: markBinCounted, getKingdeeMoves: getKingdeeMoves, getBinAges: getBinAges, getLotFirstIn: getLotFirstIn, saveCountOut: saveCountOut, saveCountOuts: saveCountOuts, deleteCountOut: deleteCountOut, setRoundSpot: setRoundSpot, saveNoteCheck: saveNoteCheck,
  saveCountScans: saveCountScans, setCountGps: setCountGps, getCountScans: getCountScans, listCountRounds: listCountRounds, deleteCountRound: deleteCountRound, deleteCountScan: deleteCountScan, repairDeletedClosures: repairDeletedClosures, updateCountQty: updateCountQty, fillCountLot: fillCountLot, updateCountNote: updateCountNote, updateCountLocation: updateCountLocation,
  getGeofence: getGeofence, setGeofence: setGeofence,
  getCycleTasks: getCycleTasks, saveCycleCounts: saveCycleCounts, saveCycleCause: saveCycleCause, saveCycleFound: saveCycleFound, saveCycleFoundDone: saveCycleFoundDone, getCycleKpi: getCycleKpi, getCycleSettings: getCycleSettings, adminSaveCycle: adminSaveCycle, adminVoidCycle: adminVoidCycle,
  getUserList: getUserList, userLogin: userLogin, adminListUsers: adminListUsers, adminSaveUser: adminSaveUser, adminDeleteUser: adminDeleteUser, adminSetUsersRequired: adminSetUsersRequired, adminImportUsers: adminImportUsers, adminUserStats: adminUserStats,
  getBarcodeDb: getBarcodeDb, issueTagLabels: issueTagLabels, getTagLabels: getTagLabels, setTagDepts: setTagDepts, getHeights: getHeights, setHeights: setHeights,
  getCountProfile: getCountProfile, saveCountProfile: saveCountProfile, saveCountSample: saveCountSample,
  scrapCreate: scrapCreate, scrapList: scrapList, scrapGet: scrapGet, scrapUpdate: scrapUpdate, scrapSetStatus: scrapSetStatus,
  getSaleTrucks: getSaleTrucks, setSaleTrucks: setSaleTrucks, saveSaleScans: saveSaleScans, listSaleScans: listSaleScans, findSaleByQr: findSaleByQr, deleteSaleScan: deleteSaleScan, updateSaleQty: updateSaleQty,
  scrapDelete: scrapDelete, scrapTimeline: scrapTimeline, scrapShipMany: scrapShipMany, scrapDepartments: scrapDepartments, scrapAddDepartment: scrapAddDepartment };

// ===== รองรับคนนับพร้อมกันเยอะ: เลขเวอร์ชันข้อมูล + แคชผลลัพธ์ (ไม่ต้องอ่านชีตทุกครั้งที่มีคนถาม) =====
const READ_ACTION_RE = /^(get|list|find|ping)/;
// คำสั่งเขียนที่ไม่กระทบข้อมูลนับ (CountScans / CountMarks / CountAdopt / รอบนับ) → ไม่ต้องเปลี่ยนเวอร์ชัน
// (เดิมส่งรูป 1 รูป = ทุกเครื่องต้องดึงข้อมูลนับใหม่หมด → ตอนคนนับเยอะเซิร์ฟเวอร์ทำงานเกินโควตาพร้อมกัน จนบันทึกช้า/ค้าง)
const NO_BUMP_RE = /^(saveCycle|adminSaveCycle|adminVoidCycle|uploadPhoto|deletePhoto|activateTag|deactivateTag|setTagActPhoto|setTagDepts|issueTagLabels|userLogin|adminSaveUser|adminDeleteUser|adminImportUsers|addPartKeywords|deletePartKeyword|setGeofence|saveScans|updateQty|updateLocation|outScan|undoOut|deleteScan|saveSaleScans|deleteSaleScan|updateSaleQty|setSaleTrucks|scrap|adminTransferCountToMap|adminRestoreXferRemoved)/;
function curCountVer_() {
  const c = CacheService.getScriptCache().get('cver');
  return c || PropertiesService.getScriptProperties().getProperty('CNT_VER') || '0';
}
function bumpCountVer_() {
  try {
    const v = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    CacheService.getScriptCache().put('cver', v, 21600);
    PropertiesService.getScriptProperties().setProperty('CNT_VER', v);
  } catch (e) { /* แคชใช้ไม่ได้ชั่วคราว → เครื่องจะดึงเต็มรอบหน้า */ }
}
function cacheGetBig_(key) {
  const cache = CacheService.getScriptCache(), head = cache.get(key);
  if (!head) return null;
  const zip = /z$/.test(head), n = parseInt(head, 10); if (!n) return null;
  const keys = []; for (let i = 0; i < n; i++) keys.push(key + ':' + i);
  const got = cache.getAll(keys) || {}; // ดึงทุกชิ้นในครั้งเดียว
  let txt = '';
  for (let i = 0; i < n; i++) { const part = got[keys[i]]; if (part == null) return null; txt += part; }
  try {
    if (zip) txt = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(txt), 'application/x-gzip')).getDataAsString('UTF-8');
    return JSON.parse(txt);
  } catch (e) { return null; }
}
// แคชจำกัด 100KB "ไบต์" ต่อชิ้น · อักษรไทย/จีน 1 ตัว = 3 ไบต์ → ตัดชิ้นตามไบต์ (ตัดตามจำนวนตัวอักษรแล้วข้อมูลที่มีภาษาไทยเยอะจะเก็บไม่ได้)
function cacheSplit_(txt) {
  const out = [], max = 95000;
  let from = 0, bytes = 0;
  for (let i = 0; i < txt.length; i++) {
    const c = txt.charCodeAt(i), b = c < 128 ? 1 : c < 2048 ? 2 : 3;
    if (bytes + b > max && !(c >= 0xDC00 && c <= 0xDFFF)) { out.push(txt.slice(from, i)); from = i; bytes = 0; } // ไม่ตัดกลางอีโมจิ (surrogate)
    bytes += b;
  }
  out.push(txt.slice(from));
  return out;
}
function cachePutBig_(key, obj, ttl) {
  try {
    const cache = CacheService.getScriptCache(), all = {};
    let txt = JSON.stringify(obj), zip = '';
    if (txt.length > 100000) { // ก้อนใหญ่ → บีบอัด (แคชเก็บได้รวมราว 1,000 ชิ้น ถ้าไม่บีบ ข้อมูลนับ 2MB กินรอบละ 20+ ชิ้น จนของอื่นถูกไล่ออก)
      try { txt = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(txt, 'text/plain')).getBytes()); zip = 'z'; } catch (e) { zip = ''; }
    }
    const parts = cacheSplit_(txt);
    parts.forEach(function (t, i) { all[key + ':' + i] = t; });
    cache.putAll(all, ttl);
    cache.put(key, parts.length + zip, ttl);
  } catch (e) { /* ใหญ่เกินแคช → ไม่เก็บ */ }
}
// ===== เลขเวอร์ชันของผัง (ชีต Scans / Log) — ไม่เปลี่ยน = ตอบสั้น ๆ ไม่ต้องอ่านชีต =====
// หมดอายุเองทุก MAP_VER_TTL วินาที → ถ้ามีคนแก้ในชีตด้วยมือ เครื่องจะเห็นภายใน 5 นาที
const MAP_WRITE_RE = /^(saveScans|updateQty|updateLocation|outScan|undoOut|deleteScan|adminTransferCountToMap|adminRestoreXferRemoved)$/;
// ===== สำเนาแถวของชีตที่โตเรื่อย ๆ (CountScans / CountMarks / Photos) ในแคช =====
// อ่านจากชีตจริงแค่แถวที่ต่อท้ายใหม่ + แถวที่ถูกแก้ (rd:) แทนการอ่านทั้งชีตทุกคำขอ (60 คนส่งพร้อมกัน = คอขวดหลัก)
// คำสั่งอื่นที่อาจแก้/ลบแถว → เปลี่ยนรหัสชุด (rg:) = อ่านใหม่ทั้งหมด · แก้ในชีตด้วยมือ → เห็นภายในราว 5 นาที
const ROWS_SHEETS = ['CountScans', 'CountMarks', 'Photos'], ROWS_TTL = 240000;
const ROWS_SAFE_RE = /^(saveCountScans|markBinCounted|setCountAdopt|setRoundSpot|saveNoteCheck|saveCountOuts?|deleteCountOut|updateCountQty|fillCountLot|updateCountNote|deleteCountScan|setCountGps)$/; // แค่ต่อท้าย หรือแจ้งแถวที่แก้เอง (rowsCommit_)
let dirtyRows_ = []; // แถวของ CountScans ที่คำขอนี้แก้แต่ยังไม่ได้แจ้ง
function rowGen_(name) {
  const cache = CacheService.getScriptCache();
  const g = cache.get('rg:' + name), d = g ? cache.get('rd:' + g) : null;
  return d ? { g: g, d: JSON.parse(d) } : rowGenNew_(name);
}
function rowGenNew_(name) {
  const cache = CacheService.getScriptCache(), g = newVer_();
  cache.put('rd:' + g, '[]', 21600); cache.put('rg:' + name, g, 21600);
  return { g: g, d: [] };
}
function rowsReset_(names) {
  dirtyRows_ = [];
  try { SpreadsheetApp.flush(); } catch (e) { /* เขียนไม่ผ่าน → ยังต้องล้าง */ }
  names.forEach(function (n) {
    try { rowGenNew_(n); } catch (e) { try { CacheService.getScriptCache().remove('rg:' + n); } catch (e2) { /* แคชไม่พร้อม */ } }
  });
}
/** แจ้งแถวของ CountScans ที่เพิ่งแก้ (ต้องถือล็อกรวมอยู่) */
function rowsCommit_() {
  if (!dirtyRows_.length) return;
  try {
    SpreadsheetApp.flush();
    const gen = rowGen_('CountScans'), d = gen.d.concat(dirtyRows_);
    if (d.length > 40) rowGenNew_('CountScans'); else CacheService.getScriptCache().put('rd:' + gen.g, JSON.stringify(d), 21600);
    dirtyRows_ = [];
  } catch (e) { rowsReset_(['CountScans']); }
}
/** คืนแถวทั้งชีต (ย่อด้วย proj) · ช่อง i = แถว i + 2 · idOf = รหัสแถว ใช้เช็กว่าไม่มีแถวถูกลบ/แทรก */
function rowSnap_(name, sh, key, width, proj, idOf) {
  const last = sh.getLastRow(); if (last < 2) return [];
  const read = function (from, n) { return sh.getRange(from, 1, n, width).getValues(); };
  let cache = null, gen = null, pk = '', st = null;
  try {
    cache = CacheService.getScriptCache(); gen = rowGen_(name); pk = 'rs:' + name + ':' + gen.g + ':' + key;
    const ptr = cache.get(pk); st = ptr ? cacheGetBig_(ptr) : null;
  } catch (e) { cache = null; }
  if (st) { // ครบอายุ → เครื่องเดียวอ่านใหม่ ที่เหลือใช้ของเดิมไปก่อน (ไม่เกินอีก 1 นาที)
    const age = Date.now() - st.at;
    if (age > ROWS_TTL + 60000) st = null;
    else if (age > ROWS_TTL && !cache.get(pk + ':b')) { try { cache.put(pk + ':b', '1', 60); } catch (e) { /* แคชไม่พร้อม */ } st = null; }
  }
  const n = st ? st.rows.length : 0, fix = st ? gen.d.slice(st.dn) : [];
  let changed = 0;
  if (st && n && last >= n + 1 && fix.length <= 20) {
    const vals = read(n + 1, last - n); // เริ่มจากแถวสุดท้ายที่มีอยู่แล้ว
    if (idOf(vals[0]) === st.tail) {
      for (let i = 1; i < vals.length; i++) st.rows.push(proj(vals[i]));
      st.tail = idOf(vals[vals.length - 1]);
      const seen = {};
      fix.forEach(function (r) { if (seen[r] || r > last) return; seen[r] = 1; st.rows[r - 2] = proj(read(r, 1)[0]); });
      changed = vals.length - 1 + fix.length * 4;
    } else st = null;
  } else st = null;
  if (!st) {
    const vals = read(2, last - 1);
    st = { at: Date.now(), rows: vals.map(proj), tail: idOf(vals[vals.length - 1]) }; changed = 1e9;
  }
  if (cache && changed >= 40) { // ชื่อคีย์ใหม่ทุกครั้ง → หลายเครื่องเขียนพร้อมกันชิ้นข้อมูลไม่ปนกัน
    st.dn = gen.d.length;
    const k = 'rx:' + newVer_();
    cachePutBig_(k, st, 600);
    try { cache.put(pk, k, 600); } catch (e) { /* แคชไม่พร้อม */ }
  }
  return st.rows;
}
const MAP_VER_TTL = 300;
function newVer_() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function mapVer_() {
  const cache = CacheService.getScriptCache();
  let v = cache.get('mver');
  if (!v) { v = newVer_(); try { cache.put('mver', v, MAP_VER_TTL); } catch (e) { /* แคชไม่พร้อม → อ่านชีตตามปกติ */ } }
  return v;
}
function bumpMapVer_() {
  try { SpreadsheetApp.flush(); } catch (e) { /* เขียนชีตไม่ผ่าน → ยังต้องเปลี่ยนเวอร์ชัน */ } // ให้ข้อมูลลงชีตก่อน เครื่องที่เห็นเวอร์ชันใหม่จึงไม่อ่านได้ของเก่า
  try { CacheService.getScriptCache().put('mver', newVer_(), MAP_VER_TTL); } catch (e) { /* แคชไม่พร้อม */ }
}
/** สถานะรอบนับ + sid = รหัสของผลชุดนี้ (เก็บในแคช 'st:' ไว้เทียบส่งเฉพาะช่องที่เปลี่ยน) */
function countStateSid_() {
  const st = getCountState();
  st.sid = newVer_();
  cachePutBig_('st:' + st.sid, st, 300);
  return st;
}
/** สถานะเต็ม ~400KB → ส่งเฉพาะช่องที่เปลี่ยนจากชุดที่เครื่องมี (baseSid) · เทียบไม่ได้ = ส่งเต็ม */
function countStateDelta_(st, baseSid) {
  if (!baseSid || !st.sid) return st;
  const old = String(baseSid) === st.sid ? st : cacheGetBig_('st:' + baseSid);
  if (!old || String((old.round || {}).start || '') !== String((st.round || {}).start || '')) return st;
  const out = {}, big = { marks: 1, marks2: 1, adopt: 1, nchk: 1 };
  Object.keys(st).forEach(function (k) {
    if (!big[k]) { out[k] = st[k]; return; }
    const a = old[k] || {}, b = st[k] || {}, up = {}, rm = [];
    Object.keys(b).forEach(function (l) { if (JSON.stringify(a[l]) !== JSON.stringify(b[l])) up[l] = b[l]; });
    Object.keys(a).forEach(function (l) { if (!(l in b)) rm.push(l); });
    out[k] = { up: up, rm: rm };
  });
  out.delta = true; out.base = String(baseSid);
  return out;
}
/** สถานะรอบนับ (นับเสร็จ / ยึดยอด) ของเวอร์ชันล่าสุด · อ่านชีต marks (เล็ก) · แคชตามเวอร์ชัน + คำนวณไม่ถี่กว่า 2 วิ */
function freshCountState_(ver, have) {
  if (have) return have;
  const c = cacheGetBig_('cs:' + ver); if (c) return c;
  const lo = cacheGetBig_('cs:latest');
  if (lo && lo.st && Date.now() - lo.at < 2000) return lo.st;
  const st = countStateSid_();
  cachePutBig_('cs:' + ver, st, 120); cachePutBig_('cs:latest', { at: Date.now(), ver: ver, st: st }, 60);
  return st;
}
/** รวม getCountState + getCountScans ในคำขอเดียว · ข้อมูลไม่เปลี่ยน (เวอร์ชันเดิม) → ตอบสั้น ๆ ไม่อ่านชีต */
function getCountSync(knownVer, knownSig, baseVer, baseSid) {
  const ver = curCountVer_();
  if (knownVer && String(knownVer) === ver) return { same: true, ver: ver };
  let pay = cacheGetBig_('cc:' + ver), pver = ver;
  if (!pay) {
    // คนถามพร้อมกันหลายเครื่อง: ให้เครื่องแรกคำนวณ ที่เหลือรอแล้วใช้ผลเดียวกัน (ล็อกแยกจากล็อกบันทึกข้อมูล)
    const lock = LockService.getUserLock();
    const got = lock.tryLock(10000);
    try {
      pay = cacheGetBig_('cc:' + ver);
      if (!pay) {
        // มีผลที่เพิ่งคำนวณไม่เกิน 3 วิ → ใช้ไปก่อน (จำกัดการอ่านชีตไม่ให้ถี่เกินไปตอนคนบันทึกรัว ๆ)
        const lt = cacheGetBig_('cc:latest'), cache = CacheService.getScriptCache();
        // มีผลที่เพิ่งคำนวณไม่เกิน 6 วิ หรือมีเครื่องอื่นกำลังคำนวณอยู่ (ผลเก่าไม่เกิน 45 วิ) → ใช้ผลนั้นไปก่อน รอบหน้าค่อยได้ของใหม่
        //  (ไม่ให้หลายเครื่องอ่านชีตทั้งชีตพร้อมกันตอนมีคนบันทึกรัว ๆ — ตัวการหลักที่ทำให้เซิร์ฟเวอร์เต็มโควตา)
        if (lt && lt.at && lt.pay && (Date.now() - lt.at < 6000 || (cache.get('cc:busy') && Date.now() - lt.at < 45000))) { pay = lt.pay; pver = lt.ver; }
        else {
          try { cache.put('cc:busy', '1', 20); } catch (e) { /* แคชไม่พร้อม */ }
          const state = countStateSid_();
          const scans = getCountScans((state.round && state.round.start) || '');
          pay = { state: state, scans: scans };
          cachePutBig_('cc:' + ver, pay, 180);
          cachePutBig_('cc:latest', { at: Date.now(), ver: ver, pay: pay }, 60);
          try { cache.remove('cc:busy'); } catch (e) { /* แคชไม่พร้อม */ }
        }
      }
    } finally { if (got) lock.releaseLock(); }
  }
  const sc = pay.scans || {};
  pay = { state: freshCountState_(ver, pver === ver ? pay.state : null), scans: sc };   // สถานะนับเสร็จ (เล็ก) ใช้ของล่าสุดเสมอ แม้รายการสแกน (ใหญ่) จะเป็นผลที่เพิ่งคำนวณ
  // ตัวเทียบ (COUNT_BASE) อ่านสดทุกครั้ง: สถานะในแคชอาจคำนวณไว้ก่อนแอดมินเปลี่ยนโหมด (แคชได้ถึง 2 นาที) → ทุกเครื่องเด้งกลับโหมดเดิม
  pay.state = Object.assign({}, pay.state, { base: countBase_() });
  pay.state = countStateDelta_(pay.state, baseSid);
  if (knownSig && sc.sig === String(knownSig)) return { ver: pver, state: pay.state, scans: { same: true, sig: sc.sig, roundStart: sc.roundStart } };
  // ส่งเฉพาะแถวที่เปลี่ยน: เครื่องมีข้อมูลของเวอร์ชัน baseVer อยู่แล้ว → เทียบกับผลเวอร์ชันนั้นที่ยังอยู่ในแคช
  if (baseVer && String(baseVer) !== pver) {
    const dk = 'cd:' + baseVer + ':' + pver;
    let dl = cacheGetBig_(dk);
    if (!dl) {
      const old = cacheGetBig_('cc:' + baseVer);
      dl = old && old.scans ? countDelta_(old.scans, sc) : null;
      if (dl) cachePutBig_(dk, dl, 120);
    }
    if (dl && dl.ok) return { ver: pver, state: pay.state, scans: { delta: true, base: String(baseVer), sig: sc.sig, roundStart: sc.roundStart, n: (sc.items || []).length, up: dl.up, rm: dl.rm } };
  }
  return { ver: pver, state: pay.state, scans: sc };
}
/** เทียบรายการนับ 2 เวอร์ชัน (คีย์ = scan_id ช่องที่ 9) → แถวที่เพิ่ม/แก้ + scan_id ที่หายไป · เทียบไม่ได้ → ok:false (ให้ส่งเต็ม) */
function countDelta_(a, b) {
  if (!a || !b || String(a.roundStart || '') !== String(b.roundStart || '')) return { ok: false };
  const oldMap = {}, seen = {}, up = [], rm = [];
  const ai = a.items || [], bi = b.items || [];
  for (let i = 0; i < ai.length; i++) { const id = String(ai[i][8] || ''); if (!id || oldMap[id] !== undefined) return { ok: false }; oldMap[id] = JSON.stringify(ai[i]); }
  for (let i = 0; i < bi.length; i++) {
    const id = String(bi[i][8] || ''); if (!id || seen[id]) return { ok: false };
    seen[id] = 1;
    if (oldMap[id] !== JSON.stringify(bi[i])) up.push(bi[i]);
  }
  Object.keys(oldMap).forEach(function (id) { if (!seen[id]) rm.push(id); });
  if (up.length > bi.length / 2) return { ok: false }; // เปลี่ยนเกินครึ่ง → ส่งเต็มคุ้มกว่า
  return { ok: true, up: up, rm: rm };
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = API_ACTIONS[req.action];
    if (!fn) throw new Error('ไม่รู้จักคำสั่ง: ' + req.action);
    const isRead = READ_ACTION_RE.test(String(req.action)) || /^scrap(List|Get|Timeline|Departments)$/.test(String(req.action)); // ดูข้อมูลอย่างเดียว → ไม่ตรวจพื้นที่/ล็อกอิน
    if (!isRead && req.action !== 'setGeofence') geoGuard_(req.geo); // นอกพื้นที่ปฏิบัติงาน → ไม่รับการบันทึก
    if (!isRead && !/^(userLogin|admin)/.test(String(req.action)) && req.action !== 'setGeofence') userGuard_(req.auth); // บังคับล็อกอิน → ต้องมี token ที่ยังใช้ได้
    const args = Array.isArray(req.args) ? req.args : [];
    reqAuth_ = String(req.auth || '');
    const mapWrite = MAP_WRITE_RE.test(String(req.action)) && !(/^admin/.test(String(req.action)) && !(args[0] && args[0].apply)); // ดูตัวอย่างการโอน = ไม่ได้เขียน
    try { out = { ok: true, data: fn.apply(null, args) }; } finally {
      if (mapWrite) bumpMapVer_();
      if (String(req.action) === 'deletePhoto') rowsReset_(['Photos']);
      else if (!isRead && !ROWS_SAFE_RE.test(String(req.action)) && !NO_BUMP_RE.test(String(req.action))) rowsReset_(ROWS_SHEETS);
      else if (dirtyRows_.length) rowsReset_(['CountScans']); // แก้แล้วเกิดข้อผิดพลาดก่อนแจ้ง
    }
    if (!READ_ACTION_RE.test(String(req.action)) && !NO_BUMP_RE.test(String(req.action))) bumpCountVer_(); // มีการเขียนข้อมูลนับ → เครื่องอื่นรู้ทันทีว่าต้องดึงใหม่
  } catch (err) {
    out = { ok: false, error: (err && err.message) || String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// ======================= พื้นที่ใช้งาน (GPS geofence) =======================
// แอดมินตั้งพิกัด + รัศมี → เครื่องที่อยู่นอกรัศมีใช้แอปไม่ได้ (หน้าเว็บล็อก) และเซิร์ฟเวอร์ไม่รับการบันทึก
// เครื่องส่งตำแหน่งล่าสุดที่อยู่ในพื้นที่ (ไม่เกิน GEO_FIX_MAX_H ชม.) มากับทุกคำสั่ง → ข้อมูลที่ค้างส่งตอนเน็ตหลุดยังส่งตามได้
const GEO_PROP = 'GEOFENCE', GEO_FIX_MAX_H = 4;
function geoCfg_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(GEO_PROP) || 'null') || { on: false }; } catch (e) { return { on: false }; } }
function geoDist_(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = Math.PI / 180, dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
function getGeofence() { const c = geoCfg_(); return { on: !!c.on, lat: c.lat, lng: c.lng, r: c.r, by: c.by || '', at: c.at || '' }; }
function setGeofence(cfg, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  cfg = cfg || {};
  const lat = Number(cfg.lat), lng = Number(cfg.lng), r = Math.round(Number(cfg.r));
  if (cfg.on && !(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && (lat || lng))) throw new Error('พิกัดไม่ถูกต้อง');
  if (cfg.on && !(r >= 30 && r <= 20000)) throw new Error('รัศมีต้องอยู่ระหว่าง 30–20000 เมตร');
  const old = geoCfg_(), keep = !(lat || lng) && (old.lat || old.lng); // ปิดโดยไม่ใส่พิกัด → เก็บพิกัดเดิมไว้
  const c = { on: !!cfg.on, lat: keep ? old.lat : (lat || 0), lng: keep ? old.lng : (lng || 0), r: r || old.r || 300, by: clean_(by, 60), at: fmt_(new Date()) };
  PropertiesService.getScriptProperties().setProperty(GEO_PROP, JSON.stringify(c));
  return getGeofence();
}
function geoGuard_(geo) {
  const c = geoCfg_();
  if (!c.on) return;
  if (geo && String(geo.pin || '') === COUNT_ADMIN_PIN) return; // แอดมินปลดล็อกเครื่องนี้ชั่วคราว
  const lat = geo && Number(geo.lat), lng = geo && Number(geo.lng), acc = geo ? Math.min(Number(geo.acc) || 0, 300) : 0, t = geo ? Number(geo.t) || 0 : 0;
  if (!geo || !isFinite(lat) || !isFinite(lng) || !(lat || lng)) throw new Error('📍 ยังไม่ได้ตรวจตำแหน่ง — เปิดตำแหน่ง (GPS) แล้วลองใหม่');
  if (Date.now() - t > GEO_FIX_MAX_H * 3600000) throw new Error('📍 ตำแหน่งเก่าเกินไป — เปิดแอปในพื้นที่ปฏิบัติงานเพื่อตรวจตำแหน่งใหม่');
  if (geoDist_(lat, lng, c.lat, c.lng) - acc > c.r) throw new Error('📍 อยู่นอกพื้นที่ปฏิบัติงาน — บันทึกไม่ได้');
}

// ======================= ผู้ใช้ (User) =======================
// ทะเบียนผู้ใช้: ชื่อ/รหัสพนักงาน + PIN (เก็บแบบ hash) + สิทธิ์ staff/lead/admin + เปิด/ปิดใช้งาน
// แอดมินเปิด "บังคับล็อกอิน" แล้ว → ต้องเลือกชื่อ + ใส่ PIN ก่อนใช้แอป · เซิร์ฟเวอร์ไม่รับการบันทึกที่ไม่มี token
const USER_SHEET = 'Users';
const USER_HEADERS = ['name', 'pin_hash', 'role', 'active', 'created_at', 'created_by', 'last_at', 'last_device', 'note', 'pin_at', 'whs'];
// whs = คลังที่รับผิดชอบ (หลายคลังคั่นด้วย |) · คลังหนึ่งมีผู้รับผิดชอบได้หลายคน
function userWhs_(v) { return String(v || '').split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x; }); }
function userWhsText_(a) { const seen = {}; return (Array.isArray(a) ? a : userWhs_(a)).map(function (x) { return clean_(x, 80); }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 30).join('|'); }
const USER_ROLES = { staff: 1, lead: 1, admin: 1 };
const USER_TOKEN_DAYS = 30;
function userSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(USER_SHEET);
  if (!sh) sh = ss.insertSheet(USER_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, sh.getMaxRows(), USER_HEADERS.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, USER_HEADERS.length).setValues([USER_HEADERS]);
    sh.setFrozenRows(1);
  } else if (sh.getMaxColumns() >= USER_HEADERS.length && !sh.getRange(1, USER_HEADERS.length).getValue()) { // ชีตเดิม → เพิ่มหัวคอลัมน์ที่เพิ่มทีหลัง
    sh.getRange(1, USER_HEADERS.length).setValue(USER_HEADERS[USER_HEADERS.length - 1]);
    sh.getRange(2, USER_HEADERS.length, sh.getMaxRows() - 1, 1).setNumberFormat('@');
  } else if (sh.getMaxColumns() < USER_HEADERS.length) {
    sh.insertColumnsAfter(sh.getMaxColumns(), USER_HEADERS.length - sh.getMaxColumns());
    sh.getRange(1, USER_HEADERS.length).setValue(USER_HEADERS[USER_HEADERS.length - 1]);
  }
  return sh;
}
function userRows_() {
  const sh = userSheet_(), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, USER_HEADERS.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    USER_HEADERS.forEach(function (h, j) { o[h] = r[j] instanceof Date ? fmt_(r[j]) : String(r[j] == null ? '' : r[j]); });
    return o;
  }).filter(function (u) { return u.name; });
}
function userKey_(n) { return String(n || '').trim().toUpperCase(); }
function userFind_(rows, name) { const k = userKey_(name); for (let i = 0; i < rows.length; i++) if (userKey_(rows[i].name) === k) return rows[i]; return null; }
function userSecret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('USER_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('USER_SECRET', s); }
  return s;
}
function userHash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function userPinHash_(name, pin) { return userHash_(userSecret_() + '|pin|' + userKey_(name) + '|' + String(pin)); }
function userToken_(name, role) {
  const exp = Date.now() + USER_TOKEN_DAYS * 86400000, body = userKey_(name) + '|' + exp;
  return body + '|' + userHash_(userSecret_() + '|tok|' + body).slice(0, 32);
}
function usersRequired_() { return PropertiesService.getScriptProperties().getProperty('USERS_REQUIRED') === '1'; }
function userPub_(u) { return { name: u.name, role: u.role || 'staff', active: u.active !== '0', has_pin: !!u.pin_hash, created_at: u.created_at, created_by: u.created_by, last_at: u.last_at, last_device: u.last_device, note: u.note, whs: userWhs_(u.whs) }; }
function userActiveMap_() { // ชื่อ → role (เฉพาะที่เปิดใช้) · แคช 60 วินาที
  const c = CacheService.getScriptCache(), hit = c.get('users_act');
  if (hit) return JSON.parse(hit);
  const m = {};
  userRows_().forEach(function (u) { if (u.active !== '0') m[userKey_(u.name)] = u.role || 'staff'; });
  c.put('users_act', JSON.stringify(m), 60);
  return m;
}
function userCacheClear_() { CacheService.getScriptCache().remove('users_act'); }
function userGuard_(tok) {
  if (!usersRequired_()) return;
  const p = String(tok || '').split('|');
  if (p.length !== 3 || userHash_(userSecret_() + '|tok|' + p[0] + '|' + p[1]).slice(0, 32) !== p[2]) throw new Error('👤 กรุณาเข้าสู่ระบบ (เลือกชื่อ + ใส่ PIN) ก่อนบันทึก');
  if (Number(p[1]) < Date.now()) throw new Error('👤 การเข้าสู่ระบบหมดอายุ — เข้าสู่ระบบใหม่');
  if (!userActiveMap_()[p[0]]) throw new Error('👤 ผู้ใช้นี้ถูกปิดใช้งาน — ติดต่อแอดมิน');
}
function userAdmin_(pin) { if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง'); }

/** รายชื่อสำหรับหน้าเข้าสู่ระบบ (ไม่มี PIN) */
function getUserList() {
  return { required: usersRequired_(), users: userRows_().filter(function (u) { return u.active !== '0'; }).map(function (u) { return { name: u.name, role: u.role || 'staff', has_pin: !!u.pin_hash, whs: userWhs_(u.whs) }; }) };
}
/** เข้าสู่ระบบ: ชื่อ + PIN · ผู้ใช้ที่ยังไม่มี PIN (นำเข้า/รีเซ็ต) → newPin = ตั้ง PIN ครั้งแรก */
function userLogin(name, pin, device, newPin) {
  pin = String(pin == null ? '' : pin).trim(); newPin = String(newPin == null ? '' : newPin).trim();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = userRows_(), u = userFind_(rows, name);
    if (!u) throw new Error('ไม่พบชื่อนี้ในระบบ — ติดต่อแอดมิน');
    if (u.active === '0') throw new Error('ผู้ใช้นี้ถูกปิดใช้งาน — ติดต่อแอดมิน');
    const sh = userSheet_(), col = function (h) { return USER_HEADERS.indexOf(h) + 1; };
    if (!u.pin_hash) {
      if (!/^\d{4,6}$/.test(newPin)) return { need_pin: true };
      sh.getRange(u._row, col('pin_hash')).setValue(userPinHash_(u.name, newPin));
      sh.getRange(u._row, col('pin_at')).setValue(fmt_(new Date()));
    } else if (userPinHash_(u.name, pin || newPin) !== u.pin_hash) throw new Error('PIN ไม่ถูกต้อง'); // รายชื่อในเครื่องเก่า (คิดว่ายังไม่มี PIN) → ใช้ค่าที่พิมพ์ตรวจเป็น PIN
    sh.getRange(u._row, col('last_at')).setValue(fmt_(new Date()));
    sh.getRange(u._row, col('last_device')).setValue(clean_(device, 60));
    return { name: u.name, role: u.role || 'staff', token: userToken_(u.name, u.role), whs: userWhs_(u.whs) };
  } finally { lock.releaseLock(); }
}
function adminListUsers(pin) {
  userAdmin_(pin);
  return { required: usersRequired_(), users: userRows_().map(userPub_) };
}
/** เพิ่ม/แก้ผู้ใช้ · u = {name, role, active, note, pin?, reset_pin?, old_name?, whs?: [คลัง…]} */
function adminSaveUser(u, by, pin) {
  userAdmin_(pin);
  u = u || {};
  const name = clean_(u.name, 60), role = USER_ROLES[u.role] ? u.role : 'staff', newPin = String(u.pin == null ? '' : u.pin).trim();
  if (name.length < 2 || /^0+$/.test(name)) throw new Error('ชื่อต้องมีอย่างน้อย 2 ตัวอักษร');
  if (/^[=+\-@]/.test(name)) throw new Error('ชื่อห้ามขึ้นต้นด้วย = + - @');
  if (newPin && !/^\d{4,6}$/.test(newPin)) throw new Error('PIN ต้องเป็นตัวเลข 4–6 หลัก');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = userRows_(), sh = userSheet_(), col = function (h) { return USER_HEADERS.indexOf(h) + 1; };
    let cur = userFind_(rows, u.old_name || name);
    const dup = userFind_(rows, name);
    if (dup && dup !== cur) throw new Error('มีชื่อ ' + dup.name + ' อยู่แล้ว');
    if (!cur) {
      sh.appendRow([name, newPin ? userPinHash_(name, newPin) : '', role, u.active === false ? '0' : '1', fmt_(new Date()), clean_(by, 60), '', '', clean_(u.note, 200), newPin ? fmt_(new Date()) : '', userWhsText_(u.whs)]);
    } else {
      const renamed = userKey_(cur.name) !== userKey_(name);
      sh.getRange(cur._row, col('name')).setValue(name);
      sh.getRange(cur._row, col('role')).setValue(role);
      sh.getRange(cur._row, col('active')).setValue(u.active === false ? '0' : '1');
      sh.getRange(cur._row, col('note')).setValue(clean_(u.note, 200));
      if (u.whs !== undefined) sh.getRange(cur._row, col('whs')).setValue(userWhsText_(u.whs));
      if (newPin) { sh.getRange(cur._row, col('pin_hash')).setValue(userPinHash_(name, newPin)); sh.getRange(cur._row, col('pin_at')).setValue(fmt_(new Date())); }
      else if (u.reset_pin || renamed) { sh.getRange(cur._row, col('pin_hash')).setValue(''); sh.getRange(cur._row, col('pin_at')).setValue(''); } // PIN ผูกกับชื่อ → เปลี่ยนชื่อต้องตั้ง PIN ใหม่
    }
    userCacheClear_();
    return adminListUsers(pin);
  } finally { lock.releaseLock(); }
}
function adminDeleteUser(name, pin) {
  userAdmin_(pin);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const u = userFind_(userRows_(), name);
    if (u) userSheet_().deleteRow(u._row);
    userCacheClear_();
    return adminListUsers(pin);
  } finally { lock.releaseLock(); }
}
function adminSetUsersRequired(on, pin) {
  userAdmin_(pin);
  if (on && !userRows_().some(function (u) { return u.active !== '0' && u.role === 'admin'; })) throw new Error('ต้องมีผู้ใช้สิทธิ์ "แอดมิน" อย่างน้อย 1 คนก่อนเปิดบังคับล็อกอิน');
  PropertiesService.getScriptProperties().setProperty('USERS_REQUIRED', on ? '1' : '0');
  return adminListUsers(pin);
}
/** นำเข้าชื่อที่เคยใช้ในระบบ (ยังไม่มี PIN → ตั้งเองตอนเข้าสู่ระบบครั้งแรก) */
function adminImportUsers(names, by, pin) {
  userAdmin_(pin);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = userRows_(), seen = {}, add = [];
    rows.forEach(function (u) { seen[userKey_(u.name)] = 1; });
    (Array.isArray(names) ? names : []).slice(0, 1000).forEach(function (n) {
      n = clean_(n, 60); const k = userKey_(n);
      if (n.length < 2 || /^[=+\-@]/.test(n) || seen[k]) return;
      seen[k] = 1; add.push([n, '', 'staff', '1', fmt_(new Date()), clean_(by, 60), '', '', 'นำเข้า', '', '']);
    });
    if (add.length) { const sh = userSheet_(); sh.getRange(sh.getLastRow() + 1, 1, add.length, USER_HEADERS.length).setValues(add); }
    userCacheClear_();
    const out = adminListUsers(pin); out.added = add.length; return out;
  } finally { lock.releaseLock(); }
}
/** สถิติงานต่อคนในช่วงวันที่ (yyyy-MM-dd) + ชื่อที่เคยใช้ในระบบทั้งหมด */
function adminUserStats(from, to, pin) {
  userAdmin_(pin);
  from = String(from || '0000'); to = String(to || '9999') + ' 99';
  const st = {}, names = {};
  function S(n) { n = String(n || '').trim(); if (!n) return null; names[n] = 1; return st[n] || (st[n] = { name: n, scan: 0, count: 0, edit: 0, del: 0, out: 0, last: '' }); }
  function inR(t) { t = t instanceof Date ? fmt_(t) : String(t || ''); return t && t >= from && t <= to ? t : ''; }
  const sh = sheet_(), n = sh.getLastRow() - 1;
  if (n > 0) {
    const H = function (h) { return HEADERS.indexOf(h); };
    sh.getRange(2, 1, n, HEADERS.length).getValues().forEach(function (r) {
      let t, o;
      o = S(r[H('scanned_by')]); if (o && (t = inR(r[H('scanned_at')]))) { o.scan++; if (t > o.last) o.last = t; }
      o = S(r[H('edited_by')]); if (o && (t = inR(r[H('edited_at')]))) { o.edit++; if (t > o.last) o.last = t; }
      o = S(r[H('deleted_by')]); if (o && (t = inR(r[H('deleted_at')]))) { o.del++; if (t > o.last) o.last = t; }
      o = S(r[H('out_by')]); if (o && (t = inR(r[H('out_at')]))) { o.out++; if (t > o.last) o.last = t; }
    });
  }
  const cs = countScansEnsureCols_(book_().getSheetByName(COUNT_SCANS_SHEET));
  if (cs && cs.getLastRow() > 1) {
    const b = COUNT_SCANS_HEADERS.indexOf('scanned_by'), a = COUNT_SCANS_HEADERS.indexOf('scanned_at');
    cs.getRange(2, 1, cs.getLastRow() - 1, COUNT_SCANS_HEADERS.length).getValues().forEach(function (r) {
      const o = S(r[b]); let t; if (o && (t = inR(r[a]))) { o.count++; if (t > o.last) o.last = t; }
    });
  }
  return { stats: Object.keys(st).map(function (k) { return st[k]; }).filter(function (o) { return o.scan || o.count || o.edit || o.del || o.out; }), names: Object.keys(names).sort() };
}

/** เปิด /exec ในเบราว์เซอร์เพื่อเช็คว่า API ทำงาน */
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: 'PDA Location Scan API', time: new Date().toISOString() }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ======================= เมนูใน Google Sheet =======================
function onOpen() {
  SpreadsheetApp.getUi().createMenu('PDA Scan')
    .addItem('ตั้งค่าเริ่มต้น (สร้างชีต Scans)', 'setupFromMenu')
    .addItem('แชร์รูป Scrap ให้ทุกคนที่มีลิงก์ดูได้', 'shareScrapPhotosFromMenu')
    .addToUi();
}

function setupFromMenu() {
  setup_();
  photoSheet_();
  logSheet_();
  scrapSheet_();
  deptSheet_();
  countScansSheet_();
  const folder = photoFolder_(); // ขอสิทธิ์ Google Drive สำหรับเก็บรูป
  SpreadsheetApp.getUi().alert('พร้อมใช้งาน: ชีต "' + SHEET_NAME + '", "' + PHOTO_SHEET + '" และโฟลเดอร์รูป "' + folder.getName() + '"');
}

// ======================= ชีต =======================
function book_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function setup_() {
  const ss = book_();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
  }
  TEXT_COLS.forEach(function (col) {
    sh.getRange(1, HEADERS.indexOf(col) + 1, sh.getMaxRows(), 1).setNumberFormat('@');
  });
  return sh;
}

function sheet_() {
  const sh = book_().getSheetByName(SHEET_NAME);
  if (!sh || sh.getLastRow() === 0) return setup_();
  // ชีตที่สร้างจากเวอร์ชันเก่า: เติมหัวคอลัมน์ใหม่ต่อท้าย
  if (sh.getLastColumn() < HEADERS.length) sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  return sh;
}

function readAll_(sh) {
  const n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, HEADERS.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    HEADERS.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

// เวลาไทย (UTC+7 ตลอดปี) คำนวณเอง — ไม่เรียก Utilities.formatDate เพราะถูกเรียกหลายหมื่นครั้งต่อคำขอ (ช้ามาก)
function fmt_(d) {
  return d instanceof Date ? new Date(d.getTime() + 25200000).toISOString().slice(0, 19).replace('T', ' ') : String(d || '');
}

// เวลาตามโซนของไฟล์ชีต: ถาม Utilities แค่ชั่วโมงละครั้ง (จำค่าต่างเวลาไว้) ที่เหลือคำนวณเอง — เดิมเรียกทุกแถว ช้าหลายวินาที
const tzOff_ = {};
function fmtTz_(d, tz) {
  const k = tz + '|' + Math.floor(d.getTime() / 3600000);
  if (tzOff_[k] === undefined) {
    const m = /([+-])(\d\d)(\d\d)/.exec(Utilities.formatDate(d, tz, 'Z'));
    if (!m) return Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm:ss');
    tzOff_[k] = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60000;
  }
  return new Date(d.getTime() + tzOff_[k]).toISOString().slice(0, 19).replace('T', ' ');
}

function toClient_(o) {
  return {
    scan_id: String(o.scan_id), scanned_at: fmt_(o.scanned_at), saved_at: fmt_(o.saved_at),
    location: String(o.location), qr_raw: String(o.qr_raw), part_code: String(o.part_code),
    lot_no: String(o.lot_no), qty: o.qty === '' ? '' : Number(o.qty), unit: String(o.unit),
    pkg_ref: String(o.pkg_ref), scanned_by: String(o.scanned_by), device: String(o.device),
    status: String(o.status || 'active'), deleted_by: String(o.deleted_by || ''),
    deleted_at: fmt_(o.deleted_at), delete_reason: String(o.delete_reason || ''),
    qty_original: o.qty_original === '' || o.qty_original == null ? '' : Number(o.qty_original),
    edited_by: String(o.edited_by || ''), edited_at: fmt_(o.edited_at), edit_note: String(o.edit_note || ''),
    location_original: String(o.location_original || ''), note: String(o.note || ''),
    out_by: String(o.out_by || ''), out_at: fmt_(o.out_at), out_reason: String(o.out_reason || ''),
    out_qty: o.out_qty === '' || o.out_qty == null ? '' : Number(o.out_qty), out_job: String(o.out_job || '')
  };
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200);
}

function allowDuplicate_() {
  return PropertiesService.getScriptProperties().getProperty('ALLOW_DUPLICATE_QR') === 'true';
}

/**
 * ตรวจ QR ซ้ำอีกชั้นที่เซิร์ฟเวอร์ (กันเครื่องที่ยังเปิดหน้าเว็บเวอร์ชันเก่า)
 *  - ข้อความเบิ้ล ABCABC → ตัดเหลือ ABC
 *  - ป้าย Warehouse (รหัส*Lot*จำนวน*แพ็กเกจ) ที่มี * เกิน 4 ส่วน = 2 ป้ายติดกัน → ไม่บันทึก
 */
function checkQr_(text) {
  let fixed = false;
  if (text.length >= 6 && text.length % 2 === 0) {
    const h = text.length / 2;
    if (text.slice(0, h) === text.slice(h)) { text = text.slice(0, h); fixed = true; }
  }
  const parts = text.split('*');
  const isQty = function (v) { return String(v || '').trim() !== '' && !isNaN(Number(String(v).replace(/,/g, ''))); };
  if (parts.length > 4 && isQty(parts[2])) {
    return { text: text, fixed: fixed, error: 'QR ผิดรูปแบบ อาจสแกนติดกัน 2 ครั้ง — กรุณาลบแล้วสแกนใหม่' };
  }
  let parsed = null;
  if (parts.length >= 3 && parts.length <= 4 && parts[0] && isQty(parts[2])) {
    const q = Number(String(parts[2]).replace(/,/g, ''));
    parsed = { part_code: parts[0].trim(), lot_no: (parts[1] || '').trim(), qty: q, unit: Math.floor(q) === q ? 'EA' : 'kg', pkg_ref: (parts[3] || '').trim() };
  }
  return { text: text, fixed: fixed, error: '', parsed: parsed };
}

// ======================= API =======================
// บาร์โค้ดสินค้า (EAN บนกล่อง) → รุ่น: อ่านจากชีต "Data Base" ของสเปรดชีต barcode record (ระบบ H9-barcode-record)
// คอลัมน์ MODEL | BARCODE | Multiply | Group · ตั้ง Script property BARCODE_DB_ID เพื่อเปลี่ยนไฟล์ · แคช 30 นาที
const BARCODE_DB_DEFAULT_ID = '1OX5aKM-TuJPJIT_7v3Lq5WcvixxUo3ppt0c17Wqz8iE';
function getBarcodeDb(force) {
  const cache = CacheService.getScriptCache();
  if (!force) { const c = cache.get('bcdb'); if (c) try { return JSON.parse(c); } catch (e) { /* อ่านใหม่ */ } }
  const id = PropertiesService.getScriptProperties().getProperty('BARCODE_DB_ID') || BARCODE_DB_DEFAULT_ID;
  const sh = SpreadsheetApp.openById(id).getSheetByName('Data Base');
  if (!sh) throw new Error('ไม่พบชีต "Data Base" ในไฟล์ barcode record');
  const n = sh.getLastRow(), rows = [];
  if (n >= 2) sh.getRange(2, 1, n - 1, 4).getDisplayValues().forEach(function (r) {
    const model = String(r[0] || '').trim(), bc = String(r[1] || '').trim().replace(/\s+/g, '').replace(/^0+(?=\d)/, '');
    if (model && bc) rows.push([model, bc, Number(r[2]) || 1, String(r[3] || '').trim()]);
  });
  const out = { rows: rows, at: fmt_(new Date()) };
  try { cache.put('bcdb', JSON.stringify(out), 1800); } catch (e) { /* ใหญ่เกินแคช */ }
  return out;
}
function ping() {
  return { time: fmt_(new Date()), allowDuplicate: allowDuplicate_() };
}

/**
 * บันทึกหลายรายการในครั้งเดียว — scan_id สร้างจากเครื่อง จึงส่งซ้ำได้โดยไม่เกิดข้อมูลซ้ำ (idempotent)
 * คืนผลรายตัว: { scan_id, result: 'saved' | 'exists' | 'duplicate', existing? }
 */
function saveScans(items) {
  if (!Array.isArray(items) || !items.length) return [];
  if (items.length > MAX_BATCH) throw new Error('ส่งได้ครั้งละไม่เกิน ' + MAX_BATCH + ' รายการ');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_();
    const rows = readAll_(sh);
    const byId = {}, activeByQr = {};
    rows.forEach(function (r) {
      byId[String(r.scan_id)] = r;
      if (!gone_(r.status)) activeByQr[String(r.qr_raw)] = r;
    });
    const allowDup = allowDuplicate_();
    const now = new Date();
    const results = [], toAppend = [];

    items.forEach(function (it) {
      const id = clean_(it.scan_id, 64);
      const loc = clean_(it.location, 40).toUpperCase();
      const chk = checkQr_(clean_(it.qr_raw, 500));
      const qr = chk.text;
      if (!id || !qr || !loc) { results.push({ scan_id: id, result: 'invalid', error: 'ข้อมูลไม่ครบ (QR / Location)' }); return; }
      if (chk.error) { results.push({ scan_id: id, result: 'invalid', error: chk.error }); return; }
      if (chk.fixed && chk.parsed) Object.assign(it, chk.parsed); // ค่าที่เครื่องแยกมาจากข้อความเบิ้ล → ใช้ค่าที่แยกใหม่
      if (byId[id]) { results.push({ scan_id: id, result: 'exists' }); return; }
      const dup = activeByQr[qr];
      if (dup && !allowDup && !it.allow_dup) { // allow_dup = ผู้สแกนยืนยัน 2 รอบว่าคนละกล่อง (ป้ายเหมือนกัน) → บันทึกชุดซ้ำได้
        results.push({ scan_id: id, result: 'duplicate', existing: toClient_(dup) });
        return;
      }
      const scannedAt = it.scanned_at ? new Date(it.scanned_at) : now;
      const qty = it.qty === '' || it.qty == null || isNaN(Number(it.qty)) ? '' : Number(it.qty);
      const rec = {
        scan_id: id, scanned_at: isNaN(scannedAt.getTime()) ? now : scannedAt, saved_at: now,
        location: loc, qr_raw: qr, part_code: clean_(it.part_code, 80), lot_no: clean_(it.lot_no, 80),
        qty: qty, unit: clean_(it.unit, 10), pkg_ref: clean_(it.pkg_ref, 80),
        scanned_by: clean_(it.scanned_by, 60), device: clean_(it.device, 60),
        status: 'active', deleted_by: '', deleted_at: '', delete_reason: '',
        qty_original: '', edited_by: '', edited_at: '', edit_note: '', location_original: '',
        note: clean_(it.note, 200)
      };
      toAppend.push(HEADERS.map(function (h) { return rec[h]; }));
      byId[id] = rec;
      activeByQr[qr] = rec;
      results.push({ scan_id: id, result: 'saved', record: toClient_(rec) });
    });

    if (toAppend.length) {
      sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, HEADERS.length).setValues(toAppend);
      logEvents_(results.filter(function (r) { return r.result === 'saved'; }).map(function (r) {
        const x = r.record;
        return { scan_id: x.scan_id, event: 'create', part_code: x.part_code, qr_raw: x.qr_raw,
                 location_to: x.location, qty_to: x.qty, unit: x.unit, by: x.scanned_by, at: now, note: [x.device ? 'เครื่อง ' + x.device : '', x.note ? 'หมายเหตุ: ' + x.note : ''].filter(String).join(' · ') };
      }));
      SpreadsheetApp.flush(); // ลงชีตก่อนปล่อยล็อก
    }
    return results;
  } finally {
    lock.releaseLock();
  }
}

/**
 * ดึงรายการ — filter: { date: 'yyyy-MM-dd', location, user, q, includeDeleted, limit }
 */
function listScans(filter) {
  filter = filter || {};
  const limit = Math.min(Number(filter.limit) || 300, filter.export ? 20000 : 2000); // export = ดึงได้มากกว่าหน้าจอ
  const loc = clean_(filter.location, 40).toUpperCase();
  const user = clean_(filter.user, 60).toLowerCase();
  const q = clean_(filter.q, 80).toLowerCase();
  // รหัสสินค้าที่ชื่อ / Specification ใน BOM ตรงกับคำค้น (หน้าเว็บค้นจาก js/bom.js แล้วส่งมา)
  const qParts = {};
  (Array.isArray(filter.qParts) ? filter.qParts.slice(0, 500) : []).forEach(function (c) { qParts[clean_(c, 40)] = 1; });
  // ช่วงวันทำงาน (ตัดวัน 08:00) + กะ: day = เช้า, night = ดึก — ยังรับ filter.date แบบเดิม (= วันทำงานเดียว)
  let from = clean_(filter.dateFrom || filter.date, 10), to = clean_(filter.dateTo || filter.date, 10);
  if (from && to && from > to) { const t = from; from = to; to = t; }
  const shift = filter.shift === 'day' || filter.shift === 'night' ? filter.shift : '';
  const rows = readAll_(sheet_()).map(toClient_);
  const photos = photosByScan_();
  const out = [];
  let total = 0;
  const locs = {}, parts = {}, users = [], lotIdx = {}, lots = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r.scanned_by && users.indexOf(r.scanned_by) < 0) users.push(r.scanned_by); // รายชื่อผู้บันทึกทั้งหมด ล่าสุดก่อน (วนจากท้ายชีต)
    // รายการ Lot ที่มีในระบบ (ล่าสุดก่อน) — ใช้แนะนำตอนพิมพ์ค้นหา: [lot, รหัสสินค้า, จำนวนกล่อง]
    const lotNo = String(r.lot_no || '');
    if (lotNo && !gone_(r.status)) {
      if (lotNo in lotIdx) lots[lotIdx[lotNo]][2]++;
      else if (lots.length < 3000) { lotIdx[lotNo] = lots.length; lots.push([lotNo, r.part_code, 1]); }
    }
    if (!filter.includeDeleted && gone_(r.status)) continue;
    if (from || to || shift) {
      const ws = workShift_(r.scanned_at);
      if (from && ws.date < from) continue;
      if (to && ws.date > to) continue;
      if (shift && ws.shift !== shift) continue;
    }
    if (loc && r.location.indexOf(loc) !== 0) continue;
    if (user && (filter.userExact ? r.scanned_by.toLowerCase() !== user : r.scanned_by.toLowerCase().indexOf(user) < 0)) continue;
    if (q && (r.qr_raw + ' ' + r.part_code + ' ' + r.lot_no).toLowerCase().indexOf(q) < 0 && !(qParts[r.part_code])) continue;
    if (!gone_(r.status)) {
      total++;
      locs[r.location] = 1;
      parts[r.part_code] = 1;
    }
    if (out.length < limit) { r.photos = photos[r.scan_id] || []; out.push(r); }
  }
  return { rows: out, total: total, partCount: Object.keys(parts).length, locationCount: Object.keys(locs).length, users: users.slice(0, 200), lots: lots };
}

/** สรุปต่อ Location สำหรับหน้าผัง: จำนวนกล่องที่ใช้งานอยู่ / สแกนวันนี้ / สแกนล่าสุดเมื่อไหร่ โดยใคร */
function getLocationMap(opt) {
  opt = opt || {};
  let ver = mapVer_();
  if (opt.ver && String(opt.ver) === ver) return { same: true, ver: ver };
  let full = cacheGetBig_('mp:' + ver);
  if (!full && opt.live) { // รีเฟรชอัตโนมัติ: มีคนบันทึกรัว ๆ → ใช้ผลที่คำนวณไม่เกิน 15 วิไปก่อน (รอบหน้าได้ของใหม่)
    const lt = cacheGetBig_('mp:latest');
    if (lt && lt.d && Date.now() - lt.at < 15000) { ver = lt.ver; full = lt.d; }
  }
  if (!full) {
    full = buildLocationMap_();
    cachePutBig_('mp:' + ver, full, MAP_VER_TTL);
    cachePutBig_('mp:latest', { at: Date.now(), ver: ver, d: full }, 30);
  }
  if (opt.ver && String(opt.ver) === ver) return { same: true, ver: ver };
  // รายการกล่องทุกช่อง: ส่งเฉพาะเมื่อเปลี่ยนจากที่เครื่องมีอยู่ (เทียบลายเซ็น) เพื่อประหยัดเน็ต
  const out = { ver: ver, today: full.today, map: full.map, recent: full.recent, actions: full.actions, sig: full.sig };
  if (opt.sig !== full.sig) out.items = full.items;
  return out;
}
function buildLocationMap_() {
  const today = workShift_(fmt_(new Date())).date; // "วันนี้" = วันทำงาน (ตัดวัน 08:00)
  const rows = readAll_(sheet_()).map(toClient_);
  const map = {}, items = [];
  rows.forEach(function (r) {
    if (gone_(r.status) || !r.location) return;
    items.push([r.location, r.part_code, r.lot_no, String(r.scanned_at).slice(0, 16), r.qty, r.unit, r.scanned_by, String(r.edited_at || '').slice(0, 16)].concat(r.note.indexOf(KD_LOT_MARK) >= 0 ? [1] : [])); // ใช้ค้นหาบนผัง + FIFO + เทียบ Kingdee (ตัดผู้ทดสอบ)
    const m = map[r.location] || (map[r.location] = { n: 0, today: 0, last: '', by: '' });
    m.n++;
    const at = r.edited_at > r.scanned_at ? r.edited_at : r.scanned_at;
    if (workShift_(at).date === today) m.today++;
    if (at > m.last) { m.last = at; m.by = r.edited_by && r.edited_at === at ? r.edited_by : r.scanned_by; m.ev = r.edited_at === at ? 'qty' : 'create'; m.part = r.part_code; }
  });
  // ความเคลื่อนไหวล่าสุดจาก Log (รวมการย้ายออก / ลบ ซึ่งไม่เหลือในแถวของ Location เดิม)
  const recent = [];
  readLog_().forEach(function (e) {
    const at = fmt_(e.at), ev = String(e.event), from = String(e.location_from || ''), to = String(e.location_to || '');
    if (!at || ev.indexOf('photo') === 0) return; // แนบ/ลบรูป ไม่นับเป็นการเคลื่อนไหวของของ
    const locs = [];
    if (to) locs.push(to);
    if (from && from !== to) locs.push(from);
    if (!locs.length) return;
    locs.forEach(function (loc) {
      const m = map[loc] || (map[loc] = { n: 0, today: 0, last: '', by: '' });
      if (at >= m.last) { m.last = at; m.by = String(e.by || ''); m.ev = ev === 'move' && loc === from ? 'move_out' : ev; m.part = String(e.part_code || ''); }
    });
    recent.push({ at: at, ev: ev, from: from, to: to, part: String(e.part_code || ''), by: String(e.by || ''), id: String(e.scan_id || '') });
  });
  recent.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  // 10 Action ล่าสุด (บันทึก / ย้าย / แก้ยอด / ลบ) นับย้อนหลังไม่จำกัดวัน — ใช้วาดลูกศรบนผัง
  // Action ที่ช่องเดียวกันติดกัน (เช่น สแกนหลายกล่องลงช่องเดิม) รวมเป็น 1 จุด (n = จำนวน)
  const actions = [];
  for (let i = 0; i < recent.length && actions.length <= 10; i++) {
    const e = recent[i], loc = e.to || e.from, last = actions[actions.length - 1];
    if (last && last.loc === loc && e.ev !== 'move' && last.ev !== 'move') { last.n++; last.first = e.at; continue; }
    if (actions.length === 10) break;
    actions.push({ at: e.at, first: e.at, ev: e.ev, from: e.from, to: e.to, loc: loc, part: e.part, by: e.by, n: 1 });
  }
  const sig = hashStr_(JSON.stringify(items)) + '-' + items.length;
  return { today: today, map: map, recent: recent.slice(0, 30), actions: actions, sig: sig, items: items };
}
// ผลนับที่อาจซ้ำ (กล่องเดียวกันถูกนับ 2 ครั้ง): รหัส + จำนวนเท่ากัน · Lot ไม่ขัดกัน · คนนับต่างกัน หรือกล่องหนึ่งไม่มี Lot
function xferDups_(want) {
  const out = [], used = {};
  for (let i = 0; i < want.length; i++) for (let j = i + 1; j < want.length; j++) {
    const a = want[i], b = want[j];
    if (used[i] || used[j] || String(a.part_code) !== String(b.part_code)) continue;
    if (a.qty === '' || b.qty === '' || a.qty == null || b.qty == null || Number(a.qty) !== Number(b.qty)) continue;
    const la = String(a.lot_no || ''), lb = String(b.lot_no || '');
    if (la && lb && la !== lb) continue;
    const ba = String(a.scanned_by || '').toLowerCase(), bb = String(b.scanned_by || '').toLowerCase();
    if (ba === bb) continue; // คนเดียวกันนับ 2 กล่องเท่ากัน = มักเป็นของจริง 2 กล่อง
    used[i] = used[j] = 1;
    out.push({ part: String(a.part_code), qty: Number(a.qty), unit: String(a.unit || ''), boxes: [a, b].map(function (c) { return { by: String(c.scanned_by || ''), lot: String(c.lot_no || ''), id: String(c.scan_id || '') }; }) });
    if (out.length >= 20) return out;
  }
  return out;
}
function hashStr_(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

/** ลำดับการเคลื่อนไหว (บันทึก / แก้ยอด / ย้าย / ลบ) ของช่วงวันทำงาน + กะ + คน — ใช้เล่นย้อนหลังในหน้าผัง (เก่า → ใหม่) */
function getLocationEvents(filter) {
  filter = filter || {};
  let from = clean_(filter.dateFrom || filter.date, 10), to = clean_(filter.dateTo || filter.date, 10);
  if (from && to && from > to) { const t = from; from = to; to = t; }
  const shift = filter.shift === 'day' || filter.shift === 'night' ? filter.shift : '';
  const user = clean_(filter.user, 60).toLowerCase();
  const out = [];
  readLog_().forEach(function (e) {
    const at = fmt_(e.at), ev = String(e.event);
    if (!at || ev.indexOf('photo') === 0) return;
    const ws = workShift_(at);
    if (from && ws.date < from) return;
    if (to && ws.date > to) return;
    if (shift && ws.shift !== shift) return;
    const by = String(e.by || '');
    if (user && by.toLowerCase() !== user) return;
    const num = function (v) { return v === '' || v == null ? '' : Number(v); };
    out.push({ at: at, ev: ev, from: String(e.location_from || ''), to: String(e.location_to || ''), part: String(e.part_code || ''),
               by: by, qf: num(e.qty_from), qt: num(e.qty_to), unit: String(e.unit || '') });
  });
  out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  return { events: out.slice(0, 5000), total: out.length };
}

// วันทำงานเริ่ม 08:00 ถึง 07:59 ของอีกวัน · กะเช้า 08:00–19:59 · กะดึก 20:00–07:59
const SHIFT_DAY_START = 8, SHIFT_NIGHT_START = 20;
function workShift_(at) {
  const m = String(at).match(/^(\d{4})-(\d\d)-(\d\d) (\d\d)/);
  if (!m) return { date: '', shift: '' };
  const h = Number(m[4]);
  let date = m[1] + '-' + m[2] + '-' + m[3];
  if (h < SHIFT_DAY_START) {
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1));
    date = d.toISOString().slice(0, 10);
  }
  return { date: date, shift: h >= SHIFT_DAY_START && h < SHIFT_NIGHT_START ? 'day' : 'night' };
}

/** หารายการที่ยังใช้งานอยู่ของ QR นี้ (ใช้ตรวจซ้ำทันทีหลังสแกน ก่อนกดบันทึก) — ไม่พบ = null */
function findByQr(qr) {
  const chk = checkQr_(clean_(qr, 500));
  if (!chk.text) return null;
  const rows = readAll_(sheet_());
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i].qr_raw) === chk.text && !gone_(rows[i].status)) return toClient_(rows[i]);
  }
  return null;
}

/** เลข Package เทียบกัน: ตัด 0 นำหน้า ('0001' = '00001' = '1') */
function pkgKey_(v) { const t = String(v == null ? '' : v).trim().toUpperCase(); return t.replace(/^0+(?=\w)/, ''); }
/**
 * รายการที่ใช้งานอยู่ ซึ่งเป็น รหัส + Lot + Package เดียวกัน แต่ QR ต่างกัน (เช่น ป้ายพิมพ์ใหม่หลังแบ่งกล่อง หรือสแกนกล่องเดิมซ้ำด้วยป้ายใหม่)
 * คืน [] ถ้าไม่มี Package หรือไม่เจอ
 */
function findSamePkg(part, lot, pkg, qr) {
  part = clean_(part, 80).toUpperCase(); lot = clean_(lot, 80); const pk = pkgKey_(clean_(pkg, 80)); qr = clean_(qr, 500);
  if (!part || !pk) return [];
  return readAll_(sheet_()).filter(function (r) {
    return !gone_(r.status) && String(r.part_code).toUpperCase() === part && String(r.lot_no) === lot &&
      pkgKey_(r.pkg_ref) === pk && String(r.qr_raw) !== qr;
  }).slice(-10).map(toClient_);
}

/**
 * กล่องนี้อยู่ไหน: ป้ายใบเดียวกัน (QR ตรงทั้งใบ) หรือ รหัส + Lot + Package เดียวกัน — ล่าสุดก่อน, สูงสุด 10
 * คืน [{...scan, exact:true|false}]
 */
/** กล่องที่ยังอยู่ในช่องนี้ ที่ Lot + Package ตรงกัน แต่รหัสสินค้าต่างกัน (เตือนก่อนบันทึก — อาจสแกนป้ายผิดกล่อง) */
function findLotPkgAt(loc, lot, pkg, part, qr) {
  loc = clean_(loc, 40).toUpperCase(); lot = clean_(lot, 80); part = clean_(part, 80).toUpperCase(); qr = clean_(qr, 500);
  const pk = pkgKey_(clean_(pkg, 80));
  if (!loc || !lot || !pk) return [];
  return readAll_(sheet_()).filter(function (r) {
    return !gone_(r.status) && String(r.location).toUpperCase() === loc && String(r.lot_no) === lot && pkgKey_(r.pkg_ref) === pk &&
      String(r.part_code).toUpperCase() !== part && String(r.qr_raw) !== qr;
  }).slice(0, 10).map(toClient_);
}

function findPackage(qr, part, lot, pkg) {
  const chk = checkQr_(clean_(qr, 500)), q = chk.text || '';
  part = clean_(part, 80).toUpperCase(); lot = clean_(lot, 80); const pk = pkgKey_(clean_(pkg, 80));
  if (!q && !(part && pk)) return [];
  const out = [], rows = readAll_(sheet_());
  for (let i = rows.length - 1; i >= 0 && out.length < 10; i--) {
    const r = rows[i]; if (gone_(r.status)) continue;
    const exact = !!q && String(r.qr_raw) === q;
    const same = !!pk && String(r.part_code).toUpperCase() === part && String(r.lot_no) === lot && pkgKey_(r.pkg_ref) === pk;
    if (exact || same) { const c = toClient_(r); c.exact = exact; out.push(c); }
  }
  return out;
}

/** ดึงสถานะล่าสุดของหลายรายการ (ให้หน้าสแกนในเครื่องตรงกับชีต: ลบ/ย้าย/แก้ยอดจากเครื่องอื่น) */
function getScans(ids) {
  if (!Array.isArray(ids) || !ids.length) return [];
  const want = {};
  ids.slice(0, 500).forEach(function (id) { want[clean_(id, 64)] = 1; });
  // อ่านคอลัมน์ scan_id ก่อน แล้วอ่านเต็มเฉพาะช่วงแถวที่ต้องใช้ (มักอยู่ท้ายชีต) — ไม่อ่านทั้งชีต
  const sh = sheet_(), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  let lo = 0, hi = 0;
  sh.getRange(2, 1, n, 1).getValues().forEach(function (r, i) { if (want[String(r[0])]) { if (!lo) lo = i + 2; hi = i + 2; } });
  if (!lo) return [];
  return sh.getRange(lo, 1, hi - lo + 1, HEADERS.length).getValues().map(function (r) {
    const o = {}; HEADERS.forEach(function (h, j) { o[h] = r[j]; }); return o;
  }).filter(function (r) { return want[String(r.scan_id)]; }).map(toClient_);
}
/** เหมือน getScans แต่ถ้าผังไม่เปลี่ยนจากเวอร์ชันที่เครื่องมี → { same:true } ไม่อ่านชีต */
function getScansSync(ids, knownVer) {
  const ver = mapVer_();
  if (knownVer && String(knownVer) === ver) return { same: true, ver: ver };
  return { ver: ver, list: getScans(ids) };
}

/**
 * แก้ยอดหลังบันทึก — เก็บยอดเดิมครั้งแรกไว้ใน qty_original + ใคร/เมื่อไร/เหตุผล
 */
function updateQty(scanId, qty, editedBy, note) {
  const id = clean_(scanId, 64), by = clean_(editedBy, 60);
  const n = Number(String(qty).replace(/,/g, ''));
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้แก้ไข');
  if (String(qty).trim() === '' || isNaN(n) || n < 0) throw new Error('ยอดไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const row = readAll_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
    if (gone_(row.status)) throw new Error(String(row.status) === 'out' ? 'รายการนี้เอาออกแล้ว แก้ยอดไม่ได้' : 'รายการนี้ถูกลบแล้ว แก้ยอดไม่ได้');
    const now = new Date();
    const prevQty = row.qty;
    const orig = row.qty_original === '' || row.qty_original == null ? row.qty : row.qty_original;
    row.qty = n; row.qty_original = orig; row.edited_by = by; row.edited_at = now; row.edit_note = clean_(note, 200);
    sh.getRange(row._row, HEADERS.indexOf('qty') + 1).setValue(n);
    const c = HEADERS.indexOf('qty_original') + 1;
    sh.getRange(row._row, c, 1, 4).setValues([[orig, by, now, row.edit_note]]);
    logEvents_([{ scan_id: id, event: 'qty', part_code: row.part_code, qr_raw: row.qr_raw, location_to: row.location,
                  qty_from: prevQty, qty_to: n, unit: row.unit, by: by, at: now, note: row.edit_note }]);
    return toClient_(row);
  } finally {
    lock.releaseLock();
  }
}

/**
 * ย้าย Location หลังบันทึก — เก็บ Location แรกไว้ใน location_original + ใคร/เมื่อไร/เหตุผล
 * อัปเดตคอลัมน์ location ในชีต Photos ของรายการนี้ด้วย
 */
function updateLocation(scanId, location, editedBy, note) {
  const id = clean_(scanId, 64), by = clean_(editedBy, 60);
  const loc = clean_(location, 40).toUpperCase();
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้แก้ไข');
  if (!/^[A-Z0-9][A-Z0-9-]{1,39}$/.test(loc)) throw new Error('Location ไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const row = readAll_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
    if (gone_(row.status)) throw new Error(String(row.status) === 'out' ? 'รายการนี้เอาออกแล้ว ย้าย Location ไม่ได้' : 'รายการนี้ถูกลบแล้ว ย้าย Location ไม่ได้');
    if (String(row.location) === loc) return toClient_(row);
    const now = new Date();
    const prevLoc = String(row.location);
    const orig = String(row.location_original || '') || String(row.location);
    const n = clean_(note, 200);
    row.location = loc; row.location_original = orig; row.edited_by = by; row.edited_at = now; row.edit_note = n;
    sh.getRange(row._row, HEADERS.indexOf('location') + 1).setValue(loc);
    sh.getRange(row._row, HEADERS.indexOf('edited_by') + 1, 1, 4).setValues([[by, now, n, orig]]);
    logEvents_([{ scan_id: id, event: 'move', part_code: row.part_code, qr_raw: row.qr_raw, location_from: prevLoc,
                  location_to: loc, qty_to: row.qty, unit: row.unit, by: by, at: now, note: n }]);
    const ps = book_().getSheetByName(PHOTO_SHEET);
    if (ps) readPhotos_(ps).forEach(function (p) {
      if (String(p.scan_id) === id) ps.getRange(p._row, PHOTO_HEADERS.indexOf('location') + 1).setValue(loc);
    });
    return toClient_(row);
  } finally {
    lock.releaseLock();
  }
}

/**
 * เอาออกจาก Location (เบิกไปผลิต / ย้ายไปคลังอื่น ฯลฯ) — ต่างจากลบ (ลบ = บันทึกผิด)
 * opt: { qty, reason } · qty ว่าง หรือ ≥ ยอดคงเหลือ = เอาออกทั้งกล่อง (status = out) · น้อยกว่า = เอาออกบางส่วน (ลดยอด กล่องยังอยู่)
 */
function outScan(scanId, by, opt) {
  opt = opt || {};
  const id = clean_(scanId, 64);
  by = clean_(by, 60);
  const reason = clean_(opt.reason, 200), job = clean_(opt.job, 60);
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้เอาออก');
  if (!reason) throw new Error('กรุณาเลือกเหตุผล');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const row = readAll_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
    if (String(row.status) === 'out') throw new Error('รายการนี้เอาออกไปแล้ว');
    if (String(row.status) === 'deleted') throw new Error('รายการนี้ถูกลบแล้ว');
    const cur = row.qty === '' || row.qty == null || isNaN(Number(row.qty)) ? null : Number(row.qty);
    const q = opt.qty === '' || opt.qty == null ? null : Number(opt.qty);
    if (q != null && (isNaN(q) || q <= 0)) throw new Error('จำนวนที่เอาออกไม่ถูกต้อง');
    if (q != null && cur != null && q > cur + 1e-9) throw new Error('เอาออกได้ไม่เกินยอดคงเหลือ ' + cur);
    const now = new Date(), set = {};
    const full = q == null || cur == null || q >= cur - 1e-9;
    if (full) {
      Object.assign(set, { status: 'out', out_by: by, out_at: now, out_reason: reason, out_qty: cur == null ? (q == null ? '' : q) : cur, out_job: job });
    } else {
      const left = Math.round((cur - q) * 1000) / 1000;
      Object.assign(set, { qty: left, edited_by: by, edited_at: now, edit_note: 'เอาออก ' + q + ': ' + reason + (job ? ' · Job ' + job : '') });
      if (row.qty_original === '' || row.qty_original == null) set.qty_original = cur;
    }
    Object.keys(set).forEach(function (k) { sh.getRange(row._row, HEADERS.indexOf(k) + 1).setValue(set[k]); row[k] = set[k]; });
    logEvents_([{ scan_id: id, event: full ? 'out' : 'out_part', part_code: row.part_code, qr_raw: row.qr_raw, location_from: row.location,
                  qty_from: cur == null ? '' : cur, qty_to: full ? 0 : row.qty, unit: row.unit, by: by, at: now,
                  note: reason + (job ? ' · Job ' + job : '') + (full ? '' : ' · เอาออก ' + q + ' ' + row.unit), ref: job }]);
    const rec = toClient_(row);
    rec.partial = !full;
    return rec;
  } finally {
    lock.releaseLock();
  }
}

/**
 * ยกเลิกการเอาออก (ทั้งกล่อง) — กล่องกลับเข้า Location เดิม ยอดเดิม · ประวัติการเอาออกยังอยู่ใน Log (out → out_undo)
 * ไม่ได้ถ้า QR เดียวกันถูกเก็บเข้าใหม่ไปแล้ว (จะเป็นกล่องซ้ำ)
 */
function undoOut(scanId, by, reason, pin) {
  const id = clean_(scanId, 64);
  by = clean_(by, 60); reason = clean_(reason, 200);
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อ');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const rows = readAll_(sh);
    const row = rows.filter(function (r) { return String(r.scan_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
    if (String(row.status) !== 'out') throw new Error('รายการนี้ไม่ได้อยู่ในสถานะเอาออก');
    // คนที่เอาออกเองยกเลิกได้เลย · ของคนอื่น (รวมถึงเอาออกอัตโนมัติ) ต้องใช้รหัสแอดมิน
    if (String(row.out_by || '') !== by && String(pin || '') !== COUNT_ADMIN_PIN)
      throw new Error(pin ? 'รหัสแอดมินไม่ถูกต้อง' : 'เอาออกโดย ' + (row.out_by || '-') + ' — ต้องใช้รหัสแอดมินเพื่อยกเลิก');
    const again = rows.filter(function (r) { return String(r.scan_id) !== id && !gone_(r.status) && String(r.qr_raw) === String(row.qr_raw); })[0];
    if (again && !allowDuplicate_()) throw new Error('กล่องนี้ถูกเก็บเข้าใหม่แล้วที่ ' + again.location + ' — ยกเลิกการเอาออกไม่ได้ (จะเป็นกล่องซ้ำ)');
    const now = new Date(), was = { by: String(row.out_by || ''), at: fmt_(row.out_at), reason: String(row.out_reason || ''), job: String(row.out_job || '') };
    const set = { status: 'active', out_by: '', out_at: '', out_reason: '', out_qty: '', out_job: '' };
    Object.keys(set).forEach(function (k) { sh.getRange(row._row, HEADERS.indexOf(k) + 1).setValue(set[k]); row[k] = set[k]; });
    logEvents_([{ scan_id: id, event: 'out_undo', part_code: row.part_code, qr_raw: row.qr_raw, location_to: row.location,
                  qty_to: row.qty, unit: row.unit, by: by, at: now,
                  note: (reason ? reason + ' · ' : '') + 'ยกเลิกการเอาออกของ ' + was.by + ' (' + was.at + ', ' + was.reason + (was.job ? ', Job ' + was.job : '') + ')' }]);
    return toClient_(row);
  } finally {
    lock.releaseLock();
  }
}

/** ลบแบบ soft delete — แถวยังอยู่ในชีต (status = deleted) เพื่อให้ตรวจสอบย้อนหลังได้ */
function deleteScan(scanId, deletedBy, reason) {
  const id = clean_(scanId, 64);
  const by = clean_(deletedBy, 60);
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้ลบ');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const row = readAll_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
    if (String(row.status) === 'deleted') { const o0 = toClient_(row); o0.already = 1; return o0; } // เคยลบไปแล้ว → แอปแจ้งว่าใคร/เมื่อไร
    if (String(row.status) === 'out') throw new Error('รายการนี้เอาออกแล้ว ลบไม่ได้');
    const c = HEADERS.indexOf('status') + 1;
    const now = new Date();
    sh.getRange(row._row, c, 1, 4).setValues([['deleted', by, now, clean_(reason, 200)]]);
    row.status = 'deleted'; row.deleted_by = by; row.deleted_at = now; row.delete_reason = clean_(reason, 200);
    logEvents_([{ scan_id: id, event: 'delete', part_code: row.part_code, qr_raw: row.qr_raw, location_from: row.location,
                  qty_from: row.qty, unit: row.unit, by: by, at: now, note: row.delete_reason }]);
    return toClient_(row);
  } finally {
    lock.releaseLock();
  }
}

// ======================= รูปถ่าย =======================
// เก็บไฟล์ใน Google Drive (โฟลเดอร์ส่วนตัว ไม่เปิดสาธารณะ) + บันทึกรายการในชีต Photos
// หน้าเว็บโหลดรูปผ่าน getPhoto (Apps Script ส่ง base64 กลับ) จึงไม่ต้องแชร์ไฟล์
const PHOTO_SHEET = 'Photos';
const PHOTO_HEADERS = ['photo_id', 'scan_id', 'location', 'part_code', 'file_id', 'file_url', 'uploaded_at', 'uploaded_by',
                       'status', 'deleted_by', 'deleted_at'];
const PHOTO_TEXT_COLS = ['photo_id', 'scan_id', 'location', 'part_code', 'file_id', 'uploaded_by'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function photoSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(PHOTO_SHEET);
  if (!sh) sh = ss.insertSheet(PHOTO_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, PHOTO_HEADERS.length).setValues([PHOTO_HEADERS]);
    sh.setFrozenRows(1);
    PHOTO_TEXT_COLS.forEach(function (col) {
      sh.getRange(1, PHOTO_HEADERS.indexOf(col) + 1, sh.getMaxRows(), 1).setNumberFormat('@');
    });
  }
  return sh;
}

function readPhotos_(sh) {
  const n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, PHOTO_HEADERS.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    PHOTO_HEADERS.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function photosByScan_() {
  const sh = book_().getSheetByName(PHOTO_SHEET);
  const map = {};
  if (!sh) return map;
  readPhotos_(sh).forEach(function (p) {
    if (String(p.status) === 'deleted') return;
    (map[String(p.scan_id)] = map[String(p.scan_id)] || []).push(String(p.photo_id));
  });
  return map;
}

let photoFolderMemo_ = null; // ส่งหลายรูปในคำขอเดียว → เปิดโฟลเดอร์ครั้งเดียว
function photoFolder_() { return photoFolderMemo_ || (photoFolderMemo_ = photoFolderOpen_()); }
function photoFolderOpen_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* โฟลเดอร์ถูกลบ → สร้างใหม่ */ }
  }
  const folder = DriveApp.createFolder('PDA Scan Photos');
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

// หาแถวของ photo_id ด้วย TextFinder (คอลัมน์แรก) — ไม่ต้องอ่านทั้งชีตรูป
function photoFindRow_(sh, id) {
  const last = sh.getLastRow(); if (last < 2 || !id) return 0;
  const c = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return c ? c.getRow() : 0;
}
// หารายการในผังด้วย scan_id แล้วอ่านแถวเดียว
function scanFindById_(scanId) {
  const sh = sheet_(), last = sh.getLastRow(); if (last < 2 || !scanId) return null;
  const c = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(scanId)).matchEntireCell(true).findNext();
  if (!c) return null;
  const row = sh.getRange(c.getRow(), 1, 1, HEADERS.length).getValues()[0], o = {};
  HEADERS.forEach(function (h, i) { o[h] = row[i]; });
  return o;
}
// หารายการนับด้วย scan_id (คอลัมน์แรกของ CountScans) แล้วอ่านแถวเดียว
function countFindById_(scanId) {
  const sh = countScansSheet_(), last = sh.getLastRow(); if (last < 2 || !scanId) return null;
  const c = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(scanId)).matchEntireCell(true).findNext();
  return c ? countRowFull_(sh, c.getRow()) : null;
}
/** p: { photo_id, scan_id, data (base64 ไม่มี prefix), mime, uploaded_by, loc?, part? } — ส่งซ้ำได้ (photo_id เดิมจะไม่สร้างไฟล์ใหม่) */
function uploadPhoto(p) {
  p = p || {};
  const id = clean_(p.photo_id, 64), scanId = clean_(p.scan_id, 64), by = clean_(p.uploaded_by, 60);
  const mime = /^image\/(jpeg|png|webp)$/.test(String(p.mime)) ? String(p.mime) : 'image/jpeg';
  if (!id || !scanId || !p.data) throw new Error('ข้อมูลรูปไม่ครบ');
  const bytes = Utilities.base64Decode(String(p.data));
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('รูปใหญ่เกิน 5MB');

  // ไม่ใช้ล็อกรวม (ล็อกเดียวกับการบันทึกยอดของทุกคน): เพิ่มแถวด้วย appendRow ซึ่งเป็นอะตอมมิก
  // ส่งซ้ำ: เช็กในชีต + แคช 'ph:' (กำลังทำ / เสร็จแล้ว) → เครื่องที่หมดเวลารอแล้วส่งใหม่ไม่ได้รูปซ้ำ
  const cache = CacheService.getScriptCache(), ck = 'ph:' + id, seen = cache.get(ck);
  if (seen === 'done') return { photo_id: id, scan_id: scanId, result: 'exists' };
  if (seen) throw new Error('รูปนี้กำลังบันทึกอยู่ (ไม่ว่าง) — ระบบจะลองใหม่เอง');
  try { cache.put(ck, 'busy', 90); } catch (e) { /* แคชไม่พร้อม */ }
  try {
    const res = uploadPhotoRun_(id, scanId, by, mime, bytes, p);
    try { cache.put(ck, 'done', 21600); } catch (e) { /* แคชไม่พร้อม */ }
    return res;
  } catch (e) { try { cache.remove(ck); } catch (e2) { /* แคชไม่พร้อม */ } throw e; }
}
function uploadPhotoRun_(id, scanId, by, mime, bytes, p) {
  const sh = photoSheet_();
  const pre = photoFindRow_(sh, id);
  if (pre) return { photo_id: id, scan_id: String(sh.getRange(pre, 2).getValue()), result: 'exists' };
  const tga = scanId.match(/^TAGACT~([^~]+)~/); // รูปตำแหน่งป้ายกองที่แปะ (Active)
  const emp = tga ? null : scanId.match(/^EMPTY~([^~]+)~(\d+)~/); // รูปยืนยันช่องว่าง (ปิดโดยไม่พบของ)
  // เครื่องส่ง Location / รหัสของรายการมาด้วย → ไม่ต้องอ่านชีต Scans / CountScans ทั้งชีตเพื่อตั้งชื่อไฟล์ (งานหนักที่สุดตอนคนนับเยอะ)
  const hint = (!tga && !emp && p.loc && p.part) ? { location: clean_(p.loc, 40), part_code: clean_(p.part, 60) } : null;
  const scan = (tga || emp || hint) ? null : scanFindById_(scanId);
  const cscan = hint || ((scan || tga || emp) ? null : countFindById_(scanId));
  const sale = (scan || cscan || tga || emp) ? null : saleFind_(scanId); // รูปของรายการนับงานขาย (ขึ้นรถ)
  const pallet = (scan || cscan || sale || tga || emp) ? null : scrapFind_(scanId); // รูปของพาเลท Scrap ใช้ระบบรูปเดียวกัน (scan_id = เลขพาเลท)
  const loc = scan ? String(scan.location) : cscan ? String(cscan.location) : sale ? 'SALE-' + String(sale.truck) : pallet ? 'SCRAP' : tga ? tga[1] : emp ? emp[1] : '';
  const part = scan ? String(scan.part_code) : cscan ? String(cscan.part_code) : sale ? String(sale.part_code) : pallet ? scanId : tga ? 'TAG-ACTIVE' : emp ? 'EMPTY-P' + emp[2] : '';
  const now = new Date();
  const name = [loc || 'NOLOC', (part || 'item').replace(/[\/:*?"<>|]/g, '_').slice(0, 40),
                Utilities.formatDate(now, TZ, 'yyyyMMdd-HHmmss'), id.slice(0, 6)].join('_') + (mime === 'image/png' ? '.png' : '.jpg');
  // รูปพาเลท Scrap → โฟลเดอร์ "Scrap Photos" ที่แชร์ให้ทุกคนที่มีลิงก์ดูได้ (รูปสินค้าจากหน้าสแกนยังเป็นส่วนตัว)
  const file = (pallet ? scrapPhotoFolder_() : photoFolder_()).createFile(Utilities.newBlob(bytes, mime, name));
  if (pallet) scrapShareItem_(file);

  const rec = { photo_id: id, scan_id: scanId, location: loc, part_code: part, file_id: file.getId(), file_url: file.getUrl(),
                uploaded_at: now, uploaded_by: by, status: 'active', deleted_by: '', deleted_at: '' };
  try { sh.appendRow(PHOTO_HEADERS.map(function (h) { return rec[h]; })); }
  catch (e) { try { file.setTrashed(true); } catch (e2) { /* ลบไฟล์ไม่ได้ */ } throw e; }
  // ประวัติการแนบรูปของรายการสแกน: timeline อ่านจากชีต Photos (ไม่เขียน Log ซ้ำ จะได้ไม่ต้องรอล็อก) · พาเลท Scrap ยังเขียน ScrapLog
  if (pallet) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(20000)) { try { scrapLog_([{ pallet_id: scanId, event: 'photo_add', by: by, at: now, ref: id }]); } finally { lock.releaseLock(); } }
  }
  return { photo_id: id, scan_id: scanId, result: 'saved' };
}

/** ส่งหลายรูปในคำขอเดียว (สูงสุด 4) · ลดจำนวนคำขอที่แย่งคิวเซิร์ฟเวอร์กับงานสำคัญ (ส่งยอด / Active / นับเสร็จ)
 *  ผลแยกรายรูป: saved / exists / error (busy = ส่งใหม่ภายหลังได้) / skipped (เกินเวลาที่ให้ต่อคำขอ ยังอยู่ในคิวของเครื่อง) */
function uploadPhotos(list) {
  const items = (Array.isArray(list) ? list : []).slice(0, 4), t0 = Date.now(), out = [];
  items.forEach(function (p) {
    const id = clean_(p && p.photo_id, 64);
    if (Date.now() - t0 > 20000) { out.push({ photo_id: id, result: 'skipped' }); return; }
    try { out.push(uploadPhoto(p)); }
    catch (e) { const m = String(e && e.message || e); out.push({ photo_id: id, result: 'error', error: m, busy: /lock|ล็อก|timed out|Service invoked too many|ไม่ว่าง/i.test(m) }); }
  });
  return out;
}

/** คืนรหัสรูป (ที่ยังไม่ถูกลบ) ของแต่ละ scan_id — ใช้ดูรูปแนบของรายการนับสต๊อก */
function getScanPhotos(scanIds) {
  const want = {};
  (Array.isArray(scanIds) ? scanIds : [scanIds]).slice(0, 200).forEach(function (x) { want[clean_(x, 120)] = 1; });
  const all = photosByScan_(), out = {};
  Object.keys(want).forEach(function (k) {
    if (/^TAGACT~[^~*]+~\*$/.test(k)) { // ค้นรูปป้าย Active ด้วย prefix (ทะเบียนที่ไม่มี photo_sid ติดมา)
      const pre = k.slice(0, -1), ids = [];
      Object.keys(all).forEach(function (sid) { if (sid.indexOf(pre) === 0) Array.prototype.push.apply(ids, all[sid]); });
      if (ids.length) out[k] = ids;
      return;
    }
    if (all[k] && all[k].length) out[k] = all[k];
  });
  return { photos: out };
}

/** คืนรูปเป็น data URL สำหรับแสดงในหน้าเว็บ */
function getPhoto(photoId) {
  const id = clean_(photoId, 64);
  const sh = book_().getSheetByName(PHOTO_SHEET);
  const rn = sh ? photoFindRow_(sh, id) : 0;
  if (!rn) throw new Error('ไม่พบรูป');
  const blob = DriveApp.getFileById(String(sh.getRange(rn, PHOTO_HEADERS.indexOf('file_id') + 1).getValue())).getBlob();
  return { photo_id: id, data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

/** ลบรูป: ทำเครื่องหมายในชีต + ย้ายไฟล์ไปถังขยะ Drive (กู้คืนได้ภายใน 30 วัน) */
function deletePhoto(photoId, deletedBy, pin) {
  const id = clean_(photoId, 64), by = clean_(deletedBy, 60);
  if (!by) throw new Error('กรุณาระบุชื่อผู้ลบ');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = photoSheet_();
    const row = readPhotos_(sh).filter(function (r) { return String(r.photo_id) === id; })[0];
    if (!row) throw new Error('ไม่พบรูป');
    // รูปตำแหน่งป้าย Active: ลบได้เฉพาะเจ้าของที่ลง หรือใส่รหัสแอดมิน
    if (String(row.scan_id).indexOf('TAGACT~') === 0 && String(pin || '') !== COUNT_ADMIN_PIN && String(row.uploaded_by || '') !== by) throw new Error('ลบได้เฉพาะคนที่ลงรูป (' + String(row.uploaded_by || '-') + ') หรือใส่รหัสแอดมิน');
    if (String(row.status) !== 'deleted') {
      sh.getRange(row._row, PHOTO_HEADERS.indexOf('status') + 1, 1, 3).setValues([['deleted', by, new Date()]]);
      try { DriveApp.getFileById(String(row.file_id)).setTrashed(true); } catch (e) { /* ไฟล์หายไปแล้ว */ }
      if (String(row.location) === 'SCRAP') scrapLog_([{ pallet_id: String(row.scan_id), event: 'photo_delete', by: by, at: new Date(), ref: id }]);
      else logEvents_([{ scan_id: String(row.scan_id), event: 'photo_delete', part_code: String(row.part_code), location_to: String(row.location),
                    by: by, at: new Date(), ref: id }]);
    }
    return { photo_id: id, status: 'deleted' };
  } finally {
    lock.releaseLock();
  }
}

// ======================= ประวัติ (Log) =======================
// ทุกการเปลี่ยนแปลงเพิ่ม 1 แถวในชีต Log (เพิ่มอย่างเดียว ไม่แก้ย้อนหลัง) → ใช้ทำ timeline ของแต่ละรายการ
const LOG_SHEET = 'Log';
const LOG_HEADERS = ['log_id', 'at', 'scan_id', 'event', 'part_code', 'qr_raw', 'location_from', 'location_to',
                     'qty_from', 'qty_to', 'unit', 'by', 'note', 'ref'];
const LOG_TEXT_COLS = ['log_id', 'scan_id', 'event', 'part_code', 'qr_raw', 'location_from', 'location_to', 'unit', 'by', 'ref'];

function logSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(LOG_SHEET);
  if (!sh) sh = ss.insertSheet(LOG_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, LOG_HEADERS.length).setValues([LOG_HEADERS]);
    sh.setFrozenRows(1);
    LOG_TEXT_COLS.forEach(function (col) {
      sh.getRange(1, LOG_HEADERS.indexOf(col) + 1, sh.getMaxRows(), 1).setNumberFormat('@');
    });
  }
  return sh;
}

// เรียกภายใน lock ของคำสั่งที่เปลี่ยนข้อมูลเท่านั้น — ถ้าเขียน log ไม่ได้ ไม่ให้การบันทึกหลักล้มตาม
function logEvents_(events) {
  if (!events || !events.length) return;
  try {
    const sh = logSheet_();
    const rows = events.map(function (e) {
      return LOG_HEADERS.map(function (h) {
        if (h === 'log_id') return Utilities.getUuid();
        if (h === 'at') return e.at || new Date();
        const v = e[h];
        return v === undefined || v === null ? '' : v;
      });
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEADERS.length).setValues(rows);
  } catch (err) {
    console.error('logEvents_ failed: ' + err);
  }
}

function readLog_() {
  const sh = book_().getSheetByName(LOG_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, LOG_HEADERS.length).getValues().map(function (r) {
    const o = {};
    LOG_HEADERS.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function logToClient_(e, legacy) {
  const num = function (v) { return v === '' || v == null ? '' : Number(v); };
  return {
    at: fmt_(e.at), event: String(e.event), location_from: String(e.location_from || ''), location_to: String(e.location_to || ''),
    qty_from: num(e.qty_from), qty_to: num(e.qty_to), unit: String(e.unit || ''), by: String(e.by || ''),
    note: String(e.note || ''), ref: String(e.ref || ''), legacy: !!legacy
  };
}

/**
 * ประวัติรับเข้า / จ่ายออกของ 1 ช่อง (ทุกพาร์ท) ล่าสุดก่อน — จาก Log + รายการเก่าที่ไม่มี Log (สร้างจากข้อมูลในชีต Scans)
 * kind: in = สแกนเข้า / ย้ายเข้า / ยกเลิกเอาออก · out = เอาออก (ทั้งกล่อง/บางส่วน) / ย้ายออก
 */
function getCellHistory(loc, max) {
  loc = clean_(loc, 40).toUpperCase();
  if (!loc) throw new Error('ไม่พบช่อง');
  max = Math.min(Number(max) || 300, 1000);
  const rows = readAll_(sheet_()), byId = {};
  rows.forEach(function (r) { byId[String(r.scan_id)] = r; });
  const out = [], hasLog = {};
  const num = function (v) { return v === '' || v == null || isNaN(Number(v)) ? '' : Number(v); };
  readLog_().forEach(function (e) {
    const ev = String(e.event), from = String(e.location_from || '').toUpperCase(), to = String(e.location_to || '').toUpperCase(), id = String(e.scan_id || '');
    if (id) hasLog[id + '|' + ev] = 1;
    if (from !== loc && to !== loc) return;
    let kind = '', q = '';
    if (ev === 'create' && to === loc) { kind = 'in'; q = num(e.qty_to); }
    else if (ev === 'out_undo' && to === loc) { kind = 'in'; q = num(e.qty_to); }
    else if (ev === 'move' && to === loc && from !== loc) { kind = 'in'; q = num(e.qty_to); }
    else if (ev === 'move' && from === loc && to !== loc) { kind = 'out'; q = num(e.qty_to); }
    else if (ev === 'out' && from === loc) { kind = 'out'; q = num(e.qty_from); }
    else if (ev === 'out_part' && from === loc) { kind = 'out'; q = num(e.qty_from) !== '' && num(e.qty_to) !== '' ? Math.round((num(e.qty_from) - num(e.qty_to)) * 1000) / 1000 : ''; }
    if (!kind) return;
    const r = byId[id] || {};
    out.push({ at: fmt_(e.at), kind: kind, ev: ev, id: id, part: String(e.part_code || r.part_code || ''), lot: String(r.lot_no || ''), qty: q, unit: String(e.unit || r.unit || ''),
               by: String(e.by || ''), note: String(e.note || ''), from: from, to: to, dev: String(r.device || ''), st: String(r.status || '') });
  });
  // รายการเก่า (ก่อนเริ่มเก็บ Log)
  rows.forEach(function (r) {
    const id = String(r.scan_id), first = String(r.location_original || r.location || '').toUpperCase(), cur = String(r.location || '').toUpperCase();
    if (String(r.status) === 'deleted') return;
    if (first === loc && !hasLog[id + '|create']) out.push({ at: fmt_(r.scanned_at), kind: 'in', ev: 'create', id: id, part: String(r.part_code || ''), lot: String(r.lot_no || ''),
      qty: num(r.qty_original !== '' && r.qty_original != null ? r.qty_original : r.qty), unit: String(r.unit || ''), by: String(r.scanned_by || ''), note: '', from: '', to: loc, dev: String(r.device || ''), legacy: true });
    if (cur === loc && String(r.status) === 'out' && !hasLog[id + '|out']) out.push({ at: fmt_(r.out_at), kind: 'out', ev: 'out', id: id, part: String(r.part_code || ''), lot: String(r.lot_no || ''),
      qty: num(r.out_qty !== '' && r.out_qty != null ? r.out_qty : r.qty), unit: String(r.unit || ''), by: String(r.out_by || ''), note: String(r.out_reason || '') + (r.out_job ? ' · Job ' + r.out_job : ''), from: loc, to: '', dev: String(r.device || ''), st: 'out', legacy: true });
  });
  // ความเคลื่อนไหวของ Kingdee ที่ช่องนี้ (จับได้จากการเทียบยอดทุก 10 นาที · เวลา = เวลายอด Kingdee ชุดที่เห็นการเปลี่ยน)
  const ks = book_().getSheetByName(KD_MOVE_SHEET);
  if (ks && ks.getLastRow() > 1) ks.getRange(2, 1, ks.getLastRow() - 1, KD_MOVE_HEADERS.length).getValues().forEach(function (r) {
    const from = String(r[4] || '').toUpperCase(), to = String(r[5] || '').toUpperCase(), type = String(r[1]);
    if (from !== loc && to !== loc) return;
    const kind = type === 'in' ? 'in' : type === 'out' ? 'out' : to === loc ? 'in' : 'out';
    out.push({ at: fmt_(r[0]), kind: kind, ev: type, src: 'kd', id: '', part: String(r[2] || ''), lot: String(r[3] || ''), qty: num(r[6]), unit: String(r[7] || ''),
               by: '', note: '', from: from, to: to, dev: '' });
  });
  out.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  return { loc: loc, events: out.slice(0, max), total: out.length };
}

/**
 * timeline ของ 1 รายการ: { record, events[], legacy }
 * รายการที่บันทึกก่อนเริ่มเก็บ Log → สร้างเหตุการณ์ย้อนหลังจากข้อมูลที่มี (ค่าแรก + แก้ครั้งล่าสุด + ลบ + รูป)
 */
function getTimeline(scanId) {
  const id = clean_(scanId, 64);
  const row = readAll_(sheet_()).filter(function (r) { return String(r.scan_id) === id; })[0];
  if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
  const rec = toClient_(row);
  const logs = readLog_().filter(function (e) { return String(e.scan_id) === id; });
  const has = function (ev) { return logs.some(function (e) { return String(e.event) === ev; }); };
  const events = logs.map(function (e) { return logToClient_(e, false); });
  const legacy = !has('create');

  if (legacy) {
    const firstLoc = rec.location_original || rec.location;
    const firstQty = rec.qty_original !== '' ? rec.qty_original : rec.qty;
    events.push(logToClient_({ at: row.scanned_at, event: 'create', location_to: firstLoc, qty_to: firstQty, unit: rec.unit,
                               by: rec.scanned_by, note: rec.device ? 'เครื่อง ' + rec.device : '' }, true));
    if (!has('qty') && rec.qty_original !== '' && rec.qty_original !== rec.qty) {
      events.push(logToClient_({ at: row.edited_at, event: 'qty', location_to: rec.location, qty_from: rec.qty_original, qty_to: rec.qty,
                                 unit: rec.unit, by: rec.edited_by, note: rec.edit_note }, true));
    }
    if (!has('move') && rec.location_original && rec.location_original !== rec.location) {
      events.push(logToClient_({ at: row.edited_at, event: 'move', location_from: rec.location_original, location_to: rec.location,
                                 qty_to: rec.qty, unit: rec.unit, by: rec.edited_by, note: rec.edit_note }, true));
    }
    if (!has('delete') && rec.status === 'deleted') {
      events.push(logToClient_({ at: row.deleted_at, event: 'delete', location_from: rec.location, qty_from: rec.qty, unit: rec.unit,
                                 by: rec.deleted_by, note: rec.delete_reason }, true));
    }
  }
  // รูปที่ไม่มีใน Log (รายการเก่า / ระบบใหม่ที่ไม่เขียน Log ตอนแนบรูป) → สร้างจากชีต Photos
  const ps = book_().getSheetByName(PHOTO_SHEET);
  if (ps) {
    const logged = {};
    logs.forEach(function (e) { if (e.ref) logged[String(e.event) + '|' + String(e.ref)] = 1; });
    readPhotos_(ps).forEach(function (p) {
      if (String(p.scan_id) !== id) return;
      const pid = String(p.photo_id);
      if (!logged['photo_add|' + pid]) events.push(logToClient_({ at: p.uploaded_at, event: 'photo_add', location_to: String(p.location), by: String(p.uploaded_by), ref: pid }, legacy));
      if (String(p.status) === 'deleted' && !logged['photo_delete|' + pid]) events.push(logToClient_({ at: p.deleted_at, event: 'photo_delete', by: String(p.deleted_by), ref: pid }, legacy));
    });
  }
  events.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  rec.photos = photosByScan_()[id] || [];
  return { record: rec, events: events, legacy: legacy };
}

/** ทุกกล่อง/แพ็กเกจที่ยังใช้งานของรหัสสินค้านี้ + ยอดรวมแยกตามหน่วย */
function getPartPackages(partCode) {
  const part = clean_(partCode, 80).toUpperCase();
  if (!part) throw new Error('ไม่พบรหัสสินค้า');
  const rows = readAll_(sheet_()).map(toClient_).filter(function (r) {
    return !gone_(r.status) && r.part_code.toUpperCase() === part;
  });
  rows.sort(function (a, b) { return a.location < b.location ? -1 : a.location > b.location ? 1 : 0; });
  const totals = {}, locs = {};
  rows.forEach(function (r) {
    if (typeof r.qty === 'number') totals[r.unit || '-'] = (totals[r.unit || '-'] || 0) + r.qty;
    locs[r.location] = 1;
  });
  return { part_code: part, rows: rows, totals: totals, locationCount: Object.keys(locs).length };
}


// ======================= ตรวจนับเทียบ Kingdee =======================
// รอบนับ (เวลาเริ่ม) เก็บใน Script Properties · เครื่องหมาย "นับช่องนี้เสร็จ" เก็บในชีต CountMarks
// ยอด Kingdee หน้าเว็บดึงเองจาก OnHand-Inventory-Planner (อัปเดตทุก 10 นาที) — ฝั่งนี้ไม่ต้องใช้สิทธิ์ดึง URL ภายนอก
const MARK_SHEET = 'CountMarks';
const MARK_HEADERS = ['at', 'location', 'done', 'by', 'pass']; // pass: 1 = นับรอบแรก · 2 = นับซ้ำ (ช่องที่ไม่ตรง)

// ===== ป้ายกอง/พาเลท (TAG-<รอบ>-<เลข>): ทะเบียนเลขที่สร้างไปแล้ว แยกตามรอบนับ → ทุกเครื่องเห็นตรงกัน ไม่ออกเลขซ้ำ =====
const TAG_SHEET = 'TagLabels';
const TAG_HEADERS = ['at', 'round_key', 'from', 'to', 'digits', 'by'];
function tagSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(TAG_SHEET);
  if (!sh) sh = ss.insertSheet(TAG_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, sh.getMaxRows(), TAG_HEADERS.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, TAG_HEADERS.length).setValues([TAG_HEADERS]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function tagRows_(roundKey) {
  const sh = tagSheet_(), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, TAG_HEADERS.length).getValues()
    .filter(function (r) { return String(r[1]) === roundKey; })
    .map(function (r) { return { at: String(r[0]), from: Number(r[2]), to: Number(r[3]), digits: Number(r[4]) || 4, by: String(r[5]) }; });
}
// ===== ความสูง (ซม.): ช่อง (cell) และพาร์ท (part) — แอดมินตั้งค่า · ใช้เตือนตอนเก็บของ + หาช่องว่างที่สูงพอ =====
const HEIGHT_SHEET = 'Heights';
const HEIGHT_HEADERS = ['kind', 'key', 'cm', 'by', 'at'];
function heightSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(HEIGHT_SHEET);
  if (!sh) sh = ss.insertSheet(HEIGHT_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, sh.getMaxRows(), 2).setNumberFormat('@');
    sh.getRange(1, 1, 1, HEIGHT_HEADERS.length).setValues([HEIGHT_HEADERS]);
    sh.setFrozenRows(1);
  }
  return sh;
}
/** { cells: {loc: cm}, parts: {part: cm} } · แถวล่าสุดชนะ · cm ว่าง = ลบค่า */
function getHeights() {
  const out = { cells: {}, parts: {}, packs: {}, hide: {}, whs: {}, skip: {}, nocnt: {}, dgrps: {} }, sh = book_().getSheetByName(HEIGHT_SHEET);
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
    if (String(r[0]) === 'wh' || String(r[0]) === 'dgrp') { // wh = คลังของช่อง · dgrp = กลุ่มแผนกใหญ่ของแผนก (ข้อความ) · ว่าง = ไม่กำหนด
      const mm = String(r[0]) === 'wh' ? out.whs : out.dgrps;
      const c = String(r[1] || '').trim().toUpperCase(), w = String(r[2] == null ? '' : r[2]).trim();
      if (c) { if (w) mm[c] = w; else delete mm[c]; }
      return;
    }
    const m = String(r[0]) === 'part' ? out.parts : String(r[0]) === 'cell' ? out.cells : String(r[0]) === 'pack' ? out.packs : String(r[0]) === 'hide' ? out.hide : String(r[0]) === 'skip' ? out.skip : String(r[0]) === 'nocnt' ? out.nocnt : null; if (!m) return;
    const k = String(r[1] || '').toUpperCase(), v = r[2] === '' || r[2] == null ? '' : Number(r[2]);
    if (!k) return;
    if (v === '' || !(v > 0)) delete m[k]; else m[k] = v;
  });
  return out;
}
/** ตั้ง/ลบ ความสูงหลายช่อง (หรือหลายพาร์ท) ครั้งเดียว · cm = '' → ลบค่า · ต้องใช้รหัสแอดมิน */
function setHeights(kind, keys, cm, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  kind = kind === 'part' || kind === 'pack' || kind === 'hide' || kind === 'wh' || kind === 'skip' || kind === 'nocnt' || kind === 'dgrp' ? kind : 'cell';   // nocnt = ช่อง/แถว/โซน ที่ไม่ต้องนับสต๊อก (1 = ไม่นับ, '' = นับ)
    // skip = คลังที่ไม่ต้องนับสต๊อก (key = รหัส CK หรือชื่อคลัง · 1 = ไม่นับ, '' = นับ)
    // wh = คลังของช่อง (ชื่อคลัง, '' = ไม่กำหนด)   // hide = Location ที่แอดมินลบ (1 = ลบ, '' = กู้คืน)   // pack = Packing std (ชิ้น/กล่อง) ที่แอดมินแก้เอง
  const list = (Array.isArray(keys) ? keys : [keys]).map(function (k) { return clean_(k, 60).toUpperCase(); }).filter(String).slice(0, 3000);
  if (!list.length) throw new Error('ยังไม่ได้เลือก' + (kind === 'skip' ? 'คลัง' : kind === 'nocnt' ? 'ช่อง' : kind === 'cell' || kind === 'hide' || kind === 'wh' ? 'ช่อง' : 'พาร์ท'));
  let v = '';
  if (kind === 'wh' || kind === 'dgrp') { v = clean_(cm, 80); if (/^[=+\-@]/.test(v)) v = "'" + v; } // กันชีตตีความเป็นสูตร
  else if (cm !== '' && cm != null) {
    v = Math.round(Number(cm) * 1000) / 1000;
    if (kind === 'hide' || kind === 'skip' || kind === 'nocnt') v = 1;
    else if (kind === 'pack') { if (!(v > 0 && v <= 10000000)) throw new Error('Packing std ต้องมากกว่า 0'); }
    else { v = Math.round(v * 10) / 10; if (!(v > 0 && v <= 2000)) throw new Error('ความสูงต้องเป็น 1–2000 ซม.'); }
  }
  const now = fmt_(new Date()), who = clean_(by, 60);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = heightSheet_();
    sh.getRange(sh.getLastRow() + 1, 1, list.length, HEIGHT_HEADERS.length).setValues(list.map(function (k) { return [kind, k, v, who, now]; }));
  } finally { lock.releaseLock(); }
  return getHeights();
}
/** ชุดป้ายล่าสุดก่อนรอบนี้ (ป้ายยังแปะอยู่ที่กอง/พาเลทเดิม → ใช้ต่อได้ในรอบใหม่) */
function tagPrevKey_(roundKey) {
  const sh = tagSheet_(), n = sh.getLastRow() - 1;
  let lk = '';
  if (n > 0) sh.getRange(2, 2, n, 1).getValues().forEach(function (r) { const k = String(r[0]); if (/^\d{10}$/.test(k) && k < roundKey && k > lk) lk = k; });
  return lk;
}
/** ชุดป้ายรอบก่อนที่รอบนี้ใช้ต่อ: รอบนี้มีป้ายเองแล้ว → ไม่ใช้ · แอดมินเลือกตอนเริ่มรอบว่า "ไม่ใช้ป้ายรอบก่อน" (round.tagPrev === false) → ไม่ใช้ */
function tagPrevFor_(roundKey) {
  if (tagRows_(roundKey).length) return '';
  const r = countRound_(), m = r && String(r.start || '').match(/^\d\d(\d\d)-(\d\d)-(\d\d) (\d\d):(\d\d)/);
  if (m && m.slice(1).join('') === roundKey && r.tagPrev === false) return '';
  return tagPrevKey_(roundKey);
}
/** แอดมินเปลี่ยนว่ารอบนับปัจจุบันใช้ป้ายกองของรอบก่อนต่อหรือไม่ */
function setRoundTagPrev(on, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้ตั้งรอบนับ');
  round.tagPrev = !!on; round.tagPrevBy = clean_(by, 60); round.tagPrevAt = fmt_(new Date());
  PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(round));
  return getCountState();
}
/** แอดมินปลดโหมด blind ให้ทุกคน (เห็นยอดที่คนอื่นนับ / Dashboard / รายงาน) · off=true ปลด · off=false กลับมาใช้ blind · เก็บในรอบนับปัจจุบัน */
function setRoundBlind(off, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้ตั้งรอบนับ');
  round.blindOff = !!off; round.blindBy = clean_(by, 60); round.blindAt = fmt_(new Date());
  PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(round));
  return getCountState();
}
/** แอดมินปิด / เปิดการบังคับถ่ายรูปตอนนับสต๊อก (ทั้งรายการนับและช่องว่าง) · off=true ไม่บังคับ · เก็บในรอบนับปัจจุบัน */
function setRoundPhoto(off, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้ตั้งรอบนับ');
  round.photoOff = !!off; round.photoBy = clean_(by, 60); round.photoAt = fmt_(new Date());
  PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(round));
  return getCountState();
}
/** ดูว่ารอบนี้สร้างป้ายเลขไหนไปแล้วบ้าง · รอบนี้ยังไม่เคยสร้างป้าย → ใช้ชุดป้ายของรอบก่อน (prev_*) ไปก่อน · สร้างป้ายของรอบนี้แล้ว → แสดงเฉพาะรอบนี้ */
function getTagLabels(roundKey) {
  roundKey = clean_(roundKey, 20);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  const own = tagRows_(roundKey), pk = tagPrevFor_(roundKey);
  return { round_key: roundKey, label_key: roundKey, ranges: own, prev_key: pk, prev_ranges: pk ? tagRows_(pk) : [] };
}
const TAG_MAX_BATCH = 2000; // ต่อครั้ง (สร้างเพิ่มกี่ครั้งก็ได้ เลขต่อกันไป)
/** ออกเลขป้ายใหม่ count ใบ ต่อจากเลขสูงสุดของรอบนี้ (ล็อกกันสองเครื่องกดพร้อมกัน) */
function issueTagLabels(roundKey, count, digits, by) {
  roundKey = clean_(roundKey, 20);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  count = Math.floor(Number(count));
  if (!(count >= 1 && count <= TAG_MAX_BATCH)) throw new Error('จำนวนป้ายต้องอยู่ระหว่าง 1–' + TAG_MAX_BATCH);
  digits = Math.max(1, Math.min(8, Math.floor(Number(digits)) || 4));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = tagRows_(roundKey);
    const last = rows.reduce(function (m, r) { return Math.max(m, r.to); }, 0);
    if (rows.length) digits = rows[0].digits; // ทั้งรอบใช้จำนวนหลักเดียวกัน
    const from = last + 1, to = last + count;
    tagSheet_().appendRow([fmt_(new Date()), roundKey, String(from), String(to), String(digits), clean_(by, 60)]);
    return { round_key: roundKey, from: from, to: to, digits: digits, ranges: tagRows_(roundKey) };
  } finally { lock.releaseLock(); }
}
// ===== ป้ายกอง/พาเลท: สแกนตอนแปะป้าย = "Active" (เลขนี้ถูกใช้แล้ว แต่ยังไม่ได้นับ) กันสับสนว่ามีกี่พาเลท =====
const TAGACT_SHEET = 'TagActive';
const TAGACT_HEADERS = ['at', 'location', 'by', 'photo_sid', 'note'];
function tagActMap_(roundKey) {
  const sh = book_().getSheetByName(TAGACT_SHEET), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  const pre = 'TAG-' + roundKey + '-', stz = book_().getSpreadsheetTimeZone() || TZ;
  sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
    const loc = String(r[1] || '');
    if (loc.indexOf(pre) !== 0 || out[loc]) return;
    out[loc] = [r[0] instanceof Date ? fmtTz_(r[0], stz) : String(r[0] || ''), String(r[2] || ''), String(r[3] || ''), String(r[4] || '')];
  });
  return out;
}
function getTagActive(roundKey) {
  roundKey = clean_(roundKey, 20);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  const act = tagActMap_(roundKey), pk = tagPrevFor_(roundKey);
  if (pk) { const pa = tagActMap_(pk); Object.keys(pa).forEach(function (l) { act[l] = pa[l]; }); } // ป้ายชุดรอบก่อนที่ยังใช้อยู่
  return { round_key: roundKey, active: act, depts: tagDeptMap_([roundKey, pk]) };
}
// ===== แผนกของกอง/พาเลท (เลือกหลายกองในผังแล้วกำหนดแผนก) · แถวล่าสุดชนะ · dept ว่าง = ล้าง =====
const TAGDEPT_SHEET = 'TagDept';
const TAGDEPT_HEADERS = ['at', 'location', 'department', 'by'];
function tagDeptMap_(keys) {
  const sh = book_().getSheetByName(TAGDEPT_SHEET), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  const pres = (keys || []).filter(String).map(function (k) { return 'TAG-' + k + '-'; });
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
    const loc = String(r[1] || '').toUpperCase(), d = String(r[2] == null ? '' : r[2]).trim().replace(/^'/, '');
    if (!pres.some(function (p) { return loc.indexOf(p) === 0; })) return;
    if (d) out[loc] = d; else delete out[loc];
  });
  return out;
}
function setTagDepts(roundKey, locs, dept, by) {
  roundKey = clean_(roundKey, 20); by = clean_(by, 60); dept = clean_(dept, 80);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  if (!by) throw new Error('กรุณาระบุชื่อ');
  if (/^[=+\-@]/.test(dept)) dept = "'" + dept;
  const list = (Array.isArray(locs) ? locs : [locs]).map(function (l) { return clean_(l, 40).toUpperCase(); })
    .filter(function (l) { return /^TAG-\d{10}-[A-Z0-9][A-Z0-9_-]{0,12}$/.test(l); }).slice(0, 3000);
  if (!list.length) throw new Error('ยังไม่ได้เลือกกอง');
  const now = fmt_(new Date());
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = book_();
    let sh = ss.getSheetByName(TAGDEPT_SHEET);
    if (!sh) { sh = ss.insertSheet(TAGDEPT_SHEET); sh.getRange(1, 1, sh.getMaxRows(), 4).setNumberFormat('@'); sh.getRange(1, 1, 1, 4).setValues([TAGDEPT_HEADERS]); sh.setFrozenRows(1); }
    sh.getRange(sh.getLastRow() + 1, 1, list.length, 4).setValues(list.map(function (l) { return [now, l, dept, by]; }));
  } finally { lock.releaseLock(); }
  const pk = tagPrevFor_(roundKey);
  return { depts: tagDeptMap_([roundKey, pk]) };
}
/** สแกนป้ายตอนแปะ → จดว่า Active (ซ้ำได้ ไม่เขียนทับ) */
function activateTag(roundKey, loc, by, photoSid, note) {
  note = clean_(note, 200);
  photoSid = clean_(photoSid, 100);
  if (photoSid && photoSid.indexOf('TAGACT~' + String(loc || '').toUpperCase() + '~') !== 0) photoSid = '';
  roundKey = clean_(roundKey, 20); loc = clean_(loc, 40).toUpperCase();
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  if (!new RegExp('^TAG-' + roundKey + '-[A-Z0-9][A-Z0-9_-]{0,12}$').test(loc)) throw new Error('เลขป้ายไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cur = tagActMap_(roundKey);
    if (!cur[loc]) {
      const ss = book_();
      let sh = ss.getSheetByName(TAGACT_SHEET);
      if (!sh) { sh = ss.insertSheet(TAGACT_SHEET); sh.getRange(1, 1, 1, 5).setValues([TAGACT_HEADERS]); sh.setFrozenRows(1); sh.getRange(1, 1, sh.getMaxRows(), 5).setNumberFormat('@'); }
      sh.appendRow([fmt_(new Date()), loc, clean_(by, 60), photoSid, note]);
      cur[loc] = [fmt_(new Date()), clean_(by, 60), photoSid, note];
      return { new: true, active: cur };
    }
    return { new: false, active: cur };
  } finally { lock.releaseLock(); }
}
/** ยกเลิก Active ป้าย (แปะผิด / ไม่ได้ใช้) → ลบออกจากทะเบียน TagActive · เก็บประวัติในชีต TagActiveLog
 *  ทำได้เฉพาะคนที่ Active ไว้ หรือใส่รหัสแอดมิน · ป้ายที่เริ่มนับแล้วแอปจะไม่ให้กด (ยอดนับยังนับกองนี้อยู่) */
const TAGACTLOG_SHEET = 'TagActiveLog';
function deactivateTag(roundKey, loc, by, pin, reason) {
  roundKey = clean_(roundKey, 20); loc = clean_(loc, 40).toUpperCase(); by = clean_(by, 60); reason = clean_(reason, 200);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  if (!/^TAG-\d{10}-[A-Z0-9][A-Z0-9_-]{0,12}$/.test(loc)) throw new Error('เลขป้ายไม่ถูกต้อง');
  if (!by) throw new Error('กรุณาระบุชื่อ');
  if (/^[=+\-@]/.test(reason)) reason = "'" + reason;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const busy = tagCountedIn_([loc]);
    if (busy[loc]) throw new Error('กองนี้มีรายการนับแล้ว ' + busy[loc] + ' รายการ — ลบรายการนับก่อน');
    const ss = book_(), sh = ss.getSheetByName(TAGACT_SHEET);
    const vals = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues() : [];
    const rows = [];
    vals.forEach(function (r, i) { if (String(r[1] || '').toUpperCase() === loc) rows.push(i + 2); });
    if (!rows.length) throw new Error('ป้ายนี้ไม่ได้ Active อยู่');
    const first = vals[rows[0] - 2], owner = String(first[2] || '');
    if (owner && owner !== by && String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('ยกเลิกได้เฉพาะคนที่ Active ไว้ (' + owner + ') หรือใส่รหัสแอดมิน');
    let lg = ss.getSheetByName(TAGACTLOG_SHEET);
    if (!lg) { lg = ss.insertSheet(TAGACTLOG_SHEET); lg.getRange(1, 1, lg.getMaxRows(), 8).setNumberFormat('@'); lg.getRange(1, 1, 1, 8).setValues([['at', 'location', 'by', 'action', 'active_by', 'active_at', 'photo_sid', 'reason']]); lg.setFrozenRows(1); }
    const at0 = first[0] instanceof Date ? fmt_(first[0]) : String(first[0] || '');
    lg.appendRow([fmt_(new Date()), loc, by, 'deactivate', owner, at0, String(first[3] || ''), reason]);
    for (let i = rows.length - 1; i >= 0; i--) sh.deleteRow(rows[i]);
    const curDept = tagDeptMap_([roundKey, tagPrevFor_(roundKey)]);
    if (curDept[loc]) {
      let dsh = ss.getSheetByName(TAGDEPT_SHEET);
      if (!dsh) { dsh = ss.insertSheet(TAGDEPT_SHEET); dsh.getRange(1, 1, dsh.getMaxRows(), 4).setNumberFormat('@'); dsh.getRange(1, 1, 1, 4).setValues([TAGDEPT_HEADERS]); dsh.setFrozenRows(1); }
      dsh.appendRow([fmt_(new Date()), loc, '', by]);
    }
  } finally { lock.releaseLock(); }
  return getTagActive(roundKey);
}
/** นับรายการนับที่ยังไม่ลบ ของรอบปัจจุบัน ต่อกอง (ค้นด้วย TextFinder ในคอลัมน์ location) → { loc: จำนวน } */
function tagCountedIn_(locs) {
  const out = {}, sh = locs.length && book_().getSheetByName(COUNT_SCANS_SHEET);
  if (!sh || sh.getLastRow() < 2) return out;
  const r = countRound_(), rs = String((r && r.start) || '');
  const H = COUNT_SCANS_HEADERS, cLoc = H.indexOf('location'), cRs = H.indexOf('round_start'), cSt = H.indexOf('status');
  const col = sh.getRange(2, cLoc + 1, sh.getLastRow() - 1, 1);
  locs.forEach(function (l) {
    col.createTextFinder(l).matchEntireCell(true).findAll().forEach(function (c) {
      const v = sh.getRange(c.getRow(), 1, 1, cSt + 1).getValues()[0];
      if (String(v[cSt] || '') === 'deleted') return;
      if (rs && String(v[cRs] || '') !== rs) return;
      out[l] = (out[l] || 0) + 1;
    });
  });
  return out;
}
/** แอดมินไล่สแกนป้ายที่ไม่ได้ใช้ → ทำเป็น "ป้ายว่าง ไม่มีแผนก" ทีละหลายป้าย: ยกเลิก Active (ถ้า Active อยู่) + ล้างแผนก · ยังอยู่ในผังกอง
 *  กองที่มีรายการนับ (ยังไม่ลบ) ในรอบนี้ → ข้าม · คืน { done: [loc], deact: [loc], skipped: {loc: เหตุผล}, active, depts } */
function deactivateTags(roundKey, locs, by, pin, reason) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  roundKey = clean_(roundKey, 20); by = clean_(by, 60); reason = clean_(reason, 200);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  if (!by) throw new Error('กรุณาระบุชื่อ');
  if (/^[=+\-@]/.test(reason)) reason = "'" + reason;
  const want = {}, skipped = {}, done = [], deact = [];
  (Array.isArray(locs) ? locs : [locs]).slice(0, 1000).forEach(function (l) {
    l = clean_(l, 40).toUpperCase();
    if (!l) return;
    if (!/^TAG-\d{10}-[A-Z0-9][A-Z0-9_-]{0,12}$/.test(l)) { skipped[l] = 'เลขป้ายไม่ถูกต้อง'; return; }
    want[l] = 1;
  });
  if (!Object.keys(want).length && !Object.keys(skipped).length) throw new Error('ยังไม่ได้สแกนป้าย');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    {
      const ss = book_(), sh = ss.getSheetByName(TAGACT_SHEET);
      const vals = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues() : [];
      const first = {};
      vals.forEach(function (r) { const l = String(r[1] || '').toUpperCase(); if (want[l] && !first[l]) first[l] = r; });
      // กองที่มีรายการนับ (ยังไม่ลบ) ในรอบนี้ → ไม่เอาออก (ยอดนับยังนับกองนี้อยู่)
      const busy = tagCountedIn_(Object.keys(want));
      Object.keys(want).forEach(function (l) {
        if (busy[l]) skipped[l] = 'กองนี้มีรายการนับแล้ว ' + busy[l] + ' รายการ — ลบรายการนับก่อน';
        else { done.push(l); if (first[l]) deact.push(l); }
      });
      if (deact.length) {
        let lg = ss.getSheetByName(TAGACTLOG_SHEET);
        if (!lg) { lg = ss.insertSheet(TAGACTLOG_SHEET); lg.getRange(1, 1, lg.getMaxRows(), 8).setNumberFormat('@'); lg.getRange(1, 1, 1, 8).setValues([['at', 'location', 'by', 'action', 'active_by', 'active_at', 'photo_sid', 'reason']]); lg.setFrozenRows(1); }
        const now = fmt_(new Date());
        lg.getRange(lg.getLastRow() + 1, 1, deact.length, 8).setValues(deact.map(function (l) {
          const f = first[l];
          return [now, l, by, 'clear', String(f[2] || ''), f[0] instanceof Date ? fmt_(f[0]) : String(f[0] || ''), String(f[3] || ''), reason];
        }));
        const dm = {}; deact.forEach(function (l) { dm[l] = 1; });
        const rows = [];
        vals.forEach(function (r, i) { if (dm[String(r[1] || '').toUpperCase()]) rows.push(i + 2); });
        // ลบแถวจากล่างขึ้นบน รวมแถวที่ติดกันเป็นช่วงเดียว
        for (let i = rows.length - 1; i >= 0;) {
          let j = i;
          while (j > 0 && rows[j - 1] === rows[j] - 1) j--;
          sh.deleteRows(rows[j], i - j + 1);
          i = j - 1;
        }
      }
      if (done.length) { // ล้างแผนก (TagDept แถวล่าสุดชนะ · แผนกว่าง = ไม่มีแผนก)
        const curDept = tagDeptMap_([roundKey, tagPrevFor_(roundKey)]);
        const clrDept = done.filter(function (l) { return !!curDept[l]; });
        if (clrDept.length) {
          let dsh = ss.getSheetByName(TAGDEPT_SHEET);
          if (!dsh) { dsh = ss.insertSheet(TAGDEPT_SHEET); dsh.getRange(1, 1, dsh.getMaxRows(), 4).setNumberFormat('@'); dsh.getRange(1, 1, 1, 4).setValues([TAGDEPT_HEADERS]); dsh.setFrozenRows(1); }
          const now2 = fmt_(new Date());
          dsh.getRange(dsh.getLastRow() + 1, 1, clrDept.length, 4).setValues(clrDept.map(function (l) { return [now2, l, '', by]; }));
        }
      }
    }
  } finally { lock.releaseLock(); }
  const st = getTagActive(roundKey);
  return { done: done, deact: deact, skipped: skipped, active: st.active, depts: st.depts };
}
/** ป้ายที่ Active ไว้แต่ไม่มีรูปตำแหน่ง (Active ก่อนบังคับรูป) → ผูกรูปที่ถ่ายเพิ่มทีหลัง (เฉพาะช่อง photo_sid ที่ยังว่าง) */
function setTagActPhoto(roundKey, loc, by, photoSid) {
  roundKey = clean_(roundKey, 20); loc = clean_(loc, 40).toUpperCase(); photoSid = clean_(photoSid, 100);
  if (!/^\d{10}$/.test(roundKey)) throw new Error('รหัสรอบไม่ถูกต้อง');
  if (!clean_(by, 60)) throw new Error('กรุณาระบุชื่อ');
  if (photoSid.indexOf('TAGACT~' + loc + '~') !== 0) throw new Error('รหัสรูปไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = book_().getSheetByName(TAGACT_SHEET);
    if (!sh || sh.getLastRow() < 2) throw new Error('ป้ายนี้ยังไม่ได้ Active');
    const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
    for (let i = 0; i < vals.length; i++) {
      if (String(vals[i][1] || '').toUpperCase() !== loc) continue;
      if (!String(vals[i][3] || '')) sh.getRange(i + 2, 4).setValue(photoSid);
      break; // ใช้แถวแรกของป้าย (เหมือน tagActMap_)
    }
    return { active: tagActMap_(roundKey) };
  } finally { lock.releaseLock(); }
}
function markSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(MARK_SHEET);
  if (!sh) sh = ss.insertSheet(MARK_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, MARK_HEADERS.length).setValues([MARK_HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 2, sh.getMaxRows(), 1).setNumberFormat('@');
    sh.getRange(1, 4, sh.getMaxRows(), 1).setNumberFormat('@');
  } else if (sh.getLastColumn() < MARK_HEADERS.length) {
    sh.getRange(1, MARK_HEADERS.length).setValue('pass'); // ชีตเดิมมี 4 คอลัมน์ → เพิ่มหัว pass
  }
  return sh;
}
/** ตัวเทียบนับสต๊อก: 'kingdee' = เทียบยอด Kingdee (ค่าเริ่มต้น) · 'kdlive' = Kingdee จริง (ยึดยอดไม่ปิดช่องให้เอง) · 'first' = ยึดยอดรอบแรกเป็นหลัก (นับซ้ำต้องตรงรอบแรก) */
function countBase_() {
  const b = PropertiesService.getScriptProperties().getProperty('COUNT_BASE');
  return b === 'first' || b === 'mixed' || b === 'kdlive' ? b : 'kingdee';
}
function setCountBase(base, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  PropertiesService.getScriptProperties().setProperty('COUNT_BASE', base === 'first' || base === 'mixed' || base === 'kdlive' ? base : 'kingdee');
  return getCountState();
}
function countRound_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('COUNT_ROUND') || 'null'); } catch (e) { return null; }
}
/** ช่องที่กด "นับเสร็จ" ของรอบ (อ่านชีต CountMarks ชีตเดียว) */
function countMarks_(round) {
  const marks = {}, marks2 = {};
  const ss = book_(), sh = ss.getSheetByName(MARK_SHEET);
  // เวลาในคอลัมน์ at เขียนเป็นข้อความเวลาไทย แต่ชีตแปลงเป็นวันที่ตามโซนเวลาของไฟล์ (เช่น GMT+8)
  // ต้องอ่านกลับด้วยโซนเวลาของไฟล์ ไม่งั้นเวลาเพี้ยน 1 ชม. แล้วการกด "นับเสร็จ" ช่วงต้นรอบถูกตัดทิ้ง (ดูเหมือนกดแล้วไม่ปิด)
  const stz = ss.getSpreadsheetTimeZone() || TZ;
  if (sh && sh.getLastRow() > 1) {
    const atOf = function (v) { return v instanceof Date ? fmtTz_(v, stz) : String(v || ''); };
    rowSnap_(MARK_SHEET, sh, '', Math.min(MARK_HEADERS.length, sh.getLastColumn()), function (r) {
      return [atOf(r[0]), String(r[1] || ''), String(r[2]) === '1' || r[2] === true ? 1 : 0, String(r[3] || ''), String(r[4]) === '2' ? 2 : 1];
    }, function (r) { return atOf(r[0]) + '|' + r[1]; }).forEach(function (r) {
      const at = r[0], loc = r[1], done = !!r[2];
      if (!loc || (round && round.start && at < round.start) || inRoundGap_(round, at)) return;
      if (String(r[4]) === '2') {
        const l = marks2[loc] || (marks2[loc] = []);
        if (done) l.push([at, String(r[3] || '')]); else l.pop();
        if (!l.length) delete marks2[loc];
      } else if (done) marks[loc] = [at, String(r[3] || '')];
      else { delete marks[loc]; delete marks2[loc]; } // ยกเลิกรอบแรก → ล้างการนับซ้ำของช่องนั้นด้วย
    });
  }
  return { marks: marks, marks2: marks2 };
}
/** รอบนับปัจจุบัน + ช่องที่กด "นับเสร็จ" ในรอบนี้ · marks = รอบแรก { loc: [at, by] }
 *  marks2 = นับซ้ำ (ช่องที่ไม่ตรงนับซ้ำได้หลายครั้งจนกว่าจะตรง) { loc: [[at, by], ...] } — ยกเลิก = ลบครั้งล่าสุด */
function getCountState(viewRound) {
  const round = (viewRound && viewRound.view && viewRound) || countRound_(), mk = countMarks_(round), marks = mk.marks, marks2 = mk.marks2;
  return { round: round, marks: marks, marks2: marks2, base: countBase_(), adopt: countAdopt_(round), outs: countOuts_(round), spot: countSpot_(round), nchk: noteChecks_(round), now: fmt_(new Date()) };
}
// ===== สุ่มเช็คสต๊อก: แอดมินสุ่มช่องที่นับจบแล้ว ให้อีกคนนับซ้ำแบบ blind (ชีต SpotCheck) =====
const SPOT_SHEET = 'SpotCheck';
const SPOT_HEADERS = ['round', 'location', 'base_pass', 'at', 'by', 'deleted_by', 'deleted_at'];
/** ช่องที่ถูกสุ่มในรอบนี้: { loc: [ครั้งที่นับจบตอนสุ่ม, เวลา, คนสุ่ม] } */
function countSpot_(round) {
  const out = {}; if (!round || !round.start) return out;
  const sh = book_().getSheetByName(SPOT_SHEET); if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, SPOT_HEADERS.length).getValues().forEach(function (r) {
    if (String(r[0]) !== String(round.start)) return;
    const loc = String(r[1]);
    if (r[5]) { delete out[loc]; return; }
    out[loc] = [Number(r[2]) || 1, String(r[3]), String(r[4])];
  });
  return out;
}
/** แอดมินเพิ่ม / ยกเลิกช่องสุ่มเช็ค · ch = { add: [[loc, base_pass], ...], del: [loc, ...] } */
function setRoundSpot(ch, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้เริ่มรอบนับ');
  if (countRoundEnded_(round)) throw new Error('รอบนับนี้จบแล้ว');
  ch = ch || {}; by = clean_(by, 60);
  const ss = book_(); let sh = ss.getSheetByName(SPOT_SHEET);
  if (!sh) { sh = ss.insertSheet(SPOT_SHEET); sh.getRange(1, 1, sh.getMaxRows(), SPOT_HEADERS.length).setNumberFormat('@'); sh.getRange(1, 1, 1, SPOT_HEADERS.length).setValues([SPOT_HEADERS]); sh.setFrozenRows(1); }
  const cur = countSpot_(round), now = fmt_(new Date()), rows = [];
  (Array.isArray(ch.add) ? ch.add : []).slice(0, 500).forEach(function (a) {
    const loc = clean_(a && a[0], 40), base = Math.max(1, Math.min(50, Math.round(Number(a && a[1]) || 1)));
    if (!loc || cur[loc]) return;
    cur[loc] = 1; rows.push([String(round.start), loc, String(base), now, by, '', '']);
  });
  (Array.isArray(ch.del) ? ch.del : []).slice(0, 500).forEach(function (l) {
    const loc = clean_(l, 40); if (!loc || !cur[loc]) return;
    delete cur[loc]; rows.push([String(round.start), loc, '', now, by, by, now]);
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, SPOT_HEADERS.length).setValues(rows);
  try { CacheService.getScriptCache().remove('cs:latest'); } catch (e) { /* แคชไม่พร้อม */ }
  return getCountState();
}
// ===== ผู้ตรวจกด "ตรวจแล้ว" ที่หมายเหตุของคนนับ (ชีต CountNoteChecks) · แถวล่าสุดของ scan_id ชนะ · result ว่าง = ยกเลิก =====
const NOTECHK_SHEET = 'CountNoteChecks';
const NOTECHK_HEADERS = ['round', 'scan_id', 'location', 'note', 'result', 'detail', 'by', 'at'];
/** { scan_id: [หมายเหตุตอนตรวจ, ผล, รายละเอียด, คนตรวจ, เวลา] } · หมายเหตุเปลี่ยนหลังตรวจ → หน้าเว็บถือว่ายังไม่ตรวจ */
function noteChecks_(round) {
  const out = {}; if (!round || !round.start) return out;
  const sh = book_().getSheetByName(NOTECHK_SHEET); if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, NOTECHK_HEADERS.length).getValues().forEach(function (r) {
    if (fmt_(r[0]) !== String(round.start)) return;
    if (r[4]) out[String(r[1])] = [String(r[3]), String(r[4]), String(r[5]), String(r[6]), fmt_(r[7])]; else delete out[String(r[1])];
  });
  return out;
}
// หาแถวนับจากชีตโดยตรง (ใช้เมื่อชุดข้อมูลที่แคชไว้หาไม่เจอ) → คืนรูปเดียวกับ countRowsSnap_ หรือแจ้งสาเหตุให้ชัด
function noteCheckRow_(sh, id, rs) {
  const hit = id && readCountScans_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
  if (!hit) throw new Error('ไม่พบรายการนับนี้ในชีต (อาจถูกลบ/ย้ายไปแล้ว) — ลองรีเฟรชหน้า');
  if (String(hit.status || '') === 'deleted') throw new Error('รายการนี้ถูกลบแล้ว — ลองรีเฟรชหน้า');
  const hrs = hit.round_start instanceof Date ? fmt_(hit.round_start) : String(hit.round_start || '');
  if (hrs !== rs) throw new Error('รายการนี้อยู่คนละรอบนับ (' + hrs + ') — ลองรีเฟรชหน้า');
  const r = []; r[0] = id; r[4] = String(hit.location || ''); r[10] = String(hit.scanned_by || ''); r[13] = countNoteText_(hit);
  for (let i = 0; i < 15; i++) if (r[i] === undefined) r[i] = '';
  return r;
}
function saveNoteCheck(scanId, result, detail, by, pin) {
  by = clean_(by, 60); if (!by) throw new Error('กรุณาเลือกชื่อผู้ใช้');
  result = clean_(result, 60);
  const admin = String(pin || '') === COUNT_ADMIN_PIN, me = by.toLowerCase(), id = String(scanId || '');
  const round = countRound_(); if (!round || !round.start) throw new Error('ยังไม่ได้เริ่มรอบนับ');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const csh = countScansSheet_();
    let row = id && countRowsSnap_(csh, String(round.start)).filter(function (r) { return r[0] === id; })[0];
    if (!row || row.length < 14) row = noteCheckRow_(csh, id, String(round.start)); // ชุดที่แคชไว้ไม่มี → อ่านจากชีตตรง ๆ
    const cur = noteChecks_(round)[id];
    if (result) {
      if (!row[13]) throw new Error('รายการนี้ไม่มีหมายเหตุแล้ว');
      if (!admin && String(row[10]).trim().toLowerCase() === me) throw new Error('คนนับตรวจหมายเหตุของตัวเองไม่ได้ — ให้คนอื่นตรวจ');
    } else {
      if (!cur) return getCountState();
      if (!admin && cur[3].trim().toLowerCase() !== me) throw new Error('ยกเลิกได้เฉพาะคนที่ตรวจ (' + cur[3] + ') หรือแอดมิน');
    }
    const ss = book_(); let sh = ss.getSheetByName(NOTECHK_SHEET);
    if (!sh) { sh = ss.insertSheet(NOTECHK_SHEET); sh.getRange(1, 1, sh.getMaxRows(), NOTECHK_HEADERS.length).setNumberFormat('@'); sh.getRange(1, 1, 1, NOTECHK_HEADERS.length).setValues([NOTECHK_HEADERS]); sh.setFrozenRows(1); }
    const n = sh.getLastRow() + 1;
    sh.getRange(n, 1, 1, NOTECHK_HEADERS.length).setNumberFormat('@').setValues([[String(round.start), id, row[4], row[13], result, clean_(detail, 200), by, fmt_(new Date())]]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  try { CacheService.getScriptCache().remove('cs:latest'); } catch (e) { /* แคชไม่พร้อม */ }
  return getCountState();
}
// ===== ตัดยอดออกหลังนับ (ขาย / เบิก / โอน ของที่นับไปแล้วในรอบนี้) — แยกชีต CountOut ไม่แตะยอดที่นับ (CountScans) =====
const OUT_SHEET = 'CountOut';
const OUT_HEADERS = ['out_id', 'round', 'at', 'location', 'part_code', 'lot_no', 'qty', 'unit', 'qr_raw', 'by', 'note', 'deleted_by', 'deleted_at'];
function outSheet_() {
  const ss = book_(); let sh = ss.getSheetByName(OUT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(OUT_SHEET);
    sh.getRange(1, 1, sh.getMaxRows(), OUT_HEADERS.length).setNumberFormat('@');
    sh.getRange(1, 7, sh.getMaxRows(), 1).setNumberFormat('0.######');
    sh.getRange(1, 1, 1, OUT_HEADERS.length).setValues([OUT_HEADERS]); sh.setFrozenRows(1);
  }
  return sh;
}
/** รายการตัดออกของรอบ: [[id, ช่อง, รหัส, Lot, จำนวน, หน่วย, เวลา, คน, หมายเหตุ, qr]] (ไม่รวมที่ลบแล้ว) */
function countOuts_(round) {
  const out = []; if (!round || !round.start) return out;
  const sh = book_().getSheetByName(OUT_SHEET); if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, OUT_HEADERS.length).getValues().forEach(function (r) {
    if (fmt_(r[1]) !== String(round.start) || r[11]) return; // appendRow แปลงข้อความเวลาเป็นวันที่ → ต้องแปลงกลับก่อนเทียบ
    out.push([String(r[0]), String(r[3]), String(r[4]), String(r[5]), Number(r[6]) || 0, String(r[7]), fmt_(r[2]), String(r[9]), String(r[10]), String(r[8])]);
  });
  return out;
}
/** บันทึกตัดยอดออก 1 รายการ · rec = { id, loc, part, lot, qty, unit, qr, note } · id ซ้ำ = ไม่บันทึกซ้ำ */
function saveCountOut(rec, by) { return saveCountOuts([rec], by); }
/** ตัดออกหลายช่องในคำขอเดียว (แบ่งขายจากหลายช่อง) · ข้อมูลผิดแม้ช่องเดียว = ไม่บันทึกเลย */
function saveCountOuts(recs, by) {
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้เริ่มรอบนับ');
  if (countRoundEnded_(round)) throw new Error('รอบนับนี้จบแล้ว — ตัดยอดเพิ่มไม่ได้');
  if (!clean_(by, 60)) throw new Error('กรุณาเลือกชื่อผู้ใช้');
  if (!Array.isArray(recs) || !recs.length) throw new Error('ข้อมูลไม่ครบ');
  if (recs.length > 100) throw new Error('ตัดออกได้ครั้งละไม่เกิน 100 ช่อง');
  const at = fmt_(new Date()), rows = recs.map(function (rec) {
    rec = rec || {};
    const id = clean_(rec.id, 64), loc = clean_(rec.loc, 40), part = clean_(rec.part, 80), qty = Number(rec.qty);
    if (!id || !loc || !part) throw new Error('ข้อมูลไม่ครบ');
    if (!(qty > 0)) throw new Error('จำนวนต้องมากกว่า 0');
    return [id, String(round.start), at, loc, part, clean_(rec.lot, 60), qty, clean_(rec.unit, 20), clean_(rec.qr, 300), clean_(by, 60), clean_(rec.note, 200), '', ''];
  });
  const sh = outSheet_(), cache = CacheService.getScriptCache();
  rows.forEach(function (row) {
    const id = row[0], last = sh.getLastRow();
    if (cache.get('co:' + id) || (last > 1 && sh.getRange(2, 1, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext())) return;
    sh.appendRow(row.map(function (v) { return typeof v === 'string' && v ? "'" + v : v; })); // ' = เก็บเป็นข้อความ (เวลา / Lot ที่ขึ้นต้นด้วย 0 ไม่ถูกแปลง)
    try { cache.put('co:' + id, '1', 21600); } catch (e) { /* แคชไม่พร้อม */ }
  });
  try { cache.remove('cs:latest'); } catch (e) { /* แคชไม่พร้อม */ }
  return getCountState();
}
/** ยกเลิกรายการตัดออก (คนที่บันทึก หรือแอดมิน) */
function deleteCountOut(id, by, pin) {
  id = clean_(id, 64); by = clean_(by, 60);
  const sh = book_().getSheetByName(OUT_SHEET); if (!sh || sh.getLastRow() < 2) throw new Error('ไม่พบรายการ');
  const f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  if (!f) throw new Error('ไม่พบรายการ');
  const row = f.getRow(), r = sh.getRange(row, 1, 1, OUT_HEADERS.length).getValues()[0];
  if (r[11]) return getCountState();
  if (String(r[9]) !== by && String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('ยกเลิกได้เฉพาะคนที่บันทึก หรือใส่รหัสแอดมิน');
  sh.getRange(row, 12, 1, 2).setValues([[by, fmt_(new Date())]]);
  try { CacheService.getScriptCache().remove('cs:latest'); } catch (e) { /* แคชไม่พร้อม */ }
  return getCountState();
}
// ===== แอดมินเลือก "ยึดยอดครั้งที่ N\" ของช่อง/กอง (ใช้ตัดสินเมื่อแต่ละครั้งไม่ตรงกัน) =====
const ADOPT_SHEET = 'CountAdopt';
const ADOPT_HEADERS = ['at', 'location', 'pass', 'by'];
function countAdopt_(round) {
  const ss = book_(), sh = ss.getSheetByName(ADOPT_SHEET), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  const stz = ss.getSpreadsheetTimeZone() || TZ;
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (r) {
    const at = r[0] instanceof Date ? fmtTz_(r[0], stz) : String(r[0] || ''), loc = String(r[1] || ''), pass = Number(r[2]) || 0;
    if (!loc || (round && round.start && at < round.start) || inRoundGap_(round, at)) return;
    if (pass > 0) out[loc] = [pass, at, String(r[3] || '')]; else delete out[loc]; // pass 0 = ยกเลิกการยึด
  });
  return out;
}
/** ยอดนับของกอง tag ในรอบล่าสุดก่อน curStart (ดึงมาใช้ในกองของรอบปัจจุบัน) · หาเฉพาะแถวของกองนี้ด้วย TextFinder (เร็ว ไม่โหลดทั้งรอบ)
 *  → { round:{start,name}, pass, items:[[loc, part, lot, at, qty, unit, by, '', id, qr, pass]] } หรือ null */
function getTagPrevCount(tag, curStart) {
  tag = clean_(tag, 60).toUpperCase(); curStart = clean_(curStart, 30);
  if (!/^TAG-/.test(tag)) throw new Error('ไม่ใช่ป้ายกอง');
  const sh = book_().getSheetByName(COUNT_SCANS_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  countScansEnsureCols_(sh);
  const H = COUNT_SCANS_HEADERS, ci = H.indexOf('location') + 1, last = sh.getLastRow();
  const cells = sh.getRange(2, ci, last - 1, 1).createTextFinder(tag).matchEntireCell(true).findAll();
  if (!cells.length) return null;
  const rsOf = function (v) { return v instanceof Date ? fmt_(v) : String(v || ''); };
  const rows = cells.map(function (c) { const v = sh.getRange(c.getRow(), 1, 1, H.length).getValues()[0], o = {}; H.forEach(function (h, i) { o[h] = v[i]; }); return o; })
    .filter(function (r) { const rs = rsOf(r.round_start); return String(r.status || '') !== 'deleted' && rs && (!curStart || rs < curStart); });
  if (!rows.length) return null;
  const starts = {}; rows.forEach(function (r) { starts[rsOf(r.round_start)] = 1; });
  const rs = Object.keys(starts).sort().pop(), mine = rows.filter(function (r) { return rsOf(r.round_start) === rs; });
  let ad = 0; // แอดมินยึดครั้งไหนไว้ในรอบนั้น (ระหว่างเริ่มรอบนั้น ถึงเริ่มรอบปัจจุบัน)
  const ash = book_().getSheetByName(ADOPT_SHEET);
  if (ash && ash.getLastRow() > 1) {
    const stz = book_().getSpreadsheetTimeZone() || TZ;
    ash.getRange(2, 1, ash.getLastRow() - 1, 3).getValues().forEach(function (r) {
      const at = r[0] instanceof Date ? fmtTz_(r[0], stz) : String(r[0] || '');
      if (String(r[1] || '').toUpperCase() !== tag || at < rs || (curStart && at >= curStart)) return;
      ad = Number(r[2]) || 0;
    });
  }
  let mp = 1; mine.forEach(function (r) { mp = Math.max(mp, Math.max(1, Number(r.count_pass) || 1)); });
  const pass = ad > 0 ? ad : mp;
  const items = mine.filter(function (r) { return Math.max(1, Number(r.count_pass) || 1) === pass; }).map(function (r) {
    const at = fmt_(r.scanned_at);
    return [tag, String(r.part_code || r.qr_raw || ''), String(r.lot_no || ''), at ? at.slice(0, 16) : '', r.qty === '' || r.qty == null ? '' : Number(r.qty), String(r.unit || ''), String(r.scanned_by || ''), '', String(r.scan_id || ''), String(r.qr_raw || ''), pass];
  });
  return { round: { start: rs, name: String(mine[0].round_name || '') }, pass: pass, items: items };
}
/** แอดมินยึดยอดของ "ครั้งที่ pass" เป็นยอดจริงของช่อง/กอง (pass 0 = ยกเลิก) */
function setCountAdopt(loc, pass, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  loc = clean_(loc, 30);
  if (!/^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/.test(loc) && !/^(PUB|TAG)-[A-Z0-9][A-Z0-9_-]{0,30}$/.test(loc)) throw new Error('Location ไม่ถูกต้อง');
  pass = Math.max(0, Math.min(99, Math.floor(Number(pass) || 0)));
  const ss = book_();
  let sh = ss.getSheetByName(ADOPT_SHEET);
  if (!sh) sh = ss.insertSheet(ADOPT_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, ADOPT_HEADERS.length).setValues([ADOPT_HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 2).setNumberFormat('@');
    sh.getRange(1, 4, sh.getMaxRows(), 1).setNumberFormat('@');
  }
  const row = sh.getLastRow() + 1;
  sh.getRange(row, 1).setNumberFormat('@');
  sh.getRange(row, 1, 1, 4).setValues([[fmt_(new Date()), loc, pass, clean_(by, 60)]]);
  return getCountState();
}
/** เริ่มรอบนับใหม่: start = 'yyyy-MM-dd HH:mm' (ว่าง = ตอนนี้) */
function setCountRound(opt, by) {
  opt = opt || {};
  const start = clean_(opt.start, 16) || fmt_(new Date()).slice(0, 16);
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(start)) throw new Error('รูปแบบเวลาไม่ถูกต้อง');
  const round = { start: start + ':00', name: clean_(opt.name, 60), by: clean_(by, 60), at: fmt_(new Date()) };
  round.tagPrev = opt.tagPrev === true || opt.tagPrev === 1 || opt.tagPrev === '1'; // ใช้ป้ายกองของรอบก่อนต่อเฉพาะเมื่อแอดมินติ๊กเลือก (ค่าเริ่มต้น = ไม่ใช้)
  PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(round));
  return getCountState();
}
/** จบรอบนับ (ห้ามสแกนนับ / กดนับเสร็จเพิ่ม · ข้อมูลยังอยู่ ใช้ทำใบปรับยอด / โอนเข้าผังได้) · opt.reopen = เปิดรอบอีกครั้ง · ต้องใส่รหัสแอดมิน */
function endCountRound(opt, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  opt = opt || {};
  const round = countRound_();
  if (!round || !round.start) throw new Error('ยังไม่ได้ตั้งรอบนับ');
  if (opt.start && String(opt.start) !== String(round.start)) throw new Error('รอบนับเปลี่ยนไปแล้ว — รีเฟรชแล้วลองใหม่');
  if (opt.reopen) { delete round.end; delete round.endBy; round.reopenAt = fmt_(new Date()); round.reopenBy = clean_(by, 60); }
  else { if (round.end) return getCountState(); round.end = fmt_(new Date()); round.endBy = clean_(by, 60); }
  PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(round));
  return getCountState();
}
function countRoundEnded_(round) { return !!(round && round.end); }
// ช่วงเวลาที่รอบนี้ถูกพัก (มีรอบอื่นเป็นรอบปัจจุบัน) → "นับเสร็จ" / ยึดยอด ในช่วงนั้นเป็นของรอบอื่น ไม่นับให้รอบนี้
function inRoundGap_(round, at) {
  return !!(round && Array.isArray(round.gaps) && round.gaps.some(function (g) { return at >= String(g[0]) && at < String(g[1]); }));
}
/** ดูข้อมูลรอบนับเก่า (อ่านอย่างเดียว ไม่เปลี่ยนรอบปัจจุบัน): ยอดนับ + "นับเสร็จ" ช่วงของรอบนั้น (ถึงเวลาที่รอบถัดไปเริ่ม) */
function getCountRoundView(roundStart) {
  const rs = clean_(roundStart, 30), cur = countRound_();
  if (!rs) throw new Error('ไม่พบรอบนับ');
  if (cur && String(cur.start || '') === rs) return { state: getCountState(), scans: getCountScans(rs), current: true };
  const list = listCountRounds().rounds, me = list.filter(function (r) { return r.start === rs; })[0];
  const starts = list.map(function (r) { return String(r.start || ''); });
  if (cur && cur.start) starts.push(String(cur.start));
  const now = fmt_(new Date()), next = starts.filter(function (x) { return x > rs && x <= now; }).sort()[0] || '';
  const past = cur && cur.past && cur.past[rs];
  const gaps = ((past && past.gaps) || []).slice();
  if (next) gaps.push([next, '9999-12-31 23:59:59']);
  const round = { start: rs, name: (me && me.name) || (past && past.name) || '', end: next || now, view: true, gaps: gaps };
  return { state: getCountState(round), scans: getCountScans(rs), current: false };
}
/** กด / ยกเลิก "นับช่องนี้เสร็จ" · pass 2 = นับซ้ำ */
function markBinCounted(loc, done, by, pass, mid, lite) { // lite = ตอบสั้น ๆ (เครื่องปิดช่องในจอไปแล้ว รับสถานะรวมจากซิงก์) → ไม่ต้องอ่าน/ส่งสถานะทั้งรอบทุกครั้งที่กด
  const reply = function () { return lite ? { lite: true } : getCountState(); };
  loc = clean_(loc, 30); mid = clean_(mid, 64);
  if (!/^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/.test(loc) && !/^(PUB|TAG)-[A-Z0-9][A-Z0-9_-]{0,30}$/.test(loc)) throw new Error('Location ไม่ถูกต้อง');
  if (countRoundEnded_(countRound_())) throw new Error('รอบนับนี้จบแล้ว (' + String(countRound_().end).slice(0, 16) + ') — กดนับเสร็จเพิ่มไม่ได้ ให้แอดมินเปิดรอบอีกครั้งถ้าจำเป็น');
  // ไม่ใช้ล็อกรวม (ล็อกเดียวกับการบันทึกยอดของทุกคน → ต้องรอคิวนาน) · appendRow เขียนแถวใหม่แบบอะตอมมิกอยู่แล้ว
  // mid = รหัสคำสั่งจากเครื่อง (ส่งซ้ำได้ ไม่บันทึกซ้ำ) · เช็กทั้งแคช (เร็ว) และในชีต
  const sh = markSheet_(), cache = CacheService.getScriptCache();
  if (mid) {
    if (cache.get('mk:' + mid)) return reply();
    const last = sh.getLastRow();
    if (last > 1 && sh.getLastColumn() >= 6 && sh.getRange(2, 6, last - 1, 1).createTextFinder(mid).matchEntireCell(true).findNext()) return reply();
    try { cache.put('mk:' + mid, '1', 21600); } catch (e) { /* แคชไม่พร้อม */ }
  }
  sh.appendRow(["'" + fmt_(new Date()), loc, done ? 1 : 0, clean_(by, 60), Number(pass) === 2 ? 2 : 1, mid || '']);
  try { cache.remove('cs:latest'); } catch (e) { /* แคชไม่พร้อม */ }   // เครื่องอื่นถามครั้งหน้า → อ่านสถานะใหม่ทันที
  return reply();
}

// ======================= ชีทนับสต๊อกแยกต่างหาก (CountScans) =======================
// เก็บรายการสแกนนับสต๊อกแยกจากชีต Scans หลัก เพื่อไม่ให้กระทบหรือทับยอดเก่าในระบบ
const COUNT_SCANS_SHEET = 'CountScans';
const COUNT_SCANS_HEADERS = [
  'scan_id', 'round_start', 'round_name', 'count_pass', 'scanned_at', 'saved_at', 'location', 'qr_raw',
  'part_code', 'lot_no', 'qty', 'unit', 'pkg_ref', 'scanned_by', 'device',
  'status', 'deleted_by', 'deleted_at', 'delete_reason',
  'qty_original', 'edited_by', 'edited_at', 'edit_note', 'note', 'gps'
];
// ชีตเดิมยังไม่มีคอลัมน์ที่เพิ่มทีหลัง (เช่น gps) → เพิ่มคอลัมน์ + หัวตารางก่อนอ่าน/เขียน (ครั้งเดียวต่อการเรียก)
let countColsOk_ = false;
function countScansEnsureCols_(sh) {
  if (countColsOk_ || !sh) return sh;
  const n = COUNT_SCANS_HEADERS.length;
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  if (sh.getLastRow() > 0 && sh.getLastColumn() < n) {
    const have = sh.getRange(1, 1, 1, n).getValues()[0];
    COUNT_SCANS_HEADERS.forEach(function (h, i) { if (!have[i]) sh.getRange(1, i + 1).setValue(h); });
    sh.getRange(1, COUNT_SCANS_HEADERS.indexOf('gps') + 1, sh.getMaxRows(), 1).setNumberFormat('@');
  }
  countColsOk_ = true;
  return sh;
}
const COUNT_TEXT_COLS = ['scan_id', 'round_start', 'round_name', 'location', 'qr_raw', 'part_code', 'lot_no', 'pkg_ref', 'scanned_by', 'device', 'gps'];

function countScansSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(COUNT_SCANS_SHEET);
  if (!sh) sh = ss.insertSheet(COUNT_SCANS_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, COUNT_SCANS_HEADERS.length).setValues([COUNT_SCANS_HEADERS]);
    sh.setFrozenRows(1);
    COUNT_TEXT_COLS.forEach(function (name) {
      const col = COUNT_SCANS_HEADERS.indexOf(name) + 1;
      if (col > 0) sh.getRange(1, col, sh.getMaxRows(), 1).setNumberFormat('@');
    });
  }
  return countScansEnsureCols_(sh);
}

function readCountScans_(sh) {
  countScansEnsureCols_(sh);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const vals = sh.getRange(2, 1, last - 1, COUNT_SCANS_HEADERS.length).getValues();
  return vals.map(function (row, idx) {
    const o = { _row: idx + 2 };
    COUNT_SCANS_HEADERS.forEach(function (h, i) { o[h] = row[i]; });
    return o;
  });
}

// อ่านเฉพาะคอลัมน์ต้น ๆ ถึง status (scan_id / round_start / count_pass / qr_raw / status) สำหรับเช็กซ้ำตอนบันทึก
/** แถวของ CountScans แบบย่อ (จากแคช) สำหรับรอบ rs · รอบอื่นเก็บแค่ scan_id
 *  [scan_id, count_pass, qr_raw, deleted, loc, part, lot, at, qty, unit, by, ed, สูตร, หมายเหตุ] */
function countRowsSnap_(sh, rs) {
  countScansEnsureCols_(sh);
  return rowSnap_(COUNT_SCANS_SHEET, sh, rs, COUNT_SCANS_HEADERS.length, function (v) {
    const r = {}; COUNT_SCANS_HEADERS.forEach(function (h, i) { r[h] = v[i]; });
    const id = String(r.scan_id || '');
    if (String(r.round_start || '') !== rs) return [id];
    const pass = Math.max(1, Number(r.count_pass) || 1), qr = String(r.qr_raw || '');
    if (String(r.status || '') === 'deleted') return [id, pass, qr, 1];
    const at = fmt_(r.scanned_at);
    return [id, pass, qr, 0, String(r.location || ''), String(r.part_code || r.qr_raw || ''), String(r.lot_no || ''), at ? at.slice(0, 16) : '',
      r.qty === '' || r.qty == null ? '' : Number(r.qty), String(r.unit || ''), String(r.scanned_by || ''), fmt_(r.edited_at || r.saved_at) || '',
      countFormula_(r), // สูตรที่พิมพ์เอง เช่น "14×1000+964" (จากหมายเหตุ "นับ …")
      countNoteText_(r), // หมายเหตุที่คนนับเขียน (ไม่รวมสูตร) → ผังขึ้นสามเหลี่ยมแดงมุมช่อง
      String(r.gps || '')]; // พิกัด GPS ตอนบันทึก (lat,lng,±acc)
  }, function (v) { return String(v[0]); });
}
function readCountKeys_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  // อ่านคอลัมน์ต้น ๆ ถึง qr_raw + คอลัมน์ status แยก (ไม่อ่านคอลัมน์กลางที่ไม่ใช้) → ถือล็อกสั้นลง
  const nc = COUNT_SCANS_HEADERS.indexOf('qr_raw') + 1, cs = COUNT_SCANS_HEADERS.indexOf('status') + 1;
  const vals = sh.getRange(2, 1, last - 1, nc).getValues(), sts = sh.getRange(2, cs, last - 1, 1).getValues();
  return vals.map(function (row, idx) {
    const o = { _row: idx + 2 };
    for (let i = 0; i < nc; i++) o[COUNT_SCANS_HEADERS[i]] = row[i];
    o.status = sts[idx][0];
    return o;
  });
}
// ต่อคีย์ที่อ่านไว้ก่อนล็อกด้วยแถวใหม่ท้ายชีต · แถวสุดท้ายที่เคยอ่านไม่ตรงเดิม (มีการลบแถว) → อ่านใหม่ทั้งหมด
function countKeysCatchUp_(sh, rows) {
  countScansEnsureCols_(sh);
  const last = sh.getLastRow(), n = rows.length;
  if (!n || last < n + 1) return readCountKeys_(sh);
  const nc = COUNT_SCANS_HEADERS.length, vals = sh.getRange(n + 1, 1, last - n, nc).getValues();
  if (String(vals[0][0]) !== String(rows[n - 1].scan_id)) return readCountKeys_(sh);
  for (let i = 1; i < vals.length; i++) {
    const o = { _row: n + 1 + i };
    COUNT_SCANS_HEADERS.forEach(function (h, j) { o[h] = vals[i][j]; });
    rows.push(o);
  }
  return rows;
}
function countRowFull_(sh, r) {
  countScansEnsureCols_(sh);
  const row = sh.getRange(r, 1, 1, COUNT_SCANS_HEADERS.length).getValues()[0], o = { _row: r };
  COUNT_SCANS_HEADERS.forEach(function (h, i) { o[h] = row[i]; });
  return o;
}
function toCountClient_(o) {
  return {
    scan_id: String(o.scan_id || ''),
    round_start: String(o.round_start || ''),
    round_name: String(o.round_name || ''),
    count_pass: Math.max(1, Number(o.count_pass) || 1),
    scanned_at: fmt_(o.scanned_at),
    saved_at: fmt_(o.saved_at),
    location: String(o.location || ''),
    qr_raw: String(o.qr_raw || ''),
    part_code: String(o.part_code || ''),
    lot_no: String(o.lot_no || ''),
    qty: o.qty === '' || o.qty == null ? '' : Number(o.qty),
    unit: String(o.unit || ''),
    pkg_ref: String(o.pkg_ref || ''),
    scanned_by: String(o.scanned_by || ''),
    device: String(o.device || ''),
    status: String(o.status || 'active'),
    deleted_by: String(o.deleted_by || ''),
    deleted_at: fmt_(o.deleted_at),
    delete_reason: String(o.delete_reason || ''),
    qty_original: o.qty_original === '' || o.qty_original == null ? '' : Number(o.qty_original),
    edited_by: String(o.edited_by || ''),
    edited_at: fmt_(o.edited_at),
    edit_note: String(o.edit_note || ''),
    note: String(o.note || '')
  };
}

/** บันทึกการสแกนนับสต๊อกลงชีต CountScans แยกตาม round_start และ count_pass (ไม่ยุ่งกับชีต Scans หลัก) */
// พิกัดที่เครื่องส่งมา "lat,lng,acc" → ตรวจรูปแบบ (ไม่ถูก = ว่าง)
function countGps_(v) {
  const m = String(v || '').match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)(?:\s*,\s*±?(\d+(?:\.\d+)?))?\s*$/);
  if (!m || Math.abs(Number(m[1])) > 90 || Math.abs(Number(m[2])) > 180) return '';
  return Number(m[1]).toFixed(6) + ',' + Number(m[2]).toFixed(6) + (m[3] ? ',±' + Math.round(Number(m[3])) : '');
}
/** เติมพิกัดให้รายการที่บันทึกไปก่อนเครื่องหาตำแหน่งได้ · list = [{id, gps}] · เขียนเฉพาะช่อง gps ที่ยังว่าง */
function setCountGps(list) {
  list = (Array.isArray(list) ? list : []).slice(0, 200).map(function (x) { return { id: clean_(x && x.id, 60), gps: countGps_(x && x.gps) }; })
    .filter(function (x) { return x.id && x.gps; });
  if (!list.length) return { n: 0 };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = countScansSheet_(), last = sh.getLastRow(); if (last < 2) return { n: 0 };
    const cId = COUNT_SCANS_HEADERS.indexOf('scan_id') + 1, cG = COUNT_SCANS_HEADERS.indexOf('gps') + 1, idCol = sh.getRange(2, cId, last - 1, 1);
    let n = 0;
    list.forEach(function (x) {
      const f = idCol.createTextFinder(x.id).matchEntireCell(true).findNext(); if (!f) return;
      const r = f.getRow(), cell = sh.getRange(r, cG);
      if (String(cell.getValue() || '')) return;
      cell.setValue(x.gps); dirtyRows_.push(r); n++;
    });
    rowsCommit_();
    return { n: n };
  } finally {
    lock.releaseLock();
  }
}
function saveCountScans(items, roundStart, roundName) {
  if (!Array.isArray(items) || !items.length) return [];
  if (items.length > MAX_BATCH) throw new Error('ส่งได้ครั้งละไม่เกิน ' + MAX_BATCH + ' รายการ');
  // งานอ่านหนัก (คีย์กันซ้ำทั้งชีต + "นับเสร็จ") ทำก่อนล็อก → ในล็อกอ่านเพิ่มแค่แถวที่คนอื่นเพิ่งต่อท้าย (คนส่งพร้อมกันเยอะไม่ต้องรอคิวนาน)
  const sh = countScansSheet_();
  const rd0 = countRound_(), rs0 = String((rd0 && rd0.start) || '');
  // รอบปัจจุบัน → ใช้สำเนาในแคช + แถวใหม่จากชีต · รอบอื่น (ค้างส่งจากรอบก่อน) → อ่านทั้งชีตตามเดิม
  let rows = clean_(roundStart != null ? roundStart : rs0, 30) === rs0
    ? countRowsSnap_(sh, rs0).map(function (r, i) { return r.length > 1 ? { _row: i + 2, scan_id: r[0], round_start: rs0, count_pass: r[1], qr_raw: r[2], status: r[3] ? 'deleted' : 'active' } : { _row: i + 2, scan_id: r[0], round_start: null, status: '' }; })
    : readCountKeys_(sh);
  // ครั้งที่ปิดไปแล้วของแต่ละช่อง — ใช้แก้ count_pass ของเครื่องที่ยังไม่รู้ว่าคนก่อนกด "นับเสร็จ" แล้ว (การปิดหลังจากนี้ = หลังเวลาสแกน ไม่มีผล)
  let cst = null;
  try { cst = countMarks_(countRound_()); } catch (e) { cst = null; }
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    rows = countKeysCatchUp_(sh, rows);
    const round = countRound_();
    const rs = clean_(roundStart != null ? roundStart : ((round && round.start) || ''), 30);
    const rName = clean_(roundName != null ? roundName : ((round && round.name) || ''), 60);
    const byId = {}, activeByQr = {};
    rows.forEach(function (r) {
      byId[String(r.scan_id)] = r;
      if (r.round_start !== null && String(r.status || '') !== 'deleted' && String(r.round_start || '') === rs) {
        const p = Math.max(1, Number(r.count_pass) || 1);
        activeByQr[String(r.qr_raw) + '|' + p] = r;
      }
    });
    const allowDup = allowDuplicate_();
    const now = new Date();
    const results = [], toAppend = [];

    items.forEach(function (it) {
      const id = clean_(it.scan_id, 64);
      const loc = clean_(it.location, 40).toUpperCase();
      const chk = checkQr_(clean_(it.qr_raw, 500));
      const qr = chk.text;
      if (!id || !qr || !loc) { results.push({ scan_id: id, result: 'invalid', error: 'ข้อมูลไม่ครบ (QR / Location)' }); return; }
      if (chk.error) { results.push({ scan_id: id, result: 'invalid', error: chk.error }); return; }
      // รอบจบแล้ว: รับเฉพาะรายการที่สแกนก่อนเวลาจบ (ค้างส่งจากเครื่องที่ออฟไลน์)
      if (round && round.end && rs === String(round.start || '') && !byId[id] && !(function (d) { return !isNaN(d) && fmt_(d) <= String(round.end); })(new Date(it.scanned_at))) {
        results.push({ scan_id: id, result: 'invalid', error: 'รอบนับนี้จบแล้ว (' + String(round.end).slice(0, 16) + ') — บันทึกเพิ่มไม่ได้' }); return;
      }
      if (chk.fixed && chk.parsed) Object.assign(it, chk.parsed);
      if (byId[id]) { results.push({ scan_id: id, result: 'exists' }); return; }
      const itemRs = clean_(it.round_start != null ? it.round_start : rs, 30);
      const itemRn = clean_(it.round_name != null ? it.round_name : rName, 60);
      let pass = Math.max(1, Number(it.count_pass) || 1), passFrom = 0;
      if (cst && itemRs === rs) {
        const fixed = countFixPass_(cst, loc, pass, it.scanned_at, it.scanned_by);
        if (fixed !== pass) { passFrom = pass; pass = fixed; }
      }
      let dup = itemRs === rs ? activeByQr[qr + '|' + pass] : null;
      if (dup && dup._row) { // อ่านไว้ก่อนล็อก → ดูแถวจริงอีกครั้ง (อาจเพิ่งถูกลบ / ย้ายครั้ง)
        const f = countRowFull_(sh, dup._row);
        if (String(f.scan_id) === String(dup.scan_id) && (String(f.status || '') === 'deleted' || Math.max(1, Number(f.count_pass) || 1) !== pass)) dup = null;
      }
      if (dup && !allowDup && !it.allow_dup) { // allow_dup = ผู้นับยืนยันว่าคนละกล่อง (ป้ายเหมือนกัน)
        results.push({ scan_id: id, result: 'duplicate', existing: toCountClient_(dup._row ? countRowFull_(sh, dup._row) : dup) });
        return;
      }
      const scannedAt = it.scanned_at ? new Date(it.scanned_at) : now;
      const qty = it.qty === '' || it.qty == null || isNaN(Number(it.qty)) ? '' : Number(it.qty);
      const rec = {
        scan_id: id, round_start: itemRs, round_name: itemRn, count_pass: pass,
        scanned_at: isNaN(scannedAt.getTime()) ? now : scannedAt, saved_at: now,
        location: loc, qr_raw: qr, part_code: clean_(it.part_code, 80), lot_no: clean_(it.lot_no, 80),
        qty: qty, unit: clean_(it.unit, 10), pkg_ref: clean_(it.pkg_ref, 80),
        scanned_by: clean_(it.scanned_by, 60), device: clean_(it.device, 60),
        status: 'active', deleted_by: '', deleted_at: '', delete_reason: '',
        qty_original: '', edited_by: '', edited_at: '', edit_note: '', note: clean_(it.note, 200), gps: countGps_(it.gps)
      };
      toAppend.push(COUNT_SCANS_HEADERS.map(function (h) { return rec[h]; }));
      byId[id] = rec;
      if (itemRs === rs) activeByQr[qr + '|' + pass] = rec;
      results.push(passFrom ? { scan_id: id, result: 'saved', record: toCountClient_(rec), pass: pass, pass_from: passFrom } : { scan_id: id, result: 'saved', record: toCountClient_(rec) });
    });

    if (toAppend.length) {
      sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, COUNT_SCANS_HEADERS.length).setValues(toAppend);
      SpreadsheetApp.flush(); // ลงชีตก่อนปล่อยล็อก → คนถัดไปเห็นแถวนี้ ไม่เขียนทับ
    }
    return results;
  } finally {
    lock.releaseLock();
  }
}

/** ครั้งที่ควรเป็นจริงของรายการ: ถ้าครั้งที่ส่งมา "ปิดไปแล้ว" (มีคนกดนับเสร็จก่อนเวลาสแกน) และคนสแกนไม่ใช่คนที่กดปิด
 *  แปลว่าเครื่องนั้นยังไม่ได้ข้อมูลล่าสุด → เลื่อนไปครั้งถัดไปที่ยังเปิดอยู่ (ไม่ให้ยอดปนกับครั้งที่ปิดแล้ว)
 *  รายการของคนที่กดปิดเอง (ส่งค้างจากตอนออฟไลน์) หรือสแกนก่อนเวลาปิด คงครั้งเดิม */
function countFixPass_(st, loc, pass, scannedAt, by) {
  const m1 = st.marks && st.marks[loc];
  if (!m1) return pass;
  const closes = [m1].concat((st.marks2 && st.marks2[loc]) || []);
  const d = new Date(scannedAt);
  if (isNaN(d.getTime())) return pass;
  const at = fmt_(d), who = String(by || '').trim().toLowerCase();
  let p = pass;
  while (p <= closes.length) {
    const c = closes[p - 1];
    if (!c || at <= String(c[0] || '') || String(c[1] || '').trim().toLowerCase() === who) break;
    p++;
  }
  return p;
}

/** ดึงรายการนับสต๊อกจากชีต CountScans สำหรับรอบนับที่ระบุ (ไม่ยุ่งกับชีต Scans หลัก) */
function ss_photoSheet_() { const sh = book_().getSheetByName(PHOTO_SHEET); return sh && sh.getLastRow() > 1 ? sh : null; }
/** สูตรกล่องที่ผู้นับพิมพ์เอง (บันทึกไว้ในหมายเหตุเป็น "นับ 14×1000+964") · ใช้ค่าล่าสุด (แก้ยอด > ตอนบันทึก) */
function countFormula_(r) {
  const re = /นับ\s*([0-9.]+(?:\s*[×x*+]\s*[0-9.]+)+)/g;
  let last = '';
  [String(r.note || ''), String(r.edit_note || '')].forEach(function (s) { let m; while ((m = re.exec(s))) last = m[1].replace(/\s+/g, ''); });
  return last;
}
function countNoteText_(r) {
  return String(r.note || '').replace(/นับ\s*[0-9.]+(?:\s*[×x*+]\s*[0-9.]+)+/g, '').split('·').map(function (x) { return x.trim(); }).filter(String).join(' · ').slice(0, 150);
}
function getCountScans(roundStart, knownSig) {
  const round = countRound_();
  const rs = clean_(roundStart !== undefined ? roundStart : ((round && round.start) || ''), 30);
  const sh = book_().getSheetByName(COUNT_SCANS_SHEET);
  if (!sh || sh.getLastRow() < 2) return { items: [], roundStart: rs, sig: '0' };
  const rows = countRowsSnap_(sh, rs), items = [], nPhoto = {}, psh = ss_photoSheet_();
  let maxAt = '', pTotal = 0;
  // จำนวนรูปแนบต่อ scan_id (ไม่รวมรูปที่ลบ) → หน้านับสต๊อกบอกได้ว่ารายการไหนไม่มีรูป
  if (psh) {
    const ci = PHOTO_HEADERS.indexOf('scan_id'), cs = PHOTO_HEADERS.indexOf('status');
    rowSnap_(PHOTO_SHEET, psh, '', cs + 1, function (v) { return String(v[cs]) === 'deleted' ? '' : String(v[ci]); }, function (v) { return String(v[0]); })
      .forEach(function (k) { if (k) { nPhoto[k] = (nPhoto[k] || 0) + 1; pTotal++; } });
  }
  rows.forEach(function (r) {
    if (r.length < 5) return; // รอบอื่น / ลบแล้ว
    if (r[11] > maxAt) maxAt = r[11];
    items.push([r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11].slice(0, 16), r[0], r[2], r[1], nPhoto[r[0]] || 0, r[12], r[13], r[14] || '']);
  });
  const sig = items.length + ':' + maxAt + ':p' + pTotal;
  if (knownSig && String(knownSig) === sig) return { same: true, roundStart: rs, sig: sig }; // ไม่มีอะไรเปลี่ยน → ไม่ต้องส่งรายการทั้งหมดกลับ (เบาเน็ตมือถือ)
  return { items: items, roundStart: rs, sig: sig };
}

/** ยอดนับ "กอง/พาเลท" (ป้าย TAG-…) ของรอบนับปัจจุบัน รวมต่อรหัส Part — ให้แอป H9 Part Location ใช้เป็นยอดตั้งต้นของ Workshop
 *  ต่อกอง: ใช้ครั้งที่แอดมินยึด ถ้าไม่มีใช้ครั้งล่าสุดที่มีการนับ · ไม่รวมรายการที่ลบ และชื่อคนนับที่เป็น test/ทดสอบ
 *  แคชตามเวอร์ชันข้อมูล (มีการบันทึก → เวอร์ชันเปลี่ยน → คำนวณใหม่) */
function getTagCountSummary() {
  const ver = curCountVer_(), cache = CacheService.getScriptCache(), ck = 'tg:' + ver;
  const hit = cache.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  const round = countRound_(), rs = (round && round.start) || '';
  const out = { round: rs, name: (round && round.name) || '', now: fmt_(new Date()), parts: {} };
  const sh = book_().getSheetByName(COUNT_SCANS_SHEET);
  if (rs && sh && sh.getLastRow() > 1) {
    const adopt = countAdopt_(round), rows = [], maxPass = {};
    readCountScans_(sh).forEach(function (r) {
      if (String(r.status || '') === 'deleted' || String(r.round_start || '') !== rs) return;
      const loc = String(r.location || '').toUpperCase();
      if (!/^TAG-/.test(loc) || /test|ทดสอบ/i.test(String(r.scanned_by || ''))) return;
      const pass = Math.max(1, Number(r.count_pass) || 1);
      if (!maxPass[loc] || pass > maxPass[loc]) maxPass[loc] = pass;
      rows.push({ loc: loc, pass: pass, r: r });
    });
    rows.forEach(function (x) {
      const a = adopt[x.loc], use = a && a[0] ? a[0] : maxPass[x.loc];
      if (x.pass !== use) return;
      const code = String(x.r.part_code || '').trim().toUpperCase(), q = Number(x.r.qty);
      if (!code || !(q > 0)) return;
      const at = fmt_(x.r.scanned_at);
      const g = out.parts[code] || (out.parts[code] = { qty: 0, unit: String(x.r.unit || ''), piles: {}, first: at, last: at });
      g.qty = Math.round((g.qty + q) * 1000) / 1000;
      const pl = x.loc.replace(/^TAG-(?:\d{10}-)?/, '');
      g.piles[pl] = Math.round(((g.piles[pl] || 0) + q) * 1000) / 1000;
      if (at && (!g.first || at < g.first)) g.first = at;
      if (at > g.last) g.last = at;
    });
  }
  try { const j = JSON.stringify(out); if (j.length < 95000) cache.put(ck, j, 300); } catch (e) {}
  return out;
}

// ===== รอบนับที่ผ่านมา: รายการรอบ + ลบทั้งรอบ (ต้องใส่รหัสแอดมิน) =====
const COUNT_ADMIN_PIN = '4321';
/** สรุปทุกรอบที่มีข้อมูลในชีต CountScans (ไม่รวมรายการที่ลบแล้ว) · เรียงใหม่สุดก่อน */
function listCountRounds() {
  const cur = countRound_(), curStart = (cur && cur.start) || '';
  const sh = book_().getSheetByName(COUNT_SCANS_SHEET), map = {};
  if (sh && sh.getLastRow() > 1) {
    readCountScans_(sh).forEach(function (r) {
      if (String(r.status || '') === 'deleted') return;
      const k = String(r.round_start || '');
      const g = map[k] || (map[k] = { start: k, name: String(r.round_name || ''), items: 0, locs: {}, by: {}, first: '', last: '' });
      g.items++; g.locs[String(r.location || '')] = 1; if (r.scanned_by) g.by[String(r.scanned_by)] = 1;
      if (r.round_name) g.name = String(r.round_name);
      const at = fmt_(r.scanned_at);
      if (at && (!g.first || at < g.first)) g.first = at;
      if (at && at > g.last) g.last = at;
    });
  }
  // รอบที่เคยพักไว้ (กลับไปใช้รอบเก่า) แม้ยังไม่มีรายการนับ → ให้กลับมาใช้ได้
  if (cur && cur.past) Object.keys(cur.past).forEach(function (k) { if (k && !map[k]) map[k] = { start: k, name: String(cur.past[k].name || ''), items: 0, locs: {}, by: {}, first: '', last: '' }; });
  const rounds = Object.keys(map).map(function (k) {
    const g = map[k];
    return { start: g.start, name: g.name, items: g.items, locs: Object.keys(g.locs).length, by: Object.keys(g.by), first: g.first, last: g.last, current: g.start === curStart };
  }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
  return { rounds: rounds, current: curStart };
}
/** ลบทั้งรอบ (soft delete: status = deleted เก็บผู้ลบ/เวลา) · ต้องใส่รหัสแอดมินที่ถูกต้อง
 *  ถ้าลบรอบปัจจุบัน → เลื่อนเวลาเริ่มรอบเป็นตอนนี้ (ผล "นับเสร็จ" เก่าจะไม่ถูกนับ) */
function deleteCountRound(roundStart, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const rs = clean_(roundStart, 30);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = countScansSheet_();
    const rows = readCountScans_(sh);
    const ci = COUNT_SCANS_HEADERS.indexOf('status') + 1;
    const now = new Date(), who = clean_(by, 60);
    let n = 0;
    rows.forEach(function (r) {
      if (String(r.round_start || '') !== rs || String(r.status || '') === 'deleted') return;
      sh.getRange(r._row, ci, 1, 4).setValues([['deleted', who, now, 'ลบทั้งรอบ ' + rs]]);
      n++;
    });
    const cur = countRound_();
    if (cur && String(cur.start || '') === rs) {
      cur.start = fmt_(new Date()).slice(0, 19); cur.at = fmt_(new Date()); cur.by = who;
      PropertiesService.getScriptProperties().setProperty('COUNT_ROUND', JSON.stringify(cur));
    }
    return { deleted: n, state: getCountState() };
  } finally {
    lock.releaseLock();
  }
}

/** ครั้งนับของรายการนี้ถูกปิดอยู่ และเป็นครั้งล่าสุดที่ปิด → เขียนแถวยกเลิกการปิด · คืน pass ที่เปิดกลับ (0 = ไม่ได้ทำ) */
function reopenPassIfClosed_(rec, by) {
  const round = countRound_(), rs = (round && round.start) || '';
  if (String(rec.round_start || '') !== rs) return 0;
  const loc = String(rec.location || ''), pass = Math.max(1, Number(rec.count_pass) || 1);
  if (!loc) return 0;
  const st = getCountState(), m1 = st.marks[loc], m2 = st.marks2[loc] || [];
  let markPass = 0;
  if (pass === 1 && m1 && !m2.length) markPass = 1;
  else if (pass >= 2 && m1 && m2.length === pass - 1) markPass = 2;
  if (!markPass) return 0;
  const sh = markSheet_(), row = sh.getLastRow() + 1;
  sh.getRange(row, 1).setNumberFormat('@');
  sh.getRange(row, 1, 1, MARK_HEADERS.length).setValues([[fmt_(new Date()), loc, 0, clean_(by, 60) + ' (ลบรายการ)', markPass]]);
  return pass;
}
/** ตามแก้ช่องที่ "ลบรายการหลังกดนับเสร็จ" ก่อนมีการเปิดครั้งนั้นกลับอัตโนมัติ
 *  หา: ครั้งนับที่ปิดแล้ว · มีรายการของครั้งนั้นถูกลบหลังเวลาปิด · ไม่เหลือรายการของครั้งนั้นเลย
 *  apply = true (ต้องใส่รหัสแอดมิน) → ยกเลิกการปิดตั้งแต่ครั้งนั้นขึ้นไป (รวมครั้งที่ปิดทับภายหลัง) */
function repairDeletedClosures(pin, apply, by) {
  if (apply && String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const round = countRound_(), rs = (round && round.start) || '';
    const st = getCountState();
    const sh = book_().getSheetByName(COUNT_SCANS_SHEET);
    const rows = sh && sh.getLastRow() > 1 ? readCountScans_(sh) : [];
    const active = {}, deleted = {};
    rows.forEach(function (r) {
      if (String(r.round_start || '') !== rs) return;
      const k = String(r.location || '') + '|' + Math.max(1, Number(r.count_pass) || 1);
      if (String(r.status || '') === 'deleted') (deleted[k] = deleted[k] || []).push(fmt_(r.deleted_at));
      else active[k] = (active[k] || 0) + 1;
    });
    const out = [];
    Object.keys(st.marks).forEach(function (loc) {
      const closes = [st.marks[loc]].concat(st.marks2[loc] || []); // closes[i] = ครั้งที่ i+1 [at, by]
      for (let i = 0; i < closes.length; i++) {
        const p = i + 1, k = loc + '|' + p, at = String(closes[i][0] || '');
        const del = (deleted[k] || []).filter(function (d) { return d > at; });
        if (del.length && !active[k]) {
          out.push({ loc: loc, pass: p, closedAt: at, closedBy: String(closes[i][1] || ''), deleted: del.length, lastDeleted: del.sort().pop(),
                     laterPasses: closes.length - p, curPass: closes.length + 1 });
          break; // ครั้งแรกที่ผิดของช่องนี้ (ครั้งหลังจากนั้นถูกยกเลิกไปด้วย)
        }
      }
    });
    if (apply && out.length) {
      const msh = markSheet_(), now = fmt_(new Date()), who = clean_(by, 60) + ' (ตามแก้ลบหลังปิด)', vals = [];
      out.forEach(function (x) {
        const n2 = (st.marks2[x.loc] || []).length;
        if (x.pass === 1) vals.push([now, x.loc, 0, who, 1]);
        else for (let j = n2; j > x.pass - 2; j--) vals.push([now, x.loc, 0, who, 2]);
      });
      const r0 = msh.getLastRow() + 1;
      msh.getRange(r0, 1, vals.length, 1).setNumberFormat('@');
      msh.getRange(r0, 1, vals.length, MARK_HEADERS.length).setValues(vals);
    }
    return { items: out, applied: !!apply, countState: apply ? getCountState() : null };
  } finally {
    lock.releaseLock();
  }
}
function deleteCountScan(scanId, by, reason) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const out = countDeleteOne_(countScansSheet_(), scanId, by, reason, new Date());
    if (!out) throw new Error('ไม่พบรายการนับนี้');
    rowsCommit_();
    if (out.reopened) out.countState = getCountState();
    return out;
  } finally {
    lock.releaseLock();
  }
}
/** ลบ 1 รายการ (ต้องถือล็อกอยู่แล้ว) · หาแถวด้วย TextFinder + เขียน 4 คอลัมน์ในครั้งเดียว (ไม่อ่านทั้งชีต → เร็ว) */
function countDeleteOne_(sh, scanId, by, reason, now) {
  const last = sh.getLastRow(); if (last < 2 || !scanId) return null;
  const c = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(scanId)).matchEntireCell(true).findNext();
  if (!c) return null;
  const hit = countRowFull_(sh, c.getRow());
  if (String(hit.status || '') === 'deleted') { const o0 = toCountClient_(hit); o0.reopened = 0; o0.already = 1; return o0; } // เคยลบไปแล้ว
  const who = clean_(by, 60), why = clean_(reason, 200);
  dirtyRows_.push(hit._row);
  // status, deleted_by, deleted_at, delete_reason อยู่ติดกัน
  sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('status') + 1, 1, 4).setValues([['deleted', who, now, why]]);
  hit.status = 'deleted'; hit.deleted_by = who; hit.deleted_at = now; hit.delete_reason = why;
  const out = toCountClient_(hit);
  // ลบรายการของครั้งนับที่กด "นับเสร็จ" ไปแล้ว → เปิดครั้งนั้นกลับเป็นยังไม่ปิด
  // (กันกรณีลบของที่นับไปแล้วช่องยังขึ้นว่านับแล้ว แล้วคนถัดไปกลายเป็นนับครั้งที่ 2)
  out.reopened = reopenPassIfClosed_(hit, by);
  return out;
}

/** แอดมินลบยอดที่ผู้นับบันทึกไว้ (หลายรายการพร้อมกัน) · ต้องมีรหัสแอดมิน + หมายเหตุ — ทำเครื่องหมาย deleted ในชีต (ไม่หายจริง) */
function adminDeleteCountScans(scanIds, by, pin, note) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  note = clean_(note, 150);
  if (!note) throw new Error('กรุณาใส่หมายเหตุ');
  const ids = (Array.isArray(scanIds) ? scanIds : []).map(function (x) { return String(x); }).filter(String).slice(0, 200);
  if (!ids.length) throw new Error('ไม่ได้เลือกรายการ');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let n = 0, already = 0;
  try {
    const sh = countScansSheet_(), now = new Date();
    ids.forEach(function (id) { const o = countDeleteOne_(sh, id, by, '[แอดมินลบ] ' + note, now); if (o && o.already) already++; else if (o) n++; });
  } finally { lock.releaseLock(); }
  return { deleted: n, already: already, countState: getCountState() };
}

/** แอดมินแก้ยอดที่ผู้นับบันทึกไว้แล้ว · edits = [{ id, qty }] · ต้องมีรหัสแอดมิน + หมายเหตุ
 *  เก็บยอดเดิมครั้งแรกไว้ใน qty_original + ใคร/เมื่อไร/เหตุผลใน edited_by/edited_at/edit_note (ตรวจย้อนหลังได้) */
function adminEditCountScans(edits, by, pin, note) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const who = clean_(by, 60);
  if (!who) throw new Error('กรุณาระบุชื่อ');
  note = clean_(note, 150);
  if (!note) throw new Error('กรุณาใส่หมายเหตุ');
  const want = {}, wantPart = {};
  (Array.isArray(edits) ? edits : []).slice(0, 200).forEach(function (e) {
    const id = clean_(e && e.id, 64);
    if (!id) return;
    // แก้รหัส Material (part) ได้ด้วย · ส่งมาเฉพาะรหัสก็ได้ (ไม่แก้ยอด)
    if (e.part != null && String(e.part).trim() !== '') wantPart[id] = clean_(String(e.part).trim().toUpperCase(), 80);
    if (e.qty === undefined && wantPart[id]) return;
    const q = Number(e.qty);
    if (e.qty === '' || e.qty == null || !isFinite(q) || q < 0) throw new Error('จำนวนไม่ถูกต้อง');
    want[id] = Math.round(q * 1000) / 1000;
  });
  Object.keys(wantPart).forEach(function (id) { if (want[id] === undefined) want[id] = null; }); // null = ไม่แก้ยอด
  if (!Object.keys(want).length) throw new Error('ไม่มีรายการที่แก้');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = countScansSheet_(), now = new Date(), last = sh.getLastRow();
    const cQ = COUNT_SCANS_HEADERS.indexOf('qty') + 1, cO = COUNT_SCANS_HEADERS.indexOf('qty_original') + 1, cP = COUNT_SCANS_HEADERS.indexOf('part_code') + 1;
    const cB = COUNT_SCANS_HEADERS.indexOf('edited_by') + 1;   // edited_by, edited_at, edit_note ติดกัน
    let n = 0;
    // หาแถวด้วย TextFinder ทีละรายการ (ไม่อ่านทั้งชีต → เร็วขึ้นมากเมื่อชีตใหญ่)
    const rows = last < 2 ? [] : Object.keys(want).map(function (id) {
      const c = sh.getRange(2, 1, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
      return c ? countRowFull_(sh, c.getRow()) : null;
    }).filter(Boolean);
    rows.forEach(function (r) {
      const id = String(r.scan_id);
      if (want[id] === undefined || String(r.status || '') === 'deleted') return;
      const cur = Number(r.qty) || 0, curPart = String(r.part_code || r.qr_raw || '');
      const qtyCh = want[id] !== null && cur !== want[id], partCh = !!wantPart[id] && wantPart[id] !== curPart.toUpperCase();
      if (!qtyCh && !partCh) return;
      const tags = [];
      if (qtyCh) {
        if (r.qty_original === '' || r.qty_original == null) sh.getRange(r._row, cO).setValue(cur);
        sh.getRange(r._row, cQ).setValue(want[id]);
        tags.push('[แอดมินแก้ยอด] ' + cur + ' → ' + want[id]);
      }
      if (partCh) {
        sh.getRange(r._row, cP).setValue(wantPart[id]);
        tags.push('[แอดมินแก้รหัส] ' + curPart + ' → ' + wantPart[id]);
      }
      sh.getRange(r._row, cB, 1, 3).setValues([[who, now, (tags.join(' · ') + ' · ' + note + (r.edit_note ? ' · ' + r.edit_note : '')).slice(0, 200)]]);
      n++;
    });
    return { edited: n };
  } finally { lock.releaseLock(); }
}

/**
 * แอดมิน: แยก "ผู้นับคนที่ 2" ที่บันทึกซ้อนอยู่ในครั้งที่ 1 ของช่องเดียวกัน ให้ไปเป็นครั้งที่ 2
 * opts = { who: ชื่อผู้นับที่จะย้าย, loc: (ว่าง = ทุกช่องในรอบนี้ที่ 'who' ซ้อนกับคนอื่น), apply: true/false (false = ดูตัวอย่าง) }
 * - ย้ายเฉพาะรายการที่ยังไม่ถูกลบ ในรอบนับปัจจุบัน และอยู่ครั้งที่ 1 · ข้ามช่องที่มีครั้งที่ 2 อยู่แล้ว
 * - ถ้าครั้งที่ 1 ของช่องนั้นถูกกด "นับเสร็จ" ไว้แล้ว จะบันทึกการปิดครั้งที่ 2 ให้ด้วย (ผู้ปิด = who)
 */
function adminSplitPass(opts, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  opts = opts || {};
  const who = clean_(opts.who, 60), wk = who.toLowerCase();
  if (!who) throw new Error('ระบุชื่อผู้นับที่จะย้าย');
  const onlyLoc = clean_(opts.loc, 30), apply = !!opts.apply;
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const round = countRound_(), rs = String((round && round.start) || '');
    const sh = countScansSheet_();
    const rows = readCountScans_(sh).filter(function (r) {
      return String(r.status || '') !== 'deleted' && String(r.round_start || '') === rs && (!onlyLoc || String(r.location) === onlyLoc);
    });
    const byLoc = {};
    rows.forEach(function (r) { (byLoc[String(r.location)] = byLoc[String(r.location)] || []).push(r); });
    const st0 = getCountState();   // ช่องที่ครั้งที่ 1 ถูกกดนับเสร็จแล้ว (เฉพาะรอบนี้)
    const out = [], skipped = [], now = new Date(), nowS = fmt_(now);
    Object.keys(byLoc).forEach(function (loc) {
      const rs1 = byLoc[loc].filter(function (r) { return Math.max(1, Number(r.count_pass) || 1) === 1; });
      const others = rs1.filter(function (r) { return String(r.scanned_by || '').trim().toLowerCase() !== wk; });
      const mine = rs1.filter(function (r) { return String(r.scanned_by || '').trim().toLowerCase() === wk; });
      if (!mine.length || !others.length) return;     // ไม่ได้ซ้อนกับคนอื่น
      if (byLoc[loc].some(function (r) { return (Number(r.count_pass) || 1) >= 2; })) { skipped.push({ loc: loc, why: 'มีครั้งที่ 2 อยู่แล้ว' }); return; }
      const closeIt = !!(st0.marks && st0.marks[loc]);
      out.push({ loc: loc, moved: mine.length, keep: others.length, others: Array.from(new Set(others.map(function (r) { return String(r.scanned_by || ''); }))), closePass2: closeIt });
      if (!apply) return;
      mine.forEach(function (r) {
        const set = function (h, v) { sh.getRange(r._row, COUNT_SCANS_HEADERS.indexOf(h) + 1).setValue(v); };
        set('count_pass', 2); set('edited_by', clean_(by, 60)); set('edited_at', now);
        set('edit_note', clean_('[แอดมินแยกผู้นับ] ย้ายจากครั้งที่ 1 เป็นครั้งที่ 2 ' + (r.edit_note ? '· ' + r.edit_note : ''), 200));
      });
      if (closeIt) {
        const ms = markSheet_(), row = ms.getLastRow() + 1;
        ms.getRange(row, 1).setNumberFormat('@');
        ms.getRange(row, 1, 1, MARK_HEADERS.length).setValues([[nowS, loc, 1, who, 2]]);
      }
    });
    return { applied: apply, who: who, locs: out, skipped: skipped, countState: apply ? getCountState() : null };
  } finally {
    lock.releaseLock();
  }
}

/** แอดมินรวมแถว: ย้ายรายการนับ (รอบปัจจุบัน) จากช่อง <from>NN-X ไป <to>NN-X เลขช่องเดิม เช่น CH-01-02A → CH-02-02A
 *  ช่องปลายทางที่มีการนับ/ปิดนับอยู่แล้ว = ชนกัน → ข้าม (ไม่ผสมยอดเอง) · apply=false → แค่ดูตัวอย่าง */
function adminMoveLocPrefix(opts, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  opts = opts || {};
  const from = clean_(opts.from, 12).toUpperCase(), to = clean_(opts.to, 12).toUpperCase(), apply = !!opts.apply, merge = !!opts.merge;
  if (!/^[A-Z]+-\d+-$/.test(from) || !/^[A-Z]+-\d+-$/.test(to) || from === to) throw new Error('รูปแบบแถวไม่ถูกต้อง (เช่น CH-01- → CH-02-)');
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const round = countRound_(), rs = String((round && round.start) || '');
    if (!rs) throw new Error('ยังไม่มีรอบนับ');
    const sh = countScansSheet_();
    const rows = readCountScans_(sh).filter(function (r) { return String(r.status || '') !== 'deleted' && String(r.round_start || '') === rs; });
    const used = {};   // ช่องปลายทางที่มีข้อมูลอยู่แล้ว
    rows.forEach(function (r) { const l = String(r.location || ''); if (l.indexOf(to) === 0) used[l] = 1; });
    const ms = markSheet_(), mrows = ms.getLastRow() > 1 ? ms.getRange(2, 1, ms.getLastRow() - 1, MARK_HEADERS.length).getValues() : [];
    const destMarked = {}, marks = [], stz = book_().getSpreadsheetTimeZone() || TZ;   // [แถวในชีต, loc]
    mrows.forEach(function (m, i) {
      const l = String(m[1] || ''), at = m[0] instanceof Date ? fmtTz_(m[0], stz) : String(m[0] || '');
      if (!l || at < rs) return;   // ของรอบเก่า ไม่แตะ (เทียบแบบเดียวกับ getCountState)
      if (l.indexOf(to) === 0) { used[l] = 1; destMarked[l] = 1; }
      if (l.indexOf(from) === 0) marks.push([i + 2, l]);
    });
    const byLoc = {};
    rows.forEach(function (r) { const l = String(r.location || ''); if (l.indexOf(from) === 0) (byLoc[l] = byLoc[l] || []).push(r); });
    marks.forEach(function (x) { byLoc[x[1]] = byLoc[x[1]] || []; });
    const moves = [], collide = [], merged = [], now = new Date();
    Object.keys(byLoc).sort().forEach(function (l) {
      const nl = to + l.slice(from.length);
      if (used[nl] && merge) {   // ช่องชน + เลือกรวม → ย้ายรายการเข้าปลายทาง · พาร์ทเดียวกับที่ปลายทางมีอยู่แล้ว = แปลงเป็นการนับครั้งถัดไป (นับ 2, 3, …)
        const maxP = {};   // ครั้งที่สูงสุดของแต่ละพาร์ทที่ปลายทาง
        rows.forEach(function (r) { if (String(r.location || '') === nl) { const pk = String(r.part_code || '').toUpperCase(), p = Math.max(1, Number(r.count_pass) || 1); if (!maxP[pk] || p > maxP[pk]) maxP[pk] = p; } });
        const plan = byLoc[l].map(function (r) {
          const pk = String(r.part_code || '').toUpperCase(), p0 = Math.max(1, Number(r.count_pass) || 1);
          return { r: r, pk: pk, p0: p0, p1: maxP[pk] ? maxP[pk] + p0 : p0 };
        });
        const renum = plan.filter(function (x) { return x.p1 !== x.p0; });
        const seenPart = {}, parts = [];
        renum.forEach(function (x) { const k = x.pk + '|' + x.p0 + '>' + x.p1; if (!seenPart[k]) { seenPart[k] = 1; parts.push({ part: x.pk, from: x.p0, to: x.p1 }); } });
        merged.push({ from: l, to: nl, moved: plan.length - renum.length, renum: renum.length, parts: parts });
        if (!apply) return;
        plan.forEach(function (x) {
          const r = x.r, set = function (h, v) { sh.getRange(r._row, COUNT_SCANS_HEADERS.indexOf(h) + 1).setValue(v); };
          set('location', nl); set('edited_by', clean_(by, 60)); set('edited_at', now);
          if (x.p1 !== x.p0) set('count_pass', x.p1);
          set('edit_note', clean_('[แอดมินรวมแถว] รวมจาก ' + l + (x.p1 !== x.p0 ? ' (ครั้งที่ ' + x.p0 + ' → ' + x.p1 + ')' : '') + (r.edit_note ? ' · ' + r.edit_note : ''), 200));
        });
        if (!destMarked[nl]) marks.forEach(function (x) { if (x[1] === l) ms.getRange(x[0], 2).setValue(nl); });   // ปลายทางยังไม่ปิดนับ → ใช้สถานะปิดของต้นทาง
        return;
      }
      if (used[nl]) { collide.push({ from: l, to: nl, n: byLoc[l].length }); return; }
      moves.push({ from: l, to: nl, n: byLoc[l].length });
      if (!apply) return;
      byLoc[l].forEach(function (r) {
        const set = function (h, v) { sh.getRange(r._row, COUNT_SCANS_HEADERS.indexOf(h) + 1).setValue(v); };
        set('location', nl); set('edited_by', clean_(by, 60)); set('edited_at', now);
        set('edit_note', clean_('[แอดมินรวมแถว] ย้ายจาก ' + l + (r.edit_note ? ' · ' + r.edit_note : ''), 200));
      });
      marks.forEach(function (x) { if (x[1] === l) ms.getRange(x[0], 2).setValue(nl); });
    });
    return { applied: apply, from: from, to: to, moves: moves, collisions: collide, merged: merged, countState: apply ? getCountState() : null };
  } finally {
    lock.releaseLock();
  }
}

// ===== คีเวิร์ดค้นหาพาร์ท (แอดมินเพิ่ม/ลบ) — เก็บกลาง ทุกเครื่องเห็นเหมือนกัน =====
const PKW_SHEET = 'PartKeywords';
const PKW_HEADERS = ['at', 'part', 'keyword', 'by', 'status', 'deleted_by', 'deleted_at'];
const PKW_MAX_PER_PART = 10;
function pkwNorm_(s) { return String(s || '').toUpperCase().replace(/[\s\-_.\/]/g, ''); }
function pkwSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(PKW_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PKW_SHEET);
    sh.getRange(1, 1, 1, PKW_HEADERS.length).setValues([PKW_HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), PKW_HEADERS.length).setNumberFormat('@');
  }
  return sh;
}
function pkwRows_() {
  const sh = book_().getSheetByName(PKW_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, PKW_HEADERS.length).getValues().map(function (r, i) {
    return { _row: i + 2, part: String(r[1] || ''), keyword: String(r[2] || ''), status: String(r[4] || 'active') };
  });
}
function pkwMap_() {
  const m = {};
  pkwRows_().forEach(function (r) {
    if (r.status === 'deleted' || !r.part || !r.keyword) return;
    (m[r.part] = m[r.part] || []).push(r.keyword);
  });
  return m;
}
function pkwVer_() { return Number(PropertiesService.getScriptProperties().getProperty('PKW_VER') || 0); }
/** sinceVer = เวอร์ชันที่เครื่องมีอยู่ → ไม่เปลี่ยนก็ตอบ unchanged (ไม่ส่งข้อมูลซ้ำ) */
function getPartKeywords(sinceVer) {
  const v = pkwVer_();
  if (sinceVer && Number(sinceVer) === v && v > 0) return { ver: v, unchanged: true };
  return { ver: v, kw: pkwMap_() };
}
function pkwCheckArgs_(part, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  part = clean_(part, 40);
  if (!part) throw new Error('ไม่ระบุรหัสพาร์ท');
  return part;
}
function addPartKeywords(part, keywords, by, pin) {
  part = pkwCheckArgs_(part, pin);
  const want = [];
  (Array.isArray(keywords) ? keywords : String(keywords || '').split(/[,\n]/)).forEach(function (k) {
    k = clean_(k, 40); if (k && want.indexOf(k) < 0) want.push(k);
  });
  if (!want.length) throw new Error('ยังไม่ได้ใส่คีเวิร์ด');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const map = pkwMap_(), mine = map[part] || [], have = {};
    mine.forEach(function (k) { have[pkwNorm_(k)] = 1; });
    const shared = {}, add = [];
    want.forEach(function (k) {
      const n = pkwNorm_(k); if (!n || have[n]) return;
      have[n] = 1; add.push(k);
      let c = 0; Object.keys(map).forEach(function (p) { if (p !== part && map[p].some(function (x) { return pkwNorm_(x) === n; })) c++; });
      if (c) shared[k] = c;
    });
    if (mine.length + add.length > PKW_MAX_PER_PART) throw new Error('คีเวิร์ดต่อพาร์ทได้ไม่เกิน ' + PKW_MAX_PER_PART + ' คำ');
    if (add.length) {
      const sh = pkwSheet_(), now = fmt_(new Date());
      sh.getRange(sh.getLastRow() + 1, 1, add.length, PKW_HEADERS.length).setValues(add.map(function (k) { return [now, part, k, clean_(by, 60), 'active', '', '']; }));
      PropertiesService.getScriptProperties().setProperty('PKW_VER', String(Date.now()));
    }
    return { part: part, kw: mine.concat(add), added: add, shared: shared, ver: pkwVer_() };
  } finally { lock.releaseLock(); }
}
function deletePartKeyword(part, keyword, by, pin) {
  part = pkwCheckArgs_(part, pin);
  const n = pkwNorm_(keyword);
  if (!n) throw new Error('ไม่ระบุคีเวิร์ด');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = pkwSheet_(), now = fmt_(new Date());
    let hit = 0;
    pkwRows_().forEach(function (r) {
      if (r.part !== part || r.status === 'deleted' || pkwNorm_(r.keyword) !== n) return;
      sh.getRange(r._row, 5, 1, 3).setValues([['deleted', clean_(by, 60), now]]); hit++;
    });
    if (hit) PropertiesService.getScriptProperties().setProperty('PKW_VER', String(Date.now()));
    return { part: part, kw: pkwMap_()[part] || [], deleted: hit, ver: pkwVer_() };
  } finally { lock.releaseLock(); }
}

function updateCountQty(scanId, newQty, by, note) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const q = Number(newQty);
    if (newQty === '' || newQty == null || isNaN(q) || q < 0) throw new Error('จำนวนไม่ถูกต้อง');
    const sh = countScansSheet_();
    const rows = readCountScans_(sh);
    const hit = rows.find(function (r) { return String(r.scan_id) === String(scanId); });
    if (!hit) throw new Error('ไม่พบรายการนับนี้');
    const now = new Date();
    dirtyRows_.push(hit._row);
    if (hit.qty_original === '' || hit.qty_original == null) {
      sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('qty_original') + 1).setValue(hit.qty);
      hit.qty_original = hit.qty;
    }
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('qty') + 1).setValue(q);
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edited_by') + 1).setValue(clean_(by, 60));
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edited_at') + 1).setValue(now);
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edit_note') + 1).setValue(clean_(note, 200));
    hit.qty = q; hit.edited_by = clean_(by, 60); hit.edited_at = now; hit.edit_note = clean_(note, 200);
    rowsCommit_();
    return toCountClient_(hit);
  } finally {
    lock.releaseLock();
  }
}

/** เติม Lot ให้รายการนับที่บันทึกแบบไม่มี Lot จาก QR ที่สแกนทีหลัง (กล่องเดียวกัน)
 *  o = { part, lot, qr, pkg, qty ('' = ใช้ยอดเดิม) } · รหัสต้องตรงกับรายการเดิม · QR ต้องไม่ซ้ำกับรายการอื่นในรอบ/ครั้งเดียวกัน
 *  ลบหมายเหตุ "ไม่มี Lot" (และ "ไม่มี QR code" ถ้ามี QR) ออก · บันทึกประวัติใน edit_note */
function fillCountLot(scanId, o, by, pin) {
  by = clean_(by, 60); if (!by) throw new Error('กรุณาเลือกชื่อผู้ใช้');
  o = o || {};
  const lot = clean_(o.lot, 80), part = clean_(o.part, 80).toUpperCase(), qr = clean_(o.qr, 500), pkg = clean_(o.pkg, 80);
  if (!lot) throw new Error('QR นี้ไม่มีเลข Lot');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = countScansSheet_(), rows = readCountScans_(sh);
    const hit = rows.find(function (r) { return String(r.scan_id) === String(scanId); });
    if (!hit) throw new Error('ไม่พบรายการนับนี้');
    if (String(hit.status) === 'deleted') throw new Error('รายการนี้ถูกลบแล้ว');
    if (String(hit.lot_no || '').trim()) throw new Error('รายการนี้มี Lot แล้ว (' + hit.lot_no + ')');
    if (part && String(hit.part_code || '').trim().toUpperCase() !== part) throw new Error('รหัสสินค้าไม่ตรงกับรายการเดิม (' + hit.part_code + ')');
    if (qr) {
      const pass = Math.max(1, Number(hit.count_pass) || 1);
      const dup = rows.find(function (r) { return r !== hit && String(r.status) !== 'deleted' && String(r.qr_raw) === qr && String(r.round_start || '') === String(hit.round_start || '') && Math.max(1, Number(r.count_pass) || 1) === pass; });
      if (dup) throw new Error('QR นี้บันทึกแล้วที่ ' + dup.location + ' (' + (dup.scanned_by || '-') + ')');
    }
    const col = function (h) { return COUNT_SCANS_HEADERS.indexOf(h) + 1; }, now = new Date();
    dirtyRows_.push(hit._row);
    sh.getRange(hit._row, col('lot_no')).setValue(lot); hit.lot_no = lot;
    if (qr) { sh.getRange(hit._row, col('qr_raw')).setValue(qr); hit.qr_raw = qr; }
    if (pkg) { sh.getRange(hit._row, col('pkg_ref')).setValue(pkg); hit.pkg_ref = pkg; }
    let qNote = '';
    if (o.qty !== '' && o.qty != null && !isNaN(Number(o.qty)) && Number(o.qty) >= 0 && Number(o.qty) !== Number(hit.qty)) {
      if (hit.qty_original === '' || hit.qty_original == null) { sh.getRange(hit._row, col('qty_original')).setValue(hit.qty); hit.qty_original = hit.qty; }
      qNote = ' · ยอด ' + hit.qty + ' → ' + Number(o.qty);
      sh.getRange(hit._row, col('qty')).setValue(Number(o.qty)); hit.qty = Number(o.qty);
    }
    const drop = { 'ไม่มี Lot': 1 }; if (qr) drop['ไม่มี QR code'] = 1;
    const note = String(hit.note || '').split(' · ').map(function (x) { return x.trim(); }).filter(function (x) { return x && !drop[x]; }).join(' · ');
    sh.getRange(hit._row, col('note')).setValue(note); hit.note = note;
    const en = clean_([String(hit.edit_note || '').trim(), '[เติม Lot จาก QR] ' + lot + qNote + ' โดย ' + by].filter(String).join(' · '), 200);
    sh.getRange(hit._row, col('edited_by')).setValue(by); sh.getRange(hit._row, col('edited_at')).setValue(now); sh.getRange(hit._row, col('edit_note')).setValue(en);
    hit.edited_by = by; hit.edited_at = now; hit.edit_note = en;
    rowsCommit_();
    return toCountClient_(hit);
  } finally { lock.releaseLock(); }
}

/** แก้หมายเหตุของรายการนับ — เฉพาะเจ้าของรายการ (คนที่นับ) เท่านั้น */
function updateCountNote(scanId, note, by, pin) {
  by = clean_(by, 60);
  if (!by) throw new Error('กรุณาระบุชื่อผู้แก้ไข');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = countScansSheet_();
    const hit = readCountScans_(sh).find(function (r) { return String(r.scan_id) === String(scanId); });
    if (!hit) throw new Error('ไม่พบรายการนับนี้');
    if (String(hit.status) === 'deleted') throw new Error('รายการนี้ถูกลบแล้ว');
    const isAdm = pin != null && pin !== '' && String(pin) === COUNT_ADMIN_PIN; // แอดมินแก้หมายเหตุของทุกคนได้
    if (pin != null && pin !== '' && !isAdm) throw new Error('รหัสแอดมินไม่ถูกต้อง');
    if (!isAdm && String(hit.scanned_by || '').trim().toLowerCase() !== by.toLowerCase()) throw new Error('แก้ได้เฉพาะรายการที่ตัวเองนับ (' + String(hit.scanned_by || '-') + ')');
    note = clean_(note, 300);
    dirtyRows_.push(hit._row);
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('note') + 1).setValue(note);
    hit.note = note;
    rowsCommit_();
    return toCountClient_(hit);
  } finally {
    lock.releaseLock();
  }
}

/** แอดมินใส่หมายเหตุให้ทุกรายการ (ยังไม่ลบ) ของหลายกอง/ช่องพร้อมกันในรอบนับปัจจุบัน · note ว่าง = ล้างหมายเหตุ
 *  แทนที่เฉพาะส่วน "หมายเหตุ" (remarks = รายการตัวเลือกจากเครื่อง หรือขึ้นต้น "อื่นๆ:") · ข้อความอื่นใน note (เช่นสูตรกล่อง) คงไว้
 *  อ่าน/เขียนคอลัมน์ note ทั้งคอลัมน์ครั้งเดียว (เร็วแม้หลายร้อยรายการ) */
function adminSetCountNotes(locs, note, by, pin, remarks) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const who = clean_(by, 60); if (!who) throw new Error('กรุณาระบุชื่อ');
  const want = {};
  (Array.isArray(locs) ? locs : []).slice(0, 2000).forEach(function (l) { l = clean_(l, 40).toUpperCase(); if (l) want[l] = 1; });
  if (!Object.keys(want).length) throw new Error('ยังไม่ได้เลือกกอง');
  note = clean_(note, 150);
  const rmk = {}; (Array.isArray(remarks) ? remarks : []).forEach(function (x) { x = String(x || '').trim(); if (x && x !== 'อื่นๆ') rmk[x] = 1; });
  if (note) rmk[note] = 1;
  const isRm = function (x) { return !!rmk[x] || x.indexOf('อื่นๆ:') === 0; };
  const merge = function (cur) {
    const rest = String(cur || '').split(' · ').map(function (x) { return x.trim(); }).filter(function (x) { return x && !isRm(x); });
    return (note ? [note] : []).concat(rest).join(' · ').slice(0, 300);
  };
  const round = countRound_(), rs = String((round && round.start) || '');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = countScansSheet_(), rows = readCountKeys_(sh);
    if (!rows.length) return { updated: 0, locs: 0 };
    const cN = COUNT_SCANS_HEADERS.indexOf('note') + 1;
    const notes = sh.getRange(2, cN, rows.length, 1).getValues();
    let n = 0; const hit = {};
    rows.forEach(function (r, i) {
      if (String(r.status || '') === 'deleted' || String(r.round_start || '') !== rs || !want[String(r.location || '').toUpperCase()]) return;
      hit[String(r.location).toUpperCase()] = 1;
      const nv = merge(notes[i][0]);
      if (String(notes[i][0] || '') === nv) return;
      notes[i][0] = nv; n++;
    });
    if (n) sh.getRange(2, cN, rows.length, 1).setValues(notes);
    return { updated: n, locs: Object.keys(hit).length };
  } finally { lock.releaseLock(); }
}

function updateCountLocation(scanId, newLoc, by, note) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const loc = clean_(newLoc, 40).toUpperCase();
    if (!loc) throw new Error('Location ไม่ถูกต้อง');
    const sh = countScansSheet_();
    const rows = readCountScans_(sh);
    const hit = rows.find(function (r) { return String(r.scan_id) === String(scanId); });
    if (!hit) throw new Error('ไม่พบรายการนับนี้');
    const now = new Date();
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('location') + 1).setValue(loc);
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edited_by') + 1).setValue(clean_(by, 60));
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edited_at') + 1).setValue(now);
    sh.getRange(hit._row, COUNT_SCANS_HEADERS.indexOf('edit_note') + 1).setValue(clean_(note, 200));
    hit.location = loc; hit.edited_by = clean_(by, 60); hit.edited_at = now; hit.edit_note = clean_(note, 200);
    return toCountClient_(hit);
  } finally {
    lock.releaseLock();
  }
}

/** แอดมิน: ย้ายรายการนับ (เลือกเป็น scan_id) ไปช่องอื่นในผัง + กำหนดครั้งที่นับปลายทาง */
function adminMoveCountScans(scanIds, newLoc, newPass, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const loc = clean_(newLoc, 40).toUpperCase(), who = clean_(by, 60);
  if (!who) throw new Error('กรุณาระบุชื่อ');
  if (!/^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/.test(loc) && !/^(PUB|TAG)-[A-Z0-9][A-Z0-9_-]{0,30}$/.test(loc)) throw new Error('Location ปลายทางไม่ถูกต้อง');
  const pass = Math.max(1, Math.min(99, Math.floor(Number(newPass) || 1)));
  const want = {};
  (Array.isArray(scanIds) ? scanIds : [scanIds]).slice(0, 500).forEach(function (x) { want[clean_(x, 64)] = 1; });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = countScansSheet_(), rows = readCountScans_(sh), now = new Date();
    const cL = COUNT_SCANS_HEADERS.indexOf('location') + 1, cP = COUNT_SCANS_HEADERS.indexOf('count_pass') + 1,
          cB = COUNT_SCANS_HEADERS.indexOf('edited_by') + 1, cA = COUNT_SCANS_HEADERS.indexOf('edited_at') + 1, cN = COUNT_SCANS_HEADERS.indexOf('edit_note') + 1;
    let moved = 0;
    rows.forEach(function (r) {
      if (!want[String(r.scan_id)] || String(r.status || '') === 'deleted') return;
      const from = String(r.location || ''), fp = Math.max(1, Number(r.count_pass) || 1);
      const note = ('ย้ายจาก ' + from + ' (ครั้งที่ ' + fp + ') โดยแอดมิน ' + who + (r.edit_note ? ' · ' + r.edit_note : '')).slice(0, 200);
      sh.getRange(r._row, cL).setValue(loc); sh.getRange(r._row, cP).setValue(pass);
      sh.getRange(r._row, cB).setValue(who); sh.getRange(r._row, cA).setValue(now); sh.getRange(r._row, cN).setValue(note);
      moved++;
    });
    return { moved: moved, to: loc, pass: pass };
  } finally { lock.releaseLock(); }
}

// ======================= โอนยอดนับสต๊อกเข้าผัง (ชีต Scans) =======================
// ระบบนับสต๊อกใช้นับอย่างเดียว (ชีต CountScans แยก) · แอดมินกดโอนผลนับเข้าผังเมื่อพร้อม
// แต่ละช่อง: ใช้ "ครั้งที่แอดมินยึด" ถ้ามี ไม่งั้นใช้ครั้งล่าสุด (ที่มีการบันทึกหรือกดปิด) → แทนที่ทั้งช่อง:
//   ของเดิมในผังของช่องนั้น = เอาออก (status out · เหตุผล "ปรับยอดจากการนับสต๊อก") · ใส่กล่องจากผลนับเข้าไปแทน
//   กล่องเดียวกัน (QR เดียวกัน) ที่ยังอยู่ช่องอื่นในผัง = เอาออกจากช่องนั้น (พบอยู่ที่ช่องที่นับ) · ไม่ลบข้อมูลจริง ตรวจย้อนหลังได้ใน Log
// ทำซ้ำได้: รายการที่โอนไปแล้วและยอดยังตรงกัน จะไม่ถูกแตะ
const XFER_SHEET = 'CountTransfers';
const XFER_HEADERS = ['at', 'round_start', 'location', 'pass', 'items', 'qty_total', 'removed', 'added', 'by'];
const XFER_BIN_RE = /^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/;
function xferSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(XFER_SHEET);
  if (!sh) sh = ss.insertSheet(XFER_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, XFER_HEADERS.length).setValues([XFER_HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat('@');
  }
  return sh;
}
function xferDone_(rs) {   // { loc: [at, by] } ที่โอนแล้วในรอบนี้
  const sh = book_().getSheetByName(XFER_SHEET), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, XFER_HEADERS.length).getValues().forEach(function (r) {
    if (fmt_(r[1]) === rs) out[String(r[2])] = [r[0] instanceof Date ? fmt_(r[0]) : String(r[0]), String(r[8] || '')];
  });
  return out;
}
// เวลาที่นับช่องนั้นเสร็จ (ครั้งที่ pass): เวลากด "นับเสร็จ" ของครั้งนั้น ถ้าไม่มีใช้เวลาสแกนล่าสุดของครั้งนั้น
// ของที่สแกนเข้าช่องหลังเวลานี้ (เช่น รับเข้าหลังนับ) = ไม่ได้อยู่ในผลนับ → ห้ามเอาออกตอนโอน
function xferCountTime_(st, items, loc, pass) {
  let t = '';
  if (pass === 1 && st.marks && st.marks[loc]) t = String(st.marks[loc][0] || '');
  else if (pass > 1 && st.marks2 && st.marks2[loc] && st.marks2[loc][pass - 2]) t = String(st.marks2[loc][pass - 2][0] || '');
  if (!t) (items || []).forEach(function (c) { const a = fmt_(c.scanned_at); if (a > t) t = a; });
  return t;
}
/** หัก "ตัดยอดออกหลังนับ" (ชีต CountOut) ออกจากกล่องที่นับของช่อง · คืน { scan_id: จำนวนที่หัก }
 *  กฎเดียวกับหน้าจอ: หักเฉพาะที่ตัดออกหลังสแกนครั้งล่าสุดของช่อง · กล่องที่สแกน QR ตรงก่อน → กล่องที่จำนวนพอดี → ไล่ตามลำดับ */
function xferOuts_(outs, items, loc) {
  const ded = {}, mine = (outs || []).filter(function (o) { return String(o[1]) === loc; });
  if (!mine.length || !(items || []).length) return ded;
  let last = '';
  items.forEach(function (c) { const a = String(fmt_(c.scanned_at) || '').slice(0, 16); if (a > last) last = a; });
  const r6 = function (n) { return Math.round(n * 1e6) / 1e6; };
  const left = function (c) { return r6((Number(c.qty) || 0) - (ded[String(c.scan_id)] || 0)); };
  mine.forEach(function (o) {
    if (String(o[6]).slice(0, 16) < last) return; // นับซ้ำหลังตัดออก → ยอดนับใหม่คือของที่เหลือแล้ว
    let q = Number(o[4]) || 0;
    const same = items.filter(function (c) { return String(c.part_code || c.qr_raw || '').toUpperCase() === String(o[2]).toUpperCase() && String(c.lot_no || '') === String(o[3] || ''); });
    const rank = function (c) { return o[9] && String(c.qr_raw) === String(o[9]) ? 0 : left(c) === q ? 1 : 2; };
    same.map(function (c, i) { return [rank(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (x) {
      const t = Math.min(q, left(x[2])); if (!(t > 0)) return;
      ded[String(x[2].scan_id)] = r6((ded[String(x[2].scan_id)] || 0) + t); q = r6(q - t);
    });
  });
  return ded;
}
const XFER_OUT_RE = /หักตัดออกหลังนับ −([\d.]+)/;
function xferLate_(r, cut) {
  if (!cut || String(r.device || '') === 'นับสต๊อก') return false;
  if (r._sat === undefined) r._sat = fmt_(r.scanned_at); // แปลงเวลาครั้งเดียวต่อแถว
  return r._sat > cut;
}
/** opts = { locs: [..] (ว่าง = ทุกช่องที่มีการนับในรอบนี้), apply: false = ดูตัวอย่าง, batch: true = โอนหลายช่องแบบแบ่งชุด }
 *  batch: กล่องจากผลนับของช่องอื่นที่เพิ่งโอนในชุดก่อน จะไม่ถูกดึงออก → ได้ผลเท่ากับโอนทุกช่องในครั้งเดียว
 *  อ่านผลนับนอกล็อก + ตัวอย่างไม่ล็อกเลย → คนอื่นที่กำลังส่งยอดไม่ต้องรอ */
function adminTransferCountToMap(opts, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  opts = opts || {};
  const who = clean_(by, 60);
  if (!who) throw new Error('กรุณาระบุชื่อ');
  const apply = !!opts.apply;
  const only = {};
  (Array.isArray(opts.locs) ? opts.locs : []).slice(0, 2000).forEach(function (l) { l = clean_(l, 30).toUpperCase(); if (XFER_BIN_RE.test(l)) only[l] = 1; });
  const hasOnly = Object.keys(only).length > 0;
  const st = getCountState(), round = st.round || {}, rs = String(round.start || '');
  if (!rs) throw new Error('ยังไม่มีรอบนับ');
  // ผลนับรอบนี้ แยกตามช่อง/ครั้ง
  const cnt = readCountScans_(countScansSheet_()).filter(function (r) {
    return String(r.status || '') !== 'deleted' && String(r.round_start || '') === rs && XFER_BIN_RE.test(String(r.location || ''));
  });
  const byLoc = {};
  cnt.forEach(function (r) {
    const l = String(r.location), p = Math.max(1, Number(r.count_pass) || 1);
    const o = byLoc[l] || (byLoc[l] = { maxP: 0, items: {} });
    if (p > o.maxP) o.maxP = p;
    (o.items[p] = o.items[p] || []).push(r);
  });
  // ช่องที่กดปิด (นับว่าง) ก็นับว่ามีผล: ครั้งที่ปิดล่าสุด
  Object.keys(st.marks || {}).forEach(function (l) {
    if (!XFER_BIN_RE.test(l)) return;
    const cp = 1 + ((st.marks2 || {})[l] || []).length;
    const o = byLoc[l] || (byLoc[l] = { maxP: 0, items: {} });
    if (cp > o.maxP) o.maxP = cp;
  });
  const cntAt = {}; // batch: 'CX' + scan_id ของผลนับที่ใช้จริง → ช่องที่นับ
  if (opts.batch) Object.keys(byLoc).forEach(function (l) {
    const ad = (st.adopt || {})[l], p = ad && ad[0] ? Number(ad[0]) : byLoc[l].maxP;
    (byLoc[l].items[p] || []).forEach(function (c) { cntAt['CX' + String(c.scan_id)] = l; });
  });
  const stay = function (r) { return !!opts.batch && cntAt[String(r.scan_id).split('_')[0]] === String(r.location); };
  const lock = apply ? LockService.getScriptLock() : null;
  if (lock) lock.waitLock(30000);
  try {
    const done = xferDone_(rs);
    const sh = sheet_(), rows = readAll_(sh);
    const activeByLoc = {}, activeByQr = {};
    rows.forEach(function (r) {
      if (gone_(r.status)) return;
      const l = String(r.location || '');
      (activeByLoc[l] = activeByLoc[l] || []).push(r);
      (activeByQr[String(r.qr_raw)] = activeByQr[String(r.qr_raw)] || []).push(r);
    });
    // กล่องจากผลนับที่เคยโอนเข้าผังแล้ว แต่ตอนนี้ไม่อยู่ในผัง เพราะเบิก/ย้ายออกจริง → ห้ามใส่กลับ
    const usedCx = {};
    rows.forEach(function (r) {
      const id = String(r.scan_id || ''); if (id.indexOf('CX') !== 0 || String(r.status) !== 'out') return;
      const why = String(r.out_reason || '');
      if (why.indexOf('ปรับยอดจากการนับสต๊อก') === 0 || /^พบอยู่ที่ \S+ จากการนับสต๊อก/.test(why) || why.indexOf('กู้คืนกล่องเดิม') === 0) return;
      usedCx[id.split('_')[0]] = 1;
    });
    const cxSeen = {};
    rows.forEach(function (r) { const id = String(r.scan_id || ''); if (id.indexOf('CX') === 0) cxSeen[id.split('_')[0]] = 1; });
    const allowDup = allowDuplicate_();
    const sum = function (list) { return Math.round(list.reduce(function (a, r) { return a + (Number(r.qty) || 0); }, 0) * 1000) / 1000; };
    const now = new Date(), reason = 'ปรับยอดจากการนับสต๊อก' + (round.name ? ' ' + round.name : '') + ' (' + rs.slice(0, 16) + ')';
    const outSet = {}, toAppend = [], events = [], xrows = [], report = [];
    Object.keys(byLoc).sort().forEach(function (loc) {
      if (hasOnly && !only[loc]) return;
      const o = byLoc[loc], ad = (st.adopt || {})[loc];
      const pass = ad && ad[0] ? Number(ad[0]) : o.maxP;
      if (!pass) return;
      const cut = xferCountTime_(st, o.items[pass], loc, pass);
      // ของที่สแกนเข้าหลังนับเสร็จ (รับเข้า/ย้ายเข้าทีหลัง) → คงไว้ ไม่เอาออก และไม่ใส่กล่อง QR เดียวกันจากผลนับซ้ำ
      const late = (activeByLoc[loc] || []).filter(function (r) { return xferLate_(r, cut); });
      const isLate = function (r) { return xferLate_(r, cut); };
      const ded = xferOuts_(st.outs, o.items[pass], loc), dedOf = function (c) { return ded[String(c.scan_id)] || 0; };
      const gone = function (c) { return dedOf(c) > 0 && Math.round((Number(c.qty) - dedOf(c)) * 1e6) <= 0; }; // ตัดออกหมดกล่อง → ไม่ใส่ผัง
      const sold = (o.items[pass] || []).filter(gone);
      const want = (o.items[pass] || []).filter(function (c) { if (gone(c)) return false; const q = String(c.qr_raw || ''); return allowDup || !q || !(activeByQr[q] || []).some(isLate); })
        .map(function (c) { return dedOf(c) ? Object.assign({}, c, { qty: Math.round((Number(c.qty) - dedOf(c)) * 1e6) / 1e6 }) : c; });
      const have = (activeByLoc[loc] || []).filter(function (r) { return !xferLate_(r, cut); });
      // รายการที่โอนไว้แล้วและยอด/ช่องยังตรง → คงไว้
      const keepIds = {}, wantIds = {};
      want.forEach(function (c) { wantIds['CX' + String(c.scan_id)] = c; });
      have.forEach(function (r) {
        const base = String(r.scan_id).split('_')[0], c = wantIds[base];
        // โอนไปแล้ว → คงไว้แม้ยอดเปลี่ยน (เบิก/แก้ยอดหลังโอน = ความเคลื่อนไหวจริง ห้ามใส่ยอดนับกลับเต็มจำนวน)
        // ยกเว้นยอดในผังยังไม่ถูกแตะตั้งแต่โอน แต่รายการตัดออกหลังนับเปลี่ยนไป (ตัดเพิ่ม / ยกเลิก) → ใส่ใหม่ด้วยยอดล่าสุด
        if (!c || keepIds[base]) return;
        const m = XFER_OUT_RE.exec(String(r.note || '')), was = m ? Number(m[1]) : 0;
        if (was !== dedOf(c) && Math.abs(Number(r.qty) - (Number(c.qty) + dedOf(c) - was)) < 1e-6) return;
        keepIds[base] = r.scan_id;
      });
      const kept = {}; Object.keys(keepIds).forEach(function (b) { kept[String(keepIds[b])] = 1; });
      const removed = have.filter(function (r) { return !kept[String(r.scan_id)]; });
      const added = want.filter(function (c) { const b = 'CX' + String(c.scan_id); return !keepIds[b] && !usedCx[b]; });
      // กล่องที่ตัดออกหมดแล้ว แต่ผังยังมี QR เดียวกันค้างที่ช่องอื่น → เอาออกด้วย (นับเจอที่ช่องนี้แล้วขายไป)
      const soldAt = [];
      if (!allowDup) sold.forEach(function (c) {
        const qr = String(c.qr_raw || ''); if (!qr) return;
        (activeByQr[qr] || []).forEach(function (r) { if (String(r.location) !== loc && !outSet[r.scan_id] && !xferLate_(r, cut) && !stay(r) && soldAt.indexOf(r) < 0) soldAt.push(r); });
      });
      let movedFrom = 0;
      added.forEach(function (c) {
        const qr = String(c.qr_raw || c.part_code || '');
        if (allowDup || !qr) return;
        (activeByQr[qr] || []).forEach(function (r) { if (String(r.location) !== loc && !outSet[r.scan_id] && !xferLate_(r, cut) && !stay(r)) movedFrom++; });
      });
      report.push({ loc: loc, pass: pass, adopted: !!(ad && ad[0]), mapItems: have.length, mapQty: sum(have), cntItems: want.length, cntQty: sum(want),
                    remove: removed.length, add: added.length, keep: Object.keys(keepIds).length, movedFrom: movedFrom, done: done[loc] || null,
                    late: late.length, cut: cut, dups: xferDups_(want),
                    outQty: Math.round(Object.keys(ded).reduce(function (a, k) { return a + ded[k]; }, 0) * 1000) / 1000 });
      if (soldAt.length) report[report.length - 1].remove += soldAt.length;
      if (!apply || (!removed.length && !added.length && !soldAt.length)) return;
      soldAt.forEach(function (r) {
        const n3 = 'ตัดออกหลังนับที่ ' + loc + ' · ' + reason;
        outSet[r.scan_id] = { r: r, note: reason };
        events.push({ scan_id: r.scan_id, event: 'out', part_code: r.part_code, qr_raw: r.qr_raw, location_from: r.location, qty_from: r.qty, qty_to: 0, unit: r.unit, by: who, at: now, note: n3 });
      });
      removed.forEach(function (r) {
        outSet[r.scan_id] = { r: r, note: reason };
        events.push({ scan_id: r.scan_id, event: 'out', part_code: r.part_code, qr_raw: r.qr_raw, location_from: loc, qty_from: r.qty, qty_to: 0, unit: r.unit, by: who, at: now, note: reason + ' · ครั้งที่ ' + pass });
      });
      added.forEach(function (c, i) {
        const qr = String(c.qr_raw || c.part_code || '');
        if (!allowDup && qr) (activeByQr[qr] || []).forEach(function (r) {
          if (String(r.location) === loc || outSet[r.scan_id] || xferLate_(r, cut) || stay(r)) return;
          const n2 = 'พบอยู่ที่ ' + loc + ' จากการนับสต๊อก (' + rs.slice(0, 16) + ')';
          outSet[r.scan_id] = { r: r, note: n2 };
          events.push({ scan_id: r.scan_id, event: 'out', part_code: r.part_code, qr_raw: r.qr_raw, location_from: r.location, qty_from: r.qty, qty_to: 0, unit: r.unit, by: who, at: now, note: n2 });
        });
        const exist = !!cxSeen['CX' + String(c.scan_id)];
        const id = ('CX' + String(c.scan_id)).slice(0, 52) + (exist ? '_' + now.getTime().toString(36) + i : '');
        const rec = {
          scan_id: id, scanned_at: c.scanned_at instanceof Date ? c.scanned_at : (c.scanned_at ? new Date(c.scanned_at) : now), saved_at: now,
          location: loc, qr_raw: qr, part_code: String(c.part_code || ''), lot_no: String(c.lot_no || ''),
          qty: c.qty === '' || c.qty == null ? '' : Number(c.qty), unit: String(c.unit || ''), pkg_ref: String(c.pkg_ref || ''),
          scanned_by: String(c.scanned_by || ''), device: 'นับสต๊อก', status: 'active', deleted_by: '', deleted_at: '', delete_reason: '',
          qty_original: '', edited_by: '', edited_at: '', edit_note: '', location_original: '',
          note: ('โอนจากการนับสต๊อก ครั้งที่ ' + pass + ' โดย ' + who + (dedOf(c) ? ' · หักตัดออกหลังนับ −' + dedOf(c) : '') + (c.note ? ' · ' + c.note : '')).slice(0, 200)
        };
        if (isNaN(rec.scanned_at.getTime())) rec.scanned_at = now;
        toAppend.push(HEADERS.map(function (h) { return rec[h] === undefined ? '' : rec[h]; }));
        events.push({ scan_id: id, event: 'create', part_code: rec.part_code, qr_raw: qr, location_to: loc, qty_to: rec.qty, unit: rec.unit, by: who, at: now, note: 'โอนจากการนับสต๊อก ครั้งที่ ' + pass + ' (ผู้นับ ' + rec.scanned_by + ')' });
      });
      xrows.push([fmt_(now), rs, loc, pass, want.length, sum(want), removed.length + soldAt.length, added.length, who]);
    });
    if (apply) {
      const ids = Object.keys(outSet);
      if (ids.length) {   // เขียนทีเดียวทั้งคอลัมน์ (เร็วกว่าเขียนทีละเซลล์)
        const n = sh.getLastRow() - 1;
        const cS = HEADERS.indexOf('status') + 1, cO = HEADERS.indexOf('out_by') + 1;
        const sv = sh.getRange(2, cS, n, 1).getValues(), ov = sh.getRange(2, cO, n, 4).getValues();
        ids.forEach(function (id) {
          const x = outSet[id], i = x.r._row - 2;
          sv[i][0] = 'out';
          ov[i] = [who, now, x.note, x.r.qty === '' || x.r.qty == null ? '' : Number(x.r.qty)];
        });
        sh.getRange(2, cS, n, 1).setValues(sv);
        sh.getRange(2, cO, n, 4).setValues(ov);
      }
      if (toAppend.length) sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, HEADERS.length).setValues(toAppend);
      if (xrows.length) { const xs = xferSheet_(); xs.getRange(xs.getLastRow() + 1, 1, xrows.length, XFER_HEADERS.length).setValues(xrows); }
      logEvents_(events);
      SpreadsheetApp.flush(); // ลงชีตให้ครบก่อนปล่อยล็อก
    }
    return { applied: apply, round: rs, locs: report, changed: xrows.length, removed: Object.keys(outSet).length, added: toAppend.length };
  } finally { if (lock) lock.releaseLock(); }
}

/** กู้คืนรายการในผังที่ถูก "เอาออก" ตอนโอนยอดนับสต๊อก (รอบปัจจุบัน)
 *  opts = { apply: false = ดูรายการ, ids: [scan_id ที่จะกู้] }
 *  late = สแกนเข้าหลังเวลาที่ช่องนั้นนับเสร็จ (เช่น รับเข้าหลังนับ) → ไม่ได้อยู่ในผลนับ ควรกู้คืน
 *  ถ้าเป็นกล่องที่ "พบอยู่ที่ช่องที่นับ" แล้วกู้คืน → เอากล่องจากผลนับ (CX…) QR เดียวกันในช่องที่นับออก กันกล่องซ้ำ */
function adminRestoreXferRemoved(opts, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  opts = opts || {};
  const who = clean_(by, 60);
  if (!who) throw new Error('กรุณาระบุชื่อ');
  const pick = {};
  (Array.isArray(opts.ids) ? opts.ids : []).slice(0, 5000).forEach(function (x) { pick[clean_(x, 64)] = 1; });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const st = getCountState(), round = st.round || {}, rs = String(round.start || '');
    if (!rs) throw new Error('ยังไม่มีรอบนับ');
    const tag = '(' + rs.slice(0, 16) + ')';
    const cnt = readCountScans_(countScansSheet_()).filter(function (r) {
      return String(r.status || '') !== 'deleted' && String(r.round_start || '') === rs && XFER_BIN_RE.test(String(r.location || ''));
    });
    const byLoc = {};
    cnt.forEach(function (r) {
      const l = String(r.location), p = Math.max(1, Number(r.count_pass) || 1);
      const o = byLoc[l] || (byLoc[l] = { maxP: 0, items: {} });
      if (p > o.maxP) o.maxP = p;
      (o.items[p] = o.items[p] || []).push(r);
    });
    Object.keys(st.marks || {}).forEach(function (l) {
      const cp = 1 + ((st.marks2 || {})[l] || []).length, o = byLoc[l] || (byLoc[l] = { maxP: 0, items: {} });
      if (cp > o.maxP) o.maxP = cp;
    });
    const cutOf = {};
    function cutFor(loc) {
      if (loc in cutOf) return cutOf[loc];
      const o = byLoc[loc], ad = (st.adopt || {})[loc], pass = o ? (ad && ad[0] ? Number(ad[0]) : o.maxP) : 0;
      return (cutOf[loc] = pass ? xferCountTime_(st, o.items[pass], loc, pass) : '');
    }
    const sh = sheet_(), rows = readAll_(sh), list = [];
    const cxAt = {}, cxBase = {};   // กล่องจากผลนับที่อยู่ในผังตอนนี้: loc|qr → true · loc|รหัสเดิม → scan_id
    rows.forEach(function (c) {
      if (gone_(c.status) || String(c.scan_id).indexOf('CX') !== 0) return;
      if (c.qr_raw) cxAt[String(c.location) + '|' + String(c.qr_raw)] = 1;
      cxBase[String(c.location) + '|' + String(c.scan_id).split('_')[0]] = String(c.scan_id);
    });
    rows.forEach(function (r) {
      if (String(r.status) !== 'out') return;
      const why = String(r.out_reason || '');
      if (why.indexOf(tag) < 0) return;
      let kind = '', cloc = '';
      if (why.indexOf('ปรับยอดจากการนับสต๊อก') === 0) { kind = 'replace'; cloc = String(r.location || ''); }
      else { const m = why.match(/^พบอยู่ที่ (\S+) จากการนับสต๊อก/); if (!m) return; kind = 'found'; cloc = m[1]; }
      const cut = cutFor(cloc), at = fmt_(r.scanned_at);
      // redo = กล่องจากผลนับที่โอนไว้แล้วและมีการเบิก/แก้ยอดหลังโอน แต่การโอนรอบหลังเอาออกแล้วใส่ยอดนับเต็มกลับเข้าไปใหม่
      const sid = String(r.scan_id), twin = sid.indexOf('CX') === 0 ? cxBase[cloc + '|' + sid.split('_')[0]] : '';
      const redo = !!twin && twin !== sid;
      list.push({ r: r, kind: kind, cloc: cloc, cut: cut, late: !!cut && at > cut, redo: redo,
        view: { id: String(r.scan_id), loc: String(r.location || ''), countLoc: cloc, kind: kind, part: String(r.part_code || ''), lot: String(r.lot_no || ''),
                qty: r.qty === '' || r.qty == null ? '' : Number(r.qty), unit: String(r.unit || ''), at: at, by: String(r.scanned_by || ''), device: String(r.device || ''),
                note: String(r.note || '').slice(0, 80), outAt: fmt_(r.out_at), outBy: String(r.out_by || ''), cut: cut, late: !!cut && at > cut,
                inCount: !!(r.qr_raw && cxAt[cloc + '|' + String(r.qr_raw)]), redo: redo, twin: twin } });
    });
    list.sort(function (a, b) { return a.view.loc < b.view.loc ? -1 : a.view.loc > b.view.loc ? 1 : a.view.at < b.view.at ? -1 : 1; });
    if (!opts.apply) return { applied: false, round: rs, items: list.map(function (x) { return x.view; }) };
    const now = new Date(), events = [], sets = [];   // [row, { col: val }]
    const active = rows.filter(function (r) { return !gone_(r.status); });
    let restored = 0, cxOut = 0;
    list.forEach(function (x) {
      if (!pick[x.view.id]) return;
      const r = x.r;
      sets.push([r._row, { status: 'active', out_by: '', out_at: '', out_reason: '', out_qty: '', out_job: '' }]);
      events.push({ scan_id: r.scan_id, event: 'out_undo', part_code: r.part_code, qr_raw: r.qr_raw, location_to: r.location, qty_to: r.qty, unit: r.unit, by: who, at: now,
                    note: 'กู้คืนรายการที่ถูกเอาออกตอนโอนยอดนับสต๊อก ' + tag + (x.late ? ' · สแกนเข้าหลังนับเสร็จ (' + x.view.at + ' > ' + x.cut + ')' : '') + ' · เดิม: ' + String(r.out_reason || '') });
      restored++;
      if (r.qr_raw) active.forEach(function (c) {
        if (String(c.location) !== x.cloc || String(c.qr_raw) !== String(r.qr_raw) || String(c.scan_id).indexOf('CX') !== 0 || c._gone) return;
        c._gone = 1; cxOut++;
        const n2 = 'กู้คืนกล่องเดิมที่ ' + r.location + ' (กันกล่องซ้ำ) ' + tag;
        sets.push([c._row, { status: 'out', out_by: who, out_at: now, out_reason: n2, out_qty: c.qty === '' || c.qty == null ? '' : Number(c.qty) }]);
        events.push({ scan_id: c.scan_id, event: 'out', part_code: c.part_code, qr_raw: c.qr_raw, location_from: c.location, qty_from: c.qty, qty_to: 0, unit: c.unit, by: who, at: now, note: n2 });
      });
    });
    if (sets.length) {
      const n = sh.getLastRow() - 1, cS = HEADERS.indexOf('status') + 1, cO = HEADERS.indexOf('out_by') + 1;
      const sv = sh.getRange(2, cS, n, 1).getValues(), ov = sh.getRange(2, cO, n, 5).getValues();
      sets.forEach(function (x) {
        const i = x[0] - 2, v = x[1];
        sv[i][0] = v.status;
        ov[i] = [v.out_by, v.out_at, v.out_reason, v.out_qty, v.out_job === undefined ? ov[i][4] : v.out_job];
      });
      sh.getRange(2, cS, n, 1).setValues(sv);
      sh.getRange(2, cO, n, 5).setValues(ov);
      logEvents_(events);
    }
    return { applied: true, round: rs, restored: restored, cxOut: cxOut };
  } finally { lock.releaseLock(); }
}

// ======================= ความเคลื่อนไหว Kingdee =======================
// ตัวตั้งเวลา (ทุก 10 นาที) ดึงยอด Kingdee จาก OnHand-Inventory-Planner → เทียบกับรอบก่อน → บันทึกส่วนที่เปลี่ยนลงชีต KingdeeMoves
// ครั้งแรก: เปิด Apps Script editor → เลือกฟังก์ชัน setupKingdeeTrigger → Run → อนุญาตสิทธิ์ (ดึง URL ภายนอก + ตั้งเวลา)
const KD_SOURCE_URL = 'https://somrudeebanthao09.github.io/OnHand-Inventory-Planner/OnHandSeed.js';
const KD_SNAP_SHEET = 'KingdeeSnap';
const KD_SNAP_HEADERS = ['key', 'location', 'part_code', 'lot_no', 'qty', 'unit', 'part_name'];
const KD_MOVE_SHEET = 'KingdeeMoves';
const KD_MOVE_HEADERS = ['at', 'type', 'part_code', 'lot_no', 'location_from', 'location_to', 'qty', 'unit', 'part_name', 'detected_at'];
const KD_BIN_RE = /^(?:[A-Z]{2}-\d{2}(?:-\d{2}[A-Z]?)?|[A-Z]\d{2})$/;

/** รันครั้งเดียวจาก editor: ขอสิทธิ์ + ตั้งเวลาดึงทุก 10 นาที + ดึงรอบแรก */
function setupKingdeeTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'kingdeePoll') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('kingdeePoll').timeBased().everyMinutes(10).create();
  return kingdeePoll();
}

function kdSheet_(name, headers) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** ดึงยอดล่าสุด → เทียบรอบก่อน → บันทึกความเคลื่อนไหว (ตัวตั้งเวลาเรียกทุก 10 นาที) */
function kingdeePoll() {
  const props = PropertiesService.getScriptProperties();
  // ดึงไฟล์ Kingdee นอกล็อก + ใช้ล็อกของเอกสาร (แยกจากล็อกที่ใช้บันทึกยอดนับ) → ไม่ทำให้คนที่กำลังส่งยอดต้องรอ
  const res = UrlFetchApp.fetch(KD_SOURCE_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
  const lock = LockService.getDocumentLock() || LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { skipped: 'busy' };
  try {
    props.setProperty('KD_LAST_POLL', fmt_(new Date()));
    if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
    const text = res.getContentText();
    const d = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const snapAt = d.snapshotAt ? fmt_(new Date(d.snapshotAt)) : fmt_(new Date());
    try { cycDaily_(d); } catch (e5) { console.error('cycDaily_ failed: ' + e5); } // แจกงาน Cycle count ของวันนี้ (ครั้งแรกหลัง 08:00)
    if (snapAt === props.getProperty('KD_SNAP_AT')) { props.deleteProperty('KD_POLL_ERR'); return { skipped: 'same snapshot', snapAt: snapAt }; }
    // ตัวเลขเปลี่ยนจริงหรือไม่ (ไฟล์ต้นทางอาจถูกส่งซ้ำแค่เปลี่ยนเวลา) → จำเวลาที่ข้อมูลเปลี่ยนล่าสุด
    const invText = text.slice(Math.max(0, text.indexOf('"inventory"')));
    const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, invText, Utilities.Charset.UTF_8));
    if (hash !== props.getProperty('KD_DATA_HASH')) {
      let since = snapAt;
      if (!props.getProperty('KD_DATA_HASH')) { // ครั้งแรก: ใช้เวลาความเคลื่อนไหวล่าสุดที่เคยบันทึก
        const mvSh = book_().getSheetByName(KD_MOVE_SHEET);
        if (mvSh && mvSh.getLastRow() > 1) since = fmt_(mvSh.getRange(mvSh.getLastRow(), 1).getValue()) || snapAt;
      }
      props.setProperty('KD_DATA_HASH', hash); props.setProperty('KD_DATA_SINCE', since);
    }
    // ยอดปัจจุบัน: รวมตาม ช่อง|รหัส|Lot
    const cur = {};
    (d.inventory || []).forEach(function (r) {
      const loc = String(r.storage || '').trim().toUpperCase().replace(/^([A-Z])0*(\d)$/, function (m, a, b) { return a + '0' + b; }); if (!KD_BIN_RE.test(loc)) return; // Kingdee บางรายการเขียน A7 แทน A07
      const q = Number(r.onHandQty != null ? r.onHandQty : r.onHand) || 0; if (!q) return;
      const part = String(r.partCode || r.materialCode || '').trim(), lot = String(r.lotNumber || '').trim();
      const k = loc + '|' + part + '|' + lot;
      const e = cur[k] || (cur[k] = { loc: loc, part: part, lot: lot, q: 0, unit: String(r.unit || ''), name: String(r.partName || r.materialName || '') });
      e.q += q;
    });
    // ยอดรอบก่อน
    const snapSh = kdSheet_(KD_SNAP_SHEET, KD_SNAP_HEADERS);
    const prev = {};
    if (snapSh.getLastRow() > 1) snapSh.getRange(2, 1, snapSh.getLastRow() - 1, KD_SNAP_HEADERS.length).getValues().forEach(function (r) {
      if (r[0]) prev[String(r[0])] = { loc: String(r[1]), part: String(r[2]), lot: String(r[3]), q: Number(r[4]) || 0, unit: String(r[5]), name: String(r[6]) };
    });
    const nPrev = Object.keys(prev).length, nCur = Object.keys(cur).length;
    // กันข้อมูลต้นทางผิดปกติ (ไฟล์ว่าง / หายไปเกินครึ่ง) ไม่ให้กลายเป็น "ของออก" ทั้งคลัง
    if (nPrev > 100 && nCur < nPrev * 0.5) throw new Error('ข้อมูลต้นทางลดลงผิดปกติ (' + nPrev + ' → ' + nCur + ') ข้ามรอบนี้');
    const moves = nPrev ? kdDiff_(prev, cur) : [];
    if (moves.length) {
      const mv = kdSheet_(KD_MOVE_SHEET, KD_MOVE_HEADERS), now = fmt_(new Date());
      const rows = moves.map(function (m) { return [snapAt, m.type, m.part, m.lot, m.from, m.to, m.q, m.unit, m.name, now]; });
      mv.getRange(mv.getLastRow() + 1, 1, rows.length, KD_MOVE_HEADERS.length).setNumberFormat('@').setValues(rows.map(function (r) {
        return r.map(function (v, i) { return i === 6 ? v : String(v); });
      }));
    }
    // เก็บยอดรอบนี้ไว้เทียบรอบหน้า
    const out = Object.keys(cur).map(function (k) { const e = cur[k]; return [k, e.loc, e.part, e.lot, e.q, e.unit, e.name]; });
    snapSh.clearContents();
    snapSh.getRange(1, 1, 1, KD_SNAP_HEADERS.length).setValues([KD_SNAP_HEADERS]);
    if (out.length) {
      snapSh.getRange(2, 1, out.length, 4).setNumberFormat('@');
      snapSh.getRange(2, 1, out.length, KD_SNAP_HEADERS.length).setValues(out);
    }
    props.setProperty('KD_SNAP_AT', snapAt);
    props.deleteProperty('KD_POLL_ERR');
    let auto = 0, lots = 0;
    try { lots = kdAutoLot_(cur); } catch (e3) { console.error('kdAutoLot_ failed: ' + e3); }
    try { auto = kdAutoOut_(cur); } catch (e2) { console.error('kdAutoOut_ failed: ' + e2); }
    let dec = 0;
    try { dec = kdAutoDec_(cur); } catch (e4) { console.error('kdAutoDec_ failed: ' + e4); }
    if (auto || lots || dec) bumpMapVer_(); // หักกล่อง / เติม Lot ในผัง → ให้เครื่องโหลดผังใหม่
    return { snapAt: snapAt, rows: nCur, moves: moves.length, first: !nPrev, autoOut: auto, autoLot: lots, autoDec: dec };
  } catch (err) {
    props.setProperty('KD_POLL_ERR', fmt_(new Date()) + ' ' + ((err && err.message) || err));
    throw err;
  } finally {
    lock.releaseLock();
  }
}

// ===== Kingdee จ่ายออก → หักกล่องในผังให้อัตโนมัติ (กันสับสนว่าของยังอยู่ในช่อง) =====
// เงื่อนไข (ต้องครบทุกข้อ):
//  1) Kingdee มีรายการ "ออก" (type out) ของ ช่อง + รหัส + Lot ภายใน 3 วันที่ผ่านมา
//  2) ในผังยังมีกล่อง รหัส + Lot นั้นในช่องนั้น ที่สแกนเข้าก่อนเวลาที่ Kingdee จ่าย
//  3) ยอดตรง: มีกล่องเดียวที่จำนวน = ยอดที่ Kingdee จ่าย (หรือรวมทุกกล่องที่เข้าเงื่อนไข = ยอดที่จ่าย)
//  4) ผังยังมีของมากกว่า Kingdee ตอนนี้อย่างน้อยเท่ายอดที่จ่าย (ถ้ามีคนกดเอาออกในแอปแล้ว จะไม่หักซ้ำ)
// กล่องที่เคยถูกหักอัตโนมัติแล้วมีคนกดยกเลิกเอาออก จะไม่ถูกหักอีก · บันทึกใน Log เป็น "เอาออก" โดย KD_AUTO_BY
const KD_AUTO_BY = 'Kingdee (อัตโนมัติ)';
const KD_AUTO_REF = 'KD-AUTO';
const KD_AUTO_HOURS = 72;
const KD_TEST_RE = /test|ทดสอบ/i;
function kdAutoKey_(at, loc, part, lot, q) { return [at, loc, part, lot, Math.round(Number(q) * 1000) / 1000].join('|'); }
function kdAutoOut_(cur) {
  const mvSh = book_().getSheetByName(KD_MOVE_SHEET);
  if (!mvSh || mvSh.getLastRow() < 2) return 0;
  const since = fmt_(new Date(Date.now() - KD_AUTO_HOURS * 3600000));
  // ไล่จากท้ายชีต (ใหม่สุด) ย้อนไปถึง 3 วัน
  const n = mvSh.getLastRow() - 1, take = Math.min(n, 3000);
  const vals = mvSh.getRange(n - take + 2, 1, take, KD_MOVE_HEADERS.length).getValues();
  const outs = [], ins = {};
  for (let i = vals.length - 1; i >= 0; i--) {
    const r = vals[i], at = fmt_(r[0]);
    if (at < since) break;
    const q = Number(r[6]) || 0; if (!(q > 0)) continue;
    if (String(r[1]) === 'in') { ins[at + '|' + String(r[5]).trim() + '|' + String(r[2]).trim() + '|' + q] = 1; continue; }
    if (String(r[1]) !== 'out') continue;
    outs.push({ at: at, part: String(r[2]).trim(), lot: String(r[3]).trim(), loc: String(r[4]).trim(), q: q });
  }
  // รอบเดียวกัน ช่องเดียวกัน รหัสเดียวกัน ยอดเท่ากัน "ออก" Lot หนึ่ง "เข้า" อีก Lot = แก้ Lot ใน Kingdee ไม่ใช่จ่ายออกจริง → ไม่หัก
  const real = outs.filter(function (m) { return !ins[m.at + '|' + m.loc + '|' + m.part + '|' + m.q]; });
  if (!real.length) return 0;
  real.reverse(); // เก่า → ใหม่
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return 0;
  try {
    // รายการที่ทำไปแล้ว / กล่องที่เคยหักอัตโนมัติ (ไม่ทำซ้ำ)
    const done = {}, autoIds = {};
    readLog_().forEach(function (e) {
      if (String(e.ref || '').indexOf(KD_AUTO_REF) !== 0) return;
      autoIds[String(e.scan_id)] = 1;
      const k = String(e.note || '').match(/\[KD:([^\]]+)\]/); if (k) done[k[1]] = 1;
    });
    const sh = sheet_(), rows = readAll_(sh), byKey = {};
    rows.forEach(function (r) {
      if (gone_(r.status) || KD_TEST_RE.test(String(r.scanned_by || ''))) return;
      const k = String(r.location).trim() + '|' + String(r.part_code).trim() + '|' + String(r.lot_no).trim();
      (byKey[k] || (byKey[k] = [])).push(r);
    });
    const eq = function (a, b) { return Math.abs(a - b) <= Math.max(1, Math.abs(a)) * 0.0005; };
    const qOf = function (r) { return r.qty === '' || r.qty == null || isNaN(Number(r.qty)) ? null : Number(r.qty); };
    const now = new Date(), events = [];
    real.forEach(function (m) {
      const key = kdAutoKey_(m.at, m.loc, m.part, m.lot, m.q);
      if (done[key]) return;
      const k = m.loc + '|' + m.part + '|' + m.lot, list = (byKey[k] || []).filter(function (r) { return !gone_(r.status); });
      if (!list.length) return;
      const appTot = list.reduce(function (s, r) { const v = qOf(r); return s + (v == null ? 0 : v); }, 0);
      const kdNow = cur[k] ? cur[k].q : 0;
      if (appTot - kdNow < m.q - Math.max(1, m.q) * 0.0005) return; // ผังไม่ได้เกิน Kingdee → มีคนหักแล้ว / ยอดไม่เกี่ยวกัน
      const ok = list.filter(function (r) { return qOf(r) != null && !autoIds[String(r.scan_id)] && fmt_(r.scanned_at) <= m.at; });
      ok.sort(function (a, b) { return fmt_(a.scanned_at) < fmt_(b.scanned_at) ? -1 : 1; }); // กล่องเก่าออกก่อน
      let pick = ok.filter(function (r) { return eq(qOf(r), m.q); }).slice(0, 1);
      if (!pick.length && ok.length > 1 && eq(ok.reduce(function (s, r) { return s + qOf(r); }, 0), m.q)) pick = ok;
      if (!pick.length) return;
      done[key] = 1;
      pick.forEach(function (r) {
        const cq = qOf(r), reason = 'Kingdee จ่ายออก ' + m.q + ' (' + m.at + ')';
        const set = { status: 'out', out_by: KD_AUTO_BY, out_at: now, out_reason: reason, out_qty: cq, out_job: '' };
        Object.keys(set).forEach(function (h) { sh.getRange(r._row, HEADERS.indexOf(h) + 1).setValue(set[h]); r[h] = set[h]; });
        autoIds[String(r.scan_id)] = 1;
        events.push({ scan_id: r.scan_id, event: 'out', part_code: r.part_code, qr_raw: r.qr_raw, location_from: r.location,
                      qty_from: cq, qty_to: 0, unit: r.unit, by: KD_AUTO_BY, at: now,
                      note: reason + ' · ยอดตรงกับกล่องในผัง → หักออกอัตโนมัติ [KD:' + key + ']', ref: KD_AUTO_REF });
      });
    });
    logEvents_(events);
    return events.length;
  } finally {
    lock.releaseLock();
  }
}

// ===== ช่องที่ยอดแอป = Kingdee อยู่แล้ว แล้ว Kingdee ลดลง → แอปลดตาม (ระดับ ช่อง + รหัส ไม่สน Lot) =====
// ยอด Kingdee "ก่อนลด" = ยอดตอนนี้ + ที่ออก/ย้ายออกจากช่อง − ที่เข้า/ย้ายเข้า หลังจากยอดในแอปของช่อง+รหัสนั้นเปลี่ยนครั้งล่าสุด
// ถ้ายอดแอป = ยอด Kingdee ก่อนลด (เคยตรงกัน) และตอนนี้แอปมากกว่า Kingdee → หักส่วนต่างออก
//  ช่องที่มีหลาย Lot → ตัดเฉพาะ Lot ที่ Kingdee ลด (Lot ที่ไม่มีกล่องในแอป → ตัดจากกล่องที่ไม่มี Lot · ไม่ไปตัด Lot อื่น)
//  มี Lot เดียว / ไม่มี Lot → ตัดตามส่วนต่างเลย (Lot ที่ยอดแอปเกิน Kingdee มากสุดออกก่อน)
//  กล่องเก่าออกก่อน · ทั้งกล่อง = เอาออก · บางส่วน = ลดยอด
// ทำครั้งเดียวต่อเหตุการณ์ ([KDDEC:…] ใน Log) · ถ้ามีคนแก้/ยกเลิกในแอปหลังจากนั้น จะไม่ทำซ้ำ (เวลาเปลี่ยนล่าสุดเลื่อนไป)
const KD_DEC_DAYS = 14;
const KD_DEC_REF = 'KD-DEC';
function kdAutoDec_(cur) {
  const mvSh = book_().getSheetByName(KD_MOVE_SHEET);
  if (!mvSh || mvSh.getLastRow() < 2) return 0;
  const since = fmt_(new Date(Date.now() - KD_DEC_DAYS * 86400000));
  const n = mvSh.getLastRow() - 1, take = Math.min(n, 8000);
  const vals = mvSh.getRange(n - take + 2, 1, take, KD_MOVE_HEADERS.length).getValues();
  const mv = {}; // ช่อง|รหัส → [{ at, d, lot }]  d < 0 = ลด
  const add = function (loc, part, at, d, lot) { loc = String(loc || '').trim(); if (!loc) return; const k = loc + '|' + part; (mv[k] || (mv[k] = [])).push({ at: at, d: d, lot: lot }); };
  for (let i = vals.length - 1; i >= 0; i--) {
    const r = vals[i], at = fmt_(r[0]);
    if (at < since) break;
    const q = Number(r[6]) || 0, t = String(r[1]), part = String(r[2]).trim(), lot = String(r[3] || '').trim().toUpperCase();
    if (!(q > 0)) continue;
    if (t === 'out' || t === 'move') add(r[4], part, at, -q, lot);
    if (t === 'in' || t === 'move') add(r[5], part, at, q, lot);
  }
  const keys = Object.keys(mv).filter(function (k) { return mv[k].some(function (m) { return m.d < 0; }); });
  if (!keys.length) return 0;
  const kdNow = {};
  Object.keys(cur).forEach(function (k) { const e = cur[k], kk = e.loc + '|' + e.part; kdNow[kk] = (kdNow[kk] || 0) + e.q; });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return 0;
  try {
    const sh = sheet_(), rows = readAll_(sh), act = {}, last = {};
    const qOf = function (r) { return r.qty === '' || r.qty == null || isNaN(Number(r.qty)) ? null : Number(r.qty); };
    const bump = function (k, d) { const t = fmt_(d); if (t && (!last[k] || t > last[k])) last[k] = t; };
    rows.forEach(function (r) {
      if (KD_TEST_RE.test(String(r.scanned_by || ''))) return;
      const k = String(r.location).trim() + '|' + String(r.part_code).trim();
      if (!mv[k]) return;
      bump(k, r.scanned_at); bump(k, r.edited_at); bump(k, r.out_at); bump(k, r.deleted_at);
      if (!gone_(r.status)) (act[k] || (act[k] = [])).push(r);
    });
    const done = {}, QTY_EV = { create: 1, qty: 1, move: 1, out: 1, out_part: 1, out_undo: 1, delete: 1 };
    readLog_().forEach(function (e) {
      const m = String(e.note || '').match(/\[KDDEC:([^\]]+)\]/); if (m) done[m[1]] = 1;
      if (!QTY_EV[String(e.event)]) return;
      const part = String(e.part_code || '').trim();
      [e.location_from, e.location_to].forEach(function (l) { const k = String(l || '').trim() + '|' + part; if (mv[k]) bump(k, e.at); });
    });
    const tol = function (a) { return Math.max(1, Math.abs(a)) * 0.0005; };
    const now = new Date(), events = [];
    keys.forEach(function (k) {
      const list = act[k] || [], base = last[k];
      if (!list.length || !base || list.some(function (r) { return qOf(r) == null; })) return;
      const after = mv[k].filter(function (m) { return m.at > base; });
      if (!after.some(function (m) { return m.d < 0; })) return;
      const now0 = kdNow[k] || 0;
      const before = now0 - after.reduce(function (s, m) { return s + m.d; }, 0);
      const appTot = list.reduce(function (s, r) { return s + qOf(r); }, 0);
      if (!(before > now0 + 1e-9) || Math.abs(appTot - before) > tol(before) || !(appTot > now0 + tol(now0))) return;
      const lastAt = after.reduce(function (s, m) { return m.at > s ? m.at : s; }, '');
      const key = k + '|' + lastAt + '|' + Math.round(now0 * 1000) / 1000;
      if (done[key]) return;
      done[key] = 1;
      const loc = k.split('|')[0], part = k.split('|')[1];
      const reason = 'Kingdee ลดยอด ' + before + ' → ' + now0 + ' (' + lastAt + ')';
      const tag = ' · ยอดแอปเคยตรงกับ Kingdee → ลดตามอัตโนมัติ [KDDEC:' + key + ']';
      const lotOf = function (r) { return String(r.lot_no || '').trim().toUpperCase(); };
      const older = function (a, b) { return fmt_(a.scanned_at) < fmt_(b.scanned_at) ? -1 : 1; };
      let total = Math.round((appTot - now0) * 1000) / 1000; // ตัดรวมไม่เกินส่วนต่าง (แอป − Kingdee ตอนนี้)
      // ตัดจากกล่องตามลำดับ list ได้ไม่เกิน amt → คืนยอดที่ตัดจริง
      const cut = function (boxes, amt, why) {
        let need = Math.min(Math.round(amt * 1000) / 1000, total), got = 0;
        boxes.forEach(function (r) {
          if (need <= 1e-9 || gone_(r.status)) return;
          const q = qOf(r); if (!(q > 0)) return;
          if (q <= need + 1e-9) {
            const set = { status: 'out', out_by: KD_AUTO_BY, out_at: now, out_reason: why, out_qty: q, out_job: '' };
            Object.keys(set).forEach(function (h) { sh.getRange(r._row, HEADERS.indexOf(h) + 1).setValue(set[h]); r[h] = set[h]; });
            events.push({ scan_id: r.scan_id, event: 'out', part_code: r.part_code, qr_raw: r.qr_raw, location_from: r.location,
                          qty_from: q, qty_to: 0, unit: r.unit, by: KD_AUTO_BY, at: now, note: why + tag, ref: KD_DEC_REF });
            need = Math.round((need - q) * 1000) / 1000; got += q;
          } else {
            const left = Math.round((q - need) * 1000) / 1000;
            const set = { qty: left, edited_by: KD_AUTO_BY, edited_at: now, edit_note: 'เอาออก ' + need + ': ' + why };
            if (r.qty_original === '' || r.qty_original == null) set.qty_original = q;
            Object.keys(set).forEach(function (h) { sh.getRange(r._row, HEADERS.indexOf(h) + 1).setValue(set[h]); r[h] = set[h]; });
            events.push({ scan_id: r.scan_id, event: 'out_part', part_code: r.part_code, qr_raw: r.qr_raw, location_from: r.location,
                          qty_from: q, qty_to: left, unit: r.unit, by: KD_AUTO_BY, at: now, note: why + ' · เอาออก ' + need + ' ' + r.unit + tag, ref: KD_DEC_REF });
            got += need; need = 0;
          }
        });
        got = Math.round(got * 1000) / 1000; total = Math.round((total - got) * 1000) / 1000;
        return got;
      };
      const lotApp = {};
      list.forEach(function (r) { const l = lotOf(r); lotApp[l] = (lotApp[l] || 0) + qOf(r); });
      const lotsInApp = Object.keys(lotApp).filter(function (l) { return l; });
      if (lotsInApp.length <= 1) {
        // มี Lot เดียว / ไม่มี Lot → ตัดตามเลย · Lot ที่ยอดแอปเกิน Kingdee มากสุด (รวม Lot ที่ไม่มีใน Kingdee แล้ว) ออกก่อน
        const over = function (r) { const l = String(r.lot_no).trim(), e = cur[loc + '|' + part + '|' + l]; return lotApp[lotOf(r)] - (e ? e.q : 0); };
        cut(list.slice().sort(function (a, b) { return over(b) - over(a) || older(a, b); }), total, reason);
        return;
      }
      // หลาย Lot → ตัดตาม Lot ที่ Kingdee ลด
      const kdLotNow = {}, net = {};
      Object.keys(cur).forEach(function (ck) { const e = cur[ck]; if (e.loc === loc && e.part === part) { const l = String(e.lot || '').trim().toUpperCase(); kdLotNow[l] = (kdLotNow[l] || 0) + e.q; } });
      after.forEach(function (m) { net[m.lot] = (net[m.lot] || 0) + m.d; });
      let noLotNeed = 0;
      Object.keys(net).forEach(function (l) {
        if (!(net[l] < -1e-9)) return;
        const dec = -net[l];
        if (l && lotApp[l] != null) {
          const amt = Math.min(dec, lotApp[l] - (kdLotNow[l] || 0)); // ไม่ตัดจน Lot นี้ต่ำกว่ายอด Kingdee ตอนนี้
          if (amt > 1e-9) cut(list.filter(function (r) { return lotOf(r) === l; }).sort(older), amt, reason + ' · Lot ' + l);
        } else noLotNeed += dec; // Lot ที่ไม่มีกล่องในแอป / Kingdee ไม่มี Lot → ตัดจากกล่องที่ไม่มี Lot เท่านั้น
      });
      if (noLotNeed > 1e-9 && lotApp[''] != null) cut(list.filter(function (r) { return !lotOf(r); }).sort(older), noLotNeed, reason);
    });
    logEvents_(events);
    return events.length;
  } finally {
    lock.releaseLock();
  }
}

// ===== กล่องในผังที่ไม่มี Lot → เติม Lot จาก Kingdee ให้อัตโนมัติ =====
// เงื่อนไข: ช่องเดียวกัน + รหัสสินค้าเดียวกัน (Spec มาจากรหัส จึงตรงกันด้วย) + หน่วยเดียวกัน
//  + ยอดของกล่อง = ยอด Kingdee ของ Lot นั้นที่ยังไม่มีกล่องในผังรองรับ และต้องมี Lot ที่ตรงแบบนี้ Lot เดียวเท่านั้น
//  (ไม่มีกล่องไหนตรงพอดี แต่ Kingdee มี Lot เดียว และรวมกล่องไม่มี Lot ทั้งหมด = ยอด Lot นั้น → เติมให้ทุกกล่อง)
// lot_no = Lot จริง (ใช้เทียบยอดได้) · หมายเหตุ (note) ต่อท้าย KD_LOT_MARK → หน้าเว็บแสดง "(ดึงจาก Kingdee)"
const KD_LOT_MARK = 'Lot ดึงจาก Kingdee';
function kdAutoLot_(cur) {
  const kdBy = {}; // ช่อง|รหัส → [{ lot, q, unit }]
  Object.keys(cur).forEach(function (k) {
    const e = cur[k]; if (!e.lot) return;
    (kdBy[e.loc + '|' + e.part] || (kdBy[e.loc + '|' + e.part] = [])).push({ lot: e.lot, q: e.q, unit: String(e.unit || '').toUpperCase() });
  });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return 0;
  try {
    const sh = sheet_(), rows = readAll_(sh), groups = {};
    const qOf = function (r) { return r.qty === '' || r.qty == null || isNaN(Number(r.qty)) ? null : Number(r.qty); };
    const eq = function (a, b) { return Math.abs(a - b) <= Math.max(1, Math.abs(a)) * 0.0005; };
    rows.forEach(function (r) {
      if (gone_(r.status) || KD_TEST_RE.test(String(r.scanned_by || ''))) return;
      const loc = String(r.location).trim(), part = String(r.part_code).trim(), gk = loc + '|' + part;
      if (!kdBy[gk]) return;
      const g = groups[gk] || (groups[gk] = { noLot: [], used: {} });
      const lot = String(r.lot_no).trim();
      if (!lot) g.noLot.push(r); else g.used[lot] = (g.used[lot] || 0) + (qOf(r) || 0);
    });
    const now = new Date(), events = [];
    function fill(r, k) {
      const note = String(r.note || '');
      const set = { lot_no: k.lot, note: note ? note + ' · ' + KD_LOT_MARK : KD_LOT_MARK };
      Object.keys(set).forEach(function (h) {
        const c = sh.getRange(r._row, HEADERS.indexOf(h) + 1); if (h === 'lot_no') c.setNumberFormat('@'); c.setValue(set[h]); r[h] = set[h];
      });
      events.push({ scan_id: r.scan_id, event: 'lot_kd', part_code: r.part_code, qr_raw: r.qr_raw, qty_from: qOf(r), qty_to: qOf(r), unit: r.unit,
                    by: KD_AUTO_BY, at: now, note: 'เติม Lot ' + k.lot + ' จาก Kingdee (ช่อง ' + r.location + ' · ยอด ' + qOf(r) + ' ตรงกับ Kingdee)', ref: 'KD-LOT' });
    }
    Object.keys(groups).forEach(function (gk) {
      const g = groups[gk]; if (!g.noLot.length) return;
      const lots = kdBy[gk].map(function (k) { return { lot: k.lot, unit: k.unit, left: k.q - (g.used[k.lot] || 0) }; }).filter(function (k) { return k.left > 1e-9; });
      if (!lots.length) return;
      const unitOk = function (r, k) { const u = String(r.unit || '').toUpperCase(); return !u || !k.unit || u === k.unit; };
      const rest = [];
      g.noLot.sort(function (a, b) { return fmt_(a.scanned_at) < fmt_(b.scanned_at) ? -1 : 1; }).forEach(function (r) {
        const q = qOf(r); if (q == null || q <= 0) return;
        const hit = lots.filter(function (k) { return k.left > 1e-9 && unitOk(r, k) && eq(k.left, q); });
        if (hit.length === 1) { fill(r, hit[0]); hit[0].left -= q; } else if (!hit.length) rest.push(r);
      });
      const open = lots.filter(function (k) { return k.left > 1e-9; });
      if (rest.length > 1 && open.length === 1 && rest.every(function (r) { return unitOk(r, open[0]); }) &&
          eq(rest.reduce(function (s, r) { return s + qOf(r); }, 0), open[0].left)) rest.forEach(function (r) { fill(r, open[0]); });
    });
    logEvents_(events);
    return events.length;
  } finally {
    lock.releaseLock();
  }
}

// เทียบ 2 รอบ → in (เข้า) / out (ออก) / move (รหัส+Lot เดียวกัน ลดที่ช่องหนึ่ง เพิ่มอีกช่องในรอบเดียวกัน)
function kdDiff_(prev, cur) {
  const byPL = {}, seen = {};
  Object.keys(prev).concat(Object.keys(cur)).forEach(function (k) {
    if (seen[k]) return; seen[k] = 1;
    const a = prev[k], b = cur[k], e = b || a;
    const delta = Math.round(((b ? b.q : 0) - (a ? a.q : 0)) * 1e6) / 1e6;
    if (!delta) return;
    const pl = e.part + '|' + e.lot, g = byPL[pl] || (byPL[pl] = { dec: [], inc: [] });
    const it = { loc: e.loc, part: e.part, lot: e.lot, q: Math.abs(delta), unit: e.unit, name: e.name };
    (delta < 0 ? g.dec : g.inc).push(it);
  });
  const out = [];
  Object.keys(byPL).forEach(function (pl) {
    const g = byPL[pl];
    g.dec.sort(function (x, y) { return y.q - x.q; }); g.inc.sort(function (x, y) { return y.q - x.q; });
    g.dec.forEach(function (dn) {
      g.inc.forEach(function (up) {
        if (dn.q <= 1e-9 || up.q <= 1e-9) return;
        const q = Math.min(dn.q, up.q);
        out.push({ type: 'move', part: dn.part, lot: dn.lot, from: dn.loc, to: up.loc, q: q, unit: dn.unit, name: dn.name });
        dn.q -= q; up.q -= q;
      });
    });
    g.dec.forEach(function (x) { if (x.q > 1e-9) out.push({ type: 'out', part: x.part, lot: x.lot, from: x.loc, to: '', q: x.q, unit: x.unit, name: x.name }); });
    g.inc.forEach(function (x) { if (x.q > 1e-9) out.push({ type: 'in', part: x.part, lot: x.lot, from: '', to: x.loc, q: x.q, unit: x.unit, name: x.name }); });
  });
  return out;
}

/** ความเคลื่อนไหว Kingdee ล่าสุด (ใหม่ → เก่า) + สถานะตัวดึง */
function getKingdeeMoves(opt) {
  opt = opt || {};
  const props = PropertiesService.getScriptProperties();
  const since = clean_(opt.since, 19), until = clean_(opt.until, 19), loc = clean_(opt.loc, 30), limit = Math.min(Number(opt.limit) || 300, 3000);
  const out = [];
  const sh = book_().getSheetByName(KD_MOVE_SHEET);
  if (sh && sh.getLastRow() > 1) {
    const vals = sh.getRange(2, 1, sh.getLastRow() - 1, KD_MOVE_HEADERS.length).getValues();
    for (let i = vals.length - 1; i >= 0 && out.length < limit; i--) {
      const r = vals[i], at = fmt_(r[0]);
      if (since && at < since) break;
      if (until && at >= until) continue;
      if (loc && String(r[4]) !== loc && String(r[5]) !== loc) continue;
      out.push([at, String(r[1]), String(r[2]), String(r[3]), String(r[4]), String(r[5]), Number(r[6]) || 0, String(r[7]), String(r[8])]);
    }
  }
  // จับคู่กับการสแกนในแอป (วันทำงานเดียวกัน · ไม่นับผู้ทดสอบ)
  const appOnly = [];
  if (out.length || opt.appOnly !== false) {
    const testRe = /test|ทดสอบ/i, today = workShift_(fmt_(new Date())).date, idx = {}, days = {};
    out.forEach(function (m) { days[workShift_(m[0]).date] = 1; });
    days[today] = 1;
    const appMoves = [];
    readLog_().forEach(function (e) {
      const at = fmt_(e.at), ev = String(e.event); if (!at || ev.indexOf('photo') === 0 || testRe.test(String(e.by || ''))) return;
      const day = workShift_(at).date; if (!days[day]) return;
      const part = String(e.part_code || ''), from = String(e.location_from || ''), to = String(e.location_to || '');
      // ระบบทำให้เอง (หักตาม Kingdee / โอนยอดนับเข้าผัง) ไม่ใช่คนทำผ่านแอป → ไม่นับเป็น "ผ่านแอป"
      const sys = String(e.ref || '').indexOf(KD_AUTO_REF) === 0 || String(e.ref || '').indexOf(KD_DEC_REF) === 0 || /จากการนับสต๊อก|^ตัดออกหลังนับที่ /.test(String(e.note || ''));
      if (to && !sys) idx[day + '|' + part + '|to|' + to] = 1;
      if (from && !sys) idx[day + '|' + part + '|from|' + from] = 1;
      if (String(e.ref || '') === KD_AUTO_REF) { const k = String(e.note || '').match(/\[KD:([^\]]+)\]/); if (k) idx['auto|' + k[1]] = 1; }
      if (String(e.ref || '') === KD_DEC_REF) { const k = String(e.note || '').match(/\[KDDEC:([^|\]]+)\|([^|\]]+)\|([^|\]]+)\|/); if (k) idx['dec|' + k[3] + '|' + k[1] + '|' + k[2]] = 1; }
      if (ev === 'move' && day === today) appMoves.push([at, part, from, to, String(e.by || '')]);
    });
    const kdIdx = {};
    out.forEach(function (m) {
      const day = workShift_(m[0]).date, t = m[1], part = m[2], from = m[4], to = m[5];
      if (from) kdIdx[day + '|' + part + '|' + from] = 1;
      if (to) kdIdx[day + '|' + part + '|' + to] = 1;
      const ok = t === 'move' ? !!(idx[day + '|' + part + '|from|' + from] || idx[day + '|' + part + '|to|' + to])
        : t === 'in' ? !!idx[day + '|' + part + '|to|' + to] : !!idx[day + '|' + part + '|from|' + from];
      m.push((t === 'out' && idx['auto|' + kdAutoKey_(m[0], from, part, m[3], m[6])]) || (t !== 'in' && from && idx['dec|' + m[0] + '|' + from + '|' + part]) ? 'auto' : ok ? 'ok' : 'kd_only');
    });
    appMoves.forEach(function (a) {
      if (!kdIdx[today + '|' + a[1] + '|' + a[2]] && !kdIdx[today + '|' + a[1] + '|' + a[3]]) appOnly.push(a);
    });
    appOnly.reverse();
  }
  return { moves: out, appOnly: appOnly.slice(0, 100), snapAt: props.getProperty('KD_SNAP_AT') || '', dataSince: props.getProperty('KD_DATA_SINCE') || '', lastPoll: props.getProperty('KD_LAST_POLL') || '', err: props.getProperty('KD_POLL_ERR') || '' };
}

/** เข้า Kingdee ครั้งแรกของแต่ละ รหัส|Lot (จากชีต KingdeeMoves ที่ตรวจทุก 10 นาที) — ใช้ตอน Export Excel
 *  m[รหัส|Lot] = [เวลา, ช่องที่เข้า] · Lot ที่มีอยู่ก่อนเริ่มเก็บประวัติจะไม่มีในรายการ (ดู start) · แคช 10 นาที */
function getLotFirstIn() {
  const hit = cacheGetBig_('lotfirstin'); if (hit) return hit;
  const props = PropertiesService.getScriptProperties(), mv = book_().getSheetByName(KD_MOVE_SHEET), m = {};
  let start = props.getProperty('KD_TRACK_START') || '';
  if (mv && mv.getLastRow() > 1) {
    const vals = mv.getRange(2, 1, mv.getLastRow() - 1, 6).getValues();
    if (!start && vals.length) start = fmt_(vals[0][0]);
    for (let i = 0; i < vals.length; i++) {
      const r = vals[i]; if (String(r[1]) !== 'in' || !r[5]) continue;
      const k = String(r[2]) + '|' + String(r[3]);
      if (!m[k]) m[k] = [fmt_(r[0]), String(r[5])];
    }
  }
  const out = { start: start, m: m };
  cachePutBig_('lotfirstin', out, 600);
  return out;
}

/** อายุในช่อง: ของที่อยู่ในช่องตอนนี้ (ยอดรอบล่าสุด) วางมาตั้งแต่เมื่อไร
 *  ไล่ย้อนรายการ "เข้า/ย้ายเข้า" ช่องนั้นจากใหม่ → เก่า สะสมจำนวนจนครบยอดที่เหลือ (ของเก่าออกก่อน: FIFO)
 *  ages[ช่อง|รหัส|Lot] = เวลาที่ของชิ้นเก่าสุดที่ยังเหลือเข้าช่อง · '' = อยู่มาก่อนเริ่มเก็บประวัติ (start) */
function getBinAges() {
  const props = PropertiesService.getScriptProperties(), ss = book_();
  const snap = ss.getSheetByName(KD_SNAP_SHEET), mv = ss.getSheetByName(KD_MOVE_SHEET);
  const need = {}, ages = {};
  if (snap && snap.getLastRow() > 1) snap.getRange(2, 1, snap.getLastRow() - 1, 5).getValues().forEach(function (r) {
    if (r[0]) need[String(r[0])] = Number(r[4]) || 0;
  });
  let start = props.getProperty('KD_TRACK_START') || '';
  const left = {};
  Object.keys(need).forEach(function (k) { left[k] = need[k]; ages[k] = ''; });
  if (mv && mv.getLastRow() > 1) {
    const vals = mv.getRange(2, 1, mv.getLastRow() - 1, 7).getValues();
    if (!start) { start = fmt_(vals[0][0]); props.setProperty('KD_TRACK_START', start); }
    for (let i = vals.length - 1; i >= 0; i--) {
      const r = vals[i], t = String(r[1]), to = String(r[5]);
      if (!to || (t !== 'in' && t !== 'move')) continue;
      const k = to + '|' + r[2] + '|' + r[3];
      if (!(left[k] > 1e-9)) continue;
      left[k] -= Number(r[6]) || 0;
      if (left[k] <= 1e-9) ages[k] = fmt_(r[0]);
    }
  }
  return { start: start, snapAt: props.getProperty('KD_SNAP_AT') || '', ages: ages };
}

// ======================= นับจากรูป (สอนเองที่หน้างาน) =======================
// CountProfiles: แม่แบบที่สอนแล้วต่อรหัสพาร์ท (ทุกเครื่องใช้ร่วมกัน)
// CountSamples + โฟลเดอร์ "PDA Count Samples": รูป + ตำแหน่งชิ้นงานที่คนยืนยันแล้ว → ใช้เทรนโมเดลภายหลัง
const CNT_PROF_SHEET = 'CountProfiles';
const CNT_PROF_HEADERS = ['part_code', 'updated_at', 'updated_by', 'uses', 'profile_json'];
const CNT_SAMPLE_SHEET = 'CountSamples';
const CNT_SAMPLE_HEADERS = ['at', 'part_code', 'count', 'auto', 'added', 'removed', 'threshold', 'by', 'file_id', 'file_url', 'width', 'height', 'obj_w', 'obj_h', 'points_json'];

function cntSheet_(name, headers, textCols) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
    (textCols || []).forEach(function (c) { sh.getRange(1, headers.indexOf(c) + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  }
  return sh;
}
function cntFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('COUNT_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* ถูกลบ → สร้างใหม่ */ } }
  const folder = DriveApp.createFolder('PDA Count Samples');
  props.setProperty('COUNT_FOLDER_ID', folder.getId());
  return folder;
}

/** แม่แบบที่สอนแล้วของรหัสพาร์ทนี้ (ไม่มี = null) */
function getCountProfile(part) {
  part = clean_(part, 80).toUpperCase(); if (!part) return null;
  const sh = book_().getSheetByName(CNT_PROF_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, CNT_PROF_HEADERS.length).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).toUpperCase() === part) {
      let prof = null; try { prof = JSON.parse(String(vals[i][4] || 'null')); } catch (e) { prof = null; }
      return { part: part, updated_at: fmt_(vals[i][1]), updated_by: String(vals[i][2] || ''), uses: Number(vals[i][3]) || 0, profile: prof };
    }
  }
  return null;
}

/** บันทึก/อัปเดตแม่แบบของรหัสพาร์ท */
function saveCountProfile(part, profile, by) {
  part = clean_(part, 80).toUpperCase(); if (!part) throw new Error('ไม่มีรหัสพาร์ท');
  const json = JSON.stringify(profile || {});
  if (json.length > 48000) throw new Error('ข้อมูลการสอนใหญ่เกินไป');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = cntSheet_(CNT_PROF_SHEET, CNT_PROF_HEADERS, ['part_code', 'profile_json']);
    const n = sh.getLastRow() - 1, now = new Date();
    if (n > 0) {
      const codes = sh.getRange(2, 1, n, 4).getValues();
      for (let i = 0; i < n; i++) {
        if (String(codes[i][0]).toUpperCase() === part) {
          sh.getRange(i + 2, 2, 1, 4).setValues([[now, clean_(by, 60), (Number(codes[i][3]) || 0) + 1, json]]);
          return { part: part, uses: (Number(codes[i][3]) || 0) + 1, updated_at: fmt_(now) };
        }
      }
    }
    sh.getRange(sh.getLastRow() + 1, 1, 1, CNT_PROF_HEADERS.length).setValues([[part, now, clean_(by, 60), 1, json]]);
    return { part: part, uses: 1, updated_at: fmt_(now) };
  } finally { lock.releaseLock(); }
}

/** เก็บรูป + ตำแหน่งชิ้นงานที่ยืนยันแล้ว (ข้อมูลสำหรับเทรน) */
function saveCountSample(p) {
  p = p || {};
  if (!p.data) throw new Error('ไม่มีรูป');
  const bytes = Utilities.base64Decode(String(p.data));
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('รูปใหญ่เกิน 5MB');
  const part = clean_(p.part, 80).toUpperCase(), now = new Date();
  const name = [(part || 'NOPART').replace(/[\/:*?"<>|]/g, '_'), Utilities.formatDate(now, TZ, 'yyyyMMdd-HHmmss'), 'n' + (Number(p.count) || 0)].join('_') + '.jpg';
  const file = cntFolder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  let pts = JSON.stringify(Array.isArray(p.points) ? p.points : []);
  if (pts.length > 48000) pts = pts.slice(0, 48000);
  const sh = cntSheet_(CNT_SAMPLE_SHEET, CNT_SAMPLE_HEADERS, ['part_code', 'points_json']);
  sh.getRange(sh.getLastRow() + 1, 1, 1, CNT_SAMPLE_HEADERS.length).setValues([[
    now, part, Number(p.count) || 0, Number(p.auto) || 0, Number(p.added) || 0, Number(p.removed) || 0, Number(p.thr) || 0,
    clean_(p.by, 60), file.getId(), file.getUrl(), Number(p.w) || 0, Number(p.h) || 0, Number(p.objW) || 0, Number(p.objH) || 0, pts]]);
  return { file_id: file.getId(), at: fmt_(now) };
}

// ======================= Scrap (พาเลทเศษวัสดุ) =======================
// เลขพาเลท = วันที่ (ddMMyyyy เวลาไทย) + "-" + ลำดับของวันนั้น เช่น 11062026-1 — เซิร์ฟเวอร์ออกเลขภายใน lock จึงไม่ซ้ำข้ามเครื่อง
// สถานะ: stock (อยู่ในโรงงาน) → shipped (ขายแล้ว) · ลบ = soft delete (status = deleted)
// ข้อมูลเก่าที่เป็น open / closed (เวอร์ชันก่อน) ถือเป็น stock (แปลงตอนอ่าน — ไม่ต้องแก้ชีต)
// เลขที่ลบแล้วไม่นำกลับมาใช้ใหม่ · ทุกการเปลี่ยนแปลงเพิ่มแถวในชีต ScrapLog · รูปเก็บในชีต Photos (scan_id = เลขพาเลท, location = SCRAP)
const SCRAP_SHEET = 'Scrap';
const SCRAP_HEADERS = ['pallet_id', 'pallet_date', 'seq', 'created_at', 'created_by', 'device', 'scrap_type', 'source', 'weight_kg', 'note',
                       'status', 'updated_by', 'updated_at', 'weight_original', 'closed_by', 'closed_at', 'shipped_by', 'shipped_at', 'ship_ref',
                       'deleted_by', 'deleted_at', 'delete_reason', 'client_id', 'department', 'ship_batch'];
const SCRAP_TEXT_COLS = ['pallet_id', 'pallet_date', 'created_by', 'device', 'scrap_type', 'source', 'note', 'ship_ref', 'client_id', 'department', 'ship_batch'];
const SCRAP_LOG_SHEET = 'ScrapLog';
const SCRAP_LOG_HEADERS = ['at', 'pallet_id', 'event', 'by', 'field', 'from', 'to', 'note', 'ref'];
const SCRAP_STATUS = { stock: 1, shipped: 1 };
function scrapSt_(v) { v = String(v || ''); return v === 'shipped' || v === 'deleted' ? v : 'stock'; }
const MAX_SCRAP_KG = 100000;

function scrapSheet_() {
  const sh = cntSheet_(SCRAP_SHEET, SCRAP_HEADERS, SCRAP_TEXT_COLS);
  if (sh.getLastColumn() < SCRAP_HEADERS.length) sh.getRange(1, 1, 1, SCRAP_HEADERS.length).setValues([SCRAP_HEADERS]);
  return sh;
}

function scrapRead_(sh) {
  const n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, SCRAP_HEADERS.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    SCRAP_HEADERS.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function scrapFind_(id) {
  id = clean_(id, 40);
  if (!id) return null;
  const sh = book_().getSheetByName(SCRAP_SHEET);
  if (!sh) return null;
  return scrapRead_(sh).filter(function (r) { return String(r.pallet_id) === id; })[0] || null;
}

function scrapNum_(v) { return v === '' || v == null || isNaN(Number(v)) ? '' : Number(v); }

function scrapToClient_(o) {
  return {
    pallet_id: String(o.pallet_id), pallet_date: String(o.pallet_date instanceof Date ? Utilities.formatDate(o.pallet_date, TZ, 'yyyy-MM-dd') : o.pallet_date),
    seq: Number(o.seq) || 0, created_at: fmt_(o.created_at), created_by: String(o.created_by || ''), device: String(o.device || ''),
    scrap_type: String(o.scrap_type || ''), source: String(o.source || ''), weight_kg: scrapNum_(o.weight_kg), note: String(o.note || ''),
    status: scrapSt_(o.status), updated_by: String(o.updated_by || ''), updated_at: fmt_(o.updated_at),
    weight_original: scrapNum_(o.weight_original), closed_by: String(o.closed_by || ''), closed_at: fmt_(o.closed_at),
    shipped_by: String(o.shipped_by || ''), shipped_at: fmt_(o.shipped_at), ship_ref: String(o.ship_ref || ''),
    deleted_by: String(o.deleted_by || ''), deleted_at: fmt_(o.deleted_at), delete_reason: String(o.delete_reason || ''),
    department: String(o.department || ''), ship_batch: String(o.ship_batch || '')
  };
}

function scrapWeight_(v) {
  if (v === '' || v == null) return '';
  const n = Number(String(v).replace(/,/g, ''));
  if (isNaN(n) || n < 0 || n > MAX_SCRAP_KG) throw new Error('น้ำหนักไม่ถูกต้อง (0 – ' + MAX_SCRAP_KG + ' kg)');
  return Math.round(n * 1000) / 1000;
}

function scrapWrite_(sh, row) {
  sh.getRange(row._row, 1, 1, SCRAP_HEADERS.length).setValues([SCRAP_HEADERS.map(function (h) { return row[h] === undefined || row[h] === null ? '' : row[h]; })]);
}

function scrapLog_(events) {
  if (!events || !events.length) return;
  try {
    const sh = cntSheet_(SCRAP_LOG_SHEET, SCRAP_LOG_HEADERS, ['pallet_id', 'event', 'by', 'field', 'from', 'to', 'ref']);
    sh.getRange(sh.getLastRow() + 1, 1, events.length, SCRAP_LOG_HEADERS.length).setValues(events.map(function (e) {
      return SCRAP_LOG_HEADERS.map(function (h) { if (h === 'at') return e.at || new Date(); const v = e[h]; return v === undefined || v === null ? '' : String(v); });
    }));
  } catch (err) {
    console.error('scrapLog_ failed: ' + err);
  }
}

function scrapLocked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(scrapSheet_()); } finally { lock.releaseLock(); }
}

function scrapRow_(sh, id) {
  id = clean_(id, 40);
  const row = scrapRead_(sh).filter(function (r) { return String(r.pallet_id) === id; })[0];
  if (!row) throw new Error('ไม่พบพาเลท ' + id);
  return row;
}

/** สร้างพาเลทใหม่ p: { by, device, scrap_type, source, weight_kg, note, client_id } — client_id เดิมส่งซ้ำได้ (ไม่สร้างพาเลทซ้ำ) */
function scrapCreate(p) {
  p = p || {};
  const by = clean_(p.by, 60);
  if (!by) throw new Error('กรุณาระบุชื่อผู้สร้าง');
  const weight = scrapWeight_(p.weight_kg);
  const clientId = clean_(p.client_id, 64);
  const dept = clean_(p.department, 80);
  if (!dept) throw new Error('กรุณาเลือกแผนก');
  return scrapLocked_(function (sh) {
    const rows = scrapRead_(sh);
    if (clientId) {
      const same = rows.filter(function (r) { return String(r.client_id) === clientId; })[0];
      if (same) return scrapToClient_(same);
    }
    const now = new Date();
    const day = workShift_(fmt_(now)).date; // วันทำงาน 08:00 – 07:59 ของอีกวัน (ตี 3 = พาเลทของเมื่อวาน)
    let seq = 0;
    rows.forEach(function (r) {
      const d = r.pallet_date instanceof Date ? Utilities.formatDate(r.pallet_date, TZ, 'yyyy-MM-dd') : String(r.pallet_date);
      if (d === day) seq = Math.max(seq, Number(r.seq) || 0);
    });
    seq++;
    const id = day.slice(8, 10) + day.slice(5, 7) + day.slice(0, 4) + '-' + seq;
    const rec = { pallet_id: id, pallet_date: day, seq: seq, created_at: now, created_by: by, device: clean_(p.device, 60),
                  scrap_type: clean_(p.scrap_type, 60), source: clean_(p.source, 80), weight_kg: weight, note: clean_(p.note, 300),
                  status: 'stock', client_id: clientId, department: dept };
    sh.getRange(sh.getLastRow() + 1, 1, 1, SCRAP_HEADERS.length).setValues([SCRAP_HEADERS.map(function (h) { return rec[h] === undefined ? '' : rec[h]; })]);
    scrapLog_([{ pallet_id: id, event: 'create', by: by, at: now, to: weight === '' ? '' : weight + ' kg',
                 note: [rec.department, rec.scrap_type, rec.source, rec.device ? 'เครื่อง ' + rec.device : ''].filter(String).join(' · ') }]);
    return scrapToClient_(rec);
  });
}

/** filter: { dateFrom, dateTo (yyyy-MM-dd ตามวันที่ของพาเลท), status, type, q, includeDeleted, limit, export } */
function scrapList(filter) {
  filter = filter || {};
  const limit = Math.min(Number(filter.limit) || 300, filter.export ? 20000 : 2000);
  let from = clean_(filter.dateFrom, 10), to = clean_(filter.dateTo, 10);
  if (from && to && from > to) { const t = from; from = to; to = t; }
  const status = clean_(filter.status, 20), type = clean_(filter.type, 60), q = clean_(filter.q, 80).toLowerCase();
  const dept = clean_(filter.department, 80), batch = clean_(filter.ship_batch, 40);
  const sh = book_().getSheetByName(SCRAP_SHEET);
  const rows = sh ? scrapRead_(sh).map(scrapToClient_) : [];
  const photos = photosByScan_();
  if (filter.export) scrapShareOldPhotos_(); // ครั้งแรก: ย้าย/แชร์รูป Scrap ที่อัปโหลดก่อนมีโฟลเดอร์แชร์
  const urls = filter.export ? scrapPhotoUrls_() : null;
  const out = [], byType = {}, byStatus = { stock: 0, shipped: 0 }, kgByStatus = { stock: 0, shipped: 0 }, types = {}, sources = {}, usedDepts = {};
  // Stock ในโรงงาน = ทุกพาเลทที่ยังไม่ขาย ทุกวันที่ ไม่ขึ้นกับตัวกรอง · ready = มีน้ำหนักแล้ว (ขายได้)
  const stock = { n: 0, kg: 0, noWeight: 0, ready: 0, byType: {} };
  let total = 0, totalKg = 0, noWeight = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r.scrap_type) types[r.scrap_type] = 1;
    if (r.department) usedDepts[r.department] = 1;
    if (r.source && Object.keys(sources).length < 200) sources[r.source] = 1;
    if (r.status === 'stock') {
      stock.n++;
      const st = stock.byType[r.scrap_type || '-'] || (stock.byType[r.scrap_type || '-'] = { n: 0, kg: 0 });
      st.n++;
      if (r.weight_kg === '') stock.noWeight++; else { stock.kg += r.weight_kg; st.kg += r.weight_kg; stock.ready++; }
    }
    if (r.status === 'deleted' && !filter.includeDeleted) continue;
    if (from && r.pallet_date < from) continue;
    if (to && r.pallet_date > to) continue;
    if (status && r.status !== status) continue;
    if (type && r.scrap_type !== type) continue;
    if (dept && r.department !== dept) continue;
    if (batch && r.ship_batch !== batch) continue;
    if (q && [r.pallet_id, r.scrap_type, r.source, r.note, r.created_by, r.ship_ref, r.department].join(' ').toLowerCase().indexOf(q) < 0) continue;
    if (r.status !== 'deleted') {
      total++;
      byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      kgByStatus[r.status] = (kgByStatus[r.status] || 0) + (r.weight_kg || 0);
      const t = byType[r.scrap_type || '-'] || (byType[r.scrap_type || '-'] = { n: 0, kg: 0 });
      t.n++;
      if (r.weight_kg === '') noWeight++; else { t.kg += r.weight_kg; totalKg += r.weight_kg; }
    }
    if (out.length < limit) {
      r.photos = photos[r.pallet_id] || [];
      if (urls) r.photo_urls = urls[r.pallet_id] || [];
      out.push(r);
    }
  }
  const r3 = function (x) { return Math.round(x * 1000) / 1000; };
  Object.keys(byType).forEach(function (k) { byType[k].kg = r3(byType[k].kg); });
  Object.keys(kgByStatus).forEach(function (k) { kgByStatus[k] = r3(kgByStatus[k]); });
  Object.keys(stock.byType).forEach(function (k) { stock.byType[k].kg = r3(stock.byType[k].kg); });
  stock.kg = r3(stock.kg);
  const depts = scrapDepartments();
  Object.keys(usedDepts).forEach(function (d) { if (depts.indexOf(d) < 0) depts.push(d); });
  return { rows: out, total: total, totalKg: r3(totalKg), noWeight: noWeight, byType: byType, byStatus: byStatus, kgByStatus: kgByStatus, stock: stock,
           types: Object.keys(types).sort(), sources: Object.keys(sources), departments: depts };
}

function scrapPhotoUrls_() {
  const sh = book_().getSheetByName(PHOTO_SHEET);
  const map = {};
  if (!sh) return map;
  readPhotos_(sh).forEach(function (p) {
    if (String(p.status) === 'deleted' || String(p.location) !== 'SCRAP') return;
    (map[String(p.scan_id)] = map[String(p.scan_id)] || []).push(String(p.file_url));
  });
  return map;
}

function scrapGet(id) {
  const row = scrapFind_(id);
  if (!row) throw new Error('ไม่พบพาเลท ' + clean_(id, 40));
  const r = scrapToClient_(row);
  r.photos = photosByScan_()[r.pallet_id] || [];
  return r;
}

/** แก้ข้อมูล ch: { weight_kg, scrap_type, source, note } — แก้น้ำหนักหลังบันทึกแล้วต้องมีเหตุผล ระบบเก็บน้ำหนักแรกไว้ใน weight_original */
function scrapUpdate(id, ch, by, reason) {
  ch = ch || {};
  by = clean_(by, 60); reason = clean_(reason, 200);
  if (!by) throw new Error('กรุณาระบุชื่อผู้แก้ไข');
  return scrapLocked_(function (sh) {
    const row = scrapRow_(sh, id);
    if (String(row.status) === 'deleted') throw new Error('พาเลทนี้ถูกลบแล้ว');
    if (String(row.status) === 'shipped') throw new Error('พาเลทนี้ขายแล้ว แก้ไขไม่ได้ (ถ้าจำเป็น ให้กด "เปิดใหม่" ก่อน)');
    const now = new Date(), logs = [];
    const set = function (field, v, label) {
      const old = row[field] === undefined || row[field] === null ? '' : row[field];
      if (String(old) === String(v)) return;
      row[field] = v;
      logs.push({ pallet_id: String(row.pallet_id), event: field === 'weight_kg' ? 'weight' : 'edit', by: by, at: now, field: label,
                  from: old === '' ? '' : String(old) + (field === 'weight_kg' ? ' kg' : ''), to: v === '' ? '' : String(v) + (field === 'weight_kg' ? ' kg' : ''), note: reason });
    };
    if ('weight_kg' in ch) {
      const w = scrapWeight_(ch.weight_kg);
      if (row.weight_kg !== '' && String(row.weight_kg) !== String(w)) {
        if (!reason) throw new Error('กรุณาเลือกเหตุผลที่แก้น้ำหนัก');
        if (row.weight_original === '' || row.weight_original == null) row.weight_original = row.weight_kg;
      }
      set('weight_kg', w, 'น้ำหนัก');
    }
    if ('scrap_type' in ch) set('scrap_type', clean_(ch.scrap_type, 60), 'ประเภท');
    if ('department' in ch) { if (!clean_(ch.department, 80)) throw new Error('กรุณาเลือกแผนก'); set('department', clean_(ch.department, 80), 'แผนก'); }
    if ('source' in ch) set('source', clean_(ch.source, 80), 'ที่มา');
    if ('note' in ch) set('note', clean_(ch.note, 300), 'หมายเหตุ');
    if (logs.length) {
      row.updated_by = by; row.updated_at = now;
      scrapWrite_(sh, row);
      scrapLog_(logs);
    }
    return scrapToClient_(row);
  });
}

/** เปลี่ยนสถานะ: shipped = ขาย (ต้องมีน้ำหนัก, ใส่เลขที่เอกสาร/ผู้รับซื้อได้) · stock = ยกเลิกการขาย คืนเข้า Stock */
function scrapSetStatus(id, status, by, opt) {
  opt = opt || {};
  by = clean_(by, 60); status = clean_(status, 20);
  if (!by) throw new Error('กรุณาระบุชื่อ');
  if (!SCRAP_STATUS[status]) throw new Error('สถานะไม่ถูกต้อง');
  return scrapLocked_(function (sh) {
    const row = scrapRow_(sh, id);
    if (String(row.status) === 'deleted') throw new Error('พาเลทนี้ถูกลบแล้ว');
    if (status === 'shipped' && (row.weight_kg === '' || row.weight_kg == null)) throw new Error('ต้องใส่น้ำหนักก่อนขาย');
    const old = scrapSt_(row.status), now = new Date();
    if (old === status) return scrapToClient_(row);
    row.status = status;
    if (status === 'shipped') {
      row.shipped_by = by; row.shipped_at = now; row.ship_ref = clean_(opt.ship_ref, 120); row.ship_batch = scrapBatchId_(now);
    } else { row.shipped_by = ''; row.shipped_at = ''; row.ship_ref = ''; row.ship_batch = ''; }
    row.updated_by = by; row.updated_at = now;
    scrapWrite_(sh, row);
    scrapLog_([{ pallet_id: String(row.pallet_id), event: 'status', by: by, at: now, field: 'สถานะ', from: old, to: status,
                 note: [clean_(opt.ship_ref, 120), clean_(opt.note, 200)].filter(String).join(' · ') }]);
    return scrapToClient_(row);
  });
}

function scrapDelete(id, by, reason) {
  by = clean_(by, 60); reason = clean_(reason, 200);
  if (!by) throw new Error('กรุณาระบุชื่อผู้ลบ');
  if (!reason) throw new Error('กรุณาเลือกเหตุผล');
  return scrapLocked_(function (sh) {
    const row = scrapRow_(sh, id);
    if (String(row.status) === 'shipped') throw new Error('พาเลทนี้ขายแล้ว ลบไม่ได้ (ถ้าจำเป็น ให้กด "เปิดใหม่" ก่อน)');
    if (String(row.status) !== 'deleted') {
      const now = new Date(), old = String(row.status);
      row.status = 'deleted'; row.deleted_by = by; row.deleted_at = now; row.delete_reason = reason;
      scrapWrite_(sh, row);
      scrapLog_([{ pallet_id: String(row.pallet_id), event: 'delete', by: by, at: now, from: old, note: reason }]);
    }
    return scrapToClient_(row);
  });
}

function scrapTimeline(id) {
  const rec = scrapGet(id);
  const sh = book_().getSheetByName(SCRAP_LOG_SHEET);
  const events = [];
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, SCRAP_LOG_HEADERS.length).getValues().forEach(function (r) {
      if (String(r[1]) !== rec.pallet_id) return;
      const o = {};
      SCRAP_LOG_HEADERS.forEach(function (h, j) { o[h] = h === 'at' ? fmt_(r[j]) : String(r[j] == null ? '' : r[j]); });
      events.push(o);
    });
  }
  events.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
  return { record: rec, events: events };
}

function scrapBatchId_(now) {
  return 'SHIP-' + Utilities.formatDate(now, TZ, 'yyyyMMdd-HHmmss') + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
}

/** ขายหลายพาเลทพร้อมกัน — ทุกพาเลทต้องอยู่ใน Stock และมีน้ำหนัก (ไม่ผ่านแม้ 1 พาเลท = ไม่บันทึกเลย) · ได้เลขชุด ship_batch เดียวกัน ใช้พิมพ์ใบส่งของ */
function scrapShipMany(ids, by, opt) {
  opt = opt || {};
  by = clean_(by, 60);
  const ref = clean_(opt.ship_ref, 120);
  if (!by) throw new Error('กรุณาระบุชื่อ');
  if (!ref) throw new Error('กรุณาใส่เลขที่เอกสาร / ผู้รับซื้อ');
  if (!Array.isArray(ids) || !ids.length) throw new Error('ยังไม่ได้เลือกพาเลท');
  if (ids.length > 500) throw new Error('เลือกได้ครั้งละไม่เกิน 500 พาเลท');
  return scrapLocked_(function (sh) {
    const all = scrapRead_(sh), byId = {};
    all.forEach(function (r) { byId[String(r.pallet_id)] = r; });
    const seen = {}, rows = [], bad = [];
    ids.forEach(function (x) {
      const id = clean_(x, 40);
      if (!id || seen[id]) return;
      seen[id] = 1;
      const r = byId[id];
      if (!r) bad.push(id + ' (ไม่พบ)');
      else if (scrapSt_(r.status) !== 'stock') bad.push(id + ' (' + ({ shipped: 'ขายแล้ว', deleted: 'ถูกลบ' }[scrapSt_(r.status)]) + ')');
      else if (r.weight_kg === '' || r.weight_kg == null) bad.push(id + ' (ไม่มีน้ำหนัก)');
      else rows.push(r);
    });
    if (bad.length) throw new Error('ขายไม่ได้: ' + bad.join(', ') + ' — กรุณาโหลดรายการใหม่');
    const now = new Date(), batch = scrapBatchId_(now);
    rows.forEach(function (r) {
      r.status = 'shipped'; r.shipped_by = by; r.shipped_at = now; r.ship_ref = ref; r.ship_batch = batch; r.updated_by = by; r.updated_at = now;
      scrapWrite_(sh, r);
    });
    scrapLog_(rows.map(function (r) {
      return { pallet_id: String(r.pallet_id), event: 'status', by: by, at: now, field: 'สถานะ', from: 'stock', to: 'shipped', note: ref + ' · ชุด ' + batch + ' (' + rows.length + ' พาเลท)' };
    }));
    return { ship_batch: batch, ship_ref: ref, shipped_at: fmt_(now), shipped_by: by, rows: rows.map(scrapToClient_) };
  });
}

// ---------- แผนก (dropdown หน้า Scrap) ----------
// รายชื่อแผนกอยู่ในชีต Departments (คอลัมน์ department, active) — ผู้ดูแลวาง/แก้ในชีตได้ (เช่น คัดลอกรายชื่อแผนกจาก Kingdee)
// ใส่ active = FALSE เพื่อซ่อนแผนกที่เลิกใช้ · เพิ่มจากหน้าเว็บได้ (scrapAddDepartment)
const DEPT_SHEET = 'Departments';
const DEPT_HEADERS = ['department', 'active', 'added_by', 'added_at'];

function deptSheet_() { return cntSheet_(DEPT_SHEET, DEPT_HEADERS, ['department', 'added_by']); }

function scrapDepartments() {
  const sh = book_().getSheetByName(DEPT_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  const out = [];
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    const name = clean_(r[0], 80), off = r[1] === false || /^(false|no|0|n|ปิด|ไม่ใช้)$/i.test(String(r[1]).trim());
    if (name && !off && out.indexOf(name) < 0) out.push(name);
  });
  return out;
}

function scrapAddDepartment(name, by) {
  name = clean_(name, 80); by = clean_(by, 60);
  if (!name) throw new Error('กรุณาใส่ชื่อแผนก');
  if (!by) throw new Error('กรุณาระบุชื่อ');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = deptSheet_();
    const n = sh.getLastRow() - 1;
    const vals = n > 0 ? sh.getRange(2, 1, n, 2).getValues() : [];
    for (let i = 0; i < vals.length; i++) {
      if (String(vals[i][0]).trim().toLowerCase() === name.toLowerCase()) {
        sh.getRange(i + 2, 2).setValue(true); // เคยปิดไว้ → เปิดใช้อีกครั้ง
        return { department: String(vals[i][0]).trim(), departments: scrapDepartments() };
      }
    }
    sh.getRange(sh.getLastRow() + 1, 1, 1, DEPT_HEADERS.length).setValues([[name, true, by, new Date()]]);
    return { department: name, departments: scrapDepartments() };
  } finally {
    lock.releaseLock();
  }
}

// ---------- แชร์รูป Scrap ----------
// ทุกคนที่มีลิงก์ดูได้ (ไม่ต้องขอสิทธิ์) — ถ้าองค์กรไม่อนุญาตแชร์นอกโดเมน จะแชร์ให้ทุกคนในโดเมนที่มีลิงก์แทน
function scrapShareItem_(item) {
  try { item.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); return 'anyone'; } catch (e) { /* นโยบายองค์กรไม่อนุญาต */ }
  try { item.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); return 'domain'; } catch (e) { return ''; }
}

function scrapPhotoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SCRAP_PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* ถูกลบ → สร้างใหม่ */ }
  }
  const folder = photoFolder_().createFolder('Scrap Photos');
  scrapShareItem_(folder);
  props.setProperty('SCRAP_PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

/** ย้ายรูป Scrap เก่าเข้าโฟลเดอร์แชร์ + แชร์ทีละไฟล์ (ทำครั้งเดียว แล้วจำไว้ใน Script Property) */
function scrapShareOldPhotos_(force) {
  const props = PropertiesService.getScriptProperties();
  if (!force && props.getProperty('SCRAP_PHOTOS_SHARED') === '1') return { skipped: true };
  const sh = book_().getSheetByName(PHOTO_SHEET);
  let done = 0, failed = 0;
  if (sh) {
    const folder = scrapPhotoFolder_();
    readPhotos_(sh).forEach(function (p) {
      if (String(p.location) !== 'SCRAP' || String(p.status) === 'deleted' || !p.file_id) return;
      try {
        const f = DriveApp.getFileById(String(p.file_id));
        try { f.moveTo(folder); } catch (e) { /* ย้ายไม่ได้ก็แชร์ที่เดิม */ }
        if (scrapShareItem_(f)) done++; else failed++;
      } catch (e) { failed++; }
    });
  }
  if (!failed) props.setProperty('SCRAP_PHOTOS_SHARED', '1');
  return { shared: done, failed: failed };
}

function shareScrapPhotosFromMenu() {
  const r = scrapShareOldPhotos_(true);
  SpreadsheetApp.getUi().alert('แชร์รูป Scrap แล้ว ' + r.shared + ' รูป' + (r.failed ? ' · ไม่สำเร็จ ' + r.failed + ' รูป (ไฟล์ถูกลบหรือนโยบายองค์กรไม่อนุญาต)' : ''));
}

// ======================= Job order ที่ยังไม่ปิด (จากระบบ Job order tracking) =======================
// แหล่งข้อมูล = สเปรดชีต ลงยอด H9 ที่ Publish เป็น CSV (เดียวกับที่ jrh91234/Job-order-tracking ใช้)
//  - แท็บ Plan (gid 1416776201): Job / รุ่น / Plan / Actual / Actual Scan / Status — ปิด = Status เป็น Closed / Close / Archive(d)
//  - แท็บ ยอดผลิต (gid 934980474): ยอดสแกนรายครั้ง (FG Qty) — รวมต่อ Job (ไม่นับ VOID และสแกนซ้ำในวินาทีเดียวกัน)
//  ยอด "ทำแล้ว" = ค่าที่มากที่สุดของ Actual, Actual Scan และยอดรวมจากแท็บยอดผลิต (กติกาเดียวกับ Job-order-tracking)
// เปลี่ยนแหล่งได้ด้วย Script Property JOB_PLAN_CSV_URL / JOB_YOD_CSV_URL
const JOB_PLAN_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRlXWxz5TKmlYhh7oxo3Fz2KgWK36xlJD8k9NTNK6XUFs5c1RRnYIkAYizQUzJHJofOGFAQaVvy47gT/pub?output=csv&gid=1416776201';
const JOB_YOD_GID = '934980474';
const JOB_CACHE_KEY = 'open_jobs_v2';

function jobCsv_(url) {
  const res = UrlFetchApp.fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + '_t=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
  return Utilities.parseCsv(res.getContentText());
}
// หาคอลัมน์: ชื่อตรงตัวก่อน (ตามลำดับ) แล้วค่อยคำที่มีอยู่ในชื่อ — เหมือน findHeaderByPriority ของ Job-order-tracking
function jobCol_(head, exact, contains) {
  const low = head.map(function (h) { return String(h || '').trim().toLowerCase(); });
  for (let i = 0; i < exact.length; i++) { const k = low.indexOf(exact[i].toLowerCase()); if (k >= 0) return k; }
  for (let j = 0; j < low.length; j++) if ((contains || []).some(function (kw) { return low[j].indexOf(kw.toLowerCase()) >= 0; })) return j;
  return -1;
}
function jobNum_(v) { const n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }

/** ยอดสแกนรวมต่อ Job จากแท็บยอดผลิต { jobNo: qty } — อ่านไม่ได้ = {} (ใช้ยอดจาก Plan อย่างเดียว) */
function jobYodTotals_(planUrl, want) {
  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('JOB_YOD_CSV_URL') || (/[?&]gid=\d+/.test(planUrl) ? planUrl.replace(/([?&]gid=)\d+/, '$1' + JOB_YOD_GID) : planUrl + '&gid=' + JOB_YOD_GID);
  let rows;
  try { rows = jobCsv_(url); } catch (e) { console.warn('ยอดผลิต: ' + e); return {}; }
  if (rows.length < 2) return {};
  const h = rows[0];
  const jc = jobCol_(h, ['Job order No. หมายเลขกำกับงาน', 'Job order No.', 'Job order', 'Job No'], ['job order', 'job no', 'หมายเลขกำกับงาน']);
  const qc = jobCol_(h, ['FG Qty (จำนวน)', 'FG Qty', 'fgqty'], ['fg qty', 'fgqty', 'จำนวน']);
  const dc = jobCol_(h, ['Date'], ['date']), tc = jobCol_(h, ['Time (เวลา)', 'Time'], ['time', 'เวลา']);
  const bc = jobCol_(h, ['Barcode', 'บาร์โค้ด'], ['barcode', 'บาร์โค้ด']), sc = jobCol_(h, ['Status', 'สถานะ'], ['status', 'สถานะ']);
  if (jc < 0 || qc < 0) return {};
  const tot = {}, seen = {};
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i], job = String(r[jc] || '').trim();
    if (!job || !want[job]) continue;
    const q = parseInt(String(r[qc] || '0').replace(/,/g, ''), 10);
    if (isNaN(q) || q <= 0) continue;
    if (sc >= 0 && String(r[sc] || 'OK').trim().toUpperCase() === 'VOID') continue;
    const key = (bc >= 0 && String(r[bc] || '').trim() ? String(r[bc]).trim() : job) + '_' + (dc >= 0 ? String(r[dc] || '').trim() : '') + '_' + (tc >= 0 ? String(r[tc] || '').trim() : i);
    if (seen[key]) continue;
    seen[key] = 1;
    tot[job] = (tot[job] || 0) + q;
  }
  return tot;
}

function getOpenJobs(force) {
  const cache = CacheService.getScriptCache();
  if (!force) {
    const hit = cache.get(JOB_CACHE_KEY);
    if (hit) { try { return JSON.parse(hit); } catch (e) { /* แคชเสีย → ดึงใหม่ */ } }
  }
  const url = PropertiesService.getScriptProperties().getProperty('JOB_PLAN_CSV_URL') || JOB_PLAN_CSV_URL;
  let rows;
  try { rows = jobCsv_(url); } catch (e) { throw new Error('ดึงรายการ Job order ไม่ได้ (' + e.message + ')'); }
  if (!rows.length) return { jobs: [], at: fmt_(new Date()) };
  const head = rows[0].map(function (h) { return String(h || '').trim(); });
  const jc = jobCol_(head, ['Job order No. หมายเลขกำกับงาน', 'Job order No.'], ['job order no.', 'job order', 'job no']);
  const mc = jobCol_(head, ['Order model'], ['model']);
  const pc = jobCol_(head, [], ['plan จำนวน', 'plan']);
  let ac = jobCol_(head, ['Actual'], []);
  if (ac < 0) ac = head.findIndex(function (k) { const l = k.toLowerCase(); return l.indexOf('actual') >= 0 && l.indexOf('date') < 0 && l.replace(/\s/g, '').indexOf('actualscan') < 0; });
  const asc = head.findIndex(function (k) { const l = k.toLowerCase().replace(/\s/g, ''); return l.indexOf('actualscan') >= 0 || l.indexOf('barcodeactual') >= 0 || l.indexOf('ยอดแสกน') >= 0 || l.indexOf('แสกนจริง') >= 0; });
  const sc = jobCol_(head, ['status', 'isclosed', 'state', 'job status', 'สถานะ'], []);
  const dc = jobCol_(head, ['Date'], ['date', 'วันที่']);
  if (jc < 0) throw new Error('ไม่พบคอลัมน์ Job order ในชีต Plan');
  const seen = {}, jobs = [];
  for (let i = rows.length - 1; i >= 1; i--) { // ล่าสุดก่อน
    const r = rows[i], no = String(r[jc] || '').trim();
    if (!no || seen[no]) continue;
    seen[no] = 1;
    const st = sc >= 0 ? String(r[sc] || '').trim().toLowerCase() : '';
    if (st === 'closed' || st === 'close' || st === 'archive' || st === 'archived') continue;
    jobs.push([no, mc >= 0 ? String(r[mc] || '').trim() : '', pc >= 0 ? jobNum_(r[pc]) : '',
               Math.max(ac >= 0 ? jobNum_(r[ac]) : 0, asc >= 0 ? jobNum_(r[asc]) : 0), dc >= 0 ? String(r[dc] || '').trim() : '']);
    if (jobs.length >= 800) break;
  }
  const want = {}; jobs.forEach(function (j) { want[j[0]] = 1; });
  const yod = jobs.length ? jobYodTotals_(url, want) : {};
  jobs.forEach(function (j) { j[3] = Math.max(j[3], yod[j[0]] || 0); });
  const out = { jobs: jobs, at: fmt_(new Date()), yod: Object.keys(yod).length };
  try { cache.put(JOB_CACHE_KEY, JSON.stringify(out), 600); } catch (e) { /* ใหญ่เกินแคช → ข้าม */ }
  return out;
}

// ======================= นับงานขาย (SaleScans) =======================
// สแกนของขึ้นรถแต่ละคัน · เก็บแยกชีต ไม่ยุ่งกับยอดในช่อง (Scans) และการนับสต๊อก (CountScans)
const SALE_SHEET = 'SaleScans';
const SALE_HEADERS = ['scan_id', 'work_date', 'truck', 'scanned_at', 'saved_at', 'qr_raw', 'part_code', 'lot_no', 'qty', 'unit',
  'pkg_ref', 'scanned_by', 'device', 'status', 'deleted_by', 'deleted_at', 'delete_reason',
  'qty_original', 'edited_by', 'edited_at', 'edit_note', 'note'];
const SALE_TEXT_COLS = ['scan_id', 'work_date', 'truck', 'qr_raw', 'part_code', 'lot_no', 'pkg_ref', 'scanned_by', 'device'];
const SALE_TRUCK_PROP = 'SALE_TRUCKS';
function saleSheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(SALE_SHEET);
  if (!sh) sh = ss.insertSheet(SALE_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, SALE_HEADERS.length).setValues([SALE_HEADERS]);
    sh.setFrozenRows(1);
    SALE_TEXT_COLS.forEach(function (h) { sh.getRange(1, SALE_HEADERS.indexOf(h) + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  }
  return sh;
}
function readSale_(sh) {
  const n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, SALE_HEADERS.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    SALE_HEADERS.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}
function toSaleClient_(o) {
  const num = function (v) { return v === '' || v == null ? '' : Number(v); };
  return {
    scan_id: String(o.scan_id || ''), work_date: o.work_date instanceof Date ? Utilities.formatDate(o.work_date, TZ, 'yyyy-MM-dd') : String(o.work_date || ''),
    truck: String(o.truck || ''), scanned_at: fmt_(o.scanned_at), saved_at: fmt_(o.saved_at), qr_raw: String(o.qr_raw || ''),
    part_code: String(o.part_code || ''), lot_no: String(o.lot_no || ''), qty: num(o.qty), unit: String(o.unit || ''), pkg_ref: String(o.pkg_ref || ''),
    scanned_by: String(o.scanned_by || ''), device: String(o.device || ''), status: String(o.status || 'active'),
    deleted_by: String(o.deleted_by || ''), deleted_at: fmt_(o.deleted_at), delete_reason: String(o.delete_reason || ''),
    qty_original: num(o.qty_original), edited_by: String(o.edited_by || ''), edited_at: fmt_(o.edited_at), edit_note: String(o.edit_note || ''),
    note: String(o.note || '')
  };
}
// วันทำงานตัดที่ 08:00 (เหมือนหน้าเว็บ)
function saleWorkDate_(d) { return Utilities.formatDate(new Date(d.getTime() - 8 * 3600000), TZ, 'yyyy-MM-dd'); }
function saleIsManual_(qr) { return /^MANUAL\|/.test(String(qr || '')); }
function saleFind_(scanId) {
  const sh = book_().getSheetByName(SALE_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  return readSale_(sh).filter(function (r) { return String(r.scan_id) === scanId; })[0] || null;
}

/** รายชื่อรถ (แอดมินตั้ง) */
function getSaleTrucks() {
  let o = null;
  try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty(SALE_TRUCK_PROP) || 'null'); } catch (e) { o = null; }
  return { trucks: (o && o.trucks) || [], by: (o && o.by) || '', at: (o && o.at) || '' };
}
/** แอดมินตั้งรายชื่อรถ · list = [{name, note}] หรือ ['ชื่อ', ...] */
function setSaleTrucks(list, by, pin) {
  if (String(pin || '') !== COUNT_ADMIN_PIN) throw new Error('รหัสแอดมินไม่ถูกต้อง');
  const seen = {}, trucks = [];
  (Array.isArray(list) ? list : []).slice(0, 200).forEach(function (t) {
    const name = clean_(t && typeof t === 'object' ? t.name : t, 40), note = clean_(t && typeof t === 'object' ? t.note : '', 60);
    if (!name || seen[name.toUpperCase()]) return;
    if (/^[=+\-@]/.test(name)) throw new Error('ชื่อรถห้ามขึ้นต้นด้วย = + - @');
    seen[name.toUpperCase()] = 1; trucks.push({ name: name, note: note });
  });
  PropertiesService.getScriptProperties().setProperty(SALE_TRUCK_PROP, JSON.stringify({ trucks: trucks, by: clean_(by, 60), at: fmt_(new Date()) }));
  return getSaleTrucks();
}

/** บันทึกการสแกนขึ้นรถ · scan_id จากเครื่อง → ส่งซ้ำได้ (idempotent) · QR เดียวกันเคยสแกนขายแล้ว (ทุกวัน) → duplicate บอกรถ/วันที่ (ยกเว้น allow_dup) */
function saveSaleScans(items) {
  if (!Array.isArray(items) || !items.length) return [];
  if (items.length > MAX_BATCH) throw new Error('ส่งได้ครั้งละไม่เกิน ' + MAX_BATCH + ' รายการ');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = saleSheet_(), rows = readSale_(sh), byId = {}, activeByQr = {};
    rows.forEach(function (r) {
      byId[String(r.scan_id)] = 1;
      if (String(r.status) !== 'deleted') activeByQr[String(r.qr_raw)] = r;
    });
    const now = new Date(), results = [], toAppend = [];
    items.forEach(function (it) {
      const id = clean_(it.scan_id, 64), truck = clean_(it.truck, 40), chk = checkQr_(clean_(it.qr_raw, 500)), qr = chk.text;
      if (!id || !qr || !truck) { results.push({ scan_id: id, result: 'invalid', error: 'ข้อมูลไม่ครบ (QR / รถ)' }); return; }
      if (chk.error) { results.push({ scan_id: id, result: 'invalid', error: chk.error }); return; }
      if (chk.fixed && chk.parsed) Object.assign(it, chk.parsed);
      if (byId[id]) { results.push({ scan_id: id, result: 'exists' }); return; }
      const sa = it.scanned_at ? new Date(it.scanned_at) : now, at = isNaN(sa.getTime()) ? now : sa, wd = saleWorkDate_(at);
      const dup = saleIsManual_(qr) ? null : activeByQr[qr];
      if (dup && !it.allow_dup) { results.push({ scan_id: id, result: 'duplicate', existing: toSaleClient_(dup) }); return; }
      const qty = it.qty === '' || it.qty == null || isNaN(Number(it.qty)) ? '' : Number(it.qty);
      const rec = { scan_id: id, work_date: wd, truck: truck, scanned_at: at, saved_at: now, qr_raw: qr,
        part_code: clean_(it.part_code, 80), lot_no: clean_(it.lot_no, 80), qty: qty, unit: clean_(it.unit, 10), pkg_ref: clean_(it.pkg_ref, 80),
        scanned_by: clean_(it.scanned_by, 60), device: clean_(it.device, 60), status: 'active', deleted_by: '', deleted_at: '', delete_reason: '',
        qty_original: '', edited_by: '', edited_at: '', edit_note: '', note: clean_(it.note, 200) };
      toAppend.push(SALE_HEADERS.map(function (h) { return rec[h]; }));
      byId[id] = 1; activeByQr[qr] = rec;
      results.push({ scan_id: id, result: 'saved', record: toSaleClient_(rec) });
    });
    if (toAppend.length) sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, SALE_HEADERS.length).setValues(toAppend);
    return results;
  } finally { lock.releaseLock(); }
}

/** ดึงรายการขึ้นรถ · filter: { dateFrom, dateTo (วันทำงาน), truck, includeDeleted, limit, export } · ล่าสุดก่อน */
function listSaleScans(filter) {
  filter = filter || {};
  const limit = Math.min(Number(filter.limit) || 500, filter.export ? 20000 : 3000);
  let from = clean_(filter.dateFrom || filter.date, 10), to = clean_(filter.dateTo || filter.date, 10);
  if (from && to && from > to) { const t = from; from = to; to = t; }
  const truck = clean_(filter.truck, 40).toUpperCase();
  const sh = book_().getSheetByName(SALE_SHEET);
  if (!sh || sh.getLastRow() < 2) return { rows: [], total: 0 };
  const rows = readSale_(sh).map(toSaleClient_), photos = photosByScan_(), out = [];
  let total = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (!filter.includeDeleted && r.status === 'deleted') continue;
    if (from && r.work_date < from) continue;
    if (to && r.work_date > to) continue;
    if (truck && r.truck.toUpperCase() !== truck) continue;
    total++;
    if (out.length < limit) { r.photos = photos[r.scan_id] || []; out.push(r); }
  }
  return { rows: out, total: total };
}

/** QR นี้เคยสแกนขายแล้วหรือยัง → รายการล่าสุด (รถ · วันที่ · คนสแกน) หรือ null */
function findSaleByQr(qr) {
  const t = checkQr_(clean_(qr, 500)).text;
  if (!t || saleIsManual_(t)) return null;
  const sh = book_().getSheetByName(SALE_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  const rows = readSale_(sh);
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i].qr_raw) === t && String(rows[i].status) !== 'deleted') return toSaleClient_(rows[i]);
  return null;
}
function saleRow_(sh, id) {
  const row = readSale_(sh).filter(function (r) { return String(r.scan_id) === id; })[0];
  if (!row) throw new Error('ไม่พบรายการนี้ในระบบ');
  return row;
}
/** ลบรายการขึ้นรถ (บันทึกผิด) */
function deleteSaleScan(scanId, by, reason) {
  const id = clean_(scanId, 64); by = clean_(by, 60);
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้ลบ');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = saleSheet_(), row = saleRow_(sh, id);
    if (String(row.status) === 'deleted') return toSaleClient_(row);
    const now = new Date();
    sh.getRange(row._row, SALE_HEADERS.indexOf('status') + 1, 1, 4).setValues([['deleted', by, now, clean_(reason, 200)]]);
    row.status = 'deleted'; row.deleted_by = by; row.deleted_at = now; row.delete_reason = clean_(reason, 200);
    return toSaleClient_(row);
  } finally { lock.releaseLock(); }
}
/** แก้จำนวน (เก็บยอดเดิมครั้งแรกไว้) */
function updateSaleQty(scanId, qty, by, note) {
  const id = clean_(scanId, 64); by = clean_(by, 60);
  const q = Number(qty);
  if (!id) throw new Error('ไม่พบรหัสรายการ');
  if (!by) throw new Error('กรุณาระบุชื่อผู้แก้ไข');
  if (qty === '' || qty == null || isNaN(q) || q < 0) throw new Error('จำนวนไม่ถูกต้อง');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = saleSheet_(), row = saleRow_(sh, id);
    if (String(row.status) === 'deleted') throw new Error('รายการนี้ลบแล้ว แก้ไม่ได้');
    const now = new Date(), orig = row.qty_original === '' || row.qty_original == null ? row.qty : row.qty_original;
    const c = function (h) { return SALE_HEADERS.indexOf(h) + 1; };
    sh.getRange(row._row, c('qty')).setValue(q);
    sh.getRange(row._row, c('qty_original'), 1, 4).setValues([[orig, by, now, clean_(note, 200)]]);
    row.qty = q; row.qty_original = orig; row.edited_by = by; row.edited_at = now; row.edit_note = clean_(note, 200);
    return toSaleClient_(row);
  } finally { lock.releaseLock(); }
}

// ======================= Cycle count (นับหมุนเวียนรายวัน + KPI ผู้รับผิดชอบคลัง) =======================
// ทุกวันทำงานหลัง 08:00 ตัวตั้งเวลา Kingdee แจกงานเอง: 1 งาน = 1 รหัสใน 1 ช่องของคลัง (รวมทุก Lot) · จำนวน/วัน = รายการทั้งคลัง ÷ จำนวนวันทำงานที่ต้องนับให้ครบ
// ลำดับ: ยังไม่เคยนับ → นับไว้นานที่สุดก่อน · เจ้าของงาน = ผู้ใช้ที่ตั้ง "คลังที่รับผิดชอบ" ไว้ · ผู้นับไม่เห็นยอด Kingdee จนกว่าจะนับเสร็จ
// นับไม่ตรง → นับซ้ำ 1 ครั้ง → ยังไม่ตรง = ต้องระบุสาเหตุ · ผู้นับยืนยันด้วย PIN (token) เสมอ เพราะผลเป็น KPI รายคน
const CYC_SHEET = 'CycleTasks';
const CYC_HEADERS = ['date', 'id', 'due', 'warehouse', 'location', 'part_code', 'part_name', 'unit', 'lots', 'assignee', 'status',
                     'qty1', 'at1', 'by1', 'sys1', 'qty2', 'at2', 'by2', 'sys2', 'match', 'snap_at', 'cause', 'cause_note', 'cause_by', 'cause_at', 'void_by', 'void_reason', 'device'];
// status: open = รอนับ · recount = ไม่ตรง รอนับซ้ำ · ok = ตรง · diff = ไม่ตรง รอระบุสาเหตุ · closed = ไม่ตรง ระบุสาเหตุแล้ว · void = ยกเว้น (ไม่คิด KPI)
const CYC_PROP = 'CYCLE_CFG', CYC_EXPIRE = 14, CYC_LOOK = 200; // งานค้างเกิน 14 วัน = หมดอายุ (ยังนับว่าไม่ได้ทำ) · ดูประวัติย้อนหลัง 200 วัน
let reqAuth_ = ''; // token ของคำขอนี้ (doPost ใส่ให้)

function cycCfg_() {
  let c = {}; try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty(CYC_PROP) || '{}') || {}; } catch (e) { c = {}; }
  return { whs: c.whs || {}, tol: c.tol == null ? 0 : c.tol, tolKg: c.tolKg == null ? 1 : c.tolKg, w: c.w || [50, 30, 20], fix: c.fix || 3, wd: c.wd || [1, 2, 3, 4, 5, 6], hol: c.hol || [], by: c.by || '', at: c.at || '' };
}
function cycAdd_(day, n) { return Utilities.formatDate(new Date(Date.parse(day + 'T12:00:00+07:00') + n * 86400000), TZ, 'yyyy-MM-dd'); }
function cycIsWork_(cfg, day) { return cfg.wd.indexOf(new Date(day + 'T12:00:00+07:00').getUTCDay()) >= 0 && cfg.hol.indexOf(day) < 0; }
function cycNext_(cfg, day) { for (let i = 1; i < 60; i++) { const d = cycAdd_(day, i); if (cycIsWork_(cfg, d)) return d; } return cycAdd_(day, 1); }
/** วันทำงานของเวลาที่บันทึก (วันเริ่ม 08:00) */
function cycDayOf_(at) { const t = Date.parse(String(at).replace(' ', 'T') + '+07:00'); return isNaN(t) ? '' : saleWorkDate_(new Date(t)); }
function cycSheet_() { return cntSheet_(CYC_SHEET, CYC_HEADERS, CYC_HEADERS); }
/** แถวตั้งแต่วันที่ from (ชีตเรียงตามวันแจกงาน → อ่านเฉพาะช่วงท้าย) */
function cycRows_(from) {
  const sh = cycSheet_(), n = sh.getLastRow() - 1; if (n < 1) return [];
  const iso = function (v) { return v instanceof Date ? fmt_(v).slice(0, 10) : String(v); };
  const days = sh.getRange(2, 1, n, 1).getValues(); let i = 0;
  while (i < n && iso(days[i][0]) < from) i++;
  if (i >= n) return [];
  return sh.getRange(i + 2, 1, n - i, CYC_HEADERS.length).getValues().map(function (r, k) {
    const o = { _row: i + 2 + k };
    CYC_HEADERS.forEach(function (h, j) { const v = r[j]; o[h] = v instanceof Date ? (h === 'date' || h === 'due' ? fmt_(v).slice(0, 10) : fmt_(v)) : String(v == null ? '' : v); });
    return o;
  }).filter(function (o) { return o.id; });
}
function cycWrite_(o) { cycSheet_().getRange(o._row, 1, 1, CYC_HEADERS.length).setNumberFormat('@').setValues([CYC_HEADERS.map(function (h) { return String(o[h] == null ? '' : o[h]); })]); }

// ---- ยอด Kingdee ----
function cycParse_(text) { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
function cycFetch_() {
  const res = UrlFetchApp.fetch(KD_SOURCE_URL + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('ดึงยอด Kingdee ไม่ได้ (HTTP ' + res.getResponseCode() + ') ลองใหม่อีกครั้ง');
  return cycParse_(res.getContentText());
}
function cycKey_(wh, loc, part) { return wh + '|' + loc + '|' + part; }
/** รวมยอดเฉพาะของที่มีช่อง เป็น คลัง|ช่อง|รหัส → { wh, loc, part, q, unit, name, lots } */
function cycItems_(d) {
  const m = {};
  (d.inventory || []).forEach(function (r) {
    const q = Number(r.onHandQty != null ? r.onHandQty : r.onHand) || 0, part = String(r.partCode || r.materialCode || '').trim(), wh = String(r.warehouse || '').trim(); if (!q || !part || !wh) return;
    let loc = String(r.storage || '').trim(); const up = loc.toUpperCase().replace(/^([A-Z])0*(\d)$/, function (x, a, b) { return a + '0' + b; });
    if (!KD_BIN_RE.test(up)) return; loc = up; // นับเฉพาะของที่อยู่ในช่อง (ไม่รวม Public area / ไม่ระบุช่อง / ที่อยู่ผู้รับจ้าง)
    const k = cycKey_(wh, loc, part), e = m[k] || (m[k] = { wh: wh, loc: loc, part: part, q: 0, unit: String(r.unit || ''), name: String(r.partName || r.materialName || ''), lots: {} });
    e.q += q; const lot = String(r.lotNumber || '').trim(); if (lot) e.lots[lot] = 1;
  });
  return m;
}
/** เก็บยอดย่อไว้ในแคช (ใช้เทียบตอนส่งผลนับ) */
function cycKeep_(d, items) {
  const m = {}, n = {};
  Object.keys(items).forEach(function (k) { const e = items[k]; m[k] = Math.round(e.q * 1e6) / 1e6; n[e.wh] = (n[e.wh] || 0) + 1; });
  const s = { at: d.snapshotAt ? fmt_(new Date(d.snapshotAt)) : fmt_(new Date()), got: Date.now(), m: m, n: n };
  cachePutBig_('cyc:sys2', s, 21600);
  return s;
}
function cycSys_() {
  const s = cacheGetBig_('cyc:sys2');
  if (s && Date.now() - s.got < 25 * 60000) return s; // ตัวตั้งเวลาต่ออายุให้ทุก 10 นาที · เก่ากว่านี้ = ดึงใหม่
  const d = cycFetch_(), items = cycItems_(d);
  if (Object.keys(items).length < 100) throw new Error('ข้อมูล Kingdee ไม่สมบูรณ์ ลองใหม่อีกครั้ง');
  return cycKeep_(d, items);
}

// ---- แจกงาน ----
/** เจ้าของของแต่ละคลัง (จากทะเบียนผู้ใช้ เฉพาะที่เปิดใช้งาน) */
function cycOwners_(users) {
  const o = {}; (users || userRows_()).forEach(function (u) { if (u.active === '0') return; userWhs_(u.whs).forEach(function (w) { const k = w.toLowerCase(); (o[k] || (o[k] = [])).push(u.name); }); });
  return o;
}
/** วันล่าสุดที่แต่ละคนได้งานของแต่ละคลัง → { 'คลัง|ชื่อ': วันที่ } (ยกเว้นเพราะลา = ถือว่าผ่านคิวแล้ว) */
function cycServed_(rows) {
  const m = {}; rows.forEach(function (r) { if (r.void_reason === CYC_OFF) return; const k = r.warehouse + '|' + userKey_(r.assignee); if (r.date > (m[k] || '')) m[k] = r.date; }); return m;
}
/** 1 คลัง = วันละ 1 คน: คนที่ไม่ได้นับคลังนี้นานที่สุดได้คิวก่อน (เท่ากัน → ตามลำดับรายชื่อ) */
function cycTurn_(served, w, who) {
  return who.reduce(function (a, b) { return (served[w + '|' + userKey_(b)] || '') < (served[w + '|' + userKey_(a)] || '') ? b : a; });
}
/** สร้างงานของวันนี้ให้คลังที่เปิดไว้และยังไม่ได้แจก (ต้องถือล็อกเอกสาร) */
function cycGenerate_(items, cfg, now) {
  const today = saleWorkDate_(now); if (!cycIsWork_(cfg, today)) return 0;
  const on = Object.keys(cfg.whs).filter(function (w) { return cfg.whs[w].on; }); if (!on.length) return 0;
  // แจกหลังเที่ยง (เพิ่งเปิดคลัง / ระบบหยุดช่วงเช้า) → ครบกำหนดวันทำงานถัดไป
  const due = Number(Utilities.formatDate(new Date(now.getTime() - 8 * 3600000), TZ, 'HH')) >= 4 ? cycNext_(cfg, today) : today;
  const last = {}, busy = {}, done = {}, exp = cycAdd_(today, -CYC_EXPIRE);
  const rows = cycRows_(cycAdd_(today, -CYC_LOOK)), served = cycServed_(rows);
  rows.forEach(function (r) {
    const k = cycKey_(r.warehouse, r.location, r.part_code);
    if (r.date === today && r.void_reason !== CYC_OFF) done[r.warehouse] = 1; // ยกเว้นเพราะลา = แจกไปแล้ว
    if (r.status === 'open' || r.status === 'recount') { if (r.date >= exp) busy[k] = 1; }
    else if (r.status !== 'void') { const t = r.at2 || r.at1; if (t > (last[k] || '')) last[k] = t; }
  });
  const by = {}, own = cycOwners_(), out = [], seq = now.getTime().toString(36);
  Object.keys(items).forEach(function (k) { const e = items[k]; (by[e.wh] || (by[e.wh] = [])).push([k, e]); });
  on.forEach(function (w) {
    const who = own[w.toLowerCase()] || [], all = by[w] || []; if (done[w] || !who.length || !all.length) return;
    const quota = Math.ceil(all.length / Math.max(1, cfg.whs[w].days || 26));
    const loc = function (a, b) { return a[1].loc < b[1].loc ? -1 : a[1].loc > b[1].loc ? 1 : a[1].part < b[1].part ? -1 : 1; };
    const pick = all.filter(function (x) { return !busy[x[0]]; }).sort(function (a, b) { const p = (last[a[0]] || '').slice(0, 10), q = (last[b[0]] || '').slice(0, 10); return p < q ? -1 : p > q ? 1 : loc(a, b); }).slice(0, quota).sort(loc);
    const a = cycTurn_(served, w, who);
    pick.forEach(function (x) {
      const e = x[1], lots = Object.keys(e.lots).sort();
      const o = { date: today, id: 'CY' + seq + '-' + (out.length + 1), due: due, warehouse: w, location: e.loc, part_code: e.part, part_name: e.name, unit: e.unit, lots: lots.slice(0, 15).join(', ') + (lots.length > 15 ? ' … +' + (lots.length - 15) : ''), assignee: a, status: 'open' };
      out.push(CYC_HEADERS.map(function (h) { return String(o[h] == null ? '' : o[h]); }));
    });
  });
  if (out.length) { const sh = cycSheet_(); sh.getRange(sh.getLastRow() + 1, 1, out.length, CYC_HEADERS.length).setNumberFormat('@').setValues(out); }
  return out.length;
}
/** ตัวตั้งเวลา Kingdee เรียกทุก 10 นาที (ถือล็อกเอกสารอยู่แล้ว) */
function cycDaily_(d) {
  const cfg = cycCfg_(); if (!Object.keys(cfg.whs).some(function (w) { return cfg.whs[w].on; })) return 0;
  const items = cycItems_(d); if (Object.keys(items).length < 100) return 0;
  cycKeep_(d, items);
  const props = PropertiesService.getScriptProperties(), now = new Date(), today = saleWorkDate_(now);
  if (props.getProperty('CYC_DAY') === today) return 0;
  const n = cycGenerate_(items, cfg, now);
  props.setProperty('CYC_DAY', today);
  return n;
}

// ---- ผู้ใช้ ----
function cycWho_() {
  const p = String(reqAuth_ || '').split('|');
  if (p.length !== 3 || userHash_(userSecret_() + '|tok|' + p[0] + '|' + p[1]).slice(0, 32) !== p[2] || Number(p[1]) < Date.now()) return null;
  const role = userActiveMap_()[p[0]]; return role ? { key: p[0], role: role } : null;
}
function cycNeed_() { const w = cycWho_(); if (!w) throw new Error('Cycle count ต้องเข้าสู่ระบบด้วย PIN ก่อน (ผลนับเป็น KPI รายคน)'); return w; }
const CYC_OFF = 'ปิด Cycle count ของคลังนี้';
function cycUnlock_(l) { try { SpreadsheetApp.flush(); } finally { l.releaseLock(); } } // เขียนให้เสร็จก่อนปล่อยคิว
function cycLock_() { const l = LockService.getDocumentLock() || LockService.getScriptLock(); l.waitLock(25000); return l; }
/** ส่งให้เครื่อง: งานที่ยังไม่จบไม่ส่งยอด Kingdee ไปด้วย */
function cycPub_(r) {
  const o = { id: r.id, date: r.date, due: r.due, wh: r.warehouse, loc: r.location, part: r.part_code, name: r.part_name, unit: r.unit, lots: r.lots, who: r.assignee, st: r.status };
  if (r.status === 'recount') { o.q1 = Number(r.qty1); o.at = r.at1; }
  if (r.status === 'ok' || r.status === 'diff' || r.status === 'closed') { const two = r.qty2 !== ''; o.q1 = Number(r.qty1); o.q = Number(two ? r.qty2 : r.qty1); o.sys = Number(two ? r.sys2 : r.sys1); o.at = two ? r.at2 : r.at1; o.by = two ? r.by2 : r.by1; o.snap = r.snap_at; o.cause = r.cause; o.note = r.cause_note; }
  return o;
}
/** งานของคนที่ล็อกอิน (ยังไม่ล็อกอิน → ใช้ชื่อที่ส่งมา ดูได้อย่างเดียว) */
function getCycleTasks(name) {
  const w = cycWho_(), me = w ? w.key : userKey_(name), today = saleWorkDate_(new Date()), exp = cycAdd_(today, -CYC_EXPIRE), cfg = cycCfg_();
  const list = !me ? [] : cycRows_(cycAdd_(today, -45)).filter(function (r) {
    if (userKey_(r.assignee) !== me || r.status === 'void') return false;
    if (r.status === 'diff') return true;
    if (r.status === 'open' || r.status === 'recount') return r.date >= exp;
    return cycDayOf_(r.at2 || r.at1) === today;
  }).map(cycPub_);
  // วันนี้ไม่ใช่คิวของตัวเอง → บอกว่าใครนับคลังที่ดูแลร่วมกัน
  const duty = [];
  if (me && !list.length) {
    const own = cycOwners_(), on = Object.keys(cfg.whs).filter(function (x) { return cfg.whs[x].on && (own[x.toLowerCase()] || []).some(function (n) { return userKey_(n) === me; }); });
    if (on.length) cycRows_(today).forEach(function (r) { if (r.date === today && r.status !== 'void' && on.indexOf(r.warehouse) >= 0 && !duty.some(function (x) { return x.wh === r.warehouse && x.who === r.assignee; })) duty.push({ wh: r.warehouse, who: r.assignee }); });
  }
  return { today: today, duty: duty, work: cycIsWork_(cfg, today), login: !!w, role: w ? w.role : '', on: Object.keys(cfg.whs).filter(function (x) { return cfg.whs[x].on; }).length, fix: cfg.fix, tasks: list, found: me ? cycFoundRows_().filter(function (r) { return r.status === 'open' && userKey_(r.by) === me; }).map(cycFoundPub_) : [] };
}
function cycMatch_(cfg, q, sys, unit) {
  const p = /^(kg|kgs|g|gram|m|meter|l|ton|กก)/i.test(String(unit).trim()) ? cfg.tolKg : cfg.tol;
  return Math.abs(q - sys) <= Math.max(Math.abs(sys) * p / 100, 0.0005);
}
/** ส่งผลนับ · items = [{ id, n: ครั้งที่ 1|2, qty }] · ส่งซ้ำ (เน็ตหลุด) ไม่นับเป็นครั้งใหม่ */
function saveCycleCounts(items, device) {
  const me = cycNeed_(), cfg = cycCfg_(), sys = cycSys_();
  items = (Array.isArray(items) ? items : []).slice(0, MAX_BATCH);
  const lock = cycLock_();
  try {
    const now = new Date(), at = fmt_(now), today = saleWorkDate_(now), by = {}; cycRows_(cycAdd_(today, -45)).forEach(function (r) { by[r.id] = r; });
    return { today: today, tasks: items.map(function (x) {
      const r = by[String(x.id)], q = Number(x.qty), n = Number(x.n) || 1;
      if (!r) return { id: x.id, err: 'ไม่พบงานนี้แล้ว' };
      if (r.status === 'void') return { id: x.id, err: 'งานนี้ถูกยกเว้นแล้ว' };
      if (userKey_(r.assignee) !== me.key) return { id: x.id, err: 'งานนี้มอบหมายให้ ' + r.assignee };
      if (x.qty === '' || x.qty == null || !isFinite(q) || q < 0 || q > 1e9) return { id: x.id, err: 'จำนวนไม่ถูกต้อง' };
      if (r.status !== (n === 2 ? 'recount' : 'open')) return cycPub_(r); // บันทึกไปแล้ว
      const s = sys.m[cycKey_(r.warehouse, r.location, r.part_code)] || 0, ok = cycMatch_(cfg, q, s, r.unit), k = n === 2 ? '2' : '1';
      r['qty' + k] = q; r['at' + k] = at; r['by' + k] = r.assignee; r['sys' + k] = s; r.snap_at = sys.at; r.device = clean_(device, 60);
      r.match = ok ? '1' : '0'; r.status = ok ? 'ok' : n === 2 ? 'diff' : 'recount';
      cycWrite_(r); return cycPub_(r);
    }) };
  } finally { cycUnlock_(lock); }
}
function saveCycleCause(id, cause, note) {
  const me = cycNeed_(); cause = clean_(cause, 80); note = clean_(note, 300);
  if (!cause) throw new Error('เลือกสาเหตุก่อน');
  if (cause === 'อื่น ๆ' && !note) throw new Error('สาเหตุ "อื่น ๆ" ต้องเขียนรายละเอียด');
  const lock = cycLock_();
  try {
    const r = cycRows_(cycAdd_(saleWorkDate_(new Date()), -CYC_LOOK)).filter(function (x) { return x.id === String(id); })[0];
    if (!r || (r.status !== 'diff' && r.status !== 'closed')) throw new Error('งานนี้ไม่ได้รอระบุสาเหตุ');
    if (userKey_(r.assignee) !== me.key && me.role === 'staff') throw new Error('งานนี้มอบหมายให้ ' + r.assignee);
    if (!r.cause_at) { r.cause_at = fmt_(new Date()); r.cause_by = me.key; } // แก้สาเหตุภายหลัง → เวลาปิดเดิม
    r.cause = cause; r.cause_note = note; r.status = 'closed';
    cycWrite_(r); return cycPub_(r);
  } finally { cycUnlock_(lock); }
}

// ---- พบพาร์ทอื่นในช่อง (ของที่ Kingdee ไม่มีในช่องนั้น) · ไม่มีผลกับคะแนน KPI ----
const CYF_SHEET = 'CycleFound', CYF_HEADERS = ['at', 'id', 'warehouse', 'location', 'part_code', 'part_name', 'lot', 'qty', 'unit', 'kingdee', 'note', 'by', 'status', 'done_by', 'done_at', 'done_how', 'done_note', 'device'];
function cycFoundRows_() {
  const sh = book_().getSheetByName(CYF_SHEET), n = sh ? sh.getLastRow() - 1 : 0; if (n < 1) return [];
  return sh.getRange(2, 1, n, CYF_HEADERS.length).getValues().map(function (r, i) { const o = { _row: i + 2 }; CYF_HEADERS.forEach(function (h, j) { const v = r[j]; o[h] = v instanceof Date ? fmt_(v) : String(v == null ? '' : v); }); return o; }).filter(function (o) { return o.id; });
}
function cycFoundPub_(r) { return { id: r.id, at: r.at, wh: r.warehouse, loc: r.location, part: r.part_code, name: r.part_name, lot: r.lot, q: Number(r.qty), unit: r.unit, kd: r.kingdee, note: r.note, by: r.by, st: r.status, dby: r.done_by, dat: r.done_at, how: r.done_how, dnote: r.done_note }; }
/** x = { id, wh, loc, part, name, lot, qty, unit, kd: ที่อยู่ใน Kingdee ตามที่เครื่องเห็น, note } · ส่งซ้ำ id เดิม = ไม่เพิ่มแถว */
function saveCycleFound(x, device) {
  const me = cycNeed_(); x = x || {};
  const id = clean_(x.id, 40), loc = clean_(x.loc, 20).toUpperCase(), part = clean_(x.part, 60).toUpperCase(), q = Number(x.qty);
  if (!id || !KD_BIN_RE.test(loc)) throw new Error('ช่องไม่ถูกต้อง');
  if (!part) throw new Error('ใส่รหัสพาร์ทก่อน');
  if (x.qty === '' || x.qty == null || !isFinite(q) || q <= 0 || q > 1e9) throw new Error('จำนวนไม่ถูกต้อง');
  const m = cycSys_().m, end = ('|' + loc + '|' + part);
  if (Object.keys(m).some(function (k) { return k.slice(-end.length).toUpperCase() === end; })) throw new Error('Kingdee มีรหัสนี้ในช่อง ' + loc + ' อยู่แล้ว ไม่ต้องแจ้ง');
  const lock = cycLock_();
  try {
    const old = cycFoundRows_().filter(function (r) { return r.id === id; })[0]; if (old) return cycFoundPub_(old);
    const o = { at: fmt_(new Date()), id: id, warehouse: clean_(x.wh, 120), location: loc, part_code: part, part_name: clean_(x.name, 200), lot: clean_(x.lot, 60), qty: q, unit: clean_(x.unit, 20), kingdee: clean_(x.kd, 300), note: clean_(x.note, 300), by: me.key, status: 'open', device: clean_(device, 60) };
    const sh = cntSheet_(CYF_SHEET, CYF_HEADERS, CYF_HEADERS);
    sh.getRange(sh.getLastRow() + 1, 1, 1, CYF_HEADERS.length).setNumberFormat('@').setValues([CYF_HEADERS.map(function (h) { return String(o[h] == null ? '' : o[h]); })]);
    return cycFoundPub_(o);
  } finally { cycUnlock_(lock); }
}
/** ปิดเรื่อง: คนที่แจ้ง หรือหัวหน้า / แอดมิน */
function saveCycleFoundDone(id, how, note, pin, by) {
  const adm = String(pin || '') === COUNT_ADMIN_PIN, me = adm ? (cycWho_() || { key: clean_(by, 60) || 'admin', role: 'admin' }) : cycNeed_(); how = clean_(how, 80); note = clean_(note, 300);
  if (!how) throw new Error('เลือกวิธีจัดการก่อน');
  if (how === 'อื่น ๆ' && !note) throw new Error('"อื่น ๆ" ต้องเขียนรายละเอียด');
  const lock = cycLock_();
  try {
    const r = cycFoundRows_().filter(function (x) { return x.id === String(id); })[0]; if (!r) throw new Error('ไม่พบรายการนี้แล้ว');
    if (!adm && me.role === 'staff' && userKey_(r.by) !== me.key) throw new Error('รายการนี้แจ้งโดย ' + r.by);
    if (r.status !== 'open') return cycFoundPub_(r);
    r.status = 'done'; r.done_by = me.key; r.done_at = fmt_(new Date()); r.done_how = how; r.done_note = note;
    book_().getSheetByName(CYF_SHEET).getRange(r._row, 1, 1, CYF_HEADERS.length).setNumberFormat('@').setValues([CYF_HEADERS.map(function (h) { return r[h]; })]);
    return cycFoundPub_(r);
  } finally { cycUnlock_(lock); }
}

// ---- KPI ----
// ตรงเวลา = นับภายในวันครบกำหนด ÷ งานที่ครบกำหนด · ยอดตรง = ตรงกับ Kingdee (รวมนับซ้ำ) ÷ งานที่นับแล้ว · ปิดสาเหตุ = ระบุสาเหตุภายใน fix วัน ÷ รายการไม่ตรง
function cycKpi_(rows, cfg, today) {
  const P = {}, W = {};
  const G = function (m, k) { return m[k] || (m[k] = { name: k, n: 0, due: 0, done: 0, ontime: 0, ok: 0, first: 0, diff: 0, fixDue: 0, fixOk: 0, wait: 0, over: 0, tn: 0, td: 0 }); };
  rows.forEach(function (r) {
    if (r.status === 'void') return;
    const fin = r.status === 'ok' || r.status === 'diff' || r.status === 'closed', end = r.at2 || r.at1;
    [G(P, r.assignee), G(W, r.warehouse)].forEach(function (g) {
      g.n++;
      if (r.due === today || (r.due > today && r.date === today)) { g.tn++; if (fin) g.td++; }
      if (fin || r.due < today) g.due++;
      if (!fin) { if (r.due < today) g.over++; return; }
      g.done++; if (cycDayOf_(end) <= r.due) g.ontime++;
      if (r.match === '1') { g.ok++; if (r.qty2 === '') g.first++; return; }
      g.diff++; if (r.status === 'diff') g.wait++;
      const lim = cycAdd_(cycDayOf_(end), cfg.fix);
      if (r.cause_at) { g.fixDue++; if (cycDayOf_(r.cause_at) <= lim) g.fixOk++; } else if (today > lim) g.fixDue++;
    });
  });
  const fin = function (m) {
    return Object.keys(m).map(function (k) {
      const g = m[k], pc = function (a, b, z) { return b ? Math.round(a / b * 1000) / 10 : z; };
      g.pT = pc(g.ontime, g.due, null); g.pA = pc(g.ok, g.done, g.due ? 0 : null); g.pF = pc(g.fixOk, g.fixDue, g.done ? 100 : g.due ? 0 : null);
      const s = cfg.w[0] + cfg.w[1] + cfg.w[2]; g.score = g.due ? Math.round((g.pT * cfg.w[0] + g.pA * cfg.w[1] + g.pF * cfg.w[2]) / s * 10) / 10 : null;
      return g;
    }).sort(function (a, b) { return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score) || (a.name < b.name ? -1 : 1); });
  };
  return { people: fin(P), whs: fin(W) };
}
function cycMonth_(month) {
  month = /^\d{4}-\d\d$/.test(String(month || '')) ? String(month) : saleWorkDate_(new Date()).slice(0, 7);
  return { month: month, rows: cycRows_(cycAdd_(month + '-01', -20)).filter(function (r) { return r.due.slice(0, 7) === month; }) };
}
/** พนักงานเห็นของตัวเอง · หัวหน้า/แอดมินเห็นทุกคน · rows = ขอรายละเอียดทุกงาน (Excel) */
function getCycleKpi(month, pin, withRows) {
  const w = cycWho_(), all = String(pin || '') === COUNT_ADMIN_PIN || !!(w && w.role !== 'staff');
  if (!all && !w) throw new Error('เข้าสู่ระบบด้วย PIN เพื่อดู KPI ของตัวเอง');
  const cfg = cycCfg_(), x = cycMonth_(month), today = saleWorkDate_(new Date());
  const rows = all ? x.rows : x.rows.filter(function (r) { return userKey_(r.assignee) === w.key; }), k = cycKpi_(rows, cfg, today);
  const out = { month: x.month, today: today, all: all, w: cfg.w, fix: cfg.fix, tol: cfg.tol, tolKg: cfg.tolKg, people: k.people, whs: k.whs };
  out.found = cycFoundRows_().filter(function (r) { return (all || userKey_(r.by) === w.key) && (r.status === 'open' || cycDayOf_(r.at).slice(0, 7) === x.month); }).map(cycFoundPub_);
  if (withRows) out.rows = rows.map(function (r) { const o = cycPub_(r); o.sys1 = o.st === 'recount' ? '' : r.sys1; o.at1 = r.at1; o.causeAt = r.cause_at; o.vr = r.void_reason; return o; });
  return out;
}

// ---- ตั้งค่า (แอดมิน) ----
function getCycleSettings(pin) {
  userAdmin_(pin);
  const cfg = cycCfg_(), own = cycOwners_(), sys = cycSys_(), n = sys.n, names = {}, today = saleWorkDate_(new Date()), rows = cycRows_(cycAdd_(today, -CYC_LOOK)), served = cycServed_(rows), now = {};
  rows.forEach(function (r) { if (r.date !== today || r.status === 'void') return; const a = now[r.warehouse] || (now[r.warehouse] = []); if (a.indexOf(r.assignee) < 0) a.push(r.assignee); });
  Object.keys(n).concat(Object.keys(cfg.whs)).forEach(function (w) { names[w] = 1; });
  return { cfg: cfg, whs: Object.keys(names).map(function (w) { const c = cfg.whs[w] || {}, o = own[w.toLowerCase()] || []; return { wh: w, now: now[w] || [], next: o.length ? cycTurn_(served, w, o) : '', n: n[w] || 0, on: !!c.on, days: c.days || 26, owners: own[w.toLowerCase()] || [] }; }).sort(function (a, b) { return b.n - a.n; }),
    users: userRows_().filter(function (u) { return u.active !== '0'; }).map(function (u) { return { name: u.name, role: u.role || 'staff', has_pin: !!u.pin_hash }; }) };
}
/** s = { whs: { คลัง: { on, days, owners } } (เฉพาะที่แก้), tol, tolKg, w, fix, wd, hol } → บันทึก + แจกงานวันนี้ให้คลังที่เพิ่งเปิดทันที */
function adminSaveCycle(s, by, pin) {
  userAdmin_(pin); s = s || {};
  const num = function (v, lo, hi, d) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const d = cycFetch_(), items = cycItems_(d), sys = cycKeep_(d, items), lock = cycLock_();
  let added = 0, moved = 0;
  try {
    const cfg = cycCfg_(), ch = s.whs || {}, users = userRows_(), names = Object.keys(ch);
    const w = (Array.isArray(s.w) ? s.w : cfg.w).slice(0, 3).map(function (x) { return num(x, 0, 100, 0); });
    if (w.length !== 3 || w[0] + w[1] + w[2] !== 100) throw new Error('น้ำหนักคะแนน 3 ข้อต้องรวมกันได้ 100');
    names.forEach(function (k) {
      if (!(k in sys.n) && !cfg.whs[k]) throw new Error('ไม่พบคลัง ' + k);
      const own = (ch[k].owners || []).map(function (x) { return userFind_(users, x); });
      if (own.some(function (u) { return !u || u.active === '0'; })) throw new Error('มีชื่อที่ไม่อยู่ในทะเบียนผู้ใช้ของคลัง ' + k);
      if (ch[k].on && !own.length) throw new Error('คลัง ' + k + ' เปิดใช้ต้องมีผู้รับผิดชอบอย่างน้อย 1 คน');
    });
    cfg.w = w; if (s.tol != null) cfg.tol = num(s.tol, 0, 20, 0); if (s.tolKg != null) cfg.tolKg = num(s.tolKg, 0, 20, 1); if (s.fix != null) cfg.fix = Math.round(num(s.fix, 1, 30, 3));
    if (Array.isArray(s.wd) && s.wd.length) cfg.wd = s.wd.map(Number).filter(function (x) { return x >= 0 && x <= 6; });
    if (Array.isArray(s.hol)) cfg.hol = s.hol.map(String).filter(function (x) { return /^\d{4}-\d\d-\d\d$/.test(x); }).sort().slice(-80);
    cfg.by = clean_(by, 60); cfg.at = fmt_(new Date());
    names.forEach(function (k) { cfg.whs[k] = { on: !!ch[k].on, days: Math.round(num(ch[k].days, 1, 300, 26)) }; });
    // ผู้รับผิดชอบเก็บในทะเบียนผู้ใช้ (ชุดเดียวกับหน้า "คลังของฉัน")
    const ush = userSheet_(), col = USER_HEADERS.indexOf('whs') + 1;
    users.forEach(function (u) {
      let a = userWhs_(u.whs); const old = userWhsText_(a);
      names.forEach(function (k) {
        const want = ch[k].owners.some(function (x) { return userKey_(x) === userKey_(u.name); }), has = a.some(function (x) { return x.toLowerCase() === k.toLowerCase(); });
        if (want && !has) a.push(k); else if (!want && has) a = a.filter(function (x) { return x.toLowerCase() !== k.toLowerCase(); });
      });
      const t = userWhsText_(a); if (t !== old) { ush.getRange(u._row, col).setValue(t); u.whs = t; }
    });
    PropertiesService.getScriptProperties().setProperty(CYC_PROP, JSON.stringify(cfg));
    // งานที่ยังไม่ได้นับและยังไม่เลยกำหนด: ปิดคลัง → ยกเว้น · เปลี่ยนคน → ย้ายให้คนใหม่
    const now = new Date(), today = saleWorkDate_(now), own = cycOwners_(users), exp = cycAdd_(today, -CYC_EXPIRE);
    const rows = names.length ? cycRows_(cycAdd_(today, -CYC_LOOK)) : [], served = cycServed_(rows), day = {}; // day = คนเดียวที่รับงานของคลัง+วันนั้น
    const isOwn = function (r) { return (own[r.warehouse.toLowerCase()] || []).some(function (x) { return userKey_(x) === userKey_(r.assignee); }); };
    rows.forEach(function (r) { const k = r.warehouse + '|' + r.date; if (!day[k] && r.status !== 'void' && isOwn(r)) day[k] = r.assignee; });
    rows.forEach(function (r) {
      if (r.date < exp) return;
      if (!(r.warehouse in ch) || r.status !== 'open' || r.due < today) return;
      const o = own[r.warehouse.toLowerCase()] || [];
      if (!ch[r.warehouse].on) { r.status = 'void'; r.void_by = cfg.by; r.void_reason = CYC_OFF; }
      else if (o.length && !isOwn(r)) {
        const k = r.warehouse + '|' + r.date;
        if (!day[k]) { day[k] = cycTurn_(served, r.warehouse, o); served[r.warehouse + '|' + userKey_(day[k])] = today; }
        r.assignee = day[k];
      }
      else return;
      moved++; cycWrite_(r);
    });
    added = cycGenerate_(items, cfg, now);
    if (added) PropertiesService.getScriptProperties().setProperty('CYC_DAY', today);
  } finally { cycUnlock_(lock); }
  const out = getCycleSettings(pin); out.added = added; out.moved = moved; return out;
}
/** ยกเว้นงานที่ยังไม่ได้นับของคนที่ลา/ป่วย (ครบกำหนดในช่วง from–to) → ไม่คิด KPI · รายการจะถูกแจกใหม่รอบหน้า */
function adminVoidCycle(name, from, to, reason, by, pin) {
  userAdmin_(pin); reason = clean_(reason, 200); if (!reason) throw new Error('ใส่เหตุผลก่อน');
  if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to) || from > to) throw new Error('ช่วงวันที่ไม่ถูกต้อง');
  const lock = cycLock_(); let n = 0;
  try {
    cycRows_(cycAdd_(from, -20)).forEach(function (r) {
      if (userKey_(r.assignee) !== userKey_(name) || r.due < from || r.due > to || (r.status !== 'open' && r.status !== 'recount')) return;
      r.status = 'void'; r.void_by = clean_(by, 60); r.void_reason = reason; cycWrite_(r); n++;
    });
  } finally { cycUnlock_(lock); }
  return { n: n };
}
