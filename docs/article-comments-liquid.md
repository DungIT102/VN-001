# article-comments.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/article-comments.liquid`
Liên quan: [main-article-liquid.md](main-article-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [safe-rich-text-liquid.md](safe-rich-text-liquid.md) · `snippets/button.liquid` (doc chưa viết) · `docs/tasks/blog-article.md` (Task.01c)

Danh sách bình luận (10 mỗi trang) và form gửi bình luận kèm trạng thái lỗi, thành công. Chạy không cần JS. Viết tay, CSS trong file.

## 0. Trước khi sửa tay
- **Mọi chữ ở đây do người lạ gõ.** Thêm chỗ in mới thì phải `escape` (hoặc `escape_once`).
- Không in `comment.email`.

## 1. Tham số

| Tên | Kiểu | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `article` | article | có | bài viết |
| `blog` | blog | có | đọc `moderated?` |
| `section_id` | string | có | làm id duy nhất: `ArticleComments-<id>`, `CommentForm-<id>` |

Nơi gọi (Grep): chỉ `sections/main-article.liquid`. Blog tắt bình luận (`comments_enabled?` sai) thì không in gì.

## 2. Quyết định

### 2.1 In nội dung bình luận
- **Vấn đề.** `comment.content` có HTML từ người lạ: script, link `javascript:`, heading phá dàn mục của trang, link spam.
- **Giải pháp.** (1) đổi `<h`, `<H`, `</h`, `</H` thành `&lt;…` để heading hiện như chữ; (2) qua `safe-rich-text`; (3) thêm `rel="nofollow ugc noopener"` vào mọi `<a`. `rel` đứng trước thắng `rel` người gõ.
- **Ưu.** Giữ được định dạng cơ bản.
- **Nhược.** Bước (1) bắt cả `<hr`. Bước (3) dựa vào việc `safe-rich-text` chỉ giữ link dạng `<a ` hoặc `<a>`: **đổi snippet đó thì xem lại chỗ này**.
- **Cách khác.** `strip_html` toàn bộ: an toàn nhất nhưng mất định dạng; chỉ dùng khi vượt trần dưới đây.

### 2.2 Trần 200 dấu `<`
Lọc thẻ duyệt từng `<`, nên nội dung nhiều hơn 200 dấu chỉ in chữ (`strip_html | escape_once`). Nối thêm `~` trước khi `split` vì `split` bỏ mảnh rỗng ở cuối. Con số 200: lý do chưa được ghi nhận, cần lead.

### 2.3 Form không JS
`{% form 'new_comment', article %}`, cùng kiểu với `sections/contact-form.liquid`.

| Trạng thái | Hiện |
|---|---|
| thường | tên, email điền sẵn từ `customer` |
| lỗi | câu `error`, câu lỗi dưới từng ô (`aria-invalid`, `aria-describedby`), giữ chữ đã gõ |
| thành công | `success`, hoặc `success_moderated` khi `blog.moderated?`; ô trở về trống hoặc dữ liệu `customer` |

Khối trạng thái có `tabindex="-1" autofocus` khi có trạng thái, nên focus tới đó sau khi trang tải lại. Lỗi của trường khác ngoài `author`, `email`, `body` in trong khối này.
- **Được:** không byte JS. **Mất:** mỗi lần gửi tải lại trang; `autofocus` là thứ duy nhất đưa khách tới kết quả.

### 2.4 Phân trang có neo
`paginate article.comments by 10`, gọi `pagination` với `anchor: region_id` để link trang 2 mở ngay đầu vùng bình luận. Tham số `anchor` là mới, tùy chọn: nơi gọi không truyền thì link như cũ.

## 3. Khóa locale (`article_comments`)
`heading` (`one`, `other`, tham số `count`), `none`, `form_heading`, `name`, `email`, `message`, `submit`, `success`, `success_moderated`, `error`, `moderated_note`.

## 4. CSS

| Quy tắc | Vì sao |
|---|---|
| `scroll-margin-block-start: var(--stf-sh-height, var(--stf-size-56))` | đích link và focus không nằm dưới header dính |
| `overflow-wrap: anywhere` ở tên, nội dung | chuỗi dài không đẩy ngang trang |
| Viền ô màu `--stf-scheme-text-secondary` | `--stf-input-border` dưới 3:1 ở scheme 3, 4 (WCAG 1.4.11) |
| Lỗi: viền dày màu chữ | `--stf-status-danger` chỉ 1,57:1 ở scheme 3; viền dày còn thấy ở `forced-colors` |
| `.sn-article-comments__content :where(* + *)` | `base.css` bỏ hết margin |
| `--stf-sn-button-min-height: var(--stf-size-44)` | nút chỉnh công khai của `button`, vùng chạm 44px |
| Form 2 cột từ `48em` | tên, email cạnh nhau |

## 5. Trạng thái kiểm (2026-12-27)

| Phần | Kết quả |
|---|---|
| Rà bảo mật tĩnh | 0 P0, 0 P1 (chung đợt; P2 xem task) |
| T01c-N1…N4, gửi thật trên cửa hàng | CHƯA KIỂM |
| Ô tên có `&` không thành `&amp;amp;` | CHƯA KIỂM |
| axe, focus sau gửi, tương phản đo thật, CLS, CSS minified | CHƯA KIỂM / chưa đo |

`127.0.0.1` bị captcha chặn: gửi thử qua tên miền myshopify.

## 6. Tự kiểm tra
1. Blog tắt bình luận: 0 phần tử `.sn-article-comments`.
2. 11 bình luận: trang 1 có 10, trang 2 có 1; link trang 2 kết thúc bằng `#ArticleComments-<id>`.
3. Đặt `novalidate`, gửi thiếu tên: có câu lỗi dưới ô tên, hai ô kia giữ chữ.
4. Gửi `<a href="javascript:alert(1)">x</a>` và `<script>`: 0 link `javascript:`, 0 hộp thoại.
5. Bật chờ duyệt: hiện câu `success_moderated`.

Cập nhật tài liệu này khi đổi `safe-rich-text`, số bình luận mỗi trang, hoặc khóa locale.
