# Bản đồ codebase theme
Commit khảo sát: d06b200 · Ngày: 2026-12-12 · Chế độ: CẬP NHẬT (từ 05137d7) · Người lập: codebase-mapper

Đọc lại 36 file đổi từ 05137d7..HEAD: JS `product-card.js`, `quick-view.js` (MỚI); blocks 2; config `settings_schema.json` (node); locales (đếm khóa); sections 13 (`quick-view.liquid` MỚI); snippets 16 (`product-card-sizes`, `quick-view-dialog` MỚI). Phần không đổi giữ số cũ.

## 0. Tóm tắt
- Có: collection (banner, lưới, facet), list collections, search, drawers, overlay-dialog, product card (quick add, icon quick view, swatch, size grid).
- **Quick view (PRD-14) đã có khung:** vỏ `quick-view-dialog.liquid`, nội dung `sections/quick-view.liquid` (giá, radio biến thể, số lượng, Thêm giỏ, Mua ngay, carousel), JS `quick-view.js` nạp lười. Lõi gần nhất cho product page.
- Thiếu: `templates/product.json`, section sản phẩm chính, snippet giá, logic pre-order.
- JS 14 file: gzip 15,630 B, còn 370 B tới 16,000 B. Rủi ro: hết biên JS; `product-card.liquid` 47 KB; LCP lưới chưa đo.

## 1. Cấu trúc thư mục (đo 2026-12-12, node)
| Thư mục | Entry | Byte | Ghi chú |
|---|---|---|---|
| layout/ | 1 | 1,100 | không đổi |
| config/ | 2 | 77,220 | schema 51,320 (đổi); data 25,900 |
| sections/ | 28 (25 liquid + 3 json) | 184,877 | MỚI `quick-view`; 8 `qa-*` gitignored |
| blocks/ | 8 | 41,414 | |
| snippets/ | 20 | 205,138 | MỚI `product-card-sizes` 7,983, `quick-view-dialog` 1,981 |
| assets/ | 147 | 176,238 | 14 JS (raw 73,057); 132 SVG; base.css 20,998 |
| templates/ | 41 | 58,889 | tracked 5; KHÔNG `product.json` |
| locales/ | 2 | 42,743 | en 247 dòng; schema 898 dòng |

## 2. layout/theme.liquid (1,100 B, không đổi)
- `<head>`: meta → title → `base.css` (không preload) → `css-variables` → `content_for_header`. Không font preload, không `text-style-presets`, không `dir`.
- `<body>`: skip → header-group → main → footer-group → overlay-group → defer `overlay-dialog.js`, `cart-drawer.js`, `search-drawer.js`.
- `product-card.js` nạp `<script defer>` từng card (`product-card.liquid:503`); `quick-view.js` nạp lười `import()` (`product-card.js:89`).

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

## 4. Biến và preset chữ
- **css-variables.liquid** (16,759 B, không đổi, không `{% doc %}`): font, scale/tt/lh/ls, `--stf-button-*`, ~30 biến mỗi scheme, `--stf-badge-preorder-bg/-text` (:295–296).
- **text-style-presets.liquid** (8,580 B, không đổi, không `{% doc %}`): 40 biến fw+ls theo `theme_style`.
- Tầng 4/5 theo component: `--stf-product-card-*`, `--stf-main-collection-cols-*`, `--stf-collection-banner-*`, `--stf-lc-*`, `--stf-slideshow-*`.

## 5. config
- **settings_schema.json** (51,320 B; 17 nhóm; 144 id, không trùng). Scheme toàn cục: `header/announcement/countdown/slideshow/footer_color_scheme`, `back_to_top_color_scheme`, `drawer_color_scheme`, `modal_color_scheme`.
- **product_cards** (23 id): `card_color_scheme`, `card_quick_add_color_scheme`, `card_quick_view_color_scheme` (color_scheme, scheme-1) · `card_quick_view_show`, `card_quick_add_show`, `card_image_hover_zones`, `card_secondary_image_hover`, `card_show_price`, `card_show_compare_price`, `card_show_price_range`, `card_show_rating`, `card_swatches_show`, `card_show_vendor`, `card_swatch_rounded` (checkbox) · `card_quick_add_icon`, `card_quick_view_icon` (select, CHƯA đọc) · `card_image_ratio`, `card_content_alignment` (select) · `card_swatches_max` (range 3) · `card_title_max_lines` (range 0).
- **product_badges:** `badge_sale_show`, `badge_new_show`, `badge_soldout_show`, `badge_custom_show` (checkbox true) · **`badge_preorder_show` (checkbox true, KHÔNG ai đọc, N54)** · màu `badge_{soldout,sale,hot,new,preorder}_{bg,text}`.
- **Nút/chữ:** `radius_buttons`, `radius_product_cards`, `radius_product_badges` (select square) · `button_input_height` (select) · `type_button_font` (select body) · `type_button_weight` (select inherit) · `type_button_uppercase` (checkbox false) · `type_button_letter_spacing` (range 0) · `type_card_title_*`, `type_card_price_*`, `type_badge_*`.
- **Đã bỏ:** `card_quick_view_action` (N37). Quick view luôn modal.
- **settings_data.json** (25,900 B, không đổi): footer/slideshow/countdown scheme-2; header scheme-1; announcement scheme-3; radius `rounded`; heading `abril_fatface_n4`; body `dm_sans_n4`; `card_image_ratio` portrait_4_5.

## 6. Snippets (20 file; mọi file có nơi gọi, trừ fixture)
| Tên | Byte | Tham số chính (`*` bắt buộc) | stylesheet | Nơi gọi (dòng) |
|---|---|---|---|---|
| button | 7,285 | tag, href, type, label, style solid\|outline\|soft, icon, icon_position, name, value, form_id, accessible_label, class | Có | countdown-timer, cart-drawer, main-cart, main-search, newsletter-form |
| icon | 1,213 | name (`assets/<name>.svg`), class | Có | nhiều; product-card |
| carousel | 12,884 | id*, label*, slides*, count*, variant hero\|bar, controls_position, autoplay, interval, show_dots, landmark | Có + JS | announcement-bar:67, slideshow:27, quick-view:65 |
| overlay-dialog | 7,652 | id*, title*, variant drawer-end\|drawer-start\|modal\|popup, title_hidden, content, footer, header, scheme | Có | 8 nơi, gồm main-collection:260, quick-view-dialog:18 |
| quick-view-dialog | 1,981 MỚI | scheme | Không | main-collection:209 |
| product-card | 47,386 | product*, id_prefix, sizes, loading, fetchpriority, quick_view | Có | main-collection:197 |
| product-card-sizes | 7,983 MỚI | size_map*, map_token*, option_name* | Có | product-card:338 |
| quantity-input | 3,944 | quantity*, product_title*, key*, id_prefix, stepper, min, max, name | Có | cart-line-item:50; quick-view:155 |
| facet-filters | 15,172 | results*, form_id*, show_filters, show_count, open_default, swatch_size, show_sort | Có | main-collection:240 |
| pagination | 4,089 | paginate* | Có | main-list-collections:33; main-collection:214 |
| localization-form | 14,134 | part*, section_id*, location, show_* | Có | site-header, menu-drawer, site-footer |
| menu-drawer | 22,799 | section_id, menu, secondary_menu, drawer_style, logo | Có | site-header |
| cart-line-item | 6,773 | item*, index*, id_prefix, stepper | Có | cart-drawer, main-cart |
| newsletter-form | 7,198 | id_prefix*, variant, button_label* | Có | newsletter-popup, site-footer |
| slide-frame | 12,632 | block*, slide_index*, slide_count*, content*, image, priority, ratio | Có + style | `_slide-image`, `_slide-video` |
| text-link, social-icons | 3,419, 1,941 | href, label / class | Có | blocks; site-footer |
| css-variables, text-style-presets | 16,759, 8,580 | — | style / Không | layout head |
| search-result-card | 1,314 | product*, loading | Không (N11) | search-drawer, main-search, predictive-search |

`{% stylesheet %}`: không Liquid, không hai thẻ trong một file (kiểm bằng node, 0 vi phạm).

## 6b. Dùng lại cho product page (chưa có templates/product.json)
- **`sections/quick-view.liquid`** (17,322 B, 495 dòng; schema chỉ `name`): giá; radio biến thể (`product.options_with_values`); hidden `id` = `selected_or_first_available_variant`; quantity-input; "Thêm giỏ"; "Mua ngay" (`return_to` checkout); hết hàng; carousel ≤ 8 ảnh. Gọi `<url>?section_id=quick-view[&option_values=]`. JS `quick-view.js`. Cần tách snippet để dùng lại (N56).
- **`assets/quick-view.js`** (10,559 B, 245 dòng): cache HTML, đổi biến thể, số lượng, submit giỏ, nạp carousel-slider. Nạp lười từ `product-card.js:89`.
- **`quick-view-dialog.liquid`** (vỏ modal một lần trang) · **`product-card.liquid` + `product-card-sizes`** (thẻ, swatch, size grid, quick add; cho related products).
- **`button`, `quantity-input`, `carousel` (hero), `overlay-dialog`:** dùng được theo mục 6.
- **Giá:** KHÔNG có snippet; viết tay ở product-card:471–477 và quick-view:84–93. **Pre-order:** KHÔNG có logic; `product.requires_selling_plan` (product-card:110) tắt quick add.

## 7. Assets JS (đo 2026-12-12: `node tools/qa/js-size.cjs`, esbuild, không phải pipeline Shopify)
| File | Min | Gzip | Nạp |
|---|---|---|---|
| overlay-dialog / cart-drawer / search-drawer | 1,394 / 1,933 / 1,294 | 696 / 785 / 637 | defer, layout (eager) |
| product-card.js | 3,193 | 1,231 | defer per card; classic |
| quick-view.js | 4,914 | 1,979 | module, `import()` lười |
| carousel-slider.js | 4,748 | 1,912 | module, count > 1 |
| cart-drawer-update.js | 5,388 | 2,274 | module, khi mở/refresh |
| search-drawer-results.js | 2,479 | 1,185 | module, lazy |
| menu-drawer / site-header / countdown-timer / slide-video / newsletter-popup / footer-accordion | 3,519 / 1,581 / 1,735 / 1,650 / 1,460 / 679 | 1,406 / 749 / 872 / 784 / 735 / 385 | defer, theo điều kiện |

- **Tổng 14 file:** raw 73,057 · min 35,967 · **gzip 15,630 B**. Ngân sách 16 KB đo gzip: còn 370 B (16,000) hoặc 754 B (16 KiB). Đo minify không nén: 35,967 B, vượt 16 KB (N57).
- Eager mọi trang: gzip 2,118. Trang có card: 3,349. Quick view mở lần đầu: + 1,979 (+ 1,912 carousel nếu gallery > 1 ảnh).
- CSS: base.css 20,998 B; bundle `{% stylesheet %}`: CHƯA ĐO.

## 8. Sections, blocks, templates
- **main-collection.liquid** (21,306 B, 593 dòng): lưới `render 'product-card'` :197 với `quick_view: settings.card_quick_view_show` (:203); vỏ quick view khi bật (:208–209); facet :240; pagination :214; dialog :260. Không `section.index`.
- Khác: collection-banner, `_collection-card`, slideshow, `_slide-image` (LCP theo `image_priority`), `_slide-video`, site-header, site-footer, announcement-bar, countdown-timer, cart-drawer, search-drawer, newsletter-popup, main-search, trust-icons.
- **templates/** tracked: index, collection (221), list-collections, search, cart. Fixture gitignored: 28 `index.qa-*`, 2 `list-collections.qa*`, 6 `collection.qa-*`.

## 9. Locales (một ngôn ngữ `en`)
- **en.default.json** (7,665 B; 24 namespace cấp 1): `quick_view` 10 khóa; `product_card` 18 khóa; `main_collection`; `facets`.
- **en.default.schema.json** (35,078 B; 898 dòng): `product_cards`, `product_badges`, `main_collection`, `slide.positions`, `quick_view.name`. Đối chiếu khóa tự động: CHƯA làm.

## 10. Bất thường phát hiện
Mức: P1 phải sửa/quyết trước merge · P2 nên sửa/ghi nợ.

**Mới ở d06b200:**
- N54. **P2 (pre-order, cần quyết)** `config/settings_schema.json:1203` `badge_preorder_show` không ai đọc.
- N55. **P2** `assets/quick-view.js` (245 dòng) gom nhiều việc (§0.5 luật 1).
- N56. **P2** `sections/quick-view.liquid` (495 dòng) gộp giá, biến thể, form, gallery; tách `product-price`/`product-options` trước khi product page nhân đôi (luật 4).
- N57. **P2 (ngân sách)** gzip 15,630 B (còn 370 B); minify không nén 35,967 B. Cách đo chuẩn cần chủ dự án chốt.
- N58. **P2 (công cụ)** `tools/qa/js-size.cjs` regex `^\s*(import|export)\b` khớp `import(src)` ở `assets/product-card.js:89`: gắn "module" sai (file thật là classic). Nên đổi regex.
- N59. **P2** `style="…"` động trong Liquid: `product-card.liquid:298, :300, :398, :491`; `facet-filters.liquid:176`; `quick-view.liquid:136` (luật 2).
- N60. **P2** `css-variables.liquid`, `text-style-presets.liquid` không có `{% doc %}`.

**Cập nhật N cũ:**
- N37 (phần): đã bỏ `card_quick_view_action`; `card_image_hover_zones` đã đọc (product-card:58). Còn chưa đọc: `card_quick_add_icon` (:1537), `card_quick_view_icon` (:1597), `badge_preorder_show` (:1203).
- N40 (đóng): "Choose options" là `a[data-quick-view]` (product-card:437) mở quick view qua `product-card.js:85–93`.
- N49 (còn): `product-card.liquid:503` in `<script defer>` cho từng card. N50: chưa kiểm lại; LCP chưa đo.
- N38, N39, N41, N43–N48, N20–N36: chưa kiểm lại lượt này.
- Còn đúng: `assets/cart-drawer-update.js:56, :69, :74, :83` query lớp component khác (luật 3, P2).

## 11. Không xác minh được
- `theme check`, `validate_theme`: CHƯA CHẠY. JS đo bằng esbuild; chưa đo trình duyệt.
- `product-card.liquid`, `quick-view.liquid`: chỉ đọc grep và đoạn. CLS/LCP quick view và collection chưa đo; khóa locale chưa đối chiếu tự động; `docs/specs/quick-view.md` chưa đọc lại.

## 12. Nguồn thiết kế và tri thức
- **docs/design-system/** (không đổi từ 8e3e01c):
  - `token-map.csv`: 2026-11-29 · 259,275 B · 932 dòng · tiêu đề `stt,nguon,collection_figma,mode,nhom,ten_figma,duong_dan_figma,loai,gia_tri_figma,alias_figma,ten_css_cu,bien_codebase,khai_bao_o,gia_tri_codebase,trang_thai,ghi_chu` · cần xuất lại: không xác định (không có `.xlsx`).
  - `theme-settings.csv`: 2026-11-29 · 33,516 B · 162 dòng · tiêu đề `stt,cap,nhom,muc_con,nhan,id,loai,lua_chon,mac_dinh_schema,preset_1…preset_4,info,doc_o,bien_css,hieu_luc` · CẦN XUẤT LẠI: CÓ (`bien_css` hỏng 87 dòng từ lượt trước).
- **docs/knowledge/**: KHÔNG TỒN TẠI.
- **Tài liệu theme (`docs/*.md`):** `quick-view-liquid.md`, `quick-view-js.md`, `quick-view-dialog-liquid.md`, `product-card-liquid.md`, `product-card-js.md`, `product-card-sizes-liquid.md`, `main-collection-liquid.md`, `quantity-input-liquid.md`, `carousel-liquid.md`, `overlay-dialog-liquid.md`. Không có `button-liquid.md`.
- **Spec/kế hoạch:** `docs/specs/quick-view.md`, `docs/specs/product-card*.md`, `docs/plans/quick-view.md`, `docs/tasks/quick-view.md`.
