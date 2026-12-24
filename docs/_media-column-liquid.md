# _media-column.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_media-column.liquid`
Liên quan: [media-columns-liquid.md](media-columns-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) (kèm `media-caption`) · [_image-text-row-liquid.md](_image-text-row-liquid.md)

Theme block riêng tư, viết tay: một cột gồm ảnh và chữ trong section `media-columns`. Block in ảnh với `sizes`, `loading` là token; section điền giá trị thật.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Nơi dùng | chỉ `sections/media-columns.liquid` (`"blocks": [{ "type": "_media-column" }]`) |
| Mã PRD | PRD-23 (H1b) |
| JS | Không |
| `"tag"` | `null`: block tự in `<li>` |

Trách nhiệm: một mục và ảnh của nó. Chữ và link thuộc `media-caption`. Đổi id setting là merchant mất nội dung, Shopify không báo lỗi.

## 1. Vì sao viết như vậy
- **Token thay cho giá trị:** chỉ section biết vị trí và số cột. Block chỉ biết một điều section không biết: tỉ lệ ảnh. Vì vậy block chọn `media-sizes-landscape` khi `image.aspect_ratio > 1.1`, còn lại `media-sizes`.
- **Ảnh ngang cần token riêng:** khung dọc cắt hai bên, nên ảnh phải rộng hơn cột mới đủ pixel. Trước khi sửa, ảnh ngang chỉ đạt 0,42–0,50 số pixel cần; sau sửa 0,64–0,77 ở khung 3/4, 1440 (bài học C11).
- **`alt` mặc định rỗng:** `image_tag` bỏ hẳn thuộc tính `alt` khi nhận `nil`, axe báo `image-alt` critical. Vì vậy `assign image_alt = image.alt | default: ''`. **Đừng truyền thẳng `alt: image.alt`** (bài học A7).

## 2. Setting
Tất cả hiệu lực **Ngay**.

| Setting · id | Chỉnh gì | Mặc định |
|---|---|---|
| `image` | Ảnh | trống |
| `heading` | Tiêu đề (chữ thường) | "Heading" |
| `text` | Đoạn chữ (`textarea`, tránh link lồng) | "Tell shoppers what they will find here." |
| `link_label` | Nhãn link; để trống thì tiêu đề thành link (`info`) | trống |
| `link` | URL | trống |

## 3. Cấu trúc HTML
```
li.b-media-column[data-media-item=""]  {shopify_attributes}
  [div.b-media-column__media > img.b-media-column__image]
  [div.sn-media-caption]
```
`data-media-item=""` là marker để section đếm mục. `li.b-media-column--empty` (chỉ trong editor) không có marker, có `svg.b-media-column__placeholder` và `p.b-media-column__hint` (`media_columns.editor_empty`).

## 4. CSS
| Quy tắc | Vì sao |
|---|---|
| `.b-media-column { position: relative }` | `::after` của link phủ lên cả mục |
| `__media`: `aspect-ratio: var(--stf-b-media-column-ratio, 3 / 4)`, `min-height: 0`, `overflow: clip` | giữ dáng khung khi tỉ lệ ảnh khác; cắt phần zoom |
| `__media` từ 48em: `max-height: 80svh` | 1–2 cột rộng sẽ cao hơn màn hình (ảnh dọc hai cột cao 950 px) |
| `__media`: `width: 100%` | **đi cùng `max-height`**. Thiếu nó, `aspect-ratio` co bề ngang theo trần cao (540 trong ô 720) thay vì cắt ảnh (bài học C9) |
| `__image`: `object-fit: cover` | lấp khung |
| hover: `scale(1.03)` | chỉ khi `(hover: hover)`, `no-preference` và mục có `[data-media-link]`: mục không link không được trông như bấm được |

Nút công khai: `--stf-b-media-column-ratio` (mặc định `3 / 4`; section `media-columns` đặt `1` hoặc `4 / 3`).

Được và mất của trần `80svh`: thấy ảnh và chữ cùng lúc; ảnh bị cắt nhiều hơn trên màn hình thấp.

## 5. JavaScript
Không có.

## 6. Khả năng truy cập
Một mục có tối đa một link (xem [media-tokens-liquid.md](media-tokens-liquid.md)). Ảnh trang trí in `alt=""`. Zoom tôn trọng reduced-motion. Nợ kiểm: theme editor, Safari thật, NVDA/VoiceOver, viền focus trên ảnh tối, WebKit bấm link và hover.

## 7. Ảnh (dành cho merchant)
`image_url: width: 2200`, `widths` từ 360 đến 2200. Ảnh dọc nét nhất trong khung dọc; ảnh ngang bị cắt và hơi mềm. Nhập alt trong Files và nhãn link. Một hàng tối đa 4 cột; đầu trang thì LCP điện thoại khoảng 3,2–3,4 s (đo 24-12, xem [media-columns-liquid.md](media-columns-liquid.md) mục 7).

## 8. Trạng thái biên
| Trường hợp | Ngoài editor | Trong editor |
|---|---|---|
| Không ảnh, chữ, link | không in gì | khung giả và gợi ý |
| Thiếu ảnh | không in khung ảnh | khung giả |
| Chỉ có `link_label` | không tính là nội dung; nhãn không in | khung giả và gợi ý |
| Chữ dài không dấu cách | tự xuống dòng (`base.css` + `minmax(0, …)` ở section) | như trang thật |

## 9. Phạm vi ảnh hưởng
Ảnh, hover và placeholder lặp lại ở `_image-text-row` (nợ P2, ghi backlog): sửa một bên thì xem bên kia.

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. `node qa/media-sections.cjs` (trong `tools/`, trang `?view=qa-home-h1b`): `failed=0`, `noAlt: 0`.
3. 1440×900 và 1440×500: khung ảnh rộng bằng ô chứa (lệch 0 px).
4. Ảnh ngang trong khung 3/4: `sizes` phải là bản rộng hơn (ví dụ 4 cột: `37.5vw`, không phải `25vw`).

Cập nhật tài liệu này khi đổi setting, token, ngưỡng 1,1 hoặc marker.
