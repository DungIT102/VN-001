# product-card.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-card.js`
Liên quan: [product-card-liquid.md](product-card-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-card.md` · báo cáo `docs/reports/product-card.md`

JS cổ điển (không phải custom element) cho thẻ sản phẩm (PRD-08), làm hai việc: (1) quick add: gửi form thêm giỏ bằng `fetch` rồi mở cart drawer; (2) đổ slide 3..5 của carousel từ `<template>` ở lần tương tác đầu với thẻ. Viết tay. Người nạp: chính `snippets/product-card.liquid` in `<script src defer>` khi thẻ có nút Add hoặc có carousel ([product-card-liquid.md](product-card-liquid.md) mục 3).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator; không có bản minified trong repo.
- Phụ thuộc ngầm (đổi là gãy mà không báo lỗi): `form[data-product-card-form]`, `[type="submit"]`, `.product-card__action`, `.product-card__status` và `data-adding`/`data-added`/`data-failed`, `[data-product-card]`, `.carousel__slide > template`, PRD-08b: `input[data-swatch-url]`, `template[data-swatch-images="<id radio>"]`, `.product-card__media`, `.product-card__image--swatch`, `data-swatch-selected`, `cart-drawer.open/load`, `api.refresh()` (xem [cart-drawer-update-js.md](cart-drawer-update-js.md)).
- Chú thích đầu file mô tả đúng luồng hiện tại; không có chú thích mâu thuẫn code.

## 1. Hợp đồng
| Mục | Giá trị | Ghi chú |
|---|---|---|
| Cách nạp | `<script src defer>` (classic), mỗi thẻ in một thẻ | Trình duyệt tải một lần; guard `window.productCardQuickAdd` chặn gắn listener lần hai |
| Sự kiện nhận (trên `document`) | `submit` (form quick add), `pointerenter` (capture, passive), `focusin` (passive), `change` (radio màu, PRD-08b) | Ủy quyền: không cần listener theo thẻ |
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
```
Bấm lần hai khi `data-loading` còn: bị chặn (return sau `preventDefault`).

## 4. Vòng đời, dọn dẹp, editor
Không custom element: không `connectedCallback`/`disconnectedCallback`, không `AbortController`; listener gắn một lần trên `document` và sống cùng trang. Ủy quyền nên thẻ mới (Section Rendering API, editor nạp lại section) hoạt động không cần gắn lại. Thẻ đã chèn slide rồi bị thay markup mới: thẻ mới chưa có `data-slides-ready` nên đổ lại đúng. Hành vi trong theme editor: chưa xác minh bằng kiểm thật (AC-T01-N3 CHỜ NGƯỜI).

## 5. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 4.889 B | `wc -c assets/product-card.js`, 2026-12-10 (PRD-08: 3.509 B) |
| Raw gzip | 1.807 B | `gzip -c`, có chú thích, 2026-12-10 (PRD-08: 1.389 B) |
| Minified + gzip | **888 B** | T06-P3 báo cáo `docs/reports/product-card-swatch.md` (PRD-08: 734 B); tài liệu này chưa tự chạy lại minify |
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

Cập nhật tài liệu này khi: đổi hợp đồng `data-swatch-*` hoặc `data-swatch-selected`, đổi luồng quick add, đổi tên thuộc tính/class ở mục 0, đổi chữ ký `load()`/`refresh()` của cart-drawer, đổi trần byte, hoặc PRD-14/PRD-16 dùng chung thẻ.

## Câu hỏi mở
- Phương án khác cho 2.1 (ngoài C) và lý do loại B ở 2.2: Biên bản không nêu chi tiết; hỏi lead/chủ dự án.
- Có nên thêm timeout cho `load()`/`refresh()` để nút không kẹt: người dùng đang giữ P2; cần chủ dự án quyết.
- (PRD-08b) Hành vi chọn màu trong theme editor (section nạp lại) và Firefox/WebKit đầy đủ chưa kiểm (nợ T01–T04); không JS thì ảnh/link không đổi (AC-B5 nợ). Ai trả: lead ở mốc template.
- (PRD-08b) Số 888 B gzip do báo cáo ghi; tài liệu chưa tự minify.
- Số minified + gzip 734 B (PRD-08) do báo cáo ghi; cần perf-auditor hoặc lượt sau chạy lại để xác nhận.
