# Trang chủ và giỏ hàng theo video tham khảo (ĐÃ CHỐT 2026-12-23)

Nguồn: 6 video người dùng gửi 2026-12-23 (`Desktop/test-iphone 8 plus themes/`: `Home__*`, `cart__drawer_*`, `cart_page_*`), xem khung hình bằng `tools/qa/video-sheet.cjs`. Lấy TÍNH NĂNG, không sao chép giao diện: video quay một theme demo khác, còn theme này sẽ nộp Theme Store. Chữ, màu, khoảng cách theo token của theme.

**Chưa thấy trong video** (tôi suy ra cách hoạt động): bên trong "Order note / Est. shipping / Coupon" của ngăn giỏ (chỉ rê chuột, không mở); bấm vào nút số sản phẩm ở "Styled on you"; kết quả sau khi nhập mã giảm giá và bấm Estimate.

## 1. Giỏ hàng (ngăn giỏ và trang giỏ)

| Tính năng trong video | Theme hiện có | Việc cần làm | Setting |
|---|---|---|---|
| Thanh miễn phí vận chuyển, có câu báo đã đạt | Setting có sẵn, chưa chạy | snippet `cart-free-shipping` | Có sẵn: `cart_free_shipping_show`, `cart_free_shipping_product` |
| Tăng giảm số lượng, xóa | Đã có | – | – |
| Sửa màu, cỡ, số lượng ngay trong giỏ (bút chì) | Chưa | section `cart-line-editor` (nạp khi bấm), `assets/cart-line-editor.js`; dùng lại `variant-options`, `quantity-input`, `overlay-dialog` | – (xem câu hỏi 3) |
| Giá cũ gạch ngang, giảm giá theo dòng và theo đơn | Chưa (F03) | sửa `cart-line-item`, `_cart-totals`, `cart-drawer` | – |
| Ghi chú đơn | Đã có | Ngăn giỏ: gom vào một hàng công cụ | Có sẵn: `cart_note` |
| Ước tính phí vận chuyển | Setting có sẵn, chưa chạy | snippet `cart-shipping-estimate`, block `_cart-shipping-estimate` | Có sẵn: `cart_shipping_calculator` |
| Mã giảm giá | Setting có sẵn, chưa chạy | snippet `cart-discount-code`, block `_cart-discount-code` | Có sẵn: `cart_discounts` |
| Tạm tính, tổng, "Taxes included" | Chỉ có tổng | `_cart-totals`, `cart-drawer` (F05) | – |
| Nút "View cart" cạnh "Check out" | Chỉ có Check out | `cart-drawer` | – |
| Số món cạnh tiêu đề trang giỏ | Chưa | `main-cart` | – |
| Giỏ trống: gợi ý bộ sưu tập và sản phẩm | Setting có sẵn, chưa chạy | `main-cart`; dùng lại `_collection-card`, `product-card`, `scroll-row` | Có sẵn: `cart_empty_collections`, `cart_empty_products` |

Làm cùng lượt vì cùng file: nút ví (F02, `cart_accelerated_checkout`), tên gói định kỳ (F04), tên tùy chọn và đơn giá (F21), `cart_action_after_add`. Chưa có trong video, để người dùng quyết ở F22: `cart_gift_wrapping` (chưa có chỗ chọn sản phẩm gói quà), `cart_installments`.

**Phản biện**
- Thanh miễn phí vận chuyển so tổng giỏ với giá của một sản phẩm do merchant chọn, không đọc được biểu phí thật. Merchant đặt lệch thì thanh báo sai. `info` phải nói rõ: "Set this product's price to match the free shipping rate in Settings > Shipping."
- Mã giảm giá: Shopify đã mở tham số `discount` ở `/cart/update.js` (changelog 2025-05-21), nhưng một trang hướng dẫn cũ vẫn ghi mã chỉ nhập được ở thanh toán. Phải thử thật trên store trước khi xây giao diện.
- Video làm mờ cả trang phía sau ngăn giỏ. Không làm theo: `backdrop-filter` toàn màn hình tốn vẽ lại trên điện thoại; giữ nền tối như hiện nay.
- Bút chì và thùng rác trong video nhỏ và không có chữ. Ta giữ vùng chạm ≥ 24 px và tên gồm tên sản phẩm.

## 2. Trang chủ

### Không cần section mới
| Trong video | Dùng |
|---|---|
| Ảnh lớn "The Urban Girls" | `slideshow` một slide (`_slide-image`) |
| Free returns / Gift packaging / Secure payment | `trust-icons` |
| Popup giảm 10%, chân trang | `newsletter-popup`, `site-footer` |
| "Just in": chữ bên trái, hàng bộ sưu tập bên phải | `featured-collections` + 1 setting "Heading position: Above / Beside", kèm mô tả và link |

### Section mới (10)
Mọi section dùng chung: `color_scheme`, tiêu đề bằng block `header-text`/`header-button` có sẵn (không tạo setting tiêu đề riêng). Tên setting viết tiếng Anh như theme editor.

| # | Section | Trong video | Block | Setting đề xuất (mặc định đậm) |
|---|---|---|---|---|
| 1 | `rich-text` | "These are your essentials", chữ tô nền | `header-text`, `header-button` | Text width: Narrow / **Medium** / Wide. Highlight italic text: **None** / Background / Underline |
| 2 | `media-columns` | Hai ảnh lớn, chữ ở dưới; điện thoại vuốt ngang | `_media-column` (ảnh, link, chữ, nút) | Image shape: **Portrait** / Square / Landscape. On phones: **Swipe** / Stack. Space between images: checkbox |
| 3 | `image-with-text` | Chuỗi ảnh đứng yên khi cuộn, chữ đổi theo | `_image-text-row` (ảnh, chữ, nút) | Image side: **Left** / Right / Alternate. Keep image in view while scrolling: checkbox |
| 4 | `faq` | Câu hỏi thường gặp | `_faq-item` (câu hỏi, trả lời) | Open first question: checkbox. Layout: **Centered** / Heading on the left |
| 5 | `collection-tabs` | "New arrivals": Maxi / Mini / Midi | `_collection-tab` (bộ sưu tập, tên tab) | Products per tab: 4–12, **8**. Desktop: **Carousel** / Grid. Tab size: Large / **Medium** |
| 6 | `shop-the-image` | "Beach & Sun", "Party mix & match" | – | Image, chữ và link trên ảnh; Products (collection hoặc chọn tay); Image side: Left / **Right**; Products layout: **Grid** / Carousel |
| 7 | `outfits` | "Just dropped outfit", "Add all to cart" | `_outfit` (tên tab, ảnh, danh sách sản phẩm, tối đa 6) | Image side: **Left** / Right |
| 8 | `shoppable-gallery` | "Styled on you", nút số sản phẩm trên ảnh | `_gallery-image` (ảnh, sản phẩm) | Images per row on desktop: 3 / **4** / 5. Image shape: **Portrait** / Square |
| 9 | `press-quotes` | Trích dẫn báo chí, logo làm nút chuyển | `_press-quote` (logo, trích dẫn, tác giả, link) | Text size: Medium / **Large** |
| 10 | `blog-posts` | "Blog posts" | – | Blog; Number of posts: 3–9, **6**; Show date; Show excerpt; Show "View all" |

Một setting chỉ hiện khi có tác dụng (`visible_if`). Thiếu dữ liệu thì trong editor có câu chỉ cần thêm gì, ngoài trang thật không in khung trống.

### Mảnh dùng chung
| Mảnh | Dùng ở |
|---|---|
| `tab-list` (snippet + `assets/product-tabs.js` đang có, mở rộng) | 5, 7, 9 và các tab gợi ý ở trang sản phẩm |
| `add-all-to-cart` (snippet + JS nhỏ, nạp khi bấm) | 7, 8, sau này "Style it with" |
| `scroll-row`, `carousel`, `product-card`, `overlay-dialog`, `rich-text` | Có sẵn |

### Cách làm và phản biện
- **Tab chỉ tải tab đầu**; tab khác lấy từ máy chủ khi bấm (Section Rendering API). Không có JS thì tab là link tới bộ sưu tập. Video để khung trống lúc chuyển tab; ta giữ nội dung cũ tới khi nội dung mới sẵn sàng.
- **`image-with-text` đứng yên khi cuộn** bằng `position: sticky`, không JS. Chữ nằm cạnh từng ảnh thay vì đổi tại chỗ như video: mất hiệu ứng đổi chữ, được trang vẫn đọc trọn vẹn với trình đọc màn hình và trên điện thoại (video chỉ thấy một trong ba mục trên điện thoại).
- **Tô nền chữ** đảo hai màu chữ và nền của bảng màu nên luôn đủ tương phản. Dùng chữ nghiêng làm dấu vì ô nhập có sẵn nút in nghiêng.
- **`outfits`**: có món hết hàng thì nói rõ tên món, không viết "0 products were unavailable" như video.
- **`blog-posts`** cần trang blog và bài viết (F01), nếu không link dẫn tới trang chưa có giao diện. Làm cùng đợt loại trang.
- Trang chủ trong video có khoảng 14 section. Thêm nhiều section có sản phẩm làm trang nặng; mỗi section mới phải đo để LCP và CLS không tăng.

## 3. Thứ tự đề xuất
| Đợt | Nội dung | Thay cho |
|---|---|---|
| G1 | Giỏ: tổng tiền, giảm giá, thuế, nút ví, thanh miễn phí vận chuyển, View cart, giỏ trống, hàng công cụ | Đợt 1 của `theme-store-gaps.md` |
| G2 | Giỏ: mã giảm giá, ước tính vận chuyển, sửa màu và cỡ | Đợt 1 (thêm) |
| H1 | `rich-text`, `media-columns`, `image-with-text`, `faq`, `featured-collections` | Một phần đợt 4 |
| H2 | `collection-tabs`, `shop-the-image` | Một phần đợt 4 |
| H3 | `outfits`, `shoppable-gallery` | Mới |
| H4 | `press-quotes`, `blog-posts` (sau trang blog) | Đợt 3–4 |

Mỗi đợt chốt AC riêng trước khi xây. Tên file, class, biến theo `CLAUDE.md` §5.1.

## 4. Câu hỏi
1. Thứ tự: giỏ hàng trước, rồi trang chủ? Mặc định: có.
2. `outfits` và `shoppable-gallery`: merchant chọn sản phẩm ngay trong theme editor? Mặc định: có (không cần tạo metafield; mất: mỗi trang phải chọn lại).
3. Thêm một setting toàn cục "Let customers edit size and color in cart" vào nhóm Cart (vùng nền tảng §4)? Mặc định: không thêm setting, bút chì luôn hiện với sản phẩm có nhiều biến thể.

## 5. Biên bản chốt
- 2026-12-23, người dùng: "Chốt theo đề xuất nhé". Cả 3 câu theo mặc định: giỏ hàng trước rồi trang chủ (G1 → G2 → H1 → H2 → H3 → H4); sản phẩm của `outfits` và `shoppable-gallery` chọn trong theme editor; nút sửa màu, cỡ trong giỏ luôn hiện, không thêm setting toàn cục.
- Mỗi đợt có kế hoạch và AC riêng: `docs/plans/cart-essentials.md` (G1)…

## 6. Bổ sung: section `video` (video `home_thêm thông tin.mp4`, 2026-12-23; section thứ 11, làm ở H1)
Trong video: khung ngang cả trang (1440 khoảng 5:2, điện thoại gần vuông), nút phát ở giữa, bấm vào hình để dừng hoặc phát, nút đổi màu khi rê chuột. File mẫu trên store: `demo-home.mp4` (13,5 s, 1920×1080, gốc 13,3 MB, Shopify đã tạo bản 480/720/1080; cùng thời lượng, kích thước và dung lượng với `Video-inaction-styles-01.mp4`).

Tách khỏi `slideshow` vì slideshow chỉ phát video nền không tiếng, không có nút phát lớn; đồng thời trả mục F25 của Theme Store.

| Setting | Lựa chọn (mặc định đậm) |
|---|---|
| Video; Video for phones; Cover image | trống thì dùng video chính và ảnh đại diện của Shopify |
| Playback | **Play on click, with sound** / Play automatically, muted |
| Width | **Full width** / Page width |
| Shape | Original / **Wide** / Square (điện thoại không thấp hơn 4:5) |
| Video description | chữ cho trình đọc màn hình |

Tiêu đề trên hoặc trong video: block `header-text`/`header-button` có sẵn.

- Mặc định phát khi bấm: trước khi bấm chỉ tải ảnh bìa, không tải video. Tự phát: chỉ khi video vào màn hình, không tiếng, tôn trọng reduced motion, luôn có nút dừng (WCAG 2.2.2).
- Nút phát dùng màu của bảng màu (không dùng đỏ như video), vùng bấm ≥ 44 px, có tên "Play video: <mô tả>"; nút đứng yên khi đang phát bằng bàn phím phải còn thấy được khi focus.
- Có tiếng mà video có lời nói thì merchant cần bản có phụ đề; `info` nhắc điều này.
- Dùng lại cách chọn nguồn mp4 của `_slide-video` (tách snippet `video-sources` nếu không phải sửa file cũ; không thì ghi nợ refactor).
- Biên bản: người dùng "ok" 2026-12-23 (section `video` riêng, mặc định bấm để phát, làm ở H1).
