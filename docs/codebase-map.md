# Bản đồ codebase theme
Commit khảo sát: 8e3e01c · Ngày: 2026-12-10 · Chế độ: CẬP NHẬT (từ a92bcdb) · Người lập: codebase-mapper

Byte: `wc -c` hoặc `cat` (ghi rõ). Lượt này (PRD-15 collection-banner) đọc lại 4 file đổi: `sections/collection-banner.liquid` (mới, 11,800 B), `templates/collection.json` (mới, 134 B), `locales/en.default.json`, `locales/en.default.schema.json`; tham khảo `docs/collection-banner-liquid.md` (12,439 B). Phần còn lại giữ từ a92bcdb. Bản đồ ~40 KB; mục 12 gộp hai mục cũ để giữ trần.

## 0. Tóm tắt
- Có: skip link; header group; `menu-drawer`; `localization-form`; `overlay-group` (cart, search, newsletter-popup); `main-cart`, `main-search` (phân trang riêng), `predictive-search`; slideshow; footer đủ khung và CSS.
- **Trang danh sách collection (PRD-13):** `templates/list-collections.json` → `main-list-collections` → block `_collection-card`; snippet `pagination`.
- **Trang collection sản phẩm (PRD-15, mới):** `templates/collection.json` (chỉ `banner`) → `sections/collection-banner.liquid` (h1 tên collection, mô tả, menu link; ảnh nền từ `section.settings.image` hoặc `collection.image`). Chưa có lưới sản phẩm (PRD-16 `main-collection`).
- **Product card (PRD-08b):** `snippets/product-card.liquid` (38,779 B) + `assets/product-card.js` (4,889 B). Chưa section/template sản phẩm nào render; chỉ fixture `sections/qa-product-card.liquid`.
- **Gợi ý cho main-collection (PRD-16):** xem mục 0b.
- Thiếu: quick view (PRD-14, chưa nối 6 setting `card_*`); facets/sort (chưa có); `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 30,007 B min (gzip 13,308 B, ngân sách 16 KB: còn ~2,7 KB gzip); (2) `base.css` 20,998 B, vượt mềm ~6,0 KB; (3) banner chỉ đúng khi là section đầu của `main` (N44); (4) product card và banner chưa đo CLS/LCP/a11y trên trang thật.

### 0b. Gợi ý cho main-collection (PRD-16)
- **Card và ảnh:** `snippets/product-card.liquid:12–16` (tham số `product`, `id_prefix`, `sizes`, `loading`, `fetchpriority`). LCP ưu tiên bằng `fetchpriority` (`:35–36`, `:310–319`), không theo index. Quy tắc "4 thẻ đầu eager" CHỈ có trong fixture `sections/qa-product-card.liquid:11–15` (`forloop.first` high, `forloop.index <= 4` eager); card không tự có quy tắc này, main-collection phải tự viết và truyền `loading`/`fetchpriority`.
- **Setting `card_*` đã đọc:** `card_color_scheme` (product-card.liquid:40), `card_image_ratio` (:61), `card_secondary_image_hover` (:47), `card_show_vendor` (:405), `card_show_price` (:409), `card_quick_add_show` (:102), `card_swatches_show` (:140), `card_title_max_lines` (:156). Lưới: `listing_column_gap` (`snippets/css-variables.liquid:142, :307`). Chưa nối, không dùng cho PRD-16: `card_quick_view_*` (4), `card_quick_add_icon`, `card_image_hover_zones` (N37).
- **Phân trang có sẵn:** `snippets/pagination.liquid` (3,916 B; stylesheet :50–107; nhận `paginate` từ `{% paginate %}`, :6). Đang dùng ở `sections/main-list-collections.liquid:33`. Dùng lại được cho `{% paginate collection.products %}`. `main-search.liquid:45–57` có phân trang riêng (N35).
- **Lọc và sắp xếp:** CHƯA CÓ section hay snippet facets/sort, chưa có JS lọc. Chỉ có icon `assets/filter.svg` và `assets/sort.svg` (dùng qua `snippets/icon.liquid`).
- **Drawer lọc trên mobile:** `snippets/overlay-dialog.liquid:33` (`<dialog>`, variant `drawer-start`/`drawer-end`, footer tùy chọn; mở bằng `showModal()` `assets/overlay-dialog.js:55`). `overlay-dialog.js` đã nạp eager mọi trang, nên không tốn thêm JS. Mẫu gọi: `snippets/menu-drawer.liquid:169`, `sections/search-drawer.liquid:65`.
- **Heading:** banner đã có `<h1>` (`sections/collection-banner.liquid:69`). Lưới và bộ lọc KHÔNG thêm h1 (dùng heading cấp dưới). Banner phải là section đầu của `main` (`assets/site-header.js:15`).

## 1. Cấu trúc thư mục (đo 2026-12-10)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | `theme.liquid` (không đổi) |
| config/ | 2 | 77,638 | không đổi lượt này (schema 51,738 · data 25,900) |
| sections/ | 24 mục (`ls`) | 139,549 (`cat`) | +`collection-banner` 11,800; gồm `qa-*` gitignored; `site-footer` 16,119; `footer-group.json` 1,354 |
| blocks/ | 8 | 41,030 | không đổi (`_collection-card` 7,013; `_slide-video` 10,915) |
| snippets/ | 17 | 165,588 | không đổi lượt này; `product-card` 38,779 |
| assets/ | 146 | 163,283 | 13 JS 60,102; `base.css` 20,998; 132 SVG (có `filter.svg`, `sort.svg`) |
| templates/ | 37 mục (`ls`) | 57,976 (`cat`) | tracked: `index`, `cart`, `search`, `list-collections`, **`collection` (134 B, mới)**; gitignored: `index.qa-*` (26), `list-collections.qa*` (2), `collection.qa-collection-banner*` (3, mới) |
| locales/ | 2 | 40,291 | `en.default.json` 6,406 (209 dòng); `en.default.schema.json` 33,885 (868 dòng) |
| docs/ | — | — | không đo lại lượt này |

## 2. layout/theme.liquid (1,100 B): thứ tự `<head>`, nạp CSS/JS (không đổi)
- `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport → `<title>` → `base.css` (`stylesheet_tag`, không preload) → `{% render 'css-variables' %}` → `{{ content_for_header }}`. Không font preload; không `text-style-presets`.
- `<body>`: skip link trong `<nav aria-label>` → `{% sections 'header-group' %}` → `<main id="MainContent">` → `<footer>` bọc `{% sections 'footer-group' %}` → `{% sections 'overlay-group' %}` → script defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component: `carousel-slider.js` (module, count > 1), `site-header.js` (khi sticky), `menu-drawer.js`, `countdown-timer.js`, `slide-video.js` (mỗi slide video), `newsletter-popup.js` (khi `popup_visible`), `footer-accordion.js` (`sections/site-footer.liquid:163`), `product-card.js` (`snippets/product-card.liquid:462`, khi card có quick add/carousel/swatch). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`. `collection-banner` KHÔNG có JS.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO; không đổi)
- Mục tiêu mềm 15 KB: vượt ~6,0 KB (chủ dự án quyết).
- Mục lục (dòng): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip link 500 · Wrapper header 514 · Kiểu chữ 520 · Heading/body 532–737.
- Tiện ích/primitive: `.visually-hidden`, `.skip-link` (+`:focus-visible`), `.shopify-section:has(> site-header)`, class chữ `.heading-6xl…heading-base`, `.heading-lg/md/sm`, `.body-2xl…body-2xs`, `.display-8xl/7xl`.
- Biến đọc: `--stf-*` khai trong chính file (token); `--stf-scheme-*`, `--stf-input-*`, `--stf-ff-*`, `--stf-tt-*` từ `css-variables`. Các biến `--stf-space-48`, `--stf-layout-padding`, `--stf-color-on-media`, `--stf-color-overlay` có khai trong base.css (dòng 120, 188, 273, 275).
- `@media`: 48em (768px) dòng 191; 75em (1200px) dòng 198; reduced-motion dòng 474. Không `@layer`, `:where`, `@container`. Z-index: header 100 · dropdown 200 · overlay 300 · skip 400 · raised 1.
- Vi phạm: `!important` 457, 476, 481–483; `outline-offset: 2px` 467; `:has()` 515; hex trong token.
- Chưa có trong base.css/css-variables: `--stf-opacity-60`, `--stf-measure-narrow` (banner ghi MOVE, N43).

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

## 4. Biến và preset chữ
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*`, `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme; đọc `settings.badge_*_bg/_text` (:287–296), `card_image_ratio` (:86), `card_swatch_*` (:106–135), `card_content_alignment` (:302), `listing_column_gap` (:142, :307), `type_card_title_font` / `type_card_price_font` (:205–206).
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (tầng 5): `--stf-slideshow-background`, `--stf-slideshow-ratio`, `--stf-slide-*`, `--stf-carousel-height`.
- Biến collection-card (cục bộ, tầng 4): `--stf-lc-overlay` (`_collection-card` :78), `--stf-lc-zoom`, `--stf-lc-line`, `--stf-lc-cols-d/-m` (section `main-list-collections` :43–44).
- Biến banner (PRD-15): tầng 4 trong `collection-banner.liquid` :125, :131 (`--stf-collection-banner-v`), :137, :143 (`-h`), :161 (`--stf-collection-banner-overlay`, mặc định `--stf-color-overlay`), :107 (`--stf-collection-banner-ratio`); tầng 5 `{% style %}` :213–222 trên `#CollectionBanner-<id>`: `--stf-collection-banner-overlay: var(--stf-color-on-media)` khi chữ scheme ≤ 125; `--stf-collection-banner-ratio` khi `image_ratio == adapt`.
- Biến product card (cục bộ, tầng 4): `--stf-product-card-inset` (:468), `--stf-card-swatch-height`, `--stf-card-content-align` (:740).
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở. `--stf-sh-height`: do `assets/site-header.js:26` ghi (JS), đọc ở banner :112 (fallback 0px).

## 5. config (không đổi lượt này)
- **settings_schema.json** (51,738 B; 17 nhóm; 26 `color_schemes`; 171 khóa `"id"`). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445), `announcement_color_scheme` (:451), `countdown_color_scheme` (:457), `slideshow_color_scheme` (:463), `footer_color_scheme` (scheme-2; `site-footer.liquid:2`, `trust-icons.liquid:2`). Menu: `type_menu_font`, `type_menu_weight`, `type_menu_uppercase` (:1069), `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860).
- Nhóm chữ sản phẩm `names.typography` (:556): 7 `type_card_*` (title_font :829, title_weight :845, title_uppercase :877, title_letter_spacing :883, price_font :897, price_weight :913, price_letter_spacing :945). Nhóm sản phẩm: `product_badges` :1132, `product_cards` :1291, `product_listing` :1601.
- Section-level: `newsletter-popup`, `slideshow`, `site-header`, `site-footer`, `trust-icons`. Section `main-list-collections`, block `_collection-card`, section `collection-banner` khai setting trong file (mục 8).
- **settings_data.json** (25,900 B): `footer_color_scheme: "scheme-2"`; `type_menu_uppercase: true`; `slideshow_color_scheme: "scheme-2"`; radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2; `card_swatch_position: "image_top_right"`; `card_image_ratio: "portrait_4_5"`. Các id `card_*` còn lại dùng mặc định schema.

**Nhóm sản phẩm (đã đọc):**

| Nhóm (dòng) | Số id | Đã đọc (file:dòng) | Chưa nối |
|---|---|---|---|
| `product_badges` (:1132) | 13 | 3: `badge_card_direction/position/size` (product-card.liquid:298); `badge_*_bg/_text` là màu (css-variables :287–294) | 10: badge_sale_show :1136, badge_sale_type :1142, badge_sale_in_price :1162, badge_new_show :1182, badge_new_period :1188, badge_soldout_show :1197, badge_preorder_show :1203, badge_custom_show :1209, badge_custom_source :1215, badge_custom_tag_prefix :1231 |
| `product_cards` (:1291) | 24 | 18 (xem mục 0b) | 6: card_image_hover_zones :1351, card_quick_add_icon :1537, card_quick_view_show :1585, card_quick_view_color_scheme :1591, card_quick_view_action :1597, card_quick_view_icon :1613 |
| `product_listing` (:1601) | 1 | listing_column_gap (css-variables :142, :307) | 0 |
| `names.typography` (:556), `type_card_*` | 7 | 2: type_card_title_font, type_card_price_font (css-variables :205–206) | 5: title_weight :845, title_uppercase :877, title_letter_spacing :883, price_weight :913, price_letter_spacing :945 |

## 6. Snippets (17 file, đều tracked; không đổi lượt này)
| Tên | Byte | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|---|
| button | 7,182 | tag, href, type, disabled, label, style, icon, icon_position, accessible_label, attributes, class | Có :116–215 | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-form |
| icon | 1,213 | name (tên SVG trong assets, không đuôi), class | Có | nhiều nơi (button, site-header, menu-drawer, carousel, pagination:24, :42, product-card…) |
| text-link | — | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | 16,759 | biến động, font-face | Không (`{% style %}`) | layout (head) |
| text-style-presets | 8,580 | 4 bộ fw/ls | Không | css-variables |
| carousel | 12,176 | id*, label*, slides*, count*, variant hero\|bar, controls_position, autoplay, interval, show_dots, class, landmark | Có (JS module) | announcement-bar; slideshow:27; product-card:379 (`hero`, `landmark: false`); qa-carousel |
| slide-frame | 12,108 | block*, slide_index*, slide_count*, content*, image, mobile_image, decorative, priority, ratio, section_id, media, controls | Có + `{% style %}` | `_slide-image`:26; `_slide-video`:123 |
| overlay-dialog | 7,297 | id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme, class | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer; newsletter-popup:82 |
| menu-drawer | 20,813 | section_id, menu, secondary_menu, account_menu, show_arrow, drawer_style, logo, shop_name, show_country_* | Có | site-header:110 |
| localization-form | — | part*, section_id*, location, always_visible, show_* | Có | site-header:81, :127; menu-drawer:164; site-footer:108, :153 |
| cart-line-item | — | item*, index*, id_prefix, stepper | Có | cart-drawer:30; main-cart:24 |
| quantity-input | — | quantity*, product_title*, key*, id_prefix, stepper, min, max, error_id | Có | cart-line-item:50 |
| search-result-card | 1,314 | product*, loading | KHÔNG (N11) | search-drawer:52; main-search:38; predictive-search:51 |
| newsletter-form | 6,819 | id_prefix*, variant popup\|inline, button_label*, class_prefix | Có :93–163 | newsletter-popup:29; site-footer:26 |
| social-icons | 1,837 | class | Có :38–52 | site-footer:121 |
| pagination | 3,916 | paginate* (object từ `{% paginate %}`) | Có :50–107 | main-list-collections:33 (duy nhất; xem 0b) |
| **product-card** | 38,779 | product*, id_prefix, loading (lazy\|eager), fetchpriority, sizes | Có :466– | sections/qa-product-card:12, :15, :17, :25, :32, :44 (chỉ fixture) |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}`. Mỗi file tối đa MỘT `{% stylesheet %}`. `product-card.liquid` có một `{% stylesheet %}` (:466) và một `<script product-card.js defer>` (:462). `collection-banner.liquid` có một `{% stylesheet %}` (:90–210) và một `{% style %}` (:213–222), không snippet.

## 7. Assets JS/CSS và ngân sách (không đổi lượt này)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | gắn theo `dialog[data-overlay-dialog]` (:6); `showModal()` :55 |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer` (:8); `load()` :60, `open()` :78, `close()` :85; `cart:refresh` :33 (N39) |
| search-drawer.js | 2,245 | defer, layout (MỌI trang) | `search-drawer` (:6) |
| search-drawer-results.js | 5,020 | ES module, lazy | `attach(el, signal)` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `/cart/change.js`, `/cart/update.js` |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider` (:5); tạm dừng khi off-viewport/tab ẩn |
| menu-drawer.js | 6,703 | defer, trong menu-drawer | `menu-drawer` (:5) |
| slide-video.js | 3,223 | defer, MỖI slide video | `slide-video` (guard) |
| countdown-timer.js | 3,158 | defer | `countdown-timer` |
| site-header.js | 2,679 | defer, khi sticky | `site-header`; đặt `--stf-sh-height` :26; kiểm banner trong suốt :15 |
| newsletter-popup.js | 2,245 | defer, khi `popup_visible` | custom element `newsletter-popup`; localStorage `stf-newsletter-dismissed`, `stf-newsletter-subscribed` |
| footer-accordion.js | 1,178 | defer, `site-footer.liquid:163` | custom element `footer-accordion` (:42) |
| product-card.js | 4,889 | defer, `product-card.liquid:462` | KHÔNG custom element; IIFE guard `window.productCardQuickAdd` (:7); `pointerenter`/`focusin` (:22–23), `change` (:28), `submit` (:43, POST `form.action + '.js'` :67) → `drawer.load()`/`open()` (:73–80) |

- JS tổng 13 file = **60,102 B** wc. Đo minify/gzip (`node qa/js-size.cjs`, từ `tools/`, esbuild, 2026-12-10): **min 30,007 B, gzip 13,308 B** (ngân sách 16 KB gzip: còn ~2,7 KB). Đo bằng esbuild, không phải pipeline Shopify.
- Eager mọi trang: min 4,621 / gzip 2,118. Trang có card: + product-card.js min 2,147 / gzip 888. Trang collection banner và list collection: không thêm JS.
- CSS: `base.css` 20,998 B. Bundle `{% stylesheet %}` của `search-drawer.liquid` nạp mọi trang qua overlay-group; chưa đo.

## 8. Sections, blocks, templates
- **collection-banner.liquid** (11,800 B; PRD-15; section; `enabled_on.templates: ["collection"]`; preset có; không JS): nguồn ảnh `section.settings.image` :2–5 hoặc `collection.image`; layout `background_image` (khi có ảnh và không `plain`) :8–10; scheme :12–23 (mặc định scheme-1; độ sáng chữ > 125 quyết định overlay và header trong suốt :24); `cb_heading_class` display-7xl (mặc định x_large) / heading-5xl (medium) / heading-6xl (large) :27–33; `show_description` :36 (`collection.description | strip`); `menu` :40. Markup: `<div class="collection-banner …" id="CollectionBanner-<section.id>">` :44–50, `data-transparent-header-ready` :47–49 CHỈ khi background_image + `transparent_header` + chữ sáng. Ảnh :53–63: `image_tag` width 2500, `widths` 375–2500, `sizes 100vw`; `loading: 'eager'` + `fetchpriority: 'high'` khi `image_priority` (mặc định true), còn lại lazy. Alt: bằng `collection.title` thì rỗng (:54–57). `<h1>` :69; `<nav aria-label="{{ 'collection_banner.nav_label' | t }}">` :76 (`aria-current="page"` :81). Settings (schema :225–328): `layout` (background_image mặc định \| plain), `image` (image_picker), `image_ratio` (adapt mặc định \| landscape_16_9 \| wide_21_9), `image_priority` (mặc định true), `transparent_header` (mặc định true), `show_description` (true), `heading_size` (x_large mặc định \| medium \| large), `content_position` (9 vị trí, mặc định middle_center; nhãn dùng chung `t:slide.positions.*`), `color_scheme` (scheme-1), `menu` (link_list).
- **templates/collection.json** (134 B; tracked): section `banner` (type `collection-banner`, settings rỗng); `order: ["banner"]`. Chưa có section sản phẩm trong template. Gitignored fixture: `collection.qa-collection-banner.json`, `…-plain.json`, `…-two.json` (dùng hai banner trong một trang để kiểm, `two` có hai section `collection-banner`).
- **main-list-collections.liquid** (5,207 B; PRD-13; section; `enabled_on.templates: ["list-collections"]`): `paginate collections by (rows_per_page × columns_desktop)` :14; lưới :16; `content_for 'block'` `_collection-card` :19–29 (`eager_count: lc_columns` :24); `render 'pagination'` :33; `{% style %}` :41–47; `{%- stylesheet -%}` :49–77. Settings: `heading`, `columns_desktop` 2–5 (mặc định 3), `columns_mobile` 1\|2, `rows_per_page` 1–10 (mặc định 4), `content_position` outside\|inside, `image_ratio`.
- **_collection-card.liquid** (7,013 B; PRIVATE `_`; không JS): doc :1–15; ảnh `image_tag` :41–66; `loading` lazy trừ khi `index <= eager_count` :28–29 (`fetchpriority high` khi `index == 1` :31, :53); `{%- stylesheet -%}` :83–186. `visible_if` :214 đọc `section.settings.content_position` (N36).
- **site-footer.liquid** (16,119 B; group `footer`): `max_blocks` 4. Block `newsletter` (`newsletter-form` :26), `links` (:45–80; accordion :67–74), `text`. Đáy: copyright, payment, `localization-form` (:108, :153), `social-icons` (:121), `<script footer-accordion.js defer>` (:163). `{%- stylesheet -%}` :166–328.
- **trust-icons.liquid** (9,258 B): block `item`; `render 'icon'` :52; stylesheet :66–147. **footer-group.json** (1,354 B): `trust-icons` (4 item) rồi `site-footer` (3 block).
- **newsletter-popup.liquid** (6,587 B; `custom.overlay`): `render 'newsletter-form'` :29; `render 'overlay-dialog'` :82; `<script newsletter-popup.js defer>` :98; stylesheet :101–136.
- **header-button.liquid** (3,396 B; block): `"blocks": [{type: button}]` (:87); giới hạn số nút bằng CSS `:nth-of-type(n + 6)` (:37).
- **slideshow.liquid** (5,861 B): `slide_count` at_most 5; `render 'carousel'` hero; `content_for 'blocks'` (`_slide-image`, `_slide-video`). Không `section.index`.
- **_slide-image.liquid** (5,110 B): `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting. Nhãn `t:slide.positions.*` :82–107.
- **_slide-video.liquid** (10,915 B): `<video preload="none">`; `<source media="(max-width: 47.99em)">` (:101, N21); `<script slide-video.js defer>` (:106, N20); stylesheet :139–202; nhãn `t:slide.positions.*` :253–271.
- **slide-frame.liquid** (12,108 B; snippet): `{%- style -%}` :85–101; `{%- stylesheet -%}` :184–342.
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`[data-cart-drawer-trigger]`, `[data-cart-count]`); nút search :94–96; stylesheet :140; style :337.
- **cart-drawer.liquid** (7,066 B; `custom.overlay`): `<cart-drawer id="CartDrawer">` :22. **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>`, `SearchDrawer-Results`, featured limit 4.
- **predictive-search.liquid** (5,057 B); **main-search.liquid** (4,455 B; `paginate search.results by 12` :25; phân trang riêng :45–57; template `search.json`); **main-cart.liquid** (3,649 B; `cart.json`).
- **countdown-timer.liquid** (14,438 B); **announcement-bar.liquid** (11,017 B; `max_blocks` 5; carousel `bar`).
- **header-group.json** (countdown TẮT, announcement-bar, site-header); **overlay-group.json** (417 B): cart-drawer, search-drawer, newsletter-popup.
- **home.liquid** (436 B); **templates/index.json** (6,046 B): slideshow + main (home).
- **product-card** (snippet, mục 6): chưa có section sản phẩm hay template collection nào render; `sections/qa-product-card.liquid` là fixture (gitignored).
- Chưa có: section `main-collection*`, `templates/product.json`, facets/sort.

## 9. Locales (một ngôn ngữ `en`)
- Mọi file locale bắt đầu bằng khối comment "auto-generated" của Shopify (chuẩn); parse JSON phải bỏ khối này.
- **en.default.json** (6,406 B; 209 dòng): `accessibility.skip_links_label`; `collection_banner` (chỉ `nav_label` :26–28); `site_footer`; `social_icons`; `carousel`, `cart_drawer`, `search`, `main_search`, `newsletter_popup`; `pagination`; `list_collections`; `product_card` (:175–200).
- **en.default.schema.json** (33,885 B; 868 dòng): `footer_group`, `site_footer`, `trust_icons`; `newsletter_popup.settings.image.info` "1000 x 1000px" (N16); `slideshow` (:177); `slide.positions` (:213; khóa `top_left`…`bottom_right` ở :253–262) — **dùng chung** bởi slideshow, `_slide-image`, `_slide-video` và `collection-banner`; `list_collections` (:75), `collection_card` (:105); **`collection_banner` (:122; PRD-15)**: name, nhãn/info cho `layout`, `image`, `image_ratio`, `image_priority`, `transparent_header`, `show_description`, `heading_size`, `content_position`, `color_scheme`, `menu`, và các header; product: `product_cards`, `product_badges` (PRD-08b).
- Khóa `t:`/`| t` của PRD-13 (33 khóa) và PRD-08b (`product_card`): đối chiếu lượt trước, 0 thiếu. PRD-15: đếm grep 31 khóa `collection_banner.*` trong section, khóa chính có mặt ở schema (16 dòng khớp) và json; CHƯA đối chiếu từng khóa tự động.
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ).

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 8e3e01c (PRD-15 collection-banner):**
- N43. **P2** `sections/collection-banner.liquid:162` `opacity: 0.6` và `:181` `max-width: 36rem` hard-code. Ghi chú MOVE→base.css nhưng `--stf-opacity-60` và `--stf-measure-narrow` chưa khai ở đâu (grep = 0). Quy ước CLAUDE §6 (hard-code) và §3 (tầng 1). Cần `docs/foundation-requests.md`.
- N44. **P2** `sections/collection-banner.liquid:112` padding đầu phụ thuộc `--stf-sh-height` do JS đặt (`assets/site-header.js:26`); trước khi JS chạy, fallback 0px nên banner có thể bị header che. Điều kiện trong suốt (`:47`) cần banner là section đầu của `main` (`site-header.js:15`).
- N45. **P2** `sections/collection-banner.liquid:14–22`: tham chiếu `settings.color_schemes['scheme-1']` (fallback) và `section.settings.color_scheme.id` trong cùng một khối `liquid`; không lỗi hiện thấy, ghi để biết khi đổi scheme mặc định.
- N46. **P2 (ghép nối)** nhãn `t:slide.positions.*` (`sections/collection-banner.liquid:296–304`) dùng chung với slideshow và các slide block (`locales/en.default.schema.json:253`): đổi nhãn slide sẽ đổi cả banner.
- N47. **P2 (ràng buộc cho PRD-16)** `collection-banner.liquid:69` đã có h1; main-collection không được thêm h1 (xem 0b).
- N48. **P2** `templates/collection.json` chỉ có `banner`: trang collection chưa có lưới sản phẩm, nên chưa đo CLS/LCP của trang thật.

**Mở từ trước (vẫn đúng):**
- N37. **P2** `config/settings_schema.json` nhóm `product_cards`: 6 id không có nơi đọc (:1351, :1537, :1585, :1591, :1597, :1613). Quick view (PRD-14) chưa nối; chủ dự án quyết giữ hay xóa.
- N38. **P2** `snippets/product-card.liquid:446–450` và `assets/product-card.js:46`: không có `cart-drawer` thì form submit thường tới `/cart`.
- N39. **P2** `assets/cart-drawer.js:33`: `cart:refresh` không có nơi phát (grep: 0). `product-card.js:3` né sự kiện này.
- N40. **P2** `snippets/product-card.liquid:454`: "Choose options" là `<a href="{{ product.url }}">`, không mở quick view.
- N41. **P2** `snippets/product-card.liquid:34–36`: `card_priority` lấy từ tham số do nơi gọi truyền; chưa có nơi gọi production; quy tắc "4 thẻ đầu eager" chỉ có ở fixture `sections/qa-product-card.liquid:14–15` (xem 0b).
- N34. **P2** `blocks/_collection-card.liquid:28, :31, :53`: ảnh ưu tiên theo `index` vòng lặp, không theo setting (CLAUDE §7). Đo LCP trước khi chốt.
- N35. **P2** hai cách phân trang: `sections/main-search.liquid:45–57` và `snippets/pagination.liquid`.
- N36. **P2, cần xác minh** `blocks/_collection-card.liquid:214`: `visible_if` của block setting đọc `section.settings.content_position`; `theme check` CHƯA CHẠY.
- N20–N24 (slideshow, video): N20 `_slide-video.liquid:106` `<script>` mỗi slide; N21 `_slide-video.liquid:101` `max-width 47.99em` lệch 48em; N22 `slide-frame.liquid:85–101` `{% style %}` mỗi slide; N23 `slideshow.liquid` `image_priority` chưa đo LCP; N24 `slideshow_color_scheme`, `type_menu_uppercase` theo dõi.
- N25–N29 (footer): N25–N27 đóng (`footer-accordion.js` có; stylesheet có; `sf_title` là hai nhánh). N28 `layout/theme.liquid` landmark `<nav>` skip link và `<footer>`, kiểm khi đo a11y. N29 `assets/footer-accordion.js:18`: desktop đặt `summary.tabIndex = -1`, summary không vào được bằng Tab (CLAUDE §8).
- N8, N9, N10, N11, N12, N13, N14, N16, N17, N18, N19: JS eager chưa minify (N13); CSS search-drawer nạp mọi trang (N14); hai `[data-cart-count]` (N9); `cart-drawer-update.js` phụ thuộc id `CartDrawer-*` (N10); `search-result-card` không CSS (N11); CSS predictive ở search-drawer (N12); `image.info` 1000x1000 lệch (N16); `newsletter-popup.liquid` đặt lại `--stf-tt-*` (N17); FR-OD-3 lệch (N18); `base.css:318` scrollbar-gutter (N19).
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSS `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- P2 `base.css`: `!important` 457, 476, 481–483; `outline-offset` 467; `:has()` 515. `button.liquid` giá trị thô (:186, :204). `--stf-breakpoint-*` không khai. `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head. `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.
- Đã đóng từ a92bcdb: N31 (quick add có `/cart/add`, `product-card.liquid:446`, `product-card.js:67`); N33 đóng một phần (có product card, chưa có `main-collection*`).

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render; chưa minify/gzip theo pipeline Shopify (chỉ esbuild); chưa đo CLS/LCP/a11y của banner, list collection và product card.
- PRD-15 (lượt này): chưa đọc `docs/collection-banner-liquid.md` trọn (12,439 B; chỉ đọc mục lục); số đo hiệu năng trong doc (mục 7 "báo cáo 2026-12-10") chưa đối chiếu. Chưa đối chiếu từng khóa `collection_banner.*` với schema bằng script; chưa kiểm `image_tag` `widths` trên trình duyệt.
- PRD-08b: chưa đọc trọn `product-card.liquid` (38,779 B; đọc theo đoạn); chưa kiểm khóa `t:` của `product_cards`/`product_badges` với locale; `card_*` chưa đối chiếu hết mặc định schema.
- PRD-13: `visible_if` (N36) và `heading-3xl` trong base.css chưa kiểm.
- `docs/specs/product-card.md` và `docs/specs/quick-view.md` (chưa commit) chưa đọc.
- Setting nhóm sản phẩm: `t:names.*` của `product_badges`/`product_cards`/`typography` chưa đối chiếu locale.
- Chưa đo bundle CSS theo trang; chưa kiểm trình duyệt.

## 12. Nền product card, quick view (PRD-14) và liên quan
- **Snippet/asset tái dùng cho card:** `snippets/button.liquid` (stylesheet :116–215; style solid\|outline\|soft :8; icon_position :10; `accessible_label` :14). Product card dùng nút riêng `product-card__button` (:448, :454, :458), không gọi `button`. `snippets/icon.liquid` (1,213 B): `name` = `assets/<name>.svg`. Ứng viên quick view: `zoom-in`, `search`, `plus`, `cart`, `bag`, `wishlist`, `star`, `star-filled`, `star-half-filled`, `alert`.
- **Ảnh:** không có snippet ảnh riêng; `_collection-card.liquid:41–66` và `product-card.liquid:309–343` dùng `image_url` + `image_tag` trực tiếp.
- **Carousel:** `snippets/carousel.liquid` (12,176 B; JS `carousel-slider.js`): dọc = variant hero với `controls_position`; `landmark` (:22; false → `role=group`). Product card dùng `hero` với `landmark: false` (product-card:379).
- **Dialog/drawer có sẵn:** `overlay-dialog` (mục 6; `::backdrop` :83–90; `--stf-od-motion`). Cart drawer `sections/cart-drawer.liquid` + `assets/cart-drawer.js` (`load()` :60, `open()` :78, `close()` :85, `showModal()` :81). Menu drawer `snippets/menu-drawer.liquid` + `menu-drawer.js` (:5). Search drawer `sections/search-drawer.liquid` + `search-drawer.js` (:6, `showModal()` :21). Newsletter popup `sections/newsletter-popup.liquid` + `newsletter-popup.js` (:26). Chưa có dialog dành cho product card.
- **Quick add:** `card_quick_add_show` (schema :1525, đọc product-card.liquid:102); `card_quick_add_color_scheme` (:1531, đọc :111). Luồng `/cart/add`: form `routes.cart_add_url` (`product-card.liquid:446`), JS POST `form.action + '.js'` (`product-card.js:67`), rồi `drawer.load()` → `api.refresh()` → `drawer.open(button)` (`product-card.js:73–80`). Trạng thái: `data-loading`, `aria-disabled`, `data-error`, `.product-card__status` (`aria-live`).
- **Quick view (PRD-14):** CHƯA nối: `card_quick_view_show` (:1585, mặc định true), `card_quick_view_color_scheme` (:1591, scheme-1), `card_quick_view_action` (:1597, `drawer`\|`modal`, mặc định `drawer`), `card_quick_view_icon` (:1613). Khi đổi hành vi "Choose options" (`product-card.liquid:454`), đổi `href` theo swatch (`product-card.js:34`) và `card_quick_view_action` đi cùng (N40).

## 13. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo; không đổi từ a92bcdb):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`, `footer_color_scheme`; chưa có `type_card_*`, `card_*`, `badge_card_*`).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)** liên quan: banner: `collection-banner-liquid.md` (12,439 B; có "Nợ kiểm" trả ở mốc template). Collection (PRD-13): `main-list-collections-liquid.md`, `_collection-card-liquid.md`, `pagination-liquid.md`. Product card: `product-card-liquid.md`, `product-card-js.md`, `carousel-liquid.md`, `carousel-slider-js.md`. Footer và slideshow: `site-footer-liquid.md`, `footer-group-json.md`, `footer-accordion-js.md`, `newsletter-form-liquid.md`, `social-icons-liquid.md`, `newsletter-popup-liquid.md`, `newsletter-popup-js.md`, `localization-form-liquid.md`, `slideshow-liquid.md`, `_slide-image-liquid.md`, `_slide-video-liquid.md`, `slide-frame-liquid.md`, `slide-video-js.md`. Khác: `settings-data-json.md`, `settings-schema-json.md`, `en-default-json.md`, `en-default-schema-json.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`. Chưa có tài liệu cho `collection.json`/template, `header-button`, `button`, `main-search`, `cart-drawer`, `search-drawer`.
- **Kế hoạch:** PRD-13 `docs/{specs,plans,tasks}/main-list-collections.md`; slideshow; footer; product card có `docs/specs/product-card.md`, chưa đọc lại; `docs/specs/quick-view.md` (chưa commit).
- **Sổ:** `docs/progress.md`, `docs/handoff.md`.
