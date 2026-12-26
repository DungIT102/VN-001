# Bản đồ codebase theme
Commit khảo sát: 957e8cc · Ngày: 2026-12-23 · Chế độ: CẬP NHẬT (từ 44bc308) · Người lập: codebase-mapper

Mô tả trạng thái ĐÃ COMMIT ở 957e8cc (code giống a8ef406); cây làm việc còn thay đổi chưa commit (N87).

## 0. Tóm tắt
- **Có:** collection, list collections, search, drawers, overlay-dialog, product card, quick view (lười), product (17a–17d, PRD-19: video, style-with, size chart, fit, notify, stock, pickup, share, sticky buy bar), cart `/cart`, slideshow + carousel, site-header, `social-meta`.
- **Thiếu:** số đo gzip JS và ngân sách cho header/carousel/product mới.
- **Rủi ro:** file quá lớn: `product-card.liquid` 1,094 dòng, `carousel.liquid` 647, `_product-media` 401, `carousel-slider.js` 347; 51 setting toàn cục không thấy được đọc (N86).

## 1. Cấu trúc thư mục (đo 2026-12-23)
| Thư mục | Số file | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,338 | |
| config/ | 2 | 77,219 | |
| sections/ | 33 | 226,402 | gồm 11 `qa-*` (gitignored), 3 group json |
| blocks/ | 22 | 111,478 | |
| snippets/ | 35 | 327,205 | |
| assets/ | 159 | 235,002 | JS 26 file, 131,636 B raw |
| templates/ | 74 | 120,886 | chỉ `*.json` cấp đầu, gồm fixture `*.qa*` |
| locales/ | 2 | 53,499 | |

## 2. layout/theme.liquid (1,338 B)
- `<head>`: meta → favicon (`settings.favicon`) → title (`replace '&amp;'` + `escape_once`) → `social-meta` → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- Product: loader module `sections/main-product.liquid:62`; `product-recommendations.js` module `product-recommendations:55`. Cart: `cart-page.js` defer `main-cart`.

## 3. assets/base.css (21,183 B; vượt mềm 15 KB ~5,8 KB; minify CHƯA ĐO)
- Mục lục (dòng, trước 380): Token 14/105 · Grid 185 · Type 205 · Font 248 · Màu 254 · Scheme 288 · Reset 297; sau đó (+4): Visually-hidden ~491 · Skip ~504 · Header ~518 · Kiểu chữ ~524 · Heading ~536.
- Tiện ích: `.visually-hidden`, `.skip-link`, `.heading-*`, `.body-*`, `.display-*`. Không `@layer`, `@container`; một luật `:where` (input, ~382). `@media` 48em (191), 75em (198), reduced-motion (~478).
- Vi phạm: `!important` 461, 480, 485–487; `outline-offset: 2px`; `:has()`; hex trong token. Chưa khai: `--stf-opacity-60`, `--stf-measure-narrow`, `--stf-breakpoint-*`.

**Reset có sẵn (selector → khai báo):**
- `*` → box-sizing:border-box; margin:0 · `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg) · `html` → text-size-adjust:100%; scrollbar-gutter:stable · `body` → min-height:100dvh
- `img, picture, video, canvas` → display:block; max-width:100% · `img, video` → height:auto · `iframe` → max-width:100% · `svg` → inline-block; vertical-align:middle
- `input, button, textarea, select` → font:inherit; color:inherit; letter-spacing:inherit · `button` → cursor:pointer; background:none; border:0; padding:0 · `button:disabled` → cursor:not-allowed
- `textarea` → resize:vertical · `input, textarea, select` → color:var(--stf-input-text); background-color:var(--stf-input-bg) · `::placeholder` → color:var(--stf-scheme-text-secondary)
- `:where(input:not(checkbox, radio, range, hidden), select, textarea)` → border-radius:calc(var(--stf-input-radius-factor,0) * var(--stf-button-r))
- `p` → overflow-wrap:break-word; text-wrap:pretty · `h1–h6` → overflow-wrap:break-word; text-wrap:balance
- `ul[role=list], ol[role=list]` → list-style:none; padding:0 · `table` → border-collapse:collapse; border-spacing:0 · `fieldset` → border:0; padding:0; min-width:0
- `pre` → overflow-x:auto · `summary` → cursor:pointer · `sub, sup` → 75%, vertical-align · `hr` → border:0; border-top:var(--stf-border-thin) solid var(--stf-scheme-border)
- `[hidden]:not([hidden='until-found'])` → display:none !important
- `:focus-visible` → outline:var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset:2px · `[tabindex='-1']:focus` (trừ a, button, input…) → outline:none
- reduced-motion → scroll-behavior:auto !important; animation/transition 0.01ms !important (trừ data-motion='essential')
- `a` → color:var(--stf-scheme-accent) · `body` → ff-body, fw-regular, fs-base · `b, strong` → fw-bold · `code, kbd, samp, pre` → ff-code · `blockquote` → ff-quote

## 4. Biến và preset chữ
- **css-variables.liquid** (17,550 B): font, scale/tt/lh/ls, `--stf-button-*`, ~30 biến mỗi scheme, `--stf-badge-preorder-bg/-text`. Biến thêm sau 44bc308: chưa liệt kê.
- **text-style-presets.liquid** (8,580 B): 40 biến fw+ls theo `theme_style`; layout không render.
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`, `--stf-payment-icons-gap`.

## 5. config
- **settings_schema.json** (51,567 B; 143 id). Scheme: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`. `card_image_hover` thay `card_secondary_image_hover` + `card_image_hover_zones`.
- **slideshow** (schema trong section): `controls_position` `end`/`bottom`; `autoplay`. `controls_style` cố định `'minimal'`, không là setting.
- **product_cards:** `card_color_scheme`, `card_image_ratio`.
- **settings_data.json** (đọc ở 44bc308): header-1, announcement-3, footer/slideshow/countdown-2; radius `rounded`; font `abril_fatface_n4` / `dm_sans_n4`.

## 6. Snippets (35; `{% doc %}` thiếu ở `css-variables`, `text-style-presets`)
**Mới (PRD-19, FIX-36):** cột SS = có `{% stylesheet %}`; không file nào dùng `{% style %}`.
| Tên | Byte | SS | Trách nhiệm | Nơi gọi |
|---|---|---|---|---|
| media-for-color | 2,521 | – | id media thuộc màu variant (cùng luật với product-card) | `_product-media:25`; quick-view:21; sticky-buy:37 |
| notify-form | 8,134 | có | contact form "Notify me" khi hết hàng | `_product-buy-buttons:29` |
| product-badges | 3,094 | có | badge sold out, sale của variant | `_product-badges:16` (PRD-30) |
| product-fit | 3,065 | có | thang fit 5 bậc (metafield `custom.fit_guide`) | `_product-variant-picker:67` |
| product-stock | 3,918 | có | chữ và thanh tồn kho (`full_at`) | `_product-stock:16` (PRD-30) |
| scroll-row | 4,867 | có | hàng cuộn ngang có nút trước/sau; nạp `scroll-row.js` | `_product-style-with:44`; `_product-videos:100` |
| size-chart | 2,741 | có | dialog bảng size từ một page | `_product-variant-picker:73` |
| social-meta | 2,008 | – | meta description, Open Graph, Twitter | `layout/theme.liquid:13` |
| sticky-buy | 10,103 | có | thanh mua dính; nạp `sticky-buy.js` | `_product-buy-buttons:47` |

**Cũ** (nơi gọi ghi theo khảo sát trước, dòng có thể lệch):
| Tên | Byte | Nơi gọi |
|---|---|---|
| carousel | 33,199 | `_product-media:141,:170`; quick-view:88; announcement-bar:75; slideshow:27 |
| product-card | 50,804 | grid/recommendations/style-with…; `<script defer product-card.js>` :514 |
| localization-form | 23,817 | site-header, site-footer, menu-drawer |
| menu-drawer | 24,439 | site-header |
| header-nav | 11,830 | site-header |
| slide-frame | 13,153 | `_slide-image`, `_slide-video` |

- `image-loading` 906 B. Byte khác: product-form 15,888 · facet-filters 15,172 · variant-options 10,860 · product-card-sizes 8,483.
- **carousel** params: `controls_position` ('end' mặc định, 'bottom', 'sides'), `controls_style` ('default'|'minimal'), `thumbnails`, `autoplay`, `show_dots`, `follow` (xem `{% doc %}`).
- **product-card** params: `product`, `id_prefix`, `sizes`, `loading`, `quick_view`, `fetchpriority`.

## 7. Assets JS và ngân sách
Raw, chưa minify/gzip; không có trần JS.
**Mới (đều `type="module"`, define có guard):**
| File | Byte | Dòng | Trách nhiệm (`<tên-file>`) | Nạp từ |
|---|---|---|---|---|
| product-share.js | 2,377 | 62 | share sheet hoặc chép link variant, báo trạng thái | `_product-share:34` |
| product-videos.js | 4,431 | 102 | nạp player từ `<template>` trong dialog | `_product-videos:104` |
| scroll-row.js | 3,165 | 65 | nút mũi tên, đánh dấu hai đầu | `snippets/scroll-row:35` |
| sticky-buy.js | 4,303 | 96 | hiện/ẩn thanh mua, dẫn về picker/form | `snippets/sticky-buy:90` |

- **Khác:** carousel-slider 18,246 (347 dòng; nạp `carousel:150`) · cart-drawer-update 13,486 · product-card 8,307 · menu-drawer 6,703 · product-form 6,427 · quick-view 6,302 · header-nav 6,214 · main-product 5,781 (110 dòng; vùng thay: info, picker, buy, pickup, sticky) · account-loader 5,484 · search-drawer-results 5,020 · overlay-dialog 4,317 · cart-drawer 4,145 · cart-page 3,607 · site-header 3,392 · main-product-loader 3,094 (eager) · product-recommendations 2,639 (eager).

## 8. Sections, blocks, templates
- **`sections/main-product.liquid`** (9,844 B, 269 dòng, PRD-30 2026-12-26): 1 static block `media` :45; `content_for 'blocks'` :9 trong `capture`, bỏ bản lặp theo dấu `<!-- main-product:{title,picker,buy} -->` :12–33 (hợp đồng bốn file), in ra :59; nhận `_product-vendor/-badges/-title/-price/-stock/-variant-picker/-buy-buttons/-description`, `_product-share/-pickup/-perks/-accordion/-videos/-style-with`, `custom-liquid`, `@app`.
| Block mới (đều có `{% stylesheet %}`) | Byte | Trách nhiệm (nơi dùng: `main-product` blocks) |
|---|---|---|
| `_product-accordion` | 4,545 | một mục gấp mở (care, shipping), nối metafield được |
| `_product-perks` | 9,015 | tối đa 4 điểm bán hàng kèm icon |
| `_product-pickup` | 2,879 | dòng nhận tại cửa hàng theo variant (`data-product-region="pickup"`) |
| `_product-share` | 2,991 | nút chia sẻ |
| `_product-style-with` | 3,030 | hàng product card từ metafield `custom.style_with` |
| `_product-videos` | 10,729 | nút video + dialog (metafield `custom.action_videos`) |
- Block khác đổi: `_product-media` 18,475 (401 dòng; LCP dự kiến) · `_product-variant-picker` 5,535 · `_product-buy-buttons` 4,638. PRD-30 (2026-12-26) thay khối thông tin gộp bằng `_product-vendor` 1,325 · `_product-badges` 977 · `_product-title` 1,646 · `_product-price` 2,134 · `_product-stock` 1,285.
- **Section lớn:** site-header 32,099 (845 dòng) · main-collection 22,764 · site-footer 16,119 · countdown-timer 14,982 · announcement-bar 13,817 · collection-banner 12,289.
- `quick-view` 9,556; `product-recommendations` 9,847 (block `header`, `product-card`); `slideshow` 6,158 (`render 'carousel'` :27).
- Cart: `main-cart` + 4 block `_cart-*`. Theme block công khai: `button`, `header`, `header-button`, `header-text`, `text-link`. Slide: `_slide-image`, `_slide-video`.

## 9. Locales (một ngôn ngữ `en`, không lệch)
- `en.default.json` 11,911 B, 237 khóa lá; `en.default.schema.json` 41,588 B, 746 khóa lá.

## 10. Bất thường phát hiện
P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới/đổi ở 957e8cc:**
1. N80. **P2** `snippets/carousel.liquid` 33,199 B, 647 dòng (CLAUDE §0.5 luật 1, 5).
2. N81. **P2** `assets/carousel-slider.js` 347 dòng, vượt 300 (luật 1).
3. N89. **P2** `blocks/_product-media.liquid` 401 dòng; `snippets/product-card.liquid` 1,094 dòng (N75) (luật 1, 5).
4. N86. **P2** 51/143 setting id không xuất hiện chữ nào trong layout/sections/blocks/snippets (trừ qa): back_to_top_{enable,color_scheme,position,show_after,show_mobile}; type_{subheading,button,card_title,card_price,badge}_* (có thể ghép chuỗi động, chưa xác minh); badge_sale_in_price, badge_new_*, badge_preorder_show, badge_custom_*; cart_* (11); search_empty_collection; social_*_link (9, có thể đọc động); animations_*.
5. N87. **P2 (Git)** Chưa commit: `config/settings_data.json`, `sections/{footer,header,overlay}-group.json`, `sections/site-header.liquid`, `snippets/header-nav.liquid`, `templates/{cart,collection,index,list-collections,product,search}.json`, `docs/progress.md`; `.vscode/` chưa theo dõi.

**Cũ, còn (số dòng theo lượt trước, chưa đo lại):**
- N82 `localization-form` 23,817 B · N83 `site-header.liquid` 845 dòng (luật 1) · N84 `slideshow` `controls_style` cố định, thiếu `sides` · N85 `<script>` trong snippet (carousel, localization-form; nay thêm scroll-row, sticky-buy) · N88 điều kiện nạp `account-loader.js`, `site-header.js` chưa đọc.
- N76 `cart-drawer-update.js` 301 dòng · N79 `cart-line-item` `image_loading` chưa đo LCP · N71 "Related products" cứng (`product-recommendations`, `templates/product.json`) · N72 module EAGER trên mọi trang product · N73 `product-card.js` vừa `import()` vừa `defer` · N74 joiner swatch `product-card` sai khi ≥ 2 `?` (chưa tái hiện) · N68 loader `main-product:37` không điều kiện · N69 `product-form` hai `id` khi JS tắt · N70 `product-form` gom nhiều việc · N65 dots carousel tràn ~6 px ở 320 px (chưa xác nhận) · N61 `variant-options` `style` động · N62 `product-form.js:88` global · N63 `47%`/`47vw` · N59 `style` động (product-card, facet-filters, quick-view) · N60 `css-variables`, `text-style-presets` thiếu `{% doc %}`.

**Đã kiểm, không có:** file snippet/`_product-*` có hai `{% stylesheet %}`; JS mới thiếu guard `customElements.get`.

## 11. Không xác minh được
- `theme check`, `validate_theme`, gzip, LCP/CLS/Lighthouse: CHƯA CHẠY.
- File mới chỉ đọc phần đầu; file sửa chỉ đo byte/grep, chưa đọc diff (trừ base.css, layout).
- Biến `--stf-*` mới chưa đối chiếu với css-variables/base.css.

## 12. Nguồn thiết kế và tri thức (số đo từ lượt 7a66f35)
- `docs/design-system/`: `token-map.csv` 259,275 B · 932 dòng · không có `.xlsx`; `theme-settings.csv` 33,516 B · 162 dòng · CẦN XUẤT LẠI CSV (`bien_css` hỏng 87 dòng).
- `docs/knowledge/`: không tồn tại.
- `docs/`: tài liệu `docs/<tên-file>.md` có cho các file mới, header, carousel, cart, product; thêm `impact-map.md`, `foundation-requests.md`, `refactor-backlog.md`, `handoff.md`, `plans/`, `specs/`, `tasks/`.
