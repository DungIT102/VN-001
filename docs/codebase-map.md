# Bản đồ codebase theme
Commit khảo sát: 1958d50a · Ngày: 2026-12-29 · Chế độ: CẬP NHẬT (từ 05e9c559) · Người lập: codebase-mapper

Mô tả trạng thái ĐÃ COMMIT ở 1958d50a (dev). Số đo lượt này không gồm `*qa*`. Chưa commit (git status 2026-12-29): PRD-32 blog đang tạm dừng — sections/main-blog.liquid, sections/main-article.liquid, snippets/article-card.liquid, snippets/article-comments.liquid, assets/blog-filter.js, templates/blog.json, templates/article.json, và một dòng structured_data ở sections/main-product.liquid:63. JSON đang sửa (templates/*.json, sections/*-group.json, config/settings_data.json, snippets/header-nav.liquid) không coi là bất thường.

## 0. Tóm tắt
- **Có:** header, drawer giỏ và tìm kiếm, product (main-product ghép block; media, video, 3D/AR, perks, style-with), collection (facet tách: facet-buttons, facet-dialogs), cart (main-cart, cart-drawer-empty), search, slideshow + carousel, video, FAQ, rich text, press, outfits + look-product, shoppable gallery, back-to-top, reveal-on-scroll; blog đang làm dở (chưa commit).
- **Đổi từ 05e9c559 (74 file theo diff):** 12 A, 61 M, 1 D (`snippets/product-set.liquid`).
- **Thiếu:** gzip JS; Lighthouse/LCP/CLS; `theme check`, `validate_theme` chưa chạy lượt này.
- **Rủi ro lớn nhất:** `snippets/product-card.liquid` 1,295 dòng; `assets/cart-drawer-update.js` 919 dòng; 6 setting id không code nào đọc (N93); thẻ script trùng (N97). Đã gỡ: fixture `qa-product-card-hover` khỏi templates/index.json (N90).

## 1. Cấu trúc thư mục (đo 2026-12-29, wc -c, không tính qa)
| Thư mục | File | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,928 | theme.liquid, 43 dòng |
| config/ | 2 | 77,975 | schema 51,927 · data 26,048 |
| sections/ | 44 | 452,437 | 41 liquid + 3 JSON group; 2 blog dở |
| blocks/ | 36 | 179,327 | `_product-info` đã xóa |
| snippets/ | 59 | 546,261 | 3 có `{% doc %}`; 2 blog dở |
| assets/ | 176 | 529,082 | 42 JS = 425,436 B raw (chưa minify/gzip); base.css 21,196; 1 JS blog dở; còn SVG |
| templates/ | 13 JSON | 33,846 | 2 blog dở |
| locales/ | 2 | 80,845 | en.default.json 21,517 · schema 59,328 |

## 2. layout/theme.liquid (43 dòng, 1,928 B; đã đọc đủ lượt này)
- `<html lang>` (:2), `id="top"` khi back_to_top_enable.
- `<head>`: meta (:4–5) → favicon (:6–8) → title (:9–12) → `social-meta` render (:13) → `base.css` (:14, không preload) → `css-variables` render (:15) → `content_for_header` (:16). Không font preload; không script trong head.
- `<body>`: skip-link (:20–22) → `header-group` (:23) → `<main>` (:24, `reveal-on-scroll` khi animations bật; `policy-styles` :25) → `<footer>` (:28–37: `footer-group` :29, `back-to-top` render :30–35) → `overlay-group` (:38) → defer `overlay-dialog.js` (:39), `cart-drawer.js` (:40), `search-drawer.js` (:41).
- Script theo trang: xem mục 7.

## 3. assets/base.css (21,196 B, 762 dòng; không đổi trong diff; vượt mềm 15 KB ~6.2 KB; minify/gzip CHƯA ĐO)
- Mục lục (dòng): 1 Token gốc 14 · 2 Token theme 105 (Grid 127/185, Button 144) · 3 Type 205 · 4 Font 248 · 5 Màu 254 · 6 Scheme 288 · 7 Reset 297 · Visually-hidden 489 · Skip 502 · 8 Kiểu chữ 522 · Heading 532 · Display 588 · Body 640 · Setting Display/Heading 706 · Body 730 · Thẻ 745.
- Tiện ích: `.visually-hidden` 489, `.skip-link` 502, `.heading-*` 532, `.display-*` 588, `.body-*` 640. Không `@layer`, không `@container`. Một luật `:where` (382).
- `@media`: 48em (191), 75em (198), reduced-motion (476); `@supports` (386).
- Dấu hiệu: `!important` 5 dòng (459, 478, 483–485); `:has()` 517; `outline-offset: 2px` 469.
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

## 4. Biến và preset chữ (không đổi trong diff; số đo 2026-12-26)
- **css-variables.liquid** (17,550 B): 91 khai báo `--stf-*`. `{% style %}` :194. Thiếu `{% doc %}`. Gọi từ `layout/theme.liquid:15`.
- **text-style-presets.liquid** (8,580 B): 40 biến fw + ls theo `theme_style`; thiếu `{% doc %}`; gọi từ `css-variables.liquid:230`.
- Tầng 4/5: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`.

## 5. config
- **settings_schema.json** (51,927 B, M): JSON.parse lượt này: 18 nhóm, 144 id, không trùng. Số id theo nhóm và type/default: chưa đo lại.
- **settings_data.json** (26,048 B, chưa commit): giá trị 2026-12-26 còn giữ: header scheme-1; announcement scheme-3; countdown, slideshow, footer scheme-2; radius_buttons rounded; font heading abril_fatface_n4, body dm_sans_n4, subheading azeret_mono_n4; theme_style 1; button_input_height lg. File có chú thích `/* */` nên JSON.parse lỗi: chưa đo lại.

## 6. Snippets (59; `{% doc %}`: 3 — newsletter-form, payment-icons, social-meta; 56 không có)
- **Đổi trong diff:** A 6 (back-to-top 5,278 B/111 dòng; reveal-on-scroll 2,687/40; sale-label 1,110/28; facet-buttons 4,477/107, gọi từ main-collection.liquid:112; facet-dialogs 11,216/267, gọi từ main-collection.liquid:218; outfit-set 31,493/766). M 19 (carousel 742 dòng · product-card 1,295 · facet-filters 541 · product-form 411 · localization-form 477 · scroll-row 311 · sticky-buy 310 · slide-frame 346 · overlay-dialog 348 và các file nhỏ khác). D 1 (product-set; không còn `render`; `sections/outfits.liquid:74` chỉ là chuỗi).
- **Blog dở (chưa commit):** article-card 6,709 · article-comments 11,899.
- **Không đổi trong diff (32):** button, cart-free-shipping, cart-line-edit-dialog, cart-line-item, cart-sheet, cart-summary, cart-tools, css-variables, header-nav (M chưa commit), icon, image-loading, media-caption, media-for-color, media-tokens, menu-drawer, payment-icons, policy-styles, product-fit, product-model, product-model-ar, product-stock, quantity-input, quick-view-dialog, rich-text, safe-rich-text, size-chart, social-icons, social-meta, text-link, text-style-presets, unit-price, video-source. Nơi gọi và `{% stylesheet %}` của từng file: chưa đo lại lượt này.

## 7. Assets JS, CSS và thẻ script
- CSS: base.css 21,196 B, vượt mềm ~6.2 KB. JS: 42 file, 425,436 B raw, chưa minify/gzip; không có trần JS (CLAUDE §1).
- **JS > 300 dòng (10):** cart-drawer-update 919 (41,275 B) · carousel-slider 510 · collection-facets 476 · collection-facets-update 426 · product-form 413 · look-view 405 (A) · cart-line-edit 376 · collection-tabs 341 · cart-page 333 · blog-filter 321 (dở).
- **JS mới (A, 4):** cart-drawer-empty 9,133 · look-view 17,352 · outfit-set 5,215 · shoppable-gallery 4,262. **JS đổi (M, 14):** carousel-slider, cart-drawer-update, cart-drawer, cart-page, localization-search, main-product-loader, main-product, product-card, product-form, product-videos, scroll-row, search-drawer-results, site-header, video-player.
- **Custom element:** 27 file có `customElements.define` (đo lượt này; trước là 23).

**Thẻ script in trong theme (không tính `sections/qa-*`; 35 thẻ có src + 1 inline):**
- Layout: `layout/theme.liquid:39` overlay-dialog.js defer · :40 cart-drawer.js defer · :41 search-drawer.js defer.
- Sections: collection-tabs.liquid:168 collection-tabs.js **module** · countdown-timer.liquid:123 countdown-timer.js defer · main-blog.liquid:126 blog-filter.js module (dở) · main-cart.liquid:175 cart-page.js defer, :181 scroll-row.js module, :184 product-card.js defer · main-collection.liquid:59 collection-facets.js defer · main-product.liquid:62 main-product-loader.js module · main-search.liquid:191 collection-facets.js defer · newsletter-popup.liquid:99 newsletter-popup.js defer · outfits.liquid:111 section-tabs.js module, :114 product-card.js defer, :115 product-set.js module, :116 outfit-set.js module · press-quotes.liquid:80 section-tabs.js module · product-recommendations.liquid:112 product-recommendations.js module · shoppable-gallery.liquid:120 shoppable-gallery.js module · site-footer.liquid:158 footer-accordion.js defer · site-header.liquid:178 account-loader.js defer, :244 site-header.js defer, :206 `<script>` inline (không src; chưa đọc) · video.liquid:175 video-player.js defer.
- Blocks: _product-share.liquid:34 product-share.js module · _product-videos.liquid:111 product-videos.js module · _slide-video.liquid:109 slide-video.js defer.
- Snippets: carousel.liquid:161 carousel-slider.js module · header-nav.liquid:124 header-nav.js defer · localization-form.liquid:208 localization-search.js module · menu-drawer.liquid:177 menu-drawer.js defer · product-card.liquid:583 product-card.js defer · scroll-row.liquid:43 scroll-row.js module · sticky-buy.liquid:92 sticky-buy.js module.
- Ld+json (không phải script theme): main-product.liquid:63, main-article.liquid:150.

**JS đọc lại thẻ script hoặc src của nó:**
- assets/main-product.js:56–57 `script[src*="carousel-slider"]` rồi import(`script.src`).
- assets/quick-view.js:67–68 cùng mẫu với nội dung fetch về.
- assets/cart-drawer-empty.js:21–22 lấy `script[src]` của HTML tải về rồi import từng src.
- assets/collection-facets-update.js:30–32 đọc `document.scripts` (`.src`) và `getAttribute('src')` trong vùng kết quả.
- assets/product-model.js:22 xóa `script[src*="/<name>/"]`.
- assets/collection-tabs.js:41 xóa mọi `<script>` trong nội dung (không đọc src).
- Không tính (đọc `data-src`, không phải thẻ script): cart-drawer-update.js:904, main-product-loader.js:136/210/217.

## 8. Sections, blocks, templates
- **Sections (44):** A 2 (cart-drawer-empty 140 dòng/5,149 B; look-product 206/8,798). M 14 liquid + 3 group JSON. Lớn (dòng): site-header 860 (33,769 B) · shop-the-image 543 · video 530 · main-collection 507 · site-footer 488 · shoppable-gallery 482 · search-drawer 449 · main-cart 421. Dở: main-article 359 · main-blog 312.
- **Blocks (36):** M 10 (gồm _product-media 465 dòng/22,602 B, LCP dự kiến; _gallery-image 484 dòng). Theme block công khai: button, custom-liquid, header, header-button, header-text, text-link.
- **Templates (13):** index.json 16,277 (M; fixture qa đã gỡ); blog.json, article.json (dở); còn lại không đổi trong diff.

## 9. Locales (một ngôn ngữ `en`, file mặc định `en.default.json`)
- en.default.json 21,517 B (M), en.default.schema.json 59,328 B (M); tên đúng quy ước. Số khóa: chưa đo lại (file có chú thích `/* */`). Số cũ 2026-12-26: 340 và 967 khóa lá.

## 10. Bất thường phát hiện (2026-12-29)
P1 chặn merge · P2 nên sửa hoặc ghi nợ.

**Mới hoặc đổi số:**
1. N91 **P2** Liquid > 300 dòng: 34 file, lớn nhất product-card 1,295 · site-header 860 · outfit-set 766 · carousel 742 · menu-drawer 546 · shop-the-image 543 · facet-filters 541 (luật code.md, CLAUDE §0.5).
2. N92 **P2** `{% style %}`: 11 file (trước 14). Chưa đối chiếu CLAUDE §3.
3. N93 **P2** 6 setting id không code nào đọc (grep lượt này: 0 dòng ngoài qa): badge_preorder_show, cart_installments, cart_shipping_calculator, cart_gift_wrapping, animations_style, animations_page_transition. Người dùng giữ tạm (2026-12-26).
4. N94 **P2** thiếu `{% doc %}`: 56/59 snippet.
5. N95 **P2** `<script src>` trong snippet (7): carousel:161, header-nav:124, localization-form:208, menu-drawer:177, product-card:583, scroll-row:43, sticky-buy:92.
6. N96 **P2** base.css vượt ngân sách mềm ~6.2 KB; `!important` 459, 478, 483–485; `:has()` 517.
7. N97 **P2** (mới) thẻ trùng: product-card.js ở main-cart:184, outfits:114 và snippets/product-card:583; scroll-row.js ở main-cart:181 và snippets/scroll-row:43; section-tabs.js ở outfits:111 và press-quotes:80; collection-facets.js ở main-collection:59 và main-search:191. Chưa đọc cơ chế chống nạp lặp.
8. N98 **P2** (mới) JS > 300 dòng: 10 file (mục 7); cart-drawer-update 919 dòng.
9. N99 **P2** `style="` tĩnh: 0 (lượt này 10 dòng, đều có Liquid hoặc là chú thích).

**Cũ, còn (chưa kiểm lại lượt này):** N59, N61 `style` động · N62 product-form.js · N63 `47%`/`47vw` · N65 dots carousel 320 px · N68 main-product.js qua data-src · N69–N71 product-form, "Related products" cứng · N72 module EAGER · N73 product-card.js · N74 joiner swatch · N79 image_loading cart-line-item · N84 slideshow `controls_style` cố định · N88 điều kiện nạp account-loader, site-header.js.

**Đã gỡ:** N90 (fixture `qa-product-card-hover` không còn trong templates/index.json); số cũ N75/N76/N80/N81/N82/N89 thay bằng số đo lượt này.

## 11. Không xác minh được
- `theme check`, `validate_theme`, gzip, LCP/CLS/Lighthouse: CHƯA CHẠY.
- Mục đích của 12 file A và 2 file blog dở: chưa đọc (chỉ đo tên, byte, dòng).
- `{% stylesheet %}`: chuỗi `{% stylesheet` khớp 7 file, chuỗi `stylesheet` khớp 115 file. Số đúng chưa chốt.
- Inline `<script>` sections/site-header.liquid:206, guard `customElements.get` của 27 file JS: chưa đọc đủ.
- settings type/default, số khóa locale và settings_data: chưa đo lại.

## 12. Nguồn thiết kế và tri thức (không đo lại lượt này; số đo 2026-12-26)
- `docs/design-system/` (không có `.xlsx`, không có việc xuất lại CSV):
  - `token-map.csv` 259,275 B, 2026-11-29, 932 dòng; cột: stt, nguon, collection_figma, mode, nhom, ten_figma, duong_dan_figma, loai, gia_tri_figma, alias_figma, ten_css_cu, bien_codebase, khai_bao_o, gia_tri_codebase, trang_thai, ghi_chu.
  - `theme-settings.csv` 33,396 B, 2026-12-24, 161 dòng; cột: stt, cap, nhom, muc_con, nhan, id, loai, lua_chon, mac_dinh_schema, preset_1–4, info, doc_o, bien_css, hieu_luc. Lỗi `bien_css` (87 dòng) chưa kiểm lại.
- `docs/knowledge/`: không tồn tại (chưa kiểm lại).
- `docs/`: `impact-map.md`, `foundation-requests.md`, `refactor-backlog.md`, `handoff.md`, `progress.md`; thư mục specs, tasks, plans, perf, reports.
