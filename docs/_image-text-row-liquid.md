# _image-text-row.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_image-text-row.liquid`
Liên quan: [image-with-text-liquid.md](image-with-text-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) (kèm `media-caption`) · [_media-column-liquid.md](_media-column-liquid.md)

Theme block riêng tư, viết tay: một hàng gồm ảnh và chữ của section `image-with-text`. Nó tự lo bố cục hai cột; section chỉ chỉnh qua bốn biến công khai.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Nơi dùng | chỉ `sections/image-with-text.liquid` |
| Mã PRD | PRD-23 (H1b) |
| JS | Không |
| `"tag"` | `null`: block tự in `<li>` |

Đổi id setting là merchant mất nội dung, Shopify không báo lỗi.

## 1. Vì sao viết như vậy
- **Token `media-sizes` / `media-loading`:** block không biết section đứng thứ mấy. Block này không dùng `media-sizes-landscape` vì ảnh giữ tỉ lệ gốc.
- **`alt` mặc định rỗng:** nếu truyền `nil`, `image_tag` bỏ hẳn `alt` (axe critical).
- **`minmax(0, 1fr)`** ở cả hai cột và trong `__content`: `__content` là grid để căn giữa; không khai cột thì một URL dài kéo cột rộng 911 px trong ô 353 px và trang cuộn ngang (bài học C10). `overflow-wrap: break-word` một mình không giảm được bề rộng tối thiểu.
- **`::after` trên `__media`:** đây là quãng cuộn của ảnh đứng yên. Phần tử `sticky` chỉ trượt được trong khung cha; `::after` làm khung cha cao thêm `-media-room`. Không sticky thì cao 0. **Đừng xóa vì tưởng rỗng.**
- **`min-height: calc(100% - room)` trên `__content`:** chữ ngắn căn giữa theo ảnh, không theo ảnh cộng đoạn đệm.
- **`overflow: clip`, không `hidden`:** `hidden` tạo scroll container và làm hỏng sticky.

## 2. Setting
Tất cả hiệu lực **Ngay**.

| Setting · id | Chỉnh gì | Mặc định |
|---|---|---|
| `image` | Ảnh | trống |
| `subheading` | Dòng nhỏ trên tiêu đề | trống |
| `heading` | Tiêu đề | "Heading" |
| `text` | Đoạn chữ (giữ xuống dòng) | "Tell shoppers the story behind this picture." |
| `link_label` | Nhãn link; trống thì tiêu đề thành link | trống |
| `link` | URL | trống |

## 3. Cấu trúc HTML
```
li.b-image-text-row {shopify_attributes}
  [div.b-image-text-row__media > div.b-image-text-row__frame > img.b-image-text-row__image]
  div.b-image-text-row__content > div.sn-media-caption
```
Hai lớp bọc ảnh: `__media` là quãng đường trượt, `__frame` là phần đứng yên. Hàng trống trong editor có thêm class `--empty`, `svg.b-image-text-row__placeholder` và `p.b-image-text-row__hint` (`image_with_text.editor_empty`).

## 4. CSS và nút công khai
Section được đặt, chỉ block đọc:

| Biến | Tác dụng | Mặc định |
|---|---|---|
| `--stf-b-image-text-row-media-column` | ảnh ở cột 1 hay 2; chữ lấy cột còn lại (`3 - n`) | `1` |
| `--stf-b-image-text-row-media-position` | `position` của khung ảnh | `static` |
| `--stf-b-image-text-row-media-room` | cao của `::after` | `0` |
| `--stf-b-image-text-row-media-max` | trần cao của ảnh | `80svh` |

- Chữ vẫn nằm đúng cột khi hàng thiếu ảnh, nhờ `grid-column` tính từ cùng biến.
- `__content` rộng tối đa `--stf-size-576`.
- `top` của khung = `--stf-size-56` + `--stf-space-16` (72 px): chừa một thanh header.
- Trần cao đặt trên `img` (`width: 100%` + `object-fit: cover`), khung không có `aspect-ratio`, nên không gặp bẫy C9 của `_media-column`.
- Hover `scale(1.03)` chỉ khi hàng có link, có chuột và không bật giảm chuyển động.

## 5. JavaScript
Không có.

## 6. Khả năng truy cập
Ảnh đứng trước chữ trong DOM, kể cả khi hiện bên phải. Link phủ cả hàng bằng `::after` của chính `<a>`; cái giá là khó bôi chọn chữ. Nợ kiểm: theme editor, Safari thật, NVDA/VoiceOver, viền focus trên ảnh tối, WebKit bấm link và hover.

## 7. Ảnh (dành cho merchant)
`widths` 360–2200. Từ 48em ảnh cao tối đa 80% màn hình nên ảnh dọc bị cắt. Nhập alt (Files) và nhãn link. Đặt đầu trang thì LCP điện thoại khoảng 3,2–3,4 s (đo 24-12).

## 8. Trạng thái biên
| Trường hợp | Ngoài editor |
|---|---|
| Trống hẳn (kể cả chỉ có `link_label`) | không in |
| Thiếu ảnh | không khung ảnh, chữ giữ một cột nửa |
| Chữ dài | hàng cao thêm; ảnh sticky thấy rõ hơn |

## 9. Phạm vi ảnh hưởng
Ảnh, hover, placeholder lặp với `_media-column` (nợ P2 trong backlog). Đổi tên biến công khai phải sửa `image-with-text`: sai tên không báo lỗi, chỉ mất đổi bên hoặc sticky.

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. `node qa/media-sections.cjs` (trong `tools/`, `?view=qa-home-h1b`): `failed=0`, từ 120 ký tự không làm trang rộng thêm.
3. 1440: hai cột bằng nhau (±1 px); chữ ngắn lệch tâm ảnh 0 px.
4. 375: ảnh trên chữ ở mọi hàng, kể cả khi section chọn Right.

Cập nhật tài liệu này khi đổi setting, biến `media-*` hoặc cấu trúc `__media`/`__frame`.
