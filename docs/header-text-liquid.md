# header-text.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/header-text.liquid`
Liên quan: [safe-rich-text-liquid.md](safe-rich-text-liquid.md) · [impact-map.md](impact-map.md)

Theme block in cụm chữ: phụ đề, tiêu đề, mô tả. Viết tay. Bản ngắn, chỉ ghi điều đọc được từ code.

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. Nơi dùng (Grep 2026-12-23): `blocks/header.liquid` (static block), `blocks/_slide-image.liquid`, `blocks/_slide-video.liquid`, preset của `sections/slideshow.liquid` và `sections/product-recommendations.liquid`, `templates/index.json`, `templates/product.json`, và section nhận `@theme` (ví dụ `sections/home.liquid`). Không có JS.

## 2. Setting
| id | Kiểu | Giá trị (mặc định đậm) | Ảnh hưởng | Hiệu lực |
|---|---|---|---|---|
| `alignment` | select | **`inherit`**, `left`, `center`, `right` | class `header-text--align-*` | Ngay |
| `spacing` | select | `xs`, `sm`, **`md`**, `lg` (8/12/16/20 px theo nhãn) | class `header-text--gap-*` | Ngay |
| `subheading` | text | **"Subheading"** | `<p>`, in qua `escape` | Ngay |
| `heading` | inline_richtext | **"Heading"** | thẻ tiêu đề `heading-5xl` | Ngay |
| `heading_tag` | select | `h1`, **`h2`**, `h3`–`h6` | tên thẻ tiêu đề | Ngay |
| `description` | richtext | **đoạn chữ mẫu** | `div.header-text__description` | Ngay |

`heading` và `description` in qua `safe-rich-text` (`heading` kèm `inline: true`), vì hai ô này nối được metafield.

## 3. Cấu trúc HTML
```
div.header-text (--align-*, --gap-*, shopify_attributes)
  p.header-text__subheading
  h1..h6.header-text__heading.heading-5xl
  div.header-text__description.body-base
```
- Phần nào trống thì không in thẻ. Trống cả ba thì không in gì, trừ trong theme editor (`request.design_mode`).
- `heading_tag`, `spacing`, `alignment` được kiểm trong `{% liquid %}`; giá trị lạ rơi về `h2`, `md`, hoặc không thêm class căn.
- Cỡ tiêu đề do class `heading-5xl` quyết, không đổi theo `heading_tag`.

## 4. CSS (tầng 4)
| Biến | Đặt ở | Đọc ở |
|---|---|---|
| `--stf-header-text-gap` | modifier `--gap-*` | `gap` của gốc và khoảng cách giữa các con của mô tả |
| `--stf-header-align` | modifier `--align-*` | `text-align` |
| `--stf-parent-align` | `blocks/header.liquid`, `snippets/slide-frame.liquid` | khi `alignment` = `inherit` |

- `--stf-header-align` cũng được `blocks/header-button.liquid` đặt và đọc. **Bẫy:** đổi tên phải sửa cả hai file.
- Tên class và biến chưa theo `CLAUDE.md` §5.1; chỉ đổi trong đợt refactor trọn cụm.

## 6. Khả năng truy cập
Merchant chọn cấp tiêu đề bằng `heading_tag`; `info` của setting nhắc mỗi trang một `h1`. Tương phản, axe: chưa đo trong tài liệu này.

## 9. Phạm vi ảnh hưởng
Sửa file này thì kiểm: slideshow (ảnh, video), block `header`, hàng gợi ý sản phẩm, trang chủ và trang sản phẩm.

## 10. Tự kiểm tra khi sửa
1. Trống cả ba ô: ngoài editor có 0 phần tử `.header-text`.
2. `heading_tag` = `h1`: đúng 1 thẻ `h1` mang `.header-text__heading`.
3. `spacing` = `lg`: khoảng cách giữa các phần tử 20 px (cỡ gốc 16 px).
4. Sửa dòng in `heading`/`description`: chạy checklist của [safe-rich-text-liquid.md](safe-rich-text-liquid.md) mục 7.

Cập nhật tài liệu này khi: thêm setting, đổi nơi dùng, đổi biến căn lề.

## Câu hỏi mở
- Vì sao `subheading` là `text` còn `heading` là `inline_richtext`: lý do chưa được ghi nhận.
- Vì sao chọn block riêng thay vì viết thẳng trong section: chưa được ghi nhận, cần hỏi lead.
