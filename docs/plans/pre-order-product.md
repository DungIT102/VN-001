# Kế hoạch đã chốt: pre-order product page (cụm PRD-17)

Spec: `docs/specs/pre-order-product.md` · Bản đồ: `docs/codebase-map.md` @d06b200 · Lộ trình chi tiết: task-planner (`docs/tasks/_roadmap.md`).

## 0. Biên bản chốt
- **2026-12-12, người dùng "ok" = chốt phương án A.** Section `main-product` với theme block tĩnh; tách phần dùng chung từ `sections/quick-view.liquid` thành snippet + `assets/product-form.js` dùng chung cho quick-view và trang product; zoom bằng `<dialog>` mở bằng lệnh HTML gốc (`command="show-modal"`), không JS; related products là section riêng với loader nhỏ nạp khi cuộn tới.
- Đánh đổi đã trình bày: A được (biến thể mượt, mở cart drawer, related tự động, một nguồn code) / mất (sửa file PRD-14 → phải kiểm hồi quy quick-view; tổng byte JS cả theme vượt 16 KB). C (không JS: link `?variant=` tải lại trang, form POST thẳng, related theo collection) bị loại: trải nghiệm kém, LCP chạy lại mỗi lần đổi biến thể. Loại thêm: PDP viết riêng không tách quick-view (nhân đôi logic, §0.5 luật 4 P1, ~+4 KB JS).
- Người dùng quyết (12-12, nguyên văn ngắn "ok" theo mặc định):
  1. Phương châm: setting nào đưa được về theme setting (toàn cục, theo color scheme) thì đưa về.
  2. Pre-order = nút ADD đổi chữ "PRE-ORDER", ẩn BUY IT NOW, badge dùng `badge_preorder_*` (đọc `badge_preorder_show`), chưa có dòng ngày giao.
  3. Mobile: chờ ảnh designer; chốt desktop + lộ trình trước; bố cục tự co giãn; gallery mobile CHƯA CHỐT (mở lại khi có ảnh).
  4. Related products dùng thẻ `product-card` chung hiện tại (PRD-08c), không làm thẻ cũ trong ảnh.
  5. **Ngân sách JS (đổi cách đo, có hiệu lực cả dự án):** JS NẠP LÚC TẢI trên mỗi template ≤ 16 KB gzip; file nạp lười (`import()` theo ý định) đo và ghi riêng, không cộng vào trần.
  6. Pre-order nhận biết bằng dữ liệu gốc: biến thể `inventory_policy == 'continue'` và `inventory_quantity <= 0` (đang được bán). Không dựa selling plan/app.
  7. Sticky add to cart và cột thông tin dính: CHƯA làm (không có hình); có hình thì làm block riêng.
- **Đổi hướng 2026-12-12 (người dùng, sau chốt):** "pre-order" chỉ là tên gọi của trang chi tiết sản phẩm, KHÔNG có trạng thái pre-order → BỎ quyết định 2 và 6 (không đổi chữ nút, không badge pre-order, không điều kiện inventory_policy). Nút giữ "Add to cart" + "Buy it now". AC-B2 thu về: hết hàng → nút disabled "Sold out", không CLS. Luồng thêm giỏ + mở cart drawer trên PDP DÙNG LẠI `product-card.js` (`window.productCardQuickAdd`) như quick view (không chuyển vào product-form.js). Zoom ảnh là dialog riêng của gallery (17a), không phải quick view. 17c đổi thành "buy buttons" (quantity, Add to cart, Buy it now); task-planner cập nhật lộ trình trước 17c.
- 2026-12-12 người dùng "ok": nút "Buy it now" trên PDP = `payment_button` của Shopify (yêu cầu Theme Store; có thể hiện ví Shop Pay/PayPal…; kiểu dáng chỉnh được một phần); quick view giữ nút Buy it now tự dựng như hiện tại.
- 2026-12-12 người dùng "Đồng ý": 17r AC-T06-P2 đổi từ "0 long task > 50 ms" thành "không hồi quy > 20% so với dev@d06b200 + mỗi tương tác của form ≤ 200 ms" (A/B: long task có sẵn trước 17r, `docs/perf/prd17r-t06-ab.json`). Mở FIX perf riêng (mở quick view ~180–196 ms, Add/cart-drawer ~200–219 ms @CPU×4) sau FIX carousel, trước 17a. Lỗi tràn 7 px carousel 320 px (AC-T05-A1) cũng sang FIX riêng ("ok").
- Còn mở (mặc định đã có trong spec mục 13.2, đi riêng cho designer): Q4–Q7, Q9–Q28. Template: tạo `templates/product.json`; template thay thế `product.pre-order.json` không tạo (merchant tự tạo trong editor; logic pre-order nằm trong block nên mọi template đều đúng).

## 1. AC của block (cụm)
- AC-B1 Cho trang product có sản phẩm nhiều biến thể, khi khách chọn biến thể bằng chuột hoặc bàn phím, thì giá, ảnh đang chọn, trạng thái nút và `?variant=` cập nhật không tải lại trang; không JS thì vẫn mua được (form POST `/cart/add`).
- AC-B2 Cho biến thể pre-order (điều kiện ở 0.6), thì nút hiện "Pre-order", BUY IT NOW ẩn, badge pre-order hiện khi `badge_preorder_show` bật; hết hàng thật thì nút disabled "Sold out"; trạng thái đổi không gây CLS.
- AC-B3 Nút zoom mở dialog ảnh lớn, focus vào dialog, Esc/nút đóng trả focus về nút zoom; trước/sau đổi ảnh; tên truy cập đủ; tôn trọng reduced-motion.
- AC-B4 Related products hiện tối đa N thẻ `product-card` khi API trả kết quả, ẩn hoàn toàn khi rỗng; không CLS khi chèn (giữ chỗ hoặc chèn dưới màn hình đầu).
- AC-B5 (perf) Lighthouse product mobile + desktop ≥ 91 (đo theo CLAUDE §1, chặn script nền tảng); ảnh LCP gallery eager + `fetchpriority=high`; JS nạp lúc tải trên product ≤ 16 KB gzip; CLS ≤ 0.1.
- AC-B6 (a11y) axe 0 vi phạm ở nghỉ/Tab/dialog mở; Lighthouse a11y 100; vùng chạm ≥ 24×24; tương phản theo token scheme (spec mục 10: viền ô size ≥ 3:1, chữ phụ ≥ 4.5:1).
- AC-B7 (hồi quy) Quick view trên collection hoạt động như trước khi tách (AC của PRD-14 T02a/T03a chạy lại phần bị ảnh hưởng).
- Issue 5W1H: Ai: khách xem sản phẩm/merchant; Gì: trang product + related, có trạng thái pre-order; Ở đâu: `templates/product.json`; Khi: sau PRD-08c; Vì sao: chưa có PDP; Thế nào: phương án A.

## 2. Thứ tự và đơn vị (task-planner cắt chi tiết)
| Mã | Việc | Đơn vị chính |
|---|---|---|
| PRD-17r | Tách lõi từ quick-view: snippet `product-price`, `variant-options`, `product-form` (+ `assets/product-form.js` dùng chung, quick-view.js gọi lại) — nguyên liệu, làm TRƯỚC | snippets/, assets/, sections/quick-view.liquid |
| PRD-17a | `sections/main-product.liquid` + `templates/product.json` + block gallery + zoom dialog | sections/, blocks/_product-media.liquid (tên do task-planner chốt), templates/ |
| PRD-17b | Block thông tin (vendor, title, giá, badge) + block chọn biến thể (swatch theo `card_swatch_*`, ô size) | blocks/_product-*.liquid |
| PRD-17c | Block nút mua: quantity-input, ADD/PRE-ORDER, `payment_button` (yêu cầu Theme Store), trạng thái | blocks/_product-buy-buttons.liquid |
| PRD-17d | `sections/product-recommendations.liquid` + loader; dùng `product-card` + `blocks/header.liquid` | sections/, assets/ |
File đi kèm mọi block: `locales/en.default.json`, `locales/en.default.schema.json`; fixture `templates/product.qa-<id>.json` (gitignored) nếu cần; tài liệu C2.

## 3–4. Cây block và setting (theo §0.2, phương châm 0.1)
- `main-product`: các block tĩnh (`content_for 'block'`) cho gallery, info, variant picker, buy buttons; merchant ẩn/hiện, không xóa. Preset chỉ ghi giá trị khác default.
- Dùng lại toàn cục: `color_scheme` (1 setting/section, màu nền, chữ, viền, nút đều qua scheme), `button_input_height`, `card_swatch_*`, `badge_preorder_*`, `card_color_scheme` (related qua product-card), preset chữ có sẵn.
- Setting cấp block mới: chỉ bật/tắt (hiện số lượng, hiện nút thanh toán nhanh, bật zoom, số sản phẩm related, heading related). Dự kiến ≤ 8 cái tổng; mỗi cái có dòng "vì sao toàn cục không đủ" trong task. Không giữ 4 ô chọn màu nút của theme tham chiếu (Q17), không Custom CSS (Q20).

## 5–7. Hợp đồng
- DOM: id duy nhất theo `section.id`/`block.id`; heading: title là `h1` trên PDP (quick-view giữ `h2`, snippet nhận tham số mức heading).
- JS: `product-form.js` một module (đổi biến thể qua Section Rendering API `?section_id=&variant=`/`option_values`, submit giỏ, phát sự kiện giỏ mà cart-drawer đang nghe); nạp lười theo ý định (pointerdown/focusin/change trên form); hợp đồng sự kiện chi tiết task-planner ghi vào Task.03 của 17r, đối chiếu `assets/quick-view.js` hiện có. Gallery/zoom: không JS. Related: loader IntersectionObserver ≤ 0,5 KB gzip.
- CSS: snippet sở hữu CSS của markup nó render (tầng 3); block tầng 4; biến instance tầng 5 chỉ khi khác default. Token thiếu (CM1..CM19 spec) → `docs/foundation-requests.md`, không tự đặt.

## 6b. Module và trách nhiệm
| Module | Một trách nhiệm | Giao diện |
|---|---|---|
| `snippets/product-price.liquid` | in giá/giá so sánh của một biến thể | `{% doc %}` product, variant |
| `snippets/variant-options.liquid` | in fieldset tùy chọn (swatch/nút) | product, form_id, id_prefix |
| `snippets/product-form.liquid` | form mua + nút theo trạng thái (có/hết/pre-order) | product, variant, show_quantity, show_dynamic |
| `assets/product-form.js` | đổi biến thể + submit giỏ | `data-*`, sự kiện tùy biến; quick-view.js và main-product gọi |
| loader related | nạp section recommendations khi cuộn tới | `data-url` |

## 9. Ngân sách
JS lúc tải trên product: +≤ 1 KB gzip; product-form.js lười ghi riêng (mục tiêu ≤ quick-view.js hiện tại sau tách, không tăng tổng). CSS: task-planner ước tính theo CLAUDE §14, "chốt sau lần đo đầu". DOM gallery: thumbnail ≤ 8 ảnh hiển thị.

## 10. Phạm vi ảnh hưởng
`sections/quick-view.liquid`, `assets/quick-view.js` (PRD-14), `snippets/product-card.liquid` (giá dùng snippet mới nếu tách) → kiểm hồi quy collection + quick view; cập nhật `docs/impact-map.md` ở C2.

## 12. Rủi ro
Gallery mobile chưa có thiết kế (mở lại khi có ảnh). Tách quick-view dễ hồi quy → 17r đi đường đầy đủ, chạy lại AC PRD-14 bị ảnh hưởng.
