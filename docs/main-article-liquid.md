# main-article.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-article.liquid`
Liên quan: [article-comments-liquid.md](article-comments-liquid.md) · [rich-text-liquid.md](rich-text-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [main-blog-liquid.md](main-blog-liquid.md) · `docs/tasks/blog-article.md`

Section của trang bài viết (PRD-32): tiêu đề, ngày, ảnh tràn ngang, nội dung, tác giả, hàng Prev / về blog / Next, bình luận, JSON-LD (dữ liệu cho máy tìm kiếm). `templates/article.json` chỉ chứa section này. Viết tay, không có file JS.

## 0. Trước khi sửa tay
- Nguồn là file. Ghi chú CSS ở khối `{% comment %}` trước `{% stylesheet %}`.
- **Đừng "sửa lại cho đúng tên"** đoạn gán `previous_article` / `next_article` (mục 1.1).
- **Đừng đổi JSON-LD sang filter `structured_data`** (mục 1.2).

## 1. Quyết định

### 1.1 Prev là bài mới hơn, quyết bằng ngày đăng
- **Vấn đề.** Tài liệu Shopify ghi `blog.previous_article` là bài mới hơn; đo trên cửa hàng 2026-12-27 thì ngược.
- **Giải pháp.** Gán thử `previous_article = blog.next_article`, `next_article = blog.previous_article`, rồi so `published_at`; sai chiều thì đổi lại.
- **Ưu.** Đúng dù Shopify trả chiều nào (đã thử tĩnh cả hai).
- **Nhược.** Code đọc ngược trực giác. Bài cùng giây đăng giữ thứ tự cửa hàng trả.
- **Cách khác.** Tin tên biến hoặc đảo cứng: hỏng khi Shopify khác tài liệu hoặc sửa lỗi.

Bài đầu hoặc cuối: không in link phía đó; link lưới vẫn ở giữa (mẫu video thì vòng về "First", kế hoạch chọn không in).

### 1.2 JSON-LD tự viết (người dùng "Đồng ý", 2026-12-27)
- **Vấn đề.** `structured_data` ghi `datePublished` là ngày **tạo** bài, sai với bài hẹn giờ hoặc lùi ngày.
- **Giải pháp.** Tự viết `@type` `Article`: `headline`, `datePublished`, `dateModified`, `author`, `image`, `publisher`, `mainEntityOfPage`.
- **Ưu.** Ngày đúng. **Nhược.** Tự bảo trì; Shopify thêm trường mới thì không tự có.
- **Cách khác.** Dùng filter: loại vì ngày sai.

| Chi tiết | Lý do |
|---|---|
| `dateModified` chỉ lấy `updated_at` khi muộn hơn `published_at` | bài hẹn giờ được sửa trước khi lên sóng |
| `author.url` = `article.user.homepage` chỉ khi bắt đầu `http://` hoặc `https://` | người viết gõ tay, chặn `javascript:` |
| Mọi giá trị qua `json`; cả khối thay `<` bằng `\u003c` | tiêu đề chứa `</script>` không đóng được script |
| Dấu `\` lấy từ filter `json` (`escaped_lt`) | các trình phân tích Liquid xử lý `\` trong chuỗi khác nhau |
| Khóa bắt buộc đặt cuối | thiếu khóa tùy chọn không để lại dấu phẩy thừa |
| Không có `description` | Google không khuyến nghị cho Article, và chữ bị dính |

### 1.3 Ảnh đầu bài
`sizes: '100vw'`, không cắt, `widths` 360–2880. `image-loading` cho `high`, `eager` hoặc `lazy`; ảnh nội dung do `rich-text` lo (lớp `sn-rich-text--large`), section không sửa được ảnh merchant dán vào.

## 2. Setting

| `id` | Chỉnh gì | Mặc định | Hiệu lực |
|---|---|---|---|
| `show_date` | ngày dưới tiêu đề | **bật** | Ngay (JSON-LD vẫn ghi ngày) |
| `show_author` | tác giả cuối bài | **bật** | Ngay |
| `show_navigation` | hàng Prev, lưới, Next | **bật** | Ngay |
| `color_scheme` | màu | **`scheme-1`** | Ngay |

`enabled_on` chỉ `article`. Khóa locale `main_article`: `previous`, `next`, `navigation_label`, `back_to_blog` (tham số `title`). Không thêm `| escape` sau `t` ([main-blog-liquid.md](main-blog-liquid.md) mục 3).

## 3. Cấu trúc HTML

```
div.s-main-article
├ article > header (h1, ngày) · img · div.__column (rich-text, tác giả)
├ div.__column > nav[aria-label] · article-comments
└ script[type=application/ld+json]
```
`nav` và bình luận nằm ngoài `article` vì không thuộc nội dung bài. Tác giả: `article.user.name`, tài khoản đã mất thì `article.author`; không có ảnh thì icon `account`; ảnh `alt=""` vì tên đứng ngay cạnh.

## 4. CSS (tầng 4)

| Quy tắc | Vì sao |
|---|---|
| Cột `calc(var(--stf-container-sm) + 2 * var(--stf-layout-padding))` | chữ giữ đủ bề rộng container |
| `nav` lưới 3 cột `minmax(min-content, 1fr) auto …` | link lưới luôn ở giữa; Prev, Next không bị cắt đôi |
| `min(…, 5vw)`, `min(…, 15vw)` | chữ to trên máy hẹp không đẩy hàng ra ngoài; 15vw vẫn trên 44px từ 320px |
| Dưới `48em`, `__nav-title` ẩn kiểu `visually-hidden` | mắt chỉ thấy Prev / Next, tên link vẫn có tiêu đề bài |
| `--stf-icon-size` đặt ở `__nav-icon` | nút chỉnh công khai của `icon`, 16px |

## 5. JavaScript
Không có. Bình luận và điều hướng là HTML thường.

## 6. Khả năng truy cập
Một `h1` của theme; bình luận dùng `h2`. Nội dung merchant gõ có thể thêm `h1`. Link lưới có chữ ẩn "Back to <tên blog>". axe, tương phản scheme 1–4, 320px, chữ 200%: CHƯA KIỂM.

## 7. Hiệu năng và trạng thái kiểm (2026-12-27, cửa hàng thử, Chromium)

| Mục | Kết quả |
|---|---|
| T01b-N1; N2, N3 (bài J1, J2, J4, J5, J6) | ĐẠT; logo trong JSON-LD CHƯA KIỂM (cửa hàng không có logo) |
| T01b-P1 | ĐẠT cho ảnh theme in; ảnh merchant dán không tính |
| CLS, LCP, Perf, CSS minified | CHƯA KIỂM / chưa đo |
| Theme editor, iPhone, a11y | CHƯA KIỂM |

## 8. Trạng thái biên
Không ảnh: không khung. `published_at` trống: JSON-LD bỏ hai ngày. Không tác giả: bỏ dòng tác giả và khóa `author`.

## 9. Phạm vi ảnh hưởng
Gọi `rich-text`, `image-loading`, `icon`, `article-comments`. `reveal-on-scroll` không áp dụng cho section này (không có trong danh sách của nó).

## 10. Tự kiểm tra
1. Bài mới nhất: 0 Prev, có Next. Bài cũ nhất: 0 Next.
2. Đúng 1 `ld+json` trong `main`, `JSON.parse` được, `datePublished` bằng ngày đăng.
3. Đặt tiêu đề bài thử chứa `</script>`: trang không vỡ.
4. Đúng 1 ảnh `fetchpriority="high"` trong `main`.
5. 375px: không thấy tiêu đề bài ở Prev / Next, tên link vẫn có.

Cập nhật tài liệu này khi đổi setting, JSON-LD, hoặc Shopify đổi hành vi `previous_article`.
