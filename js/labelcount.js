// นับลาเบลที่วิ่งผ่านกล้อง: รับค่าความสว่างเฉลี่ยของแถบแคบ (ขวางทิศที่ลาเบลเคลื่อนที่) ทีละเฟรม
// ช่องว่างระหว่างแผ่น / รอยตัดไดคัท ทำให้สัญญาณกระเด้งเป็นช่วงสั้นๆ → นับ 1 ช่วง = 1 แผ่น
// ทิศการเคลื่อนที่ (ไปข้างหน้า / หมุนกลับ) ประมาณจากการเลื่อนของลวดลายตามแนวเคลื่อนที่ → หมุนกลับ = นับถอยหลัง
// ไม่ผูกกับ DOM — ทดสอบด้วย node ได้ (tools/test-labelcount.js)
function LabelCounter(opts) {
  opts = opts || {};
  this.perRow = Math.max(1, Math.round(opts.perRow || 1)); // ดวงต่อแถว (ม้วนที่เรียงหลายดวงขวางหน้ากว้าง): 1 รอบสัญญาณ = 1 แถว
  this.sub = !!opts._sub;
  this.inv = !!opts.inv;                                   // true = ทิศแรกที่หมุนถือเป็น "ถอยหลัง" (ทิศไปข้างหน้า = ตรงข้าม)
  this.shape = opts.shape !== false;                       // ตรวจรูปร่าง: ขอบลาเบลต้องตรงพร้อมกันทั้งความกว้างคอลัมน์ (ตัวหนังสือ/บาร์โค้ดไม่นับ)
  this.rej = 0; this.dmax = 0; this.lastOk = -999; this.lastRej = -999;
  this.auto = opts.auto !== false && !opts._sub;          // อัตโนมัติ: แยกคอลัมน์ดวงเอง แล้วนับทีละคอลัมน์ (ดวงที่หลุดหายไปจึงไม่ถูกนับ)
  this.sens = opts.sens || 0.7;       // ความไว (มาก = จับง่ายขึ้น) · ค่าเริ่มต้นค่อนข้างเข้มเพื่อกันนับเกิน
  this.reset();
}
LabelCounter.prototype.reset = function () {
  this.count = 0; this.up = 0; this.down = 0; this.win = []; this.armed = false; this.lastT = -1e9;
  this.n = 0; this.periods = []; this.series = []; this.center = 0; this.h = 0; this.amp = 0;
  this.m = 0; this.dir = 1; this.moving = false; this.runDir = 0; this.runLen = 0; this.runDisp = 0;
  if (this.fwd === undefined) this.fwd = 0;
  this.ring = []; this.sum = null; this.sum2 = null; this.cand = ''; this.candN = 0; this.groups = null; this.subs = null; this.cross = null; this.frames = 0;
};
LabelCounter.prototype.period = function () {
  if (this.periods.length < 3) return 0;
  // คอลัมน์ที่มีดวงหลุด: คาบสลับ 1,2,3 แถว → ใช้ควอร์ไทล์ล่างของคาบล่าสุดแทนค่ากลาง ไม่งั้นแถวติดกันจะถูกตัดทิ้งว่าเร็วเกิน
  if (this.sub) { var q = this.periods.slice(-12).sort(function (x, y) { return x - y; }); return q[Math.floor(0.25 * (q.length - 1))]; }
  var a = this.periods.slice(-5).sort(function (x, y) { return x - y; });
  return a[a.length >> 1];
};
// แอมพลิจูดขั้นต่ำ (ระดับสี 0..255) ที่ยอมรับว่าเป็นลาเบลจริง — ความไวมาก = ต่ำลง
LabelCounter.prototype.minAmp = function () { return 14 / this.sens; };
// dx = การเลื่อนของภาพ (พิกเซล/เฟรม) ตามแนวเคลื่อนที่
// ทิศ "ไปข้างหน้า" = ทิศแรกที่เคลื่อนที่ต่อเนื่องและไกลพอ (สลับได้ด้วย flipDir) · เปลี่ยนเป็นทิศกลับต่อเมื่อเคลื่อนสวนทางต่อเนื่องหลายเฟรม
LabelCounter.prototype.motion = function (dx) {
  this.m += (dx - this.m) * 0.35;
  if (Math.abs(this.m) > 0.4) {
    var d = this.m > 0 ? 1 : -1;
    if (d === this.runDir) { this.runLen++; this.runDisp += Math.abs(this.m); } else { this.runDir = d; this.runLen = 1; this.runDisp = Math.abs(this.m); }
    this.moving = true;
    if (!this.fwd && this.runLen >= 8 && this.runDisp >= 12) this.fwd = this.inv ? -d : d;
    if (this.fwd && this.runLen >= 5) this.dir = d === this.fwd ? 1 : -1;
  } else if (Math.abs(this.m) < 0.15) { this.moving = false; this.runLen = 0; }   // หยุดนิ่ง: คงทิศเดิมไว้
};
// เปลี่ยนช่องสัญญาณที่ใช้วัด (ความสว่าง/แดง/เขียว/น้ำเงิน): ล้างหน้าต่างที่เรียนรู้ไว้ แต่เก็บยอดนับเดิม
LabelCounter.prototype.retarget = function () {
  this.win = []; this.series = []; this.armed = false; this.periods = []; this.lastT = -1e9; this.amp = 0;
  this.ring = []; this.sum = null; this.sum2 = null; this.cand = ''; this.candN = 0; this.groups = null; this.subs = null; this.frames = 0;
};
LabelCounter.prototype.flipDir = function () { if (this.fwd) { this.fwd = -this.fwd; this.dir = -this.dir; } };
// ตั้งโปรไฟล์ความสว่างตามแนวขวาง (ข้ามหน้ากว้างของม้วน) ของเฟรมปัจจุบัน — เรียกก่อน push ทุกเฟรม (ใช้แยกคอลัมน์ดวง)
LabelCounter.prototype.setCross = function (prof) { this.cross = prof; };
// แยกคอลัมน์ของดวงจากความแปรปรวนตามเวลาของแต่ละตำแหน่งขวาง: ร่องพื้นรองระหว่างคอลัมน์ไม่เปลี่ยนเลยขณะม้วนเลื่อน (ความแปรปรวนต่ำ)
// ส่วนคอลัมน์ที่มีดวงสลับกับช่องว่างแถว → ความแปรปรวนสูง
LabelCounter.prototype.updateGroups = function (t) {
  var P = this.cross; if (!P) return 0;
  var n = P.length, i;
  if (!this.sum || this.sum.length !== n) { this.sum = new Array(n).fill(0); this.sum2 = new Array(n).fill(0); this.ring = []; }
  if (this.moving) {
    this.ring.push({ P: P, t: t, d: 0 });
    for (i = 0; i < n; i++) { this.sum[i] += P[i]; this.sum2[i] += P[i] * P[i]; }
    if (this.ring.length > 150) { var o = this.ring.shift().P; for (i = 0; i < n; i++) { this.sum[i] -= o[i]; this.sum2[i] -= o[i] * o[i]; } }
  }
  if (this.ring.length < 60 || ++this.frames % 10) return 0;
  var N = this.ring.length, vr = new Array(n), srt;
  for (i = 0; i < n; i++) { var m = this.sum[i] / N; vr[i] = Math.max(0, this.sum2[i] / N - m * m); }
  srt = vr.slice().sort(function (x, y) { return x - y; });
  var vmax = srt[Math.floor(0.95 * (n - 1))], runs = [];
  if (vmax >= 9) {
    var thr = 0.2 * vmax, st = -1;
    for (i = 0; i <= n; i++) {
      var on = i < n && vr[i] > thr;
      if (on && st < 0) st = i;
      if (!on && st >= 0) { runs.push([st, i]); st = -1; }
    }
    var gapMax = Math.max(2, Math.round(n * 0.02)), minW = Math.max(3, Math.round(n * 0.04)), merged = [];
    runs.forEach(function (r) { var l = merged[merged.length - 1]; if (l && r[0] - l[1] <= gapMax) l[1] = r[1]; else merged.push([r[0], r[1]]); });
    runs = merged.filter(function (r) { return r[1] - r[0] >= minW; });
  }
  var sig = runs.map(function (r) { return Math.round(r[0] / 4) + '-' + Math.round(r[1] / 4); }).join(',');
  if (sig === this.cand) this.candN++; else { this.cand = sig; this.candN = 1; }
  var cur = this.groups ? this.groups.map(function (r) { return Math.round(r[0] / 4) + '-' + Math.round(r[1] / 4); }).join(',') : '';
  if (this.candN >= 3 && sig !== cur) {
    this.groups = runs.length ? runs : null;
    this.subs = runs.length >= 2 ? runs.map(function () { return new LabelCounter({ sens: this.sens, _sub: true, auto: false }); }, this) : null;
    // นับย้อนหลังช่วงที่ยังแยกคอลัมน์ไม่ได้ (นับทั้งแถบเป็นดวงเดียว) ด้วยคอลัมน์ที่เพิ่งรู้ แล้วแก้ผลต่างให้ถูก
    if (this.subs) {
      var self = this, rep = 0, was = 0;
      this.ring.forEach(function (e) { was += e.d; rep += self.pushSubs(e.P, e.t); });
      return rep - was;
    }
  }
  return 0;
};
LabelCounter.disp = function (P, a, b) {
  var m = 0, i, v = 0; for (i = a; i < b; i++) m += P[i]; m /= (b - a);
  for (i = a; i < b; i++) v += (P[i] - m) * (P[i] - m);
  return Math.sqrt(v / (b - a));
};
LabelCounter.prototype.pushSubs = function (P, t) {
  var d = 0, self = this;
  this.subs.forEach(function (sc, gi) {
    var g = self.groups[gi], sum = 0, i;
    for (i = g[0]; i < g[1]; i++) sum += P[i];
    sc.dir = self.dir; sc.shape = self.shape; d += sc.push(sum / (g[1] - g[0]), t, LabelCounter.disp(P, g[0], g[1]));
  });
  return d;
};
// นับ "รอบ" ของสัญญาณ: เมื่อค่าลงต่ำกว่าเส้นล่างแล้วขึ้นข้ามเส้นบน = ผ่านไป 1 แผ่น
// ไม่ต้องรู้ว่าช่องว่าง/แถบดำมืดหรือสว่างกว่า หรือกว้างแค่ไหน — ใช้กรอบสูง-ต่ำจากหน้าต่างเวลาล่าสุด (เปอร์เซ็นไทล์ 3%–97% ตัดสไปก์ทิ้ง)
// v = ความสว่างเฉลี่ยของแถบ (0..255) · t = เวลา (วินาที) · คืนค่า +/− จำนวนดวงที่นับเพิ่ม/ลด, 0 = ไม่เปลี่ยน
LabelCounter.prototype.push = function (v, t, disp) {
  if (disp === undefined && this.groups && this.groups.length === 1 && this.cross) disp = LabelCounter.disp(this.cross, this.groups[0][0], this.groups[0][1]);
  var main = this.pushWhole(v, t, disp), d = main;
  if (this.auto && this.cross) {
    var fix = this.updateGroups(t);
    if (this.subs) d = this.pushSubs(this.cross, t) + fix;
    else if (this.groups) d = main / this.perRow;           // คอลัมน์เดียว: 1 รอบ = 1 ดวง
    if (this.ring.length) this.ring[this.ring.length - 1].d = d - fix;
  }
  if (d) { this.count += d; if (d > 0) this.up += d; else this.down -= d; }
  return d;
};
LabelCounter.prototype.pushWhole = function (v, t, disp) {
  this.n++;
  this.win.push(v); if (this.win.length > 300) this.win.shift();
  if (this.win.length < 20) return 0;
  var srt = this.win.slice().sort(function (x, y) { return x - y; }), L = srt.length;
  var lo = srt[Math.floor(0.03 * (L - 1))], hi = srt[Math.ceil(0.97 * (L - 1))];
  this.amp = hi - lo; this.center = (hi + lo) / 2; this.h = 0.3 * this.amp;
  if (this.series.length > 240) this.series.shift();
  this.series.push(v - this.center);
  if (this.amp < this.minAmp()) { this.armed = false; return 0; }
  if (v < this.center - this.h) { if (!this.armed) { this.dmax = 0; this.vmin = 1e9; } this.armed = true; if (v < this.vmin) { this.vmin = v; if (disp !== undefined) this.dmax = disp; } return 0; }
  if (this.armed && v > this.center + this.h) {
    this.armed = false;
    if (this.shape && disp !== undefined && this.dmax > 0.5 * this.amp) { this.rej++; this.lastRej = this.n; return 0; }   // ผิวไม่เรียบทั้งความกว้าง = ตัวหนังสือ/บาร์โค้ด ไม่ใช่ขอบลาเบล
    var per = this.period(), minGap = per ? per * 0.5 : 0.06;
    if (t - this.lastT < minGap) return 0;
    if (this.lastT > 0 && t - this.lastT < 5) { this.periods.push(t - this.lastT); if (this.periods.length > 15) this.periods.shift(); }
    this.lastT = t; this.lastOk = this.n;
    return this.dir * this.perRow;
  }
  return 0;
};
// ประมาณการเลื่อนของโปรไฟล์ 1 มิติ (ตามแนวเคลื่อนที่) ระหว่างสองเฟรม · คืน dx (+ = เนื้อภาพเลื่อนไปทางดัชนีมากขึ้น), 0 ถ้าไม่มั่นใจ
LabelCounter.estimateShift = function (prev, cur, maxS) {
  var n = cur.length, i, s, mp = 0, mc = 0;
  if (!prev || prev.length !== n) return 0;
  for (i = 0; i < n; i++) { mp += prev[i]; mc += cur[i]; } mp /= n; mc /= n;
  var sd = 0; for (i = 0; i < n; i++) sd += (cur[i] - mc) * (cur[i] - mc); sd = Math.sqrt(sd / n);
  if (sd < 1.5) return 0;                                    // ภาพเรียบ ไม่มีลวดลายให้จับ
  var best = 0, bestV = 1e18, v0 = 0;
  for (s = -maxS; s <= maxS; s++) {
    var sum = 0, c = 0;
    for (i = Math.max(0, s); i < Math.min(n, n + s); i++) { sum += Math.abs((cur[i] - mc) - (prev[i - s] - mp)); c++; }
    sum /= c; if (s === 0) v0 = sum;
    if (sum < bestV) { bestV = sum; best = s; }
  }
  return (best !== 0 && bestV < v0 * 0.8) ? best : 0;
};
if (typeof module !== 'undefined') module.exports = LabelCounter;
