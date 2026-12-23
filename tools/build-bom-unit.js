// สร้าง js/bom-unit.js (หน่วยของแต่ละรหัส) จากข้อมูล Kingdee ใน repo OnHand-Inventory-Planner
// ลำดับ: BOM (BomSeed.js) → BOM ของใบสั่งผลิต (ProductionMaterialIssueSeed.js) → หน่วยสต๊อก Kingdee (OnHandSeed.js)
// ใช้เมื่อ BOM เปลี่ยน:  node tools/build-bom-unit.js <โฟลเดอร์ repo OnHand-Inventory-Planner>
const fs = require('fs'), path = require('path');
const dir = process.argv[2]; if (!dir) { console.error('ใส่โฟลเดอร์ repo OnHand-Inventory-Planner'); process.exit(1); }
const load = f => { const t = fs.readFileSync(path.join(dir, f), 'utf8'); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); };
const unit = {}, src = {};
function add(name, code, u) { code = String(code || '').trim().toUpperCase(); u = String(u || '').trim(); if (code && u && !unit[code]) { unit[code] = u; src[name] = (src[name] || 0) + 1; } }
const bom = load('BomSeed.js'); bom.rows.forEach(r => add('BOM', r.materialCode, r.unit));
const mo = load('ProductionMaterialIssueSeed.js'), c = mo.fields.indexOf('materialCode'), un = mo.fields.indexOf('unit'); mo.rows.forEach(r => add('ใบสั่งผลิต', r[c], r[un]));
load('OnHandSeed.js').inventory.forEach(r => add('สต๊อก', r.partCode || r.materialCode, r.unit));
const by = {}; Object.keys(unit).sort().forEach(k => (by[unit[k]] = by[unit[k]] || []).push(k));
fs.writeFileSync(path.join(__dirname, '..', 'js', 'bom-unit.js'), '// สร้างอัตโนมัติด้วย tools/build-bom-unit.js — ห้ามแก้มือ · BOM ณ ' + bom.snapshotAt + '\n// หน่วย → รหัสทั้งหมดที่ใช้หน่วยนั้น\nwindow.BOM_UNIT = {\n' +
  Object.keys(by).sort().map(u => JSON.stringify(u) + ': ' + JSON.stringify(by[u].join(' '))).join(',\n') + '\n};\n');
console.log(src, Object.keys(by).map(u => u + ' ' + by[u].length).join(' · '));
