# en.default.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.json`
Liên quan: [main-collection-liquid.md](main-collection-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Chuỗi giao diện khách, ngôn ngữ mặc định. Viết tay. Tài liệu này mới ghi phần PRD-01 đến PRD-04, PRD-05c, PRD-06, PRD-07 (mục 1g) và PRD-16 (mục 1o) thêm; các khóa khác chưa được tài liệu hóa.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Các locale ngôn ngữ khác (nếu có) cần khóa cùng cấu trúc: chưa xác minh có file nào; Grep `locales/` trước khi kết luận.

## 1. Khóa PRD-01 thêm
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `accessibility.close` | `Close` | `aria-label` nút đóng trong `snippets/overlay-dialog.liquid` |
| `accessibility.back_to_top` (2026-12-26) | `Back to top` | tên truy cập (chữ ẩn) của nút lên đầu trang, `snippets/back-to-top.liquid:19`; xem [back-to-top-liquid.md](back-to-top-liquid.md) |

`accessibility.close` nằm cạnh `accessibility.opens_new_window` và `accessibility.label_opens_new_window`.

**Bẫy:** khóa nay dùng chung; đổi nghĩa là đổi tên truy cập mọi nút đóng dùng khóa này. Đổi tên khóa: snippet không báo lỗi, chỉ hiện chuỗi thiếu dịch.

## 1b. Khối `carousel` (PRD-02, 6 khóa)
Dùng ở `snippets/carousel.liquid` ([carousel-liquid.md](carousel-liquid.md)); nơi dùng sau: PRD-03, PRD-11.
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `carousel.previous` | `Previous slide` | `aria-label` nút trước |
| `carousel.next` | `Next slide` | `aria-label` nút sau |
| `carousel.pause` | `Pause` | `aria-label` nút tạm dừng và `data-label-pause` |
| `carousel.play` | `Play` | `data-label-play` (JS đổi `aria-label` khi dừng) |
| `carousel.go_to_slide` | `Go to slide {{ index }} of {{ count }}` | `aria-label` mỗi chấm |
| `carousel.slide_label` | `{{ index }} of {{ count }}` | `aria-label` mỗi slide (nơi gọi dựng), và `data-label-slide` (truyền `index: '[i]'`, JS thay `[i]` bằng số) |

**Bẫy:** `slide_label` được dùng ở nơi gọi (mỗi slide) lẫn trong snippet; đổi tên khóa không báo lỗi, chỉ hiện chuỗi thiếu dịch. Đổi `{{ index }}`/`{{ count }}` mà quên `[i]` thì status "x of y" sai. Locale ngôn ngữ khác: chưa xác minh có file nào (Grep `locales/`); nếu có thì cần thêm 6 khóa, giá trị tạm tiếng Anh, ghi "cần dịch".

## 1c. Khối `announcement_bar` (PRD-03, 4 khóa)
Dùng ở `sections/announcement-bar.liquid` ([announcement-bar-liquid.md](announcement-bar-liquid.md)). Khóa trong schema nằm ở [en-default-schema-json.md](en-default-schema-json.md).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `announcement_bar.label` | `Announcement` | `aria-label` vùng (1 thông báo) và tên carousel (nhiều) |
| `announcement_bar.view_all` | `View all announcements` | `aria-label` mỗi nút chevron |
| `announcement_bar.all_title` | `Announcements` | Tiêu đề (ẩn) của dialog |
| `announcement_bar.shop_now` | `Shop now` | Nhãn link trong modal khi `link_label` rỗng |
**Bẫy:** `shop_now` còn được viết thẳng trong chuỗi `info` của `link_label` (schema). Đổi giá trị mà không đổi `info` thì editor và storefront lệch. Đổi tên khóa: Liquid không báo lỗi, chỉ hiện chuỗi thiếu dịch. Locale ngôn ngữ khác: chỉ có `en.default*` trong `locales/` (Grep ngày ghi).

## 1d. Khóa PRD-04 thêm (6 khóa `site_header.*` + 1 khóa `accessibility`)
Dùng ở `sections/site-header.liquid` ([site-header-liquid.md](site-header-liquid.md)) và `layout/theme.liquid` ([theme-liquid.md](theme-liquid.md)).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `accessibility.skip_to_content` | `Skip to content` | Skip link đầu `<body>` |
| `site_header.menu` | `Menu` | Chữ nút Menu |
| `site_header.drawer.main_nav` | `Main menu` | `aria-label` của `<nav>` menu chính trong drawer (`snippets/menu-drawer.liquid`, PRD-05) |
| `site_header.drawer.secondary_nav` | `Secondary menu` | `aria-label` nav phụ trong drawer |
| `site_header.drawer.account_nav` | `Account menu` | `aria-label` nav tài khoản trong drawer |
| `site_header.drawer.back` (PRD-05b) | `Back` | Nhãn nút Back trong `<template data-menu-drawer-back>` (`snippets/menu-drawer.liquid`, span `.menu-drawer__back-label`). Tên truy cập cuối = "Back " + tên mục cha (JS thêm `span.menu-drawer__back-parent`); Sidebar ẩn chữ bằng `visually-hidden`. Xem [menu-drawer-liquid.md](menu-drawer-liquid.md) mục 3.3 |
| `site_header.account` | `Account` | `aria-label` link account |
| `site_header.search` | `Search` | `aria-label` link search |
| `site_header.cart` | `Cart` | Chữ ẩn trong link cart (tên truy cập, KHÔNG `aria-label`) |
| `site_header.cart_items.one` / `.other` | `{{ count }} item` / `{{ count }} items` | Chữ ẩn cạnh số giỏ, truyền `count: cart.item_count` |
**Bẫy.** `cart_items` là khóa số nhiều (`one`/`other`): bỏ `count:` thì không chọn được dạng. Giỏ rỗng: bong bóng có `hidden`, tên link chỉ còn "Cart". Tên link giỏ 2 món là "Cart 2 items" (đo T05-N2: giỏ 1 → "Cart 1 item"). Locale ngôn ngữ khác: chỉ có `en.default*` (Grep ngày ghi), nên chưa có việc "cần dịch".

## 1e. Khối `countdown_timer` (PRD-05c)
Dùng ở `sections/countdown-timer.liquid` (nơi dùng từng khóa chưa Grep riêng).
| Khóa | Giá trị |
|---|---|
| `countdown_timer.label` | `Countdown` |
| `countdown_timer.ends` | `Ends {{ date }}` (nội suy `date`; T05 dùng định dạng ngày theo locale) |
| `countdown_timer.toggle` | `Pause countdown` |
| `countdown_timer.units.days` / `hours` / `minutes` / `seconds` | `days` / `hrs` / `min` / `sec` |
Locale khác: chỉ có `en.default*`, chưa có việc "cần dịch".

## 1f. Khối `localization_form` (PRD-06)
Dùng ở `snippets/localization-form.liquid` ([localization-form-liquid.md](localization-form-liquid.md)).
| Khóa | Giá trị | Nội suy |
|---|---|---|
| `localization_form.toggle_label` | `Country/region and currency: {{ country }}, {{ code }}` | `country`, `code`: tên truy cập nút mở (PRD-06b bỏ biến `symbol`) |
| `localization_form.currency` | `{{ code }}` | `code`: chữ tiền tệ trong nút và mỗi dòng (PRD-06b bỏ biến `symbol`) |
| `localization_form.search_label` | `Search this list` | Nhãn ẩn và placeholder ô tìm (PRD-06b) |
| `localization_form.results` | `Results: {{ total }}` | `total`: snippet truyền chuỗi `[total]`, `localization-search.js` thay bằng số |
| `localization_form.no_results` | `No results found` | Vùng `role="status"` khi 0 kết quả |
| `localization_form.toggle_label_language` | `Language: {{ language }}` | `language`: nút khi chỉ có ngôn ngữ |
| `localization_form.title_both` / `title_country` / `title_language` | `Country/region and language` / `Country/region` / `Language` | Tiêu đề dialog |
| `localization_form.country_heading` / `language_heading` | `Country/region` / `Language` | `h3` trong dialog |
**Bẫy.** Giá trị nội suy đã được `t` escape: không thêm `| escape` sau (escape kép). `code` là mã (VND) của market hiện tại; ký hiệu (₫) không còn dùng. **Bẫy:** code viết tay theo bản cũ (`t: code:, symbol:`) KHÔNG báo lỗi, biến thừa bị bỏ qua. Dùng ở [localization-search-js.md](localization-search-js.md) cho 3 khóa mới. Locale ngôn ngữ khác: chỉ có `en.default*`, chưa có việc "cần dịch".

## 1g. Khối `cart_drawer` và `cart` (PRD-07)
Dùng ở `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid`.
| Khóa | Giá trị | Nội suy / dùng ở |
|---|---|---|
| `cart_drawer.title` | `Cart ({{ count }})` | `count: cart.item_count`; tiêu đề dialog |
| `cart_drawer.title_empty` | `Cart` | Giỏ rỗng |
| `cart_drawer.empty_message` / `empty_button` | `Your cart is empty` / `Continue shopping` | Dự phòng khi `settings.cart_empty_*` trống (drawer và `/cart`) |
| `cart_drawer.items_label` | `Cart items` | `aria-label` của `<ul>` |
| `cart_drawer.note_label` | `Order note` | Nút mở và tiêu đề bảng ghi chú (ngăn giỏ), nhãn ẩn của textarea; nhãn của block `_cart-note` ở `/cart` |
| `cart_drawer.note_placeholder` (PRD-20c) | `Add a note to your order` | `placeholder` của `#CartDrawer-Note` |
| `cart_drawer.note_error` (PRD-20c) | `Your note isn't saved yet. It will be sent when you check out.` | `data-error-note` trên `<cart-drawer>` (chỉ khi `cart_note` bật); JS ghi vào `[data-note-error]` |
| `cart_drawer.total` / `checkout` / `taxes_shipping` | `Total` / `Checkout` / `Taxes and shipping calculated at checkout` | Chân drawer và `/cart`; từ PRD-20a `total` và câu thuế do `snippets/cart-summary.liquid` in |
| `cart_drawer.error_network` | `Something went wrong. Please try again.` | In vào `data-error-network` (có `\| escape`); JS ghi vào dòng lỗi |
| `cart_drawer.live_updated.one/other` | `Cart updated: {{ count }} item/items` | `data-live-updated` trên `#CartDrawer-Content` |
| `cart_drawer.live_removed.one/other` | `Item removed. Cart: {{ count }} item/items` | `data-live-removed` |
| `cart_drawer.live_added.one/other` (FIX-19, 2026-12-13) | `Added to cart. Your cart has {{ count }} item.` / `Added to cart. Your cart has {{ count }} items.` | `data-live-added` trên `#CartDrawer-Content`; `cart-drawer-update.js` `announce('added')` ghi vào `#CartDrawer-Live` sau Add. In KHÔNG `\| escape` (CLAUDE §13). Chỉ có `en.default.json`; locale khác không có file (không có việc "cần dịch") |
| `cart.page.title` / `cart.page.update` | `Cart` / `Update cart` | `/cart`: `h1` và nút cập nhật |
| `cart.page.product` / `quantity` / `total` (PRD-18) | `Product` / `Quantity` / `Total` | Hàng tiêu đề cột `.main-cart__head` (`aria-hidden`) của `sections/main-cart.liquid` |
| `cart.page.summary` (PRD-18) | `Order summary` | `h2` ẩn của `aside` tóm tắt, `main-cart.liquid` |
| `cart.page.subtotal` (PRD-18) | `Subtotal` | `snippets/cart-summary.liquid` (trước PRD-20a: `_cart-totals`) |
| `cart.page.payment_title` (PRD-18) | `We accept` | `blocks/_cart-payment-icons.liquid` |
| `cart.line.quantity` / `decrease` / `increase` / `remove` | `Quantity of {{ product }}` / `Decrease quantity of …` / `Increase quantity of …` / `Remove {{ product }}` | `product: item.product.title`; tên truy cập ô, nút −/+, nút xóa |
**Bẫy.** `live_*` là khóa số nhiều: bỏ `count:` thì không chọn được dạng. Giá trị nội suy đã được `t` escape (không thêm `| escape` sau `t`); riêng `| escape` ở thuộc tính `data-*` là để chặn `"` trong bản dịch, ngay cả khi `t` đã escape giá trị nội suy (commit faf5139). Locale ngôn ngữ khác: chỉ có `en.default*` (Grep ngày ghi), chưa có việc "cần dịch".

## 1h. Khối `search`, `search_drawer`, `predictive_search`, `main_search` (PRD-09)
Nguồn: `git diff dev..HEAD -- locales/`. T05 gom khóa lặp giữa search-drawer và main-search vào `search.*` dùng chung; các khóa trùng cũ đã xóa (Grep 0 nơi dùng, báo cáo T05). Tên các khóa cũ không còn trong diff so với `dev`, nên **chưa xác minh** tên cụ thể.
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `search.title` | `Search` | tiêu đề ẩn của dialog (`search-drawer`), `h1` của `main-search` |
| `search.input_label` | `Search` | nhãn ẩn của ô nhập (drawer và `/search`) |
| `search.placeholder` | `Search for...` | placeholder cả hai ô |
| `search.submit` | `Search` | nút gửi `/search` |
| `search.no_results` | `No results for “{{ terms }}”` | `predictive-search` (dòng + `data-live-text`) và `main-search`; `terms:` |
| `search.suggestions_heading` (2026-12-26) | `You may also like` | tiêu đề nhóm sản phẩm gợi ý khi tìm không ra: `<h2>` ở `sections/main-search.liquid:60`, `<h3>` ở `sections/predictive-search.liquid:87`. Chỉ in khi `settings.search_empty_collection` có sản phẩm |
| `search.drawer_form_label` | `Quick search` | `aria-label` form trong drawer |
| `search.page_form_label` | `Search store` | `aria-label` form `/search` (khác tên để 2 landmark phân biệt) |
| `search_drawer.loading` | `Searching…` | `#SearchDrawer-Loading` |
| `search_drawer.error` | `Something went wrong. Please try again.` | `data-error-text` (có `| escape`) |
| `predictive_search.tabs_label` | `Search result types` | `aria-label` tablist |
| `predictive_search.products` / `collections` / `pages` | `Products` / `Collections` / `Pages` | nhãn tab |
| `predictive_search.results_count.one/other` | `{{ count }} result/results` | `data-live-text`; `count:` |
| `main_search.results_count.one/other` | `{{ count }} result/results for “{{ terms }}”` | `main-search`; `count:`, `terms:` |
| `main_search.pagination_label` / `previous` / `next` | `Search results pages` / `Previous` / `Next` | phân trang |
| `main_search.page_status` | `Page {{ current }} of {{ total }}` | `current:`, `total:` |
**Bẫy.** (1) `search.*` dùng chung ba section: đổi/xóa khóa gãy cả drawer, fragment và `/search`, `t` chỉ hiện chuỗi thiếu dịch. (2) `*.results_count` là số nhiều: bỏ `count:` thì không chọn được dạng. (3) `n=1` chỉ kiểm đọc khóa (store dev không có truy vấn ra đúng 1 kết quả). (4) Giá trị nội suy do `t` tự escape; thuộc tính `data-*`/`aria-label` vẫn có `| escape` (P2 T05, đã sửa). Chỉ có `en.default*` (không có việc "cần dịch").

## 1i. Khối `newsletter_popup` (PRD-10, 7 khóa)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `newsletter_popup.title_fallback` | `Newsletter signup` | tên dialog khi `heading` trống |
| `newsletter_popup.email_label` | `Email` | nhãn ẩn ô email |
| `newsletter_popup.email_placeholder` | `Email` | placeholder (có `escape`) |
| `newsletter_popup.button_fallback` | `Subscribe` | chữ nút khi `button_label` trống |
| `newsletter_popup.success` | `Thanks for subscribing!` | `#NewsletterPopup-Success` |
| `newsletter_popup.error_email` | `Enter a valid email address.` | lỗi khi `form.errors.messages['email']` có |
| `newsletter_popup.error_generic` | `We could not sign you up. Please try again.` | lỗi khác |

## 1j. Khối `slideshow` (PRD-11, 4 khóa, 2026-12-05)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `slideshow.label` | `Slideshow` | nhãn region khi `accessibility_info` trống (`sections/slideshow.liquid`) |
| `slideshow.slide_link` | `Slide {{ index }} link` | `aria-label` link bọc ảnh khi `alt` trống (`snippets/slide-frame.liquid`) |
| `slideshow.pause_video` | `Pause video` | nhãn nút video + `data-label-pause` (`blocks/_slide-video.liquid`, `assets/slide-video.js`) |
| `slideshow.play_video` | `Play video` | `data-label-play` |
**Bẫy.** Nhãn nút video do JS đọc từ `data-label-*`: đổi tên khóa thì sửa cả block. Slide dùng khóa `carousel.slide_label` có sẵn.
Chỉ có `en.default*` (không có việc "cần dịch"). Chi tiết [newsletter-popup-liquid.md](newsletter-popup-liquid.md).

## 1k. Khối `site_footer`, `social_icons` (PRD-12b, 11 khóa)
Nguồn: `git diff dev..HEAD -- locales/en.default.json`. Chèn sau `newsletter_popup`, trước `predictive_search`.
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `site_footer.copyright` | `© {{ year }} - {{ shop }}` | dòng bản quyền, truyền `year`, `shop` |
| `site_footer.payment_methods` | `Payment methods` | nhãn danh sách icon thanh toán |
| `social_icons.facebook` / `instagram` / `youtube` / `tiktok` | `Facebook` / `Instagram` / `YouTube` / `TikTok` | `aria-label` link mạng xã hội |
| `social_icons.twitter` | `X (Twitter)` | như trên |
| `social_icons.pinterest` / `snapchat` / `tumblr` / `vimeo` | `Pinterest` / `Snapchat` / `Tumblr` / `Vimeo` | như trên |
**Bẫy.** `social_icons.*` là tên nền tảng: đủ 9 khóa mới ghép được tên mạng; thiếu khóa thì chỉ hiện chuỗi thiếu dịch. Form newsletter của footer dùng lại `newsletter_popup.*` có sẵn (mục 1i). Chi tiết [site-footer-liquid.md](site-footer-liquid.md), [social-icons-liquid.md](social-icons-liquid.md). Ngôn ngữ khác: chỉ có `en.default*`.

## 1l. Khối `pagination`, `list_collections` (PRD-13, 6 khóa, 2026-12-09)
Nguồn: Grep `locales/en.default.json`. Chèn trước `main_search`.
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `pagination.label` | `Pagination` | `aria-label` của `nav` trong `snippets/pagination.liquid` |
| `pagination.page` | `Page` | chữ ẩn trước số trang |
| `pagination.previous` / `pagination.next` | `Previous page` / `Next page` | `aria-label` nút Trước/Sau |
| `list_collections.default_heading` | `All collections` | `<h1>` khi setting `heading` để trống |
| `list_collections.empty` | `No collections` | câu khi 0 collection |
**Bẫy.** `pagination.*` tách khỏi `main_search.*` (main-search có phân trang riêng). Khóa lệch tên: Liquid chỉ in chuỗi thiếu dịch, không lỗi. Chi tiết [pagination-liquid.md](pagination-liquid.md), [main-list-collections-liquid.md](main-list-collections-liquid.md). Ngôn ngữ khác: chỉ có `en.default*`.

## 1m. Khối `product_card` (PRD-08, PRD-08c; 20 khóa, cập nhật 2026-12-26)
Nguồn: Grep `locales/en.default.json` (chèn trước `blocks`). Dùng ở `snippets/product-card.liquid` ([product-card-liquid.md](product-card-liquid.md)) và `snippets/product-card-sizes.liquid` ([product-card-sizes-liquid.md](product-card-sizes-liquid.md)).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `quick_view_named` | `Quick view: {{ product }}` | `aria-label` icon kính lúp (PRD-08c, MỚI) |
| `add_to_cart_named` | `Add to cart: {{ product }}` | `aria-label` nút "+" |
| `size_add_named`, `size_sold_out_named` | `{{ option }}: {{ size }}, add to cart` / `{{ option }}: {{ size }}, sold out` | `aria-label` ô size trong snippet sizes; biến `option`, `size` (PRD-08c, MỚI) |
| `sold_out` | `Sold out` | badge hết hàng |
| `adding`, `added`, `add_error` | `Adding to cart…`, `Added to cart`, `Could not add to cart. Please try again.` | `data-adding`/`data-added`/`data-failed` của `.product-card__status` (đọc bởi `assets/product-card.js`) |
| `badge_sale`, `badge_percent_off`, `badge_amount_off` | `Sale`, `-{{ percent }}%`, `Save {{ amount }}` | badge giảm giá theo `badge_sale_type` |
| `badge_new` (2026-12-26) | `New` | badge hàng mới, `snippets/product-badges.liquid:116` |
| `discount` (2026-12-26) | `Discount` | chữ ẩn đứng trước mức giảm cạnh giá, chỉ khi `badge_sale_in_price` là `percentage`: `snippets/product-card.liquid:540`, `snippets/product-price.liquid:34` |
| `from_price`, `sale_price`, `regular_price` | `From {{ price }}`, `Sale price`, `Regular price` | giá (hai khóa sau là chữ ẩn) |
| `swatch_more` | `+{{ count }}` | "+N" nhìn thấy (`aria-hidden` bỏ từ PRD-08d: chữ này nằm trong tên truy cập) |
| `swatch_more_view` | `one`/`other`: `more color, view {{ product }}` / `more colors, view {{ product }}`; biến `count`, `product` | chữ ẩn của `a.product-card__swatch-more` (PRD-08d). Tên truy cập = "+N" + chữ này, ví dụ "+23 more colors, view …". Từ FIX-34 dùng cho mọi trường hợp, kể cả khi bấm mở quick view (từ 48em): một câu đúng cho cả hai hành vi |
| `rating`, `rating_with_count` | `Rated {{ rating }} out of {{ max }}`; `one`/`other` kèm `from {{ count }} review(s)` | chữ ẩn của rating |
**Thêm 2026-12-26:** `badge_new`, `discount`; đếm trực tiếp trong file: **20** khóa. Các con số bên dưới là của từng thời điểm.

**Đã XÓA ở FIX-34 (2026-12-22):** `product_card.swatch_more_quick_view` (khóa PRD-08d cho "+N" có quick view; "+N" nay luôn dùng `swatch_more_view`). Số khóa `product_card.*`: 19 − 1 = **18** (tính từ con số của doc này). Code viết tay theo khóa đã xóa KHÔNG báo lỗi lúc chạy.

**Đã XÓA ở PRD-08d (2026-12-18):** `product_card.swatch_more_label` (khi đó thay bằng hai khóa, nay chỉ còn `swatch_more_view`; Grep `swatch_more_label` trong `snippets/ sections/ blocks/ assets/ config/ locales/ templates/`: 0 kết quả). Số khóa `product_card.*`: 18 − 1 + 2 = **19** (tính từ con số 18 của doc này; chưa đếm lại trực tiếp trong file). Code viết tay theo `swatch_more_label` KHÔNG báo lỗi lúc chạy, chỉ hiện khóa thô/rỗng.

**Đã XÓA ở PRD-08c (2026-12-11, nhánh `feat/PRD-08c-product-card-hover-t05-i18n`):** `add_to_cart`, `choose_options`, `choose_options_named` (nút chữ không còn). Grep 2026-12-11: không còn nơi nào dùng ba khóa này (`quick_view.add_to_cart` là khóa khác). Số khóa vẫn là 18 (−3 +3). **Bẫy:** code viết tay theo khóa cũ không báo lỗi, chỉ in chuỗi thiếu dịch.
**Bẫy.** `swatch_more_view` và `rating_with_count` là số nhiều (`one`/`other`): truyền `count`. `t` đã escape giá trị nội suy: không thêm `| escape`. Thẻ KHÔNG còn dùng `carousel.slide_label` (PRD-08c bỏ carousel khỏi thẻ; khóa vẫn thuộc `carousel.liquid`). Locale ngôn ngữ khác: Glob `locales/` chỉ có `en.default*.json`, không có gì cần dịch.

## 1n. Khối `collection_banner` (PRD-15, 1 khóa, 2026-12-10)
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `collection_banner.nav_label` | `Quick links` | `aria-label` của `<nav>` trong `sections/collection-banner.liquid`. Xem [collection-banner-liquid.md](collection-banner-liquid.md) |
**Bẫy:** đổi tên khóa không báo lỗi, chỉ hiện chuỗi thiếu dịch.

## 1o. Khối `main_collection`, `facets` (PRD-16, 2026-12-10)
Nguồn: Grep `locales/en.default.json` (chèn sau `list_collections`, trước `main_search`). Dùng ở `sections/main-collection.liquid` ([main-collection-liquid.md](main-collection-liquid.md)) và `snippets/facet-filters.liquid` ([facet-filters-liquid.md](facet-filters-liquid.md)).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `main_collection.products_count` (`one`/`other`) | `{{ count }} product` / `{{ count }} products` | dòng đếm; `count: collection.products_count` |
| `main_collection.filter_and_sort` | `Filter & sort` | chữ nút mở ngăn kéo |
| `main_collection.empty` | `There are no products in this collection yet.` | collection rỗng thật |
| `main_collection.empty_filtered` | `No products match your filters.` | 0 kết quả sau lọc |
| `main_collection.grid_size.legend` / `large` / `small` | `Product grid size` / `Large` / `Small` | legend ẩn và chữ ẩn của 2 radio cỡ lưới |
| `facets.title` | `Filters` | tên ngăn kéo (khi có nhóm lọc) |
| `facets.show_results` | `Show results` | nút Apply ở chân ngăn kéo |
| `facets.clear_all` | `Clear all` | nút/chip/link gỡ mọi lọc |
| `facets.active_filters` | `Active filters` | `aria-label` danh sách chip |
| `facets.remove_filter` | `Remove filter: {{ filter }}: {{ value }}` | `aria-label` chip; `filter:`, `value:` |
| `facets.price_chip` | `{{ min }} - {{ max }}` | chữ chip giá; `min:`, `max:` (đã qua `money`) |
| `facets.sort_by` | `Sort by` | nhãn select; tên ngăn kéo khi chỉ có sort |
| `facets.price_from` / `price_to` | `From` / `To` | nhãn 2 ô giá |
| `facets.price_highest` | `The highest price is {{ price }}` | dòng gợi ý dưới ô giá; `price:` |
**Bẫy.** (1) `products_count` là số nhiều: bỏ `count:` thì không chọn được dạng. (2) Giá trị nội suy đã được `t` escape: không thêm `| escape` sau (escape kép). (3) Chip nối "nhãn: giá trị" và "(count)" bằng chuỗi ngay trong markup, không qua khóa; chưa dịch được cho ngôn ngữ khác (báo cáo PRD-16, P2). (4) `facets.*` dùng chung `main-collection` và `facet-filters`: đổi tên khóa không báo lỗi, chỉ hiện chuỗi thiếu dịch. Chỉ có `en.default*` (không có việc "cần dịch"). Báo cáo nghiệm thu ghi 41 khóa locale đủ cho cả block (gồm schema).

## 1p. Khối `quick_view` (PRD-14, còn 4 khóa sau PRD-17r) và khối `products.product` (PRD-17r, 6 khóa, 2026-12-12)
Nguồn: Grep `locales/en.default.json` (hai khối đứng liền nhau, ngay trước `product_card`). `quick_view.*` dùng ở `sections/quick-view.liquid` và `snippets/quick-view-dialog.liquid` ([quick-view-liquid.md](quick-view-liquid.md), [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md)).

**Khối `quick_view` (4 khóa còn lại):**
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `title` | `Quick view` | tên tạm của dialog (cho tới khi JS trỏ tiêu đề sản phẩm) |
| `loading` | `Loading…` | `data-loading` của vùng status (đang đổi biến thể) |
| `error` | `Couldn't load this product. Please try again.` | `data-error` (đổi biến thể lỗi) |
| `view_details` | `View details` | link chi tiết ở `sections/quick-view.liquid` |

**Khối `products.product` (MỚI, PRD-17r; dùng chung quick view và trang product sau này):**
| Khóa | Giá trị | Dùng ở (Grep) |
|---|---|---|
| `sale_price`, `regular_price` | `Sale price`, `Regular price` | `snippets/product-price.liquid`: chữ ẩn trước giá giảm / giá gạch |
| `option_label` | `{{ name }}: {{ value }}` | `snippets/variant-options.liquid`: `legend` của mỗi option ("Color: Red") |
| `add_to_cart`, `buy_it_now` | `Add to cart`, `Buy it now` | `snippets/product-form.liquid`: hai nút submit |
| `sold_out` | `Sold out` | `snippets/product-form.liquid` (nút disabled), `snippets/variant-options.liquid` (chữ ẩn " (Sold out)" ở ô option hết hàng) |

**Đã XÓA ở PRD-17r (T05, 2026-12-12, nhánh `refactor/PRD-17r-product-form-core-t05-i18n`):** 6 khóa `quick_view.{sale_price, regular_price, option_label, add_to_cart, buy_it_now, sold_out}`, chuyển sang `products.product.*` với cùng giá trị. Grep `quick_view\.` trong `sections/ snippets/ assets/ blocks/`: chỉ còn `quick_view.view_details`, `quick_view.name` (schema) và 3 khóa dialog ở `snippets/quick-view-dialog.liquid`. **Bẫy:** code viết tay theo khóa cũ không báo lỗi, chỉ in chuỗi thiếu dịch.
Quick view còn dùng lại `product_card.adding/added/add_error` (qua `data-adding/added/failed`) và `carousel.slide_label`.
**Bẫy.** (1) `products.product.{sale_price, regular_price, sold_out}` trùng nghĩa với `product_card.*`: để độc lập (báo cáo P2); đổi chữ ở một nơi không đổi nơi kia. (2) `option_label` có hai biến `name`, `value`; `t` đã escape giá trị nội suy, không thêm `| escape`. (3) `data-added` dùng `product_card.added` nhưng `quick-view.js` không đọc ngày nay (dự phòng). (4) Đã BỎ 3 khóa drawer ở file schema ([en-default-schema-json.md](en-default-schema-json.md) mục 1k), không phải file này. Locale ngôn ngữ khác: Glob `locales/` chỉ có `en.default*.json`.

## 1q. Khối `product_media` (PRD-17a, 3 khóa, 2026-12-13)
Dùng ở `blocks/_product-media.liquid` ([_product-media-liquid.md](_product-media-liquid.md)).
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `product_media.label` | `Product images` | tên truy cập của carousel gallery (`label:` truyền cho `render 'carousel'`) |
| `product_media.zoom` | `Zoom` | chữ trong nút zoom (`.product-media__zoom-label`), cũng là tên truy cập của nút |
| `product_media.zoom_title` | `Product images, zoomed` | tên dialog (tiêu đề ẩn) và `label` của carousel trong dialog |
| `product_media.zoom_image` | `Zoom image {{ index }} of {{ count }}` | PRD-19a: `aria-label` của `.product-media__open` (kiểu Lưới). `index`/`count` chỉ đếm ảnh, đúng thứ tự trong dialog; `t` tự escape, không thêm `escape` |

Dùng lại, không thêm: `carousel.slide_label` (nhãn "i of N" mỗi slide, cả carousel chính và zoom), `carousel.go_to_slide` (tên mỗi ô thumbnail), `carousel.previous/next`, `accessibility.close`. **Lệch với ghi chú giao việc:** `carousel.slide_label` KHÔNG mới; nó đã có từ PRD-02 (mục 1b). Diff `dev..HEAD` của `locales/en.default.json` chỉ thêm khối `product_media`.
**Bẫy:** đổi chữ `product_media.zoom` đổi luôn tên truy cập của nút (WCAG 2.5.3: nhãn hiển thị phải nằm trong tên); chữ hiển thị là hoa (CSS `text-transform`), khóa giữ `Zoom`. Locale ngôn ngữ khác: chưa xác minh có file nào cần thêm 3 khóa (Grep `locales/`).

## 1r. Khối `products.product`: 7 khóa mới của PRD-17b (2026-12-14)
Nguồn: `git diff 2577d17..42eb137 -- locales/en.default.json`. Cả 7 khóa nằm trong khối `products.product` (mục 1p), ngay sau `option_label`. Không khóa cũ nào đổi giá trị. Tài liệu file dùng: [_product-price-liquid.md](_product-price-liquid.md), [_product-variant-picker-liquid.md](_product-variant-picker-liquid.md), [main-product-liquid.md](main-product-liquid.md), [variant-options-liquid.md](variant-options-liquid.md).
| Khóa | Giá trị en | Dùng ở (Grep 2026-12-14) |
|---|---|---|
| `products.product.option_name_label` | `{{ name }}:` | `snippets/variant-options.liquid`, nhánh `variant == 'pdp'`: phần tên trong `legend` ("Color:"); giá trị đã chọn nằm ở `<span class="variant-options__legend-value">` đứng sau |
| `products.product.unavailable` | `Unavailable` | (Grep 2026-12-26) `blocks/_product-price.liquid`: đoạn `<p class="b-product-price__unavailable body-2xl">`, chữ thay cho giá khi tổ hợp lựa chọn không có biến thể (trước PRD-30 nằm ở `_product-info`, đã xóa); `sections/cart-line-edit.liquid`: giá trị ban đầu của `save_label` |
| `products.product.variant_label` | `Variant` | `snippets/product-form.liquid`: `<label class="product-form__variant-label">` của `<select>` dự phòng (chuyển từ `_product-variant-picker` sang product-form ở PRD-17c) |
| `products.product.status_loading` | `Updating product…` | `sections/main-product.liquid`: `data-loading` (vùng báo trạng thái khi đổi biến thể) |
| `products.product.status_error` | `Couldn't update the product. Please try again.` | `sections/main-product.liquid`: `data-error` |
| `products.product.status_adding` | `Adding to cart…` | `sections/main-product.liquid`: `data-adding` |
| `products.product.status_failed` | `Could not add to cart. Please try again.` | `sections/main-product.liquid`: `data-failed` |

Số dòng không ghi (nhanh cũ); tìm theo tên khóa bằng Grep. `status_*` được truyền sang JS qua `data-*` trên section (mục 1p ghi cách quick view làm tương tự với `quick_view.loading/error`).

**Lưu ý (AC-D2).**
- **Filter `t` tự escape giá trị nội suy** (khóa không đuôi `_html`): viết `{{ 'products.product.option_name_label' | t: name: option.name }}`, KHÔNG thêm `| escape` sau `t` (escape kép `&amp;amp;`).
- **Nhánh quick view vẫn dùng `option_label`** (`{{ name }}: {{ value }}`) trong `legend`. Nhánh pdp tách thành `option_name_label` + `<span>` riêng để tô giá trị khác tên. Vì giá trị không đi qua `t` ở nhánh pdp, code gọi `option.selected_value | escape` thủ công; quên `escape` là lỗi XSS tiềm ẩn.
- **Bẫy:** hai nhánh phải giữ cùng nghĩa. Đổi dấu hai chấm ở `option_label` mà quên `option_name_label` (hoặc ngược lại) làm quick view và trang product lệch nhau, không báo lỗi. Tên truy cập của `legend` pdp là "Color: Red" nhờ khoảng trắng ghép giữa khóa và `span` trong markup.
- Chỉ có `en.default*.json` (Glob `locales/`): không có việc "cần dịch". Lý do chọn tách khóa thay vì dùng `option_label`: chưa xác minh trong tài liệu này, cần hỏi lead/`docs/plans` của PRD-17b.

## 1s. Khối `products.gift_card_recipient`: 6 khóa mới của PRD-17c (2026-12-14)
Nguồn: `git diff dev..HEAD -- locales/en.default.json` (chỉ thêm khối này, ngay sau `products.product`; không khóa cũ đổi). Khối ở cấp `products.gift_card_recipient` (3 cấp khóa; `docs/tasks/product-buy-buttons.md` ghi đã làm phẳng từ 4 xuống 3 cấp). Cả 6 khóa dùng ở `snippets/product-form.liquid`, trong khối form người nhận, chỉ in khi `product.gift_card?` và `show_gift_card_recipient` bật.
| Khóa | Giá trị en | Dùng ở (Grep 2026-12-14) |
|---|---|---|
| `products.gift_card_recipient.legend` | `Gift card recipient` | `<legend class="product-form__recipient-legend">` của fieldset |
| `products.gift_card_recipient.send_to_recipient` | `Send gift card to a recipient by email` | nhãn checkbox bật form (`product-form__recipient-toggle-label`) |
| `products.gift_card_recipient.email` | `Recipient email` | nhãn ô email (id kết thúc `-recipient-email`) |
| `products.gift_card_recipient.name` | `Recipient name` | nhãn ô tên (`-recipient-name`) |
| `products.gift_card_recipient.message` | `Message` | nhãn ô lời nhắn (`-recipient-message`) |
| `products.gift_card_recipient.send_on` | `Send on` | nhãn ô ngày gửi (`-recipient-send-on`) |

Chỉ có `en.default*.json`: không có việc "cần dịch". Tài liệu snippet: `docs/snippet-product-form.md` hoặc tên tương ứng (chưa xác minh có file).

## 1t. PRD-19c: `products.notify.*`, `products.share.*`, `products.pickup.*`
| Khóa | Dùng ở |
|---|---|
| `products.notify.toggle`, `intro`, `email_label`, `submit`, `success`, `error_email`, `error_generic`, `error_retry` | `snippets/notify-form.liquid` |
| `products.share.button`, `copied`, `failed` | `blocks/_product-share.liquid` |
| `products.pickup.available`, `available_more` (one/other), `unavailable`, `unavailable_count` (one/other) | `blocks/_product-pickup.liquid` |

Dùng lại `products.product.sold_out` cho `data-soldout` ở `sections/main-product.liquid`. **Bẫy:** `intro` nói đội ngũ sẽ liên hệ, không hứa báo tự động; đừng đổi thành lời hứa tự động. Chỉ có `en.default*`.

## 1u. PRD-19d: `scroll_row.*`, `products.sticky_bar.*`, `products.videos.*`, `products.style_with.*`
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `scroll_row.previous`, `scroll_row.next` | `Previous: {{ label }}`, `Next: {{ label }}` | `aria-label` hai mũi tên, `snippets/scroll-row.liquid` |
| `products.sticky_bar.label` | `Quick buy` | `snippets/sticky-buy.liquid` |
| `products.sticky_bar.change_options` | `Change options` | `snippets/sticky-buy.liquid` |
| `products.videos.title` | `Videos` | `blocks/_product-videos.liquid`: tên hàng khi tiêu đề để trống |
| `products.videos.dialog_title` | `Product videos` | tiêu đề (ẩn) của hộp thoại video |
| `products.videos.play`, `.position` | `Play video {{ index }} of {{ total }}`, `Video {{ index }} of {{ total }}` | `blocks/_product-videos.liquid` |
| `products.videos.previous`, `.next` | `Previous video`, `Next video` | nút trong hộp thoại |
| `products.style_with.title` | `Style it with` | `blocks/_product-style-with.liquid`: tên hàng khi tiêu đề để trống |

`label` là tên hàng nơi gọi truyền vào `scroll-row`, nên hai hàng trên cùng trang có tên mũi tên khác nhau. Chỉ có `en.default*`.

## 1v. PRD-20a: giỏ hàng (2026-12-23)
| Khóa | Giá trị | Nơi dùng |
|---|---|---|
| `cart_drawer.view_cart` | `View cart` | link trong ngăn giỏ |
| `cart_drawer.taxes_included_shipping` | `Taxes included. Shipping calculated at checkout` | `cart-summary`, khi `cart.taxes_included` |
| `cart.page.discounts` | `Discounts` | `aria-label` danh sách giảm giá (`cart-summary`, `cart-line-item`) |
| `cart.page.empty_collections` / `empty_products` | `Shop by collection` / `You may also like` | tiêu đề hàng gợi ý giỏ trống |
| `cart.free_shipping.remaining` / `reached` | `You are {{ amount }} away from free shipping` / `You have free shipping` | `cart-free-shipping` |
| `cart.line.each` | `{{ price }} each` | `cart-line-item` |

**Bẫy:** `amount` và `price` phải được `strip_html` trước khi truyền vào `t`.

## 1w. PRD-20b: khối `cart_discount` (đã gỡ 2026-12-24, PRD-20c)
Lịch sử: PRD-20b thêm 11 khóa `cart_discount.*`; cả nhóm đã gỡ cùng ô nhập mã (`ebef696`). Trong đợt PRD-20c khóa `cart_drawer.note_toggle` cũng bị bỏ.

| Khóa cũ | Thay bằng |
|---|---|
| `cart_drawer.note_toggle` | `cart_drawer.note_label` |
| `cart_discount.*` | không có |

**Bẫy:** code viết tay còn gọi khóa cũ sẽ hiện chữ báo thiếu bản dịch trên trang. Còn lại từ PRD-20b: `cart_drawer.live_added` được `sections/main-cart.liquid` in; `product_card.added` dùng ở `main-product` và `product-form`. Chỉ có `en.default*` (không có việc "cần dịch").

## 1x. PRD-21a: khối `custom_liquid` (1 khóa, 2026-12-23)
| Khóa | Giá trị | Nơi dùng |
|---|---|---|
| `custom_liquid.table_label` | `Table, scroll sideways to see more` | `aria-label` của khung khi mã có bảng: `sections/custom-liquid.liquid`, `blocks/custom-liquid.liquid` ([custom-liquid-liquid.md](custom-liquid-liquid.md)) |

Chỉ có `en.default*`.

## 1y. PRD-20d: khối `cart_line_edit` (13 khóa, 2026-12-25)
| Khóa | Giá trị | Nơi dùng |
|---|---|---|
| `cart_line_edit.title` | `Edit options` | tiêu đề hộp thoại (`cart-line-edit-dialog`) |
| `cart_line_edit.open` | `Edit options of {{ product }}` | `aria-label` của bút chì (`cart-line-item`) |
| `cart_line_edit.save` | `Save` | nút lưu (`sections/cart-line-edit.liquid`) |
| `cart_line_edit.loading` / `saving` | `Loading options…` / `Saving…` | vùng trạng thái |
| `cart_line_edit.saved` | `Options updated` | đọc ở vùng live của giỏ sau khi đóng |
| `cart_line_edit.saved_stale` | `Options updated, but the cart couldn't be refreshed. Reload the page.` | ghi ở dòng hàng khi đã lưu mà giỏ không vẽ lại được; thay cho `saved` (Task.07) |
| `cart_line_edit.error` | `Couldn't load the options. Please try again.` | không tải được tùy chọn |
| `cart_line_edit.failed` | `Couldn't save your change. Please try again.` | lưu lỗi, giỏ như trước |
| `cart_line_edit.both` | `The new option was added, but the old one couldn't be removed. Your cart has both.` | giỏ có cả hai món |
| `cart_line_edit.unknown` | `We couldn't confirm your change. Check your cart before trying again.` | không biết giỏ ra sao |
| `cart_line_edit.plan_note` | `This option has no subscription. It will be a one-time purchase.` | dòng status của hộp thoại (`cart-line-edit-dialog`, `data-text-plan-note`), khi lựa chọn mới không có gói của dòng |
| `cart_line_edit.plan_required` | `This option is only sold with a subscription.` | Save bị khóa vì thiếu gói |

Khi nào hiện câu nào: [cart-line-edit-js.md](cart-line-edit-js.md) mục 3.4. **Bẫy:** `failed`, `both`, `unknown` nói ba tình trạng giỏ khác nhau; đừng viết lại cho giống nhau. Chỉ có `en.default*`.

## 2. Tự kiểm tra
0o. (2026-12-26) `theme check --path .` không báo `TranslationKeyExists` cho `accessibility.back_to_top`, `search.suggestions_heading`, `product_card.badge_new`, `product_card.discount`; bật Back to top: link có tên "Back to top"; tìm `title:zzzzqx` khi `search_empty_collection` có sản phẩm: tiêu đề "You may also like".
0n. (PRD-19d) `theme check --path .` không báo `TranslationKeyExists` cho các khóa mục 1u; trang sản phẩm có video, tiêu đề mặc định: mũi tên đọc "Previous: See it in action @stylist", nút đầu tiên đọc "Play video 1 of <số video>".
0m. (PRD-08d) `theme check --path .` không báo `TranslationKeyExists` cho `product_card.swatch_more_view`; thẻ có "+N": tên truy cập bắt đầu bằng "+23" và có "more colors" (số nhiều) hoặc "more color" khi `count` = 1, đọc "view <tên>", không có "quick view" (FIX-34).
0l. (PRD-17c) `theme check --path .` không báo `TranslationKeyExists` cho 6 khóa mục 1s; Grep `gift_card_recipient\.` trong `snippets/product-form.liquid` = 6 khóa khác nhau; sản phẩm gift card với `show_gift_card_recipient` bật: legend đọc "Gift card recipient", 5 nhãn hiện đủ.
0k. (PRD-17b) `theme check --path .` không báo `TranslationKeyExists` cho 7 khóa mục 1r; trang product: legend đọc "Color: <giá trị>" (cùng nội dung với quick view); sản phẩm không bán được hiện "Unavailable"; bỏ JS/ép select dự phòng: label "Variant"; đổi biến thể lỗi mạng: vùng status đọc "Couldn't update the product. Please try again.".
0j. (PRD-17a) `theme check --path .` không báo `TranslationKeyExists` cho `product_media.*`; trang sản phẩm: nút zoom đọc "Zoom", dialog có tên "Product images, zoomed", carousel gallery có tên "Product images".
0i. (PRD-14, PRD-17r) `theme check --path .` không báo `TranslationKeyExists` cho `quick_view.*` và `products.product.*`; mở quick view: nút "Add to cart", "Buy it now" (khóa `products.product.*`), link "View details" (`quick_view.view_details`), legend dạng "Color: <giá trị>". Grep `quick_view\.(add_to_cart|buy_it_now|sold_out|sale_price|regular_price|option_label)` trong `sections/ snippets/ assets/ blocks/` = 0 kết quả.
0h. (PRD-16) `theme check --path .` không báo `TranslationKeyExists` cho `main_collection.*`, `facets.*`; `/collections/best-sellers` đọc "56 products" (store dev, báo cáo), nút "Filter & sort", nút trong ngăn kéo "Show results".
0g. (PRD-13) `theme check --path .` không báo `TranslationKeyExists` cho `pagination.*`, `list_collections.*`; `/collections` nhiều trang: nav đọc "Pagination", nút "Previous page"/"Next page".
0f. (PRD-10) `theme check --path .` không báo `TranslationKeyExists` cho `newsletter_popup.*`.
0e. (PRD-09) `theme check --path .` không báo `TranslationKeyExists` cho `search.*`, `search_drawer.*`, `predictive_search.*`, `main_search.*`; truy vấn "a" đọc "7 results" (dev store, T05); "zzzzqx" → `No results for “zzzzqx”`.
0c2. (FIX-19) Quick view → Add: `#CartDrawer-Live` nhận "Added to cart. Your cart has 1 item." (1 món) và "…2 items." (2 món); mở drawer từ header: không đọc.
0c. (PRD-07) `theme check --path .` không báo `TranslationKeyExists` cho `cart_drawer.*`, `cart.page.*`, `cart.line.*`; tiêu đề drawer giỏ 2 món "Cart (2)"; giỏ rỗng "Cart".
0. `theme check --path .` không báo `TranslationKeyExists` cho `countdown_timer.*`.
1. Nút đóng trong fixture có `aria-label="Close"`.
2. `theme check --path .` không báo `TranslationKeyExists` cho `accessibility.close` và 6 khóa `carousel.*`.
3. Carousel 3 slide: nút trước `aria-label="Previous slide"`, chấm 2 là "Go to slide 2 of 3", slide 2 là "2 of 3".
4b. Header (PRD-04): nút "Menu", link "Account"/"Search" có `aria-label`; giỏ 2 món đọc "Cart 2 items"; `theme check` không báo `TranslationKeyExists` cho `site_header.*` và `accessibility.skip_to_content`.
4. Thanh thông báo ≥ 2 thông báo: chevron có `aria-label="View all announcements"`; dialog có tên "Announcements"; link modal không nhãn hiện "Shop now".

5. (PRD-21a) Dán một bảng vào Custom Liquid: khung có `aria-label` "Table, scroll sideways to see more".
6. (PRD-20d) Bút chì có tên "Edit options of <tên sản phẩm>"; `theme check` không báo `TranslationKeyExists` cho `cart_line_edit.*`.

Cập nhật tài liệu này khi: thêm ngôn ngữ, đổi khóa `accessibility.close`, `accessibility.back_to_top`, `accessibility.skip_to_content`, `carousel.*`, `site_header.*`, `cart_drawer.*` hoặc `cart.*`, `search.*`, `search_drawer.*`, `predictive_search.*`, `main_search.*`, `scroll_row.*`, `products.sticky_bar.*`, `products.videos.*`, `products.style_with.*`.

(PRD-23, H1) Nhóm khóa mới: `faq`, `media_columns`, `image_with_text`, `media_caption`, `video` (chủ yếu là câu báo trong editor khi section trống; `video` còn có tên nút phát, dừng và câu "Loading video" cho trình đọc màn hình). Ý nghĩa từng khóa: tài liệu của section tương ứng.
