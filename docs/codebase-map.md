# Bản đồ codebase theme
Commit khảo sát: 05137d7 · Ngày: 2026-12-10 · Chế độ: CẬP NHẬT (từ 8e3e01c) · Người lập: codebase-mapper

Byte: `wc -c` (file) hoặc `cat <thư mục>/* | wc -c` (cả thư mục); số file: `ls -A <thư mục> | wc -l`. Lượt này đọc lại 5 file đổi từ 8e3e01c..HEAD: `sections/main-collection.liquid` (mới, 20,682 B), `snippets/facet-filters.liquid` (mới, 14,857 B), `templates/collection.json` (221 B), `locales/en.default.json` (7,220 B), `locales/en.default.schema.json` (35,164 B). `assets/` và `config/` KHÔNG đổi (không có trong diff), nên số JS và ngân sách giữ nguyên. `docs/main-collection-liquid.md` (20,704 B) và `docs/facet-filters-liquid.md` (12,418 B) chỉ đọc mục lục. Phần còn lại giữ từ 8e3e01c.

## 0. Tóm tắt
- Có: skip link; header group; `menu-drawer`; `localization-form`; `overlay-group` (cart, search, newsletter-popup); `main-cart`, `main-search`, `predictive-search`; slideshow; footer đủ khung và CSS.
- **Trang collection sản phẩm (PRD-15 + PRD-16):** `templates/collection.json` gồm `banner` (`collection-banner`) rồi `main` (`main-collection`). Lưới dùng `snippets/product-card.liquid`; lọc/sắp xếp là `snippets/facet-filters.liquid` (form GET, không JS), đặt trong `overlay-dialog` `drawer-end` (`sections/main-collection.liquid:256`).
- **Trang danh sách collection (PRD-13):** `templates/list-collections.json` → `main-list-collections` → `_collection-card`; `snippets/pagination.liquid`.
- **Product card (PRD-08b):** `snippets/product-card.liquid` (38,779 B) + `assets/product-card.js` (4,889 B). Được render bởi `main-collection` (thật) và `sections/qa-product-card.liquid` (fixture).
- **Gợi ý cho quick-view (PRD-14):** xem mục 0b.
- Thiếu: quick view (PRD-14; 4 setting `card_quick_view_*` chưa ai đọc); form sản phẩm, picker biến thể, giá trong dialog (không có `product-form`, không có `templates/product.json`); `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 30,007 B min, gzip 13,308 B (ngân sách 16 KB gzip: còn ~2,7 KB); (2) `base.css` 20,998 B, vượt mềm ~6,0 KB; (3) LCP trên lưới đặt theo vòng lặp, không theo setting (N50); (4) trang collection, card, facet chưa render trên trang thật: chưa đo CLS/LCP/a11y.

### 0b. Gợi ý cho quick-view (PRD-14)
Spec: `docs/specs/quick-view.md` (untracked, 11,870 B; bảng quyết định ở :69–72, D8 ghi ảnh là modal ở :71).
- **Setting đã khai nhưng chưa ai đọc:** `card_quick_view_show` (`config/settings_schema.json:1585`), `card_quick_view_color_scheme` (:1591), `card_quick_view_action` (:1597, select `drawer|modal`, mặc định `drawer`), `card_quick_view_icon` (:1613). Grep toàn repo `card_quick_view` = 0. Lệch cần chốt: spec D8 là modal (`docs/specs/quick-view.md:71`), mặc định setting là `drawer`.
- **Nút "Choose options" là link tới trang sản phẩm:** `snippets/product-card.liquid:452–455` (`when 'options'`, anchor `href="{{ product.url }}"` ở :454; N40). Đây là điểm chuyển sang quick view. Nút quick add (`when 'add'`, :444–449) là form `/cart/add`, đọc `card_quick_add_show` (:102) và `card_quick_add_color_scheme` (:111), không liên quan `card_quick_view_*`.
- **Dialog dùng lại được:** `snippets/overlay-dialog.liquid` (params :6–14: `id`, `title`, `variant` drawer-end|drawer-start|modal|popup, `content`, `footer`; `<dialog>` :33–37). `assets/overlay-dialog.js` gắn theo `dialog[data-overlay-dialog]` (:6), mở qua `[commandfor]` (:36–39) và `showModal()` (:55). Quick view cần id theo product (`card_uid`, `product-card.liquid:27–29`) vì 24 card có thể cùng trang. Mẫu gọi: `sections/main-collection.liquid:256`.
- **JS eager hiện tại:** `overlay-dialog.js` 4,317 B, `cart-drawer.js` 4,145 B, `search-drawer.js` 2,245 B nạp defer mọi trang. Đo esbuild: eager min 4,621 / gzip 2,118 B; trang có card: + `product-card.js` min 2,147 / gzip 888 B. Tổng 13 file min 30,007 / gzip 13,308 B. Ngân sách 16 KB gzip: còn ~2,69 KB (16,000 B) hoặc ~3,08 KB (16 KiB). Quick view thêm JS phải nằm trong `product-card.js` hoặc file riêng nạp khi bấm, không eager.
- **Form, variant, giá, Section Rendering: chưa có cho sản phẩm.** Form duy nhất là `/cart/add` một biến thể: `product-card.liquid:446–447` (hidden `id` = `product.selected_or_first_available_variant.id`). Giá: `:73–86`, `:415`, `:418`. `options_with_values` (:141) chỉ dùng cho swatch. Không có `product-form`, `product-price`, variant picker, `templates/product.json`. Section Rendering API chỉ dùng ở `assets/cart-drawer-update.js:116` (`?sections=`) và predictive search (`sections/predictive-search.liquid:2`). Quick view phải dựng form/variant mới, hoặc render qua `/products/{handle}?section_id=` cần một section sản phẩm chưa có.
- **Điểm gắn trong main-collection:** `sections/main-collection.liquid:184` `<ul class="main-collection__grid">`, :185 vòng lặp, :196–203 `<li>` và `render 'product-card'` (`product`, `id_prefix: section.id`, `loading`, `fetchpriority`, `sizes`). Không cần đổi lưới: nút nằm trong card (:452–455). Tham số mới (ví dụ bật quick view theo section) thêm vào lời gọi :197–203.
- **Script lặp theo card:** `snippets/product-card.liquid:461–463` in `<script product-card.js defer>` cho từng card cần JS (N49). Guard `window.productCardQuickAdd` ở `assets/product-card.js:7`. Mỗi dialog riêng theo card sẽ nhân DOM (24 card với `products_per_page` mặc định 24, `main-collection` schema :499–504).

## 1. Cấu trúc thư mục (đo 2026-12-10)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | `theme.liquid` (không đổi) |
| config/ | 2 | 77,638 | không đổi (schema 51,738 · data 25,900) |
| sections/ | 26 mục (23 `.liquid` + 3 group JSON) | 160,564 (`cat`) | `.liquid` 158,144; **`main-collection` 20,682 (mới)**; `collection-banner` 11,800; `qa-*` gitignored; `site-footer` 16,119 |
| blocks/ | 8 | 41,030 | không đổi (`_collection-card` 7,013; `_slide-video` 10,915) |
| snippets/ | 18 | 180,445 | **`facet-filters` 14,857 (mới)**; `product-card` 38,779 |
| assets/ | 146 | 163,283 | không đổi; 13 JS 60,102; `base.css` 20,998; 132 SVG (có `filter.svg`, `sort.svg`) |
| templates/ | 39 mục (`ls -A`) | 58,510 (`cat`) | tracked 5: `index` 6,046, `cart`, `search`, `list-collections` 269, **`collection` 221 (từ 134; `banner` + `main`)**; gitignored: `index.qa-*`, `list-collections.qa*`, `collection.qa-*` |
| locales/ | 2 | 42,384 | `en.default.json` 7,220 (235 dòng); `en.default.schema.json` 35,164 (898 dòng) |
| docs/ | — | — | chưa đo lại lượt này |

## 2. layout/theme.liquid (1,100 B): thứ tự `<head>`, nạp CSS/JS (không đổi)
- `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport → `<title>` → `base.css` (`stylesheet_tag`, không preload) → `{% render 'css-variables' %}` → `{{ content_for_header }}`. Không font preload; không `text-style-presets`.
- `<body>`: skip link trong `<nav aria-label>` → `{% sections 'header-group' %}` → `<main id="MainContent">` → `<footer>` bọc `{% sections 'footer-group' %}` → `{% sections 'overlay-group' %}` → script defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component: `carousel-slider.js` (module, count > 1), `site-header.js` (khi sticky), `menu-drawer.js`, `countdown-timer.js`, `slide-video.js` (mỗi slide video), `newsletter-popup.js` (khi `popup_visible`), `footer-accordion.js` (`sections/site-footer.liquid:163`), `product-card.js` (`snippets/product-card.liquid:461–463`, khi card có quick add/carousel/swatch). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`. `collection-banner`, `main-collection`, `facet-filters` KHÔNG có JS riêng.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO; không đổi)
- Mục tiêu mềm 15 KB: vượt ~6,0 KB (chủ dự án quyết).
- Mục lục (dòng): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip link 500 · Wrapper header 514 · Kiểu chữ 520 · Heading/body 532–737.
- Tiện ích/primitive: `.visually-hidden`, `.skip-link` (+`:focus-visible`), `.shopify-section:has(> site-header)`, class chữ `.heading-6xl…heading-base`, `.heading-lg/md/sm`, `.body-2xl…body-2xs`, `.display-8xl/7xl`.
- Biến đọc: `--stf-*` khai trong chính file (token); `--stf-scheme-*`, `--stf-input-*`, `--stf-ff-*`, `--stf-tt-*` từ `css-variables`. Khai trong base.css: `--stf-size-2…64`, `--stf-space-4…64` (qua `--stf-size-*`), `--stf-duration-base` (:181), `--stf-ease-out` (:182), `--stf-radius-full` (:159), `--stf-bh-md` (:146), `--stf-layout-padding` (:188–201), `--stf-color-on-media` (:273), `--stf-border-bold` (:164). Đã kiểm: mọi biến `--stf-*` của `main-collection` và `facet-filters` đều được khai ở base.css, css-variables hoặc chính file.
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
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*`, `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme; `--stf-product-grid-gap` (:306, từ `grid_gap`); đọc `settings.badge_*_bg/_text` (:287–296), `card_image_ratio` (:86), `card_swatch_*` (:106–135), `card_content_alignment` (:302), `listing_column_gap` (:142, :307), `type_card_title_font` / `type_card_price_font` (:205–206).
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (tầng 5): `--stf-slideshow-background`, `--stf-slideshow-ratio`, `--stf-slide-*`, `--stf-carousel-height`.
- Biến collection-card (cục bộ, tầng 4): `--stf-lc-overlay` (`_collection-card` :78), `--stf-lc-zoom`, `--stf-lc-line`, `--stf-lc-cols-d/-m` (section `main-list-collections` :43–44).
- Biến main-collection: tầng 5 `{% style %}` :281–290 trên `#MainCollection-<id>`, chỉ hai custom property `--stf-main-collection-cols-desktop` (:284, khi ≠ 4) và `-mobile` (:287, khi ≠ '2'); tầng 4 `--stf-mc-cols` (:361, :453, :457); `--stf-icon-size` cục bộ (:318, :420).
- Biến banner (PRD-15): tầng 4 trong `collection-banner.liquid` :125, :131 (`--stf-collection-banner-v`), :137, :143 (`-h`), :161 (`--stf-collection-banner-overlay`, mặc định `--stf-color-overlay`), :107 (`--stf-collection-banner-ratio`); tầng 5 `{% style %}` :213–222 trên `#CollectionBanner-<id>`.
- Biến product card (cục bộ, tầng 4): `--stf-product-card-inset` (:468), `--stf-card-swatch-height`, `--stf-card-content-align` (:740).
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở. `--stf-sh-height`: do `assets/site-header.js:26` ghi (JS), đọc ở banner :112 (fallback 0px).

## 5. config (không đổi lượt này)
- **settings_schema.json** (51,738 B; 17 nhóm; 26 `color_schemes`; 171 khóa `"id"`). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445), `announcement_color_scheme` (:451), `countdown_color_scheme` (:457), `slideshow_color_scheme` (:463), `footer_color_scheme` (scheme-2). Menu: `type_menu_font`, `type_menu_weight`, `type_menu_uppercase` (:1069), `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860).
- Nhóm chữ sản phẩm `names.typography` (:556): 7 `type_card_*` (title_font :829, title_weight :845, title_uppercase :877, title_letter_spacing :883, price_font :897, price_weight :913, price_letter_spacing :945). Nhóm sản phẩm: `product_badges` :1132, `product_cards` :1291, `product_listing` :1601.
- Section-level: `newsletter-popup`, `slideshow`, `site-header`, `site-footer`, `trust-icons`. Section `main-list-collections`, block `_collection-card`, section `collection-banner`, section `main-collection` khai setting trong file (mục 8).
- **settings_data.json** (25,900 B): `footer_color_scheme: "scheme-2"`; `type_menu_uppercase: true`; `slideshow_color_scheme: "scheme-2"`; radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2; `card_swatch_position: "image_top_right"`; `card_image_ratio: "portrait_4_5"`. Các id `card_*` còn lại dùng mặc định schema.

**Nhóm sản phẩm (đã đọc):**

| Nhóm (dòng) | Số id | Đã đọc (file:dòng) | Chưa nối |
|---|---|---|---|
| `product_badges` (:1132) | 13 | 3: `badge_card_direction/position/size` (product-card.liquid:298); `badge_*_bg/_text` là màu (css-variables :287–294) | 10: badge_sale_show :1136, badge_sale_type :1142, badge_sale_in_price :1162, badge_new_show :1182, badge_new_period :1188, badge_soldout_show :1197, badge_preorder_show :1203, badge_custom_show :1209, badge_custom_source :1215, badge_custom_tag_prefix :1231 |
| `product_cards` (:1291) | 24 | 18 (xem mục 0b) | 6: card_image_hover_zones :1351, card_quick_add_icon :1537, card_quick_view_show :1585, card_quick_view_color_scheme :1591, card_quick_view_action :1597, card_quick_view_icon :1613 |
| `product_listing` (:1601) | 1 | listing_column_gap (css-variables :142, :307) | 0 |
| `names.typography` (:556), `type_card_*` | 7 | 2: type_card_title_font, type_card_price_font (css-variables :205–206) | 5: title_weight :845, title_uppercase :877, title_letter_spacing :883, price_weight :913, price_letter_spacing :945 |

## 6. Snippets (18 file, đều tracked)
| Tên | Byte | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|---|
| button | 7,182 | tag, href, type, disabled, label, style, icon, icon_position, accessible_label, attributes, class | Có :116–215 | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-form |
| icon | 1,213 | name (tên SVG trong assets, không đuôi), class | Có | nhiều nơi (button, site-header, menu-drawer, carousel, pagination:24, :42, product-card, main-collection) |
| text-link | — | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | 16,759 | biến động, font-face | Không (`{% style %}`) | layout (head) |
| text-style-presets | 8,580 | 4 bộ fw/ls | Không | css-variables |
| carousel | 12,176 | id*, label*, slides*, count*, variant hero\|bar, controls_position, autoplay, interval, show_dots, class, landmark | Có (JS module) | announcement-bar; slideshow:27; product-card:379 (`hero`, `landmark: false`); qa-carousel |
| slide-frame | 12,108 | block*, slide_index*, slide_count*, content*, image, mobile_image, decorative, priority, ratio, section_id, media, controls | Có + `{% style %}` | `_slide-image`:26; `_slide-video`:123 |
| overlay-dialog | 7,297 | id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme, class | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer; newsletter-popup:82; **main-collection:256** |
| facet-filters | 14,857 | results*, form_id*, show_filters, show_count, open_default, swatch_size (small\|large), show_sort (`{% doc %}` :1–17) | Có :197–407 (không Liquid, không JS) | **main-collection:236**; qa-facet-filters:2 (fixture); doc :16 (ví dụ) |
| menu-drawer | 20,813 | section_id, menu, secondary_menu, account_menu, show_arrow, drawer_style, logo, shop_name, show_country_* | Có | site-header:110 |
| localization-form | — | part*, section_id*, location, always_visible, show_* | Có | site-header:81, :127; menu-drawer:164; site-footer:108, :153 |
| cart-line-item | — | item*, index*, id_prefix, stepper | Có | cart-drawer:30; main-cart:24 |
| quantity-input | — | quantity*, product_title*, key*, id_prefix, stepper, min, max, error_id | Có | cart-line-item:50 |
| search-result-card | 1,314 | product*, loading | KHÔNG (N11) | search-drawer:52; main-search:38; predictive-search:51 |
| newsletter-form | 6,819 | id_prefix*, variant popup\|inline, button_label*, class_prefix | Có :93–163 | newsletter-popup:29; site-footer:26 |
| social-icons | 1,837 | class | Có :38–52 | site-footer:121 |
| pagination | 3,916 | paginate* (object từ `{% paginate %}`) | Có :50–107 | main-list-collections:33; main-collection:210 |
| **product-card** | 38,779 | product*, id_prefix, loading (lazy\|eager), fetchpriority, sizes | Có :466– | main-collection:197 (thật); sections/qa-product-card:12, :15, :17, :25, :32, :44 (fixture) |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}` (đã kiểm: main-collection :293–478, facet-filters :197–407). Mỗi file tối đa MỘT `{% stylesheet %}`. `product-card.liquid` có một `{% stylesheet %}` (:466) và một `<script product-card.js defer>` (:462). `collection-banner.liquid` có một `{% stylesheet %}` (:90–210) và một `{% style %}` (:213–222). `main-collection.liquid` có một `{% style %}` (:281–290) và một `{% stylesheet %}` (:293–478). `facet-filters.liquid` có một `{% stylesheet %}` (:197–407), không `<script>`.

## 7. Assets JS/CSS và ngân sách (không đổi lượt này: không có file assets trong diff)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | gắn theo `dialog[data-overlay-dialog]` (:6); click/commandfor :23–39; `showModal()` :55 |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer` (:8); `load()` :60, `open()` :78, `close()` :85; `cart:refresh` :33 (N39) |
| search-drawer.js | 2,245 | defer, layout (MỌI trang) | `search-drawer` (:6) |
| search-drawer-results.js | 5,020 | ES module, lazy | `attach(el, signal)` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `/cart/change.js`, `/cart/update.js`, `?sections=` (:116) |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider` (:5); tạm dừng khi off-viewport/tab ẩn |
| menu-drawer.js | 6,703 | defer, trong menu-drawer | `menu-drawer` (:5) |
| slide-video.js | 3,223 | defer, MỖI slide video | `slide-video` (guard) |
| countdown-timer.js | 3,158 | defer | `countdown-timer` |
| site-header.js | 2,679 | defer, khi sticky | `site-header`; đặt `--stf-sh-height` :26; kiểm banner trong suốt :15 |
| newsletter-popup.js | 2,245 | defer, khi `popup_visible` | custom element `newsletter-popup`; localStorage `stf-newsletter-dismissed`, `stf-newsletter-subscribed` |
| footer-accordion.js | 1,178 | defer, `site-footer.liquid:163` | custom element `footer-accordion` (:42) |
| product-card.js | 4,889 | defer, `product-card.liquid:462` | KHÔNG custom element; IIFE guard `window.productCardQuickAdd` (:7); `pointerenter`/`focusin` (:22–23), `change` (:28), `submit` (:43, POST `form.action + '.js'` :67) → `drawer.load()`/`open()` (:73–80) |

- JS tổng 13 file = **60,102 B** wc. Đo minify/gzip (`node qa/js-size.cjs`, từ `tools/`, esbuild, 2026-12-10): **min 30,007 B, gzip 13,308 B** (ngân sách 16 KB gzip: còn ~2,7 KB). Đo bằng esbuild, không phải pipeline Shopify.
- Eager mọi trang: min 4,621 / gzip 2,118. Trang có card: + product-card.js min 2,147 / gzip 888. Trang collection (banner, main-collection, facet-filters) không thêm JS.
- CSS: `base.css` 20,998 B. Bundle `{% stylesheet %}` của `search-drawer.liquid` nạp mọi trang qua overlay-group; chưa đo. Bundle của `main-collection` + `facet-filters` + `product-card` chỉ nạp khi trang có lưới; chưa đo.

## 8. Sections, blocks, templates
- **main-collection.liquid** (20,682 B; PRD-16; section; `enabled_on` :483; không JS; không `<h1>`; không `<script>`; không `section.index`):
  - Phân trang: `{% paginate collection.products by products_per_page %}` :49, `render 'pagination'` :210.
  - Thanh công cụ: đếm `products_count` :53; bộ chọn cỡ lưới (radio `grid-size-<id>`) :56–81 khi `show_card_size_selector`; nút lọc `<button command="show-modal" commandfor="FacetDrawer-<id>" aria-haspopup="dialog">` :84–92 (`mc_show_toolbar_button` :83).
  - Chip lọc đang áp dụng: `<ul class="main-collection__active">` :97–167 (aria-label `facets.remove_filter`); link xóa tất cả :164.
  - Lưới: `<ul class="main-collection__grid">` :184; vòng `for product` :185; `loading` eager cho 4 thẻ đầu (:189–190), `fetchpriority high` thẻ đầu (:192–193), `render 'product-card'` :197–203; `sizes` px hard-code :179–181 (N51).
  - Trạng thái rỗng: `main_collection.empty_filtered` :213 (có lọc), `main_collection.empty` :266 (không có sản phẩm).
  - Drawer lọc: capture `facet-filters` :235–245 → `render 'overlay-dialog'` :256 (`drawer-end`, id `FacetDrawer-<id>`); footer nút submit `form="FacetForm-<id>"` và "Clear all" :247–254.
  - Settings (schema :482–579): `name` :482; `color_scheme` (scheme-1, :490); `products_per_page` range 8–48 step 4 (mặc định 24, :499–504); `columns_desktop` range 2–5 step 1 (4, :508–513); `columns_mobile` select 1\|2 (mặc định "2", :517–523); `show_card_size_selector` (true, :527–529); `show_filters` (true, :537–540); `show_sort` (true, :545–546); `show_filter_count` (true, :551–552); `show_filter_group_name` (false, :557–559); `filters_open_default` (false, :563–565); `filter_swatch_size` select small\|large (mặc định `large`, :570–575).
- **facet-filters.liquid** (14,857 B; snippet; xem mục 6): form GET `id=form_id` :39, `action=results.url`; select `sort_by` :44–46; mỗi nhóm lọc là `<details class="facet-filters__group">` :84 (mở khi có lọc đang chọn hoặc `open_default`), `fieldset` + `legend` :86–87; loại `price_range` :78–139 (ô `min`/`max`, gợi ý giá cao nhất :138–139); danh sách/swatch :148–180 (ảnh swatch `image_url` width 72, `loading: 'lazy'` :180).
- **collection-banner.liquid** (11,800 B; PRD-15; `enabled_on.templates: ["collection"]`; không JS): ảnh từ `section.settings.image` :2–5 hoặc `collection.image`; layout `background_image` :8–10; scheme :12–23 (độ sáng chữ > 125 quyết định overlay và header trong suốt :24); `<div id="CollectionBanner-<section.id>">` :44–50; ảnh :53–63 (`image_tag` width 2500, `widths` 375–2500, `sizes 100vw`; `eager` + `fetchpriority high` khi `image_priority`); `<h1>` :69; `<nav aria-label>` :76. Schema :225–328.
- **templates/collection.json** (221 B; tracked): `banner` (`collection-banner`, settings rỗng) và `main` (`main-collection`, settings rỗng); `order: ["banner", "main"]`. Fixture gitignored: `collection.qa-collection-banner*.json` (3 file).
- **main-list-collections.liquid** (5,207 B; PRD-13; `enabled_on.templates: ["list-collections"]`): `paginate collections by (rows_per_page × columns_desktop)` :14; `content_for 'block'` `_collection-card` :19–29; `render 'pagination'` :33; `{% style %}` :41–47; `{%- stylesheet -%}` :49–77. Settings: `heading`, `columns_desktop` 2–5 (3), `columns_mobile` 1\|2, `rows_per_page` 1–10 (4), `content_position`, `image_ratio`.
- **_collection-card.liquid** (7,013 B; PRIVATE `_`; không JS): ảnh `image_tag` :41–66; `loading` lazy trừ khi `index <= eager_count` :28–29 (`fetchpriority high` khi `index == 1` :31, :53); stylesheet :83–186. `visible_if` :214 đọc `section.settings.content_position` (N36).
- **site-footer.liquid** (16,119 B; group `footer`): `max_blocks` 4. Block `newsletter` (`newsletter-form` :26), `links` (:45–80; accordion :67–74), `text`. Đáy: copyright, payment, `localization-form` (:108, :153), `social-icons` (:121), `<script footer-accordion.js defer>` (:163). Stylesheet :166–328.
- **trust-icons.liquid** (9,258 B): block `item`; `render 'icon'` :52; stylesheet :66–147. **footer-group.json** (1,354 B): `trust-icons` (4 item) rồi `site-footer` (3 block).
- **newsletter-popup.liquid** (6,587 B; `custom.overlay`): `render 'newsletter-form'` :29; `render 'overlay-dialog'` :82; `<script newsletter-popup.js defer>` :98; stylesheet :101–136.
- **header-button.liquid** (3,396 B; block): `"blocks": [{type: button}]` (:87); giới hạn số nút bằng CSS `:nth-of-type(n + 6)` (:37).
- **slideshow.liquid** (5,861 B): `slide_count` at_most 5; `render 'carousel'` hero; `content_for 'blocks'` (`_slide-image`, `_slide-video`). Không `section.index`.
- **_slide-image.liquid** (5,110 B): `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting. Nhãn `t:slide.positions.*` :82–107.
- **_slide-video.liquid** (10,915 B): `<video preload="none">`; `<source media="(max-width: 47.99em)">` (:101, N21); `<script slide-video.js defer>` (:106, N20); stylesheet :139–202; nhãn :253–271.
- **slide-frame.liquid** (12,108 B; snippet): `{%- style -%}` :85–101; `{%- stylesheet -%}` :184–342.
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`[data-cart-drawer-trigger]`, `[data-cart-count]`); nút search :94–96; stylesheet :140; style :337.
- **cart-drawer.liquid** (7,066 B; `custom.overlay`): `<cart-drawer id="CartDrawer">` :22. **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>`, `SearchDrawer-Results`, featured limit 4.
- **predictive-search.liquid** (5,057 B; `/search/suggest?section_id`); **main-search.liquid** (4,455 B; `paginate search.results by 12` :25; phân trang riêng :45–57; template `search.json`); **main-cart.liquid** (3,649 B; `cart.json`).
- **countdown-timer.liquid** (14,438 B); **announcement-bar.liquid** (11,017 B; `max_blocks` 5; carousel `bar`).
- **header-group.json** (countdown TẮT, announcement-bar, site-header); **overlay-group.json** (417 B): cart-drawer, search-drawer, newsletter-popup.
- **home.liquid** (436 B); **templates/index.json** (6,046 B): slideshow + main (home).
- Chưa có: section sản phẩm (`product-form`, `product-price`, picker biến thể), `templates/product.json`, quick view.

## 9. Locales (một ngôn ngữ `en`)
- Mọi file locale bắt đầu bằng khối comment "auto-generated" của Shopify (chuẩn); parse JSON phải bỏ khối này.
- **en.default.json** (7,220 B; 235 dòng): `accessibility.skip_links_label`; `collection_banner` (`nav_label`); `site_footer`; `social_icons`; `carousel`, `cart_drawer`, `search`, `main_search`, `newsletter_popup`; `pagination`; `list_collections`; `product_card` (:175–200); **`main_collection` (:158–171: `products_count` one/other, `filter_and_sort`, `empty`, `empty_filtered`, `grid_size`)**; **`facets` (:172–183: `title`, `show_results`, `clear_all`, `active_filters`, `remove_filter`, `price_chip`, `sort_by`, `price_from`, `price_to`, `price_highest`)**.
- **en.default.schema.json** (35,164 B; 898 dòng): `footer_group`, `site_footer`, `trust_icons`; `newsletter_popup.settings.image.info` "1000 x 1000px" (N16); `slideshow` (:177); `slide.positions` (:213; khóa `top_left`…`bottom_right` :253–262) dùng chung bởi slideshow, `_slide-image`, `_slide-video`, `collection-banner`; `list_collections` (:75), `collection_card` (:105); `collection_banner` (:122); **`main_collection` (:122 trở đi, PRD-16): khóa cho setting của section (`header_grid` :126, `header_filters` :134, `show_filter_group_name` :141, …)**; product: `product_cards`, `product_badges` (PRD-08b).
- Đếm bằng grep (không phải đối chiếu từng khóa): khóa `main_collection` và `facets` có mặt ở cả hai file. PRD-13 (33 khóa) và PRD-08b: 0 thiếu (lượt trước). PRD-15/16: CHƯA đối chiếu từng khóa tự động.
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ).

## 10. Bất thường phát hiện
- (lead, 2026-12-11) `compiled_assets/styles.css` trên preview (theme dev 192303628584 và theme A 192388989224) chứa CSS của MỌI `{% stylesheet %}` (138.665 B raw ≈ tổng 37 file), KHÔNG subsetting theo trang như tài liệu Shopify mô tả; Shopify không minify. Hệ quả: CSS mỗi block nạp chặn render ở mọi trang; chú thích trong stylesheet là byte thừa (FIX-12). Chưa kiểm được trên theme xuất bản.
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 05137d7 (PRD-16 main-collection, facet-filters):**
- N49. **P2** `snippets/product-card.liquid:461–463`: `<script product-card.js defer>` được in lại cho MỖI card cần JS (grid 24 card = 24 thẻ script trùng src). An toàn nhờ guard `assets/product-card.js:7`, nhưng tốn DOM. CLAUDE §7 không cấm; ghi để đo DOM khi lưới đầy.
- N50. **P2 (LCP)** `sections/main-collection.liquid:189–193`: thẻ 1–4 eager và thẻ đầu `fetchpriority high` đặt theo vị trí vòng lặp, KHÔNG theo setting. CLAUDE §7 đòi quyết định LCP bằng setting. `product-card` không có tham số ưu tiên theo setting. Cần đo LCP của lưới.
- N51. **P2** `sections/main-collection.liquid:179–181`: `sizes` có px hard-code 64/48/40 (mirror `--stf-space-64`, `--stf-layout-padding` của base.css :188–201). Đổi token padding phải sửa tay ở đây; `sizes` không đọc được `var()` (ghi chú :172–173).
- N52. **P2** `sections/main-collection.liquid:88–92`: nút lọc dùng `command="show-modal"` + `commandfor` (Invoker Commands). Có fallback trong `assets/overlay-dialog.js:36–39` (bỏ qua khi `defaultPrevented`, :27). Chưa kiểm trình duyệt: cần xác nhận không mở hai lần khi native và fallback cùng chạy.
- N53. **P2** `sections/main-collection.liquid:333, :337, :456, :466`: `:has()` cho bộ chọn cỡ lưới, cùng dạng với base.css :515 (đã ghi). Không có fallback.

**Mới ở 8e3e01c (PRD-15 collection-banner):**
- N43. **P2** `sections/collection-banner.liquid:162` `opacity: 0.6` và `:181` `max-width: 36rem` hard-code. `--stf-opacity-60` và `--stf-measure-narrow` chưa khai ở đâu (grep = 0). Quy ước CLAUDE §6 và §3 (tầng 1). Cần `docs/foundation-requests.md`.
- N44. **P2** `sections/collection-banner.liquid:112` padding đầu phụ thuộc `--stf-sh-height` do JS đặt (`assets/site-header.js:26`); trước khi JS chạy, fallback 0px nên banner có thể bị header che. Điều kiện trong suốt (:47) cần banner là section đầu của `main` (`site-header.js:15`); `templates/collection.json` đặt banner đầu tiên.
- N45. **P2** `sections/collection-banner.liquid:14–22`: tham chiếu `settings.color_schemes['scheme-1']` (fallback) và `section.settings.color_scheme.id` trong cùng khối `liquid`; không lỗi hiện thấy.
- N46. **P2 (ghép nối)** nhãn `t:slide.positions.*` (`sections/collection-banner.liquid:296–304`) dùng chung với slideshow và các slide block (`locales/en.default.schema.json:253`).
- N47. **P2 (ràng buộc, ĐÃ THỎA)** banner có `<h1>` (`:69`); `main-collection` không có h1 (đã kiểm). Lưới và bộ lọc dùng heading cấp dưới (`overlay-dialog` title là `h2`, `snippets/overlay-dialog.liquid:41`).
- N48. **P2** trang collection chưa đo CLS/LCP của trang thật (banner + lưới + facet).

**Mở từ trước (vẫn đúng):**
- N37. **P2** `config/settings_schema.json` nhóm `product_cards`: 6 id không có nơi đọc (:1351, :1537, :1585, :1591, :1597, :1613). Quick view (PRD-14) chưa nối; chủ dự án quyết giữ hay xóa.
- N38. **P2** `snippets/product-card.liquid:446–450` và `assets/product-card.js:46`: không có `cart-drawer` thì form submit thường tới `/cart`.
- N39. **P2** `assets/cart-drawer.js:33`: `cart:refresh` không có nơi phát (grep: 0). `product-card.js:3` né sự kiện này.
- N40. **P2** `snippets/product-card.liquid:454`: "Choose options" là `<a href="{{ product.url }}">`, không mở quick view.
- N41. **P2** `snippets/product-card.liquid:34–36`: `card_priority` lấy từ tham số; quy tắc "4 thẻ đầu eager" chỉ có ở fixture `sections/qa-product-card.liquid:14–15`; main-collection tự viết (N50).
- N34. **P2** `blocks/_collection-card.liquid:28, :31, :53`: ảnh ưu tiên theo `index` vòng lặp, không theo setting (CLAUDE §7). Đo LCP trước khi chốt.
- N35. **P2** hai cách phân trang: `sections/main-search.liquid:45–57` và `snippets/pagination.liquid` (main-collection dùng cái thứ hai).
- N36. **P2, cần xác minh** `blocks/_collection-card.liquid:214`: `visible_if` đọc `section.settings.content_position`; `theme check` CHƯA CHẠY.
- N20–N24 (slideshow, video): N20 `_slide-video.liquid:106` `<script>` mỗi slide; N21 `_slide-video.liquid:101` `max-width 47.99em` lệch 48em; N22 `slide-frame.liquid:85–101` `{% style %}` mỗi slide; N23 `slideshow.liquid` `image_priority` chưa đo LCP; N24 `slideshow_color_scheme`, `type_menu_uppercase` theo dõi.
- N25–N29 (footer): N28 `layout/theme.liquid` landmark `<nav>` skip link và `<footer>`, kiểm khi đo a11y. N29 `assets/footer-accordion.js:18`: desktop đặt `summary.tabIndex = -1`, summary không vào được bằng Tab (CLAUDE §8).
- N8–N19: JS eager chưa minify (N13); CSS search-drawer nạp mọi trang (N14); hai `[data-cart-count]` (N9); `cart-drawer-update.js` phụ thuộc id `CartDrawer-*` (N10); `search-result-card` không CSS (N11); CSS predictive ở search-drawer (N12); `image.info` 1000x1000 lệch (N16); `newsletter-popup.liquid` đặt lại `--stf-tt-*` (N17); FR-OD-3 lệch (N18); `base.css:318` scrollbar-gutter (N19).
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSS `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- P2 `base.css`: `!important` 457, 476, 481–483; `outline-offset` 467; `:has()` 515. `button.liquid` giá trị thô (:186, :204). `--stf-breakpoint-*` không khai. `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head. `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.
- Đã đóng: N31 (quick add có `/cart/add`, `product-card.liquid:446`, `product-card.js:67`); N33 đóng một phần (có product card và main-collection; chưa đo).

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render; chưa minify/gzip theo pipeline Shopify (chỉ esbuild); chưa đo CLS/LCP/a11y của banner, lưới, facet và product card.
- PRD-16: `docs/main-collection-liquid.md` và `docs/facet-filters-liquid.md` chỉ đọc mục lục; chưa đối chiếu từng khóa `main_collection.*`/`facets.*` giữa schema, json và `t`; chưa kiểm hành vi `commandfor` + fallback trên trình duyệt (N52); chưa đo `:has()` (N53).
- PRD-15: chưa đọc trọn `docs/collection-banner-liquid.md`; chưa kiểm `image_tag` `widths` trên trình duyệt.
- PRD-08b: chưa đọc trọn `product-card.liquid` (đọc theo đoạn); `card_*` chưa đối chiếu hết mặc định schema.
- `docs/specs/quick-view.md` (untracked): chỉ đọc các dòng bảng quyết định (:69–72, :120); phần còn lại chưa đọc.
- Số JS (60,102 B; min 30,007; gzip 13,308) lấy từ đo 2026-12-10 của lượt trước; không đo lại vì `assets/` không đổi. Chưa kiểm trình duyệt.

## 12. Tham chiếu nhanh cho card và dialog (chi tiết ở 0b)
- **Snippet/asset tái dùng:** `snippets/button.liquid` (stylesheet :116–215; style solid\|outline\|soft :8; `accessible_label` :14). Product card dùng nút riêng `product-card__button` (:448, :454, :458), không gọi `button`. `snippets/icon.liquid` (1,213 B): `name` = `assets/<name>.svg`.
- **Dialog/drawer có sẵn:** `overlay-dialog` (mục 6; `::backdrop` :83–90; `--stf-od-motion`). Cart drawer `sections/cart-drawer.liquid` + `assets/cart-drawer.js` (`load()` :60, `open()` :78, `close()` :85). Menu drawer `snippets/menu-drawer.liquid` + `menu-drawer.js`. Search drawer `sections/search-drawer.liquid` + `search-drawer.js`. Newsletter popup `sections/newsletter-popup.liquid` + `newsletter-popup.js`. Facet drawer (mới) `main-collection.liquid:256`. Chưa có dialog dành riêng cho product card.
- **Quick add:** luồng `/cart/add`: form `routes.cart_add_url` (`product-card.liquid:446`), JS POST `form.action + '.js'` (`product-card.js:67`), rồi `drawer.load()` → `api.refresh()` → `drawer.open(button)` (`product-card.js:73–80`). Trạng thái: `data-loading`, `aria-disabled`, `data-error`, `.product-card__status` (`aria-live`).

## 13. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo; số đo từ 8e3e01c, không đổi lượt này):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`, `footer_color_scheme`; chưa có `type_card_*`, `card_*`, `badge_card_*`, `main_collection`, `facets`).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)**: trang collection: `main-collection-liquid.md` (20,704 B), `facet-filters-liquid.md` (12,418 B), `collection-banner-liquid.md` (12,439 B). Collection (PRD-13): `main-list-collections-liquid.md`, `_collection-card-liquid.md`, `pagination-liquid.md`. Product card: `product-card-liquid.md`, `product-card-js.md`, `carousel-liquid.md`, `carousel-slider-js.md`. Footer/slideshow/popup/cài đặt: các file `site-footer-liquid.md` … `slide-video-js.md`, `settings-*.md`, `en-default*.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`. Chưa có tài liệu cho `collection.json`, `header-button`, `button`, `main-search`, `cart-drawer`, `search-drawer`.
- **Kế hoạch/spec:** `docs/specs/quick-view.md` (untracked, PRD-14); `docs/specs/product-card.md` (chưa đọc lại).
- **Sổ:** `docs/progress.md`, `docs/handoff.md`.
