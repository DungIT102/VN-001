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

## 8. Task.03c: 3D trong xem nhanh (lead mở 2026-12-26 ~04:19)
Kế hoạch đã chốt có phần này (F10, Theme Store: rich media ở xem nhanh); phát hiện CHƯA VIẾT khi chuẩn bị đo C-N3. Viết ở nháp, nhánh riêng `feat/PRD-29-product-3d-t03c-quick-view` sau commit 01-04.
**File:** `sections/quick-view.liquid` (LB, rồi CSS nếu cần), `assets/quick-view.js` (JB). Không sửa `product-model.*`, `main-product-loader.js`, `carousel*`; cần thì DỪNG, hỏi lead.
**Hợp đồng:** slide mô hình in `render product-model` (như `_product-media.liquid:137-140`), slide có `data-media-type="model"`. JS: bấm `[data-model-open]` trong hộp thoại thì đặt `data-state="loading"`, `import(data-src)`; hỏng thì `error`, bấm lại thử URL mới; cùng quy ước `main-product-loader.js:64-80`. Trang có sẵn loader đó (trang sản phẩm) thì không nạp hai lần.
**Lead quyết:** không in nút AR ở xem nhanh (điện thoại không mở được xem nhanh); thứ tự mô hình như video: luôn hiện, không tính vào 8 ảnh.
|ID|Đạt khi|Ai|
|-|-|-|
|C3-N1|`qa-3d`: đúng thứ tự media, "i of N" gồm mô hình; `qa-3d-only` có khung 3D; sản phẩm chỉ có ảnh, video: HTML như trước|LB, FN|
|C3-N2|Bấm 1 hoặc 3 lần: một trình xem; kéo, phím xoay; đổi slide, đổi biến thể, X, Esc, bấm nền: mô hình đóng, mở lại được; 0 pageerror; bấm lần đầu khi module chưa tới vẫn mở|JB, FN|
|C3-N3|Module, trình xem hoặc .glb hỏng: câu lỗi trong khung, bấm lại thử lại; hộp thoại, form vẫn chạy|JB, FN|
|C3-P1|Mở xem nhanh, chưa bấm 3D: 0 request model-viewer, .glb, product-model.js; CLS 0 khi mở 3D|FN|
|C3-A1|Mở xong focus trong mô hình; mũi tên không đổi slide; Esc khi 3D mở: đóng 3D trước, lần nữa đóng hộp thoại (product-model.js hiện làm gì thì JB xác nhận); focus không rơi về body; axe 0; X tới được bằng Tab|AA|
|C3-R1|theme check, validate_theme sạch; naming FAIL=0; §0.5; 0 setting mới|CR|

## Lịch sử
- 2026-12-25: bản đầu, lead DUYỆT; huy hiệu "play" cho video: FIX riêng.
- 2026-12-25, 03b video xong ở thư mục nháp. Lead: giữ MỌI video, kể cả mang tên màu khác; đóng thì gỡ nguồn; `guardHiddenVideos` vào `carousel-slider.js` ở FIX-57; CSS +420 B. Còn: FN C-N1, C-N2, A-N5, R2; AA C-A1 (Tab dưới 48em, Firefox).
- 2026-12-25, sau Task.00 (lead duyệt): bỏ nhánh B, cột "Khi"; sửa B-N4, B-A1, B-P1; CSS 1,2 → 2,0 KB; nạp qua loader.
- 2026-12-25, sau T03-04 (lead): B-N2 đổi thành đóng mô hình khi sang ảnh khác (giải phóng bộ nhớ, trình xem khuất không nhận Tab; mất: góc xoay đang xem). Script treo và vẫn treo khi bấm lại: báo lỗi lại, chấp nhận. .glb hỏng: bấm lại dùng ?retry=n vì trình xem nhớ kết quả theo địa chỉ. Trần CSS product-model 3,7 KB min. Lưới từ 48em: mô hình không tự đóng khi cuộn.
- 2026-12-25, 03b video ĐẠT A-N5, C-N1, C-N2, C-A1 (commit f6f4797b); nợ ghi ở docs/progress.md. AR: cách biết máy hỗ trợ đổi sang phần tử dò + setupXRElements, thay detail.shopifyXREnabled; dữ liệu mô hình ở data-models.
- 2026-12-25 tối, CR product-model.js bản mới (còn ở ../VN-003-product): 0 P0/P1, 2 P2 lead CHẤP NHẬN (khe phím mũi tên giữa focus và open, xét lại nếu trang thật hay rơi vào dự phòng 1 s; timer dự phòng không hủy, vô hại). Diff gồm bốn phần, commit phải nêu đủ: ảnh chờ và focus, FIX-61 (finishSlideChange), phím Lên/Xuống ở nút, điều kiện trả focus ở watchSlide. Chép sang thư mục chính sau khi css-builder gallery trả storefront. Phải thử trang thật: product-model-ready.cjs (ghi có dùng dự phòng không), WebKit đổi slide lúc tải, Escape và đổi màu giữa load và open, keys, stops; xác nhận model-viewer giả có phát poster-dismissed.
- 2026-12-25 19:0x, chạy lại product-model-ready-static.cjs ở thư mục chính lúc ba agent khác cũng mở trình duyệt: các ca key và leave in ra trong phần đuôi log đều PASS, nhưng trình duyệt SẬP (Page crashed) ở cuối ca leave, nên noposter, away CHƯA KIỂM, cả Chromium lẫn WebKit. Nguyên nhân CHƯA RÕ (nghi thiếu bộ nhớ, chưa chứng minh; js-builder chạy trước đó thì không sập). 21:40: chạy lại một mình từng ca; sập lại thì điều tra như lỗi thật.
- 2026-12-25 21:55, bản mới ở thư mục chính, trang tĩnh: key, leave, noposter, away và J3 moved đều 0 FAIL (key chỉ chạy lượt 19h; leave, noposter, away chạy lại riêng ở Chromium, WebKit; trình duyệt không sập nữa, nguyên nhân lần sập chưa rõ). Trang thật Chromium 1440, product-model-ready 3 lượt: ở các mẫu đọc được, ảnh chờ đã bỏ, focus nằm trong mô hình, phím mũi tên xoay được; CHƯA xét có rơi vào dự phòng 1 s không. product-model.cjs trên trang thật (Chromium, Firefox 1440; Chromium 375) ĐANG CHẠY lúc hết hạn mức, lead CHƯA ĐỌC kết quả: phiên sau chạy lại, thêm WebKit qua proxy 9242. Sau đó A-A1, B-N1 đến B-N4, B-A1, B-A2, B-P1, B-P2, C-N3, R2 rồi mới commit.

- 2026-12-26 02:56, bản product-model.js 25-12 22:50: code-reviewer 0 P0/P1, 1 P2 (dòng 69-76: load đã tới mà progress không đạt 1 thì kẹt ở loading; lead DUYỆT thêm dự phòng từ load với LOAD_TIMEOUT, js-builder sửa sau khi lượt đo đang chạy xong, rồi chạy lại open và fail). theme check 0 lỗi, validate_theme VALID, naming FAIL=0. Trang thật Chromium 1440: open 5 vòng, keys, slide, second ALL PASS, lỗi mở lần 3 hết.

- **2026-12-26 03:55, B-N2 vuốt ở điện thoại: ĐẠT, KHÔNG phải lỗi theme.** Trang trống không có code theme: Chromium chạy ngầm kiểu cũ kẹt cú vuốt 8/8 (247/0/375), kiểu mới (channel chromium) 0/8. Trang thật /products/qa-3d 375 kiểu mới: dot, rmdot, after, plain đều 0/5 mô hình bị đóng (trước đó tới 5/5). Không sửa carousel-slider.js. preview.cjs nay tự dùng kiểu mới khi có hasTouch. CÒN: chép bản dự phòng P2 của product-model.js từ nháp, đo lại; A-A1, B-A1, B-A2, B-P1, B-P2, A-N1, A-N5, C-N3, R2; điện thoại thật CHƯA KIỂM.
- 2026-12-26 04:05, bản có dự phòng P2 đã ở thư mục chính, trang thật: Chromium 375 open, swipe, zoom, resize; 1440 open, keys, fail, slide; Firefox 375 open, slide: ALL PASS. WebKit 375 open, slide: chỉ trượt 0 pageerror do /api/event/collect qua proxy; swipe WebKit không giả lập được (CHƯA KIỂM, cần iPhone).
- 2026-12-26 04:20, a11y-auditor, trang thật, Chromium 375/1440 (320, AR 768/1024): A-A1, B-A1, B-A2, A-N1 ĐẠT ở phần theme, 0 P0/P1. Ba vi phạm axe (aria-allowed-attr, aria-prohibited-attr, region) nằm TRONG iframe YouTube ở lưới 1440, theme không sửa được: CHỜ NGƯỜI DÙNG xác nhận không tính iframe bên thứ ba. P2 để nguyên: Shift+Tab ngay sau khi mở dừng thêm một lần ở thẻ model-viewer. CHỜ NGƯỜI: NVDA/VoiceOver, AR máy thật, editor, phụ đề video.
- 2026-12-26 ~04:22, Task.03c: liquid-builder XONG ở nháp (quick-view.liquid; slide mô hình có data-media-id vì product-model.js watchSlide cần), validate_theme VALID, theme check 0 error; naming FAIL=19 là tên cũ có sẵn. Lead quyết: xem nhanh hiện MỌI mô hình, không lọc theo màu như trang sản phẩm (P2, ghi nợ: khác nhau khi mỗi màu có mô hình riêng). Đang: css-builder (contain, tránh nút X), js-builder.
- 2026-12-26 04:25, trang thật: Firefox 1440 keys, stops ALL PASS (B-A1 đủ Chromium, Firefox). R2 ĐẠT: product-media-zoom, -follow 16 vòng 0 lỗi, prd19a grid, mobile, variant, zoom, resize FAIL=0, quick-view-color-media PASS. Còn của 01-04: B-P1, B-P2, A-N5 (cần bản trước ở 9250).
- 2026-12-26 ~04:26, Task.03c CSS XONG ở nháp (css-builder): ảnh bìa contain, hàng nút trình xem né nút X khi một cột; sửa 2 lỗi có sẵn (container không tên bị product-model chặn nên đặt tên quick-view; RTL nút X inset vật lý). Trang tĩnh Chromium 24/24 ca không giao nhau, CSS 2.814 lên 3.064 B. Phải xem trên trang thật: cuộn một cột thì hàng nút trôi dưới X. Theme thử 193039761704 KHÔNG CÒN trên store: đo trước/sau bằng cách đổi qua lại file trên theme dev (scratchpad lh-swap.cjs).
- 2026-12-26 ~04:28, B-P2 ĐẠT: CLS 0 (gồm hadRecentInput, chặn font) khi mở, đóng, .glb hỏng ở qa-3d, qa-3d-only 375/1440 và lưới 1440. Gzip: product-model.js 1.940 B, product-model-ar.js 931 B, main-product-loader.js 749 B.
- 2026-12-26 04:30, A-N5 ĐẠT: HTML .product-media giống từng ký tự trước/sau ở short-sequinned-strappy-dress, qa-video, qa-no-media × qa-main-product, qa-media-grid; 0 file theme tải thêm (chênh số request là file tên băm của Shopify, số lượng đổi theo lượt); 0 request 3D. Còn của 01-04: B-P1 (Lighthouse qa-3d-only, chờ máy rảnh).
- 2026-12-26 ~04:40, Task.03c JS XONG ở nháp (quick-view.js +144 B gzip; script tools/qa/quick-view-3d-static.cjs ở nháp): C3-N2, N3, A (Esc, ba trình duyệt), P1 ĐẠT trên trang tĩnh. LỖ HỔNG THẬT (lead đọc code, xác nhận): bấm 3D rồi đổi slide khi product-model.js CHƯA tới thì mô hình mở trong slide khuất, focus có thể vào chỗ khuất; watchSlide chỉ đóng slide đã từng thấy. Có ở cả trang sản phẩm. Lead quyết: SỬA trong product-model.js trước khi commit 01-04; giao sau khi Lighthouse xong. Lead chấp nhận loadModel lặp khoảng 10 dòng với main-product-loader (tách module thì thêm request).
- 2026-12-26, code-reviewer Task.03c: 0 P0/P1, 2 P2; validate_theme 2/2. P2-1 SẼ SỬA: stopMedia gỡ cả ảnh bìa khi hộp thoại còn mờ dần, dùng model.replaceWith(ảnh). P2-2 đo trên trang thật trước: chữ 200 %, RTL, trạng thái lỗi, nút X có thể đè nút mở lại hoặc câu lỗi. Khi sửa product-model.js tính ca bấm HAI mô hình lúc module đang tải: mô hình khuất không được giành focus. C2: impact-map cần product-model.liquid, product-model.js, quick-view.liquid (container quick-view).
- 2026-12-26 04:45, B-P1 ĐẠT: Lighthouse /products/qa-3d-only, đổi qua lại bản cũ, mới, 6 lượt mỗi vế, theme dev + proxy, BLOCK=theme. Trung vị điện thoại Perf 95/95, LCP 2592/2567 ms, CLS 0/0; máy tính 98/98, LCP 843/826 ms. Một lượt mới lẻ LCP 3305. Chưa bấm thì 0 request 3D (ca open). A11y 97 cả hai vế: target-size ở chữ mẫu của người dùng trong _product-accordion, mở FIX-65. LCP điện thoại > 2,5 s ở cả hai vế, khoảng 1,2 s là TTFB theme dev.
- 2026-12-26 07:12, ca thử tĩnh cho lỗi đổi slide sớm ĐÃ VIẾT, CHƯA CHẠY (chờ Lighthouse của PRD-26): product-model-static.cjs (thư mục chính) phần late, mid, enter, two, single, shared; quick-view-3d-static.cjs (nháp) phần cover, paths. Chạy với THEME="C:/Users/Le Dung/Desktop/VN-003-product/", lần lượt: (1) bản đúng, mong 0 FAIL: P chromium late,mid | enter,two,single,shared; Q chromium paths,cover. (2) bản hỏng, mong thoát 1: MUTANT=seenonly late,two; closealways enter; flip late,enter; noguard single; steal shared; Q keep cover; Q nocover cover. (3) hồi quy: P early,slide,grid,recolor | swap,close; Q idle,early,esc,fail. (4) firefox, webkit: P late,enter,two; Q paths,cover. Lead quyết: E1 "focus không nằm trong mô hình" nghĩa là không nằm trong trình xem 3D; focus còn ở nút mở khách vừa bấm là chấp nhận.
- 2026-12-26 07:45, js-builder chạy ca thử tĩnh trên bản nháp: E1-E6 0 FAIL Chromium, Firefox, WebKit; 7 bản hỏng đều FAIL đúng ca (trước bản sửa Safari). Lộ LỖI THẬT chỉ Safari, có sẵn từ code cũ (1/3 lượt): mô hình mở xong lúc slide còn đang trượt vào thì cuộn dừng giữa chừng và mô hình tự đóng; ĐÃ SỬA ở nháp, product-model.js finishSlideChange (go(index, instant) khi carousel có hơn 1 slide). code-reviewer rà nhỏ: 0 P0/P1. Hai P2 lead NHẬN NỢ: (a) đang vuốt RỜI slide đúng lúc mô hình mở xong thì bị kéo về một lần, thử trên iPhone; (b) getter carouselElsewhere có thể đổi thành boolean.
- 2026-12-26 07:50, lead chốt J9: dời khung ảnh lúc đang tải đưa track về slide đầu; mô hình đã khuất thì ĐÓNG (khớp B-N2), còn hiện (lưới) thì tải lại và mở. Ca swap đã sửa: phase moved, movedgrid; CHƯA CHẠY LẠI. Còn trước khi commit 01-04: P swap trên nháp; chép product-model.js sang thư mục chính; trang thật product-model.cjs open,slide,keys (Chromium 1440, 375); theme check, validate_theme.
- 2026-12-26 08:24, CỔNG 01-04 QUA. Trang tĩnh (nháp): swap 0 FAIL gồm J9 mới (moved: đóng, bấm lại mở; movedgrid: tải lại); late,mid,enter,two,single,shared 0 FAIL Chromium; late,enter,two 0 FAIL WebKit, Firefox; 7 bản hỏng đều FAIL sau khi trỏ noguard vào finishSlideChange (chỗ cũ không còn chạy tới); Q idle,early,cover,fail 0 FAIL. product-model.js đã chép sang thư mục chính, giống nháp từng byte. Trang thật /products/qa-3d: open,slide,keys Chromium 1440, open,slide Chromium 375 đều PASS; WebKit 375 qua proxy: mọi ca hành vi PASS, riêng "0 pageerror" FAIL vì hai thông báo access control của web-pixels và monorail-edge (Shopify, đi qua proxy), không trỏ file theme. theme check 272 file 0 lỗi; validate_theme 9/9. Lead tự chạy lượt này. CHƯA thử: trên trang thật, đổi slide trước khi product-model.js tới, và slide đang trượt vào ở WebKit (mới có ở trang tĩnh). CHỜ NGƯỜI: AR iPhone/Android, vuốt trên iPhone, NVDA/VO, editor; xác nhận không tính vi phạm axe trong iframe YouTube.
- 2026-12-26 08:35, ĐÃ COMMIT 01-04: 57ea2c95, nhánh feat/PRD-29-product-3d-t01-04 (dòng này ghi sau commit). git-branch-manager để trống B-N1, N2, N3, N4, R1 vì sổ thiếu bằng chứng; lead chạy bù trên đúng code đã commit, trang tĩnh Chromium: recolor, grid, early, slide, ar, xr, fail đều 0 FAIL (B-N3: máy tính 0 request shopify-xr, launchXR đúng id; B-N4: năm ca hỏng và bấm lại); stylesheet-comments loi=0; naming 4 file product-model* FAIL=0, còn carousel.liquid và _product-media.liquid ra FAIL gồm tên cũ sẵn có, CHƯA tách phần mới. B-N1 kéo chuột: có trong ca open trang thật, PASS Chromium 1440, 375, WebKit 375. NỢ, CHƯA KIỂM: section:unload/load 3 lần; asset khác tên miền; đổi màu trên trang thật; a11y, R2, B-P2 đo trước lần sửa cuối của product-model.js. CHỜ NGƯỜI: axe trong iframe YouTube.
- 2026-12-26, người dùng ĐỒNG Ý: không tính ba lỗi axe bên trong iframe YouTube (aria-allowed-attr, aria-prohibited-attr, region) khi nghiệm thu PRD-29. A-A1, B-A2: phần chờ này đã xong, ĐẠT theo lượt đo 04:20 (trước lần sửa cuối của product-model.js). Phạm vi: chỉ phần bên trong iframe; tên iframe, thứ tự Tab, focus quanh video vẫn phải đạt.
- 2026-12-26 09:02, functional-qa, trang thật Chromium 1440, 03c (script mới tools/qa/quick-view-3d.cjs, 12 cặp bản hỏng đều FAIL đúng ca): C3-N1 ĐẠT (sản phẩm có video tải lên mà không có 3D: CHƯA KIỂM phần "HTML như trước"), C3-N2 ĐẠT (đổi biến thể bằng khối ảnh giả vì qa-3d không có biến thể), C3-P1 phần mạng ĐẠT (0 request trong 5 s). 0 lỗi theme. Phát hiện: product-model.cjs dùng ngưỡng xoay 0,02 rad trong khi trình xem tự lắc khoảng 0,2 rad, nên kết luận "kéo, phím xoay được" ở trang sản phẩm có thể là PASS giả: phải nâng ngưỡng và đo lại. Còn: C3-N3, CLS, WebKit, Firefox, 768, C3-A1, nợ 3D của 01-04.
- 2026-12-26 09:07, code-reviewer 03c + PRD-26 Medium: 0 P0/P1; theme check 272 file 0 lỗi, validate_theme 3/3, C3-R1 ĐẠT. Một P2, lead nâng thành PHẢI SỬA trước commit (nguy cơ trượt 2.4.11): câu báo của xem nhanh (`quick-view.liquid`, `[data-quick-view-status]`) nằm đè hàng nút zoom, toàn màn hình khi 3D mở. **Lead chốt cách sửa:** khi có `product-model[data-state='open']` trong hộp, câu báo nằm DƯỚI hàng nút, mọi bố cục (một cột, hai cột); nút không dịch chỗ, không đổi HTML, JS. Bỏ cách A (nút dịch chỗ, câu nhiều dòng vẫn che), cách B (đổi chỗ câu báo ở mọi sản phẩm). AC: **C3-A2** 3D mở, câu báo 1, 2 và 4 dòng, 1440 và 768, chữ 100 % và 200 %, LTR và RTL: câu báo không giao với nút zoom, toàn màn hình, đóng 3D, nút X; 3D đóng thì vị trí câu báo như trước; CLS 0; ghi chú CSS "No control there" sửa cho đúng; css-builder thử trang tĩnh, a11y-auditor đo trang thật cùng C3-A1.
- 2026-12-26 09:17, functional-qa lượt 2, trang thật Chromium: C3-N3 ĐẠT (module, trình xem, .glb 404, .glb treo, vendors; thêm giỏ khi đang lỗi vẫn 200; script trình xem TREO: lần bấm lại vẫn báo lỗi sau 10 s vì trình duyệt ghép vào request cũ, lead giữ quyết định 12-25: chấp nhận, tải lại trang là hết). C3-P1 ĐẠT (CLS 0 ở 6 mốc, bản hỏng ra 0,007–0,014). B-P2 ca nút AR hiện: CLS 0, ĐẠT. Ngưỡng xoay của product-model.cjs nâng lên 0,6 rad ngang, 0,3 dọc (tự lắc đo được 0,373); open 1440, swipe 375 chạy lại PASS, vậy kết luận "xoay được" ở trang sản phẩm đúng thật; bản hỏng noturn FAIL. Chưa: WebKit, Firefox, 768.
- 2026-12-26, css-builder C3-A2 ở nháp: câu báo dời xuống bằng `translate` (CLS 0; `inset` thì 0,0058), trang tĩnh 96/96 ca không giao nút trình xem, 64 ca khác lệch 0 px, +139 B. HỎI LEAD (lead giao thiếu: không nhắc hàng nút carousel): sản phẩm có cả video và 3D, 768, chữ 200 %, câu từ 70 ký tự thì che hết nút carousel. Lead chốt: khi focus bàn phím ở nút carousel (`.carousel__controls :focus-visible`) thì câu báo về chỗ cũ; mất: câu báo đổi chỗ khi Tab qua lại, chấp nhận vì chỉ xảy ra khi 3D mở và đang có câu báo. Thêm vào C3-A2: nút carousel đang focus không bị câu báo che, kể cả câu 100 ký tự, chữ 200 %.
- 2026-12-26, css-builder lượt 2 XONG ở nháp (+185 B so bản trước, CLS 0): trang tĩnh Chromium, cửa sổ cao 900: 24/24 ĐẠT; cao 600: 18/24, sáu ca TRƯỢT đều ở chữ 200 %, câu từ 70 ký tự (1440/100 ký tự: nút carousel đang focus còn thấy 0 %). Lỗi CÓ SẴN trước 03c (bản cũ ra đúng các số này, 3D không mở cũng vậy); câu tiếng Anh thật 40 ký tự ĐẠT mọi cỡ. Lead: NỢ P2, báo người dùng, KHÔNG tính ĐẠT cho cao 600; sửa ở FIX riêng cho câu báo xem nhanh. Lệnh: scratchpad/status/focus.cjs. Còn: chép sang thư mục chính, trang thật C3-A1, A2.
- 2026-12-26, functional-qa, NỢ CỦA 01-04 ĐÃ TRẢ trên trang thật 1440, mỗi ca có bản hỏng ra FAIL: section:unload/load 3 lần (1 bấm = 1 trình xem, 1 launchXR), asset khác tên miền (mô phỏng), đổi slide khi module trễ 2 s, đổi màu lúc chưa tải, đang tải, đang mở (gallery giả), WebKit bấm lúc slide đang trượt vào (25/25 vòng): ĐẠT, 0 lỗi theme. Ca mới: product-model.cjs editor, late, recolor, arriving, still; cross-origin-import.cjs cross e-product-3d. CHƯA KIỂM: các ca này ở WebKit, Firefox (trừ arriving), 375, lưới; lọc mô hình theo màu bằng dữ liệu thật; một dòng console 404 không rõ URL ở ca editor. CHỜ NGƯỜI: editor thật, AR, iPhone.
- 2026-12-26 09:41, code-reviewer rà nhỏ luật câu báo (C3-A2): 0 P0/P1; theme check 272 file 0 lỗi, validate_theme sạch. PHẢI ĐO trước commit, **C3-A2d**: 768, chữ 200 %, mở 3D, cuộn tới phần mua, thêm giỏ bị từ chối, Tab và Shift+Tab qua cột thông tin: không control nào đang focus bị câu báo che hết (so với bản trước, câu báo ở 32 px thay vì 216 px).
- 2026-12-26 10:03, a11y-auditor, trang thật Chromium 1440, 768: C3-A2, P2-2, tương phản, axe 0 (4 trạng thái) ĐẠT; đối chứng bản cũ FAIL đúng. **C3-A1 KHÔNG ĐẠT, vòng 1:** sản phẩm có hai mô hình, hoặc mô hình cùng video: Tab vào nút "View in 3D" của slide KHUẤT, carousel nhảy theo, mô hình đang mở tự đóng, Tab tới không vào được YouTube (0/6). Có cả ở trang sản phẩm (57ea2c95). Nguyên nhân: `carousel-slider.js:161-169` `setPlayersInert` chỉ đặt `inert` cho slide có `iframe, video[controls]`. **FIX-66, lead chốt** (đổi dòng "Không sửa: carousel-slider.js" ở mục 5; lý do: a11y đứng trước): slide khuất có `product-model` cũng `inert`, dùng lại đúng cơ chế đó, lưới thì không. Nhánh `fix/` riêng, xếp trước 03c. NỢ P2 (768, chữ 200 %): hàng chấm đè 3/9 điểm nút mở 3D ở sản phẩm có video và 3D; đệm trong suốt của header hộp che phần trên nút toàn màn hình (còn bấm được 76×52 px): gom vào FIX câu báo xem nhanh.
- 2026-12-26 10:30, FIX-66 js-builder (opus) XONG ở nháp, đã chép `carousel-slider.js` sang thư mục chính (+19/-12, gzip 3306 → 3344 B; `setPlayersInert` → `setMediaInert`, `leavePlayer` → `leaveMedia` + `pausePlayer`). Trang tĩnh: ca mới `tab` bản cũ FAIL 6/6, bản mới PASS 6/6 ở 3 trình duyệt; `inert`, `leave` 0 FAIL; hồi quy 13 ca Chromium 0 FAIL. Một lần "Page crashed" khi gộp ca, chưa rõ nguyên nhân (chạy riêng 3 lần đạt). Đổi từ lưới sang carousel khi mô hình đang mở: mô hình đóng như bản cũ, lead giữ nguyên. Đang đo trang thật (a11y-auditor).
- 2026-12-26 10:33, code-reviewer FIX-66: 0 P0/P1; theme check 272 file 0 lỗi, validate_theme VALID. `naming.cjs`: FAIL=3 (lead chạy lại, đúng; builder báo 0 là SAI), cả ba biến `--stf-carousel-*` có sẵn ở HEAD, đổi phải làm trọn cụm khi refactor → lead sửa AC F5 thành "không thêm FAIL so với HEAD": ĐẠT. NỢ P2: `product-model.js:222-227`, mô hình tải xong lúc slide đang trượt ra rồi khách quay lại ngay: có thể còn `tabindex` thừa (hai điểm dừng Tab), suy từ code, chưa tái hiện; cách sửa: focus không vào được thì gỡ `tabindex`. `lessons-check.cjs scan`: 8 phát hiện mới đều ở JS giỏ hàng (`cart-page`, `cart-line-edit`, `cart-drawer-update`), ngoài phần này; lead đọc từng dòng: `url` đã qua `new URL`, mọi `null` đều có nhánh báo lỗi → không phải lỗi, đã cập nhật mốc.
- 2026-12-26 10:55, a11y-auditor, trang thật Chromium: **FIX-66 ĐẠT**: C3-A1 (5 vòng mỗi chiều, 23 điểm dừng, 1440 và 768; vào YouTube và video 5/5; axe 0), trang sản phẩm 1440 và 375 như vậy, phóng to giống HEAD, mũi tên thì focus về track 16/16, video `tab,next,swipe,grid,others` 0 FAIL, chạm lần đầu 24/24. Bản HEAD trượt 4/4 (đối chứng). **C3-A2 KHÔNG ĐẠT, vòng 2:** câu báo dời xuống che hết ô số lượng, nút tăng, "Buy it now" đang focus ở 768, chữ 200 %, cao ≤ 680 (câu dài: ≤ 768). Lỗi MỚI do luật sáng nay. Lead chốt: chỉ dời khi focus ở TRONG khung 3D (`:focus-within`), css-builder đang sửa. **C3-A2 bổ sung: đo ở cao 600 VÀ 900, mọi control của hộp, không chỉ nhóm nút 3D** (lead thiếu chiều cao cửa sổ lần 2).
- 2026-12-26 11:07, css-builder, C3-A2 vòng 2, trang thật Chromium: `HEIGHT=600 … 768 info200` trước FAIL 5/6, sau PASS 6/6; ma trận 15 lượt (768, 1440 × cao 600–900, RTL): 14 lượt 0 nút bị che hết; CLS 0; mỗi câu ghi một lần; theme check 0; CSS 4246 → 4213 B. **C3-A2 ĐẠT cho phần của PRD-29.** Lượt trượt, CÓ SẴN trước PRD-29 (tắt luật vẫn y hệt): 1440×600, chữ 200 %, câu 101 ký tự che hết 6 chấm và nút next → NỢ, thuộc FIX câu báo xem nhanh ở Hàng đợi. Nghi vấn đang kiểm (E6): 768×600, chữ 200 %, nút toàn màn hình đang focus nằm dưới header hộp. Code-reviewer luật mới: 0 P0/P1; NỢ P2: hai cột, thêm giỏ lỗi khi 3D mở thì câu báo đè hàng nút 3D với người dùng chuột (bấm vẫn xuyên qua), gom vào FIX câu báo.
- 2026-12-26 12:08, WebKit (9242) và Firefox (9239), trang thật; functional-qa chạy một phần thì hết hạn mức, lead chạy nốt bằng script của agent (log ở scratchpad `engines/`): **03c ĐẠT** `idle, early, rotate, slide, x, esc, pending, fail` ở 1440, `early, x` ở 768, 0 lỗi JS của theme. **FIX-66 ĐẠT** `leave`, YouTube và video vào được 5/5 mỗi chiều; trang sản phẩm 375: mở, Next thì đóng, quay lại mở được, Tab đúng ở 6 slide; slideshow và thanh thông báo: 0 inert. **C3-A2 ĐẠT** 768×600, chữ 200 %: che nhiều nhất 0,65. Hai dòng script báo FAIL, đã đối chứng, KHÔNG phải lỗi theme: (1) Firefox, Tab tới không vòng về nút X: một `<dialog>` trơn cũng vậy, Shift+Tab tới được; (2) WebKit trên Windows bỏ qua mọi link khi Tab, kể cả link trơn. Safari máy thật: CHỜ NGƯỜI. E6: nút toàn màn hình ở 768×600 chữ 200 % nhìn thấy rõ cả vòng focus (ảnh); header trong suốt, nút X chồng ngang tối đa 56/76 px nên không che hết. **Task.03c và FIX-66 qua GT.** Đã commit: FIX-66 df2f18ae, 03c eeacca59, PRD-26 Medium bb10ed05. Mã F66: A1 trang sản phẩm 1440, 375 Tab trọn vòng; A2 mũi tên ở nút 3D thì focus về track; A3 hồi quy `fix38-video-focus.cjs`; A4 chạm lần đầu ở 375. `Unverified`: sản phẩm có video tải lên mà không có 3D "HTML như trước". Còn lại: Tài liệu cần sửa tên hàm: `carousel-slider-js.md:87,256-274,297,304`, `impact-map.md:487,709`, `quick-view-js.md:85`.
- 2026-12-26 22:24: trần CSS product-model.liquid nâng 3.700 lên 4.200 B (đo 4.147), lead lấy theo đề xuất của mình, người dùng cho phép tới 07:00 27-12. Lý do: phần tăng là luật tránh nút, chữ đè nhau khi khung hẹp và chữ 200 % (a11y).
