# G1: giỏ hàng, phần cốt lõi (PRD-20a, ĐÃ CHỐT 2026-12-23)

Nguồn: `docs/plans/reference-home-cart.md` mục 1 (người dùng "Chốt theo đề xuất nhé"). Phần sửa biến thể, mã giảm giá, ước tính vận chuyển, hàng công cụ, `cart_action_after_add` là G2.

## 1. Giải pháp
HTML do máy chủ in, đi theo Section Rendering đang có (`cart-drawer-update.js` thay `content` và `footer`), nên không cần JS mới.

| Phần | Ở đâu | Cách làm |
|---|---|---|
| Thanh miễn phí vận chuyển | `snippets/cart-free-shipping.liquid` (mới); gọi trong nội dung ngăn giỏ và dưới tiêu đề trang giỏ | Ngưỡng = giá biến thể đầu của `cart_free_shipping_product`; so với `cart.total_price`. Câu "còn thiếu X" hoặc "đã đạt", kèm thanh tiến độ. Không in khi: setting tắt, chưa chọn sản phẩm, ngưỡng ≤ 0, giỏ trống, `cart.requires_shipping` sai |
| Tạm tính, giảm giá theo đơn, tổng, thuế | `snippets/cart-summary.liquid` (mới); `_cart-totals` và ngăn giỏ cùng gọi | Tạm tính `items_subtotal_price`; mỗi `cart_level_discount_applications` một dòng tên và số tiền; tổng `total_price`; câu thuế theo `cart.taxes_included` |
| Dòng sản phẩm | `snippets/cart-line-item.liquid` | Giá dòng gốc gạch ngang khi `original_line_price` lớn hơn `final_line_price`; tên từng giảm giá của dòng; tên gói định kỳ; "Tên tùy chọn: giá trị"; thuộc tính dòng (bỏ thuộc tính bắt đầu bằng `_`); đơn giá khi số lượng > 1 |
| View cart | `sections/cart-drawer.liquid` | Link kiểu `outline` cạnh Check out |
| Nút ví | `blocks/_cart-checkout-button.liquid` | `content_for_additional_checkout_buttons` khi `cart_accelerated_checkout` bật. CHỈ ở trang giỏ: ngăn giỏ có trên mọi trang nên script ví sẽ nạp ở mọi trang |
| Số món cạnh tiêu đề | `sections/main-cart.liquid` | Nằm trong vùng được thay khi cập nhật, hoặc cập nhật cùng lúc; có tên đọc được |
| Giỏ trống | `sections/main-cart.liquid` | `cart_empty_collections` (thẻ `_collection-card`) và `cart_empty_products` (`product-card`), dùng `scroll-row`; chỉ ở trang giỏ |

**Setting:** không thêm mới; chỉ nối setting có sẵn. Sửa `info` của `cart_free_shipping_product` (vùng nền tảng §4): đây là chữ trong `locales/en.default.schema.json`, không đổi schema: "Set this product's price to match the free shipping rate in Settings > Shipping and delivery."
**Tên:** file mới theo §5.1 (`sn-cart-free-shipping`, `sn-cart-summary`); file cũ giữ kiểu tên cũ.
**Không làm:** làm mờ nền; đếm ngược hay nội dung giả; setting mới.

## 2. Module và trách nhiệm
- `cart-free-shipping`: một thanh; nhận dữ liệu từ `cart` và `settings` toàn cục, tham số `class`.
- `cart-summary`: các dòng tiền; tham số `class`. Không chứa nút.
- `cart-line-item`: một dòng hàng; hợp đồng `data-*` hiện có không đổi.
- `cart-drawer-update.js`, `cart-page.js`: không sửa, trừ khi AC N7 không đạt được bằng HTML.

## 3. AC của block
| Mã | Ngưỡng | Kiểm |
|---|---|---|
| N1 | Thanh vận chuyển: thiếu, vừa đủ, vượt, tắt, chưa chọn sản phẩm, giỏ trống ra đúng câu và đúng tỉ lệ; đổi số lượng thì cập nhật ở cả ngăn giỏ và trang giỏ | functional-qa |
| N2 | Giảm giá tự động theo dòng và theo đơn: tên, số tiền, giá gốc gạch ngang đúng; tạm tính − giảm giá theo đơn = tổng | functional-qa |
| N3 | Dòng có gói định kỳ in tên gói; tùy chọn có tên; thuộc tính `_…` không in | functional-qa |
| N4 | Câu thuế đổi theo `taxes_included` | đọc code + curl |
| N5 | Nút ví chỉ ở `/cart`, chỉ khi setting bật và store có cổng ví; trang khác 0 script ví do theme thêm | curl + mạng |
| N6 | Giỏ trống: in bộ sưu tập và sản phẩm đã chọn; chưa chọn thì như hiện nay | functional-qa |
| N7 | Thêm, giảm, xóa, xóa món cuối, ghi chú, đồng bộ hai giỏ: như trước (chạy lại script `tools/qa` hiện có) | functional-qa |
| A1 | axe 0 mọi mức, ngăn giỏ và trang giỏ, 375 và 1440, có hàng và trống | a11y-auditor |
| A2 | Giá cũ và mới có chữ ẩn phân biệt; thanh có tên và giá trị; vùng live đọc cả câu vận chuyển sau khi cập nhật, không đọc hai lần | a11y-auditor |
| P1 | CLS ≤ 0,1 khi tải và khi đổi trạng thái; LCP `/cart` không tăng quá nhiễu; 0 request mới lúc tải ở trang không phải giỏ | perf-auditor hoặc functional-qa |
| P2 | CSS thêm ≤ ~3 KB min (chốt sau lần đo đầu); JS +0 | css-size |
| R1 | §5.1 `naming.cjs` FAIL=0 cho file mới; §0.5; `stylesheet-comments` 0; không sửa `templates/cart.json`, `config/settings_data.json` (của người dùng) | code-reviewer |
| R2 | theme check 0 error; `validate_theme` sạch; mọi chuỗi qua `t` | code-reviewer |

## 4. Dữ liệu thử
Cần người dùng tạo trên store: một giảm giá tự động theo sản phẩm, một theo đơn hàng, một gói mua định kỳ gắn vào sản phẩm thử. Chưa có thì N2, N3 là CHƯA KIỂM và ghi nợ. Setting toàn cục (sản phẩm ngưỡng, giỏ trống) nằm trong `settings_data.json` của người dùng: xem bằng fixture truyền tham số hoặc xin người dùng đặt trong editor, không tự sửa file.

## 5. Biên bản chốt
- 2026-12-23: chốt theo `reference-home-cart.md`. Quyết định lead tự lấy trong khung đã chốt: nút ví chỉ ở trang giỏ (vì tốc độ mọi trang; video cũng không có ở ngăn giỏ); hàng công cụ của ngăn giỏ để G2 vì hiện mới có ghi chú.
- 2026-12-23, người dùng đồng ý thêm JS nhỏ (T03: `product-card.js`, `cart-page.js`) để trang giỏ trống tự cập nhật khi thêm nhanh; P2 "JS +0" không áp dụng cho T03.
- 2026-12-23, người dùng giao lead tự chọn và thêm setting: ngưỡng = `embellished-raffia-basket-handbag` (2.500.000₫); bộ sưu tập `all-dresses`, `bags`; sản phẩm `strappy-back-midi-dress`, `fitted-lace-midi-dress`, `beaded-shoulder-bag`, `platform-heel-sandals`. Đã ghi vào `config/settings_data.json` (file vẫn là của người dùng, không commit). Fixture FS = các giá trị này.
- 2026-12-23, người dùng duyệt và cấp quyền write_shipping: phí vận chuyển store dev đổi thành VN 30.000₫, quốc tế 520.000₫, cả hai miễn phí từ 2.500.000₫ (đã đọc lại từ store). Đổi giá sản phẩm ngưỡng thì phải đổi cả hai mức này.
- 2026-12-23, người dùng nâng mức miễn phí quốc tế lên 5.000.000₫ (VN giữ 2.500.000₫). Thanh chỉ có một ngưỡng nên sai với khách quốc tế 2,5–5 triệu; lead đề xuất thêm setting sản phẩm mốc cho quốc tế (chạm settings_schema, chờ chốt).
- 2026-12-23, người dùng CHỐT cách A ("Ok, đồng ý thêm ô mức miễn phí quốc tế nhé"): thêm setting toàn cục `cart_free_shipping_product_international` (cho phép sửa settings_schema.json riêng ô này). Khách có `localization.country.iso_code` khác `shop.address.country_code` dùng mức này; để trống thì dùng mức chung. Đã tạo trên store sản phẩm mốc `free-shipping-threshold-international` (UNLISTED, 5.000.000₫, tồn 0, không mua được). Giới hạn chấp nhận: theo nước khách chọn trên web, không theo địa chỉ giao.
- 2026-12-23, người dùng duyệt dữ liệu thử trên store: giảm giá tự động 10% chỉ qa-unit-price, mã `QA-ORDER` −20.000₫ (thay giảm giá tự động theo đơn vì Shopify không giới hạn được theo sản phẩm), gói định kỳ 5% chỉ qa-price-range-rating. Xóa trước khi phát hành. Đã thử thật: `/cart/update.js` nhận `discount` (nguồn cho G2).
