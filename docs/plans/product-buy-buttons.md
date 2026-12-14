# Kế hoạch đã chốt: product-buy-buttons (PRD-17c, cụm PRD-17)

Spec: `docs/specs/product-buy-buttons.md` (+ spec cụm `docs/specs/pre-order-product.md` 2.5/9.1) · Kế hoạch cụm: `docs/plans/pre-order-product.md` (Biên bản 12-12 vẫn hiệu lực: không trạng thái pre-order; Buy it now PDP = `payment_button`; quick view giữ nút tự dựng; thêm giỏ dùng `window.productCardQuickAdd`).

## 0. Biên bản chốt
- **2026-12-14, người dùng "chốt" phương án A + 3 mặc định.** A = static block `_product-buy-buttons` trong `main-product`, render lại `snippets/product-form.liquid`; snippet đổi `<form>` thô sang `{% form 'product', product, id: form_id, … %}` (tài liệu Shopify: `payment_button` CHỈ dùng trên `form` của product form), thêm tham số chọn kiểu nút mua ngay (PDP `payment_button`, quick view nút `return_to` như cũ).
- Đánh đổi đã trình: Được: qua yêu cầu Theme Store, JS lúc tải +0, một snippet form. Mất: sửa file dùng chung → kiểm hồi quy quick view; script ví Shopify làm giảm điểm "gần store thật" (điểm cổng chặn sẵn); kiểu nút ví chỉnh được một phần (lệch nhẹ với ảnh). Loại: form riêng trong block (lặp, §0.5 luật 4 P1); nút Buy it now tự dựng trên PDP (trái Biên bản 12-12 + Theme Store).
- Người dùng quyết (mặc định "chốt"):
  1. Setting block: 3 checkbox `show_quantity` (true), `show_dynamic_checkout` (true), `show_gift_card_recipient` (true, chỉ có hiệu lực với sản phẩm gift card). BỎ "Add spacing around selector" (khoảng cố định `--stf-space-8`), "Button style Outline/Solid" và 4 ô màu (màu theo color scheme).
  2. Sold out: ADD disabled chữ "Sold out", cùng kích thước; nút mua ngay ẩn (thay đổi do khách đổi biến thể nằm trong cửa sổ input, CLS không tính).
  3. Đường ĐẦY ĐỦ (sửa file dùng chung; > 3 trạng thái).
- 2026-12-14 G2a (lead quyết, trong phạm vi kế hoạch): thêm `assets/main-product.js` (vùng `buy` vào REGIONS; T03) và `assets/main-product-loader.js` (nếu người dùng chọn mục chờ 1) vào mục 2; N66 (hai `name=id` khi không JS) do T01 đo, sai thì thêm `blocks/_product-variant-picker.liquid` vào T01; giữ stepper khi biến thể hết chỉ áp dụng PDP, quick view như cũ.
- 2026-12-14 người dùng "ok" cả 3 mặc định dưới đây (G2a). AC-17c-5 đổi: JS lúc tải +≤ 120 B gzip (loader), không còn +0.
- Đã quyết (G2a 12-14): (1) PDP hiện không nạp `product-card.js` nên `productCardQuickAdd` không có → Add luôn POST sang /cart, drawer không mở; sản phẩm 1 biến thể không in loader. Mặc định: loader in cho mọi sản phẩm và nghe thêm vùng buy (+~100 B gzip lúc tải), host `import()` lười `product-card.js` (1.283 B gz, không tính trần) khi thiếu `productCardQuickAdd`. (2) Gift card bật form người nhận → không in `payment_button` (tài liệu Shopify: form người nhận không hỗ trợ nút ví). (3) Store dev chưa có sản phẩm gift card → T04-N4/A2 nợ kiểm đến khi có.
- 2026-12-14 người dùng "ok": ngân sách DOM block ≤ 20 node KHÔNG tính node Shopify sinh (input ẩn tag form, ví) và snippet dùng lại `quantity-input` (đo T01: 26 tổng).
- 2026-12-14 người dùng "ok": lệch so ảnh do setting toàn cục của store dev (bo góc nút 6px `radius_buttons=rounded`; chữ nút thường/Regular `type_button_*`; viền stepper `--stf-input-border` của scheme) là lệch có chủ đích, giữ code đọc setting; merchant chỉnh trong editor.
- 2026-12-14 người dùng "ok": trần JS lúc tải 17c nới +120 → +140 B gzip (≤ 7.160) để loader giữ cơ chế thử lại khi import host lỗi (bỏ thì giỏ có thể nhận sai biến thể).
- 2026-12-14 người dùng "ok" phương án A: nút "−" ở min dùng `aria-disabled` + mờ, vẫn nhận focus (không `disabled` thật: mất focus, 2.4.3). Trạng thái đầu in qua tham số mới của `quantity-input` (giỏ không truyền: không đổi), `product-form.js` (lười) cập nhật khi số đổi. T04 thêm 2 file dùng chung; kiểm hồi quy giỏ + quick view.
- 2026-12-14 người dùng "Đồng ý nới trần" (cả hai đề xuất cùng lượt): (1) trần JS lúc tải 17c ≤ 7.220 B gzip (+60 B) để loader giữ và phát lại cú bấm +/− đầu tiên trước khi host nạp (lỗi từ T03: cú bấm đầu bị mất) — sửa ở nhánh fix/ xếp chồng t03; (2) trần CSS block chốt 2.050 B min (T02 +782, T04 +1.219, chủ yếu form người nhận gift card).
- Còn mở cho designer (mặc định ở spec mục 14, không chặn): mobile (Q1), chữ dài (Q2), khoảng 8/9 (Q4 → 8), IN HOA bằng CSS (Q5), chuyển động (Q6), focus 2px offset 2 (Q8), hình disabled/loading/lỗi (Q9), stepper ẩn khi mọi biến thể hết (Q11 → có).

## 1. AC của block
- AC-17c-1 Cho PDP có hàng, khi khách bấm Add to cart (chuột/bàn phím), thì biến thể đang chọn + số lượng được thêm và cart drawer mở; không JS thì form POST `/cart/add` vẫn thêm đúng biến thể (picker `form=` trỏ vào form này).
- AC-17c-2 Cho `show_dynamic_checkout` bật và biến thể có hàng, thì `{{ form | payment_button }}` render trong form; tắt thì không có; quick view vẫn render nút `return_to` như trước (hồi quy AC-B7).
- AC-17c-3 Cho biến thể hết hàng, thì ADD disabled "Sold out" cùng kích thước nút có hàng (chênh 0 px), không có nút mua ngay, stepper ẩn khi mọi biến thể hết; đổi biến thể cập nhật trạng thái không tải lại trang.
- AC-17c-4 Cho sản phẩm gift card và `show_gift_card_recipient` bật, thì form người nhận (email, tên, lời nhắn, ngày gửi) của Shopify hiện, có nhãn, gửi được không JS.
- AC-17c-5 (perf) JS nạp lúc tải trên product +0 B (≤ 7.208 B gzip hiện tại); vùng nút mua ngay giữ chỗ cao `--stf-bh` trước khi script ví render (CLS 0 tại vùng block); CSS block trong trần ước tính.
- AC-17c-6 (a11y) axe 0 vi phạm ở nghỉ/Tab/Sold out; vùng chạm ≥ 24×24 (stepper ≥ 40×44); focus-visible tương phản ≥ 3:1 với nút và nền (offset); trạng thái đang thêm/lỗi báo qua vùng `role="status"` có sẵn của `main-product`.
- Issue 5W1H: Ai: khách mua/merchant · Gì: khối số lượng + Add to cart + nút thanh toán nhanh + form quà tặng · Ở đâu: `templates/product.json` cột thông tin · Khi: sau 17b · Vì sao: PDP chưa có nút mua · Thế nào: phương án A.

## 2. File và chủ sở hữu
| File | Việc | Chủ | Task |
|---|---|---|---|
| `blocks/_product-buy-buttons.liquid` (mới) | schema 3 setting, `{% doc %}`, render snippet, gift card form | liquid-builder (+ css-builder thẻ stylesheet) | 01, 02, 05 |
| `snippets/product-form.liquid` | `{% form 'product' %}`, tham số kiểu nút mua ngay, giữ chỗ payment button, gift card | liquid-builder; css-builder (stylesheet) | 01, 02, 04 |
| `sections/main-product.liquid` | thêm `content_for 'block', type: '_product-buy-buttons', id: 'buy-buttons'` sau picker | liquid-builder | 01 |
| `sections/quick-view.liquid` | truyền tham số kiểu nút mới (giữ hành vi cũ) nếu snippet đổi giao diện | liquid-builder | 01 |
| `assets/product-form.js` | CHỈ nếu task-planner thấy SRA/submit cần đổi vì form tag/payment button (ví dụ thay khối nút sau đổi biến thể) | js-builder | 03/04 |
| `locales/en.default.json`, `locales/en.default.schema.json` | khóa nhãn, info, gift card | liquid-builder | 01, 05 |
| `templates/product.qa-product-buy-buttons.json` | fixture (gitignored) | liquid-builder | 01 |
Không chạm: vùng nền tảng, `snippets/quantity-input.liquid` (dùng như hiện có), `product-card.js`.

## 3–4. Cây block, schema
- Static block id `buy-buttons` trong `main-product`, block riêng tư (`_`), không con. Preset chỉ khi theme check đòi; không lặp default.
- Dùng lại toàn cục: `color_scheme` của section, `button_input_height` (`--stf-bh`), `radius_buttons`, preset chữ nút (`--stf-ff-button`, `--stf-fw-button`). Setting mới: 3 checkbox ở mục 0 (lý do: bật/tắt theo trang, toàn cục không có — spec 9).

## 5. Hợp đồng DOM
- Form id `ProductForm-{{ section.id }}` (đúng id mà picker 17b đang trỏ `form=`). Gốc block mang `{{ block.shopify_attributes }}`. Giữ `data-product-form`, `name="add"`, class `product-form__*` hiện có; nút mua ngay PDP nằm trong wrapper giữ chỗ (class do task-planner đặt theo BEM của snippet).
- Gift card: input theo tên Shopify (`properties[Recipient email]`…), mỗi input có `<label>`.

## 6. CSS (5 tầng)
| Nhóm quy tắc | Tầng | Nhà |
|---|---|---|
| lưới stepper + ADD + hàng mua ngay, giữ chỗ payment button, Sold out, focus | 3 | `{% stylesheet %}` của `snippets/product-form.liquid` |
| khoảng cách block trong cột | 4 | `{% stylesheet %}` của block |
| màu nút | 2a (scheme) | có sẵn, không thêm |
Biến cho script ví (bo góc, chiều cao) đặt bằng custom property của Shopify nếu có; task-planner xác minh qua Shopify Dev MCP. Token thiếu → `docs/foundation-requests.md`.

## 6b. Module và trách nhiệm
| Module | Trách nhiệm | Giao diện |
|---|---|---|
| `blocks/_product-buy-buttons.liquid` | đọc setting block, gọi snippet | `closest.product`, 3 setting |
| `snippets/product-form.liquid` | form mua + nút theo trạng thái + kiểu nút mua ngay | `{% doc %}` thêm tham số kiểu nút / gift card |
| `assets/product-form.js` (lười, có sẵn) | đổi biến thể + submit | không đổi hợp đồng nếu không bắt buộc |

## 7. JS
Không JS mới lúc tải. Đổi `product-form.js` chỉ khi cần cho payment button sau SRA; ghi byte gzip lười riêng.

## 9. Ngân sách
JS lúc tải +0. CSS block + phần thêm snippet: ước tính theo CLAUDE §14, chốt sau lần đo đầu. DOM block ≤ 20 node (không tính node Shopify sinh và `quantity-input`, Biên bản 12-14).

## 10. Phạm vi ảnh hưởng
`snippets/product-form.liquid` dùng ở `sections/quick-view.liquid` → chạy lại AC quick view PRD-14 phần form (thêm giỏ, Sold out, Buy it now). `main-product` (17a/17b) → hồi quy đổi biến thể. Cập nhật `docs/impact-map.md` ở C2.

## 12. Rủi ro
Script ví nạp muộn có thể dịch bố cục → giữ chỗ (AC-17c-5). Form tag thêm input ẩn (`form_type`, `utf8`) → JS submit qua FormData không vỡ (kiểm ở functional-qa). Ví không hiện trên store dev chưa bật cổng thanh toán → kiểm bằng có/không phần tử `.shopify-payment-button`, phần hiển thị ví ghi CHỜ NGƯỜI nếu cần.
