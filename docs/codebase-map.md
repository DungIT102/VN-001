# Bản đồ codebase theme
Commit khảo sát: 194a119 · Ngày: 2026-12-14 · Chế độ: CẬP NHẬT (từ 07575a7) · Người lập: codebase-mapper

Lượt này đọc lại 10 file đổi 07575a7..194a119 (PRD-17c) và đo lại thư mục. base.css, css-variables, text-style-presets, config, layout không đổi: giữ số cũ.

## 0. Tóm tắt
- **Có:** collection, list collections, search, drawers, overlay-dialog, product card, quick view (nạp lười), header block.
- **Product (17a–17c):** `templates/product.json` → `sections/main-product.liquid`, 4 static block: `_product-media`, `_product-info`, `_product-variant-picker`, `_product-buy-buttons` (MỚI 17c: form mua, wallet).
- **JS product:** `main-product-loader.js` (nạp lúc tải) → `main-product.js` (lười) → `product-form.js` (lười, dùng chung quick view và product).
- **Rủi ro lớn nhất:** JS lúc tải product chưa đo lại gzip sau 17c (sổ cũ 7,020 B, trần 16,000). LCP, CLS, Lighthouse chưa đo sau 17c.
- `snippets/carousel.liquid` 19,926 B sát 20 KB; tràn dot ở 320 px (N65).

## 1. Cấu trúc thư mục (đo 2026-12-14)
| Thư mục | Số file | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | không đổi |
| config/ | 2 | 77,220 | không đổi |
| sections/ | 30 | 181,366 | `main-product` 3,086 B; gồm `qa-*` gitignored |
| blocks/ | 12 | 61,116 | MỚI `_product-buy-buttons` 2,290 B |
| snippets/ | 23 | 239,457 | `product-form` 15,888 B (trước 5,379) |
| assets/ | 150 | 188,172 | JS product: loader 60 dòng, host 84, form 123 |
| templates/ | 49 | 60,714 | gồm fixture `*.qa*` (gitignored) |
| locales/ | 2 | 45,156 | `en.default.json` 275 dòng; schema 943 dòng |

## 2. layout/theme.liquid (1,100 B, không đổi)
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- Product: loader là `<script type="module">` trong `sections/main-product.liquid:35`, không điều kiện (xem N68).

## 3. assets/base.css (20,998 B, không đổi; vượt mềm 15 KB ~6,0 KB; minify CHƯA ĐO)
- Mục lục (dòng): Token 14/105 · Grid 185 · Type 205 · Font 248 · Màu 254 · Scheme 288 · Reset 297 · Visually-hidden 487 · Skip 500 · Header 514 · Kiểu chữ 520 · Heading 532.
- Tiện ích: `.visually-hidden`, `.skip-link`, `.heading-*`, `.body-*`, `.display-*`. Không `@layer`, `:where`, `@container`. `@media` 48em (191), 75em (198), reduced-motion (474).
- Vi phạm: `!important` 457, 476, 481–483; `outline-offset: 2px` 467; `:has()` 515; hex trong token. Chưa khai: `--stf-opacity-60`, `--stf-measure-narrow`, `--stf-breakpoint-*`.

**Reset có sẵn (selector → khai báo):**
- `*` → box-sizing:border-box; margin:0 · `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg) · `html` → text-size-adjust:100%; scrollbar-gutter:stable · `body` → min-height:100dvh
- `img, picture, video, canvas` → display:block; max-width:100% · `img, video` → height:auto · `iframe` → max-width:100% · `svg` → inline-block; vertical-align:middle
- `input, button, textarea, select` → font:inherit; color:inherit; letter-spacing:inherit · `button` → cursor:pointer; background:none; border:0; padding:0 · `button:disabled` → cursor:not-allowed
- `textarea` → resize:vertical · `input, textarea, select` → color:var(--stf-input-text); background-color:var(--stf-input-bg) · `::placeholder` → color:var(--stf-scheme-text-secondary)
- `p` → overflow-wrap:break-word; text-wrap:pretty · `h1–h6` → overflow-wrap:break-word; text-wrap:balance
- `ul[role=list], ol[role=list]` → list-style:none; padding:0 · `table` → border-collapse:collapse; border-spacing:0 · `fieldset` → border:0; padding:0; min-width:0
- `pre` → overflow-x:auto · `summary` → cursor:pointer · `sub, sup` → 75%, vertical-align · `hr` → border:0; border-top:var(--stf-border-thin) solid var(--stf-scheme-border)
- `[hidden]:not([hidden='until-found'])` → display:none !important
- `:focus-visible` → outline:var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset:2px · `[tabindex='-1']:focus` (trừ a, button, input…) → outline:none
- reduced-motion → scroll-behavior:auto !important; animation/transition 0.01ms !important (trừ data-motion='essential')
- `a` → color:var(--stf-scheme-accent) · `body` → ff-body, fw-regular, fs-base · `b, strong` → fw-bold · `code, kbd, samp, pre` → ff-code · `blockquote` → ff-quote

## 4. Biến và preset chữ (không đổi)
- **css-variables.liquid** (16,759 B, không `{% doc %}`): font, scale/tt/lh/ls, `--stf-button-*`, ~30 biến mỗi scheme, `--stf-badge-preorder-bg/-text` (:295–296).
- **text-style-presets.liquid** (8,580 B, không `{% doc %}`): 40 biến fw+ls theo `theme_style`.
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`, `--stf-carousel-thumb-max`. Product dùng `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-*`, `--stf-size-*`, `--stf-bh`, `--stf-button-*`: CHƯA đối chiếu (§11).

## 5. config (không đổi)
- **settings_schema.json** (51,320 B; 17 nhóm; 144 id, không trùng). Scheme toàn cục: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`.
- **product_cards** (23 id; `card_color_scheme` :1295, `card_image_ratio` :1305), **product_badges**: `badge_preorder_show` KHÔNG ai đọc (N54). `card_quick_add_icon`, `card_quick_view_icon` CHƯA đọc.
- **settings_data.json** (25,900 B): footer/slideshow/countdown scheme-2; header scheme-1; announcement scheme-3; radius `rounded`; heading `abril_fatface_n4`; body `dm_sans_n4`.

## 6. Snippets (23 file; mọi file có nơi gọi)
| Tên | Byte | stylesheet | Nơi gọi (dòng) |
|---|---|---|---|
| button | 7,285 | Có | countdown, cart-drawer, main-cart, search, newsletter |
| icon | 1,213 | Có | nhiều; `_product-media:103` |
| carousel | 19,926 | Có + module script :130 | `_product-media:84,:110`; quick-view:58; announcement-bar:67; slideshow:27 |
| overlay-dialog | 7,652 | Có | 9 nơi, gồm `_product-media:122`, main-collection:260 |
| quick-view-dialog | 2,192 | Không | main-collection:209 |
| product-form | 15,888 | Có | `_product-buy-buttons:20` (MỚI); `sections/quick-view.liquid:87` |
| product-price | 1,853 | Có | quick-view:77; `_product-info` |
| variant-options | 8,508 | Có (`style="…"` động :65, N61) | quick-view:80; `_product-variant-picker` |
| product-card | 47,386 | Có | main-collection:197; qa-product-card (fixture) |
| product-card-sizes | 7,983 | Có | product-card:338 |
| quantity-input | 4,761 | Có | cart-line-item:50; product-form:71,121 (`mark_min` MỚI) |
| facet-filters | 15,172 | Có | main-collection:240 |
| pagination | 4,089 | Có | main-list-collections:33; main-collection:214 |
| localization-form | 14,134 | Có | site-header, menu-drawer, site-footer |
| menu-drawer | 22,799 | Có | site-header |
| cart-line-item | 6,773 | Có | cart-drawer, main-cart |
| newsletter-form | 7,198 | Có | newsletter-popup, site-footer |
| slide-frame | 12,632 | Có + style | `_slide-image`, `_slide-video` |
| text-link, social-icons | 3,419, 1,941 | Có | blocks; site-footer |
| css-variables, text-style-presets | 16,759, 8,580 | style / Không | layout head |
| search-result-card | 1,314 | Không (N11) | search, predictive-search |

Tham số: đọc `{% doc %}` từng snippet. Dòng gọi của `product-form`, `quantity-input`, `product-card` đo 12-14; còn lại là sổ cũ.

## 7. Assets JS và ngân sách
Raw đo hôm nay. Gzip là số cũ, CHƯA đo lại (`js-size.cjs` không chạy).
- **main-product-loader.js** (3,094 B, 60 dòng; module, eager trong `main-product`): nghe `pointerdown`/`focusin`/`change` trong `picker`/`buy`; `import()` một lần `main-product.js` từ `data-src`; giữ và replay change, bấm +/- cuối, submit đầu. Gzip cũ 312 B.
- **main-product.js** (4,527 B, 84 dòng; lười): `await import()` `product-form.js` (`data-product-form-src`); nạp `product-card.js` (`data-product-card-src`) khi thiếu `window.productCardQuickAdd`; bind `[data-main-product]`; swap `info`/`picker`/`buy` (`buy` tùy chọn); `?variant=`; đổi slide gallery. Gzip cũ 924 B.
- **quick-view.js** (6,302 B, 149 dòng; lười): `loadForm()` import `data-product-form-src`. ~1,224 B gzip (sổ 17b).
- **product-form.js** (6,427 B, 123 dòng; chỉ qua `import`): 1 bản module/trang. Hợp đồng: `bindProductForm(scope, {signal, sectionUrl, render, say, opener, onAdded})`, export `fetchHtml`, sự kiện `product-form:variant-change` (`{variantId}`). Gzip cũ 1,050 B.
- **product-card.js** (8,019 B, 130 dòng; `defer`, mỗi card có icon/zone/swatch): `if (!window.productCardQuickAdd)` gán global (:14). **carousel-slider.js** (9,499 B). **cart-drawer-update.js** (12,210 B): query lớp component khác (§10).
- **Ngân sách JS lúc tải product:** sổ cũ 7,020 B gzip (6,708 `main-product-t06.json` + 312 loader). Sau 17c CHƯA đo. Trần 16,000 gzip. Eager mọi trang gzip cũ 2,118 B; trang có card 3,349 B.

## 8. Sections, blocks, templates
- **`sections/main-product.liquid`** (3,086 B, 101 dòng): `enabled_on` product; setting `color_scheme`. Preset 4 static block: `media`, `info`, `picker`, `buy-buttons`. Grid ≥ 48em `47% minmax(0,1fr)` (:56). Data: `data-product-form-src` (:13), `data-product-card-src` (:14), `data-src` (:15); `role=status` (:21–29). Loader :35.
- **`blocks/_product-buy-buttons.liquid`** (2,290 B, 64 dòng; `_`; MỚI 17c): `{% doc %}`, không `{% stylesheet %}`. Root `data-product-region="buy"` (:18). Gọi `render 'product-form'` (:20) với `use_payment_button`, `show_variant_fallback`, `form_id: ProductForm-<section.id>`. Setting: `show_quantity`, `show_dynamic_checkout`, `show_gift_card_recipient` (đều true). Nhãn: `locales/en.default.schema.json` ns `product_buy_buttons` (:41).
- **`blocks/_product-variant-picker.liquid`** (1,446 B, 43 dòng; `_`; ĐỔI 17c): không còn `{% stylesheet %}` và không còn `<noscript>` select (chuyển sang `snippets/product-form.liquid`). Root `data-product-region="picker"`, `data-variant-id`, `data-featured-media-id` (:20–22). Render `variant-options` (`variant: 'pdp'`).
- **`blocks/_product-media.liquid`** (13,266 B, 298 dòng; `_`): setting `show_thumbnails`, `enable_zoom`. Ảnh đầu là LCP dự kiến. `sizes` 47vw `:33` (N63).
- **`blocks/_product-info.liquid`** (2,700 B, 73 dòng; `_`): vendor, `h1`, giá qua `product-price`. Root `data-product-region="info"`.
- **`blocks/header.liquid`** (4,383 B, 150 dòng; theme block): xem §13.
- **Khác:** `sections/quick-view.liquid` (8,106 B; sổ cũ); main-collection; collection-banner; slideshow; `_slide-image` (LCP theo `image_priority`); site-header/footer; cart-drawer (7,531 B, chưa đọc).
- **templates/product.json:** `sections.main` = `main-product`. Pre-order KHÔNG có logic; `product.requires_selling_plan` (`snippets/product-card.liquid:110`) tắt quick add.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (275 dòng, trước 267): 26 namespace cấp 1 (sổ cũ); số khóa lá CHƯA đếm lại.
- **en.default.schema.json** (943 dòng, trước 926): 29 namespace cấp 1 (sổ cũ) + `product_buy_buttons` (MỚI).

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 194a119:**
- N68. **P2** `sections/main-product.liquid:35` loader in không điều kiện; sổ cũ ghi `unless has_only_default_variant`. Đối chiếu lại: có chủ đích thì ghi vào sổ.
- N69. **P2** `snippets/product-form.liquid:52` (`input[name=id]` ẩn) và `:58` (`<noscript>` select `name="id"`) cùng form: khi JS tắt, gửi 2 `id` (last wins). Thay N66 (picker cũ). Luật 3.
- N70. **P2** `snippets/product-form.liquid` (15,888 B, 137 dòng) gom form, quà tặng, wallet, quantity: nhiều trách nhiệm (luật 1).

**Còn:**
- N65. **P2** `snippets/carousel.liquid:102` `.carousel__dots` tràn ~6 px ở 320 px (đo 12-14). Luật 1, reflow 320 px.
- N61. **P2** `snippets/variant-options.liquid:65` `style="…"` động (luật 2).
- N62. **P2** `assets/product-form.js:88` dùng `window.productCardQuickAdd` (`assets/product-card.js:14`): global ngoài hợp đồng (luật 3).
- N63. **P2** `47%` (`sections/main-product.liquid:56`) và `47vw` (`blocks/_product-media.liquid:33`) phải đổi cùng lúc (luật 4).
- N64. **P2** `snippets/carousel.liquid` 19,926 B, sát 20 KB (luật 1, 5).
- N59. **P2** `style="…"` động `snippets/product-card.liquid:298, :300, :398, :491`; `facet-filters.liquid:176`; `sections/quick-view.liquid:136`.
- N60. **P2** `css-variables.liquid`, `text-style-presets.liquid` không `{% doc %}`. N49: `product-card.liquid:503` `<script defer>` mỗi card.
- N54/N37. **P2** `badge_preorder_show` không ai đọc; `card_quick_add_icon`, `card_quick_view_icon` chưa đọc. `assets/cart-drawer-update.js` query lớp component khác (luật 3).

## 11. Không xác minh được
- `theme check`, `validate_theme`, `js-size.cjs`: CHƯA CHẠY; gzip §7 là số cũ.
- Không đo trình duyệt: LCP gallery, CLS, Lighthouse sau 17c.
- Chưa đối chiếu `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-64`, `--stf-size-*`, `--stf-bh` với css-variables/base.css.
- Chưa đọc chi tiết: `_product-media.liquid` (chỉ grep), `cart-drawer.liquid`, `cart-drawer-update.js` (chỉ grep), `sections/header-group.json`, file section `home` (chưa xác minh), `variant-options.liquid` (sổ cũ).
- Khóa `t:` của `main-product`, `_product-*` chưa đối chiếu tự động với schema locale.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (không đổi từ 2026-11-29; không đo lại): `token-map.csv` 259,275 B · 932 dòng · không có `.xlsx` đối chiếu. `theme-settings.csv` 33,516 B · 162 dòng · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng từ lượt trước).
- **docs/knowledge/:** KHÔNG TỒN TẠI.
- **Tài liệu product:** `main-product-liquid.md`, `main-product-js.md`, `main-product-loader-js.md`, `_product-media-liquid.md`, `_product-info-liquid.md`, `_product-variant-picker-liquid.md`, `product-form-js.md`, `product-form-liquid.md`, `product-price-liquid.md`, `variant-options-liquid.md`, `quick-view-js.md`, `carousel-liquid.md`. Thiếu: `_product-buy-buttons-liquid.md`, `button-liquid.md`.
- `docs/impact-map.md` (276 dòng), `docs/foundation-requests.md` có.

## 13. Chuẩn bị 17d `product-recommendations`
- **`snippets/product-card.liquid`** (`{% doc %}` :1–23): `product`, `id_prefix`, `sizes`, `loading`, `quick_view`, `fetchpriority`. Gọi từ `sections/main-collection.liquid:197`; `product-card-sizes` :338; `<script defer product-card.js>` :503.
- **`snippets/product-card-sizes.liquid`** (`{% doc %}` :1–15): bắt buộc `size_map`, `map_token`, `option_name`. Gọi duy nhất từ `product-card.liquid:338`.
- **`blocks/header.liquid`** (:22, :24 `content_for`): block con `header-text` và `header-button`; setting `alignment`, `content_width`, `show_buttons`, `button_spacing`. Dùng qua `templates/index.json:95` (section `main`); không dùng ở `header-group.json`.
- **Lưới số cột:** `sections/main-collection.liquid` `columns_desktop` (:521, 2–5, mặc định 4) và `columns_mobile` (:530, "1"/"2"), biến `--stf-mc-cols` (:377).
- **`assets/product-card.js`:** không nạp ở head; nạp `defer` từ `product-card.liquid:503` mỗi card; `main-product.js` nạp cùng URL (`sections/main-product.liquid:14`) khi thiếu `window.productCardQuickAdd`.
