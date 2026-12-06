# Bản đồ codebase theme
Commit khảo sát: 139fc43 · Ngày: 2026-12-04 · Chế độ: CẬP NHẬT (từ 06a60bf) · Người lập: codebase-mapper
Byte: `wc -c` trên bản làm việc (CRLF). File không đổi giữ số cũ; base.css đo lại 20,940 wc (bảng cũ ghi 20,154 là blob, chênh do CRLF). Lần 139fc43: đo lại file PRD-10 (base.css 20,940; newsletter-popup.js 2,077; section 8,612).

## 0. Tóm tắt
- Có: skip link; header group (`countdown-timer` TẮT, `announcement-bar`, `site-header`); `menu-drawer`; `localization-form` (không JS); `overlay-group` (mọi trang) chứa `cart-drawer`, `search-drawer` và `newsletter-popup`; `main-cart` + `templates/cart.json`; `main-search` + `templates/search.json`; `predictive-search` (qua `/search/suggest`).
- Cart drawer (PRD-07) và search drawer (PRD-09, vào dev 06a60bf): hành vi có JS; search lazy-import `search-drawer-results.js` khi mở lần đầu.
- **CHỈ NHÁNH `feat/PRD-10-newsletter-popup-t05-i18n` (chưa merge dev, HEAD 139fc43):** `newsletter-popup` (section MỚI trong `overlay-group`, popup có form khách hàng, hẹn giờ, nhớ đóng 30 ngày); `base.css` thêm `html { scrollbar-gutter: stable }` (FR-NP-2, nền tảng); `overlay-dialog` đổi variant `popup`; khóa locale `newsletter_popup`.
- Thiếu: footer group, `dir`, preload font, `text-style-presets` trong `<head>`, `docs/knowledge/`, đo minify/gzip, `theme check` và `validate_theme` chưa chạy.
- Rủi ro lớn nhất: (1) JS eager mọi trang 10,707 B wc (overlay-dialog 4,317 + cart-drawer 4,145 + search-drawer 2,245), chưa minify, ngân sách 16 KB min+nén chưa đo; (2) `base.css` 20,940 B, vượt mềm 15 KB; (3) CSS của search-drawer (gồm cả predictive) nạp mọi trang qua overlay-group; (4) PRD-10 (chưa merge): JS newsletter 2,077 B thêm vào các trang có popup hiển thị, chưa minify.

## 1. Cấu trúc thư mục
| Thư mục | File | Byte (wc, tổng) | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 953 | `theme.liquid` |
| config/ | 2 | 76,142 | schema + data (data 25,023) |
| sections/ | 17 | 88,795 | `site-header` 17,932; `newsletter-popup` 8,612 (MỚI, PRD-10); `countdown-timer` 14,074; `search-drawer` 9,491; `announcement-bar` 10,727; `predictive-search` 5,057; `main-search` 4,455; `cart-drawer` 7,066; `main-cart` 3,649; 5 `qa-*` gitignored |
| blocks/ | 5 | 18,098 | button, header, header-button, header-text, text-link |
| snippets/ | 12 | 100,544 | Mục 6; mới `search-result-card` (1,314) |
| assets/ | 143 | 152,618 | 10 JS 49,495 (Mục 7, gồm `newsletter-popup.js` 2,077 MỚI); `base.css` 20,940; SVG |
| templates/ | 14 | 10,756 | `index`, `cart`, `search` (3 tracked); 11 `index.qa-*` gitignored |
| locales/ | 2 | 26,755 | một ngôn ngữ `en` |

## 2. layout/theme.liquid (953 B)
- `lang="{{ request.locale.iso_code }}"`, không `dir`.
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload; không thấy `text-style-presets`.
- `<body>`: skip link → `header-group` → `<main>` → `overlay-group` → script defer mọi trang: `overlay-dialog.js` → `cart-drawer.js` → `search-drawer.js` (MỚI).
- PRD-10 (chỉ nhánh chưa merge): `newsletter-popup.js` KHÔNG nạp từ layout; section tự `<script defer>` và chỉ trong `if popup_visible` (tắt khi `home_only` và không phải `index`; tắt khi `hide_for_customers` và có `customer`). `overlay-group` (mọi trang) render section này, nên gate nằm trong section.
- JS theo component: `carousel-slider.js` (module, count > 1); `site-header.js` (defer, `sticky`); `menu-drawer.js`, `countdown-timer.js` (defer). `cart-drawer-update.js` và `search-drawer-results.js` KHÔNG nạp từ layout (lazy).

## 3. assets/base.css (20,940 B wc; minify CHƯA ĐO)
- Mục tiêu mềm 15 KB: vượt ~5,9 KB (chủ dự án quyết).
- Mục lục (dòng, đo lại 139fc43): Token gốc 14 · Token theme 105 · Grid 185 · Type scale 205 · Font 248 · Màu cố định 254 · Scheme 286 · Reset 295 · Skip link ~498 · Wrapper header 512 · Kiểu chữ 518.
- `@media`: 48em (768px) dòng 191; 75em (1200px) dòng 198; reduced-motion 472. Không `@layer`, `:where`, `@container`. Z-index: header 100 · dropdown 200 · overlay 300 · skip 400.
- Vi phạm: `!important` 455, 474, 479–481; `2px` outline-offset 465; hex trong token; `:has()` 513.

**Reset có sẵn (selector → khai báo):**
- `*, ::before, ::after` → box-sizing:border-box · `*` → margin:0
- `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg)
- `html` → text-size-adjust:100%; **scrollbar-gutter:stable** (MỚI nhánh PRD-10, FR-NP-2: thanh cuộn luôn chừa chỗ, trang ngắn mất 15 px bên phải trên thanh cuộn cổ điển)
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
- `[hidden]` → display:none !important · `hr` → border:0; border-top:var(--stf-border-thin) solid var(--stf-scheme-border)
- `:focus-visible` → outline:var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset:2px
- `[tabindex='-1']…:focus` (trừ a, button, input…) → outline:none
- reduced-motion → scroll-behavior:auto; animation/transition 0.01ms !important (trừ data-motion='essential')
- `a` → color:var(--stf-scheme-accent)
- Kiểu chữ: `body` → ff-body, fw-regular, fs-base; `b, strong` → fw-bold; `code, kbd, samp, pre` → ff-code; `blockquote` → ff-quote.

## 4. Biến và preset chữ (không đổi)
- **css-variables.liquid** (`{% style %}`, 16,402 B): `--stf-ff-*` (gồm `--stf-ff-menu`), `@font-face` 300–700 swap; `--stf-scale-*`, `--stf-tt-*`, `--stf-lh-*`, `--stf-ls-*`; bo góc `input/block/card/badge-radius-factor` RỖNG (K1); `--stf-button-*`; ~30 biến mỗi scheme. Search drawer dùng `--stf-size-*` (ví dụ `--stf-size-36`, `--stf-size-44`, `--stf-size-4`) đã khai ở token.
- **text-style-presets.liquid** (8,491 B): 40 biến fw+ls theo `theme_style` (2, 3, 4; khác = 1). P4 trùng P1 (K2).

## 5. config
- **settings_schema.json** (wc tổng config trừ data ≈ 51,119; 165 setting, không trùng id): 17 nhóm, 26 `color_schemes`. Không đổi từ c11a4f1. Scheme toàn cục: `header_color_scheme` (scheme-1), `announcement_color_scheme` (scheme-3), `countdown_color_scheme` (scheme-2).
- **newsletter-popup** (MỚI, PRD-10, trong section): `color_scheme`, `delay` (range 0–30 bước 1, mặc định 5, đơn vị s), `home_only` (true), `hide_for_customers` (true), `show_once` (true), `image` (image_picker), `heading`, `text`, `button_label`, `secondary_text`; header `behavior_header`, `content_header`. Không setting toàn cục mới.
- Cart: `cart_note`, `cart_empty_message`, `cart_empty_button_label`, `cart_empty_button_link`. Search drawer KHÔNG có setting toàn cục; setting nằm trong section (Mục 8).
- **site-header**: `sticky`, `mobile_layout`, `desktop_layout`, `logo*`, `icon_size` (12–24), `show_country_*`, `show_language_selector`, `transparent_*`. Range ≥ 3 bước. **countdown-timer**, **announcement-bar**: xem file.
- **settings_data.json** (25,023 B): radius rounded; `theme_style` "1"; heading `abril_fatface_n4`; body `dm_sans_n4`; header scheme-1; announcement scheme-3; countdown scheme-2. scheme-1 #ffffff, scheme-2 #111111, scheme-3 nền #785c43.

## 6. Snippets (12 file)
| Tên | Tham số chính | stylesheet | Nơi gọi |
|---|---|---|---|
| button | tag, href, type, label, style, icon, form_id, name, class, accessible_label | Có | blocks/button; countdown-timer:86; cart-drawer; main-cart; main-search (submit); newsletter-popup:63 (MỚI) |
| icon | name, class; SVG inline `assets/<name>.svg` (có `search`, `cart`, `close`) | Có | button; site-header (:40, :92, :95, :98); menu-drawer; countdown-timer; localization-form; cart-line-item; quantity-input; carousel; announcement-bar; search-drawer |
| text-link | href, label, underline | Có | blocks/text-link; countdown-timer |
| css-variables | biến động, font-face | Không (`{% style %}`) | layout |
| text-style-presets | 4 bộ fw/ls | Không | css-variables |
| carousel | `id`*, `label`*, `slides`*, `count`*, `variant` hero\|bar, `controls_position`, `autoplay`, `interval`, `show_dots`, `class` | Có (không Liquid) | announcement-bar; qa-carousel |
| overlay-dialog | `id`*, `title`*, `variant` drawer-end\|drawer-start\|modal\|popup, `title_hidden`, `content`, `footer`, **`header` (MỚI: HTML chèn giữa tiêu đề và nút đóng; blank = không đổi markup)**, `scheme`, `class` | Có (không Liquid) | announcement-bar; menu-drawer; localization-form; cart-drawer; search-drawer (`header`, `content`); newsletter-popup (`variant` popup, MỚI; `--stf-od-pad` 48, bỏ padding đáy header ở popup, body padding-top 24); qa-overlay-dialog ×6 |
| menu-drawer | `section_id`, `menu`, `secondary_menu`, `account_menu`, `show_arrow`, `drawer_style`, `logo`, `shop_name`, `show_country_*` | Có (không Liquid) | site-header:110 |
| localization-form | `part`* (`toggle`\|`dialog`), `section_id`*, `location`, `always_visible`, `show_*` | Có (không Liquid) | site-header:81, :127; menu-drawer:164 |
| cart-line-item | `item`*, `index`*, `id_prefix`, `stepper`; ảnh 88 px lazy `alt=""`; lỗi `role="alert"` | Có (không Liquid) | cart-drawer:30; main-cart:24; đệ quy :12 |
| quantity-input | `quantity`*, `product_title`*, `key`*, `id_prefix`, `stepper`, `min`, `max`, `error_id`; `name="updates[]"` | Có (không Liquid) | cart-line-item:50 |
| search-result-card (MỚI) | `product` (dùng trong `{% doc %}`), `loading` (mặc định lazy); `<li class="search-result-card">`, ảnh 4:5 `image_tag` 255×318, `alt=""`, `sizes` '(min-width: 600px) 255px, 50vw' | KHÔNG (CSS nằm ở section gọi, xem Bất thường N11) | search-drawer:52; main-search:38; predictive-search:51 |

`*` = bắt buộc. Đã kiểm: không Liquid trong `{% stylesheet %}`; mỗi file tối đa một thẻ.

## 7. Assets JS/CSS và ngân sách
| File | Byte wc | Nạp | Ghi chú |
|---|---|---|---|
| overlay-dialog.js | 4,317 | defer, layout (MỌI trang) | không custom element |
| cart-drawer.js | 4,145 | defer, layout (MỌI trang) | `cart-drawer`; `import()` lười; `cart:refresh` |
| search-drawer.js (MỚI) | 2,245 | defer, layout (MỌI trang) | custom element `search-drawer` (guard `customElements.get`); trigger `[data-search-drawer-trigger]` (site-header:94); click/Space; mở `overlay-dialog` `SearchDrawer-Dialog`; `import(data-results-src)` lần mở đầu, lỗi nuốt, không thử lại |
| search-drawer-results.js (MỚI) | 5,020 | ES module, lazy khi mở lần đầu | `attach(el, signal)`; input → fetch `/search/suggest`; `aria-live`; không `customElements.define` |
| cart-drawer-update.js | 11,781 | ES module, khi mở hoặc `cart:refresh` | `attach(el, signal)`; `/cart/change.js`, `/cart/update.js` |
| carousel-slider.js | 8,519 | module, count > 1 | `carousel-slider` |
| menu-drawer.js | 5,554 | defer, trong menu-drawer | `menu-drawer`, có guard |
| countdown-timer.js | 3,158 | defer, countdown-timer | `countdown-timer`, có guard |
| site-header.js | 2,679 | defer, khi `sticky` | `site-header` |
| newsletter-popup.js (MỚI, PRD-10) | 2,077 | defer, trong section, chỉ khi `popup_visible` | custom element `newsletter-popup` (guard); `localStorage`: `stf-newsletter-dismissed` (hạn = ms + 30 ngày, khi đóng và `show_once`), `stf-newsletter-subscribed` (=1 khi thành công); không fetch; hẹn `delay`, chờ `load`; `shopify:section:select/deselect` trong design mode |
- **JS thô 49,495 B (10 file, wc; CHƯA MINIFY; gồm newsletter-popup 2,077 MỚI, chỉ nạp trang có popup).** Eager mọi trang: overlay-dialog + cart-drawer + search-drawer = **10,707 B** (c11a4f1: 8,462, tăng 2,245 B ≈ +27%). Lazy: cart-drawer-update 11,781 + search-drawer-results 5,020. Ngân sách 16 KB min+nén: CHƯA ĐO.
- CSS: `base.css` 20,940 B wc; chưa đo min. Bundle `{% stylesheet %}` của `search-drawer.liquid` (9,491 B file, một thẻ, gồm CSS predictive) nạp mọi trang qua overlay-group; chưa đo kích thước bundle.

## 8. Sections, blocks, templates
- **site-header.liquid** (17,932 B wc): nút giỏ :97–102 là `<a href=routes.cart_url data-cart-drawer-trigger>` + bong bóng `[data-cart-count]` (:100); nút search :94–96 là `<a href=routes.search_url data-search-drawer-trigger aria-label>` + icon `search` (link vẫn là /search khi không có JS); `localization_always_visible` (:22–25).
- **cart-drawer.liquid** (7,066 B; group `custom.overlay`; `settings: []`): `<cart-drawer id="CartDrawer">`; dialog `CartDrawer-Dialog` (overlay-dialog drawer-end); form `CartDrawer-Form`; `#CartDrawer-Live`; `#CartDrawer-Footer`; `<template id="CartDrawer-CountTemplate">` chứa `[data-cart-count]`.
- **search-drawer.liquid** (9,491 B; group `custom.overlay`; MỚI): `<search-drawer>` chứa form (input, icon `search`), `SearchDrawer-Message` (`hidden`), `SearchDrawer-Results`; dialog `SearchDrawer-Dialog` (overlay-dialog drawer-end, `title_hidden`, `header: drawer_header`); khối featured (`featured_list limit: 4`, cards). Schema: `color_scheme`, `empty_header` (header), `popular_searches_title` (inline_richtext), `popular_searches_menu` (link_list), `featured_products_title` (inline_richtext), `featured_products` (product_list). Một `{% stylesheet %}`; không `{% style %}`; không `section.index`.
- **newsletter-popup.liquid** (8,612 B; MỚI, PRD-10; group `custom.overlay`): `popup_visible` (xem Mục 2); `{% form 'customer' %}` `NewsletterPopup-Form` (hidden `contact[tags]`=newsletter, `contact[email]`); lỗi `#NewsletterPopup-Error` + `aria-invalid`; thành công `#NewsletterPopup-Success` (dialog mở sẵn); `overlay-dialog` variant popup, id `NewsletterPopup`; ảnh `image_tag` 480×320, `loading: lazy`, `widths` 480/720/960; `<script defer>` trong `if`. Một `{% stylesheet %}` (không Liquid), không `{% style %}`, không `presets`, không `section.index`. Lưu ý Mục 10 (N16, N17).
- **predictive-search.liquid** (5,057 B; MỚI): fragment qua `/search/suggest?section_id=predictive-search`; tabs (products, collections, pages), `results_count`; dùng `search-result-card`. KHÔNG có `{% stylesheet %}` (CSS ở search-drawer.liquid); có cặp disable/enable theme-check quanh markup (comment :83).
- **main-search.liquid** (4,455 B; MỚI): template `search.json` (section `main`); form (button submit), kết quả `search-result-card`, phân trang (`pagination_label`, previous/next, `page_status`); một `{% stylesheet %}`.
- **overlay-group.json** (MỚI thêm `newsletter-popup`): type `custom.overlay`, name `t:overlay_group.name` (đã sửa, N15 đóng); sections `cart-drawer`, `search-drawer`, `newsletter-popup` (settings {}), `order` ["cart-drawer", "search-drawer", "newsletter-popup"].
- **main-cart.liquid** (3,649 B): h1, form `CartPage-Form`, ghi chú, Update, checkout. **templates/cart.json**: section `main` = `main-cart`.
- **countdown-timer.liquid** (14,074 B): `expiration_date` → epoch bằng filter `date`; `{% stylesheet %}` không Liquid; không `section.index`.
- **header-group.json**: `countdown-timer` (`disabled: true`), `announcement-bar`, `site-header`. **announcement-bar.liquid**: `max_blocks: 5`; carousel `bar` + overlay modal.
- **home.liquid**: `"blocks": [{"type":"@theme"}]`. **blocks/** (5): button; header (header-text, header-button); header-text; header-button; text-link. **templates/index.json**: `header`, `text_link_6k7JkQ`, `button_mGUmX7`.

## 9. Locales
- **en.default.json** (4,502 B wc; MỚI `newsletter_popup`: 7 khóa title_fallback, email_label, email_placeholder, button_fallback, success, error_email, error_generic, đều được `newsletter-popup.liquid` gọi; đầu file là comment `/* … auto-generated */` của Shopify, bình thường): khối cũ `cart_drawer`, `cart`, `site_header` (có `search`); `search` (title, input_label, placeholder, submit, no_results, drawer_form_label, page_form_label), `search_drawer` (loading, error), `predictive_search` (tabs_label, products, collections, pages, results_count one/other), `main_search` (results_count one/other, pagination_label, previous, next, page_status).
- **en.default.schema.json** (22,253 B wc; 559 dòng): cấp 1 `cart_drawer` (name; `group_name` đã bỏ), MỚI `overlay_group` (name), MỚI `newsletter_popup` (name; settings: color_scheme, behavior_header, delay, home_only, hide_for_customers, show_once, content_header, image, heading, text, button_label, secondary_text), `main_cart` (name), `search_drawer` (name; settings: color_scheme, empty_header, popular_searches_title, popular_searches_menu, featured_products_title, featured_products), `predictive_search` (name), `main_search` (name). Tên đúng quy ước `en.default.schema.json`. JSON hợp lệ (đã kiểm ở 06a60bf; chưa kiểm lại sau 139fc43).
- Một ngôn ngữ, không lệch khóa. Chưa đối chiếu từng khóa `search.*` với nơi dùng (xem Mục 11).

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 139fc43 (chỉ nhánh PRD-10, chưa merge dev):**
- N16. **P2** `locales/en.default.schema.json` `newsletter_popup.settings.image.info` ghi "1000 x 1000px .jpg recommended", nhưng `sections/newsletter-popup.liquid` :152–155 khung `aspect-ratio: 3 / 2` + `object-fit: cover` và `image_tag` 480×320. Hướng dẫn lệch khung hiển thị.
- N17. **P2** `sections/newsletter-popup.liquid` :136–138: block đặt lại token `--stf-tt-heading/body/button` ở `.newsletter-popup` (đụng biến tầng 2a, chưa có token uppercase). :192 là chú thích FR-CD-6 chờ token: ghi nợ. Cần chủ dự án xác nhận cách này.
- N18. **P2** `docs/foundation-requests.md` :31 (FR-OD-3) còn ghi "snippet overlay-dialog ĐÃ tự áp scrollbar-gutter", nhưng nhánh PRD-10 đã xóa luật đó khỏi `snippets/overlay-dialog.liquid` (chuyển sang `base.css` :316, FR-NP-2). Tài liệu nền tảng lệch code.
- N19. **P2** `assets/base.css` :316 (file nền tảng, mục 4): `scrollbar-gutter: stable` áp toàn cục theo FR-NP-2 (người dùng chọn "B" 2026-12-03). Đánh đổi đã ghi: trang ngắn có thanh cuộn cổ điển mất 15 px bên phải. Merge dev kéo thay đổi này vào mọi trang.

**Mới ở 06a60bf:**
- N11. **P2** `snippets/search-result-card.liquid`: snippet render markup nhưng KHÔNG có `{% stylesheet %}` (classes `search-result-card__*` styled ở section gọi). Lệch quy ước "snippet render markup thì snippet sở hữu CSS" (CLAUDE.md mục 3, tầng 3).
- N12. **P2** `sections/predictive-search.liquid` :83 và `sections/search-drawer.liquid` :154: CSS của fragment predictive nằm trong section khác (phụ thuộc chéo). Đổi `search-drawer` có thể làm hỏng `/search/suggest`. Ghi nợ hoặc chuyển vào tầng 3.
- N13. **P2** `layout/theme.liquid` :24: `search-drawer.js` nạp mọi trang (2,245 B) cùng `overlay-dialog.js` và `cart-drawer.js`: eager 10,707 B, chưa minify. Cùng vấn đề N8. Chủ dự án quyết.
- N14. **P2** `sections/search-drawer.liquid` (bundle `{% stylesheet %}`) nạp mọi trang vì nằm trong `overlay-group` (mọi trang). Chưa đo kích thước.

**Từ c11a4f1 (còn mở):**
- N8. **P2** `cart-drawer.js` nạp MỌI trang (4,145 B) dù drawer chỉ cần khi có trigger. Chủ dự án quyết.
- N9. **P2** `cart-drawer.liquid` :79–87 và `site-header.liquid` :100: hai bản sao `[data-cart-count]`; `cart-drawer-update.js` thay bong bóng bằng bản sao. Đổi phải đồng bộ (docs/impact-map.md).
- N10. **P2** `cart-drawer-update.js`: phụ thuộc id `CartDrawer-*`, `CartLine-Error-<key>`, class `cart-drawer__content`, `cart-line-item__media`; đổi tên là lỗi im lặng.
- N2. **P2** `localization-form.liquid` toggle: `command="show-modal"`, không JS dự phòng; chưa kiểm trình duyệt. N3. **P2** divider `color-mix(... 30% ...)` hard-code.
- N5. **P2** tổng DOM khi có drawer trên mọi trang chưa đo. N7. **P2** `cart-drawer.liquid` `theme-check-disable ValidScopedCSSClass` che `site-header__cart-count`.
- P1 `theme-settings.csv` `bien_css`: 87/162 dòng `#NAME?`; P1 radius default `square` lệch CSV `rounded` (FR-CFG-1); P1 `layout/theme.liquid` thiếu footer-group; P1 announcement-bar token thô (FR-AB-3).
- P2 `overlay-dialog.js` không custom element, nạp mọi trang; `.gitignore` `/tools` chặn cả `tools/`.
- P2 `base.css`: `!important` (455, 474, 479–481), `2px` outline-offset (465), `:has()` (513). Giá trị thô: `button.liquid:186`, `:204`; `css-variables.liquid` letter-spacing px (~221, 227, 247); 7 biến `--stf-button-*` (~279–285) ngoài token-map.
- P2 `token-map.csv`: `--stf-breakpoint-*` không khai trong base.css; thiếu `--stf-color-divider`. `layout/theme.liquid` thiếu `dir`, preload font. Announcement-bar: `--stf-scheme-border` thay `#EBEBEB`; media `47.99em` lệch `48em`.
- P2 `--stf-size-600` (600 px) trùng tên Figma size-600 (24 px); `header-group.json` cần đặt lại `expiration_date` trước khi bật.

**Đã đóng:** N4, N6, N15 (139fc43: group đổi sang `overlay_group.name`).

## 11. Không xác minh được
- Chưa render, chưa minify/gzip. `theme check`, `validate_theme` CHƯA CHẠY.
- PRD-10 (139fc43): newsletter-popup chưa render, chưa đo CLS (đo ở perf-auditor, `tools/qa/newsletter-popup-t04-cls.cjs`); chưa kiểm 7 khóa `newsletter_popup.*` có khớp schema và `settings_data` (không có); chưa parse lại `en.default.schema.json` sau sửa; `docs/knowledge/` không có.
- Chưa kiểm trình duyệt: mở/đóng search drawer (focus trả về link, Esc), gõ tìm và trạng thái loading/lỗi, mở/đóng cart drawer, cộng/trừ số lượng, lỗi 422, N2; cờ Markets; nhiều ngôn ngữ; mobile, forced-colors.
- Chưa đối chiếu từng khóa `search.*`, `predictive_search.*`, `main_search.*` với nơi dùng (chỉ kiểm JSON schema và tên khóa cấp 1).
- Chưa đọc chi tiết `snippets/button.liquid`, `icon.liquid`, và `search-drawer.liquid` :1–60 (đã đọc cấu trúc qua grep). Đo kích thước bundle CSS per-page: không đo.
- `templates/search.json` chỉ đọc (124 B). `templates/index.qa-*.json` gitignored, không đọc.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (không đổi từ c11a4f1): `token-map.csv` 2026-11-29, 259,275 B, 932 dòng, cần xuất lại: chưa xác định · `theme-settings.csv` 2026-11-29, 33,516 B, 162 dòng, CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng); thiếu `show_country_*`, `show_language_selector`, `countdown_color_scheme`.
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Nhánh PRD-10 (chưa merge dev):** `docs/specs/newsletter-popup.md`, `docs/plans/newsletter-popup.md`, `docs/tasks/newsletter-popup.md` (đã có trên nhánh); `docs/foundation-requests.md` +24 dòng (FR-NP-2).
- **Tài liệu theme mới (06a60bf):** `docs/search-drawer-liquid.md`, `search-drawer-js.md`, `search-drawer-results-js.md`, `main-search-liquid.md`, `predictive-search-liquid.md`, `search-result-card-liquid.md`, `search-json.md`; cập nhật `overlay-dialog-liquid.md`, `overlay-group-json.md`, `theme-liquid.md`, `en-default-json.md`, `en-default-schema-json.md`. Kế hoạch: `docs/specs/search-drawer.md`, `docs/plans/search-drawer.md`, `docs/tasks/search-drawer.md`. Chung: `docs/impact-map.md`, `docs/foundation-requests.md`, `docs/cart-*.md`, `docs/main-cart-liquid.md`, `docs/quantity-input-liquid.md`.
