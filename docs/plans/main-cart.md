# Kế hoạch đã chốt: main-cart (PRD-18, trang giỏ hàng `/cart`)
Spec: `docs/specs/main-cart.md` · Thiết kế: `C:/Users/Le Dung/Desktop/sources/Card-template.png` (desktop, editor) · Bản đồ: `docs/codebase-map.md` @49bed4c.

## 0. Biên bản chốt
- **2026-12-15, người dùng "ok" (chốt theo đề xuất, 3 mặc định):** phương án **B** — section `main-cart` hai cột + 4 block riêng tư không setting; dòng sản phẩm dùng lại `cart-line-item` (có −/+); cập nhật không tải lại trang bằng cách TỔNG QUÁT HÓA `assets/cart-drawer-update.js` (một module cho drawer và trang); loader nhỏ lúc tải, module nạp lười theo ý định; không JS vẫn mua được (form POST `/cart`, nút Update chỉ hiện khi không JS).
- Đánh đổi: A (0 JS, tải lại, bỏ −/+): ít task nhưng lệch thiết kế. B: đúng thiết kế, cùng hành vi drawer, một nguồn logic; **mất (chấp nhận):** sửa `cart-drawer-update.js` dùng chung → hồi quy drawer; +task 03/04; +≈0,5 KB gz lúc tải `/cart`.
- 2026-12-15 (sau chốt) người dùng nhắc: cart drawer (sidebar, PRD-07) và trang cart này KHÁC nhau → người dùng "ok": giao diện/CSS trang RIÊNG (bố cục bảng viết đè ở tầng 4 `main-cart`); dùng chung snippet `cart-line-item` + `quantity-input` (markup/dữ liệu dòng) và `cart-drawer-update.js` (logic); sửa snippet phải kiểm lại drawer.
- 2026-12-15 người dùng "ok": trần CSS T02 (section + 4 block) nâng 2.200 → ≤ 3.500 B min (đo 3.462; viết lại grid dòng + container query; chỉ nạp trên /cart)
- 2026-12-15 người dùng "Đồng ý đề xuất A": trần loader `cart-page.js` nâng 500 → ≤ 800 B gz (đo 760; chuỗi selector SCOPE + phát lại click đầu không nén được; bỏ phát lại = trượt "click đầu", để module tự suy selector = sửa lại module chung). T06-P1 theo đó: JS lúc tải `/cart` + ≤ 800 B gz.
- 2026-12-15 người dùng "Ok, nếu cần thì nới trần": trần CSS 5 file main-cart nâng 3.500 → ≤ 3.650 B min (đo T04 3.635; +186 B luật busy trùng drawer). Gộp busy vào cart-line-item → refactor-backlog.
- 2026-12-15 (C1) người dùng "Đồng ý" A: xóa dòng cuối → footer kéo lên, CLS trang 0.108@1440/0.284@375 (hri=false, ~0,6 s sau input). Sửa bằng CSS `min-block-size` ≈ chiều cao màn hình trên `.main-cart` (footer luôn dưới màn hình đầu; mất: khoảng trống dưới giỏ rỗng/ít hàng); không sửa module chung. Trần CSS 5 file 3.650 → ≤ 3.700 B min. Loại: B (JS khóa chiều cao trong module chung), C (chấp nhận).
- 2026-12-15 người dùng "oke": block Checkout xóa được như 3 block kia (không khóa static).
- Đã loại: module cập nhật riêng cho trang (lặp logic drawer, §0.5 luật 4).
- Quyết định 2: **Estimate shipping tách sang PRD-18b**, làm khi designer vẽ trạng thái mở; PRD-18 KHÔNG in hàng này.
- Quyết định 3: viền ô nhập `--stf-input-border` (#8D8D8D, đạt 3:1, báo designer); 10 giá trị chưa ánh xạ (spec §13) lấy token gần nhất: rộng `--stf-size-1200`, ảnh 88 như drawer, nút `--stf-bh-md`, CART `display-7xl` (12-15 sửa: base.css không có `heading-7xl`), khung tóm tắt ~1/3 (384–480); < 768 px một cột (bảng trước); giỏ trống như hiện có; ghi chú theo `cart_note`. Spec §14 (22 câu): mặc định của spec áp dụng.

## 1. AC của block
- AC-18-1 Cho giỏ có ≥ 1 dòng, khi mở `/cart` ở 1440 px, thì thấy tiêu đề CART, bảng PRODUCT/QUANTITY/TOTAL (hàng tiêu đề cột ẩn với trình đọc màn hình hoặc là header bảng đúng ngữ nghĩa), dòng (ảnh, tên, biến thể, −/số/+, xóa, tổng dòng) và khung tóm tắt bên phải theo thứ tự block trong editor (Totals, Cart note, Checkout, Payment methods); < 768 px xếp một cột.
- AC-18-2 Cho JS bật, khi bấm −/+/xóa hoặc gõ số lượng, thì số lượng, tổng dòng, subtotal/total và bong bóng `[data-cart-count]` cập nhật không tải lại trang; vùng aria-live báo "đã cập nhật/đã xóa"; lỗi tồn kho hiện dưới dòng; focus giữ ở điều khiển tương ứng (hoặc chuyển hợp lý khi dòng bị xóa).
- AC-18-3 Cho JS tắt, thì đổi số lượng + nút Update và Checkout vẫn hoạt động (form POST), nút −/+ không hiển thị gây hiểu lầm.
- AC-18-4 (hồi quy) Cart drawer hoạt động như trước (AC PRD-07 phần cập nhật/xóa/ghi chú/aria-live); trang và drawer không lệch nhau sau khi một bên đổi giỏ (đồng bộ qua sự kiện, không vòng lặp).
- AC-18-5 (perf) JS nạp lúc tải trên `/cart` tăng ≤ 0,5 KB gz (loader); module cập nhật chỉ nạp khi có tương tác; CLS ≤ 0.1 khi cập nhật/đổi trạng thái; ảnh dòng lazy trừ dòng đầu có thể là LCP (quyết bằng thứ tự, không `section.index`) — task-planner chốt.
- AC-18-6 (a11y) axe 0 vi phạm ở nghỉ / Tab / đang cập nhật / lỗi (1440, 375, 320); vùng chạm ≥ 24×24 (−/+, xóa); viền ô nhập ≥ 3:1; chữ phụ ≥ 4.5:1; Lighthouse a11y 100 trên `/cart` ở mốc template.
- AC-18-7 Block con thêm/xóa/kéo trong editor không lỗi; trang mới có ngay 4 block theo `templates/cart.json`; footer vẫn in logo thanh toán như trước (snippet chung).

Issue: làm lại `/cart` theo thiết kế; khung tóm tắt bằng block; đổi số lượng không tải lại; a11y 100/perf ≥ 91; dùng lại dòng + module của drawer.

## 2. File, chủ sở hữu, tầng
| File | Loại | Chủ | Tầng |
|---|---|---|---|
| `sections/main-cart.liquid` | sửa | liquid (markup/schema `blocks`), css (stylesheet) | 01, 02, 04 |
| `blocks/_cart-totals.liquid`, `blocks/_cart-note.liquid`, `blocks/_cart-checkout-button.liquid`, `blocks/_cart-payment-icons.liquid` | mới | liquid, css | 01, 02 |
| `snippets/payment-icons.liquid` (+ CSS tầng 3) | mới | liquid, css | 01, 02 |
| `sections/site-footer.liquid` (gọi `payment-icons`, giữ nguyên hiển thị) | sửa | liquid, css (gỡ luật đã chuyển) | 01/02 |
| `templates/cart.json` (4 block mặc định) | sửa | liquid | 01 |
| `assets/cart-drawer-update.js` (tổng quát hóa phạm vi/id) | sửa | js | 03 |
| `assets/cart-drawer.js` (chỉ nếu chữ ký `attach` đổi) | sửa | js | 03 |
| `assets/cart-page.js` (custom element `cart-page`, loader) | mới | js | 03 |
| `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid` | dùng; sửa chỉ khi task-planner chứng minh cần (ghi lý do) | liquid | 01 |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa | liquid | 01, 05 |
| `docs/<tên-file>.md` của mọi file trên, `docs/impact-map.md` | mới/sửa | doc-writer | C2 |
Không động: file nền tảng, `config/*`.

## 3. Cây block
`main-cart` khai `"blocks": [{"type":"_cart-totals"},{"type":"_cart-note"},{"type":"_cart-checkout-button"},{"type":"_cart-payment-icons"}]`, in bằng `{% content_for 'blocks' %}` trong cột tóm tắt. Mỗi block: `settings: []`, một preset, không block con. Preset/template không khai giá trị (không có setting). Bảng dòng, tiêu đề CART, giỏ trống là phần cố định của section.

## 4. Schema
Nhu cầu → có sẵn: hiện ghi chú → `settings.cart_note`; giỏ trống → `cart_empty_message/button_label/button_link`; màu → color scheme toàn cục; logo → `shop.enabled_payment_types`. **0 setting mới.**

## 5–6. Hợp đồng DOM / CSS
- Gốc `<cart-page class="main-cart" id="MainCart-{{ section.id }}" data-section-id data-update-src>`; form `id` duy nhất theo `section.id`; id dòng dùng `id_prefix` khác `CartLine` (drawer) để không trùng id khi drawer cùng trang. Vùng thay thế khi cập nhật và vùng aria-live (`data-live-*` như drawer) do task-planner ghi rõ tên.
- Block đọc `cart` toàn cục; phần tử gốc mỗi block mang `{{ block.shopify_attributes }}`.
- CSS: bố cục section/khung tóm tắt → tầng 4 `main-cart`; style từng block → tầng 4 của block; logo → tầng 3 `payment-icons` (footer bỏ luật trùng); dòng/ô số lượng giữ ở snippet (tầng 3); không `{% style %}` (không setting). Chuyển đổi một cột bằng media 768 hoặc container query theo base.css.

## 6b. Module và trách nhiệm
| Đơn vị | Trách nhiệm | Giao diện | Ai gọi |
|---|---|---|---|
| `cart-drawer-update.js` | xếp hàng request Cart API, áp HTML section, aria-live, focus | `attach(el, signal, cấu hình phạm vi)` → `{ refresh, announce }` | `cart-drawer.js`, `cart-page.js` |
| `cart-page.js` | loader: chặn submit sai, `import()` module khi tương tác đầu, đồng bộ sự kiện | `data-update-src`, `data-section-id`, sự kiện giỏ | trang `/cart` |
| `payment-icons.liquid` | in danh sách logo | `{% doc %}` class/nhãn | footer, `_cart-payment-icons` |
Tách theo thời điểm nạp: loader lúc tải, phần nặng nạp lười.

## 7. Hợp đồng JS
`cart-page`: AbortController, chịu editor nạp lại, một instance; đồng bộ drawer qua sự kiện tài liệu (tên chốt trong kế hoạch task), không vòng lặp; không JS: form gốc.

## 8–9. Asset, ngân sách (trần ước tính, chốt sau lần đo đầu)
CSS mới ≈ 1,8–2,2 KB min (section + 4 block + snippet); JS lúc tải `/cart` +≤ 0,5 KB gz; module chung +≤ 0,4 KB gz; DOM ≈ ≤ 25 node/dòng + ≤ 60 khung tóm tắt; 0 request mới lúc tải ngoài loader; ảnh `image_tag` widths/sizes, dòng đầu không lazy.

## 10. Phạm vi ảnh hưởng
drawer (mọi trang), footer (mọi trang), `cart-line-item`/`quantity-input` nếu sửa — `docs/impact-map.md` dòng 88–90, 250.

## 11–12. Kiểm thử, rủi ro
Seed giỏ bằng variant id cố định; 1440/375/320 × scheme-1/2; 1/nhiều dòng, tên dài, không ảnh, giỏ trống, lỗi tồn kho; JS tắt; drawer mở trên `/cart`. Rủi ro cần AC: trùng id drawer/trang, vòng refresh, footer lệch hiển thị.
