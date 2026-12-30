# home-lifestyle — task (PRD-38)
Nguồn: `docs/plans/home-lifestyle.md` (chốt 29-12), không spec Figma. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường: nhanh theo lệnh lead.** 12.2: đạt (1) không JS, (3) ≤5 setting; KHÔNG đạt (2) sửa `locales/`, (4) ảnh có thể là LCP, (5) dữ liệu sản phẩm. Người dùng đổi được.

| Đường | Được | Mất |
|---|---|---|
| Nhanh | 1 nhánh, ít hạn mức | không rà từng tầng |
| Đầy đủ | rà từng tầng | thêm nhánh, lượt kiểm |

**Đề xuất: nhanh** (T03 đã kiểm a11y, chức năng, perf).
**Rủi ro perf:** (a) ảnh LCP: CÓ khi section đứng đầu (trang chủ demo đứng thứ 6, 9) · (b) JS lúc tải: không file mới, `scroll-row.js` là module · (c) xê dịch: CÓ, hàng nâng cấp hiện mũi tên, chấm · (d) file nạp mọi trang: không. perf-auditor: không; lead đo (T03).

| Task | Tầng | Agent | Ước tính (agent, chưa hiệu chỉnh) | Chờ |
|---|---|---|---|---|
| 01 | khung, nội dung, i18n (gộp 01, 02 nội dung, 05) | liquid-builder | 30–45 phút | - |
| 02 | style | css-builder | 15–25 phút | 01 |
| 03 | kiểm (thay 06, 07) | code-reviewer, a11y-auditor, functional-qa, lead | 30–60 phút | 02, theme `demo-02` |

Tầng 03 hành vi, 04 trạng thái: N/A (JS có sẵn; trạng thái do Liquid in). Tầng 05: trong Task.01. Nhánh: `feat/PRD-38-home-lifestyle-t01-02-content-style` (T01 + T02).

## 1. AC block → AC task
| Block | AC task |
|---|---|
| B1 | T01-N1, T03-N1 |
| B2 | T01-N2, T01-N3, T03-N2, T03-N5 |
| B3 | T02-N1, T02-N2, T02-A1 |
| B4 | T01-N4, T01-N5, T03-N3, T03-N4 |
| B5 | T01-N6, T03-N5 |
| B6 | T02-P1, T03-A1, T03-P1, T03-P2 |

## 2. Phụ thuộc
- Code viết ở `C:/Users/Le Dung/Desktop/VN-003-lifestyle`; chép sang bản chính SAU khi vòng 5 được commit.
- Bản chính `templates/index.json` còn 4 block `_gallery-image`: xóa block mà không sửa file này thì template hỏng (Q1).

## 3. Chi tiết

### Task.01 — khung, nội dung, i18n
**Điều phối:** Sửa: các file dưới (nháp) · Đọc: `snippets/scroll-row.liquid`, `snippets/media-tokens.liquid`, `snippets/video-source.liquid`, `blocks/_product-videos.liquid` · Trang thật: không · Chờ: -
**Điều phối (thử `concat`):** Trang thật: có, lead xếp lượt

**File được phép sửa:** `blocks/_outfit.liquid`, `snippets/outfit-slide.liquid` (mới), `sections/outfits.liquid`, `snippets/look-card.liquid` (mới), `blocks/_gallery-image.liquid` (xóa), `sections/shoppable-gallery.liquid`, `snippets/outfit-set.liquid` (chỉ khi cần), `locales/en.default.json`, `locales/en.default.schema.json`, `templates/index.json`, `templates/index.qa-home-lifestyle.json` (mới), `templates/index.qa-hf4.json` (bỏ section `looks`), `templates/cart.qa-home-h3.json` (bỏ section `o2`), XÓA `templates/index.qa-{cover,hf5-g3,home-h3-gallery,home-h3-outfits}.json`; `docs/{plans,tasks}/home-lifestyle.md`.

**Fixture** (P0 = sản phẩm không có Style it with):
- `o1`: 3 block City / Beach / Summer, mỗi block 3 váy đầu của bảng demo trong kế hoạch.
- `o2`: block 1 = P0, long-dress-with-dots, halter-midi-dress; block 2 = P0; block 3 = long-satin-dress, satin-open-back-midi-dress.
- `g1` `best-sellers` + D; `g2` trống + D; `g3` `all-dresses` + D; `g4` cả hai trống; `g5` collection không có váy + D. D = long-satin-dress, satin-midi-dress, satin-open-back-midi-dress, mock-neck-midi-dress.

**LƯU Ý**
1. `outfits.liquid` cắt HTML theo `data-outfit-label="`: mỗi block in đúng MỘT, `id` panel là `id="` đầu tiên sau nó; giá trị `escape`. Câu báo editor nằm trong panel.
2. Id duy nhất: `section.id`-`block.id`-số outfit. `set_name` = tên váy chủ (chưa escape, `outfit-set` tự escape). `media-tokens`: chỉ ảnh outfit đầu được eager.
3. Ghép [váy chủ + Style it with]: `concat` với `metafield.value` CHƯA tra được; thử trên cửa hàng. Không được thì `outfit-set` nhận thêm tham số váy chủ, tính cả ở vòng `set_has_select`. Không dùng `all_products` (giới hạn 20).
4. Món có `handle` trống, hoặc trùng váy chủ, không đếm, không in. Chống trùng look bằng `'|handle|'` (handle này có thể nằm trong handle khác). Vòng `for` chỉ tới 50 sản phẩm của collection (Q2).
5. Video: chỉ phần tử ĐẦU của mỗi danh sách, `media_type == 'video'` và có `preview_image`, không thì coi như không có. Giữ nguyên mọi `data-*` và `<template data-look-template>` (section đếm chuỗi này).
6. Template còn >3 block outfit, >3 sản phẩm hay `_gallery-image` là upload lỗi. Class mới `sn-outfit-slide`, `sn-look-card`.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | Block đủ điều kiện in tab tên lifestyle (bản đã strip, giữ hoa thường); mỗi váy đạt là một `li` gồm ảnh + `outfit-set` [váy, món]; ảnh: avatar → ảnh đầu → placeholder | đọc code, đủ 3 nhánh ảnh | code-reviewer | file:dòng | B1 |
| AC-T01-N2 | So lifestyle bằng `strip` + `downcase` hai phía; váy đầu CÓ món hiện được và lifestyle khác trống quyết định (Q3) | đọc code theo 4 ca: khác hoa thường, thừa khoảng trắng, trống, món toàn ẩn/nháp | code-reviewer | bảng ca → dòng | B2 |
| AC-T01-N3 | Trong `design_mode`, mỗi váy bị ẩn có một dòng: tên + lý do (không Style it with / khác lifestyle / thiếu lifestyle); ngoài editor không in dòng nào | đọc code; sản phẩm ẩn trả `handle` trống thì bỏ qua, không dòng | code-reviewer | file:dòng | B2 |
| AC-T01-N4 | Look: ≤4, lấy từ collection theo thứ tự, chỉ váy có món hiện được, bù từ D không trùng; D thiếu món thì bỏ (Q4); cả hai trống: ngoài editor không in gì, trong editor một câu hướng dẫn | đọc code theo 5 ca: thiếu, trùng, trống collection, cả hai trống, collection 0 váy đạt | code-reviewer | bảng ca → dòng | B4 |
| AC-T01-N5 | Look dùng avatar → ảnh đầu → placeholder; video theo LƯU Ý 5; `alt` = alt ảnh, trống thì tên váy, escape một lần (ô lưới có link giữ `alt=""`) | đọc code | code-reviewer | file:dòng | B4 |
| AC-T01-N6 | Editor nhắc một dòng khi collection đã chọn có `default_sort_by` khác `best-selling`; info của hai setting nêu: không có lượt xem/tìm, cần "Best selling", chỉ xét 50 sản phẩm đầu, cần Style it with | đọc code và `en.default.schema.json` | code-reviewer | file:dòng | B5 |
| AC-T01-P1 | Ảnh dùng `media-tokens`: mỗi section tối đa ảnh đầu eager, còn lại lazy; không thêm file JS | đọc code; `git status` 0 file mới trong `assets/` | code-reviewer | file:dòng | B6 |
| AC-T01-A1 | `alt`, câu báo, chữ mới đều qua `t` hoặc `escape`; 0 chuỗi cứng; 0 khóa thiếu hay còn thừa | grep từng khóa đã bỏ = 0; `theme check --path .` 0 error | code-reviewer | log, grep | B6 |
| AC-T01-R1 | §0.5: block lọc + dựng hàng; `outfit-slide` một outfit; `look-card` một look; section chọn nguồn + bố cục; 0 markup lặp | đọc 4 file | code-reviewer | nhận xét | DoD |
| AC-T01-R2 | Schema: outfits `max_blocks` 3, chỉ `color_scheme`; `_outfit` chỉ `products` limit 3; gallery đúng `best_sellers`, `default_looks` (limit 4), `color_scheme`, không blocks; `naming.cjs check` 2 snippet mới FAIL=0; chỉ sửa file trong danh sách | đọc schema, chạy lệnh, `git status` | code-reviewer | log | DoD |

**Kiểm:** code-reviewer. **Bàn giao:** class, DOM của slide, hàng, look; fixture; cách ghép mảng đã chọn.

### Task.02 — hàng trượt, CSS chuyển nhà
**Điều phối:** Sửa: CSS trong `blocks/_outfit.liquid`, `snippets/outfit-slide.liquid`, `snippets/look-card.liquid`, `sections/outfits.liquid`, `sections/shoppable-gallery.liquid` · Đọc: `snippets/scroll-row.liquid` · Trang thật: không · Chờ: Task.01

**Làm:** hàng `scroll-row--over` mỗi `li` rộng 100%; chuyển CSS `.b-outfit*`, `.b-gallery-image*` sang snippet; lưới look 4 cột từ 48em, khung 4:5; bỏ CSS của setting đã xóa, gạch tab còn 3.

**LƯU Ý**
1. Đặt `--stf-scroll-row-item: 100%`, `--stf-scroll-row-media-ratio` sao cho mũi tên ngang tầm ảnh (từ 48em ảnh chỉ chiếm nửa slide).
2. Từ 48em chừa `padding-inline` ≥ `--stf-size-44` trên gốc hàng. Dưới 48em ẩn `.scroll-row__controls` trên mọi thiết bị (Q5): selector lồng dưới class của block, có chú thích.
3. Đè `margin-block-start` của `.scroll-row` cần 2 class (cùng độ mạnh thì tùy thứ tự bundle).
4. 1 outfit: không render `scroll-row` (không lề, chấm).
5. Sửa `sizes` outfit theo bề rộng đã trừ lề.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng (trên `/?view=qa-home-lifestyle`) | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T02-N1 | Tại 768 và 1440, mũi tên không đè ảnh, chữ, ảnh nhỏ, ô chọn; tâm mũi tên nằm trong khoảng dọc của ảnh lớn | `o1`, cả 3 tab: diện tích giao 0 px² | functional-qa | số hộp, ảnh | B3 |
| AC-T02-N2 | Vuốt/kéo đổi outfit, ảnh đổi theo, chấm khớp vị trí (cả tab 2, 3 sau khi mở); dưới 48em không mũi tên; block 1 của `o2` không chấm, không mũi tên | 375 cảm ứng, 1440 chuột; Chromium + WebKit | functional-qa | log, ảnh | B3 |
| AC-T02-P1 | `sizes` khớp: ảnh outfit và look tải 1–1,5 lần pixel cần | 375 (DPR 2), 1440 (DPR 1): `currentSrc` so với khung | functional-qa | bảng số | B6 |
| AC-T02-A1 | Bàn phím tới được mũi tên, chấm, ảnh nhỏ, select, nút thêm của mọi outfit; phần tử đang focus nằm trọn trong khung nhìn, không bị che (2.4.7, 2.4.11) | Tab hết `o1` ở 375, 1440 | a11y-auditor | danh sách focus | B3 |
| AC-T02-R1 | 0 khai báo lặp `base.css` hoặc `outfit-set`, `scroll-row`; 0 giá trị cứng ngoài token (trừ có chú thích); ngoại lệ selector duy nhất là LƯU Ý 2, 3 | đọc diff CSS | code-reviewer | bảng đối chiếu | DoD |

**Kiểm:** code-reviewer; AC trang thật chạy ở lượt T03. **Bàn giao:** `theme check` 0 error; byte `css-size.cjs` trước/sau.

### Task.03 — kiểm
**Điều phối (đọc):** Sửa: không · Đọc: nhánh diff · Trang thật: không · Chờ: Task.02
**Điều phối (đo):** Sửa: không · Trang thật: có + đo · Chờ: Task.02 và `demo-02`

**LƯU Ý**
1. Lệnh có `PREVIEW_THEME_ID=<demo-02>` `QA_DIRECT=1` (WebKit chỉ chạy như vậy); xóa giỏ sau khi thử.
2. `outfits-*.cjs`, `gallery-*.cjs` dùng fixture, class cũ: không làm bằng chứng.
3. Lead: đo trên `/` so `demo-01` #193457619240; gỡ fixture QA khỏi `demo-02` trước khi giao; chụp mép ảnh nền #f9f9f9/#f0f0f0 cho người dùng (bỏ `product_background`).

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T03-N1 | `o1`: 3 tab City evening / Beach day / Summer party, mỗi tab 3 outfit, mỗi outfit có ảnh avatar và đúng các món Style it with; thêm cả bộ vào giỏ đúng món | so `/products/<handle>` và `/cart.js` | functional-qa | log | B1 |
| AC-T03-N2 | `o2`: hai tab; tab City evening 1 outfit (long-dress-with-dots); P0, halter-midi-dress và block 2 không để lại chữ, tab nào | DOM ngoài editor | functional-qa | log | B2 |
| AC-T03-N3 | `g2` đúng 4 look D theo thứ tự; `g1`, `g3` = 4 váy đạt đầu tiên trong 50 sản phẩm đầu của collection, thiếu bù D, không trùng; `g5` = D; `g4` không in gì | so thứ tự trang collection | functional-qa | bảng handle | B4 |
| AC-T03-N4 | Cửa sổ look: mở, next/prev, chọn món, thêm giỏ, Esc; satin-midi-dress và mock-neck-midi-dress phát video ở 375 và 1440 | 2 instance `g1`, `g2` cùng trang, 0 lỗi console | functional-qa | log, ảnh | B4 |
| AC-T03-N5 | Trong editor `demo-02`, template qa: thấy dòng lý do đúng tên ở `o2`, dòng nhắc sắp xếp ở `g3`, hướng dẫn ở `g4` | mở editor | người dùng | ảnh | B2, B5 |
| AC-T03-A1 | axe 0 vi phạm mọi mức ở 375, 1440 (tab 1, tab 2, cửa sổ look mở); 320 px không cuộn ngang; 0 `id` trùng; tắt JS: outfit đầu hiện, hàng cuộn được, link tab và look dùng được | axe, `scrollWidth`, JS tắt | a11y-auditor | JSON, ảnh | B6 |
| AC-T03-P1 | `/` demo-02 so demo-01, mobile + desktop, trung vị 5: LCP ≤ demo-01 + 0,2 s và ≤ 2,5 s; CLS ≤ 0,1; TBT ≤ demo-01 + 50 ms; Perf ≥ min(91, demo-01 − 3); A11y = 100 | `lighthouse-store-cookie.mjs "/" <form> 5` | theme-lead | bảng số | B6 |
| AC-T03-P2 | HTML gzip `/`: demo-02 − demo-01 ≤ 30 720 byte (vượt: lead báo planner thêm Task.04 nạp tab 2, 3 khi gần tới) | Playwright `response.body()` rồi gzip mức 6, mỗi theme | theme-lead | 2 số | B6 |
| AC-T03-R1 | 0 P0/P1; diff đúng danh sách file Task.01–02 | đọc diff | code-reviewer | báo cáo | DoD |

**Xong khi:** mọi AC ĐẠT (N5: người dùng xác nhận). Doc-writer: bỏ `docs/_gallery-image-liquid.md`, thêm doc 2 snippet.

### Task.04: thêm cả bộ trong cửa sổ look (lead thêm 29-12, người dùng: "không add được cả set outfit mà chỉ add được 1 sản phẩm")
**Điều phối:** Sửa (nháp): `snippets/look-set.liquid` (mới), `snippets/look-card.liquid`, `sections/shoppable-gallery.liquid`, `assets/look-view.js`, `assets/shoppable-gallery.js` (chỉ khi cần), `locales/en.default.json` · Đọc: `assets/product-set.js`, `assets/product-form.js`, `assets/product-card.js`, `snippets/outfit-set.liquid` · Trang thật: không · Chờ: T01
**Làm:** giữ phần xem và thêm từng món như cũ. Dưới sản phẩm đang xem thêm form `data-product-set`: mỗi món bán được một dòng (tên + ô chọn biến thể nếu từ 2 biến thể), món hết hàng một dòng ghi "Sold out", một nút "Add all to cart" / "Add N items to cart". Ô chọn nhìn thấy được, để khách biết thêm cỡ nào.
**LƯU Ý:** (1) Hợp đồng form theo đầu `product-set.js` và `outfit-set.liquid` (kể cả gỡ `product-id` ẩn, > 50 biến thể, `requires_selling_plan`). (2) `openerFor` của `product-set.js:149` tìm nút `command="show-modal"`, cửa sổ look không có: sau khi giỏ đóng, focus phải về link của look. (3) Đổi biến thể ở sản phẩm đang xem thì dòng của món đó trong bộ đổi theo. (4) `isAdding()` phải tính cả bộ đang thêm: next/prev, đổi món chờ kết quả. (5) Bản sao từ `<template>`: id không trùng khi đổi look. (6) Form chỉ hiện khi từ 2 món bán được.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm |
|---|---|---|---|
| AC-T04-N1 | Mở look 4 món, bấm nút bộ: 1 POST, `/cart.js` thêm đúng 4 biến thể đang chọn, mỗi món 1; cửa sổ đóng, ngăn giỏ mở | trang thật, Chromium 375 và 1440, WebKit 375 | functional-qa |
| AC-T04-N2 | Đổi cỡ ở sản phẩm đang xem (ô chọn điện thoại, nút chọn desktop) rồi thêm cả bộ: giỏ nhận cỡ vừa chọn; đổi ở ô của bộ: giỏ nhận cỡ đó | như trên | functional-qa |
| AC-T04-N3 | Một món hết hàng: không gửi, nút ghi đúng số; thêm từng món vẫn chạy như cũ; Next/Prev: form đổi theo look | trang tĩnh hoặc trang thật | functional-qa |
| AC-T04-N4 | Lỗi 422, mất mạng: câu lỗi thấy được trong cửa sổ, đọc một lần, bấm lại được; bấm đúp chỉ 1 POST; Next/Prev khi đang gửi không làm mất kết quả | trang tĩnh, chặn request | functional-qa |
| AC-T04-A1 | Mỗi ô chọn có tên gồm tên món và tùy chọn; vùng chạm ≥ 44; axe 0; 0 id trùng; 320 px và chữ 200 % không cuộn ngang; đóng giỏ thì focus về link look | trang thật 375, 1440, 320 | a11y-auditor |
| AC-T04-P1 | Trang chủ lúc tải: 0 request mới trước khi cuộn gần; `product-set.js` nạp qua `late-script`; CLS trong cửa sổ ≤ 0,01 | network, `layout-shift` | theme-lead |
| AC-T04-R1 | `look-set` chỉ lo form của bộ; không chép markup hay logic gửi giỏ; `theme check` 0 lỗi | đọc diff | code-reviewer |

### Task.04b: cửa sổ look giống "Complete the outfit" (người dùng 29-12: "thêm cả bộ … chứ không phải thêm từng món … y như phần Complete the outfit … khi người dùng bấm add là thêm cả bộ. Còn xem từng món và chỉnh các variant thôi") THAY hướng của Task.04
**Làm:** cột phải của cửa sổ là `outfit-set` (in sẵn trong `<template data-look-template>`): bấm ảnh nhỏ để xem từng món, ô chọn đổi biến thể, MỘT nút thêm cả bộ. Bỏ: tải HTML sản phẩm theo món (`warm`, `askAhead`, `productHtml`, `keptHtml`, `dropProduct`, "Loading"), `sections/look-product.liquid`, `snippets/look-set.liquid`, nút thêm từng món, CSS và khóa locale chỉ phục vụ chúng. Giữ: media, tải trước video, next/prev, vòng focus, thông báo vị trí.
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T04b-N1 | Mở look: bộ hiện ngay, 0 request HTML; bấm ảnh nhỏ đổi món; chỉ một nút thêm, bấm: 1 POST, giỏ nhận đủ mọi món đúng biến thể đang chọn; cửa sổ đóng, ngăn giỏ mở | functional-qa |
| AC-T04b-N2 | Biến thể đã chọn của một look còn nguyên khi sang look khác rồi quay lại trong cùng lần mở; món hết hàng: tên nêu trên nút, nút ghi đúng số; 422, mất mạng, bấm đúp, next/prev và đóng khi đang gửi: kết quả thấy được, đúng 1 POST | functional-qa |
| AC-T04b-A1 | axe 0; 0 id trùng (kể cả cùng váy ở `outfits`); đóng cửa sổ hoặc ngăn giỏ thì focus về link look; 320 px, chữ 200 % không cuộn ngang; nút thêm thấy được ở 375 × 667 không phải cuộn quá một màn | a11y-auditor |
| AC-T04b-P1 | Trang chủ lúc tải: không thêm request; CLS mở cửa sổ và next/prev ≤ 0,01; byte JS hai file giảm | theme-lead |
| AC-T04b-R1 | 0 mã chết của hướng cũ; `theme check` 0 lỗi; §0.5 | code-reviewer |

| AC-T04b-A2 | (từ T02) `.sn-outfit-set__status` hết bám đáy vì hàng trượt là khung cuộn: khi có lỗi hoặc "Added", câu báo nằm trọn trong màn hình ở 375 và 1440, cả `outfits` và cửa sổ look (`product-set.js`, `scrollIntoView` block nearest; hàng ngang không xê dịch; tôn trọng giảm chuyển động) | functional-qa |

### Task.01b: tab theo collection (người dùng chốt 30-12) THAY phần chọn sản phẩm và `custom.lifestyle` của Task.01
**Sửa (nháp):** `blocks/_outfit.liquid`, `locales/en.default.json`, `locales/en.default.schema.json`, `templates/{index,index.qa-hf4,cart.qa-home-h3,index.qa-home-lifestyle}.json`; `sections/outfits.liquid` chỉ khi chú thích nhắc cách cũ.
**Làm:** block Lifestyle còn MỘT setting `collection`; tên tab = tên collection; lấy 3 sản phẩm đầu có món "Style it with" thấy được, theo thứ tự collection (chỉ xét 50 sản phẩm đầu). Ảnh: `lifestyle_avatar`, rồi ảnh đầu sản phẩm. Bỏ hết mã và khóa `lifestyle`, `editor_hidden`.
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T01b-N1 | 3 tab City evening, Beach day, Summer party, mỗi tab đúng 3 váy đầu của collection; sản phẩm không có "Style it with" bị bỏ qua, váy kế thay vào | functional-qa |
| AC-T01b-N2 | Chưa chọn, collection rỗng hoặc không váy nào đủ điều kiện: khách không thấy tab; editor thấy một câu nói phải làm gì | functional-qa |
| AC-T01b-P1 | Không dựng outfit thừa: dừng ngay khi đủ 3 | code-reviewer |
| AC-T01b-R1 | Grep `custom.lifestyle` (không tính `lifestyle_avatar`) và khóa locale mồ côi = 0; `theme check` 0 lỗi; info nêu thứ tự collection và giới hạn 50 | code-reviewer |

### Task.05: gom màu về Theme settings (người dùng đồng ý 29-12, chỉ cho `demo-02`; được sửa vùng nền tảng ở NHÁP)
**Sửa (nháp):** `config/settings_schema.json`, `config/settings_data.json`, `snippets/css-variables.liquid`, `locales/en.default.schema.json`, 19 section (trừ `outfits`, `shoppable-gallery`: làm sau T02, T04b), `sections/{site-header,slideshow,video}.liquid`, `blocks/_slide-{image,video}.liquid`, `snippets/slide-frame.liquid`, template json có khóa đã bỏ.
**Làm:** Colors thêm ô `sections_color_scheme` ("Sections color scheme", mặc định scheme-1). **Người dùng thêm (29-12): "đưa màu về theme setting của color schema mà ui của demo-2 không đổi so với demo-1".** Nên `background_secondary` GIỮ #f9f9f9.
- Popup dùng `modal_color_scheme`, search drawer dùng `drawer_color_scheme`; mọi section còn lại, kể cả `collection-banner`, dùng `sections_color_scheme` (trang demo đang in `scheme-1`, nên nhìn y nguyên).
- Scheme thêm hai màu: `product_photo_background` ("Product photo background", schema default #f0f0f0; data scheme-1 #f0f0f0, scheme-2, 3, 4 #202020 = nền phụ của chúng) và `video_play` ("Video play button", default #ff0000, cả bốn scheme #ff0000). `css-variables.liquid` in ra `--stf-scheme-product-photo-bg`, `--stf-scheme-product-photo-text` (đen hoặc trắng theo `color_contrast`, công thức ở `outfits.liquid:128-145`), `--stf-scheme-video-play`, `--stf-scheme-video-play-icon` (công thức `video.liquid:197-206`); màu trống thì lùi về nền phụ và đỏ.
- `slideshow.background`: demo để trống, bỏ hẳn, không thay màu nào. `overlay_color`: demo #000000, dùng màu phủ đen sẵn có, giữ `overlay_opacity`. `transparent_text`: dùng `settings.slideshow_color_scheme.settings.text` (demo #ffffff). `play_hover_color`: dùng hai biến video ở trên.
| ID | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T05-N1 | Grep schema mọi section, block: 0 setting kiểu `color`, `color_scheme` (sau khi xong cả hai section còn lại) | code-reviewer |
| AC-T05-N2 | Đổi `sections_color_scheme` sang scheme-2: mọi section nội dung đổi theo, gồm trang sản phẩm, collection, blog, page, contact; header, footer, slideshow, popup, drawer không đổi | functional-qa |
| AC-T05-N3 | UI KHÔNG ĐỔI: ở 375 và 1440, mọi phần tử của trang chủ (trừ hai phần PRD-38), collection, product, blog, article, page, contact, search, giỏ, ngăn giỏ, ngăn tìm, popup có `color`, `background-color`, `border-color`, `outline-color`, `fill` computed giống hệt `demo-01`; ở `outfits`: nền và chữ khung sản phẩm giống hệt; nút play vẫn đỏ khi rê | functional-qa |
| AC-T05-A1 | Tương phản chữ trên `product_photo_background` của 4 scheme ≥ 4,5; nút play ≥ 3; axe 0 ở ba trang | a11y-auditor |
| AC-T05-R1 | Màu chung một đường: 0 `scheme-1` viết lặp trong section nếu bỏ được; khóa locale thừa 0; `theme check` 0 lỗi | code-reviewer |

### Task.06: hàng cuộn mất sản phẩm đầu trên iPhone 8 Plus (người dùng báo 30-12, ảnh "New In__Thiếu trái 01–03", "Shop by category__thiếu hình sản phẩm trái")
Nguyên nhân: `justify-content: safe center` trên khung cuộn. Safari cũ canh giữa cả khi tràn, nên phần tràn bên trái nằm ngoài vùng cuộn. Chính Safari đó không có ở máy; mô phỏng bằng cách đổi `safe center` thành `center`.
Sửa: bỏ `safe center`; mục đầu `margin-inline-start: auto`, mục cuối `margin-inline-end: auto` (lề tự động về 0 khi tràn, mọi trình duyệt). Sáu chỗ: `collection-tabs` (hàng, tab), `featured-collections`, `shop-the-image`, `product-recommendations` (tab), `_product-videos` (ảnh nhỏ).

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T06-N1 | `tools/qa/row-start.cjs`: ở chế độ mô phỏng, bản cũ FAIL (mép trái mục đầu < mép khung khi scrollLeft = 0), bản mới PASS; 2, 3, 5, 6 mục; 320, 375, 414, 1440; LTR và RTL; Chromium, Firefox, WebKit | css-builder, code-reviewer |
| AC-T06-N2 | Cuộn hết cỡ: mục cuối hiện trọn; ít mục hơn một hàng (1, 2 mục) vẫn nằm giữa, lệch ≤ 1 px so bản cũ; `featured-collections--beside` ≥ 75em vẫn canh đầu | css-builder |
| AC-T06-N3 | Số dấu vị trí bằng số điểm dừng thật, dấu đầu hiện hành lúc mới mở; bấm dấu, mũi tên, kéo chuột đúng như cũ | css-builder |
| AC-T06-R1 | Grep `safe center` trong khai báo CSS toàn theme: 0; không khung cuộn ngang nào dùng `justify-content: center/end` | code-reviewer |
| AC-T06-P1 | CLS không đổi; `theme check` 0 lỗi; không thêm JS | code-reviewer |
| AC-T06-A1 | Tab bàn phím tới mục đầu, tab đầu: hiện trọn, vòng focus không bị cắt | a11y-auditor |

### Task.07: tải ảnh trước cho hàng trượt (người dùng chốt 30-12: "Hãy triển khai 3 đề xuất và kiểm tra mức độ hiệu quả")
File: `assets/scroll-row.js`, `assets/section-tabs.js`, `assets/collection-tabs.js`. CSS không làm được: `loading="lazy"` do trình duyệt quyết, mỗi trình duyệt một kiểu.
Luật: mục đã ló ra (dù một phần) là "đã tới"; ảnh của mục đang xem tải xong mới tải tiếp MỘT mục kế khi mục rộng gần bằng khung (outfit), HAI mục kế khi hẹp hơn (thẻ sản phẩm). Chỉ bắt đầu sau `load` VÀ lần cuộn đầu, khi hàng cách ≤ 1 màn hình; bỏ khi `saveData`.

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T07-N1 | Mở tab outfit: ảnh bộ 1 đủ rồi mới gọi ảnh bộ 2; bộ 3 chưa gọi. Bộ 2 vừa ló ra: gọi bộ 3. Đúng ở Chromium, Firefox, WebKit, 414 và 1440 | js-builder, lead trên trang thật |
| AC-T07-N2 | New In: luôn có đủ ảnh của 2 thẻ sau thẻ đang ló; cả hàng do JS chèn khi đổi tab | như trên |
| AC-T07-N3 | Sau mỗi lần đổi tab New In: gọi sẵn MỘT tab chưa có nội dung (kế tiếp, không còn thì tab chưa tải đầu tiên); không hủy lượt đang cần; 429, lỗi mạng: im lặng, bấm tab vẫn tải như cũ | js-builder |
| AC-T07-N4 | Ảnh lớn đầu tiên của tab outfit kế gọi sau khi bộ 1, bộ 2 của tab đang mở đã xong; chỉ một ảnh | js-builder |
| AC-T07-P1 | Không cuộn: 0 request mới so bản cũ. `saveData`: 0 request tải trước. Chỉ ảnh mà trình duyệt cũng sẽ tải (đang có khung), không ảnh trong `template`, không ảnh ẩn, mỗi ảnh một lần, đúng cỡ `srcset` như khi tải thường | js-builder |
| AC-T07-P2 | Trang thật: trễ khi sang bộ 2, bộ 3 giảm so 259–279 ms (desktop, 20 Mbps); Perf, LCP, TBT không xấu hơn; CLS 0 | lead |
| AC-T07-A1 | Focus, câu báo, `aria-*`, dấu vị trí, bàn phím không đổi | code-reviewer, a11y-auditor |
| AC-T07-R1 | Gỡ phần tử khỏi trang, theme editor nạp lại section: không còn observer, listener; bfcache quay lại vẫn chạy | js-builder, code-reviewer |

### Task.08: nút trượt và dấu slideshow (người dùng chốt cùng lúc)
File: `snippets/scroll-row.liquid`, `sections/slideshow.liquid`.
Ca thử theo trang: `demo-02` không có trang thử, nên các ca của `index.qa-home-h2-tabs` (hàng cuộn trong tab), `cart.qa-main-cart`, `product.qa-complementary`, `index.qa-slideshow`, `index.qa-slideshow-video`, `index.qa-slideshow-controls-all` dựng tĩnh từ CSS thật trong `row-arrows.cjs`: nút ở đầu hàng và kiểu `over`; cột dấu bên phải và hàng dấu bên dưới, có và không nút dừng, nút phát của slide video nằm cạnh. Trang thật: lead kiểm trang chủ, sản phẩm, giỏ.

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T08-N1 | Nút bấm được: nền = 14 % màu chữ pha nền của scheme, icon màu chữ. Rê (chỉ `hover: hover`): nền màu chữ, icon màu nền. `aria-disabled`: CẢ nút mờ 40 %, rê không đổi màu. Áp cho mọi hàng `scroll-row`, kiểu `over` lẫn nút ở đầu hàng | css-builder, lead |
| AC-T08-N2 | Slideshow < 48em: cột (hoặc hàng) dấu không còn nền; dấu trắng đặc có viền tối mảnh; nút dừng giữ nền. Từ 48em không đổi một điểm ảnh | css-builder, lead |
| AC-T08-A1 | Icon trên nền nút ≥ 3:1 ở cả 4 scheme, thường và rê; vòng focus nhìn rõ ở cả ba trạng thái; dấu trên ảnh trắng tinh vẫn nhận ra nhờ viền (viền so với dấu ≥ 3:1); forced-colors như cũ | a11y-auditor |
| AC-T08-P1 | Không đổi kích thước, vị trí; CLS 0; chuyển màu theo token, tắt khi reduced-motion | css-builder |

### Task.09: thẻ sản phẩm giữ ô size, cuộn lọt ra nền khi mở giỏ, icon nút trượt (người dùng báo 30-12, video "hover product card.mp4")
File: `snippets/product-card.liquid`, `snippets/scroll-row.liquid` (css-builder); `assets/overlay-dialog.js` (js-builder).
Nguyên nhân: (a) ĐÚNG LỖI, video giây 12–16,8: `product-card.liquid:1073`, `:1151` hiện theo `:focus-within`, bấm màu bằng chuột thì focus ở lại radio. (b) Khóa cuộn chỉ có `html { overflow: hidden }` (`overlay-dialog.liquid`, `html:has(…:modal)`) và `overscroll-behavior: contain` ở thân; vuốt ở đầu, chân ngăn kéo, nền mờ, hoặc thân chưa đủ dài để cuộn thì chỉ còn trông vào khóa ở `html`, Safari iPhone cũ không chắc giữ. Chỉ tái hiện được bằng cách tắt khóa CSS trong Chromium; iPhone thật CHỜ NGƯỜI.
Ca thử theo trang: `demo-02` không có trang thử, các ca dựng tĩnh từ CSS, JS thật: `index.qa-overlay-dialog` (các kiểu hộp thoại), `index.qa-header-layouts` (ngăn menu, chọn quốc gia), `collection.qa-main-collection` (bộ lọc, thẻ nhiều màu), `product.qa-action` (hộp thoại trang sản phẩm), `collection.qa-quick-view` (xem nhanh từ thẻ). Trang thật do lead: collection, trang chủ New In, ngăn giỏ ít và nhiều món, ngăn menu, bộ lọc, xem nhanh, cửa sổ look, tìm kiếm.

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T09-N1 | Chuột: chọn màu ở thẻ A rồi rời sang thẻ B hoặc ra ngoài: ô size, icon và ảnh phụ của A đóng, chỉ B mở; còn rê trên A thì ô size vẫn mở và theo màu mới. Bấm cỡ, đóng ngăn giỏ rồi rời đi cũng vậy. Đang tải, lỗi, thêm xong vẫn giữ như cũ | css-builder, lead |
| AC-T09-A1 | Bàn phím: Tab tới link, màu, cỡ, xem nhanh thì ô size hiện và ở lại khi đi trong thẻ, đổi màu bằng mũi tên; rời thẻ thì đóng. `hover: none` không đổi | css-builder, a11y-auditor |
| AC-T09-N2 | Hộp thoại mở, tắt khóa CSS để giả lập iPhone: vuốt dọc ở đầu, chân, nền mờ, thân không cuộn được, thân ở đầu hoặc cuối: `scrollY` của trang đổi 0. Vùng cuộn được bên trong vẫn cuộn dọc và ngang, kéo thanh trượt giá, chọn chữ, phóng hai ngón không bị chặn. Áp cho mọi hộp `data-overlay-dialog`, hộp chồng hộp, và dọn khi đóng | js-builder, lead |
| AC-T09-P1 | Listener chạm không `passive` CHỈ gắn khi có hộp mở, gỡ khi hộp cuối đóng; không đổi `position`/chiều cao trang, CLS 0 khi mở và đóng, vị trí cuộn giữ nguyên | js-builder |
| AC-T09-N3 | Icon nút next/prev của `scroll-row` 16 → 12 px (bằng nút của `carousel` và icon trên thẻ); nút vẫn 36 px, vị trí không đổi | css-builder, lead |

### Task.10: ảnh trang sản phẩm phải chờ khi kéo; icon thêm nhanh cho sản phẩm 1 biến thể trên điện thoại (người dùng báo 30-12)
File: `assets/carousel-slider.js` (js-builder); `snippets/carousel.liquid`, `blocks/_product-media.liquid`, `sections/quick-view.liquid` (liquid-builder); `snippets/product-card.liquid` (css-builder).
Tái hiện (`demo-02`, `fast10.cjs`, `pdp10.cjs`, 414×736 DPR 3): 3 giây sau khi mở chỉ có 2 ảnh đầu; `short-halter-dress`, 9 Mbps, kéo tới ảnh 4: 1.996 ms; WebKit chỉ có ảnh 1, 2. Ảnh tải bản 1500 px, 250–448 KB. Icon: 390 px có chuột (khung điện thoại trong editor) 10 thẻ 1 biến thể, 0 thẻ hiện, vì `opacity: 1` chỉ nằm trong `@media (hover: none)`; máy cảm ứng thì hiện đủ 10.
Hợp đồng: tham số `preload_ahead` của `carousel` (mặc định false) in thuộc tính `data-preload-ahead` trên `<carousel-slider>`.
Ca thử theo trang: `demo-02` không có trang thử, dựng tĩnh từ CSS, JS thật các ca của `index.qa-slideshow`, `index.qa-slideshow-video`, `index.qa-slideshow-controls-all`, `index.qa-announcement-bar` (không có thuộc tính, phải y như cũ), `product.qa-action`, `product.qa-main-product`, `collection.qa-quick-view`, `collection.qa-main-collection`, `product.qa-complementary`. Trang thật do lead: trang sản phẩm (ảnh, video, 3D, đổi màu), cửa sổ phóng to, xem nhanh, collection.

| AC | Tiêu chuẩn | Người kiểm |
|---|---|---|
| AC-T10-N1 | Khung có `data-preload-ahead`: trang nạp xong và khung ở gần màn hình thì tải ảnh đang xem, rồi 2 ảnh kế; mỗi lần khách tới ảnh n thì tải n+1, n+2 và n-1. Theo thứ tự, không dồn hết một lúc. Cửa sổ phóng to: chỉ bắt đầu khi mở. Đổi màu, đổi khung thì chạy lại. Không tải trước video, 3D. Tắt khi khách bật tiết kiệm dữ liệu | js-builder, lead |
| AC-T10-N2 | Slideshow, thanh thông báo (không có thuộc tính): không đổi hành vi, không thêm request | js-builder |
| AC-T10-N3 | Dưới 48em, ảnh trang sản phẩm tải bản ≤ 1080 px (đang 1500) ở mọi máy DPR ≤ 3; từ 48em và cửa sổ phóng to không đổi | liquid-builder, lead |
| AC-T10-P1 | LCP trang sản phẩm không xấu hơn; ảnh trước chỉ gọi SAU `load`; CLS 0. Kéo tới ảnh kế ở 9 Mbps ≤ 100 ms (trước: tới 1.996 ms) | lead |
| AC-T10-N4 | Dưới 48em, thẻ 1 biến thể còn hàng luôn hiện icon thêm giỏ, kể cả máy có chuột; thẻ nhiều biến thể không hiện icon hay ô size nào. Từ 48em và `hover: none` không đổi | css-builder, lead |
| AC-T10-A1 | Không đổi thứ tự focus, tên, `alt`, vùng live; icon 36 px, focus nhìn thấy | a11y-auditor |

## 4. Rủi ro
- Ca hoa thường, lifestyle trống, thiếu avatar, món ẩn, bù một phần: không có dữ liệu thật, chỉ đọc code (T01).

## 5. Câu hỏi mở (không trả lời thì theo mặc định)
1. `index.json` bản chính? Lead chỉ đổi 2 section outfits, gallery trong đó.
2. Chỉ xét 50 sản phẩm đầu collection (`best-sellers` có 78)? Chấp nhận, ghi trong info.
3. Có Style it with nhưng Lifestyle trống? Không quyết định, bị ẩn.
4. Váy trong Default looks không có Style it with? Bỏ, editor báo tên.
5. Chuột, cửa sổ <48em (B3 đọc được hai cách)? Ẩn hết mũi tên dưới 48em.
6. Ngưỡng AC-T03-P1 thay "quá nhiễu đo"? Dùng như bảng. Hai tab trùng lifestyle: giữ.

## Lịch sử
- **30-12 12:4x, Task.10 ĐÃ ĐẨY lên `demo-02`** (người dùng yêu cầu, để gửi người review): `carousel-slider.js`, `carousel.liquid`, `_product-media.liquid`, `quick-view.liquid`, `product-card.liquid`; kéo về khớp, theme check 0. Đo trên theme thật: `short-halter-dress` Chromium kéo nhanh tới ảnh 4: 1.996 → 7 ms, cửa sổ phóng to 1 ms; WebKit `long-satin-dress` ảnh 2–5: 0 ms, 0 lỗi JS; 390 px có chuột: 10/10 thẻ một biến thể hiện nút, thẻ khác 0. `carousel-preload.cjs` PASS=192 FAIL=0 (trang tĩnh, 3 trình duyệt). code-reviewer: 0 P0/P1, 3 P2. a11y-auditor (Chromium, theme thật): 0 phát hiện mới, axe 0 của theme ở 414 và 1440. LCP trang sản phẩm mobile 2.480 → 2.329 ms, CLS 0 (trung vị 6 lượt, số đủ ở `product-info.md`, Lịch sử): P1 ĐẠT. CHƯA: thứ tự tải trên WebKit, iPhone thật, NVDA/VoiceOver.
  - P2-1: bố cục lưới, ảnh vuông ở máy DPR 3 chỉ được ~70 % điểm ảnh cần. Lead GIỮ (demo dùng bố cục trượt); xem lại nếu merchant dùng lưới với ảnh vuông. N3 chỉ đúng tới bề ngang 440 px, không gồm máy xoay ngang.
  - P2-2: ghi lại lý do hai danh sách `widths` ở `_product-media.liquid:84-87`: làm cùng lần sửa kế của file này.
  - P2-3: chờ tải ảnh có hai bản (`carousel-slider.js:65-76`, `scroll-row.js:50-69`): nợ, để đợt refactor.
- 29-12, lead DUYỆT (G2a). Chốt Q2–Q6 theo mặc định. Q1: `templates/index.json` bản chính là file người dùng, CHƯA đụng; chỉ đổi ở nháp và `demo-02`, hỏi khi ghép.
- `concat` đã thử trên cửa hàng: ra RỖNG. `outfit-set` nhận thêm tham số sản phẩm chủ (LƯU Ý 3 theo nhánh này, không cần thử nữa).
- AC-T03-N5: lead kiểm trong editor `demo-02` (chỉ mở xem, không Save), không chờ người dùng.
- AC-T03-P1: LCP mobile của bản nền đã 2,78 s (đo 29-12, trước việc này): 2,5 s là nợ cũ; cổng của việc này là không xấu hơn `demo-01` quá 0,2 s.
- 30-12: T01, T01b, T02, T04b, T05 viết xong ở nháp; code-reviewer hai lượt 0 P0/P1. T04b tĩnh: `lookset.cjs` 144 ca, `hf5-look-video.cjs` 141–143 ca, ba trình duyệt FAIL=0 (Firefox chạy hai lượt).
- 30-12 đẩy `demo-02` lần 1 (scratchpad `build02.cjs`, `build02b.cjs`: nền là bản kéo về của `demo-01`; KHÔNG gồm `main-article`, `main-blog`, structured data của PRD-32 vì `demo-01` không có; `index.json` giữ `mobile_video` của `demo-01`). Kéo về khớp nội dung. `qa-probe` đã gỡ; còn fixture `index.qa-home-lifestyle.json` phải gỡ trước khi giao.
- AC-T05-N3 ĐẠT một phần: `colors.cjs`, 7 trang × 375/1440, `demo-01` so `demo-02`: 0 khác về màu (chỉ id ngẫu nhiên). CHƯA so: ngăn giỏ, ngăn tìm, popup, nút play khi rê. AC-T01b-N1: 3 tab, 9 váy, đúng ảnh ở 375 ĐẠT.
- 30-12 sửa P2 lượt rà (F1–F7, `lookset.cjs` 176 ca × 3 trình duyệt FAIL=0), đẩy lần 2 đúng 7 file code, kéo về khớp.
- 30-12 Chrome thật (desktop 1920, `demo-02`): `outfits` thêm 3 món đúng biến thể, ngăn giỏ mở, đóng thì focus về nút. Look 1: đổi váy sang cỡ M, xem món 2, thêm 4 món, váy đúng M, cửa sổ đóng, focus về link look. Phần thêm giỏ của AC-T04b-N1 ĐẠT ở desktop; điện thoại CHƯA.
- 30-12 HTML trang chủ gzip: `demo-01` 61.645, `demo-02` 71.960 (+10,3 KB, ngưỡng +30); thẻ DOM 1.943 → 2.710; request 176 → 180.
- 30-12 Lighthouse trang chủ, cửa hàng thật, trung vị 3 lượt lạnh, `demo-01` → `demo-02`. Mobile: Perf 78 → 84 (dao động 78–86 cả hai), LCP 2.385 → 2.320 ms, TBT 552 → 492, CLS 0, A11y 100. Desktop: Perf 98 → 98, LCP 1.038 → 1.018 ms, CLS 0,001, A11y 100. Cổng "không xấu hơn" ĐẠT. Perf mobile < 91 là NỢ CŨ có ở cả hai bản, do TBT (`docs/plans/perf-mobile-home.md`).
- 30-12 a11y-auditor `demo-02` (Chromium): 0 P0/P1; axe theme 0 ở 1440, 375, 320, kể cả cửa sổ look mở; AC-T02-A1, N1, T04b-A1 ĐẠT. Lead: axe collection, product 0. AC-T05-A1 ĐẠT cho scheme-1; scheme 2–4 chỉ tính tay.
- 30-12 AC-T05-N3: thêm ngăn giỏ, ngăn tìm, popup, nút play khi rê: 0 khác so `demo-01` → ĐẠT trên các trang `demo-01` có (theme demo không có trang blog, article). AC-T01b-N1, N2 ĐẠT phía khách (collection rỗng, chưa chọn: không hiện); câu báo trong editor CHƯA KIỂM.
- 30-12 đã gỡ fixture khỏi `demo-02`; kéo về 330 file, khớp bản dựng (scratchpad `demo02-final`).
- 30-12 Task.06 (mất sản phẩm đầu trên iPhone 8 Plus): `row-start.cjs` mô phỏng Safari cũ, bản cũ FAIL 368/1080, nháp PASS 1080/1080 (3 trình duyệt). code-reviewer 0 P0/P1; `validate_theme` 6/6. Người dùng chưa chỉnh gì trên `demo-02` trước khi đẩy; đẩy 6 file `--nodelete`, kéo về khớp. Trang thật 414×736 WebKit và Chromium, trang chủ và sản phẩm: mọi hàng cuộn hiện trọn mục đầu, mục cuối; focus mục đầu đạt, CLS 0, axe 0. iPhone 8 Plus: CHỜ NGƯỜI.
- Task.06, còn nợ khi ghép: `tools/qa/naming.cjs:108` đổi `--stf-scroll-row-justify` thành `--stf-scroll-row-align`; tài liệu `scroll-row-liquid.md:61`, `featured-collections-liquid.md:54,98`, `product-recommendations-liquid.md:89`, impact-map, `tools/qa/README.md` (`row-start.cjs`). Bài học (thêm khi gộp `lessons.md`, đang chạm trần): khung cuộn ngang canh giữa bằng lề `auto` ở mục đầu và cuối, không dùng `safe center`; lọt vì chỉ đo trên trình duyệt mới. `demo-01` và bản vòng 5 vẫn còn lỗi này.
- 30-12 người dùng yêu cầu thêm ba việc, lead ĐÃ ĐỀ XUẤT, CHỜ CHỐT: (a) slideshow điện thoại bỏ nền tối của cột dấu (`slideshow.liquid`, khối `width < 48em` + `forced-colors: none`), dấu trắng có viền tối mảnh, nút dừng giữ nền; (b) hàng cuộn tải ảnh trước một bộ, tab New In tải trước tab kế sau mỗi lần đổi; (c) nút mũi tên `scroll-row`: nền pha 14 % màu chữ, rê thì đảo màu, hết đường thì cả nút mờ 40 %, không đổi khi rê. Video mẫu: bấm được #f3f3f3, rê #1a1a1a icon trắng, hết đường mờ 50 %; #f3f3f3 chìm trên nền ảnh sản phẩm #f0f0f0. Số đo `demo-02`: desktop bộ 2 có 1/7 ảnh, bộ 3 0/7 trước khi trượt, trễ 259–279 ms (20 Mbps); WebKit 414: bộ 3 0/7. Script `lag.cjs`, `mock.cjs`, `mdots.cjs` ở scratchpad.
- 30-12 người dùng CHỐT ba việc trên. T08 viết xong, code-reviewer ĐẠT; viền dấu slideshow là viền sắc 1 px đen 50 % (bản thử bóng nhòe chỉ 1,3–2,6:1), màu mờ 40 % pha màu chứ không `opacity` để vòng focus không mờ. T07 vòng rà 1: KHÔNG ĐẠT N1, N2, N4, P1: (1) `section-tabs.js:96` mỗi đợt lại lấy ảnh lazy kế tiếp; (2) `scroll-row.js:132` đổi tab giữa lúc chờ thì bộ 2 không bao giờ được tải trước; P2 (3) đọc vị trí cuộn quá sớm, (4) quay lại tab cũ không gọi sẵn. Giao js-builder sửa, vòng 1: xong, code-reviewer lượt 2 không còn P0/P1 ở code theme. Còn sửa: `collection-tabs.js:162` nhánh dự phòng bỏ qua tab đã gọi sẵn (chỉ lộ từ 4 tab); `row-preload.cjs` ca `earlyReads` chưa bắt được `section-tabs.js`, ca 429 thiếu kiểm "dừng hẳn". Nợ: `settled` lặp 2 file, cổng "gần" 5 bản.
- 30-12 08:4x đẩy T07, T08 (5 file, `--nodelete`), người dùng chưa chỉnh gì, kéo về khớp. Đo lại bằng đúng `lag.cjs`: desktop 20 Mbps sang bộ 2, 3 từ 259–279 ms còn 21–22 ms (bộ kế có sẵn 5/7 ảnh, 2 ảnh kia ẩn); tab New In thứ ba: thẻ 158 → 51 ms, ảnh đầu 307 → 115 ms (desktop), 305 → 205, 440 → 410 (mobile). WebKit 414 New In 3 → 4 thẻ có sẵn. Vuốt ngay khi vừa mở tab: bộ 2 thiếu ảnh tới 188 ms desktop, 61 ms mobile, bộ 3: 0. Lỗi JS 0, CLS 0, axe trang chủ và sản phẩm 0.
- Lighthouse trang chủ `demo-02`, trung vị 5 lượt, trước → sau. Mobile: Perf 81 → 81, LCP 2.538 → 2.773 ms (khoảng 1.573–2.841 và 2.405–2.847, chồng nhau), TBT 573 → 589. Desktop: 99 → 99, LCP 968 → 986, TBT 12 → 14. A11y 100. LCP mobile > 2,5 s và Perf < 91 là nợ có từ trước.
- 30-12 a11y-auditor `demo-02` (Chromium, 1440, 414, 320, 375 chữ 200 %): AC-T06-A1, T07-A1, T08-A1 ĐẠT, 0 P0/P1. Vòng focus nút ≥ 6,1:1 trên ảnh, dấu so ảnh ≥ 6,1:1, chạm 24×24. Nợ P2 có từ trước: forced-colors, nút hết đường mờ `opacity` 50 % làm vòng focus còn 1,9–3,5:1 (dùng `GrayText`, bỏ `opacity`). CHƯA KIỂM: trang giỏ, RTL, scheme tối trên trang thật, NVDA/VoiceOver, iPhone 8 Plus (CHỜ NGƯỜI). Đo xen kẽ mobile, n=9 mỗi bản, `demo-01` / `demo-02`: Perf 82 / 82, LCP 2.690 / 2.613 ms, TBT 535 / 567, CLS 0, A11y 100: khoảng chồng nhau, không chậm hơn → AC-T07-P2 ĐẠT. T06, T07, T08 chỉ còn CHỜ NGƯỜI (iPhone 8 Plus) và trang giỏ.
- 30-12 Task.09: JS khóa chạm viết xong (`dialog-touch-lock.cjs`: bản cũ 42 FAIL, nháp 85/0; +678 byte gzip), đang rà. CSS thẻ xong, `card-hover-close.cjs` còn 1 FAIL ở WebKit: đổi màu bằng mũi tên mất `:focus-visible` nên ô size đóng. Lead QUYẾT: js-builder khôi phục focus nhìn thấy trong `product-card.js`, chỉ khi đổi bằng phím; không dò trình duyệt bằng CSS. Mất: trình đọc màn hình trên Safari có thể đọc lại ô màu (CHỜ NGƯỜI).
- 30-12 code-reviewer khóa chạm: code 0 P0/P1; AC-R1 KHÔNG ĐẠT (ca "đang phóng to" PASS rỗng). Lead QUYẾT cho sửa vòng 1: script (gỡ PASS rỗng, ca nền mờ popup cao); code: 10 px đầu của lần chạm chỉ hủy khi KHÔNG trục nào còn vùng cuộn; nhả khóa khi bàn phím ảo mở; vuốt ngang trên `<video controls>` không hủy. Mất: khi đó nền có thể trôi chút ít. Giới hạn: vuốt trên iframe video không chặn được.
- 30-12 code-reviewer thẻ và icon: 0 P0/P1; N1, A1 (3 trình duyệt tĩnh), N3 ĐẠT. Đổi màu bằng mũi tên ở WebKit đã sửa (`product-card.js`, +114 byte gzip). Nợ P2: (a) Firefox: bấm cỡ bằng chuột, đóng giỏ, rời thẻ rồi bấm phím không phải Tab thì nút cỡ đang focus vẫn ẩn, giữ nguyên vì là ca biên; (b) `restoreFocusRing` nên xuống cuối handler (Safari < 15.4); (c) script chưa bắt được khi bỏ `preventScroll`; (d) README `tools/qa` thêm `card-hover-close`, `dialog-touch-lock`.
- 30-12 10:43 đẩy T09 lên `demo-02` (4 file: `overlay-dialog.js`, `product-card.js`, `product-card.liquid`, `scroll-row.liquid`), người dùng chưa chỉnh gì, kéo về khớp. Khóa chạm qua 3 vòng sửa: vòng 2 rà ra P1 (vuốt dọc trên hàng ngang lọt 10 px đầu), vòng 3 sửa, chỉ lead đọc diff; `dialog-touch-lock.cjs` 115/107/107 PASS; gzip 696 → 1550. Trang thật (`live09.cjs`): thẻ A chọn màu rồi sang B chỉ B mở, ra ngoài đóng hết, bàn phím vào thì mở, axe collection 0. Cảm ứng giả lập 414×736, tắt khóa CSS: giỏ trống, 1 món, 5 món, menu, tìm kiếm, bộ lọc, vuốt lên và xuống ở đầu, thân, chân: trang đổi 0; thân giỏ 5 món vẫn cuộn; đóng hết thì trang cuộn lại. a11y-auditor (Chromium, trang thật): 0 P0/P1/P2; A1, A2, A3 ĐẠT, gồm cửa sổ look và xem nhanh ở 1024 cảm ứng (nền đổi 0), phóng hai ngón, thanh giá, chữ 200 % ở 375; icon 9,67:1, rê 13,25:1; axe New In và ngăn giỏ 0. Còn CHỜ NGƯỜI: iPhone thật, VoiceOver. Tài liệu C2 khi ghép: `overlay-dialog`, `product-card`, `scroll-row`, impact-map. Bài học chờ gộp: thử cử chỉ chạm bằng nhịp nhỏ (~3 px); ca "không bị chặn" phải FAIL khi gỡ chốt.
- **Còn CHƯA KIỂM:** AC-T05-N2 (đổi `sections_color_scheme` trên trang thật), thêm giỏ và câu "Added"/lỗi trên điện thoại, Safari/Firefox trang thật, câu báo editor, NVDA/VoiceOver, CLS khi mở cửa sổ look và next/prev.
- **Nợ P2:** (1) chữ 200 % ở 375: tên biến thể dài trong ô chọn bị cắt "…", mở ô vẫn đọc đủ; (2) ba nút "Add all to cart" trong một hàng cùng tên, thêm tên váy cho nhóm (`outfit-set.liquid:317`); (3) `overlay-dialog.liquid:53` điểm Tab không tên khi thân không cuộn; (4) `product-set.js` mã `[data-set-add-one]` không ai dùng; (5) script QA cũ trỏ `data-look-product` (`gallery-cart`, `home-feedback-2/3/4`, `home10`, `select-fit`, `gallery-a11y`).
- 30-12: cửa hàng trả 429 "Verifying your connection" sau khi mở nhiều trang liên tục: không vượt qua, chờ hết; các lượt sau giãn trang, không chạy hai trình duyệt cùng lúc.
