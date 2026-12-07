// นับลาเบลที่วิ่งผ่านกล้อง: รับค่าความสว่างเฉลี่ยของแถบแคบ (ขวางทิศที่ลาเบลเคลื่อนที่) ทีละเฟรม
// ช่องว่างระหว่างแผ่น / รอยตัดไดคัท ทำให้สัญญาณกระเด้งเป็นช่วงสั้นๆ → นับ 1 ช่วง = 1 แผ่น
// ทิศการเคลื่อนที่ (ไปข้างหน้า / หมุนกลับ) ประมาณจากการเลื่อนของลวดลายตามแนวเคลื่อนที่ → หมุนกลับ = นับถอยหลัง
// ไม่ผูกกับ DOM — ทดสอบด้วย node ได้ (tools/test-labelcount.js)
function LabelCounter(opts) {
  opts = opts || {};
  this.perRow = Math.max(1, Math.round(opts.perRow || 1)); // ดวงต่อแถว (ม้วนที่เรียงหลายดวงขวางหน้ากว้าง): 1 รอบสัญญาณ = 1 แถว
  this.sens = opts.sens || 0.7;       // ความไว (มาก = จับง่ายขึ้น) · ค่าเริ่มต้นค่อนข้างเข้มเพื่อกันนับเกิน
  this.reset();
}
LabelCounter.prototype.reset = function () {
  this.count = 0; this.up = 0; this.down = 0; this.win = []; this.armed = false; this.lastT = -1e9;
  this.n = 0; this.periods = []; this.series = []; this.center = 0; this.h = 0; this.amp = 0;
  this.m = 0; this.dir = 1; this.moving = false; this.runDir = 0; this.runLen = 0; this.runDisp = 0;
  if (this.fwd === undefined) this.fwd = 0;
};
LabelCounter.prototype.period = function () {
  if (this.periods.length < 3) return 0;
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
    if (!this.fwd && this.runLen >= 8 && this.runDisp >= 12) this.fwd = d;
    if (this.fwd && this.runLen >= 5) this.dir = d === this.fwd ? 1 : -1;
  } else if (Math.abs(this.m) < 0.15) { this.moving = false; this.runLen = 0; }   // หยุดนิ่ง: คงทิศเดิมไว้
};
LabelCounter.prototype.flipDir = function () { if (this.fwd) { this.fwd = -this.fwd; this.dir = -this.dir; } };
// นับ "รอบ" ของสัญญาณ: เมื่อค่าลงต่ำกว่าเส้นล่างแล้วขึ้นข้ามเส้นบน = ผ่านไป 1 แผ่น
// ไม่ต้องรู้ว่าช่องว่าง/แถบดำมืดหรือสว่างกว่า หรือกว้างแค่ไหน — ใช้กรอบสูง-ต่ำจากหน้าต่างเวลาล่าสุด (เปอร์เซ็นไทล์ 3%–97% ตัดสไปก์ทิ้ง)
// v = ความสว่างเฉลี่ยของแถบ (0..255) · t = เวลา (วินาที) · คืนค่า +1/-1 เมื่อนับเพิ่ม/ลด 1 แผ่น, 0 = ไม่เปลี่ยน
LabelCounter.prototype.push = function (v, t) {
  this.n++;
  this.win.push(v); if (this.win.length > 300) this.win.shift();
  if (this.win.length < 20) return 0;
  var srt = this.win.slice().sort(function (x, y) { return x - y; }), L = srt.length;
  var lo = srt[Math.floor(0.03 * (L - 1))], hi = srt[Math.ceil(0.97 * (L - 1))];
  this.amp = hi - lo; this.center = (hi + lo) / 2; this.h = 0.3 * this.amp;
  if (this.series.length > 240) this.series.shift();
  this.series.push(v - this.center);
  if (this.amp < this.minAmp()) { this.armed = false; return 0; }
  if (v < this.center - this.h) { this.armed = true; return 0; }
  if (this.armed && v > this.center + this.h) {
    this.armed = false;
    var per = this.period(), minGap = per ? per * 0.5 : 0.06;
    if (t - this.lastT < minGap) return 0;
    if (this.lastT > 0 && t - this.lastT < 5) { this.periods.push(t - this.lastT); if (this.periods.length > 15) this.periods.shift(); }
    var k = this.perRow;
    this.lastT = t; this.count += this.dir * k; if (this.dir > 0) this.up += k; else this.down += k;
    return this.dir * k;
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
