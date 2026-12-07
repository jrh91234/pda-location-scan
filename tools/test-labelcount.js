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
check('varying speed', sim([[300, 2], [300, 5], [300, 3]]), 12 * 300 / 40 * 0 + (300 * 2 + 300 * 5 + 300 * 3) / 40, 4);
// ความไวต่ำเกินไป: ไม่นับสัญญาณรบกวน/แสงกะพริบเมื่อไม่มีช่องว่างจริง
{
  const c = new LC(), r = rnd(9); let t = 0;
  for (let i = 0; i < 900; i++) { t += 1 / 30; c.push(200 + (r() - 0.5) * 8 + 5 * Math.sin(t * 2 * Math.PI * 1.3), t); }
  check('noise + flicker only, no labels', c.count, 0, 0);
}
check('flicker with real gaps', sim([[1000, 4]], { flicker: 5, noise: 6 }), 100, 4);
check('weak gap (gap 185)', sim([[1000, 4]], { gap: 185 }), 100, 6);
{ const c = new LC(); for (let i = 0; i < 300; i++) c.push(200 + (i % 3), i / 30); check('stationary', c.count, 0, 0); }
process.exit(ok ? 0 : 1);
