// อ่าน QR ที่สี่เหลี่ยมมุม (finder) หาย/ขาด 1 มุม: หา finder ที่สมบูรณ์ 2 มุม → เดาตำแหน่งมุมที่ 3 → อ่านตาราง → ให้ Reed-Solomon กู้ส่วนที่ขาด
// ใช้ส่วนภายในของ jsQR (binarize / extract / decode)
(function (root) {
  function findFinders(m) {
    var W = m.width, H = m.height, cands = [];
    function runsOK(r) {
      var tot = r[0] + r[1] + r[2] + r[3] + r[4]; if (tot < 7) return 0;
      var u = tot / 7, v = u * 0.7;
      return Math.abs(r[0] - u) < v && Math.abs(r[1] - u) < v && Math.abs(r[2] - 3 * u) < 3 * v && Math.abs(r[3] - u) < v && Math.abs(r[4] - u) < v ? u : 0;
    }
    // ตรวจแนวตั้งที่ x ผ่านจุด cy
    function crossV(cx, cy, u) {
      var r = [0, 0, 0, 0, 0], y = cy;
      while (y >= 0 && m.get(cx, y)) { r[2]++; y--; }
      while (y >= 0 && !m.get(cx, y)) { r[1]++; y--; }
      while (y >= 0 && m.get(cx, y)) { r[0]++; y--; }
      var top = y + 1; y = cy + 1;
      while (y < H && m.get(cx, y)) { r[2]++; y++; }
      while (y < H && !m.get(cx, y)) { r[3]++; y++; }
      while (y < H && m.get(cx, y)) { r[4]++; y++; }
      var uu = runsOK(r); if (!uu || Math.abs(uu - u) > u * 0.6) return null;
      return { y: top + r[0] + r[1] + r[2] / 2, u: uu };
    }
    function crossH(cx, cy, u) {
      var r = [0, 0, 0, 0, 0], x = cx;
      while (x >= 0 && m.get(x, cy)) { r[2]++; x--; }
      while (x >= 0 && !m.get(x, cy)) { r[1]++; x--; }
      while (x >= 0 && m.get(x, cy)) { r[0]++; x--; }
      var left = x + 1; x = cx + 1;
      while (x < W && m.get(x, cy)) { r[2]++; x++; }
      while (x < W && !m.get(x, cy)) { r[3]++; x++; }
      while (x < W && m.get(x, cy)) { r[4]++; x++; }
      var uu = runsOK(r); if (!uu || Math.abs(uu - u) > u * 0.6) return null;
      return { x: left + r[0] + r[1] + r[2] / 2, u: uu };
    }
    for (var y = 0; y < H; y += 2) {
      var runs = [], cur = m.get(0, y), len = 0, starts = [];
      for (var x = 0; x <= W; x++) {
        var b = x < W ? m.get(x, y) : !cur;
        if (b === cur) { len++; continue; }
        runs.push({ black: cur, len: len, end: x }); cur = b; len = 1;
      }
      for (var i = 0; i + 4 < runs.length; i++) {
        if (!runs[i].black) continue;
        var r = [runs[i].len, runs[i + 1].len, runs[i + 2].len, runs[i + 3].len, runs[i + 4].len];
        var u = runsOK(r); if (!u) continue;
        var cx = Math.round(runs[i + 2].end - runs[i + 2].len / 2);
        var v = crossV(cx, y, u); if (!v) continue;
        var h = crossH(cx, Math.round(v.y), u); if (!h) continue;
        var v2 = crossV(Math.round(h.x), Math.round(v.y), u); if (!v2) continue;
        cands.push({ x: h.x, y: v2.y, u: (u + v.u + h.u + v2.u) / 4 });
      }
    }
    // รวมจุดที่ซ้อนกัน
    var cl = [];
    cands.forEach(function (c) {
      var g = cl.find(function (k) { return Math.hypot(k.x - c.x, k.y - c.y) < k.u * 3; });
      if (g) { g.sx += c.x; g.sy += c.y; g.su += c.u; g.n++; g.x = g.sx / g.n; g.y = g.sy / g.n; g.u = g.su / g.n; }
      else cl.push({ x: c.x, y: c.y, u: c.u, sx: c.x, sy: c.y, su: c.u, n: 1 });
    });
    return cl.filter(function (k) { return k.n >= 2; }).sort(function (a, b) { return b.n - a.n; });
  }


  var MOD = function (dim) { return [{ x: 3.5, y: 3.5 }, { x: dim - 3.5, y: 3.5 }, { x: 3.5, y: dim - 3.5 }]; };
  // affine จาก 3 คู่จุด (พิกัดโมดูล → พิกัดภาพ)
  function affine3(src, dst) {
    var a = src[0], b = src[1], c = src[2];
    var det = a.x * (b.y - c.y) - a.y * (b.x - c.x) + (b.x * c.y - c.x * b.y);
    if (Math.abs(det) < 1e-9) return null;
    function solve(v0, v1, v2) {
      return [(v0 * (b.y - c.y) - a.y * (v1 - v2) + (v1 * c.y - v2 * b.y)) / det,
              (a.x * (v1 - v2) - v0 * (b.x - c.x) + (b.x * v2 - c.x * v1)) / det,
              (a.x * (b.y * v2 - c.y * v1) - a.y * (b.x * v2 - c.x * v1) + v0 * (b.x * c.y - c.x * b.y)) / det];
    }
    var X = solve(dst[0].x, dst[1].x, dst[2].x), Y = solve(dst[0].y, dst[1].y, dst[2].y);
    return function (p) { return { x: X[0] * p.x + X[1] * p.y + X[2], y: Y[0] * p.x + Y[1] * p.y + Y[2] }; };
  }
  // หา alignment pattern (ดำ-ขาว-ดำ-ขาว-ดำ 1:1:1:1:1) รอบจุดที่คาด
  function findAlignment(m, c, u, R) {
    var best = null, x0 = Math.max(0, Math.floor(c.x - R)), x1 = Math.min(m.width - 1, Math.ceil(c.x + R));
    var y0 = Math.max(0, Math.floor(c.y - R)), y1 = Math.min(m.height - 1, Math.ceil(c.y + R));
    function ok(r) { var t = r[0] + r[1] + r[2] + r[3] + r[4], uu = t / 5; if (Math.abs(uu - u) > u * 0.5) return 0;
      for (var i = 0; i < 5; i++) if (Math.abs(r[i] - uu) > uu * 0.75) return 0; return uu; }
    function vcheck(x, y) {
      var r = [0, 0, 0, 0, 0], yy = y;
      while (yy >= 0 && m.get(x, yy)) { r[2]++; yy--; } while (yy >= 0 && !m.get(x, yy)) { r[1]++; yy--; } while (yy >= 0 && m.get(x, yy)) { r[0]++; yy--; }
      var top = yy + 1; yy = y + 1;
      while (yy < m.height && m.get(x, yy)) { r[2]++; yy++; } while (yy < m.height && !m.get(x, yy)) { r[3]++; yy++; } while (yy < m.height && m.get(x, yy)) { r[4]++; yy++; }
      return ok(r) ? top + r[0] + r[1] + r[2] / 2 : null;
    }
    for (var y = y0; y <= y1; y++) {
      var runs = [], cur = m.get(x0 - 1 < 0 ? 0 : x0, y), len = 0, st = x0;
      for (var x = x0; x <= x1 + 1; x++) {
        var b = x <= x1 ? m.get(x, y) : !cur;
        if (b === cur) { len++; continue; }
        runs.push({ k: cur, len: len, end: x }); cur = b; len = 1;
      }
      for (var i = 0; i + 4 < runs.length; i++) {
        if (!runs[i].k) continue;
        var rr = [runs[i].len, runs[i + 1].len, runs[i + 2].len, runs[i + 3].len, runs[i + 4].len];
        if (!ok(rr)) continue;
        var cx = runs[i + 2].end - runs[i + 2].len / 2, cy = vcheck(Math.round(cx), y);
        if (cy == null) continue;
        var dist = Math.hypot(cx - c.x, cy - c.y);
        if (!best || dist < best.d) best = { x: cx, y: cy, d: dist };
      }
    }
    return best;
  }

  // ให้คะแนนตารางที่อ่านได้: ส่วนตายตัวของ QR ตรงกี่ช่อง (0–1)
  function fixedScore(mat, dim) {
    var ok = 0, tot = 0, x, y;
    function chk(x, y, v) { tot++; if (mat.get(x, y) === v) ok++; }
    for (var i = 8; i < dim - 8; i++) { chk(i, 6, i % 2 === 0); chk(6, i, i % 2 === 0); }
    function finder(cx, cy) {
      for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) {
        var X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= dim || Y >= dim) continue;
        var d = Math.max(Math.abs(x), Math.abs(y));
        chk(X, Y, d === 4 ? false : d === 3 ? true : d === 2 ? false : true);
      }
    }
    finder(3, 3); finder(dim - 4, 3); finder(3, dim - 4);
    if (dim > 21) for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) {
      var dd = Math.max(Math.abs(x), Math.abs(y)); chk(dim - 7 + x, dim - 7 + y, dd !== 1);
    }
    return ok / tot;
  }
  function climb(m, p, fake, als, dim, u, tStarts) {
    var al = als[0];
    var I = root.__jsQR._i, n = 0;
    function score(pp, aa) {
      n++;
      return fixedScore(I.extract(m, { topLeft: pp[0], topRight: pp[1], bottomLeft: pp[2], alignmentPattern: aa, dimension: dim }).matrix, dim);
    }
    var cur = { p: p.slice(), al: { x: al.x, y: al.y } }, cs = score(cur.p, cur.al);
    // ค้นหยาบก่อน: ขยับจุดที่เดา ±3 โมดูล (กันติดค่าเฉพาะที่)
    als.forEach(function (a0) { (tStarts || [p[fake]]).forEach(function (t0) {
      for (var gx = -3; gx <= 3; gx++) for (var gy = -3; gy <= 3; gy++) {
        var gp = p.slice(); gp[fake] = { x: t0.x + gx * u, y: t0.y + gy * u };
        var gs = score(gp, a0); if (gs > cs) { cs = gs; cur = { p: gp, al: { x: a0.x, y: a0.y } }; }
      }
    }); });
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    [1, 0.5, 0.25].forEach(function (step) {
      var moved = true, guard = 0;
      while (moved && guard++ < 12) {
        moved = false;
        for (var w = 0; w < 2; w++) for (var di = 0; di < dirs.length; di++) {
          var np = cur.p.slice(), na = { x: cur.al.x, y: cur.al.y }, ddx = dirs[di][0] * step * u, ddy = dirs[di][1] * step * u;
          if (w === 0) np[fake] = { x: np[fake].x + ddx, y: np[fake].y + ddy }; else { na.x += ddx; na.y += ddy; }
          var sc = score(np, na);
          if (sc > cs + 1e-9) { cs = sc; cur = { p: np, al: na }; moved = true; }
        }
      }
    });
    return { p: cur.p, al: cur.al, score: cs, n: n };
  }

  // ลองอ่านด้วยรูปทรงหนึ่ง: pts = [TL, TR, BL], fake = index ของจุดที่เดาขึ้น
  function tryGeom(m, pts, fake, dim, u) {
    var I = root.__jsQR._i, mod = MOD(dim), alM = { x: dim - 6.5, y: dim - 6.5 }, n = 0;
    function attempt(p, al) {
      n++;
      var loc = { topLeft: p[0], topRight: p[1], bottomLeft: p[2], alignmentPattern: al, dimension: dim };
      var dec = I.decode(I.extract(m, loc).matrix);
      return dec ? { dec: dec, loc: loc } : null;
    }
    var fwd = affine3(mod, pts); if (!fwd) return { tried: 0 };
    var al0 = fwd(alM), r = attempt(pts, al0);
    if (r) { r.tried = n; return r; }
    // หา alignment จริงในภาพ แล้วคำนวณจุดที่เดาใหม่จาก 2 จุดจริง + alignment
    var alF = findAlignment(m, al0, u, u * 5), al = alF || al0;
    var srcM = [], dstI = [];
    for (var i = 0; i < 3; i++) if (i !== fake) { srcM.push(mod[i]); dstI.push(pts[i]); }
    srcM.push(alM); dstI.push(al);
    var f2 = affine3(srcM, dstI); if (!f2) return { tried: n };
    var p2 = pts.slice(); p2[fake] = f2(mod[fake]);
    r = attempt(p2, al); if (r) { r.tried = n; return r; }
    // ปรับรูปทรงให้รูปแบบตายตัวของ QR (เส้น timing / มุม / alignment) ตรงที่สุด แล้วค่อยถอดรหัส
    var best = climb(m, p2, fake, alF ? [alF, al0] : [al0], dim, u, [p2[fake], pts[fake]]);
    n += best.n;
    r = attempt(best.p, best.al); if (r) { r.tried = n; return r; }
    return { tried: n };
  }


  // ===== ป้ายที่ QR พิมพ์ตกขอบ (แถว/คอลัมน์ริมหาย → สี่เหลี่ยมมุมขาดขอบ 2 มุม) =====
  // หา "แกนทึบ 3×3" กลางสี่เหลี่ยมมุมแทน (แกนยังอยู่แม้ขอบนอกหาย) → ได้ 3 มุม → อ่านตาราง → เติมส่วนตายตัว (มุม/เส้น timing) ให้ครบ → Reed-Solomon กู้ข้อมูลที่หาย
  function findCores(m) {
    var W = m.width, H = m.height, lab = new Int32Array(W * H), stack = new Int32Array(W * H), out = [], id = 0;
    for (var p0 = 0; p0 < W * H; p0++) {
      if (lab[p0] || !m.data[p0]) continue;
      id++; var sp = 0, x0 = W, x1 = -1, y0 = H, y1 = -1, area = 0;
      stack[sp++] = p0; lab[p0] = id;
      while (sp) {
        var q = stack[--sp], qx = q % W, qy = (q - qx) / W; area++;
        if (qx < x0) x0 = qx; if (qx > x1) x1 = qx; if (qy < y0) y0 = qy; if (qy > y1) y1 = qy;
        if (qx > 0 && !lab[q - 1] && m.data[q - 1]) { lab[q - 1] = id; stack[sp++] = q - 1; }
        if (qx < W - 1 && !lab[q + 1] && m.data[q + 1]) { lab[q + 1] = id; stack[sp++] = q + 1; }
        if (qy > 0 && !lab[q - W] && m.data[q - W]) { lab[q - W] = id; stack[sp++] = q - W; }
        if (qy < H - 1 && !lab[q + W] && m.data[q + W]) { lab[q + W] = id; stack[sp++] = q + W; }
      }
      var w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (w < 6 || h < 6 || w > W / 4 || h > H / 4 || w / h < 0.7 || w / h > 1.43 || area < 0.8 * w * h) continue;
      var u = (w + h) / 6, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, light = 0, dark = 0;
      // รอบแกน: ห่าง 1 โมดูลต้องขาว (วงขาวในสี่เหลี่ยมมุม) · ห่าง 2 โมดูลควรดำ (ขอบนอก — ยอมให้ขาด 2 ด้าน)
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var ex = cx + d[0] * (w / 2), ey = cy + d[1] * (h / 2);
        if (!m.get(Math.round(ex + d[0] * u * 0.5), Math.round(ey + d[1] * u * 0.5))) light++;
        if (m.get(Math.round(ex + d[0] * u * 1.5), Math.round(ey + d[1] * u * 1.5))) dark++;
      });
      if (light === 4 && dark >= 2) out.push({ x: cx, y: cy, u: u, a: area });
    }
    return out.sort(function (a, b) { return b.a - a.a; }).slice(0, 10);
  }
  function repairFixed(mat, dim) {
    function finder(c0, r0) {
      for (var r = -1; r <= 7; r++) for (var c = -1; c <= 7; c++) {
        var X = c0 + c, Y = r0 + r; if (X < 0 || Y < 0 || X >= dim || Y >= dim) continue;
        var d = Math.max(Math.abs(c - 3), Math.abs(r - 3));
        mat.set(X, Y, d === 4 ? false : d === 3 ? true : d === 2 ? false : true);
      }
    }
    finder(0, 0); finder(dim - 7, 0); finder(0, dim - 7);
    for (var i = 8; i < dim - 8; i++) { mat.set(i, 6, i % 2 === 0); mat.set(6, i, i % 2 === 0); }
    return mat;
  }

  // homography 4 จุด (พิกัดโมดูล → พิกัดภาพ)
  function persp4(src, dst) {
    var A = [], B = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i].x, y = src[i].y, X = dst[i].x, Y = dst[i].y;
      A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); B.push(X);
      A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(Y);
    }
    for (var c = 0; c < 8; c++) { // Gauss-Jordan
      var piv = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      if (Math.abs(A[piv][c]) < 1e-12) return null;
      var t = A[c]; A[c] = A[piv]; A[piv] = t; t = B[c]; B[c] = B[piv]; B[piv] = t;
      for (r = 0; r < 8; r++) if (r !== c) { var f = A[r][c] / A[c][c]; for (var k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; }
    }
    var h = B.map(function (v, i) { return v / A[i][i]; });
    return function (p) { var w = h[6] * p.x + h[7] * p.y + 1; return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w }; };
  }
  // อ่านตารางเองจากภาพเทา: ค่าเฉลี่ยกลางโมดูล → เทียบค่าเฉลี่ยรอบๆ (ทนรอยถลอก/แสงไม่เท่ากันดีกว่า binarize ทั้งภาพ)
  function sampleGray(gray, W, H, f, dim, u, mat, inv, R, jx, jy, bias) {
    var v = new Float32Array(dim * dim), rad = Math.max(1, Math.round(u * 0.2));
    for (var r = 0; r < dim; r++) for (var c = 0; c < dim; c++) {
      var p = f({ x: c + 0.5 + (jx || 0), y: r + 0.5 + (jy || 0) }), cx = Math.round(p.x), cy = Math.round(p.y), sum = 0, n = 0;
      for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
        var X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; sum += gray[Y * W + X]; n++;
      }
      v[r * dim + c] = n ? sum / n : 255;
    }
    // เกณฑ์รวมทั้งตาราง (Otsu)
    var hist = new Float64Array(256), tot = dim * dim, sumAll = 0;
    for (var i = 0; i < tot; i++) { hist[Math.round(v[i])]++; sumAll += Math.round(v[i]); }
    var wB = 0, sB = 0, bestV = -1, gth = 128;
    for (var t = 0; t < 256; t++) { wB += hist[t]; if (!wB || wB === tot) continue; sB += t * hist[t];
      var mB = sB / wB, mF = (sumAll - sB) / (tot - wB), bv = wB * (tot - wB) * (mB - mF) * (mB - mF); if (bv > bestV) { bestV = bv; gth = t + 0.5; } }
    bias = bias || 0;
    for (r = 0; r < dim; r++) for (c = 0; c < dim; c++) {
      var s2 = 0, n2 = 0, lo = 255, hi = 0;
      for (var rr = Math.max(0, r - R); rr <= Math.min(dim - 1, r + R); rr++) for (var cc = Math.max(0, c - R); cc <= Math.min(dim - 1, c + R); cc++) {
        var q = v[rr * dim + cc]; s2 += q; n2++; if (q < lo) lo = q; if (q > hi) hi = q;
      }
      var th = R ? s2 / n2 - bias * (hi - lo) : gth;
      var dark = v[r * dim + c] < th;
      mat.set(c, r, inv ? !dark : dark);
    }
    return mat;
  }
  // [รัศมีเทียบความสว่าง (โมดูล), เลื่อนจุดอ่าน x, y]
  var GRID_VARS = [[4, 0, 0, 0.1], [0, 0, 0], [3, 0, 0, 0.15], [6, 0, 0, 0.05], [4, 0, 0, 0.25], [4, 0.15, 0, 0.1], [4, -0.15, 0, 0.1], [4, 0, 0.15, 0.1], [4, 0, -0.15, 0.1]];
  function decodeClipped(jsQR, rgba, W, H, mats) {
    root.__jsQR = jsQR; var I = jsQR._i, tried = 0, gray = null;
    if (!mats) { var bin = I.binarize(rgba, W, H, true); mats = [bin.binarized, bin.inverted]; }
    for (var mi = 0; mi < mats.length; mi++) {
      var m = mats[mi], cs = findCores(m);
      for (var a = 0; a < cs.length; a++) for (var b = a + 1; b < cs.length; b++) for (var c = b + 1; c < cs.length; c++) {
        var P = [cs[a], cs[b], cs[c]], u = (P[0].u + P[1].u + P[2].u) / 3;
        if (P.some(function (k) { return Math.abs(k.u - u) > u * 0.35; })) continue;
        var best = null;
        for (var i = 0; i < 3; i++) {
          var o = [0, 1, 2].filter(function (j) { return j !== i; }), A = P[o[0]], B = P[o[1]];
          var ax = A.x - P[i].x, ay = A.y - P[i].y, bx = B.x - P[i].x, by = B.y - P[i].y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
          var cos = Math.abs(ax * bx + ay * by) / (la * lb);
          if (!best || cos < best.cos) best = { cos: cos, i: i, A: A, B: B, la: la, lb: lb };
        }
        if (best.cos > 0.25 || best.la / best.lb < 0.8 || best.la / best.lb > 1.25 || best.la < u * 12) continue;
        var TL = P[best.i], TR = best.A, BL = best.B;
        if ((TR.x - TL.x) * (BL.y - TL.y) - (TR.y - TL.y) * (BL.x - TL.x) < 0) { TR = best.B; BL = best.A; }
        var pts = [TL, TR, BL], dim0 = Math.round((best.la + best.lb) / 2 / u) + 7;
        for (var dd = -4; dd <= 4; dd++) {
          var dim = dim0 + dd; if ((dim - 17) % 4 !== 0 || dim < 21 || dim > 177) continue;
          var f = affine3(MOD(dim), pts); if (!f) continue;
          var al0 = f({ x: dim - 6.5, y: dim - 6.5 }), alF = dim > 21 ? findAlignment(m, al0, u, u * 4) : null;
          var als = alF ? [alF, al0] : [al0];
          for (var k = 0; k < als.length; k++) {
            tried++;
            var loc = { topLeft: TL, topRight: TR, bottomLeft: BL, alignmentPattern: als[k], dimension: dim };
            var ex = I.extract(m, loc); if (!ex || !ex.matrix) continue;
            var dec = I.decode(repairFixed(ex.matrix, dim));
            if (dec && dec.text) return { data: dec.text, version: dec.version, tried: tried, loc: loc, clipped: true };
            if (!gray) { gray = new Uint8Array(W * H); for (var gi = 0; gi < W * H; gi++) gray[gi] = (rgba[gi * 4] * 77 + rgba[gi * 4 + 1] * 150 + rgba[gi * 4 + 2] * 29) >> 8; }
            var mod = MOD(dim).concat([{ x: dim - 6.5, y: dim - 6.5 }]), fp = persp4(mod, [TL, TR, BL, als[k]]);
            var fns = [fp, k === als.length - 1 ? f : null].filter(Boolean);
            for (var fi = 0; fi < fns.length; fi++) for (var vi = 0; vi < GRID_VARS.length; vi++) {
              var gv = GRID_VARS[vi]; tried++;
              if (vi === 0) { var fs0 = fixedScore(sampleGray(gray, W, H, fns[fi], dim, u, ex.matrix, mi === 1, gv[0], gv[1], gv[2], gv[3]), dim); if (root.__clipDbg) root.__clipDbg.push(fs0); if (fs0 < 0.72) break; }
              dec = I.decode(repairFixed(sampleGray(gray, W, H, fns[fi], dim, u, ex.matrix, mi === 1, gv[0], gv[1], gv[2], gv[3]), dim));
              if (dec && dec.text) return { data: dec.text, version: dec.version, tried: tried, loc: loc, clipped: true };
            }
          }
        }
      }
    }
    return { data: null, tried: tried };
  }

  // จาก finder 2 จุด → สร้างสมมติฐานจุดที่ 3 (มุมฉาก 4 แบบ + ทแยง 2 แบบ) → ลองอ่าน
  function decodePartial(jsQR, rgba, W, H) {
    root.__jsQR = jsQR; var I = jsQR._i, bin = I.binarize(rgba, W, H, true), mats = [bin.binarized, bin.inverted], tried = 0, cands = [];
    for (var mi = 0; mi < mats.length; mi++) {
      var m = mats[mi], fs = findFinders(m).slice(0, 5);
      for (var a = 0; a < fs.length; a++) for (var b = a + 1; b < fs.length; b++) {
        var A = fs[a], B = fs[b], u = (A.u + B.u) / 2;
        if (Math.abs(A.u - B.u) > u * 0.4) continue;
        var dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (d < u * 10) continue;
        var px = -dy, py = dx; // ตั้งฉาก ยาวเท่ากัน
        // [มุมฉาก, P, Q, ตัวไหนเป็นจุดที่เดาขึ้น]
        var hyps = [
          [A, B, { x: A.x + px, y: A.y + py }, 2], [A, B, { x: A.x - px, y: A.y - py }, 2], // A = มุมฉาก
          [B, A, { x: B.x + px, y: B.y + py }, 2], [B, A, { x: B.x - px, y: B.y - py }, 2], // B = มุมฉาก
          [{ x: (A.x + B.x) / 2 + px / 2, y: (A.y + B.y) / 2 + py / 2 }, A, B, 0],        // A,B ทแยง
          [{ x: (A.x + B.x) / 2 - px / 2, y: (A.y + B.y) / 2 - py / 2 }, A, B, 0]
        ];
        for (var h = 0; h < hyps.length; h++) {
          var side = Math.hypot(hyps[h][1].x - hyps[h][0].x, hyps[h][1].y - hyps[h][0].y);
          var dim0 = Math.round(side / u) + 7;
          for (var sw = 0; sw < 2; sw++) {
            var pts = [hyps[h][0], sw ? hyps[h][2] : hyps[h][1], sw ? hyps[h][1] : hyps[h][2]]; // TL, TR, BL
            // QR ไม่เคยกลับด้านแบบกระจก: TR อยู่ "ขวา" ของ TL→BL เสมอ (เครื่องหมาย cross product)
            var cr = (pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) - (pts[1].y - pts[0].y) * (pts[2].x - pts[0].x);
            if (cr <= 0) continue;
            for (var dd = -4; dd <= 4; dd++) {
              var dim = dim0 + dd; if ((dim - 17) % 4 !== 0 || dim < 21 || dim > 177) continue;
              cands.push({ m: m, pts: pts, fake: hyps[h][3] === 0 ? 0 : (sw ? 1 : 2), dim: dim, u: u });
            }
          }
        }
      }
    }
    // เรียงสมมติฐานตามคะแนนรูปแบบตายตัว แล้วลองจากที่น่าจะถูกที่สุดก่อน
    cands.forEach(function (c) {
      var f = affine3(MOD(c.dim), c.pts);
      c.al0 = f ? f({ x: c.dim - 6.5, y: c.dim - 6.5 }) : c.pts[0];
      c.sc = fixedScore(I.extract(c.m, { topLeft: c.pts[0], topRight: c.pts[1], bottomLeft: c.pts[2], alignmentPattern: c.al0, dimension: c.dim }).matrix, c.dim);
    });
    cands.sort(function (a, b) { return b.sc - a.sc; });
    for (var ci = 0; ci < cands.length && ci < 8; ci++) {
      var c = cands[ci], r = tryGeom(c.m, c.pts, c.fake, c.dim, c.u);
      tried += r.tried;
      if (r.dec) return { data: r.dec.text, version: r.dec.version, tried: tried, rank: ci, loc: r.loc };
    }
    var cl = decodeClipped(jsQR, rgba, W, H, mats); cl.tried += tried;
    return cl;
  }
  root.decodePartialQR = decodePartial;
  root.decodeClippedQR = decodeClipped;
  root.findQRFinders = findFinders;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : module.exports);
