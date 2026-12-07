// นับลาเบลที่วิ่งผ่านกล้อง: รับค่าความสว่างเฉลี่ยของแถบแคบ (ขวางทิศที่ลาเบลเคลื่อนที่) ทีละเฟรม
// ช่องว่างระหว่างแผ่น / รอยตัดไดคัท ทำให้สัญญาณกระเด้งเป็นช่วงสั้นๆ → นับ 1 ช่วง = 1 แผ่น
// ไม่ผูกกับ DOM — ทดสอบด้วย node ได้ (tools/test-labelcount.js)
function LabelCounter(opts) {
  opts = opts || {};
  this.sens = opts.sens || 1;         // ความไว (มาก = จับง่ายขึ้น)
  this.polarity = opts.polarity || 0; // -1 = ช่องว่างมืดกว่า, +1 = ช่องว่างสว่างกว่า, 0 = ตรวจเอง
  this.reset();
}
LabelCounter.prototype.reset = function () {
  this.count = 0; this.base = null; this.scale = 0; this.state = 0; this.peak = 0; this.lastT = -1e9;
  this.n = 0; this.devs = []; this.pol = this.polarity; this.periods = []; this.series = [];
};
LabelCounter.prototype.period = function () {
  if (this.periods.length < 3) return 0;
  var a = this.periods.slice().sort(function (x, y) { return x - y; });
  return a[a.length >> 1];
};
// v = ความสว่างเฉลี่ยของแถบ (0..255) · t = เวลา (วินาที) · คืนค่า true เมื่อนับได้เพิ่ม 1 แผ่น
LabelCounter.prototype.push = function (v, t) {
  this.n++;
  if (this.base === null) { this.base = v; this.scale = 1; }
  var dev = v - this.base;
  var a = this.n < 30 ? 0.1 : 0.02;                 // baseline ปรับเองช้าๆ รับแสงที่เปลี่ยน
  this.base += (v - this.base) * a;
  this.scale += (Math.abs(dev) - this.scale) * 0.05;
  if (this.series.length > 240) this.series.shift();
  this.series.push(dev);
  // หาขั้วของสัญญาณ (ช่องว่างแคบ → ความเบ้ไปด้านช่องว่าง) จาก ~1.5 วินาทีแรก แล้วย้อนนับเฟรมที่เก็บไว้
  if (!this.pol) {
    this.devs.push([dev, t, this.scale]);
    if (this.devs.length >= 45) {
      var m = 0, s2 = 0, s3 = 0, i, d = this.devs;
      for (i = 0; i < d.length; i++) m += d[i][0]; m /= d.length;
      for (i = 0; i < d.length; i++) { var x = d[i][0] - m; s2 += x * x; s3 += x * x * x; }
      var sk = s3 / d.length / Math.pow(s2 / d.length + 1e-9, 1.5);
      this.pol = Math.abs(sk) < 0.15 ? 0 : (sk > 0 ? 1 : -1);
      if (!this.pol) { if (this.devs.length > 120) this.devs.shift(); return false; }
      var before = this.count;
      for (i = 0; i < d.length; i++) this.step(d[i][0], d[i][1], d[i][2]);
      this.devs = [];
      return this.count > before;
    }
    return false;
  }
  return this.step(dev, t, this.scale);
};
LabelCounter.prototype.step = function (dev, t, scale) {
  var x2 = dev * this.pol, thr = Math.max(2.5 / this.sens, scale * 1.4 / this.sens);
  var per = this.period(), minGap = per ? per * 0.55 : 0.05;
  if (this.state === 0) {
    if (x2 > thr) { this.state = 1; this.peak = x2; }
  } else {
    if (x2 > this.peak) this.peak = x2;
    if (x2 < this.peak * 0.4 || x2 < thr * 0.5) {          // จบช่วงกระเด้ง 1 ครั้ง
      this.state = 0;
      if (t - this.lastT >= minGap) {
        if (this.lastT > 0 && t - this.lastT < 5) { this.periods.push(t - this.lastT); if (this.periods.length > 15) this.periods.shift(); }
        this.lastT = t; this.count++; return true;
      }
    }
  }
  return false;
};
if (typeof module !== 'undefined') module.exports = LabelCounter;
