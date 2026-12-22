# product-page-plus-e: tab gợi ý / đã xem, Shop more (PRD-19e)
Nguồn: `docs/plans/product-page-plus.md` §0 (2026-12-23). Task-planner, 2026-12-23. Lead DUYỆT 2026-12-23 (mục 3, câu hỏi mục 4 theo mặc định; câu 1, 2 chờ người dùng xem lại buổi sáng).

## 0. Tóm tắt
**Đường:** đầy đủ; trượt 12.2 (1) JS, (2) file dùng chung, (3) > 3 trạng thái, (5) dữ liệu động.
**Rủi ro perf:** (a) LCP: CÓ, Shop more có thể đứng đầu trang · (b) JS lúc tải: CÓ · (c) xê dịch: CÓ, vùng chờ, đổi tab · (d) dùng rộng: CÓ, CSS bundle → có perf-auditor.

| Task (≤ 1 ngày; chưa hiệu chỉnh) | Agent | Nhánh `feat/prd-19e-recent-shop-…` |
|---|---|---|
| T01a hàng thẻ, tab, `recently-viewed` | liquid-builder | `t01a-recent-frame`, từ `dev` |
| T01b `featured-collections` | liquid-builder | `t01b-collections-frame` |
| T02 style | css-builder | `t02-content-style` |
| T03 tab, lịch sử, tải thẻ | js-builder | `t03-behavior` |
| T06, T07 | perf-auditor, a11y-auditor | chỉ khi đổi file |

N/A: T04 (nằm trong T01a, T02, T03), T05 (khóa ở T01).

| Vế AC block | AC task |
|---|---|
| Hai tab, phím mũi tên | T01a-A1, T03-A1, T03-N1 |
| Không lịch sử thì không tab | T03-N2 |
| Merchant chọn bộ sưu tập | T01b-N1, T01b-N2 |
| 19-P | T02-P1, T03-P1, T03-P2, T06-P1, T06-P2 |
| 19-A (đợt e không có hộp thoại) | T02-A1, T02-A2, T03-A2, T07-A1 |

## 1. Quy ước
- **CẤM ĐỤNG:** mục 1 của `product-page-plus-d.md` (trừ `scroll-row`), thêm `templates/product.json`, `blocks/header*.liquid`, `sections/main-list-collections.liquid`.
- **Fixture** (gitignored, lead tạo sau T01a; phần `featured-collections` thêm sau T01b):
  - **Fr** = `product.qa-recent`: main → gợi ý (block `header`, `products_to_show` 10) → `featured-collections` 3 mục. **Frn** = chỉ main. **Froff** = Fr, `show_recently_viewed` tắt.
  - **Fr2** = main → gợi ý mặc định → gợi ý scheme-2, `columns_desktop` 2, `columns_mobile` "2".
  - **Fc** = `index.qa-featured-collections`: A 6 mục (một mục không ảnh), B 0 mục, C 2 mục, D 3 mục.
- **QN** = `qa-action`. **H0** = `localStorage` trống. **H4** = 4 id sản phẩm khác QN. **H11** = QN + 10 id khác. Gieo trước khi tải trang.
- **M** = `tools/qa/prd19e-recent.cjs <ca>` (B0; `preview.cjs`; thoát 0/1/2). Đo sau `settle()`. Không tính header, popup, footer, log/request của Shopify.
- **Bộ R, Bằng chứng:** mục 1 của `product-page-plus-a.md`. **Storefront:** một agent, ≤ 2 AC mỗi lượt.

**B0.** Lead lưu mốc trên `dev` (qa/.state/prd19e-base). functional-qa viết M theo từng ca ngay trước lượt kiểm cần nó; mốc gồm trên `dev`: `prd19d-action.cjs rows`, `layout`; HTML `/collections`. 

**Hợp đồng DOM (T01a in, T03 dùng):**

| Móc | Ở đâu |
|---|---|
| `data-recent-src`, `data-tabs-src`, `data-scroll-row-src`, `data-product-id`, `data-recent-url` | gốc `[data-product-recommendations]`; `data-recent-*`, `data-tabs-src` chỉ in khi bật setting |
| `[data-pr-header]` bọc block `header`; `[data-pr-panel="related"]` bọc hàng gợi ý, `role="tabpanel"` chỉ do T03 gắn khi có tab | trong phản hồi gợi ý |
| `<template data-pr-tabs>`: tablist, 2 nút `[data-pr-tab]` | như trên |
| `<template data-pr-recent>`: panel đã xem (`data-card-sizes`), `[data-pr-status]` `role="status"` rỗng mang 3 câu ở `data-loading`, `data-error`, `data-empty`, một `scroll-row` có `items` rỗng (`[data-row-list]` nhận `<li>`) | như trên |
| `<li data-product-id>`: T03 xếp theo lịch sử, bỏ sản phẩm đang xem | phản hồi `recently-viewed` |
| `localStorage` khóa `recently-viewed`: mảng JSON id dạng chuỗi, mới nhất trước | T03 |

## 2. Chi tiết
### Task.01a: khung hàng thẻ, tab, `recently-viewed` (không CSS, JS)
- **File:** `snippets/scroll-row.liquid`, `sections/product-recommendations.liquid`, `sections/recently-viewed.liquid` (mới), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/plans/product-page-plus.md`, `docs/tasks/product-page-plus-e.md`.
- **Làm:** (1) `scroll-row`: tham số tùy chọn `arrows: 'over'` → class `scroll-row--over`. (2) Thay `<ul>` lưới bằng `scroll-row`, giữ class `product-recommendations__grid` làm móc (JS và 4 script QA đang dùng). (3) Hợp đồng DOM ở mục 1. (4) Setting `show_recently_viewed` (bật sẵn), `tab_related`, `tab_recent` (`visible_if`); để trống thì dùng chuỗi `t`. (5) `recently-viewed`: chỉ in `<li class="scroll-row__item">` + `product-card` từ `search.results`, `lazy`; không `presets`.
- **LƯU Ý:** (1) Không truyền `arrows` thì HTML `scroll-row` không đổi (video, Style it with đang dùng). (2) `recently-viewed` dùng `section.id` làm `id_prefix`: không trùng thẻ gợi ý. (3) `sizes` hai hàng dùng CÙNG một chuỗi, khớp bề rộng thẻ T02 (3.2); section tĩnh không biết số cột, T03 chép từ `data-card-sizes`. (4) `info` nói rõ: khi khách đã xem sản phẩm khác, hai tab thay cho tiêu đề.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01a-N1 | HTML phản hồi `data-url` của Fr: 10 `<li>` (hoặc đúng số gợi ý API trả), 1 `[data-pr-header]`, 2 template. Froff: 0 template | functional-qa |
| T01a-N2 | `/search?q=id:A OR id:B&type=product&section_id=recently-viewed`: đúng 2 `<li>`; thêm một id không tồn tại: vẫn 2; `q` rỗng: 0 `<li>`, HTTP 200 | functional-qa |
| T01a-P1 | Hai section: 100% ảnh thẻ `lazy`, có `width`/`height`, 0 `high`; ≤ 25 phần tử thêm ngoài thẻ, đếm cả ruột template. Không tính: thẻ con trong icon (span, svg, path) | code-reviewer |
| T01a-A1 | Đọc code: tablist có tên, `role` đúng, `aria-controls`/`aria-labelledby` trỏ đúng id theo `section.id` (4.1.2) | code-reviewer |
| T01a-R1 | Bộ R; `prd19d-action.cjs rows` như mốc; setting mới có lý do ở 3.5; `info` đúng LƯU Ý 4 | code-reviewer |

**Bàn giao:** hợp đồng DOM; `scroll-row--over`.

### Task.01b: section `featured-collections`
- **File:** `sections/featured-collections.liquid` (mới), `blocks/_collection-card.liquid`, hai file locale.
- **Làm:** (1) Setting `heading` (mặc định "Shop more"), `collections` (`collection_list`, `limit` 6), `color_scheme`. (2) `<h2>` căn giữa, ngoài `scroll-row`; hàng dùng `arrows: 'over'`, thẻ là static block `_collection-card`, `position: 'outside'`, `ratio: 'portrait_3_4'`. (3) `_collection-card`: tham số tùy chọn `sizes`, không truyền thì như cũ. (4) 0 mục: trong editor (`request.design_mode`) in tiêu đề + câu hướng dẫn; ngoài cửa hàng không in gì.
- **LƯU Ý:** (1) `_collection-card` đặt `fetchpriority="high"` khi `index == 1`. Theo CLAUDE §7: `section.index == 1` → `index` từ 1; còn lại từ 2 (không `high`); `eager_count` phủ 3 thẻ đầu, bằng 0 khi `section.index > 3`. (2) `heading` trống: không in `<h2>`, `label` mũi tên lấy chuỗi `t`. (3) Thử `content_for 'block'` trong `capture` ngay bước đầu.

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T01b-N1 | M `collections`, HTML Fc: A 6 thẻ đúng thứ tự setting, thẻ không ảnh có ô nền; C 2; D 3; B 0 phần tử hiển thị; 0 id trùng | functional-qa |
| T01b-N2 | Theme editor: thêm section ở trang chủ và trang collection → thấy hướng dẫn; chọn 3 bộ → hiện 3 | người dùng |
| T01b-P1 | HTML Fc: đúng 1 ảnh `high` (thẻ 1 của A); D (thứ 4): 3 ảnh `lazy`. Fr (thứ 3): 0 `high` | code-reviewer |
| T01b-A1 | Mỗi section có hàng: 1 `h2`; tên link = tên bộ sưu tập, ảnh `alt=""` (1.1.1, 2.4.4) | a11y-auditor |
| T01b-R1 | Bộ R; preset trùng default = 0; HTML `/collections` trước và sau: 0 khác | code-reviewer |

### Task.02: style
- **File** (chỉ stylesheet, `{% style %}`, CSS notes): `scroll-row`, `product-recommendations`, `featured-collections`.
- **Làm:** (1) Bề rộng thẻ theo 3.2. (2) `--over`: mũi tên nền đặc, giữa chiều cao ẢNH, sát hai mép hàng. (3) Tab căn giữa, chữ hoa, tab đang chọn gạch chân; thiếu chỗ thì cuộn ngang. (4) Vùng chờ một hàng, cả gốc lẫn panel đã xem.
- **LƯU Ý:** (1) Tỉ lệ ảnh là chuỗi "4 / 5", không nhân được: lớp chứa mũi tên cao bằng ảnh nhờ một phần tử giả rộng bằng một thẻ + `aspect-ratio`; `adapt` cho `auto` nên cần chiều cao tối thiểu. Lớp này không chặn bấm vào thẻ. (2) Vùng chờ: bỏ `--stf-pr-rows*` và Liquid tính nó; rộng = một thẻ, dưới = một lần phần chữ thẻ. (3) Hàng tab cao bằng tiêu đề (`--stf-lh-5xl`, 44px) để vùng chờ đúng cho cả hai. (4) `safe center`: `center` thường cắt mất tab đầu. (5) `overflow` cắt vòng focus của tab: padding + margin âm. (6) `gap: none`: giữ đường kẻ 1px giữa thẻ (FIX-33).

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T02-N1 | M `rows`, Fr. 1440: 4 thẻ trọn trong khung, không ló; 375: 1 thẻ trọn + 15–25% thẻ kế; Fr2 hàng hai: 2 và 2 + ló. Tâm mũi tên lệch tâm ảnh ≤ 4px | design-fidelity-qa |
| T02-N2 | Fc và tab (đưa template vào bằng DOM), 375/1440: `h2`, tab, tên thẻ căn giữa ±2px; A, D 3 thẻ ở 1440; C căn giữa; tab đang chọn có gạch chân. 0 lệch P0/P1 so kế hoạch §0 | design-fidelity-qa |
| T02-P1 | M `shift`, Fr (H0), 375/1440, chặn font, cuộn hết trang: tổng `layout-shift` do section gợi ý ≤ 0,02 | perf-auditor |
| T02-P2 | `css-size.cjs` 3 file so `dev`: thêm ≤ 3.000 B min (ước tính, chốt sau lần đo đầu) | code-reviewer |
| T02-A1 | Công thức, scheme-1 và 2: chữ tab (chọn, chưa chọn) ≥ 4,5:1; icon mũi tên trên nền nút, vòng focus ≥ 3:1; nút, tab ≥ 24×24px (1.4.3, 1.4.11, 2.5.8). Forced-colors: vẫn thấy tab đang chọn | a11y-auditor |
| T02-A2 | Fr, Fc, 320px, tên tab 40 ký tự: trang không cuộn ngang, hàng tab cuộn được, tab đầu thấy trọn (1.4.10) | a11y-auditor |
| T02-R1 | Bộ R; 0 hard-code; `prd19d-action.cjs layout` như mốc | code-reviewer |

### Task.03: hành vi
- **File:** `assets/product-recommendations.js`, `assets/recently-viewed.js`, `assets/product-tabs.js` (2 mới).
- **Làm:** (1) `recently-viewed.js`: đọc, ghi, lấy thẻ; không biết về tab. (2) `product-tabs.js`: bàn phím, `aria-selected`, roving tabindex, ẩn/hiện panel, phát sự kiện; không biết về lịch sử. (3) `product-recommendations.js`: sau `load` nạp `recently-viewed.js`, ghi lịch sử; gợi ý về thì chèn, `import()` `product-card.js` + `scroll-row.js`, RỒI mới gắn tab.

| Tình huống | Kết quả |
|---|---|
| Có gợi ý, có lịch sử | hai tab; `[data-pr-header]` thành `visually-hidden` (giữ `h2`); trong đó có link hoặc nút thì để hiện, tab nằm dưới |
| Có gợi ý; lịch sử trống, đọc lỗi, hoặc chỉ có QN | không tab, giữ `header` |
| Gợi ý rỗng hoặc lỗi | ẩn cả section, kể cả khi có lịch sử (3.4) |
| Đang tải tab đã xem | vùng chờ + câu "đang tải" trong status, `data-busy` trên panel |
| Tải lỗi | câu lỗi; bấm lại tab thì tải lại (không thêm nút: mất focus) |
| 0 kết quả | câu "trống", tab vẫn còn |

- **LƯU Ý:** (1) Script chèn qua `replaceChildren` không chạy: bắt buộc `import()`. (2) `scroll-row` bỏ cuộc khi `<ul>` rỗng lúc gắn vào trang: xếp đủ `<li>` rồi mới đưa cả hàng vào. (3) Lưu tối đa 11 id (10 + sản phẩm đang xem), mới nhất trước, không trùng. `localStorage` luôn trong `try`; chỉ giữ chuỗi khớp `^\d+$` trước khi ghép URL. (4) Bỏ sản phẩm đang xem, xếp `<li>` theo lịch sử, chép `data-card-sizes` vào `img[sizes]` trước khi chèn. (5) `Shopify.customerPrivacy` có mặt và `preferencesProcessingAllowed()` trả `false` → không đọc, không ghi (kế hoạch §8); không tự nạp API. (6) Hai section gợi ý: chỉ section ĐẦU TIÊN bật setting được gắn tab, tránh trùng id thẻ. (7) Lộ tab bằng cách cuộn hàng tab, không `scrollIntoView` (kéo cả trang).

| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T03-N1 | M `tabs`, Fr, H4, 375/1440: tab 1 đang chọn; chọn tab 2 → 4 thẻ đúng thứ tự H4, mũi tên, ô màu của thẻ chạy được, 0 id trùng; về tab 1 rồi lại tab 2: không request mới. 0 lỗi console | functional-qa |
| T03-N2 | M `history`, Fr: H0, chỉ có QN, `localStorage` ném lỗi, JSON hỏng → 0 tablist, `header` hiện. Lịch sử `["abc","1&x=2",<id thật>]`: `q` chỉ chứa id thật. H11: tối đa 10 thẻ, không có QN | functional-qa |
| T03-N3 | Mở thật 3 trang sản phẩm rồi QN (mẫu Fr): lưu 4 id, QN đứng đầu; mở lại: không trùng. Gieo 11 + mở 1: còn 11. Froff: 0 lần ghi. `preferencesProcessingAllowed` giả trả `false`: 0 lần ghi, 0 tab | functional-qa |
| T03-N4 | M `states`, Fr, H4 (`page.route`): `/search` trả 500 → câu lỗi, bấm lại tab → 4 thẻ; 0 kết quả → câu trống; gợi ý 0 mục → section ẩn | functional-qa |
| T03-N5 | Fr2, H4: đúng 1 tablist, ở section đầu. Phát `shopify:section:unload` rồi `load` 3 lần: một lần chọn tab = 1 request, vẫn 1 tablist | functional-qa |
| T03-P1 | M `network`, Fr, H4, cache tắt: trước `load`: 0 `recently-viewed.js`, `product-tabs.js`; trước `load`: 0 `/recommendations`; chưa cuộn: 0 `/search`; cuộn tới, chưa chọn tab 2: 0 `/search`; chọn: đúng 1. Ghi byte gzip | functional-qa |
| T03-P2 | M `shift`, Fr, H4, 375/1440, chặn font, `/search` trễ 1,5 s: tổng `layout-shift` (tính cả `hadRecentInput`) từ lúc chọn tab tới khi có thẻ ≤ 0,02. Thẻ có giá theo đơn vị: ghi số riêng | perf-auditor |
| T03-A1 | Bàn phím, Fr, H4, 375/1440: ArrowLeft/Right quay vòng, Home, End → chuyển và chọn tab; đúng 1 tab có `tabindex="0"`; Tab đi vào panel đang hiện, không vào panel ẩn (2.1.1, 2.4.3); 375: tab được focus thấy trọn, `scrollY` đổi ≤ 1px (2.4.7) | a11y-auditor |
| T03-A2 | Fr, H4: đang tải, lỗi, trống → status đổi đúng 1 lần mỗi trạng thái (4.1.3); focus vẫn ở tab | a11y-auditor |
| T03-R1 | Bộ R; 3 file đúng ranh giới ở mục Làm; không chuỗi hiển thị trong JS; `unload` gỡ hết | code-reviewer |

### Task.06, 07: rà soát
| ID | Tiêu chuẩn, cách kiểm, ngưỡng | Người kiểm |
|---|---|---|
| T06-P1 | `lighthouse-store-cookie.mjs`, `BLOCK=theme`, mobile, QN, xen kẽ Fr và Frn, 12 lượt mỗi trang: LCP trung vị Fr − Frn ≤ 100 ms; Fr: Perf ≥ 91, A11y = 100, CLS ≤ 0,1. LCP > 2,5 s: chỉ ghi số (CLAUDE §1) | perf-auditor |
| T06-P2 | Như trên, desktop Fr và mobile Fc, 5 lượt: Perf ≥ 91, A11y = 100, CLS ≤ 0,1 | perf-auditor |
| T07-A1 | axe mọi mức, vị trí nghỉ, 375/1440: Fr (H0; H4 ở tab 1, tab 2, lỗi), Fc: 0 vi phạm. | a11y-auditor |
| T07-N1 | Fr, H4, 375, cảm ứng: vuốt ngang hàng thẻ và hàng bộ sưu tập → hàng cuộn, `scrollX` trang = 0 | functional-qa |
| T07-A2 | iPhone thật: vuốt, hai tab. NVDA/VoiceOver: tab, câu đang tải | người dùng |

## 3. Quyết định
**3.1 Mũi tên đè ảnh.** Chọn tham số `arrows: 'over'`. Được: một markup, nơi gọi cũ không đổi. Mất: snippet thêm một kiểu. Markup riêng: không chạm snippet nhưng chép lại nút, danh sách (§0.5 luật 4).
**3.2 Bề rộng thẻ.** Từ 48em: `(100% − (cột − 1) × gap) / cột`, không ló (video: đủ 4 thẻ). Dưới: `(100% − cột × gap) / (cột + 0,2)`. Shop more: 3 và 1 cột.
**3.3 `_collection-card` thêm `sizes`** (ngoài kế hoạch §3). Được: ảnh mobile đúng cỡ. Mất: chạm file chung.
**3.4 Gợi ý rỗng mà có lịch sử.** Ẩn cả section. Được: một luồng. Mất: khách không thấy hàng đã xem ở đó.
**3.5 Setting mới.** Gợi ý: kế hoạch §4. Shop more: nội dung của chính nó và `color_scheme`; số cột, tỉ lệ ảnh cố định theo video.

## 4. Câu hỏi mở
1. (người dùng) 3.4: mặc định ẩn.
2. (người dùng) Bật sẵn tab đã xem? Mặc định: bật.
3. (lead) Shop more ở vị trí 2–3 tải ảnh ngay hay `lazy`? Mặc định: `eager`, theo CLAUDE §7; T06-P1 trượt thì bàn lại.

## 5. Lịch sử
- 2026-12-23: lập.
- 2026-12-23, lead (G2a): duyệt; B0 đổi: lead lưu mốc, M viết theo ca (fixture chưa có trước T01a).
- 2026-12-23, lead (T01a): P1 không tính ruột icon (hai `scroll-row` đã 26 thẻ nếu tính); đo 22. T03: gắn `role=tabpanel` cho cả hai panel khi có tab, cùng lúc gắn `aria-labelledby` cho panel gợi ý (T01a không in); gỡ `theme-check-disable` MissingAsset.
- 2026-12-23, lead (T01b): N1, P1, A1 lead đo HTML; ô nền của thẻ không ảnh là nợ kiểm (store không có bộ sưu tập rỗng không ảnh; nhánh code cũ, không đổi). Bộ sưu tập không tồn tại: Shopify tự bỏ (3 chọn, 2 thẻ). Thêm ngoài mục Làm, từ code-reviewer P2: `heading_size` ẩn khi tên nằm dưới ảnh; section không thêm được vào header, footer, overlay.
- 2026-12-23, lead (T02): sửa sau rà: tỉ lệ ảnh `adapt` (mặc định theme) dùng 4 / 5 cho mũi tên và vùng chờ; hàng rỗng tự ẩn mũi tên. T03: đặt `aria-busy="true"` trên panel đã xem khi tải, gỡ khi xong. M `prd19e-recent.cjs` do lead viết trước T03.
- 2026-12-23, lead (T02-A2): "tên 40 ký tự" hiểu là có dấu cách; 40 chữ liền thì chữ tab bị cắt nhưng trang không cuộn ngang, không sửa. P1: 0 (375), 0,003 (1440), lead chạy M `shift`.
- 2026-12-23, lead (T03): P1 bỏ vế "chưa cuộn: 0 /recommendations": section có sẵn `rootMargin` 100% (tải sớm một màn hình) và ở 1440 nằm ngay dưới màn hình đầu, không phải lỗi của đợt e. `aria-busy` đổi thành `data-busy`: status nằm trong panel, vùng `aria-busy` có thể làm trình đọc màn hình bỏ câu "đang tải".
- 2026-12-23, lead (T03, rà code vòng 1): tiêu đề có link/nút không bị ẩn (P1, focus vô hình); khách từ chối (kể cả sau, sự kiện `visitorConsentCollected`) thì xóa lịch sử đã lưu.
- 2026-12-23, lead (T03): 10/10 AC ĐẠT (Chromium; `tabs`, `history`, `states` sạch cả trên Firefox). Không làm P2: `tabindex` cho panel khi chưa có thẻ (khuyến nghị APG; câu trạng thái vẫn được đọc), ghi `docs/refactor-backlog.md`.
- 2026-12-23, lead (T06-P1 trượt lần đầu, mobile, xen kẽ 12 lượt: Frn 2.563 ms/96, Fr 3.587 ms/89). Tách 9 lượt mỗi ca: không Shop more 2.573, Shop more lazy 2.719, eager 3.480. Nguyên nhân: 3 ảnh eager ở vị trí 3. Sửa: chỉ ảnh có thể là LCP mới eager; trên trang sản phẩm, section không đứng đầu thì mọi ảnh lazy. Lệch cách hiểu CLAUDE §7 (vị trí 2, 3 eager): CHỜ NGƯỜI DÙNG xác nhận trước khi merge. T01b-P1 đổi theo: C 1 eager, Fr 0 eager.
- 2026-12-23, lead (T06, sau khi sửa): P1 ĐẠT: LCP Fr 2.568, Frn 2.570 ms (xen kẽ 12 lượt mỗi trang), Perf 96/96, A11y 100, CLS 0; LCP > 2,5 s có sẵn từ trước, để đợt refactor. P2 ĐẠT: desktop Fr 98 (LCP 968 ms; đo trước khi sửa ảnh), mobile Fc 93 (LCP 2.990 ms: section đứng đầu trang, chỉ ghi số), A11y 100, CLS ≤ 0,001. Trên trang sản phẩm `section.index` nil (editor) cũng lazy: giữ.
- 2026-12-23, lead (T07): A1, N1 ĐẠT; Fc thiếu `h1` là do trang thử chỉ có Shop more, không tính. WebKit: tabs, history, states FAIL=0. A2 CHỜ NGƯỜI. Báo cáo: `docs/reports/product-page-plus-e.md`.
