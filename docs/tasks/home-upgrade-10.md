# home-upgrade-10: task theo luồng (PRD-37)
Nguồn: `docs/plans/home-upgrade-10.md` (đã chốt, thay spec). 2026-12-28, task-planner. Trạng thái: ĐÃ DUYỆT, đang làm.

## 0. Chung
Đường đầy đủ, cỡ L. Trong mỗi luồng: liquid-builder → css-builder → js-builder. Viết ở nháp `../VN-003-home10`. Khung hình: `tools/qa/.state/video10/`.
Rủi ro perf: ảnh LCP (slide 1) có · JS lúc tải có (03, 05, 09) · đổi trạng thái có · CSS mọi trang có → perf-auditor chỉ ở Task.10.

| Task | Luồng | File được sửa | Ngày |
|---|---|---|---|
| 01 | khoa-chu | `locales/en.default.json`, `locales/en.default.schema.json` | 0,25 |
| 02 | slide-cuon | `snippets/carousel.liquid`, `assets/carousel-slider.js`, `sections/slideshow.liquid` | 0,5 |
| 03 | keo-hang | `snippets/scroll-row.liquid`, `assets/scroll-row.js` | 0,5 |
| 04 | khung-cuon | `sections/shop-the-image.liquid` | 0,5 |
| 05 | bo-do | `snippets/outfit-set.liquid` (mới), `assets/outfit-set.js` (mới, H1), `blocks/_outfit.liquid`, `sections/outfits.liquid` | 1 |
| 06 | video-nut | `sections/video.liquid`, `assets/video-player.js` | 0,5 |
| 07 | quoc-gia | `snippets/localization-form.liquid`, `assets/localization-search.js` | 0,5 |
| 08 | tim-kiem | `snippets/overlay-dialog.liquid`, `sections/search-drawer.liquid`, `sections/predictive-search.liquid`, `snippets/search-result-card.liquid`, `assets/search-drawer-results.js` | 1 |
| 09 | xem-bo | `sections/shoppable-gallery.liquid`, `blocks/_gallery-image.liquid`, `assets/shoppable-gallery.js` (mới, H1), `assets/look-view.js` (mới) | 1 |
| 10 | ghep-kiem | `templates/index.json`, fixture `index.qa-*.json`, xóa `snippets/product-set.liquid` (H2) | 1 |

02–09 chờ 01, không trùng file nào; 10 chờ 02–09. Trang thật: 01–09 không, 10 có và đo. Ước tính ban đầu, chưa hiệu chỉnh.

**Viết tắt.** E3 = Chromium, Firefox, WebKit. CR code-reviewer, FQ functional-qa, AA a11y-auditor, DF design-fidelity-qa. AC của 02–09 đo trên TRANG TĨNH ở scratchpad (markup theo hợp đồng, CSS chép từ stylesheet, JS từ `assets/` nháp, request giả; mẫu `tools/qa/complementary-products-static.cjs`). `gate` = `node tools/qa/gate.cjs <file.html> <selector> --width 320,375,1440`; SKIP là CHƯA KIỂM. Bằng chứng: log, số đo, ảnh ở 375 và 1440.

**AC ranh giới của MỖI task 02–09 (kiểm: CR; bằng chứng: log, diff, bảng luật → file:dòng):**
- **R1:** chỉ sửa file của mình; `theme check` 0 lỗi; `naming.cjs check` file mới FAIL=0, file cũ không thêm FAIL so với HEAD (Q00); `stylesheet-comments.cjs`, `preset-dupes.cjs` 0 phát hiện.
- **R2:** `rules/code.md` luật 1–5: 0 P1; 0 khai báo CSS lặp `base.css` hoặc snippet được render; 0 setting đổi `id` hay mất giá trị (B8); JS đạt CE2–CE5.

**AC block → task:** B1: 10-N1 · B2: 02-N1, N2 · B3: 03-N1, N2 · B4: 05-N1, N2, P1 · B5: 06-N2, A1 · B6: A của 05, 07, 08, 09 và 10-A1 · B7: 10-P1, P2 · B8: R2 · B9: 05-N3, 06-N3, 08-N3, 09-N4, 10-N3.

## Task.01 — khoa-chu (CSS, JS N/A)
Task sau không thêm khóa. **Storefront, 12 khóa mới:**
| Khóa | Chuỗi | Cho |
|---|---|---|
| `outfit_set.products_label` | Products in this outfit | 05 |
| `video.error` | This video can't be played. | 06 |
| `localization_form.search_placeholder` | Search | 07 |
| `search_drawer.clear` | Clear | 08 |
| `search_drawer.clear_label` | Clear search | 08 |
| `predictive_search.suggestions_heading` | Suggestions | 08 |
| `predictive_search.view_all` | View all search results | 08 |
| `look_view.title` | Shop this look | 09 |
| `look_view.previous` | Previous look | 09 |
| `look_view.next` | Next look | 09 |
| `look_view.products_label` | Products in this look | 09 |
| `look_view.position` | Look {{ index }} of {{ count }} | 09 |

**Schema, 5 khóa mới** (`gallery` viết tắt cho `shoppable_gallery`):
| Khóa | Chuỗi |
|---|---|
| `video.settings.playback.info` | The video has one play and pause button, with no sound, timeline or full screen controls. |
| `shop_the_image.settings.products_layout.info` | Grid: on large screens, the products scroll beside the image. On phones, shoppers swipe through them. |
| `gallery.image_block.settings.image.info` | With a video, this is its cover. Leave empty to use a picture from the video. |
| `gallery.image_block.settings.video.label` | Video |
| `gallery.image_block.settings.video.info` | Optional. Plays without sound when the mouse is over it, and in the window that opens. |

**Schema, đổi chuỗi 6 khóa cũ:**
| Khóa | Chuỗi mới |
|---|---|
| `video.settings.playback.label` | Autoplay |
| `video.settings.playback.options.click` | Off: plays with sound when clicked |
| `video.settings.playback.options.auto` | On: plays without sound, in a loop |
| `slideshow.settings.controls_position.info` | Applies on all screen sizes. With Right, scrolling over the slideshow goes through the slides first. |
| `gallery.settings.columns_desktop.info` | Phones show one image and part of the next. With 5, medium screens show 4. |
| `gallery.image_block.settings.products.info` | Clicking the image opens a window with these products. Their number shows on the image. |

**Dùng lại:** `carousel.*`, `slideshow.label`, `scroll_row.*`, `shop_the_image.*`, `outfits.*`, `product_set.*`, `product_card.{adding,added,add_error}`, `products.product.*`, `cart_drawer.view_cart`, `video.*`, `localization_form.*`, `search.*`, `search_drawer.{loading,error}`, `predictive_search.*`, `quick_view.{loading,error}`, `shoppable_gallery.*`, `accessibility.close`.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 01-N1 | Diff khớp nguyên văn ba bảng, lệch 0 | CR |
| 01-R1 | JSON hợp lệ; số khóa = trước + 17; 0 khóa cũ mất; `theme check` 0 lỗi | CR |

P, A: không áp dụng (chỉ chữ).

## Task.02 — slide-cuon (mục 3)
Đọc: `blocks/_slide-image.liquid`, `blocks/_slide-video.liquid`. **Liquid:** chỉ sửa ghi chú cũ `carousel.liquid:193`.
**Bước 1, CSS** (`:421-425` đang `overflow: hidden`): track dọc `overflow: hidden auto; overscroll-behavior-y: auto`, slide `scroll-snap-stop: always`; chỉ khi có `.carousel__controls`, vì class `--controls-end` in cả khi có một slide.
**Bước 2, js-builder, BẮT BUỘC trước khi viết JS:** trang tĩnh 3 slide cao 900 px + 2000 px bên dưới, chỉ CSS. Ghi bảng E3: 1 nấc chuột (100 px) từ slide 1; 3 nấc cách 700 ms; nấc kế ở slide cuối; cuộn ngược → `track.scrollTop`, `scrollY` sau 1,5 s. Đạt 02-N1, N2 ở cả ba thì KHÔNG thêm JS.
**Bước 3, chỉ khi bước 2 trượt:** nghe `wheel` không passive trên track khi `isVertical` và ≥ 2 slide. Bỏ qua `ctrlKey`, `|deltaX| > |deltaY|`. Còn slide theo hướng cuộn: `preventDefault()`, `go(index ± 1)` một lần, khóa tới khi slide yên và hết quán tính. Ở slide đầu/cuối: không chặn. Không gọi `go()` vượt biên: nó quay vòng (`carousel-slider.js:343`).
**LƯU Ý**
- `handleEvent` đã nhận `wheel` passive (`:79`, `:210`) và gọi `endSlide()`: nấc thứ hai giữa lúc trượt làm gãy hiệu ứng.
- `data-sliding` tắt snap (`carousel.liquid:652`): kiểm lại lượt tự chạy cuối → đầu khi track cuộn được.
- Hover dừng tự chạy (`:253`), reduced motion `instant` (`:351`) đã có: không viết lại.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 02-N1 | 1440×900, chuột trên khung: 1 nấc = 1 slide; ở slide 3 nấc kế làm `scrollY` > 0; cuộn ngược 3 → 2 → 1 rồi mới tới trang | FQ, E3 |
| 02-N2 | Không kẹt: 30 nấc xuống cách 50 ms → `scrollY` > 0; 30 nấc lên → 0 | FQ, E3 |
| 02-N3 | Carousel ngang, "Bottom", 1 slide: computed `overflow`, `scroll-snap-type` như trước; nút, chấm, phím vẫn đổi slide | FQ, bảng trước/sau |
| 02-P1 | CPU ×4, 10 nấc: 0 tác vụ > 50 ms (QJ1), 0 `layout-shift` ngoài track (QJ3) | FQ, Chromium |
| 02-A1 | Tab vào track rồi mũi tên, PageDown đổi slide; vùng live nói một câu mỗi lần khách đổi (QJ6); hover dừng, rời chạy tiếp | AA, E3 |

Script giữ: `carousel-glide`, `carousel-behavior`, `slideshow-t04-n1`. **ĐỔI:** `slideshow-controls-touch` (giả định track dọc không cuộn).

## Task.03 — keo-hang (mục 4, 9)
Đọc: `assets/product-card.js`, `sections/{collection-tabs,featured-collections}.liquid`. Liquid N/A: đủ hook `data-row-list`.
**Hợp đồng:** JS đặt `data-dragging` trên `<scroll-row>` từ lúc quá ngưỡng tới khi hàng đứng yên. **CSS** theo nó: `scroll-snap-type: none; scroll-behavior: auto; user-select: none; cursor: grabbing`; `cursor: grab` khi có chuột và không `data-static`; `(width < 48em) and (hover: none)` ẩn `.scroll-row__controls`.
**JS** trên `this.list`, có `signal`: `pointerdown` chỉ nhận chuột trái, bỏ qua `input, select, textarea` và `data-static`. Quá 5 px mới `setPointerCapture`. Chặn `dragstart`. Sau khi kéo chặn đúng MỘT `click` ở pha capture, cờ tự xóa ở tác vụ kế. Thả: hàng đã dời ≥ 50 px thì tới mép thẻ kế theo hướng kéo (thả quá mép ≤ 4 px thì về mép đó), dưới 50 px thì mép gần nhất (sửa 2026-12-28), RỒI mới bỏ `data-dragging`. `pointercancel`, `lostpointercapture`, gỡ phần tử: dọn hết.
**LƯU Ý**
- Bỏ `data-dragging` ngay khi thả thì hàng nhảy cứng về mép (snap mandatory, `scroll-row.liquid:110`).
- Xem nhanh nghe `click` ở `document` pha bubble (`product-card.js:180`): chặn tại hàng là đủ.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 03-N1 | 1440, 8 thẻ: kéo 200 px → `scrollLeft` đổi ≥ 150, dừng ở mép thẻ ± 2 px, 0 điều hướng; bắt đầu trên ảnh, link, nút đều vậy | FQ, E3 |
| 03-N2 | Lệch ≤ 5 px vẫn mở link; click đầu SAU khi kéo mở link; Ctrl+click, chuột giữa, ô chọn trong thẻ như cũ | FQ, E3 |
| 03-N3 | 375 cảm ứng: không mũi tên, vuốt được; 375 có chuột: còn mũi tên | FQ, Chromium, WebKit |
| 03-P1 | Kéo 3 s, CPU ×4: 0 tác vụ > 50 ms (QJ1); 0 `layout-shift` ngoài hàng | FQ, Chromium |
| 03-A1 | Tab qua mọi thẻ: thẻ được đưa vào khung; mũi tên giữ tên và trạng thái ở hai đầu | AA, E3 |

Script giữ (Task.10): `product-recommendations-behavior`, `media-sections`, `collection-tabs`.

## Task.04 — khung-cuon (mục 5; JS N/A: CSS đủ)
Đọc: `snippets/{scroll-row,media-caption,product-card}.liquid`.
**Liquid:** bỏ `--follow` (`:129-133`); thêm modifier `--framed` khi là lưới, có media, có sản phẩm; `columns_mobile` `'1.2'` cho cả hai kiểu; thêm `products_layout.info`.
**CSS ≥ 48em, `--framed`:** hai cột `stretch`; `.s-shop-the-image__products` `contain: size; overflow-y: auto; overscroll-behavior-y: auto`, không snap; ảnh `max-height: calc(100svh - var(--stf-sh-height, var(--stf-size-56)))`. **< 48em, lưới:** hàng vuốt ngang có snap, thẻ rộng `(100% - gap) / 1.2`.
**LƯU Ý**
- Khung cuộn cắt vòng focus: đệm 4 px, lề âm 4 px như `scroll-row.liquid:106-107`.
- `contain: size` khi không có ảnh hoặc ở `--single` làm khung cao 0: không áp.
- Kiểm viền `--bordered` ở cả lưới và hàng vuốt; một sản phẩm rộng 100 % ở 375.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 04-N1 | 6 và 8 sản phẩm, 768 và 1440: khung cao bằng khối ảnh ± 1 px (H3); cuộn hết sản phẩm rồi nấc kế cuộn trang, cả hai chiều | FQ, E3 |
| 04-N2 | 375: ảnh trên, 1 + 0,2 thẻ (± 2 px), vuốt được; `carousel` không đổi; 1–2 sản phẩm không có khoảng cuộn trống | DF, ảnh |
| 04-P1 | CLS vùng ≤ 0,01 (QC1); ảnh thẻ tải 1–1,5 lần pixel cần ở 375 mật độ 2 và 1440 (QH2) | DF, `gate` |
| 04-A1 | Tab tới từng thẻ: thẻ vào khung, vòng focus đủ (QC4), ở 1440×900 và 1024×500; 320 px và chữ 200 % không cuộn ngang (QC3) | AA, E3 |

**ĐỔI:** `shop-the-image-focus` (dựa vào `--follow`).

## Task.05 — bo-do (mục 6)
Đọc: `snippets/{product-set,media-tokens}.liquid`, `assets/{product-set,product-tabs,section-tabs}.js`. `product-set.js` không cần sửa.
**Liquid:** `outfit-set` nhận `products`, `id_prefix`, `set_name`; chuyển logic giá, hết hàng, > 50 biến thể, gói đăng ký từ `product-set`:
```
<outfit-set class="sn-outfit-set" data-tabs-src>
 form 'product' #OutfitSetForm-<prefix> [data-product-set][data-set-name][data-text-adding|added|failed|partial]
  .sn-outfit-set__stage > n × div#OutfitSetPanel-<prefix>-<i>[data-set-item]: ảnh, link tên, giá (hook data-set-price-*),
                          select hoặc input ẩn items[k][id], items[k][quantity]
  .sn-outfit-set__tabs[data-outfit-tabs][aria-label] > n × a#OutfitSetTab-<prefix>-<i>[data-panel][href=sản phẩm]: ảnh alt="", tên ẩn
  câu not_included · nút submit · p[role=status][data-set-status] · template[data-set-cart-link]
```
Một sản phẩm: không in cột tab. Không in `data-set-add-one` (H4). `outfits` nạp thêm `outfit-set.js` (module).
**CSS:** mọi khung chung ô `1 / 1`; `[inert]` → `visibility: hidden`; có JS mà chưa `data-upgraded`: chỉ hiện khung đầu; `scripting: none`: khung xếp dọc, ẩn cột tab. Tab ở bên phải, mục chọn gạch chân 2 px.
**JS** `outfit-set.js`: import `product-tabs.js`; đặt `role`, `aria-orientation="vertical"`, `aria-controls` (từ `data-panel`), `aria-selected`, `tabindex`; `connectTabs`; chặn điều hướng khi bấm không phím phụ; thêm Space, mũi tên lên/xuống; `data-upgraded`.
**LƯU Ý**
- **Bẫy chính:** `product-tabs.js:15` đặt `hidden`, `base.css:458` là `display: none !important` → mất chiều cao, layout nhảy. Nghe `product-tabs:select` (đồng bộ): bỏ `hidden`, đặt `inert` cho khung không chọn; form vẫn gửi ô trong `inert`.
- `outfits.liquid:26-62` cắt chuỗi HTML: `id="` đầu tiên sau `data-outfit-label` phải là id khối; tên trống in đúng `data-set-name=""`.
- Không dùng `data-section-tab*` bên trong: `section-tabs.js` nhận nhầm.
- Dữ liệu thử (K2): 6 sản phẩm, một hết hàng, một chỉ có link, tên 120 ký tự, có giá giảm.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 05-N1 | Đổi biến thể món 2, sang món 3, "Add all": body có mọi món còn hàng, đúng `id` đã chọn | FQ, E3 |
| 05-N2 | Giá, giá gạch theo ô chọn; lỗi 422 hiện ở status; hai section cùng trang: 0 `id` trùng | FQ, Chromium |
| 05-N3 | Tắt JS: mọi món chọn và gửi được. Chặn `outfit-set.js` hoặc `product-tabs.js`: tab là link, "Add all" vẫn chạy | FQ, Chromium, WebKit |
| 05-P1 | Đổi qua mọi món và lúc nâng cấp: CLS 0, cao không đổi ± 1 px | FQ; 375, 1440 |
| 05-A1 | axe 0 (QH7); Tab chỉ dừng ở tab đang chọn; mũi tên, Home, End giữ focus; khung ẩn không vào được | AA, E3 |
| 05-A2 | Tương phản 4 scheme (QC2); 320 px, chữ 200 % (QC3); tab ≥ 44×44 (QC5) | AA, `gate` |

Script giữ: `outfits-errors`. **ĐỔI:** `outfits-cart`, `outfits-a11y`, `outfits-nojs`, `outfits-resilience` (nút từng món, class cũ).

## Task.06 — video-nut (mục 7)
Đọc: `snippets/{video-source,icon}.liquid`.
**Hợp đồng (09 dùng lại):** `<video-player data-mode="click|auto">` có `<video>`, MỘT `button[data-video-toggle][hidden]` với `aria-label`, `data-label-play`, `data-label-pause`; tùy chọn `[data-video-status][data-label-loading][data-label-error]`. JS ghi `data-state` = `idle|loading|playing|paused`.
**Liquid:** bỏ `data-video-cover`; một nút phủ khung cho hai chế độ, đĩa icon ở giữa; status in ở cả hai chế độ; giữ `controls` trong HTML (B9); thêm `playback.info`.
**CSS:** đĩa 64 px; ẩn bằng `opacity` khi `playing`; hiện khi hover, `:focus-visible`, và ở `auto` khi `(hover: none)`. Vòng focus hai màu trên cả khung, giữ kiểu `:271-278` (A8).
**JS:** cả hai chế độ `video.controls = false`, `tabIndex = -1`, hiện nút. Click: phát có tiếng ↔ dừng; hết phim về `idle`. Hỏng: về `idle`, nói `video.error`, nút còn; bỏ lối trả bộ gốc (`:98`, `:133`, `:183-188`).
**LƯU Ý**
- `play()` nằm trong chính cú bấm (`:122`): Safari mới cho phát tiếng.
- Ảnh bìa có thể là LCP: không đổi `loading`, `fetchpriority` (`video.liquid:64-72`); giữ `poster` trong suốt (C12).

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 06-N1 | `click`: phát, dừng, chạy tiếp từ chỗ cũ; 0 bộ gốc; player khác phát thì player này dừng | FQ, E3 |
| 06-N2 | `auto`: vào khung thì phát tắt tiếng; dừng bằng chuột, chạm, Enter, Space và không tự phát lại khi cuộn về; reduced motion không tự phát | FQ, E3 |
| 06-N3 | Tắt JS: bộ gốc phát được. File 404: nút còn, đúng một câu lỗi | FQ, Chromium, WebKit |
| 06-P1 | 0 request video trước khi bấm (`click`) hoặc trước khi vào khung (`auto`); đổi trạng thái 0 `layout-shift` | FQ; 375, 1440 |
| 06-A1 | Tên nút đổi đúng Play/Pause; vòng focus quanh cả khung; icon trên đĩa ≥ 3:1; `forced-colors` còn thấy | AA, E3 |
| 06-A2 | 375 cảm ứng, đang tự phát: icon pause luôn thấy | AA, ảnh |

**ĐỔI:** `video-player` (tìm `data-video-cover`, `controls`), `video-player-auto` (vị trí nút).

## Task.07 — quoc-gia (mục 1)
Đọc: `snippets/{overlay-dialog,menu-drawer}.liquid`, `assets/overlay-dialog.js`, `sections/{site-header,site-footer}.liquid`.
**Liquid:** `title_hidden: true`; `<h3>` nước thêm `visually-hidden`, `<h3>` ngôn ngữ giữ; `search_threshold` 8 → 2; placeholder và icon `search` trong ô. Giữ `data-localization-search-*`.
**CSS:** mục đang chọn và hover nền `--stf-scheme-bg-secondary`; cao theo nội dung, trần `--stf-localization-max`. Nút đóng ở hộp neo chỉ hiện khi focus: `overlay-dialog.liquid:284-304` đã có. < 48em: nút đóng luôn thấy.
**JS:** lần gõ đầu ghi `--stf-localization-height` = chiều cao hộp lên dialog, xóa ở `overlay:close`; CSS dùng làm `min-height`.
**LƯU Ý**
- `--search` đang ép cao cố định (`:398-400`): với 2–7 nước hộp trống nửa dưới.
- Hộp chân trang lật LÊN: lọc làm hộp co thì ô tìm trôi, nên phải giữ chiều cao.
- Giữ gạch chân mục đang chọn (`:454-458`): riêng nền xám không đủ phân biệt.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 07-N1 | 2, 4, 40 nước; chỉ nước, chỉ ngôn ngữ, cả hai: 0 chữ "Country/region" nhìn thấy, luôn có ô tìm, bố cục như `d-country-01` | DF; 375, 1440 |
| 07-N2 | Gõ "viet", chuỗi không khớp, xóa: lọc đúng, status một câu, ô tìm dịch 0 px ở cả hộp xuống và hộp lật lên; mở lại thì ô trống | FQ, E3 |
| 07-P1 | Mở, lọc, đóng: 0 `layout-shift` của trang (QJ3); cờ `lazy` | FQ, Chromium |
| 07-A1 | Dialog có tên; focus vào, Tab, Esc, focus về nút mở; axe 0 | AA, E3 |
| 07-A2 | Chữ trên nền thường, đang chọn, hover ≥ 4,5:1 ở 4 scheme (QC2); 320 px, chữ 200 % (QC3); mục focus không bị ô tìm dính che | AA, số đo |

Script giữ: `localization-t01`, `localization-search-fn`. **ĐỔI:** `localization-dropdown-{fn,pos,a11y}`, `localization-t04-{cfg,deco}`, `localization-search-a11y` (ngưỡng 8, tiêu đề, kích thước).

## Task.08 — tim-kiem (mục 2)
Đọc: `assets/{search-drawer,overlay-dialog}.js`, `sections/main-search.liquid` (cũng gọi `search-result-card`, `:128`).
**Liquid:**
- `overlay-dialog`: chỉ THÊM biến thể `drawer-top` (doc, CSS).
- `search-drawer`: `variant: 'drawer-top'`; thêm `button[type=button][data-search-clear][hidden]`. Giữ mọi `id` `SearchDrawer-*`.
- `predictive-search`: cột `.predictive-search__suggestions` (h3, tối đa 5 link tới trang tìm) từ `predictive_search.resources.queries`; không có thì không in cột. Chữ in `query.text | escape | highlight: predictive_search.terms`, KHÔNG in `styled_text`. Bộ sưu tập thành thẻ ảnh. Nút `button[type=submit][form="SearchDrawer-Form"]` chữ `view_all`. Chỉ có gợi ý: in gợi ý và câu "No results".
- `search-result-card`: thêm tham số tùy chọn `sizes`; không truyền thì HTML như cũ.
**CSS:** `drawer-top` rộng 100 %, trượt từ trên, trần `100dvh - var(--stf-size-64)`, backdrop không blur. Vùng cuộn duy nhất vẫn là `.overlay-dialog__body`; hàng tab dính trên, "View all" dính đáy, `scroll-padding` bằng hai phần đó. ≥ 48em hai cột, lưới 3; < 48em gợi ý một hàng vuốt, lưới 1. `.highlight` dùng màu scheme.
**JS:** `resources[type]` (`search-drawer-results.js:45`) thêm `query`; hiện/ẩn Clear theo ô nhập; Clear: xóa, về trạng thái trống, focus ô nhập.
**LƯU Ý**
- `queries` KHÔNG có trong tài liệu Liquid; tài liệu Ajax xác nhận `resources[type]` nhận `query`. Xác nhận ở 10-N2 (H5).
- Đoạn HTML trả về không kèm CSS: viết ở `search-drawer.liquid` (`:95`).
- Hộp cao 560–640 px, chữ 200 %: vẫn cuộn được và thấy "View all" (C15).

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 08-N1 | 8 sản phẩm, 3 bộ sưu tập, 2 trang, 3 gợi ý: như `d-search-02` (1440), `m-01` (375); cuộn hết vẫn thấy ô nhập, tab, "View all" | DF, ảnh |
| 08-N2 | Clear, đổi tab, gõ nhanh, lỗi 500, 0 kết quả, chỉ gợi ý, ô trống: đúng trạng thái, không hiện kết quả cũ | FQ, E3 |
| 08-N3 | Tắt JS: icon tìm mở `/search`. Chặn `search-drawer-results.js`: Enter gửi form | FQ, Chromium |
| 08-P1 | Gõ → tải → kết quả → đổi tab → Clear: mỗi bước CLS ≤ 0,01 (QC1); ảnh thẻ đúng cỡ (QH2) | FQ, Chromium |
| 08-A1 | axe 0 ở: trống, có kết quả, 0 kết quả, lỗi; Esc đóng, focus về icon; vùng live một câu mỗi kết quả (QJ6) | AA, E3 |
| 08-A2 | Chữ tô ≥ 4,5:1 ở 4 scheme (QC2); điều khiển không bị phần dính che, cao 600 và 900, chữ 200 % (QC4); 320 px (QC3) | AA, số đo |
| 08-R3 | 5 biến thể `overlay-dialog` cũ: diff chỉ thêm dòng. Chữ khách gõ (`<b>x`, `"&`) in ra dạng chữ (L5) | CR, diff |

Script giữ: `overlay-dialog-behavior`, `search-drawer-t03a-n1`, `search-drawer-t04-n2`. **ĐỔI:** `search-drawer-t02-fidelity`, `-t04-fidelity`, `-t03b-n` (tham số), `-t07-a11y`.

## Task.09 — xem-bo (mục 10)
Đọc: `assets/{quick-view,product-form,product-card,video-player}.js`, `sections/quick-view.liquid`, `snippets/{overlay-dialog,video-source,media-tokens}.liquid`.
**Liquid:** gốc `<shoppable-gallery data-look-view-src data-product-form-src data-video-player-src>`; nạp `shoppable-gallery.js` (module); bỏ `product-set.js` và dòng notice. Block thêm setting `video`; ảnh trống thì dùng `video.preview_image`.
```
<li class="b-gallery-image" data-look>
 <a data-look-open href=<sản phẩm 1>> ảnh alt="" · video[data-look-video] muted loop playsinline preload="none" tabindex="-1" aria-hidden
   · nhãn aria-hidden: icon cloth-hanger + số · tên ẩn: shop_products_named </a>
 <noscript> link từng sản phẩm khi ≥ 2 </noscript>
 <template data-look-template> [data-look-media]: ảnh lớn hoặc <video-player data-mode="auto"> theo Task.06
   · [data-look-thumbs][role=group][aria-label] > button[data-look-product][data-product-url][aria-current] </template>
```
0 sản phẩm: không link. Một sản phẩm: vẫn mở hộp, không in ảnh nhỏ. Một hộp mỗi section: `overlay-dialog` `modal`, `id="LookView-<section.id>"`, `title_hidden`; trong có `[data-look-slot="media"]`, `button[data-look-step="-1"|"1"]`, `[data-look-slot="thumbs"]`, `[data-look-product-content]`, `p[role=status][data-look-status]` với `data-loading|error|adding|added|failed|position`.
**CSS:** lưới tràn viền, `gap: 0`, ≥ 48em theo `columns_desktop`; < 48em hàng vuốt, thẻ 80 %; vòng focus vẽ vào trong. Hộp ≥ 48em hai cột, chỉ cột phải cuộn; < 48em toàn màn hình; cột sản phẩm có `min-height` chừa sẵn.
**JS lúc tải, `shoppable-gallery.js`:** link thêm `role="button"`, `aria-haspopup="dialog"`; bấm hoặc Space không phím phụ → `import(look-view.js)`; hover chuột phát video, rời thì dừng, trừ reduced motion.
**JS khi bấm, `look-view.js`:**
- Mở hộp NGAY bằng nội dung `template`, rồi tải `productSectionUrl(url, 'quick-view')`; chỉ nhận phản hồi mới nhất.
- **Bỏ phần ảnh:** trong tài liệu DOMParser lấy `[id^="QuickViewTitle-"]`, chỉ `importNode` phần tử CHA của nó (cột thông tin): ảnh không vào trang nên không tải. Gọi `installStyle`.
- **Tránh trùng id** với hộp xem nhanh có sẵn (`quick-view.liquid:17`): trước khi chèn, thêm tiền tố `LookView-<section.id>-` vào `id`, `for`, `form`, `aria-labelledby`, `aria-describedby`, `aria-controls`; cùng một hàm cho lần đầu và mỗi lần đổi biến thể.
- **Mạng lỗi:** import, tải hoặc phân tích hỏng → `location.assign` tới sản phẩm đó. Lỗi khi đổi biến thể: giữ nội dung cũ, status nói `error`.
- `bindProductForm` với `AbortController` riêng mỗi sản phẩm; `onAdded` đóng hộp; đóng: hủy request, focus về link đã bấm.
**LƯU Ý**
- `media-tokens` thay token ĐẦU TIÊN: ảnh lưới đứng trước `template`; ảnh trong `template` ghi thẳng `sizes`, `loading`.
- Nút lên/xuống ở hai đầu dùng `aria-disabled`, không `disabled`, để giữ focus; một bộ thì không in.

| ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|
| 09-N1 | 4 bộ (4, 3, 1, 2 sản phẩm; 2 video): lưới, nhãn số, hộp như `z-styled-01` (1440), `m-03` (375) | DF, ảnh |
| 09-N2 | Mở, đổi sản phẩm, đổi cỡ, sang bộ 2; bấm nhanh 5 lần khi phản hồi trễ 1,5 s: chỉ nội dung cuối hiện; "Add to cart" gửi đúng biến thể, một lần | FQ, E3 |
| 09-N3 | Lỗi 500, mất mạng, chặn `look-view.js` hoặc `product-form.js`: tới trang sản phẩm. Có hộp xem nhanh cùng sản phẩm: 0 `id` trùng | FQ, Chromium, WebKit |
| 09-N4 | Tắt JS: link tới sản phẩm dùng được; block cũ chỉ có ảnh, sản phẩm hiện đúng | FQ, Chromium |
| 09-P1 | Trước khi bấm: 0 request `look-view.js`, video, ảnh hộp; hộp hiện ≤ 200 ms ở CPU ×4 (QJ2); sản phẩm về: cột ảnh dịch 0 px | FQ, Chromium |
| 09-P2 | Ảnh lưới đúng cỡ, cả ảnh ngang trong khung dọc (QH2, C11); CLS vùng ≤ 0,01 | CR, `gate` |
| 09-A1 | Hộp có tên; Tab vòng trong hộp, Esc, focus về link; đổi bộ nói "Look 2 of 4" một lần; axe 0 khi tải và khi xong | AA, E3 |
| 09-A2 | Cao 600 và 900, chữ 200 % (QC4); 320 px (QC3); nhãn, nút, vòng focus trên ảnh sáng và tối (QC2); video trong hộp dừng được bằng phím và chạm | AA, số đo |

**ĐỔI:** `gallery-cart`, `gallery-a11y` (ngăn kéo cũ). Giữ: `quick-view-t03b-func`, `quick-view-t04-func`.

## Task.10 — ghep-kiem
1. Lead ghép nháp vào thư mục chính. 2. `templates/index.json`, `review_gallery`: bộ 1–4 có 4, 3, 1, 2 sản phẩm còn hàng (kiểm `/products/<handle>.js`); bộ 2 thêm video `shopify://files/videos/demo-home.mp4`, bộ 4 `shopify://files/videos/hero-video-mobile.mp4`; giữ `id` block. 3. Fixture `index.qa-home-h3-gallery.json` thêm bộ có video. 4. H2. 5. Sửa các script "ĐỔI": FAIL trên code cũ, PASS trên code mới.
Mỗi lượt trang thật: một trang, tối đa 2 AC hoặc một trình duyệt.

| Lượt | ID | Tiêu chuẩn, ngưỡng | Kiểm |
|---|---|---|---|
| 1 | 10-R1 | Trang chủ 200, tải lên 0 lỗi, số sản phẩm 4, 3, 1, 2; `theme check` 0 lỗi; Grep 0 nơi gọi `product-set` | CR |
| 2–4 | 10-N1 | Mục 1–7, 9, 10 khớp cột "Trong video" của kế hoạch, chuột 1440 và chạm 375, 0 ô trượt | FQ, mỗi lượt một trình duyệt |
| 5 | 10-N2 | `/search/suggest` với "bag" có `queries`, chữ được tô; "View all" tới `/search?q=bag` | FQ |
| 5 | 10-N3 | Trang chủ tắt JS: tìm, mua cả bộ, phát video, link bộ dùng được | FQ, `outfits-nojs` |
| 6 | 10-N4 | "Add all" và "Add to cart" trong hộp: giỏ đúng món, đúng biến thể; dọn giỏ | FQ, `outfits-cart`, `gallery-cart` |
| 7–8 | 10-A1 | axe 0 mọi mức: trang chủ, bảng tìm, hộp bộ đồ, hộp nước, ở 375 và 1440 | AA |
| 9 | 10-N5 | Trang sản phẩm, giỏ, bộ sưu tập, menu, thanh thông báo như cũ | FQ, các script "giữ" |
| 10 | 10-P1 | CLS trang ≤ 0,1, mỗi section PRD-37 ≤ 0,01, lúc tải và cuộn hết trang | perf-auditor |
| 11 | 10-P2 | Lighthouse trung vị 5: A11y 100; Perf ≥ 79 mobile, ≥ 95 desktop; LCP ≤ 2,61 / 1,28 s; TBT ≤ 494 ms, trừ nhiễu đo; ghi byte JS, CSS | perf-auditor, `lighthouse-store.mjs`, đo xen kẽ hai bản |
| 12 | 10-A2 | NVDA, VoiceOver: slideshow, bộ đồ, hộp bộ đồ, tìm kiếm | người dùng (CHỜ NGƯỜI) |

## Câu hỏi mở (mặc định đã ghi trong task)
- **H1.** Kế hoạch thiếu hai file JS: `outfit-set.js` (nối cột ảnh với `product-tabs.js`), `shoppable-gallery.js` (hover, nạp `look-view.js` khi bấm). Mặc định: tạo.
- **H2.** Sau 05, 09 không còn nơi gọi `snippets/product-set.liquid`. Mặc định: xóa ở Task.10; `product-set.js` vẫn dùng.
- **H3.** Mục 5, ảnh có chú thích bên dưới. Mặc định: khung cao bằng ảnh cộng chú thích.
- **H4.** Bộ đồ mất nút "Add" từng món, như video. Mặc định: bỏ, mua lẻ qua link sản phẩm.
- **H5.** Nếu 10-N2 không có `queries`: cột gợi ý tự ẩn, báo người dùng.
- **H6.** Hộp bộ đồ dùng section `quick-view` nên có thêm số lượng, "Buy it now", "View details" mà video không có. Mặc định: giữ.

## Lịch sử
- 2026-12-28: lập bản đầu.
- 2026-12-28, Task.01 ĐẠT (01-N1, 01-R1; script `h10-verify.cjs`, theme check 0 lỗi).
- 2026-12-28, Task.03 phần CSS xong: K1, K2, K3 ĐẠT trên trang tĩnh Chromium. HỎI LEAD về đơn vị ngân sách CSS "200 B" (lead giao thiếu đơn vị): chốt tính theo GZIP cho cả PRD-37; số đo +131 B gzip, +485 B minified.
- 2026-12-28, Task.09 phần Liquid xong (đọc code; render thật để Task.10). Lệch được duyệt: gốc là `<shoppable-gallery>`; block 0 sản phẩm không có `data-look` nên không tính vào "Look x of n"; bỏ nạp `product-card.js` (js-builder phải kiểm ngăn giỏ vẫn cập nhật). CR soát `if` lồng 4 cấp ở `_gallery-image.liquid`.
- 2026-12-28, Task.05 phần Liquid xong (đọc code + trang tĩnh chạy `product-set.js` thật; render thật để Task.10). Cột tab có thêm `role="group"` cho lúc tắt JS: duyệt.
- 2026-12-28, Task.08 phần Liquid xong (đọc code; render thật ở 10-N2). Lệch được duyệt: gợi ý có `' & " < >` không tô chữ (tránh hiện `&amp;`); `drawer-top` sửa một dòng trong `{% doc %}` chứ không thêm dòng. 10-N2 kiểm thêm: `query.text`, `collection.products.first`, `highlight` nhiều từ, chữ `<b>x`, `"&`.
- 2026-12-28, Task.02 Bước 1–2 xong: S1, S3 ĐẠT, +24 B gzip. Bảng đo: Firefox, WebKit đạt chỉ bằng CSS; Chromium (Playwright) nấc 100 px bị snap kéo về, khách kẹt → cần JS (Bước 3, đã giao). Chuột và trackpad thật CHƯA KIỂM.
- 2026-12-28, Task.09 phần CSS xong, đo trang tĩnh Chromium: K1–K4, 09-P2 ĐẠT, +889 B gzip; lead xem ảnh: sát video. R1 naming KHÔNG ĐẠT (5 N1: ghi đè class `overlay-dialog__*` dưới class riêng, y như `quick-view.liquid:187-205`): lead nhận là NGOẠI LỆ, gộp biến thể "hai cột toàn màn hình" vào `overlay-dialog` ở đợt refactor. CÒN THIẾU: biểu tượng play trên ảnh bộ có video (video mẫu có), liquid + css bổ sung sau phần JS.
- 2026-12-28, Task.05 phần CSS xong: K1–K5 ĐẠT trên trang tĩnh, đổi khung lệch 0 px ở E3, 897 B gzip (cũ 1199). Lead chốt: ảnh giữ `lazy` (section không đứng đầu trang). Lệch nhận: 768 và 375 với 6 món, cột ảnh nhỏ cao hơn ảnh bộ khoảng 90 px; xem lại ở DF Task.10 với 3–4 món của bản demo.
- 2026-12-28, Task.08 phần CSS xong, đo trang tĩnh E3: K2–K4 ĐẠT, +657 B gzip; lead xem ảnh 1440: khớp bố cục. R1 naming KHÔNG ĐẠT (+16 dòng, class `predictive-search__*` buộc phải viết ở `search-drawer` vì đoạn HTML trả về không kèm CSS): lead nhận NGOẠI LỆ, để refactor. Đợt đầu agent sửa file bằng script `apply.cjs` thay vì Edit; lead đã soát diff `overlay-dialog` (đúng phạm vi), CR soát hai section. Lệch so video: chữ tô đậm thay vì vàng; thẻ không có badge giảm giá, giá gạch (thẻ tìm kiếm cũ vốn không có): xét ở vòng rà.
- 2026-12-28, Task.05 phần JS xong: 05-N1, N2, N3, P1, A1, J1 ĐẠT trên trang tĩnh (912 B gzip). Chưa kiểm: Cmd+click, chuột giữa Safari thật. Task.05 VIẾT XONG, chờ CR và Task.10.
- 2026-12-28, Task.03 phần JS xong: 03-N1, N2, P1, A1, J1 ĐẠT trang tĩnh; 03-N3 Chromium ĐẠT, vuốt WebKit CHƯA KIỂM (Playwright không có); +919 B gzip. RTL CHƯA KIỂM. VIẾT XONG, chờ CR và Task.10.
- 2026-12-28, H5 GIẢI: `/search/suggest.json` ở theme review (lead gọi, 3 từ khóa) trả `queries` cho "bag" (bag, shoulder bag) và "dress"; "mini d" trả rỗng. Dữ liệu có; Liquid `resources.queries` còn chờ 10-N2.
- 2026-12-28, Task.06 phần Liquid xong (L1–L4, R1 ĐẠT, đọc code); CSS đang làm, JS sau. `video-player.js` cũ thoát sớm khi thiếu `[data-video-cover]`: chế độ click chưa chạy tới khi JS xong.
- 2026-12-28, Task.04 phần Liquid xong (L1–L4, R1 ĐẠT, đọc code). Lead chốt: `--framed` cần có ẢNH (chỉ chú thích thì không); một sản phẩm: `sizes` chia 1. CSS đang làm.
- 2026-12-28, Task.02 phần JS xong (+488 B gzip): 02-N1, N3, P1, A1, J1–J3 ĐẠT trang tĩnh. 02-N2: xuống ĐẠT; lên ĐẠT ở Chromium, WebKit; **Firefox KHÔNG ĐẠT**: cuộn lên một mạch từ dưới trang thì về y=0 nhưng slideshow vẫn ở slide 3 (trình duyệt giữ chuỗi cuộn cho trang, JS không nhận được). Lead nhận GIỚI HẠN ĐÃ BIẾT: khách không kẹt, nghỉ một nhịp rồi cuộn là đổi slide. Ghi nhận: kéo trackpad rất chậm chỉ qua một slide tới khi nghỉ 200 ms. Chuột, trackpad thật: CHỜ NGƯỜI. naming/preset/comments chưa chạy: giao CR.
- 2026-12-28, Task.08 phần JS xong (+97 B gzip): 08-N2, P1 (CLS), A1, J1 ĐẠT E3 trang tĩnh; 08-N3 chặn module ĐẠT, tắt JS trang thật để Task.10. Esc khi ô có chữ: Chromium, Firefox cần 2 lần (hành vi gốc của ô search). VIẾT XONG. Code-reviewer đang rà 02, 03, 05, 08 (luồng `ra-code-1`).
- 2026-12-28, Task.06 phần CSS xong (−39 B gzip): K1, K2, 06-A1 (CSS), 06-A2, 06-P1 (CSS) ĐẠT trang tĩnh E3. Lead chốt: tên nút luôn khớp icon. JS đang làm.
- 2026-12-28, Task.09 phần JS xong (861 + 1758 B gzip): 09-N2, N3, P1, A1, J1, J2, L5 ĐẠT trang tĩnh E3 (WebKit hover kiểm bằng lượt dò mp4; 72 ms mở hộp ở CPU ×4). Đang bổ sung: `data-product-card-src`, biểu tượng play, nhãn đảo màu khi hover. Chạy lại `check-look.cjs` khi `video-player.js` mới xong. P2 trùng lặp `stopVideos`/`loadQuickAdd`: để refactor.
- 2026-12-28, Task.07 phần Liquid xong (L1–L4 ĐẠT, đọc code). Lead nhận ngoại lệ naming cho `__search-box`, `__search-icon` (theo kiểu tên cũ của file). Sửa dữ kiện sai trong LƯU Ý: luật nút đóng ở `overlay-dialog` chỉ áp cho `--dropdown`, không áp cho hộp này. CSS đang làm.
- 2026-12-28, Task.09 bổ sung xong (+81 B gzip): biểu tượng play, `data-product-card-src`; nhãn đảo màu đã có sẵn; `check-look` 44/44. CR đang rà (luồng `ra-code-2`).
- 2026-12-28, dữ liệu demo cho Task.10 bước 2 (còn hàng theo `products.json` đã lưu; soát lại `/products/<handle>.js`): look_1 long-satin-dress, gold-metallic-heeled-sandals, seashell-clutch-bag, square-handbag · look_2 satin-midi-dress, heeled-sandals, beaded-shoulder-bag + `demo-home.mp4` · look_3 satin-open-back-midi-dress · look_4 mock-neck-midi-dress, platform-heel-sandals + `hero-video-mobile.mp4`. Sửa bằng Edit, KHÔNG chạy lại `review-home.cjs --apply` (đè chữ đã sửa).
- 2026-12-28, CR vòng 1 (02, 03, 05, 08): 02, 03, 05 PASS có ghi chú; 08 FAIL một P1. #1 P1 `search-drawer.liquid:27` bỏ `| escape` sau `t` · #2, #3, #5 P2 JS → js-builder đang sửa (`sua-ra-1`) · #4, #8 P2 `outfit-set.liquid` → css-builder · #9, #10 và giá gạch thẻ tìm kiếm (C5, tham số `show_sale` + `product-price`) → liquid-builder · #6, #7 để refactor. AA soát: ở bộ đồ, khung sản phẩm đứng trước cột tab trong DOM. C2 tài liệu: impact-map cho `scroll-row`, `carousel`, `overlay-dialog`, `search-result-card`, `outfit-set`.
- 2026-12-28, CR vòng 1 (09): PASS có ghi chú, 0 P0/P1, 7 P2. P2-2, 3, 4, 5, 6 cùng 08 #1, #9 (phần search), #10, C5 → liquid-builder (`sua-ra-2`). P2-1 (đang thêm giỏ mà đổi bộ, đóng hộp) → js-builder sau. P2-7 (gói đăng ký không mua được trong xem nhanh, có sẵn từ trước): backlog. Còn chờ giao: `carousel.liquid:24` ghi chú sai, `outfit-set.liquid` #4, #8.
- 2026-12-28, `sua-ra-2` xong: F1–F9 (08 #1, #9, #10, C5; 09 P2-2..P2-6) đã sửa, theme check 0 lỗi, validate_theme 6/6. Giá thẻ tìm kiếm: biến thể có giá thấp nhất. Task.10 kiểm thêm: CSS `product-price` trong đoạn `/search/suggest`; sửa regex giá ở `search-drawer-t01-n.cjs`. P2-1 (`look-view.js`) đang làm (`sua-ra-3`).
- 2026-12-28, Task.04 phần CSS xong (+186 B gzip): 04-N1, N2, P1, A1, K1 ĐẠT trang tĩnh E3 (Tab thật Safari, vuốt thật CHƯA KIỂM). Lead nhận: 1–2 sản phẩm căn giữa dọc; ở 1440×900 khối ảnh + chú thích cao 947 px, DF xem trên trang thật. VIẾT XONG, chờ CR cùng 06, 07.
- 2026-12-28, Task.06 phần JS xong (−28 B gzip): 06-N1, N2, N3, A1 (JS), J1 ĐẠT E3 trang tĩnh; 06-P1 ĐẠT Chromium, Firefox (WebKit Windows bỏ qua `preload="none"`, không do JS). VIỆC MỞ cho 09: `look-view.js` phải dùng `template.content.cloneNode(true)` thay `document.importNode`, không thì WebKit không nâng cấp `<video-player>` lần mở đầu. CR đang rà 04, 06 (`ra-code-3`).
- 2026-12-28, Task.07 phần CSS xong (+80 B gzip): 07-N1 (tự kiểm), A2, K1, P1 ĐẠT trang tĩnh E3; naming FAIL 32 → 31, hai mục mới (`.overlay-dialog__close`, `--stf-od-line`) lead nhận. Lệch: dòng cao 44 px (mẫu ~40), rộng 240 (mẫu ~200). JS đang làm.
- 2026-12-28, `sua-ra-4` xong: CR #4, #8 và ghi chú `carousel.liquid:24` đã sửa; 899 B gzip, ảnh trước/sau giống từng byte ở E3. `script-10` đang viết `tools/qa/home10.cjs`, `outfits-cart.cjs`, `gallery-cart.cjs`; các script "ĐỔI" còn lại sửa sau bản demo (nợ).
- 2026-12-28, `sua-ra-1` xong: CR #2, #3 (gồm mũi tên RTL), #5 sửa, tái hiện FAIL → PASS ở E3, hồi quy 0 FAIL mới; +103 và +66 B gzip. Nợ nhỏ: Home/End trên track ngang chưa thử cùng lỗi #5. `a11y-1` đang kiểm 05, 08 trên trang tĩnh.
- 2026-12-28, CR vòng 1 (04, 06): FAIL, 0 P0, 2 P1 code. #2 P1 (tỉ lệ adapt), #5, #6, #8, #9 → css-builder đang sửa (`sua-ra-5`); lead chốt #8: khung cuộn chỉ khi `(min-height: 36em)`; #6: hiện câu lỗi khi có `data-error` trên `<video-player>`. CHỜ GIAO js-builder `video-player.js`: #1 P1 (xoay màn hình lúc dừng rồi phát lại thì về 0: chỉ `reselectSource()` khi `idle`), #4 (đổi reduced motion xóa lựa chọn dừng), #7 (bấm lúc đang tải phải hủy được), đặt/bỏ `data-error`. #3 script QA cũ: nợ sau bản demo. #10 gộp hàng vuốt vào `scroll-row`: refactor.
- 2026-12-28, Task.07 phần JS xong (+94 B gzip): 07-N2, A1 (JS), J1 ĐẠT E3 trang tĩnh. Sót: gõ chuỗi khớp MỌI dòng thì ô tìm nhảy 34 px ở hộp lật lên; lead nhận đề xuất đổi `min-height` thành `height` ở `localization-form.liquid:389`, làm chung `sua-ra-6` (js-builder: `video-player.js` #1, #4, #7, `data-error`).
- 2026-12-28, `sua-ra-3` P2-1 xong: ca a–d 24/57 FAIL → 0/57 ở E3; `check-look` còn 2 FAIL WebKit do webm của trang thử, không do code. NỢ: đóng hộp rồi POST lỗi thì không có câu báo (phải sửa `product-form.js`). Đang sửa `cloneNode` cho Safari cùng luồng.
- 2026-12-28, AA vòng 1 (05, 08, trang tĩnh): axe 0 trong component. FAIL: P0 05-A1 mũi tên đưa focus tới tab ngoài màn hình (`preventScroll`), P1 08-A2 tab tìm kiếm bị cắt ở chữ 200 % → `sua-a11y-1` cùng P2-1, P2-2. 08-A1, tương phản, 320 px ĐẠT. Lead giữ thứ tự DOM khung trước, tab sau (khớp thứ tự nhìn). NỢ P2: đọc giá mới khi đổi biến thể trong bộ đồ (`product-set.js`); tên tab món hết hàng chưa nói hết hàng; `replaceChildren` có thể làm mất focus trong kết quả tìm. Các nơi khác dùng `product-tabs.js` với `preventScroll`: soát ở lượt AA sau.
- **2026-12-28, LƯỢT CUỐI PHIÊN 28-12** (người dùng: làm nốt, không giao mới). `script-10` xong: `tools/qa/home10.cjs` (N1–N7, N9, N10), `outfits-cart.cjs`, `gallery-cart.cjs`; chỉ mới chạy trên trang tĩnh (Chromium 1440 PASS gần hết). Lệnh (Git Bash, gốc repo, thêm `MSYS_NO_PATHCONV=1 QA_NO_POPUP=1`; theme review: `PREVIEW_THEME_ID=193390805288`; chia `--only` để mỗi lệnh < 90 s): lượt 2–4 `node tools/qa/home10.cjs --browser chromium|firefox|webkit --width 1440|375 [--only N1,N2]` (WebKit theme dev: `QA_BASE=https://127.0.0.1:9242`) · lượt 5 `--only N2`, `gallery-cart.cjs chromium 1440 nojs` · lượt 6 `QA_PATH=/ node tools/qa/outfits-cart.cjs chromium 1440 all,setb`, `QA_PATH=/ node tools/qa/gallery-cart.cjs chromium 1440 add,addkey`. CHƯA có script: `outfits-nojs`, tìm kiếm và video khi tắt JS. Soát trên trang thật: `price-css`, `literal-markup` của N2 (FAIL trên trang tĩnh do markup giả).
- 2026-12-28, lượt cuối: `look-view.js` đổi sang `cloneNode(true)`. Lỗi Safari KHÔNG TÁI HIỆN trong hộp thật (chỉ xảy ra khi trang chưa từng `customElements.define`; ở đây `shoppable-gallery` luôn define trước): sửa này là phòng ngừa. Lần mở đầu ĐẠT E3; `check-look` vẫn 2 FAIL WebKit do webm; `check-adding` 0/57.
- 2026-12-28, phiên 15:5x, CR vòng 1 (07) và vòng 2 (04, 06, 09), luồng `ra-code-4`, đọc code: PASS, 0 P0/P1, 4 P2; #1 P1, #2 P1, #4, #6 (section video), #7, #8, P2-1, `cloneNode` đã sửa đúng. P2 mới: (1) chú thích sai `localization-form.liquid:251-252`; (2) `z-index: 1` viết cứng `:401`; (3) `shop-the-image` khung cuộn thấp hơn một thẻ khi ảnh ngang, CHƯA ĐO → đo ở DF Task.10; (4) `_gallery-image.liquid` video hỏng trong hộp xem bộ không hiện câu lỗi cho người nhìn. (1), (2), (4) → css-builder. C2: impact-map cho `localization-form`, `video-player.js`, `product-form.js`, `product-card.js`.
- 2026-12-28, CR vòng 2 (02, 03, 05, 08), luồng `ra-code-5`, đọc code: PASS, 0 P0/P1, 4 P2. Dữ kiện lead ghi ngược: 08 #1 là BỎ `| escape` kép sau `t`, code đã đúng. Nội dung 02 #2, 05 #4/#8, 08 #9/#10 không được ghi khi nhận báo cáo vòng 1 (lead sót): lead nhận bằng chứng FAIL → PASS của builder, CR đọc lại cả file không thấy lỗi mới. P2-1 `carousel-slider.js` `onKey`: Home/End ngay sau Next trên track ngang có thể để chấm, `inert` ở slide cũ (chưa chạy thử) → js-builder. P2-3 `search-drawer.liquid`: chừa cuộn 64 px, hàng tab cao 68 px → css-builder. P2-2, P2-4 (tab tìm kiếm tự viết, `toTop` dựa ruột dialog): refactor. Task.10 thử thêm: kéo chuột trên thẻ có quick add và nút video, hàng gợi ý giỏ trống, tab đề xuất trang sản phẩm, `/search`. C2: impact-map cho `scroll-row`, `carousel`, `overlay-dialog`, `search-result-card`, `outfit-set`.
- 2026-12-28, AA vòng 2 (05-A1, 08-A2, trang tĩnh E3), luồng `a11y-2`: 08-A2 ĐẠT (36 tổ hợp, axe 0). 05-A1 KHÔNG ĐẠT, P1: vòng focus của tab bộ đồ bị cắt 4 px ở mép trên (P0 vòng 1 đã hết); sửa `scroll-margin-block-start: var(--stf-space-4)` ở `outfit-set.liquid:365`, thử tiêm CSS đạt 9/9. P2: 375 px chữ 200 % không thấy tab "Pages" còn phía sau; link gợi ý bị cắt 27–42 px bên trái khi Shift+Tab ở 320 px chữ 200 %. Lead chốt QC4 = không bị che HẾT (WCAG 2.4.11 AA), vì thẻ cao hơn khoảng trống. CHƯA KIỂM: đi phím qua link trong WebKit (bản Windows bỏ qua `<a>`; lead xác nhận bằng trang trống) → Safari thật, CHỜ NGƯỜI. Hồi quy video E3: Chromium, Firefox 43/43; WebKit 39/43, cả 4 do trình duyệt thử (`preload`, `<a>`), không do theme.
- 2026-12-28, `sua-css-2` xong (builder tự chấm, trang tĩnh E3): 05-A1 hết cắt vòng focus 18/18 tổ hợp (trước FAIL 18/18); bóng mờ báo còn tab ở `.predictive-search__tabs`; câu lỗi video hiện trong hộp xem bộ (tương phản ≥ 6,2:1, shift 0); token và chú thích ở `localization-form`. +182 B gzip cả bốn file. Lead xem ảnh: đạt. VIỆC MỞ: lead ghi sai số chừa trên hàng tab (`--stf-size-80`, hàng thật cao 68 px), ở chữ 200 % thẻ bị che thêm (60 % → 40 % còn thấy) và WebKit cuộn thêm 32 px → chỉnh thành `calc(var(--stf-size-64) + var(--stf-size-4))` ở `search-drawer.liquid:123, 284, 395`, sau khi `sua-js-2` đo xong. Nợ: `forced-colors` của bóng mờ, Safari thật.
- 2026-12-28, hồi quy tĩnh mọi bộ sau các sửa của phiên trước (lead chạy, 16:2x): khung cuộn 04 khung = ảnh ± 0 px, cuộn nối sang trang đủ hai chiều; hàng kéo 201/201; xem bộ 136/138, 2 FAIL WebKit do webm; 07 axe 0, ô tìm dịch 0 px, tương phản thấp nhất 4,63:1; tìm kiếm 42/38/38, 0 FAIL.
- 2026-12-28, `sua-js-2` xong: P2-1 Home/End track ngang KHÔNG TÁI HIỆN (0/20 lệch ở E3, 5 phím, LTR và RTL), không sửa, ĐÓNG. `search-drawer-results.js:126` thêm `focusin` cuộn đích `:focus-visible` vào khung: link gợi ý cắt 13–61 px → 0 px, thẻ vừa khung thấy trọn ở Firefox (trước 20–36 %); check-search 42/38/38, 0 FAIL; +60 B gzip. Giữ `reveal(tab)` riêng cho bấm chuột. Chưa kiểm: Safari thật.
- 2026-12-28, CR RÀ NHỎ phần sửa hôm nay (`ra-code-6`): PASS, 0 P0/P1, 3 P2. #1 (chú thích `reveal`) lead KHÔNG nhận: bỏ `reveal` ở đường mũi tên thì Firefox cắt tab 21 px (`sua-js-2` đã đo). NỢ: #2 câu trạng thái hộp xem bộ có thể che câu lỗi video vài giây; #3 khối CSS "đưa câu lỗi ra khỏi visually-hidden" lặp ở `video.liquid`, `_gallery-image.liquid` → refactor. CẦN ĐO: Shift+Tab từ thẻ về hàng tab khi cuộn giữa chừng, `scrollTop` thân hộp có nhảy không.
- 2026-12-28, `chua-68` xong: phần chừa trên 68 px (`search-drawer.liquid:123, 284, 395`), a2 36/36, axe 0, g3 cắt ngang 0. Ngưỡng H3 (thẻ còn thấy ≥ 60 %) do lead tự đặt: KHÔNG ĐẠT, 40 % ở cao 600 chữ 200 % vì thẻ cao 557 px hơn khoảng trống; QC4/WCAG 2.4.11 (không bị che hết) vẫn ĐẠT. Lead nhận, NỢ cho refactor: `min(…, 15dvh)` hoặc bỏ dính tab ở cửa sổ thấp.
- 2026-12-28 17:0x, Task.10 bắt đầu: đã ghép 23 file vào thư mục chính (bản trước ở `tools/qa/.state/home10-tests/main-backup/`), theme dev chạy, theme check 0 lỗi, 10 sản phẩm demo còn hàng. H5 XÁC NHẬN trên cửa hàng: `/search/suggest` với "bag" có cột gợi ý, chữ tô, giá gạch. 10-N1 Chromium 1440: N1, N3, N4, N5, N6, N7, N10 0 FAIL, CLS 0, 0 lỗi console; N9 FAIL ca kéo 200 px (thẻ rộng 448 px, thả về mép gần nhất nên bật lại) → js-builder `keo-mep`.
- 2026-12-28 17:2x, Task.10 trên theme dev (lead chạy script, dữ liệu trang chủ demo): `keo-mep` xong, CR PASS (0 P0/P1), 03-N1 ĐẠT trên cửa hàng (kéo 200 px: 0 → 456 và 0 → 342). 10-N1 Chromium 1440, 375 và Firefox 1440: 0 FAIL của theme. 10-N2 ĐẠT (gợi ý, chữ tô, 3 cột, View all, Clear, chữ `<b>` in dạng chữ). 10-N3 ĐẠT Chromium, WebKit (`tools/qa/home10-nojs.cjs`, mới). 10-N4 ĐẠT Chromium 1440 (`outfits-cart` all, setb, price, tabs; `gallery-cart` add, addkey biến thể đúng, err, ids, nomodule). Vuốt slideshow 375: mỗi cú một slide, hết thì trang cuộn, hai chiều (sự kiện chạm thật qua CDP). Đã sửa lỗi của script: số giỏ đọc cả câu ẩn, giá trong tên biến thể khi một giá, vuốt bằng `synthesizeScrollGesture`, chuỗi `<b>x` có kết quả.
- 2026-12-28, 10-A1 ĐẠT (a11y-auditor độc lập, theme dev, Chromium): axe 0 ở sáu trạng thái × 1440, 375; Tab hai chiều 151/149 điểm dừng, không bẫy; ba hộp giữ và trả focus; tab bộ đồ 36/36 (05-A1 ĐẠT sau sửa); Shift+Tab trong hộp tìm không nhảy cuộn; video hộp xem bộ dừng bằng phím, reduced motion không tự phát. Nợ P2: (1) vòng focus thẻ kết quả tìm bị đè cạnh trên, dưới (`snippets/search-result-card.liquid:43`, hướng sửa `outline-offset` âm); (2) ô màu ở "Shop the bags" 1440×600 sát đáy, vòng focus thấy một phần (`snippets/product-card.liquid`, chưa so với bản trước PRD-37). CHƯA KIỂM: nút axe `color-contrast` incomplete (42 ở 1440, 16 ở 375), `video-caption` xem bộ 2, bộ đồ thứ hai, xem bộ 3 và 4. CHỜ NGƯỜI: NVDA/VoiceOver, Safari và thiết bị cảm ứng thật.
- 2026-12-28 18:2x, 10-N5 ĐẠT (lead, theme dev, Chromium): sản phẩm, giỏ, tìm kiếm, bộ sưu tập, danh sách bộ sưu tập ở 1440 và 375 không lỗi JS, HTTP, Liquid, ảnh hỏng, cuộn ngang; xem nhanh mở và đóng; `collection-tabs` switch, keyboard, cls 0 FAIL; `overlay-dialog-behavior` và `search-drawer-t03a-n1` (27/27) đạt. Hộp quốc gia: `localization-search-fn` N1, N3, editor ĐẠT, N2 FAIL do ca cũ bấm nút X bằng chuột (thiết kế mới ẩn X trên máy tính, chỉ hiện khi focus bàn phím); đã thử riêng: bấm ra ngoài và Enter trên X đều đóng. CHƯA KIỂM: đổi biến thể nhanh trong xem nhanh (script không tìm được sản phẩm mẫu), kéo hàng ở trang sản phẩm và giỏ (hàng không đủ dài để cuộn), phần còn lại của N2.
- 2026-12-28, 10-P2 đo trên theme review 193390805288 (Lighthouse 13.6, trang chủ, 3 lượt hợp lệ mỗi thiết bị, nghỉ 90 s, trung vị): mobile Perf 85 (85, 85, 91), A11y 100, LCP 2,66 s, TBT 436 ms, CLS 0; desktop Perf 97 (97, 91, 97), A11y 100, LCP 1,22 s, TBT 0, CLS 0,001. Mốc trước PRD-37: mobile 79, 2,61 s, 494 ms; desktop 95, 1,28 s. **Mobile KHÔNG ĐẠT mục tiêu 91 và LCP 2,5 s** (không tụt so với mốc); desktop ĐẠT.
- 2026-12-28, tài liệu lô 2 XONG. Phát hiện: CSS `overlay-dialog` 5.448 B min, VƯỢT trần 5.120 B người dùng duyệt 2026-12-26 (`docs/tasks/overlay-dialog.md`, AC-T0204-P1) vì thêm biến thể `drawer-top`; lúc rà không ai đo. CHỜ NGƯỜI DÙNG: nâng trần hay chuyển CSS `drawer-top` sang `search-drawer`. `tools/qa/slideshow-controls-touch.cjs` còn giả định track dọc không cuộn: phải sửa.
- 2026-12-28, tài liệu lô 1 và 3 XONG. Thêm hai trần CSS cũ bị vượt, CHỜ NGƯỜI DÙNG cùng câu hỏi `overlay-dialog`: `localization-form` 4.811 B min (trần 4.700, chốt 17-12); `search-drawer` 5.696 + `main-search` 1.534 B min (trần 3,2 KB của PRD-09). Nợ P2: (a) máy tính bảng cảm ứng từ 48em không thấy nút đóng hộp quốc gia, phải chạm ra ngoài (suy từ CSS, chưa thử máy thật; hướng sửa: hiện nút ở `hover: none`); (b) `product-set.js` còn nhánh `ADD_ONE` không markup nào dùng, chú thích đầu file nhắc snippet đã xóa; (c) `outfits-a11y`, `outfits-nojs`, `outfits-resilience` còn viết cho markup cũ. Giá gạch trong kết quả tìm trên theme đã tải lên: thấy đúng ở ảnh `review-search-1440.png`.
- 2026-12-28, tài liệu lô 4 và 6 XONG. Lead đo `css-size.cjs`: thêm hai trần bị vượt, `video` 3.912 B min (trần 3.850), `shop-the-image` 4.130 (trần 3.100). Tổng NĂM trần CSS vượt mà không lượt rà nào bắt: AC của Task.02–09 không chép trần của block cũ. CHỜ NGƯỜI DÙNG quyết.
- 2026-12-28, tài liệu lô 5 XONG, C2 đủ. Thêm trần CSS vượt: `shoppable-gallery` + `_gallery-image` 6.646 B min (trần 2.120 của `home-h3`). Đã báo người dùng năm trần kia và đề xuất bỏ trần từng file; CHỜ TRẢ LỜI. Nợ thêm: fixture `index.qa-home-h3-gallery.json` chưa có block video; 10-P1 CLS từng section chưa đo; `gallery-a11y.cjs`, `outfits-a11y.cjs`, `video-player.cjs`, `video-player-auto.cjs`, `shop-the-image-focus.cjs`, `localization-search-a11y.cjs` còn viết cho giao diện cũ.
- 2026-12-28 tối, merge `dev` faab8ca4. Người dùng "Đồng ý": bỏ trần CSS từng file, nên mọi dòng "vượt trần", "chờ người dùng" về CSS ở trên hết hiệu lực; đổi hai câu ở chân trang.
- 2026-12-28, lead DUYỆT (G2a đạt). H1–H6: theo mặc định. H5: theme Dawn của Shopify dùng `predictive_search.resources.queries` (lead nhớ, chưa tra lại), xác nhận bằng request thật ở lượt trang thật đầu tiên, không chờ 10-N2.
