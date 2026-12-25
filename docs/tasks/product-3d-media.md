# product-3d-media: task (PRD-29, F10)
Nguồn: `docs/plans/product-3d-media.md`, 2026-12-25. Trạng thái: ĐÃ DUYỆT.

## 0. Tóm tắt
**ĐẦY ĐỦ** (có JS, file dùng chung). **Rủi ro perf:** (a) LCP: có, ảnh bìa đứng đầu; (b) JS lúc tải: vài dòng trong loader; (c) xê dịch: có, mở 3D, nút AR; (d) file mọi trang: không → perf-auditor P1, P2.

|Task (≤ 1 ngày)|Agent|Nhánh `feat/PRD-29-product-3d-…`|
|-|-|-|
|01-02 (gộp 05)|liquid, css|`t01-02-frame-style`|
|03-04|js|`t03-04-behavior`|
|03b xem nhanh|liquid, js, css|`t03b-quick-view`: video đã code, qua CR; còn ghép mô hình, sau 03-04|

06, 07: lượt rà bốn trang.

## 1. Kết quả Task.00 (XONG)
- **Hợp đồng A:** thẻ trong `<template>` không gây request. Chèn thẻ vào DOM là `load_feature` tự nạp trình xem: chỉ chèn ở bước 4.
- **Mở:** (1) `loadFeatures` `model-viewer`, version từ `data-shopify-feature` → (2) `model-viewer-ui` 1.0 (chỉ giao diện) → (3) `customElements.whenDefined` → (4) chèn thẻ → (5) `new Shopify.ModelViewerUI(el)`: bọc `div.shopify-model-viewer-ui` (đặt 100% x 100%), nút Zoom In, Zoom Out, Fullscreen 44x44. UI hỏng: vẫn mở, không nút zoom.
- Tải khi bấm: khoảng 277 KB nén + `.glb`.

|Hỏng|Dấu hiệu|Báo lỗi|Bấm lại|
|-|-|-|-|
|Script bị chặn|`onLoad(Error)` 4–5 ms|ngay|gỡ thẻ script hỏng khỏi `head`, gọi lại|
|Script treo|`onLoad` không gọi|hẹn 10 s|như trên|
|`vendors~mv.js` bị chặn|`onLoad(null)`, thẻ không định nghĩa, 1 `pageerror`|cùng hẹn 10 s (bọc cả bước 3)|lỗi lại, chấp nhận|
|`.glb` 404|sự kiện `error`|ngay|chèn thẻ mới (chưa thử)|
|`.glb` treo|không sự kiện|10 s không `progress`, có thì đặt lại|như trên|

## 2. Kế hoạch thiếu, sai
- D2: `shopify-xr` chỉ nạp sau `load`, khi `relList.supports('ar')` hoặc Android.
- D3: vuốt trên 3D là xoay, lưới điện thoại bị kẹt → nút "Close 3D view" 44 px, góc trên đầu dòng.
- D4: 3D mở thì chừa hàng đáy (Zoom, chấm, ảnh nhỏ, "1/N").
- D5: lọc màu không khớp mô hình nào thì giữ hết (hai nơi gọi).
- D6, D8 (trần 8 chỉ tính ảnh; `product-media-video`): đã code. D7: AR tách riêng.

## 3. Hợp đồng
```
product-model.sn-product-model[data-media-id][data-src][data-state=loading|open|error]
  {poster} button[data-model-open] button[data-model-close]
  p[data-model-error] template > model-viewer
product-model-ar[data-src][data-title]     (dưới khung)
  button[data-model-ar][hidden] script[type="application/json"]
```
- Tham số: `product-model` (`media`, `poster`, `name`), `product-model-ar` (`models`: MỌI mô hình của sản phẩm, không lọc màu; `title`). CSS ẩn, hiện nút đóng, câu lỗi theo `data-state`. Thẻ có `touch-action: 'pan-y'`; giữ ảnh bìa tới sự kiện `load` (ảnh chờ mặc định `_small`, mờ).
- AR: `onLoad` của `shopify-xr` chạy TRƯỚC `window.ShopifyXR`: đợi `shopify_xr_initialized` (`detail.shopifyXREnabled`) → `ShopifyXR.addModels(models)` → `launchXR({model3dId, title})`. Android chỉ xét UA. Slide đang xem theo `index`, `slides` của `carousel-slider`; lưới từ 48em: mô hình trong màn hình, rồi đầu tiên.

**Nạp module**
|Cách|Được|Mất|
|-|-|-|
|**Loader `import()` từ `data-src` (chọn)**|Chưa bấm: 0 request; chạy cả ở khung vẽ lại khi đổi màu|Lần bấm đầu chờ một file; nơi đặt mới tự nạp|
|Thẻ `<script src>` trong snippet|Tự đủ ở trang thường|Request lúc tải; xem nhanh, khung vẽ lại vẫn nạp riêng (script từ `DOMParser` không chạy)|

- `main-product-loader.js`: nghe `click` `[data-model-open]` ở `document`, KHÔNG dùng `listeners` (bị hủy khi `main-product.js` xong). Thành phần chưa có: đặt `loading`, `import()`; nó gắn vào thấy `loading` thì tự mở; hỏng: `error`, bấm lại được.
- `product-model-ar.js`: loader `import()` sau `load` khi có `[data-model-ar]`; file tự dò thiết bị (D2).
- `quick-view.js`: `import()` cả hai khi vẽ xong; bấm sớm cùng quy ước `data-state`.

## 4. Thao tác × tình huống
Lần 1 và 2 / đang tải / hỏng: mở 3D (bấm, Enter) B-N1 / B-N1 / B-N4 · đóng 3D B-N2 / nút ẩn / nút ẩn · đổi ảnh, màu, cỡ B-N2 / B-N2 / B-N4 · AR B-N3 / nút ẩn / B-N3 · đóng, mở xem nhanh C-N2 / C-N2 / C-N3.
JS tắt: nút ẩn bằng `@media (scripting: none)` (A-N1). Module chưa tới: giữ lần bấm (B-N1).

**Nơi đặt × va chạm:** slider (Zoom, chấm, ảnh nhỏ), lưới ("1/N"), `sticky-buy` (che AR): B-A2 · lưới (vuốt kẹt), phóng to, đổi màu vẽ lại: B-N2 · mô hình duy nhất (LCP, không carousel): B-N1, B-P1 · xem nhanh (X, Esc): C-A1 · editor: B-N4, E31.

## 5. File
- **01-02:** `snippets/product-model.liquid`, `snippets/product-model-ar.liquid`, `assets/model-3d.svg` (mới); `blocks/_product-media.liquid`, `snippets/carousel.liquid`, `locales/en.default.json`; kế hoạch, file này.
- **03-04:** `assets/product-model.js`, `assets/product-model-ar.js` (mới); `assets/main-product-loader.js`; hai snippet trên.
- **03b:** `snippets/product-media-video.liquid` (mới), `sections/quick-view.liquid`, `assets/quick-view.js`, `blocks/_product-media.liquid`.

**Trùng:** `en.default.json` (ghép khóa); F12 (`_product-media`) làm sau.
**Không sửa:** `carousel-slider.js`, `main-product.js`, `media-for-color`.
**Trần CSS ước tính (minified, chốt khi đo):** `product-model` 2,0 KB, AR 0,3, `carousel` +0,25, `quick-view` +0,2. JS chỉ ghi số.

## 6. LƯU Ý
1. Phím mũi tên nổi lên `carousel-slider`, đổi slide: `stopPropagation` ở `product-model`.
2. `track` đã `aria-live`: câu lỗi không thêm vùng live.
3. `el.tabIndex = 0; el.focus()`. Giữ `tabindex`: hai điểm dừng Tab; gỡ khi đang focus: Chromium mất focus về `body` → gỡ ở `focusout` (CHƯA thử: thử trước tiên).
4. Đổi màu thay cả khối ảnh, hoặc đã báo lỗi: callback muộn không làm gì.
5. Xem nhanh: id của `images` khác `media`: dùng `media`.
6. Ảnh bìa mô hình ở lưới: `contain`.
7. CSS nút của `ModelViewerUI` do theme viết: chỉ token, focus rõ, không CSS từ CDN. Nút zoom, toàn màn hình HIỆN cả trên điện thoại (WCAG 2.5.1).
8. File có `<script src>` viết tay hiện KHÔNG tải lên store được ("Invalid request"). `carousel.liquid` (dòng 150) có sẵn thẻ này: huy hiệu ảnh nhỏ phải CHỜ mới thử trên trang.

**Bài học:** L1 C1 C2 C5 C9 A1 A2 A4 A5 A7 H2 J1 J2 J3 K1 K2.

## 7. AC
**Fixture (gitignored):** `product.qa-3d.json`, `-dots` (tắt ảnh nhỏ), `-grid`; sản phẩm có trên store: `qa-3d` (ảnh, 3D "Water bottle", ảnh, YouTube, 3D không alt, video tải lên), `qa-3d-only`. Trang giả `tools/qa/product-model-static.cjs` (03-04 viết): HTML §3, `loadFeatures`, `<model-viewer>` giả.
**Ai:** CR code-reviewer, FN functional-qa, AA a11y-auditor, PA perf-auditor. Mặc định 375 và 1440, `settle()`. A, B, C = task 01-02, 03-04, 03b; ngoặc = AC block.

|ID|Đạt khi|Cách kiểm|Ai|
|-|-|-|-|
|A-N1 (N1, N4)|Tắt JS: ảnh bìa thấy, không nút 3D, AR nào hiện; có JS: mỗi slide mô hình 1 nút|`qa-3d`|FN|
|A-N5 (N5)|HTML `.product-media` (bỏ `?v=`) và số request như bản trước: `short-sequinned-strappy-dress`, `qa-video`, `qa-no-media`; slider, lưới; lại sau 03b|curl, log mạng|FN|
|A-A1 (A1)|Nút "View in 3D: {alt, trống thì tên sản phẩm}", 60–90 px; ảnh nhỏ "Go to slide 2 of 6, 3D model", huy hiệu ≥ 20 px, ≥ 3:1 trên ảnh trắng, đen; axe 0|3 fixture|AA|
|B-N1 (N1)|1 `model-viewer` thay ảnh bìa; bấm 3 lần khi tải vẫn 1; đóng, mở lại được; hai mô hình độc lập; cả `qa-3d-only`; bấm khi `product-model.js` chưa tới vẫn mở; kéo xoay, nút zoom chạy|Chromium, WebKit|FN|
|B-N2 (N1)|Sang ảnh khác: mô hình đóng, quay lại thấy ảnh bìa, bấm mở lại được. Đổi cỡ: còn mở; đổi màu, cả khi đang tải: ảnh bìa, 0 `pageerror`. Lưới 375: đóng xong vuốt được. Phóng to: chỉ ảnh, đếm đúng|3 fixture; màu: trang giả|FN|
|B-N3 (N3)|Máy tính: 0 request `shopify-xr`, nút ẩn; `shopify-xr` bị chặn: nút ẩn. Giả lập hỗ trợ: nút dưới khung ở mọi slide, `launchXR` nhận id đang xem, đứng ở ảnh thì mô hình đầu|UA Android, ghi tham số|FN|
|B-N4 (N4)|Năm ca §1: câu lỗi trong khung, còn ảnh bìa. "Ngay" ≤ 1 s sau dấu hiệu; hẹn giờ 10–11 s từ lúc bấm (script) hoặc từ `progress` cuối, chưa có thì từ lúc chèn (`.glb`); tải chậm còn `progress`: không báo. Bỏ chặn, bấm lại: mở được, riêng vendors báo lỗi lại. 0 `pageerror`, trừ 1 của Shopify ở ca vendors. UI bị chặn: vẫn mở. `product-model.js` bị chặn: câu lỗi. `section:unload/load` 3 lần: 1 bấm = 1 mô hình; asset khác tên miền chạy|`page.route`, `cross-origin-import.cjs`|FN|
|B-A1 (A1)|Mở xong focus trong mô hình; 4 mũi tên không đổi slide; Tab, Shift+Tab ra được; Tab từ ngoài vào: MỘT điểm dừng trong mô hình, không tính nút zoom, toàn màn hình, đóng; đóng: focus về nút mở; khách đã rời đi: không giật focus|Chromium, Firefox|AA|
|B-A2 (A1)|3D mở: nút trình xem, nút đóng, Zoom, chấm, ảnh nhỏ, "1/N" không giao nhau; nút AR không bị `sticky-buy` che khi focus (2.4.11); axe 0; 320 không cuộn ngang|`getBoundingClientRect`, 3 fixture|AA|
|B-P1 (P1)|Chưa bấm, 5 s sau `load`, UA máy tính: 0 request có URL chứa `model-viewer`, `.glb`, `shopify-xr`; không tính request khác. LCP `qa-3d-only` trung vị 5 lượt tăng ≤ 0,1 s so bản trước (UA Android của Lighthouse có `shopify-xr`: đúng D2)|log không `BLOCK`; `lighthouse-ab-local.cjs`|PA|
|B-P2 (P1)|CLS 0 khi mở, đóng, lỗi, nút AR hiện; ghi gzip JS|layout-shift gồm `hadRecentInput`, chặn font|PA|
|C-N1 (N2)|Đúng thứ tự media, ảnh biến thể đầu; > 8 ảnh: 8 ảnh và đủ video; "i of N" đúng; chỉ có ảnh: như trước|`collection.qa-quick-view`: `qa-video`, `qa-3d`|FN|
|C-N2 (N2)|Phát rồi đóng bằng X, Esc, nền: `video` dừng, 0 `iframe`; mở lại phát được, 5 vòng; đổi biến thể vẫn chạy|như trên|FN|
|C-N3 (N3, N4)|B-N1, N3, N4 trong hộp thoại|`qa-3d`|FN|
|C-A1 (A1)|Tab không vào YouTube khuất; tới X từ mọi slide; đóng: focus về link; axe 0; 320 không cuộn ngang|bàn phím|AA|
|R1, mỗi task|theme check 0 error, `validate_theme` sạch; `naming.cjs` FAIL=0; `stylesheet-comments` 0; 0 setting, 0 luật lặp `base.css`; §0.5 không P1; diff đúng §5|lệnh, đọc diff|CR|
|R2 (R1)|`product-media-zoom`, `-follow`, `prd19a-media` (grid, variant, zoom), `quick-view-color-media`: như trước khi sửa|script|FN|

**CHỜ NGƯỜI:** AR trên iPhone, Android; NVDA/VoiceOver; editor (E31).

## Lịch sử
- 2026-12-25: bản đầu, lead DUYỆT; huy hiệu "play" cho video: FIX riêng.
- 2026-12-25, 03b video xong ở thư mục nháp. Lead: giữ MỌI video, kể cả mang tên màu khác; đóng thì gỡ nguồn; `guardHiddenVideos` vào `carousel-slider.js` ở FIX-57; CSS +420 B. Còn: FN C-N1, C-N2, A-N5, R2; AA C-A1 (Tab dưới 48em, Firefox).
- 2026-12-25, sau Task.00 (lead duyệt): bỏ nhánh B, cột "Khi"; sửa B-N4, B-A1, B-P1; CSS 1,2 → 2,0 KB; nạp qua loader.
- 2026-12-25, sau T03-04 (lead): B-N2 đổi thành đóng mô hình khi sang ảnh khác (giải phóng bộ nhớ, trình xem khuất không nhận Tab; mất: góc xoay đang xem). Script treo và vẫn treo khi bấm lại: báo lỗi lại, chấp nhận. .glb hỏng: bấm lại dùng ?retry=n vì trình xem nhớ kết quả theo địa chỉ. Trần CSS product-model 3,7 KB min. Lưới từ 48em: mô hình không tự đóng khi cuộn.
