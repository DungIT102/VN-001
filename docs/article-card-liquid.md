# article-card.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/article-card.liquid`
Liên quan: [main-blog-liquid.md](main-blog-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · `docs/tasks/blog-article.md`

Một thẻ bài blog: ảnh, tiêu đề, ngày và tác giả, trích đoạn, chữ "Read more". Viết tay, CSS nằm trong file. Class gốc `sn-article-card`.

## 0. Trước khi sửa tay
- Đây là snippet dùng chung. Sửa thì thử mọi nơi gọi (mục 2).
- `blog-filter.js` chép nguyên `li` chứa thẻ này và lấy `a[href]` đầu tiên trong đó để focus. **Đừng thêm link đứng trước link tiêu đề.**

## 1. Tham số

| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `article` | article | có | | bài viết |
| `heading_tag` | string | không | `h2` | `h3` hoặc `h2`; giá trị khác về `h2` |
| `layout` | string | không | `grid` | `featured`: ảnh cạnh chữ từ `48em`; đổi tỉ lệ cắt và `sizes` |
| `loading` | string | không | `lazy` | `lazy`, `eager`, `high` (`eager` kèm `fetchpriority="high"`) |
| `show_date` | boolean | không | tắt | ngày `published_at` |
| `show_author` | boolean | không | tắt | `article.author` |
| `show_excerpt` | boolean | không | tắt | 30 từ đầu của trích đoạn, thiếu thì của nội dung |

## 2. Nơi gọi (Grep)

| File | Cách gọi |
|---|---|
| `sections/main-blog.liquid` | khung nổi bật (`layout: 'featured'`, `h2`) và lưới |
| `sections/blog-posts.liquid` | `heading_tag: 'h3'`; section này thuộc việc khác, chưa có doc |

```liquid
{%- render 'article-card', article: entry, loading: card_loading, show_date: show_date, show_author: show_author, show_excerpt: show_excerpt -%}
```

## 3. Quyết định

### 3.1 Một link, phủ cả thẻ
- **Vấn đề.** Link ở ảnh, tiêu đề và "Read more" cùng một URL: bàn phím phải Tab 3 lần, trình đọc màn hình nghe lặp.
- **Giải pháp.** Chỉ tiêu đề là link; `.sn-article-card__link::after` `position: absolute; inset: 0` phủ cả thẻ. "Read more" là `span` `aria-hidden`.
- **Ưu.** Một điểm Tab, tên link = tiêu đề bài.
- **Nhược.** Lớp phủ chặn việc bôi đen chữ trong thẻ và mọi link thêm sau này (phải nâng `z-index`).
- **Cách khác.** Lý do loại chưa được ghi nhận (cần lead nếu muốn so).

### 3.2 Trích đoạn
`excerpt_or_content` trả cả bài khi không có trích đoạn. Snippet chèn khoảng trắng trước thẻ đóng khối (`</p>`, `</li>`, `<br` …) để chữ hai khối không dính, rồi `strip_html`, gộp khoảng trắng, `truncatewords: 30`, `escape_once`.
- **Mất:** chuỗi `replace` chạy cho từng thẻ; mất định dạng.

### 3.3 Ảnh: máy chủ cắt, `sizes` là bề rộng hộp

| `layout` | Cắt | `widths` | Hộp khi rộng hơn `page_width` |
|---|---|---|---|
| `grid` | 1080×864 (5:4) | 360–1080 | `(page_width - 128) / 3` |
| `featured` | 1320×1650 (4:5) | 375–1320 | `(page_width - 96) / 2` |

128 = lề 32px hai bên + hai khe 32px; 96 = lề hai bên + một khe. Dưới ngưỡng đó dùng `calc` theo `vw`, dưới `48em` là `calc(100vw - 40px)`. **Đổi lề trang hoặc khe cột của `main-blog` thì phải sửa các số này**, nếu không ảnh tải sai cỡ mà không báo lỗi. `heading-3xl` cho tiêu đề bài nổi bật, `heading-md` cho lưới.

## 4. CSS
- `--stf-local-sn-article-card-ratio`: mặc định `5 / 4`, `featured` đặt `4 / 5`. Biến `local`, không phải nút chỉnh công khai.
- `object-fit: cover` chỉ để đỡ ảnh gốc nhỏ hơn hộp.
- `featured` từ `48em`: `grid-auto-flow: column`, nên bài không ảnh tự thành một cột rộng.
- Ngày và "Read more" viết hoa cố định theo mẫu.

## 5. Khả năng truy cập và trạng thái biên

| Trường hợp | Kết quả |
|---|---|
| Không ảnh | không in khung ảnh |
| Ảnh | `alt` do `image_tag` sinh từ dữ liệu cửa hàng |
| Tiêu đề rất dài | xuống dòng; bài thử J4 (120 ký tự) kiểm ở 320px: CHƯA KIỂM |
| axe, tương phản scheme 1–4, focus | CHƯA KIỂM |

Vòng focus của `base.css` nằm trên chữ tiêu đề, không bao cả thẻ.

## 6. Tự kiểm tra
1. Mỗi thẻ có đúng 1 thẻ `a`, tên bằng tiêu đề bài.
2. Bài không ảnh: 0 `img`.
3. Bài không trích đoạn: chữ tóm tắt tối đa 30 từ.
4. `loading: 'high'`: đúng 1 ảnh `fetchpriority="high"`, không `lazy`.
5. 1440px, `currentSrc` rộng 1–1,5 lần số pixel cần (ngưỡng QH2 của task).
6. Thử cả trang blog và section `blog-posts`.

## Câu hỏi mở
- Thẻ dùng `article.author`, trang bài viết dùng `article.user.name` trước. Hai nơi có thể hiện tên khác nhau. Chủ ý hay không? Cần lead.

Cập nhật tài liệu này khi đổi tham số, tỉ lệ ảnh, hoặc thêm nơi gọi.
