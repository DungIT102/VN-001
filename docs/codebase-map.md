# Bản đồ codebase theme
Commit khảo sát: c070dae · Ngày: 2026-12-07 · Chế độ: CẬP NHẬT (từ 708ba39) · Người lập: codebase-mapper
Byte: `wc -c` trên bản làm việc (CRLF). Lần này đo lại các file đổi (footer, newsletter, locale, config); phần còn lại giữ số của 708ba39 (đo 2026-12-06).

## 0. Tóm tắt
- Có: skip link (nay bọc trong `<nav aria-label>`, FIX-09); header group (`countdown-timer` TẮT, `announcement-bar`, `site-header`); `menu-drawer`; `localization-form` (thêm `location='footer'`); `overlay-group` (mọi trang: `cart-drawer`, `search-drawer`, `newsletter-popup`); `main-cart`, `main-search`, `predictive-search`; slideshow (708ba39).
- MỚI (c070dae, footer): `layout/theme.liquid` đã render `{% sections 'footer-group' %}` trong `<footer>`; `sections/footer-group.json` (group `footer`: `trust-icons` + `site-footer`); `sections/site-footer.liquid`, `sections/trust-icons.liquid`; snippet `newsletter-form` (dùng chung popup và footer) và `social-icons`; setting global `footer_color_scheme` (scheme-2). `newsletter-popup.liquid` nay gọi `newsletter-form`.
- Thiếu: CSS footer (không có `{% stylesheet %}`/`{% style %}` ở `site-footer`, `trust-icons`, `social-icons`, `newsletter-form`); JS `footer-accordion` (dùng ở `site-footer.liquid:66`, không có asset); `dir`; preload font; `text-style-presets` trong `<head>`; `docs/knowledge/`; đo minify/gzip; `theme check` và `validate_theme` CHƯA CHẠY.
- Rủi ro lớn nhất: (1) JS eager mọi trang 10,707 B wc (overlay-dialog, cart-drawer, search-drawer), chưa minify, ngân sách 16 KB chưa đo; (2) `base.css` 20,998 B wc, vượt mềm 15 KB ~6,0 KB; (3) CSS search-drawer nạp mọi trang qua overlay-group; (4) slideshow: `slide-video.js` thêm một thẻ `<script>` cho MỖI slide video; (5) footer: `<footer-accordion>` không có định nghĩa, và footer chưa có CSS (N25, N26).

## 1. Cấu trúc thư mục (wc, tổng)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | `theme.liquid` |
| config/ | 2 | 76,611 | schema 50,800 · data 25,811 |
| sections/ | 21 | 115,700 | gồm 5 `qa-*` gitignored. Mới footer: `site-footer` 11,244, `trust-icons` 9,258, `footer-group.json` 1,354 |
| blocks/ | 7 | 34,123 | mới: `_slide-image` 5,110, `_slide-video` 10,915 |
| snippets/ | 15 | 119,208 | mới footer: `newsletter-form` 3,994, `social-icons` 1,438; slideshow: `slide-frame` 12,108 |
| assets/ | 144 | 157,098 | 11 JS 53,917 (Mục 7); `base.css` 20,998; SVG; không có JS footer |
| templates/ | 29 | 55,771 | 3 tracked (`index`, `cart`, `search`); 26 `index.qa-*` gitignored |
| locales/ | 2 | 34,901 | một ngôn ngữ `en` |
| docs/ | 54 | — | `git ls-files docs`: 97 file kể cả plans/specs/tasks |

## 2. layout/theme.liquid (1,100 B): thứ tự `<head>`, nạp CSS/JS
- Dòng: `lang="{{ request.locale.iso_code }}"` (dòng 2, không `dir`).
- `<head>`: meta charset/viewport → `<title>` → `base.css` (`stylesheet_tag`, không preload) → `{% render 'css-variables' %}` → `{{ content_for_header }}`. Không font preload; không `text-style-presets`.
- `<body>`: `<nav aria-label="{{ 'accessibility.skip_links_label' | t }}">` bọc skip link (MỚI) → `{% sections 'header-group' %}` → `<main id="MainContent">{{ content_for_layout }}</main>` → **`<footer>` bọc `{% sections 'footer-group' %}` (MỚI)** → `{% sections 'overlay-group' %}` → script defer: `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- JS theo component (không từ layout): `carousel-slider.js` (module, `snippets/carousel`), `site-header.js` (defer, khi sticky), `menu-drawer.js` (defer), `countdown-timer.js`, `slide-video.js` (defer, `blocks/_slide-video.liquid:106`, mỗi slide video một thẻ), `newsletter-popup.js` (defer, khi `popup_visible`). Lazy: `cart-drawer-update.js`, `search-drawer-results.js`.

## 3. assets/base.css (20,998 B wc; minify CHƯA ĐO; không đổi ở c070dae)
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

## 4. Biến và preset chữ (không đổi ở c070dae)
- **css-variables.liquid** (`{% style %}`, 16,759 B): `--stf-ff-*` (gồm `--stf-ff-menu`), `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*` (gồm `--stf-tt-menu`, lặp theo nhóm `subheading,button,product-name,product-price,badge,menu`, nguồn `type_<nhóm>_uppercase`), `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme.
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).
- Biến slideshow (tầng 5): `--stf-slideshow-background` (`{% style %}` section), `--stf-slideshow-ratio` (slide-frame, neo `section.id`), `--stf-slide-*` (slide-frame, neo block). `--stf-carousel-height` khai trong stylesheet section (`100svh` khi `fit_screen`).
- `--stf-md-top`, `--stf-md-bottom`: do `menu-drawer.js` ghi px khi mở (fallback 0 trong CSS).

## 5. config
- **settings_schema.json** (50,800 B; 17 nhóm; 26 `color_schemes`; khóa `"id"` không trùng ở lần đo 708ba39, chưa đếm lại). Global scheme: `back_to_top_color_scheme` (:151), `header_color_scheme` (:445, scheme-1), `announcement_color_scheme` (:451, scheme-3), `countdown_color_scheme` (:457, scheme-2), `slideshow_color_scheme` (:463, scheme-2), **`footer_color_scheme` (MỚI c070dae, ngay sau slideshow, default scheme-2; đọc tại `sections/site-footer.liquid:2` và `sections/trust-icons.liquid:2`)**. Menu: `type_menu_font`, `type_menu_weight`, `type_menu_uppercase` (:1069, MỚI), `type_menu_letter_spacing`. Social: `social_<tên>_link` (:1812–1860: facebook, instagram, youtube, tiktok, twitter, pinterest, snapchat, tumblr, vimeo), nhóm `names.social_media` (:1808) — nay dùng bởi `snippets/social-icons.liquid` qua `site-footer`.
- **Section-level (đọc trong schema)**: `newsletter-popup` (`color_scheme`, `delay` 0–30, `home_only`, `hide_for_customers`, `show_once`, `image`, `heading`, `text`, `button_label`, `secondary_text`); `slideshow` (Mục 8); `site-header` (`sticky`, `hide_on_scroll`, `mobile_layout`, `desktop_layout`, `menu`, `drawer_menu`, `secondary_menu`, `customer_account_menu` [link_list], `logo*`, `icon_size` 12–24, `show_country_*`, `show_language_selector`, `transparent_*`); `site-footer` và `trust-icons` (Mục 8).
- **settings_data.json** (25,811 B): `footer_color_scheme: "scheme-2"` (MỚI); `type_menu_uppercase: true`; `slideshow_color_scheme: "scheme-2"`; radius `rounded`; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2. scheme-1 #ffffff, scheme-2 #111111, scheme-3 nền #785c43.

## 6. Snippets (15 file, đều tracked)
| Tên | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|
| button | tag, href, type, label, style, icon, form_id, name, class, accessible_label | Có | blocks/button; countdown-timer; cart-drawer; main-cart; main-search; newsletter-form (:77) |
| icon | name, class; SVG inline `assets/<name>.svg` | Có | button; site-header (:40, :92, :95, :98); menu-drawer; countdown-timer; localization-form; cart-line-item; quantity-input; carousel; announcement-bar; search-drawer; `_slide-video`; **trust-icons:52**; social-icons:25 |
| text-link | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | biến động, font-face | Không (`{% style %}`) | layout (head) |
| text-style-presets | 4 bộ fw/ls | Không | css-variables |
| carousel | `id`*, `label`*, `slides`*, `count`*, `variant` hero\|bar, `controls_position`, `autoplay`, `interval`, `show_dots`, `class` | Có (JS: `carousel-slider.js` module) | announcement-bar; slideshow:27; qa-carousel |
| slide-frame | `block`*, `slide_index`*, `slide_count`*, `content`*, `image`, `mobile_image`, `decorative`, `priority`, `ratio`, `section_id`, `media`, `controls` | Có + `{% style %}` (tầng 5, mỗi slide) | blocks/_slide-image:26; blocks/_slide-video:123 |
| overlay-dialog | `id`*, `title`*, `variant` drawer-end\|drawer-start\|modal\|popup, `title_hidden`, `content`, `footer`, `header`, `scheme`, `class` | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer; newsletter-popup; qa-overlay-dialog |
| menu-drawer | `section_id`, `menu`, `secondary_menu`, `account_menu`, `show_arrow`, `drawer_style`, `logo`, `shop_name`, `show_country_*` | Có (không Liquid) | site-header:110 |
| localization-form | `part`* (`toggle`\|`dialog`), `section_id`*, `location` (header\|drawer\|**footer**, MỚI footer: lazy flag), `always_visible`, `show_*` | Có (không Liquid) | site-header:81, :127; menu-drawer:164; **site-footer:107, :152** |
| cart-line-item | `item`*, `index`*, `id_prefix`, `stepper` | Có | cart-drawer:30; main-cart:24; đệ quy :12 |
| quantity-input | `quantity`*, `product_title`*, `key`*, `id_prefix`, `stepper`, `min`, `max`, `error_id` | Có | cart-line-item:50 |
| search-result-card | `product`, `loading` (lazy mặc định) | KHÔNG (CSS ở section gọi, N11) | search-drawer:52; main-search:38; predictive-search:51 |
| newsletter-form (MỚI c070dae) | `id_prefix`*, `variant` popup\|inline (inline = footer, không autofocus), `button_label`*, `class_prefix` | KHÔNG (N26) | newsletter-popup:29 (popup); **site-footer:26** (inline) |
| social-icons (MỚI c070dae) | `class` | KHÔNG (N26) | **site-footer:120**; link `social_<tên>_link`, `aria-label` qua `t` (`social_icons.*`) |

`*` = bắt buộc. Không Liquid trong `{% stylesheet %}` (đã kiểm các file mới: slideshow, slide-frame, _slide-video, menu-drawer, site-header). Mỗi file tối đa MỘT `{% stylesheet %}`. Footer (site-footer, trust-icons, social-icons, newsletter-form) chưa có thẻ CSS nào ở c070dae.

## 7. Assets JS/CSS và ngân sách (wc, CHƯA MINIFY)
| File | Byte | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | không custom element |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer`; `import()` lười |
| search-drawer.js | 2,245 | defer, layout (MỌI trang) | `search-drawer` (guard); trigger `[data-search-drawer-trigger]` |
| search-drawer-results.js | 5,020 | ES module, lazy khi mở lần đầu | `attach(el, signal)` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `/cart/change.js`, `/cart/update.js` |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider` |
| menu-drawer.js | 6,703 | defer, trong menu-drawer | `menu-drawer`; ghi `--stf-md-top/bottom`, drill-down 3 cấp |
| slide-video.js | 3,223 | defer, MỖI slide video một thẻ `<script>` | custom element `slide-video` (guard); nút `.slide__video-toggle`; `preload="none"` |
| countdown-timer.js | 3,158 | defer, countdown-timer | `countdown-timer` |
| site-header.js | 2,679 | defer, khi sticky | `site-header` |
| newsletter-popup.js | 2,127 | defer, trong section, khi `popup_visible` | `localStorage` `stf-newsletter-dismissed`, `stf-newsletter-subscribed`; không fetch |
| **footer-accordion** | — | — | **KHÔNG CÓ FILE** (N25) |

- JS tổng 11 file = 53,917 B wc. Eager mọi trang: overlay-dialog + cart-drawer + search-drawer = **10,707 B** (ngân sách 16 KB min+nén: CHƯA ĐO).
- CSS: `base.css` 20,998 B wc. Bundle `{% stylesheet %}` của `search-drawer.liquid` (9,491 B file, gồm CSS predictive) nạp mọi trang qua overlay-group; chưa đo bundle. Bundle slideshow chỉ nạp trang có slideshow; chưa đo.

## 8. Sections, blocks, templates
- **site-footer.liquid** (11,244 B; MỚI c070dae; section, group `footer`): `max_blocks` 4; `enabled_on` groups `footer`. Block `newsletter` (limit 1; heading, text, button_label, secondary_text; render `newsletter-form` inline :26), `links` (link_list `menu` default `footer`, collapse_on_mobile, show_menu_title; mobile dùng `<footer-accordion>` :66 — N25), `text` (heading, content, show_follow_on_shop). Đáy: copyright (`site_footer.copyright`), `site_footer.payment_methods`, `localization-form` (:107, :152), `social-icons` (:120). Setting: `show_social`, `show_payment_icons`, `show_powered_by`, `show_country_selector/name/flag`, `show_language_selector`. Scheme `settings.footer_color_scheme` (:2) → `color-{{ scheme }}` (:124). Preset có. Không `{% stylesheet %}`/`{% style %}`.
- **trust-icons.liquid** (9,258 B; MỚI c070dae): block `item` (`icon` select, `custom_icon` image_picker, `icon_width`/`icon_width_mobile` range 12–64 step 2 (27 bước, đạt ≥3), `heading`, `content`); `heading_style` select; `render 'icon'` (:52); scheme `footer_color_scheme` (:2). Preset 4 item. Không `{% stylesheet %}`.
- **footer-group.json** (1,354 B; MỚI; `type` footer): thứ tự `trust-icons` (4 item: Fast shipping, Customer service, Secure payment, item-1 mặc định) rồi `site-footer` (3 block: newsletter, links, text). Mẫu: `header-group.json`, `overlay-group.json`.
- **slideshow.liquid** (5,861 B; section): `slide_count = section.blocks.size | at_most: 5`; `render 'carousel'` hero (id `Slideshow-<section.id>`); `content_for 'blocks'` chứa `_slide-image` và `_slide-video` (riêng tư). `{%- style -%}` (nền) và `{%- stylesheet -%}` (nền, controls, track, `fit_screen` 100svh, `adapt` ratio slide 1). Setting: `accessibility_info`, `image_size`, `controls_position`, `autoplay`, `interval`, `image_priority` (slide 1 eager + high), `transparent_header`, `background`. Scheme dùng global `slideshow_color_scheme`. Preset 1. Không `section.index`.
- **_slide-image.liquid** (5,110 B; block, không `{% stylesheet %}`): render khi slide 1..5 (:22); `is_priority` = `image_priority` và slide 1 (:13) → LCP do setting; `render 'slide-frame'` (:26). Presets có.
- **_slide-video.liquid** (10,915 B; block riêng tư; `{% stylesheet %}` :139–202): `<slide-video>` + `<video preload="none" aria-hidden="true" tabindex="-1">`; `<source media="(max-width: 47.99em)">` (:101, N21); `<script src="slide-video.js" defer>` (:106, N20); nút pause/play; `render 'slide-frame'` (:123).
- **slide-frame.liquid** (12,108 B; snippet): slide root, media (picture; `loading` lazy trừ `priority`), link, overlay, content. `{%- style -%}` (:85–101) và `{%- stylesheet -%}` (:184–342). `scheme_id = settings.slideshow_color_scheme.id` (:37).
- **site-header.liquid** (18,179 B): nút giỏ :97–102 (`<a data-cart-drawer-trigger>` + `[data-cart-count]`); nút search :94–96; `.site-header__menu-label`, `.site-header__logo-text` dùng `text-transform: var(--stf-tt-menu, none)` (:184–201). Có `{% stylesheet %}` (:140) và `{%- style -%}` (:337).
- **snippets/menu-drawer.liquid** (20,813 B; `{% doc %}`; chỉ `{% stylesheet %}`): cấp 1 nav dùng `--stf-tt-menu`; panel `.menu-drawer--below` có `inset-block-start: var(--stf-md-top, 0)`.
- **cart-drawer.liquid** (7,066 B; group `custom.overlay`): `<cart-drawer id="CartDrawer">`; dialog `CartDrawer-Dialog`; form `CartDrawer-Form`; `#CartDrawer-Live`; `#CartDrawer-Footer`; `<template id="CartDrawer-CountTemplate">`.
- **search-drawer.liquid** (9,491 B; `custom.overlay`): `<search-drawer>`, `SearchDrawer-Message`, `SearchDrawer-Results`; dialog `SearchDrawer-Dialog`; featured (limit 4).
- **newsletter-popup.liquid** (7,534 B; đổi c070dae, từ 8,895 B; `custom.overlay`): `popup_visible`; form nay `render 'newsletter-form'` (:29, `variant` popup, `class_prefix` newsletter-popup); `#NewsletterPopup-Success`; `overlay-dialog` variant popup; `<script defer>` trong `if`. Chi tiết form (hidden `contact[tags]`, `contact[email]`, lỗi `aria-invalid`) nằm trong snippet `newsletter-form.liquid` (3,994 B; `{% form 'customer' %}` :39).
- **predictive-search.liquid** (5,057 B): fragment `/search/suggest`; KHÔNG `{% stylesheet %}` (CSS ở search-drawer.liquid).
- **main-search.liquid** (4,455 B), **main-cart.liquid** (3,649 B): template `search.json`, `cart.json` (section `main`).
- **countdown-timer.liquid** (14,438 B): `{% stylesheet %}`; không `section.index`.
- **announcement-bar.liquid** (11,017 B): `max_blocks: 5`; carousel `bar` + overlay modal.
- **header-group.json**: `countdown-timer` (`disabled: true`), `announcement-bar`, `site-header`. **overlay-group.json** (417 B): `cart-drawer`, `search-drawer`, `newsletter-popup`.
- **blocks/** (7): `button`, `header`, `header-button`, `header-text`, `text-link` (đều tracked); `_slide-image`, `_slide-video` (riêng tư).
- **home.liquid** (436 B): `"blocks": [{"type":"@theme"}]`. **templates/index.json** (6,046 B): section `slideshow` và section `main` (type `home`). Footer KHÔNG nằm trong template mà trong group.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (5,097 B; 170 dòng; đổi c070dae): MỚI `accessibility.skip_links_label`; MỚI `site_footer` {copyright `© {{ year }} - {{ shop }}`, payment_methods}; MỚI `social_icons` {facebook, instagram, youtube, tiktok, twitter, pinterest, snapchat, tumblr, vimeo}; còn `slideshow`, `carousel`, `cart_drawer`, `cart`, `site_header`, `search`, `search_drawer`, `predictive_search`, `main_search`, `newsletter_popup`.
- **en.default.schema.json** (29,804 B; 762 dòng; đổi c070dae): MỚI cấp 1 `footer_group`, `site_footer` (name, settings, blocks newsletter/links/text, preset), `trust_icons` (name, item); MỚI `settings.footer_color_scheme`; các mục cũ (`cart_drawer`, `overlay_group`, `newsletter_popup`, `main_cart`, `search_drawer`, `predictive_search`, `main_search`, `slideshow`, `slide`) giữ nguyên. Có `newsletter_popup.settings.image.info` "1000 x 1000px" (N16).
- Không lệch khóa giữa ngôn ngữ (một ngôn ngữ). Chưa đối chiếu từng khóa `t:` trong schema với locale (chỉ kiểm khóa cấp 1 và cấu trúc).

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ. Ghi nhận, không sửa.

**Mới ở c070dae (footer, ghi 2026-12-07):**
- N25. **P1** `sections/site-footer.liquid:66`: `<footer-accordion>` dùng cho mobile nhưng KHÔNG có asset `footer-accordion.js` và không có `customElements.define` trong `assets/` (đã Grep). Quy ước CLAUDE §7 (custom element trong `assets/`). Hệ quả: nội dung accordion mobile không có hành vi định nghĩa; kiểm lại khi task JS. Có thể cân nhắc thay bằng `<details>` thuần (đã có ở :67).
- N26. **P2** `site-footer.liquid`, `trust-icons.liquid`, `social-icons.liquid`, `newsletter-form.liquid`: không có `{% stylesheet %}` hay `{% style %}` ở c070dae. Không sai quy ước nếu CSS nằm task sau; ghi nợ để theo dõi (chưa có CSS footer thì không đo được bố cục/tương phản).
- N27. **P2** `site-footer.liquid:14`-:98: tiêu đề `sf_title` xuất hiện hai lần (:69 trong `<summary>` và :76), kiểm lại khi có CSS/JS accordion để tránh trùng heading đọc bởi trình đọc màn hình.
- N28. **P2** `layout/theme.liquid`: đã có `<nav aria-label>` quanh skip link (FIX-09) và `<footer>` bọc group; kiểm thứ tự landmark khi đo a11y (không đo ở lượt này).

**Mới ở 708ba39 (slideshow, menu uppercase):**
- N20. **P2** `blocks/_slide-video.liquid:106`: `<script src="slide-video.js" defer>` nằm TRONG mỗi slide video → N slide video = N thẻ script. Quy ước CLAUDE §7. Để chủ dự án quyết.
- N21. **P2** `blocks/_slide-video.liquid:101`: `<source media="(max-width: 47.99em)">` lệch breakpoint 48em của base.css (:191).
- N22. **P2** `snippets/slide-frame.liquid:85–101`: `{% style %}` phát một thẻ MỖI slide; ghi nợ đếm DOM.
- N23. **P2** `sections/slideshow.liquid` `image_size: adapt` và `image_priority` chưa đo LCP; đo ở mốc template.
- N24. **P2** `config/settings_schema.json` `slideshow_color_scheme`, `type_menu_uppercase`: có giá trị trong data; theo dõi.

**Đã có, còn mở:**
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSV `rounded` (FR-CFG-1); P1 announcement-bar token thô (FR-AB-3).
- N8. **P2** `cart-drawer.js` nạp mọi trang (4,145 B). N13. **P2** `search-drawer.js` + `overlay-dialog.js` + `cart-drawer.js` eager 10,707 B, chưa minify. N14. **P2** bundle CSS `search-drawer.liquid` nạp mọi trang.
- N9. **P2** hai bản sao `[data-cart-count]` (`cart-drawer.liquid`, `site-header.liquid:100`). N10. **P2** `cart-drawer-update.js` phụ thuộc id/class `CartDrawer-*`.
- N11. **P2** `snippets/search-result-card.liquid`: markup không có `{% stylesheet %}`. N12. **P2** `predictive-search.liquid`: CSS fragment nằm ở `search-drawer.liquid`.
- N16. **P2** `locales/en.default.schema.json` `newsletter_popup.settings.image.info` "1000 x 1000px" (:58) lệch khung 3:2 và `image_tag` 480×320 (`sections/newsletter-popup.liquid`). Còn đúng ở c070dae. N17. **P2** `newsletter-popup.liquid` đặt lại `--stf-tt-heading/body/button` ở `.newsletter-popup` (chưa kiểm lại sau khi tách form, xem Mục 11). N18. **P2** `docs/foundation-requests.md` FR-OD-3 lệch code. N19. **P2** `base.css:318` `scrollbar-gutter: stable` toàn cục (FR-NP-2).
- N2. **P2** `localization-form.liquid` toggle `command="show-modal"`, không JS dự phòng. N3. **P2** divider `color-mix(... 30% ...)` hard-code. N5. **P2** tổng DOM khi có drawer trên mọi trang chưa đo. N7. **P2** `cart-drawer.liquid` `theme-check-disable ValidScopedCSSClass`.
- P2 `base.css`: `!important` (457, 476, 481–483), `outline-offset: 2px` (467), `:has()` (515). Giá trị thô: `button.liquid:186`, `:204`; `css-variables.liquid` letter-spacing px; 7 biến `--stf-button-*` ngoài token-map.
- P2 `token-map.csv`: `--stf-breakpoint-*` không khai trong base.css; `--stf-size-600` trùng tên Figma. `layout/theme.liquid` thiếu `dir`, preload font, `text-style-presets` trong head.
- P2 `header-group.json`: đặt lại `expiration_date` trước khi bật countdown.

**Đã đóng (c070dae):** `layout/theme.liquid` đã có `{% sections 'footer-group' %}` và `sections/footer-group.json` đã có (trước đó P1 ở 708ba39). Đóng trước đó: N4, N6, N15; `.gitignore` chặn `tools/` (708ba39: đã sửa).

## 11. Không xác minh được
- `theme check`, `validate_theme` CHƯA CHẠY. Chưa render, chưa minify/gzip, chưa đo CLS/LCP slideshow hay footer.
- Các file `.json` có comment `/* … */` đầu file: không parse bằng JSON chuẩn; tính hợp lệ chỉ kiểm bằng theme check.
- Lần này KHÔNG đọc đầy đủ `site-footer.liquid`, `trust-icons.liquid`, `newsletter-form.liquid`, `social-icons.liquid` (chỉ Grep cấu trúc: render, schema, id, `stylesheet`). Khóa `t:` footer chưa đối chiếu với locale. Vị trí dòng `footer_color_scheme` trong schema chưa đo (ước ~:470 theo `slideshow_color_scheme` :463).
- N16, N17 chưa kiểm lại sau thay đổi `newsletter-popup.liquid` (chỉ xác nhận N16 còn ở schema).
- Số `"id"` của `settings_schema.json` (166 ở 708ba39) chưa đếm lại; `templates/` 29 file (26 `qa` gitignored).
- Chưa đọc chi tiết: từng khóa `t:slide.*`, `t:slideshow.*`; `templates/index.json` block con; `snippets/button.liquid`, `icon.liquid` (chỉ đọc đầu); `carousel-slider.js` nội dung; `slide-video.js` đọc đầu 1.5 KB.
- Chưa đo: bundle CSS theo trang; kích thước sau minify/gzip; DOM slideshow và footer.
- Chưa kiểm trình duyệt: drawer, search, slideshow, footer (accordion mobile, forced-colors, nhiều ngôn ngữ, mobile).

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (chỉ CSV; KHÔNG có `.xlsx` trong repo, nên không xác định được có cần xuất lại):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng dữ liệu (933 dòng wc) · tiêu đề cột: `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` (có BOM UTF-8) · cần xuất lại: chưa xác định.
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng dữ liệu (163 dòng wc) · tiêu đề cột: `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1,preset_2,preset_3,preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng; thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`, `slideshow_color_scheme`, `type_menu_uppercase`, `footer_color_scheme`).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`)** liên quan: `slideshow-liquid.md`, `_slide-image-liquid.md`, `_slide-video-liquid.md`, `slide-frame-liquid.md`, `slide-video-js.md`, `settings-data-json.md`, `settings-schema-json.md`, `en-default-json.md`, `en-default-schema-json.md`, `menu-drawer-liquid.md`, `site-header-liquid.md`, `overlay-group-json.md`, `impact-map.md`, `foundation-requests.md`, `base-css.md`, `carousel-liquid.md`. Chưa thấy tài liệu cho footer trong danh sách này (không kiểm lại thư mục).
- **Kế hoạch**: `docs/specs/slideshow.md`, `docs/plans/slideshow.md`, `docs/tasks/slideshow.md`; `docs/plans/fix-drawer-below.md`, `docs/tasks/fix-drawer-below.md`. Footer: chưa xác minh spec/plan/task trong lần này (nhánh hiện tại `feat/PRD-12b-site-footer-t01b-frame`).
- **Sổ**: `docs/progress.md`, `docs/handoff.md`.

## 13. Footer group (đã có khung ở c070dae)
- **Render**: `layout/theme.liquid` bọc `{% sections 'footer-group' %}` trong `<footer>`, đặt sau `<main>` và trước `overlay-group`.
- **File**: `sections/footer-group.json` (order: `trust-icons`, `site-footer`); `sections/site-footer.liquid`, `sections/trust-icons.liquid`; snippet `newsletter-form`, `social-icons`; dùng lại `icon`, `button`, `text-link`, `localization-form`, `overlay`.
- **Setting**: `footer_color_scheme` (global, MỚI); social dùng `social_*_link` có sẵn; link list `menu` (default `footer`) là setting của block `links`.
- **Chưa có**: CSS footer (N26), JS accordion (N25), tài liệu `docs/<tên>.md` cho footer (chưa xác minh), đo CLS/LCP/a11y footer.
