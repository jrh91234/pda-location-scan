const LC = require('../js/labelcount.js');
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function run(labels, opts) {
  const r = rnd(opts.seed || 7), c = new LC({ sens: opts.sens || 1 });
  const fps = 30; let t = 0, n = 0;
  for (let k = 0; k < labels; k++) {
    const speed = opts.speed ? opts.speed(k) : 6;             // เฟรมต่อแผ่น
    const len = Math.max(3, Math.round(speed));
    for (let f = 0; f < len; f++) {
      const gap = f < Math.max(1, Math.round(len * 0.18));
      const v = (gap ? opts.gap : 200) + (r() - 0.5) * (opts.noise || 4) + (opts.drift ? opts.drift * (n / 600) : 0);
      c.push(v, t); t += 1 / fps; n++;
    }
  }
  return c.count;
}
let ok = true;
function check(name, got, want, tol) { const pass = Math.abs(got - want) <= tol; if (!pass) ok = false; console.log((pass ? 'PASS ' : 'FAIL ') + name + ': ' + got + ' / ' + want); }
check('dark gap', run(200, { gap: 150 }), 200, 2);
check('light gap', run(200, { gap: 245 }), 200, 2);
check('noisy', run(200, { gap: 160, noise: 14 }), 200, 6);
check('speed varies', run(200, { gap: 150, speed: k => 5 + 4 * Math.abs(Math.sin(k / 15)) }), 200, 4);
check('light drift', run(200, { gap: 150, drift: 20 }), 200, 3);
check('fast 3 frames', run(150, { gap: 140, speed: () => 3.2 }), 150, 8);
{ const c = new LC(); for (let i = 0; i < 300; i++) c.push(200 + (i % 3), i / 30); check('stationary', c.count, 0, 0); }
process.exit(ok ? 0 : 1);
