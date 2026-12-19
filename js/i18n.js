// 🌐 เลือกภาษา ไทย / English / 中文 — แปลข้อความบนหน้าจอจากพจนานุกรม (js/i18n-dict.js) ตอนแสดงผล
// โค้ดแอปยังเขียนเป็นภาษาไทยเหมือนเดิม · ไฟล์ Excel / ข้อมูลในชีตยังเป็นภาษาไทย
// เลือกภาษา: I18N.set('en') → จำในเครื่อง แล้วโหลดหน้าใหม่
(function () {
  var KEY = 'app_lang', LANGS = [['th', 'ไทย'], ['en', 'English'], ['zh', '中文']];
  var lang = 'th';
  try { lang = localStorage.getItem(KEY) || 'th'; } catch (e) { /* โหมดส่วนตัว */ }
  if (!/^(th|en|zh)$/.test(lang)) lang = 'th';
  var TH = /[฀-๿]/, D = window.I18N_DICT || {}, idx = lang === 'en' ? 0 : 1, cache = {}, nCache = 0, re = null;
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  // [รูปแบบ, English, 中文] — ตัวเลข + หน่วย / ลำดับ
  var RULES = [
    [/ยังไม่นับ\s*(\d[\d,]*)/g, 'Not counted $1', '未盘点 $1'], // ต้องมาก่อนกฎ "นับ N" (ไม่งั้นได้ "ยังไม่Count N")
    [/ไม่นับ\s*(\d[\d,]*)/g, 'Not counted $1', '不盘点 $1'],
    [/รอบที่\s*(\d+)/g, 'Round $1', '第 $1 轮'],
    [/ครั้งที่\s*(\d+)/g, 'Count #$1', '第 $1 次'],
    [/นับ\s*(\d+)(?![\d\/,])/g, 'Count $1', '第 $1 次'],
    [/(\d[\d,]*)\s*ช่อง/g, '$1 bins', '$1 个库位'],
    [/(\d[\d,.]*)\s*รายการ/g, '$1 items', '$1 项'],
    [/(\d[\d,.]*)\s*กล่อง/g, '$1 boxes', '$1 箱'],
    [/(\d[\d,.]*)\s*ครั้ง/g, '$1 times', '$1 次'],
    [/(\d[\d,.]*)\s*นาที/g, '$1 min', '$1 分钟'],
    [/(\d[\d,.]*)\s*ชม\./g, '$1 hrs', '$1 小时'],
    [/(\d[\d,.]*)\s*วัน(?!ที่)/g, '$1 days', '$1 天'],
    [/(\d[\d,.]*)\s*พาเลท/g, '$1 pallets', '$1 个托盘']
  ];

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function build() {
    var keys = Object.keys(D).filter(function (k) { return k.length > 2; }).sort(function (a, b) { return b.length - a.length; });
    re = keys.length ? new RegExp(keys.map(esc).join('|'), 'g') : null;
  }
  function tr(s) {
    if (lang === 'th' || s == null) return s;
    s = String(s);
    if (!TH.test(s)) return s;
    if (Object.prototype.hasOwnProperty.call(cache, s)) return cache[s];
    if (!re) build();
    var t = s.trim(), out;
    if (D[t]) out = s.replace(t, D[t][idx]);
    else if (re) {
      var s0 = s;
      RULES.forEach(function (r) { s0 = s0.replace(r[0], r[idx + 1]); }); // ตัวเลข + หน่วย / ลำดับ (เรียงคำต่างจากภาษาไทย)
      out = s0.replace(re, function (m, off, all) {
        var o = D[m][idx];
        if (idx === 0) { // อังกฤษ: ใส่ช่องว่างคั่นคำที่ติดกัน (ภาษาไทยไม่เว้นวรรคระหว่างคำ)
          if (off > 0 && /[\w)]/.test(all.charAt(off - 1))) o = ' ' + o;
          var nx = all.charAt(off + m.length);
          if (nx && /[\w\u0E00-\u0E7F(]/.test(nx)) o += ' ';
        }
        return o;
      });
    } else out = s;
    if (++nCache > 20000) { cache = {}; nCache = 0; }
    cache[s] = out;
    return out;
  }
  function walk(n) {
    if (!n) return;
    if (n.nodeType === 3) {
      var v = n.nodeValue;
      if (v && TH.test(v)) { var t = tr(v); if (t !== v) n.nodeValue = t; }
      return;
    }
    if (n.nodeType !== 1) return;
    var tag = n.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || n.isContentEditable || n.hasAttribute('data-noi18n')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = n.getAttribute(ATTRS[i]);
      if (a && TH.test(a)) { var ta = tr(a); if (ta !== a) n.setAttribute(ATTRS[i], ta); }
    }
    if (tag === 'INPUT') {
      if ((n.type === 'button' || n.type === 'submit') && TH.test(n.value)) n.value = tr(n.value);
      return;
    }
    if (tag === 'OPTION' && !n.hasAttribute('value')) n.setAttribute('value', n.textContent); // ค่าที่แอปอ่านยังเป็นภาษาเดิม
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }

  window.I18N = {
    lang: lang, langs: LANGS, t: tr,
    set: function (l) { try { localStorage.setItem(KEY, l); } catch (e) { /* */ } location.reload(); },
    // ปุ่มเลือกภาษา (ชื่อภาษาไม่ถูกแปล)
    pickerHtml: function () {
      return '<div class="lang-pick" data-noi18n>🌐 ' + LANGS.map(function (x) {
        return '<button type="button" class="chip' + (x[0] === lang ? ' on active' : '') + '" data-lang="' + x[0] + '">' + x[1] + '</button>';
      }).join(' ') + '</div>';
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-lang]');
    if (b) { e.preventDefault(); var l = b.getAttribute('data-lang'); if (l !== lang) window.I18N.set(l); }
  });
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  if (lang === 'th') return;

  // หน้าต่างแจ้งเตือนของเบราว์เซอร์
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var orig = window[f]; if (!orig) return;
    window[f] = function (m, d) { return orig.call(window, tr(m), d); };
  });
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
      else if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') {
        var v = m.target.getAttribute(m.attributeName);
        if (v && TH.test(v)) { var t = tr(v); if (t !== v) m.target.setAttribute(m.attributeName, t); }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  walk(document.documentElement);
})();
