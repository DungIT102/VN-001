# PRD-25 Trang chủ H3: `outfits`, `shoppable-gallery` (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-23, người dùng chốt danh sách section trang chủ và "merchant chọn sản phẩm ngay trong theme editor" (`docs/plans/reference-home-cart.md` mục 4, 5).
- 2026-12-24, lead chốt chi tiết theo quyền "mọi đề xuất của bạn đều được chấp nhận" (chỉ trong ngày 24-12).
- **Theme Store: được phép, một rủi ro nhỏ.** Tra ngày 24-12: trang listing liệt kê "lookbooks", "image hotspot", "cross-selling (complete the look)" là tính năng của theme. Mục 8 cấm bản giới hạn của ứng dụng: nút "Add all to cart" chỉ thêm nhiều dòng thường vào giỏ, KHÔNG giảm giá theo bộ, không gộp thành một dòng (đó là việc của app bundle). Reviewer từ chối thì bỏ nút, phần còn lại vẫn dùng được.

### Chọn cỡ khi thêm cả bộ
| Cách | Được | Mất |
|-|-|-|
| **A. Mỗi món một dòng có ô chọn `<select>` biến thể, một nút thêm tất cả (chọn)** | Khách biết chính xác mình mua cỡ nào; là form HTML thường nên chạy cả khi JS hỏng; bàn phím, trình đọc màn hình và điện thoại dùng ô chọn gốc | Kém đẹp hơn nút màu, cỡ |
| B. Thẻ sản phẩm, thêm từng món | Dùng lại `product-card` | Không có "thêm cả bộ", là điểm chính của section |
| C. Tự lấy biến thể còn hàng đầu tiên | Một chạm | Khách nhận sai cỡ, phải đổi trả |

Phản biện A: sản phẩm có cả màu và cỡ thì danh sách dài ("Black / S"…). Chấp nhận; trên 50 biến thể thì dòng đó thành link "Choose options" tới trang sản phẩm, không nằm trong nút thêm tất cả.

### Xem sản phẩm trong ảnh (`shoppable-gallery`)
| Cách | Được | Mất |
|-|-|-|
| **A. Nút "Shop N products" trên ảnh, mở hộp thoại có danh sách (chọn)** | Đủ vùng chạm; dùng lại `overlay-dialog` và danh sách của `outfits`; đúng video | Khách không thấy món nào ở chỗ nào trên ảnh |
| B. Chấm trên từng món | Chỉ đúng chỗ | Merchant phải kéo toạ độ; ảnh bị cắt theo cỡ màn hình thì chấm lệch; chấm sát nhau khó chạm |

Ảnh chỉ có 1 sản phẩm: cả ảnh là link tới sản phẩm, không mở hộp thoại.

### Quyết định khác
- Các bộ in sẵn trong HTML (dòng gọn, không phải thẻ sản phẩm), không gọi mạng khi đổi tab: khác `collection-tabs` vì mỗi bộ chỉ ≤ 6 dòng.
- Món hết hàng: vẫn hiện, ghi "Sold out", không vào nút thêm. Có món như vậy thì cạnh nút có câu nêu TÊN món sẽ không được thêm.
- **Shopify có thể THÊM DỞ (lead thử thật 2026-12-24, sửa giả định đầu):** gửi 2 món mà 1 món vượt số còn trong kho thì trả 422 nhưng món kia VẪN vào giỏ; món đã hết hẳn thì không thêm món nào. Cách xử lý:

| Cách | Được | Mất |
|-|-|-|
| **A. Báo câu của Shopify + "Some items may already be in your cart", làm mới giỏ, link tới giỏ (chọn)** | Nói đúng sự thật, ít code, không thêm request | Không nêu đích danh món nào đã vào |
| B. Đọc giỏ trước và sau để nêu tên | Rõ nhất | Thêm một request trước MỌI lần thêm, cho một ca hiếm |
| C. Tự gỡ món vừa thêm | Giỏ như cũ | Mạng rớt giữa chừng thì sai nặng hơn |

Ca này chỉ xảy ra khi số còn trong kho ít hơn số khách đang có trong giỏ cộng 1.
- Duyệt D1–D11 của `docs/tasks/home-h3.md` (tab là link + `:target` khi không có JS; nút "Add" từng món; dòng báo ngay dưới hàng tab (đổi 2026-12-25, trước ở cuối section); trần 6 bộ, 12 ảnh; trần CSS mới).
- 2026-12-24 (lead chốt theo quyền trong ngày): chữ nút "Add 5 items to cart" bị cắt "…" ở 320 px, chữ 200 %. Chọn thêm MỘT nút chỉnh công khai vào `snippets/button.liquid`: `white-space: var(--stf-sn-button-label-wrap, nowrap)`; chỉ `product-set` đặt `normal`. Được: chữ dài ở mọi ngôn ngữ vẫn đọc đủ, nút khác giữ nguyên (mặc định vẫn `nowrap`). Mất: sửa một file dùng chung (~40 B), trái ý "không sửa file dùng chung" của R1. Cách rút ngắn chữ bị loại vì bản dịch dài hơn vẫn bị cắt.
- 2026-12-24, người dùng "ok": `product-set` giữ `<form action="{{ routes.cart_add_url }}">` vì `{% form %}` không có loại cho nhiều sản phẩm (`'product'` in kèm `product-id` của một sản phẩm); tài liệu Shopify và Dawn cũng dùng `<form>` cho giỏ hàng, tìm kiếm. **Dự phòng:** Shopify còn từ chối tải lên file có `<form action>` sau 18:25 thì thử `{% form 'product', … %}`, chỉ giữ khi giỏ nhận đúng mọi món kể cả tắt JS. `product-card`, `product-card-sizes` đổi sang `{% form 'product' %}` ở đợt refactor.
- 2026-12-24 18:08, đổi dòng trên (người dùng gửi thêm thông tin về `{% form %}`; lead chốt theo quyền trong ngày): `product-set` dùng `{% form 'product' %}`. Dữ kiện mới: lead gửi thử `form_type=product` kèm `items[0]`, `items[1]` tới `/cart/add`: 302 tới giỏ, đủ hai món (có và không có `product-id`, giá trị thử là số giả). Được: đúng thẻ Shopify hướng dẫn, tải lên được. Mất: thêm input ẩn; nút Mua ngay (`payment_button`) vẫn không dùng, vì nó chỉ mua một sản phẩm.
- 2026-12-24, người dùng hỏi cách xử lý `product-id` chỉ mang một món; lead chốt theo quyền trong ngày: gỡ ô ẩn `product-id` khỏi HTML của form bằng Liquid (đã thử gửi không có nó: giỏ đủ món). Được: app không hiểu nhầm là mua một món, không cần JS. Mất: dựa vào cách Shopify in ô này; đổi cách in thì ô xuất hiện lại, mua hàng không hỏng. App muốn biết đủ món phải đọc `items[n]` hoặc giỏ.

## 1. AC của block
- N1 `outfits`: ≥ 2 bộ có hàng tab, bấm đổi ảnh và danh sách, không tải lại trang; 1 bộ thì không in tab. Chọn cỡ từng món, bấm thêm: giỏ nhận đúng mọi biến thể đã chọn, mỗi món 1 cái.
- N2 Bộ có món hết hàng: thêm được phần còn lại, câu nêu đúng tên món; cả bộ hết hàng: nút tắt, ghi "Sold out".
- N3 Lỗi mạng, 422 thiếu kho, 429: có câu báo đọc được, nút dùng lại được; có thể đã thêm một phần thì câu báo nói rõ và giỏ được làm mới.
- N4 Tắt JS hoặc JS hỏng: thấy và mua được mọi bộ (form gửi tới `/cart/add`); `shoppable-gallery` vẫn tới được từng sản phẩm.
- N5 `shoppable-gallery`: nút đúng số sản phẩm; hộp thoại liệt kê đúng món, có thêm từng món hoặc thêm tất cả như `outfits`; ảnh 1 sản phẩm là link; ảnh không có sản phẩm chỉ là ảnh.
- N6 Sau khi thêm làm đúng setting "sau khi thêm vào giỏ" có sẵn (mở ngăn giỏ, ở lại, tới trang); trang giỏ tự cập nhật.
- A1 Tab theo mẫu ARIA; mỗi ô chọn có tên gồm tên sản phẩm; kết quả thêm được đọc; focus vào và ra hộp thoại đúng; axe 0; chữ 200 % không che nội dung; vùng chạm ≥ 44 px.
- P1 Thêm section ở vị trí 3 trang chủ: LCP ≤ trang gốc + 0,15 s, Perf ≥ 91, CLS ≤ 0,01, kể cả lúc JS nâng cấp và đổi tab.
- R1 Không sửa file dùng chung (`product-card.js`, `product-tabs.js`, `overlay-dialog`) hay nền tảng; theme check 0 error.

## 2. File
| File | Trách nhiệm |
|-|-|
| `sections/outfits.liquid` | tiêu đề, hàng tab, khung các bộ |
| `blocks/_outfit.liquid` | một bộ: ảnh + danh sách mua |
| `sections/shoppable-gallery.liquid` | tiêu đề, lưới ảnh |
| `blocks/_gallery-image.liquid` | một ảnh: nút hoặc link, hộp thoại |
| `snippets/product-set.liquid` | danh sách mua dùng chung: dòng sản phẩm, ô chọn biến thể, nút thêm tất cả, vùng thông báo; CSS của nó (tầng 3) |
| `assets/product-set.js` | gửi form của `product-set`: gọi `window.productCardQuickAdd.add()`; giá theo biến thể; thông báo |
| `assets/section-tabs.js` (đổi từ `outfits.js`, 2026-12-25) | nâng cấp hàng tab bằng `connectTabs` của `product-tabs.js`; không biết gì về sản phẩm, `press-quotes` dùng lại |
| `locales/en.default.json`, `en.default.schema.json` | nhóm `product_set`, `outfits`, `shoppable_gallery` |

## 3. Setting
**`outfits`**: `image_side` **Left** / Right · `color_scheme`. **`_outfit`**: `title` (tên bộ, là chữ của tab; đổi từ `label` 2026-12-25 để editor hiện tên bộ) · `image` · `products` product_list, tối đa 6.
**`shoppable-gallery`**: `columns_desktop` 3 / **4** / 5 · `image_shape` **Portrait** / Square · `color_scheme`. **`_gallery-image`**: `image` · `products` product_list, tối đa 6.
Tiêu đề section bằng static `header-text`. Lý do setting: đều khác nhau theo từng section; tỉ lệ ảnh thẻ toàn cục dành cho ảnh sản phẩm, không hợp ảnh phong cách.

## 4. Hợp đồng DOM/JS
- `product-set`: `{% form 'product', … data-product-set: '' %}` (tới `/cart/add`, id `ProductSetForm-<id_prefix>`); mỗi món `items[n][id]` (select hoặc input ẩn) và `items[n][quantity]` = 1, `n` liên tục. Mọi `id` kèm tiền tố do nơi gọi truyền.
- `product-set.js`: không có `cart-drawer` dùng được hoặc `productCardQuickAdd` chưa có thì để form gửi bình thường. Trạng thái: `data-loading`, `data-error`, `data-success` trên form; chữ qua `textContent`.
- Tab: máy chủ in mọi bộ, bộ 2 trở đi có `hidden` và hàng tab đã ở trạng thái đầu để nâng cấp không xê dịch; tắt JS thì `<noscript>` hiện hết. JS hỏng (khác tắt JS) thì hàng tab vẫn phải dẫn tới bộ đó: task-planner chọn cách (ví dụ tab là link `#id` và `:target`), nêu Được/Mất.
- Editor: chọn block `_outfit` thì mở tab đó; chọn `_gallery-image` KHÔNG tự mở hộp thoại.

## 5. CSS, ảnh, ngân sách
- Tên theo CLAUDE.md §5.1. `outfits` từ 48em hai cột bằng nhau; `shoppable-gallery` lưới 2 cột ở điện thoại, `columns_desktop` từ 48em. Đổi bộ: `opacity` bằng `transition`.
- Ảnh lớn theo `image-loading`; bộ 2 trở đi và mọi ảnh món `lazy`. Lưới ảnh: tối đa ảnh 1 tải sớm như `featured-collections` (nhiều ảnh một hàng).
- Bài học bắt buộc: A7, A8, C9, C10, C11, C13, H2, H3, J9, K2, FIX-48 (giá không được bị cắt ở chữ 200 %).
- CSS ước tính min: `product-set` 1.800 B, `outfits` 1.500 B, `shoppable-gallery` 1.500 B (chốt sau lần đo đầu; H2 đã vượt ước tính gấp đôi vì hàng cuộn và viền, hai section này không có cả hai). JS gzip ghi nhận.

## 6. Kiểm thử
- Fixture `index.qa-home-h3-outfits.json` (3 bộ; 1 bộ; bộ có món hết hàng; cả bộ hết hàng; món nhiều biến thể; tên dài; hai section cùng trang) và `index.qa-home-h3-gallery.json` (0, 1, 3, 6 sản phẩm; 3/4/5 cột). Sản phẩm `qa-*` có sẵn trên store dev.
- Kiểm: bấm đôi, đổi tab lúc đang thêm, đóng hộp thoại lúc đang thêm, 422, 429, mạng chậm, Back/Forward giữ ô chọn, module hỏng, trang giỏ, WebKit và Firefox.

## 7. Thứ tự
H3a `product-set` + `outfits` (đầy đủ: t01-02, t03-04) → H3b `shoppable-gallery` (t01-02, t03 nếu cần JS) → Task.06 chung → tài liệu.
