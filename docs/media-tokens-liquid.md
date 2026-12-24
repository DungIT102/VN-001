# media-tokens.liquid (kèm media-caption.liquid) — lý do, giải pháp, ưu nhược điểm

File: `snippets/media-tokens.liquid`, `snippets/media-caption.liquid`
Liên quan: [image-loading-liquid.md](image-loading-liquid.md) · [media-columns-liquid.md](media-columns-liquid.md) · [image-with-text-liquid.md](image-with-text-liquid.md) · [_media-column-liquid.md](_media-column-liquid.md) · [_image-text-row-liquid.md](_image-text-row-liquid.md) · [en-default-json.md](en-default-json.md)

**Tài liệu gộp hai snippet** vì chúng luôn đi cùng nhau trong `media-columns` và `image-with-text` (`shop-the-image` chỉ gọi `media-caption`). `media-tokens` điền `loading`/`sizes` cho ảnh (mục 1–4); `media-caption` in chữ và link của một mục (mục 5). Cả hai viết tay.

## 0. Trước khi sửa
Block in chữ giữ chỗ; section capture toàn bộ HTML của block rồi gọi `media-tokens`. Quy tắc ảnh nào tải sớm nằm ở `image-loading`, không chép lại ở đây.

```
block ──(caption + ảnh có token)──> section ──media-tokens──> image-loading(index)
```

## 1. Vì sao dùng token
**Vấn đề.** Theme block không nhận tham số từ section, không biết section đứng thứ mấy hay có mấy cột.
**Giải pháp.** Block truyền `sizes: 'media-sizes'`, `loading: 'media-loading'` cho `image_tag`; section thay bằng giá trị thật.
**Ưu.** Đúng cả khi mục đầu thiếu ảnh: "ảnh đầu" là token đầu tiên thực sự có trong HTML.
**Nhược.** Dựa vào chuỗi HTML mà `image_tag` in ra. Token được so khớp kèm dấu nháy (`sizes="media-sizes"`), chữ merchant đã escape nên không giả được.
**Cách khác.** Truyền `index` như `featured-collections`: chỉ được với static block. Dùng `section.blocks.first`: bỏ vì chưa kiểm.

## 2. Tham số của `media-tokens`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `html` | string | có | | HTML đã capture của các block |
| `sizes` | string | có | | giá trị cho token `media-sizes` |
| `sizes_landscape` | string | không | bằng `sizes` | cho `media-sizes-landscape` |
| `index` | number | không | `nil` | truyền `section.index` |

Đầu ra: cùng HTML, không còn token.

| `image-loading` trả | Ảnh đầu | Các ảnh còn lại |
|---|---|---|
| `high` (section đầu) | `loading="eager" fetchpriority="high"` | `lazy` |
| `eager` (section 2–3, hoặc không rõ vị trí) | `loading="eager"` | `lazy` |
| `lazy` (section 4 trở đi) | `lazy` | `lazy` |

## 3. Nơi gọi (bản đồ ảnh hưởng)
| Section | `sizes` (từ 48em, điện thoại) | Ảnh ngang |
|---|---|---|
| `media-columns` 1 / 2 / 3 / 4 cột | `100vw` / `50vw` / `33.34vw` / `25vw`, `75vw` | `100vw` / `75vw` / `50vw` / `37.5vw`, `110vw` (trừ dáng Landscape: dùng như ảnh thường) |
| `image-with-text` | `50vw`, `75vw` | không truyền |

```liquid
{%- render 'media-tokens', html: list_html, sizes: '(min-width: 48em) 50vw, 75vw', index: section.index -%}
```
`75vw` trên điện thoại (kể cả khi xếp dọc) theo bài học H3: màn hình mật độ cao tải bản quá nặng. Hệ số 1,5 cho ảnh ngang là thỏa hiệp giữa độ nét và dung lượng; lấy đủ 1:1 thì ảnh nặng gấp đôi trên điện thoại.

## 4. Bẫy
- **Đổi tên token phải sửa cả block lẫn snippet.** Lệch thì HTML còn `loading="media-loading"`, không có lỗi nào.
- `replace_first` cho ảnh đầu phải chạy trước `replace` phần còn lại.
- Thêm đơn vị gọi mới mà quên `media-tokens` thì ảnh mang token thô.

## 5. `media-caption`
**Trách nhiệm:** chữ và một link của một mục. Nơi gọi đặt `position: relative` trên phần tử mục.

| Tên | Ý nghĩa |
|---|---|
| `subheading` | chữ trên tiêu đề (chỉ `_image-text-row` truyền) |
| `heading` | tiêu đề, luôn in `<h2 data-media-title>` + `<!--/media-title-->` |
| `text` | đoạn chữ, giữ xuống dòng |
| `link_label` | nhãn link; bỏ qua khi không có `link` |
| `link` | URL |

Mọi tham số không bắt buộc; không có nội dung thì không in. Chữ và URL đều `escape`.

| `link` | `link_label` | `heading` | Link là |
|---|---|---|---|
| không | bất kỳ | bất kỳ | không có |
| có | có | bất kỳ | `text-link` mang nhãn |
| có | trống | có | chính tiêu đề (không thêm dòng lặp chữ; mất nhãn gạch chân) |
| có | trống | trống | `text-link` "View more" (`media_caption.link_fallback`) |

- **Một link mỗi mục:** `.sn-media-caption__link::after` phủ cả mục (`position: absolute; inset: 0`). **Không đặt `position` lên chính link**, nếu không nó chỉ phủ chính nó. `::after` phải ở trên `<a>`: đặt trên khung bọc thì bấm không đi đâu.
- `color: inherit` để link tiêu đề không nhận màu nhấn của `base.css`.
- Marker: `data-media-link=""` (section và CSS hover đọc), `data-media-title` + `<!--/media-title-->` (`media-columns` đổi `h2` thành `h3`). **Thêm thuộc tính vào `h2` phải giữ `<h2 data-media-title` liền nhau.**
- `text-link` là snippet dùng chung (tài liệu chưa viết); nó được sửa trong cùng commit để in khoảng trắng trước `href`.
- CSS của nó đi theo snippet (tầng 3). `.sn-media-caption__subheading` đọc các biến chữ subheading (`--stf-fs-subheading`…); title và text dùng preset `heading-xl`, `body-base`.

## 6. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. HTML thô của trang fixture `?view=qa-home-h1b` (gitignored): 0 lần `="media-loading"` và `="media-sizes`.
3. Section đầu trang: đúng 1 ảnh `fetchpriority="high"`; vị trí > 3: 0 ảnh `eager`.
4. Mục có link: đúng 1 `<a>`, bấm giữa ảnh tới đúng URL; không link: 0 `<a>`.
5. Heading `<img src=x onerror=alert(1)>` hiện thành chữ.
6. `node qa/media-sections.cjs` (trong `tools/`): `failed=0`.

Cập nhật tài liệu này khi đổi tên token, marker, tham số `render`, hoặc có nơi gọi thứ ba.
