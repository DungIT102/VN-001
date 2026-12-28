# Bản đồ codebase theme
Commit khảo sát: 05e9c559 · Ngày: 2026-12-26 · Chế độ: CẬP NHẬT (từ 957e8cc) · Người lập: codebase-mapper

Mô tả trạng thái ĐÃ COMMIT ở 05e9c559. Chưa commit (đo 2026-12-26): assets/cart-drawer-update.js, config/settings_data.json, sections/{footer,header,overlay}-group.json, sections/site-header.liquid, snippets/header-nav.liquid, templates/{cart,collection,index,list-collections,search}.json. sections/slideshow.liquid là bản trong cây của FIX-68 (sắp commit). Fixture `*qa*` không khảo sát.

**Phần lọc của trang collection mới hơn commit trên:** các dòng về `main-collection`, `facet-buttons`, `facet-dialogs`, `facet-filters`, `facet-sort` ghi theo cây làm việc 2026-12-27 (PRD-35 Task.01a, chưa commit lúc ghi). Các tổng (số file, byte thư mục, số snippet) vẫn là của 05e9c559.

## 0. Tóm tắt
- **Có:** header, product (PRD-30: `main-product` ghép block vendor/badges/title/price/stock/picker/buy/description; share, pickup, perks, videos, style-with, 3D/AR), collection, cart, search, slideshow + carousel, video, FAQ, rich text, press, outfits, shoppable gallery, recently viewed.
- **Đổi từ 957e8cc:** 67 file mới (A), 63 sửa (M), 1 xóa (`blocks/_product-info.liquid`).
- **Thiếu:** gzip JS; Lighthouse/LCP/CLS; `theme check`, `validate_theme` chưa chạy.
- **Rủi ro lớn nhất:** `templates/index.json` (chưa commit) có section fixture `qa-product-card-hover` (N90, P1); 6 file JS > 300 dòng; `product-card.liquid` 1,171 dòng; 6 setting id không code nào đọc (N93).

## 1. Cấu trúc thư mục (đo 2026-12-26, không tính qa)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,429 | theme.liquid |
| config/ | 2 | 77,696 | schema 51,651 · data 26,045 |
| sections/ | 40 | 378,829 | + 17 `qa-*` (gitignored); 3 group json |
| blocks/ | 36 | 164,873 | `_product-info` đã xóa |
| snippets/ | 52 | 451,376 | 3 có `{% doc %}` |
| assets/ | 171 | 431,588 | 37 JS = 327,942 B raw (chưa minify/gzip); 1 CSS |
| templates/ | 11 JSON | 24,786 | + fixture `*.qa*` |
| locales/ | 2 | 73,314 | một ngôn ngữ `en` |

## 2. layout/theme.liquid (1,429 B)
- `<head>`: meta → favicon → title → `social-meta` (:13) → `base.css` (:14, không preload) → `css-variables` (:15; kéo `text-style-presets` tại `css-variables.liquid:230`) → `content_for_header` (:16). Không font preload.
- `<body>`: skip-link → `header-group` (:23) → `main` (`policy-styles` nếu policy, :25) → `footer-group` (:29) → `overlay-group` (:31) → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js` (:32–34).
- Theo trang: `main-product-loader.js` module (`sections/main-product.liquid:62`); `product-recommendations.js` module (`sections/product-recommendations.liquid:112`); `cart-page.js` defer (`sections/main-cart.liquid:175`).

## 3. assets/base.css (21,196 B, 762 dòng; vượt mềm 15 KB ~6.2 KB; minify CHƯA ĐO)
- Mục lục (dòng): 1 Token gốc 14 · 2 Token theme 105 (Grid 127/185, Button 144) · 3 Type 205 · 4 Font 248 · 5 Màu 254 · 6 Scheme 288 · 7 Reset 297 · Visually-hidden 489 · Skip 502 · 8 Kiểu chữ 522 · Heading 532 · Display 588 · Body 640 · Setting Display/Heading 706 · Body 730 · Thẻ 745.
- Tiện ích: `.visually-hidden` 489, `.skip-link` 502, `.heading-*` 532, `.display-*` 588, `.body-*` 640. Không `@layer`, không `@container`. Một luật `:where` (382).
- `@media`: 48em (191), 75em (198), reduced-motion (476); `@supports` (386).
- Dấu hiệu: `!important` 459, 478, 483–485; `:has()` 517; `outline-offset: 2px` 469.
- Biến: 125 tên `var(--stf-*)`, đều khai trong 3 file nguồn (grep, không xét phạm vi).

**Reset có sẵn (selector → khai báo; dòng trong base.css):**
- `*::after` → box-sizing:border-box (300) · `*` → margin:0 (304) · `dialog, [popover]` → margin:auto; color:inherit; background:var(--stf-scheme-bg) · `html` → text-size-adjust:100%; scrollbar-gutter:stable · `body` → min-height:100dvh
- `img, picture, video, canvas` → display:block; max-width:100% · `img, video` → height:auto · `iframe` → max-width:100% · `svg` → inline-block; vertical-align:middle
- `input, button, textarea, select` → font:inherit; color:inherit; letter-spacing:inherit · `button` → cursor:pointer; background:none; border:0; padding:0 · `button:disabled` → cursor:not-allowed
- `textarea` → resize:vertical · `input, textarea, select` → color:var(--stf-input-text); background-color:var(--stf-input-bg) · `::placeholder` → color:var(--stf-scheme-text-secondary)
- `:where(input:not(checkbox, radio, range, hidden), select, textarea)` → border-radius:calc(var(--stf-input-radius-factor,0) * var(--stf-button-r))
- `@supports (-webkit-touch-callout)` `:is(input, textarea, select):not([hidden])` → font-size:max(1em, 1rem) (386)
- `p` → overflow-wrap:break-word; text-wrap:pretty · `h1–h6` → overflow-wrap:break-word; text-wrap:balance
- `ul, ol[role=list]` → list-style:none; padding:0 · `table` → border-collapse:collapse; border-spacing:0 · `fieldset` → border:0; padding:0; min-width:0
- `pre` → overflow-x:auto · `summary` → cursor:pointer · `sub, sup` → 75%, vertical-align · `hr` → border:0; border-top:var(--stf-border-thin) solid var(--stf-scheme-border)
- `[hidden]:not([hidden='until-found'])` → display:none !important
- `:focus-visible` → outline:var(--stf-border-bold) solid var(--stf-scheme-text); outline-offset:2px · `[tabindex='-1']:focus` (trừ a, button, input, select, textarea, summary, [role]) → outline:none
- reduced-motion → html scroll-behavior:auto !important; `*:not([data-motion='essential'])::after` animation/transition 0.01ms !important
- `a` → color:var(--stf-scheme-accent) · `body` → ff-body, fw-regular, fs-base · `b, strong` → fw-bold · `code, kbd, samp, pre` → ff-code · `blockquote` → ff-quote

## 4. Biến và preset chữ
- **css-variables.liquid** (17,550 B): 91 khai báo `--stf-*`. `{% style %}` :194. Thiếu `{% doc %}`. Gọi từ `layout/theme.liquid:15`.
- **text-style-presets.liquid** (8,580 B): 40 biến fw + ls theo `theme_style`; thiếu `{% doc %}`; gọi từ `css-variables.liquid:230`.
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`.

## 5. config
- **settings_schema.json** (51,651 B): 17 nhóm (16 có setting), 143 id, không trùng. Số id: colors 18 · typography 36 · product_cards 22 · appearance 15 · cart 15 · product_badges 13 · social_media 9 · animations 4 · overlays 4 · còn lại 1 mỗi nhóm. `type`/`default` từng id: chưa đọc.
- **settings_data.json** (26,045 B, chưa commit): header scheme-1; announcement scheme-3; countdown, slideshow, footer scheme-2; radius_buttons rounded, các radius khác square; font heading abril_fatface_n4, body dm_sans_n4, subheading azeret_mono_n4; theme_style 1; button_input_height lg.

## 6. Snippets (52; `{% doc %}` chỉ ở newsletter-form, payment-icons, social-meta; SS = `{% stylesheet %}`: 41/52)
**Mới (17):**
| Tên | Byte | SS | Mục đích | Gọi |
|---|---|---|---|---|
| cart-free-shipping | 3,967 | có | tiến độ freeship | 8 |
| cart-line-edit-dialog | 4,919 | có | dialog sửa dòng giỏ | 3 |
| cart-sheet | 6,289 | có | sheet công cụ giỏ | 3 |
| cart-summary | 2,736 | có | dòng tiền giỏ | 3 |
| cart-tools | 1,279 | có | hàng công cụ drawer | 2 |
| facet-sort | 4,115 | có | liên kết sắp xếp; gọi từ `facet-dialogs.liquid:146` | 2 |
| media-caption | 3,426 | có | phụ đề, tiêu đề media | 4 |
| media-tokens | 1,886 | – | token loading/sizes | 5 |
| policy-styles | 2,794 | có | style trang chính sách | 2 |
| product-media-video | 1,363 | – | player video | 3 |
| product-model | 10,477 | có | model 3D thay ảnh bìa | 3 |
| product-model-ar | 2,321 | có | nút xem trong không gian | 2 |
| product-set | 22,617 | có | danh sách mua theo bộ | 3 |
| rich-text | 8,226 | có | HTML merchant | 19 |
| safe-rich-text | 8,022 | – | rich text, chỉ thẻ định dạng | 96 |
| unit-price | 1,970 | có | giá đơn vị | 6 |
| video-source | 1,322 | – | URL mp4 Shopify | 3 |

**Thêm sau lượt khảo sát (3, 2026-12-26; chưa tính vào số 52 và các tổng ở mục 1, 6; cột Gọi đếm cả ví dụ trong `{% doc %}`, không tính qa):**
| Tên | Byte | SS | Mục đích | Gọi |
|---|---|---|---|---|
| back-to-top | 5,167 | có | link nổi về đầu trang, chỉ CSS; gọi từ `layout/theme.liquid` | 2 |
| reveal-on-scroll | 2,647 | có | in thuộc tính cho `<main>`, hiệu ứng trượt khi cuộn, chỉ CSS; gọi từ `layout/theme.liquid` | 2 |
| sale-label | 1,110 | – | chữ giảm giá, nơi duy nhất tính phần giảm; gọi từ product-badges, product-card, product-price | 4 |

**Tách từ `main-collection` (2, 2026-12-27, PRD-35; chưa tính vào các tổng; cột Gọi đếm cả ví dụ trong `{% doc %}`, không tính qa; `/search` cũng gọi nhưng đang ở nháp PRD-35):**
| Tên | Byte | SS | Mục đích | Gọi |
|---|---|---|---|---|
| facet-buttons | 4,477 | có | nút Filter, nút sắp xếp; gọi từ `main-collection.liquid:112` | 2 |
| facet-dialogs | 11,216 | có | bảng lọc (chip, form, nút Show), menu sắp xếp, CSS vùng kết quả; gọi từ `main-collection.liquid:218` | 2 |

**Cũ (35):** button 8,218 (19) · carousel 38,219 (9) · cart-line-item 14,264 (3) · facet-filters 21,198 (3; gọi từ `facet-dialogs.liquid:115`) · header-nav 11,830 (2) · icon 1,213 (62) · image-loading 906 (7) · localization-form 23,555 (7) · media-for-color 2,521 (5) · menu-drawer 24,439 (2) · newsletter-form 7,115 (3) · notify-form 7,989 (2) · overlay-dialog 11,108 (20) · pagination 4,089 (3) · payment-icons 1,930 (3) · product-badges 3,094 (2) · product-card 55,801 (19; 1,171 dòng) · product-card-sizes 8,745 (3) · product-fit 3,065 (2) · product-form 18,851 (3) · product-price 2,251 (5) · product-stock 3,918 (2) · quantity-input 4,784 (4) · quick-view-dialog 2,128 (4) · scroll-row 7,721 (11) · search-result-card 1,411 (4) · size-chart 2,943 (2) · slide-frame 13,274 (3) · social-icons 1,941 (2) · social-meta 2,008 (2) · sticky-buy 12,697 (2) · text-link 3,418 (6) · text-style-presets 8,580 (1) · variant-options 12,169 (5) · css-variables 17,550 (1). Không SS: css-variables, image-loading, media-for-color, quick-view-dialog, search-result-card, social-meta, text-style-presets.
- Không snippet nào thiếu nơi gọi; không có 2 `{% stylesheet %}`; không có Liquid trong `{% stylesheet %}`.

## 7. Assets JS và ngân sách
- CSS: base.css 21,196 B, vượt mềm ~6.2 KB. JS: 37 file, 327,942 B raw, chưa minify/gzip; không có trần JS (CLAUDE §1).
- **JS > 300 dòng:** cart-drawer-update.js 886 (39,533 B; 301 dòng ở 957e8cc) · collection-facets.js 476 · collection-facets-update.js 426 · carousel-slider.js 414 · cart-line-edit.js 376 · collection-tabs.js 341.
- **JS mới (11):** cart-line-edit 19,801 · collection-facets 21,779 · collection-facets-update 21,028 · collection-tabs 15,469 · product-model 13,552 (define có guard :80) · product-model-ar 3,910 · product-set 9,978 · product-tabs 2,701 · recently-viewed 2,921 · section-tabs 5,263 · video-player 10,445. (`model-3d.svg` là asset.)
- **JS còn lại (26):** xem `ls -l assets/*.js`; gồm main-product-loader (eager), product-recommendations (eager), product-card, product-form, quick-view, site-header, sticky-buy, scroll-row.
- **Custom element:** 23 file có `customElements.define` (`grep -l customElements.define assets/*.js`).

## 8. Sections, blocks, templates
- **Sections (40):** 34 có `{% stylesheet %}`; 3 group json. Lớn: site-header 845 dòng/32,099 B · main-collection 507/18,797 (787/31,082 trước khi tách) · site-footer 488/16,413 · video 482/16,556 · shop-the-image 441/16,417 · main-cart 421/17,681.
- **Section mới (18):** apps, cart-line-edit, collection-tab-cards, collection-tabs, contact-form, custom-liquid, faq, featured-collections, image-with-text, main-page, media-columns, outfits, press-quotes, recently-viewed, rich-text, shop-the-image, shoppable-gallery, video.
- **Block mới (15):** `_cart-apps`, `_collection-tab`, `_faq-item`, `_gallery-image`, `_image-text-row`, `_media-column`, `_outfit`, `_press-quote`, `_product-badges`, `_product-description`, `_product-price`, `_product-stock`, `_product-title`, `_product-vendor`, custom-liquid.
- **Block xóa:** `_product-info` (D); còn tham chiếu chỉ ở fixture `templates/product.qa-product-info*.json`.
- **Block (36; 29 có `{% stylesheet %}`):** `_product-media` 451 dòng/21,908 B (LCP dự kiến; carousel :165, :198) · `_slide-video` 11,239 · `_product-videos` 10,843 · `_product-perks` 9,015 · `_product-variant-picker` 5,535 (product-fit :69, size-chart :75) · `_product-buy-buttons` 4,638 (notify-form :34, sticky-buy :54) · `_product-style-with` 3,911 (scroll-row :59).
- Theme block công khai (không `_`): button, custom-liquid, header, header-button, header-text, text-link. `@theme`: 2 file. Presets: 61 section/block có; 16 section không có.
- **Templates (11):** index → slideshow, qa-product-card-hover (N90) · cart → main-cart · collection → collection-banner, main-collection · list-collections → main-list-collections · search → main-search · product → main-product, product-recommendations · page → main-page · page.about, page.contact, page.faq → slideshow, trust-icons, image-with-text, rich-text, contact-form, faq + main-page · 404 → rich-text.

## 9. Locales (một ngôn ngữ `en`, không lệch)
- `en.default.json` 17,895 B, 340 khóa lá, 45 namespace cấp 1.
- `en.default.schema.json` 55,419 B, 967 khóa lá, 67 namespace cấp 1; tên đúng quy ước.

## 10. Bất thường phát hiện
P1 chặn merge · P2 nên sửa hoặc ghi nợ.

**Mới:**
1. N90 **P1** `templates/index.json:207–210`: section `qa_product_card_hover_CJA9zr` (type `qa-product-card-hover`) trong template trang chủ; chưa commit, 957e8cc không có. Fixture chỉ ở `qa-*`.
2. N91 **P2** Liquid > 300 dòng: product-card 1,171 · site-header 845 · main-collection 507 · carousel 694 · menu-drawer 546 · facet-filters 540 · product-set 515 · site-footer 488 · localization-form 477 · video 482 · _product-media 451 (luật 1, 5).
3. N92 **P2** `{% style %}` ở 14 file: 10 section, `_collection-card`, snippets css-variables:194, localization-form:228, slide-frame:91. Chưa đối chiếu CLAUDE §3.
4. N93 **P2** 6/143 setting id không code nào đọc (đổi trong theme editor không có tác dụng): badge_preorder_show, cart_installments, cart_shipping_calculator, cart_gift_wrapping, animations_style, animations_page_transition. Người dùng giữ lại tạm thời (2026-12-26). Kiểm từng id: `grep -rnw "<id>" layout sections blocks snippets assets` (bỏ `qa-*`) ra 0 dòng. 14 id đã nối, bỏ khỏi danh sách 2026-12-26. Tên của 23 id khác không xuất hiện nguyên văn nhưng CÓ được đọc động: type_* (14, `css-variables.liquid:275-283`), social_*_link (9, `social-icons.liquid:16`). Lead soát 2026-12-26.
5. N94 **P2** Thiếu `{% doc %}`: 49/52 snippet.
6. N95 **P2** `<script>` trong snippet (7): carousel:155, header-nav:124, localization-form:226 (localization-search.js), menu-drawer:177, product-card:589, scroll-row:38, sticky-buy:90.
7. N96 **P2** `base.css` vượt ngân sách mềm ~6.2 KB; `!important` 459, 478, 483–485; `:has()` 517.

**Cập nhật (cũ → mới):** N75 product-card 1,094 → 1,171 dòng · N80 carousel 647 → 694 · N81 carousel-slider 347 → 414 · N89 _product-media 401 → 451 · N82 localization-form 23,817 → 23,555 B · N76 cart-drawer-update 301 → 886 dòng · N87 (Git): danh sách chưa commit thay như mục đầu.

**Cũ, còn (chưa kiểm lại trừ khi ghi khác):** N59, N61 `style` động · N62 product-form.js:88 nay là `if (!field) return;` · N63 `47%`/`47vw` (chú thích `_product-media.liquid:71`) · N65 dots carousel 320 px · N68 main-product.js qua data-src :42 · N69–N70 product-form · N71 "Related products" cứng · N72 module EAGER · N73 product-card.js vừa data-src vừa defer · N74 joiner swatch · N79 image_loading cart-line-item · N84 slideshow `controls_style` cố định · N88 điều kiện nạp account-loader, site-header.js.

**Đã kiểm, không có:** 2 `{% stylesheet %}` trong một file; Liquid trong stylesheet; snippet không nơi gọi; `style="` tĩnh (9 chỗ, đều động); `--stf-*` dùng mà không khai.

**Đã gỡ:** N85 cũ (thay bằng N95); "chưa khai" `--stf-opacity-60`, `--stf-measure-narrow`, `--stf-breakpoint-*` (nay đã khai); `_product-info` (xóa).

## 11. Không xác minh được
- `theme check`, `validate_theme`, gzip, LCP/CLS/Lighthouse: CHƯA CHẠY (khảo sát tĩnh).
- File A/M: đọc dòng đầu, comment, đếm grep/wc; chưa đọc diff từng file.
- Snippet cũ không `{% doc %}`: mục đích theo tên và nơi gọi.
- setting id: `type`/`default` chưa đọc.
- Guard `customElements.get` của 23 file JS: chưa kiểm lại đủ.

## 12. Nguồn thiết kế và tri thức
- `docs/design-system/` (không có `.xlsx`, không có việc xuất lại CSV):
  - `token-map.csv` 259,275 B, 2026-11-29, 932 dòng dữ liệu; cột: stt, nguon, collection_figma, mode, nhom, ten_figma, duong_dan_figma, loai, gia_tri_figma, alias_figma, ten_css_cu, bien_codebase, khai_bao_o, gia_tri_codebase, trang_thai, ghi_chu.
  - `theme-settings.csv` 33,396 B, 2026-12-24, 161 dòng dữ liệu; cột: stt, cap, nhom, muc_con, nhan, id, loai, lua_chon, mac_dinh_schema, preset_1–4, info, doc_o, bien_css, hieu_luc. Lỗi `bien_css` (87 dòng) lượt trước chưa kiểm lại.
- `docs/knowledge/`: không tồn tại.
- `docs/`: `<tên>-<loại>.md` theo file; `impact-map.md` (796 dòng), `foundation-requests.md` (360), `refactor-backlog.md` (225), `handoff.md` (59), `progress.md`; thư mục specs, tasks, plans, perf, reports.
