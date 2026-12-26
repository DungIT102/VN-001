# product-model.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-model.liquid`
Liên quan: [product-model-js.md](product-model-js.md) · [product-model-ar-liquid.md](product-model-ar-liquid.md) · [_product-media-liquid.md](_product-media-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [main-product-loader-js.md](main-product-loader-js.md) · [product-media-video-liquid.md](product-media-video-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-3d-media.md` · task `docs/tasks/product-3d-media.md`

Snippet in MỘT mô hình 3D của sản phẩm: ảnh bìa, nút mở, nút đóng, câu "đang tải", câu lỗi, và trình xem của Shopify nằm sẵn trong thẻ `<template>`. Viết tay, có từ PRD-29 (commit 57ea2c95, 2026-12-26). Snippet chỉ lo khung và CSS; việc mở, đóng, báo lỗi do [product-model.js](product-model-js.md) làm. Trách nhiệm duy nhất: markup và giao diện của một mô hình.

```
_product-media.liquid ──render──> product-model.liquid ──in──> <product-model data-src data-media-id>
                                                                    │ khách bấm [data-model-open]
main-product-loader.js ──đặt data-state="loading", import(data-src)─┘
product-model.js ──đổi data-state──> CSS của snippet ẩn, hiện từng phần
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có generator. Lý do của từng luật CSS nằm trong `{% comment %}` ngay trên `{% stylesheet %}`: sửa luật thì sửa cả dòng chú thích.
- Hợp đồng ở mục 3 của file task là bản đầu và có chỗ đã đổi (xem Lịch sử của file đó). Lệch nhau thì tin code.
- **Tên `data-*` là hợp đồng với JS** (mục 2). Đổi một bên thì nút bấm không chạy; trang không báo lỗi gì.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `media` | media | có | — | Media có `media_type` là `model`. Loại khác: không in gì |
| `poster` | string (HTML) | có | — | HTML ảnh bìa. Nơi gọi quyết định `sizes`, `loading`, class |
| `name` | string | có | — | Tên mô hình, chưa escape: `alt` của media, trống thì tên sản phẩm. Dùng cho tên nút mở và `alt` của trình xem |

Ví dụ (từ `{% doc %}`):
```liquid
{%- render 'product-model', media: media, poster: poster_html, name: media_alt -%}
```

**Nơi gọi** (Grep `render 'product-model'`, 2026-12-26):
| File | `poster` | Trạng thái |
|---|---|---|
| `blocks/_product-media.liquid` | ảnh `product-media__image`; mô hình đứng đầu thì `eager` và `fetchpriority="high"` | Đã commit 57ea2c95 |
| `sections/quick-view.liquid` | ảnh `quick-view__image` | PRD-29 T03c |

Nơi gọi thứ ba phải tự lo hai việc: slide bao ngoài có `data-media-id`, và một script nạp `data-src` khi khách bấm (trang sản phẩm: [main-product-loader-js.md](main-product-loader-js.md)).

## 2. Cấu trúc HTML
```
product-model.sn-product-model[data-media-id][data-src]      ← data-state do JS thêm
├─ {{ poster }}                                              ← <img> ảnh bìa
├─ button.sn-product-model__open[data-model-open]            ← "View in 3D: {tên}"
├─ button.sn-product-model__close[data-model-close]          ← "Close 3D view"
├─ p.visually-hidden.sn-product-model__loading               ← "Loading 3D view"
├─ p.sn-product-model__error[data-model-error]               ← câu lỗi
├─ template > model-viewer                                   ← in bởi model_viewer_tag
└─ [data-model-viewer]                                       ← JS thêm khi mở
```

| Thuộc tính | Ai ghi | Ai đọc |
|---|---|---|
| `data-media-id` | snippet | `product-model.js` (nhớ số lần hỏng), `product-model-ar.js` (chọn mô hình) |
| `data-src` | snippet (URL `product-model.js`) | `main-product-loader.js`; `quick-view.js` ở Task.03c |
| `data-state`: không có, `loading`, `open`, `error` | loader và `product-model.js` | CSS của snippet, `product-model.js` |
| `data-model-open`, `data-model-close` | snippet | `product-model.js`; loader đọc `data-model-open` |
| `data-model-viewer` | `product-model.js` | CSS của snippet |
| `data-model-error` | snippet | Không file JS nào chọn phần tử theo nó; CSS hiện câu lỗi qua class |

| `data-state` | Ảnh bìa | Nút mở | Nút đóng | Câu đang tải | Câu lỗi |
|---|---|---|---|---|---|
| không có | hiện | hiện | ẩn | ẩn | ẩn |
| `loading` | hiện | hiện, có vòng xoay | ẩn | có (chỉ trình đọc màn hình) | ẩn |
| `open` | `visibility: hidden` | ẩn | hiện | ẩn | ẩn |
| `error` | hiện | hiện, bấm lại được | ẩn | ẩn | hiện |

Khóa dịch: `product_model.open`, `.close`, `.loading`, `.error`. Biểu tượng: `model-3d` (`assets/model-3d.svg`) và `close`.

## 3. Quyết định
Mục nào không có dòng "Cách khác" nghĩa là kế hoạch và Lịch sử task không ghi phương án thay thế.

### 3.1 Ảnh bìa và nút, bấm mới tải trình xem
- **Vấn đề.** In thẳng `model_viewer_tag` thì trình xem nặng tải cùng trang (đo ở Task.00: khoảng 277 KB nén, cộng file `.glb`), và vuốt trên mô hình sẽ xoay nó thay vì đổi ảnh.
- **Giải pháp.** In ảnh bìa và nút "View in 3D". Bấm mới đưa trình xem vào trang.
- **Ưu.** Chưa bấm thì 0 request 3D, tải trang không chậm thêm (mục 6); vuốt đổi ảnh vẫn chạy.
- **Nhược.** Thêm một lần bấm và một file JS.
- **Cách khác** (bảng ở kế hoạch mục 0):

| Cách | Được | Mất | Kết luận |
|---|---|---|---|
| A. Ảnh bìa và nút, bấm mới nạp | Tải trang không chậm thêm; vuốt vẫn chạy | Thêm một lần bấm, một file JS nhỏ | Chọn |
| B. In thẳng `model_viewer_tag` | Không JS của theme | Trình xem tải cùng trang; vuốt thành xoay | Loại |
| C. Mở trong hộp thoại riêng | Tách khỏi vuốt | Thêm một lớp giao diện, lệch thói quen của Shopify | Loại |

### 3.2 Trình xem nằm trong `<template>`
- **Vấn đề.** Thẻ `<model-viewer>` vừa vào trang là Shopify tự nạp script của nó.
- **Giải pháp.** Bọc trong `<template>`: trình duyệt giữ nội dung ở dạng chưa hoạt động. JS sao chép thẻ ra khi cần.
- **Ưu.** Vẫn dùng filter của Shopify nên theme không tự dựng thẻ. Task.00 đã thử: thẻ trong `<template>` không gây request.
- **Nhược.** Tắt JS thì không xem được 3D, chỉ còn ảnh bìa.
- **Cách khác.** Dựng thẻ qua Section Rendering API lúc bấm: phương án dự phòng của kế hoạch, chỉ dùng nếu bản thử thất bại. Không cần tới.

### 3.3 Nút đóng 44 px ở góc trên đầu dòng
- **Vấn đề.** Khi 3D đang mở, vuốt là xoay mô hình. Ở kiểu Lưới trên điện thoại khách bị kẹt lại trong slide (task mục 2, D3).
- **Giải pháp.** Nút "Close 3D view", và `touch-action: 'pan-y'` cho trình xem.
- **Nhược.** Thêm một nút trong khung. Khi bật RTL và tắt ảnh nhỏ, nút này trùng chỗ nút phóng to (P2, `docs/refactor-backlog.md`).
- **Cách khác.** Chưa được ghi nhận.

### 3.4 Nút trình xem ở hàng trên và luôn hiện
- **Vấn đề.** Đáy khung đã có nút phóng to, chấm, ảnh nhỏ và số "1/N" (task D4). Khách không chụm được hai ngón vẫn phải phóng to được (WCAG 2.5.1).
- **Giải pháp.** Theme tự viết CSS cho `.shopify-model-viewer-ui__controls-area`: hàng ngang phía trên, hiện cả trên điện thoại. Không lấy CSS từ CDN (task mục 6, LƯU Ý 7). Hàng có `pointer-events: none`, nút có `auto`, nên kéo vào khoảng giữa hai nút vẫn xoay mô hình.
- **Nhược.** **Bẫy:** các class `shopify-model-viewer-ui*` do script của Shopify sinh ra. Shopify đổi tên thì nút mất kiểu mà không báo lỗi.

### 3.5 Kích thước theo khung (`cqi`)
- **Vấn đề.** Chữ phóng 200% làm kích thước `rem` gấp đôi; các nút đè nhau trong khung điện thoại.
- **Giải pháp.** `container-type: inline-size` trên gốc, mỗi cỡ là `min(token, x cqi)`. `cqi` là 1% bề rộng khung. Ví dụ `17.7cqi` trong khung 249 px ra 44 px.
- **Ưu.** Ở cỡ chữ thường token luôn thắng, giao diện không đổi.
- **Nhược.** **Bẫy:** mốc `15rem` và công thức `min(44, 17.7cqi)` lặp ở `blocks/_product-media.liquid`; đổi cả hai nơi cùng lúc. **Bẫy thứ hai:** gốc là một container, nên truy vấn `@container` không tên viết cho phần tử bên trong nó sẽ hỏi khung 3D chứ không hỏi khung ngoài.

### 3.6 Câu lỗi và câu đang tải không có vùng live riêng
- **Vấn đề.** Track của carousel đã có `aria-live="polite"`. Thêm vùng live nữa thì trình đọc màn hình đọc hai lần.
- **Giải pháp.** Bật, tắt hai câu bằng `display`: chữ xuất hiện trong track nên được đọc đúng lúc.
- **Nhược.** Đặt snippet ngoài một vùng `aria-live` thì hai câu này không được đọc.

## 4. CSS
Toàn bộ nằm ở tầng 3 (`{% stylesheet %}` của snippet). Không có `{% style %}` vì không có setting.

**Nút chỉnh công khai**
| Biến | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-sn-product-model-controls-top` | Khoảng cách từ mép trên tới hàng nút trình xem | Bằng lề của nút đóng | `_product-media.liquid` (khi nút phóng to ở góc trên phải); `quick-view.liquid` (một cột: dưới nút đóng hộp) |

| Quy tắc | Vì sao (chú thích trong file) |
|---|---|
| `[data-model-viewer]` có `opacity: 0` tới khi `open` | Giữ ảnh bìa thay cho ảnh chờ nhỏ và mờ của trình xem. Dùng `opacity` để trình xem vẫn tải và nhận focus được |
| Ảnh bìa `visibility: hidden` khi `open` | `alt` không bị đọc cạnh trình xem |
| `model-viewer:focus`, không phải `:focus-visible` | Phần tử được focus nằm trong shadow root, thẻ ngoài không bao giờ khớp `:focus-visible` |
| `isolation: isolate` | Giữ các giá trị `z-index` ở trong khung |
| Trạng thái lỗi trong khung hẹp: nút mở lên góc trên trái | Chữ phóng to không còn chỗ cho cả câu lỗi khi nút ở giữa |
| `@media (scripting: none)`: ẩn nút mở | Không có JS thì nút không làm gì |
| `@media (forced-colors: active)` | Nút và câu lỗi có viền `ButtonText` |

## 5. Khả năng truy cập
| Mục | Hiện trạng | Nguồn |
|---|---|---|
| Tên, cỡ nút, huy hiệu, bàn phím, không đè nhau (A-A1, B-A1, B-A2) | ĐẠT, 0 P0/P1 ở phần theme. Đo TRƯỚC lần sửa cuối của `product-model.js`, chưa đo lại | Lịch sử task, 04:20 và 04:25 |
| axe trong iframe YouTube | Người dùng đồng ý 2026-12-26 không tính ba lỗi bên trong iframe này | Lịch sử task, dòng cuối |
| Tắt JS (A-N1) | ĐẠT | Lịch sử task, 04:20 |
| Tương phản nút: `--stf-color-on-media` trên `--stf-color-scrim` | 8,52:1 khi ảnh phía sau trắng, 21:1 khi đen (tính theo công thức WCAG, không phải đo trên trang) | `base.css` |
| Giảm chuyển động | `base.css` cắt hoạt ảnh; vòng tải đứng yên thành dấu tĩnh | code |
| NVDA/VoiceOver | **CHỜ NGƯỜI** | Lịch sử task, 08:24 |

## 6. Hiệu năng
| Mục | Số đo | Điều kiện |
|---|---|---|
| CSS | 4.147 B minified, 1.154 B gzip | `tools/qa/css-size.cjs`, 2026-12-26 |
| Request 3D khi chưa bấm | 0 | trang thật, Lịch sử task 04:45 |
| CLS khi mở, đóng, `.glb` hỏng | 0 | 375 và 1440, lưới 1440; đo trước lần sửa cuối của `product-model.js` |
| LCP `/products/qa-3d-only`, trước và sau | điện thoại 2592 và 2567 ms; máy tính 843 và 826 ms | trung vị 6 lượt mỗi vế, theme dev và proxy |

**Lưu ý:** số CSS trên vượt mức 3,7 KB lead ghi ngày 2026-12-25 (xem Câu hỏi mở).

## 7. Trạng thái và nội dung biên
| Trường hợp | Kết quả |
|---|---|
| `alt` của mô hình trống | Tên nút dùng tên sản phẩm (nơi gọi truyền) |
| Sản phẩm chỉ có một mô hình | Ảnh bìa là ứng viên LCP; không có nút carousel |
| Kiểu Lưới | Ảnh bìa dùng `object-fit: contain` (luật ở `_product-media.liquid`), khớp với trình xem |
| Nhiều mô hình | Mỗi `<product-model>` chạy riêng |

## 8. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error. `node tools/qa/stylesheet-comments.cjs`: 0 lỗi.
2. `/products/qa-3d`, chưa bấm, đợi 5 giây: 0 request có `model-viewer`, `.glb`, `product-model.js`.
3. Mỗi slide mô hình có đúng 1 nút mở. Bấm: ảnh bìa ẩn, 1 `model-viewer` trong trang.
4. 320, 375 và 1440 px, chữ 100% rồi 200%, ở ba trạng thái thường, `open`, `error`: các nút và câu lỗi không giao nhau.
5. Tắt JS: thấy ảnh bìa, 0 nút 3D.
6. `node tools/qa/product-model.cjs` (cách chạy ở đầu file script): 0 dòng `FAIL`.
7. Truyền một media ảnh: snippet in 0 phần tử.

**CHƯA KIỂM:** theme editor (CHỜ NGƯỜI). Các ca JS còn nợ: [product-model-js.md](product-model-js.md) mục 6.

Cập nhật tài liệu này khi: đổi tham số, đổi tên `data-*` hoặc `data-state`, Task.03c được commit, hoặc Shopify đổi class của trình xem.

## Câu hỏi mở
- CSS 4.147 B vượt mức 3,7 KB ghi trong Lịch sử task. Có nâng mức hay phải cắt bớt? Lead trả lời.
- `data-model-error` không file nào chọn tới. Giữ làm móc kiểm thử hay bỏ? Lead trả lời.
