# Bản đồ codebase theme
Commit khảo sát: 44bc308 · Ngày: 2026-12-18 · Chế độ: CẬP NHẬT (từ 7a66f35) · Người lập: codebase-mapper

Lượt này đọc lại 19 file theme đổi 7a66f35..44bc308, đo lại thư mục. Số không đổi giữ nguyên. Mô tả là trạng thái ĐÃ COMMIT ở 44bc308; cây làm việc còn thay đổi chưa commit (N87).

## 0. Tóm tắt
- **Có:** collection, list collections, search, drawers, overlay-dialog, product card, quick view (lười), product (17a–17d), cart `/cart` (PRD-18), **slideshow + carousel** (controls_style, controls_position), **site-header mới** (`header-nav`, `localization-form`, `account-loader`).
- **Thiếu:** ngân sách JS và gzip cho header/carousel; `controls_style` không phải setting (cố định `minimal`); `controls_position` slideshow chỉ `end`/`bottom` (carousel có `sides`).
- **Rủi ro lớn nhất:** `carousel.liquid` 29,275 B / 588 dòng (cũ 19,926); `localization-form.liquid` 23,787 B; ~35 setting toàn cục không được đọc (N86); thay đổi chưa commit (N87).

## 1. Cấu trúc thư mục (đo 2026-12-18)
| Thư mục | Số file | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | không đổi |
| config/ | 2 | 76,758 | `settings_data.json` đổi chưa commit |
| sections/ | 32 | 213,807 | gồm 9 `qa-*` (gitignored) |
| blocks/ | 16 | 65,399 | |
| snippets/ | 26 | 273,962 | MỚI `header-nav` 11,830 B, `image-loading` 906 B (cũ 24) |
| assets/ | 155 | 216,635 | JS 22 file, 113,454 B raw (không minify) |
| templates/ | 57 | 85,058 | gồm fixture `*.qa*` |
| locales/ | 2 | 46,172 | `en.default.json` 287 dòng; schema 961 dòng |

## 2. layout/theme.liquid (1,100 B, không đổi)
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- Product: loader module `sections/main-product.liquid:35`; `product-recommendations.js` module `:47`. Cart: `cart-page.js` defer `sections/main-cart.liquid:63`.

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
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`, `--stf-payment-icons-gap` (footer :258).

## 5. config
- **settings_schema.json** (51,320 B, không đổi trong lượt; 17 nhóm; 144 id). Scheme toàn cục: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`.
- **slideshow** (schema trong `sections/slideshow.liquid`): `controls_position` :109, options chỉ `end` (:113), `bottom` (:114); `autoplay` :120. `controls_style` KHÔNG là setting: code cố định `'minimal'` (:34).
- **product_cards** (23 id; `card_color_scheme` :1295, `card_image_ratio` :1305). `badge_preorder_show` KHÔNG ai đọc (N54).
- **settings_data.json** (đổi chưa commit): scheme header-1, announcement-3, footer/slideshow/countdown-2; radius `rounded`; font `abril_fatface_n4` / `dm_sans_n4`.

## 6. Snippets (26 file; `{%- doc -%}` ở mọi snippet trừ `css-variables`, `text-style-presets`)
| Tên | Byte | Dòng | stylesheet | Nơi gọi (dòng) |
|---|---|---|---|---|
| carousel | 29,275 | 588 | Có (:180); notes :142 | `_product-media:84,:110`; quick-view:58; announcement-bar:67; slideshow:27 |
| header-nav | 11,830 | 283 | Có (:138); script defer :124 | site-header:81 |
| image-loading | 906 | — | không | collection-banner:63; `_slide-image:15`; `_slide-video:25` |
| localization-form | 23,787 | 484 | Có (:271); `{%- style -%}` :228; module :226 | site-header:147,:222; site-footer:108,:148; menu-drawer:164 |
| slide-frame | 12,817 | — | Có (:201); style :89 | `_slide-image:29`; `_slide-video:126` |
| menu-drawer | 22,799 | — | Có | site-header:205 |

- 20 snippet còn lại KHÔNG đổi trong lượt (button, icon, overlay-dialog, product-form, product-card 47,846 B, facet-filters, cart-line-item, payment-icons…): byte và nơi gọi xem sổ 7a66f35, chưa đo lại.
- Dòng ví dụ trong `{% doc %}`, KHÔNG phải nơi gọi: `header-nav:13`, `image-loading:10`, `localization-form:25–26`, `carousel:41`, `slide-frame:20`, `menu-drawer:22`.
- **carousel** (`{% doc %}` :1): `controls_position` ('end' mặc định, 'bottom', 'sides'); `controls_style` ('default' | 'minimal', chỉ hero có controls, không thumbnails); `thumbnails` (chỉ với 'bottom'); `autoplay`, `show_dots`, `follow`.
- **localization-form** (`{% doc %}` :1): `part` ('toggle' | 'dialog'), `location`, `show_country_*`, `show_language_selector`. `<localization-search>` phải là con trực tiếp của `.overlay-dialog__body` (:11).
- **product-card** (`{% doc %}` :1–23): `product`, `id_prefix`, `sizes`, `loading`, `quick_view`, `fetchpriority`. Joiner swatch (:252–256) theo số `?` (FIX-20). `<script defer product-card.js>` :503.

## 7. Assets JS và ngân sách
Raw (`wc -c`, `wc -l`); không minify, không gzip trong lượt này. CLAUDE §1: không trần JS, chỉ ghi nhận.
- **carousel-slider.js** (15,882 B, 298 dòng; cũ 9,499): define :17 trong guard `customElements.get` :16. Nạp `type=module` từ `snippets/carousel.liquid:139`. Sát 300 dòng (N81).
- **header-nav.js** (6,214 B, 133 dòng; MỚI): guard :3. `defer` từ `snippets/header-nav.liquid:124`.
- **account-loader.js** (5,484 B, 117 dòng; MỚI): guard :3. `defer` từ `sections/site-header.liquid:178`.
- **site-header.js** (3,392 B, 74 dòng; MỚI): guard :5. `defer` từ `sections/site-header.liquid:232`.
- **localization-search.js** (1,938 B, 42 dòng; MỚI): define :42 trong guard. `type=module` từ `snippets/localization-form.liquid:226`.
- **footer-accordion.js** (1,387 B, 44 dòng; đổi): guard :2. `defer` từ `sections/site-footer.liquid:158`.
- **Không đổi (sổ 7a66f35):** main-product-loader 3,094 B (eager) · main-product 4,527 B · product-recommendations 2,639 B (EAGER) · quick-view 6,302 B · product-form 6,427 B · product-card 8,019 B · cart-page 3,607 B · cart-drawer-update 13,486 B, 301 dòng (N76) · cart-drawer 4,145 B.
- **Ngân sách JS lúc tải product:** sổ cũ 7,020 B gzip, chưa gồm 17c, 17d. **Header và carousel: chưa có ngân sách; chưa đo gzip.**

## 8. Sections, blocks, templates
- **`sections/site-header.liquid`** (32,099 B, 845 dòng): `render 'header-nav'` :81; `render 'menu-drawer'` :205; `render 'localization-form'` :147, :222; script `account-loader.js` :178, `site-header.js` :232; `{% stylesheet %}` :273–609; `{%- style -%}` :620. Chưa đọc chi tiết bố cục.
- **`sections/slideshow.liquid`** (5,789 B): `controls_pos` :7; `render 'carousel'` :27 với `controls_position` và `controls_style: 'minimal'` (:34); style :42; stylesheet :57. Ghi chú :52: controls đứng trước track, absolute ở mọi `controls_position`.
- **`sections/announcement-bar.liquid`** (11,785 B): carousel :67; stylesheet :111. **`sections/collection-banner.liquid`** (12,289 B): `image-loading` :63; stylesheet :110; style :232.
- **`blocks/_slide-image.liquid`** (5,192 B), **`blocks/_slide-video.liquid`** (11,239 B): `image-loading` :15/:25; `slide-frame` :29/:126; `slide-video.js` defer :109; stylesheet :152.
- **`sections/main-cart.liquid`** (9,573 B): `<cart-page>` :19; `render 'cart-line-item'` :39; `render 'button'` :48, :58; script :63; stylesheet :80.
- **Block `_cart-*`** (riêng tư, PRD-18): `_cart-totals` 1,316 B; `_cart-note` 1,178 B; `_cart-checkout-button` 556 B; `_cart-payment-icons` 1,069 B.
- **`sections/product-recommendations.liquid`** (8,705 B, 198 dòng): `products_to_show` 2–10; `columns_desktop`; `columns_mobile`; `product-card` :36 (`loading: 'lazy'`); stylesheet :62–97.
- **`sections/main-product.liquid`** (3,086 B): preset 4 block `media`, `info`, `picker`, `buy-buttons`; loader :35.
- **Block product `_`:** `_product-media` 13,266 B (298 dòng; LCP dự kiến; `sizes` 47vw :33); các block còn lại xem sổ 7a66f35.
- **`blocks/header.liquid`** (4,383 B; theme block): `product-recommendations.liquid:22`, `templates/index.json:95`.
- **`sections/site-footer.liquid`** (16,119 B): `localization-form` :108, :148; `payment-icons` :144; `footer-accordion.js` :158.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json**: 287 dòng (cũ 281). **en.default.schema.json**: 961 dòng (cũ 959). `columns_desktop`/`columns_mobile` mượn nhãn `main_collection.settings.*`.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 44bc308:**
- N80. **P2** `snippets/carousel.liquid`: 29,275 B, 588 dòng (cũ 19,926). Vượt 20 KB và 300 dòng (CLAUDE §0.5 luật 1, 5): gộp hero, thumbnails, sides, minimal, autoplay, progress.
- N81. **P2** `assets/carousel-slider.js`: 298 dòng, 15,882 B (cũ 9,499), sát 300 dòng; gom autoplay, dot, thumbnail, tiến trình.
- N82. **P2** `snippets/localization-form.liquid`: 484 dòng, 23,787 B (cũ 14,134). Gom `toggle` và `dialog` (tham số `part`) và `{%- style -%}` :228.
- N83. **P2** `sections/site-header.liquid`: 845 dòng, 32,099 B; gom bố cục, nav, locale, account, style :620 (luật 1).
- N84. **P2** `sections/slideshow.liquid:34`: `controls_style: 'minimal'` cố định, không có setting. `controls_position` chỉ `end`/`bottom` (:113–114) trong khi `snippets/carousel.liquid:17` có `sides`. Không phải lỗi; lead quyết nếu cần `sides`.
- N85. **P2** `snippets/carousel.liquid:139`, `snippets/localization-form.liquid:226`: `<script>` trong snippet, nạp theo mỗi lần render (chưa đo).
- N86. **P2** setting toàn cục không ai đọc (lead quét tĩnh 2026-12-18; CHƯA tái đo từng id), khoảng 35 id: radius_inputs/blocks/product_cards/product_badges; back_to_top_* (trừ size/offset); favicon; badge_new_*; badge_preorder_show; badge_custom_*; badge_sale_in_price; card_quick_add_icon; card_quick_view_icon; cart_* (11); search_empty_collection; animations_*.
- N87. **P2 (Git)** Thay đổi CHƯA COMMIT: `config/settings_data.json`; `sections/{footer,header,overlay}-group.json`; `templates/{cart,collection,index,list-collections,product,search}.json`; `sections/site-header.liquid` và `snippets/header-nav.liquid` (chỉ định dạng). Bản đồ mô tả HEAD 44bc308. `.vscode/` và `docs/plans/product-card-refine.md` chưa theo dõi.
- N88. **P2** `sections/site-header.liquid:178,:232`: `account-loader.js`, `site-header.js` nạp `defer`; điều kiện chưa đọc.

**Cũ, còn:** N76 `cart-drawer-update.js` 301 dòng · N79 `cart-line-item` `image_loading` chưa đo LCP · N71 "Related products" cứng (`product-recommendations.liquid:187`, `templates/product.json:21`) · N72 module EAGER trên mọi trang product · N73 `product-recommendations.js:19` `import()` `product-card.js` trong khi `product-card.liquid:503` nạp `defer` · N74 joiner `product-card.liquid:252–256` sai khi ≥ 2 `?` (CHƯA tái hiện) · N75 `product-card.liquid` vượt luật 1, 5 · N68 `main-product.liquid:35` loader không điều kiện · N69 `product-form.liquid:52,:58` hai `id` khi JS tắt · N70 `product-form.liquid` gom nhiều việc · N65 `carousel.liquid` dots tràn ~6 px ở 320 px (chưa xác nhận) · N61 `variant-options.liquid:65` `style` động · N62 `product-form.js:88` global · N63 `47%`/`47vw` · N59 `style` động (`product-card:298,:300,:398,:491`, `facet-filters:176`, `quick-view:136`) · N60 `css-variables`, `text-style-presets` thiếu `{% doc %}`.

**Đã kiểm, KHÔNG có (lượt này):** hai `{% stylesheet %}` một file; `style="` tĩnh trong carousel, header-nav, localization-form, site-header, slide-frame (grep 0); snippet mới/đổi thiếu `{%- doc -%}`; custom element JS mới/đổi thiếu guard `customElements.get`.

## 11. Không xác minh được
- `theme check`, `validate_theme`, `js-size.cjs`: CHƯA CHẠY. LiquidComplexity 120 (:252) CHƯA đo lại.
- Gzip/minify JS header và carousel: CHƯA ĐO. Không đo trình duyệt: LCP, CLS, Lighthouse, trạng thái header/carousel/cart rỗng hoặc lỗi.
- Điều kiện nạp `account-loader.js`/`site-header.js` và bố cục `site-header.liquid`: CHƯA đọc chi tiết.
- Số khóa lá locale và độ lệch giữa ngôn ngữ: CHƯA đếm (chỉ có `en`).
- N86: quét tĩnh bằng grep của lead, chưa xác minh từng id.
- Biến `--stf-*` của carousel/header chưa đối chiếu với css-variables/base.css.

## 12. Nguồn thiết kế và tri thức (sổ 7a66f35, không đo lại)
- **docs/design-system/** (không đổi từ 2026-11-29): `token-map.csv` 259,275 B · 932 dòng · không có `.xlsx`. `theme-settings.csv` 33,516 B · 162 dòng · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng).
- **docs/knowledge/:** KHÔNG TỒN TẠI.
- **Tài liệu `docs/`:** có cho product, cart (xem sổ 7a66f35). CHƯA có cho `header-nav`, `localization-form`, `site-header`, `account-loader`, `carousel-slider`.
