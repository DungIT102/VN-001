# fix-add-cart-drawer-longtask — kế hoạch task (FIX-18)
Nguồn: `docs/plans/fix-add-cart-drawer-longtask.md` (chốt 2026-12-12, "CÁCH 1"), `docs/reports/fix-perf-add-cart-drawer.md`; không spec Figma (block sửa perf). Task-planner, 2026-12-12. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường: ĐẦY ĐỦ, gọn (1 task).** Theo 12.2: (1) không JS: KHÔNG thỏa (sửa JS) · (2) không sửa file dùng chung: KHÔNG thỏa (`product-card.js` dùng bởi thẻ sản phẩm, quick-view, PDP 17c) · (3) 0 setting, ≤ 3 trạng thái: thỏa · (4) không ảnh LCP: thỏa · (5) không dữ liệu động: KHÔNG thỏa (POST giỏ). Trượt 3 tiêu chí → đầy đủ; gộp vào 1 task, 1 nhánh `fix/fix-18-add-cart-drawer-longtask`.
Được/Mất: đầy đủ được hồi quy cả 3 nơi gọi `add`, mất thêm lượt storefront; đường nhanh bỏ functional-qa nên không đo được AC-B1/B2 (§0.1 mục 2).
**Tầng:** Task.01 N/A (không markup/schema, kế hoạch mục 2) · Task.02 N/A (không CSS, kế hoạch mục 4) · **Task.03 áp dụng (js-builder)** · Task.04 N/A (không thêm trạng thái; `data-loading`/`data-error` giữ nguyên) · Task.05 N/A (không chuỗi mới) · Task.06/07: không lập riêng, gộp vào kiểm chứng của T03 (perf đo tương tác bằng script, a11y bằng a11y-auditor ở lượt 4); Lighthouse thật ở mốc template.
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP: không · (b) JS lúc tải: có thể, +≤ 30 B gzip, đo bằng `js-size.cjs` · (c) xê dịch: có thể (một frame giữa đóng quick view và mở drawer); đo trong lượt P1 · (d) file nạp mọi trang: không (chỉ trang có thẻ sản phẩm). → perf-auditor cấp block: KHÔNG: đây là đo tương tác (long task, CPU×4) bằng script có sẵn, không Lighthouse; functional-qa chạy script, code-reviewer đọc byte.
| Task | Áp dụng | Agent chính | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 03 | Hành vi | js-builder | `assets/product-card.js` | 1–2 giờ (ước tính ban đầu, chưa hiệu chỉnh) | không (dev đã chứa quick-view, cart-drawer) | `fix/fix-18-add-cart-drawer-longtask` |

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| AC-B1 | AC-T03-P1 | P |
| AC-B2 | AC-T03-P2 | P |
| AC-B3 | AC-T03-A1, AC-T03-A2 | A |
| AC-B4 | AC-T03-N1, AC-T03-N2 | N |
| AC-B5 | AC-T03-R1, AC-T03-R2, AC-T03-R3 | R |

## 2. Thứ tự
Task.03 duy nhất. Sau khi js-builder xong: code-reviewer (đọc, song song) → functional-qa lượt 1 (P1) → lượt 2 (P2, N1) → lượt 3 (N2) → a11y-auditor lượt 4 (A1, A2). Mỗi lúc MỘT agent dùng storefront.
Biến môi trường chung cho script (từ `tools/`): `QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1`, `STORE_PASSWORD` lấy từ biến môi trường (không ghi vào file). Quick view đã đóng sau Add nên trước đó chạy `node qa/theme-dev-resync.cjs` nếu vừa đổi nhánh (§13).

## 3. Chi tiết
### Task.03 — Hành vi (js-builder), ≤ 0,25 ngày
- **Mục tiêu:** trong `productCardQuickAdd.add`, khi có `beforeOpen`, nhường một frame giữa `beforeOpen()` và `drawer.open(opener)` để hai lần tính style (~680 phần tử) rơi vào hai task.
- **Đầu vào:** báo cáo chẩn đoán (task lớn nhất trung vị 223 ms @1440, 207 ms @375); dòng 16–33 của `assets/product-card.js`.
- **Làm:** (1) bọc `beforeOpen()` rồi chờ một frame (`requestAnimationFrame`, hoặc `scheduler.yield` nếu có; chọn cách nhỏ nhất đạt P1) rồi `drawer.open(opener)`; (2) nhánh KHÔNG có `beforeOpen` giữ nguyên, đồng bộ như cũ; (3) chặn nhấn lặp trong lúc chờ frame; (4) chú thích VÌ SAO cạnh code (hai lần style recalc tách hai task); (5) `theme check`, `validate_theme`, `js-size.cjs`.
- **KHÔNG làm:** đổi chữ ký `add(url, body, opener, beforeOpen)`; sửa `quick-view.js`, `cart-drawer.js`, CSS, `product-card.liquid` (luật `:has()` đã chuyển `docs/refactor-backlog.md`); mở drawer chồng lên quick view.
- **File được phép sửa:** `assets/product-card.js`; `docs/plans/fix-add-cart-drawer-longtask.md`, `docs/tasks/fix-add-cart-drawer-longtask.md` (không có spec).
- **LƯU Ý:**
  1. Nhường frame CHỈ khi có `beforeOpen`: quick add thẻ và PDP 17c không được trễ thêm frame (AC-B2). Nguồn: kế hoạch mục 5.
  2. Promise của `add` phải resolve SAU khi drawer đã mở (quick-view.js dựa vào đó); đặt `open` trong callback frame và resolve từ đó, đừng resolve trước frame. Lỗi POST vẫn reject nguyên payload, `beforeOpen` không chạy. Nguồn: kế hoạch mục 5, dòng 18.
  3. Nhấn lặp (lead sửa 2026-12-12 sau vòng 1): KHÔNG thêm cờ chống lặp. Lý do: baseline đo được quick view đã chặn (5 lần nhấn → 1 POST, 1 showModal; docs/perf/fix18-baseline-repeat.json) và `cart-drawer.open()` đã tự bỏ qua khi dialog đang mở (`assets/cart-drawer.js:79`); cờ thêm là code thừa (§0.5 luật 5) và tốn byte. AC-T03-N2 vẫn kiểm như cũ.
  4. Tab nền (lead sửa 2026-12-12 sau vòng 1): KHÔNG thêm timer dự phòng. rAF ở tab ẩn bị TẠM HOÃN chứ không bị bỏ: callback chạy khi tab hiện lại, nên drawer mở đúng lúc người dùng quay lại (mong muốn). Cơ chế: `requestAnimationFrame(() => setTimeout(resolve))` (timer trong rAF để lần tính style #2 rơi sau frame đã vẽ quick view đóng).
  5. Drawer mở từ header không đi qua `add`, không bị ảnh hưởng. Nguồn: kế hoạch mục 7.
- **Bảng AC:** (nhóm lượt kiểm storefront ≤ 2 AC, ghi ở cột Người kiểm)
| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03-P1 | P | Long task lớn nhất pha add (quick view → Add) trung vị 3 lượt giảm ≥ 20% so với trước sửa ở cả 1440 và 375 (≤ 178 / ≤ 165 ms; nới 12-12 từ ≤ 130) | Từ `tools/`: `TRACE=1 VW=1440 VH=900 node qa/product-form-core-t06-longtask.cjs` rồi `VW=375 VH=812` (kèm `QA_BASE`, `MSYS_NO_PATHCONV=1`, `STORE_PASSWORD`), fixture `/collections/all?view=qa-quick-view&page=3`, sp `short-sequinned-strappy-dress`, CPU×4, 3 lượt/viewport; mỗi lượt add 200, drawer mở, giỏ dọn về 0; trung vị ≤ 130 (trước: 223/207) | functional-qa (lượt 1, 1 AC) | JSON trace `docs/perf/fix-18-add-trace-{1440,375}-{1,2,3}.json` + bảng 6 số và trung vị | AC-B1 |
| AC-T03-P2 | P | Quick add trực tiếp trên thẻ (cũng truyền `beforeOpen` = end()+say, product-card.js:117, nên cũng nhường frame) không hồi quy: long task lớn nhất không tệ hơn > 20% và thời điểm drawer open không chậm hơn > 20% so với baseline | Cùng fixture, bấm "Add"/quick add trên thẻ không mở quick view, 3 lượt ở 1440 và 375, trace `TRACE=1`; so với baseline dev chưa sửa (đo cùng điều kiện, cùng phiên); ngưỡng: task lớn nhất ≤ 1,2 × baseline; ghi thời điểm resolve `add` so `open` cùng task (không chen frame) | functional-qa (lượt 2, cùng N1) | bảng trước/sau + log | AC-B2 |
| AC-T03-N1 | N | Lỗi add (POST thất bại) reject như cũ, quick view KHÔNG đóng, drawer không mở | Playwright qua `qa/preview.cjs`: `page.route('**/cart/add*', abort hoặc 422)` ở 1440 và 375, bấm Add trong quick view: dialog quick view còn `open` (1/1), `cart-drawer` dialog không `open` (0/1), `.product-card__status`/thông báo lỗi của quick view hiện như baseline | functional-qa (lượt 2, cùng P2) | log DOM trạng thái + ảnh chụp | AC-B4 |
| AC-T03-N2 | N | Nhấn Add lặp (2 và 5 lần trong < 200 ms) mở drawer đúng 1 lần | Playwright qua `preview.cjs` ở 1440: bấm Add nhanh 5 lần (`dblclick` + 3 click), đếm `showModal` (hook `HTMLDialogElement.prototype.showModal`) = 1; request `/cart/add` ≤ 1 (hoặc bằng baseline nếu quick view hiện cho phép), giỏ `/cart.js` `item_count` = số lượng chọn; dọn giỏ về 0 sau lượt | functional-qa (lượt 3, 1 AC) | log đếm + `/cart.js` | AC-B4 |
| AC-T03-A1 | A | Sau Add từ quick view: focus vào drawer như cũ; Esc đóng drawer, focus về `opener` (icon quick view còn trong DOM) (vế "#CartDrawer-Live phát thông báo" chuyển FIX-19, 12-12: kỳ vọng sai, trước sửa cũng rỗng) | Playwright + bàn phím ở 1440 và 375: sau Add `document.activeElement` nằm trong `cart-drawer` dialog (khớp baseline); Esc: dialog đóng, `activeElement` = `opener`; `#CartDrawer-Live` có text khác rỗng sau mở (WCAG 2.4.3, 4.1.3); chờ `settle()` trước đo | a11y-auditor (lượt 4, cùng A2) | log activeElement + text live | AC-B3 |
| AC-T03-A2 | A | axe 0 vi phạm mọi mức (kể cả minor), drawer mở, 1440 và 375 | `qa/product-form-core-t07-a11y.cjs` hoặc axe giới hạn `cart-drawer` dialog sau Add; `await settle(page, 'cart-drawer')` trước axe (§13); vị trí nghỉ, 0 vi phạm | a11y-auditor (lượt 4, cùng A1) | JSON axe 2 viewport | AC-B3, DoD tầng |
| AC-T03-R1 | R | Code sạch §0.5 luật 1–5: 0 phát hiện P1 | Bảng "Luật §0.5 → kết quả"; hàm sửa ≤ ~40 dòng, lồng ≤ 3 cấp, 0 số ma thuật (không `setTimeout(…, 16)` thô; hằng có tên nếu cần), 0 `console.log`, chú thích giải thích VÌ SAO; 0 bản sao logic mở drawer | code-reviewer | bảng + file:dòng | AC-B5, DoD tầng |
| AC-T03-R2 | R | JS lúc tải trang collection +≤ 30 B gzip; theme check và validate_theme sạch | Từ `tools/`: `node qa/js-size.cjs` (collection, trước 7.496 B) so với baseline dev; delta ≤ 30 B; `shopify theme check --path .` 0 error; `validate_theme` sạch (hoặc ghi CHƯA CHẠY + lỗi nguyên văn, nợ kiểm §13) | code-reviewer | log js-size, log theme check | AC-B5 |
| AC-T03-R3 | R | Chỉ sửa `assets/product-card.js`; chữ ký `add(url, body, opener, beforeOpen)` và `drawer()` không đổi; Nhóm CSS: không áp dụng vì không đổi CSS | `git diff --name-only dev` ⊆ file cho phép; so chữ ký dòng 16 trước/sau; grep nơi gọi (`quick-view.js`, `product-card.liquid`, PDP 17c) không phải sửa | code-reviewer | diff + grep | AC-B5 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE.md mục 9), cổng của lead qua.
- **DoD tầng:** CLAUDE.md mục 9 (Task.03); số riêng: JS lúc tải collection +≤ 30 B gzip, long task pha add ≤ 130 ms.
- **Lượt kiểm chứng:** code-reviewer (đọc: R1–R3, song song) · functional-qa lượt 1: P1 · lượt 2: P2, N1 · lượt 3: N2 · a11y-auditor lượt 4: A1, A2. Mỗi lượt storefront ≤ 2 AC, trần ~22 lượt gọi; đến trần thì dừng và báo dở.
- **Đầu ra bàn giao:** `add` giữ chữ ký; hành vi mới: có `beforeOpen` thì mở drawer sau một frame; không `beforeOpen` thì như cũ; doc-writer cập nhật `docs/product-card-js.md` và dòng `product-card.js` trong `docs/impact-map.md`.

## 4. Rủi ro
- Chớp nền một frame giữa đóng quick view và mở drawer (đã chấp nhận ở Biên bản); tổng CPU không giảm, chỉ chia nhỏ task. Nếu P1 > 130 ms thì nguyên nhân gốc là luật `:has()` (cách 2, backlog), quay lại lead, không tự mở rộng.
- Số đo CPU×4 dao động: lấy trung vị 3 lượt, chạy baseline cùng phiên.

## 5. Câu hỏi mở
1. Baseline P2 (thẻ quick add, chưa sửa) chưa có số: functional-qa đo trên cùng phiên bằng `git stash`-không được dùng; cần lead cho một bản dev chưa sửa hoặc đo trước khi js-builder sửa. Ai: lead. Mặc định: đo baseline TRƯỚC khi js-builder bắt đầu.
2. Quick view hiện có tự chặn nhấn lặp (nút đóng cùng lúc `beforeOpen`) hay không chưa rõ cho N2 (số request `/cart/add`). Ai: functional-qa ghi nhận ở baseline. Mặc định: ngưỡng drawer mở đúng 1 lần là bắt buộc, số request theo baseline.

## Lịch sử thay đổi
- 2026-12-12 (lead, vòng 1 → 2): LƯU Ý 3, 4 đổi — bỏ cờ chống lặp và timer 250 ms (vòng 1 R2 +82 B > +30 B). Không đổi AC.
- 2026-12-12 (lead, vòng 2): AC-T03-P2 sửa chữ — giả định "quick add thẻ không có beforeOpen" (kế hoạch mục 5) sai: product-card.js:117 truyền callback; ngưỡng ≤ 1,2× baseline giữ nguyên, thêm thời điểm open ≤ 1,2× baseline (1307 ms @1440 / 1118 ms @375).
- 2026-12-12 (lead, người dùng chốt hướng A): AC-T03-P1 nới từ ≤ 130 ms thành giảm ≥ 20% (≤ 178 @1440 / ≤ 165 @375); đo vòng 2: 176 / 155 → ĐẠT theo AC mới.
- 2026-12-12 (lead, người dùng chọn cách B): AC-T03-A1 bỏ vế #CartDrawer-Live (chuyển block FIX-19 thông báo "đã thêm"); các vế focus/Esc/opener ĐẠT.
