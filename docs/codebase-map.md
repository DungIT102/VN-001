# Bản đồ codebase theme
Commit khảo sát: b3871d1 · Ngày: 2026-12-09 · Chế độ: CẬP NHẬT (từ 8d10ed3) · Người lập: codebase-mapper

Byte: `wc -c`. Lượt này đọc 6 file PRD-13 (block, section, snippet, template, 2 locale) và đo lại thư mục đổi; `config/`, `assets/`, `layout/` không đổi byte nên giữ số cũ. Mục 12 thêm "Nền cho product card".

## 0. Tóm tắt
- Có: skip link; header group; `menu-drawer`; `localization-form`; `overlay-group` (cart, search, newsletter-popup); `main-cart`, `main-search` (phân trang riêng), `predictive-search`; slideshow; footer đủ khung và CSS.
- **Mới (PRD-13) trang danh sách collection:** `templates/list-collections.json` → section `main-list-collections` (lưới 2–5 cột, phân trang) → block `_collection-card` (ảnh + tên, 2 vị trí tên); snippet `pagination` (CSS trong file). Khóa locale đủ (kiểm 33 khóa, 0 thiếu).
- Thiếu cho collection sản phẩm: `templates/collection.json`, mọi section `main-collection*`; snippet product card; luồng `/cart/add` (0 chỗ trong theme).
- Thiếu chung: `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; đo minify/gzip; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 10,707 B (overlay-dialog, cart-drawer, search-drawer), chưa minify; tổng JS 12 file 55,213 B; (2) `base.css` 20,998 B, vượt mềm 15 KB ~6,0 KB; (3) CSS search-drawer nạp mọi trang; (4) `_collection-card` chọn ảnh ưu tiên theo vòng lặp (N34); (5) footer và list collection chưa đo CLS/LCP/a11y.

## 1. Cấu trúc thư mục (wc, tổng)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | `theme.liquid` (không đổi) |
| config/ | 2 | 76,611 | schema 50,800 · data 25,811 (không đổi) |
| sections/ | 22 | 124,835 | +`main-list-collections` 5,207; gồm 5 `qa-*` gitignored; `site-footer` 16,119; `trust-icons` 9,258; `footer-group.json` 1,354 |
| blocks/ | 8 | 41,030 | +`_collection-card` 7,013; `header-button` 3,396; `_slide-image` 5,110; `_slide-video` 10,915 |
| snippets/ | 16 | 126,377 | +`pagination` 3,916; `slide-frame` 12,108; `carousel` 11,744; `button` 7,182 |
| assets/ | 145 | 158,394 | 12 JS 55,213 (mục 7); `base.css` 20,998; 132 SVG (icon); không đổi |
| templates/ | 32 | 56,749 | 4 tracked (`index`, `cart`, `search`, `list-collections`); 26 `index.qa-*` và 2 `list-collections.qa*.json` gitignored; KHÔNG có `collection.json` |
| locales/ | 2 | 36,682 | một ngôn ngữ `en`: default 5,335 (180 dòng); schema 31,347 (806 dòng) |
| docs/ | — | — | không đo lại lượt này |

## 2. layout/theme.liquid (1,100 B): thứ tự `<head>`, nạp CSS/JS (không đổi)
- `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport → `<title>` → `base.css` (`stylesheet_tag`, không preload) → `{% render 'css-variables' %}` → `{{ content_for_header }}`. Không font preload; không `text-style-presets`.
- `<body>`: `<nav aria-label>` bọc skip link → `{% sections 'header-group' %}` → `<main id="MainContent">` → `<footer>` bọc `{% sections 'footer-group' %}` → `{% sections 'overlay-group' %}` → script defer: `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component: `carousel-slider.js` (module, khi count > 1), `site-header.js` (khi sticky), `menu-drawer.js`, `countdown-timer.js`, `slide-video.js` (mỗi slide video), `newsletter-popup.js` (khi `popup_visible`), `footer-accordion.js` (defer, `sections/site-footer.liquid:163`). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`. Trang list collection không có JS riêng.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO; không đổi)
- Mục tiêu mềm 15 KB: vượt ~6,0 KB (chủ dự án quyết).
- Mục lục (dòng): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip link 500 · Wrapper header 514 · Kiểu chữ 520 · Heading/body 532–737 (`.heading-5xl` 541, `.heading-4xl` 550).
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
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*`, `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme; đọc `settings.badge_*_bg/_text` (:287–296), `card_image_ratio` (:86), `card_swatch_*` (:106–135), `card_content_alignment` (:302), `listing_column_gap` (:142, :307), `type_card_title_font` / `type_card_price_font` (:205–206).
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (tầng 5): `--stf-slideshow-background`, `--stf-slideshow-ratio`, `--stf-slide-*`, `--stf-carousel-height`.
- Biến collection (cục bộ trong block): `--stf-lc-overlay` (`_collection-card` :78, khi index 1 và `inside`), `--stf-lc-zoom`, `--stf-lc-line` (hover/focus), `--stf-lc-cols-d/-m` (section :43–44, khi khác mặc định).
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở.

## 5. config
- **settings_schema.json** (50,800 B; 17 nhóm; 26 `color_schemes`; 167 khóa `"id"` (grep, 8d10ed3)). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445), `announcement_color_scheme` (:451), `countdown_color_scheme` (:457), `slideshow_color_scheme` (:463), `footer_color_scheme` (scheme-2; đọc `site-footer.liquid:2`, `trust-icons.liquid:2`). Menu: `type_menu_font`, `type_menu_weight`, `type_menu_uppercase` (:1069), `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860), nhóm `names.social_media` (:1808).
- Nhóm chữ sản phẩm `names.typography` (:556) có 7 `type_card_*` (title_font :829, title_weight :845, title_uppercase :877, title_letter_spacing :883, price_font :897, price_weight :913, price_letter_spacing :945). Nhóm sản phẩm: `product_badges` :1132, `product_cards` :1291, `product_listing` :1601: chi tiết mục 12.
- **Section-level**: `newsletter-popup` (`color_scheme`, `delay` 0–30, `home_only`, `hide_for_customers`, `show_once`, `image`, `heading`, `text`, `button_label`, `secondary_text`); `slideshow`; `site-header`; `site-footer`, `trust-icons` (mục 8). Section `main-list-collections` và block `_collection-card` khai setting trong file (mục 8).
- **settings_data.json** (25,811 B): `footer_color_scheme: "scheme-2"`; `type_menu_uppercase: true`; `slideshow_color_scheme: "scheme-2"`; radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2. Giá trị cho 34 id nhóm sản phẩm: CHƯA ĐỌC.

## 6. Snippets (16 file, đều tracked)
| Tên | Byte | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|---|
| button | 7,182 | tag, href, new_tab, type, disabled, label, style, icon, icon_position, name, value, form_id, accessible_label, attributes, class | Có :116–215 | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-form |
| icon | 1,213 | name (tên SVG trong assets, không đuôi), class | Có | button; site-header; menu-drawer; countdown-timer; localization-form; cart-line-item; quantity-input; carousel; announcement-bar; search-drawer; `_slide-video`; trust-icons:52; social-icons:25; pagination:24, :42 |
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
| pagination | 3,916 | paginate* (object từ `{% paginate %}`) | Có :50–107 (`pagination__icon--next` lật chevron-left) | main-list-collections:33 (duy nhất; main-search có phân trang riêng, N35) |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}`. Mỗi file tối đa MỘT `{% stylesheet %}`.

## 7. Assets JS/CSS và ngân sách (wc, CHƯA MINIFY; không đổi từ 8d10ed3)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | không custom element; gắn theo `dialog[data-overlay-dialog]` (:6) |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer`; `import()` lười; sự kiện mục 12c |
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

- JS tổng 12 file = **55,213 B** wc. Eager mọi trang: overlay-dialog + cart-drawer + search-drawer = **10,707 B** (ngân sách 16 KB min+nén: CHƯA ĐO). Trang list collection không thêm JS.
- CSS: `base.css` 20,998 B. Bundle `{% stylesheet %}` của `search-drawer.liquid` nạp mọi trang qua overlay-group; chưa đo.

## 8. Sections, blocks, templates
- **main-list-collections.liquid** (5,207 B; PRD-13; section; `enabled_on.templates: ["list-collections"]`): `paginate collections by (rows_per_page × columns_desktop)` :14; lưới `ul.list-collections__grid` :16; `content_for 'block'` `_collection-card` :19–29 (`closest.collection`, `index: forloop.index`, `eager_count: columns_desktop`, `position`, `ratio`, cột); `render 'pagination'` :33; empty `list_collections.empty` :35; `{% style %}` :41–47 (khi cột ≠ 3 hoặc mobile 2: `--stf-lc-cols-d`, `--stf-lc-cols-m`); `{%- stylesheet -%}` :49–77 (breakpoint 48em :72). Settings: `heading` (text), `columns_desktop` range 2–5 (mặc định 3), `columns_mobile` select 1\|2, `rows_per_page` range 1–10 (mặc định 4), `content_position` outside\|inside, `image_ratio` square\|portrait_3_4 (mặc định)\|portrait_2_3\|landscape_4_3. Preset có, khai sẵn block `collection-card`.
- **_collection-card.liquid** (7,013 B; PRIVATE `_`, chỉ `main-list-collections` khai đích danh; không JS): `{%- doc -%}` :1–15; ảnh `image_tag` :41–66 (`widths` 240–1440, `sizes` theo cột; `fetchpriority: 'high'` khi `index == 1` :31, :53); `loading` lazy trừ khi `index <= eager_count` :28; tên `heading-{heading_size}` (inside) hoặc `body-lg` (outside) :35–38; `{% style %}` :76–80 (chỉ index 1 + inside); `{%- stylesheet -%}` :83–186 (hover `@media (hover: hover)` :176; `:dir(rtl)` :183). Settings: `heading_size` select 3xl\|4xl\|5xl (mặc định 5xl); `overlay_opacity` range 45–80 step 5 (mặc định 45, `visible_if` :214 đọc `section.settings.content_position`, xem N36). Preset có.
- **templates/list-collections.json** (269 B; tracked): section `main` (type `main-list-collections`, block `collection-card` static); `order: ["main"]`. Gitignored: `list-collections.qa.json`, `list-collections.qa-dense.json`.
- **site-footer.liquid** (16,119 B; section, group `footer`): `max_blocks` 4. Block `newsletter` (render `newsletter-form` inline :26); `links` (:45–80: khi `collapse_on_mobile` + `show_menu_title` dùng `<footer-accordion>` :67–74 với `<details>`/`<summary>`, nhánh else :75–80 không accordion); `text`. Đáy: copyright, payment, `localization-form` (:108, :153), `social-icons` (:121), `<script footer-accordion.js defer>` (:163). Scheme `footer_color_scheme` (:2). `{%- stylesheet -%}` :166–328 (có comment :276: link luôn mở từ 48em). Preset có.
- **trust-icons.liquid** (9,258 B): block `item` (icon select, custom_icon, icon_width/_mobile range 12–64 step 2, heading, content); `render 'icon'` :52; `{%- stylesheet -%}` :66–147.
- **footer-group.json** (1,354 B): thứ tự `trust-icons` (4 item) rồi `site-footer` (3 block).
- **newsletter-popup.liquid** (6,587 B; `custom.overlay`): `popup_visible`; `render 'newsletter-form'` :29 (variant popup); `render 'overlay-dialog'` :82; `<script newsletter-popup.js defer>` :98; `{% stylesheet %}` :101–136.
- **header-button.liquid** (3,396 B; block): `"blocks": [{type: button}]` (:87), presets; giới hạn số nút bằng CSS `.header-buttons > a:nth-of-type(n + 6)` (:37); `{%- stylesheet -%}` :26–81.
- **slideshow.liquid** (5,861 B): `slide_count` at_most 5; `render 'carousel'` hero; `content_for 'blocks'` (`_slide-image`, `_slide-video`). `{%- style -%}` và `{%- stylesheet -%}`. Preset 1. Không `section.index`.
- **_slide-image.liquid** (5,110 B): `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting.
- **_slide-video.liquid** (10,915 B): `<video preload="none">`; `<source media="(max-width: 47.99em)">` (:101, N21); `<script slide-video.js defer>` (:106, N20); `{% stylesheet %}` :139–202.
- **slide-frame.liquid** (12,108 B; snippet): `{%- style -%}` :85–101; `{%- stylesheet -%}` :184–342.
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`<a data-cart-drawer-trigger>`, `[data-cart-count]`); nút search :94–96; `{% stylesheet %}` :140; `{%- style -%}` :337.
- **cart-drawer.liquid** (7,066 B; `custom.overlay`): `<cart-drawer id="CartDrawer">`; dialog `CartDrawer-Dialog`; form `CartDrawer-Form`; `#CartDrawer-Live`; `#CartDrawer-Footer`.
- **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>`, `SearchDrawer-Results`; featured limit 4.
- **predictive-search.liquid** (5,057 B): fragment `/search/suggest`; không `{% stylesheet %}`.
- **main-search.liquid** (4,455 B): `paginate search.results by 12` :25; phân trang riêng :45–57; template `search.json`.
- **main-cart.liquid** (3,649 B): template `cart.json`.
- **countdown-timer.liquid** (14,438 B), **announcement-bar.liquid** (11,017 B, `max_blocks` 5, carousel `bar`).
- **header-group.json** (countdown TẮT, announcement-bar, site-header); **overlay-group.json** (417 B): cart-drawer, search-drawer, newsletter-popup.
- **home.liquid** (436 B); **templates/index.json** (6,046 B): slideshow + main (home). Footer không nằm trong template mà trong group.
- Không có: `templates/collection.json`, `templates/product.json`, section `main-collection*`, snippet product card.

## 9. Locales (một ngôn ngữ `en`)
- Mọi file locale bắt đầu bằng khối comment "auto-generated" của Shopify (chuẩn, không phải lỗi); parse JSON phải bỏ khối này.
- **en.default.json** (5,335 B; 180 dòng): `accessibility.skip_links_label`; `site_footer` {copyright, payment_methods}; `social_icons`; `carousel`, `cart_drawer`, `search`, `main_search`, `newsletter_popup`; **mới PRD-13**: `pagination` (:145: label, page, previous, next) và `list_collections` (:151: `default_heading`, `empty`).
- **en.default.schema.json** (31,347 B; 806 dòng): `footer_group`, `site_footer`, `trust_icons`, `settings.footer_color_scheme`; `newsletter_popup.settings.image.info` "1000 x 1000px" (N16); **mới PRD-13**: `list_collections` (:75), `collection_card` (:105).
- Khóa `t:`/`| t` của 3 file PRD-13 (`_collection-card`, `main-list-collections`, `pagination`): 33 khóa, 0 thiếu ở cả hai file locale (kiểm bằng script, lượt này).
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ). Chưa đối chiếu khóa `t:` của mọi section khác.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở b3871d1 (PRD-13 và nền product card):**
- N33. **P2, đóng một phần**: đã có `templates/list-collections.json` và section `main-list-collections` (PRD-13). Còn mở: không có `templates/collection.json` và section `main-collection*` cho trang collection sản phẩm.
- N34. **P2** `blocks/_collection-card.liquid:28, :31, :53`: ảnh ưu tiên (`fetchpriority high`) và `loading eager` chọn theo `index` của vòng lặp (`forloop.index`), không theo setting. Ảnh LCP nên quyết bằng setting (CLAUDE §7). Đo LCP trang list collection trước khi chốt.
- N35. **P2** hai cách phân trang: `sections/main-search.liquid:45–57` (phân trang riêng) và `snippets/pagination.liquid` (dùng cho collection). Chọn một cách cho cả hai, hoặc ghi nợ có chủ đích.
- N36. **P2, cần xác minh** `blocks/_collection-card.liquid:214`: `visible_if` của setting BLOCK đọc `section.settings.content_position`. Chưa rõ Shopify cho phép block setting tham chiếu setting section; `theme check` và `validate_theme` CHƯA CHẠY nên chưa biết.

**Footer (8d10ed3):**
- N25. **ĐÓNG**: `assets/footer-accordion.js` (1,178 B) đã có, định nghĩa `footer-accordion` (:42, guard). Nạp `sections/site-footer.liquid:163`.
- N26. **ĐÓNG**: có `{% stylesheet %}` ở `site-footer.liquid:166–328`, `trust-icons.liquid:66–147`, `social-icons.liquid:38–52`, `newsletter-form.liquid:93–163`. Còn: chưa đo bundle/CLS/contrast footer.
- N27. **ĐÓNG**: `sf_title` ở :70 (trong `<summary>`) và :77 là hai nhánh if/else (:67 và :75), không cùng render.
- N28. **P2 (mở)** `layout/theme.liquid`: landmark `<nav>` skip link và `<footer>`; kiểm thứ tự landmark khi đo a11y.
- N29. **P2** `assets/footer-accordion.js:18`: trên desktop đặt `summary.tabIndex = -1` và chặn click; trên desktop summary không vào được bằng Tab (CLAUDE §8).
- N30. **P2** `assets/cart-drawer.js:33`: listener `cart:refresh` nhưng không file theme nào phát sự kiện này (grep b3871d1 vẫn 0). Nhánh chết cho tới khi có nơi phát.
- N31. **P2 (còn mở, thiếu)**: không có `/cart/add` ở đâu trong theme (grep b3871d1: 0). Chưa có luồng thêm giỏ từ product card/quick view.

**Còn mở từ trước (không kiểm lại ở lượt này):**
- N20. **P2** `blocks/_slide-video.liquid:106`: `<script>` trong mỗi slide video. N21. **P2** `_slide-video.liquid:101` `max-width 47.99em` lệch 48em. N22. **P2** `slide-frame.liquid:85–101` `{% style %}` mỗi slide. N23. **P2** `slideshow.liquid` `image_size: adapt`, `image_priority` chưa đo LCP. N24. **P2** `slideshow_color_scheme`, `type_menu_uppercase` theo dõi.
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSS `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- N8, N13 (JS eager 10,707 B chưa minify), N14 (CSS search-drawer nạp mọi trang), N9 (hai `[data-cart-count]`), N10 (`cart-drawer-update.js` phụ thuộc id `CartDrawer-*`), N11 (`search-result-card` không CSS), N12 (CSS predictive ở search-drawer), N16 (`image.info` 1000x1000 lệch), N17 (`newsletter-popup.liquid` đặt lại `--stf-tt-*`), N18 (FR-OD-3 lệch), N19 (`base.css:318` scrollbar-gutter), N2, N3, N5, N7.
- P2 `base.css`: `!important` 457, 476, 481–483; `outline-offset` 467; `:has()` 515. `button.liquid` giá trị thô (:186, :204) — chưa xác nhận sau 8d10ed3. `--stf-breakpoint-*` không khai; `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head. `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render; chưa minify/gzip; chưa đo CLS/LCP/a11y của footer và trang list collection.
- PRD-13: đọc trọn 5 file; locale đối chiếu bằng script. CHƯA kiểm `visible_if` (N36) và `heading-3xl` trong base.css (chỉ thấy `4xl`, `5xl`).
- 8d10ed3 (còn hiệu lực): `site-footer.liquid`, `newsletter-form.liquid`, `button.liquid`, `header-button.liquid` chưa đọc trọn; `carousel-slider.js` đọc đến :48; `cart-drawer.js` đọc các điểm listener (:18–46), chưa đọc hết; `overlay-dialog.js` chỉ đọc selector (:6).
- Setting nhóm sản phẩm: `t:names.*`, `t:settings.*` của `product_badges`/`product_cards`/`typography` chưa đối chiếu locale; giá trị mặc định và `settings_data.json` cho 34 id chưa đọc. Badge màu (`badge_*_bg/_text`, :479–503) nằm ngoài 3 nhóm.
- Chưa đo bundle CSS theo trang; chưa đo minify/gzip; chưa kiểm trình duyệt.

## 12. Nền cho product card (đo b3871d1; PRD-08 kế tiếp)
**(a) Setting nhóm sản phẩm** (`config/settings_schema.json`). "Đã đọc" = có `settings.<id>` trong snippets/sections/blocks/layout; "chưa nối" = không nơi nào đọc.

| Nhóm (dòng) | Số id | Đã đọc (file:dòng) | Chưa nối |
|---|---|---|---|
| `product_badges` (:1132) | 13 | 0 (`badge_*_bg/_text` là màu, css-variables :287–294, ngoài nhóm) | 13: badge_sale_show :1136, badge_sale_type :1142, badge_sale_in_price :1162, badge_new_show :1182, badge_new_period :1188, badge_soldout_show :1197, badge_preorder_show :1203, badge_custom_show :1209, badge_custom_source :1215, badge_custom_tag_prefix :1231, badge_card_direction :1242, badge_card_position :1258, badge_card_size :1274 |
| `product_cards` (:1291) | 20 | 5: card_image_ratio css-variables:86; card_content_alignment :302; card_swatch_width :106; card_swatch_shape :121, :133; card_swatch_rounded :135 | 15: card_color_scheme :1295, card_image_hover_zones :1345, card_swatches_show :1375, card_swatches_max :1381, card_swatch_position :1418, card_show_price :1469, card_show_compare_price :1475, card_show_price_range :1481, card_quick_add_show :1492, card_quick_add_color_scheme :1498, card_quick_add_icon :1504, card_quick_view_show :1552, card_quick_view_color_scheme :1558, card_quick_view_action :1564, card_quick_view_icon :1580 |
| `product_listing` (:1601) | 1 | listing_column_gap (css-variables :142, :307) | 0 |
| `names.typography` (:556), `type_card_*` | 7 | 2: type_card_title_font, type_card_price_font (css-variables :205–206) | 5: title_weight :845, title_uppercase :877, title_letter_spacing :883, price_weight :913, price_letter_spacing :945 |

Kết luận: 6/34 id ba nhóm sản phẩm có đường đọc (toàn cục trong `:root`, tầng 2a); 28 còn lại không có chỗ tiêu thụ. Không có snippet product card, nên các setting `card_*` và `badge_card_*` chưa có nơi áp dụng.

**(b) Snippet/asset tái dùng cho card:**
- `snippets/button.liquid` (7,182 B; stylesheet :116–215): style solid\|outline\|soft (:8); icon_position none\|left\|right\|only (:10); icon là tên SVG (:9); tag a\|button; `accessible_label` (:14) cho nút chỉ icon. Dùng cho nút quick add/quick view.
- `snippets/icon.liquid` (1,213 B): `name` = `assets/<name>.svg` (132 file). Ứng viên: `plus`, `cart`, `bag`, `basket`, `search`, `zoom-in`, `wishlist`, `wishlist-filled`, `star`, `star-filled`, `star-half-filled`, `alert`, `check-tick-or-done`.
- Ảnh: KHÔNG có snippet ảnh riêng; `_collection-card.liquid:41–66` dùng `image_url` + `image_tag` trực tiếp (widths, sizes, loading, fetchpriority). Mẫu dùng lại được.
- `snippets/carousel.liquid` (11,744 B; stylesheet; JS `assets/carousel-slider.js`, module, count > 1): điều khiển DỌC = variant hero với `controls_position` end\|start (cần `--stf-carousel-height`, carousel.liquid:7); `controls_position` bottom cho bar; `autoplay` mặc định true, chỉ khi có controls (:46); nút pause `.carousel__pause` (:98) dùng icon `pause`; `role=status` :8. Dừng khi off-viewport, tab ẩn, chọn trong editor (`carousel-slider.js:48`). Dùng cho nhiều ảnh trong một card (hover zones) — chưa có mẫu.
- `snippets/overlay-dialog.liquid` (7,297 B) + `assets/overlay-dialog.js` (4,317 B, eager): id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme, class. Dùng cho quick view (variant modal). JS gắn `dialog[data-overlay-dialog]` (`overlay-dialog.js:6`).
- `snippets/search-result-card.liquid` (1,314 B; không stylesheet, CSS ở nơi gọi N11): `product*`, `loading`; chỉ cho kết quả tìm kiếm (search-drawer:52, main-search:38, predictive-search:51). Không phải card collection.
- `snippets/quantity-input.liquid` và `cart-line-item.liquid`: dùng trong giỏ, tái dùng khi có stepper số lượng trong quick add.

**(c) Luồng `/cart/add`:** KHÔNG CÓ (grep b3871d1: 0 trong theme). `assets/cart-drawer.js` (eager) không gọi add; `cart-drawer-update.js` (lazy) chỉ có `/cart/change.js` và `/cart/update.js`. Sự kiện `cart:refresh` (cart-drawer.js:33) chưa ai phát (N30). Quick add cần viết mới: gọi `/cart/add` (hoặc form POST), rồi phát sự kiện làm mới giỏ.

## 13. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo, nên không xác định được có cần xuất lại) — không đổi từ 8d10ed3:
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu (933 dòng wc) · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu (163 dòng wc) · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`, `footer_color_scheme`; chưa có `type_card_*`, `card_*` và `badge_card_*` đối chiếu với nhóm sản phẩm).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)** liên quan: footer: `site-footer-liquid.md`, `footer-group-json.md`, `footer-accordion-js.md`, `newsletter-form-liquid.md`, `social-icons-liquid.md`, `newsletter-popup-liquid.md`, `newsletter-popup-js.md`, `localization-form-liquid.md`; slideshow: `slideshow-liquid.md`, `_slide-image-liquid.md`, `_slide-video-liquid.md`, `slide-frame-liquid.md`, `slide-video-js.md`; collection (PRD-13): `main-list-collections-liquid.md`, `_collection-card-liquid.md`, `pagination-liquid.md`; khác: `settings-data-json.md`, `settings-schema-json.md`, `en-default-json.md`, `en-default-schema-json.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`, `carousel-liquid.md`. Chưa có tài liệu cho `header-button`, `button`, `main-search`, `cart-drawer`, `search-drawer`.
- **Kế hoạch**: PRD-13 `docs/{specs,plans,tasks}/main-list-collections.md`; slideshow, footer (`site-footer`), `fix-*` (xem `docs/plans/`). Product card: `docs/specs/product-card.md` có, KHÔNG nằm trong git (untracked lúc đo, chưa đọc); chưa có plan/tasks.
- **Sổ**: `docs/progress.md`, `docs/handoff.md`.
