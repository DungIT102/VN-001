# Bản đồ codebase theme
Commit khảo sát: 7a66f35 · Ngày: 2026-12-16 · Chế độ: CẬP NHẬT (từ 49bed4c) · Người lập: codebase-mapper

Lượt này đọc lại 12 file theme đổi 49bed4c..7a66f35 (PRD-18 cart), đo lại thư mục. Phần còn lại giữ số cũ.

## 0. Tóm tắt
- **Có:** collection, list collections, search, drawers, overlay-dialog, product card, quick view (lười), header block, product (17a–17d), **cart `/cart` (PRD-18)**.
- **Cart:** `templates/cart.json` → `main-cart` + 4 block riêng tư `_cart-*`. `cart-page.js` (3,607 B) defer trên `/cart`, `import()` lười `cart-drawer-update.js` (13,486 B, dùng chung với drawer).
- **Product:** `main-product` + `product-recommendations` (lười). `product-recommendations.js` (2,639 B) EAGER trên mọi trang product.
- **Rủi ro lớn nhất:** JS lúc tải product và cart chưa đo gzip theo cách Shopify; LCP, CLS, Lighthouse chưa đo sau 17c/17d và PRD-18; `cart-drawer-update.js` 301 dòng.

## 1. Cấu trúc thư mục (đo 2026-12-16)
| Thư mục | Số mục | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | không đổi |
| config/ | 2 | 77,220 | không đổi |
| sections/ | 31 | 195,712 | gồm 9 `qa-*` (gitignored); `main-cart` 9,573 B |
| blocks/ | 16 | 65,235 | MỚI 4 `_cart-*` (cũ 12) |
| snippets/ | 24 | 242,039 | MỚI `payment-icons` 1,930 B |
| assets/ | 152 | 195,694 | MỚI `cart-page.js`; `cart-drawer-update.js` 13,486 B (cũ 12,210) |
| templates/ | 51 | 63,273 | MỚI `cart.json`; có fixture `*.qa*` |
| locales/ | 2 | 45,895 | `en.default.json` 281 dòng; schema 959 dòng |

## 2. layout/theme.liquid (1,100 B, không đổi)
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- Product: loader module tại `sections/main-product.liquid:35`; `product-recommendations.js` module tại `sections/product-recommendations.liquid:47`. Không điều kiện.
- Cart: `cart-page.js` defer trong `sections/main-cart.liquid:63`, không trong layout; chỉ `/cart`.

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
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`, `--stf-payment-icons-gap` (footer :258), v.v.

## 5. config (không đổi)
- **settings_schema.json** (51,320 B; 17 nhóm; 144 id, không trùng). Scheme toàn cục: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`.
- **product_cards** (23 id; `card_color_scheme` :1295, `card_image_ratio` :1305). `badge_preorder_show` KHÔNG ai đọc (N54).
- **settings_data.json** (25,900 B): scheme header-1, announcement-3, footer/slideshow/countdown-2; radius `rounded`; font `abril_fatface_n4` / `dm_sans_n4`.

## 6. Snippets (24 file; mọi file có nơi gọi)
| Tên | Byte | stylesheet | Nơi gọi (dòng) |
|---|---|---|---|
| button | 7,285 | Có | countdown, cart-drawer, main-cart:48,:58, search, newsletter |
| icon | 1,213 | Có | nhiều; `_product-media:103` |
| carousel | 19,926 | Có + module :130 | `_product-media:84,:110`; quick-view:58; announcement-bar:67; slideshow:27 |
| overlay-dialog | 7,652 | Có | 9 nơi, gồm `_product-media:122`, main-collection:260 |
| quick-view-dialog | 2,192 | Không | main-collection:209 |
| product-form | 15,888 | Có | `_product-buy-buttons:20`; quick-view:87 |
| product-price | 1,853 | Có | quick-view:77; `_product-info` |
| variant-options | 8,508 | Có (`style="…"` :65, N61) | quick-view:80; `_product-variant-picker` |
| product-card | 47,846 | Có | main-collection:197; product-recommendations:36; qa-product-card |
| product-card-sizes | 7,983 | Có | product-card:338 |
| quantity-input | 4,761 | Có | cart-line-item:52; product-form:71,121 |
| facet-filters | 15,172 | Có | main-collection:240 |
| pagination | 4,089 | Có | main-list-collections:33; main-collection:214 |
| localization-form | 14,134 | Có | site-header, menu-drawer, site-footer |
| menu-drawer | 22,799 | Có | site-header |
| cart-line-item | 6,965 | Có | cart-drawer; main-cart:39; `image_loading` (:9, mặc định lazy :21, dùng :38) |
| payment-icons | 1,930 | Có (:39–49) | site-footer:144 (`icon_class`); `_cart-payment-icons:5` (`id_suffix`); `{% doc %}` :1–9 |
| newsletter-form | 7,198 | Có | newsletter-popup, site-footer |
| slide-frame | 12,632 | Có + style | `_slide-image`, `_slide-video` |
| text-link, social-icons | 3,419, 1,941 | Có | blocks; site-footer |
| css-variables, text-style-presets | 16,759, 8,580 | style / Không | layout head |
| search-result-card | 1,314 | Không (N11) | search, predictive-search |

- **product-card** (`{% doc %}` :1–23): `product`, `id_prefix`, `sizes`, `loading`, `quick_view`, `fetchpriority`. Joiner swatch (:252–256) theo số `?` trong `product.url` (FIX-20). `<script defer product-card.js>` :503.

## 7. Assets JS và ngân sách
Raw đo hôm nay (`wc -c`). "gzip -9" = `gzip -9` trên file raw (lượt này); số gzip cũ trong `docs/impact-map.md` đo cách khác, CHƯA đối chiếu.
- **main-product-loader.js** (3,094 B; eager trong `main-product`). Gzip cũ 312 B.
- **main-product.js** (4,527 B; lười): `import()` `product-form.js`; nạp `product-card.js` khi thiếu `window.productCardQuickAdd`. Gzip cũ 924 B.
- **product-recommendations.js** (2,639 B, 59 dòng; EAGER, không custom element): một module cho mọi `[data-product-recommendations]`; chờ `window` load, `IntersectionObserver` (rootMargin 100%); fetch `data-url`; lỗi/rỗng → `root.hidden`. Gzip CHƯA đo.
- **quick-view.js** (6,302 B; lười). ~1,224 B gzip (sổ 17b).
- **product-form.js** (6,427 B; chỉ qua `import`). `bindProductForm(scope, {signal, sectionUrl, render, say, opener, onAdded})`; sự kiện `product-form:variant-change`. Gzip cũ 1,050 B.
- **product-card.js** (8,019 B; `defer` từ card): global `window.productCardQuickAdd` (:14). **carousel-slider.js** (9,499 B).
- **cart-page.js** (3,607 B, 72 dòng; MỚI PRD-18; `defer` chỉ `/cart`). `customElements.define('cart-page')` (:20). Lắng nghe `pointerover, focusin, click, change, keydown` (:10); `import()` `cart-drawer-update.js` ở tương tác đầu hoặc khi `cart:updated` từ nguồn khác. Import lỗi → submit/xóa chạy native. Gzip -9: 1,479 B. Số lead (1,533 B min / 766 B gz) CHƯA tái đo (không minify).
- **cart-drawer-update.js** (13,486 B, 301 dòng; cũ 12,210): `export function attach(el, signal, scope = DRAWER)` (:31) nối Cart AJAX API; phát `cart:updated` trên `document` `{detail:{source: el.id}}` (:219) sau ≥ 1 thay đổi thành công. Dùng bởi `cart-drawer.js` và `cart-page.js`. Không `attach` → no-op. Gzip -9: 4,465 B. Query `CartDrawer-*`, `CartLine-Error-<key>`, `[data-cart-count]` (§10).
- **cart-drawer.js** (4,145 B; defer ở layout mọi trang; `customElements.define('cart-drawer')` :8; `import()` lười `cart-drawer-update.js`).
- **Ngân sách JS lúc tải product:** sổ cũ 7,020 B gzip (6,708 `main-product-t06.json` + 312 loader) CHƯA gồm 17c, 17d. Trần 16,000 gzip. **Cart:** chưa có ngân sách; `/cart` nạp `cart-page.js` defer.

## 8. Sections, blocks, templates
- **`sections/main-cart.liquid`** (9,573 B): root `<cart-page id="MainCart-{{section.id}}">` :19; `render 'cart-line-item'` :39 (`image_loading: line_loading` :44); `render 'button'` :48 (cập nhật), :58 (link giỏ trống); `<script cart-page.js defer>` :63; một `{% stylesheet %}` (:80); chú thích CLS (`min-block-size: 100svh`) ở `{% comment %}` :65.
- **Block `_cart-*` (riêng tư, MỚI PRD-18):** `_cart-totals` (1,316 B; 6 chuỗi `t`; stylesheet :16); `_cart-note` (1,178 B; :12); `_cart-checkout-button` (556 B; `render 'button'` :3; :6); `_cart-payment-icons` (1,069 B; `render 'payment-icons'` :5, `id_suffix: block.id`; :12).
- **`templates/cart.json`** (418 B; MỚI): `sections.main` = `main-cart`, blocks `totals`, `note`, `checkout`, `payment`; `block_order` đúng thứ tự.
- **`sections/site-footer.liquid`** (16,119 B): `render 'payment-icons'` :144; `--stf-payment-icons-gap` :258 (footer 16).
- **`sections/product-recommendations.liquid`** (8,705 B, 198 dòng; 17d): `enabled_on` product. Settings: `color_scheme`; `products_to_show` 2–10 (4); `columns_desktop` 2–5 (4); `columns_mobile` "1"/"2". Preset: static `header` → `header-text`. Root `data-product-recommendations`; `product-card` :36 (`loading: 'lazy'`); `{% stylesheet %}` :62–97. Không `section.index`, không ảnh LCP.
- **`sections/main-product.liquid`** (3,086 B): `enabled_on` product; `color_scheme`. Preset 4 static block: `media`, `info`, `picker`, `buy-buttons`. Grid ≥ 48em `47% minmax(0,1fr)` (:56). Loader :35.
- **Block product `_`:** `_product-buy-buttons` (2,290 B), `_product-variant-picker` (1,446 B), `_product-media` (13,266 B, 298 dòng; ảnh đầu là LCP dự kiến; `sizes` 47vw :33), `_product-info` (2,700 B).
- **`blocks/header.liquid`** (4,383 B; theme block): dùng ở `product-recommendations.liquid:22`, `templates/index.json:95`.
- **`templates/product.json`** (747 B): `main` = `main-product`; `recommendations` = `product-recommendations`.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (281 dòng, 8,818 B; trước 275): 26 namespace cấp 1 (grep khóa thụt 2 dấu cách).
- **en.default.schema.json** (959 dòng, 37,077 B; trước 953): 31 namespace cấp 1 (grep), gồm `product_recommendations` (:170) và nhóm cart. `columns_desktop`/`columns_mobile` mượn nhãn `main_collection.settings.*`.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở 7a66f35 (PRD-18):**
- N76. **P2** `assets/cart-drawer-update.js`: **301 dòng**, vượt 300 dòng (CLAUDE §0.5); một file phục vụ drawer và `/cart`, ghép AJAX, render, thông báo.
- N79. **P2** `snippets/cart-line-item.liquid` 6,965 B (+192): tham số `image_loading`; chưa đo LCP khi dòng đầu dùng `eager`.

**Cũ, còn (sổ 49bed4c):** N71 P2 "Related products" cứng (`product-recommendations.liquid:187`, `templates/product.json:21`) · N72 P2 module EAGER 2,639 B trên mọi trang product · N73 P2 `product-recommendations.js:19` `import()` `product-card.js` trong khi `product-card.liquid:503` nạp `defer` mỗi card · N74 P2 joiner `product-card.liquid:252–256` sai khi ≥ 2 `?` (CHƯA tái hiện) · N75 P2 `product-card.liquid` 47,846 B vượt luật 1, 5 · N68 `main-product.liquid:35` loader không điều kiện · N69 `product-form.liquid:52,:58` hai `id` khi JS tắt · N70 `product-form.liquid` gom nhiều trách nhiệm · N65 `carousel.liquid:102` dots tràn ~6 px ở 320 px · N61 `variant-options.liquid:65` `style` động · N62 `product-form.js:88` global · N63 `47%`/`47vw` · N64 `carousel.liquid` sát 20 KB · N59 `style` động (`product-card:298,:300,:398,:491`, `facet-filters:176`, `quick-view:136`) · N60 `css-variables`, `text-style-presets` thiếu `{% doc %}` · N54/N37 `badge_preorder_show` không đọc.
- Đã kiểm, KHÔNG có: `section.index` làm LCP, Liquid trong `{% stylesheet %}`, hai `{% stylesheet %}` một file, setting id trùng, snippet không nơi gọi, `style="` tĩnh trong file cart (grep rỗng).

## 11. Không xác minh được
- `theme check`, `validate_theme`, `js-size.cjs`: CHƯA CHẠY. LiquidComplexity 120 (:252) CHƯA đo. Gzip §7 là số cũ hoặc `gzip -9` trên raw.
- `cart-page.js` min/gzip (1,533 B / 766 B, số lead): CHƯA tái đo.
- Không đo trình duyệt: LCP gallery, CLS, Lighthouse sau 17c/17d và `/cart`; trạng thái cart (rỗng, lỗi).
- Chưa đối chiếu với css-variables/base.css: `--stf-product-grid-gap`, `--stf-card-image-aspect-ratio`, `--stf-space-44/-64`, `--stf-lh-5xl`, `--stf-layout-padding`, `--stf-page-width`, `--stf-container-xl`, `--stf-bh`, `--stf-size-*`, và biến `--stf-*` của cart.
- Chưa đọc chi tiết: `cart-drawer.liquid`, `cart-drawer.js`, `_product-media` (chỉ grep), `header-group.json`, `variant-options` (sổ cũ), thân `_cart-totals`/`_cart-note`. Số khóa lá locale chưa đếm.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (không đổi từ 2026-11-29): `token-map.csv` 259,275 B · 932 dòng · không có `.xlsx` đối chiếu. `theme-settings.csv` 33,516 B · 162 dòng · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng từ lượt trước).
- **docs/knowledge/:** KHÔNG TỒN TẠI.
- **Tài liệu:** product 12 file (`main-product-*`, `_product-*`, `product-form-*`, `product-price`, `variant-options`, `quick-view-js`, `carousel`) + `product-card-liquid`, `product-recommendations-*`; cart 12 file (`main-cart-liquid`, `cart-page-js`, `cart-drawer-*`, `cart-line-item-liquid`, `cart-json`, `_cart-*-liquid`, `payment-icons-liquid`).
