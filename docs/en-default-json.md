# en.default.json — lý do, giải pháp, ưu nhược điểm

File: `locales/en.default.json`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [announcement-bar-liquid.md](announcement-bar-liquid.md) · [en-default-schema-json.md](en-default-schema-json.md) · [impact-map.md](impact-map.md)

Chuỗi giao diện khách, ngôn ngữ mặc định. Viết tay. Tài liệu này mới ghi phần PRD-01, PRD-02, PRD-03 và PRD-04 thêm; các khóa khác chưa được tài liệu hóa.

## 0. Trước khi sửa tay
Nguồn sự thật: file. Các locale ngôn ngữ khác (nếu có) cần khóa cùng cấu trúc: chưa xác minh có file nào; Grep `locales/` trước khi kết luận.

## 1. Khóa PRD-01 thêm
| Khóa | Giá trị | Dùng ở |
|---|---|---|
| `accessibility.close` | `Close` | `aria-label` nút đóng trong `snippets/overlay-dialog.liquid` |
Nằm cạnh `accessibility.opens_new_window` và `accessibility.label_opens_new_window`.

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
| `localization_form.toggle_label` | `Country/region and currency: {{ country }}, {{ code }} {{ symbol }}` | `country`, `code`, `symbol`: tên truy cập nút mở |
| `localization_form.currency` | `{{ code }} {{ symbol }}` | `code`, `symbol`: chữ tiền tệ trong nút và mỗi dòng danh sách |
| `localization_form.toggle_label_language` | `Language: {{ language }}` | `language`: nút khi chỉ có ngôn ngữ |
| `localization_form.title_both` / `title_country` / `title_language` | `Country/region and language` / `Country/region` / `Language` | Tiêu đề dialog |
| `localization_form.country_heading` / `language_heading` | `Country/region` / `Language` | `h3` trong dialog |
**Bẫy.** Giá trị nội suy đã được `t` escape: không thêm `| escape` sau (escape kép). `code`/`symbol` là mã (VND) và ký hiệu (₫) của market hiện tại. Locale ngôn ngữ khác: chỉ có `en.default*`, chưa có việc "cần dịch".

## 2. Tự kiểm tra
0. `theme check --path .` không báo `TranslationKeyExists` cho `countdown_timer.*`.
1. Nút đóng trong fixture có `aria-label="Close"`.
2. `theme check --path .` không báo `TranslationKeyExists` cho `accessibility.close` và 6 khóa `carousel.*`.
3. Carousel 3 slide: nút trước `aria-label="Previous slide"`, chấm 2 là "Go to slide 2 of 3", slide 2 là "2 of 3".
4b. Header (PRD-04): nút "Menu", link "Account"/"Search" có `aria-label`; giỏ 2 món đọc "Cart 2 items"; `theme check` không báo `TranslationKeyExists` cho `site_header.*` và `accessibility.skip_to_content`.
4. Thanh thông báo ≥ 2 thông báo: chevron có `aria-label="View all announcements"`; dialog có tên "Announcements"; link modal không nhãn hiện "Shop now".

Cập nhật tài liệu này khi: thêm ngôn ngữ, đổi khóa `accessibility.close`, `accessibility.skip_to_content`, `carousel.*` hoặc `site_header.*`.
