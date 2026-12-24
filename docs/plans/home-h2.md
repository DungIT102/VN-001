# PRD-24 Trang chủ H2: `collection-tabs`, `shop-the-image` (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-23, người dùng chốt danh sách section trang chủ (`docs/plans/reference-home-cart.md`), gồm hai section này.
- 2026-12-24, lead chốt chi tiết theo quyền "mọi đề xuất của bạn đều được chấp nhận" (chỉ trong ngày 24-12).
- **Theme Store: được phép.** Tra ngày 24-12: mục 8 cấm tính năng kiểu ứng dụng (mã giảm giá, wishlist, đặt lịch, feed Instagram); hai section này chỉ trưng bày sản phẩm. Trang listing liệt kê "lookbooks", "cross-selling" là tính năng của theme.

### `collection-tabs`: nạp tab khác bằng cách nào
| Cách | Được | Mất |
|-|-|-|
| **A. Máy chủ in tab đầu; tab khác lấy qua Section Rendering API khi bấm (chọn)** | Trang nhẹ, LCP không đổi; tắt JS thì tab vẫn là link tới bộ sưu tập | Lần bấm đầu phải chờ mạng: giữ hàng cũ, báo đang tải |
| B. In hết các tab trong `<template>` | Bấm là có ngay | 3 tab × 8 thẻ thêm khoảng 160 KB HTML, máy chủ trả trang chậm hơn (LCP đang vượt 2,5 s) |
| C. Tab là link thường | Không JS | Rời trang chủ, không phải tính năng merchant muốn |

Phản biện: A yếu khi mạng chậm. Giảm bằng cách nạp trước khi rê chuột hoặc focus vào tab, và nhớ tab đã nạp. API không truyền được setting nên file trả thẻ luôn in tối đa 12 thẻ, JS cắt theo "Products per tab" TRƯỚC khi chèn (ảnh chưa chèn thì chưa tải) và chép `sizes`, như `recently-viewed` đang làm.

### `shop-the-image`: chữ đặt ở đâu
| Cách | Được | Mất |
|-|-|-|
| **A. Chữ và link dưới ảnh, dùng `media-caption` (chọn)** | Luôn đủ tương phản với mọi ảnh; dùng lại snippet H1b | Khác video (chữ đè lên ảnh) |
| B. Chữ đè lên ảnh, có lớp phủ | Giống video | Thêm lớp phủ, setting vị trí; ảnh sáng dễ trượt tương phản |

- 2026-12-24, sau G2a (task-planner kiểm code): chỉ nạp trước khi rê chuột (focus không bao giờ đến trước trong mẫu tabs); Grid cao theo nội dung nên đổi tab có thể xê dịch phần dưới, Carousel giữ chiều cao lớn nhất đã thấy; `shop-the-image` đi đường đầy đủ; `id_prefix` thay bằng id của tab khi chèn. Chi tiết: `docs/tasks/home-h2.md` mục 1.

## 1. AC của block
- N1 Trang có `collection-tabs` 3 tab: tab đầu có sẵn sản phẩm khi tải; bấm tab khác thì hiện sản phẩm của bộ sưu tập đó, không tải lại trang, không có khung trống trong lúc chờ.
- N2 Lỗi mạng: khách đọc được câu báo và có link tới bộ sưu tập; bấm lại tab thì thử lại.
- N3 Tắt JS: tab là link tới bộ sưu tập, tab đầu vẫn xem và mua được.
- N4 `shop-the-image`: ảnh một bên, sản phẩm một bên trên máy tính; điện thoại ảnh trước, sản phẩm sau. Thiếu ảnh hoặc sản phẩm không in khung trống ngoài trang thật.
- A1 Mẫu tabs của ARIA (mũi tên, Home, End, tên panel); câu đang tải, lỗi được đọc; focus không mất khi đổi tab; axe 0.
- P1 Thêm một trong hai section ở vị trí 3 trang chủ: LCP ≤ trang gốc + 0,15 s, Perf ≥ 91, CLS ≤ 0,01, kể cả lúc đổi tab.
- R1 Không sửa `product-card`, `scroll-row`, `product-tabs.js` hay file nền tảng; theme check 0 error.

## 2. File
| File | Việc |
|-|-|
| `sections/collection-tabs.liquid` | mới: tiêu đề (static `header-text`), hàng tab, panel tab đầu, link "View all" |
| `blocks/_collection-tab.liquid` | mới: bộ sưu tập + tên tab; in một tab |
| `sections/collection-tab-cards.liquid` | mới, không preset: in tối đa 12 thẻ của `collection` hiện tại, chỉ JS gọi |
| `assets/collection-tabs.js` | mới: custom element `collection-tabs`; dùng `connectTabs` của `product-tabs.js` |
| `sections/shop-the-image.liquid` | mới: tiêu đề, ảnh + `media-caption`, sản phẩm |
| `locales/en.default.json`, `en.default.schema.json` | thêm nhóm `collection_tabs`, `collection_tab`, `shop_the_image` |
| `templates/*.json` | KHÔNG sửa (merchant tự thêm) |

## 3. Setting (tiếng Anh, thứ tự: nội dung → bố cục → màu)
**`collection-tabs`**: `products_per_tab` range 4–12, mặc định 8 · `layout` select Carousel (mặc định) / Grid · `columns_desktop` select 3 / **4** / 5 · `show_view_all` checkbox, mặc định bật · `color_scheme`. Bỏ "Tab size" của đề xuất cũ: cỡ chữ theo preset là đủ, bớt một lựa chọn.
**`_collection-tab`**: `collection`; `label` text, `info`: "Leave empty to use the collection title." Tối đa 6 tab (`info` ở section, CSS/JS không vỡ khi nhiều hơn: hàng tab cuộn ngang).
**`shop-the-image`**: `image`; `title`, `text`, `link`, `link_label` (đúng bộ trường `media-caption` nhận); `products` product_list (limit 8); `collection`, `info`: "Used when no products are picked above."; `image_side` Left / **Right**; `products_layout` **Grid** / Carousel; `color_scheme`.
Vì sao cần: các giá trị này khác nhau theo từng section, setting toàn cục không biểu diễn được. Tỉ lệ thẻ, khoảng cách lưới, icon thẻ lấy từ setting toàn cục của thẻ sản phẩm.

## 4. Hợp đồng DOM/JS của `collection-tabs`
- Máy chủ in `<collection-tabs>` chứa danh sách link `<a href="{{ collection.url }}" data-collection-tab>`; link đầu `aria-current="true"`. JS nâng cấp: `role="tablist"` / `tab`, `aria-controls`, `aria-selected`. Ctrl/Cmd + bấm vẫn mở bộ sưu tập ở thẻ mới. Space kích hoạt như Enter.
- URL nạp: `<collection.url>?section_id=collection-tab-cards`. Mỗi tab một panel, nạp một lần; huỷ request cũ khi đổi tab nhanh; chỉ tab đang chọn được hiện kết quả.
- Đang tải: giữ panel cũ, `aria-busy`, quá 500 ms mới báo qua vùng `role="status"`; xong thì đổi panel. Panel mới cùng chiều cao khung với panel cũ (thẻ cùng tỉ lệ) nên không xê dịch.
- `id_prefix` của thẻ nạp thêm theo `collection.id`, để một sản phẩm ở hai tab không trùng `id`.
- "View all" đổi `href` và tên theo tab đang chọn.
- Bộ sưu tập trống: tab vẫn hiện, panel có câu "No products yet" và link. Tab chưa chọn bộ sưu tập: chỉ hiện trong editor.
- Editor: chọn block tab (`shopify:block:select`) thì mở tab đó; nạp lại section không để sót listener.
- JS nạp bằng `<script type="module">`; `scroll-row`, `product-card` tự chạy lại với thẻ mới (custom element).

## 5. CSS (5 tầng)
Mọi luật ở tầng 4 của file mới, tên theo CLAUDE.md §5.1 (`s-collection-tabs`, `b-collection-tab`, `s-shop-the-image`). Lưới dùng `--stf-product-grid-gap`, tỉ lệ thẻ toàn cục. Hàng tab: chữ hoa, gạch chân tab đang chọn, cuộn ngang khi tràn, vùng chạm ≥ 44 px. `shop-the-image` từ 48em hai cột bằng nhau, `minmax(0, 1fr)`; ảnh cao tối đa theo màn hình như `image-with-text`. Hiệu ứng đổi panel: `opacity` bằng `transition`, JS chỉ đổi `data-*`; tôn trọng `prefers-reduced-motion`.

## 6. Ảnh và ngân sách (ước tính, chốt sau lần đo đầu)
- Thẻ trong `collection-tabs`: `lazy` hết trừ khi section đứng đầu trang (thẻ 1 `eager` + `high`), vì là hàng nhiều thẻ (CLAUDE.md §7). Ảnh `shop-the-image` theo `image-loading`, thẻ luôn `lazy`; `sizes` tính theo nửa trang.
- CSS min: `collection-tabs` 1.600 B, `shop-the-image` 1.300 B. JS `collection-tabs.js` khoảng 1,8 KB gzip, chỉ nạp khi trang có section.

## 7. Module và trách nhiệm
| Module | Một trách nhiệm | Giao diện |
|-|-|-|
| `collection-tabs.js` | nạp và đổi panel | `data-collection-tab`, `data-collection-tabs-*`, sự kiện `product-tabs:select` |
| `product-tabs.js` (có sẵn) | bàn phím và ARIA của tab | `connectTabs(tablist, { signal })` |
| `collection-tab-cards` | in thẻ của một bộ sưu tập | URL Section Rendering |
| `media-caption`, `scroll-row`, `product-card`, `image-loading` (có sẵn) | như hiện nay | tham số `{% doc %}` |

## 8. Ảnh hưởng và kiểm thử
- File dùng chung chỉ được GỌI thêm. `product-tabs.js` mới có một nơi dùng (`product-recommendations`); cần sửa nó thì dừng, báo lead.
- Fixture: `index.qa-home-h2-tabs.json` (3 tab; tab trống; tên dài; Grid; hai section cùng trang) và `index.qa-home-h2-image.json` (trái, phải, thiếu ảnh, 1 sản phẩm, 8 sản phẩm, chọn bộ sưu tập). Bộ sưu tập có sẵn trên store dev: `sale`, `bags`, `sandals`, `mini-dresses`, `all-dresses`, `qa-test`.
- Kiểm Firefox theo bài A8 (Tab và Shift+Tab), mạng chậm, lỗi 500, 429, đổi tab nhanh, Back/Forward.

## 9. Thứ tự
H2a `collection-tabs` (t01-02, rồi t03-04) → H2b `shop-the-image` (đường nhanh, không JS mới). Task.06 đo chung khi cả hai xong.
