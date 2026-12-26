# product-model-ar.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-model-ar.liquid`
Liên quan: [product-model-ar-js.md](product-model-ar-js.md) · [product-model-liquid.md](product-model-liquid.md) · [_product-media-liquid.md](_product-media-liquid.md) · [main-product-loader-js.md](main-product-loader-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-3d-media.md` · task `docs/tasks/product-3d-media.md`

Snippet in nút "View in your space" dưới khung ảnh sản phẩm. Bấm nút thì máy mở AR: camera của điện thoại, với mô hình 3D đặt trong phòng của khách. Viết tay, có từ PRD-29 (commit 57ea2c95). Trách nhiệm duy nhất: in nút ở trạng thái ẩn cùng dữ liệu mô hình; hiện nút và mở AR là việc của [product-model-ar.js](product-model-ar-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có generator.
- Hợp đồng ở mục 3 của file task ghi dữ liệu nằm trong `<script type="application/json">`. Bản đó đã đổi: code dùng thuộc tính `data-models` (Lịch sử task, 2026-12-25).
- Nút dùng snippet chung `button`: đổi `snippets/button.liquid` là đổi cả nút này.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `models` | mảng media | có | — | MỌI mô hình của sản phẩm, không lọc theo màu. Rỗng: không in gì |
| `title` | string | có | — | Tên sản phẩm, chưa escape. Trình AR của máy hiện tên này |

```liquid
{%- render 'product-model-ar', models: product_models, title: product.title -%}
```

**Nơi gọi** (Grep, 2026-12-26): chỉ `blocks/_product-media.liquid`, ngay sau `.product-media__frame`, khi `product_models.size > 0`. Xem nhanh không in nút này: lead quyết định vì điện thoại không mở được xem nhanh (task mục 8).

## 2. Cấu trúc HTML
```
product-model-ar.sn-product-model-ar[data-src][data-title][data-models]
└─ button.sn-product-model-ar__button[data-model-ar][hidden]    ← in bởi snippet button, kiểu outline
```
| Thuộc tính | Nội dung | Ai đọc |
|---|---|---|
| `data-src` | URL `product-model-ar.js` | `main-product-loader.js` |
| `data-title` | `title`, đã escape | `product-model-ar.js` |
| `data-models` | `models` dạng JSON, đã escape | `product-model-ar.js` |
| `data-model-ar` | móc trên nút | `product-model-ar.js` |

Khóa dịch: `product_model.view_in_space`. Biểu tượng: `model-3d`, bên trái chữ.

**Bẫy:** `product-model-ar.js` tìm carousel qua phần tử cha của `<product-model-ar>`. Bọc nó trong một thẻ khác thì nó không thấy carousel nữa, và nút luôn mở phần tử đầu của `data-models`.

## 3. Quyết định
Mục nào không có dòng "Cách khác" nghĩa là kế hoạch và Lịch sử task không ghi phương án thay thế.

### 3.1 In ẩn, script mới cho hiện
- **Vấn đề.** Phần lớn máy tính không mở được AR. Một nút bấm không có tác dụng là lỗi.
- **Giải pháp.** Nút có `hidden` từ đầu. Chỉ khi thư viện của Shopify xác nhận máy dùng được, script mới gỡ `hidden`.
- **Ưu.** Tắt JS, thư viện bị chặn hoặc máy không hỗ trợ: nút vẫn ẩn, không cần xử lý riêng.
- **Nhược.** Nút hiện trễ, sau khi trang tải xong (xem 3.2).
- **Vì sao dưới khung.** Tài liệu shopify.dev mà lead đọc ngày 2026-12-25 yêu cầu nút nằm DƯỚI khung, chỉ hiện ở thiết bị hỗ trợ (kế hoạch mục 0). Đây là yêu cầu của nền tảng, không phải lựa chọn của dự án.

### 3.2 Giữ chỗ trước trên máy cảm ứng
- **Vấn đề.** Nút hiện muộn sẽ đẩy nội dung bên dưới xuống (CLS).
- **Giải pháp.** Trong `@media (hover: none) and (pointer: coarse) and (scripting: enabled)`, khung ngoài có `min-height` bằng chiều cao nút cộng `--stf-space-16`.
- **Ưu.** Nút hiện mà nội dung không nhảy.
- **Nhược.** Máy cảm ứng không có AR thấy một dải trống dưới ảnh. Chú thích trong file nêu rõ cái giá này.
- **Cách khác.** Chưa được ghi nhận.

### 3.3 Truyền mọi mô hình, không lọc màu
- Gallery lọc media theo màu, nhưng nút nhận đủ mô hình (task mục 3). Theo Theme Store, sản phẩm có mô hình thì luôn thấy nút trên thiết bị hỗ trợ (kế hoạch mục 0).
- **Cái mất.** Chưa được ghi nhận.

## 4. CSS
Tầng 3, nằm trong `{% stylesheet %}`. Không có nút chỉnh công khai riêng.
| Quy tắc | Vì sao |
|---|---|
| `.sn-product-model-ar__button` (một class) đặt `--stf-sn-button-min-height: var(--stf-size-44)` | Nút cao ít nhất 44 px, kể cả khi cỡ nút của theme là 40 px. Chỉ đặt nút chỉnh nên không phải tranh với `.button` |
| Không còn luật chiều cao hay xuống dòng riêng | Từ FIX-64, gốc `.button` tự xuống dòng và cao theo nhãn |
| `margin-block-start` nằm trên nút, không trên khung ngoài | Nút ẩn thì không để lại khoảng trống |
| Khung ngoài (máy cảm ứng): `min-height: calc(max(var(--stf-bh), var(--stf-size-44)) + var(--stf-space-16))` | Giữ chỗ bằng chiều cao tối thiểu của nút cộng khoảng trên (mục 3.2). **Bẫy:** đổi số ở nút chỉnh thì đổi cả công thức này. Biến `--stf-local-sn-product-model-ar-height` cũ đã bỏ |

CSS: 312 B minified, 196 B gzip (`tools/qa/css-size.cjs`, 2026-12-26, sau FIX-64).

## 5. Khả năng truy cập và trạng thái kiểm
| Mục | Hiện trạng | Nguồn |
|---|---|---|
| Phần tử | `<button>` thật, tên là chữ trên nút | code |
| Không bị `sticky-buy` che khi focus (B-A2) | ĐẠT, giả lập ở 768 và 1024; đo trước lần sửa cuối của `product-model.js` | Lịch sử task, 04:20 |
| CLS khi nút hiện (B-P2) | **CHƯA RÕ**: dòng 04:28 ghi B-P2 ĐẠT, CLS 0 khi mở, đóng, `.glb` hỏng, nhưng không nêu riêng ca nút AR hiện | Lịch sử task, 04:28 |
| AR trên iPhone và Android thật | **CHỜ NGƯỜI** | Lịch sử task, 08:24 |

## 6. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. `/products/qa-3d` trên máy tính: có 1 `<product-model-ar>`, nút có `hidden`, 0 request `shopify-xr`.
3. Sản phẩm không có mô hình: 0 `<product-model-ar>`.
4. Mở `data-models` trong DevTools: JSON hợp lệ, đủ mọi mô hình của sản phẩm, kể cả khi đang lọc theo màu.
5. Gỡ `hidden` bằng tay, 320 px, chữ 200%: nhãn xuống dòng, không bị cắt; nút cao ít nhất 44 px.
6. Giả lập máy cảm ứng: nút hiện, khối bên dưới không xê dịch (CLS 0).

Cập nhật tài liệu này khi: đổi `data-*`, đổi vị trí nút, hoặc đổi snippet `button`.

## Câu hỏi mở
- Đã đo CLS riêng cho lúc nút AR hiện chưa? Lead hoặc perf-auditor trả lời.
- Vì sao chuyển dữ liệu từ `<script type="application/json">` sang `data-models`: Lịch sử task chỉ ghi việc đổi, không ghi lý do. Hỏi lead.
