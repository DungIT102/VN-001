# preload-near: kế hoạch task (PRD-37)
Nguồn: `docs/plans/preload-near.md`, code 1958d50a. DỰ THẢO. CR code-reviewer, PA perf-auditor. Bằng chứng: log, số.

## 0. Tóm tắt
Đường đầy đủ (JS, file dùng chung). Tầng 03, js-builder, nháp `VN-003-home10`; mỗi task ≤ 1 ngày (chưa hiệu chỉnh). N/A: 01, 02, 05 (không Liquid, CSS, chuỗi); 04 trong 03; 06, 07 trong AC P, A.
Rủi ro perf: (a) không; (b) có, kết nối treo; (c) không; (d) không. PA: TK2-P3.

**Cổng gần:** đã `load`; đã cuộn (`scrollY > 0` hoặc `scroll` đầu); `IntersectionObserver` lề trên dưới `innerHeight` **px** (`%` tính theo bề rộng); không `saveData`.

| K-1 | K-2 | K-3 | K-4 |
|---|---|---|---|
| TK1-P2, TK2-P2, TK3-P2 | TK1-P1, TK2-P1, P3, TK3-P1 | TK1-A1, TK2-N3, A1, TK3-A1 | TK1-N3, TK2-N3, R1, TK3-N3, R1 |

Lệnh: `node tools/qa/preload-near.cjs <chromium|chrome|firefox|webkit> [ca,…]` (mới); K1: `hf5-look-video.cjs`, cùng cú pháp. In `FAIL=n`. Đo tốc độ: `chrome`, cửa hàng, ≥ 5 lượt mỗi bản xen kẽ, bản cũ/so trả qua `page.route`; 375 chạm, 9 Mbps, 80 ms, CPU ×4; 1440 chuột, 20 Mbps, 40 ms; dừng 2 s, tính từ `pointerdown`.

## Task.K1: bộ đồ (làm chung Task.V03 của `home-feedback-5`)
**Điều phối (viết):** Sửa: `assets/shoppable-gallery.js`, `assets/look-view.js`, `tools/qa/hf5-look-video.cjs` · Đọc: `assets/product-form.js` · Trang thật: không · Chờ: cùng lượt V03
**Điều phối (đo):** Sửa: - · Đọc: - · Trang thật: đo · Chờ: viết xong
**Làm:** `product-form.js` tải cùng hai file JS của V03; `pointerdown` trên bộ có `<template>` gọi sẵn HTML sản phẩm đầu. Thử `/`, `qa-hf4`, `qa-home-h3-gallery`.

**LƯU Ý**
1. Sản phẩm đầu: `data-look-product` đầu, không có thì `href` của link (`look-view.js:157-158`); `quick-view` hay `look-product` theo 48em lúc chạm; khóa = cả URL.
2. Vuốt cũng sinh `pointerdown`: không hủy, giữ; mỗi bộ một lượt mỗi lần tải trang. Dùng một lần, bỏ khi `cart:updated`, gỡ phần tử, `pagehide`.
3. `fetchHtml` không đọc thân khi lỗi (`product-form.js:51`): tự `fetch`, đọc `.text()` mọi mã. Lượt sẵn lỗi thì `showProduct` gọi mới, không `location.assign` (`:260`).

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TK1-N1 | QJ7: chạm khi lượt sẵn đang bay hoặc đã xong: đúng 1 request tới URL đó, đúng sản phẩm; chạm, đổi mốc 48em, mở: đúng bố cục | ca `k1-reuse`, ba trình duyệt | lead |
| AC-TK1-N2 | 3 lần vuốt trên một bộ: ≤ 1 request; vuốt, bắn `cart:updated`, chạm: thêm đúng 1 | ca `k1-stale` | lead |
| AC-TK1-N3 | Lượt sẵn 404, 500, 429, đứt mạng: chạm vẫn mở cửa sổ có form, không câu báo trước khi chạm; sau 429 hết gọi sẵn; nút giữa, phải, Ctrl, Meta: 0 request | ca `k1-fail` | CR |
| AC-TK1-P1 | Không cuộn, tới `load` + 5 s, `/`, `qa-hf4`, 375, 1440: 0 `product-form.js`, 0 HTML; `saveData`: 0 cả khi cuộn, chạm; request HTML `finished` cả khi 404 | ca `k1-gate` | lead |
| AC-TK1-P2 | `pointerdown` → `dialog[open] [data-product-form]`, có và tắt gọi sẵn HTML; ghi byte; khung hình video đầu không chậm tách hẳn; ghi GIỮ hay BỎ (câu 3) | ca `k1-speed` | lead |
| AC-TK1-A1 | QJ5, QJ6: đường dùng lại có focus, chuỗi vùng live như đường thường; đổi sản phẩm khi đang chờ: không hiện sản phẩm cũ | ca `k1-reuse` | lead |
| AC-TK1-R1 | Gỡ, gắn lại 2 lần: 1 bộ listener, observer (QJ8); Q00: theme check 0 lỗi; chỉ 3 file trên; ghi byte JS | diff, ca `k1-gate` | CR |

## Task.K2: tab bộ sưu tập
**Điều phối (viết):** Sửa: `assets/collection-tabs.js`, `tools/qa/preload-near.cjs` · Đọc: `tools/qa/collection-tabs.cjs` · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: - · Đọc: - · Trang thật: đo · Chờ: viết xong
**Làm:** sau `upgrade`, qua cổng gần: `prefetch()` tab KẾ tab đang chọn lúc đó; mỗi phần tử một lần. Thử `/`, `qa-home-h2-tabs`.

**LƯU Ý**
1. `this.observer` đã là `ResizeObserver` (`:299`): dùng tên khác.
2. `prefetch()` hủy `ahead` đang có (`:221`): có `ahead`, `pending` hay hết tab kế thì thôi.
3. `:22` không đọc thân khi lỗi: bẫy treo kết nối. Đọc `.text()`, không `cancel`.
4. `collection-tabs.cjs` đếm request thẻ, số có thể đổi: giải thích, không nới.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TK2-N1 | Cuộn: phần cách ≤ 1 màn hình gọi đúng 1 lượt cho tab kế; 375×812 cách 600 px có gọi, cách 1,5 màn hình không; cuộn trước khi file chạy (trễ 2 s): vẫn gọi | ca `tabs-gate`, ba trình duyệt | lead |
| AC-TK2-N2 | Rê, bấm tab khác trước cổng: lượt đó không bị hủy, 0 gọi sẵn; đổi tab, cuộn lại, tab cuối đang chọn: 0 lượt mới | ca `tabs-once` | CR |
| AC-TK2-N3 | Bấm tab đang gọi: tổng 1 request; bấm tab khác: đúng thẻ. Lượt sẵn 404, 429, đứt mạng, 200 không phải section: giao diện không đổi, bấm thì gọi mới | ca `tabs-click,tabs-fail` | lead |
| AC-TK2-P1 | Không cuộn, tới `load` + 5 s: 0 request `collection-tab-cards`; `saveData`: 0 cả khi cuộn; thân đọc hết (`finished`) cả khi 404, 429, 500 | ca `tabs-gate` | lead |
| AC-TK2-P2 | Tới khi panel tab 2 `ready`, `/`, 375, 1440: lượt chậm nhất bản mới < lượt nhanh nhất 1958d50a; ghi byte | ca `tabs-speed` | lead |
| AC-TK2-P3 | Q0: `/` mobile, desktop, bản ghép K1–K3 so "VN-003 Compare", 5 cặp: trung vị Perf, LCP trong khoảng đo bản trước hoặc tốt hơn | `lighthouse-ab.mjs` | PA |
| AC-TK2-A1 | QJ5, QJ6: lúc gọi sẵn `activeElement`, `aria-busy`, `data-busy`, vùng live, panel không đổi | ca `tabs-gate` | lead |
| AC-TK2-R1 | Gỡ, gắn lại, thay HTML: 1 observer, listener cuộn, 0 lỗi (QJ8); `collection-tabs.cjs` không thêm FAIL (Q00); theme check 0 lỗi; chỉ 2 file; ghi byte | lệnh, diff | CR |

## Task.K3: section Video
**Điều phối (viết):** Sửa: `assets/video-player.js`, `tools/qa/preload-near.cjs` · Đọc: `sections/video.liquid` · Trang thật: không · Chờ: K2 (chung script)
**Điều phối (đo):** Sửa: - · Đọc: - · Trang thật: đo · Chờ: viết xong
**Làm:** nhánh `click`: qua cổng gần thì `preload="metadata"`. Thử `/`, `qa-home-h1c` (nhiều section), `qa-hf4`, `qa-home-h3-gallery` (dùng chung).

**LƯU Ý**
1. Tải sẵn lỗi bắn `error` → `fail()` (`:33-34`) khi chưa bấm: phải im, đặt `isStale` để lúc bấm `load()` lại.
2. Đã qua 48em trước cổng (`isStale`): gọi `reselectSource()`, kẻo tải bản sai.
3. Video đã bấm (khác `idle`, `played.length`): không đụng, `load()` làm mất vị trí.
4. Request media có thể không `finished`: chỉ ghi byte.

| ID | Tiêu chuẩn | Cách kiểm | Ai |
|---|---|---|---|
| AC-TK3-N1 | Qua cổng: player `click` cách ≤ 1 màn hình có `preload="metadata"`, player xa và `auto` giữ `none`; cuộn trước khi file chạy vẫn đúng | ca `video-gate`, chrome, Firefox, WebKit | lead |
| AC-TK3-N2 | Đổi 375 ↔ 1440 trước và sau cổng: bấm phát đúng bản; video đã bấm: `currentTime` không về 0 | ca `video-break`, chrome | lead |
| AC-TK3-N3 | mp4 404 hoặc đứt khi tải sẵn: 0 `data-error`, vùng live rỗng; mạng lại, bấm thì phát; vẫn lỗi thì báo như 1958d50a | ca `video-fail`, chrome, Firefox | CR |
| AC-TK3-P1 | Không cuộn, tới `load` + 5 s: 0 mp4 do section Video bấm để phát; `saveData`: `preload` giữ `none` | ca `video-gate` | lead |
| AC-TK3-P2 | `pointerdown` → `playing`, `/`, 375, 1440: lượt chậm nhất bản mới < lượt nhanh nhất 1958d50a; ghi byte tải trước | ca `video-speed` | lead |
| AC-TK3-A1 | QJ5, QJ6: tên nút, focus, câu "đang tải" khi bấm như 1958d50a; trước khi bấm vùng live rỗng | ca `video-break,video-fail` | lead |
| AC-TK3-R1 | Gỡ, gắn lại 2 lần: 1 bộ listener, observer (QJ8); `video-player.cjs`, `video-player-auto.cjs` không thêm FAIL (Q00); theme check 0 lỗi; chỉ 2 file; ghi byte | lệnh, diff | CR |

CHỜ NGƯỜI: iPhone thật (iOS có thể bỏ qua `preload`); theme editor thật.

## Câu hỏi mở (không trả lời thì theo mặc định)
1. V03 không đòi "đã cuộn", kế hoạch này đòi: mặc định V03 theo cổng gần. `saveData`: hai file JS của V03 giữ, phần K1 bỏ.
2. `pointerdown` chờ `load`, cuộn? Mặc định không.
3. "Lợi rõ" của K1? Mặc định GIỮ khi khoảng 375 tách hẳn và trung vị 1440 không chậm hơn.
4. Cổng lặp ở ba file: mặc định chép (được: 0 request thêm; mất: ba bản).
5. Rê tab thứ ba làm mất lượt gọi sẵn (một ô `ahead`): mặc định chấp nhận.

## Lịch sử
- 2026-12-29: task-planner tạo.
- 07:3x: lead duyệt G2a, nhận mặc định cả năm câu hỏi mở. Giao viết ở nháp home10: `v-video` (V03 + K1), `k-tai-san` (K2 rồi K3).
- K2, K3 viết xong (js-builder): trang tĩnh FAIL=0 (chromium, chrome, firefox; webkit SKIP 8), bản cũ FAIL=13, bản phá FAIL=3 và 4. CHƯA KIỂM: TK2-P2, P3, TK3-P2 và hồi quy `collection-tabs.cjs`, `video-player.cjs`, `video-player-auto.cjs` (cửa hàng). Bản cũ để so: `BASE_DIR=tools/qa/.state/base-1958d50a`. gzip: `collection-tabs` 2.807 → 3.107, `video-player` 1.699 → 2.040.
- K2, K3 code-reviewer: PASS có ghi chú, 0 P0/P1, 5 P2; TK2-N2, TK3-N3 ĐẠT đọc code. Vòng sửa 1 XONG: tĩnh FAIL=0 (chromium, chrome, firefox; webkit SKIP 8), xoay máy trước khi file chạy: FAIL=2 → 0, ba bản phá đều FAIL; lead soát diff, ĐÃ GHÉP vào bản chính 08:3x, đang chạy hồi quy trên cửa hàng (`k-ghep`). Lượt 1 bản mới (máy bận): `collection-tabs.cjs` FAIL=7 ERROR=1, `video-player.cjs` 7 ca hết giờ khi bấm, `video-player-auto.cjs` trượt a1, a4, a5, a6, a7: bản 1958d50a trượt cùng danh sách, chỉ thêm hai ca đếm mp4 ở bản mới. TK2-R1, TK3-R1 vẫn CHƯA KIỂM phần hồi quy vì ca thử lỗi thời: `docs/plans/round5-remaining.md` mục 3. gzip `video-player` 2.126, `collection-tabs` 3.107. Năm việc đã sửa: ca thử yếu (:272, :476), BASE_DIR tự so với chính nó, xoay qua 48em trước khi `video-player.js` chạy, chú thích thiếu nơi chép thứ ba.
- 29-12 10:20, `k-ca-thu` (js-builder) sửa ba script kiểm, không sửa theme. Hồi quy trên cửa hàng, Chrome, 1958d50a so bản mới: `collection-tabs.cjs` 72/72 PASS cả hai; `video-player.cjs` 38 ok, 1 FAIL giống nhau ở cả hai; `video-player-auto.cjs` (1440, 375) 0 FAIL cả hai. Phần "không thêm FAIL" của TK2-R1, TK3-R1 ĐẠT. Ba lượt mp4 ở a1, a4 xác nhận là tải sẵn `metadata` của video bấm phát; video tự chạy không tải. CHƯA KIỂM: `n2js-early-click` (null ở cả hai); `n4-first-loading`, `n6*` chưa chứng minh FAIL được.
- **29-12 12:12, đo tốc độ (lead), ĐẠT cả bốn.** Cửa hàng (theme dev), Chrome, 5 lượt mỗi bản xen kẽ, 375 (chạm, 9 Mbps, 80 ms, CPU ×4) và 1440 (20 Mbps, 40 ms), ms từ `pointerdown`, trung vị [khoảng], 1958d50a → mới. TK2-P2 tab: 375 1.168 [892–1.273] → 407 [354–454]; 1440 602 [493–1.064] → 175 [159–183]; tải trước 100 KB. TK3-P2 video: 375 871 [800–1.463] → 239 [217–243]; 1440 461 [433–476] → 107 [105–108]. TV03-P1 khung hình đầu của bộ đồ, 375: bộ 2 798 [765–964] → 346 [344–364]; bộ 4 1.162 [780–1.338] → 341 [324–348]. TK1-P2 thông tin sản phẩm, có so với không gọi sẵn HTML: 375 833 [727–1.043] so 1.176 [1.062–1.238]; 1440 701 [635–1.168] so 973 [933–1.385]: **K1 GIỮ** (375 tách hẳn nhưng sát, 1440 còn chồng). CHƯA KIỂM: TK2-P3 (Lighthouse trên `dev-test`), iPhone.
- 29-12 11:3x, tài liệu C2 (doc-writer) XONG: bốn asset và impact-map, chưa commit. LEAD QUYẾT: (1) bấm tab khi lượt gọi sẵn đang bay rồi lượt đó lỗi thì hiện câu lỗi: GIỮ, giống lượt bấm thường bị lỗi, chọn lại tab thì gọi mới (`collection-tabs.js:237-246, 282-296`); N3 nói về lượt đã lỗi TRƯỚC khi bấm. (2) 429 xét riêng từng file: GIỮ. (3) `pointerdown` trên hai bộ gọi song song: GIỮ, mỗi bộ một lượt. (4) `shoppable-gallery.js` nhiều việc: để đợt refactor. Hỏi người dùng: máy bật giảm chuyển động thì section Video vẫn tải trước `metadata` (mặc định GIỮ: không có gì chuyển động).
