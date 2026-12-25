// พจนานุกรมแปลภาษา: ข้อความไทย → [English, 中文] (ใช้ร่วมกันทั้ง PDA และ H9)
window.I18N_DICT = {
"เที่ยว = จ่ายออก (ออก/ย้ายออก) จากช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว · เอาเข้าช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว (เวลาเดียวกัน = รอบตรวจเดียวกัน ทุก 10 นาที) · นับจากยอด Kingdee ที่เปลี่ยน เฉพาะช่องในผัง (ไม่รวม Public area) · เวลา = เที่ยว × เวลาต่อเที่ยว": [
"Trip = issue (out/move out) from the same bin at the same time counts as 1 trip · putting into the same bin at the same time counts as 1 trip (same time = same 10-minute check cycle) · counted from Kingdee quantity changes, map bins only (excluding Public area) · time = trips × time per trip",
"趟次 = 同一时间从同一库位发出（出库/移出）算 1 趟 · 同一时间放入同一库位算 1 趟（同一时间 = 同一 10 分钟检查周期）· 按 Kingdee 数量变化统计，仅限布局图中的库位（不含 Public area）· 时间 = 趟次 × 每趟时间"
],
"แอปเทียบของที่สแกนอยู่ในช่องตอนนี้กับยอด Kingdee (รหัส + Lot) · จำนวน = ผลรวมกล่องที่สแกน ลบยอดที่ Kingdee มีในช่องนั้นอยู่แล้ว · ตัดจาก Public area ก่อน · ยังไม่มีปุ่มส่ง": [
"The app compares what is scanned in the bin now with the Kingdee quantity (code + Lot) · quantity = sum of scanned boxes minus what Kingdee already has in that bin · taken from Public area first · no submit button yet",
"应用将当前库位中扫描到的物品与 Kingdee 数量（编码 + Lot）比较 · 数量 = 扫描箱数合计减去 Kingdee 在该库位已有的数量 · 先从 Public area 扣除 · 暂无提交按钮"
],
"ระบบยังไม่ได้รับสิทธิ์ Google Drive สำหรับเก็บรูป — ผู้ดูแลต้องเปิด Google Sheet แล้วกดเมนู PDA Scan → ตั้งค่าเริ่มต้น → อนุญาต (รูปจะรอส่งในเครื่องจนกว่าจะอนุญาต": [
"The system does not yet have Google Drive permission to store photos — the admin must open the Google Sheet and press menu PDA Scan → Initial setup → Allow (photos wait on this device until allowed",
"系统尚未获得用于存储照片的 Google Drive 权限 — 管理员需打开 Google Sheet，点击菜单 PDA Scan → 初始设置 → 允许（照片将保存在本机等待，直到获得授权"
],
"ของที่ไม่มีช่องบนชั้นวาง: แปะป้ายเลข + QR ที่กอง/พาเลท แล้วสแกนป้าย (หรือพิมพ์เลข) → สแกน/ใส่จำนวนของในกองนั้น · ใช้กติการอบนับและคนละคนเหมือนช่องปกติ": [
"Items without a shelf bin: stick a number + QR label on the stack/pallet, then scan the label (or type the number) → scan/enter the quantity in that stack · same counting-round and different-counter rules as normal bins",
"没有货架库位的物品：在堆/托盘上贴编号 + QR 标签，然后扫描标签（或输入编号）→ 扫描/输入该堆的数量 · 与普通库位相同的盘点轮次和不同盘点人规则"
],
"เลือกพาเลทใน Stock ที่จะขายพร้อมกัน (พาเลทที่ยังไม่ชั่งต้องใส่น้ำหนักก่อน) → ได้ใบส่งของ (PDF) ใบเดียว · พาเลทที่ขายแล้วจะถูกล็อก": [
"Select pallets in Stock to sell together (unweighed pallets need a weight first) → one delivery note (PDF) · sold pallets are locked",
"在 Stock 中选择一起出售的托盘（未称重的托盘需先输入重量）→ 生成一张送货单（PDF）· 已售托盘将被锁定"
],
"ใช้ค่าเดียวกับแอป Barcode record (เปลี่ยนที่นี่ = เปลี่ยนที่นั่นด้วย ถ้าใช้เครื่องเดียวกัน) · ติดไปกับรายการที่เบิกจากเครื่องนี้": [
"Same setting as the Barcode record app (changing here = changing there too, if on the same device) · attached to items issued from this device",
"与 Barcode record 应用使用相同设置（在此修改 = 同时修改那边，如果是同一设备）· 附加到从本设备领用的记录"
],
"สแกน QR ป้ายงาน หรือพิมพ์เลขงาน แล้วสแกน/ใส่จำนวนของในงานนั้น — ระบบบันทึกเข้าเลขงานนั้นและจับคู่กับยอด Public ของ Kingdee ให้": [
"Scan the job label QR or type the job number, then scan/enter the quantity for that job — the system records it under that job number and matches it with Kingdee's Public quantity",
"扫描工单标签 QR 或输入工单号，然后扫描/输入该工单的数量 — 系统记录到该工单号并与 Kingdee 的 Public 数量匹配"
],
"ไฟล์ต้นทางยังส่งมาทุก 10 นาที แต่ตัวเลขเหมือนเดิมทุกรอบ — ตัวดึงข้อมูล Kingdee ของทีมอาจหยุดทำงาน ยอดที่เห็นอาจไม่ใช่ยอดล่าสุด": [
"The source file still arrives every 10 minutes but the numbers are the same every time — the team's Kingdee data fetcher may have stopped; quantities shown may not be the latest",
"源文件仍每 10 分钟发送一次，但数字每次都相同 — 团队的 Kingdee 数据抓取程序可能已停止，显示的数量可能不是最新的"
],
"พาเลทถัดไปของวันนี้จะได้เลขต่อจากเลขล่าสุดเสมอ (เช่น มี -1 ถึง -4 ลบ -2 → ใบถัดไปคือ -5) กันป้ายที่พิมพ์ไปแล้วซ้ำกับพาเลทใหม่": [
"Today's next pallet always gets the number after the latest one (e.g. -1 to -4, delete -2 → next is -5) so printed labels never duplicate a new pallet",
"今天的下一个托盘总是接在最新编号之后（例如有 -1 到 -4，删除 -2 → 下一个是 -5），避免已打印的标签与新托盘重复"
],
"วันทำงานตัดรอบ 08:00 – 07:59 ของอีกวัน · กะเช้า 08:00–19:59 · กะดึก 20:00–07:59 (สแกนตี 3 ของวันที่ 16 = วันที่ 15 กะดึก": [
"Work day runs 08:00 – 07:59 next day · day shift 08:00–19:59 · night shift 20:00–07:59 (a scan at 3 AM on the 16th = 15th night shift",
"工作日为 08:00 – 次日 07:59 · 白班 08:00–19:59 · 夜班 20:00–07:59（16 日凌晨 3 点的扫描 = 15 日夜班"
],
"ตัวเลขในช่อง: ⚪ = จำนวนรายการใน Kingdee · 🟡 = จำนวนรายการที่ไม่ตรง · 🟣 = จำนวนรายการที่เกิน · แตะช่องเพื่อดูตารางเทียบ": [
"Numbers in bins: ⚪ = items in Kingdee · 🟡 = mismatched items · 🟣 = extra items · tap a bin to see the comparison table",
"库位中的数字：⚪ = Kingdee 中的项目数 · 🟡 = 不一致项目数 · 🟣 = 多出项目数 · 点击库位查看对比表"
],
"ระบบยังไม่ได้รับอนุญาตจากเจ้าของ — ผู้ดูแลต้องเปิด Google Sheet แล้วกดเมนู PDA Scan → ตั้งค่าเริ่มต้น → อนุญาต": [
"The system is not yet authorized by the owner — the admin must open the Google Sheet and press menu PDA Scan → Initial setup → Allow",
"系统尚未获得所有者授权 — 管理员需打开 Google Sheet，点击菜单 PDA Scan → 初始设置 → 允许"
],
"ใส่ช่วงเวลาที่ทำงาน ช่วงที่อยู่นอกนี้ถือเป็นเวลาพัก/นอกเวลา จะไม่นับในการประมาณเวลาจบ (ตั้งค่าเฉพาะเครื่องนี้": [
"Enter working hours; time outside these is treated as breaks/off-hours and is not counted in the finish-time estimate (this device only",
"输入工作时间段，此范围外视为休息/非工作时间，不计入完成时间预估（仅本设备设置"
],
"และ 1 Part อยู่ได้ช่องเดียว — ใส่ Part ลงช่องที่มีของ ต้องเลือกว่า Part เดิมจะสลับไปไหน หรือไป \"รอจัดพื้นที่": [
"and 1 Part can be in only one bin — putting a Part into an occupied bin requires choosing where the old Part goes, or to \"Awaiting space",
"且 1 个 Part 只能在一个库位 — 将 Part 放入有货的库位时，需选择原 Part 换到哪里，或放到\"等待安排位置"
],
"เวลาจัด = ติ๊กครั้งแรก → ครั้งสุดท้ายของแต่ละใบเบิก · กะตามระบบ Barcode record (08:00–20:00 / 20:00–08:00": [
"Picking time = first tick → last tick of each issue slip · shifts follow the Barcode record system (08:00–20:00 / 20:00–08:00",
"备料时间 = 每张领料单第一次勾选 → 最后一次勾选 · 班次按 Barcode record 系统（08:00–20:00 / 20:00–08:00"
],
"ยังไม่ใช่ครั้งถัดไป) ถ้านับครบแล้ว ให้กดปุ่มสีน้ำเงินด้านบนเพื่อปิดครั้งนี้ก่อน จึงจะเริ่มครั้งต่อไปได้": [
"not the next count yet) If counting is complete, press the blue button above to close this count before starting the next",
"还不是下一次）如已盘完，请先按上方蓝色按钮结束本次，才能开始下一次"
],
"ชื่อและ Spec เดียวกันแต่รหัสต่างกัน — ตรวจป้ายว่าไม่ได้สแกนซ้ำ / ผิดรหัส ถ้าถูกต้องจริง กด \"บันทึกต่อ": [
"Same name and Spec but different codes — check the label wasn't scanned twice / wrong code; if it is truly correct, press \"Save anyway",
"名称和 Spec 相同但编码不同 — 检查标签是否重复扫描/编码错误，如确实正确，请按\"继续保存"
],
"ระบบออกเลขต่อจากเลขล่าสุดของรอบนี้ให้เอง และจดไว้ที่เซิร์ฟเวอร์ ทุกเครื่องเห็นตรงกัน · QR = TAG-": [
"The system issues numbers continuing from this round's latest and records them on the server; all devices see the same · QR = TAG-",
"系统自动接续本轮最新编号发放，并记录在服务器上，所有设备一致 · QR = TAG-"
],
"ระบบไม่ลบแถวออกจากชีต แต่ทำเครื่องหมายว่า \"ลบ\" พร้อมชื่อผู้ลบและเวลา (กู้คืนได้จากชีต CountScans": [
"The system doesn't delete rows from the sheet but marks them \"deleted\" with the deleter's name and time (restorable from the CountScans sheet",
"系统不会从表中删除行，而是标记为\"已删除\"并记录删除人和时间（可从 CountScans 表恢复"
],
"สแกน QR กล่องที่จะเอาออกจาก Location (เบิกไปผลิต / ย้ายไปคลังอื่น ฯลฯ) · ไม่ต้องเลือก Location": [
"Scan the QR of boxes to remove from a Location (issued to production / moved to another warehouse etc.) · no need to choose a Location",
"扫描要从 Location 移出的箱子 QR（领用到生产/移到其他仓库等）· 无需选择 Location"
],
"ช่องที่กด \"นับเสร็จ\" แล้วภายหลังลบรายการของครั้งนั้นออกจนหมด — ควรเปิดครั้งนั้นกลับให้นับใหม่": [
"Bins marked \"Count done\" whose items for that count were later all deleted — that count should be reopened for recounting",
"已按\"盘点完成\"但之后该次记录被全部删除的库位 — 应重新打开该次进行重盘"
],
"ประมาณจากความเร็วการนับตอนนี้ หักเวลาพัก/นอกเวลางานแล้ว — ถ้าเปลี่ยนจำนวนคน เวลาจะเปลี่ยนตาม": [
"Estimated from the current counting speed, excluding breaks/off-hours — if the number of people changes, the time changes accordingly",
"根据当前盘点速度估算，已扣除休息/非工作时间 — 人数变化时时间会相应变化"
],
"ใช้ตอนไม่มี Job order ให้เลือก · ทุกเครื่องจะเห็น Job นี้ (ไม่ส่งเข้าระบบ Job-order-tracking": [
"Use when there is no Job order to choose · all devices will see this Job (not sent to the Job-order-tracking system",
"在没有 Job order 可选时使用 · 所有设备都能看到此 Job（不发送到 Job-order-tracking 系统"
],
"ไปนับซ้ำ แก้ในแอปให้ตรงของจริง แล้วกด \"✔ นับซ้ำเสร็จ\" · ถ้ายังไม่ตรงต้องนับซ้ำอีกจนกว่าจะตรง": [
"go recount, correct the app to match the real stock, then press \"✔ Recount done\" · if still mismatched, recount again until it matches",
"去重盘，在应用中修正为与实物一致，然后按\"✔ 重盘完成\" · 如仍不一致，需继续重盘直到一致"
],
"ยอดรอบแรกเป็นตัวตั้ง · ทุกช่องต้องมีคนอื่นนับซ้ำ · นับซ้ำตรงกับรอบแรกถึงจะจบ (ไม่ดู Kingdee": [
"First-round quantity is the baseline · every bin must be recounted by someone else · ends when the recount matches the first round (Kingdee ignored",
"以第一轮数量为基准 · 每个库位都需由其他人重盘 · 重盘与第一轮一致才结束（不看 Kingdee"
],
"พาเลทจะกลับเข้า Stock และหลุดออกจากใบส่งของเดิม (ข้อมูลการขายจะถูกล้าง แต่ยังอยู่ในประวัติ": [
"The pallet returns to Stock and is removed from the old delivery note (sale data is cleared but kept in history",
"托盘将回到 Stock 并从原送货单移除（销售数据会清除，但保留在历史中"
],
"ระบบยังไม่ได้รับอนุญาต — ผู้ดูแลต้องเปิด Google Sheet → เมนู H9 Location → ตั้งค่าเริ่มต้น": [
"The system is not yet authorized — the admin must open the Google Sheet → menu H9 Location → Initial setup",
"系统尚未授权 — 管理员需打开 Google Sheet → 菜单 H9 Location → 初始设置"
],
"แตะช่อง (หรือสแกน QR ช่อง / สแกน-พิมพ์ชื่อพาร์ทในช่องค้นหา) แล้วสแกนของได้เลย (บันทึกลงชีท": [
"Tap a bin (or scan the bin QR / scan-type a part name in the search box) then scan items right away (saved to the sheet",
"点击库位（或扫描库位 QR / 在搜索框扫描或输入零件名称），然后直接扫描物品（保存到表格"
],
"ถ้าเป็นคนละกล่องที่ป้ายเหมือนกัน: ปิดกล้องแล้วสแกนแบบปกติ แล้วกด \"คนละกล่อง — บันทึกเพิ่ม": [
"If it's a different box with the same label: close the camera, scan normally, then press \"Different box — save extra",
"如果是标签相同的另一箱：关闭相机后正常扫描，然后按\"不同箱 — 追加保存"
],
"ไม่ตรง แต่ยังไม่กด \"นับรอบแรกเสร็จ\" — นับให้ครบแล้วกดนับเสร็จ ช่องจะไปอยู่ใน 🔁 ต้องนับซ้ำ": [
"mismatched but \"First count done\" not pressed yet — finish counting and press done; the bin moves to 🔁 Needs recount",
"不一致，但尚未按\"第一轮盘点完成\" — 盘完后按完成，库位将进入 🔁 需重盘"
],
"เพื่อเปิดรอบนับสต๊อก (นับหลายเครื่องพร้อมกันได้ และนับซ้ำครั้งที่ 2, 3, 4 เพื่อยืนยันได้": [
"to open a stock count round (multiple devices can count at once, with recounts #2, #3, #4 to confirm",
"以开启盘点轮次（可多台设备同时盘点，并可进行第 2、3、4 次重盘确认"
],
"⚠ Kingdee ไม่มี Lot นี้เลย — ไม่ทำใบโอน ต้องตรวจ (รับเข้าไม่ครบ / ป้ายผิด / Lot พิมพ์ผิด": [
"⚠ Kingdee has no such Lot at all — no transfer slip; needs checking (incomplete receipt / wrong label / Lot typo",
"⚠ Kingdee 中完全没有此 Lot — 不做调拨单，需检查（收货不完整/标签错误/Lot 输错"
],
"ยังไม่มีรายชื่อแผนก — เลือก \"＋ เพิ่มแผนกใหม่\" หรือให้ผู้ดูแลวางรายชื่อในชีต Departments": [
"No department list yet — choose \"＋ Add new department\" or ask the admin to paste names into the Departments sheet",
"尚无部门列表 — 选择\"＋ 添加新部门\"或请管理员在 Departments 表中填入名单"
],
"ตัวเลขในช่อง = นับไปแล้วกี่ครั้ง · เขียว = ตรง Kingdee (จบ) · แตะช่องเพื่อเริ่มสแกนนับ": [
"Number in bin = times counted · green = matches Kingdee (done) · tap a bin to start scan counting",
"库位中的数字 = 已盘次数 · 绿色 = 与 Kingdee 一致（完成）· 点击库位开始扫描盘点"
],
"เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเปิดผ่าน https) — ใช้ปุ่ม \"ถ่ายรูปแนบ\" เลือกไฟล์แทน": [
"This browser can't open the camera (must be opened via https) — use the \"Attach photo\" button to pick a file instead",
"此浏览器无法打开相机（需通过 https 打开）— 请使用\"拍照附件\"按钮选择文件"
],
"การกด \"นับเสร็จ\" ก่อนเวลาเริ่มรอบจึงไม่ถูกนับ ให้แอดมินเริ่มรอบใหม่ด้วยเวลาที่ถูกต้อง": [
"so \"Count done\" presses before the round start time are not counted; ask an admin to start a new round with the correct time",
"因此在轮次开始时间之前按的\"盘点完成\"不计入，请管理员用正确时间重新开始轮次"
],
"ใส่รหัสพาร์ท แล้วถ่ายรูปให้เห็นชิ้นงานชัด ไม่ทับกัน ถ่ายตรงๆ จากด้านบนหรือด้านปลาย": [
"Enter the part code, then take a clear photo of the pieces, not overlapping, straight from the top or the end",
"输入零件编码，然后清晰拍摄工件，不要重叠，从正上方或端部直拍"
],
"กล่องนี้ยังไม่เคยสแกนเข้าแอป — ดูได้แค่ช่องที่ Kingdee บอกว่ามี Lot นี้ (ด้านล่าง": [
"This box has never been scanned into the app — only the bins where Kingdee says this Lot is are shown (below",
"此箱从未扫描进应用 — 只能查看 Kingdee 显示有此 Lot 的库位（见下方"
],
"ยังไม่ได้เปิดตัวดึงความเคลื่อนไหว — ต้องกดอนุญาตใน Apps Script ครั้งแรก (ฟังก์ชัน": [
"The movement fetcher is not enabled yet — authorize it in Apps Script the first time (function",
"尚未启用变动抓取程序 — 首次需在 Apps Script 中授权（函数"
],
"รายการนี้บันทึกก่อนเริ่มเก็บประวัติเต็ม — การแก้ไขระหว่างทางก่อนหน้านั้นอาจไม่ครบ": [
"This record was saved before full history was kept — earlier edits may be incomplete",
"此记录保存于完整历史记录启用之前 — 之前的修改可能不完整"
],
"กดแก้ → ยกเลิกการปิดตั้งแต่ครั้งที่ผิดขึ้นไป ช่องจะกลับเป็นครั้งนั้นและยังไม่ปิด": [
"Press edit → undo the closes from the wrong count upward; the bin returns to that count and stays open",
"按编辑 → 撤销从错误那次起的结束操作，库位将回到该次且未结束"
],
"ล่าสุดทั้งหมด\" ดึงมาแค่ 800 รายการล่าสุด — เลือก 7 วัน / เลือกวัน เพื่อข้อมูลครบ": [
"\"Latest all\" only fetches the latest 800 records — choose 7 days / a date for complete data",
"\"全部最新\"仅获取最近 800 条记录 — 选择 7 天/指定日期以获取完整数据"
],
"ไม่ได้รับอนุญาตให้ใช้กล้อง — กดอนุญาตกล้องที่แถบที่อยู่ของเบราว์เซอร์แล้วลองใหม่": [
"Camera permission denied — allow the camera in the browser's address bar and try again",
"未获得相机权限 — 请在浏览器地址栏允许相机后重试"
],
"กล่องนี้ยัง \"รอส่ง\" อยู่ในเครื่อง — รอให้ส่งขึ้นระบบก่อน แล้วสแกนเอาออกอีกครั้ง": [
"This box is still \"pending\" on this device — wait for it to upload, then scan it out again",
"此箱在本机仍为\"待发送\" — 等待上传后再扫描移出"
],
"ขายหลายพาเลทพร้อมกัน (ได้ใบส่งของรวม) ใช้ปุ่ม \"🚚 ขายหลายพาเลท\" ในหน้ารายการ": [
"To sell several pallets together (one combined delivery note) use the \"🚚 Sell multiple pallets\" button on the list page",
"多个托盘一起出售（合并送货单）请使用列表页的\"🚚 出售多个托盘\"按钮"
],
"จะนับเป็นของรอบนี้ ช่องอื่นแสดงเป็น \"ยังไม่นับ\" · ทุกเครื่องเห็นรอบเดียวกัน": [
"will count toward this round; other bins show \"Not counted\" · all devices see the same round",
"将计入本轮，其他库位显示为\"未盘点\" · 所有设备看到同一轮次"
],
"ถ้าใช่ จะปิดครั้งนี้เป็น \"ไม่พบของ\" — ถ้ายังไม่ได้สแกน ให้กดกลับไปสแกนก่อน": [
"If yes, this count closes as \"Nothing found\" — if you haven't scanned yet, go back and scan first",
"如果是，本次将以\"未找到物品\"结束 — 如尚未扫描，请先返回扫描"
],
"ไม่รวมพาเลทที่ลบแล้ว · ไฟล์สร้างในเครื่อง ใช้ได้ทั้ง PDA คอมฯ และโทรศัพท์": [
"Deleted pallets excluded · file is created on the device; works on PDA, PC and phone",
"不含已删除的托盘 · 文件在本机生成，PDA、电脑和手机都可使用"
],
"ไม่ได้บันทึก · ปิดกล้องแล้วสแกนแบบปกติเพื่อเลือก \"แบ่งกล่อง\" หรือ \"แทนที่": [
"Not saved · close the camera and scan normally to choose \"Split box\" or \"Replace",
"未保存 · 关闭相机后正常扫描，选择\"拆箱\"或\"替换"
],
"ข้อมูลจะถูกทำเครื่องหมาย \"ลบ\" ในชีต (ไม่หายจริง) เพื่อตรวจสอบย้อนหลังได้": [
"Data will be marked \"deleted\" in the sheet (not really removed) so it can be audited later",
"数据将在表中标记为\"已删除\"（不会真正删除），以便日后核查"
],
"ความคืบหน้าแยกตามรอบ (เทียบกับทุกช่องในโกดัง รวมช่องที่ Kingdee ไม่มีของ": [
"Progress by round (relative to all bins in the warehouse, including bins where Kingdee has no stock",
"按轮次的进度（相对于仓库所有库位，包括 Kingdee 无库存的库位"
],
"🔒 ขายแล้ว — แก้น้ำหนัก / ข้อมูล / ลบไม่ได้ (ถ้าจำเป็นให้กด \"ยกเลิกการขาย": [
"🔒 Sold — weight / data can't be edited or deleted (if necessary press \"Cancel sale",
"🔒 已售 — 不能修改重量/数据或删除（如有必要请按\"取消销售"
],
"❌ ไม่พบกล่องนี้ใน Location ใดเลย (ยังไม่ได้เก็บเข้า หรือเอาออก/ลบไปแล้ว": [
"❌ This box isn't in any Location (not stored yet, or removed/deleted",
"❌ 未在任何 Location 找到此箱（尚未入库，或已移出/删除"
],
"ตัวเลขในช่อง = จำนวนกล่อง (ถ้ามากกว่า 1) · แตะช่องเพื่อดูของในช่องนั้น": [
"Number in bin = number of boxes (if more than 1) · tap a bin to see its contents",
"库位中的数字 = 箱数（大于 1 时）· 点击库位查看其中物品"
],
"ยังไม่มีการจัดพาร์ทในช่วงนี้ — เริ่มนับเมื่อติ๊ก \"เบิกแล้ว\" ในหน้าเบิก": [
"No parts picked in this period — counting starts when \"Issued\" is ticked on the issue page",
"此期间没有备料 — 在领料页勾选\"已领\"后开始计算"
],
"ใช้แล้ว = มีของใน Kingdee หรือมีกล่องที่สแกนในแอป · ไม่นับ Public area": [
"Used = has stock in Kingdee or boxes scanned in the app · Public area not counted",
"已使用 = Kingdee 中有库存或应用中有扫描的箱子 · 不计 Public area"
],
"รายการ (รวมรอจัดพื้นที่) · สรุป — ข้อมูลปัจจุบันรวมการเปลี่ยนช่องแล้ว": [
"items (incl. awaiting space) · Summary — current data including bin changes",
"项（含等待安排位置）· 汇总 — 当前数据已包含库位变更"
],
"ไม่มีช่องว่าง เลือกช่องที่มีของได้ (Part เดิมจะสลับ / ไปรอจัดพื้นที่": [
"No empty bin; you may choose an occupied bin (the old Part will swap / go to awaiting space",
"没有空库位，可选择有货的库位（原 Part 将互换/进入等待安排位置"
],
"ยังไม่ได้อนุญาตกล้อง — เปิดสิทธิ์กล้องให้เบราว์เซอร์ในตั้งค่ามือถือ": [
"Camera not allowed yet — enable camera permission for the browser in phone settings",
"尚未允许相机 — 请在手机设置中为浏览器开启相机权限"
],
"ระบบเก็บ Location เดิม ผู้แก้ไข และเวลาไว้ในชีตเพื่อตรวจสอบย้อนหลัง": [
"The system keeps the old Location, editor and time in the sheet for auditing",
"系统在表中保留原 Location、修改人和时间以便核查"
],
"-เลข · ป้ายใช้ได้เฉพาะรอบนี้ (สแกนป้ายรอบเก่าในรอบใหม่ ระบบจะเตือน": [
"-number · labels are valid only for this round (scanning an old-round label in a new round will warn",
"-编号 · 标签仅限本轮使用（在新一轮扫描旧轮标签会提示"
],
"กรุณากรอกจำนวนเป็นตัวเลข (ถ้าไม่รู้ ให้เลือกหมายเหตุ \"ไม่รู้จำนวน": [
"Please enter the quantity as a number (if unknown, choose the note \"Quantity unknown",
"请输入数字数量（如不知道，请选择备注\"数量未知"
],
"เลือกรุ่นที่จะผลิต แล้วใส่จำนวน → แอปจะบอกว่าต้องไปหยิบ Part จาก": [
"Choose the model to produce and enter the quantity → the app tells you to pick Parts from",
"选择要生产的型号并输入数量 → 应用会告诉你从哪里取 Part"
],
"⚠ ตัดจากช่องที่สแกนเจอ Lot นี้น้อยกว่า Kingdee — อาจยังนับไม่ครบ": [
"⚠ Taken from bins where fewer of this Lot were scanned than Kingdee — counting may be incomplete",
"⚠ 从扫描到此 Lot 少于 Kingdee 的库位扣除 — 可能尚未盘完"
],
"⚠ ไม่อยู่ในรายการ Job ที่ยังไม่ปิด (บันทึกได้ แต่ตรวจเลขอีกครั้ง": [
"⚠ Not in the list of open Jobs (can be saved, but check the number again",
"⚠ 不在未关闭的 Job 列表中（可以保存，但请再次检查编号"
],
"🟠 ยังไม่ได้ต่อ Google Sheet — การเปลี่ยนเก็บในเครื่องนี้เท่านั้น": [
"🟠 Not connected to Google Sheet — changes are stored on this device only",
"🟠 尚未连接 Google Sheet — 更改仅保存在本设备"
],
"กรุณาใส่ชื่อหรือรหัสพนักงานของตัวเอง (อย่างน้อย 2 ตัว ห้ามใช้ 0": [
"Please enter your own name or employee ID (at least 2 characters, not 0",
"请输入你自己的姓名或工号（至少 2 个字符，不能用 0"
],
"ชื่อนี้จะถูกบันทึกเป็นผู้ไล่เช็ค และผู้เปลี่ยน Part ↔ Location": [
"This name is recorded as the checker and the person changing Part ↔ Location",
"此姓名将记录为巡检人及 Part ↔ Location 修改人"
],
"รายการที่บันทึกไม่ได้ (QR ซ้ำในรอบนับนี้) — ดูในรายการด้านล่าง": [
"Records that couldn't be saved (duplicate QR in this count round) — see the list below",
"无法保存的记录（本盘点轮次 QR 重复）— 见下方列表"
],
"📴 ออฟไลน์ — บันทึกได้ จะส่งขึ้น Google Sheet ให้เองเมื่อมีเน็ต": [
"📴 Offline — you can save; it will upload to Google Sheet automatically when online",
"📴 离线 — 可以保存，联网后会自动上传到 Google Sheet"
],
"ข้อมูลยังเก็บในชีต (สถานะ ลบแล้ว) ดูได้โดยติ๊ก \"แสดงที่ลบแล้ว": [
"Data remains in the sheet (status deleted); view it by ticking \"Show deleted",
"数据仍保留在表中（状态为已删除），勾选\"显示已删除\"可查看"
],
"ยอดที่นับเทียบกับยอด Kingdee · ตรงก็จบ · ไม่ตรงให้อีกคนนับซ้ำ": [
"Counted quantity vs Kingdee · match = done · mismatch = another person recounts",
"盘点数量与 Kingdee 对比 · 一致即完成 · 不一致由另一人重盘"
],
"ยังไม่ได้ตั้งรอบนับ — กด \"เริ่มรอบนับ\" ก่อน แล้วค่อยสร้างป้าย": [
"No count round set — press \"Start count round\" first, then create labels",
"尚未设置盘点轮次 — 请先按\"开始盘点轮次\"，再生成标签"
],
"แล้วลากกรอบรอบชิ้นงาน 1–3 ชิ้น (ชิ้นที่ชัดที่สุด) → แอปนับให้": [
"then drag a box around 1–3 pieces (the clearest ones) → the app counts for you",
"然后在 1–3 个工件（最清晰的）周围拖框 → 应用帮你计数"
],
"ในช่องนี้ — ไม่ได้บันทึก · ปิดกล้องแล้วสแกนแบบปกติเพื่อยืนยัน": [
"in this bin — not saved · close the camera and scan normally to confirm",
"在此库位 — 未保存 · 关闭相机后正常扫描以确认"
],
"ไม่มีเน็ต — ต้องเข้าเมนูตั้งค่าตอนมีเน็ตอย่างน้อย 1 ครั้งก่อน": [
"No internet — you must open settings while online at least once first",
"无网络 — 需先在联网时进入设置至少一次"
],
"บันทึกไว้เพื่อจัด Location ภายหลัง · ทุกเครื่องเห็นรายการนี้": [
"Saved for assigning a Location later · all devices see this record",
"已保存，稍后分配 Location · 所有设备都能看到此记录"
],
"รอบนี้จะหายจากรายการในแอป ประวัติการนับและรูปแนบจะยังเก็บไว้": [
"This round will disappear from the app list; count history and photos are kept",
"本轮将从应用列表中消失，盘点历史和照片仍会保留"
],
"ระบบเก็บยอดเดิม ผู้แก้ไข และเวลาไว้ในชีตเพื่อตรวจสอบย้อนหลัง": [
"The system keeps the old quantity, editor and time in the sheet for auditing",
"系统在表中保留原数量、修改人和时间以便核查"
],
"แตะชิ้นที่แอปพลาดเพื่อเพิ่ม · แตะจุดที่ผิดเพื่อลบ (ซูม 🔍 ได้": [
"Tap pieces the app missed to add · tap wrong dots to remove (🔍 zoom available",
"点击应用漏掉的工件以添加 · 点击错误的点以删除（可 🔍 缩放"
],
"แอปจำการสอนไว้ ครั้งหน้าพาร์ทเดียวกันนับได้เลยไม่ต้องลากกรอบ": [
"The app remembers this training; next time the same part counts without dragging a box",
"应用会记住此次训练，下次同一零件无需拖框即可计数"
],
"ไม่พบรหัสนี้ใน BOM / Kingdee / Material Master — กรอกชื่อเอง": [
"Code not found in BOM / Kingdee / Material Master — enter the name manually",
"在 BOM / Kingdee / Material Master 中找不到此编码 — 请手动输入名称"
],
"ยังไม่มี — สแกน Part ที่ไม่มีในระบบแล้วกด \"➕ แจ้ง Part ใหม่": [
"None yet — scan a Part not in the system and press \"➕ Report new Part",
"暂无 — 扫描系统中没有的 Part 后按\"➕ 报告新 Part"
],
"สร้าง QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต) — ใช้ลิงก์ด้านล่างแทน": [
"Can't create QR (internet required) — use the link below instead",
"无法生成 QR（需联网）— 请改用下方链接"
],
"สแกน QR นี้ด้วยกล้องมือถือเพื่อเปิดแอปค้นหา Part ↔ Location": [
"Scan this QR with a phone camera to open the Part ↔ Location search app",
"用手机相机扫描此 QR 打开 Part ↔ Location 搜索应用"
],
"แทนชื่อเดิมด้วยชื่อใหม่ในผลนับสต๊อกและรูปทั้งหมด (ทุกรอบนับ": [
"Replace the old name with the new one in all stock count results and photos (all rounds",
"在所有盘点结果和照片中将旧名称替换为新名称（所有轮次"
],
"⚠ Package นี้ (รหัส + Lot + Package เดียวกัน) มีอยู่แล้วที่": [
"⚠ This Package (same code + Lot + Package) already exists at",
"⚠ 此 Package（相同编码 + Lot + Package）已存在于"
],
"ยังไม่ปิด — รายการที่สแกนไว้ยังอยู่ ต้องกด \"นับเสร็จ\" ใหม่": [
"Not closed — scanned items remain; press \"Count done\" again",
"未结束 — 已扫描的记录仍在，需重新按\"盘点完成\""
],
"ใช้บันทึกว่าใครเป็นคนสแกน / แก้ยอด / ลบ (จำไว้ในเครื่องนี้": [
"Used to record who scans / edits quantity / deletes (remembered on this device",
"用于记录谁扫描/修改数量/删除（保存在本设备"
],
"กติกา: นับครั้งที่ 1 → กดนับเสร็จ → ถ้าไม่ตรง Kingdee ให้": [
"Rule: count #1 → press Count done → if it doesn't match Kingdee,",
"规则：第 1 次盘点 → 按盘点完成 → 如与 Kingdee 不一致，"
],
"พิมพ์ Location แล้ว ② ช่องค้นหา / 📷 สแกน Part จะขึ้นทันที": [
"type the Location, then ② in the search box / 📷 scan a Part and it appears immediately",
"输入 Location，然后在 ② 搜索框 / 📷 扫描 Part 即刻显示"
],
"รายการที่บันทึกไม่ได้ (QR ซ้ำในระบบ) — ดูในรายการด้านล่าง": [
"Records that couldn't be saved (duplicate QR in the system) — see the list below",
"无法保存的记录（系统中 QR 重复）— 见下方列表"
],
"ใช้สองนิ้วถ่าง หรือแตะสองครั้งเพื่อซูม · ลากเพื่อเลื่อนดู": [
"Pinch with two fingers or double-tap to zoom · drag to pan",
"双指张开或双击缩放 · 拖动以移动查看"
],
"🔍 ค้นหาของ: Lot / รหัส / ชื่อ / Location (พิมพ์บางส่วนได้": [
"🔍 Find items: Lot / code / name / Location (partial input allowed",
"🔍 查找物品：Lot / 编码 / 名称 / Location（可输入部分"
],
"ชิ้นงานเล็กเกินไปในรูปนี้ — ถ่ายใกล้ขึ้นหรือถ่ายทีละส่วน": [
"Pieces are too small in this photo — move closer or photograph one section at a time",
"此照片中工件太小 — 请靠近拍摄或分段拍摄"
],
"ยังไม่มีรายการในกองนี้ — สแกนของหรือพิมพ์ชื่อพาร์ทได้เลย": [
"No items in this stack yet — scan items or type a part name",
"此堆尚无记录 — 扫描物品或输入零件名称"
],
"ยังไม่มีรายการในงานนี้ — สแกนของหรือพิมพ์ชื่อพาร์ทได้เลย": [
"No items in this job yet — scan items or type a part name",
"此工单尚无记录 — 扫描物品或输入零件名称"
],
"ลบแล้วผังจะเริ่มนับใหม่ว่างเปล่า ทุกเครื่องจะเห็นผลทันที": [
"After deleting, the map restarts empty; all devices see the result immediately",
"删除后布局图将从空开始重新计数，所有设备立即看到结果"
],
"ใน Location ใดเลย (ยังไม่ได้เก็บเข้า หรือเอาออก/ลบไปแล้ว": [
"in any Location (not stored yet, or removed/deleted",
"在任何 Location（尚未入库，或已移出/删除"
],
"📍 สแกนป้าย Part ที่อยู่ในช่องนี้ — ตรงแล้วไปช่องถัดไปเอง": [
"📍 Scan the label of the Part in this bin — when it matches, it moves to the next bin",
"📍 扫描此库位中 Part 的标签 — 一致后自动进入下一库位"
],
"📴 บันทึกในเครื่องแล้ว จะส่งขึ้น Google Sheet เมื่อมีเน็ต": [
"📴 Saved on this device; will upload to Google Sheet when online",
"📴 已保存在本机，联网后上传到 Google Sheet"
],
"พร้อมสแกน — สแกน QR สินค้า เลือก Location แล้วกด บันทึก": [
"Ready to scan — scan the product QR, choose a Location, then press Save",
"准备扫描 — 扫描产品 QR，选择 Location，然后按保存"
],
"แสดงลูกศร 10 Action ล่าสุด (บันทึก / ย้าย / แก้ยอด / ลบ": [
"Show arrows for the 10 latest Actions (save / move / edit qty / delete",
"显示最近 10 个操作的箭头（保存/移动/修改数量/删除"
],
"แอปจะบอกว่า Part ควรอยู่ช่องไหน → ดูช่องจริง แล้วยืนยัน": [
"The app tells you which bin the Part should be in → look at the real bin, then confirm",
"应用会提示 Part 应在哪个库位 → 查看实际库位后确认"
],
"ไม่มีเน็ต — ต้องต่อเน็ตเพื่อสร้าง Job ให้ทุกเครื่องเห็น": [
"No internet — you need internet to create a Job visible to all devices",
"无网络 — 需要联网才能创建所有设备可见的 Job"
],
"✅ สร้างพาเลทแล้ว — ถ่ายรูปแนบ / พิมพ์ป้ายติดพาเลทได้เลย": [
"✅ Pallet created — attach photos / print the pallet label now",
"✅ 托盘已创建 — 现在可拍照附件/打印托盘标签"
],
"✏ ลากกรอบรอบชิ้นงาน 1–3 ชิ้น (ให้พอดีชิ้น) แล้วกด ▶ นับ": [
"✏ Drag a box around 1–3 pieces (fitting the piece) then press ▶ Count",
"✏ 在 1–3 个工件周围拖框（贴合工件）然后按 ▶ 计数"
],
"Action ล่าสุด เรียงตามเวลา (1 = ล่าสุด, จาง = เก่ากว่า": [
"Latest Actions in time order (1 = latest, faded = older",
"最近操作按时间排序（1 = 最新，淡色 = 较早"
],
"Apps Script URL (/exec) — ว่าง = ใช้ค่าใน js/config.js": [
"Apps Script URL (/exec) — empty = use the value in js/config.js",
"Apps Script URL (/exec) — 留空 = 使用 js/config.js 中的值"
],
"เชื่อมต่อ Google Sheet ไม่สำเร็จ (เน็ตช้า/หลุดชั่วคราว": [
"Couldn't connect to Google Sheet (slow/temporarily lost connection",
"连接 Google Sheet 失败（网络慢/暂时断开"
],
"🟢 เชื่อม Google Sheet แล้ว — ทุกเครื่องเห็นการเปลี่ยน": [
"🟢 Connected to Google Sheet — all devices see changes",
"🟢 已连接 Google Sheet — 所有设备都能看到更改"
],
"Spec นี้มีหลายรหัส — ยืนยันเฉพาะช่องที่ตรงกับของจริง": [
"This Spec has several codes — confirm only bins that match the real item",
"此 Spec 有多个编码 — 只确认与实物一致的库位"
],
"ลิงก์เว็บ — ให้เครื่องอื่นสแกน QR นี้เพื่อเปิดใช้งาน": [
"Web link — let other devices scan this QR to start using it",
"网页链接 — 让其他设备扫描此 QR 即可使用"
],
"โหลดผังใหม่เองทุก 30 วินาที (เฉพาะตอนเปิดหน้าผังอยู่": [
"Reload the map automatically every 30 seconds (only while the map page is open",
"每 30 秒自动重新加载布局图（仅在布局图页面打开时"
],
"👁 โหมดผู้ดูแล (ใส่รหัสตั้งค่าแล้ว) — เห็นยอดของทุกคน": [
"👁 Admin mode (settings code entered) — see everyone's quantities",
"👁 管理员模式（已输入设置密码）— 可查看所有人的数量"
],
"ยังไม่มีรายการ Job order — ต่อเน็ตแล้วกด 🔄 โหลดใหม่": [
"No Job order list yet — connect to the internet and press 🔄 Reload",
"尚无 Job order 列表 — 联网后按 🔄 重新加载"
],
"ยังไม่ได้ตั้งรอบนับ — เทียบกับของทั้งหมดในแอปตอนนี้": [
"No count round set — comparing with everything in the app now",
"尚未设置盘点轮次 — 与应用中当前所有物品对比"
],
"อ่านค่าซ้ำ 2 รอบในครั้งเดียว ระบบตัดให้เหลือ 1 แล้ว": [
"Value read twice in one scan; the system trimmed it to 1",
"一次扫描读取了 2 次，系统已截为 1 次"
],
"ใช้ PDA / หัวสแกนได้: แตะช่องค้นหาแล้วยิงสแกนได้เลย": [
"PDA / scanners supported: tap the search box and scan right away",
"支持 PDA / 扫描枪：点击搜索框后直接扫描"
],
"❌ ยังไม่ได้ใส่ชื่อผู้สแกน — ปิดกล้องแล้วใส่ชื่อก่อน": [
"❌ Scanner name not entered — close the camera and enter a name first",
"❌ 尚未输入扫描人姓名 — 请关闭相机先输入姓名"
],
"🆕 ยังไม่เคยสอนพาร์ทนี้ — ถ่ายรูปแล้วลากกรอบตัวอย่าง": [
"🆕 This part hasn't been trained yet — take a photo and drag a sample box",
"🆕 此零件尚未训练 — 拍照后拖出样本框"
],
"#ตัวเลข = ครั้งที่นับในช่องนั้น · แตะช่องเพื่อเปิด": [
"#number = count number in that bin · tap a bin to open",
"#数字 = 该库位的盘点次数 · 点击库位打开"
],
"QR ผิดรูปแบบ อาจสแกนติดกัน 2 ครั้ง — กรุณาสแกนใหม่": [
"Invalid QR format; it may have been scanned twice together — please scan again",
"QR 格式错误，可能连续扫描了 2 次 — 请重新扫描"
],
"เบราว์เซอร์บล็อกหน้าต่างใหม่ — ใช้ปุ่มบันทึกรูปแทน": [
"The browser blocked the new window — use the save image button instead",
"浏览器阻止了新窗口 — 请改用保存图片按钮"
],
"📱 เก็บเฉพาะในเครื่องนี้ (ยังไม่ได้ต่อ Google Sheet": [
"📱 Stored on this device only (not connected to Google Sheet",
"📱 仅保存在本设备（尚未连接 Google Sheet"
],
"Job order ที่ยังไม่ปิด จากระบบ Job-order-tracking": [
"Open Job orders from the Job-order-tracking system",
"来自 Job-order-tracking 系统的未关闭 Job order"
],
"Kingdee มีรายการนี้ แต่วันนี้ยังไม่มีใครสแกนในแอป": [
"Kingdee has this item, but nobody has scanned it in the app today",
"Kingdee 有此项目，但今天还没有人在应用中扫描"
],
"placeholder=\"Location / รหัส / Spec / ชื่อ\" value": [
"placeholder=\"Location / code / Spec / name\" value",
"placeholder=\"Location / 编码 / Spec / 名称\" value"
],
"ช่องที่มีความเคลื่อนไหวในช่วงนี้มีกรอบส้มประบนผัง": [
"Bins with movement in this period have a dotted orange frame on the map",
"此期间有变动的库位在布局图上显示橙色虚线框"
],
"ยังไม่มี BOM ในเครื่อง — ต่อเน็ตแล้วกด 🔄 โหลดใหม่": [
"No BOM on this device — connect to the internet and press 🔄 Reload",
"本机没有 BOM — 联网后按 🔄 重新加载"
],
"สแกน / พิมพ์ รหัส · Lot · ชื่อพาร์ท · Spec · ช่อง": [
"Scan / type code · Lot · part name · Spec · bin",
"扫描/输入 编码 · Lot · 零件名称 · Spec · 库位"
],
"เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเปิดผ่าน https": [
"This browser can't open the camera (must be opened via https",
"此浏览器无法打开相机（需通过 https 打开"
],
"เบราว์เซอร์บล็อกหน้าต่างใหม่ — อนุญาต Pop-up ก่อน": [
"The browser blocked the new window — allow pop-ups first",
"浏览器阻止了新窗口 — 请先允许弹出窗口"
],
"⚠ สแกนเจอมากกว่าที่ Kingdee มีให้โอน — ส่วนที่ขาด": [
"⚠ Scanned more than Kingdee has available to transfer — the shortfall",
"⚠ 扫描数量多于 Kingdee 可调拨数量 — 不足部分"
],
"⚠ ไม่พบรหัสนี้ใน BOM — ตรวจสอบอีกครั้ง (บันทึกได้": [
"⚠ Code not found in BOM — check again (can still be saved",
"⚠ BOM 中找不到此编码 — 请再次检查（仍可保存"
],
"📷 นับสต๊อกต้องถ่ายรูปแนบอย่างน้อย 1 รูปก่อนบันทึก": [
"📷 Stock count requires at least 1 attached photo before saving",
"📷 盘点需至少附 1 张照片才能保存"
],
"หาชิ้นงานในรูปไม่เจอ — ลองลากกรอบตัวอย่าง 1 ชิ้น": [
"Couldn't find pieces in the photo — try dragging a box around 1 sample piece",
"在照片中找不到工件 — 请尝试框选 1 个样本工件"
],
"ได้อย่างเดียว — คุณนับครั้งก่อนแล้ว บันทึกไม่ได้": [
"view only — you counted an earlier time; cannot save",
"只能查看 — 你已盘过前一次，无法保存"
],
"⚠ จำในเครื่องนี้แล้ว แต่ส่งขึ้นเซิร์ฟเวอร์ไม่ได้": [
"⚠ Remembered on this device but couldn't upload to the server",
"⚠ 已在本机记住，但无法上传到服务器"
],
"📱 แอปย้ายแล้ว แต่ Kingdee ยังไม่ทำรายการ (วันนี้": [
"📱 Moved in the app, but Kingdee hasn't recorded it yet (today",
"📱 应用中已移动，但 Kingdee 尚未处理（今天"
],
"กำลังดึงยอดนับ + ยอด Kingdee ล่าสุดก่อน Export…": [
"Fetching latest counts + Kingdee quantities before export…",
"导出前正在获取最新盘点数和 Kingdee 数量…"
],
"ค้นหา รหัส / ชื่อ / Spec / Lot (พิมพ์บางส่วนได้": [
"Search code / name / Spec / Lot (partial input allowed",
"搜索 编码 / 名称 / Spec / Lot（可输入部分"
],
"ถูกลบแล้ว รายการที่ยังไม่ส่งถูกเก็บไว้ในเครื่อง": [
"was deleted; unsent records are kept on this device",
"已被删除，未发送的记录保留在本机"
],
"ถ้าออกตอนนี้ช่องนี้จะยังไม่ถูกบันทึกว่านับเสร็จ": [
"If you leave now this bin won't be recorded as count done",
"如果现在离开，此库位将不会记录为盘点完成"
],
"พบ Part นี้อยู่ที่ช่องไหน? (ไม่ทราบ กด \"ไม่ระบุ": [
"Which bin is this Part in? (if unknown press \"Not specified",
"此 Part 在哪个库位？（不知道请按\"不指定"
],
"ล้างผลการเช็คทั้งหมดในเครื่องนี้ แล้วเริ่มใหม่?": [
"Clear all check results on this device and start over?",
"清除本机所有巡检结果并重新开始？"
],
"สแกน QR Location ก่อน แล้วสแกนกล่องต่อกันได้เลย": [
"Scan the Location QR first, then scan boxes one after another",
"先扫描 Location QR，然后连续扫描箱子"
],
"📍 หยิบจากชั้นวาง H9 — เรียงตามล็อก เดินทางเดียว": [
"📍 Pick from H9 shelves — sorted by lock, one walking route",
"📍 从 H9 货架取货 — 按锁位排序，一条路线"
],
"จากการนับรูปแล้ว — เลือก Location แล้วกดบันทึก": [
"from photo counting — choose a Location and press Save",
"来自照片计数 — 选择 Location 后按保存"
],
"นับรอบแรกแล้วไม่ตรง Kingdee — ให้อีกคนไปนับซ้ำ": [
"First count didn't match Kingdee — have another person recount",
"第一轮与 Kingdee 不一致 — 请另一人重盘"
],
"หรือพิมพ์รหัส Part ในช่องด้านบน (มีรายการแนะนำ": [
"or type the Part code in the box above (suggestions available",
"或在上方输入 Part 编码（有推荐列表"
],
"เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบอินเทอร์เน็ต": [
"Can't connect to the server; check the internet",
"无法连接服务器，请检查网络"
],
"เซิร์ฟเวอร์กำลังยุ่ง (มีหลายคนส่งข้อมูลพร้อมกัน) — ระบบจะส่งให้อีกครั้งอัตโนมัติ": [
"Server is busy (many people sending at once) — it will be resent automatically",
"服务器繁忙（多人同时提交）— 系统会自动重新发送"
],
"เซิร์ฟเวอร์ตอบช้าเกินไป ลองใหม่อีกครั้ง": [
"The server is responding too slowly; try again",
"服务器响应过慢，请重试"
],
"แบ่งกล่อง หรือ สแกนกล่องเดิมซ้ำ? เลือกด้านล่าง": [
"Split box or scanned the same box twice? Choose below",
"拆箱还是重复扫描同一箱？请在下方选择"
],
"โหลด Job order ไม่ได้ — ใช้ข้อมูลเดิมในเครื่อง": [
"Can't load Job orders — using the data on this device",
"无法加载 Job order — 使用本机已有数据"
],
"โหลดตัวสร้าง Excel ไม่ได้ (ต้องต่ออินเทอร์เน็ต": [
"Can't load the Excel builder (internet required",
"无法加载 Excel 生成器（需联网"
],
"URL ต้องเป็น https://script.google.com/…/exec": [
"URL must be https://script.google.com/…/exec",
"URL 必须是 https://script.google.com/…/exec"
],
"ค้นหา ที่มา / หมายเหตุ / ผู้สร้าง / เลขเอกสาร": [
"Search source / note / creator / document no.",
"搜索 来源 / 备注 / 创建人 / 单据号"
],
"ช่องนี้จะว่าง และ Part จะไปอยู่ \"รอจัดพื้นที่": [
"This bin will be empty and the Part goes to \"Awaiting space",
"此库位将清空，Part 将进入\"等待安排位置"
],
"ต้องต่อเน็ตเพื่อลบรายการที่ส่งขึ้น Sheet แล้ว": [
"Internet required to delete records already sent to the Sheet",
"删除已上传到表格的记录需要联网"
],
"ลองสแกนใหม่ หรือพิมพ์บางส่วนของรหัสเพื่อค้นหา": [
"Try scanning again or type part of the code to search",
"请重新扫描，或输入部分编码搜索"
],
"เครื่องอื่นสแกนไว้) — ตรวจว่าแบ่งกล่องหรือซ้ำ": [
"scanned on another device) — check whether split box or duplicate",
"在其他设备扫描）— 检查是拆箱还是重复"
],
"⏳ กำลังโหลดฉบับล่าสุดจาก WHSYS (อาจถึง 1 นาที": [
"⏳ Loading the latest version from WHSYS (may take up to 1 minute",
"⏳ 正在从 WHSYS 加载最新版本（可能需 1 分钟"
],
"👆 แตะชิ้นที่ยังไม่มีจุด = เพิ่ม · แตะจุด = ลบ": [
"👆 Tap a piece without a dot = add · tap a dot = remove",
"👆 点击没有点的工件 = 添加 · 点击点 = 删除"
],
"คนละกล่อง/แบ่งกล่อง: Package เดียวกันอยู่ที่": [
"Different/split box: the same Package is at",
"不同箱/拆箱：同一 Package 位于"
],
"ต้องเชื่อมต่อ Google Sheet เพื่อจัดการรอบนี้": [
"Google Sheet connection required to manage this round",
"管理本轮需要连接 Google Sheet"
],
"ทันที และมีผลกับช่องที่นับไปแล้วในรอบนี้ด้วย": [
"immediately, and also affects bins already counted in this round",
"立即生效，并影响本轮已盘点的库位"
],
"นับเป็นจำนวนช่อง (รวมรายการในเครื่องที่รอส่ง": [
"Counted in bins (including pending records on devices",
"按库位数计算（含设备上待发送的记录"
],
"ยังไม่ได้ต่อ Google Sheet — สร้าง Job ไม่ได้": [
"Not connected to Google Sheet — can't create a Job",
"尚未连接 Google Sheet — 无法创建 Job"
],
"ย้ายของ: ช่องต้นทาง → ลูกศรแดงชี้ช่องปลายทาง": [
"Item move: source bin → red arrow points to destination bin",
"物品移动：源库位 → 红色箭头指向目标库位"
],
"รหัสตั้งค่า (การเปลี่ยน Location ต้องใช้รหัส": [
"Settings code (changing a Location requires the code",
"设置密码（修改 Location 需要密码"
],
"ส่งการเปลี่ยนที่รออยู่ขึ้น Google Sheet แล้ว": [
"Pending changes have been sent to Google Sheet",
"待发送的更改已上传到 Google Sheet"
],
"เติมข้อมูลจาก QR แล้ว — ตรวจสอบ/แก้ไข แล้วกด": [
"Filled from QR — check/edit, then press",
"已从 QR 填入 — 检查/修改后按"
],
"เอาออกทั้งกล่อง — กล่องจะหายจาก Location นี้": [
"Remove the whole box — the box will disappear from this Location",
"整箱移出 — 此箱将从该 Location 消失"
],
"โหลดตัวสร้าง PDF ไม่ได้ (ต้องต่ออินเทอร์เน็ต": [
"Can't load the PDF builder (internet required",
"无法加载 PDF 生成器（需联网"
],
"✅ เลือกแล้ว: ช่องว่าง (กดอีกครั้งเพื่อยกเลิก": [
"✅ Selected: empty bin (press again to cancel",
"✅ 已选择：空库位（再按一次取消"
],
"💡 เลือกชื่อคน เพื่อดูเส้นทางเดินและลำดับช่อง": [
"💡 Choose a person to see their walking route and bin order",
"💡 选择人员查看其行走路线和库位顺序"
],
"Kingdee ไม่มีในช่องนี้ — ใน Kingdee อยู่ที่": [
"Kingdee doesn't have it in this bin — in Kingdee it is at",
"Kingdee 中此库位没有 — Kingdee 中在"
],
"รหัส + Lot + Package เดียวกัน แต่ป้ายคนละใบ": [
"Same code + Lot + Package but a different label",
"相同编码 + Lot + Package，但标签不同"
],
"โหลดตัวสร้าง QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต": [
"Can't load the QR builder (internet required",
"无法加载 QR 生成器（需联网"
],
"✅ ไม่มีรหัสซ้ำช่อง และไม่มีช่องที่มี 2 Part": [
"✅ No codes in duplicate bins and no bin with 2 Parts",
"✅ 没有重复库位的编码，也没有含 2 个 Part 的库位"
],
"➕ บันทึกเป็นอีกกล่อง — ใส่ยอด/ถ่ายรูปแล้วกด": [
"➕ Save as another box — enter qty/take photo then press",
"➕ 保存为另一箱 — 输入数量/拍照后按"
],
"📷 ต้องถ่ายรูปช่องว่างอย่างน้อย 1 รูปก่อนปิด": [
"📷 Take at least 1 photo of the empty bin before closing",
"📷 结束前至少拍 1 张空库位照片"
],
"Excel สำหรับตรวจ (ไม่ใช่ไฟล์นำเข้า Kingdee": [
"Excel for review (not a Kingdee import file",
"用于核查的 Excel（不是 Kingdee 导入文件"
],
"สแกน / พิมพ์ รหัส · Lot · ชื่อพาร์ท · Spec": [
"Scan / type code · Lot · part name · Spec",
"扫描/输入 编码 · Lot · 零件名称 · Spec"
],
"เลขพาเลทออกให้อัตโนมัติ (วันที่-ลำดับ เช่น": [
"Pallet numbers are issued automatically (date-sequence, e.g.",
"托盘编号自动生成（日期-序号，例如"
],
"เลขในช่อง = จำนวนวันของที่อยู่นานสุดในช่อง": [
"Number in bin = days the oldest item has been in the bin",
"库位中的数字 = 库位中最久物品的天数"
],
"โหลดตัวอ่าน QR ไม่ได้ (ต้องต่ออินเทอร์เน็ต": [
"Can't load the QR reader (internet required",
"无法加载 QR 读取器（需联网"
],
"ไฟล์ Excel (.xlsx) 3 ชีท: Location ทั้งหมด": [
"Excel file (.xlsx), 3 sheets: all Locations",
"Excel 文件（.xlsx）3 个工作表：全部 Location"
],
"ไม่พบพาร์ทในช่องนี้ (ช่องว่าง) ใช่หรือไม่?": [
"No parts found in this bin (empty bin), correct?",
"此库位没有零件（空库位），对吗？"
],
"📷 ยังตรวจรูปแนบไม่ได้ (รอเซิร์ฟเวอร์อัปเดต": [
"📷 Can't check attached photos yet (waiting for server update",
"📷 暂时无法检查附件照片（等待服务器更新"
],
"ของที่อยู่ก่อนนั้นแสดงเป็น \"≥\" (อย่างน้อย": [
"items there before then show as \"≥\" (at least",
"在此之前的物品显示为\"≥\"（至少"
],
"ถ้าเป็นกล่องเดิม ให้ลบรายการใดรายการหนึ่ง": [
"If it's the same box, delete one of the records",
"如果是同一箱，请删除其中一条记录"
],
"➕ คนละกล่อง (ป้ายเหมือนกัน) — บันทึกเพิ่ม": [
"➕ Different box (same label) — save extra",
"➕ 不同箱（标签相同）— 追加保存"
],
"📷 ต้องถ่ายรูปแนบอย่างน้อย 1 รูปก่อนบันทึก": [
"📷 Take at least 1 attached photo before saving",
"📷 保存前至少附 1 张照片"
],
"ช่องที่นับรอบแรกแล้วไม่ตรง Kingdee — ให้": [
"Bins whose first count didn't match Kingdee — have",
"第一轮与 Kingdee 不一致的库位 — 请"
],
"ด้วยยอดเดิม · ประวัติการเอาออกยังเก็บไว้": [
"with the original quantity · removal history is kept",
"使用原数量 · 移出历史仍保留"
],
"รอบนี้ยังไม่เคยสร้างป้าย — เริ่มที่เลข 1": [
"No labels created in this round yet — start at number 1",
"本轮尚未生成标签 — 从编号 1 开始"
],
"สแกน หรือกด ⌨ แล้วพิมพ์ รหัส / ชื่อพาร์ท": [
"Scan, or press ⌨ and type a code / part name",
"扫描，或按 ⌨ 输入编码/零件名称"
],
"เทียบยอด Kingdee ทุก 10 นาที · รอบล่าสุด": [
"Compare with Kingdee every 10 minutes · latest cycle",
"每 10 分钟与 Kingdee 对比 · 最近一次"
],
"โหลด BOM ไม่ได้ — ใช้ข้อมูลเดิมในเครื่อง": [
"Can't load BOM — using the data on this device",
"无法加载 BOM — 使用本机已有数据"
],
"ไม่พบรุ่นนี้ใน BOM — เลือกจากรายการแนะนำ": [
"Model not found in BOM — choose from the suggestions",
"BOM 中找不到此型号 — 请从推荐中选择"
],
"⚠ คลัง Defective / Scrap — ให้คนตรวจก่อน": [
"⚠ Defective / Scrap warehouse — have someone check first",
"⚠ Defective / Scrap 仓 — 请先人工检查"
],
"⚠ เซิร์ฟเวอร์ยังไม่บันทึก \"นับเสร็จ\" ของ": [
"⚠ The server hasn't recorded \"Count done\" for",
"⚠ 服务器尚未记录以下的\"盘点完成\""
],
"กลับแล้ว — นับต่อแล้วกด \"นับเสร็จ\" ใหม่": [
"reverted — keep counting and press \"Count done\" again",
"已退回 — 继续盘点后重新按\"盘点完成\""
],
"ครั้งยังไม่ตรง ต้องนับซ้ำอีกจนกว่าจะตรง": [
"counts still don't match; recount until they match",
"次仍不一致，需继续重盘直到一致"
],
"รูป · อัปโหลดเบื้องหลัง ใช้งานต่อได้เลย": [
"photos · uploading in the background; keep working",
"张照片 · 后台上传中，可继续使用"
],
"เช่น เพิ่มลงไฟล์ Excel แล้ว หรือแจ้งผิด": [
"e.g. added to the Excel file, or reported by mistake",
"例如已加入 Excel 文件，或误报"
],
"⚠️ ไม่พบรุ่นนี้ใน BOM — เลือกรุ่นเองได้": [
"⚠️ Model not found in BOM — you can choose the model yourself",
"⚠️ BOM 中找不到此型号 — 可自行选择型号"
],
"👇 แตะเลือกจากรายการ หรือพิมพ์รหัสให้ครบ": [
"👇 Tap to choose from the list or type the full code",
"👇 点击从列表选择或输入完整编码"
],
"📤 โหมดเอาออก — สแกน QR กล่องที่จะเอาออก": [
"📤 Remove mode — scan the QR of boxes to remove",
"📤 移出模式 — 扫描要移出的箱子 QR"
],
"กรุณากรอกชื่อจริง อย่างน้อย 2 ตัวอักษร": [
"Please enter your real name, at least 2 characters",
"请输入真实姓名，至少 2 个字符"
],
"กรุณาใส่รหัส Part อย่างน้อย 3 ตัวอักษร": [
"Please enter a Part code of at least 3 characters",
"请输入至少 3 个字符的 Part 编码"
],
"คนถัดไปต้องกรอกชื่อของตัวเองก่อนใช้งาน": [
"The next person must enter their own name before use",
"下一位使用前必须输入自己的姓名"
],
"ช่องที่มีการสแกน / ย้าย / กด \"นับเสร็จ": [
"Bins with scans / moves / \"Count done",
"有扫描/移动/\"盘点完成\"的库位"
],
"ทั้ง Kingdee และในแอปไม่มีของในช่องนี้": [
"Neither Kingdee nor the app has stock in this bin",
"Kingdee 和应用中此库位都没有物品"
],
"นับซ้ำ (ครั้งที่ 2, 3, 4…) จนกว่าจะตรง": [
"Recount (#2, #3, #4…) until it matches",
"重盘（第 2、3、4… 次）直到一致"
],
"ลูกศร 10 ความเคลื่อนไหว Kingdee ล่าสุด": [
"Arrows for the 10 latest Kingdee movements",
"最近 10 次 Kingdee 变动的箭头"
],
"ล้างที่ติ๊กเบิกไว้ทั้งหมดของใบเบิกนี้?": [
"Clear all issue ticks for this issue slip?",
"清除此领料单的所有领料勾选？"
],
"สแกนต่อได้เลย รูปจะส่งเองเมื่อมีสัญญาณ": [
"Keep scanning; photos upload when there is signal",
"继续扫描，有信号时照片会自动发送"
],
"ไม่ใส่รหัสก็นับได้ แต่แอปจะไม่จำการสอน": [
"You can count without a code, but the app won't remember the training",
"不输入编码也能计数，但应用不会记住训练"
],
"📴 บันทึกในเครื่องแล้ว จะส่งเมื่อมีเน็ต": [
"📴 Saved on this device; will upload when online",
"📴 已保存在本机，联网后发送"
],
"🔁 กล่องเดิม ป้ายใหม่ — แทนที่รายการที่": [
"🔁 Same box, new label — replace the record at",
"🔁 同一箱新标签 — 替换以下记录"
],
"กลับเป็นยังไม่ปิด (ต้องกดนับเสร็จใหม่": [
"back to not closed (press Count done again",
"退回未结束（需重新按盘点完成"
],
"พิมพ์หรือแตะเพื่อเลือก เลข Job / รุ่น": [
"Type or tap to choose Job no. / model",
"输入或点击选择 Job 号/型号"
],
"หากต้องการนับรอบที่ 2 กรอกยอดด้านล่าง": [
"To do count #2, enter the quantity below",
"如需进行第 2 次盘点，请在下方输入数量"
],
"⚠ มีกล่องที่ไม่มีจำนวน — ใส่จำนวนก่อน": [
"⚠ Some boxes have no quantity — enter quantities first",
"⚠ 有箱子没有数量 — 请先输入数量"
],
"✂ แบ่งกล่อง / คนละกล่อง — บันทึกเพิ่ม": [
"✂ Split box / different box — save extra",
"✂ 拆箱/不同箱 — 追加保存"
],
"Job ที่ยังไม่ปิด — แตะช่องเพื่อเลือก": [
"Open Jobs — tap to choose",
"未关闭的 Job — 点击选择"
],
"คนถัดไปต้องกรอกชื่อของตัวเองก่อนสแกน": [
"The next person must enter their own name before scanning",
"下一位扫描前必须输入自己的姓名"
],
"ค่าเริ่มต้น 08:00-12:00, 13:00-17:00": [
"Default 08:00-12:00, 13:00-17:00",
"默认 08:00-12:00, 13:00-17:00"
],
"พิมพ์ซ้ำได้เฉพาะเลขที่ออกไปแล้ว (ถึง": [
"Reprint only numbers already issued (up to",
"只能重印已发放的编号（到"
],
"พิมพ์รหัส / ชื่อ / Spec หรือสแกนป้าย": [
"Type code / name / Spec or scan a label",
"输入编码/名称/Spec 或扫描标签"
],
"เล็งป้าย QR / บาร์โค้ด ให้อยู่ในกรอบ": [
"Aim the QR / barcode label inside the frame",
"将 QR/条码标签对准框内"
],
"ไม่พบคอลัมน์ Job order / Order model": [
"Job order / Order model column not found",
"找不到 Job order / Order model 列"
],
"➕ สร้าง Job ใหม่ (ไม่มี Job ให้เลือก": [
"➕ Create a new Job (no Job to choose",
"➕ 新建 Job（没有可选的 Job"
],
"? (จะหายจากรายการ Job ของทุกเครื่อง": [
"? (it will disappear from every device's Job list",
"？（将从所有设备的 Job 列表中消失"
],
"Kingdee มี แต่นับเสร็จแล้วไม่เจอของ": [
"Kingdee has it, but nothing was found after counting",
"Kingdee 有，但盘点完成后未找到"
],
"การแก้จะเก็บน้ำหนักเดิมไว้ในประวัติ": [
"Editing keeps the old weight in history",
"修改会在历史中保留原重量"
],
"กำลังส่งข้อมูล รอสักครู่แล้วลองใหม่": [
"Sending data, please wait and try again",
"正在发送数据，请稍后重试"
],
"ดึงข้อมูลจาก Google Sheet ไม่สำเร็จ": [
"Couldn't fetch data from Google Sheet",
"从 Google Sheet 获取数据失败"
],
"ต้องลากกรอบตัวอย่างอย่างน้อย 1 ชิ้น": [
"Drag a sample box around at least 1 piece",
"至少框选 1 个样本工件"
],
"รายการนี้ส่งไปแล้ว กรุณาแก้อีกครั้ง": [
"This record has already been sent; please edit again",
"此记录已发送，请重新修改"
],
"แต่ Kingdee ไม่ได้บอกว่าอยู่ช่องนี้": [
"but Kingdee doesn't say it's in this bin",
"但 Kingdee 未显示在此库位"
],
"แล้ว (หายจากการค้นหาหลังเปิดแอปใหม่": [
"(disappears from search after reopening the app",
"（重新打开应用后从搜索中消失"
],
"ไม่มี Location นี้ในผัง (เช่น L3-05": [
"This Location isn't on the map (e.g. L3-05",
"布局图中没有此 Location（如 L3-05"
],
"ไม่ได้ใส่รหัสพาร์ท — ไม่ได้จำการสอน": [
"No part code entered — training not remembered",
"未输入零件编码 — 未记住训练"
],
"⏳ กำลังหาว่ากล่องนี้สแกนไว้ช่องไหน…": [
"⏳ Finding which bin this box was scanned in…",
"⏳ 正在查找此箱扫描在哪个库位…"
],
"⚠️ ช่องนี้มีคนนับรอบที่ 1 แล้ว (โดย": [
"⚠️ This bin already has count #1 (by",
"⚠️ 此库位已有第 1 次盘点（由"
],
"⬜ ช่องว่างในระบบ (ไม่มี Part ผูกไว้": [
"⬜ Empty bin in the system (no Part assigned",
"⬜ 系统中的空库位（未绑定 Part"
],
"📈 ความเคลื่อนไหว Kingdee ของช่องนี้": [
"📈 Kingdee movements for this bin",
"📈 此库位的 Kingdee 变动"
],
"กรุณาสร้างหรือเลือกรอบนับสต๊อกก่อน": [
"Please create or choose a stock count round first",
"请先创建或选择盘点轮次"
],
"กล่องนี้ไม่มียอด — เอาออกทั้งกล่อง": [
"This box has no quantity — remove the whole box",
"此箱没有数量 — 整箱移出"
],
"ช่องที่ไม่ตรงไปอยู่ใน 🔁 ต้องนับซ้ำ": [
"Mismatched bins go to 🔁 Needs recount",
"不一致的库位进入 🔁 需重盘"
],
"ดูอย่างเดียว ยังไม่ส่งเข้า Kingdee": [
"View only, not sent to Kingdee yet",
"仅查看，尚未发送到 Kingdee"
],
"บันทึก URL แล้ว — กรุณาใส่รหัสใหม่": [
"URL saved — please enter the code again",
"URL 已保存 — 请重新输入密码"
],
"บันทึกแค่ Part ใหม่ (ยังไม่ใส่ช่อง": [
"Save only the new Part (no bin yet",
"仅保存新 Part（尚未放入库位"
],
"ยอดยังไม่ตรงกัน — กรุณานับครั้งที่": [
"Quantities still don't match — please do count #",
"数量仍不一致 — 请进行第"
],
"ยังไม่มี — ทุกช่องตรงตามไฟล์ Excel": [
"None — all bins match the Excel file",
"暂无 — 所有库位与 Excel 文件一致"
],
"ยังไม่มีผลนับที่บันทึกไว้ในเครื่อง": [
"No count results saved on this device yet",
"本机尚无已保存的盘点结果"
],
"รายละเอียดอื่น เช่น ปลายทาง (ถ้ามี": [
"Other details, e.g. destination (if any",
"其他详情，如目的地（如有"
],
"สแกนช่อง / ป้าย Part เพื่อนับสต๊อก": [
"Scan a bin / Part label to count stock",
"扫描库位/Part 标签进行盘点"
],
"เปิดอัปเดตอัตโนมัติ (ทุก 30 วินาที": [
"Turn on auto update (every 30 seconds",
"开启自动更新（每 30 秒"
],
"เลือก \"บันทึกเป็น PDF\" ในหน้าพิมพ์": [
"Choose \"Save as PDF\" on the print page",
"在打印页面选择\"另存为 PDF\""
],
"เอาออกบางส่วน — กล่องยังอยู่ เหลือ": [
"Partial removal — the box stays, remaining",
"部分移出 — 箱子仍在，剩余"
],
"แอปมีการสแกนรายการนี้ในวันเดียวกัน": [
"The app scanned this item on the same day",
"应用在同一天扫描过此项目"
],
"ไม่ตรง Kingdee — ส่งให้อีกคนนับซ้ำ": [
"Doesn't match Kingdee — send to another person to recount",
"与 Kingdee 不一致 — 交给另一人重盘"
],
"กรุณากรอกชื่ออย่างน้อย 2 ตัวอักษร": [
"Please enter a name of at least 2 characters",
"请输入至少 2 个字符的姓名"
],
"กรุณาใส่เลขที่เอกสาร / ผู้รับซื้อ": [
"Please enter the document no. / buyer",
"请输入单据号/买方"
],
"ข้อความยาวผิดปกติ — กรุณาสแกนใหม่": [
"Unusually long text — please scan again",
"文本异常过长 — 请重新扫描"
],
"ช่อง (รวมช่องว่าง) · Part ทั้งหมด": [
"bins (incl. empty) · all Parts",
"库位（含空库位）· 全部 Part"
],
"ทันที — พิมพ์แปะที่ช่องชั้นวางได้": [
"immediately — print and stick on the shelf bin",
"立即 — 可打印贴在货架库位上"
],
"นับช่องนี้เสร็จ\" — ระบบจึงยังเป็น": [
"Bin count done\" — so the system still shows",
"本库位盘点完成\" — 因此系统仍为"
],
"นับเจอ แต่ Kingdee ไม่มีในช่องนี้": [
"Found by counting, but Kingdee doesn't have it in this bin",
"盘点发现，但 Kingdee 中此库位没有"
],
"พิมพ์ Location ที่จะเก็บ Part นี้": [
"Type the Location to store this Part",
"输入存放此 Part 的 Location"
],
"ยกเลิกแล้ว — สแกนรายการใหม่ได้เลย": [
"Cancelled — scan a new item",
"已取消 — 可扫描新项目"
],
"ยังไม่เช็ค — สแกนป้าย Part ในช่อง": [
"Not checked — scan the Part label in the bin",
"未检查 — 扫描库位中的 Part 标签"
],
"รหัส / Lot / จำนวน ตรงกับ Kingdee": [
"Code / Lot / quantity match Kingdee",
"编码/Lot/数量与 Kingdee 一致"
],
"รหัส Part, Spec หรือชื่อ — หรือกด": [
"Part code, Spec or name — or press",
"Part 编码、Spec 或名称 — 或按"
],
"ลูกศร = 10 รายการล่าสุดของช่วงนี้": [
"Arrows = 10 latest records in this period",
"箭头 = 此期间最近 10 条记录"
],
"หักเวลาพัก/นอกเวลา) · แตะเพื่อแก้": [
"excluding breaks/off-hours) · tap to edit",
"扣除休息/非工作时间）· 点击修改"
],
"อายุ Lot = อายุมากสุดที่เป็นไปได้": [
"Lot age = the oldest possible age",
"Lot 天数 = 可能的最长天数"
],
"เซิร์ฟเวอร์ตอบกลับผิดรูปแบบ (HTTP": [
"Server returned an invalid response (HTTP",
"服务器返回格式错误（HTTP"
],
"แต่ยังไม่มี Location ในชั้นวางนี้": [
"but this shelf has no Location yet",
"但此货架尚无 Location"
],
"ไม่พบพาเลท — กด \"＋ สร้างพาเลทใหม่": [
"No pallet found — press \"＋ Create new pallet",
"未找到托盘 — 按\"＋ 新建托盘"
],
"ℹ️ ชื่อเหมือนกัน แต่คนละรหัส/Spec": [
"ℹ️ Same name but different code/Spec",
"ℹ️ 名称相同但编码/Spec 不同"
],
"กด \"✔ สแกนครบ นับช่องนี้เสร็จ\" →": [
"Press \"✔ All scanned, bin count done\" →",
"按\"✔ 已扫完，本库位盘点完成\" →"
],
"กรอกชื่อผู้ใช้งานก่อนเริ่มใช้แอป": [
"Enter a user name before using the app",
"使用应用前请先输入用户名"
],
"ของชิ้นเดียวกันอาจแยกเก็บ 2 ช่อง": [
"The same item may be stored in 2 bins",
"同一物品可能分放在 2 个库位"
],
"จำนวนต้องเป็นตัวเลข หรือเว้นว่าง": [
"Quantity must be a number or left blank",
"数量必须是数字或留空"
],
"ยอด Kingdee ไม่เปลี่ยนเลยตั้งแต่": [
"Kingdee quantities haven't changed since",
"Kingdee 数量自以下时间起未变化"
],
"รายการนับสต๊อกล่าสุด (เครื่องนี้": [
"Latest stock count records (this device",
"最近的盘点记录（本设备"
],
"สแกน Part / พิมพ์ช่อง เช่น L3-05": [
"Scan a Part / type a bin, e.g. L3-05",
"扫描 Part / 输入库位，如 L3-05"
],
"สแกน QR ของ Location หรือกดเลือก": [
"Scan the Location QR or tap to choose",
"扫描 Location QR 或点击选择"
],
"เลขที่เอกสาร / ผู้รับซื้อ (ถ้ามี": [
"Document no. / buyer (if any",
"单据号/买方（如有"
],
"เว้นว่าง = ใช้ค่าใน js/config.js": [
"Blank = use the value in js/config.js",
"留空 = 使用 js/config.js 中的值"
],
"⬇️ Export ข้อมูล Location / Part": [
"⬇️ Export Location / Part data",
"⬇️ 导出 Location / Part 数据"
],
"⬜ ช่องว่าง — ไม่มีพาร์ทในช่องนี้": [
"⬜ Empty bin — no parts in this bin",
"⬜ 空库位 — 此库位没有零件"
],
"Kingdee ไม่ได้บอกว่าอยู่ช่องนี้": [
"Kingdee doesn't say it's in this bin",
"Kingdee 未显示在此库位"
],
"Part เดิมจะไปอยู่ \"รอจัดพื้นที่": [
"The old Part goes to \"Awaiting space",
"原 Part 将进入\"等待安排位置"
],
"ช่องที่ยอดนับ 1 และ 2 ไม่ตรงกัน": [
"Bins where counts 1 and 2 don't match",
"第 1 次和第 2 次盘点不一致的库位"
],
"ยังไม่มีข้อมูลการนับในรอบไหนเลย": [
"No count data in any round yet",
"所有轮次都还没有盘点数据"
],
"รูปแบบช่องไม่ถูกต้อง เช่น L3-07": [
"Invalid bin format, e.g. L3-07",
"库位格式错误，例如 L3-07"
],
"อยู่ในอนาคต — เซิร์ฟเวอร์ตอนนี้": [
"is in the future — the server now",
"在未来 — 服务器当前"
],
"อัปเดต BOM ล่าสุดจาก WHSYS แล้ว": [
"Updated the latest BOM from WHSYS",
"已从 WHSYS 更新最新 BOM"
],
"แล้ว — ครั้งถัดไปต้องเป็นคนละคน": [
"already — the next count must be a different person",
"— 下一次必须由不同的人盘点"
],
"ใส่ไว้ แอปจะจำการสอนของพาร์ทนี้": [
"entered, the app will remember the training for this part",
"已输入，应用将记住此零件的训练"
],
"⚠ Package เดียวกันมีอยู่แล้วที่": [
"⚠ The same Package already exists at",
"⚠ 同一 Package 已存在于"
],
"📊 ดูสรุปแยก Line / ชั้น / กลุ่ม": [
"📊 Summary by Line / shelf / group",
"📊 按 Line / 货架 / 分组汇总"
],
"📊 สรุปรายวัน · เวลาโฟล์คลิฟท์ ≈": [
"📊 Daily summary · forklift time ≈",
"📊 每日汇总 · 叉车时间 ≈"
],
"📍 Lot นี้ทั้งหมดใน Kingdee อยู่": [
"📍 All of this Lot in Kingdee is at",
"📍 Kingdee 中此 Lot 全部位于"
],
"Job order / รุ่น เช่น SCDD2025": [
"Job order / model, e.g. SCDD2025",
"Job order / 型号，如 SCDD2025"
],
"ของที่ Kingdee ยังไม่ได้ลงช่อง": [
"Items Kingdee hasn't put into a bin yet",
"Kingdee 尚未放入库位的物品"
],
"ช่อง (อาจแบ่งกล่อง หรือสแกนซ้ำ": [
"bins (maybe split box or duplicate scan",
"个库位（可能拆箱或重复扫描"
],
"ทั้งหมด (นับ 1 + นับ 2 + นับ 3": [
"Total (count 1 + count 2 + count 3",
"全部（第 1 次 + 第 2 次 + 第 3 次"
],
"บันทึกแล้วไปช่องถัดไปอัตโนมัติ": [
"After saving, go to the next bin automatically",
"保存后自动进入下一库位"
],
"ยังไม่ตรง — ต้องนับซ้ำอีกครั้ง": [
"Still mismatched — needs another recount",
"仍不一致 — 需再次重盘"
],
"ยังไม่ได้ตั้งค่า API URL (กด ⚙": [
"API URL not set (press ⚙",
"尚未设置 API URL（按 ⚙"
],
"ระบบมีของ ยังไม่ได้นับในรอบนี้": [
"In the system, not counted in this round yet",
"系统中有，本轮尚未盘点"
],
"รายการ · เรียง Lot เก่าสุดก่อน": [
"items · oldest Lot first",
"项 · 最早 Lot 优先"
],
"รายการนี้ยังไม่ได้บันทึกในระบบ": [
"This record hasn't been saved in the system",
"此记录尚未保存到系统"
],
"ออฟไลน์ — เช็คกล่องในแอปไม่ได้": [
"Offline — can't check boxes in the app",
"离线 — 无法在应用中检查箱子"
],
"เลขในช่อง = ลำดับที่ไปช่องนั้น": [
"Number in bin = visit order",
"库位中的数字 = 到达顺序"
],
"เล็งให้เห็นของชัด แล้วกด \"ถ่าย": [
"Aim so the item is clear, then press \"Shoot",
"对准使物品清晰，然后按\"拍摄"
],
"แตะรูปเพื่อเปิดใน Google Drive": [
"Tap the photo to open in Google Drive",
"点击照片在 Google Drive 中打开"
],
"ในช่องนี้ — ตรวจป้ายก่อนบันทึก": [
"in this bin — check the label before saving",
"在此库位 — 保存前请检查标签"
],
"↩️ ยกเลิกการขาย (คืนเข้า Stock": [
"↩️ Cancel sale (return to Stock",
"↩️ 取消销售（退回 Stock"
],
"⚠ ช่องที่ชื่อนี้นับซ้ำ 2 ครั้ง": [
"⚠ Bins counted twice by this name",
"⚠ 此姓名重复盘点 2 次的库位"
],
"✔ เชื่อมต่อได้ เวลาเซิร์ฟเวอร์": [
"✔ Connected, server time",
"✔ 连接成功，服务器时间"
],
"Kingdee เปลี่ยน (ช่วงที่เลือก": [
"Kingdee changed (selected period",
"Kingdee 变化（所选期间"
],
"Location / รหัส / Spec / ชื่อ": [
"Location / code / Spec / name",
"Location / 编码 / Spec / 名称"
],
"กรอง รหัส · Lot · ชื่อ · Spec": [
"Filter code · Lot · name · Spec",
"筛选 编码 · Lot · 名称 · Spec"
],
"กรอง รหัส · Lot · ชื่อ · ช่อง": [
"Filter code · Lot · name · bin",
"筛选 编码 · Lot · 名称 · 库位"
],
"ค้นช่อง / รหัส / ชื่อ / คนแก้": [
"Search bin / code / name / editor",
"搜索 库位 / 编码 / 名称 / 修改人"
],
"ค้นรหัส / ชื่อ / Spec / กลุ่ม": [
"Search code / name / Spec / group",
"搜索 编码 / 名称 / Spec / 分组"
],
"ช่องที่บันทึก/ย้ายของเข้าแล้ว": [
"Bins with items saved/moved in",
"已保存/移入物品的库位"
],
"ด้านหน้า: รายละเอียดที่ไม่ตรง": [
"Front: mismatch details",
"正面：不一致详情"
],
"ด้านหลัง: รายละเอียดที่ไม่ตรง": [
"Back: mismatch details",
"背面：不一致详情"
],
"พิมพ์หมายเหตุเพิ่มเติม (ถ้ามี": [
"Type additional notes (if any",
"输入附加备注（如有"
],
"มีของแต่จำนวนหรือรายการไม่ตรง": [
"Has items but quantity or items don't match",
"有物品但数量或项目不一致"
],
"ยังไม่ชั่ง เว้นว่างไว้ก่อนได้": [
"Not weighed — can be left blank for now",
"未称重 — 可先留空"
],
"ยังไม่ได้ตั้งค่า Google Sheet": [
"Google Sheet not configured",
"尚未设置 Google Sheet"
],
"รายงาน + รูปถ่ายของแต่ละพาเลท": [
"Report + photos of each pallet",
"报告 + 每个托盘的照片"
],
"ลากกรอบรอบชิ้นงานตัวอย่างก่อน": [
"Drag a box around a sample piece first",
"请先框选样本工件"
],
"อยู่แล้ว แต่รหัสสินค้าต่างกัน": [
"already, but the product code differs",
"已存在，但产品编码不同"
],
"แจ้งเป็น Part ใหม่ไว้แล้ว โดย": [
"Already reported as a new Part by",
"已报告为新 Part，报告人"
],
"แต่มีใน Public area (ด้านล่าง": [
"but in Public area (below",
"但在 Public area（见下方"
],
"แยกต่างหาก ไม่กระทบยอดเก่า) →": [
"separate, doesn't affect old quantities) →",
"分开处理，不影响原数量）→"
],
"แล้ว — ใส่ยอดที่นับได้ แล้วกด": [
"— enter the counted quantity then press",
"— 输入盘点数量后按"
],
"ใช่ (อยู่ก่อนเริ่มเก็บประวัติ": [
"yes (before history was kept",
"是（在开始记录历史之前"
],
"ไม่มีช่องนี้ในผัง (เช่น L3-07": [
"This bin isn't on the map (e.g. L3-07",
"布局图中没有此库位（如 L3-07"
],
"ไม่มีรายการ Public ใน Kingdee": [
"No Public items in Kingdee",
"Kingdee 中没有 Public 项目"
],
"ไม่มีรายการในเงื่อนไขที่เลือก": [
"No items match the selected filter",
"没有符合所选条件的项目"
],
"ไล่ตามช่อง — สแกน Part ในช่อง": [
"Check by bin — scan the Part in the bin",
"按库位巡检 — 扫描库位中的 Part"
],
"⏳ กำลังโหลด Job ที่ยังไม่ปิด…": [
"⏳ Loading open Jobs…",
"⏳ 正在加载未关闭的 Job…"
],
"➕ แจ้ง Part ใหม่ (ไม่มีในระบบ": [
"➕ Report new Part (not in the system",
"➕ 报告新 Part（系统中没有"
],
"🆕 แจ้ง Part ใหม่ (ไม่มีในระบบ": [
"🆕 Report new Part (not in the system",
"🆕 报告新 Part（系统中没有"
],
"📝 บันทึกจำนวนนี้ (หน้ากรอกเอง": [
"📝 Save this quantity (manual entry page",
"📝 保存此数量（手动输入页"
],
"🖼 เลือกจากเครื่อง (ได้หลายรูป": [
"🖼 Choose from device (multiple allowed",
"🖼 从设备选择（可多张"
],
"3 รายการก่อนหน้า (เข้ม → จาง": [
"3 previous records (dark → faded",
"前 3 条记录（深 → 浅"
],
"กรุณากรอกชื่อก่อนเริ่มใช้งาน": [
"Please enter a name before starting",
"开始使用前请输入姓名"
],
"กำลังอัปโหลดรูปนี้ รอสักครู่": [
"Uploading this photo, please wait",
"正在上传此照片，请稍候"
],
"ช่องนี้ลงทะเบียนเป็นช่องว่าง": [
"This bin is registered as empty",
"此库位登记为空库位"
],
"ป้ายคนละใบ (Package เดียวกัน": [
"Different label (same Package",
"标签不同（同一 Package"
],
"ยังไม่มีรายการที่สแกน/บันทึก": [
"No items scanned/saved yet",
"尚无扫描/保存的记录"
],
"สาเหตุที่ไม่ตรง (จำนวนรายการ": [
"Mismatch reasons (number of items",
"不一致原因（项目数"
],
"อยู่ที่ Location นี้อยู่แล้ว": [
"is already at this Location",
"已在此 Location"
],
"เช่น นับประจำเดือน / ตรวจซ้ำ": [
"e.g. monthly count / re-check",
"例如月度盘点/复查"
],
"เวลาสิ้นสุดต้องหลังเวลาเริ่ม": [
"End time must be after start time",
"结束时间必须晚于开始时间"
],
"ไม่มีความเคลื่อนไหวในช่วงนี้": [
"No movement in this period",
"此期间没有变动"
],
"⏳ มีใน H9 แต่ยังรอจัดพื้นที่": [
"⏳ In H9 but awaiting space",
"⏳ 在 H9 中但等待安排位置"
],
"▶ เล่นย้อนหลัง / เส้นทางเดิน": [
"▶ Replay / walking route",
"▶ 回放/行走路线"
],
"⚠️ Spec เดียวกัน แต่คนละรหัส": [
"⚠️ Same Spec but different code",
"⚠️ Spec 相同但编码不同"
],
"⚠️ ยืนยันใส่ Part ใหม่ลงช่อง": [
"⚠️ Confirm putting the new Part in the bin",
"⚠️ 确认将新 Part 放入库位"
],
"✏️ เปลี่ยน Part ของ Location": [
"✏️ Change the Part of a Location",
"✏️ 修改 Location 的 Part"
],
"✏️ แก้ข้อมูล: ให้ช่องนี้เป็น": [
"✏️ Edit data: make this bin",
"✏️ 修改数据：将此库位设为"
],
"❌ ไม่อยู่ในรายการเบิกรุ่นนี้": [
"❌ Not in this model's issue list",
"❌ 不在此型号的领料清单中"
],
"⬇️ Export รายการรอจัดพื้นที่": [
"⬇️ Export awaiting-space list",
"⬇️ 导出等待安排位置列表"
],
"📍 Kingdee บอกว่า Lot นี้อยู่": [
"📍 Kingdee says this Lot is at",
"📍 Kingdee 显示此 Lot 位于"
],
"📍 ตั้งเป็น Location ปัจจุบัน": [
"📍 Set as current Location",
"📍 设为当前 Location"
],
"🔒 รอบนับสต๊อกนี้ปิดแล้ว — กด": [
"🔒 This stock count round is closed — press",
"🔒 此盘点轮次已关闭 — 按"
],
"🔓 นับซ้ำเพิ่มเติม (กรณีพิเศษ": [
"🔓 Extra recount (special case",
"🔓 额外重盘（特殊情况"
],
"PDA Scan · Scrap · พิมพ์โดย": [
"PDA Scan · Scrap · printed by",
"PDA Scan · Scrap · 打印人"
],
"Part นี้อยู่ช่องนี้อยู่แล้ว": [
"This Part is already in this bin",
"此 Part 已在此库位"
],
"Part ใหม่ ใส่ช่องแทนของเก่า": [
"New Part replacing the old one in the bin",
"新 Part 替换库位中的旧物品"
],
"กำลังโหลดเลขที่สร้างไปแล้ว…": [
"Loading issued numbers…",
"正在加载已发放的编号…"
],
"ตรงแล้วไปช่องถัดไปอัตโนมัติ": [
"Matched — go to the next bin automatically",
"一致后自动进入下一库位"
],
"ตรวจกับระบบแล้ว ไม่ซ้ำ — กด": [
"Checked with the system, no duplicate — press",
"已与系统核对，无重复 — 按"
],
"ติ๊กได้ จะส่งให้เมื่อมีเน็ต": [
"can tick; will send when online",
"可以勾选，联网后发送"
],
"ทุกครั้งที่นับมีรูปแนบครบ ✅": [
"Every count has attached photos ✅",
"每次盘点都有照片附件 ✅"
],
"ทุกเครื่องจะเห็นว่าล้างแล้ว": [
"All devices will see it has been cleared",
"所有设备都会看到已清除"
],
"ยังไม่มีช่องเก็บ แตะเพื่อดู": [
"No storage bin yet, tap to view",
"尚无存放库位，点击查看"
],
"เลื่อนลง (แถบเบราว์เซอร์บัง": [
"Scroll down (browser bar covering",
"向下滚动（浏览器栏遮挡"
],
"แนะนำให้ Export เก็บไว้ก่อน": [
"Recommended to Export a backup first",
"建议先导出备份"
],
"ใส่รหัสเพื่อเข้าเมนูตั้งค่า": [
"Enter the code to open settings",
"输入密码进入设置菜单"
],
"ไม่พบ Job order ที่ตรงกับ “": [
"No Job order matching “",
"找不到匹配的 Job order “"
],
"ไม่พบในช่อง (เจอที่ช่องอื่น": [
"Not in the bin (found in another bin",
"不在库位中（在其他库位找到"
],
"ไม่มี — ทุก Part มีช่องแล้ว": [
"None — every Part has a bin",
"暂无 — 所有 Part 都有库位"
],
"ไม่มีการเคลื่อนไหวในช่วงนี้": [
"No movement in this period",
"此期间没有变动"
],
"ไม่มีรายการ (ปิดโดยไม่พบของ": [
"No items (closed with nothing found",
"没有记录（以未找到物品结束"
],
"✏️ เปลี่ยนชื่อคนนับ (แอดมิน": [
"✏️ Rename counter (admin",
"✏️ 修改盘点人姓名（管理员"
],
"⬇️ Export Excel (ตามตัวกรอง": [
"⬇️ Export Excel (by filter",
"⬇️ 导出 Excel（按筛选"
],
"📍 เลือก Location ก่อนบันทึก": [
"📍 Choose a Location before saving",
"📍 保存前请选择 Location"
],
"📤 กำลังอัปโหลดรูปเบื้องหลัง": [
"📤 Uploading photos in the background",
"📤 正在后台上传照片"
],
"📤 เอาออกบางส่วนแล้ว · เหลือ": [
"📤 Partially removed · remaining",
"📤 已部分移出 · 剩余"
],
"🔎 ตรวจ Lot + Package ในช่อง": [
"🔎 Check Lot + Package in bin",
"🔎 检查库位中的 Lot + Package"
],
"🧮 คำนวณยอดจากกล่อง (กล่อง ×": [
"🧮 Calculate from boxes (boxes ×",
"🧮 按箱计算（箱数 ×"
],
"Kingdee ไม่มีรหัสนี้ในคลัง": [
"Kingdee doesn't have this code in stock",
"Kingdee 库存中没有此编码"
],
"Kingdee: ไม่มีของในช่องนี้": [
"Kingdee: no stock in this bin",
"Kingdee：此库位没有库存"
],
"ข้อมูลยังไม่พอประมาณเวลาจบ": [
"Not enough data to estimate the finish time",
"数据不足，无法估算完成时间"
],
"ช่องนี้ไม่มี Part ในรายการ": [
"This bin has no Part in the list",
"此库位在列表中没有 Part"
],
"ตัวเลข = นับไปแล้วกี่ครั้ง": [
"Number = times counted",
"数字 = 已盘次数"
],
"พิมพ์รุ่น เช่น QO3-100EZ18": [
"Type a model, e.g. QO3-100EZ18",
"输入型号，如 QO3-100EZ18"
],
"พิมพ์รุ่น เช่น QO3-250EZ30": [
"Type a model, e.g. QO3-250EZ30",
"输入型号，如 QO3-250EZ30"
],
"ยังรอจัดพื้นที่ (ไม่มีช่อง": [
"Still awaiting space (no bin",
"仍在等待安排位置（无库位"
],
"ยังไม่มี Location ในรายการ": [
"No Location in the list yet",
"列表中尚无 Location"
],
"รวมรายการในเครื่องที่รอส่ง": [
"Including pending records on devices",
"含设备上待发送的记录"
],
"ล้างแล้ว (คงรายการรอส่งไว้": [
"Cleared (pending records kept",
"已清除（保留待发送记录"
],
"ส่งข้อมูลนับสต๊อกไม่สำเร็จ": [
"Failed to send stock count data",
"盘点数据发送失败"
],
"อาจเป็นคนละรุ่น ตรวจด้วยตา": [
"May be a different model; check visually",
"可能是不同型号，请目视检查"
],
"เกิน (Kingdee Public ไม่มี": [
"Extra (not in Kingdee Public",
"多出（Kingdee Public 中没有"
],
"เชื่อมต่อไม่สำเร็จ ลองใหม่": [
"Connection failed, try again",
"连接失败，请重试"
],
"ใน BOM — พิมพ์เลือกรุ่นเอง": [
"in BOM — type to choose the model yourself",
"在 BOM 中 — 自行输入选择型号"
],
"ใส่รหัสแอดมินเพื่อเริ่มรอบ": [
"Enter the admin code to start a round",
"输入管理员密码以开始轮次"
],
"ไม่มีเน็ต — ปิด Job ไม่ได้": [
"No internet — can't close the Job",
"无网络 — 无法关闭 Job"
],
"⏳ ยังไม่ส่งขึ้นเซิร์ฟเวอร์": [
"⏳ Not yet sent to the server",
"⏳ 尚未发送到服务器"
],
"② Part ใหม่ที่จะใส่ช่องนี้": [
"② New Part to put in this bin",
"② 要放入此库位的新 Part"
],
"✔ ใช่ ไม่พบพาร์ท ปิดได้เลย": [
"✔ Yes, no parts found, close it",
"✔ 是的，未找到零件，直接结束"
],
"❗ รหัสเดียวกันอยู่หลายช่อง": [
"❗ Same code in several bins",
"❗ 同一编码在多个库位"
],
"⬇️ Export รายการที่เปลี่ยน": [
"⬇️ Export changed items",
"⬇️ 导出已变更项目"
],
"🆕 Part ใหม่ (ไม่มีใน Excel": [
"🆕 New Part (not in Excel",
"🆕 新 Part（Excel 中没有"
],
"📍 เลือก Location เพื่อย้าย": [
"📍 Choose a Location to move to",
"📍 选择要移至的 Location"
],
"📦 เก็บรูป + จุดไว้เทรนแล้ว": [
"📦 Photos + points saved for training",
"📦 已保存照片 + 点用于训练"
],
"🖨️ พิมพ์ซ้ำ (ไม่ออกเลขใหม่": [
"🖨️ Reprint (no new number",
"🖨️ 重印（不发新编号"
],
"Package เดียวกัน คนละป้าย": [
"Same Package, different label",
"同一 Package，不同标签"
],
"กำลังค้นใน BOM / Kingdee…": [
"Searching BOM / Kingdee…",
"正在搜索 BOM / Kingdee…"
],
"ขาว = ว่าง · สี = มี Part": [
"White = empty · colour = has Part",
"白色 = 空 · 彩色 = 有 Part"
],
"คุณไม่ใช่คนที่ปิดครั้งนี้": [
"You are not the person who closed this count",
"你不是结束本次的人"
],
"ชื่อเครื่อง (เช่น TN28-01": [
"Device name (e.g. TN28-01",
"设备名称（如 TN28-01"
],
"ซิงค์ Google Sheet ล่าสุด": [
"Latest Google Sheet sync",
"最近一次 Google Sheet 同步"
],
"ตัดจากช่องที่อาจนับไม่ครบ": [
"Taken from bins that may be incompletely counted",
"从可能未盘完的库位扣除"
],
"ต้นแบบ · สอนเองที่หน้างาน": [
"Prototype · train on site yourself",
"原型 · 现场自行训练"
],
"ต้องต่อ Google Sheet ก่อน": [
"Connect to Google Sheet first",
"请先连接 Google Sheet"
],
"ประวัติ Kingdee เริ่มเก็บ": [
"Kingdee history started on",
"Kingdee 历史记录开始于"
],
"ป้ายใหม่แทน (กล่องเดิม) →": [
"New label replacing (same box) →",
"新标签替换（同一箱）→"
],
"ผังช่องที่เปลี่ยน (สีม่วง": [
"Map of changed bins (purple",
"已变更库位布局图（紫色"
],
"ยอดไม่ตรงกัน — ต้องนับซ้ำ": [
"Quantities don't match — recount needed",
"数量不一致 — 需重盘"
],
"ยังไม่มีชื่อคนนับในรอบนี้": [
"No counter names in this round yet",
"本轮尚无盘点人"
],
"ยังไม่มีรายการนับในรอบนี้": [
"No count records in this round yet",
"本轮尚无盘点记录"
],
"ยังไม่ได้ต่อ Google Sheet": [
"Not connected to Google Sheet",
"尚未连接 Google Sheet"
],
"ย้ายของ: ต้นทาง → ปลายทาง": [
"Move: source → destination",
"移动：来源 → 目的地"
],
"ลบรายการนี้ออกจากเครื่อง?": [
"Delete this record from the device?",
"从本设备删除此记录？"
],
"สแกน QR ของ Location ก่อน": [
"Scan the Location QR first",
"请先扫描 Location QR"
],
"หรือยิงหัวสแกน PDA ได้เลย": [
"or use the PDA scanner directly",
"或直接使用 PDA 扫描头"
],
"เปลี่ยนได้ที่ชื่อมุมขวาบน": [
"Change it via the name at the top right",
"可在右上角姓名处更改"
],
"เพื่อสแกนป้าย QR/บาร์โค้ด": [
"to scan QR/barcode labels",
"以扫描 QR/条码标签"
],
"เลขที่เอกสาร / ผู้รับซื้อ": [
"Document no. / buyer",
"单据号/买方"
],
"เลือกจาก Job ที่ยังไม่ปิด": [
"Choose from open Jobs",
"从未关闭的 Job 中选择"
],
"เลือกหมายเหตุ (ได้หลายข้อ": [
"Choose notes (multiple allowed",
"选择备注（可多选"
],
"แตะแถวในผังเพื่อเลือกชั้น": [
"Tap a row on the map to choose a rack",
"点击布局图中的行以选择货架"
],
"โหลดตัวสร้าง Excel ไม่ได้": [
"Can't load the Excel builder",
"无法加载 Excel 生成器"
],
"⏳ Part นี้ยังรอจัดพื้นที่": [
"⏳ This Part is awaiting space",
"⏳ 此 Part 正在等待安排位置"
],
"⚠ ยังไม่มีการบันทึกยอดเลย": [
"⚠ No quantity recorded yet",
"⚠ 尚未记录任何数量"
],
"✔ สแกนครบ นับช่องนี้เสร็จ": [
"✔ All scanned, bin count done",
"✔ 已扫完，本库位盘点完成"
],
"❌ ยังไม่ได้เลือก Location": [
"❌ No Location selected",
"❌ 尚未选择 Location"
],
"⬇️ Export PDF (ตามตัวกรอง": [
"⬇️ Export PDF (by filter",
"⬇️ 导出 PDF（按筛选"
],
"📋 ช่องที่เปลี่ยนจาก Excel": [
"📋 Bins changed from Excel",
"📋 与 Excel 相比已变更的库位"
],
"📍 เลือก Location ที่จะนับ": [
"📍 Choose the Location to count",
"📍 选择要盘点的 Location"
],
"📷 ถ่ายรูปช่องว่าง (บังคับ": [
"📷 Photo of empty bin (required",
"📷 拍摄空库位照片（必须"
],
"📸 สแกนด้วยกล้อง (โทรศัพท์": [
"📸 Scan with camera (phone",
"📸 用相机扫描（手机"
],
"1 Location ใส่ได้ 1 Part": [
"1 Location holds 1 Part",
"1 个 Location 放 1 个 Part"
],
"กำลังดาวน์โหลดไฟล์ Excel": [
"Downloading Excel file",
"正在下载 Excel 文件"
],
"กำลังส่งข้อมูล รอสักครู่": [
"Sending data, please wait",
"正在发送数据，请稍候"
],
"ช่อง · 🟢 นับซ้ำจนตรงแล้ว": [
"bins · 🟢 recounted until matched",
"个库位 · 🟢 已重盘至一致"
],
"ช่องนี้ควรมี Part ข้างบน": [
"This bin should hold the Part above",
"此库位应放上方的 Part"
],
"ด้านบนหากต้องการนับเพิ่ม": [
"above if you want to count more",
"上方，如需继续盘点"
],
"ถ่ายรูปไม่สำเร็จ ลองใหม่": [
"Photo failed, try again",
"拍照失败，请重试"
],
"นับซ้ำแล้วตรงกับ Kingdee": [
"Recounted and matches Kingdee",
"重盘后与 Kingdee 一致"
],
"ผลต่าง (ล่าสุด − Kingdee": [
"Difference (latest − Kingdee",
"差异（最新 − Kingdee"
],
"พิมพ์ค้นหา เช่น CO-01-05": [
"Search, e.g. CO-01-05",
"搜索，如 CO-01-05"
],
"ยังไม่มีข้อมูลอายุในช่อง": [
"No bin age data yet",
"尚无库位天数数据"
],
"รายการล่าสุด (เครื่องนี้": [
"Latest records (this device",
"最近记录（本设备"
],
"รูปเก็บในชีท (ไม่มีลิงก์": [
"Photo stored in the sheet (no link",
"照片存于表中（无链接"
],
"เบิกรายการนี้ไปแล้วเมื่อ": [
"This item was already issued at",
"此项目已于以下时间领取"
],
"ไม่มียอดคงคลังใน Kingdee": [
"No stock in Kingdee",
"Kingdee 中无库存"
],
"ไม่มีรายการในวันที่เลือก": [
"No records on the selected date",
"所选日期没有记录"
],
"⏳ รอส่งขึ้น Google Sheet": [
"⏳ Waiting to send to Google Sheet",
"⏳ 等待发送到 Google Sheet"
],
"⚖ ตัวเปรียบเทียบนับสต๊อก": [
"⚖ Stock count comparison basis",
"⚖ 盘点比较基准"
],
"⚠ หน่วยไม่ตรงกับ Kingdee": [
"⚠ Unit doesn't match Kingdee",
"⚠ 单位与 Kingdee 不一致"
],
"✅ เป็นเวอร์ชันล่าสุดแล้ว": [
"✅ Already the latest version",
"✅ 已是最新版本"
],
"✏️ เปลี่ยนจาก Excel แล้ว": [
"✏️ Changed from Excel",
"✏️ 与 Excel 相比已更改"
],
"❓ ไม่พบ Part นี้ในรายการ": [
"❓ Part not found in the list",
"❓ 列表中找不到此 Part"
],
"📈 Dashboard เวลาจัดพาร์ท": [
"📈 Part picking time dashboard",
"📈 备料时间仪表板"
],
"📈 ความเคลื่อนไหว Kingdee": [
"📈 Kingdee movements",
"📈 Kingdee 变动"
],
"📥 จับคู่ Public: Kingdee": [
"📥 Public matching: Kingdee",
"📥 Public 匹配：Kingdee"
],
"🖨️ ป้ายเลขกอง + QR · รอบ": [
"🖨️ Stack number labels + QR · round",
"🖨️ 堆编号标签 + QR · 轮次"
],
"🗑 เอา Part ออกจากช่องนี้": [
"🗑 Remove the Part from this bin",
"🗑 从此库位移除 Part"
],
"🛠 แก้ทั้งหมด (รหัสแอดมิน": [
"🛠 Edit all (admin code",
"🛠 全部修改（管理员密码"
],
"1 Part ควรอยู่ช่องเดียว": [
"1 Part should be in one bin",
"1 个 Part 应只在一个库位"
],
"1 Part อยู่ได้ช่องเดียว": [
"1 Part can be in only one bin",
"1 个 Part 只能在一个库位"
],
"Kingdee ยังไม่ได้ลงช่อง": [
"Kingdee hasn't assigned a bin",
"Kingdee 尚未分配库位"
],
"Packing std (ชิ้น/กล่อง": [
"Packing std (pcs/box",
"Packing std（件/箱"
],
"กดปุ่มสแกนที่ตัวเครื่อง": [
"Press the scan button on the device",
"按设备上的扫描键"
],
"กรุณาใส่ชื่อผู้สแกนก่อน": [
"Please enter the scanner's name first",
"请先输入扫描人姓名"
],
"กรุณาใส่ชื่อรอบนับสต๊อก": [
"Please enter a name for the count round",
"请输入盘点轮次名称"
],
"ของเข้าก่อน ควรหยิบก่อน": [
"First in, should be picked first",
"先进先出，应优先取货"
],
"ชั้นวางจริงไม่มีช่องนี้": [
"The real shelf doesn't have this bin",
"实际货架没有此库位"
],
"ช่องที่เปลี่ยนจาก Excel": [
"Bins changed from Excel",
"与 Excel 相比已变更的库位"
],
"ตอนนี้ → ช่องนั้นจะว่าง": [
"now → that bin will be empty",
"现在 → 该库位将为空"
],
"ถอยออกเล็กน้อยให้ภาพชัด": [
"Step back a little for a clear image",
"稍微后退使图像清晰"
],
"ถือห่างประมาณ 20–30 ซม.": [
"Hold about 20–30 cm away",
"保持约 20–30 厘米距离"
],
"นับซ้ำ: 🔁 ยังต้องนับซ้ำ": [
"Recount: 🔁 still needs recount",
"重盘：🔁 仍需重盘"
],
"นับตามป้ายเลข · นับแล้ว": [
"Count by label number · counted",
"按标签编号盘点 · 已盘"
],
"นับแต่ละครั้งไม่เท่ากัน": [
"Counts differ each time",
"每次盘点数量不同"
],
"ยกเลิกนับซ้ำครั้งล่าสุด": [
"Undo the latest recount",
"撤销最近一次重盘"
],
"ยังไม่ได้เลือก Location": [
"No Location selected",
"尚未选择 Location"
],
"รหัสนี้มีในระบบอยู่แล้ว": [
"This code already exists in the system",
"系统中已有此编码"
],
"รอบนับสต๊อกนี้ถูกลบแล้ว": [
"This stock count round has been deleted",
"此盘点轮次已被删除"
],
"รายการรอส่งในเครื่องนี้": [
"Pending records on this device",
"本设备待发送的记录"
],
"รายงานสรุป + ตารางพาเลท": [
"Summary report + pallet table",
"汇总报告 + 托盘表"
],
"สแกนแล้ว · ยังไม่บันทึก": [
"Scanned · not saved yet",
"已扫描 · 尚未保存"
],
"สแกนแล้วเปิดหน้าเว็บที่": [
"Scan to open the web page at",
"扫描后打开网页"
],
"ส่งรายการที่รอไม่สำเร็จ": [
"Failed to send pending records",
"待发送记录发送失败"
],
"ส่วนต่าง (นับ − Kingdee": [
"Difference (count − Kingdee",
"差异（盘点 − Kingdee"
],
"หยุดระหว่างเล่นย้อนหลัง": [
"Pause during replay",
"回放时暂停"
],
"ออกจากรายการ Part ใหม่?": [
"from the new Part list?",
"从新 Part 列表中移除？"
],
"เช็คไม่ได้ (ต่อเน็ตก่อน": [
"Can't check (connect to the internet first",
"无法检查（请先联网"
],
"เช่น INV-0001 / ร้าน ก.": [
"e.g. INV-0001 / Shop A",
"例如 INV-0001 / 甲商店"
],
"เพิ่ม/เอาของออกจากพาเลท": [
"Add/remove items on the pallet",
"在托盘上添加/移除物品"
],
"เรียงตามทางเดิน L1 → L8": [
"Sorted by aisle L1 → L8",
"按通道排序 L1 → L8"
],
"ไม่มีกล่องที่ใช้งานอยู่": [
"No active boxes",
"没有在用的箱子"
],
"ไม่มียอด — แก้ทีหลังได้": [
"No quantity — can edit later",
"无数量 — 稍后可修改"
],
"ไล่เช็ค — สแกนป้าย Part": [
"Check run — scan the Part label",
"巡检 — 扫描 Part 标签"
],
"⚠ Package นี้ถูกสแกนไว้": [
"⚠ This Package was already scanned",
"⚠ 此 Package 已被扫描"
],
"📝 บันทึกการนับ ครั้งที่": [
"📝 Record count #",
"📝 记录第几次盘点"
],
"📦 ดูทุกกล่องของพาร์ทนี้": [
"📦 View all boxes of this part",
"📦 查看此零件的所有箱子"
],
"🔄 ทุกเครื่องเห็นร่วมกัน": [
"🔄 Shared across all devices",
"🔄 所有设备共享"
],
"🔸 รหัสเดียวกัน คนละ Lot": [
"🔸 Same code, different Lot",
"🔸 同一编码，不同 Lot"
],
"Dashboard เวลาจัดพาร์ท": [
"Part picking time dashboard",
"备料时间仪表板"
],
"กรุณาเลือกประเภท Scrap": [
"Please choose a Scrap type",
"请选择 Scrap 类型"
],
"กรุณาใส่จำนวนที่นับได้": [
"Please enter the counted quantity",
"请输入盘点数量"
],
"ขายแล้ว แก้ไข/ลบไม่ได้": [
"Sold — can't edit/delete",
"已售 — 不能修改/删除"
],
"จำนวนครั้งที่นับสูงสุด": [
"Maximum number of counts",
"最多盘点次数"
],
"ช่องที่ของถูกย้ายออกไป": [
"Bins items were moved out of",
"物品已移出的库位"
],
"ตั้งตัวเปรียบเทียบเป็น": [
"Set comparison basis to",
"将比较基准设为"
],
"ทุกรายการมีรูปแนบครบ ✅": [
"Every record has attached photos ✅",
"每条记录都有照片附件 ✅"
],
"นับ 2 ไม่ตรง → รอนับ 3": [
"Count 2 mismatched → awaiting count 3",
"第 2 次不一致 → 等待第 3 次"
],
"นับตามเลขงาน · Kingdee": [
"Count by job number · Kingdee",
"按工单号盘点 · Kingdee"
],
"ประเภท · By Type · 按类型": [
"Type · By Type · 按类型",
"Type · By Type · 按类型"
],
"ผู้รับซื้อ / ผู้รับของ": [
"Buyer / receiver",
"买方/收货人"
],
"พิมพ์ซ้ำ (ป้ายหาย/เสีย": [
"Reprint (label lost/damaged",
"重印（标签丢失/损坏"
],
"ยังไม่มีใครนับในรอบนี้": [
"Nobody has counted in this round yet",
"本轮还没有人盘点"
],
"รหัสแอดมิน (ตั้งรอบนับ": [
"Admin code (set count round",
"管理员密码（设置盘点轮次"
],
"รายการ) — ไม่ได้ส่งออก": [
"items) — not exported",
"项）— 未导出"
],
"ลิงก์รูป (Google Drive": [
"Photo link (Google Drive",
"照片链接（Google Drive"
],
"ส่งรายการเบิกไม่สำเร็จ": [
"Failed to send issue records",
"领料记录发送失败"
],
"อัปเดตเองทุก 45 วินาที": [
"Auto update every 45 seconds",
"每 45 秒自动更新"
],
"เฉลี่ย/ออร์เดอร์ (นาที": [
"Average/order (min",
"平均/订单（分钟"
],
"แตะกล่องเพื่อดูประวัติ": [
"Tap a box to see its history",
"点击箱子查看历史"
],
"แสดง 150 รายการแรก จาก": [
"Showing the first 150 of",
"显示前 150 项，共"
],
"แสดงที่ลบ / เอาออกแล้ว": [
"Show deleted / removed",
"显示已删除/已移出"
],
"โหลดตัวสร้าง QR ไม่ได้": [
"Can't load the QR builder",
"无法加载 QR 生成器"
],
"ไม่พบกล้องในเครื่องนี้": [
"No camera found on this device",
"本设备未找到相机"
],
"ไม่พบรายการที่ตรงกับ “": [
"No records matching “",
"没有匹配的记录 “"
],
"↩️ ยืนยัน กลับเข้าช่อง": [
"↩️ Confirm, return to bin",
"↩️ 确认，退回库位"
],
"⏱ ความเคลื่อนไหวล่าสุด": [
"⏱ Latest movements",
"⏱ 最近变动"
],
"⏳ กำลังดึงยอด Kingdee…": [
"⏳ Fetching Kingdee quantities…",
"⏳ 正在获取 Kingdee 数量…"
],
"⏳ กำลังดูว่าเคยสอนไหม…": [
"⏳ Checking if already trained…",
"⏳ 正在检查是否已训练…"
],
"⏳ กำลังเก็บรูปไว้เทรน…": [
"⏳ Saving photos for training…",
"⏳ 正在保存训练照片…"
],
"⏳ กำลังโหลด Job order…": [
"⏳ Loading Job orders…",
"⏳ 正在加载 Job order…"
],
"⏳ กำลังโหลดอายุในช่อง…": [
"⏳ Loading bin ages…",
"⏳ 正在加载库位天数…"
],
"⚠ ยอดไม่เปลี่ยนตั้งแต่": [
"⚠ Quantities unchanged since",
"⚠ 数量自以下时间起未变化"
],
"⚠ เก็บรูปไว้เทรนไม่ได้": [
"⚠ Couldn't save photos for training",
"⚠ 无法保存训练照片"
],
"✏️ เปลี่ยน Part ในช่อง": [
"✏️ Change the Part in the bin",
"✏️ 修改库位中的 Part"
],
"❗ ช่องเดียวมีหลาย Part": [
"❗ One bin has several Parts",
"❗ 一个库位有多个 Part"
],
"➕ สร้างรอบนับสต๊อกใหม่": [
"➕ Create a new stock count round",
"➕ 新建盘点轮次"
],
"🎉 เบิกครบทุกรายการแล้ว": [
"🎉 All items issued",
"🎉 所有项目已领完"
],
"📷 บันทึกโดยไม่มีรูปแนบ": [
"📷 Saved without attached photos",
"📷 未附照片保存的记录"
],
"Location ที่กำหนดแล้ว": [
"Assigned Location",
"已分配的 Location"
],
"Package นี้มีอยู่แล้ว": [
"This Package already exists",
"此 Package 已存在"
],
"กดเสร็จครั้งล่าสุดโดย": [
"Last marked done by",
"最后标记完成的人"
],
"กรุณาใส่ยอดเป็นตัวเลข": [
"Please enter the quantity as a number",
"请输入数字数量"
],
"ชื่อ หรือ รหัสพนักงาน": [
"Name or employee ID",
"姓名或工号"
],
"ช่อง (กระพริบแดงบนผัง": [
"bins (flashing red on the map",
"个库位（在布局图上红色闪烁"
],
"ช่อง หยิบช่องไหนก็ได้": [
"bins, pick from any bin",
"个库位，可从任一库位取"
],
"ช่องทั้งหมดที่ต้องนับ": [
"All bins to count",
"需盘点的全部库位"
],
"ช่องที่ Kingdee มีของ": [
"Bins with stock in Kingdee",
"Kingdee 有库存的库位"
],
"ดึงยอด Kingdee ไม่ได้": [
"Couldn't fetch Kingdee quantities",
"无法获取 Kingdee 数量"
],
"ต่อจากรายการก่อนทันที": [
"right after the previous record",
"紧接上一条记录"
],
"ต้องใส่น้ำหนักก่อนขาย": [
"Weight required before selling",
"出售前需输入重量"
],
"ทำเครื่องหมายเบิกแล้ว": [
"Mark as issued",
"标记为已领"
],
"นับซ้ำแล้วตรง Kingdee": [
"Recounted and matches Kingdee",
"重盘后与 Kingdee 一致"
],
"บันทึกต่อ (คนละสินค้า": [
"Save anyway (different product",
"继续保存（不同产品"
],
"ผลต่าง (นับ − Kingdee": [
"Difference (count − Kingdee",
"差异（盘点 − Kingdee"
],
"พิมพ์รหัสแล้วกด Enter": [
"Type the code and press Enter",
"输入编码后按 Enter"
],
"ยังไม่ขาย · ทุกวันที่": [
"Not sold · all dates",
"未售 · 全部日期"
],
"ยืนยัน Lot+Pkg ซ้ำกับ": [
"Confirm duplicate Lot+Pkg with",
"确认 Lot+Pkg 与以下重复"
],
"รหัสตั้งค่าไม่ถูกต้อง": [
"Incorrect settings code",
"设置密码错误"
],
"รอบนับสต๊อกนี้ปิดแล้ว": [
"This stock count round is closed",
"此盘点轮次已关闭"
],
"ลบรายการที่บันทึกแล้ว": [
"Delete saved records",
"删除已保存的记录"
],
"สแกน Part / พิมพ์ช่อง": [
"Scan Part / type bin",
"扫描 Part / 输入库位"
],
"สแกน Part / พิมพ์รหัส": [
"Scan Part / type code",
"扫描 Part / 输入编码"
],
"สแกน Part ถัดไปได้เลย": [
"Scan the next Part",
"继续扫描下一个 Part"
],
"ออกจากเมนูตั้งค่าแล้ว": [
"Exited settings",
"已退出设置"
],
"เคลื่อนไหวล่าสุดในแอป": [
"Latest movements in the app",
"应用中的最近变动"
],
"เดิมในไฟล์ Excel อยู่": [
"originally in the Excel file",
"原在 Excel 文件中"
],
"เบิก/แบ่งออกไปบางส่วน": [
"Partially issued/split",
"已部分领用/拆分"
],
"เลือก Location แล้วกด": [
"Choose a Location and press",
"选择 Location 后按"
],
"เลือกช่องให้ Part นี้": [
"Choose a bin for this Part",
"为此 Part 选择库位"
],
"เล็ง QR ให้อยู่ในกรอบ": [
"Aim the QR inside the frame",
"将 QR 对准框内"
],
"โหลดทะเบียนป้ายไม่ได้": [
"Couldn't load the label registry",
"无法加载标签登记"
],
"โหลดรายการ Job ไม่ได้": [
"Couldn't load the Job list",
"无法加载 Job 列表"
],
"ไม่ตรงกับที่ลงทะเบียน": [
"Doesn't match the registered one",
"与登记的不一致"
],
"ไม่มีข้อมูลตามตัวกรอง": [
"No data for this filter",
"没有符合筛选的数据"
],
"↩️ คืนเข้า Stock แล้ว": [
"↩️ Returned to Stock",
"↩️ 已退回 Stock"
],
"③ Part เดิมของช่องนี้": [
"③ Old Part of this bin",
"③ 此库位原有的 Part"
],
"⚠ QR นี้บันทึกแล้วที่": [
"⚠ This QR was already saved at",
"⚠ 此 QR 已保存于"
],
"✅ ดึงชื่อและ Spec จาก": [
"✅ Fetched name and Spec from",
"✅ 已获取名称和 Spec，来自"
],
"✅ ยืนยันเบิก Part นี้": [
"✅ Confirm issuing this Part",
"✅ 确认领取此 Part"
],
"✅ ไม่พบช่องที่ต้องแก้": [
"✅ No bins need fixing",
"✅ 没有需要修正的库位"
],
"👥 ใครนับไปแล้วกี่ช่อง": [
"👥 Who counted how many bins",
"👥 谁盘了多少个库位"
],
"📊 เมนู Kingdee จากแอป": [
"📊 Kingdee menu from the app",
"📊 应用中的 Kingdee 菜单"
],
"📥 ไปเก็บเข้า Location": [
"📥 Store into Location",
"📥 存入 Location"
],
"🔢 ยอดที่นับแต่ละครั้ง": [
"🔢 Quantity counted each time",
"🔢 每次盘点的数量"
],
"Kingdee อยู่ช่องอื่น": [
"Kingdee has it in another bin",
"Kingdee 中在其他库位"
],
"Kingdee ไม่มีรหัสนี้": [
"Kingdee doesn't have this code",
"Kingdee 中没有此编码"
],
"Location (เช่น CO-01": [
"Location (e.g. CO-01",
"Location（如 CO-01"
],
"Part ใหม่ (แจ้งในแอป": [
"New Part (reported in app",
"新 Part（在应用中报告"
],
"กลับไปตามไฟล์ Excel?": [
"revert to the Excel file?",
"恢复为 Excel 文件中的内容？"
],
"กำลังตรวจซ้ำกับระบบ…": [
"Checking for duplicates in the system…",
"正在与系统核对重复…"
],
"คลัง Defective/Scrap": [
"Defective/Scrap warehouse",
"Defective/Scrap 仓"
],
"จำนวนไม่ตรง: Kingdee": [
"Quantity mismatch: Kingdee",
"数量不一致：Kingdee"
],
"ชื่อใหม่ (ที่ถูกต้อง": [
"New name (correct",
"新名称（正确的"
],
"ช่องว่าง (ไม่มีพาร์ท": [
"Empty bin (no parts",
"空库位（无零件"
],
"ดาวน์โหลด Excel แล้ว": [
"Excel downloaded",
"Excel 已下载"
],
"ถ่ายรูปแล้วนับได้เลย": [
"Take a photo and count right away",
"拍照即可计数"
],
"นับอย่างน้อย 1 ครั้ง": [
"Counted at least once",
"至少盘点 1 次"
],
"นับเสร็จแล้วหรือยัง?": [
"Is counting done?",
"盘点完成了吗？"
],
"ป้ายนี้เป็นของรอบนับ": [
"This label belongs to count round",
"此标签属于盘点轮次"
],
"พบอยู่ที่ช่อง (ถ้ามี": [
"Found in bin (if any",
"发现于库位（如有"
],
"พาเลท · Pallets · 托盘": [
"Pallets · Pallets · 托盘",
"Pallets · Pallets · 托盘"
],
"พิมพ์ Location (เช่น": [
"Type a Location (e.g.",
"输入 Location（如"
],
"มีความเคลื่อนไหวใหม่": [
"New movements",
"有新变动"
],
"ยังไม่มีของในช่องนี้": [
"No items in this bin yet",
"此库位尚无物品"
],
"รหัสแอดมินไม่ถูกต้อง": [
"Incorrect admin code",
"管理员密码错误"
],
"รอส่งจากเครื่องนี้ →": [
"Pending from this device →",
"本设备待发送 →"
],
"รายการ (เรียงตามเวลา": [
"items (by time",
"项（按时间"
],
"ล้างรายการที่ส่งแล้ว": [
"Clear sent records",
"清除已发送的记录"
],
"สแกนแล้วไม่ระบุจำนวน": [
"Scanned without quantity",
"已扫描但未注明数量"
],
"หน่วยไม่ตรง: Kingdee": [
"Unit mismatch: Kingdee",
"单位不一致：Kingdee"
],
"เช่น นับใหญ่ ธ.ค. 69": [
"e.g. Big count Dec 2026",
"例如 2026 年 12 月大盘点"
],
"เปลี่ยนในเมนูตั้งค่า": [
"Change in settings",
"在设置中更改"
],
"เป็นคนนับ — ครั้งที่": [
"is the counter — count #",
"是盘点人 — 第几次"
],
"เลือกรอบนับสต๊อกก่อน": [
"Choose a stock count round first",
"请先选择盘点轮次"
],
"เวลาโฟล์คลิฟท์ (นาที": [
"Forklift time (min",
"叉车时间（分钟"
],
"แทนที่รายการก่อนหน้า": [
"Replace the previous record",
"替换上一条记录"
],
"แผนก · By Dept · 按部门": [
"Department · By Dept · 按部门",
"Department · By Dept · 按部门"
],
"ใช้ข้อมูลล่าสุดที่มี": [
"Using the latest available data",
"使用现有最新数据"
],
"ไม่พบในช่อง (Kingdee": [
"Not found in bin (Kingdee",
"库位中未找到（Kingdee"
],
"ไม่มีข้อมูลในช่วงนี้": [
"No data in this period",
"此期间没有数据"
],
"ไม่มีรายการที่ใช้งาน": [
"No active items",
"没有在用的项目"
],
"→ Part นี้ควรอยู่ที่": [
"→ This Part should be at",
"→ 此 Part 应在"
],
"↩ ยกเลิก \"เบิกแล้ว\"?": [
"↩ Cancel \"Issued\"?",
"↩ 取消\"已领\"？"
],
"🆕 แจ้ง Part ใหม่แล้ว": [
"🆕 New Part reported",
"🆕 已报告新 Part"
],
"📍 ตั้ง Location เป็น": [
"📍 Set Location to",
"📍 将 Location 设为"
],
"📦 Kingdee: ช่องนี้มี": [
"📦 Kingdee: this bin has",
"📦 Kingdee：此库位有"
],
"📦 สแกน Part → ดูช่อง": [
"📦 Scan Part → see bin",
"📦 扫描 Part → 查看库位"
],
"📷 ถ่ายรูป / เลือกรูป": [
"📷 Take / choose photo",
"📷 拍照/选择照片"
],
"🔀 Part ไม่ตรงทะเบียน": [
"🔀 Part doesn't match registry",
"🔀 Part 与登记不符"
],
"🖨️ พิมพ์ป้ายเลข + QR": [
"🖨️ Print number labels + QR",
"🖨️ 打印编号标签 + QR"
],
"Lot ไม่ตรง: Kingdee": [
"Lot mismatch: Kingdee",
"Lot 不一致：Kingdee"
],
"Packing (ชิ้น/กล่อง": [
"Packing (pcs/box",
"Packing（件/箱"
],
"Part ที่มี Location": [
"Parts with a Location",
"有 Location 的 Part"
],
"QR นี้บันทึกแล้วที่": [
"This QR was already saved at",
"此 QR 已保存于"
],
"Stock / ขายแล้ว (kg": [
"Stock / sold (kg",
"Stock / 已售（kg"
],
"กรุณากรอกรหัสสินค้า": [
"Please enter the product code",
"请输入产品编码"
],
"กรุณาเลือก Location": [
"Please choose a Location",
"请选择 Location"
],
"กรุณาใส่น้ำหนัก (kg": [
"Please enter the weight (kg",
"请输入重量（kg"
],
"จะไม่ถูกนำกลับมาใช้": [
"will not be reused",
"不会再次使用"
],
"จำนวนที่จะผลิต (ตัว": [
"Quantity to produce (units",
"生产数量（台"
],
"ชื่อเดิม (ที่ใส่ผิด": [
"Old name (entered wrongly",
"旧名称（输错的"
],
"ช่อง · กรอบส้มบนผัง": [
"bins · orange frame on the map",
"个库位 · 布局图上橙色框"
],
"ช่องนี้ยังไม่ได้ปิด": [
"This bin isn't closed yet",
"此库位尚未结束"
],
"ซ้ำ — บันทึกแล้วที่": [
"Duplicate — already saved at",
"重复 — 已保存于"
],
"ดาวน์โหลดผลนับสต๊อก": [
"Download stock count results",
"下载盘点结果"
],
"ต้องต่ออินเทอร์เน็ต": [
"Internet connection required",
"需要联网"
],
"นับ 3 แล้วยังไม่ตรง": [
"Count 3 done but still mismatched",
"第 3 次盘点后仍不一致"
],
"ป้าย Warehouse: Lot": [
"Warehouse label: Lot",
"仓库标签：Lot"
],
"ผู้ชั่ง / ผู้บันทึก": [
"Weigher / recorder",
"称重人/记录人"
],
"ยังไม่มีช่องจัดเก็บ": [
"No storage bin yet",
"尚无存放库位"
],
"ยังไม่มียอด Kingdee": [
"No Kingdee quantities yet",
"尚无 Kingdee 数量"
],
"ยังไม่มีรอบนับสต๊อก": [
"No stock count round yet",
"尚无盘点轮次"
],
"รอบที่ 1 ครบทุกช่อง": [
"Round 1 complete for all bins",
"第 1 轮全部库位完成"
],
"รายการ (หยิบที่อื่น": [
"items (pick elsewhere",
"项（到其他地方取"
],
"รายการในชั่วโมงนั้น": [
"records in that hour",
"该小时的记录"
],
"รายวัน · Daily · 每日": [
"Daily · Daily · 每日",
"Daily · Daily · 每日"
],
"วันทำงานเริ่ม 08:00": [
"Work day starts at 08:00",
"工作日从 08:00 开始"
],
"สร้าง PDF ไม่สำเร็จ": [
"Failed to create PDF",
"生成 PDF 失败"
],
"สแกน / พิมพ์ เลขกอง": [
"Scan / type stack number",
"扫描/输入堆编号"
],
"สแกน / พิมพ์ เลขงาน": [
"Scan / type job number",
"扫描/输入工单号"
],
"หมายเหตุ (ไม่บังคับ": [
"Note (optional",
"备注（可选"
],
"อยู่หลายช่อง — เปิด": [
"in several bins — open",
"在多个库位 — 打开"
],
"อัปโหลดรูปไม่สำเร็จ": [
"Photo upload failed",
"照片上传失败"
],
"เกิน (Kingdee ไม่มี": [
"Extra (not in Kingdee",
"多出（Kingdee 中没有"
],
"เช่น Label 30A ใหม่": [
"e.g. new Label 30A",
"例如新 Label 30A"
],
"เบิกรายการนี้ไปแล้ว": [
"This item was already issued",
"此项目已领取"
],
"เวลาโฟล์คลิฟท์ (ชม.": [
"Forklift time (hrs",
"叉车时间（小时"
],
"เอา Part ออกจากช่อง": [
"Remove Part from bin",
"从库位移除 Part"
],
"โหลด Job order แล้ว": [
"Job orders loaded",
"Job order 已加载"
],
"ใช้ป้ายของรอบนี้แทน": [
"Use this round's label instead",
"请改用本轮的标签"
],
"ใส่อย่างน้อย 1 ช่วง": [
"Enter at least 1 period",
"至少输入 1 个时间段"
],
"ให้ QR อยู่กลางกรอบ": [
"Keep the QR in the middle of the frame",
"使 QR 位于框的中央"
],
"⏳ Part รอจัดพื้นที่": [
"⏳ Parts awaiting space",
"⏳ 等待安排位置的 Part"
],
"✏️ เปลี่ยนจาก Excel": [
"✏️ Changed from Excel",
"✏️ 与 Excel 相比已更改"
],
"✏️ เปลี่ยนชื่อคนนับ": [
"✏️ Rename counter",
"✏️ 修改盘点人姓名"
],
"✓ แอปสแกนไว้ช่องนี้": [
"✓ App scanned it in this bin",
"✓ 应用在此库位扫描到"
],
"⬇️ Export รายการซ้ำ": [
"⬇️ Export duplicates",
"⬇️ 导出重复项"
],
"📥 เก็บเข้า Location": [
"📥 Store into Location",
"📥 存入 Location"
],
"📦 ไม่มีในชั้นวาง H9": [
"📦 Not on H9 shelves",
"📦 不在 H9 货架上"
],
"📷 สแกนยืนยันที่หยิบ": [
"📷 Scan to confirm the pick",
"📷 扫描确认取货"
],
"🔄 มีเวอร์ชันใหม่ (v": [
"🔄 New version available (v",
"🔄 有新版本（v"
],
"🕘 ประวัติการเปลี่ยน": [
"🕘 Change history",
"🕘 变更历史"
],
"🚪 จบงาน (ออกจากระบบ": [
"🚪 Finish work (log out",
"🚪 结束工作（退出"
],
"🚪 ออก (เปลี่ยนคนใช้": [
"🚪 Log out (change user",
"🚪 退出（更换使用者"
],
"60 นาทีทำงานล่าสุด": [
"last 60 working minutes",
"最近 60 分钟工作时间"
],
"Kingdee (ยอดคงคลัง": [
"Kingdee (on-hand stock",
"Kingdee（库存量"
],
"Lot ไม่ตรง: นับได้": [
"Lot mismatch: counted",
"Lot 不一致：盘点到"
],
"WHSYS ตอบช้าเกินไป": [
"WHSYS responded too slowly",
"WHSYS 响应太慢"
],
"กรุณาใส่รหัสแอดมิน": [
"Please enter the admin code",
"请输入管理员密码"
],
"กลับ (ยกเลิกการปิด": [
"Back (cancel close",
"返回（取消结束"
],
"กล่อง · FIFO ลำดับ": [
"boxes · FIFO order",
"箱 · FIFO 顺序"
],
"กอง/พาเลท · รอบนับ": [
"Stack/pallet · count round",
"堆/托盘 · 盘点轮次"
],
"ครั้งที่ 1 (รอบแรก": [
"Count #1 (first round",
"第 1 次（第一轮"
],
"คืบหน้าการนับสต๊อก": [
"Stock count progress",
"盘点进度"
],
"จะไป \"รอจัดพื้นที่": [
"will go to \"Awaiting space",
"将进入\"等待安排位置"
],
"จากป้ายกล่อง → รวม": [
"from box labels → total",
"来自箱标签 → 合计"
],
"จำนวนป้าย 1–500 ใบ": [
"Number of labels 1–500",
"标签数量 1–500 张"
],
"ชื่อ/Spec เดียวกัน": [
"Same name/Spec",
"名称/Spec 相同"
],
"ชื่อรอบ (ไม่บังคับ": [
"Round name (optional",
"轮次名称（可选"
],
"ช่อง · ว่างทั้งหมด": [
"bins · all empty",
"个库位 · 全部为空"
],
"ช่อง · แอปสแกนแล้ว": [
"bins · scanned by the app",
"个库位 · 应用已扫描"
],
"ช่องนี้ไว้แล้ว แต่": [
"this bin already, but",
"此库位已有，但"
],
"ตรวจป้ายก่อนบันทึก": [
"Check the label before saving",
"保存前请检查标签"
],
"ตั้ง Location เป็น": [
"Set Location to",
"将 Location 设为"
],
"ปิดอัปเดตอัตโนมัติ": [
"Turn off auto update",
"关闭自动更新"
],
"ยอด Kingdee (H9) ณ": [
"Kingdee quantities (H9) as of",
"Kingdee 数量（H9）截至"
],
"ยังไม่มีรายการสแกน": [
"No scans yet",
"尚无扫描记录"
],
"ยืนยันแล้ว (ตรงกัน": [
"Confirmed (matched",
"已确认（一致"
],
"ย้าย Location แล้ว": [
"Location moved",
"Location 已移动"
],
"รหัส / Spec / ชื่อ": [
"Code / Spec / name",
"编码 / Spec / 名称"
],
"รอโอนKingdee_ตรวจ_": [
"PendingKingdeeTransfer_check_",
"待转Kingdee_核查_"
],
"รายการที่กำลังเล่น": [
"Item being replayed",
"正在回放的项目"
],
"รายการแรกของรอบนี้": [
"First record of this round",
"本轮第一条记录"
],
"ลบรายการเดิมไม่ได้": [
"Couldn't delete the old record",
"无法删除原记录"
],
"สแกน QR / บาร์โค้ด": [
"Scan QR / barcode",
"扫描 QR / 条码"
],
"สแกนป้าย Part ใหม่": [
"Scan the new Part label",
"扫描新 Part 标签"
],
"ส่งข้อมูลไม่สำเร็จ": [
"Failed to send data",
"数据发送失败"
],
"เคลื่อนไหวใน 1 ชม.": [
"Movements in 1 hour",
"1 小时内的变动"
],
"เฉลี่ย / ออร์เดอร์": [
"Average / order",
"平均 / 订单"
],
"เฉลี่ยตั้งแต่เริ่ม": [
"average since start",
"开始以来的平均值"
],
"เชื่อมต่อไม่สำเร็จ": [
"Connection failed",
"连接失败"
],
"เป็น Location เดิม": [
"is the old Location",
"是原 Location"
],
"เรียงตามกลุ่ม Part": [
"Sorted by Part group",
"按 Part 分组排序"
],
"แจ้ง Part ใหม่แล้ว": [
"New Part reported",
"已报告新 Part"
],
"แจ้งใหม่ PART ใหม่": [
"Report new PART",
"报告新 PART"
],
"แล้ว สแกนต่อได้เลย": [
"— keep scanning",
"— 继续扫描"
],
"แล้วบันทึกป้ายใหม่": [
"and save the new label",
"并保存新标签"
],
"ไปต่อ (ยังไม่เสร็จ": [
"Continue (not done yet",
"继续（尚未完成"
],
"ไม่พบ Location นี้": [
"Location not found",
"找不到此 Location"
],
"ไม่พบพาเลทในชุดนี้": [
"No pallets in this set",
"此组中没有托盘"
],
"ไม่พบรหัสนี้ในระบบ": [
"Code not found in the system",
"系统中找不到此编码"
],
"ไม่พบรุ่นนี้ใน BOM": [
"Model not found in BOM",
"BOM 中找不到此型号"
],
"ไม่มีพาเลทใน Stock": [
"No pallets in Stock",
"Stock 中没有托盘"
],
"ไม่รวมโซน CO CP CQ": [
"Excluding zones CO CP CQ",
"不含 CO CP CQ 区"
],
"ไม่ได้กด \"นับเสร็จ": [
"\"Count done\" not pressed",
"未按\"盘点完成\""
],
"→ เบิกส่วนที่เหลือ": [
"→ issue the rest",
"→ 领取剩余部分"
],
"↩️ ยกเลิกการเอาออก": [
"↩️ Undo removal",
"↩️ 撤销移出"
],
"⏳ กำลังโหลดรายการ…": [
"⏳ Loading list…",
"⏳ 正在加载列表…"
],
"⛔ คุณเป็นคนนับช่อง": [
"⛔ You counted bin",
"⛔ 你已盘点过库位"
],
"✔ ยืนยัน บันทึกยอด": [
"✔ Confirm, save quantity",
"✔ 确认，保存数量"
],
"⬜ บันทึก: ช่องว่าง": [
"⬜ Save: empty bin",
"⬜ 保存：空库位"
],
"＋ สร้างพาเลท Scrap": [
"＋ Create Scrap pallet",
"＋ 新建 Scrap 托盘"
],
"🆕 Part ใหม่ที่แจ้ง": [
"🆕 Reported new Parts",
"🆕 已报告的新 Part"
],
"🎉 เบิกครบทุกรายการ": [
"🎉 All items issued",
"🎉 所有项目已领完"
],
"👤 ผู้บันทึก: ทุกคน": [
"👤 Recorded by: everyone",
"👤 记录人：所有人"
],
"👥 ใครนับไปกี่ครั้ง": [
"👥 Who counted how many times",
"👥 谁盘了多少次"
],
"📦 พื้นที่ Location": [
"📦 Location space",
"📦 Location 空间"
],
"📷 ถ่ายรูปรายการนี้": [
"📷 Photo of this item",
"📷 拍摄此项目"
],
"🔄 เช็คเวอร์ชันใหม่": [
"🔄 Check for new version",
"🔄 检查新版本"
],
"Location ปัจจุบัน": [
"Current Location",
"当前 Location"
],
"Public area · งาน": [
"Public area · job",
"Public area · 工单"
],
"½ เช็คแล้ว 1 ด้าน": [
"½ 1 side checked",
"½ 已检查 1 面"
],
"คนละกล่อง ป้ายซ้ำ": [
"Different box, duplicate label",
"不同箱，标签重复"
],
"ครั้งที่ 1 ไม่ตรง": [
"Count #1 mismatched",
"第 1 次不一致"
],
"ครั้งที่ 2 ไม่ตรง": [
"Count #2 mismatched",
"第 2 次不一致"
],
"ครั้งที่ 3 ไม่ตรง": [
"Count #3 mismatched",
"第 3 次不一致"
],
"ชั่วโมงที่ยุ่งสุด": [
"Busiest hour",
"最忙的时段"
],
"ชิ้นงานวางหลายทิศ": [
"Pieces placed in several directions",
"工件朝向不一"
],
"ชื่อ / รายละเอียด": [
"Name / details",
"名称 / 详情"
],
"ช่วงเลขไม่ถูกต้อง": [
"Invalid number range",
"编号范围错误"
],
"ช่องที่นับ 1 แล้ว": [
"Bins with count 1 done",
"已完成第 1 次盘点的库位"
],
"ตัดที่ 20,000 แถว": [
"Truncated at 20,000 rows",
"截断至 20,000 行"
],
"ตามวันที่ที่เลือก": [
"By selected date",
"按所选日期"
],
"นับจริงไม่ตรงป้าย": [
"Actual count differs from label",
"实际盘点与标签不符"
],
"นับได้ (รวมทุกงาน": [
"Counted (all jobs",
"已盘（所有工单"
],
"น้ำหนักไม่ถูกต้อง": [
"Invalid weight",
"重量错误"
],
"บันทึกเวลางานแล้ว": [
"Working hours saved",
"工作时间已保存"
],
"ป้ายกองไม่ถูกต้อง": [
"Invalid stack label",
"堆标签错误"
],
"ผู้ตรวจสอบ / รปภ.": [
"Inspector / security",
"检查人/保安"
],
"พาเลท (ตามตัวกรอง": [
"Pallets (by filter",
"托盘（按筛选"
],
"ยกเลิก \"นับรอบแรก": [
"Cancel \"First count",
"取消\"第一轮盘点"
],
"ยังไม่กดนับรอบแรก": [
"First count not pressed yet",
"尚未按第一轮盘点"
],
"ยังไม่มีงานที่นับ": [
"No jobs counted yet",
"尚无已盘点的工单"
],
"ยังไม่ได้เบิกจริง": [
"Not actually issued yet",
"尚未实际领取"
],
"รอบนี้สร้างไปแล้ว": [
"This round has already created",
"本轮已生成"
],
"รอส่ง (เครื่องนี้": [
"Pending (this device",
"待发送（本设备"
],
"รอโอนเข้า Kingdee": [
"Pending transfer into Kingdee",
"待转入 Kingdee"
],
"รายการสแกนทั้งหมด": [
"All scanned records",
"全部扫描记录"
],
"รายละเอียด (ถ้ามี": [
"Details (if any",
"详情（如有"
],
"ลบรายการรอส่งแล้ว": [
"Pending record deleted",
"已删除待发送记录"
],
"สร้างป้ายใหม่ (ใบ": [
"Create new labels (count",
"生成新标签（张"
],
"สแกน Part ที่หยิบ": [
"Scan the picked Part",
"扫描已取的 Part"
],
"ห่างจากรายการก่อน": [
"since the previous record",
"距上一条记录"
],
"ออกบางส่วนที่ช่อง": [
"partially out at bin",
"在库位部分移出"
],
"อ่านไฟล์รูปไม่ได้": [
"Can't read the image file",
"无法读取图片文件"
],
"เปลี่ยนชื่อผู้ใช้": [
"Change user name",
"更改用户名"
],
"เปิดกล้องสแกนป้าย": [
"Open camera to scan label",
"打开相机扫描标签"
],
"เป็นคนนับครั้งที่": [
"is the counter of count #",
"是第几次的盘点人"
],
"เลือกช่องที่จะนับ": [
"Choose a bin to count",
"选择要盘点的库位"
],
"เอกสาร/ผู้รับซื้อ": [
"Document/buyer",
"单据/买方"
],
"แตะช่องที่ต้องการ": [
"Tap the bin you want",
"点击所需的库位"
],
"แทนที่รายการเดิม?": [
"Replace the old record?",
"替换原记录？"
],
"ใช้เวลานับทั้งหมด": [
"Total counting time",
"盘点总用时"
],
"ใส่จำนวนที่จะผลิต": [
"Enter the quantity to produce",
"输入生产数量"
],
"ใส่จำนวนที่เอาออก": [
"Enter the quantity to remove",
"输入移出数量"
],
"ไปต่อ 1 รายการ (→": [
"Forward 1 record (→",
"前进 1 条（→"
],
"ไม่มี Part ในระบบ": [
"No Part in the system",
"系统中没有 Part"
],
"ไม่รวมข้อมูลทดสอบ": [
"Test data excluded",
"不含测试数据"
],
"ไม่ใช่รอบปัจจุบัน": [
"Not the current round",
"不是当前轮次"
],
"ไม่ได้ตั้งชื่อรอบ": [
"No round name",
"未命名轮次"
],
"↩ ย้อนกลับแถวเดิม": [
"↩ Back to the same row",
"↩ 返回原行"
],
"⚠ สินค้าซ้ำในช่อง": [
"⚠ Duplicate product in bin",
"⚠ 库位中产品重复"
],
"⚠ เวลาเริ่มรอบนับ": [
"⚠ Count round start time",
"⚠ 盘点轮次开始时间"
],
"✏️ แก้ข้อมูลพาเลท": [
"✏️ Edit pallet data",
"✏️ 修改托盘数据"
],
"✔ Part ของช่องนี้": [
"✔ Part of this bin",
"✔ 此库位的 Part"
],
"✔ นับช่องนี้เสร็จ": [
"✔ Bin count done",
"✔ 本库位盘点完成"
],
"❌ ไม่ตรง Location": [
"❌ Location mismatch",
"❌ Location 不一致"
],
"❌ ไม่ใช่ Part นี้": [
"❌ Not this Part",
"❌ 不是此 Part"
],
"📍 กล่องนี้อยู่ที่": [
"📍 This box is at",
"📍 此箱位于"
],
"📥 จาก Public area": [
"📥 From Public area",
"📥 来自 Public area"
],
"📷 กำลังบันทึกรูป…": [
"📷 Saving photo…",
"📷 正在保存照片…"
],
"🗂 รอบนับที่ผ่านมา": [
"🗂 Past count rounds",
"🗂 历史盘点轮次"
],
"🗑 ยืนยันลบทั้งรอบ": [
"🗑 Confirm deleting the whole round",
"🗑 确认删除整个轮次"
],
"Export ไม่สำเร็จ": [
"Export failed",
"导出失败"
],
"Kingdee เป็นหลัก": [
"Kingdee as baseline",
"以 Kingdee 为基准"
],
"Kingdee-เข้าออก-": [
"Kingdee-in-out-",
"Kingdee-进出-"
],
"Location ทั้งหมด": [
"All Locations",
"全部 Location"
],
"กดเสร็จรอบแรกโดย": [
"First round marked done by",
"第一轮标记完成的人"
],
"กรุณาใส่ชื่อใหม่": [
"Please enter a new name",
"请输入新名称"
],
"กลาง (3 ใบต่อแถว": [
"Medium (3 per row",
"中（每行 3 张"
],
"กำลังเตรียมไฟล์…": [
"Preparing file…",
"正在准备文件…"
],
"กำลังโหลด Stock…": [
"Loading Stock…",
"正在加载 Stock…"
],
"กำลังโหลดข้อมูล…": [
"Loading data…",
"正在加载数据…"
],
"ของกลับมาที่เดิม": [
"Item returned to its original place",
"物品已回到原位"
],
"จำนวนครั้งที่นับ": [
"Number of counts",
"盘点次数"
],
"ช่อง (รหัสแอดมิน": [
"bins (admin code",
"个库位（管理员密码"
],
"ช่องที่กำลังเช็ค": [
"Bin being checked",
"正在检查的库位"
],
"ช่องไหน เท่าไหร่": [
"which bin, how many",
"哪个库位、多少"
],
"ตั้งค่า (ใส่รหัส": [
"Settings (enter code",
"设置（输入密码"
],
"ทีมของเครื่องนี้": [
"This device's team",
"本设备的团队"
],
"ที่มา / ไลน์ผลิต": [
"Source / production line",
"来源/生产线"
],
"นับ 1 ครบทุกช่อง": [
"Count 1 complete for all bins",
"全部库位完成第 1 次盘点"
],
"บันทึก แล้วไปขาย": [
"Save, then go sell",
"保存后去出售"
],
"พาเลท น้ำหนักรวม": [
"Pallets, total weight",
"托盘，总重量"
],
"พิมพ์ / สแกนป้าย": [
"Type / scan label",
"输入/扫描标签"
],
"มีแต่ข้อมูลทดสอบ": [
"Only test data",
"只有测试数据"
],
"ย้อน 1 รายการ (←": [
"Back 1 record (←",
"后退 1 条（←"
],
"ย้ายของไปที่ใหม่": [
"Move items to a new place",
"将物品移到新位置"
],
"รวม / Total / 合计": [
"Total / Total / 合计",
"Total / Total / 合计"
],
"รวมนับซ้ำที่ค้าง": [
"Total pending recounts",
"待重盘合计"
],
"รอส่งเมื่อมีเน็ต": [
"Will send when online",
"联网后发送"
],
"รายการ Part ใหม่": [
"New Part list",
"新 Part 列表"
],
"รายการ · สแกนเจอ": [
"items · scanned",
"项 · 扫描到"
],
"รายการพาเลท (ต่อ": [
"Pallet list (cont.",
"托盘列表（续"
],
"ว่าง (ไม่มี Part": [
"Empty (no Part",
"空（无 Part"
],
"สแกน/ค้นหาล่าสุด": [
"Latest scans/searches",
"最近扫描/搜索"
],
"สแกนผิด Location": [
"Scanned the wrong Location",
"扫描了错误的 Location"
],
"อายุในช่องเฉลี่ย": [
"Average age in bin",
"库位平均天数"
],
"เคลื่อนไหวล่าสุด": [
"Latest movements",
"最近变动"
],
"เปลี่ยน Location": [
"Change Location",
"更改 Location"
],
"เพิ่งนับ (5 นาที": [
"Just counted (5 min",
"刚盘点（5 分钟"
],
"เลขกองไม่ถูกต้อง": [
"Invalid stack number",
"堆编号错误"
],
"เลขงานไม่ถูกต้อง": [
"Invalid job number",
"工单号错误"
],
"เลือกรอบนับสต๊อก": [
"Choose stock count round",
"选择盘点轮次"
],
"เล็ก (4 ใบต่อแถว": [
"Small (4 per row",
"小（每行 4 张"
],
"แก้ไขล่าสุดเมื่อ": [
"Last edited at",
"最后修改于"
],
"แยกตาม Line ผลิต": [
"By production Line",
"按生产 Line"
],
"แยกตามกลุ่ม Part": [
"By Part group",
"按 Part 分组"
],
"โหลดรายการไม่ได้": [
"Couldn't load the list",
"无法加载列表"
],
"ใช้เวลานับไปแล้ว": [
"Counting time so far",
"已用盘点时间"
],
"ใหญ่ (2 ใบต่อแถว": [
"Large (2 per row",
"大（每行 2 张"
],
"ไป Location ใหม่": [
"to the new Location",
"到新 Location"
],
"↩ ยกเลิกเบิกแล้ว": [
"↩ Cancel issued",
"↩ 取消已领"
],
"⏳ กำลังจำการสอน…": [
"⏳ Remembering training…",
"⏳ 正在记住训练…"
],
"⏳ กำลังโหลด BOM…": [
"⏳ Loading BOM…",
"⏳ 正在加载 BOM…"
],
"✅ ยืนยันเบิกแล้ว": [
"✅ Issue confirmed",
"✅ 已确认领取"
],
"✅ สแกนตรง — เบิก": [
"✅ Scan matched — issue",
"✅ 扫描一致 — 领取"
],
"✓ ตรงกับ Kingdee": [
"✓ Matches Kingdee",
"✓ 与 Kingdee 一致"
],
"✔ นับซ้ำครั้งที่": [
"✔ Recount #",
"✔ 重盘第几次"
],
"✔ นับรอบแรกเสร็จ": [
"✔ First count done",
"✔ 第一轮盘点完成"
],
"❗ เจอที่ผิดกติกา": [
"❗ Rule violations found",
"❗ 发现违反规则"
],
"➕ สร้าง Job ใหม่": [
"➕ Create new Job",
"➕ 新建 Job"
],
"➜ ความเคลื่อนไหว": [
"➜ Movements",
"➜ 变动"
],
"⬇ Excel นับสต๊อก": [
"⬇ Stock count Excel",
"⬇ 盘点 Excel"
],
"＋ สร้างพาเลทใหม่": [
"＋ Create new pallet",
"＋ 新建托盘"
],
"＋ เพิ่มแผนกใหม่…": [
"＋ Add new department…",
"＋ 添加新部门…"
],
"🆕 Job สร้างในแอป": [
"🆕 Job created in app",
"🆕 应用中创建的 Job"
],
"🆕 แจ้ง Part ใหม่": [
"🆕 Report new Part",
"🆕 报告新 Part"
],
"🏷 ป้ายพาเลท (PDF": [
"🏷 Pallet label (PDF",
"🏷 托盘标签（PDF"
],
"💾 บันทึกครั้งที่": [
"💾 Save count #",
"💾 保存第几次"
],
"📍 เลือก Location": [
"📍 Choose Location",
"📍 选择 Location"
],
"📦 Stock ในโรงงาน": [
"📦 Factory stock",
"📦 工厂库存"
],
"📷 สแกน QR ยืนยัน": [
"📷 Scan QR to confirm",
"📷 扫描 QR 确认"
],
"📸 สแกนเติมข้อมูล": [
"📸 Scan to fill in data",
"📸 扫描填入数据"
],
"🔒 ซ่อนยอด (Blind": [
"🔒 Hide quantities (Blind",
"🔒 隐藏数量（盲盘"
],
"1️⃣ นับ 1 ครั้ง": [
"1️⃣ Counted once",
"1️⃣ 盘点 1 次"
],
"Part นี้อยู่ที่": [
"This Part is at",
"此 Part 位于"
],
"QR ลิงก์เข้าแอป": [
"QR link to the app",
"进入应用的 QR 链接"
],
"กด ▶ เพื่อเริ่ม": [
"Press ▶ to start",
"按 ▶ 开始"
],
"กรุณาระบุเหตุผล": [
"Please give a reason",
"请说明原因"
],
"กล่องจะกลับเข้า": [
"The box will return to",
"箱子将回到"
],
"กำลังสร้าง PDF…": [
"Creating PDF…",
"正在生成 PDF…"
],
"กำลังสร้างป้าย…": [
"Creating labels…",
"正在生成标签…"
],
"กำลังเปิดกล้อง…": [
"Opening camera…",
"正在打开相机…"
],
"กำลังโหลดผลนับ…": [
"Loading count results…",
"正在加载盘点结果…"
],
"ของเสีย / Scrap": [
"Waste / Scrap",
"废品 / Scrap"
],
"คัดลอกลิงก์แล้ว": [
"Link copied",
"链接已复制"
],
"จบ (ติ๊กสุดท้าย": [
"End (last tick",
"结束（最后勾选"
],
"จาก Public area": [
"from Public area",
"来自 Public area"
],
"จำนวนไม่ถูกต้อง": [
"Invalid quantity",
"数量错误"
],
"ชิ้นงานเสีย (NG": [
"Defective pieces (NG",
"不良品（NG"
],
"ชื่อ เช่น สมชาย": [
"Name, e.g. John",
"姓名，如 张三"
],
"ชื่อรอบนับสต๊อก": [
"Stock count round name",
"盘点轮次名称"
],
"ช่องที่ลบรายการ": [
"Bins with deleted records",
"有删除记录的库位"
],
"ช่องนี้ว่างอยู่": [
"This bin is empty",
"此库位为空"
],
"ช้ากว่า ใช้เน็ต": [
"Slower, uses internet",
"较慢，需联网"
],
"ดูประวัติล่าสุด": [
"View latest history",
"查看最近历史"
],
"ดูได้อย่างเดียว": [
"View only",
"仅查看"
],
"ทั้งคลัง: มีของ": [
"Whole warehouse: has stock",
"整个仓库：有库存"
],
"ทั้งหมด (รายการ": [
"All (records",
"全部（记录"
],
"นับซ้ำจนตรงแล้ว": [
"Recounted until matched",
"已重盘至一致"
],
"นับซ้ำล่าสุดโดย": [
"Last recount by",
"最近重盘人"
],
"น้ำหนักเดิม (kg": [
"Old weight (kg",
"原重量（kg"
],
"บันทึกกล่องใหม่": [
"Save new box",
"保存新箱"
],
"บันทึกอัตโนมัติ": [
"Auto save",
"自动保存"
],
"ป้ายพิมพ์ยอดผิด": [
"Label printed with wrong quantity",
"标签打印数量错误"
],
"ผู้สร้าง / เวลา": [
"Creator / time",
"创建人/时间"
],
"ยกเลิกการเอาออก": [
"Undo removal",
"撤销移出"
],
"ยกเลิกนับรอบแรก": [
"Cancel first count",
"取消第一轮盘点"
],
"ยังไม่มีประวัติ": [
"No history yet",
"尚无历史"
],
"ยืนยันการเอาออก": [
"Confirm removal",
"确认移出"
],
"รวมกับพาเลทอื่น": [
"Combine with other pallets",
"与其他托盘合并"
],
"รายการ · นับได้": [
"items · counted",
"项 · 已盘"
],
"รายการที่ตรงกัน": [
"Matching items",
"一致的项目"
],
"สาเหตุที่ไม่ตรง": [
"Mismatch reason",
"不一致原因"
],
"ส่งคืน Supplier": [
"Return to supplier",
"退回供应商"
],
"หมายเลขกำกับงาน": [
"Job reference number",
"工单编号"
],
"หมายเหตุ (ถ้ามี": [
"Note (if any",
"备注（如有"
],
"อยู่ในช่อง (วัน": [
"In bin (days",
"在库位（天"
],
"อัปเดตผังไม่ได้": [
"Couldn't update the map",
"无法更新布局图"
],
"อัปเดตอัตโนมัติ": [
"Auto update",
"自动更新"
],
"เฉลี่ย / รายการ": [
"Average / item",
"平均 / 项"
],
"เบิกไปแล้วเมื่อ": [
"Issued at",
"领取于"
],
"เปลี่ยนชื่อเป็น": [
"Rename to",
"改名为"
],
"เปิดกล้องไม่ได้": [
"Can't open the camera",
"无法打开相机"
],
"เปิดไฟฉายไม่ได้": [
"Can't turn on the flashlight",
"无法打开手电筒"
],
"เริ่มนับตั้งแต่": [
"Counting starts from",
"开始计算自"
],
"เริ่มรอบนับแล้ว": [
"Count round started",
"盘点轮次已开始"
],
"เริ่มรอบนับใหม่": [
"Start a new count round",
"开始新盘点轮次"
],
"เลือกกลุ่ม Part": [
"Choose Part group",
"选择 Part 分组"
],
"เวลาเซิร์ฟเวอร์": [
"Server time",
"服务器时间"
],
"แตะเพื่อเปลี่ยน": [
"Tap to change",
"点击更改"
],
"แล้ว — ครั้งที่": [
"— count #",
"— 第几次"
],
"ไม่ต้องกดบันทึก": [
"No need to press save",
"无需按保存"
],
"ไม่รวม CO CP CQ": [
"Excluding CO CP CQ",
"不含 CO CP CQ"
],
"ไม่ได้บันทึกซ้ำ": [
"Not saved twice",
"未重复保存"
],
"ℹ️ ซ่อนคำอธิบาย": [
"ℹ️ Hide help",
"ℹ️ 隐藏说明"
],
"ℹ️ แสดงคำอธิบาย": [
"ℹ️ Show help",
"ℹ️ 显示说明"
],
"↩️ ยกเลิกเอาออก": [
"↩️ Undo removal",
"↩️ 撤销移出"
],
"⏳ กำลังโหลดรูป…": [
"⏳ Loading photos…",
"⏳ 正在加载照片…"
],
"✅ บันทึกขายแล้ว": [
"✅ Sale recorded",
"✅ 已记录销售"
],
"✅ ยอดตรงกันแล้ว": [
"✅ Quantities match",
"✅ 数量已一致"
],
"❌ ไม่ตรง / ว่าง": [
"❌ Mismatch / empty",
"❌ 不一致/空"
],
"❌ ไม่พบในรายการ": [
"❌ Not found in the list",
"❌ 列表中找不到"
],
"👥 ใครนับช่องไหน": [
"👥 Who counted which bin",
"👥 谁盘了哪个库位"
],
"📋 จาก Job order": [
"📋 From Job order",
"📋 来自 Job order"
],
"📍 สแกน Location": [
"📍 Scan Location",
"📍 扫描 Location"
],
"📤 เอาออกบางส่วน": [
"📤 Partial removal",
"📤 部分移出"
],
"📦 สแกนป้าย Part": [
"📦 Scan Part label",
"📦 扫描 Part 标签"
],
"📱 แอปสแกนไว้ที่": [
"📱 App scanned it at",
"📱 应用扫描于"
],
"📷 ยิง QR ยืนยัน": [
"📷 Scan QR to confirm",
"📷 扫描 QR 确认"
],
"📸 เปิดกล้องถ่าย": [
"📸 Open camera",
"📸 打开相机拍摄"
],
"🔁 สแกนต่อเนื่อง": [
"🔁 Continuous scan",
"🔁 连续扫描"
],
"🔍 เช็ค Part ซ้ำ": [
"🔍 Check duplicate Parts",
"🔍 检查重复 Part"
],
"🖨️ พิมพ์ป้ายกอง": [
"🖨️ Print stack labels",
"🖨️ 打印堆标签"
],
"🗑 เริ่มเช็คใหม่": [
"🗑 Restart check",
"🗑 重新开始巡检"
],
"🚚 บันทึกขายแล้ว": [
"🚚 Sale recorded",
"🚚 已记录销售"
],
"🟢 เข้า (Kingdee": [
"🟢 In (Kingdee",
"🟢 入（Kingdee"
],
"🧾 เปิดใบเบิกนี้": [
"🧾 Open this issue slip",
"🧾 打开此领料单"
],
"🧾 ใบส่งของ (PDF": [
"🧾 Delivery note (PDF",
"🧾 送货单（PDF"
],
"กรุณาเลือกแผนก": [
"Please choose a department",
"请选择部门"
],
"กลุ่ม — ควรแก้": [
"groups — should be fixed",
"个分组 — 应修正"
],
"กำลังสร้าง QR…": [
"Creating QR…",
"正在生成 QR…"
],
"กำลังโหลดใหม่…": [
"Reloading…",
"正在重新加载…"
],
"ขายแล้ว (พาเลท": [
"Sold (pallets",
"已售（托盘"
],
"ข้อความที่สแกน": [
"Scanned text",
"扫描到的文本"
],
"ข้อมูลย้อนหลัง": [
"Historical data",
"历史数据"
],
"จะบันทึกที่นี่": [
"will be saved here",
"将保存在这里"
],
"จำนวน Location": [
"Number of Locations",
"Location 数量"
],
"จำนวนที่เอาออก": [
"Quantity removed",
"移出数量"
],
"ชื่อที่ถูกต้อง": [
"Correct name",
"正确名称"
],
"ช่องจะกลับเป็น": [
"The bin will return to",
"库位将回到"
],
"ช่องที่มี Part": [
"Bins with a Part",
"有 Part 的库位"
],
"ช่องนี้มีกล่อง": [
"This bin has boxes",
"此库位有箱子"
],
"ดูรายละเอียด ›": [
"View details ›",
"查看详情 ›"
],
"ดูรูป ครั้งที่": [
"View photos of count #",
"查看第几次的照片"
],
"ดูเพิ่ม (เหลือ": [
"Show more (remaining",
"显示更多（剩余"
],
"ตั้งแต่เวลานี้": [
"from this time",
"从此时起"
],
"ทดสอบเชื่อมต่อ": [
"Test connection",
"测试连接"
],
"ทุกครั้งที่นับ": [
"Every count",
"每次盘点"
],
"น้ำหนักรวม (kg": [
"Total weight (kg",
"总重量（kg"
],
"บันทึกจากกล้อง": [
"Saved from camera",
"从相机保存"
],
"พิมพ์เลขเองได้": [
"You can type the number",
"可手动输入编号"
],
"มุมมองนับสต๊อก": [
"Stock count view",
"盘点视图"
],
"ยกเลิกเบิกแล้ว": [
"Cancel issued",
"取消已领"
],
"ยอดนับ (ล่าสุด": [
"Counted qty (latest",
"盘点数量（最新"
],
"ยังไม่มีข้อมูล": [
"No data yet",
"尚无数据"
],
"ยังไม่มีรายการ": [
"No items yet",
"尚无项目"
],
"ยังไม่ได้กดปิด": [
"Not closed yet",
"尚未结束"
],
"ย้ายจาก (Excel": [
"Moved from (Excel",
"移自（Excel"
],
"ย้ายไปคลังอื่น": [
"Move to another warehouse",
"移到其他仓库"
],
"ย้ายไปช่องอื่น": [
"Move to another bin",
"移到其他库位"
],
"รหัส / ชื่อนี้": [
"This code / name",
"此编码/名称"
],
"รหัสอย่างเดียว": [
"Code only",
"仅编码"
],
"รหัสไม่ถูกต้อง": [
"Invalid code",
"编码/密码错误"
],
"รอจัดพื้นที่ ›": [
"Awaiting space ›",
"等待安排位置 ›"
],
"รอบแรกเป็นหลัก": [
"First round as baseline",
"以第一轮为基准"
],
"รอยอด Kingdee…": [
"Waiting for Kingdee quantities…",
"等待 Kingdee 数量…"
],
"สถานะเครือข่าย": [
"Network status",
"网络状态"
],
"สรุปน้ำหนักรวม": [
"Total weight summary",
"总重量汇总"
],
"สแกน Job order": [
"Scan Job order",
"扫描 Job order"
],
"สแกน QR ยืนยัน": [
"Scan QR to confirm",
"扫描 QR 确认"
],
"อยู่ช่องนี้ต่อ": [
"Stay in this bin",
"留在此库位"
],
"เกิดข้อผิดพลาด": [
"An error occurred",
"发生错误"
],
"เกินยอดในกล่อง": [
"Exceeds the box quantity",
"超过箱内数量"
],
"เที่ยว (ประมาณ": [
"Trips (approx.",
"趟次（约"
],
"เริ่ม (ติ๊กแรก": [
"Start (first tick",
"开始（第一次勾选"
],
"เลขพาเลท Scrap": [
"Scrap pallet number",
"Scrap 托盘编号"
],
"เลือก Location": [
"Choose Location",
"选择 Location"
],
"เลือกแถว (Rack": [
"Choose row (Rack",
"选择行（货架"
],
"เส้นทางเดินของ": [
"Walking route of",
"行走路线："
],
"เหลือเวลางาน ~": [
"Remaining work time ~",
"剩余工作时间 ~"
],
"เอาออกผิดกล่อง": [
"Removed the wrong box",
"移出了错误的箱子"
],
"แก้ไขล่าสุดโดย": [
"Last edited by",
"最后修改人"
],
"แตะเพื่ออัปเดต": [
"Tap to update",
"点击更新"
],
"แถวหน้า (L1–L4": [
"Front rows (L1–L4",
"前排（L1–L4"
],
"แถวหลัง (L5–L8": [
"Back rows (L5–L8",
"后排（L5–L8"
],
"แทนป้ายเดิมที่": [
"replacing the old label at",
"替换原标签于"
],
"แล้ว (ครั้งที่": [
"already (count #",
"已（第几次"
],
"แล้วถือให้นิ่ง": [
"and hold steady",
"并保持稳定"
],
"ใบส่งของ Scrap": [
"Scrap delivery note",
"Scrap 送货单"
],
"ให้คนอื่นมานับ": [
"Have someone else count",
"让其他人来盘点"
],
"ไปต่อ 1 รายการ": [
"Forward 1 record",
"前进 1 条"
],
"ไม่ได้ตั้งชื่อ": [
"Unnamed",
"未命名"
],
"→ รอจัดพื้นที่": [
"→ Awaiting space",
"→ 等待安排位置"
],
"↺ เริ่มนับใหม่": [
"↺ Restart count",
"↺ 重新盘点"
],
"⇄ เริ่มจากช่อง": [
"⇄ Start from bin",
"⇄ 从库位开始"
],
"⏳ รอจัดพื้นที่": [
"⏳ Awaiting space",
"⏳ 等待安排位置"
],
"▶ เล่นย้อนหลัง": [
"▶ Replay",
"▶ 回放"
],
"⚖ น้ำหนักพาเลท": [
"⚖ Pallet weight",
"⚖ 托盘重量"
],
"⛔ ไม่บันทึกซ้ำ": [
"⛔ Not saved twice",
"⛔ 不重复保存"
],
"✅ ตรง Location": [
"✅ Location matches",
"✅ Location 一致"
],
"✔ นับรอบแรกโดย": [
"✔ First count by",
"✔ 第一轮盘点人"
],
"⬇ Excel ผลต่าง": [
"⬇ Difference Excel",
"⬇ 差异 Excel"
],
"🏷️ กอง / พาเลท": [
"🏷️ Stack / pallet",
"🏷️ 堆 / 托盘"
],
"📄 ใบพาเลท (PDF": [
"📄 Pallet sheet (PDF",
"📄 托盘单（PDF"
],
"📊 รายงานการนับ": [
"📊 Count report",
"📊 盘点报告"
],
"📍 เลือกช่องให้": [
"📍 Choose a bin for",
"📍 选择库位给"
],
"📍 ไปนับช่องนี้": [
"📍 Go count this bin",
"📍 去盘点此库位"
],
"📤 ยืนยันเอาออก": [
"📤 Confirm removal",
"📤 确认移出"
],
"🔎 กำลังหากล่อง": [
"🔎 Finding box",
"🔎 正在查找箱子"
],
"🔓 เปิดครั้งที่": [
"🔓 Reopen count #",
"🔓 重新打开第几次"
],
"🔴 ออก (Kingdee": [
"🔴 Out (Kingdee",
"🔴 出（Kingdee"
],
"🕘 ประวัติพาเลท": [
"🕘 Pallet history",
"🕘 托盘历史"
],
"🖼 รูปรออัปโหลด": [
"🖼 Photos waiting to upload",
"🖼 等待上传的照片"
],
"🗂 รอบที่ผ่านมา": [
"🗂 Past rounds",
"🗂 历史轮次"
],
"🚚 ขาย / ส่งออก": [
"🚚 Sell / dispatch",
"🚚 出售/发货"
],
"🚚 ขายหลายพาเลท": [
"🚚 Sell multiple pallets",
"🚚 出售多个托盘"
],
"Action ล่าสุด": [
"Latest Actions",
"最近操作"
],
"BOM จาก WHSYS": [
"BOM from WHSYS",
"来自 WHSYS 的 BOM"
],
"Kingdee จำนวน": [
"Kingdee qty",
"Kingdee 数量"
],
"Kingdee มีของ": [
"Kingdee has stock",
"Kingdee 有库存"
],
"Kingdee หน่วย": [
"Kingdee unit",
"Kingdee 单位"
],
"Kingdee ไม่มี": [
"Not in Kingdee",
"Kingdee 中没有"
],
"Location เดิม": [
"Old Location",
"原 Location"
],
"Public ตามงาน": [
"Public by job",
"Public 按工单"
],
"กรอกข้อมูลเอง": [
"Enter manually",
"手动填写"
],
"กองที่นับแล้ว": [
"Counted stacks",
"已盘点的堆"
],
"กำลังจะบันทึก": [
"About to save",
"即将保存"
],
"กำลังโหลดผัง…": [
"Loading map…",
"正在加载布局图…"
],
"คลัง (Kingdee": [
"Warehouse (Kingdee",
"仓库（Kingdee"
],
"คืนเข้า Stock": [
"Return to Stock",
"退回 Stock"
],
"ค่าที่อ่านได้": [
"Value read",
"读取到的值"
],
"งานที่นับแล้ว": [
"Counted jobs",
"已盘点的工单"
],
"จะอยู่ 2 ช่อง": [
"will be in 2 bins",
"将在 2 个库位"
],
"ตรงหลังนับซ้ำ": [
"Matched after recount",
"重盘后一致"
],
"ตรวจสอบแล้วกด": [
"Check, then press",
"检查后按"
],
"ตอนนี้อยู่ที่": [
"Currently at",
"当前位于"
],
"ตัวนับผิดพลาด": [
"Counter error",
"计数器错误"
],
"ที่มืดให้เปิด": [
"In the dark, turn on",
"光线暗时请打开"
],
"นับซ้ำ (ครั้ง": [
"Recount (count",
"重盘（第"
],
"นับสต๊อก_รอบ_": [
"StockCount_round_",
"盘点_轮次_"
],
"นาทีต่อเที่ยว": [
"Minutes per trip",
"每趟分钟数"
],
"บันทึกน้ำหนัก": [
"Save weight",
"保存重量"
],
"บันทึกรูปแล้ว": [
"Photo saved",
"照片已保存"
],
"ประวัติรายการ": [
"Item history",
"项目历史"
],
"มีอยู่แล้วที่": [
"already exists at",
"已存在于"
],
"ยอด Kingdee ณ": [
"Kingdee quantities as of",
"Kingdee 数量截至"
],
"ยังต้องนับซ้ำ": [
"Still needs recount",
"仍需重盘"
],
"ยังอ่านไม่ได้": [
"Can't read yet",
"暂时无法读取"
],
"ยังไม่กดเสร็จ": [
"Done not pressed yet",
"尚未按完成"
],
"ยังไม่ได้ตั้ง": [
"Not set",
"未设置"
],
"ยังไม่ได้โหลด": [
"Not loaded",
"未加载"
],
"ยืนยันยอดแล้ว": [
"Quantity confirmed",
"数量已确认"
],
"ย้อน 1 รายการ": [
"Back 1 record",
"后退 1 条"
],
"ย้าย Location": [
"Move Location",
"移动 Location"
],
"รอข้อมูลสแกน…": [
"Waiting for scan data…",
"等待扫描数据…"
],
"รายการ แต่ยัง": [
"items, but still",
"项，但仍"
],
"รายการที่สแกน": [
"Scanned items",
"扫描到的项目"
],
"รายการที่เบิก": [
"Issued items",
"已领项目"
],
"รุ่น (จาก BOM": [
"Model (from BOM",
"型号（来自 BOM"
],
"รุ่น · อัปเดต": [
"models · updated",
"个型号 · 更新于"
],
"รูปใหญ่เกินไป": [
"Image too large",
"图片太大"
],
"ลบยอดครั้งที่": [
"Delete quantity of count #",
"删除第几次的数量"
],
"ลบรอบนับสต๊อก": [
"Delete stock count round",
"删除盘点轮次"
],
"ลบแล้ว · เปิด": [
"Deleted · open",
"已删除 · 打开"
],
"ล่าสุดทั้งหมด": [
"Latest all",
"全部最新"
],
"สรุปตามประเภท": [
"Summary by type",
"按类型汇总"
],
"สร้างป้ายใหม่": [
"Create new labels",
"生成新标签"
],
"สแกนของได้เลย": [
"Scan items right away",
"直接扫描物品"
],
"สแกนด้วยกล้อง": [
"Scan with camera",
"用相机扫描"
],
"สแกนผิดสินค้า": [
"Scanned the wrong product",
"扫描了错误的产品"
],
"หรือยอดเป็น 0": [
"or quantity is 0",
"或数量为 0"
],
"อัปเดตผังแล้ว": [
"Map updated",
"布局图已更新"
],
"อายุ Lot (วัน": [
"Lot age (days",
"Lot 天数（天"
],
"เดิมตาม Excel": [
"Originally per Excel",
"原按 Excel"
],
"เทียบ Kingdee": [
"Compare with Kingdee",
"与 Kingdee 比较"
],
"เทียบKingdee_": [
"CompareKingdee_",
"对比Kingdee_"
],
"เปิดรูปไม่ได้": [
"Can't open the image",
"无法打开图片"
],
"เรียงตาม FIFO": [
"Sorted by FIFO",
"按 FIFO 排序"
],
"เวลาจัด (นาที": [
"Picking time (min",
"备料时间（分钟"
],
"เวลาต่อเที่ยว": [
"Time per trip",
"每趟时间"
],
"เวลานับล่าสุด": [
"Latest count time",
"最近盘点时间"
],
"เวลารวม (นาที": [
"Total time (min",
"总时间（分钟"
],
"เสร็จ (บันทึก": [
"Done (save",
"完成（保存"
],
"เอาออกบางส่วน": [
"Partial removal",
"部分移出"
],
"แถวหน้า L1–L4": [
"Front rows L1–L4",
"前排 L1–L4"
],
"แถวหลัง L5–L8": [
"Back rows L5–L8",
"后排 L5–L8"
],
"แสดงที่ลบแล้ว": [
"Show deleted",
"显示已删除"
],
"โหมดต่อเนื่อง": [
"Continuous mode",
"连续模式"
],
"โหลด BOM แล้ว": [
"BOM loaded",
"BOM 已加载"
],
"โหลดรูปไม่ได้": [
"Can't load photo",
"无法加载照片"
],
"ใบพาเลท Scrap": [
"Scrap pallet sheet",
"Scrap 托盘单"
],
"ใส่รหัสแอดมิน": [
"Enter admin code",
"输入管理员密码"
],
"ไม่ทราบสาเหตุ": [
"Unknown cause",
"原因不明"
],
"ไม่มี QR code": [
"No QR code",
"没有 QR 码"
],
"▶ เริ่มรอบนับ": [
"▶ Start count round",
"▶ 开始盘点轮次"
],
"⚪ แอปยังไม่มี": [
"⚪ Not in app yet",
"⚪ 应用中尚无"
],
"✔ นับซ้ำเสร็จ": [
"✔ Recount done",
"✔ 重盘完成"
],
"📊 ยอด Kingdee": [
"📊 Kingdee quantities",
"📊 Kingdee 数量"
],
"📋 คัดลอกลิงก์": [
"📋 Copy link",
"📋 复制链接"
],
"📋 นับสต๊อก H9": [
"📋 H9 stock count",
"📋 H9 盘点"
],
"📷 ไม่มีรูปแนบ": [
"📷 No attached photo",
"📷 无照片附件"
],
"🔁 จากช่องอื่น": [
"🔁 From another bin",
"🔁 来自其他库位"
],
"🕒 อยู่ช่องนี้": [
"🕒 In this bin",
"🕒 在此库位"
],
"🧠 จำการสอนของ": [
"🧠 Remember training of",
"🧠 记住训练："
],
"Export เมื่อ": [
"Exported at",
"导出于"
],
"Job · อัปเดต": [
"Job · updated",
"Job · 更新于"
],
"Part ทั้งหมด": [
"All Parts",
"全部 Part"
],
"Stock (พาเลท": [
"Stock (pallets",
"Stock（托盘"
],
"กลับเข้าช่อง": [
"Return to bin",
"退回库位"
],
"กลุ่ม Part ▾": [
"Part group ▾",
"Part 分组 ▾"
],
"กำลังบันทึก…": [
"Saving…",
"正在保存…"
],
"กำลังย่อรูป…": [
"Resizing image…",
"正在压缩图片…"
],
"กำลังออกเลข…": [
"Issuing numbers…",
"正在发放编号…"
],
"กำลังเตรียม…": [
"Preparing…",
"正在准备…"
],
"คัดลอกไม่ได้": [
"Couldn't copy",
"无法复制"
],
"คืนค่า Excel": [
"Restore Excel value",
"恢复 Excel 值"
],
"จบงานช่องนี้": [
"Bin finished",
"此库位完成"
],
"จำนวนเท่ากัน": [
"Same quantity",
"数量相同"
],
"ชื่อแผนกใหม่": [
"New department name",
"新部门名称"
],
"ดูเพิ่ม (อีก": [
"Show more (another",
"显示更多（还有"
],
"ตัวที่ไม่ใช่": [
"Pieces that aren't",
"不是的工件"
],
"ตาม Location": [
"By Location",
"按 Location"
],
"ตามลำดับเวลา": [
"In time order",
"按时间顺序"
],
"ทุกช่องในรอบ": [
"All bins in the round",
"本轮全部库位"
],
"นับซ้ำล่าสุด": [
"Latest recount",
"最近重盘"
],
"นับซ้ำไปแล้ว": [
"Already recounted",
"已重盘"
],
"นับรวมทุกงาน": [
"Total across all jobs",
"所有工单合计"
],
"นับรอบแรกโดย": [
"First count by",
"第一轮盘点人"
],
"นับเสร็จแล้ว": [
"Count done",
"盘点完成"
],
"นับได้ จำนวน": [
"Counted qty",
"盘点数量"
],
"นับได้ หน่วย": [
"Counted unit",
"盘点单位"
],
"นี้ นับเสร็จ": [
"— count done",
"— 盘点完成"
],
"บรรทัดใน BOM": [
"BOM lines",
"BOM 行"
],
"บันทึกไม่ได้": [
"Couldn't save",
"无法保存"
],
"ประวัติ / ลบ": [
"History / delete",
"历史/删除"
],
"ประเภท Scrap": [
"Scrap type",
"Scrap 类型"
],
"พิมพ์รหัสเอง": [
"Type the code manually",
"手动输入编码"
],
"มีในระบบแล้ว": [
"Already in the system",
"系统中已有"
],
"ยกเลิกการขาย": [
"Cancel sale",
"取消销售"
],
"ยกเลิกการปิด": [
"Cancel close",
"取消结束"
],
"ยกเลิกนับซ้ำ": [
"Cancel recount",
"取消重盘"
],
"ยอดนับล่าสุด": [
"Latest counted qty",
"最新盘点数量"
],
"ยอดไม่ตรงกัน": [
"Quantities don't match",
"数量不一致"
],
"ยังไม่มีชื่อ": [
"No name yet",
"尚无姓名"
],
"ยังไม่ยืนยัน": [
"Not confirmed",
"未确认"
],
"ยืนยันด้วยตา": [
"Confirm visually",
"目视确认"
],
"ย้าย (รายการ": [
"Moves (records",
"移动（记录"
],
"รวม CO CP CQ": [
"Including CO CP CQ",
"含 CO CP CQ"
],
"รอจัดพื้นที่": [
"Awaiting space",
"等待安排位置"
],
"รายการล่าสุด": [
"Latest records",
"最近记录"
],
"รายงาน Scrap": [
"Scrap report",
"Scrap 报告"
],
"รายออร์เดอร์": [
"Per order",
"按订单"
],
"รูปถ่าย (ต่อ": [
"Photos (cont.",
"照片（续"
],
"รูปถ่ายพาเลท": [
"Pallet photos",
"托盘照片"
],
"ลบ Part ใหม่": [
"Delete new Part",
"删除新 Part"
],
"ล้างการค้นหา": [
"Clear search",
"清除搜索"
],
"วันนี้บันทึก": [
"Saved today",
"今天保存"
],
"สต็อก (พาเลท": [
"Stock (pallets",
"库存（托盘"
],
"สรุปตามพาร์ท": [
"Summary by part",
"按零件汇总"
],
"สูตรที่พิมพ์": [
"Typed formula",
"输入的公式"
],
"หน่วยต่างกัน": [
"Different units",
"单位不同"
],
"หรือแตะในผัง": [
"or tap on the map",
"或在布局图上点击"
],
"ออกเลขไม่ได้": [
"Couldn't issue numbers",
"无法发放编号"
],
"อัปเดตไม่ได้": [
"Couldn't update",
"无法更新"
],
"เข้า (รายการ": [
"In (records",
"入（记录"
],
"เบิก (รายการ": [
"Issue (records",
"领料（记录"
],
"เปลี่ยนไปแถว": [
"Switch to row",
"切换到行"
],
"เมื่อสักครู่": [
"just now",
"刚刚"
],
"เริ่มรอบใหม่": [
"Start new round",
"开始新轮次"
],
"เลขงานที่นับ": [
"Counted job numbers",
"已盘点的工单号"
],
"เลือกทั้งหมด": [
"Select all",
"全选"
],
"เหตุผลเอาออก": [
"Removal reason",
"移出原因"
],
"แนบรูปไม่ได้": [
"Couldn't attach photo",
"无法附加照片"
],
"แผนก / ที่มา": [
"Department / source",
"部门/来源"
],
"โหมดนับสต๊อก": [
"Stock count mode",
"盘点模式"
],
"ในช่องไหนเลย": [
"in any bin",
"在任何库位"
],
"ไม่บันทึกซ้ำ": [
"Not saved twice",
"不重复保存"
],
"ไม่มีประวัติ": [
"No history",
"无历史"
],
"ไม่ระบุจำนวน": [
"Quantity not specified",
"未注明数量"
],
"→ ควรอยู่ที่": [
"→ should be at",
"→ 应在"
],
"↗ เปิดเต็มจอ": [
"↗ Open full screen",
"↗ 全屏打开"
],
"⏱ คาดว่าจะจบ": [
"⏱ Estimated finish",
"⏱ 预计完成"
],
"⏳ กำลังตรวจ…": [
"⏳ Checking…",
"⏳ 正在检查…"
],
"⏳ กำลังโหลด…": [
"⏳ Loading…",
"⏳ 正在加载…"
],
"⏳ ยังไม่เบิก": [
"⏳ Not issued yet",
"⏳ 尚未领取"
],
"☐ ยังไม่เบิก": [
"☐ Not issued yet",
"☐ 尚未领取"
],
"⚖ ยังไม่ชั่ง": [
"⚖ Not weighed",
"⚖ 未称重"
],
"⚠️ ยอดไม่ตรง": [
"⚠️ Quantity mismatch",
"⚠️ 数量不一致"
],
"✅ ยืนยันแล้ว": [
"✅ Confirmed",
"✅ 已确认"
],
"✏️ แก้ข้อมูล": [
"✏️ Edit data",
"✏️ 修改数据"
],
"⬇ Excel ตรวจ": [
"⬇ Review Excel",
"⬇ 核查 Excel"
],
"🆕 สร้างในแอป": [
"🆕 Created in app",
"🆕 应用中创建"
],
"📍 ไล่ตามช่อง": [
"📍 Check by bin",
"📍 按库位巡检"
],
"📤 เอาออกแล้ว": [
"📤 Removed",
"📤 已移出"
],
"📤 โหมดเอาออก": [
"📤 Remove mode",
"📤 移出模式"
],
"📷 ถ่ายรูปแนบ": [
"📷 Attach photo",
"📷 拍照附件"
],
"🔁 ต้องนับซ้ำ": [
"🔁 Needs recount",
"🔁 需重盘"
],
"🔎 ค้นจากรุ่น": [
"🔎 Search by model",
"🔎 按型号搜索"
],
"🔒 รหัสแอดมิน": [
"🔒 Admin code",
"🔒 管理员密码"
],
"🕒 อายุในช่อง": [
"🕒 Age in bin",
"🕒 库位天数"
],
"🗑 เอาออกแล้ว": [
"🗑 Removed",
"🗑 已移出"
],
"🛠 แก้ทั้งหมด": [
"🛠 Edit all",
"🛠 全部修改"
],
"🟢 สร้างพาเลท": [
"🟢 Create pallet",
"🟢 新建托盘"
],
"Public สรุป": [
"Public summary",
"Public 汇总"
],
"Stock (เปิด": [
"Stock (open",
"Stock（打开"
],
"กล่อง + เศษ": [
"Boxes + remainder",
"箱 + 零头"
],
"กอง / พาเลท": [
"Stack / pallet",
"堆 / 托盘"
],
"กำลังทดสอบ…": [
"Testing…",
"正在测试…"
],
"กำลังสร้าง…": [
"Creating…",
"正在创建…"
],
"ขายแล้ว (kg": [
"Sold (kg",
"已售（kg"
],
"คนนับล่าสุด": [
"Latest counter",
"最近盘点人"
],
"ครั้งที่นับ": [
"Count #",
"盘点次数"
],
"ครั้งที่ผิด": [
"Wrong count",
"错误的次数"
],
"ความคืบหน้า": [
"Progress",
"进度"
],
"คัดลอกลิงก์": [
"Copy link",
"复制链接"
],
"ค้นหาไม่ได้": [
"Search failed",
"搜索失败"
],
"งานตัวอย่าง": [
"Sample job",
"示例工单"
],
"จาก Kingdee": [
"from Kingdee",
"来自 Kingdee"
],
"จากช่องอื่น": [
"from another bin",
"来自其他库位"
],
"จำนวนไม่ตรง": [
"Quantity mismatch",
"数量不一致"
],
"ชม. ที่แล้ว": [
"hrs ago",
"小时前"
],
"ชื่อผู้สแกน": [
"Scanner name",
"扫描人姓名"
],
"ชุดใบส่งของ": [
"Delivery note set",
"送货单组"
],
"ช่อง\" value": [
"bin\" value",
"库位\" value"
],
"ช่องทั้งหมด": [
"All bins",
"全部库位"
],
"ซิงค์ล่าสุด": [
"Last sync",
"最近同步"
],
"ทุกกล่องของ": [
"All boxes of",
"全部箱子："
],
"นับ 1 ครั้ง": [
"Counted once",
"盘点 1 次"
],
"นับครั้งที่": [
"Count #",
"第几次盘点"
],
"นับแล้วเป็น": [
"Counted as",
"盘点结果为"
],
"นับในงานนี้": [
"Counted in this job",
"此工单已盘"
],
"นับได้ Part": [
"Counted Part",
"盘点到的 Part"
],
"นับได้ในแอป": [
"Counted in app",
"应用中盘点"
],
"นาทีที่แล้ว": [
"min ago",
"分钟前"
],
"น้ำหนัก (kg": [
"Weight (kg",
"重量（kg"
],
"ป้ายกอง รอบ": [
"Stack label, round",
"堆标签，轮次"
],
"พาเลท · รวม": [
"pallets · total",
"个托盘 · 合计"
],
"พาเลทขายได้": [
"Pallets sellable",
"可售托盘"
],
"พาเลทล่าสุด": [
"Latest pallets",
"最近托盘"
],
"มี Location": [
"Has Location",
"有 Location"
],
"ยอด Kingdee": [
"Kingdee qty",
"Kingdee 数量"
],
"ยอดปัจจุบัน": [
"Current qty",
"当前数量"
],
"ยังไม่กำหนด": [
"Not assigned",
"未分配"
],
"ยังไม่มีรูป": [
"No photo yet",
"尚无照片"
],
"ยังไม่เลือก": [
"Not selected",
"未选择"
],
"ยืนยันลบรอบ": [
"Confirm deleting round",
"确认删除轮次"
],
"รวมทั้งสิ้น": [
"Grand total",
"总计"
],
"รวมเวลาจริง": [
"Total clock time",
"实际总时间"
],
"รหัสผู้ดูแล": [
"Admin code",
"管理员密码"
],
"รอบปัจจุบัน": [
"Current round",
"当前轮次"
],
"รอโอน (ตรวจ": [
"Pending transfer (check",
"待转（核查"
],
"รายการพาเลท": [
"Pallet list",
"托盘列表"
],
"รูปครั้งที่": [
"Photos of count #",
"第几次的照片"
],
"ลบพาเลทแล้ว": [
"Pallet deleted",
"托盘已删除"
],
"วันที่พาเลท": [
"Pallet date",
"托盘日期"
],
"วันเวลาสแกน": [
"Scan date/time",
"扫描日期时间"
],
"หน่วยไม่ตรง": [
"Unit mismatch",
"单位不一致"
],
"อยู่ช่องนี้": [
"in this bin",
"在此库位"
],
"ออก (รายการ": [
"Out (records",
"出（记录"
],
"อายุในช่อง_": [
"BinAge_",
"库位天数_"
],
"เช็ค 1 ด้าน": [
"1 side checked",
"已检查 1 面"
],
"เดิม (Excel": [
"Original (Excel",
"原（Excel"
],
"เบราว์เซอร์": [
"Browser",
"浏览器"
],
"เปลี่ยน Job": [
"Change Job",
"更换 Job"
],
"เปลี่ยนชื่อ": [
"Rename",
"改名"
],
"เปลี่ยนเป็น": [
"Change to",
"改为"
],
"เพื่อยืนยัน": [
"to confirm",
"以确认"
],
"เริ่มรอบนับ": [
"Start count round",
"开始盘点轮次"
],
"เริ่มใช้งาน": [
"Get started",
"开始使用"
],
"เว้นว่างได้": [
"Can be left blank",
"可留空"
],
"เหตุผลแก้ไข": [
"Edit reason",
"修改原因"
],
"เอาออกเมื่อ": [
"Removed at",
"移出于"
],
"แตะเพื่อพับ": [
"Tap to collapse",
"点击收起"
],
"ใช่หรือไม่?": [
"correct?",
"对吗？"
],
"ใบ · รอบนับ": [
"labels · count round",
"张 · 盘点轮次"
],
"ไม่ทราบเวลา": [
"Unknown time",
"时间未知"
],
"ไม่พบรายการ": [
"No records found",
"找不到记录"
],
"ไม่พบในช่อง": [
"Not found in bin",
"库位中未找到"
],
"ไม่มีข้อมูล": [
"No data",
"无数据"
],
"ไม่มีบนป้าย": [
"Not on label",
"标签上没有"
],
"ไม่มีผลต่าง": [
"No differences",
"没有差异"
],
"ไม่มีรายการ": [
"No items",
"没有项目"
],
"ไม่มีรูปแนบ": [
"No attached photo",
"无照片附件"
],
"ไม่มีในระบบ": [
"Not in the system",
"系统中没有"
],
"ไม่ระบุชื่อ": [
"No name given",
"未注明姓名"
],
"ไม่รู้จำนวน": [
"Quantity unknown",
"数量未知"
],
"← กลับไปแก้": [
"← Go back and edit",
"← 返回修改"
],
"⏳ กำลังนับ…": [
"⏳ Counting…",
"⏳ 正在计数…"
],
"⏳ ยังไม่ครบ": [
"⏳ Incomplete",
"⏳ 未完成"
],
"⚠ ยืนยันยอด": [
"⚠ Confirm quantity",
"⚠ 确认数量"
],
"⚠️ รอบที่ 1": [
"⚠️ Round 1",
"⚠️ 第 1 轮"
],
"⚪ ยังไม่นับ": [
"⚪ Not counted",
"⚪ 未盘点"
],
"➕ สร้าง Job": [
"➕ Create Job",
"➕ 新建 Job"
],
"⬜ ยังไม่นับ": [
"⬜ Not counted",
"⬜ 未盘点"
],
"🆕 Part ใหม่": [
"🆕 New Part",
"🆕 新 Part"
],
"👤 ผู้ใช้งาน": [
"👤 User",
"👤 使用者"
],
"💾 บันทึกรูป": [
"💾 Save image",
"💾 保存图片"
],
"📍 ย้ายมาที่": [
"📍 Moved to",
"📍 移至"
],
"📍 เลือกช่อง": [
"📍 Choose bin",
"📍 选择库位"
],
"📤 เอาออกจาก": [
"📤 Removed from",
"📤 移出自"
],
"📤 เอาออกโดย": [
"📤 Removed by",
"📤 移出人"
],
"📷 นับจากรูป": [
"📷 Count from photo",
"📷 照片计数"
],
"🛠 ลบหลังปิด": [
"🛠 Delete after close",
"🛠 结束后删除"
],
"Export โดย": [
"Exported by",
"导出人"
],
"Lot ไม่ตรง": [
"Lot mismatch",
"Lot 不一致"
],
"Stock (ปิด": [
"Stock (closed",
"Stock（关闭"
],
"kg ขายแล้ว": [
"kg sold",
"kg 已售"
],
"กระดาษ/ลัง": [
"Paper/carton",
"纸/纸箱"
],
"กลับไปสแกน": [
"Back to scanning",
"返回扫描"
],
"กลุ่ม Part": [
"Part group",
"Part 分组"
],
"กำลังเช็ค…": [
"Checking…",
"正在检查…"
],
"กำลังเปิด…": [
"Opening…",
"正在打开…"
],
"กำลังโหลด…": [
"Loading…",
"正在加载…"
],
"ครบ 2 ด้าน": [
"Both sides done",
"两面完成"
],
"ครั้งที่ 1": [
"Count #1",
"第 1 次"
],
"ครั้งที่ 2": [
"Count #2",
"第 2 次"
],
"ครั้งที่ 3": [
"Count #3",
"第 3 次"
],
"ครั้งที่ 4": [
"Count #4",
"第 4 次"
],
"ควรอยู่ที่": [
"Should be at",
"应在"
],
"คืนค่าช่อง": [
"Restore bin",
"恢复库位"
],
"จากชั้นวาง": [
"from shelf",
"来自货架"
],
"จำนวนกล่อง": [
"Number of boxes",
"箱数"
],
"จำนวนพาเลท": [
"Number of pallets",
"托盘数"
],
"ชม.ยุ่งสุด": [
"Busiest hr",
"最忙时段"
],
"ช่องนี้นับ": [
"This bin counted",
"此库位已盘"
],
"ตรง 2 ด้าน": [
"Both sides match",
"两面一致"
],
"ตรงกัน (จบ": [
"Matched (done",
"一致（完成"
],
"ตรวจไม่ได้": [
"Can't check",
"无法检查"
],
"ตอนนี้อยู่": [
"Currently at",
"当前位于"
],
"ตามชั่วโมง": [
"By hour",
"按小时"
],
"ต้องนับซ้ำ": [
"Needs recount",
"需重盘"
],
"ถือให้นิ่ง": [
"Hold steady",
"保持稳定"
],
"ที่มืดเปิด": [
"In the dark, turn on",
"光线暗时打开"
],
"ทุกเครื่อง": [
"All devices",
"所有设备"
],
"นาที/กล่อง": [
"min/box",
"分钟/箱"
],
"น้ำหนักรวม": [
"Total weight",
"总重量"
],
"บันทึก URL": [
"Save URL",
"保存 URL"
],
"บันทึกแล้ว": [
"Saved",
"已保存"
],
"ผลนับสต๊อก": [
"Stock count results",
"盘点结果"
],
"ผู้ตรวจสอบ": [
"Inspector",
"检查人"
],
"ผู้อนุมัติ": [
"Approver",
"审批人"
],
"ยกเลิกแล้ว": [
"Cancelled",
"已取消"
],
"ยังไม่ชั่ง": [
"Not weighed",
"未称重"
],
"ยังไม่เช็ค": [
"Not checked",
"未检查"
],
"ยืนยันย้าย": [
"Confirm move",
"确认移动"
],
"รหัส + Lot": [
"Code + Lot",
"编码 + Lot"
],
"รหัส · Lot": [
"Code · Lot",
"编码 · Lot"
],
"รหัสสินค้า": [
"Product code",
"产品编码"
],
"รหัสแอดมิน": [
"Admin code",
"管理员密码"
],
"ระบุเหตุผล": [
"Give a reason",
"说明原因"
],
"รายการ · ✅": [
"items · ✅",
"项 · ✅"
],
"รายละเอียด": [
"Details",
"详情"
],
"รุ่นใน Job": [
"Models in Job",
"Job 中的型号"
],
"ลิงก์รูป 1": [
"Photo link 1",
"照片链接 1"
],
"ลิงก์รูป 2": [
"Photo link 2",
"照片链接 2"
],
"ลิงก์รูป 3": [
"Photo link 3",
"照片链接 3"
],
"วิ.ที่แล้ว": [
"sec ago",
"秒前"
],
"สรุปรายวัน": [
"Daily summary",
"每日汇总"
],
"สร้างพาเลท": [
"Create pallet",
"新建托盘"
],
"สร้างเมื่อ": [
"Created at",
"创建于"
],
"สแกนวันนี้": [
"Scanned today",
"今天扫描"
],
"อยู่นานสุด": [
"Oldest",
"最久"
],
"อลูมิเนียม": [
"Aluminium",
"铝"
],
"ออกจากชื่อ": [
"from the name",
"从姓名"
],
"ออกจากช่อง": [
"Out of bin",
"移出库位"
],
"ออกเลขป้าย": [
"Issue label numbers",
"发放标签编号"
],
"อายุในช่อง": [
"Age in bin",
"库位天数"
],
"เช็คล่าสุด": [
"Latest check",
"最近检查"
],
"เช่น L3-05": [
"e.g. L3-05",
"如 L3-05"
],
"เช่น L3-07": [
"e.g. L3-07",
"如 L3-07"
],
"เทียบระดับ": [
"Compare level",
"比较层级"
],
"เบิกไปผลิต": [
"Issued to production",
"领用到生产"
],
"เบิกไปแล้ว": [
"Already issued",
"已领取"
],
"เลื่อนขึ้น": [
"Scroll up",
"向上滚动"
],
"เวลาจัดรวม": [
"Total picking time",
"备料总时间"
],
"เวลาล่าสุด": [
"Latest time",
"最近时间"
],
"เวอร์ชัน v": [
"Version v",
"版本 v"
],
"เอาออกแล้ว": [
"Removed",
"已移出"
],
"แก้น้ำหนัก": [
"Edit weight",
"修改重量"
],
"แก้ยอดเป็น": [
"Change quantity to",
"数量改为"
],
"แก้ยอดแล้ว": [
"Quantity edited",
"数量已修改"
],
"แตะเพื่อดู": [
"Tap to view",
"点击查看"
],
"แยกตามชั้น": [
"By shelf",
"按货架"
],
"โหลดไม่ได้": [
"Couldn't load",
"无法加载"
],
"ใส่น้ำหนัก": [
"Enter weight",
"输入重量"
],
"ไม่พบ Part": [
"Part not found",
"找不到 Part"
],
"ไม่มี Part": [
"No Part",
"无 Part"
],
"ไม่มีใน H9": [
"Not in H9",
"H9 中没有"
],
"ไม่ได้ตั้ง": [
"Not set",
"未设置"
],
"ไม่ได้สแกน": [
"Not scanned",
"未扫描"
],
"ไม่ได้โหลด": [
"Not loaded",
"未加载"
],
"⏳ กำลังส่ง": [
"⏳ Sending",
"⏳ 正在发送"
],
"◀ ก่อนหน้า": [
"◀ Previous",
"◀ 上一个"
],
"⚖ เทียบกับ": [
"⚖ Compare with",
"⚖ 比较基准"
],
"⚠ ต้องตรวจ": [
"⚠ Needs checking",
"⚠ 需检查"
],
"✅ สร้างรอบ": [
"✅ Create round",
"✅ 创建轮次"
],
"✅ เบิกแล้ว": [
"✅ Issued",
"✅ 已领"
],
"✓ สแกนแล้ว": [
"✓ Scanned",
"✓ 已扫描"
],
"✔ นับเสร็จ": [
"✔ Count done",
"✔ 盘点完成"
],
"⬜ ช่องว่าง": [
"⬜ Empty bin",
"⬜ 空库位"
],
"💾 บันทึก →": [
"💾 Save →",
"💾 保存 →"
],
"📅 เลือกวัน": [
"📅 Choose date",
"📅 选择日期"
],
"📦 นับสต๊อก": [
"📦 Stock count",
"📦 盘点"
],
"📸 สแกนเช็ค": [
"📸 Scan check",
"📸 扫描巡检"
],
"📺 โหมดทีวี": [
"📺 TV mode",
"📺 电视模式"
],
"🔁 ไปนับซ้ำ": [
"🔁 Go recount",
"🔁 去重盘"
],
"🔄 โหลดใหม่": [
"🔄 Reload",
"🔄 重新加载"
],
"🔓 เปิดกลับ": [
"🔓 Reopen",
"🔓 重新打开"
],
"🔗 QR ลิงก์": [
"🔗 QR link",
"🔗 QR 链接"
],
"🗑 ลบรอบนับ": [
"🗑 Delete count round",
"🗑 删除盘点轮次"
],
"1–3 เดือน": [
"1–3 months",
"1–3 个月"
],
"Line ผลิต": [
"Production Line",
"生产 Line"
],
"Part เดิม": [
"Old Part",
"原 Part"
],
"Part ใหม่": [
"New Part",
"新 Part"
],
"กอง-พาเลท": [
"Stack-pallet",
"堆-托盘"
],
"กำลังสแกน": [
"Scanning",
"正在扫描"
],
"กำลังเปิด": [
"Opening",
"正在打开"
],
"กำลังแก้…": [
"Editing…",
"正在修改…"
],
"จบงานแล้ว": [
"Work finished",
"工作已完成"
],
"จากวันที่": [
"From date",
"起始日期"
],
"จำนวนผลิต": [
"Production qty",
"生产数量"
],
"จำนวนหลัก": [
"Main qty",
"主要数量"
],
"ชำรุด/เศษ": [
"Damaged/scrap",
"损坏/碎料"
],
"ชื่อ Part": [
"Part name",
"Part 名称"
],
"ซิงค์แล้ว": [
"Synced",
"已同步"
],
"ดาวน์โหลด": [
"Download",
"下载"
],
"ดูทั้งหมด": [
"View all",
"查看全部"
],
"ตาม Excel": [
"Per Excel",
"按 Excel"
],
"ต่อ 1 ตัว": [
"per unit",
"每台"
],
"ถึงตอนนี้": [
"until now",
"到现在"
],
"ถึงวันที่": [
"To date",
"截止日期"
],
"ถ่ายเพิ่ม": [
"Take more",
"再拍"
],
"ทำให้ช่อง": [
"Make bin",
"将库位设为"
],
"ทำให้ว่าง": [
"Make empty",
"设为空"
],
"ทุกประเภท": [
"All types",
"全部类型"
],
"ทุกวันที่": [
"All dates",
"全部日期"
],
"นับกองนี้": [
"Count this stack",
"盘点此堆"
],
"นับงานนี้": [
"Count this job",
"盘点此工单"
],
"นับซ้ำรอบ": [
"Recount round",
"重盘轮次"
],
"นับวันนี้": [
"Counted today",
"今天盘点"
],
"นับสต๊อก_": [
"StockCount_",
"盘点_"
],
"บันทึกยอด": [
"Save quantity",
"保存数量"
],
"ปิดทับอีก": [
"Overwrite",
"再次覆盖"
],
"ผลทั้งหมด": [
"All results",
"全部结果"
],
"ผู้บันทึก": [
"Recorder",
"记录人"
],
"ผู้ส่งของ": [
"Shipper",
"发货人"
],
"ผู้ใช้งาน": [
"User",
"使用者"
],
"พบอยู่ที่": [
"Found at",
"发现于"
],
"พิมพ์ช่อง": [
"Type bin",
"输入库位"
],
"ยังไม่ครบ": [
"Incomplete",
"未完成"
],
"ยังไม่นับ": [
"Not counted",
"未盘点"
],
"ยังไม่ปิด": [
"Not closed",
"未结束"
],
"ยืนยันขาย": [
"Confirm sale",
"确认销售"
],
"ย้ายมาที่": [
"Moved to",
"移至"
],
"รวมรายการ": [
"Total items",
"合计项目"
],
"รหัส Part": [
"Part code",
"Part 编码"
],
"รหัสพาร์ท": [
"Part code",
"零件编码"
],
"รหัสวัสดุ": [
"Material code",
"物料编码"
],
"รายการนับ": [
"Count records",
"盘点记录"
],
"รายการแรก": [
"First record",
"第一条记录"
],
"ลบทั้งรอบ": [
"Delete whole round",
"删除整个轮次"
],
"ลบรอบแล้ว": [
"Round deleted",
"轮次已删除"
],
"ลบรูปนี้?": [
"Delete this photo?",
"删除此照片？"
],
"ลบรูปแล้ว": [
"Photo deleted",
"照片已删除"
],
"ลบออกแล้ว": [
"Deleted",
"已删除"
],
"วันที่ขาย": [
"Sale date",
"销售日期"
],
"วิธีคำนวณ": [
"Calculation",
"计算方式"
],
"สต็อก (kg": [
"Stock (kg",
"库存（kg"
],
"สถานะช่อง": [
"Bin status",
"库位状态"
],
"สร้าง Job": [
"Create Job",
"新建 Job"
],
"สร้าง PDF": [
"Create PDF",
"生成 PDF"
],
"ส่งตอนนี้": [
"Send now",
"立即发送"
],
"ส่งออกโดย": [
"Exported by",
"导出人"
],
"อย่างน้อย": [
"At least",
"至少"
],
"ออร์เดอร์": [
"Orders",
"订单"
],
"อัตโนมัติ": [
"Automatic",
"自动"
],
"เบิกพาร์ท": [
"Issue parts",
"领取零件"
],
"เพิ่มช่วง": [
"Add period",
"添加时间段"
],
"เพิ่มแผนก": [
"Add department",
"添加部门"
],
"เริ่มใหม่": [
"Start over",
"重新开始"
],
"เลือกแผนก": [
"Choose department",
"选择部门"
],
"เสร็จแล้ว": [
"Done",
"已完成"
],
"เอาออกโดย": [
"Removed by",
"移出人"
],
"แยกตามโซน": [
"By zone",
"按区域"
],
"แล้ว — กด": [
"— press",
"— 按"
],
"แอปนับได้": [
"App counted",
"应用计数"
],
"ใช้ล่าสุด": [
"Latest used",
"最近使用"
],
"ในกล่องมี": [
"Box contains",
"箱内有"
],
"ใส่ลงช่อง": [
"Put into bin",
"放入库位"
],
"ไปท้ายสุด": [
"Go to end",
"到最后"
],
"ไม่พบรุ่น": [
"Model not found",
"找不到型号"
],
"ไม่มี Lot": [
"No Lot",
"无 Lot"
],
"ไม่มีเน็ต": [
"No internet",
"无网络"
],
"ไม่เจอของ": [
"Item not found",
"未找到物品"
],
"ไม้/พาเลท": [
"Wood/pallet",
"木材/托盘"
],
"← กลับผัง": [
"← Back to map",
"← 返回布局图"
],
"☀️ กะเช้า": [
"☀️ Day shift",
"☀️ 白班"
],
"⚖ น้ำหนัก": [
"⚖ Weight",
"⚖ 重量"
],
"⚙ ตั้งค่า": [
"⚙ Settings",
"⚙ 设置"
],
"⚠️ ไม่ตรง": [
"⚠️ Mismatch",
"⚠️ 不一致"
],
"✅ แนบแล้ว": [
"✅ Attached",
"✅ 已附加"
],
"✏ ลากกรอบ": [
"✏ Drag box",
"✏ 拖框"
],
"✔ ปิด Job": [
"✔ Close Job",
"✔ 关闭 Job"
],
"✔ สแกนครบ": [
"✔ All scanned",
"✔ 已扫完"
],
"➕ รอบใหม่": [
"➕ New round",
"➕ 新轮次"
],
"🎉 ครบแล้ว": [
"🎉 Complete",
"🎉 已完成"
],
"👤 ใส่ชื่อ": [
"👤 Enter name",
"👤 输入姓名"
],
"📴 ออฟไลน์": [
"📴 Offline",
"📴 离线"
],
"📷 ถ่ายรูป": [
"📷 Take photo",
"📷 拍照"
],
"📷 สแกนต่อ": [
"📷 Keep scanning",
"📷 继续扫描"
],
"📸 ถ่ายรูป": [
"📸 Take photo",
"📸 拍照"
],
"🔄 ลองใหม่": [
"🔄 Try again",
"🔄 重试"
],
"🔎 กำลังหา": [
"🔎 Searching",
"🔎 正在查找"
],
"🔓 เปิดรอบ": [
"🔓 Reopen round",
"🔓 重新打开轮次"
],
"🕘 ประวัติ": [
"🕘 History",
"🕘 历史"
],
"🕘 เวลางาน": [
"🕘 Working hours",
"🕘 工作时间"
],
"🗂 ดูในผัง": [
"🗂 View on map",
"🗂 在布局图中查看"
],
"🚚 ขายแล้ว": [
"🚚 Sold",
"🚚 已售"
],
"🟠 ย้ายออก": [
"🟠 Moved out",
"🟠 已移出"
],
"8–30 วัน": [
"8–30 days",
"8–30 天"
],
"กลับเข้า": [
"Returned to",
"回到"
],
"กล่อง ใน": [
"boxes in",
"箱，在"
],
"กำลังนับ": [
"Counting",
"正在盘点"
],
"กำลังลบ…": [
"Deleting…",
"正在删除…"
],
"ขนาดป้าย": [
"Label size",
"标签尺寸"
],
"ขายเมื่อ": [
"Sold at",
"售出于"
],
"ครั้งที่": [
"Count #",
"第几次"
],
"คลังอื่น": [
"Other warehouse",
"其他仓库"
],
"ความเร็ว": [
"Speed",
"速度"
],
"คาดว่าจบ": [
"Estimated finish",
"预计完成"
],
"คำอธิบาย": [
"Help",
"说明"
],
"จะบันทึก": [
"Will save",
"将保存"
],
"จำนวนรูป": [
"Number of photos",
"照片数"
],
"จำนวนโอน": [
"Transfer qty",
"调拨数量"
],
"ชั่งใหม่": [
"Reweigh",
"重新称重"
],
"ชื่อเดิม": [
"Old name",
"原名称"
],
"ช่องว่าง": [
"Empty bin",
"空库位"
],
"ด้านหน้า": [
"Front",
"正面"
],
"ด้านหลัง": [
"Back",
"背面"
],
"ตัวอย่าง": [
"Example",
"示例"
],
"ต้องตรวจ": [
"Needs checking",
"需检查"
],
"ต้องหยิบ": [
"Must pick",
"需取"
],
"ต้องเป็น": [
"Must be",
"必须是"
],
"ถัดไปคือ": [
"Next is",
"下一个是"
],
"ทุก Line": [
"All Lines",
"全部 Line"
],
"ทุกสถานะ": [
"All statuses",
"全部状态"
],
"นับสต๊อก": [
"Stock count",
"盘点"
],
"นับเสร็จ": [
"Count done",
"盘点完成"
],
"ปัจจุบัน": [
"Current",
"当前"
],
"ปิดเมื่อ": [
"Closed at",
"结束于"
],
"ป้ายเก่า": [
"Old label",
"旧标签"
],
"ผลิตแล้ว": [
"Produced",
"已生产"
],
"ผู้จัดทำ": [
"Prepared by",
"制表人"
],
"ผู้สร้าง": [
"Creator",
"创建人"
],
"ผู้แก้ไข": [
"Editor",
"修改人"
],
"ยังไม่มี": [
"None yet",
"暂无"
],
"ยืนยันลบ": [
"Confirm delete",
"确认删除"
],
"รายการ ›": [
"items ›",
"项 ›"
],
"ลบรายการ": [
"Delete record",
"删除记录"
],
"ล้างกรอบ": [
"Clear boxes",
"清除框"
],
"วันทำงาน": [
"Work day",
"工作日"
],
"สถานะรอบ": [
"Round status",
"轮次状态"
],
"สถานะส่ง": [
"Send status",
"发送状态"
],
"สร้างซ้ำ": [
"Duplicate created",
"重复创建"
],
"สร้างผิด": [
"Created by mistake",
"误建"
],
"สแกน/แก้": [
"Scan/edit",
"扫描/修改"
],
"สแกนป้าย": [
"Scan label",
"扫描标签"
],
"สแกนแล้ว": [
"Scanned",
"已扫描"
],
"หมายเหตุ": [
"Note",
"备注"
],
"หยิบแล้ว": [
"Picked",
"已取"
],
"หาไม่เจอ": [
"Not found",
"找不到"
],
"เจอ Part": [
"Part found",
"发现 Part"
],
"เช็คแล้ว": [
"Checked",
"已检查"
],
"เช่น 100": [
"e.g. 100",
"如 100"
],
"เดือนนี้": [
"This month",
"本月"
],
"เทียบยอด": [
"Compare quantities",
"对比数量"
],
"เบิกแล้ว": [
"Issued",
"已领"
],
"เปิดอยู่": [
"Open",
"打开中"
],
"เพิ่มเอง": [
"Add manually",
"手动添加"
],
"เมื่อวาน": [
"Yesterday",
"昨天"
],
"เริ่มรอบ": [
"Start round",
"开始轮次"
],
"เลขพาเลท": [
"Pallet number",
"托盘编号"
],
"เวลาสแกน": [
"Scan time",
"扫描时间"
],
"เวลาแจ้ง": [
"Reported at",
"报告时间"
],
"เหตุผลลบ": [
"Delete reason",
"删除原因"
],
"แจ้งใหม่": [
"Report new",
"报告新的"
],
"ใบส่งของ": [
"Delivery note",
"送货单"
],
"ใส่จำนวน": [
"Enter quantity",
"输入数量"
],
"ให้ไปที่": [
"Go to",
"前往"
],
"ไม่พบรูป": [
"Photo not found",
"找不到照片"
],
"ไม่มีของ": [
"No items",
"没有物品"
],
"ไม่มียอด": [
"No quantity",
"无数量"
],
"ไม่เลือก": [
"Not selected",
"不选择"
],
"→ ไปช่อง": [
"→ Go to bin",
"→ 前往库位"
],
"↩ คืนค่า": [
"↩ Restore",
"↩ 恢复"
],
"✅ ยืนยัน": [
"✅ Confirm",
"✅ 确认"
],
"✔ บันทึก": [
"✔ Save",
"✔ 保存"
],
"✔ ยืนยัน": [
"✔ Confirm",
"✔ 确认"
],
"❌ ไม่ตรง": [
"❌ Mismatch",
"❌ 不一致"
],
"👁 ดูช่อง": [
"👁 View bin",
"👁 查看库位"
],
"👆 แก้จุด": [
"👆 Edit dots",
"👆 修改点"
],
"💾 บันทึก": [
"💾 Save",
"💾 保存"
],
"📋 รอบนับ": [
"📋 Count round",
"📋 盘点轮次"
],
"📤 เอาออก": [
"📤 Remove",
"📤 移出"
],
"🔁 สลับไป": [
"🔁 Swap to",
"🔁 换到"
],
"🔒 ปิดรอบ": [
"🔒 Close round",
"🔒 关闭轮次"
],
"🔵 แก้ยอด": [
"🔵 Edit quantity",
"🔵 修改数量"
],
"🖨️ พิมพ์": [
"🖨️ Print",
"🖨️ 打印"
],
"🖼 แนบรูป": [
"🖼 Attach photo",
"🖼 附加照片"
],
"🟡 ไม่ตรง": [
"🟡 Mismatch",
"🟡 不一致"
],
"🟢 บันทึก": [
"🟢 Save",
"🟢 保存"
],
"3 เดือน": [
"3 months",
"3 个月"
],
"Lot นี้": [
"This Lot",
"此 Lot"
],
"กดเสร็จ": [
"Press done",
"按完成"
],
"กรอกผิด": [
"Entered wrongly",
"输入错误"
],
"กรอกเอง": [
"Manual entry",
"手动输入"
],
"ของช่อง": [
"of bin",
"的库位"
],
"ขั้นตอน": [
"Steps",
"步骤"
],
"ขั้นสูง": [
"Advanced",
"高级"
],
"ขายแล้ว": [
"Sold",
"已售"
],
"ครบแล้ว": [
"Complete",
"已完成"
],
"ควรอยู่": [
"Should be",
"应在"
],
"จากช่อง": [
"from bin",
"来自库位"
],
"ชั่วโมง": [
"Hour",
"小时"
],
"ช่องที่": [
"Bin",
"库位"
],
"ซูมเข้า": [
"Zoom in",
"放大"
],
"ดูเพิ่ม": [
"Show more",
"显示更多"
],
"ตรง (จบ": [
"Matched (done",
"一致（完成"
],
"ตั้งค่า": [
"Settings",
"设置"
],
"ตั้งแต่": [
"Since",
"自"
],
"ตั้งโดย": [
"Set by",
"设置人"
],
"ถัดไป ▶": [
"Next ▶",
"下一个 ▶"
],
"ถ่ายรูป": [
"Take photo",
"拍照"
],
"ทะเบียน": [
"Registry",
"登记"
],
"ทั้งหมด": [
"All",
"全部"
],
"ทางเดิน": [
"Aisle",
"通道"
],
"ที่ช่อง": [
"at bin",
"在库位"
],
"ที่เก็บ": [
"Storage",
"存放处"
],
"ทุกแผนก": [
"All departments",
"全部部门"
],
"นับช่อง": [
"Count bin",
"盘点库位"
],
"นับแล้ว": [
"Counted",
"已盘"
],
"น้ำหนัก": [
"Weight",
"重量"
],
"ปิด Job": [
"Close Job",
"关闭 Job"
],
"ปิดแล้ว": [
"Closed",
"已关闭"
],
"ป้ายนี้": [
"This label",
"此标签"
],
"ผลเทียบ": [
"Comparison",
"对比结果"
],
"ผิดพลาด": [
"Error",
"错误"
],
"ผู้สแกน": [
"Scanner",
"扫描人"
],
"ผู้เช็ค": [
"Checker",
"巡检人"
],
"ผู้แจ้ง": [
"Reporter",
"报告人"
],
"พลาสติก": [
"Plastic",
"塑料"
],
"พื้นที่": [
"Area",
"区域"
],
"มี Part": [
"Has Part",
"有 Part"
],
"มีผลกับ": [
"Affects",
"影响"
],
"ยอดเดิม": [
"Old qty",
"原数量"
],
"ยอดแสกน": [
"Scanned qty",
"扫描数量"
],
"ยอดใหม่": [
"New qty",
"新数量"
],
"รอนับ 2": [
"Awaiting count 2",
"等待第 2 次"
],
"รอบป้าย": [
"Label round",
"标签轮次"
],
"รายช่อง": [
"By bin",
"按库位"
],
"รูปถ่าย": [
"Photos",
"照片"
],
"ลบพาเลท": [
"Delete pallet",
"删除托盘"
],
"ลบเมื่อ": [
"Deleted at",
"删除于"
],
"วันผลิต": [
"Production date",
"生产日期"
],
"วิธีใช้": [
"How to use",
"使用方法"
],
"สอนแล้ว": [
"Trained",
"已训练"
],
"สัดส่วน": [
"Ratio",
"比例"
],
"สแกนซ้ำ": [
"Duplicate scan",
"重复扫描"
],
"สแกนโดย": [
"Scanned by",
"扫描人"
],
"สแกนได้": [
"Scannable",
"可扫描"
],
"สแตนเลส": [
"Stainless steel",
"不锈钢"
],
"หน้า $1": [
"Page $1",
"第 $1 页"
],
"อยู่ที่": [
"at",
"位于"
],
"ออฟไลน์": [
"Offline",
"离线"
],
"เครื่อง": [
"Device",
"设备"
],
"เจอจริง": [
"Actually found",
"实际发现"
],
"เปลี่ยน": [
"Change",
"更改"
],
"เปิดรอบ": [
"Open round",
"打开轮次"
],
"เวลางาน": [
"Working hours",
"工作时间"
],
"เวลาจัด": [
"Picking time",
"备料时间"
],
"เวลานับ": [
"Count time",
"盘点时间"
],
"เวลารวม": [
"Total time",
"总时间"
],
"เวลาแก้": [
"Edit time",
"修改时间"
],
"แก้แล้ว": [
"Edited",
"已修改"
],
"แจ้งโดย": [
"Reported by",
"报告人"
],
"แสงน้อย": [
"Low light",
"光线不足"
],
"โหลดรูป": [
"Load photos",
"加载照片"
],
"ใช้แล้ว": [
"Used",
"已使用"
],
"ใส่ช่อง": [
"Put in bin",
"放入库位"
],
"ไม่ระบุ": [
"Not specified",
"不指定"
],
"ไล่เช็ค": [
"Check run",
"巡检"
],
"≤ 7 วัน": [
"≤ 7 days",
"≤ 7 天"
],
"⏳ รอส่ง": [
"⏳ Pending",
"⏳ 待发送"
],
"⏸ รอส่ง": [
"⏸ Pending",
"⏸ 待发送"
],
"☀️ เช้า": [
"☀️ Day",
"☀️ 白班"
],
"❌ ไม่พบ": [
"❌ Not found",
"❌ 找不到"
],
"🌙 กะดึก": [
"🌙 Night shift",
"🌙 夜班"
],
"👤 ทุกคน": [
"👤 Everyone",
"👤 所有人"
],
"📍 กำหนด": [
"📍 Assign",
"📍 指定"
],
"🔄 ซิงค์": [
"🔄 Sync",
"🔄 同步"
],
"🔦 ไฟฉาย": [
"🔦 Flashlight",
"🔦 手电筒"
],
"🔵 สถานะ": [
"🔵 Status",
"🔵 状态"
],
"🖨 พิมพ์": [
"🖨 Print",
"🖨 打印"
],
"🗑 ลบรูป": [
"🗑 Delete photo",
"🗑 删除照片"
],
"0 (หมด": [
"0 (none left",
"0（已无"
],
"30 วัน": [
"30 days",
"30 天"
],
"kg รวม": [
"kg total",
"kg 合计"
],
"กะเช้า": [
"Day shift",
"白班"
],
"กู้ QR": [
"Recover QR",
"恢复 QR"
],
"ขายโดย": [
"Sold by",
"销售人"
],
"คนละคน": [
"Different person",
"不同的人"
],
"คัดลอก": [
"Copy",
"复制"
],
"คืนค่า": [
"Restore",
"恢复"
],
"จากเลข": [
"From no.",
"起始编号"
],
"ชั้น L": [
"Shelf L",
"货架 L"
],
"ซูมออก": [
"Zoom out",
"缩小"
],
"ซ้ำกับ": [
"Duplicate of",
"重复于"
],
"ตอนนี้": [
"Now",
"现在"
],
"ถึงเลข": [
"To no.",
"截止编号"
],
"ทองแดง": [
"Copper",
"铜"
],
"ทำแล้ว": [
"Done",
"已完成"
],
"ทุกวัน": [
"Every day",
"每天"
],
"ทุกโซน": [
"All zones",
"全部区域"
],
"นับรูป": [
"Photo count",
"照片计数"
],
"นับได้": [
"Counted",
"盘点到"
],
"นี่คือ": [
"This is",
"这是"
],
"บันทึก": [
"Save",
"保存"
],
"ประเภท": [
"Type",
"类型"
],
"ปิดรอบ": [
"Close round",
"关闭轮次"
],
"ปิดโดย": [
"Closed by",
"结束人"
],
"ผลต่าง": [
"Difference",
"差异"
],
"ผลสรุป": [
"Summary",
"汇总"
],
"พอดีจอ": [
"Fit screen",
"适合屏幕"
],
"ยกเลิก": [
"Cancel",
"取消"
],
"ยอดนับ": [
"Counted qty",
"盘点数量"
],
"ยอดรวม": [
"Total qty",
"合计数量"
],
"รอบที่": [
"Round",
"第几轮"
],
"รอบนับ": [
"Count round",
"盘点轮次"
],
"รอบแรก": [
"First round",
"第一轮"
],
"รายการ": [
"items",
"项"
],
"ลงช่อง": [
"into bin",
"放入库位"
],
"ลบแล้ว": [
"Deleted",
"已删除"
],
"ล่าสุด": [
"Latest",
"最新"
],
"วันที่": [
"Date",
"日期"
],
"วันนี้": [
"Today",
"今天"
],
"สีช่อง": [
"Bin colour",
"库位颜色"
],
"หัวข้อ": [
"Topic",
"标题"
],
"ออกจาก": [
"out of",
"移出自"
],
"อัปเดต": [
"Update",
"更新"
],
"เจอที่": [
"found at",
"发现于"
],
"เฉลี่ย": [
"Average",
"平均"
],
"เที่ยว": [
"Trips",
"趟次"
],
"เลขกอง": [
"Stack no.",
"堆编号"
],
"เลขงาน": [
"Job no.",
"工单号"
],
"เหตุผล": [
"Reason",
"原因"
],
"เอาออก": [
"Remove",
"移出"
],
"แก้ยอด": [
"Edit qty",
"修改数量"
],
"แก้โดย": [
"Edited by",
"修改人"
],
"แทนที่": [
"Replace",
"替换"
],
"แนบรูป": [
"Attach photo",
"附加照片"
],
"แอดมิน": [
"Admin",
"管理员"
],
"ใช้งาน": [
"Use",
"使用"
],
"ในคลัง": [
"in warehouse",
"在仓库"
],
"ในช่อง": [
"in bin",
"在库位"
],
"ใส่ยอด": [
"Enter qty",
"输入数量"
],
"ไปช่อง": [
"Go to bin",
"前往库位"
],
"ไปแล้ว": [
"already",
"已经"
],
"ไม่ตรง": [
"Mismatch",
"不一致"
],
"ไม่เจอ": [
"Not found",
"未找到"
],
"ไม่ใช่": [
"No",
"不是"
],
"← กลับ": [
"← Back",
"← 返回"
],
"↶ ย้อน": [
"↶ Undo",
"↶ 撤销"
],
"☰ เมนู": [
"☰ Menu",
"☰ 菜单"
],
"✅ สแกน": [
"✅ Scan",
"✅ 扫描"
],
"✔ ย้าย": [
"✔ Move",
"✔ 移动"
],
"✕ ล้าง": [
"✕ Clear",
"✕ 清除"
],
"⬜ ช่อง": [
"⬜ Bin",
"⬜ 库位"
],
"⬜ ว่าง": [
"⬜ Empty",
"⬜ 空"
],
"🆕 รหัส": [
"🆕 Code",
"🆕 编码"
],
"📤 แชร์": [
"📤 Share",
"📤 分享"
],
"📦 ล็อก": [
"📦 Lock",
"📦 锁位"
],
"📷 สแกน": [
"📷 Scan",
"📷 扫描"
],
"📸 ถ่าย": [
"📸 Shoot",
"📸 拍摄"
],
"📸 สแกน": [
"📸 Scan",
"📸 扫描"
],
"🔓 เปิด": [
"🔓 Open",
"🔓 打开"
],
"🟠 ย้าย": [
"🟠 Move",
"🟠 移动"
],
"🟢 เข้า": [
"🟢 In",
"🟢 入"
],
"🟣 เกิน": [
"🟣 Extra",
"🟣 多出"
],
"1 ชม.": [
"1 hr",
"1 小时"
],
"7 วัน": [
"7 days",
"7 天"
],
"กติกา": [
"Rules",
"规则"
],
"กลับ?": [
"Back?",
"返回？"
],
"กลุ่ม": [
"Group",
"分组"
],
"กล่อง": [
"Box",
"箱"
],
"กะดึก": [
"Night shift",
"夜班"
],
"คนจัด": [
"Picker",
"备料人"
],
"คนนับ": [
"Counter",
"盘点人"
],
"ครั้ง": [
"times",
"次"
],
"ควรมี": [
"Should have",
"应有"
],
"คำนวณ": [
"Calculate",
"计算"
],
"ค้นหา": [
"Search",
"搜索"
],
"จำนวน": [
"Quantity",
"数量"
],
"ซิงค์": [
"Sync",
"同步"
],
"ดูรูป": [
"View photo",
"查看照片"
],
"ถัดไป": [
"Next",
"下一个"
],
"ถ้ามี": [
"If any",
"如有"
],
"ที่มา": [
"Source",
"来源"
],
"ทุกกะ": [
"All shifts",
"全部班次"
],
"นับ 1": [
"Count 1",
"第 1 次"
],
"นับ 2": [
"Count 2",
"第 2 次"
],
"นับ 3": [
"Count 3",
"第 3 次"
],
"ผลรวม": [
"Sum",
"合计"
],
"พบที่": [
"Found at",
"发现于"
],
"พาเลท": [
"Pallet",
"托盘"
],
"พิมพ์": [
"Print",
"打印"
],
"มิ.ย.": [
"Jun",
"6月"
],
"มี.ค.": [
"Mar",
"3月"
],
"มีของ": [
"Has stock",
"有库存"
],
"มีรูป": [
"Has photo",
"有照片"
],
"ยอด ณ": [
"Qty as of",
"数量截至"
],
"รอจัด": [
"Awaiting",
"等待安排"
],
"รอนับ": [
"Awaiting count",
"等待盘点"
],
"รอส่ง": [
"Pending",
"待发送"
],
"ระดับ": [
"Level",
"层级"
],
"รายกะ": [
"By shift",
"按班次"
],
"รายคน": [
"By person",
"按人员"
],
"ลบรอบ": [
"Delete round",
"删除轮次"
],
"ลบรูป": [
"Delete photo",
"删除照片"
],
"ลบออก": [
"Remove",
"删除"
],
"ลบโดย": [
"Deleted by",
"删除人"
],
"ลำดับ": [
"Order",
"顺序"
],
"ลูกศร": [
"Arrows",
"箭头"
],
"สถานะ": [
"Status",
"状态"
],
"สร้าง": [
"Create",
"创建"
],
"หน่วย": [
"Unit",
"单位"
],
"อีกคน": [
"another person",
"另一人"
],
"อื่นๆ": [
"Others",
"其他"
],
"เกณฑ์": [
"Criteria",
"标准"
],
"เม.ย.": [
"Apr",
"4月"
],
"เริ่ม": [
"Start",
"开始"
],
"เลือก": [
"Choose",
"选择"
],
"เสร็จ": [
"Done",
"完成"
],
"เหลือ": [
"Remaining",
"剩余"
],
"เหล็ก": [
"Steel",
"钢"
],
"ในแอป": [
"in app",
"在应用中"
],
"ไม่พบ": [
"Not found",
"找不到"
],
"ไม่มี": [
"None",
"无"
],
"… อีก": [
"… more",
"… 还有"
],
"▶ นับ": [
"▶ Count",
"▶ 计数"
],
"⛔ คุณ": [
"⛔ You",
"⛔ 你"
],
"✅ ครบ": [
"✅ Complete",
"✅ 完成"
],
"✅ ตรง": [
"✅ Match",
"✅ 一致"
],
"✔ ปิด": [
"✔ Close",
"✔ 结束"
],
"✔ รอบ": [
"✔ Round",
"✔ 轮次"
],
"✕ ปิด": [
"✕ Close",
"✕ 关闭"
],
"✕ ออก": [
"✕ Exit",
"✕ 退出"
],
"🌙 ดึก": [
"🌙 Night",
"🌙 夜班"
],
"📷 รูป": [
"📷 Photo",
"📷 照片"
],
"🔒 ออก": [
"🔒 Exit",
"🔒 退出"
],
"🔴 ออก": [
"🔴 Out",
"🔴 出"
],
"🖼 รูป": [
"🖼 Photo",
"🖼 照片"
],
"🟢 ตรง": [
"🟢 Match",
"🟢 一致"
],
"ก.ค.": [
"Jul",
"7月"
],
"ก.พ.": [
"Feb",
"2月"
],
"ก.ย.": [
"Sep",
"9月"
],
"กรัม": [
"g",
"克"
],
"กลับ": [
"Back",
"返回"
],
"ก่อน": [
"before",
"之前"
],
"ขยาย": [
"Expand",
"展开"
],
"คลัง": [
"Warehouse",
"仓库"
],
"ชั้น": [
"Shelf",
"货架"
],
"ชิ้น": [
"pcs",
"件"
],
"ชื่อ": [
"Name",
"名称"
],
"ช่อง": [
"bins",
"库位"
],
"ด้าน": [
"side",
"面"
],
"ต.ค.": [
"Oct",
"10月"
],
"ต่าง": [
"Diff",
"差异"
],
"ธ.ค.": [
"Dec",
"12月"
],
"นาที": [
"min",
"分钟"
],
"ป้าย": [
"Label",
"标签"
],
"พ.ค.": [
"May",
"5月"
],
"พ.ย.": [
"Nov",
"11月"
],
"ม.ค.": [
"Jan",
"1月"
],
"มีคน": [
"Someone",
"有人"
],
"มีใน": [
"In",
"在"
],
"ม้วน": [
"Roll",
"卷"
],
"ย้าย": [
"Move",
"移动"
],
"รหัส": [
"Code",
"编码"
],
"รุ่น": [
"Model",
"型号"
],
"ลิตร": [
"Litre",
"升"
],
"ล็อก": [
"Lock",
"锁位"
],
"ล็อต": [
"Lot",
"批次"
],
"ล้าง": [
"Clear",
"清除"
],
"ว่าง": [
"Empty",
"空"
],
"ส.ค.": [
"Aug",
"8月"
],
"สรุป": [
"Summary",
"汇总"
],
"สแกน": [
"Scan",
"扫描"
],
"หน้า": [
"Page",
"页"
],
"หรือ": [
"or",
"或"
],
"หลวม": [
"Loose",
"散装"
],
"เกิน": [
"Extra",
"多出"
],
"เข้ม": [
"Dark",
"深"
],
"เข้า": [
"In",
"入"
],
"เช้า": [
"Morning",
"早"
],
"เดิม": [
"Original",
"原"
],
"เบิก": [
"Issue",
"领料"
],
"เปิด": [
"Open",
"打开"
],
"เป็น": [
"as",
"为"
],
"เฟรม": [
"Frame",
"框"
],
"เมตร": [
"Metre",
"米"
],
"เมนู": [
"Menu",
"菜单"
],
"เวลา": [
"Time",
"时间"
],
"แผนก": [
"Department",
"部门"
],
"แผ่น": [
"Sheet",
"张"
],
"แล้ว": [
"done",
"已"
],
"แสดง": [
"Show",
"显示"
],
"โครง": [
"Frame",
"框架"
],
"ใหม่": [
"New",
"新"
],
"→ พบ": [
"→ found",
"→ 发现"
],
"⚠ มี": [
"⚠ Has",
"⚠ 有"
],
"🔴 ลบ": [
"🔴 Delete",
"🔴 删除"
],
"🗑 ลบ": [
"🗑 Delete",
"🗑 删除"
],
"_กะ": [
"_shift",
"_班次"
],
"กก.": [
"kg",
"公斤"
],
"กอง": [
"Stack",
"堆"
],
"ของ": [
"Item",
"物品"
],
"ขาด": [
"Short",
"短缺"
],
"ขาย": [
"Sell",
"出售"
],
"คุณ": [
"You",
"你"
],
"คู่": [
"Pair",
"对"
],
"ค่า": [
"Value",
"值"
],
"งาน": [
"Job",
"工单"
],
"จาก": [
"from",
"来自"
],
"ชม.": [
"hr",
"小时"
],
"ชุด": [
"Set",
"套"
],
"ซูม": [
"Zoom",
"缩放"
],
"ซ้ำ": [
"Duplicate",
"重复"
],
"ดึก": [
"Night",
"夜"
],
"ตรง": [
"Match",
"一致"
],
"ตัว": [
"pcs",
"个"
],
"ต่อ": [
"per",
"每"
],
"ถึง": [
"to",
"到"
],
"ทีม": [
"Team",
"团队"
],
"ที่": [
"at",
"在"
],
"นับ": [
"Count",
"盘点"
],
"ปิด": [
"Close",
"关闭"
],
"ผัง": [
"Map",
"布局图"
],
"มม.": [
"mm",
"毫米"
],
"ยอด": [
"Qty",
"数量"
],
"ย่อ": [
"Shrink",
"缩小"
],
"รวม": [
"Total",
"合计"
],
"รอบ": [
"Round",
"轮次"
],
"รูป": [
"Photo",
"照片"
],
"วัน": [
"days",
"天"
],
"ออก": [
"Out",
"出"
],
"เจอ": [
"Found",
"发现"
],
"เลข": [
"No.",
"编号"
],
"เศษ": [
"Remainder",
"零头"
],
"เอา": [
"Take",
"取"
],
"แถว": [
"Row",
"行"
],
"แทน": [
"Replace",
"替换"
],
"และ": [
"and",
"和"
],
"แอป": [
"App",
"应用"
],
"โซน": [
"Zone",
"区域"
],
"โดย": [
"by",
"由"
],
"ใช้": [
"Use",
"使用"
],
"ใส่": [
"Put",
"放入"
],
"กด": [
"Press",
"按"
],
"กะ": [
"Shift",
"班次"
],
"คน": [
"persons",
"人"
],
"จบ": [
"Done",
"完成"
],
"น.": [
"h",
"时"
],
"ผล": [
"Result",
"结果"
],
"พบ": [
"Found",
"发现"
],
"มี": [
"Has",
"有"
],
"ลบ": [
"Delete",
"删除"
],
"วิ": [
"sec",
"秒"
],
"ใบ": [
"pcs",
"张"
],
"ณ": [
"as of",
"截至"
],
"พาร์ททั้งหมด": ["All parts", "全部零件"],
"ความคืบหน้าแยกตามรอบ": ["Progress by round", "按轮次进度"],
"รอบ 2 ขึ้นไป = เฉพาะช่องที่รอบก่อนยังไม่ตรง": ["Round 2+ = only bins that did not match in the previous round", "第 2 轮起 = 仅上一轮未匹配的库位"],
"ตั้งค่าการนับ": ["Count settings", "盘点设置"],
"ช่องในผัง": ["Bins on map", "地图库位"],
"รอบเริ่ม": ["round started", "轮次开始"],
"ไม่นับ": ["Not counted", "不盘点"],
"กอง/พาเลท Active": ["Active stacks/pallets", "活动堆/托盘"],
"ตรง(จบ)": ["Match (done)", "一致(完成)"],
"ยังไม่ได้เปิดรอบนับ": ["No count round open", "尚未开启盘点轮次"],
"ความคืบหน้าต่อช่อง": ["Progress by bin", "按库位进度"],
"ยอดรวมต่อพาร์ท": ["Totals by part", "按零件汇总"],
"ออก TV": ["Exit TV", "退出 TV"],
"แยกตามแผนก": ["By department", "按部门"],
"จบแล้ว": ["Done", "已完成"],
"ยังไม่ได้กำหนดแผนก — กำหนดได้ที่ผังกอง/พาเลท (🏢 เลือกกอง → กำหนดแผนก)": ["No departments assigned yet — assign them on the stack/pallet map (🏢 Select stacks → Assign department)", "尚未指定部门 — 可在堆/托盘图中指定（🏢 选择堆 → 指定部门）"],
"ใช้รหัสที่พิมพ์เอง": ["Use typed code", "使用手动输入的编码"],
"ตามที่พิมพ์": ["as typed", "（按输入）"],
"ไม่ใช่รายการด้านบน": ["Not in the list above", "不是上面的项目"],
"ไม่มี QR code → พิมพ์รหัส + ใส่จำนวนเอง": ["No QR code → type code + enter qty", "无二维码 → 手动输入编码和数量"],
"ใช้รหัสนี้": ["Use this code", "使用此编码"],
"แก้รหัส": ["Edit code", "修改编码"],
"รหัสพิมพ์เอง": ["Typed code", "手动编码"],
"ตรวจตัวสะกดให้ถูกต้องก่อน — กดยืนยันแล้วใส่จำนวนที่นับได้ ระบบจะใส่หมายเหตุ \"ไม่มี QR code\" ให้อัตโนมัติ (แก้ได้)": ["Check the spelling first — confirm, then enter the counted qty. The note \"No QR code\" is added automatically (editable)", "请先检查拼写 — 确认后输入盘点数量，系统会自动添加备注“无二维码”（可修改）"],
"ไม่พบรหัสนี้ในระบบ (BOM / Kingdee)": ["Code not found in system (BOM / Kingdee)", "系统中未找到此编码（BOM / Kingdee）"],
"นับนอกผัง": ["Counted outside plan", "计划外盘点"],
"ช่องที่ตั้งว่า \"ไม่ต้องนับ\" แต่มีคนนับ — เทียบยอดตามปกติ (ไม่รวมในความคืบหน้าด้านบน)": ["Bins set as \"not counted\" but someone counted them — compared as usual (not included in progress above)", "设为“不盘点”但有人盘点的库位 — 照常对比（不计入上方进度）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"นับลาเบล": ["Label count","标签计数"],
"QR เปล่า / งานเศษ": ["Blank QR / Remnants","空白 QR / 余料"],
"Report ผลผลิต": ["Production report","产量报表"],
"ตั้งค่าพาร์ท": ["Part settings","零件设置"],
"อยู่ในโหมดแอดมิน — แตะเพื่อออก": ["In admin mode — tap to exit","管理员模式中 — 点击退出"],
"เข้าโหมดแอดมิน": ["Enter admin mode","进入管理员模式"],
"จัดการผู้ใช้ (แอดมิน)": ["Manage users (admin)","用户管理（管理员）"],
"📥 เก็บเข้า": ["📥 Put away","📥 入库"],
"🔁 โหมดย้าย Location": ["🔁 Move Location mode","🔁 库位移动模式"],
"① สแกน QR กล่อง → ระบบหา": ["① Scan box QR → system finds","① 扫描箱 QR → 系统查找"],
"ต้นทาง": ["source","来源"],
"ให้ ② สแกน/เลือกช่อง": ["② Scan/select bin","② 扫描/选择库位"],
"ปลายทาง": ["destination","目的地"],
"③ กด": ["③ Press","③ 按"],
"📍 ไม่มี QR? เลือกช่องต้นทาง แล้วเลือกพาร์ทในช่อง": ["📍 No QR? Select the source bin, then pick the part in it","📍 没有 QR？先选来源库位，再选库位中的零件"],
"กดปุ่มสแกน หรือกด ⌨ พิมพ์ รหัส / ชื่อ / Spec": ["Press Scan, or press ⌨ to type code / name / Spec","按扫描，或按 ⌨ 输入编码 / 名称 / Spec"],
"🔁 โหมดย้าย — สแกน QR กล่องที่จะย้าย ระบบจะบอกว่าอยู่ช่องไหน (ต้นทาง) แล้วเลือกช่องปลายทาง": ["🔁 Move mode — scan the QR of the box to move; the system shows its bin (source), then choose the destination bin","🔁 移动模式 — 扫描要移动箱子的 QR，系统显示所在库位（来源），然后选择目的库位"],
"ไม่พบในระบบ": ["Not found in system","系统中未找到"],
"(รหัสพิมพ์เอง · ไม่พบในระบบ)": ["(typed code · not found in system)","（手动输入编码 · 系统中未找到）"],
"— ใส่ยอดที่นับได้ แล้วกด": ["— enter the counted qty, then press","— 输入盘点数量，然后按"],
"แล้วกด": ["then press","然后按"],
"ใน Location ใดในแอป": ["in any Location in the app","在应用的任何库位中"],
"📤 เลือกกล่องที่จะเอาออก": ["📤 Select box to remove","📤 选择要移出的箱子"],
"🔁 เลือกกล่องที่จะย้าย": ["🔁 Select box to move","🔁 选择要移动的箱子"],
"ที่จะ": ["to","要"],
"📍 เลือกช่องต้นทาง (ของอยู่ที่ไหนตอนนี้)": ["📍 Select source bin (where the goods are now)","📍 选择来源库位（货物当前位置）"],
"แตะรายการที่จะย้าย · 📦 ในแอป": ["Tap the item to move · 📦 in app","点击要移动的项目 · 📦 应用中"],
"ไม่มีของในช่องนี้ทั้งในแอปและ Kingdee": ["Nothing in this bin in the app or Kingdee","此库位在应用和 Kingdee 中都没有货"],
"โหลดกล่องในแอปไม่ได้:": ["Could not load boxes in app:","无法加载应用中的箱子："],
"📊 ตาม Kingdee อยู่ที่": ["📊 Per Kingdee, located at","📊 按 Kingdee 位于"],
"📍 ปลายทาง (ย้ายไปที่)": ["📍 Destination (move to)","📍 目的地（移到）"],
"เปลี่ยนปลายทาง": ["Change destination","更改目的地"],
"ยังไม่ได้เลือกปลายทาง": ["No destination selected yet","尚未选择目的地"],
"ที่จะย้ายไป": ["to move to","要移到的"],
"หรือกดเลือก": ["or tap to select","或点击选择"],
"เลือกปลายทาง": ["Select destination","选择目的地"],
"ช่อง (เครื่องอื่นยังไม่เห็น)": ["bins (other devices can't see yet)","个库位（其他设备尚看不到）"],
"⚠ ข้อมูลการนับของคนอื่นไม่อัปเดตมา": ["⚠ Other people's count data hasn't updated for","⚠ 他人的盘点数据未更新已"],
"นาที (เน็ต/เซิร์ฟเวอร์ช้า)": ["min (slow network/server)","分钟（网络/服务器慢）"],
"✏️ แก้": ["✏️ Edit","✏️ 编辑"],
"⏳ กำลังดึงข้อมูลล่าสุดของ QR เปล่า...": ["⏳ Fetching latest blank QR data...","⏳ 正在获取空白 QR 最新数据..."],
"❌ QR เปล่านี้ยังไม่ได้ผูกข้อมูลงานเศษ (กรุณาไปที่เมนู \"QR เปล่า / งานเศษ\" เพื่อใส่ข้อมูลก่อน)": ["❌ This blank QR isn't linked to remnant data yet (go to the \"Blank QR / Remnants\" menu to enter data first)","❌ 此空白 QR 尚未绑定余料数据（请先到“空白 QR / 余料”菜单填写数据）"],
"❌ ดึงข้อมูล QR เปล่าไม่สำเร็จ:": ["❌ Failed to fetch blank QR data:","❌ 获取空白 QR 数据失败："],
"📍 ปลายทาง:": ["📍 Destination:","📍 目的地："],
"— สแกน QR กล่องที่จะย้าย": ["— scan the QR of the box to move","— 扫描要移动箱子的 QR"],
"ตรงกันแล้ว จบงาน — ไม่ต้องนับเพิ่ม": ["Matched — done, no more counting needed","已一致 — 完成，无需再盘"],
"ถ้าเป็นคนละกล่องที่ป้ายเหมือนกัน: ปิดกล้องแล้วสแกนแบบปกติ แล้วกด \"คนละกล่อง — บันทึกเพิ่ม\" (ยืนยัน 2 รอบ) จะบันทึกชุดที่ซ้ำเข้าไปได้": ["If it's a different box with the same label: close the camera, scan normally, then press \"Different box — save extra\" (confirm twice) to save the duplicate","如果是标签相同的另一箱：关闭相机正常扫描，然后按“不同箱 — 追加保存”（确认 2 次）即可保存重复数据"],
"บันทึกไว้ในช่อง": ["saved in bin","已保存在库位"],
"กด \"นับเสร็จ\" ก่อน แล้วค่อยนับครั้งที่": ["Press \"Count done\" first, then do count #","先按“盘点完成”，再进行第"],
"· หรือแจ้งแอดมิน": ["· or notify admin","· 或通知管理员"],
"➕ คนละกล่อง — บันทึกเพิ่ม (1/2)": ["➕ Different box — save extra (1/2)","➕ 不同箱 — 追加保存（1/2）"],
"⚠ ยืนยันอีกครั้ง (2/2)": ["⚠ Confirm again (2/2)","⚠ 再次确认（2/2）"],
"ยืนยันว่าเป็น": ["Confirm it is a","确认是"],
"คนละกล่อง": ["different box","不同的箱子"],
"ที่ป้ายเหมือนกัน และต้องการ": ["with the same label and you want to","标签相同，并且要"],
"บันทึกข้อมูลชุดที่ซ้ำเพิ่มเข้าไป": ["save the duplicate data as extra","追加保存重复的数据"],
"ถ้าเป็นกล่องเดิมที่สแกนซ้ำ ให้กดยกเลิก — ไม่อย่างนั้นยอดจะเกินจริง": ["If it's the same box scanned twice, press Cancel — otherwise the total will be too high","如果是同一箱重复扫描，请按取消 — 否则数量会偏多"],
"ใช่ คนละกล่อง — บันทึกเพิ่ม": ["Yes, different box — save extra","是，不同箱 — 追加保存"],
"คนละกล่อง ป้ายซ้ำ (ยืนยัน 2 รอบ)": ["Different box, duplicate label (confirmed twice)","不同箱，标签重复（已确认 2 次）"],
"➕ บันทึกเป็นอีกกล่อง (QR ซ้ำ) —": ["➕ Save as another box (duplicate QR) —","➕ 另存为一箱（QR 重复）—"],
"ตรวจยอดแล้ว": ["Qty checked","数量已核对"],
"(ช่องแนะนำ) — ตรวจแล้วกด": ["(suggested bin) — check, then press","（推荐库位）— 核对后按"],
"งานทดลอง / งานตัวอย่าง": ["Trial / sample job","试产 / 样品"],
"เช่น เหตุผลที่ย้าย / ต้นทางจริง": ["e.g. reason for moving / actual source","例如 移动原因 / 实际来源"],
"⭐ แนะนำวางที่": ["⭐ Suggested: place at","⭐ 建议放在"],
"ช่องสูง": ["Bin height","库位高度"],
"ซม. · พาเลทสูง": ["cm · pallet height","厘米 · 托盘高度"],
"ซม. · เหลือ": ["cm · remaining","厘米 · 剩余"],
"📏 พาร์ทนี้สูง": ["📏 This part is","📏 此零件高"],
"ไม่มีช่องว่างที่บันทึกความสูงไว้และสูงพอ": ["No empty bin with recorded height that is tall enough","没有已记录高度且足够高的空库位"],
"ไม่พบช่องว่างที่สูงพอ": ["No empty bin tall enough","找不到足够高的空库位"],
"ซม. — วางได้": ["cm — fits","厘米 — 可放"],
"ต่ำกว่าพาเลท (": ["lower than pallet (","低于托盘（"],
"ซม.)": ["cm)","厘米）"],
"ยังไม่ได้บันทึกความสูง": ["Height not recorded yet","尚未记录高度"],
"📍 ช่องแนะนำ": ["📍 Suggested bins","📍 推荐库位"],
"(แตะเพื่อเลือก)": ["(tap to select)","（点击选择）"],
"มีพาร์ทนี้อยู่แล้ว (": ["already has this part (","已有此零件（"],
"ในคลังนี้": ["in this warehouse","在此仓库"],
"ในโซนเดียวกัน": ["in the same zone","在同一区域"],
"(ไม่มีช่องที่สูงพอ — ไม่ดูความสูง)": ["(no bin tall enough — ignoring height)","（没有足够高的库位 — 不考虑高度）"],
"ไม่มีช่องว่างในคลังนี้": ["No empty bin in this warehouse","此仓库没有空库位"],
"Pilot run (งานทดลอง)": ["Pilot run (trial)","Pilot run（试产）"],
"(เลือกได้หลายข้อ)": ["(multiple choice)","（可多选）"],
"📝 เลือกหมายเหตุ \"อื่นๆ\" แล้ว — กรุณาพิมพ์หมายเหตุก่อนบันทึก": ["📝 \"Other\" note selected — please type a note before saving","📝 已选“其他”备注 — 保存前请输入备注"],
"เลือกเอง": ["Choose manually","手动选择"],
"ตาม Kingdee": ["Per Kingdee","按 Kingdee"],
"ℹ ครั้งก่อนของช่องนี้ปิดไปแล้ว — บันทึกเป็นครั้งถัดไปให้อัตโนมัติ (": ["ℹ The previous count of this bin is closed — saved as the next count automatically (","ℹ 此库位上一次盘点已关闭 — 自动保存为下一次（"],
"กล้องนับลาเบล": ["Label-count camera","标签计数相机"],
"🎞 นับลาเบลด้วยกล้อง": ["🎞 Count labels with camera","🎞 用相机数标签"],
"— รอการเคลื่อนที่": ["— waiting for motion","— 等待移动"],
"รีเซ็ต": ["Reset","重置"],
"แยกคอลัมน์อัตโนมัติ (ดวงที่หลุดไม่ถูกนับ)": ["Auto column split (stray labels not counted)","自动分列（偏离的标签不计）"],
"ตรวจรูปร่าง (ตัดตัวหนังสือ/บาร์โค้ดที่ทำให้นับเกิน — ถ้านับขาดให้ปิด)": ["Shape check (ignores text/barcodes that cause over-counting — turn off if under-counting)","形状检查（排除导致多数的文字/条码 — 若少数请关闭）"],
"ดวงต่อแถว (เรียงขวางหน้ากว้าง · ใช้เมื่อปิดอัตโนมัติ)": ["labels per row (across the width · used when auto is off)","每行标签数（横向排列 · 关闭自动时使用）"],
"ความไว": ["Sensitivity","灵敏度"],
"↔ ลาเบลวิ่งแนวนอน": ["↔ Labels move horizontally","↔ 标签横向移动"],
"↕ ลาเบลวิ่งแนวตั้ง": ["↕ Labels move vertically","↕ 标签纵向移动"],
"↺ สลับทิศหมุน": ["↺ Reverse direction","↺ 反转方向"],
"จ่อกล้องให้": ["Aim the camera so the","将相机对准，使"],
"เส้นแถบสีเหลือง": ["yellow line","黄色线"],
"พาดขวางลาเบลที่วิ่งผ่าน · ยึดมือถือให้นิ่ง (ใช้ขาตั้ง) · เปิดไฟให้สว่าง · หมุนม้วนช้าๆ สม่ำเสมอ · ม้วนที่เรียงหลายดวงต่อแถว (เช่น 4 ดวง): กล้องนับ": ["crosses the passing labels · hold the phone steady (use a stand) · use bright light · rotate the roll slowly and evenly · rolls with several labels per row (e.g. 4): the camera counts","横跨经过的标签 · 手机保持稳定（使用支架）· 光线充足 · 匀速缓慢转动卷料 · 每行多个标签的卷料（如 4 个）：相机计数"],
"ที่ผ่านเส้นเหลือง แล้วคูณด้วย": ["crossing the yellow line, then multiplies by","穿过黄线的，再乘以"],
"ดวงต่อแถว": ["labels per row","每行标签数"],
"— แถวท้ายที่ขาดดวงให้กด −1 ชดเชย · เส้นประส้มบนกราฟ = เกณฑ์ที่สัญญาณต้องข้าม (ลงต่ำกว่าเส้นล่างแล้วขึ้นข้ามเส้นบน = 1 แผ่น) · ถ้านับขาด เพิ่มความไว / นับเกินให้ลดความไว · ทิศแรกที่หมุน = ไปข้างหน้า (นับเพิ่ม) · ถ้าหมุนกลับ ตัวเลขจะนับถอยหลังเอง (ถ้าทิศผิดกด ↺ สลับทิศหมุน)": ["— for a last row missing labels press −1 to compensate · orange dashed lines on the graph = thresholds the signal must cross (below the lower line then above the upper line = 1 label) · under-counting: raise sensitivity / over-counting: lower it · first rotation direction = forward (counts up) · rotating back counts down automatically (wrong direction? press ↺ Reverse direction)","— 最后一行缺标签时按 −1 补偿 · 图上橙色虚线 = 信号需越过的阈值（低于下线再高于上线 = 1 张）· 少数则提高灵敏度 / 多数则降低 · 首次转动方向 = 向前（加数）· 反向转动会自动倒数（方向错了请按 ↺ 反转方向）"],
"ยอดเดิมในรายการ:": ["Previous qty in list:","列表中原数量："],
"ใช้ยอดนี้": ["Use this qty","使用此数量"],
"เพิ่ม ▲": ["Up ▲","增加 ▲"],
"· ถอย ▼": ["· Back ▼","· 后退 ▼"],
"ดวง/แถว": ["labels/row","个/行"],
"· แก้มือ": ["· manual fix","· 手动修正"],
"· ตัดทิ้ง": ["· discarded","· 已剔除"],
"· ความต่างภาพ": ["· image difference","· 图像差异"],
"(ต่ำไป — เพิ่มความไว/ปรับแสง)": ["(too low — raise sensitivity/adjust lighting)","（过低 — 提高灵敏度/调整光线）"],
"✓ พบ": ["✓ Found","✓ 找到"],
"คอลัมน์ — นับแยกแต่ละคอลัมน์": ["columns — counting each column separately","列 — 每列分开计数"],
"✓ พบ 1 คอลัมน์": ["✓ Found 1 column","✓ 找到 1 列"],
"กำลังตรวจคอลัมน์… (หมุนม้วนต่อเนื่องสักครู่)": ["Detecting columns… (keep rotating the roll for a moment)","正在检测列…（持续转动卷料片刻）"],
"สว่าง": ["Brightness","亮度"],
"เขียว": ["green","绿"],
"น้ำเงิน": ["blue","蓝"],
"⏸ หยุดนิ่ง": ["⏸ Still","⏸ 静止"],
"▶ ไปข้างหน้า (นับเพิ่ม)": ["▶ Forward (counting up)","▶ 向前（加数）"],
"◀ หมุนกลับ (นับถอยหลัง)": ["◀ Reversed (counting down)","◀ 反转（倒数）"],
"⚠ กล้องนี้ได้เพียง": ["⚠ This camera only gets","⚠ 此相机仅有"],
"เฟรม/วินาที — หมุนม้วนให้ช้าลง": ["frames/sec — rotate the roll more slowly","帧/秒 — 请放慢转动卷料"],
"⏸ หยุดชั่วคราว": ["⏸ Paused","⏸ 暂停"],
"สลับทิศไปข้างหน้าแล้ว": ["Forward direction reversed","已反转向前方向"],
"ยังไม่รู้ทิศ — หมุนม้วนก่อน": ["Direction unknown — rotate the roll first","方向未知 — 请先转动卷料"],
"💾 เก็บผลนับ (เทียบกับของจริง)": ["💾 Save result (compare with actual)","💾 保存计数结果（与实际对比）"],
"เก็บผลนับ": ["Save result","保存计数结果"],
"เก็บในเครื่องนี้ไว้ดูความแม่นยำ (ยังไม่ส่งขึ้นเซิร์ฟเวอร์) · ใส่จำนวนจริงเพื่อดูว่าคลาดกี่ %": ["Stored on this device to check accuracy (not sent to server) · enter the actual qty to see the % error","保存在本机用于查看准确度（不上传服务器）· 输入实际数量查看误差 %"],
"ผลที่เก็บไว้ (": ["Saved results (","已保存结果（"],
"จริง": ["actual","实际"],
"คลาด": ["error","误差"],
"แก้ได้เฉพาะรายการที่ตัวเองนับ": ["You can only edit items you counted","只能编辑自己盘点的项目"],
"📝 แก้หมายเหตุ": ["📝 Edit note","📝 编辑备注"],
"· เลือกได้หลายข้อ": ["· multiple choice","· 可多选"],
"เลือก \"อื่นๆ\" แล้ว กรุณาพิมพ์หมายเหตุ": ["\"Other\" selected — please type a note","已选“其他”，请输入备注"],
"แก้หมายเหตุแล้ว": ["Note updated","备注已更新"],
"QR Code ซ้ำ — ถ้าเป็น": ["Duplicate QR Code — if it's a","QR 码重复 — 如果是"],
"คนละกล่องที่ป้ายเหมือนกัน": ["different box with the same label","标签相同的不同箱子"],
"กดเลือก": ["tap","点击选择"],
"➕ คนละกล่อง — บันทึกเพิ่ม\"": ["➕ Different box — save extra\"","➕ 不同箱 — 追加保存”"],
"แล้วยืนยันอีกครั้ง จะ": ["then confirm again to","再次确认后即可"],
"บันทึกข้อมูลชุดที่ซ้ำเข้าไปได้": ["save the duplicate data","保存重复的数据"],
"(รายการจะมีหมายเหตุ \"คนละกล่อง ป้ายซ้ำ\") · ถ้าเป็นกล่องเดิมที่สแกนซ้ำ ให้กด": ["(the item gets the note \"Different box, duplicate label\") · if it's the same box scanned twice, press","（该项目会带备注“不同箱，标签重复”）· 如果是同一箱重复扫描，请按"],
"ถ้าเป็นคนละกล่องที่ป้ายเหมือนกัน กด": ["If it's a different box with the same label, press","如果是标签相同的不同箱子，请按"],
"➕ คนละกล่อง — บันทึกเพิ่ม": ["➕ Different box — save extra","➕ 不同箱 — 追加保存"],
"(ยืนยัน 2 รอบ) เพื่อบันทึกชุดที่ซ้ำ": ["(confirm twice) to save the duplicate","（确认 2 次）以保存重复数据"],
"(ต้นทาง) —": ["(source) —","（来源）—"],
"อยู่ที่ปลายทางนี้แล้ว เลือกช่องอื่น": ["is already at this destination — choose another bin","已在此目的地 — 请选其他库位"],
"🔎 กำลังหาต้นทางของ": ["🔎 Finding source of","🔎 正在查找来源："],
"✋ ต้นทาง (เลือกเอง):": ["✋ Source (chosen manually):","✋ 来源（手动选择）："],
"📊 ไม่พบในแอป — ตาม": ["📊 Not found in app — per","📊 应用中未找到 — 按"],
"เลือกช่องต้นทาง": ["Select source bin","选择来源库位"],
"ทั้งในแอปและ Kingdee — กด": ["in either the app or Kingdee — press","应用和 Kingdee 中均没有 — 按"],
"📍 เลือกต้นทางเอง": ["📍 Choose source manually","📍 手动选择来源"],
"ถ้ารู้ว่าอยู่ช่องไหน": ["if you know which bin it's in","如果知道在哪个库位"],
"✔ ตรงคลังพาร์ท": ["✔ Matches part's warehouse","✔ 与零件仓库一致"],
"⚠ ผิดคลังพาร์ท": ["⚠ Wrong warehouse for part","⚠ 零件仓库不符"],
"📊 ตาม Kingdee": ["📊 Per Kingdee","📊 按 Kingdee"],
"✋ เลือกเอง": ["✋ Manual","✋ 手动选择"],
"เปลี่ยนต้นทาง": ["Change source","更改来源"],
"เลือกต้นทางเอง": ["Choose source manually","手动选择来源"],
"📊 ไม่พบกล่องนี้ในแอป —": ["📊 This box isn't in the app —","📊 应用中没有此箱 —"],
"พาร์ทนี้": ["this part","此零件"],
"แตะเลือกช่องต้นทาง ·": ["Tap to select source bin ·","点击选择来源库位 ·"],
"กดย้ายแล้วจะบันทึกกล่องนี้เข้าช่องปลายทางในแอป (หมายเหตุ: ย้ายจากช่องต้นทาง) — ยอดใน Kingdee ต้องโอนในระบบ Kingdee เอง": ["Pressing Move saves this box into the destination bin in the app (note: moved from source bin) — Kingdee quantities must be transferred in Kingdee itself","按移动后会把此箱保存到应用中的目的库位（备注：从来源库位移入）— Kingdee 数量需在 Kingdee 系统中自行调拨"],
"คลังของพาร์ท:": ["Part warehouse:","零件仓库："],
"กำลังหา…": ["Searching…","正在查找…"],
"❓ ไม่พบกล่องนี้ทั้งในแอปและ Kingdee — กด": ["❓ This box isn't in the app or Kingdee — press","❓ 应用和 Kingdee 中都找不到此箱 — 按"],
"ถ้ารู้ว่าอยู่ช่องไหน หรือใช้ 📥 เก็บเข้า": ["if you know the bin, or use 📥 Put away","如果知道库位，或使用 📥 入库"],
"🔎 กำลังหาต้นทางจากระบบ…": ["🔎 Finding source from the system…","🔎 正在从系统查找来源…"],
"เลือกช่องต้นทางด้านบน หรือกด 📍 เลือกต้นทางเอง": ["Select the source bin above, or press 📍 Choose source manually","请在上方选择来源库位，或按 📍 手动选择来源"],
"📍 เลือกช่องปลายทาง": ["📍 Select destination bin","📍 选择目的库位"],
"ต้นทางกับปลายทางเป็นช่องเดียวกัน — เลือกปลายทางอื่น": ["Source and destination are the same bin — choose another destination","来源与目的地是同一库位 — 请选其他目的地"],
"📍 เปลี่ยนปลายทาง": ["📍 Change destination","📍 更改目的地"],
"📥 ไปโหมดเก็บเข้า": ["📥 Go to Put-away mode","📥 转到入库模式"],
"อยู่แล้ว — เลือกช่องปลายทางอื่น": ["already — choose another destination bin","已在 — 请选其他目的库位"],
"ยกเลิกแล้ว — สแกนกล่องที่จะย้ายได้เลย": ["Cancelled — scan the box to move","已取消 — 可扫描要移动的箱子"],
"(ต้นทางเลือกเอง)": ["(source chosen manually)","（手动选择的来源）"],
"(ต้นทางตาม Kingdee)": ["(source per Kingdee)","（按 Kingdee 的来源）"],
"📍 เลือกช่องต้นทาง (กล่องอยู่ที่ไหนตอนนี้)": ["📍 Select source bin (where the box is now)","📍 选择来源库位（箱子当前位置）"],
"⚠ อาจเป็นกล่องนับซ้ำ": ["⚠ Possibly a double-counted box","⚠ 可能是重复盘点的箱子"],
"ยังมีกล่อง": ["still has box","仍有箱子"],
") เหลืออยู่ —": [") remaining —","）剩余 —"],
"ถ้าเป็นกล่องเดียวกับที่เพิ่งเอาออก (เช่น นับ/สแกนซ้ำ คนหนึ่งมี Lot อีกคนไม่มี) ของจริงไม่มีแล้ว ให้กด": ["If it's the same box you just removed (e.g. counted/scanned twice, one with Lot and one without) and it's really gone, press","如果与刚移出的是同一箱（例如重复盘点/扫描，一个有 Lot 一个没有）且实物已不在，请按"],
"เอาออกด้วย": ["remove as well","一并移出"],
"เพิ่งเอาออก: Lot": ["Just removed: Lot","刚移出：Lot"],
"📤 เอาออกด้วย (กล่องนับซ้ำ)": ["📤 Remove as well (double-counted box)","📤 一并移出（重复盘点的箱子）"],
"ไม่ใช่ — ยังมีของจริง": ["No — the goods are still there","不是 — 实物还在"],
"กำลังล้าง…": ["Clearing…","正在清除…"],
"— ต้องใช้รหัสแอดมิน": ["— admin code required","— 需要管理员密码"],
"📅 เลือกช่วงเวลา": ["📅 Select time range","📅 选择时间段"],
"การย้าย": ["Move","移动"],
"คลังต้นทาง": ["Source warehouse","来源仓库"],
"คลังปลายทาง": ["Destination warehouse","目的仓库"],
"คลังของพาร์ท": ["Part warehouse","零件仓库"],
"ปลายทางตรงคลังพาร์ท": ["Destination matches part warehouse","目的地与零件仓库一致"],
"ที่มาของต้นทาง": ["Source origin","来源依据"],
"กำลังโหลดข้อมูล Report / คลัง Kingdee…": ["Loading Report / Kingdee warehouse data…","正在加载 Report / Kingdee 仓库数据…"],
"โหลดข้อมูล Report ไม่ได้ — Export ต่อโดยไม่มีสถานะ Report": ["Could not load Report data — exporting without Report status","无法加载 Report 数据 — 导出时不含 Report 状态"],
"🟢 มียอดใน Kingdee": ["🟢 Has qty in Kingdee","🟢 Kingdee 中有数量"],
"🟠 Report ยังเป็น Draft (ยังไม่อนุมัติ)": ["🟠 Report still Draft (not approved)","🟠 Report 仍为草稿（未审批）"],
"🟢 Report แล้ว · รับเข้าคลัง Kingdee แล้ว": ["🟢 Reported · received into Kingdee warehouse","🟢 已 Report · 已入 Kingdee 仓库"],
"🔵 Report แล้ว · QC ผ่าน · รอรับเข้าคลัง (ค้าง": ["🔵 Reported · QC passed · awaiting warehouse receipt (pending","🔵 已 Report · QC 通过 · 待入库（待处理"],
"🟣 Report แล้ว · รอ QC Confirm (ค้าง": ["🟣 Reported · awaiting QC Confirm (pending","🟣 已 Report · 待 QC 确认（待处理"],
"🟢 มียอดใน Kingdee (ไม่มีข้อมูล Report)": ["🟢 Has qty in Kingdee (no Report data)","🟢 Kingdee 中有数量（无 Report 数据）"],
"🟠 ยังไม่ Report ใน Kingdee": ["🟠 Not yet reported in Kingdee","🟠 Kingdee 中尚未 Report"],
"⚪ ไม่ใช่งานผลิต (ของซื้อ / วัตถุดิบ) หรือไม่มีข้อมูล Report": ["⚪ Not a production item (purchased / raw material) or no Report data","⚪ 非生产件（外购 / 原材料）或无 Report 数据"],
"เข้า Kingdee ครั้งแรก": ["First entered Kingdee","首次进入 Kingdee"],
"(ก่อนเริ่มเก็บประวัติ)": ["(before history tracking began)","（开始记录历史之前）"],
"— ไม่มียอดใน Kingdee": ["— no qty in Kingdee","— Kingdee 中无数量"],
"ต้นทางตาม Kingdee": ["Source per Kingdee","按 Kingdee 的来源"],
"ต้นทางจากหมายเหตุ": ["Source from note","来自备注的来源"],
"ต้นทางเลือกเอง": ["Source chosen manually","手动选择的来源"],
"ผิดคลัง": ["Wrong warehouse","仓库不符"],
"รายการ (กรองคอลัมน์ การย้าย)": ["items (filter the Move column)","项（筛选“移动”列）"],
"✅ ตรงกับ Kingdee แล้ว": ["✅ Matches Kingdee","✅ 已与 Kingdee 一致"],
"🟡 Kingdee มีที่": ["🟡 Kingdee has it at","🟡 Kingdee 中位于"],
"แต่ยอดไม่ตรง — Kingdee": ["but qty differs — Kingdee","但数量不符 — Kingdee"],
"📦 Kingdee ยังอยู่ช่องอื่น:": ["📦 Kingdee still shows another bin:","📦 Kingdee 仍在其他库位："],
"📥 Kingdee ยังอยู่ Public area": ["📥 Kingdee still in Public area","📥 Kingdee 仍在 Public area"],
"— ยังไม่ได้ย้ายเข้าช่องใน Kingdee": ["— not yet moved into a bin in Kingdee","— Kingdee 中尚未移入库位"],
"⚪ ยังไม่มีใน Kingdee": ["⚪ Not in Kingdee yet","⚪ Kingdee 中尚无"],
"(ต้นทางจากหมายเหตุ)": ["(source from note)","（来自备注的来源）"],
"⚠ ปลายทางผิดคลังพาร์ท": ["⚠ Destination is wrong warehouse for part","⚠ 目的地与零件仓库不符"],
"ดูเฉพาะที่ย้าย": ["Show moves only","只看移动"],
"· ข้ามคลัง": ["· cross-warehouse","· 跨仓库"],
"📥 Kingdee ยังอยู่ Public": ["📥 Kingdee still in Public","📥 Kingdee 仍在 Public"],
"⏳ กำลังดึงยอด Kingdee เพื่อเทียบ…": ["⏳ Fetching Kingdee qty to compare…","⏳ 正在获取 Kingdee 数量以对比…"],
"ยังไม่มียอด Kingdee สำหรับเทียบ": ["No Kingdee qty to compare yet","尚无 Kingdee 数量可对比"],
"ไม่มีรายการที่ย้ายในช่วงนี้": ["No moves in this period","此时间段内无移动记录"],
"🔓 ออกจากโหมดแอดมิน?": ["🔓 Exit admin mode?","🔓 退出管理员模式？"],
"เครื่องมือแอดมินจะกลับมาถามรหัสทุกครั้ง": ["Admin tools will ask for the code every time again","管理员工具将再次每次询问密码"],
"ออกจากโหมดแอดมิน": ["Exit admin mode","退出管理员模式"],
"ออกจากโหมดแอดมินแล้ว": ["Exited admin mode","已退出管理员模式"],
"🔓 เข้าโหมดแอดมินแล้ว": ["🔓 Admin mode on","🔓 已进入管理员模式"],
"🔒 เข้าโหมดแอดมิน": ["🔒 Enter admin mode","🔒 进入管理员模式"],
"ใส่รหัสครั้งเดียว ใช้เครื่องมือแอดมินได้ทุกอย่างโดยไม่ต้องใส่รหัสซ้ำ (ความสูงช่อง · รอบนับ · ย้าย/แก้รายการนับ ฯลฯ) · ออกเองเมื่อไม่ได้ใช้ 2 ชั่วโมง": ["Enter the code once to use all admin tools without re-entering it (bin height · count rounds · move/edit count items, etc.) · exits automatically after 2 hours idle","输入一次密码即可使用所有管理员工具，无需重复输入（库位高度 · 盘点轮次 · 移动/编辑盘点项目等）· 闲置 2 小时自动退出"],
"🔓 โหมดแอดมิน — ใส่รหัสให้แล้ว": ["🔓 Admin mode — code filled in","🔓 管理员模式 — 已自动填入密码"],
"👥 จัดการผู้ใช้": ["👥 Manage users","👥 用户管理"],
"📍 พื้นที่ใช้งาน (GPS) · 👥 จัดการผู้ใช้ — เฉพาะแอดมิน (เข้าโหมดแอดมิน 🔒 ที่หัวแอปก่อน)": ["📍 Work area (GPS) · 👥 Manage users — admin only (enter admin mode 🔒 at the top first)","📍 使用区域（GPS）· 👥 用户管理 — 仅管理员（请先点顶部 🔒 进入管理员模式）"],
"ป้ายงอ": ["Bent label","标签弯曲"],
"⌨ พิมพ์ข้อความใต้ QR": ["⌨ Type the text under the QR","⌨ 输入 QR 下方文字"],
"พิมพ์ตามตัวหนังสือที่อยู่ข้าง QR บนป้าย ให้ครบทุกตัว รวมเครื่องหมาย": ["Type all the characters next to the QR on the label, including symbols","请完整输入标签上 QR 旁的所有字符，包括符号"],
"เช่น": ["e.g.","例如"],
"ใช้ข้อความนี้": ["Use this text","使用此文字"],
"ป้ายงอตรงมุมกล่อง:": ["Label bent over a box corner:","标签在箱角弯曲："],
"เอียงกล้องไปทางสันมุม ให้เห็นป้ายสองด้านเท่า ๆ กัน หรือใช้นิ้วรีดป้ายให้เรียบ · ยังไม่ได้ กด": ["Tilt the camera toward the corner edge so both sides of the label are equally visible, or flatten the label with a finger · still failing? press","将相机朝棱角倾斜，使标签两面同样可见，或用手指抚平标签 · 仍不行请按"],
"แตะรูปเพื่อเปิดขนาดเต็ม (Google Drive)": ["Tap the photo to open full size (Google Drive)","点击图片查看原图（Google Drive）"],
"🔑 คีเวิร์ด ·": ["🔑 Keywords ·","🔑 关键词 ·"],
"คำที่ใช้ค้นหาพาร์ทนี้ (ชื่อเรียกในไลน์ รหัสเก่า คำไทย ฯลฯ) · เพิ่ม/ลบต้องใช้รหัสแอดมิน": ["Words used to search for this part (line nickname, old code, Thai words, etc.) · adding/removing needs the admin code","用于搜索此零件的词（产线叫法、旧编码、泰文等）· 添加/删除需管理员密码"],
"ยังไม่มีคีเวิร์ด": ["No keywords yet","尚无关键词"],
"➕ เพิ่มคีเวิร์ด (คั่นหลายคำด้วย , )": ["➕ Add keywords (separate with , )","➕ 添加关键词（多个用 , 分隔）"],
"เพิ่ม": ["Add","添加"],
"ยังไม่ได้ใส่คีเวิร์ด": ["No keyword entered","尚未输入关键词"],
"✔ เพิ่ม": ["✔ Add","✔ 添加"],
"· คำที่มีพาร์ทอื่นใช้ด้วย:": ["· words also used by other parts:","· 其他零件也在用的词："],
"📐 ตั้งค่าพาร์ท": ["📐 Part settings","📐 零件设置"],
"Packing std (ชิ้น/กล่อง) คำนวณจากป้าย QR ที่สแกนเข้าคลัง (ค่าที่พบบ่อยที่สุด) · ความสูงพาเลท = ความสูงเมื่อวางเต็ม 1 พาเลท ใช้เตือนตอนเก็บของสูงเกินช่อง และหาช่องว่างที่สูงพอ": ["Packing std (pcs/box) is calculated from QR labels scanned into stock (most common value) · Pallet height = height of 1 full pallet, used to warn when goods are taller than the bin and to find tall-enough empty bins","Packing std（件/箱）根据入库扫描的 QR 标签计算（最常见值）· 托盘高度 = 满 1 托盘的高度，用于提醒货物超过库位高度并查找足够高的空库位"],
"🔓 โหมดแอดมิน — แก้ค่าได้": ["🔓 Admin mode — editable","🔓 管理员模式 — 可编辑"],
"🔒 ดูได้อย่างเดียว — กด 🔒 ที่หัวแอปเพื่อเข้าโหมดแอดมินก่อนแก้ค่า": ["🔒 View only — press 🔒 at the top to enter admin mode before editing","🔒 仅查看 — 编辑前请点顶部 🔒 进入管理员模式"],
"📍 พาร์ทใน": ["📍 Parts in","📍 零件在"],
"มีป้ายที่สแกน": ["Has scanned labels","有已扫描标签"],
"ยังไม่มีความสูง": ["No height yet","尚无高度"],
"Packing ไม่เท่ากัน": ["Packing varies","Packing 不一致"],
"แสดงรายการไม่ได้:": ["Cannot show list:","无法显示列表："],
"ไม่มีพาร์ทในช่องนี้": ["No parts in this bin","此库位没有零件"],
"พาร์ท": ["parts","零件"],
"รหัส · ใส่ความสูงแล้ว": ["codes · height entered","个编码 · 已填高度"],
"ในของที่อยู่ในคลังตอนนี้ (แอป + Kingdee) — แสดงจาก BOM / รหัสที่พิมพ์ ตั้งค่าล่วงหน้าได้": ["among goods currently in stock (app + Kingdee) — shown from BOM / typed code, can be set in advance","在当前库存货物中（应用 + Kingdee）— 从 BOM / 输入的编码显示，可提前设置"],
"ในตัวกรองนี้ — ลองกด": ["in this filter — try","在此筛选中 — 试试"],
"พบหลายค่า:": ["Multiple values found:","发现多个值："],
"แก้ Packing std": ["Edit Packing std","编辑 Packing std"],
"ความสูงพาเลท (ซม.)": ["Pallet height (cm)","托盘高度（厘米）"],
"(แอดมินแก้)": ["(admin edited)","（管理员修改）"],
"ความสูงพาเลท:": ["Pallet height:","托盘高度："],
"ต้องเข้าโหมดแอดมินก่อน (🔒 ที่หัวแอป)": ["Enter admin mode first (🔒 at the top)","请先进入管理员模式（顶部 🔒）"],
"ไม่มีอะไรเปลี่ยน": ["Nothing changed","没有变更"],
"กู้คืน": ["Restore","恢复"],
"ทั้งแถว": ["whole row","整行"],
"🚫 ลบ Location": ["🚫 Delete Location","🚫 删除库位"],
"ช่องที่ลบจะหายจากผัง ตัวเลือกช่อง และตัวหารความคืบหน้า · สแกนป้ายช่องนี้จะแจ้งว่า \"ไม่มีจริงแล้ว\" · ข้อมูลเดิมไม่ถูกลบ กู้คืนได้ที่ 🗂 ที่ลบแล้ว": ["Deleted bins disappear from the map, bin picker and progress total · scanning this bin's label will say \"no longer exists\" · existing data isn't deleted, restore it in 🗂 Deleted","删除的库位会从布局图、库位选择和进度分母中消失 · 扫描此库位标签会提示“已不存在” · 原数据不删除，可在 🗂 已删除 中恢复"],
"⚠ มีของอยู่": ["⚠ Has goods","⚠ 有货"],
"— ควรย้ายของออกก่อน": ["— move the goods out first","— 应先移出货物"],
"🚫 ลบ": ["🚫 Delete","🚫 删除"],
"↩ กู้คืนแถวนี้": ["↩ Restore this row","↩ 恢复此行"],
"↩ กู้คืนทั้งหมด": ["↩ Restore all","↩ 全部恢复"],
"📏 ความสูง / 🏭 คลังช่อง": ["📏 Height / 🏭 Bin warehouse","📏 高度 / 🏭 库位仓库"],
"— แตะช่อง /": ["— tap a bin /","— 点击库位 /"],
"กดค้างแล้วลาก": ["long-press and drag","长按拖动"],
"= เลือกเป็นกรอบ / แตะเลขชั้น (A, B) = ทั้งแถว / แตะชื่อชั้นวาง = ทั้งชั้นวาง": ["= box select / tap level letter (A, B) = whole row / tap rack name = whole rack","= 框选 / 点击层号（A、B）= 整行 / 点击货架名 = 整个货架"],
"สูง (ซม.)": ["Height (cm)","高度（厘米）"],
"🔍 หาช่องว่างที่สูงพอ": ["🔍 Find tall-enough empty bins","🔍 查找足够高的空库位"],
"ลบ Location ที่เลือกออกจากผัง (แตะชื่อชั้นวาง = เลือกทั้งแถว)": ["Remove selected Locations from the map (tap rack name = select whole row)","从布局图删除所选库位（点击货架名 = 选整行）"],
"🏭 ตั้งคลังให้ช่องที่เลือก": ["🏭 Set warehouse for selected bins","🏭 为所选库位设置仓库"],
"ตั้งคลัง": ["Set warehouse","设置仓库"],
"ชื่อคลัง (เช่น ชื่อคลังใน Kingdee)": ["Warehouse name (e.g. Kingdee warehouse name)","仓库名称（如 Kingdee 中的仓库名）"],
"ใส่ความสูงเป็น ซม.": ["Enter height in cm","以厘米输入高度"],
"ลบความสูง": ["Clear height","清除高度"],
"ตั้งความสูง": ["Set height","设置高度"],
"ซม. ให้": ["cm for","厘米，用于"],
"ซม. เกินช่อง": ["cm, taller than bin","厘米，超过库位"],
"(สูง": ["(height","（高"],
"ทั้ง 2": ["both","两者"],
"อยู่คลัง": ["is in warehouse","位于仓库"],
"⚠ ของผิดคลัง (": ["⚠ Wrong-warehouse goods (","⚠ 仓库不符的货物（"],
"ช่องที่กำหนดเป็นคลังหนึ่ง แต่มีของของคลังอื่นอยู่": ["Bins assigned to one warehouse but holding another warehouse's goods","指定为某仓库但存放其他仓库货物的库位"],
"เช็คจาก:": ["Check by:","检查依据："],
"📦 Kingdee = คลังตามยอด Kingdee ของช่อง · 📱 แอปสแกน = ของที่สแกนเก็บในแอป (คลังของพาร์ท + Lot ตาม Kingdee)": ["📦 Kingdee = warehouse per the bin's Kingdee qty · 📱 App scan = goods scanned into the app (part warehouse + Lot per Kingdee)","📦 Kingdee = 按库位 Kingdee 数量的仓库 · 📱 应用扫描 = 应用中扫描入库的货物（零件仓库 + 按 Kingdee 的 Lot）"],
"กำหนดเป็น": ["assigned as","指定为"],
"เช่น 5001ZZ00291 หรือ 80": ["e.g. 5001ZZ00291 or 80","例如 5001ZZ00291 或 80"],
"รหัสพาร์ท หรือ ความสูง (ซม.)": ["Part code or height (cm)","零件编码或高度（厘米）"],
"📐 ตั้งความสูงพาร์ท (แอดมิน)": ["📐 Set part height (admin)","📐 设置零件高度（管理员）"],
"💾 บันทึกความสูงพาร์ท": ["💾 Save part height","💾 保存零件高度"],
"→ แสดงเฉพาะช่องของคลังนี้": ["→ showing only this warehouse's bins","→ 仅显示此仓库的库位"],
"ยังไม่มีความสูงของพาร์ทนี้ (ไม่ดูความสูง) · ช่องว่างในคลังนี้": ["No height for this part yet (ignoring height) · empty bins in this warehouse","此零件尚无高度（不考虑高度）· 此仓库的空库位"],
"ยังไม่มีความสูงของพาร์ท": ["No height for part","零件尚无高度"],
"— ใส่ด้านล่าง (แอดมิน) หรือพิมพ์ความสูงเป็น ซม.": ["— enter below (admin) or type a height in cm","— 在下方填写（管理员）或输入厘米高度"],
"ต้องการสูงอย่างน้อย": ["Needs at least","至少需要高"],
"· ช่องว่าง (ไม่มีของทั้งในแอปและ Kingdee) ที่สูงพอ": ["· empty bins (nothing in app or Kingdee) tall enough","· 足够高的空库位（应用和 Kingdee 中都没货）"],
"· ช่องว่างที่ยังไม่ใส่ความสูง": ["· empty bins without height","· 未填高度的空库位"],
"ไม่มีช่องว่างที่สูงพอ": ["No empty bin tall enough","没有足够高的空库位"],
"ต้องเข้าโหมดแอดมินก่อน": ["Enter admin mode first","请先进入管理员模式"],
"ของผิดคลัง": ["Wrong-warehouse goods","仓库不符的货物"],
"(เน็ต/เซิร์ฟเวอร์ช้า) — สีช่องอาจไม่ตรงกับเครื่องอื่น": ["(slow network/server) — bin colors may differ from other devices","（网络/服务器慢）— 库位颜色可能与其他设备不一致"],
"🔒 มี \"นับเสร็จ\" รอส่ง": ["🔒 \"Count done\" waiting to send","🔒 有“盘点完成”待发送"],
"— เครื่องอื่นจะเห็นหลังส่งสำเร็จ": ["— other devices will see it once sent","— 发送成功后其他设备才能看到"],
"(ดึงจาก Kingdee)": ["(from Kingdee)","（取自 Kingdee）"],
"Lot ดึงจาก Kingdee": ["Lot from Kingdee","Lot 取自 Kingdee"],
"⚠ ของในแอปอยู่ผิดคลัง": ["⚠ App goods in wrong warehouse","⚠ 应用中的货物仓库不符"],
"ช่องที่กำหนดเป็นคลังหนึ่ง แต่ของที่สแกนเก็บไว้เป็นพาร์ทของคลังอื่น": ["Bins assigned to one warehouse but the scanned goods belong to another warehouse","指定为某仓库但扫描入库的零件属于其他仓库的库位"],
"ช่องที่มีของในแอป แต่รหัส / Lot / จำนวน ไม่ตรงยอด Kingdee (ณ": ["Bins with goods in the app whose code / Lot / qty differ from Kingdee (as of","应用中有货但编码 / Lot / 数量与 Kingdee 不符的库位（截至"],
"⚠ ผิดคลัง": ["⚠ Wrong warehouse","⚠ 仓库不符"],
"· ⏳ กำลังดึงยอด Kingdee เพื่อเทียบ…": ["· ⏳ Fetching Kingdee qty to compare…","· ⏳ 正在获取 Kingdee 数量以对比…"],
"เลือกทั้งแถว": ["Select whole row","选择整行"],
"· ยังไม่ใส่ความสูง": ["· height not set","· 未填高度"],
"เลือกทั้งแถวชั้นวาง": ["Select whole rack row","选择整排货架"],
"3 รายการก่อนหน้า (เข้ม → จาง)": ["Previous 3 items (dark → light)","前 3 项（深 → 浅）"],
"📏 ความสูงช่อง": ["📏 Bin height","📏 库位高度"],
"📥📤 ประวัติรับเข้า / จ่ายออกของช่องนี้": ["📥📤 Receive / issue history of this bin","📥📤 此库位的入库 / 出库记录"],
"⚠ กล่องนี้ยังแสดงอยู่ในช่อง (อาจถูกยกเลิกการเอาออก / รอซิงก์)": ["⚠ This box still shows in the bin (removal may have been undone / waiting to sync)","⚠ 此箱仍显示在库位中（移出可能已撤销 / 等待同步）"],
"เป็นกล่องอื่น — ในช่องยังเหลือรหัสนี้": ["Another box — this code still remains in the bin","是另一箱 — 库位中仍有此编码"],
"เอาออกบางส่วน — กล่องนี้ยังเหลือ": ["Partly removed — this box still has","部分移出 — 此箱仍剩"],
"บันทึกรูปไม่สำเร็จ:": ["Failed to save photo:","保存照片失败："],
"ย่อรูปไม่ได้ (รูปว่าง)": ["Cannot resize photo (empty image)","无法压缩照片（空图像）"],
"รูปที่ค้างรอให้รายการสแกนของรูปนั้นส่งขึ้นระบบก่อน": ["Photos waiting for their scan item to be sent first","照片在等待对应的扫描项目先上传"],
"🖼 ส่งรูปไม่สำเร็จ:": ["🖼 Failed to send photo:","🖼 照片发送失败："],
"⚠️ ส่งรูปไม่สำเร็จ:": ["⚠️ Failed to send photo:","⚠️ 照片发送失败："],
"⏳ รูปรอส่งขึ้นเซิร์ฟเวอร์ (ส่งเองอัตโนมัติ)": ["⏳ Photo waiting to upload (sends automatically)","⏳ 照片等待上传（自动发送）"],
"กำลังส่ง…": ["Sending…","正在发送…"],
"· ปัดซ้าย/ขวา หรือกด ‹ › ดูรูปอื่น": ["· swipe left/right or press ‹ › for other photos","· 左右滑动或按 ‹ › 查看其他照片"],
"📌 แอดมินตัดสิน (ยึดครั้งที่": ["📌 Admin decision (using count #","📌 管理员裁定（采用第"],
"ส่ง \"นับเสร็จ\" ของ": ["Sending \"Count done\" for","发送“盘点完成”："],
"ไม่สำเร็จ:": ["failed:","失败："],
"⚠ ส่ง \"นับเสร็จ\" ของ": ["⚠ Sending \"Count done\" for","⚠ 发送“盘点完成”："],
"รอตรวจ": ["Pending check","待检查"],
"ผ่าน": ["Pass","通过"],
"ไม่ผ่าน": ["Fail","不通过"],
"แอดมินยึดยอด": ["Admin locked qty","管理员采用数量"],
"แอดมินยึดยอดครั้งที่": ["Admin used count #","管理员采用第"],
"ตรงกับครั้งที่": ["matches count #","与第"],
"นับซ้ำแล้วตรงกัน": ["Recount matched","复盘一致"],
"ตรงกับ Kingdee": ["Matches Kingdee","与 Kingdee 一致"],
"📷 ปิดการบังคับถ่ายรูป?": ["📷 Turn off mandatory photos?","📷 关闭强制拍照？"],
"📷 กลับมาบังคับถ่ายรูป?": ["📷 Turn mandatory photos back on?","📷 重新开启强制拍照？"],
"ทุกคนบันทึกยอดนับ / ปิดช่องว่างได้โดยไม่ต้องถ่ายรูป (ยังถ่ายแนบได้ตามปกติ) · มีผลกับทุกเครื่องภายในไม่กี่วินาที": ["Everyone can save counts / close empty bins without photos (attaching photos still works) · applies to all devices within seconds","所有人保存盘点 / 关闭空库位时无需拍照（仍可正常附加照片）· 几秒内对所有设备生效"],
"ทุกรายการนับและช่องว่างต้องถ่ายรูปแนบอย่างน้อย 1 รูปก่อนบันทึกอีกครั้ง": ["Every count item and empty bin must have at least 1 photo before saving again","每个盘点项目和空库位保存前须再次附至少 1 张照片"],
"ปิดการบังคับ": ["Turn off requirement","关闭强制"],
"บังคับถ่ายรูป": ["Require photos","强制拍照"],
"📷 ปิดการบังคับถ่ายรูปแล้ว": ["📷 Mandatory photos turned off","📷 已关闭强制拍照"],
"📷 กลับมาบังคับถ่ายรูปแล้ว": ["📷 Mandatory photos back on","📷 已重新开启强制拍照"],
"👁 ปลดโหมด Blind ให้ทุกคน?": ["👁 Turn off Blind mode for everyone?","👁 为所有人关闭 Blind 模式？"],
"🙈 กลับมาใช้โหมด Blind?": ["🙈 Turn Blind mode back on?","🙈 重新使用 Blind 模式？"],
"ทุกคนจะเห็นยอดที่คนอื่นนับ · Dashboard · รายงาน ของรอบนี้ (มีผลกับทุกเครื่องภายในไม่กี่วินาที)": ["Everyone will see others' counts · Dashboard · reports for this round (applies to all devices within seconds)","所有人将看到他人盘点数量 · Dashboard · 本轮报表（几秒内对所有设备生效）"],
"คนนับจะเห็นเฉพาะยอดที่ตัวเองนับอีกครั้ง · Dashboard / รายงาน / ยอดของคนอื่น เห็นได้เฉพาะแอดมิน": ["Counters will again see only their own counts · Dashboard / reports / others' counts visible to admins only","盘点人将再次只能看到自己的数量 · Dashboard / 报表 / 他人数量仅管理员可见"],
"ปลด Blind": ["Turn off Blind","关闭 Blind"],
"👁 ปลดโหมด Blind ให้ทุกคนแล้ว": ["👁 Blind mode turned off for everyone","👁 已为所有人关闭 Blind 模式"],
"🙈 กลับมาใช้โหมด Blind แล้ว": ["🙈 Blind mode back on","🙈 已重新使用 Blind 模式"],
"🔒 ซ่อนยอด": ["🔒 Qty hidden","🔒 数量隐藏"],
"— เห็นยอด": ["— can see qty","— 可看数量"],
"ได้ แต่": ["but","但"],
"ไม่เห็นยอดที่คนอื่นนับ": ["can't see others' counts","看不到他人盘点数量"],
"· คอลัมน์ \"นับได้\" = เฉพาะที่": ["· \"Counted\" column = only what","· “盘点到”列 = 仅"],
"นับ (ช่องที่จบงานแล้วจะเปิดยอดทั้งหมด · แอดมินเห็นทั้งหมด)": ["counted (finished bins show all qty · admins see everything)","盘点的（已完成的库位显示全部数量 · 管理员可见全部）"],
"ใช้ต่ออยู่": ["In use","继续使用"],
"ไม่ใช้": ["Not used","不使用"],
"🚫 ไม่ใช้ป้ายรอบก่อน": ["🚫 Don't use previous round's labels","🚫 不使用上一轮标签"],
"↩ กลับมาใช้ป้ายรอบก่อน": ["↩ Use previous round's labels again","↩ 重新使用上一轮标签"],
"↩ กลับมาใช้ป้ายกองรอบก่อน?": ["↩ Use previous round's pallet labels again?","↩ 重新使用上一轮托盘标签？"],
"🚫 ไม่ใช้ป้ายกองรอบก่อน?": ["🚫 Stop using previous round's pallet labels?","🚫 不使用上一轮托盘标签？"],
"ผังกองจะแสดงป้ายชุดรอบก่อน (สถานะ Active · แผนก) อีกครั้ง": ["The pallet map will show the previous round's labels (Active status · department) again","托盘布局将再次显示上一轮标签（Active 状态 · 部门）"],
"ผังกองของรอบนี้จะเริ่มว่าง (ป้าย สถานะ Active และแผนกของรอบก่อนไม่ติดมา) · ยอดที่นับกองของรอบนี้ไปแล้วไม่หาย": ["This round's pallet map starts empty (previous labels, Active status and departments are not carried over) · pallet counts already made this round are kept","本轮托盘布局从空开始（不沿用上一轮标签、Active 状态和部门）· 本轮已盘点的托盘数量不会丢失"],
"ไม่ใช้ป้ายกองรอบก่อนแล้ว": ["Stopped using previous round's pallet labels","已不使用上一轮托盘标签"],
"กำลังโหลดทะเบียนป้าย…": ["Loading label register…","正在加载标签登记…"],
"นับครั้งที่ 1 แล้ว — ต้องให้อีกคนนับซ้ำ": ["Count #1 done — another person must recount","第 1 次已盘 — 需由另一人复盘"],
"ยังไม่ตรง — ต้องนับซ้ำอีก (ครั้งที่": ["Not matched — recount needed (count #","仍不一致 — 需再复盘（第"],
"แปะป้ายแล้ว (Active โดย": ["Label attached (Active by","已贴标签（Active，由"],
"· ⚠ มีพาร์ทแล้วแต่ยังไม่ได้กำหนดแผนก": ["· ⚠ Has parts but no department assigned","· ⚠ 已有零件但尚未指定部门"],
"กอง/พาเลทที่บันทึกพาร์ทแล้วแต่": ["Pallets with parts recorded but","已记录零件但"],
"ยังไม่ได้กำหนดแผนก": ["no department assigned","尚未指定部门"],
"ดูเฉพาะกองเหล่านี้": ["Show only these pallets","只看这些托盘"],
"กด 🏢 เลือกกอง → กำหนดแผนก": ["Press 🏢 Select pallets → assign department","按 🏢 选择托盘 → 指定部门"],
"ผังกอง/พาเลท · 🟢 ตรง(จบ)": ["Pallet map · 🟢 Matched (done)","托盘布局 · 🟢 一致（完成）"],
"· 🏷 แปะแล้วยังไม่นับ": ["· 🏷 Labeled, not counted","· 🏷 已贴未盘"],
"· ⬜ ยังไม่แปะ": ["· ⬜ Not labeled","· ⬜ 未贴"],
"(สีเหมือนผังช่อง: เขียว = ตรงกัน · น้ำเงิน/ส้ม/แดง/ม่วง = นับครั้งที่ 1/2/3/4+ ยังไม่ตรง ต้องนับซ้ำ · ตัวเลข = ครั้งที่นับ · แตะเพื่อนับ/ดูต่อ · กด 🏢 เลือกกอง แล้วกดค้างลาก = เลือกหลายกองเพื่อกำหนดแผนก)": ["(same colors as the bin map: green = matched · blue/orange/red/purple = count #1/2/3/4+ not matched, recount needed · number = count # · tap to count/view · press 🏢 Select pallets then long-press and drag = select multiple pallets to assign a department)","（颜色同库位图：绿 = 一致 · 蓝/橙/红/紫 = 第 1/2/3/4+ 次未一致需复盘 · 数字 = 盘点次数 · 点击盘点/查看 · 按 🏢 选择托盘后长按拖动 = 多选托盘指定部门）"],
"↩ ย้อน": ["↩ Undo","↩ 撤销"],
"✔ ใช้รูปนี้": ["✔ Use this photo","✔ 使用此照片"],
"เคย Active แล้ว (โดย": ["Already Active (by","已 Active（由"],
"📷 เพิ่มรูปตำแหน่งป้าย": ["📷 Add label location photo","📷 添加标签位置照片"],
"แต่ยังไม่มีรูปตำแหน่ง — ถ่ายเพิ่มได้เลย": ["but no location photo yet — you can add one now","但尚无位置照片 — 可立即补拍"],
"ถ่ายรูปให้เห็นว่าป้ายนี้แปะไว้ที่": ["Take a photo showing where this label is attached","拍照显示此标签贴在"],
"ตำแหน่งไหน": ["which location","哪个位置"],
"(เห็นป้ายและของ/พื้นที่รอบ ๆ) เพื่อให้คนนับหาเจอ": ["(show the label and surrounding goods/area) so counters can find it","（拍到标签及周围货物/区域）方便盘点人找到"],
"— ไม่บังคับ กด Active ได้เลย": ["— optional, you can press Active now","— 非必须，可直接按 Active"],
"📷 ถ่ายรูปตำแหน่ง": ["📷 Take location photo","📷 拍位置照片"],
"(ไม่บังคับ)": ["(optional)","（非必须）"],
"🖼 เลือกรูป (หลายรูป)": ["🖼 Choose photos (multiple)","🖼 选择照片（可多张）"],
"ถ่ายได้หลายรูป — กดปุ่มถ่ายซ้ำเพื่อเพิ่ม · หลังถ่ายจะวงด้วยนิ้ว / ใส่ข้อความบนรูปได้ว่างานอยู่ไหน": ["You can take several photos — press the button again to add more · after taking, circle with a finger / add text on the photo to show where the goods are","可拍多张 — 再按拍照按钮添加 · 拍后可用手指圈出 / 在照片上加文字说明货物位置"],
"✏️ แก้รูป…": ["✏️ Edit photo…","✏️ 编辑照片…"],
"📷 ถ่ายรูปตำแหน่งก่อน": ["📷 Take location photo first","📷 请先拍位置照片"],
"📷 บันทึกรูปตำแหน่งป้าย": ["📷 Save label location photo","📷 保存标签位置照片"],
"แล้ว (กำลังส่ง)": ["done (sending)","已完成（发送中）"],
"Active แล้ว (ยังไม่นับ) · กำลังส่งในคิว": ["Active (not counted) · sending in queue","已 Active（未盘点）· 队列发送中"],
"ถูก Active ไว้ก่อนแล้วโดย": ["was already made Active by","已由以下人员设为 Active："],
"ป้ายนี้ไม่ได้ Active อยู่": ["This label isn't Active","此标签未 Active"],
"⏳ Active ป้ายนี้ยังส่งไม่ถึงเซิร์ฟเวอร์ — รอสักครู่แล้วลองใหม่": ["⏳ This label's Active hasn't reached the server — wait a moment and try again","⏳ 此标签的 Active 尚未到达服务器 — 请稍候再试"],
"กองนี้เริ่มนับแล้ว — ยกเลิก Active ไม่ได้ (ลบรายการนับก่อน)": ["This pallet is already being counted — can't cancel Active (delete count items first)","此托盘已开始盘点 — 无法取消 Active（请先删除盘点项目）"],
"🧹 ทำเป็นป้ายว่าง · กอง": ["🧹 Make blank label · pallet","🧹 设为空白标签 · 托盘"],
"ป้ายนี้จะกลับเป็น": ["This label will return to","此标签将恢复为"],
"(ยกเลิก Active + ล้างแผนก ไม่นับรวมในความคืบหน้า) · เก็บประวัติไว้ในชีต TagActiveLog / TagDept": ["(cancel Active + clear department, not counted in progress) · history kept in sheets TagActiveLog / TagDept","（取消 Active + 清除部门，不计入进度）· 历史保存在 TagActiveLog / TagDept 表"],
"🧹 ทำเป็นป้ายว่าง": ["🧹 Make blank label","🧹 设为空白标签"],
"ทำกอง": ["Make pallet","设置托盘"],
"รูปนี้ลงโดย": ["Photo uploaded by","此照片上传者"],
"— ใส่รหัสแอดมินเพื่อลบ": ["— enter admin code to delete","— 输入管理员密码删除"],
"ป้ายนี้ยังไม่ได้ Active": ["This label isn't Active yet","此标签尚未 Active"],
"📍 ตำแหน่งป้าย": ["📍 Label location","📍 标签位置"],
"แปะโดย": ["Attached by","贴标人"],
"ยังไม่มีรูป (อาจกำลังอัปโหลด)": ["No photo yet (may be uploading)","尚无照片（可能正在上传）"],
"🏷 สแกนตอนแปะป้าย (Active)": ["🏷 Scan when attaching label (Active)","🏷 贴标签时扫描（Active）"],
"— สแกนป้ายหนึ่งครั้งตอนแปะ เพื่อให้รู้ว่าเลขนี้ถูกใช้แล้วแต่ยังไม่ได้นับ": ["— scan the label once when attaching it, so we know this number is used but not yet counted","— 贴标签时扫描一次，表示此编号已使用但尚未盘点"],
"(ไม่ใช่การนับ)": ["(not a count)","（不是盘点）"],
"🧹 ล้างป้ายที่ไม่ได้ใช้ (แอดมิน)": ["🧹 Clear unused labels (admin)","🧹 清除未使用标签（管理员）"],
"แปะป้าย (Active) แล้ว": ["Label attached (Active)","已贴标签（Active）"],
"ใบ · นับแล้ว": ["labels · counted","张 · 已盘点"],
"มีงานนับอยู่": ["Has count items","有盘点项目"],
"Active ยังส่งไม่ถึงเซิร์ฟเวอร์": ["Active not yet on server","Active 尚未到达服务器"],
"ยังไม่ได้สแกน": ["Not scanned yet","尚未扫描"],
"— ล้างไม่ได้ (ลบรายการนับก่อน)": ["— can't clear (delete count items first)","— 无法清除（请先删除盘点项目）"],
"🧹 ล้างป้ายที่ไม่ได้ใช้": ["🧹 Clear unused labels","🧹 清除未使用标签"],
"สแกนป้ายกอง/พาเลทที่ไม่ได้ใช้ทีละใบ (ยิง PDA / 📸 กล้อง) หรือพิมพ์หลายเลข / ช่วง เช่น": ["Scan unused pallet labels one by one (PDA trigger / 📸 camera) or type several numbers / ranges, e.g.","逐张扫描未使用的托盘标签（PDA / 📸 相机）或输入多个编号 / 范围，例如"],
"→ กด": ["→ press","→ 按"],
"ทีเดียว · ป้ายยังอยู่ในผัง แต่กลับเป็น": ["at once · labels stay on the map but return to","一次完成 · 标签仍在布局中但恢复为"],
"กองที่มีงานนับอยู่จะเตือนและไม่ล้าง": ["Pallets with count items will be warned about and not cleared","有盘点项目的托盘会提示且不清除"],
"กองนี้มีงานนับอยู่": ["This pallet has count items","此托盘有盘点项目"],
"เปิดกองนี้": ["Open this pallet","打开此托盘"],
"✅ เพิ่มแล้ว": ["✅ Added","✅ 已添加"],
"ไม่มีป้ายที่เพิ่มได้": ["No labels can be added","没有可添加的标签"],
"· ข้ามซ้ำ/รอส่ง": ["· skipped duplicates/pending","· 跳过重复/待发送"],
"· เลขไม่ถูกต้อง": ["· invalid number","· 编号无效"],
"สแกนป้ายที่ไม่ใช้": ["Scan unused label","扫描未使用标签"],
"ไม่มีป้ายที่ยกเลิกได้": ["No labels can be cancelled","没有可取消的标签"],
"⚠ ข้าม": ["⚠ Skipped","⚠ 跳过"],
"กองที่มีงานนับอยู่:": ["Pallets with count items:","有盘点项目的托盘："],
"ป้ายยังอยู่ในผัง แต่กลับเป็นป้ายว่าง: ยกเลิก Active (ไม่นับรวมในความคืบหน้า) + ล้างแผนก · เก็บประวัติในชีต TagActiveLog / TagDept": ["Labels stay on the map but become blank: cancel Active (not counted in progress) + clear department · history kept in sheets TagActiveLog / TagDept","标签仍在布局中但变为空白：取消 Active（不计入进度）+ 清除部门 · 历史保存在 TagActiveLog / TagDept 表"],
"✅ ทำเป็นป้ายว่างแล้ว": ["✅ Made blank","✅ 已设为空白标签"],
"ข้าม": ["skipped","跳过"],
"🏢 เลือกกอง → กำหนดแผนก": ["🏢 Select pallets → assign department","🏢 选择托盘 → 指定部门"],
"/ หมายเหตุ / ทำเป็นป้ายว่าง": ["/ note / make blank","/ 备注 / 设为空白"],
"· แตะเพื่อเลือก/เอาออก · กดค้างแล้วลากเพื่อเลือกต่อกัน": ["· tap to select/deselect · long-press and drag to select a range","· 点击选择/取消 · 长按拖动连续选择"],
"ทีละกอง": ["one pallet at a time","逐个托盘"],
"🏢 กำหนดแผนก": ["🏢 Assign department","🏢 指定部门"],
"🧹 ทำเป็นป้ายว่าง (แอดมิน)": ["🧹 Make blank label (admin)","🧹 设为空白标签（管理员）"],
"ทุกกองที่เลือกมีงานนับอยู่ (": ["All selected pallets have count items (","所选托盘都有盘点项目（"],
"กอง) — ล้างไม่ได้ (ลบรายการนับก่อน)": ["pallets) — can't clear (delete count items first)","个托盘）— 无法清除（请先删除盘点项目）"],
"⏳ Active ยังส่งไม่ถึงเซิร์ฟเวอร์": ["⏳ Active not yet on server","⏳ Active 尚未到达服务器"],
"กองที่มีงานนับอยู่": ["pallets with count items","有盘点项目的托盘"],
"⏳ ข้าม": ["⏳ Skipped","⏳ 跳过"],
"กองที่ Active ยังส่งไม่ถึงเซิร์ฟเวอร์": ["pallets whose Active hasn't reached the server","Active 尚未到达服务器的托盘"],
"ป้ายยังอยู่ในผัง แต่กลับเป็น": ["Labels stay on the map but become","标签仍在布局中但变为"],
"(ยกเลิก Active + ล้างแผนก) · เก็บประวัติในชีต TagActiveLog / TagDept": ["(cancel Active + clear department) · history kept in sheets TagActiveLog / TagDept","（取消 Active + 清除部门）· 历史保存在 TagActiveLog / TagDept 表"],
"ป้าย · ⚠ ข้าม": ["labels · ⚠ skipped","张标签 · ⚠ 跳过"],
"ป้ายที่มีงานนับ": ["labels with count items","有盘点项目的标签"],
"เฉพาะแอดมิน — กด 🔒 ที่หัวแอปก่อน": ["Admin only — press 🔒 at the top first","仅管理员 — 请先点顶部 🔒"],
"จะใส่ให้": ["will be applied to","将应用到"],
"รายการใน": ["items in","项，位于"],
"(อีก": ["(another","（另有"],
"กองยังไม่มีรายการที่นับ — ไม่มีผล)": ["pallets have no count items — no effect)","个托盘尚无盘点项目 — 无影响）"],
"· หมายเหตุเดิมจะถูกแทนที่ (ข้อความอื่น เช่นสูตรนับกล่อง คงไว้)": ["· existing notes will be replaced (other text such as box-count formulas is kept)","· 原备注将被替换（盒数公式等其他文字保留）"],
"ยังไม่ได้เลือกหมายเหตุ": ["No note selected","尚未选择备注"],
"🏢 กำหนดแผนก ·": ["🏢 Assign department ·","🏢 指定部门 ·"],
"กำลังโหลดรายชื่อแผนก…": ["Loading department list…","正在加载部门列表…"],
"ใช้แผนกนี้": ["Use this department","使用此部门"],
"กำหนดแผนก": ["Assign department","指定部门"],
"ยังไม่มีรายชื่อแผนก — พิมพ์ชื่อด้านล่าง": ["No department list yet — type a name below","尚无部门列表 — 请在下方输入名称"],
"โหลดรายชื่อแผนกไม่ได้ — พิมพ์ชื่อด้านล่าง": ["Could not load department list — type a name below","无法加载部门列表 — 请在下方输入名称"],
"-เลข · เมื่อรอบนี้สร้างป้ายแล้ว ผังกองแสดงเฉพาะป้ายของรอบนี้ (ป้ายรอบก่อนสแกนไม่ได้)": ["-number · once this round's labels are created, the pallet map shows only this round's labels (previous labels can't be scanned)","-编号 · 本轮创建标签后，托盘布局只显示本轮标签（上一轮标签无法扫描）"],
") ไปก่อน": [") first",") 先"],
"— เมื่อสร้างป้ายของรอบนี้ ผังกองจะแสดงเฉพาะป้ายรอบนี้": ["— once this round's labels are created, the pallet map shows only this round's labels","— 创建本轮标签后，托盘布局只显示本轮标签"],
"รอบนี้ (": ["This round (","本轮（"],
"รอบนี้ยังไม่เคยสร้างป้าย": ["No labels created this round yet","本轮尚未创建标签"],
"จำนวนป้าย 1–2000 ใบต่อครั้ง (สร้างเพิ่มได้อีกเรื่อยๆ เลขต่อกันไป)": ["1–2000 labels per batch (you can keep adding more; numbers continue)","每次 1–2000 张标签（可继续追加，编号连续）"],
"คลังที่ไม่ต้องนับ": ["Warehouses not counted","不盘点的仓库"],
"— นับทุกคลัง": ["— count all warehouses","— 盘点所有仓库"],
"ติ๊กคลังที่": ["Tick warehouses that","勾选"],
"ไม่ต้องนับ": ["don't need counting","不需要盘点的仓库"],
"→ ยอด Kingdee ของคลังนั้นจะไม่นำมาคิดใน Dashboard / ผังนับสต๊อก / Public area และช่องที่มีแต่ของคลังนั้นจะไม่ต้องนับ · ใช้ร่วมกันทุกเครื่อง (ต้องเข้าโหมดแอดมิน 🔒)": ["→ that warehouse's Kingdee qty won't be included in the Dashboard / stock-count map / Public area, and bins holding only that warehouse's goods won't need counting · shared across all devices (admin mode 🔒 required)","→ 该仓库的 Kingdee 数量不计入 Dashboard / 盘点布局 / Public area，只有该仓库货物的库位无需盘点 · 所有设备共用（需管理员模式 🔒）"],
"บันทึกคลังที่ไม่ต้องนับแล้ว (": ["Saved warehouses not counted (","已保存不盘点的仓库（"],
"วัตถุดิบ": ["Raw material","原材料"],
"ของซื้อ": ["Purchased","外购"],
"ลูกค้าส่งมา": ["Customer supplied","客供"],
"รอปั๊ม": ["Awaiting stamping","待冲压"],
"รอพับ": ["Awaiting bending","待折弯"],
"รอเชื่อม": ["Awaiting welding","待焊接"],
"รอส่งนอก": ["Awaiting outsourcing","待外发"],
"ชุบแล้ว": ["Plated","已电镀"],
"รอพ่นสี": ["Awaiting painting","待喷涂"],
"รอ CNC": ["Awaiting CNC","待 CNC"],
"รอประกอบ": ["Awaiting assembly","待装配"],
"รอแพ็ค Auto": ["Awaiting packing (Auto)","待包装（Auto）"],
"รอแพ็ค ไฟฟ้า": ["Awaiting packing (Electrical)","待包装（电器）"],
"รอแพ็ค ADC": ["Awaiting packing (ADC)","待包装（ADC）"],
"รอแพ็ค": ["Awaiting packing","待包装"],
"เรียง: Diff มากสุด": ["Sort: largest Diff","排序：Diff 最大"],
"เรียง: ยอด Kingdee มากสุด": ["Sort: largest Kingdee qty","排序：Kingdee 数量最大"],
"เรียง: รหัส": ["Sort: code","排序：编码"],
"เรียง: ชื่อพาร์ท": ["Sort: part name","排序：零件名称"],
"เรียง: Spec": ["Sort: Spec","排序：Spec"],
"เรียง: ขั้นตอน (BOM)": ["Sort: process step (BOM)","排序：工序（BOM）"],
"จัดกลุ่ม: Spec เดียวกัน (ผลรวม)": ["Group: same Spec (totals)","分组：相同 Spec（合计）"],
"⚙ แยกตาม Process (Material code)": ["⚙ By Process (Material code)","⚙ 按工序（Material code）"],
"แยกตามคลัง": ["By warehouse","按仓库"],
"· แตะ code / คลัง เพื่อดูว่าอยู่ช่องไหน · แตะแถวพาร์ทอีกครั้งเพื่อปิด": ["· tap a code / warehouse to see which bin it's in · tap the part row again to close","· 点击编码 / 仓库查看所在库位 · 再次点击零件行关闭"],
"🆕 นับเพิ่ม": ["🆕 New counts","🆕 新增盘点"],
"ยอด Kingdee รวมทุก Lot ทุกช่อง และ Public area ทุกคลัง · ยอดนับได้บวกเพิ่มทุกครั้งที่สแกน (ช่องที่นับซ้ำใช้ยอดครั้งล่าสุด)": ["Kingdee qty includes all Lots, all bins and Public area of every warehouse · counted qty adds up with every scan (recounted bins use the latest count)","Kingdee 数量包含所有 Lot、所有库位及各仓库 Public area · 盘点数量每次扫描累加（复盘的库位使用最新一次）"],
"⛶ เต็มจอ": ["⛶ Full screen","⛶ 全屏"],
"รวมพาร์ทลูกค้า": ["Include customer parts","包含客供零件"],
"ไม่รวมพาร์ทลูกค้า": ["Exclude customer parts","不含客供零件"],
"กรอง รหัส · ชื่อ · Spec · คลัง": ["Filter code · name · Spec · warehouse","筛选 编码 · 名称 · Spec · 仓库"],
"พาร์ท · Diff = นับได้ − Kingdee": ["parts · Diff = counted − Kingdee","个零件 · Diff = 盘点到 − Kingdee"],
"⚙ ตั้งค่าการนับ": ["⚙ Count settings","⚙ 盘点设置"],
"✓ บันทึกจุดดูล่าสุดแล้ว": ["✓ Last-viewed point saved","✓ 已保存最近查看点"],
"ช่องใน Kingdee": ["Bins in Kingdee","Kingdee 中的库位"],
"จำนวนพาร์ท": ["Part count","零件数"],
"นับแล้ว (พาร์ท)": ["Counted (parts)","已盘点（零件）"],
"รวมตาม Spec": ["Totals by Spec","按 Spec 合计"],
"เบิกผลิต": ["Production issue","生产领料"],
"โอนคลัง": ["Warehouse transfer","调拨"],
"ยังไม่ได้เริ่มรอบนับ": ["Count round not started","盘点轮次尚未开始"],
"📤 ตัดยอดออกหลังนับ": ["📤 Deduct after counting","📤 盘点后扣减"],
"ในรอบนี้แต่ต้องขาย / เบิกออก → บันทึกแยกไว้ ระบบหักออกจากยอดนับให้ (ยอดที่นับไว้ไม่ถูกแก้ ดูย้อนหลังได้) · ถ้านับช่องนั้นซ้ำ": ["this round but must be sold / issued → record separately and the system deducts it from the count (the counted qty isn't changed and can be reviewed) · if that bin is recounted","本轮但需出售 / 领出 → 另行记录，系统自动从盘点数量扣除（原盘点数量不改，可回查）· 若该库位复盘"],
"หลัง": ["after","之后"],
"ตัดออก ระบบใช้ยอดนับใหม่ ไม่หักซ้ำ": ["the deduction, the system uses the new count without deducting again","扣减，系统使用新盘点数量，不重复扣减"],
"รอบนับนี้จบแล้ว — ตัดยอดเพิ่มไม่ได้ (ดูรายการได้อย่างเดียว)": ["This count round has ended — no more deductions (view only)","本轮盘点已结束 — 无法再扣减（仅可查看）"],
"ยังไม่มีรายการตัดออกในรอบนี้": ["No deductions this round yet","本轮尚无扣减记录"],
"รายการตัดออกในรอบนี้ (": ["Deductions this round (","本轮扣减记录（"],
"ไม่หัก (นับช่องนี้ซ้ำหลังตัดออกแล้ว)": ["Not deducted (bin recounted after the deduction)","不扣减（扣减后已复盘此库位）"],
"ยกเลิกได้เฉพาะคนที่บันทึก (": ["Only the person who recorded it can cancel (","仅记录人可取消（"],
"ยกเลิกการตัดออก": ["Cancel deduction","取消扣减"],
"ในยอดที่นับรอบนี้ — ตัดออกได้เฉพาะของที่นับแล้ว": ["in this round's counts — only counted goods can be deducted","在本轮盘点数量中 — 仅可扣减已盘点的货物"],
"สแกน QR / ป้ายกอง / พิมพ์รหัส ชื่อ Spec": ["Scan QR / pile tag / type code, name, spec","扫描 QR / 堆位标签 / 输入编码、名称、规格"],
"ใส่จำนวนที่จะตัดออกของแต่ละรายการ": ["Enter the qty to deduct per item","输入各项的扣减数量"],
"แตะเลือกสินค้าที่จะตัดออก": ["Tap the item to deduct","点选要扣减的物料"],
"ยังมีอีก — พิมพ์เพิ่มเพื่อกรอง": ["More items — keep typing to filter","还有更多 — 继续输入以筛选"],
"ใส่จำนวนที่จะตัดออกในแต่ละช่อง (แบ่งจากหลายช่องได้)": ["Enter the qty to deduct per bin (can split across bins)","输入各库位的扣减数量（可从多个库位分配）"],
"รวมตัดออก": ["Total deducted","合计扣减"],
"ตัดออกได้ครั้งละไม่เกิน 100 ช่อง": ["Up to 100 bins per deduction","每次最多扣减 100 个库位"],
"ตัดออกจากช่องไหน": ["Deduct from which bin","从哪个库位扣减"],
"· ตัดออกแล้ว": ["· deducted","· 已扣减"],
"📦 กล่องนี้นับอยู่ที่นี่": ["📦 This box is counted here","📦 此箱盘点于此"],
"📤 ตัดออก": ["📤 Deduct","📤 扣减"],
"เลือกช่องที่จะตัดออก": ["Select bin to deduct from","选择要扣减的库位"],
"ตัดออกเกินยอดที่นับได้ในช่องนี้": ["Deduction exceeds the counted qty in this bin","扣减超过此库位的盘点数量"],
"ยอดสูง": ["High qty","数量大"],
"นับครั้งเดียวจบ": ["Done in one count","一次盘完"],
"นับเร็วมาก": ["Counted very fast","盘点很快"],
"พาร์ทนี้เคยนับผิดที่ช่องอื่น": ["This part was miscounted in another bin","此零件曾在其他库位盘错"],
"(ไม่ทราบ)": ["(unknown)","（未知）"],
"สุ่มเช็คได้เฉพาะแอดมิน (กด 🔒 ที่หัวแอป)": ["Spot checks are admin only (press 🔒 at the top)","仅管理员可抽查（点顶部 🔒）"],
"🎯 สุ่มเช็คสต๊อก": ["🎯 Stock spot check","🎯 库存抽查"],
"สุ่มช่องที่": ["Randomly pick bins that are","随机抽取"],
"ตรงแล้ว จบงาน": ["matched and done","已一致完成"],
"→ ช่องนั้นกลับมาเปิดให้": ["→ those bins reopen for a","→ 这些库位重新开放进行"],
"นับซ้ำแบบ blind (คนนับไม่รู้ว่าถูกสุ่ม และไม่เห็นยอดเดิม) → ระบบเทียบกับยอดเดิมให้ · ✅ ตรง = ผ่าน · ❌ ไม่ตรง = ช่องกลับไปต้องนับซ้ำตามปกติจนกว่าจะตรง": ["blind recount (the counter doesn't know it was picked and can't see the old qty) → the system compares with the old qty · ✅ match = pass · ❌ mismatch = the bin goes back to normal recounting until it matches","盲复盘（盘点人不知被抽中，也看不到原数量）→ 系统与原数量对比 · ✅ 一致 = 通过 · ❌ 不一致 = 库位恢复正常复盘直到一致"],
"รอบนับนี้จบแล้ว — สุ่มเพิ่มไม่ได้ (ดูผลได้อย่างเดียว)": ["This count round has ended — no more spot checks (view results only)","本轮盘点已结束 — 无法再抽查（仅可查看结果）"],
"ช่องที่ตรงแล้วจบงาน (สุ่มได้)": ["Matched, finished bins (can be picked)","已一致完成的库位（可抽取）"],
"· ตามเงื่อนไข": ["· matching criteria","· 符合条件"],
"โซน (ขึ้นต้นด้วย)": ["Zone (starts with)","区域（开头为）"],
"ทุกคลัง": ["All warehouses","所有仓库"],
"เน้นช่องเสี่ยง (หลายรายการ · ยอดสูง · นับครั้งเดียวจบ · นับเร็ว · พาร์ทที่เคยนับผิด)": ["Focus on risky bins (many items · high qty · done in one count · counted fast · parts miscounted before)","侧重高风险库位（项目多 · 数量大 · 一次盘完 · 盘点快 · 曾盘错的零件）"],
"🎲 สุ่ม": ["🎲 Pick","🎲 抽取"],
"ใส่จำนวนที่จะสุ่ม": ["Enter how many to pick","输入抽取数量"],
"สุ่มได้": ["Picked","已抽取"],
"🎲 สุ่มใหม่": ["🎲 Pick again","🎲 重新抽取"],
"🎯 ส่งไปตรวจ": ["🎯 Send for check","🎯 发送检查"],
"ยังไม่ได้เลือกช่อง": ["No bin selected","尚未选择库位"],
"🎯 ส่ง": ["🎯 Send","🎯 发送"],
"ช่องไปตรวจแล้ว": ["bins sent for check","个库位已发送检查"],
"ยังไม่มีช่องที่ถูกสุ่มในรอบนี้": ["No bins picked this round yet","本轮尚无被抽查的库位"],
"ตรวจ": ["checked","已检查"],
"แม่นยำ": ["accurate","准确"],
"ผลสุ่มเช็ครอบนี้": ["Spot check results this round","本轮抽查结果"],
"· ⏳ รอตรวจ": ["· ⏳ pending","· ⏳ 待检查"],
"· ✅ ผ่าน": ["· ✅ pass","· ✅ 通过"],
"· ❌ ไม่ผ่าน": ["· ❌ fail","· ❌ 不通过"],
"· ความแม่นยำ": ["· accuracy","· 准确率"],
"👤 แยกตามคนนับ (คนที่ถูกตรวจ)": ["👤 By counter (person checked)","👤 按盘点人（被检查者）"],
"→ ตรวจโดย 👤": ["→ checked by 👤","→ 检查人 👤"],
"· สุ่มโดย": ["· picked by","· 抽取人"],
"→ ตรวจ": ["→ check","→ 检查"],
"ยกเลิกการสุ่มเช็คช่อง": ["Cancel spot check of bin","取消库位抽查"],
"🎯 ช่องที่ต้องนับตรวจ (": ["🎯 Bins to check-count (","🎯 需检查盘点的库位（"],
"— ต้องเป็นคนละคนกับคนที่นับครั้งก่อน": ["— must be a different person from the previous counter","— 须与上次盘点人不同"],
"คุณนับครั้งก่อน — ให้คนอื่นนับ": ["You did the previous count — let someone else count","你做了上一次盘点 — 请他人盘点"],
"Breakdown ตามจำนวนครั้งที่นับ (ช่องที่นับแล้ว": ["Breakdown by number of counts (counted bins","按盘点次数细分（已盘库位"],
"ยังไม่มีใครนับ": ["No one has counted yet","尚无人盘点"],
"อัปเดตเองทุก 5 วินาที": ["Auto-updates every 5 seconds","每 5 秒自动更新"],
"โหมด blind": ["Blind mode","Blind 模式"],
"— ทุกคนเห็นยอด Kingdee แต่เห็นเฉพาะยอดที่ตัวเองนับ (ไม่เห็นยอดของกันและกัน) · รายงาน / ยอดของคนอื่น เห็นได้เฉพาะแอดมิน (กด 🔒 ที่หัวแอป)": ["— everyone sees Kingdee qty but only their own counts (not each other's) · reports / others' counts visible to admins only (press 🔒 at the top)","— 所有人都能看到 Kingdee 数量，但只能看到自己的盘点（互相看不到）· 报表 / 他人数量仅管理员可见（点顶部 🔒）"],
"👁 แอดมินปลดโหมด Blind แล้ว — ทุกคนเห็นยอดที่คนอื่นนับ / รายงาน": ["👁 Admin turned off Blind mode — everyone can see others' counts / reports","👁 管理员已关闭 Blind 模式 — 所有人可看到他人盘点 / 报表"],
"📷 แอดมินปิดการบังคับถ่ายรูปแล้ว — บันทึกยอดนับได้โดยไม่ต้องถ่ายรูป": ["📷 Admin turned off mandatory photos — counts can be saved without photos","📷 管理员已关闭强制拍照 — 无需拍照即可保存盘点"],
"📤 ตัดยอดออกหลังนับ (ขาย / เบิก)": ["📤 Deduct after counting (sale / issue)","📤 盘点后扣减（销售 / 领料）"],
"(คลังที่กำหนดให้ช่อง)": ["(warehouse assigned to bins)","（库位指定的仓库）"],
"ยังไม่ได้กำหนดคลังให้ช่อง — แอดมิน: 📏 ความสูง / 🏭 คลังช่อง → ลากเลือกช่อง → 🏭 ตั้งคลัง": ["No warehouses assigned to bins — admin: 📏 Height / 🏭 Bin warehouse → drag to select bins → 🏭 Set warehouse","尚未给库位指定仓库 — 管理员：📏 高度 / 🏭 库位仓库 → 拖选库位 → 🏭 设置仓库"],
"⚠ = ช่องที่ Kingdee มีของของคลังอื่นอยู่ (ผิดคลัง)": ["⚠ = bins where Kingdee holds another warehouse's goods (wrong warehouse)","⚠ = Kingdee 中存放其他仓库货物的库位（仓库不符）"],
"ค้นหาคลัง เช่น FG, Semi, Raw · หรือโซน เช่น CA": ["Search warehouse e.g. FG, Semi, Raw · or zone e.g. CA","搜索仓库 例如 FG、Semi、Raw · 或区域 例如 CA"],
"· Public area ไม่มีช่อง จึงแสดงเป็นจำนวนรายการ ไม่นับเป็นพาเลท": ["· Public area has no bins, so it's shown as item count, not pallets","· Public area 没有库位，因此显示为项数，不计为托盘"],
"แยกโซน": ["By zone","按区域"],
"ที่ค้นเจอ": ["found","搜索结果"],
"ช่องที่มีของหลายคลังนับให้ทุกคลัง": ["Bins holding several warehouses' goods count for each warehouse","存放多个仓库货物的库位计入每个仓库"],
"ตั้งแต่ดูล่าสุด": ["Since last viewed","自上次查看以来"],
"ทั้งรอบนับ": ["Whole count round","整个盘点轮次"],
"🆕 ตั้งแต่ดูล่าสุด": ["🆕 Since last viewed","🆕 自上次查看以来"],
"ทั้งรอบ": ["Whole round","整轮"],
"พาร์ท ·": ["parts ·","个零件 ·"],
"✓ ดูแล้ว (เริ่มนับใหม่จากตอนนี้)": ["✓ Seen (restart from now)","✓ 已查看（从现在重新开始）"],
"ไม่มีรายการนับในช่วงนี้": ["No count items in this period","此时间段内无盘点项目"],
"✅ ไม่มีนับเพิ่มตั้งแต่": ["✅ No new counts since","✅ 自以下时间以来无新增盘点："],
"🕘 นับเพิ่มล่าสุด": ["🕘 Recent counts","🕘 最近新增盘点"],
"🆕 มีนับเพิ่ม": ["🆕 New counts:","🆕 新增盘点"],
"ดูรายการ": ["View list","查看列表"],
"✓ ดูแล้ว": ["✓ Seen","✓ 已查看"],
"กำลังดูข้อมูลรอบเก่า": ["Viewing an old round","正在查看旧轮次"],
"(เฉพาะเครื่องนี้ · ดูอย่างเดียว) — ช่วงของรอบนี้ถึง": ["(this device only · view only) — this round runs until","（仅本机 · 仅查看）— 本轮截止"],
"ด้านล่างเมื่อดูเสร็จ": ["below when done viewing","查看完毕后按下方"],
"จบรอบนับแล้ว": ["Count round ended","盘点轮次已结束"],
"— สแกนนับ / กดนับเสร็จเพิ่มไม่ได้ (ยังทำใบปรับยอด / โอนยอดเข้าผังได้)": ["— no more scanning / Count done (adjustment sheets / transfer to map still possible)","— 无法再扫描盘点 / 按盘点完成（仍可做调整单 / 转入布局）"],
"↩ เปิดรอบอีกครั้ง": ["↩ Reopen round","↩ 重新开启轮次"],
"🏁 จบรอบนับ": ["🏁 End count round","🏁 结束盘点轮次"],
"🎯 สุ่มเช็ค": ["🎯 Spot check","🎯 抽查"],
"📷 กลับมาบังคับถ่ายรูป": ["📷 Require photos again","📷 重新强制拍照"],
"📷 ปิดบังคับถ่ายรูป": ["📷 Turn off mandatory photos","📷 关闭强制拍照"],
"🙈 กลับมาใช้ Blind": ["🙈 Use Blind again","🙈 重新使用 Blind"],
"👁 ปลด Blind ให้ทุกคน": ["👁 Turn off Blind for everyone","👁 为所有人关闭 Blind"],
"รายงาน": ["Reports","报表"],
"👤 สรุปคนนับผิด": ["👤 Miscount summary by person","👤 盘错人员汇总"],
"หลังนับ": ["After counting","盘点后"],
"📑 ใบปรับยอด": ["📑 Adjustment sheet","📑 调整单"],
"📥 โอนยอดเข้าผัง": ["📥 Transfer counts to map","📥 将盘点数量转入布局"],
"↩ กู้คืนที่ถูกเอาออก": ["↩ Restore removed items","↩ 恢复被移出的项目"],
"แสดงผล": ["Display","显示"],
"📺 โหมด TV": ["📺 TV mode","📺 TV 模式"],
"👁 ดูข้อมูล": ["👁 View data","👁 查看数据"],
"กำลังโหลดรอบนับ…": ["Loading count rounds…","正在加载盘点轮次…"],
"รายงานเต็ม (เทียบ Kingdee) ทำได้เฉพาะรอบปัจจุบัน เพราะใช้ยอด Kingdee ล่าสุด · รอบเก่าส่งออกเป็นรายการที่นับได้ของรอบนั้น": ["Full report (vs Kingdee) is only available for the current round since it uses the latest Kingdee qty · old rounds export that round's counted items","完整报表（对比 Kingdee）仅适用于当前轮次，因为使用最新 Kingdee 数量 · 旧轮次导出该轮的盘点项目"],
"🕒 ช่วงเวลาที่นับ": ["🕒 Count time range","🕒 盘点时间段"],
"ส่งออก: ทั้งหมด": ["Export: all","导出：全部"],
"⬇ รายงานเต็ม": ["⬇ Full report","⬇ 完整报表"],
"ส่งออก:": ["Export:","导出："],
"ข้อมูล Report ณ": ["Report data as of","Report 数据截至"],
"ช่วงเวลาที่นับ": ["Count time range","盘点时间段"],
"รายการในช่วงนี้": ["items in this period","此时间段内的项目"],
"กำลังดูรอบ": ["Viewing round","正在查看轮次"],
"(ดูอย่างเดียว)": ["(view only)","（仅查看）"],
"👁 กำลังดูรอบ": ["👁 Viewing round","👁 正在查看轮次"],
"· ดูอย่างเดียว": ["· view only","· 仅查看"],
"ติ๊ก = ป้ายที่ยังแปะอยู่ใช้นับรอบนี้ได้เลย (เลขป้าย · สถานะ Active · แผนก ติดมาจนกว่าจะพิมพ์ป้ายของรอบนี้) · ไม่ติ๊ก = เริ่มรอบนี้ด้วยผังกองว่าง ต้องพิมพ์ป้ายใหม่": ["Ticked = labels still attached can be used for this round (label numbers · Active status · departments carry over until this round's labels are printed) · unticked = start this round with an empty pallet map, new labels must be printed","勾选 = 仍贴着的标签可直接用于本轮（标签号 · Active 状态 · 部门沿用至打印本轮标签）· 不勾选 = 本轮从空托盘布局开始，需打印新标签"],
"🏁 รอบนับนี้จบแล้ว — ดูรายการ/รูปได้อย่างเดียว บันทึกเพิ่มไม่ได้ (ให้แอดมินกด \"เปิดรอบอีกครั้ง\" ถ้าจำเป็น)": ["🏁 This count round has ended — items/photos are view only, nothing more can be saved (ask an admin to press \"Reopen round\" if needed)","🏁 本轮盘点已结束 — 项目/照片仅可查看，无法再保存（如需要请管理员按“重新开启轮次”）"],
"↩ เปิดรอบนับอีกครั้ง": ["↩ Reopen count round","↩ 重新开启盘点轮次"],
"· จบเมื่อ": ["· ended at","· 结束于"],
"เปิดแล้วทุกเครื่องกลับมาสแกนนับ / กดนับเสร็จต่อได้ในรอบเดิม (ข้อมูลเดิมยังอยู่ครบ)": ["Once reopened, all devices can scan / press Count done again in the same round (all existing data is kept)","重新开启后所有设备可在原轮次继续扫描盘点 / 按盘点完成（原数据完整保留）"],
"⚠ กำลังสแกนค้าง (ยังไม่กดนับเสร็จ)": ["⚠ Scans in progress (Count done not pressed)","⚠ 扫描未完成（尚未按盘点完成）"],
"จบรอบแล้ว": ["Round ended","轮次已结束"],
"ทุกเครื่องสแกนนับ / กดนับเสร็จเพิ่มไม่ได้": ["no device can scan / press Count done any more","所有设备都无法再扫描盘点 / 按盘点完成"],
"(รายการที่สแกนไว้ก่อนเวลาจบแต่ยังค้างส่งยังรับได้) · ข้อมูลไม่ถูกลบ ยังดูรายงาน ทำใบปรับยอด และโอนยอดเข้าผังได้ตามปกติ · เปิดรอบอีกครั้งได้ภายหลัง": ["(items scanned before the end but still pending are still accepted) · data isn't deleted; reports, adjustment sheets and transfer to map work as usual · the round can be reopened later","（结束前扫描但仍待发送的项目仍可接收）· 数据不删除，报表、调整单和转入布局照常可用 · 之后可重新开启轮次"],
"เปิดรอบอีกครั้ง": ["Reopen round","重新开启轮次"],
"🏁 ยืนยันจบรอบ": ["🏁 Confirm end of round","🏁 确认结束轮次"],
"เปิดรอบนับอีกครั้งแล้ว": ["Count round reopened","盘点轮次已重新开启"],
"🏁 จบรอบนับแล้ว": ["🏁 Count round ended","🏁 盘点轮次已结束"],
"(60 นาทีทำงานล่าสุด)": ["(last 60 working minutes)","（最近 60 个工作分钟）"],
"ช่องที่ไม่ต้องนับ": ["Bins not counted","不盘点的库位"],
"— นับทุกช่อง": ["— count all bins","— 盘点所有库位"],
"ติ๊กโซน / แถว ที่": ["Tick zones / rows that","勾选"],
"หรือพิมพ์รหัสช่องเอง → ไม่นำมาคิดในความคืบหน้า ผังนับสต๊อก และยอดรวมต่อพาร์ท · ใช้ร่วมกันทุกเครื่อง · แตะแล้วบันทึกทันที (ต้องเข้าโหมดแอดมิน 🔒)": ["or type bin codes → excluded from progress, the stock-count map and part totals · shared across all devices · saved immediately on tap (admin mode 🔒 required)","或手动输入库位编码 → 不计入进度、盘点布局和零件合计 · 所有设备共用 · 点击立即保存（需管理员模式 🔒）"],
"ทั้งโซน": ["Whole zone","整个区域"],
"✔ กลับมานับ": ["✔ Count again","✔ 恢复盘点"],
"ตั้งไว้:": ["Set:","已设置："],
"📍 แยกตามโลเคชั่น": ["📍 By location","📍 按库位"],
"โลเคชั่น": ["Location","库位"],
"(จบ)": ["(done)","（完成）"],
"⚠ ของผิดคลัง": ["⚠ Wrong-warehouse goods","⚠ 仓库不符的货物"],
"อายุเฉลี่ยและสีนับเฉพาะคลังนี้": ["Average age and colors count this warehouse only","平均库龄和颜色仅计算此仓库"],
"ยังไม่ได้กำหนดคลังให้ช่อง — แอดมิน: 📏 โหมดความสูง → ลากเลือกช่อง → 🏭 ตั้งคลัง": ["No warehouses assigned to bins — admin: 📏 Height mode → drag to select bins → 🏭 Set warehouse","尚未给库位指定仓库 — 管理员：📏 高度模式 → 拖选库位 → 🏭 设置仓库"],
"คลังนี้ยังไม่ได้กำหนดช่อง": ["No bins assigned to this warehouse","此仓库尚未指定库位"],
"กำหนดไว้": ["assigned","已指定"],
"ช่องที่กำหนดคลัง:": ["Bins with warehouse:","已指定仓库的库位："],
"· ทุกคลัง": ["· all warehouses","· 所有仓库"],
"จากแถวเดิมไปแถวใหม่": ["from the old row to a new row","从原行到新行"],
"(เช่น CH-01-02A → CH-02-02A) · ช่องปลายทางที่มีการนับอยู่แล้วจะ": ["(e.g. CH-01-02A → CH-02-02A) · destination bins that already have counts will","（例如 CH-01-02A → CH-02-02A）· 已有盘点的目的库位将"],
"ไม่ผสมยอดให้": ["not be merged","不合并数量"],
"ไปแถว": ["to row","到行"],
"รวมช่องที่ชนกันด้วย (พาร์ทเดียวกันที่มีอยู่แล้วที่ปลายทาง → แปลงเป็นนับครั้งถัดไป: นับ 2, 3, …)": ["Include conflicting bins too (the same part already at the destination → becomes the next count: count 2, 3, …)","也包含冲突的库位（目的地已有相同零件 → 转为下一次盘点：第 2、3…次）"],
"ดูตัวอย่าง": ["Preview","预览"],
"· ข้าม": ["· skip","· 跳过"],
"ช่อง (ชน)": ["bins (conflict)","个库位（冲突）"],
"⚠ ไม่พบรายการนับในแถว": ["⚠ No count items found in row","⚠ 该行中未找到盘点项目"],
"ของรอบนี้": ["of this round","本轮的"],
"จะย้าย": ["will move","将移动"],
"ช่องที่ชน": ["conflicting bins","冲突库位"],
"· แปลงเป็นนับครั้งถัดไป": ["· converted to the next count","· 转为下一次盘点"],
"ช่อง (ปลายทางมีข้อมูลแล้ว):": ["bins (destination already has data):","个库位（目的地已有数据）："],
"✅ ถูกคลัง": ["✅ Correct warehouse","✅ 仓库正确"],
"(คลังหลักของพาร์ท)": ["(part's main warehouse)","（零件主仓库）"],
"📤 ตัดออกหลังนับ −": ["📤 Deducted after counting −","📤 盘点后扣减 −"],
"ได้อย่างเดียว — จบรอบนับแล้ว บันทึกเพิ่มไม่ได้": ["only — the count round has ended, nothing more can be saved","— 盘点轮次已结束，无法再保存"],
"ต้องเป็นคนอื่น (ดูได้อย่างเดียว)": ["must be someone else (view only)","须由他人进行（仅查看）"],
"มีของคลังอื่นอยู่ในช่องนี้:": ["This bin has another warehouse's goods:","此库位有其他仓库的货物："],
"📥📤 ประวัติรับเข้า / จ่ายออก (แอป + Kingdee)": ["📥📤 Receive / issue history (app + Kingdee)","📥📤 入库 / 出库记录（应用 + Kingdee）"],
"ได้อย่างเดียว — จบรอบนับแล้ว": ["only — the count round has ended","— 盘点轮次已结束"],
"ออฟไลน์ — โหลดประวัติไม่ได้": ["Offline — can't load history","离线 — 无法加载记录"],
"เซิร์ฟเวอร์ยังไม่อัปเดต ลองใหม่อีกครั้งในไม่กี่นาที": ["Server not updated yet — try again in a few minutes","服务器尚未更新，请几分钟后重试"],
"ยังไม่มีประวัติรับเข้า / จ่ายออกของช่องนี้ในแอป": ["No receive / issue history for this bin in the app yet","应用中尚无此库位的入库 / 出库记录"],
"📥 รับเข้า": ["📥 Received","📥 入库"],
"📤 จ่ายออก": ["📤 Issued","📤 出库"],
"ย้ายมาจาก": ["Moved from","移自"],
"ย้ายไป": ["Moved to","移到"],
"ยอด Kingdee เพิ่ม": ["Kingdee qty increased","Kingdee 数量增加"],
"ยอด Kingdee ลด": ["Kingdee qty decreased","Kingdee 数量减少"],
"โอนจากยอดนับสต๊อก": ["Transferred from stock count","从盘点数量转入"],
"สแกนรับเข้า": ["Scanned in","扫描入库"],
"กล่องนี้ไม่ได้อยู่ในสถานะเอาออกแล้ว": ["This box is no longer in removed status","此箱已不是移出状态"],
"ครั้งที่ 1 ของช่องนี้มีผู้นับคนเดียว": ["Count #1 of this bin has only one counter","此库位第 1 次只有一位盘点人"],
"↪ แยกผู้นับเป็นครั้งที่ 2": ["↪ Split counter into count #2","↪ 将盘点人拆分为第 2 次"],
"· ครั้งที่ 1 มีผู้นับ": ["· count #1 has counters","· 第 1 次的盘点人"],
"บันทึกซ้อนกัน": ["recorded on top of each other","重叠记录"],
"เลือกคนที่จะ": ["Choose the person to","选择要"],
"ย้ายไปเป็นครั้งที่ 2": ["move to count #2","移为第 2 次的人"],
"(ยอดครั้งที่ 1 จะเหลือของคนอื่น)": ["(count #1 keeps the other people's qty)","（第 1 次保留其他人的数量）"],
"เฉพาะช่องนี้": ["This bin only","仅此库位"],
"ทุกช่องในรอบนี้ที่คนนี้บันทึกซ้อนกับคนอื่น": ["All bins this round where this person overlapped with others","本轮此人与他人重叠记录的所有库位"],
"⚠ ไม่มีช่องที่ต้องย้าย": ["⚠ No bins to move","⚠ 没有需要移动的库位"],
"(ข้าม": ["(skipped","（跳过"],
"(ผู้นับ": ["(counter","（盘点人"],
"· ปิดครั้งที่ 2 ให้": ["· closes count #2 for","· 为以下关闭第 2 次："],
"ช่อง (มีครั้งที่ 2 อยู่แล้ว)": ["bins (already have count #2)","个库位（已有第 2 次）"],
"ไม่มีรายการที่บันทึกในระบบให้ลบ (รายการรอส่งให้ลบจากเครื่องผู้นับ)": ["No saved items to delete (pending items must be deleted on the counter's device)","系统中没有可删除的已保存项目（待发送项目请在盘点人设备上删除）"],
"🗑 แอดมินลบยอด": ["🗑 Admin delete qty","🗑 管理员删除数量"],
"เลือกรายการที่จะลบ (ข้อมูลยังเก็บในชีตเป็น \"ลบ\" ตรวจย้อนหลังได้)": ["Select items to delete (data stays in the sheet marked \"deleted\" for audit)","选择要删除的项目（数据仍以“删除”保留在表中，可追溯）"],
"📝 หมายเหตุ (จำเป็น)": ["📝 Note (required)","📝 备注（必填）"],
"ยังไม่ได้เลือกรายการ": ["No item selected","尚未选择项目"],
"กรุณาใส่หมายเหตุ": ["Please enter a note","请输入备注"],
"ไม่มีรายการที่บันทึกในระบบให้แก้ (รายการรอส่งให้แก้จากเครื่องผู้นับ)": ["No saved items to edit (pending items must be edited on the counter's device)","系统中没有可编辑的已保存项目（待发送项目请在盘点人设备上编辑）"],
"แก้ตัวเลขในช่องที่ต้องการ (ยอดเดิมยังเก็บในชีต ตรวจย้อนหลังได้)": ["Edit the numbers you need (old qty stays in the sheet for audit)","修改需要的数字（原数量仍保留在表中，可追溯）"],
"ยังไม่ได้แก้ยอดรายการไหน": ["No item qty changed","尚未修改任何项目数量"],
"ยกเลิกการยึดยอด": ["Cancel locked qty","取消采用数量"],
"ยึดยอดครั้งที่": ["Use count #","采用第"],
"กลับไปใช้การตัดสินแบบปกติ (เทียบกันเอง/Kingdee)": ["Go back to normal judging (compare counts / Kingdee)","恢复常规判定（互相对比 / Kingdee）"],
"เป็นยอดจริงของที่นี่ แล้วถือว่าจบ (ไม่ต้องนับซ้ำ)": ["as the true qty here and treat it as done (no recount)","次作为此处实际数量并视为完成（无需复盘）"],
"ยกเลิกการยึด": ["Cancel lock","取消采用"],
"ยึดยอดนี้": ["Use this qty","采用此数量"],
"ยกเลิกการยึดยอดแล้ว": ["Locked qty cancelled","已取消采用数量"],
"🖼 รูปแนบ": ["🖼 Attached photos","🖼 附件照片"],
"(เซิร์ฟเวอร์ยังไม่อัปเดต)": ["(server not updated yet)","（服务器尚未更新）"],
"ยังไม่มีช่องที่ยืนยันตรงแล้ว จึงยังสรุปไม่ได้": ["No confirmed-matched bins yet, so no summary yet","尚无确认一致的库位，暂无法汇总"],
"(บรรทัด)": ["(lines)","（行）"],
"นับผิด": ["Miscounted","盘错"],
"ผิด %": ["Error %","误差 %"],
"(ค่าสัมบูรณ์)": ["(absolute)","（绝对值）"],
"ดูรายการที่ผิด (": ["View errors (","查看错误项（"],
"(นับร่วมกับคนอื่น)": ["(counted with others)","（与他人共同盘点）"],
"📊 สรุปความแม่นยำการนับรายคน": ["📊 Count accuracy by person","📊 个人盘点准确率汇总"],
"อิงจาก": ["Based on","基于"],
"ช่องที่ยืนยันตรงแล้ว · ยอดถูก = ยอดของครั้งสุดท้ายที่ปิดช่อง · diff = ยอดที่นับ − ยอดที่ถูก (ติดลบ = นับขาด)": ["confirmed-matched bins · correct qty = the qty of the last count that closed the bin · diff = counted − correct (negative = under-counted)","个确认一致的库位 · 正确数量 = 关闭库位的最后一次数量 · diff = 盘点数量 − 正确数量（负数 = 少盘）"],
"⚠ อาจบันทึกซ้ำ": ["⚠ Possibly saved twice","⚠ 可能重复保存"],
"ดูทีละรายการ (": ["View each entry (","逐条查看（"],
"= ตรงกับครั้งที่": ["= matches count #","= 与第"],
"↪ แยกผู้นับคนที่ 2 เป็นครั้งที่ 2": ["↪ Split 2nd counter into count #2","↪ 将第 2 位盘点人拆分为第 2 次"],
"✓ ยึดอยู่": ["✓ In use","✓ 已采用"],
"📌 ยึดยอดนี้": ["📌 Use this qty","📌 采用此数量"],
"🙈 Blind count — ยอดของคนอื่นซ่อนไว้จนกว่าช่องนี้จะจบงาน (แอดมินเห็นทั้งหมด)": ["🙈 Blind count — others' qty is hidden until this bin is done (admins see everything)","🙈 Blind count — 他人数量隐藏至此库位完成（管理员可见全部）"],
"↪ ย้ายรายการไปช่องอื่น (แอดมิน)": ["↪ Move items to another bin (admin)","↪ 将项目移到其他库位（管理员）"],
"📥 โอนยอดช่องนี้เข้าผัง (แอดมิน)": ["📥 Transfer this bin's counts to map (admin)","📥 将此库位数量转入布局（管理员）"],
"⚠ มีรายการนับในเครื่องที่ยังไม่ได้ส่ง — ส่งก่อนโอนจะครบกว่า": ["⚠ Some count items on this device aren't sent yet — send them before transferring for complete data","⚠ 本机有尚未发送的盘点项目 — 先发送再转入会更完整"],
"📥 โอนยอดนับเข้าผัง": ["📥 Transfer counts to map","📥 将盘点数量转入布局"],
"ทุกช่องที่มีการนับในรอบนี้": ["All bins counted this round","本轮所有已盘点库位"],
"ครั้งที่แอดมินยึด": ["the count chosen by admin","管理员采用的那次"],
"ถ้าไม่มีใช้": ["if none, use","若无则使用"],
"ของเดิมในผังของช่องนั้นจะถูก": ["Existing map contents of that bin will be","该库位布局中原有货物将被"],
"(เหตุผล \"ปรับยอดจากการนับสต๊อก\" · ตรวจย้อนหลังได้) แล้วใส่กล่องจากผลนับแทน · กล่องเดียวกันที่ยังอยู่ช่องอื่นในผังจะถูกย้ายมา": ["(reason \"adjusted from stock count\" · auditable) and replaced with boxes from the count · the same box still in another bin on the map will be moved here","（原因“按盘点调整”· 可追溯）并用盘点结果的箱子替代 · 布局中仍在其他库位的同一箱会移过来"],
"กดดูตัวอย่างก่อน": ["Press Preview first","请先按预览"],
"กำลังโอน…": ["Transferring…","正在转入…"],
"กำลังตรวจ…": ["Checking…","正在检查…"],
"โอนเข้าผังแล้ว": ["Transferred to map","已转入布局"],
"⚠ ไม่มีช่องที่มีผลนับในรอบนี้": ["⚠ No bins with counts this round","⚠ 本轮没有有盘点结果的库位"],
"⚠ พบรายการที่": ["⚠ Found items that","⚠ 发现"],
"อาจนับซ้ำ": ["may be double-counted","可能重复盘点"],
"(ช่องเดียวกัน รหัสเดียวกัน จำนวนเท่ากัน แต่คนละคนนับ / กล่องหนึ่งไม่มี Lot) — ถ้าโอนไป ผังจะมีของเกินจริง ควรตรวจและลบรายการที่ซ้ำในผลนับก่อน": ["(same bin, same code, same qty but counted by different people / one box without Lot) — transferring would overstate the map; check and delete duplicates in the count first","（同一库位、同一编码、数量相同但不同人盘点 / 一箱无 Lot）— 若转入，布局会多于实际，应先检查并删除盘点结果中的重复项"],
"· ต้องเปลี่ยน": ["· need changes","· 需更改"],
"· ตรงกับผังอยู่แล้ว": ["· already match the map","· 已与布局一致"],
"· ⚠ โอนไปแล้วบางช่อง (โอนซ้ำได้ ไม่ซ้ำซ้อน)": ["· ⚠ some bins already transferred (re-transfer is safe, no duplicates)","· ⚠ 部分库位已转入（可重复转入，不会重复）"],
"ผลนับ": ["Count result","盘点结果"],
"· ย้ายมา": ["· moved in","· 移入"],
"🛡 คงไว้": ["🛡 Kept","🛡 保留"],
"(สแกนเข้าหลังนับเสร็จ)": ["(scanned in after count done)","（盘点完成后扫描入库）"],
"⚠ อาจนับซ้ำ:": ["⚠ Possibly double-counted:","⚠ 可能重复盘点："],
"✔ ยืนยันโอน": ["✔ Confirm transfer","✔ 确认转入"],
"↩ กู้คืนรายการที่ถูกเอาออกตอนโอนยอดนับ": ["↩ Restore items removed during count transfer","↩ 恢复转入盘点时被移出的项目"],
"แสดงรายการในผังที่ถูกเอาออกตอนกด \"โอนยอดเข้าผัง\" ของรอบนับนี้ ·": ["Shows map items removed when \"Transfer counts to map\" was pressed this round ·","显示本轮按“将盘点数量转入布局”时被移出的布局项目 ·"],
"🆕 หลังนับ": ["🆕 After count","🆕 盘点后"],
"= สแกนเข้าช่องหลังเวลาที่ช่องนั้นนับเสร็จ (ไม่ได้อยู่ในผลนับ) ติ๊กไว้ให้แล้ว ·": ["= scanned into the bin after it was counted (not in the count result), pre-ticked ·","= 库位盘点完成后扫描入库的（不在盘点结果中），已预先勾选 ·"],
"✅ อยู่ในผลนับ": ["✅ In count result","✅ 在盘点结果中"],
"= กล่องเดียวกันถูกใส่กลับจากผลนับแล้ว ไม่ต้องกู้ ·": ["= the same box was put back from the count result, no need to restore ·","= 同一箱已从盘点结果放回，无需恢复 ·"],
"= กล่องที่เบิกไปบางส่วนหลังโอน แต่ถูกใส่ยอดนับเต็มกลับ → กู้ยอดหลังเบิกคืน และเอากล่องที่ใส่ซ้ำออก (ติ๊กไว้ให้)": ["= box partly issued after the transfer but put back at full counted qty → restore the post-issue qty and remove the duplicated box (pre-ticked)","= 转入后部分领出的箱子却按完整盘点数量放回 → 恢复领出后的数量并移出重复的箱子（已预先勾选）"],
"ใส่รหัสแอดมินแล้วกดดูรายการ": ["Enter admin code, then press View list","输入管理员密码后按查看列表"],
"กำลังกู้คืน…": ["Restoring…","正在恢复…"],
"กู้คืนแล้ว": ["Restored","已恢复"],
"· เอากล่องจากผลนับที่ซ้ำออก": ["· removed duplicate boxes from count result","· 已移出盘点结果中的重复箱"],
"✔ กู้คืนที่เลือก": ["✔ Restore selected","✔ 恢复所选"],
"ไม่มีรายการที่ถูกเอาออกจากการโอนในรอบนี้": ["No items removed by transfer this round","本轮没有因转入被移出的项目"],
"· 🆕 หลังนับ": ["· 🆕 after count","· 🆕 盘点后"],
"· ✅ อยู่ในผลนับแล้ว": ["· ✅ already in count result","· ✅ 已在盘点结果中"],
"· อื่น ๆ": ["· other","· 其他"],
"🔁 ถูกใส่ยอดนับเต็มกลับ (เบิกไปแล้วหลังโอน)": ["🔁 Put back at full counted qty (issued after transfer)","🔁 按完整盘点数量放回（转入后已领出）"],
"ช่องนี้ไม่มีรายการ": ["This bin has no items","此库位没有项目"],
"↪ ย้ายรายการไปช่องอื่น": ["↪ Move items to another bin","↪ 将项目移到其他库位"],
"· เลือกรายการที่จะย้าย": ["· select items to move","· 选择要移动的项目"],
"รายการที่ยังรอส่ง (⏳) ย้ายไม่ได้ — รอส่งเสร็จก่อน": ["Pending items (⏳) can't be moved — wait until they're sent","待发送项目（⏳）无法移动 — 请等待发送完成"],
"ช่องปลายทาง": ["Destination bin","目的库位"],
"ครั้งที่นับที่ช่องปลายทาง": ["Count # at destination bin","目的库位的盘点次数"],
"⚠ ไม่พบช่องนี้ในผัง": ["⚠ Bin not found on the map","⚠ 布局中找不到此库位"],
"· มีรายการอยู่แล้ว": ["· already has items","· 已有项目"],
"ช่องปลายทางไม่ถูกต้อง": ["Invalid destination bin","目的库位无效"],
"ช่องว่าง (บังคับ)": ["Empty bin (forced)","空库位（强制）"],
"ตรงกันแล้ว — จบงาน": ["Matched — done","已一致 — 完成"],
"· ไม่ต้องนับเพิ่ม": ["· no more counting needed","· 无需再盘"],
"⏳ กำลังปิด…": ["⏳ Closing…","⏳ 正在关闭…"],
"(เซิร์ฟเวอร์ช้า — จะส่งให้อัตโนมัติ)": ["(slow server — will send automatically)","（服务器慢 — 将自动发送）"],
"⬜ ช่องนี้ว่าง (ไม่มีของ)": ["⬜ This bin is empty (no goods)","⬜ 此库位为空（无货）"],
"ครั้งนี้มีรายการสแกนไว้แล้ว — ลบรายการก่อน จึงจะระบุว่าช่องว่างได้": ["This count already has scanned items — delete them first to mark the bin empty","本次已有扫描项目 — 请先删除项目才能标记为空库位"],
"📍 ดูรูปตำแหน่งป้าย (Active โดย": ["📍 View label location photo (Active by","📍 查看标签位置照片（Active，由"],
"🏷 ป้ายนี้ Active แล้ว ✔ — ดูรูปตำแหน่ง": ["🏷 This label is Active ✔ — view location photo","🏷 此标签已 Active ✔ — 查看位置照片"],
"🏷 Active ป้ายนี้ (ถ่ายรูปตำแหน่งที่แปะ)": ["🏷 Make this label Active (photo where it's attached)","🏷 将此标签设为 Active（拍摄粘贴位置）"],
"⛔ ยกเลิก Active ป้ายนี้ (แปะผิด / ไม่ได้ใช้)": ["⛔ Cancel Active for this label (wrongly attached / unused)","⛔ 取消此标签 Active（贴错 / 未使用）"],
"นอกผัง": ["Off-map","布局外"],
"ตัดออกหลังนับ": ["Deducted after counting","盘点后扣减"],
"นับนอกผัง (ไม่รวมในตัวเลขด้านบน)": ["Off-map counts (not included in the numbers above)","布局外盘点（不计入上方数字）"],
"ผิดที่": ["Wrong location","位置错误"],
"นับผิด/ยอดเดิมผิด": ["Miscount / wrong original qty","盘错 / 原数量错误"],
"เบิกไม่บันทึก": ["Issued without record","领出未记录"],
"รับไม่บันทึก": ["Received without record","收货未记录"],
"ของเสีย/ชำรุด": ["Defective / damaged","不良 / 损坏"],
"สูญหาย": ["Lost","丢失"],
"Lot ผิด": ["Wrong Lot","Lot 错误"],
"นับแบบไม่มี Lot": ["Counted without Lot","无 Lot 盘点"],
"(ช่องเดียวกัน)": ["(same bin)","（同一库位）"],
"นับไม่มี Lot — ใช้ Lot ต้นทาง": ["Counted without Lot — using source Lot","无 Lot 盘点 — 使用来源 Lot"],
"Kingdee อยู่ Public area": ["Kingdee in Public area","Kingdee 在 Public area"],
"Lot ไม่ตรง Kingdee (ช่องนี้ Kingdee มี Lot": ["Lot differs from Kingdee (Kingdee has Lot here","Lot 与 Kingdee 不符（此库位 Kingdee 的 Lot 为"],
"นับแบบไม่มี Lot — ตรวจ Lot ก่อนรับเข้า": ["Counted without Lot — check Lot before receiving","无 Lot 盘点 — 入库前请检查 Lot"],
"Kingdee มี": ["Kingdee has","Kingdee 有"],
"รหัสนี้": ["this code","此编码"],
"หน่วยบนป้าย": ["Unit on label","标签单位"],
"ยังไม่มียอด Kingdee — โหลดยอด Kingdee ก่อน": ["No Kingdee qty yet — load Kingdee qty first","尚无 Kingdee 数量 — 请先加载 Kingdee 数量"],
"ปรับ": ["Adjust","调整"],
"รายการ (ดูทั้งหมดใน Excel)": ["items (see all in Excel)","项（全部见 Excel）"],
"📑 ใบปรับยอดสต๊อก": ["📑 Stock adjustment sheet","📑 库存调整单"],
"เทียบผลนับ (ครั้งที่ยึด/ครั้งล่าสุด) กับยอด Kingdee": ["Compares count result (locked/latest count) with Kingdee qty","将盘点结果（采用/最新一次）与 Kingdee 数量对比"],
"ราย รหัส + Lot + ช่อง · เฉพาะ": ["per code + Lot + bin · only","按 编码 + Lot + 库位 · 仅"],
"ช่อง (ไม่รวม)": ["bins (excluded)","个库位（不含）"],
"· ของในกอง/พาเลท + งาน Public ใช้หักกลบกับ Public area ของ Kingdee": ["· pallet goods + Public items are netted against Kingdee's Public area","· 托盘货物 + Public 项目与 Kingdee 的 Public area 相抵"],
"· นับแบบไม่มี Lot จับคู่กับ Lot ของ Kingdee ในช่องเดียวกันแล้ว": ["· counts without Lot are matched to Kingdee Lots in the same bin","· 无 Lot 盘点已与同库位 Kingdee 的 Lot 匹配"],
"⚠ มีรายการนับในเครื่องที่ยังไม่ได้ส่ง": ["⚠ Some count items on this device aren't sent yet","⚠ 本机有尚未发送的盘点项目"],
"↔️ โอนย้าย (ผิดที่)": ["↔️ Transfer (wrong location)","↔️ 调拨（位置错误）"],
"⏳ รอนับช่องต้นทาง": ["⏳ Waiting for source bin count","⏳ 等待盘点来源库位"],
"ขั้นตอน: ① ตรวจรายการ ② ใส่เหตุผลใน Excel ③ หัวหน้าอนุมัติ ④ ทำ": ["Steps: ① check items ② enter reasons in Excel ③ supervisor approves ④ do","步骤：① 检查项目 ② 在 Excel 填写原因 ③ 主管审批 ④ 先做"],
"ก่อน แล้วค่อย": ["first, then","，然后再做"],
"ใน Kingdee": ["in Kingdee","（在 Kingdee 中）"],
"↔️ โอนย้าย (หักกลบช่องที่ขาดกับช่องที่เกิน รหัส+Lot เดียวกัน)": ["↔️ Transfer (net short bins against over bins, same code+Lot)","↔️ 调拨（同编码+Lot 的短缺库位与多出库位相抵）"],
"⏳ Kingdee อยู่ช่องที่ยังไม่นับ — นับช่องต้นทางก่อน แล้วค่อยสรุป (ยังไม่นับเป็น 盘盈)": ["⏳ Kingdee is in a bin not yet counted — count the source bin first, then conclude (not counted as 盘盈 yet)","⏳ Kingdee 在尚未盘点的库位 — 先盘点来源库位再汇总（暂不计为盘盈）"],
"Kingdee อยู่ช่อง": ["Kingdee in bin","Kingdee 在库位"],
"🔺 盘盈 ของเกิน → รับเข้าอื่นๆ": ["🔺 盘盈 Surplus → other receipt","🔺 盘盈 多出 → 其他入库"],
"🔻 盘亏 ของขาด → จ่ายออกอื่นๆ": ["🔻 盘亏 Shortage → other issue","🔻 盘亏 短缺 → 其他出库"],
"⚠ ต้องตรวจก่อนปรับ (มีรายการที่ไม่ได้ใส่ยอด)": ["⚠ Check before adjusting (some items have no qty)","⚠ 调整前需检查（有未填数量的项目）"],
"⬇ Excel ใบปรับยอด": ["⬇ Adjustment sheet Excel","⬇ 调整单 Excel"],
"ใบปรับยอดสต๊อก": ["Stock adjustment sheet","库存调整单"],
"ช่องที่นับแล้ว (รวมในใบนี้)": ["Counted bins (included in this sheet)","已盘库位（包含在本单）"],
"ช่องที่ยังไม่นับ (ไม่รวม)": ["Uncounted bins (excluded)","未盘库位（不含）"],
"ความแม่นยำ (IRA) %": ["Accuracy (IRA) %","准确率（IRA）%"],
"โอนย้าย (ผิดที่) รายการ": ["Transfer (wrong location) items","调拨（位置错误）项目"],
"รอนับช่องต้นทาง (Kingdee อยู่ช่องที่ยังไม่นับ)": ["Waiting for source bin count (Kingdee in an uncounted bin)","等待盘点来源库位（Kingdee 在未盘库位）"],
"ต้องตรวจก่อนปรับ": ["Check before adjusting","调整前需检查"],
"1. ตรวจรายการในชีต \"ทั้งหมด\" ใส่เหตุผลทุกบรรทัดที่ต้องปรับ": ["1. Check items in the \"All\" sheet and enter a reason on every line to adjust","1. 检查“全部”表中的项目，为每行需调整的项目填写原因"],
"2. หัวหน้าตรวจ/อนุมัติ (ลงชื่อด้านล่าง)": ["2. Supervisor checks/approves (sign below)","2. 主管检查/审批（在下方签名）"],
"3. คีย์/นำเข้า Kingdee: 调拨单 (โอนย้าย) ก่อน → 其他入库单 (盘盈) → 其他出库单 (盘亏)": ["3. Key in/import to Kingdee: 调拨单 (transfer) first → 其他入库单 (盘盈) → 其他出库单 (盘亏)","3. 录入/导入 Kingdee：先 调拨单 → 其他入库单（盘盈）→ 其他出库单（盘亏）"],
"4. หลังปรับ ดึงยอด Kingdee ใหม่ในแอป แล้วเปิดใบปรับยอดอีกครั้ง — ควรเหลือ 0 รายการ": ["4. After adjusting, refresh Kingdee qty in the app and open the adjustment sheet again — it should show 0 items","4. 调整后在应用中重新获取 Kingdee 数量，再打开调整单 — 应剩 0 项"],
"โอนย้าย": ["Transfer","调拨"],
"ปรับได้/เสีย": ["Gain/loss adjustment","盘盈/盘亏调整"],
"รอนับช่องต้นทาง": ["Waiting for source bin","等待来源库位盘点"],
"ผิดที่ (โอนย้าย)": ["Wrong location (transfer)","位置错误（调拨）"],
"หักกลบแล้ว (นับไม่มี Lot)": ["Netted (counted without Lot)","已相抵（无 Lot 盘点）"],
"调拨单 โอนย้าย": ["调拨单 Transfer","调拨单"],
"调出仓库 คลังต้นทาง": ["调出仓库 Source warehouse","调出仓库"],
"调出仓位 ช่องต้นทาง": ["调出仓位 Source bin","调出仓位"],
"调入仓库 คลังปลายทาง": ["调入仓库 Destination warehouse","调入仓库"],
"调入仓位 ช่องปลายทาง": ["调入仓位 Destination bin","调入仓位"],
"ปรับจากการนับสต๊อก": ["Adjusted from stock count","按盘点调整"],
"(ผิดที่)": ["(wrong location)","（位置错误）"],
"Kingdee อยู่คลัง": ["Kingdee in warehouse","Kingdee 在仓库"],
"Kingdee อยู่ช่อง (ยังไม่นับ)": ["Kingdee in bin (not counted)","Kingdee 在库位（未盘）"],
"ปัญหา": ["Issue","问题"],
"มีรายการที่ไม่ได้ใส่ยอด": ["Some items have no qty","有未填数量的项目"],
"ใบปรับยอดสต๊อก_": ["Stock_adjustment_","库存调整单_"],
"ดาวน์โหลดใบปรับยอดแล้ว": ["Adjustment sheet downloaded","调整单已下载"],
"โหลดตัวสร้าง Excel ไม่ได้ ตรวจอินเทอร์เน็ต": ["Could not load the Excel builder — check the internet","无法加载 Excel 生成器，请检查网络"],
"ตัดออกหลังนับ −": ["Deducted after counting −","盘点后扣减 −"],
"หมายเหตุ (การตัดสินใจ)": ["Note (decision)","备注（裁定）"],
"ยอดนี้อ้างอิงจากการตัดสินใจของแอดมิน: ยึดยอดครั้งที่": ["This qty is based on an admin decision: using count #","此数量基于管理员裁定：采用第"],
"· ตัดสินใจโดย": ["· decided by","· 裁定人"],
"ยอดนับก่อนตัดออก": ["Count before deduction","扣减前盘点数量"],
"➕ นับนอกผัง (ช่องที่ตั้งว่าไม่ต้องนับ)": ["➕ Off-map counts (bins set as not counted)","➕ 布局外盘点（设为不盘点的库位）"],
"เวลาตัดออก": ["Deduction time","扣减时间"],
"หักจากยอดนับ": ["Deducted from count","从盘点数量扣除"],
"ครั้งที่ถูกตรวจ": ["Count # checked","被检查的次数"],
"คนตรวจนับ": ["Checker","检查盘点人"],
"สุ่มโดย": ["Picked by","抽取人"],
"เวลาสุ่ม": ["Pick time","抽取时间"],
"สุ่มเช็ค": ["Spot check","抽查"],
"ยังไม่ตรง — ต้องนับซ้ำ": ["Not matched — recount needed","仍不一致 — 需复盘"],
"ยอดอ้างอิงจากการตัดสินใจของแอดมิน: ยึดครั้งที่": ["Qty based on admin decision: using count #","数量基于管理员裁定：采用第"],
"(แสดงเฉพาะช่อง/รายการที่นับในช่วงนี้ · ตัวเลขสรุปด้านล่างเป็นของทั้งรอบ)": ["(shows only bins/items counted in this period · summary numbers below are for the whole round)","（仅显示此时间段内盘点的库位/项目 · 下方汇总数字为整轮）"],
"นับนอกผัง (ช่องที่ตั้งว่าไม่ต้องนับ แต่มีคนนับ · ไม่รวมในตัวเลขด้านบน)": ["Off-map counts (bins set as not counted but someone counted · not included above)","布局外盘点（设为不盘点但有人盘点的库位 · 不计入上方）"],
"คลัง Kingdee (ตอนนี้) ณ": ["Kingdee warehouse (now) as of","Kingdee 仓库（当前）截至"],
"เข้า Kingdee ครั้งแรก: เก็บประวัติตั้งแต่": ["First entered Kingdee: history kept since","首次进入 Kingdee：记录始于"],
"🏷 เติม Lot จาก Kingdee": ["🏷 Fill Lot from Kingdee","🏷 从 Kingdee 补填 Lot"],
"🤖 หักออกจากผังแล้ว": ["🤖 Removed from map","🤖 已从布局扣除"],
"· ลูกศร = 10 รายการล่าสุดของช่วงนี้": ["· arrows = latest 10 items in this period","· 箭头 = 此时间段最近 10 项"],
"* เที่ยว = จ่ายออก (ออก/ย้ายออก) จากช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว · เอาเข้าช่องเดียวกันในเวลาเดียวกัน นับเป็น 1 เที่ยว (เวลาเดียวกัน = รอบตรวจเดียวกัน ทุก 10 นาที) · นับจากยอด Kingdee ที่เปลี่ยน เฉพาะช่องในผัง (ไม่รวม Public area) · เวลา = เที่ยว × เวลาต่อเที่ยว": ["* Trip = issues (out/move out) from the same bin at the same time count as 1 trip · putting into the same bin at the same time counts as 1 trip (same time = same 10-minute check cycle) · counted from Kingdee qty changes, map bins only (excluding Public area) · time = trips × time per trip","* 趟 = 同一时间从同一库位出库（出/移出）计 1 趟 · 同一时间放入同一库位计 1 趟（同一时间 = 同一检查周期，每 10 分钟）· 按 Kingdee 数量变化计算，仅布局内库位（不含 Public area）· 时间 = 趟数 × 每趟时间"],
"· \"ล่าสุดทั้งหมด\" ดึงมาแค่ 800 รายการล่าสุด — เลือก 7 วัน / เลือกวัน เพื่อข้อมูลครบ": ["· \"All recent\" fetches only the latest 800 items — choose 7 days / a date for complete data","· “全部最新”仅获取最近 800 项 — 选择 7 天 / 指定日期以获取完整数据"],
"หักออกจากผังอัตโนมัติ": ["Auto-removed from map","自动从布局扣除"],
"🧮 ยังไม่มีการนับรายการนี้ในรอบนี้ (ทั้งในช่องและในกอง/พาเลท)": ["🧮 This item hasn't been counted this round (in bins or pallets)","🧮 本轮尚未盘点此项目（库位和托盘中均无）"],
"นับแล้วรอบนี้": ["Counted this round","本轮已盘"],
"(ใช้ยอดการนับครั้งล่าสุด/ที่ยึดของแต่ละช่อง)": ["(uses each bin's latest/locked count)","（使用各库位最新/采用的盘点数量）"],
"รหัสเดียวกันคนละ Lot": ["Same code, different Lot","同编码不同 Lot"],
"ช่อง · ไม่รวมในยอดนี้)": ["bins · not included in this qty)","个库位 · 不计入此数量）"],
"รถคันที่": ["Truck #","车辆 #"],
"— สแกนของขึ้นรถ ·": ["— scan goods onto truck ·","— 扫描装车货物 ·"],
"📋 ยอดทุกคัน": ["📋 All trucks total","📋 所有车辆合计"],
"ยอดรถคันนี้ (วันนี้)": ["This truck's total (today)","本车合计（今天）"],
"รายการขึ้นรถคันนี้ (วันนี้)": ["Items loaded on this truck (today)","本车装车项目（今天）"],
"พิมพ์รหัส / ชื่อพาร์ท แล้วเลือกจากรายการ": ["Type code / part name and pick from the list","输入编码 / 零件名称后从列表选择"],
"เลือกรถก่อน แล้วสแกนกล่องต่อกันได้เลย —": ["Select a truck first, then scan boxes one after another —","先选择车辆，然后连续扫描箱子 —"],
"บันทึกขึ้นรถอัตโนมัติ": ["auto-saved as loaded","自动保存装车"],
"🚚 รอบรถที่กำลังขึ้นของ": ["🚚 Truck currently loading","🚚 正在装货的车次"],
"เปลี่ยนคัน": ["Change truck","更换车辆"],
"ยังไม่ได้เลือกรถ": ["No truck selected","尚未选择车辆"],
"เลือกรอบรถ (คันที่ 1–": ["Select truck (#1–","选择车次（第 1–"],
"🚚 เลือกรถ": ["🚚 Select truck","🚚 选择车辆"],
"🚚 เลือกรอบรถ": ["🚚 Select truck trip","🚚 选择车次"],
"ตัวเลขเล็ก = จำนวนกล่องที่ขึ้นคันนั้นแล้ววันนี้": ["Small number = boxes loaded on that truck today","小数字 = 今天该车已装箱数"],
"— สแกนกล่องที่ขึ้นรถได้เลย": ["— scan the boxes being loaded","— 直接扫描装车的箱子"],
"❌ QR เปล่านี้ยังไม่ได้ผูกข้อมูลงานเศษ": ["❌ This blank QR isn't linked to leftover-item data yet","❌ 此空白 QR 尚未绑定零头货物数据"],
"บันทึกขึ้นรถ": ["Save as loaded","保存装车"],
"— สแกนกล่องได้เลย": ["— scan boxes now","— 直接扫描箱子"],
") — หน้านับงานขายไม่ใช้ Location ให้เลือกรถแทน": [") — the sales count page doesn't use Locations; select a truck instead","）— 销售盘点页不使用库位，请改为选择车辆"],
"อ่านค่าซ้ำ 2 รอบ ระบบตัดให้เหลือ 1 แล้ว ·": ["Read twice — the system reduced it to 1 ·","重复读取 2 次，系统已减为 1 ·"],
"เลือกรถแล้วกด": ["Select a truck and press","选择车辆后按"],
"แล้ว — ใส่จำนวน แล้วกด": ["— enter qty and press","— 输入数量后按"],
"งานนี้สแกนขายไปแล้ว กับ": ["This item was already scanned for sale with","此货物已扫描销售，车辆"],
"— ถ้าเป็นคนละกล่อง กด": ["— if it's a different box, press","— 若是不同箱子，请按"],
"➕ คนละกล่อง บันทึกเพิ่ม": ["➕ Different box, add","➕ 不同箱子，追加保存"],
"ตรวจป้ายกับกล่องแล้ว —": ["Checked label against box —","已核对标签与箱子 —"],
"เป็นคนละกล่องจริง": ["it really is a different box","确实是不同箱子"],
"ใช่ไหม? ถ้าเป็นกล่องเดิมกด ยกเลิก": ["right? If it's the same box press Cancel","对吗？若是同一箱请按取消"],
"📍 QR Location — หน้านี้ใช้รถแทน": ["📍 Location QR — this page uses trucks instead","📍 库位 QR — 本页改用车辆"],
"❌ ยังไม่ได้ใส่ชื่อผู้สแกน": ["❌ Scanner name not entered","❌ 尚未输入扫描人姓名"],
"❌ ยังไม่ได้เลือกรถ — ปิดกล้องแล้วเลือกรถก่อน": ["❌ No truck selected — close the camera and select a truck first","❌ 尚未选择车辆 — 请关闭相机先选择车辆"],
"(จะบันทึกขึ้นรถคันนี้)": ["(will be saved to this truck)","（将保存到此车）"],
"ยังไม่เลือกรถ": ["No truck selected","未选择车辆"],
"หมายเหตุ (ไม่บังคับ) เช่น เลขบิล / ลูกค้า": ["Note (optional) e.g. bill no. / customer","备注（非必填）例如 单号 / 客户"],
"💾 บันทึกขึ้น": ["💾 Save to","💾 保存到"],
"🚚 เลือกรถก่อนบันทึก": ["🚚 Select a truck before saving","🚚 保存前请选择车辆"],
"✔ ขึ้นรถ": ["✔ Loaded","✔ 已装车"],
"เหตุผลที่แก้": ["Reason for edit","修改原因"],
"ใส่เหตุผลที่แก้": ["Enter reason for edit","请输入修改原因"],
"แก้จำนวนแล้ว": ["Qty edited","数量已修改"],
"ลบรายการนี้ออก?": ["Delete this item?","删除此项目？"],
"(ยังไม่ได้ส่งขึ้นระบบ)": ["(not yet sent to the system)","（尚未上传到系统）"],
"ลบรายการขึ้นรถ?": ["Delete loading item?","删除装车项目？"],
"ใส่เหตุผลก่อนลบ": ["Enter a reason before deleting","删除前请输入原因"],
"รายการที่บันทึกไม่ได้ (งานนี้สแกนขายไปแล้ว) — ดูในรายการด้านล่าง": ["Items that couldn't be saved (already scanned for sale) — see the list below","无法保存的项目（已扫描销售）— 见下方列表"],
"ส่งข้อมูลนับงานขายไม่สำเร็จ:": ["Failed to send sales count data:","销售盘点数据发送失败："],
"พร้อมสแกน — เลือกรถ สแกน QR กล่องที่ขึ้นรถ แล้วกด บันทึกขึ้นรถ": ["Ready to scan — select a truck, scan the QR of boxes being loaded, then press Save as loaded","准备扫描 — 选择车辆，扫描装车箱子的 QR，然后按 保存装车"],
"ยังไม่มีของขึ้นรถคันนี้วันนี้": ["Nothing loaded on this truck today","今天此车尚未装货"],
"เลือกรถก่อน": ["Select a truck first","请先选择车辆"],
"➕ คนละกล่อง ส่งใหม่ (1/2)": ["➕ Different box, resend (1/2)","➕ 不同箱子，重新发送（1/2）"],
"✏️ แก้จาก": ["✏️ Edited from","✏️ 修改自"],
"📱 เครื่องอื่น": ["📱 Other device","📱 其他设备"],
"📋 ยอดขึ้นรถทุกคัน": ["📋 Loading totals for all trucks","📋 所有车辆装车合计"],
"ไม่มีของขึ้นรถวันนี้": ["Nothing loaded today","今天没有装车"],
"ทุกคัน": ["All trucks","所有车辆"],
"ไม่มีข้อมูลตามที่เลือก": ["No data for the selection","没有符合选择的数据"],
"แก้ไขโดย": ["Edited by","修改人"],
"แก้ไขเมื่อ": ["Edited at","修改时间"],
"รายการขึ้นรถ": ["Loading items","装车项目"],
"สรุปตามรถ": ["Summary by truck","按车辆汇总"],
"(ถ้ามี — แนบให้อัตโนมัติหลังสร้างพาเลท)": ["(if any — attached automatically after creating the pallet)","（如有 — 创建托盘后自动附加）"],
"กำลังแนบรูป…": ["Attaching photo…","正在附加照片…"],
"⏳ กำลังโหลด...": ["⏳ Loading...","⏳ 加载中..."],
"🟢 เชื่อมต่อเครื่องแม่แล้ว (": ["🟢 Connected to main device (","🟢 已连接主机（"],
"⚠️ เชื่อมต่อเครื่องแม่ไม่ได้ (": ["⚠️ Cannot connect to main device (","⚠️ 无法连接主机（"],
"ทำรายการไม่สำเร็จ": ["Operation failed","操作失败"],
"ยังไม่มีข้อมูลให้ Export": ["No data to export yet","尚无可导出的数据"],
"ไม่พบรายการที่กรองไว้": ["No items match the filter","未找到符合筛选的项目"],
"IP ปริ้น": ["Printer IP","打印机 IP"],
"🤖 Auto Report: ปิดอยู่": ["🤖 Auto Report: off","🤖 自动 Report：关闭"],
"กำลังผลิต": ["In production","生产中"],
"⚡ กำลัง Report ใน Kingdee...": ["⚡ Reporting in Kingdee...","⚡ 正在 Kingdee 中 Report..."],
"✅ ครบใน ERP (": ["✅ Complete in ERP (","✅ ERP 中已齐（"],
"📦 พร้อม Report (": ["📦 Ready to Report (","📦 可 Report（"],
"(รออีก": ["(wait another","（还需等"],
"⏰ ครบ 5 ชม. พร้อม Report เศษ (": ["⏰ 5 hours reached, ready to Report leftovers (","⏰ 已满 5 小时，可 Report 零头（"],
"⚠️ ไม่สำเร็จ:": ["⚠️ Failed:","⚠️ 失败："],
"เว็บ:": ["Web:","网页："],
"🚀 Report ทันที": ["🚀 Report now","🚀 立即 Report"],
"✅ Report เองแล้ว": ["✅ Reported manually","✅ 已手动 Report"],
"ยังไม่มีข้อมูลกำลังผลิต": ["No production data yet","尚无生产数据"],
"✅ สำเร็จ": ["✅ Success","✅ 成功"],
"⚠️ ไม่สำเร็จ": ["⚠️ Failed","⚠️ 失败"],
"ดึงยอด Scan จาก H9-barcode-record + แผนผลิต (ForecastPlans) + Standard packing + ยอด ERP Kingdee": ["Pulls Scan qty from H9-barcode-record + production plan (ForecastPlans) + Standard packing + Kingdee ERP qty","从 H9-barcode-record + 生产计划（ForecastPlans）+ Standard packing + Kingdee ERP 数量获取扫描数量"],
"🔄 รีเฟรชยอด Scan": ["🔄 Refresh Scan qty","🔄 刷新扫描数量"],
"กำลังผลิตวันนี้ (Orders)": ["In production today (Orders)","今日生产（Orders）"],
"รอเศษ 5 ชม.": ["Waiting 5 hrs for leftovers","零头等待 5 小时"],
"Report ไม่สำเร็จ": ["Report failed","Report 失败"],
"🖨️ IP เครื่องปริ้น:": ["🖨️ Printer IP:","🖨️ 打印机 IP："],
"🔌 เทสเชื่อมต่อ IP": ["🔌 Test IP connection","🔌 测试 IP 连接"],
"🏷️ เทสพิมพ์สติกเกอร์": ["🏷️ Test sticker print","🏷️ 测试打印标签"],
"วันที่ / กะ / Line": ["Date / Shift / Line","日期 / 班次 / 产线"],
"ค้างรอ": ["Pending","待处理"],
"สถานะ / จัดการ": ["Status / Actions","状态 / 操作"],
"กำลังโหลด...": ["Loading...","加载中..."],
"📜 ประวัติการ Report ย้อนหลัง (บันทึกลง Google Sheet แท็บ Report)": ["📜 Report history (saved to the Report tab of Google Sheet)","📜 Report 历史记录（保存在 Google Sheet 的 Report 标签页）"],
"สำเร็จ": ["Success","成功"],
"ไม่สำเร็จ": ["Failed","失败"],
"เชื่อมต่อสำเร็จ": ["Connected successfully","连接成功"],
"ส่งพิมพ์ทดสอบแล้ว": ["Test print sent","已发送测试打印"],
"ยืนยันสั่ง Report": ["Confirm Report","确认 Report"],
"ชิ้น ใน Kingdee และพิมพ์สติกเกอร์?": ["pcs in Kingdee and print stickers?","件到 Kingdee 并打印标签？"],
"⏳ กำลัง Report...": ["⏳ Reporting...","⏳ 正在 Report..."],
"สั่ง Report": ["Report","执行 Report"],
"เรียบร้อย": ["Done","完成"],
"กรอกเลขที่เอกสาร GDHB ที่ Report เองใน Kingdee (ถ้ามี):": ["Enter the GDHB document no. reported manually in Kingdee (if any):","输入在 Kingdee 手动 Report 的 GDHB 单号（如有）："],
"Report เองแล้ว (Manual)": ["Reported manually (Manual)","已手动 Report（Manual）"],
"บันทึก Manual เรียบร้อย": ["Manual entry saved","手动记录已保存"],
"โหลดสคริปต์ไม่สำเร็จ:": ["Failed to load script:","脚本加载失败："],
"🔒 เฉพาะผู้ดูแลระบบ (Admin)": ["🔒 Administrators only (Admin)","🔒 仅限系统管理员（Admin）"],
"กรุณากรอกรหัสผ่าน Admin เพื่อเข้าใช้งานหน้านี้": ["Please enter the Admin password to use this page","请输入管理员密码以使用此页面"],
"รหัสผ่านไม่ถูกต้อง": ["Incorrect password","密码错误"],
"เข้าสู่ระบบ": ["Log in","登录"],
"รูปแบบ QR เดิมต้องคั่นด้วย * 4 ส่วน: Mat*Lot*จำนวน*รันเลข": ["Original QR must have 4 parts separated by *: Mat*Lot*Qty*RunNo","原 QR 须以 * 分隔 4 段：Mat*Lot*数量*流水号"],
"ข้อมูลบางส่วนใน QR เดิมว่างเปล่า": ["Some data in the original QR is empty","原 QR 部分数据为空"],
"1. สแกนผูกงานเศษ": ["1. Scan to link leftovers","1. 扫描绑定零头"],
"3. ตรวจสอบ / ประวัติ": ["3. Check / History","3. 查询 / 历史"],
"● Google Sheet: เชื่อมต่อแล้ว": ["● Google Sheet: connected","● Google Sheet：已连接"],
"สแกนผูกข้อมูลงานเศษเข้ากับ QR เปล่า": ["Scan to link leftover data to a blank QR","扫描将零头数据绑定到空白 QR"],
"1. สแกน QR Code เปล่า": ["1. Scan blank QR Code","1. 扫描空白 QR Code"],
"📷 กล้อง": ["📷 Camera","📷 相机"],
"ดึง QR เปล่าที่พร้อมใช้ล่าสุด": ["Get the latest available blank QR","获取最新可用的空白 QR"],
"(Mat*Lot*จำนวน*รันเลข)": ["(Mat*Lot*Qty*RunNo)","（Mat*Lot*数量*流水号）"],
"+ เพิ่ม": ["+ Add","+ 添加"],
"รูปแบบใหม่: Mat*Lot*จำนวนใหม่*000X": ["New format: Mat*Lot*NewQty*000X","新格式：Mat*Lot*新数量*000X"],
"ผลลัพธ์ QR Code งานเศษ": ["Leftover QR Code result","零头 QR Code 结果"],
"สแกน QR เปล่า + QR งานเศษ แล้วกรอกจำนวนเพื่อบันทึก": ["Scan the blank QR + leftover QR, then enter the qty to save","扫描空白 QR + 零头 QR，然后输入数量保存"],
"ยังไม่มี QR เปล่าที่พร้อมใช้": ["No available blank QR yet","尚无可用的空白 QR"],
"เพิ่มผู้บันทึก \"": ["Add recorder \"","添加记录人“"],
"เพิ่มชื่อไม่สำเร็จ:": ["Failed to add name:","添加姓名失败："],
"QR เปล่านี้ถูกผูกแล้วกับ": ["This blank QR is already linked to","此空白 QR 已绑定到"],
"พร้อมใช้งาน": ["Available","可用"],
"ข้อมูลไม่ถูกต้อง": ["Invalid data","数据无效"],
"รันเลขเดิม:": ["Original run no.:","原流水号："],
"รูปแบบใหม่:": ["New format:","新格式："],
"กรุณาสแกนหรือกรอก QR Code เปล่า": ["Please scan or enter a blank QR Code","请扫描或输入空白 QR Code"],
"กรุณาสแกน QR งานเศษเดิมให้ถูกต้อง (Mat*Lot*จำนวน*รันเลข)": ["Please scan a valid original leftover QR (Mat*Lot*Qty*RunNo)","请正确扫描原零头 QR（Mat*Lot*数量*流水号）"],
"กรุณากรอกจำนวนที่เป็นเศษ (> 0)": ["Please enter the leftover qty (> 0)","请输入零头数量（> 0）"],
"กำลังบันทึก...": ["Saving...","正在保存..."],
"QR เปล่านี้ถูกใช้งานไปแล้ว": ["This blank QR is already used","此空白 QR 已被使用"],
"ยืนยันบันทึกทับข้อมูลเดิม": ["Confirm overwriting existing data","确认覆盖原数据"],
"บันทึกข้อมูลสำเร็จ!": ["Saved successfully!","保存成功！"],
"บันทึกไม่สำเร็จ:": ["Save failed:","保存失败："],
"บันทึกข้อมูล & รันเลข 000X": ["Save & run no. 000X","保存 & 流水号 000X"],
"ใช้สติกเกอร์ QR เปล่าใบเดิมได้เลย ไม่ต้องพิมพ์ใหม่!": ["Reuse the same blank QR sticker — no need to reprint!","可直接使用原空白 QR 标签，无需重新打印！"],
"QR เปล่า:": ["Blank QR:","空白 QR："],
"รันเลข Unique": ["Unique run no.","唯一流水号"],
"จำนวน (ดวง)": ["Qty (labels)","数量（张）"],
"ข้อความหัวสติกเกอร์": ["Sticker header text","标签抬头文字"],
"แสดงรหัสใต้ QR": ["Show code under QR","在 QR 下显示编码"],
"🖨️ สั่งพิมพ์สติกเกอร์": ["🖨️ Print stickers","🖨️ 打印标签"],
"สร้าง QR เปล่า": ["Create blank QR","创建空白 QR"],
"ดวง สำเร็จ!": ["labels created!","张，成功！"],
"สร้าง & บันทึกลง Google Sheet": ["Create & save to Google Sheet","创建并保存到 Google Sheet"],
"ตรวจสอบ QR เปล่า (ดึงข้อมูลจริงที่ผูกไว้)": ["Check blank QR (fetch linked data)","查询空白 QR（获取绑定的实际数据）"],
"ประวัติ QR เปล่าทั้งหมด": ["All blank QR history","全部空白 QR 历史"],
"🔄 รีเฟรช": ["🔄 Refresh","🔄 刷新"],
"ยังไม่ผูกข้อมูล (AVAILABLE)": ["Not linked (AVAILABLE)","未绑定（AVAILABLE）"],
"ข้อมูลที่ผูกกับ": ["Data linked to","绑定到"],
"ค้นหาไม่สำเร็จ:": ["Search failed:","搜索失败："],
"โหลดประวัติไม่สำเร็จ:": ["Failed to load history:","加载历史失败："],
"ดู QR": ["View QR","查看 QR"],
"QR Code เปล่า": ["Blank QR Code","空白 QR Code"],
"ข้อมูลที่ผูกไว้:": ["Linked data:","绑定数据："],
"🖨️ พิมพ์ดวงนี้": ["🖨️ Print this label","🖨️ 打印此张"],
"กรุณาเลือกรายการที่ต้องการพิมพ์": ["Please select items to print","请选择要打印的项目"],
"QR เปล่า (งานเศษ)": ["Blank QR (leftovers)","空白 QR（零头）"],
"ตั้งค่าเชื่อมต่อ Google Sheet (QR เปล่า / งานเศษ)": ["Google Sheet connection settings (blank QR / leftovers)","Google Sheet 连接设置（空白 QR / 零头）"],
"เชื่อมต่อสำเร็จ:": ["Connected:","连接成功："],
"ไม่พบฟังก์ชันกล้องในระบบ": ["Camera function not found","系统中未找到相机功能"],
"สแกนสำเร็จ!": ["Scanned!","扫描成功！"],
"พนักงาน": ["Staff","员工"],
"หัวหน้า": ["Supervisor","主管"],
"👤 กรุณาเข้าสู่ระบบด้วยชื่อในทะเบียน + PIN": ["👤 Please log in with your registered name + PIN","👤 请使用登记姓名 + PIN 登录"],
"… พิมพ์ค้นหาเพื่อดูเพิ่ม (": ["… type to search for more (","… 输入搜索查看更多（"],
"ไม่พบชื่อ — ติดต่อแอดมินให้เพิ่มชื่อ": ["Name not found — ask an admin to add it","未找到姓名 — 请联系管理员添加"],
"ผู้ใช้:": ["User:","用户："],
"เปลี่ยนผู้ใช้: เลือกชื่อแล้วใส่ PIN · เลิกงานแล้วกด \"จบงาน\" ให้คนถัดไปเข้าสู่ระบบเอง": ["Switch user: pick a name and enter PIN · after work press \"End work\" so the next person logs in","切换用户：选择姓名并输入 PIN · 下班后按“结束工作”，由下一位自行登录"],
"เลือกชื่อของตัวเอง แล้วใส่ PIN": ["Pick your own name, then enter PIN","选择自己的姓名，然后输入 PIN"],
"ยืนยัน PIN ใหม่": ["Confirm new PIN","确认新 PIN"],
"ตั้ง PIN ใหม่ (ตัวเลข 4–6 หลัก) — ใช้ครั้งแรก": ["Set a new PIN (4–6 digits) — first use","设置新 PIN（4–6 位数字）— 首次使用"],
"PIN ต้องเป็นตัวเลข 4–6 หลัก": ["PIN must be 4–6 digits","PIN 须为 4–6 位数字"],
"PIN ทั้งสองช่องไม่ตรงกัน": ["The two PINs don't match","两次输入的 PIN 不一致"],
"ยังไม่ได้ตั้ง PIN — ตั้ง PIN ของตัวเองก่อน": ["PIN not set — set your own PIN first","尚未设置 PIN — 请先设置自己的 PIN"],
"👋 สวัสดี": ["👋 Hello","👋 你好"],
"👥 ผู้ใช้": ["👥 Users","👥 用户"],
"📥 นำเข้าชื่อ": ["📥 Import names","📥 导入姓名"],
"📊 สถิติ": ["📊 Stats","📊 统计"],
"🔐 บังคับล็อกอิน: เปิดอยู่": ["🔐 Required login: on","🔐 强制登录：开启"],
"🔓 บังคับล็อกอิน: ปิดอยู่": ["🔓 Required login: off","🔓 强制登录：关闭"],
"ทุกคนต้องเลือกชื่อ + ใส่ PIN ก่อนใช้แอป · เซิร์ฟเวอร์ไม่รับการบันทึกจากคนที่ไม่ได้ล็อกอิน": ["Everyone must pick a name + enter PIN before using the app · the server rejects saves from people not logged in","所有人使用应用前须选择姓名 + 输入 PIN · 服务器不接受未登录者的保存"],
"ตอนนี้ยังพิมพ์ชื่อเองได้ · เพิ่ม/นำเข้าผู้ใช้ให้ครบ และมีแอดมินอย่างน้อย 1 คน แล้วค่อยเปิด": ["Names can still be typed freely now · add/import all users and have at least 1 admin before turning it on","目前仍可自行输入姓名 · 请先添加/导入所有用户并至少有 1 名管理员再开启"],
"เปิดบังคับ": ["Turn on","开启强制"],
"＋ เพิ่มผู้ใช้": ["＋ Add user","＋ 添加用户"],
"คน · ใช้งาน": ["people · active","人 · 启用"],
"· ยังไม่ตั้ง PIN": ["· PIN not set","· 未设置 PIN"],
"ยังไม่ตั้ง PIN": ["PIN not set","未设置 PIN"],
"ยังไม่มีผู้ใช้ — กด \"＋ เพิ่มผู้ใช้\" หรือแท็บ \"📥 นำเข้าชื่อ\"": ["No users yet — press \"＋ Add user\" or the \"📥 Import names\" tab","尚无用户 — 按“＋ 添加用户”或“📥 导入姓名”标签页"],
"✏️ แก้ผู้ใช้": ["✏️ Edit user","✏️ 编辑用户"],
"สิทธิ์": ["Role","权限"],
"PIN (เว้นว่าง = ให้ตั้งเองตอนเข้าครั้งแรก)": ["PIN (blank = user sets it at first login)","PIN（留空 = 首次登录时自行设置）"],
"PIN ใหม่ (เว้นว่าง = ไม่เปลี่ยน)": ["New PIN (blank = no change)","新 PIN（留空 = 不更改）"],
"รีเซ็ต PIN (ให้ผู้ใช้ตั้งใหม่ตอนเข้าสู่ระบบครั้งถัดไป)": ["Reset PIN (user sets a new one at next login)","重置 PIN（用户下次登录时重新设置）"],
"สิทธิ์: พนักงาน/หัวหน้า = ใช้งานปกติ · แอดมิน = เข้าโหมดแอดมินอัตโนมัติเมื่อล็อกอิน + จัดการผู้ใช้": ["Role: Staff/Supervisor = normal use · Admin = admin mode automatically on login + manage users","权限：员工/主管 = 正常使用 · 管理员 = 登录自动进入管理员模式 + 管理用户"],
"กำลังโหลดชื่อที่เคยใช้ในระบบ…": ["Loading names used in the system…","正在加载系统中用过的姓名…"],
"ชื่อที่เคยสแกน/นับในระบบแต่ยังไม่อยู่ในทะเบียน": ["Names that scanned/counted in the system but aren't registered","在系统中扫描/盘点过但尚未登记的姓名"],
"ชื่อ · นำเข้าเป็น \"พนักงาน\" ยังไม่มี PIN (ตั้งเองตอนเข้าสู่ระบบครั้งแรก) · ชื่อทดสอบ/ชื่อพิมพ์ผิดไม่ต้องติ๊ก": ["names · imported as \"Staff\" without PIN (set at first login) · don't tick test names/typos","个姓名 · 以“员工”导入，无 PIN（首次登录时设置）· 测试姓名/拼错的姓名不要勾选"],
"📥 นำเข้าที่เลือก": ["📥 Import selected","📥 导入所选"],
"ไม่มีชื่อใหม่ให้นำเข้า": ["No new names to import","没有可导入的新姓名"],
"ดูสถิติ": ["View stats","查看统计"],
"นับตามวันที่ในปฏิทิน (00:00–23:59) · สแกนเข้า = รายการที่บันทึกเข้า Location · นับสต๊อก = รายการที่สแกนในรอบนับ": ["Counted by calendar date (00:00–23:59) · Scan in = items saved into a Location · Stock count = items scanned in a count round","按日历日期统计（00:00–23:59）· 扫描入库 = 保存到库位的项目 · 盘点 = 盘点轮次中扫描的项目"],
"กำลังคำนวณ…": ["Calculating…","正在计算…"],
"🔐 เปิดบังคับล็อกอินแล้ว": ["🔐 Required login turned on","🔐 已开启强制登录"],
"ปิดบังคับล็อกอินแล้ว": ["Required login turned off","已关闭强制登录"],
"เปิดบังคับล็อกอิน?": ["Turn on required login?","开启强制登录？"],
"ทุกเครื่องจะต้องเลือกชื่อ + ใส่ PIN ก่อนใช้แอป (รวมเครื่องนี้ — ล็อกอินด้วยชื่อแอดมินของคุณ)": ["Every device must pick a name + enter PIN before using the app (including this one — log in with your admin name)","所有设备使用应用前都须选择姓名 + 输入 PIN（包括本机 — 请用你的管理员姓名登录）"],
"เปลี่ยนชื่อแล้ว PIN เดิมจะใช้ไม่ได้ ผู้ใช้ต้องตั้ง PIN ใหม่ตอนเข้าสู่ระบบ — ตกลง?": ["After renaming, the old PIN won't work; the user must set a new PIN at login — OK?","改名后原 PIN 将失效，用户登录时须设置新 PIN — 确定？"],
"บันทึกผู้ใช้": ["Save user","保存用户"],
"ลบผู้ใช้": ["Delete user","删除用户"],
"(ประวัติงานที่เคยบันทึกไว้ไม่หาย · ถ้าแค่หยุดใช้ชั่วคราว ให้ปิดใช้งานแทน)": ["(past work history is kept · if only pausing, deactivate instead)","（已保存的工作记录不会丢失 · 若只是暂停使用，请改为停用）"],
"ยังไม่ได้เลือกชื่อ": ["No name selected","尚未选择姓名"],
"กำลังนำเข้า…": ["Importing…","正在导入…"],
"นำเข้า": ["Import","导入"],
"ไม่มีจริงแล้ว — เลือกไม่ได้": ["No longer exists — can't select","已不存在 — 无法选择"],
"โหมดแอดมิน": ["Admin mode","管理员模式"],
"กรองรหัส / Lot / ชื่อ": ["Filter code / Lot / name","筛选 编码 / Lot / 名称"],
"พิมพ์หมายเหตุ": ["Type a note","输入备注"],
"ใส่หมายเหตุ (ถ้ามี)": ["Enter a note (if any)","输入备注（如有）"],
"พิมพ์หมายเหตุ (อื่นๆ)": ["Type a note (other)","输入备注（其他）"],
"ชื่อม้วน / พาร์ท (ไม่บังคับ)": ["Coil / part name (optional)","卷料 / 零件名称（非必填）"],
"จำนวนจริง (ถ้ารู้)": ["Actual qty (if known)","实际数量（如知道）"],
"รายละเอียดอื่น เช่น ปลายทาง (ถ้ามี)": ["Other details e.g. destination (if any)","其他详情 例如 目的地（如有）"],
"รายละเอียด (ถ้ามี)": ["Details (if any)","详情（如有）"],
"Location (เช่น CO-01)": ["Location (e.g. CO-01)","库位（例如 CO-01）"],
"ค้นหา รหัส / ชื่อ / Spec / Lot (พิมพ์บางส่วนได้)": ["Search code / name / Spec / Lot (partial OK)","搜索 编码 / 名称 / Spec / Lot（可输入部分）"],
"รหัส*ล็อต*จำนวน*แพ็ค": ["Code*Lot*Qty*Pack","编码*批次*数量*包装"],
"พิมพ์หมายเหตุเพิ่มเติม (ถ้ามี)": ["Type additional notes (if any)","输入补充备注（如有）"],
"คีเวิร์ดค้นหาพาร์ท": ["Part search keywords","零件搜索关键词"],
"เช่น กล่องเทา, กล่องใหญ่": ["e.g. grey box, big box","例如 灰箱, 大箱"],
"🔍 สแกน / พิมพ์ รหัส · ชื่อ · Spec · Location": ["🔍 Scan / type code · name · Spec · Location","🔍 扫描 / 输入 编码 · 名称 · Spec · 库位"],
"เปิดกล้องสแกนป้ายของหรือป้ายช่อง": ["Open camera to scan a goods label or bin label","打开相机扫描货物标签或库位标签"],
"ชิ้น/กล่อง": ["pcs/box","件/箱"],
"โหลดผังใหม่เองทุก 30 วินาที (เฉพาะตอนเปิดหน้าผังอยู่)": ["Reloads the map every 30 seconds (only while the map page is open)","每 30 秒自动重新加载布局（仅在布局页打开时）"],
"แสดงลูกศร 10 Action ล่าสุด (บันทึก / ย้าย / แก้ยอด / ลบ)": ["Show arrows for the last 10 actions (save / move / edit qty / delete)","显示最近 10 个操作的箭头（保存 / 移动 / 修改数量 / 删除）"],
"ใส่ความสูงช่อง / กำหนดคลังของช่อง (เลือกทีละหลายช่อง) · หาช่องว่างที่สูงพอ": ["Set bin height / assign bin warehouse (select many bins) · find tall-enough empty bins","设置库位高度 / 指定库位仓库（可多选）· 查找足够高的空库位"],
"🔍 ค้นหาของ: Lot / รหัส / ชื่อ / Location (พิมพ์บางส่วนได้)": ["🔍 Find goods: Lot / code / name / Location (partial OK)","🔍 查找货物：Lot / 编码 / 名称 / 库位（可输入部分）"],
"กล่องนี้สแกนเข้าโดยไม่มี Lot — ระบบเติม Lot ให้จาก Kingdee เพราะช่อง รหัส และยอดตรงกัน": ["This box was scanned in without Lot — the Lot was filled from Kingdee because bin, code and qty match","此箱扫描入库时无 Lot — 因库位、编码和数量一致，系统从 Kingdee 补填了 Lot"],
"ย้อน 1 รายการ (←)": ["Back 1 item (←)","后退 1 项（←）"],
"ไปต่อ 1 รายการ (→)": ["Forward 1 item (→)","前进 1 项（→）"],
"รูปก่อนหน้า": ["Previous photo","上一张照片"],
"รูปถัดไป": ["Next photo","下一张照片"],
"ข้อความบนรูป เช่น ชั้น 2 ใกล้เสา · พาเลทที่วง": ["Text on photo e.g. level 2 near the pillar · circled pallet","照片文字 例如 2 层靠柱子 · 圈出的托盘"],
"เหตุผล (ไม่บังคับ) เช่น แปะผิดกอง / ไม่ได้ใช้ป้ายนี้": ["Reason (optional) e.g. wrong pallet / label not used","原因（非必填）例如 贴错托盘 / 未使用此标签"],
"— ใส่รหัสแอดมิน": ["— enter admin code","— 输入管理员密码"],
"สแกนป้ายที่แปะ (ต่อเนื่อง)": ["Scan attached labels (continuous)","扫描已贴标签（连续）"],
"แตะเพื่อเอาออกจากรายการ": ["Tap to remove from list","点击从列表移除"],
"สแกน / พิมพ์เลขป้าย หรือ 0001-0020": ["Scan / type label no. or 0001-0020","扫描 / 输入标签号 或 0001-0020"],
"สแกนด้วยกล้อง (ต่อเนื่อง)": ["Scan with camera (continuous)","用相机扫描（连续）"],
"เหตุผล (ไม่บังคับ) เช่น ป้ายไม่ได้ใช้ / กองไม่มีของ": ["Reason (optional) e.g. label unused / pallet empty","原因（非必填）例如 标签未用 / 托盘无货"],
"หรือพิมพ์ชื่อแผนกใหม่": ["or type a new department name","或输入新部门名称"],
"เรียงลำดับ": ["Sort","排序"],
"พาร์ทลูกค้า = คลัง CK003 Customer Supplied": ["Customer parts = warehouse CK003 Customer Supplied","客供零件 = 仓库 CK003 Customer Supplied"],
"สแกน QR ของที่จะออก / พิมพ์รหัสสินค้า แล้วกด Enter": ["Scan the QR of outgoing goods / type the item code, then press Enter","扫描出库货物 QR / 输入物料编码，然后按 Enter"],
"ยกเลิกรายการนี้": ["Cancel this item","取消此项目"],
"หมายเหตุ (เช่น เลขใบส่งของ / ทะเบียนรถ)": ["Note (e.g. delivery note no. / plate no.)","备注（例如 送货单号 / 车牌号）"],
"10 หรือ 5%": ["10 or 5%","10 或 5%"],
"เช่น A, H9": ["e.g. A, H9","例如 A, H9"],
"ยกเลิกการสุ่มช่องนี้": ["Cancel spot check for this bin","取消抽查此库位"],
"พิมพ์รหัสช่อง / แถว / โซน คั่นด้วย , เช่น CA-01-03A, CB-02": ["Type bin / row / zone codes separated by , e.g. CA-01-03A, CB-02","输入库位 / 行 / 区域编码，用 , 分隔，例如 CA-01-03A, CB-02"],
"แตะเพื่อกลับมานับ": ["Tap to count again","点击恢复盘点"],
"Excel สำหรับตรวจ (ไม่ใช่ไฟล์นำเข้า Kingdee)": ["Excel for review (not a Kingdee import file)","用于检查的 Excel（不是 Kingdee 导入文件）"],
"เช่น นับผิดช่อง / ยอดผิดชัดเจน": ["e.g. counted wrong bin / clearly wrong qty","例如 盘错库位 / 数量明显错误"],
"เช่น ตรวจนับซ้ำแล้ว ยอดจริง / กรอกผิด": ["e.g. recounted, actual qty / typo","例如 已复盘的实际数量 / 填错"],
"เช่น CP-02-01A": ["e.g. CP-02-01A","例如 CP-02-01A"],
"ยอดที่ Kingdee จ่ายตรงกับกล่องในผัง → ระบบเอากล่องออกจากผังให้อัตโนมัติ": ["Kingdee issue qty matches a box on the map → the system removes the box from the map automatically","Kingdee 出库数量与布局中的箱子一致 → 系统自动从布局移出该箱"],
"สแกน QR หรือกด ⌨ พิมพ์ รหัส / ชื่อ / Spec": ["Scan QR or press ⌨ to type code / name / Spec","扫描 QR 或按 ⌨ 输入 编码 / 名称 / Spec"],
"เช่น 24 หรือ 10×24+5": ["e.g. 24 or 10×24+5","例如 24 或 10×24+5"],
"EA / kg / กล่อง": ["EA / kg / box","EA / kg / 箱"],
"เช่น นับจริงไม่ตรงป้าย": ["e.g. actual count differs from label","例如 实际数量与标签不符"],
"เช่น สแกนผิดคัน / ไม่ได้ขึ้นรถจริง": ["e.g. scanned to wrong truck / not actually loaded","例如 扫错车辆 / 实际未装车"],
"สแกน / พิมพ์เลขพาเลท เช่น": ["Scan / type pallet no. e.g.","扫描 / 输入托盘号 例如"],
"ค้นหา MO / รุ่น / Line...": ["Search MO / model / Line...","搜索 MO / 型号 / 产线..."],
"ค้นหา MO / รุ่น / GDHB...": ["Search MO / model / GDHB...","搜索 MO / 型号 / GDHB..."],
"รหัสผ่าน Admin": ["Admin password","管理员密码"],
"สแกน หรือพิมพ์ BLK-...": ["Scan or type BLK-...","扫描或输入 BLK-..."],
"เช่น 6001ZZ00105*2026121202*16*0004": ["e.g. 6001ZZ00105*2026121202*16*0004","例如 6001ZZ00105*2026121202*16*0004"],
"กรอกจำนวนเศษ": ["Enter leftover qty","输入零头数量"],
"ชื่อผู้บันทึกใหม่...": ["New recorder name...","新记录人姓名..."],
"เช่น Line 1": ["e.g. Line 1","例如 Line 1"],
"สแกน QR เปล่า หรือพิมพ์ BLK-...": ["Scan blank QR or type BLK-...","扫描空白 QR 或输入 BLK-..."],
"🔍 ค้นหาชื่อ / รหัสพนักงาน": ["🔍 Search name / employee ID","🔍 搜索姓名 / 工号"],
"🔍 ค้นหาชื่อ": ["🔍 Search name","🔍 搜索姓名"],
"2. สร้าง & พิมพ์ QR เปล่า 🔒": ["2. Create & print blank QR 🔒","2. 创建并打印空白 QR 🔒"],
"สร้าง & พิมพ์ QR Code เปล่า (1 ดวงต่อ 1 หน้า)": ["Create & print blank QR Codes (1 label per page)","创建并打印空白 QR Code（每页 1 张）"],
"บันทึก & ทดสอบ": ["Save & test","保存并测试"],
"สถานะ & การพิมพ์": ["Status & printing","状态 & 打印"],
"🏭 Report ผลผลิต (Production Report) & พิมพ์บาร์โค้ดพาเลท": ["🏭 Production Report & pallet barcode printing","🏭 生产 Report（Production Report）& 打印托盘条码"],
"📦 Order ที่กำลังผลิต & สถานะ Report ราย Order": ["📦 Orders in production & Report status per Order","📦 生产中的 Order & 各 Order 的 Report 状态"],
"🖥️ เครื่องแม่ (Helper URL):": ["🖥️ Main device (Helper URL):","🖥️ 主机（Helper URL）："],
"+ เพิ่มช่วง": ["+ Add range","+ 添加时间段"],
"ครบทุกช่อง": ["all bins done","全部库位完成"],
"เหลือเวลางาน": ["work time left","剩余工作时间"],
"ตรงกัน (จบ)": ["Matched (done)","一致（完成）"],
"ตรง Kingdee (จบ)": ["match Kingdee (done)","与 Kingdee 一致（完成）"],
"ตรง (จบ)": ["matched (done)","一致（完成）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"Kingdee จริง": ["Kingdee (strict)","Kingdee（严格）"],
"Kingdee จริง (เข้มงวด)": ["Kingdee strict","严格按 Kingdee"],
"ทุกช่องเทียบยอดนับกับยอด Kingdee ล่าสุดจริง ๆ · ตรงถึงขึ้นเขียว · 📌 ยึดยอด = เลือกครั้งที่นับไปเทียบ Kingdee (ไม่ปิดช่องให้เอง)": ["Every bin compares its count with the latest Kingdee qty · green only when it matches · 📌 Pin = choose which count to compare with Kingdee (doesn't close the bin by itself)","每个库位用盘点数量对比最新 Kingdee 数量 · 一致才变绿 · 📌 采用 = 选择用哪次盘点对比 Kingdee（不会自动关闭库位）"],
"ไปเทียบกับยอด Kingdee (โหมด Kingdee จริง: ตรงถึงจะขึ้นเขียว)": ["to compare with Kingdee qty (Kingdee strict mode: green only when it matches)","对比 Kingdee 数量（严格模式：一致才变绿）"],
"📌 ยึดครั้งที่": ["📌 Pinned count #","📌 采用第"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📍 Kingdee รวม": ["📍 Kingdee total","📍 Kingdee 合计"],
"Kingdee บอกว่าอยู่": ["Kingdee says it's in","Kingdee 显示位于"],
"Kingdee บอกว่า Lot นี้อยู่": ["Kingdee says this Lot is in","Kingdee 显示此 Lot 位于"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"(รวม Public area)": ["(incl. Public area)","（含 Public area）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"คลัง Kingdee (ตาม Material code)": ["Kingdee warehouse (by Material code)","Kingdee 仓库（按物料编码）"],
"— ไม่มีใน Kingdee": ["— not in Kingdee","— Kingdee 中没有"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"Kingdee ไม่มียอด (0)": ["No stock in Kingdee (0)","Kingdee 无库存 (0)"],
"ไม่มียอดคงเหลือ": ["no stock on hand","无现存量"],
"ของรหัสนี้ (On-hand = 0 · ไม่อยู่ในไฟล์ยอด Kingdee) — มีในรายการพาร์ท (BOM / Material Planner)": ["for this code (On-hand = 0 · not in the Kingdee stock file) — listed in the parts list (BOM / Material Planner)","此编码 (现存量 = 0 · 不在 Kingdee 库存文件中) — 存在于物料清单 (BOM / Material Planner)"],
"⚠ โอนแล้ว": ["⚠ Transferred","⚠ 已转入"],
"แล้วหยุด:": ["then stopped:","后停止："],
"กด \"ดูตัวอย่าง\" เพื่อโอนช่องที่เหลือต่อ (ช่องที่โอนแล้วไม่ซ้ำ)": ["Press \"Preview\" to continue with the remaining bins (already transferred bins are not repeated)","按“预览”继续转入其余库位（已转入的不会重复）"],
// แท็บ Kingdee: Kingdee อย่างเดียว
"Kingdee + ผังแอป": ["Kingdee + app map", "Kingdee + 应用库位图"],
"📦 Kingdee อย่างเดียว": ["📦 Kingdee only", "📦 仅 Kingdee"],
"มีของ / ว่าง": ["Stocked / empty", "有货 / 空"],
"แสดงเฉพาะข้อมูล Kingdee — ซ่อนข้อมูลจากผังแอปแล้ว": ["Showing Kingdee data only — app map data hidden", "仅显示 Kingdee 数据 — 已隐藏应用库位图数据"],
"แสดงข้อมูลผังแอปเทียบกับ Kingdee แล้ว": ["Showing app map data compared with Kingdee", "已显示应用库位图与 Kingdee 的对比"],
"· 📦 ไม่แสดงข้อมูลจากผังแอป": ["· 📦 App map data hidden", "· 📦 不显示应用库位图数据"],
"ใช้แล้ว = มีของใน Kingdee · ไม่นับ Public area": ["Used = has stock in Kingdee · Public area not counted", "已用 = Kingdee 有货 · 不含 Public area"],
"เช็คจากยอด Kingdee อย่างเดียว": ["Checked against Kingdee stock only", "仅按 Kingdee 库存检查"],
"ตัวเลขในช่อง = จำนวนรายการใน Kingdee (ถ้ามากกว่า 1) · แตะช่องเพื่อดูยอด Kingdee": ["Number in a bin = items in Kingdee (if more than 1) · tap a bin to see Kingdee stock", "库位数字 = Kingdee 中的项目数（大于 1 时）· 点击库位查看 Kingdee 库存"],
"— ยอดจาก Kingdee อย่างเดียว (ซ่อนข้อมูลจากผังแอป)": ["— Kingdee stock only (app map data hidden)", "— 仅 Kingdee 库存（已隐藏应用库位图数据）"],
"Kingdee ไม่มีของในช่องนี้": ["Kingdee has no stock in this bin", "Kingdee 此库位无货"],
"📥📤 ประวัติรับเข้า / จ่ายออก (Kingdee)": ["📥📤 In / out history (Kingdee)", "📥📤 入库 / 出库记录 (Kingdee)"],
"ยังไม่มีประวัติรับเข้า / จ่ายออกของช่องนี้ใน Kingdee": ["No in / out history for this bin in Kingdee yet", "此库位在 Kingdee 暂无入库 / 出库记录"],
"ทำผ่าน": ["Done via", "操作途径"],
"มีคนสแกนรหัสนี้ที่ช่องนี้ในแอปวันเดียวกัน": ["Someone scanned this code at this bin in the app on the same day", "同日有人在应用中于此库位扫描过此编码"],
"ทำใน Kingdee โดยตรง ไม่มีการสแกนในแอปวันเดียวกัน": ["Done directly in Kingdee, no app scan on the same day", "直接在 Kingdee 操作，同日应用中无扫描"],
"งานของฉัน": ["My tasks", "我的任务"],
"ผลนับเป็น KPI รายคน จึงต้องยืนยันตัวด้วย PIN ก่อนเริ่มนับ": ["Counts are scored as individual KPI, so sign in with your PIN before counting", "盘点结果计入个人 KPI，请先用 PIN 登录再开始盘点"],
"เข้าสู่ระบบด้วย PIN เพื่อดู KPI ของตัวเอง": ["Sign in with your PIN to see your own KPI", "用 PIN 登录以查看自己的 KPI"],
"เข้าสู่ระบบด้วย PIN": ["Sign in with PIN", "用 PIN 登录"],
"กำลังโหลดงาน…": ["Loading tasks…", "正在加载任务…"],
"ยังไม่ได้เปิด Cycle count ให้คลังไหน": ["Cycle count is not turned on for any warehouse", "尚未为任何仓库开启循环盘点"],
"แอดมินเปิดได้ที่แท็บ \"ตั้งค่า\" (กดปุ่ม 🔒 เข้าโหมดแอดมินก่อน)": ["An admin can turn it on in the \"Settings\" tab (press 🔒 to enter admin mode first)", "管理员可在“设置”标签开启（先按 🔒 进入管理员模式）"],
"วันนี้เป็นวันหยุด ไม่มีงานนับ": ["Today is a day off, no counting tasks", "今天休息，没有盘点任务"],
"วันนี้ไม่มีงานนับของคุณ": ["You have no counting tasks today", "您今天没有盘点任务"],
"งานแจกหลัง 08:00 ของวันทำงาน ให้ผู้รับผิดชอบคลังที่เปิดไว้": ["Tasks are assigned after 08:00 on working days to the people responsible for the warehouses turned on", "工作日 08:00 后自动分配给已开启仓库的负责人"],
"รอระบุสาเหตุ": ["Cause needed", "待填写原因"],
"เลยกำหนด": ["Overdue", "已逾期"],
"สแกนหรือพิมพ์ ช่อง · รหัส · Lot": ["Scan or type bin · code · Lot", "扫描或输入 库位 · 编码 · Lot"],
"(แสดงงานที่โหลดไว้ล่าสุด)": ["(showing the last loaded tasks)", "（显示上次加载的任务）"],
"ยอดไม่ตรง ระบุสาเหตุ": ["Mismatch, give the cause", "数量不符，请填写原因"],
"ไม่พบรายการที่ค้นหา": ["No matching items", "未找到匹配项"],
"นับแล้ววันนี้": ["Counted today", "今日已盘"],
"ไม่พบของในช่องนี้?": ["Nothing in this bin?", "此库位没有货？"],
"บันทึกว่านับได้ 0": ["Save the count as 0", "将盘点数记为 0"],
"บันทึก 0": ["Save 0", "保存 0"],
"ไม่พบของในช่อง": ["Nothing in the bin", "库位无货"],
"ครั้งแรกนับได้": ["First count was", "第一次盘点为"],
"ยังไม่ตรงกับระบบ นับใหม่อีกครั้งให้ครบทุก Lot": ["does not match the system. Count again, all Lots", "与系统不符，请重新盘点所有 Lot"],
"ยอดที่นับได้ เช่น 500*3+120": ["Counted qty, e.g. 500*3+120", "盘点数，如 500*3+120"],
"ยอดที่นับได้": ["Counted qty", "盘点数"],
"ไม่ระบุช่อง": ["No bin", "无库位"],
"นับซ้ำ": ["Recount", "复盘"],
"— เลือกสาเหตุ —": ["— Select cause —", "— 选择原因 —"],
"จ่ายของแล้ว ยังไม่ตัดใน Kingdee": ["Issued, not yet deducted in Kingdee", "已发料，Kingdee 未扣账"],
"รับของแล้ว ยังไม่ลงใน Kingdee": ["Received, not yet posted in Kingdee", "已收货，Kingdee 未入账"],
"ของอยู่ผิดช่อง": ["Goods in the wrong bin", "货放错库位"],
"จำนวนบนป้ายไม่ตรงกับของจริง": ["Label qty differs from actual", "标签数量与实物不符"],
"รหัสหรือ Lot ผิด": ["Wrong code or Lot", "编码或 Lot 错误"],
"ของเสีย / ของหาย": ["Defective / missing", "不良 / 丢失"],
"ยังหาสาเหตุไม่พบ": ["Cause not found yet", "尚未找到原因"],
"บันทึกสาเหตุแล้ว": ["Cause saved", "原因已保存"],
"บันทึกสาเหตุ": ["Save cause", "保存原因"],
"ใส่ตัวเลข หรือสูตรเช่น 500*3+120": ["Enter a number or a sum such as 500*3+120", "请输入数字或算式，如 500*3+120"],
"ยอดไม่ตรง นับซ้ำอีกครั้ง": ["Mismatch, count again", "数量不符，请再盘一次"],
"ยอดไม่ตรง เลือกสาเหตุ": ["Mismatch, select a cause", "数量不符，请选择原因"],
"ยอดที่พิมพ์ยังอยู่ กดบันทึกอีกครั้ง": ["your number is kept, press Save again", "已保留输入的数字，请再按保存"],
"เลือกสาเหตุก่อน": ["Select a cause first", "请先选择原因"],
"KPI ของฉัน": ["My KPI", "我的 KPI"],
"รายคลัง": ["By warehouse", "按仓库"],
"ผู้รับผิดชอบ": ["Responsible", "负责人"],
"คะแนนเต็ม 100 =": ["Full score 100 =", "满分 100 ="],
"เกรด": ["Grade", "等级"],
"คะแนน": ["Score", "得分"],
"นับตรงเวลา": ["On-time count", "按时盘点"],
"ยอดตรง": ["Qty match", "数量相符"],
"ปิดสาเหตุทัน": ["Causes closed in time", "按时填写原因"],
"ค้างเลยกำหนด": ["Overdue", "逾期未盘"],
"รอสาเหตุ": ["Cause needed", "待填原因"],
"ยกเว้นงาน (ลา)": ["Excuse tasks (leave)", "豁免任务（请假）"],
"เดือนนี้ยังไม่มีงานนับ": ["No counting tasks this month", "本月暂无盘点任务"],
"D ต่ำกว่า 70": ["D below 70", "D 低于 70"],
"นับเสร็จภายในวันครบกำหนด (วันเริ่ม 08:00)": ["counted by the due day (day starts at 08:00)", "在到期日内完成（每天 08:00 开始）"],
"ตรงกับ Kingdee ในครั้งแรกหรือนับซ้ำ": ["matches Kingdee on the first count or the recount", "首次或复盘与 Kingdee 相符"],
"ระบุสาเหตุภายใน": ["cause given within", "原因填写期限"],
"ถ้าไม่มีรายการต่างได้คะแนนเต็มข้อนี้": ["full points here when there is no mismatch", "无差异则此项满分"],
"งานที่ยังไม่ถึงกำหนดและงานที่ยกเว้นไม่คิดคะแนน": ["tasks not yet due and excused tasks are not scored", "未到期及豁免的任务不计分"],
"คลังและผู้รับผิดชอบ": ["Warehouses and people responsible", "仓库与负责人"],
"เปิดคลัง เลือกผู้รับผิดชอบ และจำนวนวันทำงานที่ต้องนับให้ครบทั้งคลัง · มีหลายคน งานแบ่งเท่ากัน": ["Turn on a warehouse, choose who is responsible and in how many working days the whole warehouse must be counted · tasks are split equally between several people", "开启仓库，选择负责人及盘完全仓所需的工作日数 · 多人时任务平均分配"],
"ครบใน (วันทำงาน)": ["Full count in (working days)", "盘完周期（工作日）"],
"ต่อวัน": ["Per day", "每天"],
"คนละ": ["each", "每人"],
"เลือกคน": ["Choose people", "选择人员"],
"เกณฑ์คะแนนและวันทำงาน": ["Scoring rules and working days", "评分规则与工作日"],
"ต่างได้ไม่เกิน % (นับชิ้น)": ["Allowed difference % (pieces)", "允许差异 %（计件）"],
"ต่างได้ไม่เกิน % (ชั่งน้ำหนัก/วัดความยาว)": ["Allowed difference % (weight/length)", "允许差异 %（重量/长度）"],
"วันหยุดบริษัท (บรรทัดละวัน เช่น 2027-01-01)": ["Company holidays (one per line, e.g. 2027-01-01)", "公司假日（每行一个，如 2027-01-01）"],
"รายการใหม่แจกทันทีหลังบันทึก ถ้าเลยเที่ยงแล้วครบกำหนดวันทำงานถัดไป": ["New tasks are assigned right after saving; after noon they are due the next working day", "保存后立即分配新任务，中午以后分配的于下一工作日到期"],
"ดู QR ใบสั่งผลิต": ["Show production order QR", "查看生产订单二维码"],
"สร้าง QR ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่": ["Could not create the QR. Check the internet and try again", "无法生成二维码，请检查网络后重试"],
"แอดมิน: เปิดคลังและเลือกผู้รับผิดชอบ": ["Admin: turn on warehouses and choose who is responsible", "管理员：开启仓库并选择负责人"],
"ยังไม่อยู่ในทะเบียนผู้ใช้ ให้แอดมินเพิ่มที่ ☰ → จัดการผู้ใช้": ["is not in the user list yet. Ask an admin to add it in ☰ → Manage users", "尚未在用户名单中，请管理员在 ☰ → 用户管理 中添加"],
"มอบหมายคลัง": ["Assign warehouses", "分配仓库"],
"แอดมินเลือกได้ว่าใครดูคลังอะไร": ["An admin can choose who looks after which warehouse", "管理员可选择谁负责哪个仓库"],
"ใครดูคลังอะไร": ["Who looks after which warehouse", "谁负责哪个仓库"],
"กดที่ช่องคลังเพื่อเลือกคลังให้แต่ละคน แล้วกดบันทึกด้านล่าง": ["Press the warehouse cell to choose warehouses for each person, then press Save below", "点击仓库栏为每人选择仓库，然后按下方保存"],
"คลังที่ดูแล": ["Warehouses", "负责仓库"],
"นับต่อวัน": ["Counts per day", "每日盘点"],
"เลือกคลัง": ["Choose warehouses", "选择仓库"],
"(ยังไม่เปิดนับ)": ["(counting off)", "（未开启盘点）"],
"เลือกคลังให้คนแรกแล้วระบบเปิดนับให้เลย · มีหลายคน งานแบ่งเท่ากัน": ["Counting turns on when a warehouse gets its first person · tasks are split equally between several people", "仓库有了第一位负责人后自动开启盘点 · 多人时任务平均分配"],
"ตามรหัส": ["By code", "按编码"],
"ตามใบสั่งผลิต": ["By production order", "按生产订单"],
"1 กลุ่ม = 1 ใบสั่งผลิต ใบล่าสุดก่อน": ["1 group = 1 production order, newest first", "1 组 = 1 张生产订单，最新在前"],
"ใต้ใบ = วัตถุดิบที่ยังเบิกไม่ครบ เฉพาะรหัสที่มีในคลังนี้": ["below each order = materials not fully issued, only codes in this warehouse", "订单下方 = 未领齐的物料，仅限本仓库有的编码"],
"พอทุกรหัส": ["Enough for all codes", "所有编码足够"],
"ค้นหา รหัส · Lot · ชื่อพาร์ท · Spec · ใบสั่งผลิต": ["Search code · Lot · part name · Spec · production order", "搜索 编码 · Lot · 零件名 · 规格 · 生产订单"],
"นับเฉพาะของที่มีช่อง (Location) ใน Kingdee": ["Counts only items with a bin (Location) in Kingdee", "仅盘点 Kingdee 中有库位的货品"],
"ไม่รวม Public area และคลังที่ไม่มีช่อง": ["excludes Public area and warehouses without bins", "不含 Public area 及无库位的仓库"],
"📷 สแกนกล่อง": ["📷 Scan boxes", "📷 扫描箱子"],
"ไม่มีในงานนับที่เหลือของคุณ": ["is not in your remaining counts", "不在您剩余的盘点任务中"],
"ไม่ใช่รหัสของรายการนี้": ["is not the code of this item", "不是此项的编码"],
"อ่านรหัสจากป้ายนี้ไม่ได้": ["Cannot read a code from this label", "无法从此标签读取编码"],
"ป้ายไม่มีจำนวน พิมพ์ยอดเอง": ["label has no qty, type it", "标签无数量，请手动输入"],
"กล่องนี้สแกนไปแล้ว": ["Box already scanned", "此箱已扫描"],
"สแกนกล่องต่อกันได้เลย ระบบบวกจำนวนให้": ["Keep scanning boxes, quantities are added up", "可连续扫描箱子，系统自动累加"],
"ปิดกล้องแล้วกดบันทึก": ["close the camera, then press Save", "关闭相机后按保存"],
"กล่อง ตรวจยอดแล้วกดบันทึก": ["boxes, check the total and press Save", "箱，请核对后按保存"],
"สแกนป้ายช่องก่อน": ["scan the bin label first", "请先扫描库位标签"],
"ช่อง · รหัส · Lot": ["Bin · code · Lot", "库位 · 编码 · Lot"],
"พบพาร์ทอื่น": ["Found another part", "发现其他物料"],
"พบพาร์ทอื่น รอจัดการ": ["Other parts found, to handle", "发现其他物料，待处理"],
"พบพาร์ทอื่นในช่อง": ["Other parts found in bin", "库位中发现其他物料"],
"ใช้เมื่อเจอของที่ไม่อยู่ในรายการของช่องนี้": ["Use when you find goods not listed for this bin", "发现不在此库位清单中的货品时使用"],
"อย่านับรวมกับพาร์ทเดิม": ["do not add it to the listed part", "请勿与原物料合并计数"],
"Kingdee มีรหัสนี้ในช่องนี้อยู่แล้ว ไม่ต้องแจ้ง จะแจกให้นับตามรอบ": ["Kingdee already has this code in this bin. No need to report, it will be assigned in turn", "Kingdee 中此库位已有该编码，无需上报，将按周期分配盘点"],
"ใน Kingdee อยู่ที่": ["In Kingdee it is at", "Kingdee 中位于"],
"ไม่พบรหัสนี้ใน Kingdee": ["Code not found in Kingdee", "Kingdee 中无此编码"],
"ไม่มีใน Kingdee": ["Not in Kingdee", "Kingdee 中没有"],
"จัดการแล้ว": ["Handled", "已处理"],
"จัดการอย่างไร": ["How was it handled", "处理方式"],
"ย้ายไปช่องที่ถูกแล้ว": ["Moved to the correct bin", "已移至正确库位"],
"แก้ช่องใน Kingdee แล้ว": ["Bin corrected in Kingdee", "已在 Kingdee 更正库位"],
"เลือกวิธีจัดการก่อน": ["Select how it was handled first", "请先选择处理方式"],
"ใส่จำนวนที่พบก่อน": ["Enter the quantity found first", "请先输入发现数量"],
"ใส่รหัสพาร์ทก่อน": ["Enter the part code first", "请先输入物料编码"],
"ของที่เจอจริงแต่ Kingdee ไม่มีในช่องนั้น": ["Goods found that Kingdee does not have in that bin", "实际发现但 Kingdee 该库位没有的货品"],
"ไม่มีผลกับคะแนน": ["does not affect scores", "不影响得分"],
"วันนี้นับโดย": ["is counted today by", "今天由以下人员盘点"],
"แต่ละคลังนับวันละ 1 คน สลับกันตามคิว": ["One person per warehouse per day, in turn", "每个仓库每天 1 人，轮流盘点"],
"งานแจกหลัง 08:00 ของวันทำงาน": ["Tasks are assigned after 08:00 on working days", "工作日 08:00 后分配任务"],
"วันที่ถึงคิว นับ": ["Items on turn day", "轮到当天的数量"],
"เปิดคลัง เลือกผู้รับผิดชอบ และจำนวนวันทำงานที่ต้องนับให้ครบทั้งคลัง · มีหลายคน ระบบสลับให้คลังละ 1 คนต่อวัน": ["Turn on a warehouse, choose who is responsible and how many working days to count all of it. With several people, one per warehouse per day in turn", "开启仓库，选择负责人及盘完整个仓库所需工作日 · 多人时每仓库每天轮流 1 人"],
"เลือกคลังให้คนแรกแล้วระบบเปิดนับให้เลย · มีหลายคน ระบบสลับให้คลังละ 1 คนต่อวัน": ["Counting turns on when a warehouse gets its first person. With several people, one per warehouse per day in turn", "仓库有第一位负责人时自动开启盘点 · 多人时每仓库每天轮流 1 人"],
"วันละ 1 คน": ["1 person per day", "每天 1 人"],
"คิวถัดไป": ["Next turn", "下一位"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📤 ตัดออกหลังนับ (ขาย / เบิก) รวม": ["📤 Removed after count (sale / issue) total","📤 盘点后扣除（销售 / 领用）合计"],
"✅ คงเหลือหลังหัก": ["✅ Remaining after deduction","✅ 扣除后剩余"],
"ดูรายการตัดออก": ["View removals","查看扣除记录"],
"ตัดออกก่อนนับซ้ำ": ["Removed before recount","重盘前已扣除"],
"(ไม่หัก เพราะช่องนั้นนับใหม่หลังตัดออกแล้ว)": ["(not deducted — the location was recounted after the removal)","（不扣除——该库位在扣除后已重新盘点）"],
"หมายเหตุจากคนนับ": ["Counter notes", "盘点人备注"],
"ตรวจแล้ว": ["Checked", "已检查"],
"ตรวจหมายเหตุ": ["Check note", "检查备注"],
"ตรงตามหมายเหตุ": ["Matches the note", "与备注一致"],
"แก้ไขแล้ว": ["Fixed", "已处理"],
"ไม่พบปัญหา": ["No problem found", "未发现问题"],
"รอคนอื่นตรวจ": ["Waiting for someone else to check", "等待他人检查"],
"ดูข้อความได้เมื่อช่องนี้นับจบ หรือเข้าโหมดแอดมิน": ["Text is visible once this location is finished, or in admin mode", "该库位盘点完成后或管理员模式下可查看内容"],
"บันทึกผลตรวจแล้ว": ["Check saved", "检查结果已保存"],
"ยกเลิกผลตรวจแล้ว": ["Check removed", "已取消检查结果"],
"ไปที่ผัง": ["Go to map", "前往地图"],
"ตรวจครบแล้ว": ["All checked", "全部已检查"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"ยอดนับจากรอบ": ["Counts from round","盘点数据来自轮次"],
"📅 รอบปัจจุบัน": ["📅 Current round","📅 当前轮次"],
"กำลังโหลดรายชื่อรอบ…": ["Loading rounds…","正在加载轮次…"],
"โหลดรายชื่อรอบไม่ได้:": ["Could not load rounds:","无法加载轮次："],
"👁 กำลังดูยอดนับของรอบก่อน (ดูอย่างเดียว · เฉพาะเครื่องนี้) — เทียบกับยอด Kingdee ล่าสุด": ["👁 Viewing counts from a previous round (read-only · this device only) — compared with the latest Kingdee stock","👁 正在查看上一轮的盘点数据（只读 · 仅本设备）— 与最新 Kingdee 库存对比"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"⚖ เทียบกับรอบ": ["⚖ Compare with round","⚖ 对比轮次"],
"— ไม่เทียบ (ดูแค่รอบปัจจุบัน) —": ["— No comparison (current round only) —","— 不对比（仅当前轮次）—"],
"กำลังโหลดยอดรอบ…": ["Loading round counts…","正在加载轮次数据…"],
"(รอบนี้)": ["(this round)","（本轮）"],
"= ยอดนับของรอบนั้น (ตัวเล็กใต้ยอด = ต่างจาก Kingdee ล่าสุด) ·": ["= that round's counts (small figure = difference from the latest Kingdee) ·","= 该轮盘点数（下方小字 = 与最新 Kingdee 的差异）·"],
"และ Diff = รอบปัจจุบัน": ["and Diff = current round","和 Diff = 当前轮次"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"🏷 กอง/พาเลท (ตามป้ายที่ปริ้น)": ["🏷 Piles/pallets (by printed tags)","🏷 堆/托盘（按已打印标签）"],
"🖨 ป้ายที่ปริ้น": ["🖨 Printed tags","🖨 已打印标签"],
"+ นอกทะเบียน (ป้ายเก่า/พิมพ์เอง)": ["+ not in register (old / hand-made tags)","+ 未登记（旧标签/手写）"],
"กำลังโหลดทะเบียนป้ายที่ปริ้น…": ["Loading printed-tag register…","正在加载已打印标签登记…"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"🗺 แผนที่พิกัด": ["🗺 GPS map","🗺 GPS 地图"],
"🗺 แผนที่พิกัด (นับสต๊อก)": ["🗺 GPS map (stock count)","🗺 GPS 地图（盘点）"],
"🗺 แผนที่ถนน": ["🗺 Street map","🗺 街道地图"],
"🛰 ดาวเทียม": ["🛰 Satellite","🛰 卫星"],
"ค้นหา ช่อง / เลขกอง / รหัส": ["Search bin / pile no. / code","搜索 库位 / 堆号 / 编码"],
"กำลังโหลดแผนที่…": ["Loading map…","正在加载地图…"],
"โหลดแผนที่ไม่ได้ (ต้องต่ออินเทอร์เน็ต)": ["Map failed to load (internet required)","地图加载失败（需要联网）"],
"📍 ดูตำแหน่ง": ["📍 View location","📍 查看位置"],
"📍 ดูตำแหน่งพาเลท": ["📍 View pallet location","📍 查看托盘位置"],
"🏷 เปิดกองนี้": ["🏷 Open this pile","🏷 打开此堆"],
"📍 เปิดช่องนี้": ["📍 Open this bin","📍 打开此库位"],
"📦 ช่องในคลัง": ["📦 Warehouse bins","📦 仓库库位"],
"📋 งาน Public": ["📋 Public jobs","📋 Public 任务"],
"พิกัด GPS": ["GPS coordinates","GPS 坐标"],
"แผนที่ (GPS)": ["Map (GPS)","地图（GPS）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"⚠ เครื่องนี้ไม่มี GPS — บันทึกได้แต่ไม่มีพิกัด": ["⚠ No GPS on this device — saving works without coordinates","⚠ 此设备无 GPS — 可保存但无坐标"],
"⚠ ไม่ได้อนุญาตตำแหน่ง — เปิดที่ ตั้งค่า › Safari/Chrome › ตำแหน่ง แล้วรีเฟรช": ["⚠ Location not allowed — enable it in Settings › Safari/Chrome › Location, then refresh","⚠ 未允许定位 — 请在 设置 › Safari/Chrome › 位置 中开启后刷新"],
"⏳ กำลังหาตำแหน่ง GPS… (ออกไปใกล้ประตู/หน้าต่างจะเร็วขึ้น)": ["⏳ Getting GPS position… (faster near a door/window)","⏳ 正在获取 GPS 位置…（靠近门窗会更快）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"⚠ เช็คหน่อย — ช่องนี้มีการบันทึกซ้ำ": ["⚠ Please check — duplicate record in this location","⚠ 请检查 — 此库位有重复记录"],
"คนละกล่อง — บันทึกต่อ": ["Different box — save anyway","不同箱 — 继续保存"],
"ถ้าเป็นกล่องเดียวกันที่สแกนซ้ำ ให้ลบรายการที่เกินออก · ถ้าคนละกล่องจริงไม่ต้องทำอะไร": ["If it is the same box scanned twice, delete the extra entry · if they are really different boxes, nothing to do","如果是同一箱重复扫描，请删除多余记录 · 如确为不同箱则无需处理"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"✏️ แอดมินแก้ยอด / รหัส": ["✏️ Admin edit qty / code","✏️ 管理员修改数量 / 编码"],
"รหัส Material": ["Material code","物料编码"],
"แก้ตัวเลข หรือเลือกรหัส Material ใหม่ (ค่าเดิมยังเก็บในชีต ตรวจย้อนหลังได้)": ["Edit the qty or pick a new Material code (old values stay in the sheet for audit)","修改数量或选择新的物料编码（原值保留在表中可追溯）"],
"⚠ ไม่พบรหัสนี้ใน BOM / Kingdee": ["⚠ Code not found in BOM / Kingdee","⚠ BOM / Kingdee 中找不到此编码"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"(กะพริบ)": ["(blinking)","（闪烁）"],
"+ ข้างเคียง ±": ["+ neighbours ±","+ 相邻 ±"],
"จุดนี้ยังไม่มีพิกัด": ["This point has no GPS yet","此点尚无坐标"],
"ข้างเคียงยังไม่มีพิกัด": ["neighbours without GPS","相邻无坐标"],
"🗺 แสดงทั้งหมด": ["🗺 Show all","🗺 显示全部"],
"ยังไม่มีพิกัด GPS — แสดงจุดข้างเคียงแทน": ["has no GPS yet — showing neighbours instead","尚无 GPS 坐标 — 改为显示相邻点"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"รวมเป็นแผนกใหญ่": ["Group into main depts","合并为大部门"],
"แยกแผนกย่อย": ["Show sub-depts","拆分子部门"],
"แผนก</span>": ["depts</span>","个部门</span>"],
"รวมแผนกที่ชื่อเดียวกัน (ตัดรหัสหน้าชื่อ) เป็นแผนกใหญ่": ["Group departments with the same name (code prefix removed) into a main department","将同名部门（去掉前缀编码）合并为大部门"],
"🏢 แยกตามแผนกใหญ่": ["🏢 By main department","🏢 按大部门"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"🧍 ฉัน": ["🧍 Me","🧍 我"],
"ตำแหน่งปัจจุบันของฉัน": ["My current location","我的当前位置"],
"🧍 ฉันอยู่ที่นี่": ["🧍 You are here","🧍 我在这里"],
"🧍 กำลังหาตำแหน่งของฉัน…": ["🧍 Finding my location…","🧍 正在定位…"],
"ไม่ได้อนุญาตตำแหน่ง": ["Location not allowed","未允许定位"],
"ห่างจาก": ["distance to","距离"],
"📍 ไม่ได้อนุญาตตำแหน่ง — เปิดสิทธิ์ตำแหน่งให้เบราว์เซอร์ก่อน": ["📍 Location not allowed — allow location for the browser first","📍 未允许定位 — 请先允许浏览器定位"],
"📍 กำลังหาตำแหน่งปัจจุบัน… (ออกไปที่โล่งจะเร็วขึ้น)": ["📍 Finding your location… (faster in the open)","📍 正在定位…（空旷处更快）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"หมุนแผนที่ตามทิศที่หันหน้า (เข็มทิศ)": ["Rotate map to the direction you face (compass)","按朝向旋转地图（指南针）"],
"🧭 หมุนแผนที่ไม่ได้ (โหลดส่วนเสริมไม่สำเร็จ — ต้องต่ออินเทอร์เน็ต)": ["🧭 Can't rotate the map (add-on failed to load — needs internet)","🧭 无法旋转地图（插件加载失败 — 需要网络）"],
"🧭 แผนที่หมุนตามทิศที่หันหน้า — กดอีกครั้งเพื่อกลับทิศเหนือขึ้นบน": ["🧭 Map follows your heading — tap again for north up","🧭 地图随朝向旋转 — 再按一次恢复北向上"],
"🧭 ไม่ได้อนุญาตเข็มทิศ — เปิดสิทธิ์ “Motion & Orientation” ให้เบราว์เซอร์": ["🧭 Compass not allowed — enable “Motion & Orientation” for the browser","🧭 未允许指南针 — 请为浏览器开启“运动与方向”权限"],
"🧭 ขอสิทธิ์เข็มทิศไม่สำเร็จ": ["🧭 Compass permission failed","🧭 指南针权限请求失败"],
"🧭 เครื่องนี้ไม่มีเข็มทิศ": ["🧭 This device has no compass","🧭 此设备没有指南针"],
"🧭 อ่านเข็มทิศไม่ได้ — เครื่องนี้อาจไม่มีเซนเซอร์ทิศ": ["🧭 Can't read the compass — this device may lack a heading sensor","🧭 无法读取指南针 — 此设备可能没有方向传感器"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"ไม่นับพาเลทว่างที่ยังไม่ระบุแผนก": ["excluding empty piles with no department","不计未指定部门的空托盘"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"🗂 ตั้งกลุ่มแผนกใหญ่": ["🗂 Set department groups","🗂 设置部门大组"],
"✏️ ตั้งกลุ่มแผนก": ["✏️ Set dept groups","✏️ 设置部门组"],
"พิมพ์ชื่อกลุ่มให้แต่ละแผนก (แผนกที่ชื่อกลุ่มเดียวกันจะรวมกัน) · เว้นว่าง = รวมอัตโนมัติตามชื่อ (ตัดรหัสหน้า) · ใช้ร่วมทุกเครื่อง": ["Type a group name for each department (same group name = merged) · blank = auto-merge by name (code prefix removed) · shared by all devices","为每个部门输入组名（组名相同即合并）· 留空 = 按名称自动合并（去掉前缀编码）· 所有设备共用"],
"ชื่อกลุ่ม": ["Group name","组名"],
"ใส่ให้แผนกที่ติ๊ก": ["Apply to ticked","应用到已勾选"],
"ยังไม่ได้ติ๊กแผนก": ["No department ticked","未勾选部门"],
"แอดมินเลือกเองว่าแผนกไหนอยู่กลุ่มใหญ่ไหน": ["Admin chooses which group each department belongs to","管理员自行选择各部门所属大组"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"· กำลังนับ": ["· counting","· 盘点中"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"🔁 เติม Lot ให้รายการเดิม": ["🔁 Fill Lot into existing item","🔁 为原记录补填批号"],
"🔁 เติม Lot ให้รายการนี้": ["🔁 Fill Lot into this item","🔁 为此记录补填批号"],
"📷 เติม Lot": ["📷 Fill Lot","📷 补填批号"],
"📷 เติม Lot จาก QR": ["📷 Fill Lot from QR","📷 扫码补填批号"],
"สแกน QR ของกล่องนี้": ["Scan this box's QR","扫描此箱二维码"],
"📷 เปิดกล้อง": ["📷 Open camera","📷 打开相机"],
"ตกลง": ["OK","确定"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"รอบผสม": ["Mixed","混合模式"],
"คลัง: ครั้งแรกเทียบ Kingdee · ตรงก็จบ · ไม่ตรง (ส้ม) ให้อีกคนนับซ้ำ · นับซ้ำแล้วตรง Kingdee หรือตรงกับครั้งก่อน = จบ (เขียว) · กอง/พาเลทใช้แบบเดิม": ["Warehouse: count 1 is compared with Kingdee · match = done · mismatch (orange) = someone else recounts · a recount that matches Kingdee or an earlier count = done (green) · piles/pallets unchanged","仓库：第1次与Kingdee比对 · 一致即完成 · 不一致（橙色）由他人复盘 · 复盘与Kingdee或之前某次一致 = 完成（绿色）· 堆/托盘保持原规则"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"Material code ตรง": ["Material code matches","物料编码一致"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📥 ดึงยอดนับจากรอบก่อน?": ["📥 Pull the count from a previous round?","📥 从上一轮导入盘点数量？"],
"📥 ยืนยันดึงข้อมูล": ["📥 Confirm import","📥 确认导入"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📥 ดึงยอดนับจากรอบก่อน": ["📥 Pull count from previous round","📥 从上一轮导入盘点"],
"อาจใช้เวลาสักครู่ — อย่าเพิ่งสแกนซ้ำ": ["This may take a moment — don't scan again yet","可能需要一点时间——请勿重复扫描"],
"กำลังหายอดอยู่ รอสักครู่": ["Still looking up the count, please wait","正在查找数量，请稍候"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📥 ดึงซ้ำ": ["📥 Already imported","📥 重复导入"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"✏️ แก้หมายเหตุ (แอดมิน)": ["✏️ Edit remark (admin)","✏️ 编辑备注（管理员）"],
"หมายเหตุ (เลือกได้หลายข้อ · ไม่เลือก = ไม่มีหมายเหตุ)": ["Remarks (pick any · none = no remark)","备注（可多选 · 不选 = 无备注）"],
"ข้อความอื่นที่ติดมากับรายการ (แก้/ลบได้)": ["Other text on this record (editable)","记录上的其他文字（可编辑）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"📥 ดึงยอดรอบเก่า": ["📥 Import old round","📥 导入旧轮次"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"ซ่อนกองว่าง": ["Hide empty piles","隐藏空堆"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"คลัง Seal": ["Seal WH","封存仓"],
"คลัง Seal (Kingdee)": ["Seal WH (Kingdee)","封存仓 (Kingdee)"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"เรียง: Diff มาก→น้อย": ["Sort: Diff high→low","排序：差异 大→小"],
"เรียง: Diff น้อย→มาก": ["Sort: Diff low→high","排序：差异 小→大"],
"เรียง: Diff (+Seal) มาก→น้อย": ["Sort: Diff (+Seal) high→low","排序：差异(+封存) 大→小"],
"เรียง: Diff (+Seal) น้อย→มาก": ["Sort: Diff (+Seal) low→high","排序：差异(+封存) 小→大"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"เรียง: Routing (เดาจากชื่อพาร์ท)": ["Sort: Routing (guessed from part name)","排序：工艺路线（按物料名推断）"],
// ---- audit: whole-phrase entries for leftover UI strings ----
"คลัง Defect": ["Defect WH","不良品仓"],
"คลัง Scrap": ["Scrap WH","废品仓"],
"คลัง Defect (Kingdee)": ["Defect WH (Kingdee)","不良品仓 (Kingdee)"],
"คลัง Scrap (Kingdee)": ["Scrap WH (Kingdee)","废品仓 (Kingdee)"],
};
