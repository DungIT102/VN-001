# Kế hoạch: fix-add-cart-drawer-longtask (FIX-18)

## 0. Biên bản chốt
- 2026-12-12, người dùng chốt hướng A ("A"): chẩn đoán trace luồng Add → cart drawer trước khi sửa; phần MỞ quick view chuyển `docs/refactor-backlog.md`.
- 2026-12-12, sau chẩn đoán (`docs/reports/fix-perf-add-cart-drawer.md`, perf-auditor D1–D4 ĐẠT), người dùng "OK. CÁCH 1".
  - Sự thật: task Add lớn nhất trung vị 223 ms @1440 / 207 ms @375 (CPU×4, Chromium, 3 lượt/viewport). Script ~27–30 ms; tính lại style 157–175 ms (76–79%), 2 lần ~680 phần tử trong CÙNG một task: `dialog.close()` quick view (`assets/quick-view.js:112`, gọi qua `beforeOpen()` `assets/product-card.js:27`) rồi `showModal()` cart drawer (`assets/cart-drawer.js:81`, gọi `assets/product-card.js:29`).
  - Cách 1 (chọn): trong `productCardQuickAdd.add`, khi có `beforeOpen` thì chạy `beforeOpen()`, NHƯỜNG một frame, rồi mới `drawer.open(opener)` → hai lần tính style rơi vào hai task, màn hình phản hồi sớm hơn. Được: ~3 dòng, 1 file, 0 B JS lúc tải thêm đáng kể, INP tốt hơn. Mất: tổng CPU không giảm; có thể ~1 frame giữa đóng quick view và mở drawer.
  - Cách 2 (loại lúc này → backlog): cô lập luật `:has()` của `.product-card` rồi sửa CSS thẻ (chạm file dùng chung, nguyên nhân chưa chứng minh).
  - Cách 3 (loại): hoãn hết.
  - Loại từ báo cáo: mở drawer chồng lên quick view không đóng (2 modal chồng, rủi ro a11y).
- 2026-12-12 (sau T03 vòng 2 đo P1: trung vị 176 ms @1440 / 155 ms @375, trước 223/207; task lớn nhất còn lại = 1 lần tính style ~686 phần tử, JS không chẻ thêm được), người dùng "CHỐT HƯỚNG A": giữ bản sửa, AC-B1 nới thành "giảm ≥ 20% so với trước sửa ở cả 1440 và 375" (ngưỡng 130 ms là ước tính quá lạc quan của chẩn đoán); cách 2 (:has() thẻ sản phẩm) giữ backlog cho đợt refactor. Loại: B mở rộng sang :has() (CSS dùng chung, nguyên nhân chưa chứng minh); C hoàn tác (mất 21–25%).
- 2026-12-12 (sau a11y T03): vế "#CartDrawer-Live vẫn phát" của AC-B3 là kỳ vọng sai (live chỉ ghi khi đổi/xóa số lượng, `assets/cart-drawer-update.js:172,185`; trước FIX-18 cũng rỗng). Người dùng chọn "cách B": AC-B3 đổi thành không hồi quy (focus vào drawer có tên, Esc trả focus opener) và mở FIX riêng NGAY sau FIX-18 cho lỗ hổng 4.1.3 có sẵn (không thông báo "đã thêm vào giỏ" khi drawer mở sau Add). Loại: A dời sang 17c.

## 1. AC của block
- AC-B1 (perf) Luồng quick view → Add (fixture `/collections/all?view=qa-quick-view&page=3`, sp `short-sequinned-strappy-dress`, CPU×4, Chromium, 3 lượt/viewport): long task lớn nhất pha add trung vị giảm ≥ 20% so với trước sửa ở 1440 VÀ 375 (trước: 223 / 207 → ≤ 178 / ≤ 165 ms; ban đầu ≤ 130 ms, nới 12-12). Đo bằng `tools/qa/product-form-core-t06-longtask.cjs` (`TRACE=1`, `VW`).
- AC-B2 (hồi quy perf) Quick add trực tiếp trên thẻ (không quick view, không `beforeOpen`): không thêm frame chờ; long task không tệ hơn trước > 20%.
- AC-B3 (a11y) Sau Add từ quick view: drawer mở, focus vào drawer theo hành vi cũ; Esc đóng drawer và focus trả về `opener` như trước (icon quick view còn trong DOM); (vế live chuyển FIX-19, 12-12); axe 0 vi phạm drawer mở ở 1440/375.
- AC-B4 (N) Lỗi add (POST thất bại) vẫn reject như cũ, không đóng quick view; nhấn Add lặp khi đang chờ frame không mở drawer 2 lần.
- AC-B5 (R) Chỉ sửa `assets/product-card.js`; JS lúc tải trang collection tăng ≤ 30 B gzip; không đổi hợp đồng công khai `add(url, body, opener, beforeOpen)` (quick-view.js, PDP 17c dùng lại); theme check 0 error; validate_theme sạch; code §0.5.

## 2. Đơn vị kiến trúc
- Không thêm file. Sửa hàm `add` trong `window.productCardQuickAdd` (`assets/product-card.js`). Lý do: đây là điểm duy nhất nối "đóng nơi gọi" với "mở drawer"; nơi gọi (quick-view.js) giữ nguyên.
- Nhường frame: `requestAnimationFrame` (hoặc `scheduler.yield` nếu có, rơi về rAF/`setTimeout(0)`); builder chọn cách nhỏ nhất đo được đạt AC-B1, ghi lý do cạnh code.

## 3. File + chủ sở hữu
| File | Việc | Agent |
|---|---|---|
| `assets/product-card.js` | nhường frame giữa `beforeOpen()` và `drawer.open()` chỉ khi có `beforeOpen` | js-builder |

## 4. CSS (5 tầng)
- N/A: không đổi CSS. Luật `:has()` thẻ sản phẩm → `docs/refactor-backlog.md`.

## 5. Hợp đồng DOM/JS
- `productCardQuickAdd.add(url, body, opener, beforeOpen)` giữ chữ ký và ngữ nghĩa: resolve sau khi drawer đã mở; reject với payload lỗi cart khi POST lỗi. `beforeOpen` tùy chọn.
- Không có `beforeOpen` (quick add thẻ, PDP 17c): hành vi và thời điểm như cũ.

## 6. Ngân sách
- JS lúc tải: +≤ 30 B gzip (collection hiện 7.496 B). CSS: 0. DOM: 0.

## 6b. Module và trách nhiệm
- `product-card.js` vẫn một trách nhiệm (quick add + mở drawer); không truy vấn class nội bộ của quick view hay cart drawer; giao tiếp qua `beforeOpen` callback và `drawer.open()` công khai.

## 7. Phạm vi ảnh hưởng
- Nơi gọi `add`: `assets/quick-view.js` (có `beforeOpen`), form quick add của `snippets/product-card.liquid` (không). Cart drawer mở từ header không đi qua `add` → không ảnh hưởng.
- Đường: đầy đủ gọn (có JS, file dùng chung) — 1 task T03.
