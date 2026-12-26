# product-model-ar.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-model-ar.js`
Liên quan: [product-model-ar-liquid.md](product-model-ar-liquid.md) · [product-model-js.md](product-model-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [impact-map.md](impact-map.md) · task `docs/tasks/product-3d-media.md`

Custom element `<product-model-ar>`: hỏi thư viện AR của Shopify xem máy có mở được AR không, có thì hiện nút "View in your space", bấm thì mở mô hình khách đang xem. Viết tay, không build. `main-product-loader.js` nạp file này sau khi trang tải xong. Trách nhiệm duy nhất: hiện nút và mở AR; xem 3D trong trang là việc của [product-model.js](product-model-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: code. Mục 3 của file task mô tả cách cũ (đọc `detail.shopifyXREnabled`, dữ liệu trong `<script type="application/json">`); cả hai đã đổi (Lịch sử task, 2026-12-25).
- **Mọi lỗi đều im lặng:** hỏng ở bất cứ bước nào thì nút vẫn ẩn. Không thấy nút chưa chắc là máy không hỗ trợ; có thể là code gãy.

## 1. Giao diện công khai
| Loại | Tên | Ý nghĩa |
|---|---|---|
| Thẻ | `product-model-ar` | Chỉ đăng ký một lần |
| Đọc | `data-models` | JSON của mọi mô hình |
| Đọc | `data-title` | Tên hiện trong trình AR |
| Đọc | `[data-model-ar]` | Nút; script chỉ đổi thuộc tính `hidden` của nó |
| Đọc | `data-media-id` của `<product-model>` | Tìm mô hình đang xem |
| Dùng của `<carousel-slider>` | `isStatic`, `slides`, `index` | Đổi tên thì chọn sai mô hình, không báo lỗi |
| Sự kiện nghe | `shopify_xr_initialized` ở `document` | Do thư viện Shopify phát |
| Sự kiện phát ra | không có | |

Ai nạp file: chỉ `assets/main-product-loader.js`, hàm `loadModelAr`, sau `load` của trang và mỗi lần có `shopify:section:load`. `data-src` cũng do loader đọc, file này không đọc.

## 2. Luồng chạy
```
load của trang → loader import() file
  canTryAr()?  iOS: relList.supports('ar'); Android: xét user agent ── không ──> dừng, 0 request
  loadXr()     Shopify.loadFeatures('shopify-xr', '1.0') → đợi shopify_xr_initialized
  enable()     ShopifyXR.addModels(data-models)
  canLaunch()  phần tử dò → có AR thì gỡ hidden khỏi nút
bấm nút → launch() → ShopifyXR.launchXR({ model3dId, title })
```

## 3. Quyết định
Mục nào không có dòng "Cách khác" nghĩa là kế hoạch và Lịch sử task không ghi phương án thay thế.

### 3.1 Chỉ tải thư viện ở máy có khả năng
- **Vấn đề.** Tải `shopify-xr` trên máy tính là phí, vì nút không bao giờ hiện ở đó.
- **Giải pháp.** `canTryAr()` lọc trước: iOS qua `rel="ar"`, còn lại chỉ nhận user agent Android.
- **Ưu.** Máy tính: 0 request `shopify-xr` (B-N3, trang tĩnh, Lịch sử task 08:35).
- **Nhược.** Máy Android nào cũng tải thư viện, kể cả máy không có AR. Lighthouse điện thoại dùng user agent Android nên có request này; task ghi là đúng dự kiến (B-P1).

### 3.2 Đợi sự kiện, không đợi `onLoad`
- **Vấn đề.** `onLoad` của `shopify-xr` chạy TRƯỚC khi `window.ShopifyXR` tồn tại (task mục 3).
- **Giải pháp.** Đợi `shopify_xr_initialized`. `onLoad` chỉ dùng để biết là hỏng.
- **Ca app đã nạp sẵn thư viện.** Sự kiện đã qua, nên `hasXr()` kiểm `addModels` có phải hàm không. Một hàm xếp hàng đặt tạm ở `window.ShopifyXR` không được tính.
- **Nhược.** Thư viện treo thì lời hứa không bao giờ xong. Không có hẹn giờ; hậu quả chỉ là nút vẫn ẩn.

### 3.3 Hỏi khả năng AR bằng phần tử dò
- **Vấn đề.** Thư viện chỉ cho biết máy có AR ở hai chỗ: trong sự kiện của nó, hoặc khi gỡ `data-shopify-xr-hidden` khỏi phần tử nó phục vụ được. Sự kiện có thể đã qua.
- **Giải pháp.** `canLaunch()` thêm một `<span hidden>` có `data-shopify-xr`, `data-shopify-xr-hidden`, `data-shopify-model3d-id`, gọi `setupXRElements()`, gỡ nó ra rồi xem `data-shopify-xr-hidden` còn không.
- **Cách khác.** Đọc `detail.shopifyXREnabled` của sự kiện: cách trong hợp đồng đầu, đã thay (Lịch sử task, 2026-12-25).
- **Nhược** (P2, `docs/refactor-backlog.md`): chỉ dò bằng mô hình ĐẦU TIÊN; mỗi lần phần tử nối lại vào trang, thư viện giữ thêm một phần tử dò.

### 3.4 Mở mô hình nào
| Tình huống | Mô hình được mở |
|---|---|
| Kiểu Trượt, slide đang xem là mô hình | mô hình đó |
| Kiểu Trượt, đang xem ảnh hoặc video | mô hình đầu tiên trong gallery |
| Kiểu Lưới từ 48em (`isStatic`) | mô hình đầu tiên đang thấy trên màn hình, không có thì mô hình đầu tiên |
| Không tìm thấy trong `data-models` | phần tử đầu của `data-models` |

- Nguồn: kế hoạch N3 (mở mô hình đang xem hoặc mô hình đầu tiên) và task mục 3.
- **Bẫy:** `currentMediaId()` lấy `<carousel-slider>` đầu tiên trong phần tử cha. Hộp phóng to là carousel thứ hai, nên phải đứng SAU khung ảnh trong HTML.

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: gắn `click` cho nút; `canTryAr()` đúng thì `enable()`.
- `disconnectedCallback`: hủy listener. `enable()` đang đợi thì thấy `signal.aborted` và thôi.
- `xrReady` dùng chung cho cả trang: thư viện chỉ nạp một lần. Nạp hỏng thì không thử lại tới khi tải lại trang.
- Đổi màu làm `main-product.js` thay cả `.product-media`: phần tử mới tự chạy lại từ đầu, `xrReady` đã có sẵn.

## 5. Dung lượng và kết quả kiểm
| Đo | Giá trị |
|---|---|
| Nguồn có chú thích | 3.825 B |
| Minified | 1.833 B |
| Minified và gzip | 931 B |

Đo bằng `node tools/qa/js-size.cjs assets/product-model-ar.js`, 2026-12-26; khớp số trong file task.

| Ca | Kết quả | Nguồn |
|---|---|---|
| B-N3: máy tính 0 request `shopify-xr`; `launchXR` nhận đúng id | ĐẠT trên trang tĩnh, Chromium (`ar`, `xr` 0 FAIL) | Lịch sử task, 08:35 |
| AR mở thật trên iPhone, Android | **CHỜ NGƯỜI** | Lịch sử task, 08:24 |
| Theme editor | **CHỜ NGƯỜI** | Lịch sử task, 08:24 |

## 6. Tự kiểm tra khi sửa
1. `node tools/qa/product-model-static.cjs chromium ar,xr`: mã thoát 0 (điều kiện chạy: [product-model-js.md](product-model-js.md) mục 6).
2. Máy tính, `/products/qa-3d`, 5 giây sau khi tải: 0 request `shopify-xr`, nút có `hidden`.
3. `node tools/qa/product-model.cjs chromium 375 ar`: 0 dòng `FAIL`.
4. Chặn `shopify-xr` với user agent Android: nút vẫn ẩn, 0 lỗi console từ file theme.
5. Máy thật: nút hiện dưới khung; đứng ở mô hình thứ hai rồi bấm, máy mở đúng mô hình thứ hai.

Cập nhật tài liệu này khi: đổi cách dò máy, đổi luật chọn mô hình, `carousel-slider.js` đổi `isStatic`, `slides`, `index`, hoặc có kết quả thử trên máy thật.

## Câu hỏi mở
- Mô hình đầu tiên không có định dạng cho iOS nhưng mô hình khác có: nút sẽ ẩn hay hiện? **Chưa xác minh**; liên quan P2 ở mục 3.3.
- Lý do bỏ `detail.shopifyXREnabled`: Lịch sử task chỉ ghi việc đổi. Chú thích code cho thấy sự kiện có thể đã qua khi app nạp trước, nhưng chưa có quyết định ghi rõ. Hỏi lead.
