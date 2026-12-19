// อ่าน QR ป้ายงอ/พับตรงมุมกล่อง (js/bentqr.js) ในเธรดแยก → ภาพกล้องไม่หน่วงแม้เครื่องช้า
// รับ { id, w, h, buf: ArrayBuffer RGBA } → ตอบ { id, data: ข้อความ | null, ms }
var V = (self.location && self.location.search) || '';
importScripts('vendor/jsqr.js' + V, 'partialqr.js' + V, 'bentqr.js' + V);
self.onmessage = function (e) {
  var d = e.data, t = Date.now(), text = null;
  try {
    var r = self.decodeBentQR(self.jsQR, new Uint8ClampedArray(d.buf), d.w, d.h);
    text = r && r.data ? r.data : null;
  } catch (err) { text = null; }
  self.postMessage({ id: d.id, data: text, ms: Date.now() - t });
};
