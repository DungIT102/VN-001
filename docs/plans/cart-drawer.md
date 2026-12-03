# Kế hoạch cart-drawer (PRD-07)

Spec: `docs/specs/cart-drawer.md`. Đường: ĐẦY ĐỦ (JS, dữ liệu cart động, sửa layout + site-header).

## 0. Biên bản chốt
- 2026-12-02, người dùng "ok. Chốt đề xuất": **Phương án A** — section `cart-drawer` trong section group mới `overlay-group` (`custom.overlay`), khung `overlay-dialog` (PRD-01), dòng hàng = snippet `cart-line-item`, stepper = snippet `quantity-input`; `assets/cart-drawer.js` cập nhật bằng Cart API + bundled section rendering (server render HTML, JS thay vùng).
- Loại: B 0 JS (mỗi +/− tải lại trang); render client từ `/cart.js` (lặp markup, tiền sai market, JS nặng).
- 3 câu "ok" theo mặc định: (1) Phạm vi lõi: dòng hàng (ảnh, tên, biến thể, giá, −/số/+, xóa), Total, Checkout, chữ thuế/ship, ghi chú đơn hàng, giỏ rỗng. HOÃN: shipping estimator, mã giảm giá, checkbox điều khoản, View cart, thanh free shipping, cross-sell (sau PRD-08). (2) Dùng setting toàn cục `cart_*` có sẵn, KHÔNG lặp trong section; màu theo `drawer_color_scheme` toàn cục; toggle trong ảnh chưa có trong theme (show checkout button, show taxes text, view cart) → `docs/foundation-requests.md` FR-CD-1. (3) Người dùng merge chuỗi PRD-06 vào `dev` TRƯỚC khi builder bắt đầu (PRD-07 sửa `site-header.liquid`); thêm trang giỏ tối giản `templates/cart.json` + `sections/main-cart.liquid` cho đường không JS.
- Designer (mặc định đến khi có trả lời): ORDER NOTE mở ô nhập (`<details>` + textarea); ESTIMATE SHIPPING hoãn (không render); xóa dòng = nút icon `delete` cạnh stepper; mobile = panel toàn màn hình theo overlay-dialog; nút đóng giữ vị trí của overlay-dialog (phải) — không sửa file dùng chung; màu dùng token (#111111, #646464; #777777 trượt 4,48:1); giá dòng = thành tiền dòng (`line_item.final_line_price`), total `money_with_currency`, dòng `money` (theo market, không cứng).

- 2026-12-02 (lead, G2a, theo tài liệu Shopify qua MCP): thẻ `<script cart-drawer.js>` thêm vào layout ở T03a (khi file JS có), không ở T01; nút xóa là `<a href="{{ item.url_to_remove }}">` (mẫu Shopify, chạy không JS), JS nâng cấp; dòng hàng định danh bằng `line_item.key`; 422 vượt tồn kho = lỗi dòng. −/+ không JS: T01 xác minh; không có cách có tài liệu → lead bàn lại người dùng (AC-4). Đường không JS kiểm Chromium + WebKit.
- 2026-12-02 (lead, T01, MCP không có tài liệu −/+ không JS): đường không JS = trang `/cart` (main-cart) với ô số `updates[]` + nút "Update cart" (có tài liệu); −/+ (`type="button"`) chỉ in trong drawer, vốn chỉ mở được khi có JS. Id trang giỏ tiền tố `CartPage-` để không trùng drawer. AC-4 giữ nguyên ý (đổi số lượng không JS được).
- 2026-12-02 (người dùng, T01): MỌI giá trong giỏ (dòng, total, drawer và /cart) dùng `money_with_currency` (thay mặc định "dòng `money`").
- 2026-12-03 (người dùng "ok", C2 câu hỏi mở): (1) `[data-cart-total]` giữ làm móc cho PRD-08 (ước phí ship), chưa có mã đọc; (2) ảnh dòng `alt=""` vì tên sản phẩm là link ngay cạnh (tránh đọc lặp); (3) `import()` module cập nhật lỗi thì không thử lại: drawer vẫn mở/đóng, sửa giỏ qua đường không JS `/cart`. Sự cố "Esc không đóng" trên Chrome/Edge do extension (ẩn danh đóng ngay), không đổi code.
- 2026-12-03 (người dùng "ok", T04 A1): chữ lỗi tạm dùng `--stf-scheme-text` (status_error trượt tương phản scheme 3 = 1,57, scheme 4 = 3,79 → FR-CD-6, quay lại màu đỏ khi token đạt mọi scheme); busy chỉ làm mờ ảnh sản phẩm + `cursor: progress` + `aria-busy`, không mờ chữ (axe color-contrast khi busy); FR-CD-5 đóng.
- 2026-12-03 (người dùng "ok", T04): trần CSS đường drawer 3,35 → 3,9 KB min (chốt lại sau lần đo đầu); `cart-drawer-update.js` 5 → 5,5 KB min (nạp lười; JS mọi trang giữ ~3,3 KB). T04 được thêm `locales/en.default.json` (3 khóa: lỗi mạng, live "cập nhật: N món", live "đã xóa") và thuộc tính `data-*` chứa chuỗi trên `<cart-drawer>`. Thứ tự: liquid-builder → js-builder → css-builder.
- 2026-12-03 (người dùng "ok", T03b): JS cập nhật giỏ đo 6.427 B min (trần 3,5 KB) → **nạp lười**: `assets/cart-drawer.js` (mọi trang, mở/đóng, ≤ 2 KB min) + `assets/cart-drawer-update.js` (mới, tải bằng `import()` khi drawer mở lần đầu hoặc khi có `cart:refresh`, ≤ 5 KB min, dùng chung T04). Đúng quyết định lộ trình "JS cart nạp lười qua overlay:open". Chuỗi lỗi mạng: liquid-builder thêm ở T04.
- 2026-12-03 (người dùng "ok", T03a): long task khi mở drawer là chi phí style/layout của `showModal()` (tiền lệ PRD-01 AC-T06-P2). AC-T03a-P1(3) sửa: lúc tải 0 long task do script; lúc mở task ≤ 150 ms (CPU ×4); logic JS (không tính showModal) ≤ 5 ms. Tối ưu `contain`/`content-visibility` thân drawer + đo giỏ 20 dòng dời sang T06. AC-T03a-N2 (editor) CHỜ NGƯỜI, functional-qa soạn kịch bản.
- 2026-12-03 (người dùng "ok", T02 vòng 3): trần CSS đường drawer nâng lên 3,35 KB min (đo 3.309 sau scroll-margin 2.4.7). Focus ring ở 320×256 (≈ 1280@400%) vẫn bị cắt vì vùng cuộn overlay-dialog chỉ 32 px: ghi P2 + FR-CD-4 (overlay-dialog bỏ chân dính khi chiều cao thấp, chủ dự án quyết); AC-T02-A2 tính ĐẠT cho mọi cỡ có vùng cuộn đủ cao.
- 2026-12-03 (người dùng "ok", T02): trần CSS tách hai: đường drawer (cart-drawer + cart-line-item + quantity-input, mọi trang) ≤ 3,2 KB min (đo 3.173); main-cart (chỉ /cart) ≤ 1 KB min (đo 962). Chữ dùng class preset: liquid-builder thêm class preset vào markup ngay trong T02 (nhánh t02), css-builder xóa font-size/line-height tự đặt (FR-CD-3 đóng). Người dùng xác nhận: cỡ chữ ăn theo theme setting (preset), KHÔNG thêm setting cỡ chữ riêng cho section.
- 2026-12-02 (người dùng "ok", T01): trần DOM drawer = 35 + 18 × số dòng, không tính `<path>` SVG (đo 87 với 3 dòng; cũ 20 + 14 × dòng ước tính thấp: khung ~33, mỗi dòng ~18 do 3 icon span>svg).

## 1. AC của block
1. Cho trước giỏ n dòng, Khi bấm icon giỏ (JS bật), Thì drawer mở (`showModal`), tiêu đề "CART (n)" = `cart.item_count`, giá theo tiền tệ market (`money`/`money_with_currency`), focus vào dialog; Esc đóng và trả focus về icon.
2. Khi +/−/xóa/sửa ghi chú, Thì gọi `/cart/change.js` (ghi chú: `/cart/update.js`) kèm `sections` ≤ 5, thay HTML vùng giỏ; số đếm header cập nhật; focus giữ ở nút tương ứng (dòng bị xóa → tiêu đề danh sách); `aria-live` đọc kết quả; lỗi (vượt tồn kho, mạng) hiện thông báo tại dòng, không mất dữ liệu.
3. Giỏ rỗng: `cart_empty_message` + nút `cart_empty_button_label` → `cart_empty_button_link`, căn giữa, không chân.
4. Không JS: icon → `/cart` (main-cart): đổi số lượng, xóa, ghi chú, checkout hoạt động.
5. Perf: JS mới ≤ 3,5 KB min (defer, tổng theme ≤ 16 KB); CSS ≤ ~3,2 KB min tổng các file (trần ước tính, chốt sau đo); ảnh dòng `loading="lazy"` + width/height; CLS 0 khi cập nhật/đổi trạng thái; 0 request khi chưa thao tác.
6. A11y: axe 0; nút −/+/xóa có tên kèm tên sản phẩm (`t`); vùng chạm ≥ 24×24 (mục tiêu 44); trạng thái đang tải không chỉ bằng màu, `aria-busy`; Tab/Esc/focus trả về; tương phản ≥ 4,5:1.
7. Editor: section trong group render và JS chạy lại sau khi editor nạp lại section; 0 id trùng.

Issue 5W1H: drawer giỏ (What) sửa giỏ không rời trang (Why), từ icon giỏ mọi trang (Where), overlay-group + Cart API bundled section rendering (How).

## 2. File (đường dẫn · chủ · task)
| File | Việc | Chủ | Task |
|---|---|---|---|
| `sections/cart-drawer.liquid` | MỚI: markup, schema (không setting merchant), stylesheet | liquid-builder / css-builder | 01, 02, 04, 05 |
| `sections/overlay-group.json` | MỚI: `type: custom.overlay`, chứa `cart-drawer` | liquid-builder | 01 |
| `snippets/cart-line-item.liquid` | MỚI: một dòng hàng (+ stylesheet tầng 3) | liquid-builder / css-builder | 01, 02 |
| `snippets/quantity-input.liquid` | MỚI: −/số/+ (+ stylesheet tầng 3), dùng lại ở PRD-08 | liquid-builder / css-builder | 01, 02 |
| `sections/main-cart.liquid`, `templates/cart.json` | MỚI: trang giỏ tối giản dùng 2 snippet trên | liquid-builder / css-builder | 01, 02 |
| `layout/theme.liquid` | SỬA: `{% sections 'overlay-group' %}` cuối body, `<script src cart-drawer.js defer>` | liquid-builder | 01 |
| `sections/site-header.liquid` | SỬA nhỏ: `data-cart-drawer-trigger` trên link giỏ (không đổi markup khác) | liquid-builder | 01 |
| `assets/cart-drawer.js` | MỚI: custom element `cart-drawer` | js-builder | 03, 04 |
| `locales/en.default.json`, `locales/en.default.schema.json` | khóa `cart_drawer.*`, `cart.*` | liquid-builder | 01, 05 |
| `docs/foundation-requests.md` | FR-CD-1 toggle, FR-CD-2 giá trị chưa ánh xạ | lead | (đi cùng t01) |
Không động: `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `config/*`, base.css.

## 3. Cây block / preset
Section nguyên khối, không block, không preset (chỉ sống trong overlay-group); `enabled_on: { groups: ["custom.overlay"] }`. main-cart: section nguyên khối trong template cart.

## 4. Schema
`cart-drawer`: `settings: []` (cấu hình từ `settings.cart_*`, `drawer_color_scheme`); main-cart cũng vậy.

## 5. Hợp đồng DOM
- `<cart-drawer id="CartDrawer" data-section-id="{{ section.id }}">` bọc `render 'overlay-dialog', id: 'CartDrawer-Dialog', variant: 'drawer-end'`; title = `cart_drawer.title` nội suy count.
- Một `<form id="CartDrawer-Form" action="{{ routes.cart_url }}" method="post">`; danh sách `<ul role="list" id="CartDrawer-Items">`; mỗi dòng `<li class="cart-line-item" data-line="{{ forloop.index }}" data-key>`.
- `quantity-input`: `<button type="submit" name="…" formaction>` − / `<input type="number" name="updates[]" min="0">` / + ; xóa `button` icon `delete`. Cách gửi không JS (formaction tới `routes.cart_change_url` với line/quantity hoặc `updates[]` + nút cập nhật) — liquid-builder XÁC MINH bằng MCP ở T01, chọn cách Shopify hỗ trợ; tên truy cập qua `t` kèm tên sản phẩm.
- Ghi chú: `<details>` + `<textarea name="note">` khi `settings.cart_note`. Checkout: `<button type="submit" name="checkout">`.
- Vùng thông báo `<p class="visually-hidden" aria-live="polite" id="CartDrawer-Live">`; lỗi dòng `<p id="CartLine-Error-{{ key }}" role="alert">` rỗng sẵn.
- Số đếm header: section in `<template id="CartDrawer-CountTemplate">` chứa markup bubble y hệt site-header (chữ ẩn đã pluralize bằng `t`); JS chép vào `[data-cart-count]` — không re-render header.
- Link giỏ header: `<a … data-cart-drawer-trigger>`; JS nâng cấp thành `role="button"` + `aria-haspopup="dialog"`, xử lý Enter/Space.

## 6. Hợp đồng CSS
| Nhóm | Tầng | File |
|---|---|---|
| Bố cục panel, chân dính đáy, giỏ rỗng, thanh tiêu đề | 4 | cart-drawer stylesheet |
| Dòng hàng (ảnh 88, lưới tên/giá) | 3 | cart-line-item stylesheet |
| Stepper | 3 | quantity-input stylesheet |
| Trang giỏ | 4 | main-cart stylesheet |
| Đang tải (`[aria-busy]` mờ + giữ kích thước), lỗi | 4 (T04) | cart-drawer / cart-line-item |
Không `{% style %}`. Chữ: preset có sẵn; thiếu → FR. Chưa ánh xạ (88, 105, 72, 45, 14, #EDEDED): token gần nhất + FR-CD-2.

## 7. JS
`cart-drawer` (custom element): `open()`, bắt click `[data-cart-drawer-trigger]` (event delegation trên document, gỡ bằng AbortController), submit/click trong form → fetch `/cart/change.js` hoặc `/cart/update.js` với `sections: [section id]` (+ ≤ 4 khác), thay `#CartDrawer-Items` và chân từ HTML trả về, cập nhật count, `aria-live`, focus; chống bấm dồn (hủy request cũ). Lắng nghe `cart:refresh` trên document (cho PRD-08 thêm vào giỏ). Chịu editor nạp lại section (`connectedCallback` lại). Nạp `defer` mọi trang.

## 8. Asset / ảnh
Ảnh dòng `image_tag` widths 88/176, sizes 88px, lazy, width/height theo tỉ lệ ảnh (không cắt). Icon có sẵn: cart, close, minus, plus, delete.

## 9. Ngân sách
JS ≤ 3,5 KB min · CSS tổng ≤ ~3,2 KB min (ước tính, chốt sau đo) · DOM ≤ 35 + 18 × số dòng, không tính path SVG · 1 request JS mới · CLS 0.

## 10. Phạm vi ảnh hưởng
`layout/theme.liquid` (mọi trang), `sections/site-header.liquid` (1 thuộc tính), overlay-dialog (chỉ dùng, không sửa). Kiểm lại: header (icon giỏ, count), menu-drawer/localization dialog cùng trang (2 modal), mọi template.

## 11. Kiểm thử
Fixture `index.qa-cart-drawer`; giỏ 0/1/3/20 dòng, tên dài, không ảnh, vượt tồn kho; 1440/375/320; JS tắt; editor CHỜ NGƯỜI.

## 12. Rủi ro
- Cách gửi không JS của stepper phải xác minh (mục 5).
- DOM drawer có mặt mọi trang khi giỏ có hàng: chấp nhận, đo ở T06.
