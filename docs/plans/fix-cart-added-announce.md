# Kế hoạch: fix-cart-added-announce (FIX-19)

## 0. Biên bản chốt
- 2026-12-12, nguồn: a11y-auditor FIX-18 T03 (AC-T03-A1): sau Add (quick view hoặc quick add thẻ) drawer mở, focus vào drawer có tên, nhưng `#CartDrawer-Live` rỗng — không có thông báo "đã thêm vào giỏ" (WCAG 4.1.3). Lỗ hổng có từ trước FIX-18: live chỉ ghi khi đổi/xóa số lượng (`assets/cart-drawer-update.js:172,185`). Ở quick view, status "Added" nằm trong dialog đã đóng nên không được đọc.
- Người dùng chọn "cách B" (mở FIX riêng ngay, không dời sang 17c), rồi "OK" phương án A với câu đọc mặc định.
  - A (chọn): `cart-drawer-update.js` lộ thêm `announce('added')` (dùng `say()` có sẵn, xóa rồi ghi trễ để câu lặp vẫn được đọc); `product-card.js` gọi một lần SAU `drawer.open()` trong `productCardQuickAdd.add`; câu lấy từ `data-live-added` trên `#CartDrawer-Content` (Liquid `t`, cùng kiểu `data-live-updated`/`data-live-removed`). Câu: "Added to cart. Your cart has {{ count }} items." (pluralize theo `count`). Được: không đổi giao diện, dùng lại vùng live + `say()`, áp dụng một lần cho quick view, thẻ, PDP 17c. Mất: sửa 4 file; trình đọc có thể đọc tên dialog trước rồi mới đọc câu; thời điểm đọc chỉ xác nhận chắc bằng NVDA/VoiceOver thật (CHỜ NGƯỜI).
  - B (loại): dòng chữ hiện "Đã thêm vào giỏ" + `aria-describedby` — đổi thiết kế khi chưa có Figma.
  - C (loại): đổi focus vào tiêu đề giỏ — không nói "đã thêm", đổi hành vi focus PRD-07.
- 2026-12-13 (câu hỏi mở 1 của task-planner, người dùng "ok" mặc định): `refresh()` lỗi → KHÔNG gọi `announce('added')` (tránh đọc N cũ có thể sai); chỉ đọc khi refresh resolve.

## 1. AC của block
- AC-B1 (a11y, 4.1.3) Sau Add thành công từ quick view và từ quick add thẻ (1440, 375): `#CartDrawer-Live` nhận đúng MỘT lần câu "Added to cart. Your cart has N items." với N = `item_count` mới (MutationObserver), sau khi dialog đã `open`.
- AC-B2 (hồi quy a11y) Đổi/xóa số lượng trong drawer vẫn đọc câu cũ (updated/removed) đúng một lần; mở drawer từ header (không qua Add) KHÔNG đọc câu "added"; focus/Esc như FIX-18; axe 0 vi phạm drawer mở 1440/375.
- AC-B3 (N) Add lỗi (422/abort): không đọc câu "added"; câu lặp (Add cùng sản phẩm 2 lần liên tiếp) vẫn được đọc lần 2.
- AC-B4 (perf) JS lúc tải (`product-card.js`) +≤ 25 B gzip; `cart-drawer-update.js` (nạp lười) +≤ 80 B gzip, ghi riêng; 0 CLS (vùng live visually-hidden).
- AC-B5 (R) Chỉ sửa 4 file mục 3; khóa locale mới có ở `en.default.json` với `one`/`other`; `t` không `| escape` kép (CLAUDE §13); theme check 0 error, validate_theme sạch; §0.5; chữ ký `add(url, body, opener, beforeOpen)` không đổi.
- CHỜ NGƯỜI: NVDA + Chrome và VoiceOver + Safari đọc câu sau khi drawer mở (mốc template).

## 2. Đơn vị kiến trúc
- Không thêm file. Thông báo là trách nhiệm của drawer (nơi sở hữu `#CartDrawer-Live` và `say()`); nơi gọi (`productCardQuickAdd.add`) chỉ báo "vừa thêm" qua API công khai. Không để `product-card.js` ghi thẳng vào `#CartDrawer-Live` (§0.5 luật 3).

## 3. File + chủ sở hữu
| File | Việc | Agent |
|---|---|---|
| `sections/cart-drawer.liquid` | thêm `data-live-added` trên `#CartDrawer-Content` | liquid-builder |
| `locales/en.default.json` | `cart_drawer.live_added.one/other` | liquid-builder |
| `assets/cart-drawer-update.js` | đọc `liveAdded` vào `messages` khi apply; trả `{ refresh, announce }` | js-builder |
| `assets/product-card.js` | sau `drawer.open(opener)` gọi `announce('added')` qua api đã load | js-builder |

## 4. CSS
- N/A (vùng live đã `visually-hidden`).

## 5. Hợp đồng DOM/JS
- `#CartDrawer-Content[data-live-added]`: chuỗi đã dịch theo `cart.item_count` của response mới.
- `cart-drawer-update` `attach()` trả `{ refresh(), announce(kind) }`; `announce('added')` đọc `messages.added` của lần apply gần nhất; kind lạ hoặc chuỗi rỗng thì bỏ qua. Lệnh gọi trước khi module nạp xong: không lỗi (nơi gọi dùng `api?.announce?.(…)`).
- `productCardQuickAdd.add`: thứ tự POST → refresh → beforeOpen → frame+task → `drawer.open(opener)` → `announce('added')`; reject chỉ khi POST lỗi (không đổi).

## 6. Ngân sách
- JS lúc tải +≤ 25 B gzip; lười +≤ 80 B gzip; HTML +1 thuộc tính; CSS 0.

## 6b. Module và trách nhiệm
- Drawer giữ toàn bộ việc thông báo (một nơi ghi live); `product-card.js` không biết DOM của drawer. Không tạo module mới (không thêm request).

## 7. Phạm vi ảnh hưởng
- Mọi trang có cart drawer + thẻ/quick view; PDP 17c dùng lại. Header mở drawer không qua `add`.
- Đường: đầy đủ gọn (JS + file dùng chung): T01 (liquid: data + locale) gộp với T03 (js) theo task-planner.
