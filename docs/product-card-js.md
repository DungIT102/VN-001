# product-card.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-card.js`
Liên quan: [product-card-liquid.md](product-card-liquid.md) · [product-card-sizes-liquid.md](product-card-sizes-liquid.md) · [quick-view-js.md](quick-view-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-card.md`, `docs/plans/product-card-hover.md` · báo cáo `docs/reports/product-card.md`, `docs/reports/product-card-hover.md`

JS cổ điển (không phải custom element) cho thẻ sản phẩm. Viết tay. Người nạp: `snippets/product-card.liquid` in `<script src defer>` khi thẻ có kính lúp, "+", vùng ảnh, nhóm màu hoặc lưới size ([product-card-liquid.md](product-card-liquid.md) mục 3). Từ PRD-08c (code ở f74f514) file làm các việc sau, TẤT CẢ bằng listener ủy quyền trên `document`:
1. thêm giỏ từ form thẻ (`+` hoặc ô size) rồi mở cart drawer;
2. nạp ảnh vùng 2..5 từ `<template>` ở lần rê chuột đầu vào thẻ;
3. chọn màu: đổi link, ảnh và lưới size;
4. loader quick view theo ý định (PRD-14);
5. lộ `window.productCardQuickAdd` cho `quick-view.js` (PRD-14).
**Đã BỎ ở PRD-08c:** `fillSlides` cho carousel (`.carousel__slide > template`), phụ thuộc vào `carousel-slider.js`, `focusin` để đổ slide. Nhóm việc 1–3 + 5 là "thẻ", 4 là "loader": xem Câu hỏi mở (CLAUDE §0.5 luật 1).

**PRD-20b (2026-12-23):** sau khi thêm, hành vi theo setting `cart_action_after_add`; `add()` resolve `'drawer' | 'stay' | 'leave'`. Xem mục 2.9.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator; không có bản minified trong repo (số byte min lấy từ báo cáo).
- **Trách nhiệm:** hành vi phía trình duyệt của một thẻ sản phẩm (không dựng markup lớn, không đặt style inline; chuyển trạng thái bằng thuộc tính `data-*`/`aria-*`).
- **Phụ thuộc ngầm (đổi là gãy mà không báo lỗi):** `[data-product-card]`, `form[data-product-card-form]`, `[type="submit"]` / `event.submitter`, `.product-card__action`, `.product-card__status` + `data-adding`/`data-added`/`data-failed`, `.product-card__zone-image > template`, `.product-card__media`, `.product-card__zone`, `.product-card__title`, `.product-card__image--swatch`, `input[data-swatch-url]`, `template[data-swatch-images="<id radio>"]`, `template[data-swatch-sizes="<id radio>"]`, `.product-card__sizes`, `data-swatch-selected`, `cart-drawer.open/load`, `api.refresh()` (xem [cart-drawer-update-js.md](cart-drawer-update-js.md)); `a[data-quick-view]`, `[data-quick-view-root][data-quick-view-src]`; `window.productCardQuickAdd.drawer/add` (người gọi: [quick-view-js.md](quick-view-js.md)).
- **Tên cũ → mới (PRD-08c):** `.carousel__slide > template` → `.product-card__zone-image > template`; `.product-card__button--options` (JS đặt `href`) → `a[data-quick-view]` + `.product-card__zone`; `focusin` đổ slide → không còn (chỉ `pointerenter` của chuột). Code theo tên cũ không báo lỗi.
- Chú thích đầu file mô tả đúng luồng hiện tại (đối chiếu 2026-12-11).

## 1. Giao diện công khai
| Mục | Giá trị | Ghi chú |
|---|---|---|
| Cách nạp | `<script src defer>` (classic), mỗi thẻ in một thẻ | Trình duyệt tải một lần; guard `if (!window.productCardQuickAdd)` chặn gắn listener lần hai |
| Sự kiện nhận (trên `document`) | `pointerenter` (capture, passive; hai listener: nạp ảnh vùng và prefetch quick view), `focusin` (passive, prefetch quick view), `change` (radio màu), `click` (chỉ `a[data-quick-view]`), `submit` (form thẻ) | Ủy quyền: không cần listener theo thẻ |
| API (PRD-14) | `window.productCardQuickAdd = { drawer(), add(url, body, opener, beforeOpen) }` | Truthy nên vẫn là guard; `quick-view.js` gọi (mục 2.5) |
| Sự kiện phát (trên `document`) | `cart:updated`, `detail: { source: 'product-card', outcome, opener }` (mục 2.9); `cart:refresh` CHỈ khi đã định rời trang mà vẫn còn ở lại |
| Thuộc tính đọc | `data-product-card`, `data-product-card-form`, `data-adding/added/failed`, `data-swatch-url`, `data-quick-view`, `data-quick-view-root`, `data-quick-view-src`, `template[data-swatch-images]`, `template[data-swatch-sizes]`, `data-after-add` và `data-after-add-url` trên `<cart-drawer>` | Do Liquid in |
| Thuộc tính ghi | `data-slides-ready` và `data-swatch-selected` trên `[data-product-card]`; `href` của `.product-card__title`, `.product-card__zone`, `a[data-quick-view]`; `data-loading` + `aria-disabled="true"` trên nút bấm; `data-error` hoặc `data-success` trên `.product-card__action`; `hidden` trên lưới size cũ | CSS đọc `data-loading`, `data-error`, `data-success`, `data-swatch-selected` |
| Chữ trạng thái | từ `data-adding/added/failed` của `.product-card__status` (khóa `product_card.adding/added/add_error`) hoặc `error.description` của `/cart/add.js` | JS không chứa chuỗi cứng |

## 2. Quyết định

### 2.1 Nạp ảnh vùng 2..5 khi chuột vào thẻ (PRD-08c; thay `fillSlides` của PRD-08)
- **Vấn đề:** ảnh vùng 2..5 không được tải lúc load (hại LCP/băng thông), nhưng phải có khi người dùng rê chuột vào vùng.
- **Giải pháp:** ảnh 2..5 ship trong `<template>` ở `.product-card__zone-image`. Listener `pointerenter` (capture, vì `pointerenter` không nổi bọt), chỉ xử lý `event.pointerType === 'mouse'`, tìm `closest('[data-product-card]')`, bỏ qua nếu đã có `data-slides-ready`; đặt thuộc tính, rồi `template.replaceWith(template.content.cloneNode(true))` cho từng `.product-card__zone-image > template`. Một lượt ghi DOM, không đọc layout. Cảm ứng và bàn phím **không** nạp (vùng chỉ có ở `hover: hover`; cảm ứng chỉ ảnh 1).
- **Ưu:** 0 request ảnh 2..5 lúc tải; C1-INT2 đo hover tải đúng 4 ảnh 2..5; thêm rất ít JS.
- **Nhược:** (a) không có JS thì ảnh 2..n không bao giờ nạp; (b) lần hover đầu trễ một nhịp; (c) chèn 4 ảnh trong một lượt gây long task ở CPU ×4 (50–65 ms, JS ~6 ms, còn lại render — AC-T03-P2 vế 5 trượt 2 lần; hiện còn nợ AC-T06-P3, mục 8).
- **Cách khác đã cân nhắc (Biên bản 2026-12-11 T03, người dùng "ok"):** A: `contain` trên khung ảnh vùng (0 B JS), đo lại ×3; vẫn trượt thì D: AC đo ở CPU ×1, ngưỡng ×4 thành nợ đo lại ở T06 cùng INP. Phương án cuối cùng được áp: báo cáo không ghi (Câu hỏi mở). Không có phương án JS khác (ví dụ `IntersectionObserver`) trong Biên bản.

### 2.2 Thêm giỏ: `load()` → `refresh()` → `open()`, không phát `cart:refresh` (PRD-08, C1-FIX2)
- **Vấn đề:** luồng cũ phát `cart:refresh` rồi mở drawer ngay: drawer mở với nội dung cũ (C1-I1 trượt: số lượng không khớp `/cart.js`).
- **Giải pháp** (Biên bản 12-09 "A", chỉ sửa `product-card.js`): sau POST `form.action + '.js'` thành công: `drawer.load()` → `api.refresh()` (Promise) → `beforeOpen()` (gỡ trạng thái nút, ghi `data-added`), rồi `drawer.open(button)`. Lỗi của `load`/`refresh` bị nuốt và drawer vẫn mở. Không phát `cart:refresh` vì cart-drawer cũng nghe sự kiện đó và sẽ tải đôi.
- **Đo:** Chromium 4/4, Firefox 2/2 khớp `/cart.js` lúc mở; click → mở 1,4–1,9 s trên theme dev local.
- **Ưu:** drawer luôn đúng giỏ; Esc trả focus về nút bấm (PRD-08c: về đúng ô size, T07-A1).
- **Nhược (Biên bản):** mở chậm ~0,2–0,4 s; phụ thuộc API nội bộ cart-drawer. **Nếu `load()`/`refresh()` treo (mạng chết) thì nút kẹt "đang thêm"** (P2, người dùng giữ).
- **Cách khác đã cân nhắc:** B, sửa `cart-drawer.js` (ví dụ `open` tự chờ refresh) — Biên bản: "xét lại ở PRD-14". Lý do loại ngoài việc để dành cho PRD-14: chưa ghi nhận.

### 2.3 Không có drawer → form submit thường
`document.querySelector('cart-drawer')` không có hoặc không có `open` → listener thoát trước `preventDefault`, form POST `/cart/add` bình thường (AC-B1).

### 2.4 Chọn màu (listener `change`; PRD-08b, mở rộng PRD-08c)
Nguồn: `docs/plans/product-card-swatch.md` §0; markup ở [product-card-liquid.md](product-card-liquid.md) mục 1.4.
- **Vấn đề:** radio màu chỉ đổi `:checked`; đổi ảnh/link/lưới size cần JS, mà không được in sẵn ảnh mọi màu (≈ 240 `<img>`).
- **Giải pháp:** khi `change` từ `input[data-swatch-url]`: (1) đặt `href` của `.product-card__title`, `.product-card__zone`, `a[data-quick-view]` = `radio.dataset.swatchUrl`; (2) `placeSwatchImages(card, template[data-swatch-images="<radio.id>"])`: xóa mọi `.product-card__image--swatch` cũ, `toggleAttribute('data-swatch-selected', !!template)`, rồi đặt ảnh vào `.product-card__zone-image` thứ k theo thứ tự (hover vùng k ra ảnh k), hoặc `prepend` vào `.product-card__media` khi thẻ không có vùng; (3) lưới size: có `template[data-swatch-sizes="<radio.id>"]` thì thay lưới `[data-product-card-form]` trong `.product-card__action` bằng bản của màu; không có template thì ẩn lưới cũ nếu nó là `.product-card__sizes` (`hidden = true`; form "+" đơn không bị ẩn); (4) gỡ `data-error` và xóa chữ `.product-card__status`.
- **Hợp đồng:** cờ `data-swatch-selected` **chỉ bật khi màu có template ảnh**. Không template: ảnh swatch cũ bị xóa, cờ tắt, thẻ về ảnh gốc, chỉ link đổi (Biên bản 2026-12-10).
- **Hợp đồng từ FIX-54 (2026-12-24): máy chủ cũng in trạng thái này.** `product-card.liquid` in sẵn `data-swatch-selected` và ảnh `.product-card__image--swatch` khi màu chọn sẵn có ảnh khác ảnh gốc của thẻ ([product-card-liquid.md](product-card-liquid.md) mục 1.12). File JS không đổi, vì trạng thái máy chủ in giống hệt trạng thái sau một lần bấm: `placeSwatchImages` xóa MỌI phần tử mang class `product-card__image--swatch`, kể cả `<template class="product-card__image--swatch">` còn chờ trong vùng. **Bẫy:** đổi tên class hay cờ ở một file thì ảnh màu cũ không bị xóa hoặc hai ảnh cùng hiện, không báo lỗi. Đừng coi cờ là "khách đã bấm màu".
- **Ưu:** không đọc layout; ảnh màu chưa chọn không tải; không cần restore lưới (màu có ≥ 2 size luôn có template riêng).
- **Nhược:** (a) phụ thuộc id radio = giá trị `data-swatch-images`/`data-swatch-sizes` (đổi một phía là gãy mà không báo lỗi); (b) không JS thì radio vẫn bấm được nhưng ảnh/link không đổi (AC-B5 mới đạt một phần); (c) >250 biến thể: không có template lưới theo màu, lưới cũ bị ẩn khi đổi màu (thẻ không có thêm giỏ theo màu đó, chỉ kính lúp) — chưa kiểm thật.
- **Cách khác:** CSS `:has(:checked)` (loại, liquid doc mục 1.4).

### 2.5 PRD-14: luồng thêm giỏ dùng chung, `window.productCardQuickAdd`
Nguồn: Biên bản `docs/plans/quick-view.md` 2026-12-11 (b), §7. Code: `const quickAdd = (window.productCardQuickAdd = { drawer, add })`.
- **Vấn đề:** quick view cũng phải "POST `/cart/add.js` → `drawer.load()` → `api.refresh()` → đóng quick view → `drawer.open(opener)`"; chép sang `quick-view.js` là lặp lần hai (CLAUDE §0.5 luật 4).
- **Giải pháp:** đối tượng (vẫn truthy, guard giữ nguyên) với hai hàm:
| Hàm | Tham số | Trả về | Ghi chú |
|---|---|---|---|
| `drawer()` | không | phần tử `cart-drawer` có `open` là hàm, hoặc `null` | |
| `add(url, body, opener, beforeOpen)` | URL `.js`, `FormData`, phần tử mở lại focus, hàm chạy ngay trước khi mở drawer | `Promise`; **reject với payload lỗi của `/cart/add.js`** (đọc `description`) khi POST không ok | refresh drawer lỗi vẫn mở drawer |
Thẻ gọi `add` với `body` = `new FormData(form, button)` (PRD-08c: `button` = ô size hoặc "+" bấm), `beforeOpen` = `end()` + `say(added)`; `quick-view.js` gọi với `beforeOpen` = xóa cache + `dialog.close()`.
**FIX-18 (2026-12-12): hợp đồng `add` hiện hành.** Nguồn: Biên bản `docs/plans/fix-add-cart-drawer-longtask.md`, chẩn đoán `docs/reports/fix-perf-add-cart-drawer.md`. Code: chuỗi `.then` cuối của `add`.
```js
.then(() => beforeOpen && (beforeOpen(), new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))))
.then(() => drawer.open(opener))
.catch(() => {});
```
| Hành vi | Chi tiết |
|---|---|
| Nhường | Có `beforeOpen`: chạy nó, rồi chờ 1 frame + 1 task, rồi `drawer.open`. Không có `beforeOpen`: mở ngay. Cả hai nơi gọi hiện tại đều truyền `beforeOpen`: `assets/product-form.js:81` (`onAdded`, quick view đóng dialog) và `assets/product-card.js:118` (`end()` + `say`) |
| Resolve | Sau khi `drawer.open` chạy xong |
| Reject | Chỉ khi POST `/cart/add.js` lỗi (payload có `description`) |
| Lỗi `beforeOpen`/`open` | Bị nuốt bởi `.catch(() => {})` (dòng đã vào giỏ rồi). Đây là P2 đã được chấp nhận; người gọi không biết drawer có mở hay không |
| Chặn nhấn lặp | Không thêm cờ mới; dựa vào `cart-drawer.open()` và việc quick view đã đóng |
- **Vấn đề:** đóng quick view và `showModal()` của drawer mỗi cái ép tính lại style ~680 phần tử; chạy trong cùng một task thì vượt 200 ms (long task).
- **Giải pháp:** tách hai lần tính style bằng một timer xếp trong `requestAnimationFrame`: timer chạy sau frame đã vẽ quick view đóng.
- **Vì sao rAF + `setTimeout`:** rAF đơn chạy TRƯỚC khi vẽ, nên `open` vẫn có thể dính cùng task với lần tính style của frame đó; `setTimeout` bên trong rAF chạy sau frame. `scheduler.yield` có trong kế hoạch như lựa chọn "nếu có", builder chọn cách nhỏ nhất đo được đạt AC; lý do không dùng nó chưa được ghi riêng (Câu hỏi mở). **Bẫy:** tab ẩn thì rAF bị hoãn đến khi tab hiện: drawer mở trễ, không mất dữ liệu.
- **Số đo** (Chromium, CPU ×4, trung vị long task, `docs/perf/fix-18-add-trace-*.json`, `fix18-after*-quickadd-*.json`, `fix18-after-repeat.json`):
| Luồng | Viewport | Trước | Sau |
|---|---|---|---|
| Quick view → Add | 1440 | 223 ms | 176 ms |
| Quick view → Add | 375 | 207 ms | 155 ms |
| Quick add thẻ | 1440 | 155 ms | 132 ms |
| Quick add thẻ | 375 | 132 ms | 125 ms |
| `product-card.js` gzip (theo lead) | | 1.231 B | 1.258 B (+27 B) |
AC-B1 được nới (người dùng chốt hướng A, 2026-12-12) thành giảm ≥ 20% ở cả 1440 và 375 so với trước sửa; ngưỡng ban đầu 130 ms là ước tính quá lạc quan. Còn lại task lớn nhất ≈ 1 lần tính style ~686 phần tử, JS không chẻ thêm được.
- **Cách khác đã cân nhắc:**
| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| Cách 2: cô lập luật `:has()` của `.product-card`, sửa CSS thẻ | Có thể giảm gốc của tính style | Chạm CSS dùng chung, nguyên nhân chưa chứng minh | Loại lúc này; chuyển `docs/refactor-backlog.md` |
| Mở drawer chồng lên quick view (không đóng trước) | Bỏ một lần tính style | Hai dialog modal chồng nhau: loại vì a11y | Loại |
| Hoàn tác (C) | Đơn giản | Mất 21–25% cải thiện | Loại |
- **Ưu:** −21% (1440) và −25% (375) long task quick view, +27 B gzip, không đổi chữ ký.
- **Nhược:** `open` trễ ≥ 1 frame; lỗi `beforeOpen`/`open` bị nuốt.

**FIX-19 (2026-12-13): `add` báo "đã thêm" sau khi mở drawer.** Nguồn: `docs/plans/fix-cart-added-announce.md` (WCAG 4.1.3: sau Add, vùng live của drawer rỗng). Code hiện hành:
```js
.then((loaded) => (api = loaded)?.refresh())
...
.then(() => { drawer.open(opener); api?.announce('added'); })
```
| Hành vi | Chi tiết |
|---|---|
| Thứ tự | POST → `drawer.load()` → `refresh()` → `beforeOpen` → frame + task → `drawer.open(opener)` → `api?.announce('added')` |
| Luôn gọi | `announce` được gọi cả khi refresh lỗi; drawer tự im lặng (`refresh()` xóa `messages.added` trước khi chạy). Chi tiết quyết định và bẫy: [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 9 |
| Chữ ký | `add(url, body, opener, beforeOpen)` không đổi; reject chỉ khi POST lỗi (422: 0 lần "Added") |
| Phụ thuộc mới | tên `announce` của `attach()` trong `cart-drawer-update.js`; đổi tên: mất thông báo, không báo lỗi (`api?.`) |
| Người gọi `add` | `assets/product-form.js` (quick view, PDP 17c), `assets/product-card.js` (thẻ): một nơi sửa phủ cả hai |
| Byte | gzip 1258 → 1283 (+25, trần +25 B; nạp lúc tải) |

**Hợp đồng gốc (PRD-14):**
- **Ưu:** một luồng cho hai nơi; hành vi thẻ giữ nguyên.
- **Nhược:** `quick-view.js` phụ thuộc đối tượng toàn cục và thứ tự nạp. **Bẫy:** đổi tên `drawer`/`add` hoặc thứ tự tham số làm quick view thành submit thường mà không báo lỗi.
- **Cách khác:** (a) `quick-view.js` tự gọi `cart-drawer`: lặp luồng; (b) tách `cart-add.js`: thêm một request lúc tải (§0.5 luật 6). Biên bản chỉ ghi "lộ một hàm"; lý do loại là suy theo CLAUDE §0.5, chưa có ghi riêng (Câu hỏi mở).

### 2.6 PRD-14: loader quick view theo ý định (PRD-08c đổi đích sang icon)
Code: hàm `qv` và ba `addEventListener` (`pointerenter` capture passive, `focusin` passive, `click`).
- **Vấn đề:** `quick-view.js` (~5 KB min) không được nằm trong JS lúc tải, nhưng click phải mở nhanh.
- **Giải pháp:** `qv(e)` tìm `a[data-quick-view]` từ `e.target` (PRD-08c: đó là icon kính lúp `a.product-card__icon--quick-view`, không còn nút "Choose options"), đọc `data-quick-view-src` của `[data-quick-view-root]`; không có vỏ hoặc link thì không làm gì. **PRD-08d: `a[data-quick-view]` nay gồm cả `a.product-card__swatch-more` ("+N") khi thẻ có quick view; code JS KHÔNG đổi** (selector chung bắt luôn link mới). Hệ quả: click/Enter trên "+N" mở quick view; chọn màu thì `href` của "+N" đổi theo `radio.dataset.swatchUrl` (như kính lúp) nên quick view mở đúng màu đang chọn. Quyết định lead (T01 P2-3), nhất quán với kính lúp. Khi thẻ không có quick view (ví dụ `product-recommendations`), "+N" không có `data-quick-view`, JS không đụng tới: link thường tới trang sản phẩm. `pointerenter`/`focusin` gọi `import(src)` rồi `prefetch(link)`; `click` (bỏ qua `defaultPrevented`, nút khác trái, Ctrl/Meta/Shift) `preventDefault()` rồi `open(link, e.detail)`; import lỗi: `location.assign(link.href)`.
- **FIX-34 (2026-12-22): dưới 48em loader không làm gì.** `qv` tìm link trước, rồi `if (!link || !matchMedia('(min-width: 48em)').matches) return;`, đứng trước mọi `preventDefault()` và `import()`. Nhờ vậy kính lúp (CSS đã ẩn) và "+N" chạy như link thường, không prefetch, không tải `quick-view.js`. Mọi mô tả "mở quick view" trong mục này chỉ đúng từ 48em. Lý do: thẻ trên điện thoại bỏ quick view (Biên bản `docs/plans/mobile-real-device.md` mục 0, Phần 3). `matchMedia` đọc theo TỪNG sự kiện, không lưu lúc tải, vì xoay hoặc đổi cỡ máy có thể vượt mốc. **Bẫy:** mốc phải trùng CSS của thẻ (`48em`); lệch thì có nút hiện mà không mở quick view, hoặc ngược lại. Đừng bỏ `data-quick-view` khỏi "+N": mục 2.4 cần nó để đổi `href` theo màu. Tăng +28 B gzip (báo cáo).
- **Ưu:** 0 B quick view lúc tải; link vẫn là `<a href>` thật.
- **Nhược:** ý định tính theo link: Tab qua N icon = N request HTML (PRD-08d: "+N" là thêm một link như vậy trên thẻ có quick view; chưa đo số request prefetch tăng thêm). Loader nằm trong file mọi thẻ đều nạp.
- **Cách khác:** nạp `quick-view.js` bằng `<script type="module">` ở vỏ (loại, Biên bản PRD-14: 0 B JS lúc tải).

### 2.7 PRD-08c: ô size là nút submit, trạng thái gắn trên nút bấm
- **Vấn đề:** một form có nhiều ô size; cần biết ô nào được bấm và chỉ ô đó hiện "đang thêm".
- **Giải pháp:** `const button = event.submitter || form.querySelector('[type="submit"]')`; `new FormData(form, button)` đưa `name=id value=<variant>` của ô vào body; `data-loading` + `aria-disabled="true"` đặt trên đúng nút đó (không dùng `disabled` để giữ focus); `data-loading` đã có thì `return` sau `preventDefault` (bấm lặp bị bỏ, ô khác không bị ảnh hưởng). Kết quả `say(text, isError)`: ghi `status.textContent` và `toggleAttribute('data-error')` trên `.product-card__action`.
- **Ưu:** form của "+" và lưới dùng chung một đường code; không JS vẫn thêm được.
- **Nhược:** `FormData(form, submitter)` là API tương đối mới (trình duyệt quá cũ: chưa xác minh); `aria-disabled` không chặn click, việc chặn là ở dòng `if (button.hasAttribute('data-loading')) return`.
- **Cách khác:** Biên bản không ghi riêng cho điểm này (ràng buộc người dùng: bấm ô là thêm luôn).

### 2.8 Phát `cart:updated` sau mỗi lần thêm (PRD-20a)
- **Vấn đề.** `add` chỉ làm mới ngăn giỏ. Trang `/cart` (giỏ trống có thẻ gợi ý) vẫn báo trống.
- **Giải pháp.** Cuối chuỗi `add`, sau khi ngăn giỏ đã mở: `document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: 'product-card' } }))`. Một lần cho mỗi dòng thêm thành công; POST lỗi thì không phát.
- **Ai đi qua đây:** thẻ sản phẩm, quick view, và trang sản phẩm (đường `quickAdd.add`). **Nơi nghe duy nhất:** `assets/cart-page.js` (Grep 2026-12-23); ngoài `/cart` không ai nghe.
- **Ưu:** bên phát không cần biết trang nào đang mở. **Nhược:** listener mới cho `cart:updated` sẽ nhận sự kiện từ cả ba đường.
- **Bẫy:** đừng phát `cart:refresh` ở đây, ngăn giỏ sẽ làm mới hai lần.
- **Byte:** gzip nguyên file 3.036 → 3.174 B (code-reviewer T03; không minify, không so với bảng mục 5).

### 2.9 Hành vi sau khi thêm (PRD-20b)
Nguồn: Biên bản `docs/plans/cart-tools.md`, hợp đồng H6–H8 của `docs/tasks/cart-tools-b.md`; code `afterAdd`, `destination`, `leave`, `settleLeaving`, `cardFeedback`. Các bảng ở mục 2.2 và 2.5 mô tả nhánh `drawer`.
- **Vấn đề.** Setting `cart_action_after_add` có 5 giá trị nhưng trước đây luôn mở ngăn giỏ.
- **Giải pháp.** `sections/cart-drawer.liquid` in `data-after-add` và `data-after-add-url` trên `<cart-drawer>`. `add()` đọc SAU khi POST thành công (chữ ký không đổi) và resolve ra `outcome`:

| `outcome` | Khi | `add()` làm | Nơi gọi làm |
|---|---|---|---|
| `drawer` | giá trị `drawer`, giá trị lạ, hoặc URL không dùng được | `load` → `refresh` → `beforeOpen` → `open` → `announce('added')` | thẻ đã báo trong `beforeOpen` |
| `stay` | `none`; `page` khi trang có `<cart-page>`; không còn ngăn giỏ sau POST | làm mới ngăn giỏ, KHÔNG mở, KHÔNG gọi `beforeOpen`/`announce` | tự báo "added" |
| `leave` | `page`, `checkout`, `custom` còn lại | `location.assign(url)` | giữ nút bận, rồi xóa chữ trạng thái |

**Chỉ nhận `http:` và `https:`.** `destination()` dựng `new URL(url, location.href)` (đường dẫn tương đối cũng qua). Link tùy chỉnh do merchant nhập có thể là `javascript:`; khi đó, hoặc URL hỏng, hoặc trống, thì mở ngăn giỏ như `drawer`. Liquid cũng đổi `custom` trống thành `drawer`.

**`leave` resolve muộn.** Nút giữ `data-loading` tới lúc trang đi để không thêm hai lần. Nếu trang vẫn ở đó thì `settleLeaving()` chạy, một lần cho mỗi đợt rời:

| Khi nào | Vì sao |
|---|---|
| `pageshow` với `persisted` | khách bấm Back, trình duyệt khôi phục trang từ bộ nhớ (BFCache) với giỏ cũ |
| sau 8000 ms (`LEAVE_TIMEOUT_MS`) | link không rời trang (`#`, file tải về) |

Nó resolve các `add` đang chờ, phát `cart:refresh` rồi `cart:updated` (`outcome: 'leave'`, không `opener`).

**Trạng thái của thẻ là `data-success`, không phải `data-added`.** `data-added` là thuộc tính CHỮ có sẵn trên `.product-card__status`. Bản đầu dùng trùng tên nên `:has([data-added])` luôn khớp (code-reviewer P0). `data-success` chỉ đặt khi `stay` và thẻ không nằm trong `<cart-page>`; gỡ ở lần thêm kế và khi đổi màu (cùng `data-error`). `say(text, state)`: `state` là tên thuộc tính làm CSS hiện dòng chữ; không có thì chỉ trình đọc nghe.

- **Ưu:** một nơi quyết định cho thẻ, quick view, trang sản phẩm; tắt JS hoặc không có ngăn giỏ vẫn gửi form như cũ. **Nhược:** setting gắn vào phần tử của ngăn giỏ, không có `<cart-drawer>` thì mọi giá trị đều mất; `leave` để promise treo tới 8 giây.
- **Cách khác:** Biên bản chỉ chốt bảng hành vi; không ghi phương án khác cho cách truyền `data-*`.
- **Kiểm** (Lịch sử task, 2026-12-23): `none` ở 3 nơi 9/9 trên Chromium (1440, 375) và WebKit; `page`/`checkout`/`custom`/`drawer` 12/12 (Chromium 1440); ca lỗi 422 10/10; CLS cao nhất 0,0112. **Chưa kiểm:** Back từ BFCache thật (theme dev gửi `no-store`, `persisted` = false 8/8; chỉ giả lập đạt 4/4), so danh sách request với `dev`, Firefox, cảm ứng, NVDA/VoiceOver.
- **Nợ:** thêm từ thanh mua dính với `none`: câu báo nằm ở nút chính, có thể ngoài màn hình.

**FIX-45 (2026-12-24): ở `/cart` không bao giờ mở ngăn giỏ.** Thay phần liên quan `/cart` của bảng trên. Nguồn: `docs/plans/fix-cart-page-icon.md`.

| Khi trang có `<cart-page>` | Outcome |
|---|---|
| `drawer` (mặc định), `page`, `none`, hoặc action không có URL hợp lệ | `stay`: làm mới ngăn giỏ, trang tự vẽ lại và báo |
| `checkout`, `custom` có URL | như cũ (rời trang) |
| `cart-page.js` chưa chạy (`isCartPageDeaf()`) và action khác `none` | `location.reload()`, outcome `leave` |

- **Được:** món vừa thêm luôn hiện ra, không còn hai giỏ. **Mất:** lần tải lại ở đường hỏng không có câu đọc "đã thêm" (P2).
- **Vì sao `reload()` chứ không `assign()`:** URL có `#...` chỉ cuộn, không tải lại.
- **Nợ:** action `none` khi `cart-page.js` chưa chạy; Firefox có thể đè cú bấm sang trang khác trong lúc `import()` (backlog).
- **Smoke:** `node qa/cart-quick-add.cjs empty`: ở `/cart` trống bấm thêm nhanh = 0 `dialog[open]`, 0 tải trang, tổng khớp `/cart.js`.

### 2.10 `import()` quick view nhận URL đầy đủ (FIX-42, 2026-12-23)
Trong `qv`: `import(new URL(src, location.href))`. File là script thường (mục 1); theme editor nạp nó từ tên miền khác, `import('//…')` sẽ lỗi, khi bấm kính lúp trang chuyển sang trang sản phẩm thay vì mở dialog, **chỉ trong editor** (theo nhánh `catch`, đọc code). Lý do: [cart-drawer-js.md](cart-drawer-js.md) mục 1.1. Máy kiểm: `node qa/cross-origin-import.cjs cross`, ca `d-quick-view`. **Chưa kiểm:** xem nhanh trong editor thật.

## 3. Luồng
```
submit form[data-product-card-form]
  ├─ không có cart-drawer.open  → trình duyệt submit bình thường (/cart/add)
  └─ preventDefault; button = submitter; nút data-loading + aria-disabled; status = data-adding
       quickAdd.add(action+'.js', FormData(form, button), button, beforeOpen)
        ├─ lỗi → end(); status = error.description || data-failed; data-error trên .product-card__action
        └─ ok  → outcome 'drawer' (load → refresh → open) | 'stay' (làm mới, báo tại chỗ) | 'leave' (location.assign) — mục 2.9
pointerenter (chuột, lần đầu trên thẻ) → data-slides-ready; template → ảnh vùng 2..n
change  input[data-swatch-url]        → href title/zone/kính lúp; ảnh swatch vào .product-card__zone-image;
                                        thay/ẩn lưới size; gỡ data-error
pointerenter | focusin  a[data-quick-view] (từ 48em, cần [data-quick-view-root]) → import(src).prefetch(link)
click                   a[data-quick-view] → (dưới 48em: link thường) → preventDefault → import(src).open(link)  (lỗi → location.assign)
window.productCardQuickAdd.add(...)   ← gọi từ submit của thẻ, quick view và trang sản phẩm; xong thì phát cart:updated
```

## 4. Vòng đời, dọn dẹp, editor
Không custom element: không `connectedCallback`/`disconnectedCallback`/`AbortController`; listener gắn một lần trên `document`, sống cùng trang. Ủy quyền nên thẻ mới (Section Rendering API, editor nạp lại section) hoạt động không cần gắn lại; thẻ mới chưa có `data-slides-ready` nên nạp ảnh đúng. Hành vi trong theme editor thật: chưa kiểm (nợ, báo cáo PRD-08c).

## 5. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 7.285 B | `wc -c assets/product-card.js`, 2026-12-11 |
| Raw gzip (có chú thích) | 2.614 B | `gzip -c`, 2026-12-11 |
| Minified | **3.193 B** | báo cáo nghiệm thu PRD-08c; trần **3.300 B** (Biên bản T04: nới từ 3.151, +149 B ≈ +60 B gzip, người dùng "có nới trần nhé") |
| Minified + gzip (FIX-19) | **1.283 B** | báo cáo kiểm FIX-19 2026-12-13: 1258 → 1283 (+25, đúng trần +25); các số min/raw ở trên là trước FIX-19, chưa đo lại |
| Minified + gzip (trước FIX-19) | **1.258 B** (min 3.265 B) | `node qa/js-size.cjs` (code-reviewer FIX-18, 2026-12-12); trước FIX-18 1.231 B / min 3.193 B cùng phương pháp. Số cũ 888 B (PRD-08b) là TRƯỚC PRD-14 và PRD-08c |
| JS lúc tải so `dev` | −4.306 B min | T06-P2: thẻ không còn kéo `carousel-slider.js` |
| JS toàn theme | 15.630 B gzip ≤ 16.384 B | báo cáo nghiệm thu |
Mục tiêu kế hoạch C4: JS lúc tải ≤ `dev` + 0,4 KB min (đạt, nhờ trừ carousel).

## 6. Rủi ro
Xem [product-card-liquid.md](product-card-liquid.md) mục 9. Riêng JS: (1) refresh treo → nút kẹt (P2); (2) phụ thuộc `load()`/`refresh()` của cart-drawer: đổi chữ ký là gãy không báo lỗi (lỗi bị nuốt, drawer mở với nội dung có thể cũ); (3) WebKit và Firefox cảm ứng thật chưa kiểm chức năng; (4) INP click "+" CPU ×4 = 32–208 ms chưa phân rã; (5) console `shop_events_listener … findProductAndVariantInCollection` khi form submit là script analytics của Shopify, chưa đối chiếu trên `dev`.

## 7. Tự kiểm tra / Checklist khi sửa
1. Tắt JS hoặc trang không có `cart-drawer`: bấm ô size/"+" → POST `/cart/add` (trang giỏ), có đúng variant, không lỗi console.
2. Có drawer: bấm ô size → đúng 1 POST `/cart/add.js` với `id` của ô, rồi 1 request section của drawer (không tải đôi); số lượng khớp `/cart.js`; Esc trả focus về ô đã bấm.
3. Khi đang thêm: ô có `data-loading` + `aria-disabled="true"`; bấm lần hai không gửi POST thứ hai; ô khác không đổi. Lỗi (variant hết hàng, 422): `data-error` trên `.product-card__action`, `.product-card__status` = `error.description` hoặc `data-failed`.
4. Thẻ ≥ 2 ảnh, chuột: trước hover có (n−1) `<template>` trong `.product-card__zone-image` và chưa có `data-slides-ready`; sau `pointerenter` đầu: 0 `<template>`, có `data-slides-ready`, Network +(n−1) ảnh; hover lần hai không đổi DOM. Cảm ứng/Tab: không nạp.
5. Chọn màu có ảnh khớp: `data-swatch-selected`, `.product-card__image--swatch` nằm trong `.product-card__zone-image` thứ k, `href` title/zone/kính lúp chứa `?variant=`, lưới size đổi sang lưới của màu. Chọn màu không có ảnh: cờ tắt, ảnh gốc hiện, link đổi, không lỗi console. (FIX-54) Cờ có thể có sẵn lúc tải; bấm sang màu khác rồi quay về màu đầu thì đúng ảnh đầu.
6. Trang không có `[data-quick-view-root]`: hover/click kính lúp không import gì, link đi tới trang sản phẩm. Trang có vỏ, từ 48em: hover MỘT icon → 1 request `quick-view.js` + 1 request `?section_id=quick-view`; click → dialog; Ctrl+click mở tab mới. Dưới 48em (FIX-34): chạm hoặc Enter "+N" → sang trang sản phẩm (kèm `variant=` nếu đã chọn màu), 0 dialog, 0 request `quick-view.js` kể cả khi focus. Lệnh (từ `tools/`): `node qa/fix34-card.cjs n3`.
7. Console: `typeof window.productCardQuickAdd.add === 'function'` và `.drawer()` trả `cart-drawer` hoặc `null`.
9. (FIX-18) Long task Add, Chromium CPU ×4: `node tools/qa/fix18-quickadd.cjs` (quick view → Add và quick add thẻ) và `TRACE=1 VW=1440 node tools/qa/product-form-core-t06-longtask.cjs` (lặp `VW=375`). Mong đợi: trung vị quick view ≤ 176 ms @1440 và ≤ 155 ms @375 (giảm ≥ 20% so với 223/207); quick add thẻ ≈ 132/125 ms. Chưa đo lại ở bước viết tài liệu. Kiểm thêm: quick view Add xong thì dialog đóng, drawer mở, Esc trả focus về opener.
8. `wc -c` raw ≈ 7.285 B; minified ≤ 3.300 B (đo 3.193); tổng JS theme ≤ 16.384 B gzip (đo 15.630).

10. (PRD-20b) Đặt `data-after-add="none"` trên `cart-drawer`, bấm "+": 1 POST, 0 `dialog[open]`, `.product-card__action[data-success]` hiện "Added to cart", nút hết `data-loading`.
11. (PRD-20b) `data-after-add="custom"`, `data-after-add-url="javascript:alert(1)"`: không chạy script, ngăn giỏ mở.
12. (PRD-20b) `data-after-add-url="#"`: sau 8 s nút bấm lại được.
13. (PRD-20b) `node qa/cart-after-add.cjs stay` (và `leave`, `drawer`, `cart`, `error`, `back`, `cls`) chạy từ `tools/`: 0 FAIL.

14. (FIX-42) `node qa/cross-origin-import.cjs cross` (từ `tools/`): ca `d-quick-view` PASS.

Số byte sau PRD-20b (min/gzip, `tools/qa/js-size.cjs`, 2026-12-23): 3460/1354 → 4509/1780 B. Số byte ở mục 5 là số cũ.

Cập nhật tài liệu này khi: đổi hợp đồng `data-swatch-*`, `data-slides-ready`, `data-swatch-selected`, `data-product-card-form`, đổi luồng thêm giỏ, đổi chữ ký `load()`/`refresh()` của cart-drawer hoặc `productCardQuickAdd.drawer/add`, đổi bộ chọn `a[data-quick-view]` (đang gồm kính lúp và "+N", xem [product-card-liquid.md](product-card-liquid.md) mục 1.8), đổi trần byte, hoặc PRD-16 dùng chung thẻ.

## 8. Nợ kiểm
AC-T06-P3 (long task CPU ×4 khi nạp ảnh vùng: lượt 2 = 9 long task 50–70 ms, lượt 3 = 0 trong 6 lần; đo lại ≥ 5 lần), INP click "+" CPU ×4, Firefox/WebKit cảm ứng thật, theme editor thật.

## Câu hỏi mở
- Phương án cuối cho AC-T03-P2 vế 5 (A `contain` hay D đo CPU ×1): báo cáo chỉ ghi nợ AC-T06-P3. Hỏi lead.
- Có nên thêm timeout cho `load()`/`refresh()` để nút không kẹt: người dùng đang giữ P2; chủ dự án quyết.
- Lý do loại B ở 2.2 và hai phương án khác ở 2.5 chỉ suy theo CLAUDE §0.5, Biên bản không ghi riêng; hỏi lead. Số gzip tuyệt đối sau PRD-14/08c chưa đo.
- (§0.5 luật 1) File có hai nhóm việc: hành vi thẻ và loader quick view; kế hoạch PRD-14 §6b xếp loader vào "phần loader" của file này, chưa quyết có tách `quick-view-loader` không. Lead/chủ dự án.
- (FIX-18, lead trả lời 2026-12-12) Không dùng `scheduler.yield`: Safari không có (cần polyfill) và nó không bảo đảm đi qua một lần render, nên không chắc tách được lần tính style của frame (lý do của js-builder vòng 1, lead duyệt). Byte tuyệt đối sau FIX-18 đã ghi ở mục 5.
- Hành vi >250 biến thể khi đổi màu (lưới cũ bị ẩn): xác nhận đây là ý muốn hay giới hạn chấp nhận. Chủ dự án.
- Số 3.193 B min lấy từ báo cáo; tài liệu chưa tự minify.
