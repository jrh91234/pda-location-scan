// นับลาเบลที่วิ่งผ่านกล้อง: รับค่าความสว่างเฉลี่ยของแถบแคบ (ขวางทิศที่ลาเบลเคลื่อนที่) ทีละเฟรม
// ช่องว่างระหว่างแผ่น / รอยตัดไดคัท ทำให้สัญญาณกระเด้งเป็นช่วงสั้นๆ → นับ 1 ช่วง = 1 แผ่น
// ทิศการเคลื่อนที่ (ไปข้างหน้า / หมุนกลับ) ประมาณจากการเลื่อนของลวดลายตามแนวเคลื่อนที่ → หมุนกลับ = นับถอยหลัง
// ไม่ผูกกับ DOM — ทดสอบด้วย node ได้ (tools/test-labelcount.js)
function LabelCounter(opts) {
  opts = opts || {};
  this.sens = opts.sens || 0.7;       // ความไว (มาก = จับง่ายขึ้น) · ค่าเริ่มต้นค่อนข้างเข้มเพื่อกันนับเกิน
  this.polarity = opts.polarity || 0; // -1 = ช่องว่างมืดกว่า, +1 = ช่องว่างสว่างกว่า, 0 = ตรวจเอง
  this.reset();
}
LabelCounter.prototype.reset = function () {
  this.count = 0; this.base = null; this.state = 0; this.peak = 0; this.lastT = -1e9;
  this.n = 0; this.devs = []; this.pol = this.polarity; this.periods = []; this.series = []; this.pulses = [];
  this.m = 0; this.dir = 1; this.moving = false; if (this.fwd === undefined) this.fwd = 0;
};
LabelCounter.prototype.period = function () {
  if (this.periods.length < 3) return 0;
  var a = this.periods.slice(-5).sort(function (x, y) { return x - y; });
  return a[a.length >> 1];
};
LabelCounter.prototype.floor = function () { return 7 / this.sens; };
// dx = การเลื่อนของภาพ (พิกเซล/เฟรม) ตามแนวเคลื่อนที่ · ทิศแรกที่เคลื่อนที่ = "ไปข้างหน้า" (สลับได้ด้วย flipDir)
LabelCounter.prototype.motion = function (dx) {
  this.m += (dx - this.m) * 0.35;
  if (Math.abs(this.m) > 0.4) {
    var d = this.m > 0 ? 1 : -1;
    if (!this.fwd) this.fwd = d;
    this.dir = d === this.fwd ? 1 : -1; this.moving = true;
  } else if (Math.abs(this.m) < 0.15) this.moving = false;   // หยุดนิ่ง: คงทิศเดิมไว้
};
LabelCounter.prototype.flipDir = function () { if (this.fwd) { this.fwd = -this.fwd; this.dir = -this.dir; } };
// v = ความสว่างเฉลี่ยของแถบ (0..255) · t = เวลา (วินาที) · คืนค่า +1/-1 เมื่อนับได้เพิ่ม/ลด 1 แผ่น, 0 = ไม่เปลี่ยน
LabelCounter.prototype.push = function (v, t) {
  this.n++;
  if (this.base === null) this.base = v;
  var dev = v - this.base;
  this.base += (v - this.base) * (this.n < 30 ? 0.1 : this.moving ? 0.02 : 0.002);  // baseline ปรับตามแสงที่เปลี่ยน · หยุดนิ่งแทบไม่ปรับ
  if (this.series.length > 240) this.series.shift();
  this.series.push(dev);
  // หาขั้วของสัญญาณ (ช่องว่างแคบ → ความเบ้ไปด้านช่องว่าง) จาก ~1.5 วินาทีแรก แล้วย้อนนับเฟรมที่เก็บไว้
  if (!this.pol) {
    this.devs.push([dev, t, this.dir]);
    if (this.devs.length >= 45) {
      var m = 0, s2 = 0, s3 = 0, i, d = this.devs;
      for (i = 0; i < d.length; i++) m += d[i][0]; m /= d.length;
      for (i = 0; i < d.length; i++) { var x = d[i][0] - m; s2 += x * x; s3 += x * x * x; }
      var sk = s3 / d.length / Math.pow(s2 / d.length + 1e-9, 1.5);
      this.pol = Math.abs(sk) < 0.15 ? 0 : (sk > 0 ? 1 : -1);
      if (!this.pol) { if (this.devs.length > 120) this.devs.shift(); return 0; }
      var before = this.count;
      for (i = 0; i < d.length; i++) this.step(d[i][0], d[i][1], d[i][2]);
      this.devs = [];
      return this.count - before;
    }
    return 0;
  }
  return this.step(dev, t, this.dir);
};
LabelCounter.prototype.pulseRef = function () {
  if (this.pulses.length < 4) return 0;
  var a = this.pulses.slice().sort(function (p, q) { return p - q; });
  return a[Math.floor(a.length * 0.8)];
};
LabelCounter.prototype.step = function (dev, t, dir) {
  var x2 = dev * this.pol, fl = this.floor();
  var per = this.period(), minGap = per ? per * 0.5 : 0.06;
  if (this.state === 0) {
    if (x2 > fl) { this.state = 1; this.peak = x2; }
    return 0;
  }
  if (x2 > this.peak) this.peak = x2;
  if (x2 < this.peak * 0.4 || x2 < fl * 0.5) {              // จบช่วงกระเด้ง 1 ครั้ง
    this.state = 0;
    var ref = this.pulseRef(), need = ref ? Math.max(fl, ref * 0.5) : fl * 1.15;   // ต้องสูงพอเทียบกับช่องว่างจริงที่เคยเห็น
    if (this.peak >= need && t - this.lastT >= minGap) {
      if (this.lastT > 0 && t - this.lastT < 5) { this.periods.push(t - this.lastT); if (this.periods.length > 15) this.periods.shift(); }
      this.pulses.push(this.peak); if (this.pulses.length > 12) this.pulses.shift();
      this.lastT = t; this.count += dir; return dir;
    }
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
