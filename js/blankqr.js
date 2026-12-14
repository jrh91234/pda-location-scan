// ======================= QR เปล่า & งานเศษ (ผลิตไม่จบ) =======================
(function () {
  var DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbwm2HCzpnqJl2LfHjXPD0CtQV_o7oJsNNzOT_Xp0EKU7bTB-OvZdSnoemTlMWUDF3VG/exec';
  var SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1OrpkqaXSRyoD5S50OiKZu7GcnA2ZxvfNy2Fowlaj9os/edit';
  var ADMIN_PASS = '12345';
  var KEYS = {
    GAS_URL: 'qr_leftover_gas_url',
    ADMIN_OK: 'qr_leftover_admin_unlocked',
    BLANK_SEQ: 'qr_leftover_local_blank_seq'
  };

  var state = {
    subTab: 'bind',
    operators: ['ภาคภูมิ', 'อรรถพร'],
    history: [],
    summary: { total: 0, available: 0, used: 0 },
    lastResult: null,
    lastBatch: [],
    selectedIds: {},
    scanner: null
  };

  function getGasUrl() {
    var saved = (localStorage.getItem(KEYS.GAS_URL) || '').trim();
    return saved || DEFAULT_GAS_URL;
  }

  function getAppBaseUrl() {
    return window.location.origin + window.location.pathname;
  }

  function extractBlankId(raw) {
    var val = String(raw || '').trim();
    if (!val) return '';
    try {
      if (val.indexOf('http://') === 0 || val.indexOf('https://') === 0) {
        var u = new URL(val);
        var id = u.searchParams.get('id');
        if (id) return id.trim();
      }
    } catch (e) {}
    return val;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) { resolve(); return; }
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('โหลดสคริปต์ไม่สำเร็จ: ' + src)); };
      document.head.appendChild(s);
    });
  }

  function ensureQrLib() {
    if (window.QRCode) return Promise.resolve();
    return loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js');
  }

  function ensureScannerLib() {
    if (window.Html5Qrcode) return Promise.resolve();
    return loadScript('https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js');
  }

  function apiPost(payload) {
    var url = getGasUrl();
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function notify(msg) {
    if (typeof window.toast === 'function') { window.toast(msg); return; }
    alert(msg);
  }

  function isAdminUnlocked() {
    return sessionStorage.getItem(KEYS.ADMIN_OK) === '1';
  }

  function promptAdmin(targetSubTab) {
    var m = document.getElementById('modal');
    if (!m) return;
    m.innerHTML =
      '<div class="modal-card" style="max-width:360px">' +
        '<h3>🔒 เฉพาะผู้ดูแลระบบ (Admin)</h3>' +
        '<p class="muted" style="margin:6px 0 10px">กรุณากรอกรหัสผ่าน Admin เพื่อเข้าใช้งานหน้านี้</p>' +
        '<input type="password" id="bqAdminPw" placeholder="รหัสผ่าน Admin" autocomplete="off" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px" />' +
        '<div id="bqAdminErr" class="hidden" style="color:#b91c1c;font-size:.88rem;margin-bottom:8px">รหัสผ่านไม่ถูกต้อง</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button type="button" class="btn primary" id="bqAdminOk" style="flex:1">เข้าสู่ระบบ</button>' +
          '<button type="button" class="btn" id="bqAdminCancel">ยกเลิก</button>' +
        '</div>' +
      '</div>';
    m.classList.remove('hidden');
    var inp = document.getElementById('bqAdminPw');
    setTimeout(function () { inp.focus(); }, 50);

    function submitPw() {
      if (inp.value === ADMIN_PASS) {
        sessionStorage.setItem(KEYS.ADMIN_OK, '1');
        m.classList.add('hidden');
        state.subTab = targetSubTab;
        renderBlankQrView();
      } else {
        document.getElementById('bqAdminErr').classList.remove('hidden');
        inp.value = '';
        inp.focus();
      }
    }
    document.getElementById('bqAdminOk').onclick = submitPw;
    document.getElementById('bqAdminCancel').onclick = function () { m.classList.add('hidden'); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); submitPw(); } };
  }

  function parseOriginalQr(raw) {
    var t = String(raw || '').trim();
    if (!t) return null;
    var parts = t.split('*');
    if (parts.length < 4) return { valid: false, error: 'รูปแบบ QR เดิมต้องคั่นด้วย * 4 ส่วน: Mat*Lot*จำนวน*รันเลข' };
    var mat = parts[0].trim(), lot = parts[1].trim(), origQty = parts[2].trim(), origUnique = parts[3].trim();
    if (!mat || !lot || !origQty || !origUnique) return { valid: false, error: 'ข้อมูลบางส่วนใน QR เดิมว่างเปล่า' };
    return { valid: true, raw: t, mat: mat, lot: lot, origQty: origQty, origUnique: origUnique };
  }

  function renderBlankQrView() {
    var main = document.getElementById('main');
    if (!main) return;

    main.innerHTML =
      '<div class="bq-wrap">' +
        '<div class="bq-header-bar bq-no-print">' +
          '<div class="bq-subtabs">' +
            '<button type="button" class="bq-tab ' + (state.subTab === 'bind' ? 'active' : '') + '" data-bqtab="bind">1. สแกนผูกงานเศษ</button>' +
            '<button type="button" class="bq-tab ' + (state.subTab === 'generate' ? 'active' : '') + '" data-bqtab="generate">2. สร้าง &amp; พิมพ์ QR เปล่า 🔒</button>' +
            '<button type="button" class="bq-tab ' + (state.subTab === 'lookup' ? 'active' : '') + '" data-bqtab="lookup">3. ตรวจสอบ / ประวัติ</button>' +
            '<button type="button" class="bq-tab ' + (state.subTab === 'settings' ? 'active' : '') + '" data-bqtab="settings">4. ตั้งค่า Sheet 🔒</button>' +
          '</div>' +
          '<span class="bq-status-ok">● Google Sheet: เชื่อมต่อแล้ว</span>' +
        '</div>' +
        '<div id="bqBody"></div>' +
      '</div>';

    Array.prototype.forEach.call(main.querySelectorAll('[data-bqtab]'), function (btn) {
      btn.onclick = function () {
        var t = btn.getAttribute('data-bqtab');
        if ((t === 'generate' || t === 'settings') && !isAdminUnlocked()) {
          promptAdmin(t);
          return;
        }
        state.subTab = t;
        renderBlankQrView();
      };
    });

    if (state.subTab === 'bind') renderBindTab();
    else if (state.subTab === 'generate') renderGenerateTab();
    else if (state.subTab === 'lookup') renderLookupTab();
    else renderSettingsTab();
  }

  // ---------- Sub-tab 1: Scan & Bind ----------
  function renderBindTab() {
    var body = document.getElementById('bqBody');
    body.innerHTML =
      '<div class="bq-grid">' +
        '<div class="bq-card">' +
          '<h3>สแกนผูกข้อมูลงานเศษเข้ากับ QR เปล่า</h3>' +
          '<div class="bq-step">' +
            '<label><b>1. สแกน QR Code เปล่า</b> <span id="bqBlankBadge" class="bq-badge"></span></label>' +
            '<div class="bq-row">' +
              '<input type="text" id="bqBlankId" class="bq-mono" placeholder="สแกน หรือพิมพ์ BLK-..." autocomplete="off" />' +
              '<button type="button" class="btn" id="bqCamBlank">📷 กล้อง</button>' +
            '</div>' +
            '<button type="button" class="bq-link" id="bqPickLatest">ดึง QR เปล่าที่พร้อมใช้ล่าสุด</button>' +
            '<div id="bqBlankWarn" class="bq-alert bq-warn hidden"></div>' +
          '</div>' +

          '<div class="bq-step">' +
            '<label><b>2. สแกน QR Code งานเศษเดิม</b> (Mat*Lot*จำนวน*รันเลข)</label>' +
            '<div class="bq-row">' +
              '<input type="text" id="bqOrigQr" class="bq-mono" placeholder="เช่น 6001ZZ00105*2026121202*16*0004" autocomplete="off" />' +
              '<button type="button" class="btn" id="bqCamOrig">📷 กล้อง</button>' +
            '</div>' +
            '<div id="bqParsedBox" class="bq-parsed hidden"></div>' +
            '<div id="bqOrigErr" class="bq-alert bq-danger hidden"></div>' +
          '</div>' +

          '<div class="bq-step">' +
            '<div class="bq-row-2">' +
              '<div>' +
                '<label><b>3. จำนวนที่เป็นเศษ *</b></label>' +
                '<input type="number" id="bqNewQty" min="0.001" step="any" placeholder="กรอกจำนวนเศษ" />' +
              '</div>' +
              '<div>' +
                '<label><b>ผู้บันทึก</b></label>' +
                '<div class="bq-row">' +
                  '<select id="bqOperator"></select>' +
                  '<button type="button" class="btn" id="bqAddOpBtn">+ เพิ่ม</button>' +
                '</div>' +
                '<div id="bqAddOpBox" class="bq-row hidden" style="margin-top:6px">' +
                  '<input type="text" id="bqNewOpName" placeholder="ชื่อผู้บันทึกใหม่..." />' +
                  '<button type="button" class="btn primary" id="bqSaveOpBtn">บันทึก</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="bq-preview" id="bqPreview">รูปแบบใหม่: Mat*Lot*จำนวนใหม่*000X</div>' +
          '</div>' +

          '<div id="bqBindErr" class="bq-alert bq-danger hidden"></div>' +
          '<div class="bq-row">' +
            '<button type="button" class="btn primary" id="bqSubmitBind" style="flex:1">บันทึกข้อมูล &amp; รันเลข 000X</button>' +
            '<button type="button" class="btn" id="bqResetBind">ล้างค่า</button>' +
          '</div>' +
        '</div>' +

        '<div class="bq-card" id="bqResultCard">' +
          '<h3>ผลลัพธ์ QR Code งานเศษ</h3>' +
          '<div id="bqResultArea"><p class="muted" style="text-align:center;padding:30px 10px">สแกน QR เปล่า + QR งานเศษ แล้วกรอกจำนวนเพื่อบันทึก</p></div>' +
        '</div>' +
      '</div>';

    var inpBlank = document.getElementById('bqBlankId');
    var inpOrig = document.getElementById('bqOrigQr');
    var inpQty = document.getElementById('bqNewQty');

    inpBlank.onchange = checkBlankStatus;
    inpBlank.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); checkBlankStatus(); inpOrig.focus(); } };
    inpOrig.oninput = updateOrigPreview;
    inpOrig.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); updateOrigPreview(); inpQty.focus(); } };
    inpQty.oninput = updateOrigPreview;

    document.getElementById('bqCamBlank').onclick = function () { openCamScanner('bqBlankId'); };
    document.getElementById('bqCamOrig').onclick = function () { openCamScanner('bqOrigQr'); };
    document.getElementById('bqSubmitBind').onclick = function () { submitBind(false); };
    document.getElementById('bqResetBind').onclick = function () {
      inpBlank.value = ''; inpOrig.value = ''; inpQty.value = '';
      document.getElementById('bqBlankBadge').textContent = '';
      document.getElementById('bqBlankWarn').classList.add('hidden');
      document.getElementById('bqParsedBox').classList.add('hidden');
      document.getElementById('bqOrigErr').classList.add('hidden');
      document.getElementById('bqBindErr').classList.add('hidden');
      inpBlank.focus();
    };

    document.getElementById('bqPickLatest').onclick = function () {
      apiPost({ action: 'getHistory' }).then(function (res) {
        var avail = (res.records || []).filter(function (r) { return r.status === 'AVAILABLE'; })[0];
        if (avail) { inpBlank.value = avail.blankId; checkBlankStatus(); }
        else notify('ยังไม่มี QR เปล่าที่พร้อมใช้');
      }).catch(function (err) { notify('ผิดพลาด: ' + err.message); });
    };

    document.getElementById('bqAddOpBtn').onclick = function () {
      var box = document.getElementById('bqAddOpBox');
      box.classList.toggle('hidden');
      if (!box.classList.contains('hidden')) document.getElementById('bqNewOpName').focus();
    };
    document.getElementById('bqSaveOpBtn').onclick = addOperator;
    document.getElementById('bqNewOpName').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); addOperator(); } };

    loadOperators();
    if (state.lastResult) showBindResult(state.lastResult);
  }

  function loadOperators(selectName) {
    var sel = document.getElementById('bqOperator');
    if (!sel) return;
    var prev = selectName || sel.value;
    apiPost({ action: 'getOperators' }).then(function (res) {
      if (res && res.ok && Array.isArray(res.operators)) state.operators = res.operators;
      sel.innerHTML = '<option value="">-- เลือกผู้บันทึก --</option>' +
        state.operators.map(function (n) { return '<option value="' + escHtml(n) + '">' + escHtml(n) + '</option>'; }).join('');
      if (prev && state.operators.indexOf(prev) >= 0) sel.value = prev;
    }).catch(function () {
      sel.innerHTML = '<option value="">-- เลือกผู้บันทึก --</option>' +
        state.operators.map(function (n) { return '<option value="' + escHtml(n) + '">' + escHtml(n) + '</option>'; }).join('');
    });
  }

  function addOperator() {
    var inp = document.getElementById('bqNewOpName');
    var name = inp.value.trim();
    if (!name) return;
    apiPost({ action: 'addOperator', name: name }).then(function (res) {
      if (res && res.ok) {
        state.operators = res.operators || state.operators;
        loadOperators(name);
        inp.value = '';
        document.getElementById('bqAddOpBox').classList.add('hidden');
        notify('เพิ่มผู้บันทึก "' + name + '" แล้ว');
      }
    }).catch(function (err) { notify('เพิ่มชื่อไม่สำเร็จ: ' + err.message); });
  }

  function checkBlankStatus() {
    var inp = document.getElementById('bqBlankId');
    var id = extractBlankId(inp.value);
    if (id && inp.value.trim() !== id) inp.value = id;
    var badge = document.getElementById('bqBlankBadge');
    var warn = document.getElementById('bqBlankWarn');
    badge.textContent = ''; badge.className = 'bq-badge'; warn.classList.add('hidden');
    if (!id) return;
    apiPost({ action: 'lookupBlankQR', blankId: id }).then(function (res) {
      if (res.found && res.record) {
        if (res.record.status === 'USED') {
          badge.textContent = 'ใช้งานแล้ว (USED)'; badge.classList.add('danger');
          warn.innerHTML = 'QR เปล่านี้ถูกผูกแล้วกับ <code>' + escHtml(res.record.newQrString) + '</code>';
          warn.classList.remove('hidden');
        } else {
          badge.textContent = 'พร้อมใช้งาน'; badge.classList.add('ok');
        }
      } else {
        badge.textContent = 'รหัสใหม่'; badge.classList.add('info');
      }
    }).catch(function () {});
  }

  function updateOrigPreview() {
    var raw = document.getElementById('bqOrigQr').value;
    var qty = document.getElementById('bqNewQty').value.trim();
    var box = document.getElementById('bqParsedBox');
    var err = document.getElementById('bqOrigErr');
    var prev = document.getElementById('bqPreview');
    if (!raw.trim()) { box.classList.add('hidden'); err.classList.add('hidden'); prev.textContent = 'รูปแบบใหม่: Mat*Lot*จำนวนใหม่*000X'; return; }
    var p = parseOriginalQr(raw);
    if (!p || !p.valid) {
      box.classList.add('hidden');
      err.textContent = p ? p.error : 'ข้อมูลไม่ถูกต้อง';
      err.classList.remove('hidden');
      return;
    }
    err.classList.add('hidden');
    box.innerHTML =
      '<div><span>Mat:</span> <b>' + escHtml(p.mat) + '</b></div>' +
      '<div><span>Lot:</span> <b>' + escHtml(p.lot) + '</b></div>' +
      '<div><span>จำนวนเดิม:</span> <b>' + escHtml(p.origQty) + '</b></div>' +
      '<div><span>รันเลขเดิม:</span> <b>' + escHtml(p.origUnique) + '</b></div>';
    box.classList.remove('hidden');
    prev.textContent = 'รูปแบบใหม่: ' + p.mat + '*' + p.lot + '*' + (qty || '[จำนวน]') + '*000X';
  }

  function submitBind(allowOverwrite) {
    var errBox = document.getElementById('bqBindErr');
    errBox.classList.add('hidden');
    var blankId = extractBlankId(document.getElementById('bqBlankId').value);
    var orig = parseOriginalQr(document.getElementById('bqOrigQr').value);
    var newQty = Number(document.getElementById('bqNewQty').value);
    var operator = document.getElementById('bqOperator').value.trim();

    if (!blankId) { errBox.textContent = 'กรุณาสแกนหรือกรอก QR Code เปล่า'; errBox.classList.remove('hidden'); return; }
    if (!orig || !orig.valid) { errBox.textContent = 'กรุณาสแกน QR งานเศษเดิมให้ถูกต้อง (Mat*Lot*จำนวน*รันเลข)'; errBox.classList.remove('hidden'); return; }
    if (!newQty || isNaN(newQty) || newQty <= 0) { errBox.textContent = 'กรุณากรอกจำนวนที่เป็นเศษ (> 0)'; errBox.classList.remove('hidden'); return; }

    var btn = document.getElementById('bqSubmitBind');
    btn.disabled = true; btn.textContent = 'กำลังบันทึก...';

    apiPost({
      action: 'bindBlankQR',
      blankId: blankId,
      originalQr: orig.raw,
      mat: orig.mat,
      lot: orig.lot,
      originalQty: orig.origQty,
      originalUnique: orig.origUnique,
      newQty: newQty,
      operator: operator,
      allowOverwrite: !!allowOverwrite
    }).then(function (res) {
      if (!res.ok) {
        if (res.error === 'ALREADY_USED') {
          errBox.innerHTML = '<div><b>QR เปล่านี้ถูกใช้งานไปแล้ว</b> (' + escHtml(res.existing && res.existing.newQrString) + ')</div>' +
            '<button type="button" class="btn" id="bqForceOverwrite" style="margin-top:6px">ยืนยันบันทึกทับข้อมูลเดิม</button>';
          errBox.classList.remove('hidden');
          document.getElementById('bqForceOverwrite').onclick = function () { submitBind(true); };
        } else {
          errBox.textContent = 'เกิดข้อผิดพลาด: ' + res.error;
          errBox.classList.remove('hidden');
        }
        return;
      }
      state.lastResult = res.record;
      showBindResult(res.record);
      notify('บันทึกข้อมูลสำเร็จ!');
    }).catch(function (err) {
      errBox.textContent = 'บันทึกไม่สำเร็จ: ' + err.message;
      errBox.classList.remove('hidden');
    }).finally(function () {
      btn.disabled = false; btn.textContent = 'บันทึกข้อมูล & รันเลข 000X';
    });
  }

  function showBindResult(rec) {
    var area = document.getElementById('bqResultArea');
    if (!area) return;
    area.innerHTML =
      '<div class="bq-alert bq-ok"><b>ใช้สติกเกอร์ QR เปล่าใบเดิมได้เลย ไม่ต้องพิมพ์ใหม่!</b></div>' +
      '<div style="text-align:center;margin:10px 0">' +
        '<div class="muted">QR เปล่า: <b class="bq-mono">' + escHtml(rec.blankId) + '</b></div>' +
        '<div class="bq-copy-box"><code class="bq-mono">' + escHtml(rec.newQrString) + '</code> <button type="button" class="btn" id="bqCopyRes">คัดลอก</button></div>' +
        '<div id="bqResQr" style="display:inline-block;padding:8px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;margin-top:8px"></div>' +
      '</div>' +
      '<div class="bq-summary">' +
        '<div><span>Mat</span><b>' + escHtml(rec.mat) + '</b></div>' +
        '<div><span>Lot</span><b>' + escHtml(rec.lot) + '</b></div>' +
        '<div><span>จำนวนเศษ</span><b>' + escHtml(rec.newQty) + '</b></div>' +
        '<div><span>รันเลข Unique</span><b class="bq-mono">' + escHtml(String(rec.newUnique).padStart(4, '0')) + '</b></div>' +
      '</div>';

    document.getElementById('bqCopyRes').onclick = function () {
      navigator.clipboard.writeText(rec.newQrString).then(function () { notify('คัดลอกแล้ว'); });
    };
    ensureQrLib().then(function () {
      var el = document.getElementById('bqResQr');
      if (el) new window.QRCode(el, { text: rec.newQrString, width: 150, height: 150 });
    });
  }

  // ---------- Sub-tab 2: Generate & Print Blank QRs ----------
  function renderGenerateTab() {
    var body = document.getElementById('bqBody');
    body.innerHTML =
      '<div class="bq-card bq-no-print">' +
        '<h3>สร้าง &amp; พิมพ์ QR Code เปล่า (1 ดวงต่อ 1 หน้า)</h3>' +
        '<div class="bq-gen-form">' +
          '<div><label>Prefix</label><input type="text" id="bqGenPrefix" value="BLK" maxlength="10" /></div>' +
          '<div><label>จำนวน (ดวง)</label><input type="number" id="bqGenCount" value="12" min="1" max="100" /></div>' +
          '<div><label>ข้อความหัวสติกเกอร์</label><input type="text" id="bqGenTitle" value="QR เปล่า (งานเศษ)" placeholder="เว้นว่างได้" /></div>' +
          '<div><label>หมายเหตุ</label><input type="text" id="bqGenNote" placeholder="เช่น Line 1" /></div>' +
        '</div>' +
        '<div class="bq-row" style="margin-top:10px;justify-content:space-between;flex-wrap:wrap">' +
          '<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="bqShowBottom" style="width:auto" /> แสดงรหัสใต้ QR</label>' +
          '<div class="bq-row">' +
            '<button type="button" class="btn primary" id="bqGenBtn">สร้าง &amp; บันทึกลง Google Sheet</button>' +
            '<button type="button" class="btn hidden" id="bqPrintBtn">🖨️ สั่งพิมพ์สติกเกอร์</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="bqStickerArea" class="bq-sticker-grid"></div>';

    document.getElementById('bqGenBtn').onclick = generateBlankBatch;
    document.getElementById('bqPrintBtn').onclick = function () { window.print(); };
  }

  function nextBlankId(prefix) {
    var seq = Number(localStorage.getItem(KEYS.BLANK_SEQ) || '0') + 1;
    localStorage.setItem(KEYS.BLANK_SEQ, String(seq));
    var now = new Date();
    var yy = String(now.getFullYear()).slice(-2);
    var mm = ('0' + (now.getMonth() + 1)).slice(-2);
    var dd = ('0' + now.getDate()).slice(-2);
    var rnd = Math.random().toString(36).substring(2, 5).toUpperCase();
    return prefix + '-' + yy + mm + dd + '-' + ('000' + seq).slice(-4) + '-' + rnd;
  }

  function generateBlankBatch() {
    var prefix = (document.getElementById('bqGenPrefix').value || 'BLK').trim().toUpperCase();
    var count = Math.min(100, Math.max(1, Number(document.getElementById('bqGenCount').value) || 12));
    var title = document.getElementById('bqGenTitle').value.trim();
    var note = document.getElementById('bqGenNote').value.trim();
    var showBottom = document.getElementById('bqShowBottom').checked;

    var items = [], nowIso = new Date().toISOString();
    for (var i = 0; i < count; i++) items.push({ blankId: nextBlankId(prefix), createdAt: nowIso, note: note });

    var btn = document.getElementById('bqGenBtn');
    btn.disabled = true; btn.textContent = 'กำลังบันทึก...';

    Promise.all([apiPost({ action: 'registerBlankQRs', items: items }), ensureQrLib()]).then(function (results) {
      var res = results[0];
      if (!res.ok) { notify('บันทึกไม่สำเร็จ: ' + res.error); return; }
      var grid = document.getElementById('bqStickerArea');
      grid.innerHTML = '';
      var baseUrl = getAppBaseUrl();
      items.forEach(function (it) {
        var card = document.createElement('div');
        card.className = 'bq-sticker';
        card.innerHTML =
          (title ? '<div class="bq-st-tag">' + escHtml(title) + '</div>' : '') +
          '<div class="bq-st-qr"></div>' +
          (showBottom ? '<div class="bq-st-id">' + escHtml(it.blankId) + '</div>' : '') +
          (showBottom && note ? '<div class="bq-st-note">' + escHtml(note) + '</div>' : '');
        grid.appendChild(card);
        new window.QRCode(card.querySelector('.bq-st-qr'), {
          text: baseUrl + '?id=' + encodeURIComponent(it.blankId),
          width: 112, height: 112
        });
      });
      document.getElementById('bqPrintBtn').classList.remove('hidden');
      notify('สร้าง QR เปล่า ' + items.length + ' ดวง สำเร็จ!');
    }).catch(function (err) {
      notify('ผิดพลาด: ' + err.message);
    }).finally(function () {
      btn.disabled = false; btn.textContent = 'สร้าง & บันทึกลง Google Sheet';
    });
  }

  // ---------- Sub-tab 3: Lookup & History ----------
  function renderLookupTab() {
    var body = document.getElementById('bqBody');
    body.innerHTML =
      '<div class="bq-card bq-no-print">' +
        '<h3>ตรวจสอบ QR เปล่า (ดึงข้อมูลจริงที่ผูกไว้)</h3>' +
        '<div class="bq-row">' +
          '<input type="text" id="bqLookupInput" class="bq-mono" placeholder="สแกน QR เปล่า หรือพิมพ์ BLK-..." />' +
          '<button type="button" class="btn" id="bqLookupCam">📷 กล้อง</button>' +
          '<button type="button" class="btn primary" id="bqLookupBtn">ค้นหา</button>' +
        '</div>' +
        '<div id="bqLookupRes" class="hidden" style="margin-top:12px"></div>' +
      '</div>' +
      '<div class="bq-card bq-no-print" style="margin-top:12px">' +
        '<div class="bq-row" style="justify-content:space-between;flex-wrap:wrap;margin-bottom:10px">' +
          '<h3>ประวัติ QR เปล่าทั้งหมด</h3>' +
          '<div class="bq-row" style="flex-wrap:wrap">' +
            '<select id="bqHistFilter"><option value="ALL">ทุกสถานะ</option><option value="AVAILABLE">AVAILABLE</option><option value="USED">USED</option></select>' +
            '<button type="button" class="btn primary hidden" id="bqReprintBtn">🖨️ พิมพ์ที่เลือก (<span id="bqSelCount">0</span>)</button>' +
            '<button type="button" class="btn" id="bqHistRefresh">🔄 รีเฟรช</button>' +
          '</div>' +
        '</div>' +
        '<div id="bqHistTableWrap" style="overflow-x:auto"><p class="muted">กำลังโหลด...</p></div>' +
      '</div>' +
      '<div id="bqReprintArea" class="bq-sticker-grid"></div>';

    document.getElementById('bqLookupBtn').onclick = runLookup;
    document.getElementById('bqLookupInput').onchange = runLookup;
    document.getElementById('bqLookupInput').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); runLookup(); } };
    document.getElementById('bqLookupCam').onclick = function () { openCamScanner('bqLookupInput'); };
    document.getElementById('bqHistFilter').onchange = renderHistoryTable;
    document.getElementById('bqHistRefresh').onclick = loadHistory;
    document.getElementById('bqReprintBtn').onclick = reprintSelectedBlanks;

    loadHistory();
  }

  function runLookup() {
    var inp = document.getElementById('bqLookupInput');
    var id = extractBlankId(inp.value);
    if (id && inp.value.trim() !== id) inp.value = id;
    var box = document.getElementById('bqLookupRes');
    if (!id) return;

    apiPost({ action: 'lookupBlankQR', blankId: id }).then(function (res) {
      box.classList.remove('hidden');
      if (!res.found || !res.record) {
        box.innerHTML = '<div class="bq-alert bq-danger">ไม่พบรหัส <code>' + escHtml(id) + '</code></div>';
        return;
      }
      var r = res.record;
      if (r.status !== 'USED') {
        box.innerHTML = '<div class="bq-alert bq-warn"><b>' + escHtml(r.blankId) + '</b> ยังไม่ผูกข้อมูล (AVAILABLE)</div>';
        return;
      }
      box.innerHTML =
        '<div class="bq-alert bq-ok" style="text-align:center">' +
          '<div class="muted">ข้อมูลที่ผูกกับ ' + escHtml(r.blankId) + '</div>' +
          '<div class="bq-copy-box" style="margin:6px auto"><code class="bq-mono">' + escHtml(r.newQrString) + '</code></div>' +
          '<div id="bqLookupQr" style="display:inline-block;padding:8px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;margin-top:6px"></div>' +
          '<div class="bq-summary" style="margin-top:10px;text-align:left">' +
            '<div><span>Mat</span><b>' + escHtml(r.mat) + '</b></div>' +
            '<div><span>Lot</span><b>' + escHtml(r.lot) + '</b></div>' +
            '<div><span>จำนวนเศษ</span><b>' + escHtml(r.newQty) + '</b></div>' +
            '<div><span>รันเลข Unique</span><b class="bq-mono">' + escHtml(String(r.newUnique).padStart(4, '0')) + '</b></div>' +
          '</div>' +
        '</div>';
      ensureQrLib().then(function () {
        var el = document.getElementById('bqLookupQr');
        if (el) new window.QRCode(el, { text: r.newQrString, width: 150, height: 150 });
      });
    }).catch(function (err) { notify('ค้นหาไม่สำเร็จ: ' + err.message); });
  }

  function loadHistory() {
    apiPost({ action: 'getHistory' }).then(function (res) {
      if (res && res.ok) {
        state.history = res.records || [];
        state.summary = res.summary || { total: 0, available: 0, used: 0 };
        renderHistoryTable();
      }
    }).catch(function (err) {
      var wrap = document.getElementById('bqHistTableWrap');
      if (wrap) wrap.innerHTML = '<p class="muted">โหลดประวัติไม่สำเร็จ: ' + escHtml(err.message) + '</p>';
    });
  }

  function updateSelectedUi() {
    var count = Object.keys(state.selectedIds).filter(function (k) { return state.selectedIds[k]; }).length;
    var btn = document.getElementById('bqReprintBtn');
    var cntEl = document.getElementById('bqSelCount');
    if (cntEl) cntEl.textContent = String(count);
    if (btn) btn.classList.toggle('hidden', count === 0);
  }

  function renderHistoryTable() {
    var wrap = document.getElementById('bqHistTableWrap');
    if (!wrap) return;
    var f = (document.getElementById('bqHistFilter') && document.getElementById('bqHistFilter').value) || 'ALL';
    var rows = state.history.filter(function (r) { return f === 'ALL' || r.status === f; });
    if (!rows.length) { wrap.innerHTML = '<p class="muted">ไม่มีข้อมูล</p>'; updateSelectedUi(); return; }

    var allChecked = rows.length > 0 && rows.every(function (r) { return !!state.selectedIds[r.blankId]; });
    wrap.innerHTML =
      '<table class="bq-table"><thead><tr>' +
        '<th style="width:32px"><input type="checkbox" id="bqSelectAll" ' + (allChecked ? 'checked' : '') + ' style="width:auto" /></th>' +
        '<th>Blank ID</th><th>สถานะ</th><th>QR ใหม่</th><th>จำนวนเศษ</th><th>ดู QR</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        var checked = state.selectedIds[r.blankId] ? 'checked' : '';
        return '<tr>' +
          '<td><input type="checkbox" class="bq-row-chk" data-id="' + escHtml(r.blankId) + '" ' + checked + ' style="width:auto" /></td>' +
          '<td class="bq-mono">' + escHtml(r.blankId) + '</td>' +
          '<td>' + escHtml(r.status) + '</td>' +
          '<td class="bq-mono">' + escHtml(r.newQrString || '-') + '</td>' +
          '<td><b>' + (r.newQty !== '' ? escHtml(r.newQty) : '-') + '</b></td>' +
          '<td><button type="button" class="btn bq-view-qr" data-id="' + escHtml(r.blankId) + '" style="padding:4px 8px;font-size:.8rem">ดู QR</button></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table>';

    var selAll = document.getElementById('bqSelectAll');
    if (selAll) {
      selAll.onchange = function () {
        rows.forEach(function (r) { state.selectedIds[r.blankId] = selAll.checked; });
        renderHistoryTable();
      };
    }
    Array.prototype.forEach.call(wrap.querySelectorAll('.bq-row-chk'), function (chk) {
      chk.onchange = function () {
        state.selectedIds[chk.getAttribute('data-id')] = chk.checked;
        updateSelectedUi();
      };
    });
    Array.prototype.forEach.call(wrap.querySelectorAll('.bq-view-qr'), function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute('data-id');
        var rec = state.history.filter(function (x) { return x.blankId === id; })[0];
        if (rec) openBlankQrModal(rec);
      };
    });
    updateSelectedUi();
  }

  function openBlankQrModal(rec) {
    var m = document.getElementById('modal');
    if (!m) return;
    var qrUrl = getAppBaseUrl() + '?id=' + encodeURIComponent(rec.blankId);
    m.innerHTML =
      '<div class="modal-card" style="max-width:380px;text-align:center">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
          '<b>QR Code เปล่า</b><button type="button" class="btn" id="bqModalClose">ปิด</button>' +
        '</div>' +
        '<div id="bqModalQrBox" style="display:inline-block;padding:10px;background:#fff;border:1px solid #cbd5e1;border-radius:8px"></div>' +
        '<div class="bq-mono" style="margin-top:8px;font-weight:700">' + escHtml(rec.blankId) + '</div>' +
        (rec.status === 'USED' && rec.newQrString ? '<div class="bq-alert bq-ok" style="margin-top:8px;text-align:left"><b>ข้อมูลที่ผูกไว้:</b><br><code class="bq-mono">' + escHtml(rec.newQrString) + '</code></div>' : '') +
        '<div style="margin-top:12px;display:flex;gap:8px">' +
          '<button type="button" class="btn primary" id="bqModalPrintOne" style="flex:1">🖨️ พิมพ์ดวงนี้</button>' +
        '</div>' +
      '</div>';
    m.classList.remove('hidden');
    document.getElementById('bqModalClose').onclick = function () { m.classList.add('hidden'); };
    document.getElementById('bqModalPrintOne').onclick = function () {
      m.classList.add('hidden');
      printStickersFromIds([rec.blankId]);
    };
    ensureQrLib().then(function () {
      var box = document.getElementById('bqModalQrBox');
      if (box) new window.QRCode(box, { text: qrUrl, width: 160, height: 160 });
    });
  }

  function reprintSelectedBlanks() {
    var ids = Object.keys(state.selectedIds).filter(function (k) { return state.selectedIds[k]; });
    if (!ids.length) { notify('กรุณาเลือกรายการที่ต้องการพิมพ์'); return; }
    printStickersFromIds(ids);
  }

  function printStickersFromIds(ids) {
    var area = document.getElementById('bqReprintArea');
    if (!area) return;
    ensureQrLib().then(function () {
      area.innerHTML = '';
      var baseUrl = getAppBaseUrl();
      ids.forEach(function (id) {
        var card = document.createElement('div');
        card.className = 'bq-sticker';
        card.innerHTML = '<div class="bq-st-tag">QR เปล่า (งานเศษ)</div><div class="bq-st-qr"></div>';
        area.appendChild(card);
        new window.QRCode(card.querySelector('.bq-st-qr'), {
          text: baseUrl + '?id=' + encodeURIComponent(id),
          width: 112, height: 112
        });
      });
      setTimeout(function () { window.print(); }, 150);
    });
  }

  // ---------- Sub-tab 4: Settings ----------
  function renderSettingsTab() {
    var body = document.getElementById('bqBody');
    body.innerHTML =
      '<div class="bq-card">' +
        '<h3>ตั้งค่าเชื่อมต่อ Google Sheet (QR เปล่า / งานเศษ)</h3>' +
        '<p style="margin:8px 0"><a href="' + SPREADSHEET_URL + '" target="_blank" rel="noopener" class="btn">เปิด Google Sheet ↗</a></p>' +
        '<label>Google Apps Script Web App URL</label>' +
        '<div class="bq-row" style="margin-top:6px">' +
          '<input type="url" id="bqGasInput" value="' + escHtml(getGasUrl()) + '" />' +
          '<button type="button" class="btn primary" id="bqSaveGas">บันทึก &amp; ทดสอบ</button>' +
        '</div>' +
        '<div id="bqGasRes" class="bq-alert hidden" style="margin-top:8px"></div>' +
      '</div>';

    document.getElementById('bqSaveGas').onclick = function () {
      var u = document.getElementById('bqGasInput').value.trim();
      var resEl = document.getElementById('bqGasRes');
      fetch(u + '?action=ping').then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok) {
          localStorage.setItem(KEYS.GAS_URL, u);
          resEl.className = 'bq-alert bq-ok';
          resEl.textContent = 'เชื่อมต่อสำเร็จ: ' + d.spreadsheetName;
        } else { throw new Error('Ping failed'); }
      }).catch(function (err) {
        resEl.className = 'bq-alert bq-danger';
        resEl.textContent = 'เชื่อมต่อไม่สำเร็จ: ' + err.message;
      });
    };
  }

  // ---------- Camera Modal ----------
  function openCamScanner(targetId) {
    var m = document.getElementById('modal');
    m.innerHTML =
      '<div class="modal-card" style="max-width:440px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<b>สแกน QR Code</b><button type="button" class="btn" id="bqCamClose">ปิด</button>' +
        '</div>' +
        '<div id="bqCamReader" style="width:100%"></div>' +
      '</div>';
    m.classList.remove('hidden');

    function closeCam() {
      m.classList.add('hidden');
      if (state.scanner) {
        state.scanner.stop().then(function () { state.scanner.clear(); }).catch(function () {});
        state.scanner = null;
      }
    }
    document.getElementById('bqCamClose').onclick = closeCam;

    ensureScannerLib().then(function () {
      state.scanner = new window.Html5Qrcode('bqCamReader');
      state.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        function (txt) {
          var el = document.getElementById(targetId);
          if (el) {
            el.value = txt.trim();
            el.dispatchEvent(new Event('input'));
            el.dispatchEvent(new Event('change'));
          }
          closeCam();
          notify('สแกนสำเร็จ!');
        },
        function () {}
      ).catch(function (err) {
        notify('เปิดกล้องไม่สำเร็จ: ' + err);
        closeCam();
      });
    }).catch(function (err) { notify(err.message); closeCam(); });
  }

  window.renderBlankQr = renderBlankQrView;

  window.isBlankQrCode = function (raw) {
    var val = String(raw || '').trim();
    if (!val) return false;
    if (/^BLK-/i.test(val) || /^[A-Z0-9]+-\d{6}-\d{4}-[A-Z0-9]{3}$/i.test(val)) return true;
    if ((val.indexOf('http://') === 0 || val.indexOf('https://') === 0) && val.indexOf('id=') >= 0) return true;
    return false;
  };

  window.resolveBlankQrForScan = function (raw) {
    var blankId = extractBlankId(raw);
    if (!blankId) return Promise.resolve('');
    return apiPost({ action: 'lookupBlankQR', blankId: blankId }).then(function (res) {
      if (res && res.found && res.record && res.record.status === 'USED' && res.record.newQrString) {
        return res.record.newQrString;
      }
      return '';
    });
  };

  // Auto-open if URL has ?id=BLK-...
  window.addEventListener('DOMContentLoaded', function () {
    var params = new URLSearchParams(window.location.search);
    var qrId = extractBlankId(params.get('id') || '');
    if (!qrId) return;
    setTimeout(function () {
      if (window.S) {
        window.S.view = 'blankqr';
        apiPost({ action: 'lookupBlankQR', blankId: qrId }).then(function (res) {
          if (res.found && res.record && res.record.status === 'USED') {
            state.subTab = 'lookup';
            if (typeof window.render === 'function') window.render();
            var inp = document.getElementById('bqLookupInput');
            if (inp) { inp.value = qrId; runLookup(); }
          } else {
            state.subTab = 'bind';
            if (typeof window.render === 'function') window.render();
            var bInp = document.getElementById('bqBlankId');
            if (bInp) { bInp.value = qrId; checkBlankStatus(); }
          }
        }).catch(function () {
          state.subTab = 'bind';
          if (typeof window.render === 'function') window.render();
        });
      }
    }, 50);
  });
})();
