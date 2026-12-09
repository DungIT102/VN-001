# Bản đồ codebase theme
Commit khảo sát: 8d10ed3 · Ngày: 2026-12-09 · Chế độ: CẬP NHẬT (từ c070dae) · Người lập: codebase-mapper

Byte: `wc -c` trên bản làm việc. Lần này đo lại 8 file đổi từ c070dae (footer, newsletter, button, header-button); phần còn lại giữ số c070dae. Mục 12 mới: sẵn có cho trang collection.

## 0. Tóm tắt
- Có: skip link (`<nav aria-label>`); header group; `menu-drawer`; `localization-form`; `overlay-group` (cart, search, newsletter-popup); `main-cart`, `main-search` (có phân trang), `predictive-search`; slideshow; **footer đủ khung và CSS**: `site-footer` 16,119 B, `trust-icons`, `newsletter-form`, `social-icons`, `footer-accordion.js` (1,178 B).
- Đóng từ c070dae: N25 (JS accordion đã có), N26 (4 file footer đã có `{% stylesheet %}`), N27 (không trùng heading trong DOM).
- Thiếu cho collection: `templates/collection.json`, `templates/list-collections.json`, mọi section `main-collection*`; snippet product card; luồng `/cart/add` (không file nào gọi); 28/34 setting nhóm sản phẩm chưa nối (mục 12).
- Thiếu chung: `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; đo minify/gzip; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 10,707 B (overlay-dialog, cart-drawer, search-drawer), chưa minify; tổng JS 12 file 55,213 B; (2) `base.css` 20,998 B, vượt mềm 15 KB ~6,0 KB; (3) CSS search-drawer nạp mọi trang; (4) slideshow: `slide-video.js` một thẻ `<script>` mỗi slide video; (5) footer `header-button`, `footer` chưa đo CLS/a11y.

## 1. Cấu trúc thư mục (wc, tổng)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | `theme.liquid` (không đổi) |
| config/ | 2 | 76,611 | schema 50,800 · data 25,811 (không đổi) |
| sections/ | 21 | 119,628 | gồm 5 `qa-*` gitignored; `site-footer` 16,119 (đo lại), `trust-icons` 9,258, `newsletter-popup` 6,587 (đo lại), `footer-group.json` 1,354 |
| blocks/ | 7 | 34,017 | `header-button` 3,396 (đo lại); `_slide-image` 5,110; `_slide-video` 10,915 |
| snippets/ | 15 | 122,461 | `newsletter-form` 6,819 (đo lại), `social-icons` 1,837 (đo lại), `button` 7,182 (đo lại), `slide-frame` 12,108, `carousel` 11,744 |
| assets/ | 145 | 158,394 | 12 JS 55,213 (mục 7); `base.css` 20,998; 132 SVG (icon); `footer-accordion.js` 1,178 (mới trong bảng) |
| templates/ | 29 | 55,771 | 3 tracked (`index`, `cart`, `search`); 26 `index.qa-*` gitignored; KHÔNG có `collection.json` |
| locales/ | 2 | 34,901 | một ngôn ngữ `en` |
| docs/ | 54 | — | `git ls-files docs`: 97 file kể cả plans/specs/tasks |

## 2. layout/theme.liquid (1,100 B): thứ tự `<head>`, nạp CSS/JS
- `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport → `<title>` → `base.css` (`stylesheet_tag`, không preload) → `{% render 'css-variables' %}` → `{{ content_for_header }}`. Không font preload; không `text-style-presets`.
- `<body>`: `<nav aria-label>` bọc skip link → `{% sections 'header-group' %}` → `<main id="MainContent">` → `<footer>` bọc `{% sections 'footer-group' %}` → `{% sections 'overlay-group' %}` → script defer: `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component: `carousel-slider.js` (module, khi count > 1), `site-header.js` (khi sticky), `menu-drawer.js`, `countdown-timer.js`, `slide-video.js` (mỗi slide video), `newsletter-popup.js` (khi `popup_visible`), `footer-accordion.js` (defer, `sections/site-footer.liquid:163`). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO; không đổi)
- Mục tiêu mềm 15 KB: vượt ~6,0 KB (chủ dự án quyết).
- Mục lục (dòng): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip link 500 · Wrapper header 514 · Kiểu chữ 520 · Heading/body 532–737.
- Tiện ích/primitive: `.visually-hidden`, `.skip-link`(+`:focus-visible`), `.shopify-section:has(> site-header)`, class chữ `.heading-6xl…heading-base`, `.heading-lg/md/sm`, `.body-2xl…body-2xs`, `.display-8xl/7xl`.
- Biến đọc: `--stf-*` khai trong chính file (token); `--stf-scheme-*`, `--stf-input-*`, `--stf-ff-*`, `--stf-tt-*` từ `css-variables`.
- `@media`: 48em (768px) dòng 191; 75em (1200px) dòng 198; reduced-motion dòng 474. Không `@layer`, `:where`, `@container`. Z-index: header 100 · dropdown 200 · overlay 300 · skip 400 · raised 1.
- Vi phạm: `!important` 457, 476, 481–483; `outline-offset: 2px` 467; `:has()` 515; hex trong token.

**Reset có sẵn (selector → khai báo; base.css từ dòng 297):**
- `*, ::before, ::after` → box-sizing:border-box · `*` → margin:0
- `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg)
- `html` → text-size-adjust:100%; scrollbar-gutter:stable (318)
- `body` → min-height:100dvh
- `img, picture, video, canvas` → display:block; max-width:100% · `svg` → inline-block; vertical-align:middle; max-width:100%
- `img, video` → height:auto · `iframe` → max-width:100%
- `input, button, textarea, select` → font:inherit; color:inherit; letter-spacing:inherit
- `button` → cursor:pointer; background:none; border:0; padding:0 · `button:disabled` → cursor:not-allowed
- `textarea` → resize:vertical · `input, textarea, select` → color:var(--stf-input-text); background-color:var(--stf-input-bg)
- `::placeholder` → color:var(--stf-scheme-text-secondary); opacity:1
- `p, h1–h6` → overflow-wrap:break-word; text-wrap balance (h) / pretty (p)
- `ul[role=list], ol[role=list]` → list-style:none; padding:0
- `table` → border-collapse:collapse; border-spacing:0 · `fieldset` → border:0; padding:0; min-width:0
- `pre` → overflow-x:auto · `summary` → cursor:pointer · `sub, sup` → 75%, vertical-align
- `[hidden]:not([hidden='until-found'])` → display:none !important · `hr` → border:0; border-top:var(--stf-border-thin) solid var(--stf-scheme-border)
- `:focus-visible` → outline:var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset:2px
- `[tabindex='-1']…:focus` (trừ a, button, input…) → outline:none
- reduced-motion → scroll-behavior:auto !important; animation/transition 0.01ms !important (trừ data-motion='essential')
- `a` → color:var(--stf-scheme-accent)
- Kiểu chữ: `body` → ff-body, fw-regular, fs-base; `b, strong` → fw-bold; `code, kbd, samp, pre` → ff-code; `blockquote` → ff-quote.

## 4. Biến và preset chữ (không đổi)
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*`, `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme; đọc `settings.badge_*_bg/_text` (:287–296), `card_image_ratio` (:86), `card_swatch_*` (:106–135), `card_content_alignment` (:302), `listing_column_gap` (:142, :307).
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (tầng 5): `--stf-slideshow-background`, `--stf-slideshow-ratio`, `--stf-slide-*`, `--stf-carousel-height`.
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở.

## 5. config
- **settings_schema.json** (50,800 B; 17 nhóm; 26 `color_schemes`; 167 khóa `"id"` (grep, c070dae: 166)). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445), `announcement_color_scheme` (:451), `countdown_color_scheme` (:457), `slideshow_color_scheme` (:463), `footer_color_scheme` (scheme-2; đọc `site-footer.liquid:2`, `trust-icons.liquid:2`). Menu: `type_menu_font`, `type_menu_weight`, `type_menu_uppercase` (:1069), `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860), nhóm `names.social_media` (:1808).
- Nhóm sản phẩm (`t:names.product_badges` :1132, `product_cards` :1291, `product_listing` :1601): chi tiết mục 12.
- **Section-level**: `newsletter-popup` (`color_scheme`, `delay` 0–30, `home_only`, `hide_for_customers`, `show_once`, `image`, `heading`, `text`, `button_label`, `secondary_text`); `slideshow`; `site-header`; `site-footer`, `trust-icons` (mục 8).
- **settings_data.json** (25,811 B): `footer_color_scheme: "scheme-2"`; `type_menu_uppercase: true`; `slideshow_color_scheme: "scheme-2"`; radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2. Giá trị cho 34 id nhóm sản phẩm: CHƯA ĐỌC.

## 6. Snippets (15 file, đều tracked)
| Tên | Byte | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|---|
| button | 7,182 | tag, href, new_tab, type, disabled, label, style, icon, icon_position, name, value, form_id, accessible_label, attributes, class | Có :116–215 | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-form |
| icon | 1,213 | name (tên SVG trong assets, không đuôi), class | Có | button; site-header; menu-drawer; countdown-timer; localization-form; cart-line-item; quantity-input; carousel; announcement-bar; search-drawer; `_slide-video`; trust-icons:52; social-icons:25 |
| text-link | — | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | 16,759 | biến động, font-face | Không (`{% style %}`) | layout (head) |
| text-style-presets | 8,580 | 4 bộ fw/ls | Không | css-variables |
| carousel | 11,744 | id*, label*, slides*, count*, variant hero\|bar, controls_position end\|start\|bottom, autoplay, interval, show_dots, class | Có (JS module) | announcement-bar; slideshow:27; qa-carousel |
| slide-frame | 12,108 | block*, slide_index*, slide_count*, content*, image, mobile_image, decorative, priority, ratio, section_id, media, controls | Có + `{% style %}` | `_slide-image`:26; `_slide-video`:123 |
| overlay-dialog | 7,297 | id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme, class | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer; newsletter-popup:82 |
| menu-drawer | 20,813 | section_id, menu, secondary_menu, account_menu, show_arrow, drawer_style, logo, shop_name, show_country_* | Có | site-header:110 |
| localization-form | — | part*, section_id*, location header\|drawer\|footer, always_visible, show_* | Có | site-header:81, :127; menu-drawer:164; site-footer:108, :153 |
| cart-line-item | — | item*, index*, id_prefix, stepper | Có | cart-drawer:30; main-cart:24 |
| quantity-input | — | quantity*, product_title*, key*, id_prefix, stepper, min, max, error_id | Có | cart-line-item:50 |
| search-result-card | 1,314 | product*, loading lazy\|eager | KHÔNG (CSS ở nơi gọi, N11) | search-drawer:52; main-search:38; predictive-search:51 |
| newsletter-form | 6,819 | id_prefix*, variant popup\|inline, button_label*, class_prefix | Có :93–163 | newsletter-popup:29; site-footer:26 |
| social-icons | 1,837 | class | Có :38–52 | site-footer:121 |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}`. Mỗi file tối đa MỘT `{% stylesheet %}`.

## 7. Assets JS/CSS và ngân sách (wc, CHƯA MINIFY)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | không custom element; gắn theo `dialog[data-overlay-dialog]` (:6) |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer`; `import()` lười; mục 8 (sự kiện) |
| search-drawer.js | 2,245 | defer, layout (MỌI trang) | `search-drawer` (guard) |
| search-drawer-results.js | 5,020 | ES module, lazy | `attach(el, signal)` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `/cart/change.js`, `/cart/update.js` |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider`; tạm dừng khi off-viewport/tab ẩn/chọn trong editor (:48) |
| menu-drawer.js | 6,703 | defer, trong menu-drawer | `menu-drawer` |
| slide-video.js | 3,223 | defer, MỖI slide video một thẻ | `slide-video` (guard) |
| countdown-timer.js | 3,158 | defer | `countdown-timer` |
| site-header.js | 2,679 | defer, khi sticky | `site-header` |
| newsletter-popup.js | 2,245 | defer, khi `popup_visible` | custom element `newsletter-popup` (guard); localStorage `stf-newsletter-dismissed`, `stf-newsletter-subscribed`; không fetch |
| footer-accordion.js | 1,178 | defer, `site-footer.liquid:163` | custom element `footer-accordion` (guard, :42); trên desktop mở `<details>`, `summary` tabIndex -1 (:18) |

- JS tổng 12 file = **55,213 B** wc (c070dae: 11 file 53,917). Eager mọi trang: overlay-dialog + cart-drawer + search-drawer = **10,707 B** (ngân sách 16 KB min+nén: CHƯA ĐO).
- CSS: `base.css` 20,998 B. Bundle `{% stylesheet %}` của `search-drawer.liquid` nạp mọi trang qua overlay-group; chưa đo.

## 8. Sections, blocks, templates
- **site-footer.liquid** (16,119 B; đo lại; section, group `footer`): `max_blocks` 4. Block `newsletter` (render `newsletter-form` inline :26); `links` (:45–80: khi `collapse_on_mobile` + `show_menu_title` dùng `<footer-accordion>` :67–74 với `<details>`/`<summary>`, nhánh else :75–80 không accordion); `text`. Đáy: copyright, payment, `localization-form` (:108, :153), `social-icons` (:121), `<script footer-accordion.js defer>` (:163). Scheme `footer_color_scheme` (:2). `{%- stylesheet -%}` :166–328 (có comment :276: link luôn mở từ 48em). Preset có.
- **trust-icons.liquid** (9,258 B; không đổi): block `item` (icon select, custom_icon, icon_width/_mobile range 12–64 step 2, heading, content); `render 'icon'` :52; `{%- stylesheet -%}` :66–147.
- **footer-group.json** (1,354 B): thứ tự `trust-icons` (4 item) rồi `site-footer` (3 block).
- **newsletter-popup.liquid** (6,587 B; đo lại; `custom.overlay`): `popup_visible`; `render 'newsletter-form'` :29 (variant popup); `render 'overlay-dialog'` :82; `<script newsletter-popup.js defer>` :98; `{% stylesheet %}` :101–136.
- **header-button.liquid** (3,396 B; đo lại; block, `blocks/`): `"blocks": [{type: button}]` (:87), presets; giới hạn số nút bằng CSS `.header-buttons > a:nth-of-type(n + 6)` (:37); `{%- stylesheet -%}` :26–81.
- **slideshow.liquid** (5,861 B): `slide_count` at_most 5; `render 'carousel'` hero; `content_for 'blocks'` (`_slide-image`, `_slide-video`). `{%- style -%}` và `{%- stylesheet -%}`. Preset 1. Không `section.index`.
- **_slide-image.liquid** (5,110 B): `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting.
- **_slide-video.liquid** (10,915 B): `<video preload="none">`; `<source media="(max-width: 47.99em)">` (:101, N21); `<script slide-video.js defer>` (:106, N20); `{% stylesheet %}` :139–202.
- **slide-frame.liquid** (12,108 B; snippet): `{%- style -%}` :85–101; `{%- stylesheet -%}` :184–342.
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`<a data-cart-drawer-trigger>`, `[data-cart-count]`); nút search :94–96; `{% stylesheet %}` :140; `{%- style -%}` :337.
- **cart-drawer.liquid** (7,066 B; `custom.overlay`): `<cart-drawer id="CartDrawer">`; dialog `CartDrawer-Dialog`; form `CartDrawer-Form`; `#CartDrawer-Live`; `#CartDrawer-Footer`.
- **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>`, `SearchDrawer-Results`; featured limit 4.
- **predictive-search.liquid** (5,057 B): fragment `/search/suggest`; không `{% stylesheet %}`.
- **main-search.liquid** (4,455 B): `paginate search.results by 12` :25; phân trang :45–57 (xem mục 12); template `search.json`.
- **main-cart.liquid** (3,649 B): template `cart.json`.
- **countdown-timer.liquid** (14,438 B), **announcement-bar.liquid** (11,017 B, `max_blocks` 5, carousel `bar`).
- **header-group.json** (countdown TẮT, announcement-bar, site-header); **overlay-group.json** (417 B): cart-drawer, search-drawer, newsletter-popup.
- **home.liquid** (436 B); **templates/index.json** (6,046 B): slideshow + main (home). Footer không nằm trong template mà trong group.

## 9. Locales (một ngôn ngữ `en`; không đổi từ c070dae)
- **en.default.json** (5,097 B; 170 dòng): `accessibility.skip_links_label`; `site_footer` {copyright, payment_methods}; `social_icons` {facebook…vimeo}; `carousel`, `cart_drawer`, `search`, `main_search` (có `pagination_label`, `previous`, `next`, `page_status`), `newsletter_popup`.
- **en.default.schema.json** (29,804 B; 762 dòng): `footer_group`, `site_footer`, `trust_icons`, `settings.footer_color_scheme`; `newsletter_popup.settings.image.info` "1000 x 1000px" (N16).
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ). Chưa đối chiếu từng khóa `t:` trong schema với locale.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Footer (cập nhật 8d10ed3, 2026-12-09):**
- N25. **ĐÓNG**: `assets/footer-accordion.js` (1,178 B) đã có, định nghĩa `footer-accordion` (:42, guard). Nạp `sections/site-footer.liquid:163`.
- N26. **ĐÓNG**: có `{% stylesheet %}` ở `site-footer.liquid:166–328`, `trust-icons.liquid:66–147`, `social-icons.liquid:38–52`, `newsletter-form.liquid:93–163`. Còn: chưa đo bundle/CLS/contrast footer.
- N27. **ĐÓNG**: `sf_title` ở :70 (trong `<summary>`) và :77 là hai nhánh if/else (:67 và :75), không cùng render.
- N28. **P2 (mở)** `layout/theme.liquid`: landmark `<nav>` skip link và `<footer>`; kiểm thứ tự landmark khi đo a11y.
- N29. **P2** `assets/footer-accordion.js:18`: trên desktop đặt `summary.tabIndex = -1` và chặn click; trên desktop summary không vào được bằng Tab (CLAUDE §8: thao tác 100% bàn phím). Kiểm khi đo a11y footer.
- N30. **P2** `assets/cart-drawer.js:33`: listener `cart:refresh` nhưng không file theme nào phát sự kiện này (grep assets/sections/snippets/blocks/layout). Nhánh chết cho tới khi có nơi phát.
- N31. **P2** (thiếu, không phải lỗi): không có `/cart/add` ở đâu trong theme (grep: 0). Chưa có luồng thêm giỏ từ product card/quick view; cần khi làm collection.

**Còn mở từ trước (không kiểm lại ở lượt này):**
- N20. **P2** `blocks/_slide-video.liquid:106`: `<script>` trong mỗi slide video. N21. **P2** `_slide-video.liquid:101` `max-width 47.99em` lệch 48em. N22. **P2** `slide-frame.liquid:85–101` `{% style %}` mỗi slide. N23. **P2** `slideshow.liquid` `image_size: adapt`, `image_priority` chưa đo LCP. N24. **P2** `slideshow_color_scheme`, `type_menu_uppercase` theo dõi.
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSS `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- N8, N13 (JS eager 10,707 B chưa minify), N14 (CSS search-drawer nạp mọi trang), N9 (hai `[data-cart-count]`), N10 (`cart-drawer-update.js` phụ thuộc id `CartDrawer-*`), N11 (`search-result-card` không CSS), N12 (CSS predictive ở search-drawer), N16 (`image.info` 1000x1000 lệch), N17 (`newsletter-popup.liquid` đặt lại `--stf-tt-*`), N18 (FR-OD-3 lệch), N19 (`base.css:318` scrollbar-gutter), N2, N3, N5, N7.
- P2 `base.css`: `!important` 457, 476, 481–483; `outline-offset` 467; `:has()` 515. `button.liquid` giá trị thô (:186, :204) — chưa xác nhận sau c070dae. `--stf-breakpoint-*` không khai; `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head. `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.

**Mới ở 8d10ed3 (collection, mục 12):**
- N32. **P2** `config/settings_schema.json` nhóm `product_badges`, `product_cards`: 28/34 id không có nơi đọc (mục 12a). Quyết: nối khi làm card, hoặc bỏ setting (chủ dự án).
- N33. **P2** `templates/`: không có `collection.json`, `list-collections.json`, không có section `main-collection*`. Dự án cần tạo khi làm trang collection.

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render, chưa minify/gzip, chưa đo CLS/LCP/a11y footer.
- 8 file đổi: đã đo byte (`wc -c`) và đọc cấu trúc (Grep, đoạn đầu); CHƯA đọc trọn `site-footer.liquid` (16 KB), `newsletter-form.liquid`, `button.liquid`, `header-button.liquid`. Khóa `t:` footer chưa đối chiếu locale. N16, N17 chưa kiểm lại.
- `carousel-slider.js` đọc đến :48; `cart-drawer.js` đọc các điểm listener (:18–46), chưa đọc hết; `overlay-dialog.js` chỉ đọc selector (:6).
- Setting nhóm sản phẩm: `t:names.*` và `t:settings.*` chưa đối chiếu locale; giá trị mặc định và `settings_data.json` cho 34 id chưa đọc. Badge màu (`badge_*_bg/_text`, :479–503) nằm ngoài 3 nhóm.
- Chưa đo bundle CSS theo trang; chưa đo minify/gzip; chưa kiểm trình duyệt.

## 12. Sẵn có cho trang collection (đo 8d10ed3)
**(a) Setting nhóm sản phẩm** (`config/settings_schema.json`; nhóm :1132, :1291, :1601; 34 id). "Đã dùng" = có `settings.<id>` hoặc `block.settings.<id>` trong snippets/sections/blocks; "chưa nối" = không nơi nào đọc.
| Nhóm | Id (dòng schema) | Đã dùng ở đâu |
|---|---|---|
| badge (13) | badge_sale_show :1136, badge_sale_type :1142, badge_sale_in_price :1162, badge_new_show :1182, badge_new_period :1188, badge_soldout_show :1197, badge_preorder_show :1203, badge_custom_show :1209, badge_custom_source :1215, badge_custom_tag_prefix :1231, badge_card_direction :1242, badge_card_position :1258, badge_card_size :1274 | chưa nối (13) |
| card (20) | card_color_scheme :1295, card_image_ratio :1305, card_image_hover_zones :1345, card_content_alignment :1355, card_swatches_show :1375, card_swatches_max :1381, card_swatch_width :1390, card_swatch_position :1418, card_swatch_shape :1434, card_swatch_rounded :1458, card_show_price :1469, card_show_compare_price :1475, card_show_price_range :1481, card_quick_add_show :1492, card_quick_add_color_scheme :1498, card_quick_add_icon :1504, card_quick_view_show :1552, card_quick_view_color_scheme :1558, card_quick_view_action :1564, card_quick_view_icon :1580 | 6 đọc ở `snippets/css-variables.liquid`: card_image_ratio :86, card_content_alignment :302, card_swatch_width :106, card_swatch_shape :121/:133, card_swatch_rounded :135; 14 chưa nối |
| listing (1) | listing_column_gap :1609 | css-variables.liquid:142, :307 |

Kết luận: 6/34 đã có đường đọc (toàn cục trong `:root`, tầng 2a). Không có snippet product card, nên 28 còn lại không có chỗ nào tiêu thụ.

**(b) Snippet/asset tái dùng:**
- `snippets/carousel.liquid` (11,744 B; có `{% stylesheet %}`; JS `assets/carousel-slider.js` module): variant hero\|bar; `controls_position` end\|start (hero: điều khiển dọc, cần `--stf-carousel-height` :7) \| bottom; `autoplay` mặc định true, chỉ khi có controls (:46); nút pause `.carousel__pause` :98 dùng icon `pause`; `role=status` :8. Dừng khi off-viewport, tab ẩn, chọn trong editor (`carousel-slider.js:48`).
- `snippets/overlay-dialog.liquid` (7,297 B; không Liquid trong stylesheet) + `assets/overlay-dialog.js` (4,317 B, eager): tham số id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme, class (:6–14). JS gắn `dialog[data-overlay-dialog]` (`overlay-dialog.js:6`); không custom element.
- `snippets/button.liquid` (7,182 B; stylesheet :116–215): style solid\|outline\|soft (:8); icon_position none\|left\|right\|only (:10); icon là tên SVG (:9); tag a\|button; accessible_label (:14) cho nút chỉ icon.
- `snippets/icon.liquid` (1,213 B): `name` = tên file `assets/<name>.svg` (132 file). Nhóm tên có sẵn: mũi tên/chevron (`arrow-left`, `arrow-right`, `chevron-down`, `chevron-left`, `chevron-up`, `*-small`); thao tác (`cart`, `bag`, `basket`, `search`, `filter`, `sort`, `close`, `plus`, `minus`, `edit`, `delete`, `copy`, `share`, `wishlist`, `wishlist-filled`, `zoom-in`, `zoom-out`); bố cục (`grid-2`, `grid-3`, `grid-4`, `list`, `categories`, `hamberger`); trạng thái (`star`, `star-filled`, `star-half-filled`, `alert`, `info`, `warning`, `check-tick-or-done`, `notifications`); media (`play`, `pause`); mạng xã hội (`facebook`, `instagram`, `youtube`, `tiktok`, `twitter`, `pinterest`, `linkedin`, `telegram`, `whatsapp`, `tumblr`, `vimeo`, `Snap-chat`); giao hàng (`delivery`, `shipping`, `returns`, `payment`, `warranty`, `gift-box`, `pickup-available`).
- `snippets/search-result-card.liquid` (1,314 B; không stylesheet, CSS ở nơi gọi N11): `product*`, `loading` lazy\|eager; root `<li class="search-result-card">` :18, link :19. Nơi gọi: search-drawer:52, main-search:38, predictive-search:51.
- Phân trang: `sections/main-search.liquid` :25 `paginate search.results by 12`; nav `main-search__pagination` :46; prev/next :47–52; trạng thái `main_search.page_status` :50. Chỉ cho tìm kiếm; KHÔNG có phân trang collection.
- `assets/cart-drawer.js` (eager): KHÔNG có `/cart/add` ở toàn theme (grep: 0). Sự kiện lắng nghe: click trên document :18; keydown :25; `shopify:section:load` :32; `cart:refresh` :33 (không ai phát, N30); `dialog` close :34; submit trong `<cart-drawer>` :46–49 (chặn trừ nút `checkout`). Cập nhật giỏ ở `cart-drawer-update.js` (lazy; `/cart/change.js`, `/cart/update.js`; listener click/keydown/change :231–257).

**(c) Template và section collection:**
- `templates/collection.json`: KHÔNG có. `templates/list-collections.json`: KHÔNG có.
- Section `main-collection*`: KHÔNG có (sections/ 21 file, không có tên này).
- Có: `templates/index.json`, `cart.json`, `search.json`; section `main-search.liquid`, `main-cart.liquid`, `home.liquid`.
- Không có snippet product card; không có `templates/product.json`.

## 13. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo, nên không xác định được có cần xuất lại):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu (933 dòng wc) · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu (163 dòng wc) · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`, `footer_color_scheme`).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)** liên quan: footer: `site-footer-liquid.md`, `footer-group-json.md`, `footer-accordion-js.md`, `newsletter-form-liquid.md`, `social-icons-liquid.md`, `newsletter-popup-liquid.md`, `newsletter-popup-js.md`, `localization-form-liquid.md`; slideshow: `slideshow-liquid.md`, `_slide-image-liquid.md`, `_slide-video-liquid.md`, `slide-frame-liquid.md`, `slide-video-js.md`; khác: `settings-data-json.md`, `settings-schema-json.md`, `en-default-json.md`, `en-default-schema-json.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`, `carousel-liquid.md`. Chưa có tài liệu cho `header-button`, `button`, `main-search`, `cart-drawer`, `search-drawer` trong danh sách này (chưa kiểm từng file).
- **Kế hoạch**: `docs/specs/slideshow.md`, `docs/plans/slideshow.md`, `docs/tasks/slideshow.md`; `docs/plans/fix-drawer-below.md`, `docs/tasks/fix-drawer-below.md`; footer: `docs/plans/site-footer.md`, `docs/tasks/site-footer.md`; `docs/plans/fix-button-attrs.md`, `docs/tasks/fix-button-attrs.md`. Chưa kiểm `docs/specs/site-footer.md`.
- **Sổ**: `docs/progress.md`, `docs/handoff.md`.

## 14. Footer group (khung và CSS đã có)
- **Render**: `layout/theme.liquid` bọc `{% sections 'footer-group' %}` trong `<footer>`, sau `<main>` và trước `overlay-group`.
- **File**: `sections/footer-group.json` (order: `trust-icons`, `site-footer`); `sections/site-footer.liquid`, `sections/trust-icons.liquid`; snippet `newsletter-form`, `social-icons`; JS `assets/footer-accordion.js`; dùng lại `icon`, `button`, `text-link`, `localization-form`, `overlay-dialog`.
- **Setting**: `footer_color_scheme` (global); social dùng `social_*_link` có sẵn; link list `menu` (default `footer`) là setting của block `links`.
- **Chưa có**: đo CLS/LCP/a11y footer; bàn phím footer (N29); đo bundle CSS footer.
