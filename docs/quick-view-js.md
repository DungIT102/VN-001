# quick-view.js — lý do, giải pháp, ưu nhược điểm

File: `assets/quick-view.js`
Liên quan: [quick-view-liquid.md](quick-view-liquid.md) · [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [product-card-js.md](product-card-js.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/quick-view.md` §6b/§7 · báo cáo `docs/reports/quick-view.md`

ES module (không phải custom element) điều khiển MỘT phiên quick view: lấy HTML sản phẩm từ SRA, chèn vào hộp thoại, đổi biến thể, thêm giỏ, thông báo trạng thái. Nạp LƯỜI: không có thẻ `<script>` nào in nó; `product-card.js` `import()` nó khi khách có ý định (hover, focus hoặc click nút "Choose options"). Viết tay. Trách nhiệm duy nhất: phiên quick view. Gọi cart drawer CHỈ qua `window.productCardQuickAdd` (kế hoạch §6b).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator, không bản minified trong repo.
- Phụ thuộc ngầm (đổi là gãy mà không báo lỗi): mọi hợp đồng DOM ở [quick-view-liquid.md](quick-view-liquid.md) mục 0 và [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) mục 0; `window.productCardQuickAdd.{drawer, add}` ([product-card-js.md](product-card-js.md) mục 2.5); sự kiện `overlay:close` của [overlay-dialog-js.md](overlay-dialog-js.md); `script[src*="carousel-slider"]` trong phản hồi.
- **Trần byte đã nới (Biên bản 2026-12-11 T04, người dùng "ok"):** 5 KB minified / 2 KB gzip (từ 4 KB / 1,8 KB, rồi 4.096/1.843). Đo T04b: 4.914/1.982; báo cáo nghiệm thu: 4.914 min / 1.979 gzip. **Mất:** tổng JS theme ~15,5/16 KB gzip, còn ~0,9 KB cho PRD-08c.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Cách nạp | `import(src)` từ `product-card.js`, `src` = `[data-quick-view-root]` `dataset.quickViewSrc` |
| Export | `prefetch(link)` → `Promise<string>` (HTML, có cache theo URL); `open(link, detail)` → mở dialog |
| Thuộc tính `data-*` đọc | `[data-quick-view-root]`, `[data-quick-view-content]`, `[data-quick-view-status]` (+ `data-loading/error/adding/failed`), `[data-quick-view-form]`, `[data-quantity-field/input/action]` |
| Thuộc tính ghi | `aria-busy` trên link mở và trên `[data-quick-view-content]`; `data-state` trên vùng status; `data-loading` + `aria-disabled` trên nút Add; `data-section-stylesheet` trên thẻ `<style>` chèn; `aria-labelledby` của dialog |
| Sự kiện nghe | `overlay:close` (từ dialog, `once`); `change`, `click`, `submit`, `formdata` (ủy quyền trên `[data-quick-view-content]`); `shopify:section:load/unload` (xóa cache) |
| Sự kiện phát | Không |
| API gọi ngoài | `window.productCardQuickAdd.drawer()` và `.add(url, body, opener, beforeOpen)` |

## 2. Quyết định
### 2.1 Nạp lười theo ý định (Biên bản "A")
- **Vấn đề:** quick view ~5 KB min không được cộng vào JS lúc tải của mọi trang collection.
- **Giải pháp:** loader nhỏ trong `product-card.js` (mục 2.6 của [product-card-js.md](product-card-js.md)); `prefetch` chạy khi hover/focus, `open` chạy khi click. Cache theo URL trong `Map`; request lỗi bị xóa khỏi cache.
- **Ưu:** 0 B và 0 request quick view lúc tải: trang thật idle 0 module/0 HTML; hover nút 1 module + 1 HTML; hover lại 0 request thêm (C1-I3).
- **Nhược:** **Tab qua 14 nút = 14 request HTML** (mỗi nút 1 lần, "đã biết" trong báo cáo C1-I3). Ý định tính theo NÚT, không theo thẻ: hover thẻ không kích hoạt.
- **Cách khác:** gói JSON biến thể (Biên bản B, loại); xem [quick-view-liquid.md](quick-view-liquid.md) 1.1.

### 2.2 Markup luôn do máy chủ trả về
`render()` chỉ `DOMParser` → `importNode` vào `[data-quick-view-content]`. JS không dựng chuỗi HTML (CLAUDE §0.5 luật 2). `DOMParser` tạo tài liệu inert: `<script>` trong phản hồi không chạy; riêng `carousel-slider` được `import()` thủ công nếu `customElements.get` chưa có.

### 2.3 Đổi biến thể: fetch lại, chỉ phản hồi cuối thắng
- **Vấn đề:** đổi Color/Size nhanh liên tiếp; phản hồi cũ đến sau không được ghi đè.
- **Giải pháp:** `changeVariant` hủy request trước bằng `AbortController` (`ctx.pending`); `aria-busy="true"` trên nội dung; sau khi chèn, khôi phục số lượng (`restoreQuantity`, kẹp theo `max`) và focus lại radio cùng id.
- **Lỗi:** `restoreChecked` trả radio về lựa chọn tốt gần nhất, hiện trạng thái `error`, nội dung cũ vẫn dùng được.
- **Nhược:** mỗi lần đổi chờ ~150–300 ms (Biên bản); trong lúc chờ `submitForm` chặn gửi (variant id đã cũ) và nói lý do qua live region.

### 2.4 Thêm giỏ dùng chung với thẻ sản phẩm (Biên bản 2026-12-11)
- **Vấn đề:** luồng "POST `/cart/add.js` → `load()` → `refresh()` → mở drawer" đã có ở thẻ. Chép sang quick view là lặp (§0.5 luật 4).
- **Giải pháp:** `product-card.js` lộ `window.productCardQuickAdd.add`; `submitForm` gọi nó với `beforeOpen` = xóa cache + `dialog.close()`. Add thành công: dialog đóng rồi drawer mở. Lỗi: `add` reject với payload của `/cart/add.js`; quick view hiện `error.description` trong live region, dialog mở, nút dùng lại được (`setAdding(false)` trong `finally`).
- **Ưu:** một luồng cho hai nơi; mất vài chục byte JS lúc tải (người dùng chấp nhận).
- **Nhược:** quick view phụ thuộc vào `product-card.js` đã nạp. Không có `productCardQuickAdd` hoặc `drawer()` null thì submit thường (trang không có cart drawer) — `submitForm` return mà không `preventDefault`.
- **Bẫy:** Buy it now (`submitter.name === 'return_to'`) luôn submit thường tới checkout, kể cả khi quick view đang thêm.

### 2.5 `aria-disabled` thay vì `disabled` khi đang thêm
Nút Add dùng `aria-disabled="true"` + `data-loading` để focus ở lại nút (không nhảy mất). CSS làm mờ và đổi con trỏ; kèm chữ trạng thái (không chỉ màu).

### 2.6 Bỏ trường option khỏi dữ liệu gửi
Radio `quick-view-option-*` nằm trong form giỏ để dùng được bàn phím; listener `formdata` xóa chúng khỏi mọi lần gửi (kể cả submit thường), chỉ `id` và `quantity` còn lại.

### 2.7 Thẻ style chèn trước `showModal()`
`installStyle` lấy `style[data-section-stylesheet]` của phản hồi, tạo thẻ mới `textContent` và `prepend` vào root (thay nếu nội dung khác). Chỉ một thẻ. Lý do cơ chế: [quick-view-liquid.md](quick-view-liquid.md) mục 1.2. **Rủi ro:** phản hồi không có thẻ này (local dev) → không style; chỉ preview online xác nhận.

## 3. Luồng
```
hover/focus nút [data-quick-view]  → import(src) → prefetch(link)  → cache Map<url, Promise<html>>
click (không Ctrl/Meta/Shift/giữa) → preventDefault → open(link)
 open: link[aria-busy] chặn lặp → session cũ endSession → prefetch → render:
         parseSection → replaceChildren → installStyle → loadCarousel
       → aria-labelledby = QuickViewTitle-<id> → bindContent(signal) → showModal()
 trong lúc mở:
   change radio → changeVariant → fetch ?option_values → render → focus radio cũ
   click [data-quantity-action] → stepQuantity (min, max, ±1)
   submit → Buy it now? / không drawer? → submit thường
          → ctx.pending|adding? chặn + nói lý do
          → productCardQuickAdd.add(...) → cache.clear + dialog.close → drawer mở
 overlay:close → abort mọi thứ, say(), aria-labelledby về tiêu đề tạm, link.focus()
 mọi lỗi mở dialog → location.assign(link.href)  (rơi về trang sản phẩm)
```

## 4. Vòng đời, dọn dẹp, editor
Không custom element nên không `connectedCallback`. Dọn bằng một `AbortController` mỗi phiên (`session.controller`), `signal` gắn vào mọi listener `bindContent` và vào listener `overlay:close`; `overlay:close` abort cả `ctx.pending`, xóa status, gỡ `aria-busy`, trả focus về link (`{ focusVisible: false }` nếu `detail > 0`, tức chuột). Một phiên mỗi lúc (`session`). Editor: `shopify:section:load/unload` xóa `cache` (markup prefetch cũ). Hành vi trong editor thật: **chưa kiểm** (nợ báo cáo).
Trạng thái (Task.04): `loading` (đang nạp biến thể), `error` (nạp lỗi), `adding`, `failed` (thêm lỗi). `data-added` không đọc (xem [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) mục 0).

## 5. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 10.559 B | `wc -c assets/quick-view.js`, 2026-12-11 |
| Raw gzip | 3.567 B | `gzip -c`, có chú thích, 2026-12-11 |
| Minified | 4.914 B | Báo cáo nghiệm thu (T04b) |
| Minified + gzip | 1.979 B (T04b ghi 1.982) | báo cáo nghiệm thu; tài liệu này chưa tự minify |
Trần: **5 KB min / 2 KB gzip** (Biên bản). `product-card.js`: +240 B gzip lúc tải so với `dev` (báo cáo T06; trần Biên bản +0,6 KB). JS toàn theme ~15,5/16 KB gzip.

## 6. Hiệu năng (báo cáo T06, `docs/reports/quick-view.md`)
| Chỉ số | Kết quả | Điều kiện |
|---|---|---|
| Lighthouse Perf `/collections/all` mobile, A/B xen kẽ | dev 89 [82–92] n=8; quick view 91 [85–92] n=7; p=0,51; TBT p=0,86 | preview online; **tính ĐẠT theo "không hồi quy"** (Biên bản 2026-12-11 T06, người dùng "ok" phương án A) |
| Lighthouse Perf desktop | 100 | báo cáo |
| Lighthouse A11y | 100 | báo cáo |
| DOM lúc tải | +12 | báo cáo |
| Request thêm lúc tải | 0 | báo cáo |
| CLS khi mở dialog | 0 | T04-P1 |
**Nợ dự án:** collection mobile chưa ổn định ≥ 91 (TBT ~350 ms do Web Pixels/shop-js và lưới ~1.720 DOM) → việc perf riêng ở mốc template, sau PRD-08c.

## 7. Rủi ro và trạng thái biên
| Tình huống | Hành vi |
|---|---|
| Fetch lỗi khi mở | `location.assign(link.href)` (trang sản phẩm) |
| Không có vỏ | `open` rơi về `location.assign`; loader không chạy khi không có `[data-quick-view-root]` (B6) |
| Click lặp khi đang tải | `link[aria-busy]` bỏ qua |
| Mở thẻ khác khi phiên cũ còn | `endSession` hủy phiên cũ |
| Sản phẩm hết hàng | Server in "Sold out" disabled, không submit |
| Phụ thuộc `cart-drawer` | Không có drawer → submit thường |
| Treo `load()`/`refresh()` | Kế thừa P2 của thẻ ([product-card-js.md](product-card-js.md) 2.2) |
| Status lỗi ở 375 | Che ~12% track carousel (không trượt WCAG; P2 dời) |

## 8. Tự kiểm tra / Checklist khi sửa
1. Trang collection idle (Network): 0 request `quick-view.js`, 0 request `section_id=quick-view`.
2. Hover MỘT nút "Choose options": đúng 1 module + 1 HTML; hover lại: 0 request thêm; rê ngang thẻ (không vào nút): 0.
3. Click nút (không phím bổ trợ): dialog modal mở, tên = tiêu đề sản phẩm; Esc đóng và focus về đúng nút; Ctrl/Meta/Shift+click mở tab/trang mới bình thường.
4. Đổi Color: Network 1 request có `option_values`; đổi hai lần nhanh: request đầu bị hủy; giá, ảnh đầu, nút khớp biến thể; focus ở radio vừa chọn; số lượng giữ nguyên (kẹp theo `max`).
5. Add to cart: đúng 1 POST `/cart/add.js`, dialog đóng, cart drawer mở; `/cart.js` đúng variant (C1-I1c: 68445958471976 trên store dev).
6. Ép lỗi thêm giỏ (số lượng vượt tồn): dialog mở, live region đọc `error.description`, Add dùng lại được.
7. Buy it now: chuyển checkout, không qua `add.js`.
8. Đóng dialog giữa lúc fetch: không lỗi console, `aria-busy` của link gỡ.
9. Đo min/gzip: ≤ 5 KB / 2 KB (hiện 4.914/1.979); `product-card.js` +≤ 0,6 KB gzip lúc tải (hiện +240 B).
10. CLS khi mở = 0; axe 0 vi phạm ở vị trí nghỉ (sau `settle()`).

Cập nhật tài liệu này khi: đổi export/`data-*`/sự kiện ở mục 1, đổi chữ ký `productCardQuickAdd`, đổi trần byte, PRD-08c đổi điểm mở (icon), hoặc tách file.

## Câu hỏi mở
- Cách tính ngân sách JS theo trang (Biên bản T04: "thiếu thì hỏi lại"): tổng 16 KB tính toàn theme hay theo trang; người dùng quyết trước PRD-08c.
- Số 4.914 B min và 1.979/1.982 gzip lệch nhau 3 B giữa hai nguồn; tài liệu chưa tự minify. Cần perf-auditor chạy `node qa/js-size.cjs` lại.
- Tab qua mọi nút = N request HTML (đã biết): chưa có quyết định giới hạn (ví dụ chỉ hover/focus bằng chuột). Cần lead/chủ dự án.
- File làm nhiều nhóm việc (tải, biến thể, giỏ, trạng thái) trong 1 file ~245 dòng: kế hoạch §6b cố ý không tách (mỗi file là một request); ghi để review sau PRD-08c.
