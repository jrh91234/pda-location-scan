// อ่าน QR บนป้ายที่พับ/งอ (เช่น แปะตรงมุมกล่อง) — ตัวอ่านทั่วไปคิดว่า QR แบนราบทั้งแผ่น จึงวางตารางผิดเมื่อป้ายหักมุม
// วิธี: มองป้ายเป็นผิวเรียบ 2 แผ่นต่อกันที่แนวพับ (แนวพับขนานกับแถวหรือคอลัมน์ของ QR)
//   1) หา finder 3 มุม แล้วหามุมทั้ง 4 ของกรอบ finder แต่ละอัน (ยิงเส้นรอบทิศ → หาขอบนอก → ฟิตเส้นตรง 4 ด้าน)
//   2) แผ่นใกล้ = แผ่นที่มี finder 2 อัน (TL+BL หรือ TL+TR) → homography จากมุม finder 8 จุด
//   3) แผ่นไกล = มุม finder อันที่ 3 + จุดบนแนวพับ (ต่อกับแผ่นใกล้) + alignment pattern → homography อีกอัน
//   4) ลองตำแหน่งแนวพับทีละครึ่งโมดูล เลือกที่ส่วนตายตัวของ QR (timing / finder / alignment) ตรงที่สุด → ถอดรหัส (Reed-Solomon ช่วยกู้ส่วนที่คลาด)
// ใช้ส่วนภายในของ jsQR (binarize / decode) และ findQRFinders จาก partialqr.js
(function (root) {
  function V(x, y) { return { x: x, y: y }; }
  function sub(a, b) { return V(a.x - b.x, a.y - b.y); }
  function len(a) { return Math.hypot(a.x, a.y); }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function unit(a) { var l = len(a) || 1; return V(a.x / l, a.y / l); }

  // ---------- homography (พิกัดโมดูล → พิกัดภาพ) จากจุดคู่ ≥ 4 คู่ แบบกำลังสองน้อยสุด ----------
  function fitH(src, dst, wts) {
    var A = [], i, j, k, n = src.length;
    for (i = 0; i < 8; i++) { A.push(new Float64Array(9)); }
    for (k = 0; k < n; k++) {
      var x = src[k].x, y = src[k].y, X = dst[k].x, Y = dst[k].y, w = wts ? wts[k] : 1;
      var r1 = [x, y, 1, 0, 0, 0, -x * X, -y * X, X], r2 = [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y];
      for (i = 0; i < 8; i++) for (j = 0; j < 9; j++) A[i][j] += w * (r1[i] * r1[j] + r2[i] * r2[j]);
    }
    // Gauss-Jordan
    for (i = 0; i < 8; i++) {
      var p = i; for (j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (Math.abs(A[p][i]) < 1e-12) return null;
      var t = A[i]; A[i] = A[p]; A[p] = t;
      for (j = 0; j < 8; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = i; k < 9; k++) A[j][k] -= f * A[i][k]; }
    }
    var h = []; for (i = 0; i < 8; i++) h.push(A[i][8] / A[i][i]);
    return function (x, y) { var d = h[6] * x + h[7] * y + 1; return V((h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d); };
  }

  // ---------- มุมทั้ง 4 ของ finder ----------
  // ยิงเส้นจากจุดกลางรอบทิศ: ดำ(แกน) → ขาว → ดำ(กรอบ) → ขาว = ขอบนอกของกรอบ
  function finderQuad(m, c, u) {
    var pts = [], NA = 180, maxT = u * 7;
    for (var a = 0; a < NA; a++) {
      var th = a * 2 * Math.PI / NA, dx = Math.cos(th), dy = Math.sin(th), runs = [], cur = null;
      for (var t = 0; t <= maxT; t += 0.5) {
        var x = Math.round(c.x + dx * t), y = Math.round(c.y + dy * t);
        var b = x >= 0 && y >= 0 && x < m.width && y < m.height ? m.get(x, y) : false;
        if (cur && cur.k === b) cur.e = t; else { cur = { k: b, s: t, e: t }; runs.push(cur); }
      }
      // รวมช่วงสั้นมาก (จุดรบกวน)
      for (var i = 1; i < runs.length - 1; i++) if (runs[i].e - runs[i].s < u * 0.25) { runs[i - 1].e = runs[i + 1].e; runs.splice(i, 2); i--; }
      if (runs.length < 4 || !runs[0].k || runs[1].k || !runs[2].k) continue;
      var core = runs[0].e, gap = runs[1].e - runs[1].s, ring = runs[2].e - runs[2].s;
      if (core > u * 2.6 || gap > u * 2 || ring > u * 2) continue;
      pts.push({ th: th, p: V(c.x + dx * (runs[2].e + 0.25), c.y + dy * (runs[2].e + 0.25)), r: runs[2].e });
    }
    if (pts.length < NA * 0.6) return null;
    // มุม = จุดที่ไกลที่สุด 4 จุด ห่างกันราว 90°
    function angDiff(a, b) { var d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; }
    var c0 = pts.reduce(function (b, p) { return p.r > b.r ? p : b; }), corners = [c0];
    for (var k = 1; k < 4; k++) {
      var want = c0.th + k * Math.PI / 2, best = null;
      pts.forEach(function (p) { if (angDiff(p.th, want) < 0.6 && (!best || p.r > best.r)) best = p; });
      if (!best) return null;
      corners.push(best);
    }
    // ฟิตเส้นตรงแต่ละด้านจากจุดระหว่างมุม (ตัดช่วงใกล้มุมออก) แล้วหาจุดตัด = มุมที่แม่นขึ้น
    var lines = [];
    for (k = 0; k < 4; k++) {
      var A = corners[k], B = corners[(k + 1) % 4], span = angDiff(A.th, B.th), seg = [];
      pts.forEach(function (p) {
        var da = angDiff(p.th, A.th), db = angDiff(p.th, B.th);
        if (Math.abs(da + db - span) < 1e-6 && da > span * 0.2 && db > span * 0.2) seg.push(p.p);
      });
      if (seg.length < 4) return null;
      var mx = 0, my = 0; seg.forEach(function (p) { mx += p.x; my += p.y; }); mx /= seg.length; my /= seg.length;
      var sxx = 0, sxy = 0, syy = 0; seg.forEach(function (p) { var X = p.x - mx, Y = p.y - my; sxx += X * X; sxy += X * Y; syy += Y * Y; });
      var ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      lines.push({ p: V(mx, my), d: V(Math.cos(ang), Math.sin(ang)) });
    }
    var out = [];
    for (k = 0; k < 4; k++) {
      var L1 = lines[(k + 3) % 4], L2 = lines[k], den = L1.d.x * L2.d.y - L1.d.y * L2.d.x;
      if (Math.abs(den) < 0.2) return null;
      var w = sub(L2.p, L1.p), s = (w.x * L2.d.y - w.y * L2.d.x) / den;
      out.push(V(L1.p.x + L1.d.x * s, L1.p.y + L1.d.y * s));
    }
    // ขนาดต้องสมเหตุผล (ด้านละ ~7 โมดูล)
    for (k = 0; k < 4; k++) { var sl = len(sub(out[k], out[(k + 1) % 4])); if (sl < u * 4 || sl > u * 11) return null; }
    return out;
  }
  // ระบุว่ามุมไหนคือพิกัดโมดูลใด: ox,oy = มุมบนซ้ายของ finder ในตาราง · ax/ay = ทิศแกน x/y ของ QR ในภาพ (ประมาณ)
  function labelQuad(q, c, ax, ay, ox, oy) {
    var src = [], seen = {};
    for (var k = 0; k < 4; k++) {
      var d = sub(q[k], c), sx = dot(d, ax) > 0 ? 1 : 0, sy = dot(d, ay) > 0 ? 1 : 0, key = sx + '' + sy;
      if (seen[key]) return null; seen[key] = 1;
      src.push(V(ox + sx * 7, oy + sy * 7));
    }
    return src;
  }

  // ---------- alignment pattern ใกล้จุดที่คาด ----------
  // เลื่อนจุดที่คาดไปรอบ ๆ (±1.5 โมดูล) แล้ววัดว่ารูปแบบ 5×5 (ดำ-ขาว-ดำ) ตรงแค่ไหน · ใช้ทิศ/ขนาดโมดูลจาก homography ณ จุดนั้น
  function findAlignment(m, H, cx, cy) {
    var o = H(cx, cy), ex = sub(H(cx + 1, cy), o), ey = sub(H(cx, cy + 1), o), best = null;
    function g(p) { var x = Math.round(p.x), y = Math.round(p.y); return x >= 0 && y >= 0 && x < m.width && y < m.height && m.get(x, y); }
    for (var dy = -1.5; dy <= 1.5; dy += 0.25) for (var dx = -1.5; dx <= 1.5; dx += 0.25) {
      var sc = 0;
      for (var y = -2; y <= 2; y++) for (var x = -2; x <= 2; x++) {
        var want = Math.max(Math.abs(x), Math.abs(y)) !== 1, X = x + dx, Y = y + dy;
        if (g(V(o.x + ex.x * X + ey.x * Y, o.y + ex.y * X + ey.y * Y)) === want) sc++;
      }
      // กลางโมดูลกลาง + ขอบ: ชอบจุดที่ใกล้ที่คาด
      sc -= Math.hypot(dx, dy) * 0.3;
      if (!best || sc > best.sc) best = { sc: sc, p: V(o.x + ex.x * dx + ey.x * dy, o.y + ex.y * dx + ey.y * dy) };
    }
    return best && best.sc >= 21 ? best.p : null;
  }

  // ---------- ตาราง & คะแนน ----------
  function makeMatrix(dim) {
    var d = new Uint8Array(dim * dim);
    return { width: dim, height: dim, data: d,
      get: function (x, y) { return x >= 0 && y >= 0 && x < dim && y < dim && !!d[y * dim + x]; },
      set: function (x, y, v) { d[y * dim + x] = v ? 1 : 0; },
      setRegion: function (l, t, w, h, v) { for (var y = t; y < t + h; y++) for (var x = l; x < l + w; x++) d[y * dim + x] = v ? 1 : 0; } };
  }
  // map(i, j) → จุดในภาพ ของกลางโมดูล (i, j)
  // อ่านค่าโมดูล: เสียงข้างมากจาก 5 จุด (กลาง + 4 จุดรอบ ±r) · dx/dy = เลื่อนทั้งตาราง (หน่วยโมดูล)
  function sample(m, dim, map, r, dx, dy) {
    var mat = makeMatrix(dim), W = m.width, H = m.height, rr = r == null ? 0.2 : r;
    dx = dx || 0; dy = dy || 0;
    var O = rr ? [[0, 0], [rr, 0], [-rr, 0], [0, rr], [0, -rr]] : [[0, 0]];
    for (var j = 0; j < dim; j++) for (var i = 0; i < dim; i++) {
      var n = 0;
      for (var o = 0; o < O.length; o++) {
        var p = map(i + 0.5 + dx + O[o][0], j + 0.5 + dy + O[o][1]), x = Math.round(p.x), y = Math.round(p.y);
        if (x >= 0 && y >= 0 && x < W && y < H && m.get(x, y)) n++;
      }
      mat.set(i, j, n * 2 > O.length);
    }
    return mat;
  }
  // ลองถอดรหัสหลายแบบ: อ่าน 5 จุด / จุดเดียว / เลื่อนตารางเล็กน้อย
  var SHIFTS = [[0, 0, 0.2], [0, 0, 0], [0.12, 0, 0.2], [-0.12, 0, 0.2], [0, 0.12, 0.2], [0, -0.12, 0.2]];
  // อ่านจากภาพสีเทาโดยตรง: ค่าเฉลี่ย 5 จุดต่อโมดูล แล้วตัดสินด้วยเกณฑ์เฉพาะที่ (กึ่งกลางระหว่างค่ามืด/สว่างของโมดูลรอบ ๆ 7×7)
  function sampleGray(G, dim, map, dx, dy) {
    var gr = G.g, W = G.w, H = G.h, val = new Float32Array(dim * dim), O = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]];
    for (var j = 0; j < dim; j++) for (var i = 0; i < dim; i++) {
      var s = 0, n = 0;
      for (var o = 0; o < 5; o++) {
        var p = map(i + 0.5 + dx + O[o][0], j + 0.5 + dy + O[o][1]), x = Math.round(p.x), y = Math.round(p.y);
        if (x >= 0 && y >= 0 && x < W && y < H) { s += gr[y * W + x]; n++; }
      }
      val[j * dim + i] = n ? s / n : 255;
    }
    var mat = makeMatrix(dim);
    for (j = 0; j < dim; j++) for (i = 0; i < dim; i++) {
      var lo = 255, hi = 0;
      for (var y2 = Math.max(0, j - 3); y2 <= Math.min(dim - 1, j + 3); y2++) for (var x2 = Math.max(0, i - 3); x2 <= Math.min(dim - 1, i + 3); x2++) {
        var v = val[y2 * dim + x2]; if (v < lo) lo = v; if (v > hi) hi = v;
      }
      mat.set(i, j, val[j * dim + i] < (lo + hi) / 2);
    }
    return mat;
  }
  function decodeMap(I, m, dim, map, G) {
    for (var k = 0; k < SHIFTS.length; k++) {
      var d = decodeMat(I, sample(m, dim, map, SHIFTS[k][2], SHIFTS[k][0], SHIFTS[k][1]));
      if (d) return d;
      if (G) { d = decodeMat(I, sampleGray(G, dim, map, SHIFTS[k][0], SHIFTS[k][1])); if (d) return d; }
    }
    return null;
  }

  var AL_POS = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  // รายการโมดูลตายตัวของ QR ขนาด dim: [i, j, ควรดำ?, น้ำหนัก]
  var FIXED = {};
  function fixedList(dim) {
    if (FIXED[dim]) return FIXED[dim];
    var L = [], x, y;
    for (var i = 8; i < dim - 8; i++) { L.push([i, 6, i % 2 === 0, 2]); L.push([6, i, i % 2 === 0, 2]); }
    function finder(cx, cy) {
      for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) {
        var X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= dim || Y >= dim) continue;
        var dd = Math.max(Math.abs(x), Math.abs(y));
        L.push([X, Y, dd === 4 ? false : dd === 3 ? true : dd === 2 ? false : true, 1]);
      }
    }
    finder(3, 3); finder(dim - 4, 3); finder(3, dim - 4);
    var al = AL_POS[(dim - 17) / 4];
    if (al) al.forEach(function (ay) { al.forEach(function (ax) {
      if ((ax === 6 && ay === 6) || (ax === 6 && ay === al[al.length - 1]) || (ay === 6 && ax === al[al.length - 1])) return;
      for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) L.push([ax + x, ay + y, Math.max(Math.abs(x), Math.abs(y)) !== 1, 2]);
    }); });
    return (FIXED[dim] = L);
  }
  // คะแนน = สัดส่วนจุดที่สีตรงกับส่วนตายตัว · อ่าน 5 จุดต่อโมดูล (กลาง + 4 จุดรอบ) → ตารางต้องตรงกลางโมดูลจริง ไม่ใช่แค่แตะขอบ
  var OFFS = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]];
  function scoreMap(m, dim, map) {
    var L = fixedList(dim), ok = 0, tot = 0, W = m.width, H = m.height;
    for (var k = 0; k < L.length; k++) {
      var e = L[k];
      for (var o = 0; o < 5; o++) {
        var p = map(e[0] + 0.5 + OFFS[o][0], e[1] + 0.5 + OFFS[o][1]), x = Math.round(p.x), y = Math.round(p.y);
        tot += e[3];
        if ((x >= 0 && y >= 0 && x < W && y < H && m.get(x, y)) === e[2]) ok += e[3];
      }
    }
    return ok / tot;
  }
  // ความสม่ำเสมอ: ทุกโมดูล (รวมส่วนข้อมูล) 5 จุดควรเป็นสีเดียวกัน — ตารางที่คร่อมขอบโมดูลจะได้คะแนนต่ำ
  function consistency(m, dim, map) {
    var ok = 0, W = m.width, H = m.height;
    var cnt = 0;
    for (var j = 0; j < dim; j++) for (var i = j & 1; i < dim; i += 2) { // ครึ่งหนึ่งแบบตารางหมากรุก (เร็วขึ้น 2 เท่า)
      var n = 0; cnt++;
      for (var o = 0; o < 5; o++) {
        var p = map(i + 0.5 + OFFS[o][0] * 1.2, j + 0.5 + OFFS[o][1] * 1.2), x = Math.round(p.x), y = Math.round(p.y);
        if (x >= 0 && y >= 0 && x < W && y < H && m.get(x, y)) n++;
      }
      ok += Math.abs(n - 2.5) / 2.5;
    }
    return ok / cnt;
  }
  // ถอดรหัส: ถ้าอ่านไม่ได้ ลองเขียนข้อมูลรูปแบบ (format: ระดับแก้ผิด + mask) ทับทั้ง 32 แบบ
  // เพราะ format อยู่แถว/คอลัมน์ 8 ซึ่งมักอยู่ติดแนวพับ อ่านผิดบ่อย → ใช้ mask ผิดทั้งรหัส
  var FORMATS = null;
  function formats() {
    if (FORMATS) return FORMATS;
    FORMATS = [];
    [1, 0, 3, 2].forEach(function (ec) { for (var mk = 0; mk < 8; mk++) {
      var d = (ec << 3) | mk, v = d << 10, r = v;
      for (var i = 14; i >= 10; i--) if (r & (1 << i)) r ^= 0x537 << (i - 10);
      FORMATS.push((v | r) ^ 0x5412);
    } });
    return FORMATS;
  }
  function withFormat(mat, code) {
    var n = mat.width, t = makeMatrix(n), x, y, k = 14;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) t.set(x, y, mat.get(x, y));
    var a = [];
    for (x = 0; x <= 8; x++) if (x !== 6) a.push([x, 8]);
    for (y = 7; y >= 0; y--) if (y !== 6) a.push([8, y]);
    a.forEach(function (p, i) { t.set(p[0], p[1], (code >> (14 - i)) & 1); });
    var b = [];
    for (y = n - 1; y >= n - 7; y--) b.push([8, y]);
    for (x = n - 8; x < n; x++) b.push([x, 8]);
    b.forEach(function (p, i) { t.set(p[0], p[1], (code >> (14 - i)) & 1); });
    t.set(8, n - 8, true);
    return t;
  }
  function decodeMat(I, mat) {
    var d = I.decode(mat); if (d) return d;
    var F = formats();
    for (var k = 0; k < F.length; k++) { d = I.decode(withFormat(mat, F[k])); if (d) return d; }
    return null;
  }


  // ---------- สมมติฐานแนวพับ ----------
  // near = [{q: มุม 4 จุดในภาพ, s: พิกัดโมดูล 4 จุด}] ×2 · far = finder ที่ 3 · swap: แนวพับขนานแถว (สลับแกน i/j)
  function tryFold(I, m, dim, nearQ, farQ, u, swap, out) {
    function P(i, j) { return swap ? V(j, i) : V(i, j); } // พิกัด (i = ข้ามแนวพับ, j = ตามแนวพับ) → พิกัด QR (x, y)
    var srcN = [], dstN = [];
    nearQ.forEach(function (f) { for (var k = 0; k < 4; k++) { srcN.push(f.s[k]); dstN.push(f.q[k]); } });
    var Hn = fitH(srcN, dstN); if (!Hn) return [];
    function hn(i, j) { var p = P(i, j); return Hn(p.x, p.y); }
    var ver = (dim - 17) / 4, alC = ver >= 2 ? AL_POS[ver][AL_POS[ver].length - 1] + 0.5 : 0; // alignment มุมไกล
    var cands = [];
    for (var f = 7; f <= dim - 7; f += 0.5) {
      // แผ่นไกล: มุม finder ที่ 3 + จุดบนแนวพับ 3 จุด
      var src = [], dst = [], w = [];
      for (var k = 0; k < 4; k++) { src.push(farQ.s[k]); dst.push(farQ.q[k]); w.push(1); }
      [0, dim / 2, dim].forEach(function (j) { var p = P(f, j); src.push(p); dst.push(Hn(p.x, p.y)); w.push(20); }); // ป้ายต่อเนื่อง: แนวพับต้องตรงกันทั้งสองแผ่น
      var Hf = fitH(src, dst, w); if (!Hf) continue;
      if (alC) {
        var fa = findAlignment(m, Hf, alC, alC);
        if (fa) { src.push(V(alC, alC)); dst.push(fa); w.push(3); var H2 = fitH(src, dst, w); if (H2) Hf = H2; }
      }
      var map = (function (ff, hf) { return function (x, y) { return (swap ? y : x) < ff ? Hn(x, y) : hf(x, y); }; })(f, Hf);
      var sc = scoreMap(m, dim, map), mat = null;
      out.tried++;
      cands.push({ f: f, sc: sc, map: map, Hn: Hn, Hf: Hf });
    }
    cands.sort(function (a, b) { return b.sc - a.sc; });
    if (root.BENT_DEBUG) console.log('fold dim', dim, 'swap', swap, cands.slice(0, 3).map(function (c) { return c.f + ':' + c.sc.toFixed(3); }).join(' '));
    return cands.slice(0, 3).map(function (c) { c.dim = dim; c.swap = swap; c.farQ = farQ; return c; });
  }

  // ---------- ผิวโค้ง (ป้ายงอรอบมุมมน / ป่อง) ----------
  // แนวที่ขนานกับแกนงอ (คอลัมน์ในพิกัด i,j) ยังเป็นเส้นตรงในภาพ · ตามคอลัมน์ระยะโมดูลเป็นแบบ perspective:
  //   P(i, j) = T(i) + u(i)·L(i)·s / (1 + g(i)·s),  s = j − 6.5,  T(i) = จุดบนแถว timing
  // ค่า u/L/g รู้แน่ที่ 3 คอลัมน์: แนวพับ (จากแผ่นใกล้) · คอลัมน์ alignment (finder ไกล + alignment) · ขอบไกล (finder ไกล) → ระหว่างนั้นเฉลี่ยเชิงเส้น
  function colFit(T, pa, sa, pb, sb) {
    var uu = unit(sub(pb, pa)), da = dot(sub(pa, T), uu), db = dot(sub(pb, T), uu);
    if (Math.abs(db - da) < 1e-6 || !sa || !sb) return null;
    var g = ((sb / sa) * da - db) / (sb * (db - da)), L = da * (1 + g * sa) / sa;
    if (!isFinite(g) || !isFinite(L) || L <= 0 || Math.abs(g) > 0.08) return null;
    return { a: Math.atan2(uu.y, uu.x), L: L, g: g };
  }
  function knotPar(K, i) {
    var k = 0;
    if (i <= K[0].i) return K[0].p;
    while (k < K.length - 2 && i > K[k + 1].i) k++;
    var A = K[k].p, B = K[k + 1].p, t = Math.min(1.5, (i - K[k].i) / (K[k + 1].i - K[k].i));
    var da = B.a - A.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    return { a: A.a + da * t, L: A.L + (B.L - A.L) * t, g: A.g + (B.g - A.g) * t };
  }
  // y ≈ c0 + c1·x + c2·x² (ถ่วงน้ำหนัก)
  function polyfit2(xs, ys, ws) {
    var S = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (var n = 0; n < xs.length; n++) {
      var r = [1, xs[n], xs[n] * xs[n]], w = ws[n];
      for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) S[i][j] += w * r[i] * r[j]; S[i][3] += w * r[i] * ys[n]; }
    }
    for (i = 0; i < 3; i++) {
      var p = i; for (j = i + 1; j < 3; j++) if (Math.abs(S[j][i]) > Math.abs(S[p][i])) p = j;
      var t = S[i]; S[i] = S[p]; S[p] = t; if (Math.abs(S[i][i]) < 1e-12) return null;
      for (j = 0; j < 3; j++) if (j !== i) { var fc = S[j][i] / S[i][i]; for (var k = i; k < 4; k++) S[j][k] -= fc * S[i][k]; }
    }
    return [S[0][3] / S[0][0], S[1][3] / S[1][1], S[2][3] / S[2][2]];
  }
  function ruledMap(dim, swap, Hn, f, Tpts, knots) {
    function P(i, j) { return swap ? V(j, i) : V(i, j); }
    function T(i) { // แถว timing ที่ i ใด ๆ (เชิงเส้นระหว่างกลางโมดูล)
      var x = i - 0.5, k = Math.max(0, Math.min(dim - 2, Math.floor(x))), t = x - k;
      return V(Tpts[k].x + (Tpts[k + 1].x - Tpts[k].x) * t, Tpts[k].y + (Tpts[k + 1].y - Tpts[k].y) * t);
    }
    function par(i) {
      var K = knots, k = 0;
      if (i <= K[0].i) return K[0].p;
      while (k < K.length - 2 && i > K[k + 1].i) k++;
      var A = K[k].p, B = K[k + 1].p, t = Math.min(1.5, (i - K[k].i) / (K[k + 1].i - K[k].i));
      var da = B.a - A.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      return { a: A.a + da * t, L: A.L + (B.L - A.L) * t, g: A.g + (B.g - A.g) * t };
    }
    return function (x, y) {
      var i = swap ? y : x, j = swap ? x : y;
      if (i < f) return Hn(x, y);
      var q = par(i), t0 = T(i), sj = j - 6.5, k = q.L * sj / (1 + q.g * sj);
      return V(t0.x + Math.cos(q.a) * k, t0.y + Math.sin(q.a) * k);
    };
  }
  // ไล่แถว timing (j = 6.5) ตามเส้นโค้งที่คาดไว้ แล้วเลื่อนขึ้นลง (dj ที่สองปลาย) หาเส้นที่ขาวดำสลับครบจำนวนและสม่ำเสมอที่สุด
  // → จุดกลางของแต่ละช่วง = ตำแหน่งจริงของโมดูล 7..dim-8 (แก้การคลาดครึ่งโมดูลได้)
  function traceRow(m, dim, map, swap) {
    function at(i, j) { var p = swap ? map(j, i) : map(i, j); return p; }
    var best = null, nIn = dim - 14, W = m.width, H = m.height;
    for (var d0 = -0.8; d0 <= 0.81; d0 += 0.2) for (var d1 = -0.8; d1 <= 0.81; d1 += 0.2) {
      var runs = [], cur = null;
      for (var i = 3.5; i <= dim - 3.5 + 1e-9; i += 0.05) {
        var t = (i - 3.5) / (dim - 7), p = at(i, 6.5 + d0 + (d1 - d0) * t), x = Math.round(p.x), y = Math.round(p.y);
        var b = x >= 0 && y >= 0 && x < W && y < H && m.get(x, y);
        if (cur && cur.k === b) cur.e = i; else { cur = { k: b, s: i, e: i }; runs.push(cur); }
      }
      for (var r = 1; r < runs.length - 1; r++) if (runs[r].e - runs[r].s < 0.25) { runs[r - 1].e = runs[r + 1].e; runs.splice(r, 2); r--; }
      if (runs.length !== nIn + 2 || !runs[0].k || !runs[runs.length - 1].k) continue;
      var inner = runs.slice(1, -1), dev = 0;
      inner.forEach(function (q, k) { var w = q.e - q.s + 0.05; dev += Math.abs(w - 1) + Math.abs((q.s + q.e) / 2 - (7.5 + k)) * 0.5; });
      dev += Math.abs(runs[0].e - 7) + Math.abs(runs[runs.length - 1].s - (dim - 7));
      if (!best || dev < best.dev) best = { dev: dev, inner: inner, d0: d0, d1: d1 };
    }
    if (!best) return null;
    var T = [];
    for (var k = 0; k < dim; k++) {
      var ii = k + 0.5;
      if (k >= 7 && k <= dim - 8) { var q = best.inner[k - 7]; ii = (q.s + q.e + 0.05) / 2; }
      var tt = (ii - 3.5) / (dim - 7); T.push(at(ii, 6.5 + best.d0 + (best.d1 - best.d0) * tt));
    }
    return { T: T, dev: best.dev };
  }
  function tryRuled(I, m, dim, c, swap, farQ, u, out) {
    function P(i, j) { return swap ? V(j, i) : V(i, j); }
    var ver = (dim - 17) / 4; if (ver < 2) return null;
    var alC = AL_POS[ver][AL_POS[ver].length - 1] + 0.5, f = c.f, Hn = c.Hn;
    function hn(i, j) { var p = P(i, j); return Hn(p.x, p.y); }
    var Hc = fitH(farQ.s, farQ.q); if (!Hc) return null;
    function hc(i, j) { var p = P(i, j); return Hc(p.x, p.y); }
    // แถว timing จากผลที่ดีที่สุดก่อนหน้า
    var Tpts = []; for (var i = 0; i < dim; i++) { var pq = P(i + 0.5, 6.5); Tpts.push(c.map(pq.x, pq.y)); }
    var tr0 = traceRow(m, dim, c.map, swap);
    if (root.BENT_DEBUG) console.log('traceRow', tr0 && tr0.dev.toFixed(2));
    if (tr0) Tpts = tr0.T;
    // คอลัมน์แนวพับ
    // ใต้ finder ไกล (คอลัมน์ dim-7..dim-1) ใช้ตำแหน่งจากมุม finder เอง (แม่นกว่าการประมาณครั้งแรก)
    for (var kq = dim - 7; kq < dim; kq++) Tpts[kq] = hc(kq + 0.5, 6.5);
    var kf = colFit(hn(f, 6.5), hn(f, 0), -6.5, hn(f, alC), alC - 6.5); if (!kf) return null;
    // หา alignment: เริ่มจากค่าที่คาดด้วยแผ่นไกล (c.map) แล้วค้นรอบ ๆ
    var alPt = findAlignment(m, function (x, y) { return c.map(x, y); }, alC, alC);
    if (root.BENT_DEBUG) console.log('ruled al', alPt && [alPt.x | 0, alPt.y | 0]);
    if (!alPt) return null;
    var T0 = Tpts[Math.floor(alC)];
    var ka = colFit(T0, hc(alC, 0), -6.5, alPt, alC - 6.5); if (!ka) return null;
    var ie = dim - 0.5, Te = Tpts[dim - 1], de0 = dot(sub(hc(ie, 0), Te), V(Math.cos(ka.a), Math.sin(ka.a)));
    var ue = unit(sub(hc(ie, 7), hc(ie, 0))), ge = ka.g;
    var ke = { a: Math.atan2(ue.y, ue.x), L: Math.abs(dot(sub(hc(ie, 0), Te), ue)) * (1 - ge * 6.5) / 6.5, g: ge };
    // ปรับละเอียด: มุมแผ่นใกล้ 4 จุด (ในภาพ) + ค่าคอลัมน์ที่ alignment/ขอบไกล → คะแนนส่วนตายตัวสูงสุด
    var Sn = [P(0, 0), P(f, 0), P(f, dim), P(0, dim)];
    var kfi = colFit(hn(f, 6.5), hn(f, 0), -6.5, hn(f, alC), alC - 6.5);
    function mix(A, B, t) { var da = B.a - A.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; return { a: A.a + da * t, L: A.L + (B.L - A.L) * t, g: A.g + (B.g - A.g) * t }; }
    var Kinit = [{ i: f, p: kfi }, { i: alC, p: ka }, { i: ie, p: ke }];
    // ตำแหน่งคอลัมน์ควบคุม: 3 จุดระหว่างแนวพับ–alignment · คอลัมน์ alignment · กลางทาง · ขอบไกล
    var KPOS = [f + (alC - f) / 4, f + (alC - f) / 2, f + 3 * (alC - f) / 4, alC, (alC + ie) / 2, ie], KAL = 3;
    var st0 = { n: Sn.map(function (p) { return Hn(p.x, p.y); }), c: [0, 0, 0, 0], km: KPOS.map(function (x) { return knotPar(Kinit, x); }) };
    function build(st) {
      var hn2 = fitH(Sn, st.n); if (!hn2) return null;
      var h2 = function (i, j) { var p = P(i, j); return hn2(p.x, p.y); };
      var kf2 = colFit(h2(f, 6.5), h2(f, 0), -6.5, h2(f, alC), alC - 6.5); if (!kf2) return null;
      // แถว timing ฝั่งไกล + ค่าแก้แบบโค้งเรียบ (เป็นศูนย์ที่แนวพับ): δ(t) = t·(c1 + c2·t), t = (i − f)/(dim − f)
      var tp = Tpts.map(function (p0, ii) {
        var t = (ii + 0.5 - f) / (dim - f); if (t <= 0) return p0;
        return V(p0.x + t * (st.c[0] + st.c[2] * t) * u, p0.y + t * (st.c[1] + st.c[3] * t) * u);
      });
      return ruledMap(dim, swap, hn2, f, tp, [{ i: f, p: kf2 }].concat(st.km.map(function (q, k) { return { i: KPOS[k], p: q }; })));
    }
    function evalS(st) { var mp = build(st); if (!mp) return null; out.tried++; return { sc: scoreMap(m, dim, mp) * 0.6 + consistency(m, dim, mp) * 0.4, map: mp, st: st }; }
    // ปรับรายคอลัมน์: แต่ละคอลัมน์ฝั่งไกลหา (ทิศ, ระยะ, perspective) ที่ทำให้ทุกโมดูลในคอลัมน์ "สีเดียวทั้งช่อง" มากที่สุด
    // แล้วฟิตเส้นโค้งกำลังสองผ่านค่าที่ได้ (ถ่วงน้ำหนักคอลัมน์ที่มีทั้งดำและขาว) → ใช้เป็นจุดตั้งต้นของคอลัมน์กลาง
    (function () {
      var K0 = Kinit;
      var xs = [], ys = [[], [], []], ws = [], W = m.width, H = m.height, O = [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]];
      for (var ci = Math.ceil(f); ci < dim; ci++) {
        var ic = ci + 0.5, q0 = knotPar(K0, ic), T0 = Tpts[ci], rv = sub(Tpts[Math.min(dim - 1, ci + 1)], Tpts[Math.max(0, ci - 1)]);
        rv = V(rv.x / 2, rv.y / 2);
        var bestC = null;
        for (var da = -0.06; da <= 0.061; da += 0.02) for (var dl = -0.12; dl <= 0.121; dl += 0.04) for (var dg = -0.012; dg <= 0.0121; dg += 0.004) {
          var a = q0.a + da, L = q0.L * (1 + dl), g = q0.g + dg, ca = Math.cos(a), sa = Math.sin(a), sc = 0, blk = 0;
          for (var j = 0; j < dim; j++) {
            var sj = j + 0.5 - 6.5, den = 1 + g * sj; if (den <= 0.2) { sc = -1e9; break; }
            var k = L * sj / den, dk = L / (den * den), bx = T0.x + ca * k, by = T0.y + sa * k, n = 0;
            for (var o = 0; o < 5; o++) {
              var x = Math.round(bx + ca * dk * O[o][1] + rv.x * O[o][0]), y = Math.round(by + sa * dk * O[o][1] + rv.y * O[o][0]);
              if (x >= 0 && y >= 0 && x < W && y < H && m.get(x, y)) n++;
            }
            sc += Math.abs(n - 2.5) / 2.5; if (n >= 3) blk++;
          }
          if (!bestC || sc > bestC.sc) bestC = { sc: sc, a: a, L: L, g: g, blk: blk };
        }
        var pb = bestC.blk / dim;
        xs.push(ic); ys[0].push(bestC.a); ys[1].push(bestC.L); ys[2].push(bestC.g); ws.push(pb * (1 - pb) + 0.02);
      }
      if (xs.length < 5) return;
      var fit = ys.map(function (y) { return polyfit2(xs, y, ws); });
      if (fit.some(function (c) { return !c; })) return;
      function ev(c, x) { return c[0] + c[1] * x + c[2] * x * x; }
      // คอลัมน์ alignment ใช้ค่าจาก alignment จริง (หลักฐานแข็ง) · ที่เหลือจากเส้นโค้งที่ฟิต
      st0.km = KPOS.map(function (x2, k2) { return k2 === KAL ? ka : { a: ev(fit[0], x2), L: ev(fit[1], x2), g: ev(fit[2], x2) }; });
    })();
    var best = evalS(st0); if (!best) return null;
    if (root.BENT_DEBUG) console.log('ruled score', best.sc.toFixed(3));
    [0.5, 0.25, 0.12].forEach(function (stp) {
      var moved = true, guard = 0;
      while (moved && guard++ < 8) {
        moved = false;
        var tries = [];
        for (var k = 0; k < 4; k++) for (var ax = 0; ax < 2; ax++) for (var sg = -1; sg <= 1; sg += 2) tries.push(['n', k, ax, sg]);
        for (var ci2 = 0; ci2 < 4; ci2++) for (var sg2 = -1; sg2 <= 1; sg2 += 2) tries.push(['c', ci2, 0, sg2]);
        for (var kk = 0; kk < best.st.km.length; kk++) ['a', 'L', 'g'].forEach(function (fd) { for (var sg = -1; sg <= 1; sg += 2) tries.push(['km', fd, kk, sg]); });
        for (var t = 0; t < tries.length; t++) {
          var tr = tries[t], st = { n: best.st.n.slice(), c: best.st.c.slice(), km: best.st.km.slice() };
          if (tr[0] === 'km') { var oq = Object.assign({}, st.km[tr[2]]); oq[tr[1]] += tr[3] * stp * (tr[1] === 'a' ? 0.03 : tr[1] === 'L' ? 0.05 * oq.L : 0.004); st.km[tr[2]] = oq; }
          else if (tr[0] === 'c') st.c[tr[1]] += tr[3] * stp * 1.5;
          else if (tr[0] === 'n') { var d = tr[3] * stp * u, p0 = st.n[tr[1]]; st.n[tr[1]] = tr[2] ? V(p0.x, p0.y + d) : V(p0.x + d, p0.y); }
          else {
            var o = Object.assign({}, st[tr[0]]);
            o[tr[1]] += tr[3] * stp * (tr[1] === 'a' ? 0.03 : tr[1] === 'L' ? 0.05 * o.L : 0.004);
            st[tr[0]] = o;
          }
          var r = evalS(st);
          if (r && r.sc > best.sc + 1e-9) { best = r; moved = true; }
        }
      }
    });
    if (root.BENT_DEBUG) console.log('ruled refined', best.sc.toFixed(3));
    var mat = sample(m, dim, best.map), dec = decodeMap(I, m, dim, best.map, curG);
    if (root.BENT_DEBUG) root.BENT_BEST = (root.BENT_BEST || []).concat([{ dim: dim, swap: swap, f: f, sc: best.sc + 1, map: best.map, mat: mat }]);
    return dec ? { data: dec.text, version: dec.version, ruled: true, score: best.sc } : null;
  }

  function tryTriple(I, m, TL, TR, BL, out) {
    var ax = unit(sub(TR, TL)), ay = unit(sub(BL, TL));
    var qTL = finderQuad(m, TL, TL.u), qTR = finderQuad(m, TR, TR.u), qBL = finderQuad(m, BL, BL.u);
    if (root.BENT_DEBUG) console.log('quads', !!qTL, !!qTR, !!qBL);
    if (!qTL || !qTR || !qBL) return null;
    // ขนาดโมดูลจากกรอบ finder → ประมาณจำนวนโมดูล
    function side(q) { return (len(sub(q[0], q[1])) + len(sub(q[1], q[2])) + len(sub(q[2], q[3])) + len(sub(q[3], q[0]))) / 28; }
    var uTL = side(qTL), uTR = side(qTR), uBL = side(qBL), u = (uTL + uTR + uBL) / 3;
    var estX = len(sub(TR, TL)) / ((uTL + uTR) / 2) + 7, estY = len(sub(BL, TL)) / ((uTL + uBL) / 2) + 7;
    var dims = [];
    [estX, estY].forEach(function (e) {
      var v0 = Math.round((e - 17) / 4);
      for (var dv = -1; dv <= 1; dv++) { var d = 17 + 4 * (v0 + dv); if (d >= 21 && d <= 57 && dims.indexOf(d) < 0) dims.push(d); }
    });
    var all = [];
    for (var di = 0; di < dims.length; di++) {
      var dim = dims[di];
      var sTL = labelQuad(qTL, TL, ax, ay, 0, 0), sTR = labelQuad(qTR, TR, ax, ay, dim - 7, 0), sBL = labelQuad(qBL, BL, ax, ay, 0, dim - 7);
      if (!sTL || !sTR || !sBL) continue;
      var fTL = { q: qTL, s: sTL }, fTR = { q: qTR, s: sTR }, fBL = { q: qBL, s: sBL };
      // แนวพับขนานคอลัมน์: TL+BL อยู่แผ่นเดียวกัน · แนวพับขนานแถว: TL+TR อยู่แผ่นเดียวกัน
      all = all.concat(tryFold(I, m, dim, [fTL, fBL], fTR, u, false, out), tryFold(I, m, dim, [fTL, fTR], fBL, u, true, out));
    }
    // เรียงผู้สมัครทุกขนาด/ทุกแนว ตามคะแนน แล้วทำขั้นที่แพงกับไม่กี่อันดับแรก
    all.sort(function (a, b) { return b.sc - a.sc; });
    if (root.BENT_DEBUG) console.log('top', all.slice(0, 4).map(function (c) { return c.dim + (c.swap ? 'r' : 'c') + '@' + c.f + ':' + c.sc.toFixed(3); }).join(' '));
    // ลองไม่เกิน 3 อันดับแรก (ตำแหน่งแนวพับต่างกันครึ่งโมดูลก็ให้ผลต่างกันได้)
    var picked = [];
    for (var pi = 0; pi < all.length && picked.length < 3; pi++) {
      var cc = all[pi]; if (cc.sc < 0.7) break;
      if (picked.some(function (o) { return o.dim === cc.dim && o.swap === cc.swap && o.f === cc.f; })) continue;
      picked.push(cc);
    }
    for (var ci = 0; ci < picked.length; ci++) {
      var c = picked[ci];
      c.mat = sample(m, c.dim, c.map);
      var dec = I.decode(c.mat);
      if (dec) return { data: dec.text, version: dec.version, fold: c.f, swap: c.swap, score: c.sc };
      var rr = tryRuled(I, m, c.dim, c, c.swap, c.farQ, u, out);
      if (rr) { rr.fold = c.f; rr.swap = c.swap; return rr; }
      if (root.BENT_DEBUG) root.BENT_BEST = (root.BENT_BEST || []).concat([{ dim: c.dim, swap: c.swap, f: c.f, sc: c.sc, map: c.map, mat: c.mat }]);
    }
    return null;
  }

  var curG = null; // ภาพเทาของเฟรมที่กำลังถอด (ใช้ตอนอ่านค่าแบบ threshold เฉพาะที่)
  function decodeBent(jsQR, rgba, W, H) {
    var I = jsQR._i, find = root.findQRFinders || (typeof globalThis !== 'undefined' && globalThis.findQRFinders);
    if (!I || !find) return { data: null };
    var bin = I.binarize(rgba, W, H, true), m = bin.binarized, out = { tried: 0 };
    var gr = new Uint8Array(W * H); for (var k = 0, q = 0; k < W * H; k++, q += 4) gr[k] = (rgba[q] * 77 + rgba[q + 1] * 150 + rgba[q + 2] * 29) >> 8;
    curG = { g: gr, w: W, h: H };
    var fs = find(m).slice(0, 5);
    for (var a = 0; a < fs.length; a++) for (var b = 0; b < fs.length; b++) for (var c = 0; c < fs.length; c++) {
      if (a === b || a === c || b === c) continue;
      var TL = fs[a], TR = fs[b], BL = fs[c], ex = sub(TR, TL), ey = sub(BL, TL);
      if (ex.x * ey.y - ex.y * ey.x <= 0) continue; // QR ไม่กลับด้านแบบกระจก
      var cos = dot(ex, ey) / (len(ex) * len(ey)); if (Math.abs(cos) > 0.6) continue;
      var rr = len(ex) / len(ey); if (rr < 0.4 || rr > 2.5) continue;
      var r = tryTriple(I, m, TL, TR, BL, out);
      if (r) { r.tried = out.tried; return r; }
    }
    return { data: null, tried: out.tried };
  }
  root.decodeBentQR = decodeBent;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : module.exports);
