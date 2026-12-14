# Bản đồ codebase theme
Commit khảo sát: 07575a7 · Ngày: 2026-12-14 · Chế độ: CẬP NHẬT (từ 2577d17) · Người lập: codebase-mapper

Lượt này đọc lại 10 file đổi 2577d17..07575a7 (PRD-17b). base.css, css-variables, text-style-presets, config, layout không đổi: giữ số cũ.

## 0. Tóm tắt
- **Có:** collection, list collections, search, drawers, overlay-dialog, product card, quick view (modal, nạp lười).
- **Product (17a/17b):** `templates/product.json` → `sections/main-product.liquid` với 3 static block: `_product-media` (gallery), `_product-info` (vendor, tiêu đề, giá), `_product-variant-picker` (biến thể). Form mua (`product-form`) CHƯA có trên product (17c).
- **JS product:** `main-product-loader.js` (nạp lúc tải) → `main-product.js` (lười) → `product-form.js` (lười, dùng chung quick view).
- **Rủi ro lớn nhất:** JS nạp lúc tải product 7,020 B gzip sau 17b (6,708 trước 17b + loader 312; còn ~9 KB tới 16 KB). LCP, CLS chưa đo lại. `snippets/carousel.liquid` 19,926 B sát 20 KB; tràn dot ở 320 px (N65).

## 1. Cấu trúc thư mục (đo 2026-12-14)
| Thư mục | Số file | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | không đổi |
| config/ | 2 | 77,220 | không đổi |
| sections/ | 30 | 181,158 | MỚI `main-product` 2,878 B; gồm `qa-*` gitignored |
| blocks/ | 11 | 60,668 | MỚI `_product-info` 2,700 B, `_product-variant-picker` 3,288 B |
| snippets/ | 23 | 228,131 | `variant-options` 8,508 B; `carousel` 19,926 B |
| assets/ | 150 | 185,452 | JS raw 82,271 B (1,784 dòng); MỚI `main-product-loader.js` 1,468 B, `main-product.js` 3,920 B |
| templates/ | 45 | 59,671 | tracked 6 (gồm `product`); còn lại fixture `*.qa*` |
| locales/ | 2 | 44,178 | `en.default.json` 8,357 B (267 dòng); schema 35,821 B (926 dòng) |

## 2. layout/theme.liquid (1,100 B, không đổi)
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- Product: `main-product-loader.js` là `<script type="module">` trong section (`sections/main-product.liquid:33`), chỉ khi `unless product.has_only_default_variant`.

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
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`, `--stf-carousel-thumb-max`. Product dùng `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-*`, `--stf-size-*`: CHƯA đối chiếu (§11).

## 5. config (không đổi)
- **settings_schema.json** (51,320 B; 17 nhóm; 144 id, không trùng). Scheme toàn cục: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`.
- **product_cards** (23 id), **product_badges**: `badge_preorder_show` KHÔNG ai đọc (N54). `card_quick_add_icon`, `card_quick_view_icon` CHƯA đọc. Đã bỏ `card_quick_view_action` (N37).
- **settings_data.json** (25,900 B): footer/slideshow/countdown scheme-2; header scheme-1; announcement scheme-3; radius `rounded`; heading `abril_fatface_n4`; body `dm_sans_n4`.

## 6. Snippets (23 file; mọi file có nơi gọi)
| Tên | Byte | stylesheet | Nơi gọi (dòng) |
|---|---|---|---|
| button | 7,285 | Có | countdown, cart-drawer, main-cart, search, newsletter |
| icon | 1,213 | Có | nhiều; `_product-media:103` |
| carousel | 19,926 | Có + `<script type=module>` :130 | `_product-media:84,:110`; quick-view:58; announcement-bar:67; slideshow:27 |
| overlay-dialog | 7,652 | Có | 9 nơi, gồm `_product-media:122`, main-collection:260 |
| quick-view-dialog | 2,192 | Không | main-collection:209; root có `data-product-form-src` |
| product-form | 5,379 | Có | sections/quick-view.liquid:87 (CHƯA ở product) |
| product-price | 1,853 | Có | sections/quick-view.liquid:77; `_product-info` |
| variant-options | 8,508 | Có (`style="…"` động :65, N61) | sections/quick-view.liquid:80; `_product-variant-picker` (`variant: 'pdp'`) |
| product-card | 47,386 | Có | main-collection:197 |
| product-card-sizes | 7,983 | Có | product-card:338 |
| quantity-input | 3,944 | Có | cart-line-item:50; quick-view:155; product-form:35 |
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

Tham số đầy đủ: đọc `{% doc %}` của từng snippet. `{% stylesheet %}`: không Liquid, mỗi file tối đa một thẻ (grep 2026-12-14).

## 7. Assets JS và ngân sách
Raw đo hôm nay. Gzip lấy từ báo cáo và `docs/perf/*.json`, CHƯA đo lại (`js-size.cjs` không chạy).
- **main-product-loader.js** (1,468 B, 28 dòng; module, eager trong `main-product`): nghe pointerdown/focusin/change trong picker; `import()` một lần `main-product.js` từ `data-src`. Gzip 312 B.
- **main-product.js** (3,920 B, 79 dòng; `import()` lười): `import` `product-form.js` qua `data-product-form-src`; bind `[data-main-product]`; swap `info`/`picker`; `?variant=`; đổi slide gallery. Không custom element. Gzip 924 B.
- **quick-view.js** (6,302 B, 149 dòng; `import()` lười): `loadForm()` import `data-product-form-src` (có `?v=`). ~1,224 B gzip (số sổ 17b).
- **product-form.js** (5,940 B, 116 dòng; chỉ qua `import`: quick-view, main-product): 1 bản module/trang. Hợp đồng: `bindProductForm(scope, {signal, sectionUrl, render, say, opener, onAdded})`, `fetchHtml(url, signal)`, sự kiện `product-form:variant-change` (detail `{variantId}`). Gzip 1,050 B.
- **product-card.js** (8,019 B, defer mỗi card; `window.productCardQuickAdd` :14). **carousel-slider.js** (9,499 B, module count > 1): `go`, `index`, `slides`, `signal`. **cart-drawer-update.js** (12,210 B, module khi mở): query lớp component khác (§10).
- **Ngân sách JS lúc tải product:** 7,020 B gzip (số chuẩn sau 17b, lead xác nhận 12-14) = 6,708 trước 17b (`docs/perf/main-product-t06.json`) + 312 loader (`docs/perf/product-info-t06.json`, suy từ trang thử trừ `product-card.js` của fixture). Trần 16,000 gzip.
- Eager mọi trang (gzip cũ): 2,118 B; trang có card 3,349 B. Lazy không cộng vào trần.

## 8. Sections, blocks, templates
- **`sections/main-product.liquid`** (2,878 B, 97 dòng, MỚI): `enabled_on.templates: ["product"]`; setting `color_scheme`; preset gồm 3 static block `media`, `info`, `picker`. Grid ≥ 48em `47% minmax(0,1fr)`, gap `--stf-space-64` (:28). Data: `data-main-product`, `data-section-url`, `data-product-form-src`, `data-src`; `[data-status]` role=status.
- **`blocks/_product-media.liquid`** (13,266 B, 298 dòng; riêng tư `_`): `{% doc %}`, `{% stylesheet %}`. Setting `show_thumbnails`, `enable_zoom`. Ảnh đầu là LCP dự kiến. `sizes` 47vw `:33` (N63).
- **`blocks/_product-info.liquid`** (2,700 B, 73 dòng; `_`, MỚI): `{% doc %}` + `{% stylesheet %}`. Vendor, `h1`, giá qua `product-price`, "Unavailable" khi tổ hợp không có biến thể. Root `data-product-region="info"`.
- **`blocks/_product-variant-picker.liquid`** (3,288 B, 83 dòng; `_`, MỚI): `{% doc %}` + `{% stylesheet %}`. Radio qua `variant-options` (`variant: 'pdp'`); `<noscript>` select `name="id"` (:38–50). Root `data-product-region="picker"`, đọc `data-variant-id`, `data-featured-media-id`.
- **Khác:** `sections/quick-view.liquid` (8,106 B); main-collection; collection-banner; slideshow; `_slide-image` (LCP theo `image_priority`); site-header/footer; cart-drawer (7,531 B, chưa đọc).
- **templates/product.json:** `sections.main` = `main-product`. Pre-order KHÔNG có logic; `product.requires_selling_plan` (`snippets/product-card.liquid:110`) tắt quick add.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (267 dòng; 26 namespace cấp 1; 172 khóa lá): `products.product.*` có đủ `status_*`, `unavailable`, `variant_label`, `sold_out`.
- **en.default.schema.json** (926 dòng; 29 namespace cấp 1; 674 khóa lá): có `main_product`, `product_info`, `product_variant_picker`, `product_media`, `product_cards`, `product_badges`, `quick_view`.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 07575a7:**
- N65. **P2** `snippets/carousel.liquid:102` (`.carousel__dots`): a11y-auditor đo 12-14 (PRD-17b T07, P-multi 12 dot): nền tràn ~6 px mỗi bên ở 320 px; không cuộn trang, 12 dot đều thấy/Tab được/24×24. Luật 1, reflow 320 px.
- N66. **P2** `blocks/_product-variant-picker.liquid:41` `<select name="id">` trong `<noscript>`: khi 17c thêm form mua có `input[name=id]` ẩn (`snippets/product-form.liquid:32`) cùng form, form gửi 2 `id`. Luật 3.
- N67. **P2** Điều kiện nạp loader (`sections/main-product.liquid:33`) và điều kiện ẩn picker (`variant-options.liquid:17`) phải giữ đồng bộ khi 17c.

**Còn (cập nhật):**
- N61. **P2** `snippets/variant-options.liquid:65` `style="{{ swatch_style | escape }}"` động (luật 2).
- N62. **P2** `assets/product-form.js:88` dùng `window.productCardQuickAdd` (`assets/product-card.js:14`): global ngoài "Hợp đồng", mâu thuẫn header `product-form.js:4` (luật 3).
- N63. **P2** `47%` ở `sections/main-product.liquid:28` và `47vw` ở `blocks/_product-media.liquid:33` phải đổi cùng lúc (luật 4).
- N64. **P2** `snippets/carousel.liquid` 19,926 B, sát 20 KB. Cân nhắc tách thumbnail hoặc zoom (luật 1, 5).
- N57 (chưa đo lại): gzip eager 15,630 B là số d06b200 (§7 có số product 6,708).
- N59 (còn): `style="…"` động `snippets/product-card.liquid:298, :300, :398, :491`; `facet-filters.liquid:176`; `sections/quick-view.liquid:136`.
- N60 (còn): `css-variables.liquid`, `text-style-presets.liquid` không có `{% doc %}`. N49 (còn): `product-card.liquid:503` `<script defer>` mỗi card.
- N54 (còn): `badge_preorder_show` không ai đọc. N37 (phần): `card_quick_add_icon`, `card_quick_view_icon` chưa đọc.
- Còn: `assets/cart-drawer-update.js` query lớp component khác (luật 3, P2).
- Đóng: "import tĩnh `product-form.js` không `?v=`" (nay import động).

## 11. Không xác minh được
- `theme check`, `validate_theme`, `js-size.cjs`: CHƯA CHẠY lượt này; gzip §7 lấy từ báo cáo và `docs/perf/*.json`.
- Không đo trình duyệt: LCP gallery, CLS, Lighthouse.
- Chưa đối chiếu `--stf-page-width`, `--stf-container-xl`, `--stf-layout-padding`, `--stf-space-64`, `--stf-size-*` với css-variables/base.css.
- Chưa đọc chi tiết: `_product-media.liquid` (chỉ grep), `cart-drawer.liquid`, `product-card.liquid`, `cart-drawer-update.js` (chỉ grep); `carousel.liquid:130` có tránh nạp lặp module theo instance không.
- Khóa `t:` của `main-product`/`_product-*` chưa đối chiếu tự động với schema locale.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (không đổi từ 2026-11-29; không đo lại):
  - `token-map.csv`: 259,275 B · 932 dòng · không có `.xlsx` đối chiếu.
  - `theme-settings.csv`: 33,516 B · 162 dòng · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng từ lượt trước).
- **docs/knowledge/:** KHÔNG TỒN TẠI.
- **Tài liệu product:** `main-product-liquid.md`, `main-product-js.md`, `main-product-loader-js.md`, `_product-media-liquid.md`, `_product-info-liquid.md`, `_product-variant-picker-liquid.md`, `product-form-js.md`, `product-form-liquid.md`, `product-price-liquid.md`, `variant-options-liquid.md`, `quick-view-js.md`, `carousel-liquid.md`. Thiếu: `button-liquid.md`.
- **docs/impact-map.md** (276 dòng) và **docs/foundation-requests.md** có. Số đo: `docs/reports/product-info.md`, `docs/perf/main-product-t06.json`.
