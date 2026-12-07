const LC = require('../js/labelcount.js');
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
let ok = true;
function check(name, got, want, tol) { const pass = Math.abs(got - want) <= tol; if (!pass) ok = false; console.log((pass ? 'PASS ' : 'FAIL ') + name + ': ' + got + ' / ' + want); }
// แถบลาเบลที่เลื่อนผ่านเส้นสังเกต: label = 200, gap = gapV, พิทช์ P พิกเซล, ช่องว่างกว้าง G พิกเซล
function world(x, P, G, gapV) { const m = ((x % P) + P) % P; return m < G ? gapV : 200; }
function sim(plan, o) {
  // plan = [[จำนวนเฟรม, ความเร็ว px/เฟรม (ติดลบ = หมุนกลับ)], ...]
  o = o || {}; const r = rnd(o.seed || 5), c = new LC({ sens: o.sens }); const P = 40, G = 7, W = 160, gapV = o.gap || 150;
  let pos = 1000, t = 0, prof = null;
  plan.forEach(([frames, v]) => {
    for (let f = 0; f < frames; f++) {
      pos += v; t += 1 / 30;
      const cur = new Array(W); for (let i = 0; i < W; i++) cur[i] = world(pos - (i - W / 2), P, G, gapV) + (r() - 0.5) * (o.noise || 3);
      c.push(cur[W >> 1] + (o.flicker ? o.flicker * Math.sin(t * 2 * Math.PI * 1.3) : 0), t);
      c.motion(LC.estimateShift(prof, cur, 8)); prof = cur;
    }
  });
  return c.count;
}
// เดินหน้า 200 แผ่น (พิทช์ 40px · 4px/เฟรม → 10 เฟรมต่อแผ่น)
check('forward 100 labels', sim([[1000, 4]]), 100, 3);
check('forward then reverse 30', sim([[1000, 4], [300, -4]]), 70, 3);
check('reverse more than forward -> negative', sim([[400, 4], [800, -4]]), -40, 4);
check('stop in the middle', sim([[500, 4], [200, 0], [500, 4]]), 100, 3);
check('varying speed', sim([[300, 2], [300, 5], [300, 3]]), 12 * 300 / 40 * 0 + (300 * 2 + 300 * 5 + 300 * 3) / 40, 6);
// ความไวต่ำเกินไป: ไม่นับสัญญาณรบกวน/แสงกะพริบเมื่อไม่มีช่องว่างจริง
{
  const c = new LC(), r = rnd(9); let t = 0;
  for (let i = 0; i < 900; i++) { t += 1 / 30; c.push(200 + (r() - 0.5) * 8 + 5 * Math.sin(t * 2 * Math.PI * 1.3), t); }
  check('noise + flicker only, no labels', c.count, 0, 0);
}
check('flicker with real gaps', sim([[1000, 4]], { flicker: 4, noise: 4 }), 100, 4);
check('weak gap (gap 185) needs higher sensitivity', sim([[1000, 4]], { gap: 185, sens: 1.5 }), 100, 6);
check('weak gap ignored at default sensitivity', sim([[1000, 4]], { gap: 185 }), 0, 0);
{ const c = new LC(); for (let i = 0; i < 300; i++) c.push(200 + (i % 3), i / 30); check('stationary', c.count, 0, 0); }
// ม้วนจริงในภาพ: แถบดำกว้างพาดทุกแผ่น + หมุนช้า + สไปก์เฟรมเดียว
function sim2(o) {
  const r = rnd(3), c = new LC({ sens: o.sens }); const P = 60, G = o.G, W = 160; let pos = 1000, t = 0, prof = null;
  for (let f = 0; f < o.frames; f++) {
    pos += o.v; t += 1 / 30;
    const cur = new Array(W); for (let i = 0; i < W; i++) cur[i] = world(pos - (i - W / 2), P, G, o.gapV) + (r() - 0.5) * 4;
    let val = cur[W >> 1]; if (o.spikeAt && f === o.spikeAt) val -= 90;
    c.push(val, t); c.motion(LC.estimateShift(prof, cur, 8)); prof = cur;
  }
  return c;
}
check('wide dark band, slow, spike', sim2({ frames: 900, v: 2, G: 16, gapV: 40, spikeAt: 120, sens: 0.7 }).count, 900 * 2 / 60, 2);
check('wide bright band', sim2({ frames: 900, v: 2, G: 16, gapV: 250, sens: 0.7 }).count, 900 * 2 / 60, 2);
check('wide band, max sensitivity', sim2({ frames: 900, v: 2, G: 16, gapV: 40, sens: 3 }).count, 900 * 2 / 60, 2);
check('wide band, min sensitivity', sim2({ frames: 900, v: 2, G: 16, gapV: 40, sens: 0.2 }).count, 900 * 2 / 60, 4);
{ const c = sim2({ frames: 900, v: -2, G: 16, gapV: 40, sens: 0.7 }); check('first motion defines forward even if downward', c.count, 900 * 2 / 60, 2); }
{ const c = sim2({ frames: 900, v: 2, G: 16, gapV: 40, sens: 0.7 }); }
{ // 4 ดวงต่อแถว: นับแถวแล้วคูณ 4
  const r = rnd(11), c = new LC({ sens: 0.7, perRow: 4 }); let pos = 1000, t = 0;
  for (let f = 0; f < 900; f++) { pos += 2; t += 1 / 30; c.push(world(pos, 60, 16, 170) + (r() - 0.5) * 4, t); }
  check('4 per row', c.count, 4 * (900 * 2 / 60), 8);
  const d = new LC({ sens: 0.7, perRow: 4 }); pos = 1000; t = 0; d.motion(0);
  for (let f = 0; f < 300; f++) { pos += 2; t += 1 / 30; d.push(world(pos, 60, 16, 170) + (r() - 0.5) * 4, t); }
  check('perRow default returns row multiple', Math.abs(d.count % 4), 0, 0);
}
// หลายคอลัมน์ + ดวงหลุด: ตั้งโปรไฟล์ขวาง แล้วต้องนับเท่าจำนวนดวงที่มีจริง
function sim2d(o) {
  const r = rnd(o.seed || 21), c = new LC({ sens: 0.7, shape: o.shape }); const Wd = 200, colW = 30, ch = 8, P = 60, H = 44, cols = o.cols || 4;
  const rows = o.rows, present = []; let expected = 0;
  for (let i = 0; i < rows; i++) { const row = []; for (let k = 0; k < cols; k++) { let p = r() > (o.miss === undefined ? 0.25 : o.miss); if (o.tail && i >= rows - o.tail.length) p = k < o.tail[i - (rows - o.tail.length)]; row.push(p); if (p) expected++; } present.push(row); }
  const x0 = (Wd - (cols * colW + (cols - 1) * ch)) / 2; let pos = 0, t = 0, prof = null;
  const total = rows * P + 400;
  for (let f = 0; f < total / 2; f++) {
    pos += 2; t += 1 / 30;
    const cur = new Array(Wd).fill(0), ys = new Array(Wd);
    for (let x = 0; x < Wd; x++) {
      let v = 90; const k = Math.floor((x - x0) / (colW + ch)), inCol = k >= 0 && k < cols && ((x - x0) % (colW + ch)) < colW;
      if (inCol) { const y = pos - 300, row = Math.floor(y / P), m = ((y % P) + P) % P; if (row >= 0 && row < rows && m < H && present[row][k]) v = 200; if (o.text && row >= 0 && row < rows && m > 12 && m < 30 && present[row][k] && (m < 20 || m > 24) && ((x * 7 + Math.floor(y / 3) * 13) % 3 !== 0)) v = 20; }
      cur[x] = v + (r() - 0.5) * 4;
    }
    let mean = 0; for (let x = 0; x < Wd; x++) mean += cur[x]; mean /= Wd;
    c.motion(2); c.setCross(cur); c.push(mean, t);
  }
  c.expected = expected; return c;
}
{ const c = sim2d({ rows: 40 }); check('2D: 4 cols, random missing', c.count, c.expected, 4); console.log('  groups', c.groups && c.groups.length); }
{ const c = sim2d({ rows: 40, seed: 7, miss: 0.4 }); check('2D: 40% missing', c.count, c.expected, 4); }
{ const c = sim2d({ rows: 30, tail: [3, 2], miss: 0 }); check('2D: tail rows with 3 and 2', c.count, c.expected, 4); }
{ const c = sim2d({ rows: 30, miss: 0, seed: 3 }); check('2D: full rows', c.count, c.expected, 4); }
{ const a = sim2d({ rows: 40, text: true, shape: true }), b = sim2d({ rows: 40, text: true, shape: false });
  check('2D: printed text inside labels, shape check ON', a.count, a.expected, 6);
  console.log('  shape off would count', b.count, 'rejected events', a.subs ? a.subs.reduce((n, x) => n + x.rej, 0) : 0); }
process.exit(ok ? 0 : 1);
