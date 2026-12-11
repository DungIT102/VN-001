# product-card.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-card.js`
Liên quan: [product-card-liquid.md](product-card-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-card.md` · báo cáo `docs/reports/product-card.md`

JS cổ điển (không phải custom element) cho thẻ sản phẩm (PRD-08), làm hai việc: (1) quick add: gửi form thêm giỏ bằng `fetch` rồi mở cart drawer; (2) đổ slide 3..5 của carousel từ `<template>` ở lần tương tác đầu với thẻ. PRD-14 thêm hai phần (mục 2.5, 2.6): lộ luồng thêm giỏ qua `window.productCardQuickAdd` cho `quick-view.js`, và loader nạp lười `quick-view.js` theo ý định. **Lưu ý §0.5:** file nay có hơn một nhóm việc (thẻ + loader quick view); kế hoạch §6b ghi loader là "phần nạp sớm" của file này và chưa nêu việc tách (xem Câu hỏi mở). Viết tay. Người nạp: chính `snippets/product-card.liquid` in `<script src defer>` khi thẻ có nút Add hoặc có carousel ([product-card-liquid.md](product-card-liquid.md) mục 3).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator; không có bản minified trong repo.
- Phụ thuộc ngầm (đổi là gãy mà không báo lỗi): `form[data-product-card-form]`, `[type="submit"]`, `.product-card__action`, `.product-card__status` và `data-adding`/`data-added`/`data-failed`, `[data-product-card]`, `.carousel__slide > template`, PRD-08b: `input[data-swatch-url]`, `template[data-swatch-images="<id radio>"]`, `.product-card__media`, `.product-card__image--swatch`, `data-swatch-selected`, `cart-drawer.open/load`, `api.refresh()` (xem [cart-drawer-update-js.md](cart-drawer-update-js.md)); PRD-14: `window.productCardQuickAdd.drawer/add` (người gọi: [quick-view-js.md](quick-view-js.md)), `a[data-quick-view]`, `[data-quick-view-root][data-quick-view-src]`.
- Chú thích đầu file mô tả đúng luồng hiện tại; không có chú thích mâu thuẫn code.

## 1. Hợp đồng
| Mục | Giá trị | Ghi chú |
|---|---|---|
| Cách nạp | `<script src defer>` (classic), mỗi thẻ in một thẻ | Trình duyệt tải một lần; guard `window.productCardQuickAdd` chặn gắn listener lần hai |
| Sự kiện nhận (trên `document`) | `submit` (form quick add), `pointerenter` (capture, passive), `focusin` (passive), `change` (radio màu, PRD-08b), `click` (chỉ `a[data-quick-view]`, PRD-14) | Ủy quyền: không cần listener theo thẻ. `pointerenter`/`focusin` dùng chung cho đổ slide và prefetch quick view |
| API công khai (PRD-14) | `window.productCardQuickAdd = { drawer(), add(url, body, opener, beforeOpen) }` | Đối tượng truthy nên vẫn là guard chạy lặp; `quick-view.js` gọi (mục 2.5) |
| Thuộc tính đọc thêm (PRD-14) | `a[data-quick-view]`, `[data-quick-view-root]` + `data-quick-view-src` | Do `snippets/product-card.liquid` (`quick_view`) và [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) in |
| Sự kiện phát | **không** | Đã bỏ `cart:refresh` (xem 2.2) |
| Thuộc tính ghi | `data-swatch-selected` trên `[data-product-card]` (PRD-08b, bật/tắt theo có template); `href` của `.product-card__title` và `.product-card__button--options`; `data-slides-ready` trên `[data-product-card]`; `aria-disabled` + `data-loading` trên nút; `data-error` trên `.product-card__action` | CSS đọc `data-loading`/`data-error` |
| Chữ trạng thái | `data-adding`, `data-added`, `data-failed` trên `.product-card__status` (từ khóa `product_card.adding/added/add_error`) | JS không chứa chuỗi cứng |

## 2. Quyết định

### 2.1 Đổ slide 3..5 khi tương tác đầu (T06a)
- **Vấn đề:** ảnh slide 3..5 tải lúc load, kéo LCP và 57/57 ảnh slide (xem [product-card-liquid.md](product-card-liquid.md) mục 1.3).
- **Giải pháp:** `fillSlides` lắng nghe `pointerenter` (capture, vì `pointerenter` không nổi bọt) và `focusin`; tìm `closest('[data-product-card]')`, bỏ qua nếu đã có `data-slides-ready`; đặt thuộc tính, rồi `template.replaceWith(template.content.cloneNode(true))` cho từng `.carousel__slide > template`. Một lượt ghi DOM, không đọc layout.
- **Ưu:** JS chỉ 734 B gzip; không sửa `carousel-slider.js`.
- **Nhược (Biên bản):** không có JS → carousel chỉ 2 ảnh; lần hover đầu slide 3..5 trễ một nhịp.
- **Cách khác:** Biên bản chọn C trên nền A (eager hàng đầu). Phương án còn lại không được chép trong Biên bản mà tôi đọc: chưa xác minh, xem Câu hỏi mở.

### 2.2 Thêm giỏ: `load()` → `refresh()` → `open()`, không phát `cart:refresh` (C1-FIX2)
- **Vấn đề:** luồng cũ phát `cart:refresh` rồi mở drawer ngay: drawer mở với nội dung cũ (C1-I1 trượt: số lượng không khớp `/cart.js` lúc mở).
- **Giải pháp** (Biên bản 12-09 "A", chỉ sửa `product-card.js`): sau POST `form.action + '.js'` thành công: `drawer.load()` → `api.refresh()` (trả Promise) → `end()` (gỡ trạng thái nút), ghi `data-added`, rồi `drawer.open(button)`. Lỗi của `load`/`refresh` bị nuốt (`.catch(() => {})`) và drawer vẫn mở. Không phát `cart:refresh` vì cart-drawer cũng nghe sự kiện đó và sẽ tải đôi.
- **Đo:** Chromium 4/4 và Firefox 2/2 khớp `/cart.js` lúc mở (`product-card-c1-fix2-func.json`); trễ click → mở 1,4–1,9 s trên theme dev local (báo cáo nghiệm thu).
- **Ưu:** drawer luôn đúng giỏ; Esc trả focus về nút Add.
- **Nhược (Biên bản):** mở chậm khoảng 0,2–0,4 s (đo local lớn hơn, nêu ở trên); thẻ gọi `load()` của cart-drawer, tức phụ thuộc API nội bộ của drawer. **Nút giữ "đang thêm" đến khi mở: nếu `load()`/`refresh()` treo (mạng chết) thì nút kẹt** (P2, người dùng giữ).
- **Cách khác đã cân nhắc:** B, sửa `cart-drawer.js` (ví dụ `open` tự chờ refresh) — Biên bản: "xét lại ở PRD-14". Lý do loại B ở lượt này: chưa ghi nhận thêm ngoài việc để dành cho PRD-14.

### 2.3 Không có drawer → form submit thường
`document.querySelector('cart-drawer')` không có hoặc không có `open` → listener thoát, form POST `/cart/add` bình thường (AC-B1, T03 n2).

### 2.4 PRD-08b: chọn màu (listener `change`, ủy quyền trên `document`)
Nguồn: `docs/plans/product-card-swatch.md` §0; markup và lý do kiến trúc ở [product-card-liquid.md](product-card-liquid.md) mục 1.4.
- **Vấn đề:** ô màu radio chỉ đổi `:checked`; muốn đổi ảnh và link phải có JS, mà không được in sẵn ảnh mọi màu (≈ 240 `<img>`, hại perf).
- **Giải pháp:** khi `change` từ `input[data-swatch-url]`: (1) đặt `href` của `.product-card__title` và `.product-card__button--options` = `radio.dataset.swatchUrl`; (2) tìm `template[data-swatch-images="<radio.id>"]` và `.product-card__media`; (3) xóa mọi `.product-card__image--swatch` cũ; (4) `card.toggleAttribute('data-swatch-selected', !!template)`; (5) có template thì `media.prepend(template.content.cloneNode(true))`.
- **Hợp đồng:** cờ `data-swatch-selected` **chỉ bật khi màu có template**. Chọn màu không có ảnh khớp: ảnh swatch cũ bị xóa, cờ tắt, thẻ về ảnh gốc, chỉ link đổi (Biên bản 2026-12-10, làm rõ T03; mặc định nếu không phản đối). CSS dựa vào cờ để `display:none` carousel và ảnh gốc.
- **Ưu:** +154 B gzip (888 − 734); không đọc layout; không sửa `carousel-slider.js`; ảnh màu chưa chọn không tải (0 ảnh template bị request, T06-P1).
- **Nhược:** (a) phụ thuộc id radio = giá trị `data-swatch-images`: đổi một phía là gãy mà không báo lỗi; (b) không có JS thì radio vẫn bấm được nhưng ảnh/link không đổi (AC-B5 mới đạt một phần, còn nợ); (c) trần JS đã nâng lên 1.280 B gzip (Biên bản G2a 2026-12-09, từ 1.024; MẤT: bớt chỗ cho PRD-14).
- **Cách khác:** CSS `:has(:checked)` (loại, mục 1.4 của liquid doc). Cặp ảnh trong `<template>` để tái dùng cơ chế đổ slide 2.1.

### 2.5 PRD-14: luồng thêm giỏ dùng chung, `window.productCardQuickAdd` thành đối tượng
Nguồn: Biên bản `docs/plans/quick-view.md` 2026-12-11 (b) và §7. Code: `const quickAdd = (window.productCardQuickAdd = { drawer, add })` ở đầu file.
- **Vấn đề:** quick view cũng phải "POST `/cart/add.js` → `drawer.load()` → `api.refresh()` → đóng quick view → `drawer.open(opener)`". Chép luồng sang `quick-view.js` là lặp lần hai (CLAUDE §0.5 luật 4) và hai bản sẽ lệch khi sửa 2.2.
- **Giải pháp:** trước đây `window.productCardQuickAdd = true` chỉ làm cờ chống chạy lặp. Nay nó là đối tượng (vẫn truthy nên guard `if (!window.productCardQuickAdd)` giữ nguyên) với hai hàm:
| Hàm | Tham số | Trả về | Ghi chú |
|---|---|---|---|
| `drawer()` | không | phần tử `cart-drawer` có `open` là hàm, hoặc `null` | thay hai dòng kiểm tra cũ trong listener `submit` |
| `add(url, body, opener, beforeOpen)` | URL `.js`, `FormData`, phần tử mở lại focus, hàm chạy ngay trước khi mở drawer | `Promise`; **reject với payload lỗi của `/cart/add.js`** (đọc `description`) khi POST không ok | refresh drawer lỗi vẫn mở drawer |
Thẻ gọi `add` với `beforeOpen` = `end()` + `say(added)`; `quick-view.js` gọi với `beforeOpen` = xóa cache + `dialog.close()` ([quick-view-js.md](quick-view-js.md) mục 2.4).
- **Ưu:** một luồng cho hai nơi; người dùng chấp nhận mất vài chục byte JS lúc tải; hành vi thẻ giữ nguyên (T03b).
- **Nhược:** `quick-view.js` phụ thuộc đối tượng toàn cục này và thứ tự: `product-card.js` phải đã nạp (vỏ chỉ có khi `quick_view` bật, khi đó thẻ in `<script>` của `product-card.js`). **Bẫy:** đổi tên `drawer`/`add` hoặc đổi thứ tự tham số làm quick view thành submit thường (rơi về `!quickAdd`) mà không báo lỗi.
- **Cách khác:** (a) để `quick-view.js` tự gọi `cart-drawer`: lặp luồng (loại); (b) tách file `cart-add.js` dùng chung: thêm một request lúc tải (loại theo §0.5 luật 6). Biên bản chỉ ghi quyết định "lộ một hàm"; lý do loại (a)/(b) là suy luận theo CLAUDE §0.5, chưa có ghi riêng trong Biên bản (xem Câu hỏi mở).

### 2.6 PRD-14: loader quick view theo ý định
Code: hàm `qv` và ba `addEventListener` (`pointerenter` capture passive, `focusin` passive, `click`) ngay trước listener `submit`.
- **Vấn đề:** `quick-view.js` (~5 KB min) không được nằm trong JS lúc tải; nhưng click phải mở nhanh.
- **Giải pháp:** `qv(e)` tìm `a[data-quick-view]` từ `e.target`, đọc `data-quick-view-src` của `[data-quick-view-root]`; không có vỏ hoặc không có link thì không làm gì (trang không bật quick view không đổi hành vi). `pointerenter`/`focusin` gọi `import(src)` rồi `prefetch(link)`; `click` (bỏ qua `defaultPrevented`, nút khác trái, Ctrl/Meta/Shift) gọi `preventDefault()` và `open(link, e.detail)`. Import lỗi khi click: `location.assign(link.href)`.
- **Ưu:** 0 B quick view lúc tải; link vẫn là `<a href>` thật (mở tab mới, không JS vẫn đi tới trang sản phẩm). Đo: `product-card.js` +240 B gzip so với `dev` (báo cáo T06), trần kế hoạch +0,5 KB (nới +0,6 KB nếu vượt, Biên bản 12-11).
- **Nhược:** ý định tính theo NÚT: Tab qua N nút = N request HTML (đã biết). Loader chạy trong file mà thẻ nào cũng nạp, nên thêm hành vi cho thẻ không bật quick view là 0 (thoát sớm) nhưng vẫn 3 listener trên `document`.
- **Cách khác:** nạp `quick-view.js` bằng `<script type="module">` ở vỏ (loại, Biên bản: 0 B JS lúc tải). PRD-08c sẽ đổi điểm mở từ "Choose options" sang icon (loader sẽ cần đổi bộ chọn `a[data-quick-view]`).

## 3. Luồng
```
submit form[data-product-card-form]
  ├─ không có cart-drawer.open  → trình duyệt submit bình thường
  └─ preventDefault; nút data-loading + aria-disabled; status = data-adding
       fetch POST <action>.js (FormData, Accept: json)
        ├─ lỗi  → end(); status = error.description || data-failed; data-error trên .product-card__action
        └─ ok   → drawer.load() → api.refresh() → end(); status = data-added; drawer.open(button)
pointerenter | focusin  (lần đầu trên thẻ) → data-slides-ready, template → slide
change  input[data-swatch-url]  → href title + options; xóa .product-card__image--swatch cũ;
        toggle data-swatch-selected (= có template); prepend template.content vào .product-card__media
pointerenter | focusin  a[data-quick-view] (cần [data-quick-view-root]) → import(src).prefetch(link)
click                   a[data-quick-view] → preventDefault → import(src).open(link)   (lỗi → location.assign)
window.productCardQuickAdd.add(...)  ← gọi từ submit của thẻ VÀ từ quick-view.js
```
Sơ đồ submit ở trên: "fetch POST … drawer.load() → api.refresh() → end(); drawer.open(button)" nay nằm trong `quickAdd.add`, thẻ truyền `end()` + status vào `beforeOpen`.
Bấm lần hai khi `data-loading` còn: bị chặn (return sau `preventDefault`).

## 4. Vòng đời, dọn dẹp, editor
Không custom element: không `connectedCallback`/`disconnectedCallback`, không `AbortController`; listener gắn một lần trên `document` và sống cùng trang. Ủy quyền nên thẻ mới (Section Rendering API, editor nạp lại section) hoạt động không cần gắn lại. Thẻ đã chèn slide rồi bị thay markup mới: thẻ mới chưa có `data-slides-ready` nên đổ lại đúng. Hành vi trong theme editor: chưa xác minh bằng kiểm thật (AC-T01-N3 CHỜ NGƯỜI).

## 5. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 4.889 B | `wc -c assets/product-card.js`, 2026-12-10 (PRD-08: 3.509 B) |
| Raw gzip | 1.807 B | `gzip -c`, có chú thích, 2026-12-10 (PRD-08: 1.389 B) |
| Minified + gzip | **888 B** | T06-P3 báo cáo `docs/reports/product-card-swatch.md` (PRD-08: 734 B); tài liệu này chưa tự chạy lại minify. **Số này là TRƯỚC PRD-14.** |
| PRD-14 (loader + `productCardQuickAdd`) | **+240 B gzip** so với `dev` | báo cáo `docs/reports/quick-view.md` (T06-P1 / B4); tuyệt đối chưa đo lại |
| Sau PRD-14: raw / raw gzip | 6.218 B / 2.236 B | `wc -c`, `gzip -c`, có chú thích, 2026-12-11 |
Trần kế hoạch **≤ 1.280 B gzip** (Biên bản 2026-12-09, từ 1.024); JS toàn theme 13.308 B (13 file) ≤ 16 KB (T06-P3).

## 6. Rủi ro
Xem [product-card-liquid.md](product-card-liquid.md) mục 9. Riêng JS: (1) refresh treo → nút kẹt (P2, người dùng giữ); (2) phụ thuộc `load()`/`refresh()` của cart-drawer: đổi chữ ký ở [cart-drawer-js.md](cart-drawer-js.md) hay [cart-drawer-update-js.md](cart-drawer-update-js.md) làm gãy mà không báo lỗi (lỗi bị nuốt, drawer vẫn mở nhưng có thể nội dung cũ); (3) WebKit chưa kiểm chức năng.

## 7. Tự kiểm tra / Checklist khi sửa
1. Trang không có `cart-drawer` hoặc tắt JS: Add → form POST `/cart/add`, không lỗi console.
2. Có drawer: bấm Add → trong Network đúng 1 POST `/cart/add.js`, rồi 1 request section của drawer; **không** có hai lần tải section.
3. Lúc drawer mở, số lượng/dòng khớp `/cart.js`; Esc trả focus về nút Add.
4. Nút `aria-disabled="true"` + `data-loading` khi đang thêm; bấm thêm lần nữa không gửi POST thứ hai.
5. Biến thể hết hàng (POST lỗi): `data-error` hiện, status = `error.description` hoặc `data-failed`; nút dùng lại được.
6. Thẻ ≥ 3 ảnh: trước hover có 3 `<template>`, sau `pointerenter` đầu: 0 `<template>` và `data-slides-ready` có mặt; hover lần hai không đổi DOM.
7. `gzip` minified ≤ 1.280 B (hiện 888 B); `wc -c` raw ≈ 4.889 B.
8. (PRD-08b) Fixture `?view=qa-product-card`, thẻ có màu có ảnh khớp: chọn radio → `data-swatch-selected` có mặt, đúng 1–2 `img.product-card__image--swatch` ở đầu `.product-card__media`, `href` của tiêu đề và "Choose options" chứa `?variant=`.
9. (PRD-08b) Chọn màu khác có ảnh: ảnh swatch cũ bị thay (không cộng dồn, tối đa 2). Chọn màu không có template: 0 ảnh swatch, cờ tắt, ảnh gốc hiện, link đổi, không lỗi console.
10. (PRD-08b) Lúc tải: 0 request ảnh từ `template[data-swatch-images]`; sau chọn: chỉ ảnh của màu đó được tải.
11. (PRD-08b, cảm ứng `hover: none`): sau chạm chọn màu, ảnh 1 vẫn hiện (ảnh phụ opacity 0); xem P2 thứ tự nguồn ở [product-card-liquid.md](product-card-liquid.md) mục 9.
12. (PRD-14) Trang không có `[data-quick-view-root]` (setting tắt): hover/click "Choose options" không import gì, link đi tới trang sản phẩm, 0 lỗi console.
13. (PRD-14) Trang có vỏ: hover MỘT nút → 1 request `quick-view.js` + 1 request `?section_id=quick-view`; click → dialog modal; Ctrl+click mở tab mới, không dialog.
14. (PRD-14) Trong Console: `typeof window.productCardQuickAdd.add === 'function'` và `window.productCardQuickAdd.drawer()` trả `cart-drawer` (hoặc `null` khi trang không có drawer).
15. (PRD-14) Thẻ 1 biến thể "Add to cart" vẫn đúng sau refactor: 1 POST `/cart/add.js`, drawer mở (C1-I2: Seashell clutch bag, `/cart.js` đúng).

Cập nhật tài liệu này khi: đổi hợp đồng `data-swatch-*` hoặc `data-swatch-selected`, đổi luồng quick add, đổi tên thuộc tính/class ở mục 0, đổi chữ ký `load()`/`refresh()` của cart-drawer, đổi trần byte, đổi chữ ký `productCardQuickAdd.drawer/add` hoặc bộ chọn `a[data-quick-view]` (PRD-08c đổi điểm mở sang icon), hoặc PRD-16 dùng chung thẻ.

## Câu hỏi mở
- Phương án khác cho 2.1 (ngoài C) và lý do loại B ở 2.2: Biên bản không nêu chi tiết; hỏi lead/chủ dự án.
- Có nên thêm timeout cho `load()`/`refresh()` để nút không kẹt: người dùng đang giữ P2; cần chủ dự án quyết.
- (PRD-08b) Hành vi chọn màu trong theme editor (section nạp lại) và Firefox/WebKit đầy đủ chưa kiểm (nợ T01–T04); không JS thì ảnh/link không đổi (AC-B5 nợ). Ai trả: lead ở mốc template.
- (PRD-08b) Số 888 B gzip do báo cáo ghi; tài liệu chưa tự minify.
- (PRD-14, §0.5 luật 1) File có hai nhóm việc: hành vi thẻ và loader quick view. Kế hoạch §6b xếp loader vào "phần loader" của file này; có tách `quick-view-loader` hay không chưa được quyết. Cần lead/chủ dự án.
- (PRD-14) Lý do loại hai phương án khác ở 2.5 (tự gọi cart-drawer; file `cart-add.js` riêng) chỉ suy ra từ CLAUDE §0.5, Biên bản không ghi riêng; hỏi lead. Số tuyệt đối gzip sau PRD-14 chưa đo (chỉ có +240 B).
- Số minified + gzip 734 B (PRD-08) do báo cáo ghi; cần perf-auditor hoặc lượt sau chạy lại để xác nhận.
