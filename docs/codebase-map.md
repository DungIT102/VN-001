# Bản đồ codebase theme
Commit khảo sát: 708ba39 · Ngày: 2026-12-06 · Chế độ: CẬP NHẬT (từ 139fc43) · Người lập: codebase-mapper
Byte: `wc -c` trên bản làm việc (CRLF), đo lại ngày 2026-12-06. Vài file KHÔNG đổi theo git (newsletter-popup.js, newsletter-popup.liquid, css-variables, text-style-presets) có số wc khác bản 139fc43: số cũ đo sai, dùng số mới (xem Mục 11).

## 0. Tóm tắt
- Có: skip link; header group (`countdown-timer` TẮT, `announcement-bar`, `site-header`); `menu-drawer` (có `--stf-tt-menu` theo setting `type_menu_uppercase`); `localization-form`; `overlay-group` (mọi trang: `cart-drawer`, `search-drawer`, `newsletter-popup`); `main-cart`, `main-search`, `predictive-search`.
- MỚI (PRD slideshow, 139fc43→708ba39): `sections/slideshow.liquid` (carousel hero, tối đa 5 slide) + block riêng tư `blocks/_slide-image.liquid`, `blocks/_slide-video.liquid`; snippet `slide-frame` (khung chung, có `{% doc %}`); `assets/slide-video.js` (custom element `slide-video`); setting global `slideshow_color_scheme`; `templates/index.json` dùng slideshow.
- Thiếu: **footer group** (`sections/footer-group.json`, `{% sections 'footer-group' %}` trong layout); `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; đo minify/gzip; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 10,707 B wc (overlay-dialog, cart-drawer, search-drawer), chưa minify, ngân sách 16 KB chưa đo; (2) `base.css` 20,998 B wc, vượt mềm 15 KB ~6,0 KB; (3) CSS search-drawer nạp mọi trang qua overlay-group; (4) slideshow: `slide-video.js` thêm một thẻ `<script>` cho MỖI slide video (N instance = N thẻ), chưa đo CLS/LCP.

## 1. Cấu trúc thư mục (wc, tổng)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 953 | `theme.liquid` |
| config/ | 2 | 76,398 | schema 50,627 · data 25,771 |
| sections/ | 18 | 95,205 | 13 tracked; 5 `qa-*` gitignored. Mới: `slideshow` 5,861 |
| blocks/ | 7 | 34,123 | mới: `_slide-image` 5,110, `_slide-video` 10,915 |
| snippets/ | 13 | 113,663 | mới: `slide-frame` 12,108 |
| assets/ | 144 | 157,098 | 11 JS 53,917 (Mục 7); `base.css` 20,998; SVG |
| templates/ | 27 | 50,251 | 3 tracked (`index`, `cart`, `search`); còn lại `index.qa-*`, gitignored |
| locales/ | 2 | 30,236 | một ngôn ngữ `en` |
| docs/ | 54 | — | `git ls-files docs`: 97 file kể cả plans/specs/tasks |

## 2. layout/theme.liquid (953 B): thứ tự `<head>`, nạp CSS/JS
- Dòng: `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport (4–5) → `<title>` (6–9) → `base.css` (dòng 10, `stylesheet_tag`, không preload) → `{% render 'css-variables' %}` (11) → `{{ content_for_header }}` (12). Không font preload; không `text-style-presets`.
- `<body>` (15): skip link (16) → `{% sections 'header-group' %}` (17) → `<main id="MainContent">` (18–20) → **[chỗ footer: chèn giữa dòng 20 `</main>` và dòng 21]** → `{% sections 'overlay-group' %}` (21) → script defer (22–24): `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component (không từ layout): `carousel-slider.js` (module, từ `snippets/carousel`), `site-header.js` (defer, khi sticky), `menu-drawer.js` (defer, `snippets/menu-drawer.liquid:166`), `countdown-timer.js`, `slide-video.js` (defer, từ `blocks/_slide-video.liquid:106`, mỗi slide video một thẻ), `newsletter-popup.js` (defer, trong section, khi `popup_visible`). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO)
- Mục tiêu mềm 15 KB: vượt ~6,0 KB (chủ dự án quyết). Thay đổi từ 139fc43: +2 dòng token (`--stf-color-overlay`, `--stf-z-raised: 1`), không đổi luật.
- Mục lục (dòng): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip link 500 · Wrapper header 514 · Kiểu chữ 520 · Heading/body 532–737.
- Tiện ích/primitive: `.visually-hidden`, `.skip-link`(+`:focus-visible`), `.shopify-section:has(> site-header)` (wrapper header, `:has()` 515), class chữ `.heading-6xl…heading-base`, `.heading-lg/md/sm`, `.body-2xl…body-2xs`, `.display-8xl/7xl`.
- Biến đọc: `--stf-*` khai trong chính file (token), còn `--stf-scheme-*`, `--stf-input-*`, `--stf-ff-*`, `--stf-tt-*`… từ `css-variables`.
- `@media`: 48em (768px) dòng 191; 75em (1200px) dòng 198; reduced-motion dòng 474. Không `@layer`, `:where`, `@container`. Z-index: header 100 · dropdown 200 · overlay 300 · skip 400 · raised 1.
- Vi phạm: `!important` 457 (`[hidden]`), 476, 481–483 (reduced-motion); `outline-offset: 2px` 467; `:has()` 515; hex trong token.

**Reset có sẵn (selector → khai báo; đối chiếu base.css ngày 2026-12-06, mục 7 từ dòng 297):**
- `*, ::before, ::after` → box-sizing:border-box · `*` → margin:0
- `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg)
- `html` → text-size-adjust:100%; scrollbar-gutter:stable (dòng 318)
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
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*` (gồm `--stf-ff-menu`), `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`, lặp theo nhóm `subheading,button,product-name,product-price,badge,menu`, nguồn `type_<nhóm>_uppercase`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme. Dùng `--stf-size-*` đã khai ở token.
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (khai ở tầng 5, không ở css-variables): `--stf-slideshow-background` (`{% style %}` section), `--stf-slideshow-ratio` (slide-frame, neo `section.id`), `--stf-slide-*` (slide-frame, neo block). `--stf-carousel-height` khai trong stylesheet section (`100svh` khi `fit_screen`).
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở (fallback 0 trong CSS); không khai ở css-variables.

## 5. config
- **settings_schema.json** (50,627 B; 17 nhóm; 26 `color_schemes`; 166 khóa `"id"`, không trùng). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445, scheme-1), `announcement_color_scheme` (:451, scheme-3), `countdown_color_scheme` (:457, scheme-2), **`slideshow_color_scheme` (:463, MỚI, scheme-2; đọc tại `snippets/slide-frame.liquid:37`)**. Menu: `type_menu_font`, `type_menu_weight`, **`type_menu_uppercase` (:1069, MỚI)**, `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860: facebook, instagram, youtube, tiktok, twitter, pinterest, snapchat, tumblr, vimeo), nhóm `names.social_media` (:1808) — CHƯA có section nào dùng.
- **Section-level (đọc trong schema)**: `newsletter-popup` (`color_scheme`, `delay` 0–30, `home_only`, `hide_for_customers`, `show_once`, `image`, `heading`, `text`, `button_label`, `secondary_text`); `slideshow` (xem Mục 8); `site-header` (`sticky`, `hide_on_scroll`, `mobile_layout`, `desktop_layout`, `menu`, `drawer_menu`, `secondary_menu`, `customer_account_menu` [link_list], `logo*`, `icon_size` 12–24, `show_country_*`, `show_language_selector`, `transparent_*`); `search-drawer`, `cart-drawer`, `main-cart`: xem Mục 8.
- **settings_data.json** (25,771 B): `type_menu_uppercase: true` (MỚI); `slideshow_color_scheme: "scheme-2"` (MỚI); radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2. scheme-1 #ffffff, scheme-2 #111111, scheme-3 nền #785c43.

## 6. Snippets (13 file, đều tracked)
| Tên | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|
| button | tag, href, type, label, style, icon, form_id, name, class, accessible_label | Có | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-popup:63 |
| icon | name, class; SVG inline `assets/<name>.svg` | Có | button; site-header (:40, :92, :95, :98); menu-drawer; countdown-timer; localization-form; cart-line-item; quantity-input; carousel; announcement-bar; search-drawer; `_slide-video` (:118–119 `pause`, `play`) |
| text-link | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | biến động, font-face | Không (`{% style %}`) | layout:11 |
| text-style-presets | 4 bộ fw/ls | Không | css-variables |
| carousel | `id`*, `label`*, `slides`*, `count`*, `variant` hero\|bar, `controls_position`, `autoplay`, `interval`, `show_dots`, `class` | Có (JS: `carousel-slider.js` module) | announcement-bar; **slideshow:27**; qa-carousel |
| slide-frame (MỚI) | `block`*, `slide_index`*, `slide_count`*, `content`*, `image`, `mobile_image`, `decorative`, `priority`, `ratio`, `section_id`, `media`, `controls` | Có + `{% style %}` (tầng 5, mỗi slide) | **blocks/_slide-image:26; blocks/_slide-video:123** (`{% doc %}` có ví dụ, không tính) |
| overlay-dialog | `id`*, `title`*, `variant` drawer-end\|drawer-start\|modal\|popup, `title_hidden`, `content`, `footer`, `header`, `scheme`, `class` | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer; newsletter-popup; qa-overlay-dialog |
| menu-drawer | `section_id`, `menu`, `secondary_menu`, `account_menu`, `show_arrow`, `drawer_style`, `logo`, `shop_name`, `show_country_*` | Có (không Liquid) | site-header:110 |
| localization-form | `part`* (`toggle`\|`dialog`), `section_id`*, `location`, `always_visible`, `show_*` | Có (không Liquid) | site-header:81, :127; menu-drawer:164 |
| cart-line-item | `item`*, `index`*, `id_prefix`, `stepper` | Có | cart-drawer:30; main-cart:24; đệ quy :12 |
| quantity-input | `quantity`*, `product_title`*, `key`*, `id_prefix`, `stepper`, `min`, `max`, `error_id` | Có | cart-line-item:50 |
| search-result-card | `product`, `loading` (lazy mặc định) | KHÔNG (CSS ở section gọi, N11) | search-drawer:52; main-search:38; predictive-search:51 |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}` (đã kiểm các file mới: slideshow, slide-frame, _slide-video, menu-drawer, site-header). Mỗi file tối đa MỘT `{% stylesheet %}`.

## 7. Assets JS/CSS và ngân sách (wc, CHƯA MINIFY)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | không custom element |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer`; `import()` lười |
| search-drawer.js | 2,245 | defer, layout (MỌI trang) | `search-drawer` (guard); trigger `[data-search-drawer-trigger]` |
| search-drawer-results.js | 5,020 | ES module, lazy khi mở lần đầu | `attach(el, signal)` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `/cart/change.js`, `/cart/update.js` |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider` |
| menu-drawer.js | 6,703 (từ 5,554) | defer, trong menu-drawer | `menu-drawer`; mới: ghi `--stf-md-top/bottom`, drill-down 3 cấp |
| slide-video.js (MỚI) | 3,223 | defer, MỖI slide video một thẻ `<script>` | custom element `slide-video` (guard); chạy khi slide thấy, tab hiện, không reduced motion; nút `.slide__video-toggle`; `preload="none"` |
| countdown-timer.js | 3,158 | defer, countdown-timer | `countdown-timer` |
| site-header.js | 2,679 | defer, khi sticky | `site-header` |
| newsletter-popup.js | 2,127 | defer, trong section, khi `popup_visible` | `localStorage` `stf-newsletter-dismissed`, `stf-newsletter-subscribed`; không fetch |

- JS tổng 11 file = 53,917 B wc. Eager mọi trang: overlay-dialog + cart-drawer + search-drawer = **10,707 B** (ngân sách 16 KB min+nén: CHƯA ĐO).
- CSS: `base.css` 20,998 B wc. Bundle `{% stylesheet %}` của `search-drawer.liquid` (9,491 B file, gồm CSS predictive) nạp mọi trang qua overlay-group; chưa đo bundle. Bundle slideshow (section + _slide-* + slide-frame + carousel) chỉ nạp trang có slideshow; chưa đo.

## 8. Sections, blocks, templates
- **slideshow.liquid** (5,861 B; section MỚI): `slide_count = section.blocks.size | at_most: 5`; `render 'carousel'` hero (id `Slideshow-<section.id>`, `controls_position` end|start|bottom, `autoplay`, `interval`); `content_for 'blocks'` chứa `_slide-image` và `_slide-video` (block riêng tư, khai đích danh). `{%- style -%}` (nền, chỉ khi `background` khác blank, neo `#shopify-section-{{ section.id }}`); `{%- stylesheet -%}` (nền, `z-index` controls, track `display: contents` cho wrapper `.shopify-block`, `fit_screen` = 100svh, `adapt` = ratio slide 1, 3/4 dưới 48em). Settings: `accessibility_info` (text), `image_size` (select fit_screen|adapt), `controls_position` (select), `autoplay` (checkbox), `interval` (range), `image_priority` (checkbox: slide 1 eager + high), `transparent_header` (checkbox: `data-transparent-header-ready`), `background` (color). KHÔNG có setting color scheme cấp section: scheme dùng global `slideshow_color_scheme`. Preset 1 (có block button mẫu). Không `section.index`.
- **_slide-image.liquid** (5,110 B; block MỚI, không `{% stylesheet %}`): slide_index theo `forloop`, chỉ render khi 1..5 (:22); `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting; `render 'slide-frame'` (:26). Settings: `media_header`, `image` (image_picker), `mobile_image`, `content_header`, `content_width`, `content_position_desktop/mobile`, `overlay_header`, `overlay_color`, `overlay_opacity`, `link`. Block con: `header-text`, `header-button`, `button`. Presets có.
- **_slide-video.liquid** (10,915 B; block MỚI; `{% stylesheet %}` ở :139–202, không `{% style %}`): `<slide-video>` + `<video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1">`; `<source media="(max-width: 47.99em)">` cho mobile (:101, xem N21); thẻ `<script src="slide-video.js" defer>` (:106); nút pause/play (icon `pause`, `play`); `render 'slide-frame'` (:123). Settings: `video`, `mobile_video`, `poster`, + như `_slide-image` (không `image`). Presets có.
- **slide-frame.liquid** (12,108 B; snippet MỚI, `{% doc %}` đầy đủ): slide root, media (picture; `loading` lazy trừ `priority` → eager + high), link, overlay, content. Có `{%- style -%}` (:85–101, biến từng slide) và `{%- stylesheet -%}` (:184–342). `scheme_id = settings.slideshow_color_scheme.id` (:37). Dùng `t:carousel.slide_label`, `t:slideshow.slide_link`; placeholder SVG `hero-apparel-1`.
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`<a href=routes.cart_url data-cart-drawer-trigger>` + `[data-cart-count]`); nút search :94–96 (link vẫn là /search khi không JS); MỚI: `.site-header__menu-label` và `.site-header__logo-text` dùng `text-transform: var(--stf-tt-menu, none)` (:184–201). Có `{% stylesheet %}` (:140) và `{%- style -%}` (:337).
- **snippets/menu-drawer.liquid** (20,813 B; `{% doc %}`; chỉ `{% stylesheet %}`, không `{% style %}`): MỚI: cấp 1 nav và panel dùng `text-transform: var(--stf-tt-menu, none)` (theo `type_menu_uppercase`); panel `.menu-drawer--below` có `inset-block-start: var(--stf-md-top, 0)`, backdrop `var(--stf-md-bottom, 0)`.
- **cart-drawer.liquid** (7,066 B; group `custom.overlay`): `<cart-drawer id="CartDrawer">`; dialog `CartDrawer-Dialog`; form `CartDrawer-Form`; `#CartDrawer-Live`; `#CartDrawer-Footer`; `<template id="CartDrawer-CountTemplate">`.
- **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>` + form, `SearchDrawer-Message`, `SearchDrawer-Results`; dialog `SearchDrawer-Dialog`; featured (`featured_list` limit 4). Schema: `color_scheme`, `empty_header`, `popular_searches_title`, `popular_searches_menu` (link_list), `featured_products_title`, `featured_products`.
- **newsletter-popup.liquid** (8,895 B; `custom.overlay`): `popup_visible`; `{% form 'customer' %}` `NewsletterPopup-Form` (:29; hidden `contact[tags]`=newsletter :43; `contact[email]` :49; lỗi `#NewsletterPopup-Error` :61 + `aria-invalid`); thành công `#NewsletterPopup-Success`; `overlay-dialog` variant popup; `<script defer>` (:130) trong `if`.
- **predictive-search.liquid** (5,057 B): fragment `/search/suggest?section_id=predictive-search`; KHÔNG `{% stylesheet %}` (CSS ở search-drawer.liquid).
- **main-search.liquid** (4,455 B), **main-cart.liquid** (3,649 B): template `search.json`, `cart.json` (section `main`).
- **countdown-timer.liquid** (14,438 B): `expiration_date` → epoch; `{% stylesheet %}`; không `section.index`.
- **announcement-bar.liquid** (11,017 B): `max_blocks: 5`; carousel `bar` + overlay modal.
- **header-group.json**: `countdown-timer` (`disabled: true`), `announcement-bar`, `site-header`. **overlay-group.json** (417 B): `cart-drawer`, `search-drawer`, `newsletter-popup`.
- **blocks/** (7): `button`, `header`, `header-button`, `header-text`, `text-link` (đều tracked); `_slide-image`, `_slide-video` (MỚI, riêng tư).
- **home.liquid** (436 B): `"blocks": [{"type":"@theme"}]`. **templates/index.json** (6,046 B): section `slideshow` (type `slideshow`, có block `_slide-image` ×2 và block con `header-text`, `header-button`, `button`, `text-link`) và section `main` (type `home`); `order` dòng 201. Chưa đọc chi tiết từng block con.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (4,665 B; 154 dòng): MỚI `slideshow` {label, slide_link, pause_video, play_video}; khối cũ `carousel`, `cart_drawer`, `cart`, `site_header`, `search`, `search_drawer`, `predictive_search`, `main_search`, `newsletter_popup` (7 khóa).
- **en.default.schema.json** (25,571 B; 648 dòng; tên đúng quy ước): cấp 1 `cart_drawer`, `overlay_group`, `newsletter_popup`, `main_cart`, `search_drawer`, `predictive_search`, `main_search`, MỚI `slideshow` (name; settings: `limit_note`, `accessibility_info`, `image_size`, `controls_position`, `autoplay`, `interval`, `image_priority`, `transparent_header`, `background`), MỚI `slide` (`image_name`, `video_name`; settings: `media_header`, `image`, `mobile_image`, `video`, `mobile_video`, `poster`, `link`, `content_header`, `content_width`, `content_position_desktop/mobile`, `overlay_header`, `overlay_color`, `overlay_opacity`; `positions` 9 vị trí). Global: `slideshow_color_scheme` (khóa gốc).
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ). Chưa đối chiếu từng khóa `t:` trong schema với locale (chỉ kiểm tên khóa cấp 1 và cấu trúc).

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ. Ghi nhận, không sửa.

**Mới ở 708ba39 (slideshow, menu uppercase, ghi 2026-12-06):**
- N20. **P2** `blocks/_slide-video.liquid:106`: `<script src="slide-video.js" defer>` nằm TRONG mỗi slide video → N slide video = N thẻ script (JS chỉ tải một lần, nhưng DOM và đánh giá lặp). Quy ước CLAUDE §7 (nạp một lần, tránh lặp). Đề xuất để chủ dự án quyết.
- N21. **P2** `blocks/_slide-video.liquid:101`: `<source media="(max-width: 47.99em)">` lệch breakpoint 48em của base.css (:191). Cùng loại N-cũ về 47.99em (announcement-bar).
- N22. **P2** `snippets/slide-frame.liquid:85–101`: `{% style %}` phát một thẻ MỖI slide (n slide = n thẻ), đúng tầng 5, nhưng tăng DOM khi có 5 slide; chấp nhận được, ghi nợ đếm DOM.
- N23. **P2** `sections/slideshow.liquid` `image_size: adapt` dùng ratio slide 1 qua `--stf-slideshow-ratio` (neo `section.id`) và `image_priority` chưa đo LCP; đo ở mốc template.
- N24. **P2** `config/settings_schema.json` `slideshow_color_scheme`, `type_menu_uppercase` mới: `config/settings_data.json` có giá trị; CSS đọc qua `--stf-tt-menu` (css-variables). Không bất thường, ghi để theo dõi.

**Đã có, còn mở:**
- P1 `layout/theme.liquid` thiếu `{% sections 'footer-group' %}` và `sections/footer-group.json` chưa có (việc kế tiếp).
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSV `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- N8. **P2** `cart-drawer.js` nạp mọi trang (4,145 B). N13. **P2** `search-drawer.js` + `overlay-dialog.js` + `cart-drawer.js` eager 10,707 B, chưa minify (chủ dự án quyết). N14. **P2** bundle CSS `search-drawer.liquid` nạp mọi trang.
- N9. **P2** hai bản sao `[data-cart-count]` (`cart-drawer.liquid`, `site-header.liquid:100`). N10. **P2** `cart-drawer-update.js` phụ thuộc id/class `CartDrawer-*`, `cart-line-item__media`.
- N11. **P2** `snippets/search-result-card.liquid`: markup không có `{% stylesheet %}`. N12. **P2** `predictive-search.liquid`: CSS fragment nằm ở `search-drawer.liquid`.
- N16. **P2** `locales/en.default.schema.json` `newsletter_popup.settings.image.info` "1000 x 1000px" lệch khung 3:2 và `image_tag` 480×320 (`sections/newsletter-popup.liquid`). N17. **P2** `newsletter-popup.liquid` đặt lại `--stf-tt-heading/body/button` ở `.newsletter-popup` (chờ token uppercase). N18. **P2** `docs/foundation-requests.md` FR-OD-3 lệch code (scrollbar-gutter đã chuyển sang base.css :318). N19. **P2** `base.css:318` `scrollbar-gutter: stable` toàn cục (FR-NP-2): trang ngắn mất 15 px trên thanh cuộn cổ điển.
- N2. **P2** `localization-form.liquid` toggle `command="show-modal"`, không JS dự phòng. N3. **P2** divider `color-mix(... 30% ...)` hard-code. N5. **P2** tổng DOM khi có drawer trên mọi trang chưa đo. N7. **P2** `cart-drawer.liquid` `theme-check-disable ValidScopedCSSClass` che `site-header__cart-count`.
- P2 `base.css`: `!important` (457, 476, 481–483), `outline-offset: 2px` (467), `:has()` (515). Giá trị thô: `button.liquid:186`, `:204`; `css-variables.liquid` letter-spacing px; 7 biến `--stf-button-*` ngoài token-map.
- P2 `token-map.csv`: `--stf-breakpoint-*` không khai trong base.css; thiếu `--stf-color-divider` (đã có ở base.css :278 — kiểm lại khi cập nhật CSV); `--stf-size-600` trùng tên Figma. `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head.
- P2 `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.

**Đã đóng:** N4, N6, N15 (group đổi sang `overlay_group.name`); `.gitignore` chặn `tools/` (139fc43 → 708ba39: `git ls-files tools` có tracked, `check-ignore` trống).

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render, chưa minify/gzip, chưa đo CLS/LCP slideshow.
- Các file `.json` có comment `/* … */` đầu file (`settings_schema.json`, `settings_data.json`, `index.json`, locale): không parse bằng JSON chuẩn; tính hợp lệ chỉ kiểm được bằng theme check.
- Số đo khác bản 139fc43 dù git không đổi file: `newsletter-popup.js` 2,077 → 2,127; `newsletter-popup.liquid` 8,612 → 8,895; `css-variables.liquid` 16,402 → 16,759; `text-style-presets.liquid` 8,491 → 8,580. Bản này dùng số wc mới; bản cũ đo sai.
- Chưa đọc chi tiết: từng khóa `t:slide.*`, `t:slideshow.*` đối chiếu locale; `templates/index.json` block con; `snippets/button.liquid`, `icon.liquid` (chỉ đọc đầu); `carousel-slider.js` nội dung; `slide-video.js` đọc đầu 1.5 KB.
- Chưa đo: bundle CSS theo trang; kích thước sau minify/gzip; ngân sách DOM slideshow.
- Chưa kiểm trình duyệt: mở/đóng drawer, search, slideshow (autoplay, video toggle, reduced motion), forced-colors, nhiều ngôn ngữ, mobile.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo, nên không xác định được có cần xuất lại):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu (933 dòng wc) · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu (163 dòng wc) · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)** liên quan mới: `slideshow-liquid.md`, `_slide-image-liquid.md`, `_slide-video-liquid.md`, `slide-frame-liquid.md`, `slide-video-js.md`, `settings-data-json.md`, `settings-schema-json.md`, `en-default-json.md`, `en-default-schema-json.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`, `carousel-liquid.md`.
- **Kế hoạch**: `docs/specs/slideshow.md`, `docs/plans/slideshow.md`, `docs/tasks/slideshow.md`; `docs/plans/fix-drawer-below.md`, `docs/tasks/fix-drawer-below.md`.
- **Sổ**: `docs/progress.md` (đang sửa, chưa commit), `docs/handoff.md`.
- Footer chưa có spec, plan hay task (việc kế tiếp).

## 13. Chuẩn bị footer group (khảo sát, chưa thiết kế)
- **Vị trí render**: `layout/theme.liquid` dòng 20 (`</main>`) và dòng 21 (`{% sections 'overlay-group' %}`). Chèn `{% sections 'footer-group' %}` giữa hai dòng đó (sau main, trước overlay). Chưa có dòng nào.
- **Group**: `sections/footer-group.json` chưa có. Mẫu định dạng: `sections/header-group.json` (649 B), `overlay-group.json` (417 B).
- **Social**: icon SVG sẵn trong `assets/`: `facebook`, `instagram`, `youtube`, `tiktok`, `twitter`, `pinterest`, `Snap-chat`, `linkedin`, `email`, `phone`, `location`. Setting global `social_*_link` có sẵn (`config/settings_schema.json:1812–1860`) và CHƯA có section nào dùng: tái dùng, không thêm setting mới (§0.2).
- **Icon**: `snippets/icon.liquid` (1,213 B; `name`, `class`; `aria-hidden`; SVG inline, currentColor).
- **Link list**: mẫu `type: link_list` ở `sections/site-header.liquid:391–410` (`menu`, `drawer_menu`, `secondary_menu`, `customer_account_menu`); `linklists['main-menu']` ở `snippets/menu-drawer.liquid:22`. Footer cần setting link_list riêng (chưa có sẵn).
- **Form newsletter**: không tái dùng nguyên `assets/newsletter-popup.js` (gắn popup, localStorage, delay). Tái dùng markup form `sections/newsletter-popup.liquid:29–61` (`{% form 'customer' %}`, hidden `contact[tags]`, email `contact[email]`, lỗi `aria-describedby`) và khóa `newsletter_popup.*` trong `locales/en.default.json` (email_label, email_placeholder, button_fallback, success, error_email, error_generic).
- **Localization**: `snippets/localization-form.liquid` (13,446 B; `part`, `location`, `show_*`), đã dùng ở site-header:81/127 và menu-drawer:164; có thể render trong footer nếu `location` hỗ trợ (chưa đọc hết).
- **Button / text link**: `snippets/button.liquid` (7,153 B, có stylesheet), `snippets/text-link.liquid` (3,316 B, `href`, `label`, `underline`).
- **Color scheme**: mẫu `*_color_scheme` global (`header_color_scheme` :445, `announcement_color_scheme` :451, `countdown_color_scheme` :457, `slideshow_color_scheme` :463). CHƯA có `footer_color_scheme`: nếu cần, là setting toàn cục (vùng nền tảng §4, đề xuất vào `docs/foundation-requests.md`), không đặt trong section.
- **Chuỗi**: chưa có khóa footer; `accessibility.skip_to_content` đã có.
- **Ngân sách**: footer không JS theo mặc định (HTML/CSS trước JS, §7 CLAUDE).
