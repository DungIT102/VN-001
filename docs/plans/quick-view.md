# Kế hoạch: quick-view (PRD-14), ĐÃ CHỐT

Spec `docs/specs/quick-view.md` (ảnh PNG). Đường ĐẦY ĐỦ (có JS, sửa file dùng chung).

## 0. Biên bản chốt
- 2026-12-10, người dùng: "A + 3 mặc định".
- **A (chọn):** Section Rendering API + JS nạp lười. Được: 0 B JS lúc tải trang; máy chủ giữ đúng giá/tồn kho/tiền tệ Markets; không trần 250 biến thể. Mất (chấp nhận): mỗi lần đổi option chờ 1 request (~150–300 ms, có trạng thái đang tải).
- **B (loại):** JSON biến thể phía client (+~2 KB JS, trần 250). Loại cứng: markup sẵn mỗi thẻ (DOM × 24); dựng DOM từ `/products/x.js`.
- Mặc định chốt: (1) "Choose options" mở quick view khi `card_quick_view_show` bật, vẫn là `<a href>` khi chưa có JS/mở tab mới; nút icon (`card_quick_view_icon`) ĐỂ SAU (mất: sản phẩm 1 biến thể chưa mở được quick view). (2) Cả modal và drawer theo cùng nội dung, drawer 1 cột; FR-QV-1 đề xuất mặc định `modal`. (3) "Buy it now" = submit thường `/cart/add` + `return_to` checkout, không `payment_button`.
- Mặc định spec áp luôn: thêm giỏ xong đóng quick view, mở cart drawer (U2); mobile 1 cột ảnh trên (D1); desktop chỉ cột phải cuộn (D2); scheme thật `card_quick_view_color_scheme` (D3, sửa trượt vendor); nút đóng overlay-dialog giữ nguyên (D4); ô size hết hàng disabled + gạch ngang (D6); 1 biến thể ẩn Color/Size, hết hàng hoàn toàn: "Sold out" disabled, ẩn Buy it now (D11); chọn màu đổi ảnh (D9, máy chủ render); viền ô size nhạt giữ (chữ trong ô nhận diện; ô chọn viền đậm 16:1).
- 2026-12-11, người dùng "ok" (đổi §6): CSS quick view chuyển từ stylesheet vỏ sang `{% stylesheet %}` của `sections/quick-view.liquid`; JS chèn thẻ `<style data-section-stylesheet>` của phản hồi SRA (tài liệu Shopify stylesheet subsetting). Được: 0 B CSS quick view lúc tải collection; CSS `quantity-input`/`carousel` đi kèm phản hồi. Mất (chấp nhận): theme dev local không cắt bundle, chỉ preview online chứng minh được (AC T03a); thẻ style không có → quay về vỏ (chỉ dời khối CSS).
- 2026-12-11 (T02b, người dùng "ok" 3 MĐ): (1) thêm swatch màu (`product_option_value.swatch`, không có thì ô chữ) + legend "Tên: giá trị đang chọn" vào markup section (máy chủ render, 0 JS); (2) rộng modal giữ `--stf-size-1024` đến khi FR-QV-2 có token ~965; (3) trần CSS section 7 KB raw. Lệch chấp nhận (lead, theo Biên bản/§3, vào câu hỏi designer): nút đóng tròn (D4), font tiêu đề = heading theme, nút theo token nút toàn cục, viền ô size theo `--stf-input-border` (≈3,3:1, đạt 1.4.11); vendor/tiêu đề/legend/View details in hoa cố định theo ảnh (ghi đè `--stf-tt-*` của merchant).
- 2026-12-11, người dùng "ok": (a) áp CLAUDE §0.5 từ T03b (mục 6b; T03a không kiểm lại); (b) luồng thêm giỏ dùng chung: `product-card.js` lộ một hàm, `quick-view.js` gọi lại (không chép); trần `product-card.js` lúc tải nới +0,5 → +0,6 KB min nếu đo vượt. Mất chấp nhận: vài chục byte JS lúc tải.
- 2026-12-11, người dùng yêu cầu: quick view LUÔN là modal; BỎ setting `card_quick_view_action` (xóa khỏi settings_schema + khóa locale schema `settings.quick_view_action`, `options.open_quick_view_drawer`, `options.open_modal`; người dùng cho phép sửa đúng phần này của vùng nền tảng). `quick-view-dialog` bỏ tham số `variant`; main-collection bỏ nhánh drawer. Thay FR-QV-1. Kiểm drawer ở T02b/T07 thành N/A. Làm ở Task.03c.
- 2026-12-11 (T04), người dùng "ok, có thể nới trần": trần `quick-view.js` nâng **5 KB min / 2 KB gzip** (từ 4.096/1.843; đo T04b = 4.914/1.982, do trạng thái tải/lỗi). MẤT: tổng JS theme ~15,5/16 KB gzip, còn ~0,9 KB cho PRD-08c (lead ưu tiên phương án ít JS; thiếu thì hỏi lại cách tính ngân sách theo trang).
- 2026-12-11 (T06), người dùng "ok" phương án A: AC-T06-P1 vế mobile tính ĐẠT theo tiêu chí KHÔNG HỒI QUY (A/B xen kẽ /collections/all mobile: dev 89 [82–92] n=8 vs quick view 91 [85–92] n=7, p Perf 0,51, TBT 0,86; A11y 100; +240 B product-card.js, +12 DOM, 0 request lúc tải). Nợ dự án: collection mobile chưa ổn định ≥ 91 (TBT ~350 ms do Web Pixels/shop-js + lưới ~1.720 DOM) → việc perf riêng trang collection ở mốc template (sau PRD-08c).
- Còn mở (designer, không chặn): D1–D11 spec §13.

## 1. AC của block
- B1 Cho trước collection có sản phẩm nhiều biến thể, setting bật, Khi bấm "Choose options", Thì quick view mở (luôn modal, Biên bản 12-11) với ảnh, vendor, tiêu đề, giá, Color/Size, số lượng, Add to cart, Buy it now, View details; không chuyển trang.
- B2 Khi đổi Color/Size, Thì giá, ảnh, hết hàng, nút, URL View details khớp biến thể (máy chủ render), có thông báo đang tải; biến thể không có/hết hàng: nút "Sold out" disabled.
- B3 Add to cart thành công: quick view đóng, cart drawer mở với giỏ mới; lỗi: thông báo trong dialog qua live region. Buy it now tới checkout (cả khi không có JS quick view).
- B4 (perf) Trang collection: JS lúc tải tăng ≤ 0,5 KB min so với `dev` @05137d7; `quick-view.js` chỉ tải khi có ý định mở, ≤ 4 KB min; mở dialog CLS trang = 0; Lighthouse collection mobile vẫn ≥ 91 ở mốc template.
- B5 (a11y) Tên dialog = tiêu đề sản phẩm khi đã nạp; focus vào dialog, nhốt focus, Esc đóng, trả focus về nút mở; Color/Size là fieldset+legend radio; axe 0 vi phạm khi mở (modal × 375/1440); vùng chạm ≥ 24 px; 100% bàn phím; reduced-motion.
- B6 Tắt setting hoặc trang không có vỏ: "Choose options" là link thường, không lỗi console.

Issue 5W1H: khách xem nhanh, chọn biến thể, thêm giỏ trên lưới collection khi bấm Choose options, để bớt chuyển trang, bằng SRA + JS nạp lười.

## 2. File (chủ · task)
- MỚI `sections/quick-view.liquid`: endpoint `?section_id=quick-view`, nội dung, không preset, giữ TOÀN BỘ `{% stylesheet %}` quick view (Biên bản 12-11) · liquid-builder + css-builder · 01/02/04/05.
- MỚI `snippets/quick-view-dialog.liquid`: vỏ, render `overlay-dialog` (variant LUÔN `modal` (Biên bản 12-11), scheme `card_quick_view_color_scheme`), không CSS, `data-quick-view-src` = URL `quick-view.js` · liquid-builder (markup) + css-builder (stylesheet) · 01/02/04.
- MỚI `assets/quick-view.js` (module, nạp lười) · js-builder · 03/04.
- SỬA `snippets/product-card.liquid`: nhánh `options` thêm `data-quick-view` khi bật; điều kiện in `product-card.js` · liquid-builder · 01.
- SỬA `assets/product-card.js`: loader ủy quyền · js-builder · 03.
- SỬA `sections/main-collection.liquid`: render vỏ một lần khi setting bật · liquid-builder · 01.
- SỬA `snippets/quantity-input.liquid`: tham số tùy chọn `name` (mặc định `updates[]`); không truyền thì đầu ra giữ nguyên byte · liquid-builder · 01.
- SỬA `locales/en.default.json`, `en.default.schema.json` · liquid-builder · 01/05.
- Fixture `templates/collection.qa-quick-view.json` (gitignored) · liquid-builder · 01.
- `docs/foundation-requests.md` FR-QV-1/2 (lead đã ghi). Tài liệu C2: doc-writer (`quick-view-liquid.md`, `quick-view-dialog-liquid.md`, `quick-view-js.md`, impact-map).

## 3. Cây block
Không theme block mới, không block con; section `quick-view` không preset (không thêm được trong editor).

## 4. Schema
Dùng lại `card_quick_view_show`, `card_quick_view_color_scheme`, `card_quick_view_action`, `overlay_backdrop_opacity`, `overlay_backdrop_blur`. KHÔNG setting mới. `card_quick_view_icon` chưa nối (nợ). Schema section chỉ `name` (t:).

## 5. Hợp đồng DOM
- Vỏ: `<div data-quick-view-root data-quick-view-src>` chứa `overlay-dialog` id `quick-view-dialog`, `title_hidden`, tiêu đề tạm "Quick view" (t), body rỗng, vùng `role="status"` (đang tải/lỗi).
- Nút mở: `<a class="product-card__button--options" href data-quick-view>` giữ aria-label hiện có.
- Nội dung: gốc `.quick-view[data-quick-view-content]`; media dùng `snippets/carousel.liquid` (`landmark: false`; ảnh 1 eager, còn lại lazy; `widths`, `sizes="(min-width: 768px) 480px, 100vw"`, tỉ lệ cố định); info: vendor `<p>`, `<h2 id="QuickViewTitle-{{ product.id }}">`, giá, `<form action="{{ routes.cart_add_url }}" data-quick-view-form>`: mỗi option một `fieldset`+`legend` radio (value `product_option_value.id`, hết hàng disabled + gạch ngang), `input name="id"`, `quantity-input` name `quantity` stepper, submit Add to cart, submit Buy it now (`name="return_to"` → checkout), link View details (vùng chạm ≥ 24 px).
- JS đặt `aria-labelledby` dialog → id tiêu đề sản phẩm sau khi chèn, trả về tiêu đề vỏ khi đóng.
- Đổi option: fetch `<url>?option_values=<ids>&section_id=quick-view` (xác minh bằng Shopify Dev MCP; dự phòng `?variant=`), giữ focus trên radio vừa chọn.

## 6. Hợp đồng CSS
Tầng 4, `{% stylesheet %}` của `sections/quick-view.liquid` (Biên bản 12-11; phản hồi SRA mang thẻ `<style data-section-stylesheet>`, JS chèn/thay một thẻ trong root TRƯỚC `showModal()`; selector dialog dùng class `quick-view-dialog`): modal ≥ 768 px 2 cột ~50/50 (cột phải cuộn), drawer và mobile 1 cột, ô màu/size, stepper, nút, trạng thái chọn/hết hàng/đang tải. Bề rộng modal 965 px: token `--stf-size-*` gần nhất, thiếu thì FR. Màu qua class scheme của overlay-dialog. Chữ theo preset có sẵn. Không `{% style %}`.

## 6b. Module và trách nhiệm (CLAUDE §0.5, thêm 2026-12-11, người dùng "ok": áp từ T03b; T03a không kiểm lại)
| File | Một trách nhiệm | Giao diện công khai | Ai gọi |
|---|---|---|---|
| `sections/quick-view.liquid` | render nội dung + CSS của nội dung một sản phẩm | `?section_id=quick-view`, `?variant=`/`option_values`; `.quick-view[data-quick-view-content]`, `QuickViewTitle-<id>`, `[data-quick-view-form]` | `quick-view.js` |
| `snippets/quick-view-dialog.liquid` | vỏ rỗng (dùng lại `overlay-dialog`) | `[data-quick-view-root][data-quick-view-src]`, `#quick-view-dialog`, `[role=status]` | `main-collection` |
| `assets/product-card.js` (phần loader) | nhận ý định, nạp lười, chuyển tiếp | `import(src)` → `prefetch(link)`, `open(link)` | sự kiện trên `a[data-quick-view]` |
| `assets/quick-view.js` | điều khiển một phiên quick view: tải/chèn, đổi biến thể, thêm giỏ, trạng thái | export `prefetch`, `open`; nghe `overlay:close`; gọi cart drawer CHỈ qua API công khai `load()`/`refresh()`/`open()` | loader |
Dùng lại: `overlay-dialog`, `carousel`, `quantity-input`, mẫu mở drawer của `product-card.js`. Không tách `quick-view.js` thêm file (mỗi file là một request lúc khách bấm); trong file chia hàm theo việc (tải, biến thể, giỏ, trạng thái), mỗi hàm ≤ ~40 dòng. Không truy vấn class nội bộ của `cart-drawer`/`overlay-dialog`/`carousel`.

## 7. Hợp đồng JS
- `product-card.js`: chỉ khi có `[data-quick-view-root]`: ủy quyền `pointerenter`/`focusin` (prefetch HTML + `import()` module) và `click` trên `[data-quick-view]` (bỏ qua Ctrl/Meta/Shift/chuột giữa) → `preventDefault`, gọi `open(link)`. Không vỏ: không can thiệp.
- `product-card.js` (T03b, quyết định A): `window.productCardQuickAdd` là đối tượng (vẫn làm cờ chặn chạy lặp) `{ drawer(), add(url, body, opener, beforeOpen) }`; thẻ và `quick-view.js` cùng gọi `add`. `add` reject với payload lỗi của /cart/add.js (đọc `description`) khi thất bại (review T04 #5).
- `quick-view.js`: `open(trigger)` fetch → chèn → `showModal()` SAU khi có nội dung (không CLS); nút mở `aria-busy` + trạng thái đang tải. `carousel-slider` chưa định nghĩa thì `import` URL của nó (script trong HTML chèn không chạy). `change` radio → fetch lại; stepper ±; Add to cart → POST `/cart/add.js`, đóng dialog, `drawer.load()` → `api.refresh()` → `drawer.open(trigger)` (mẫu `product-card.js`); lỗi → live region; Buy it now không chặn. AbortController cho fetch chồng; chịu `shopify:section:load`. Không cart drawer → submit thường.

## 8. Ngân sách
JS lúc tải +≤ 0,5 KB min. `quick-view.js` ≤ 4 KB min / ≤ 1,8 KB gzip, lười. CSS section trần ước tính 6 KB raw (0 B lúc tải trang), chốt sau lần đo đầu. DOM vỏ ≤ 20 node. HTML fetch ≤ 30 KB. CLS khi mở 0. Không ảnh LCP.

## 9. Phạm vi ảnh hưởng
`product-card.*`: main-collection, qa-product-card (N49 script mỗi thẻ, cờ window chặn lặp). `quantity-input`: cart-drawer, main-cart, cart-line-item (đầu ra giữ nguyên). `main-collection`: trang collection.

## 10. Kiểm thử
`?view=qa-quick-view`: Color+Size có biến thể hết hàng; 1 biến thể; hết hàng hẳn. Modal/drawer × 375/1440, bàn phím, reduced-motion, nhiều thẻ, editor nạp lại.
