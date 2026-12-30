# main-blog.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/main-blog.liquid`
Liên quan: [article-card-liquid.md](article-card-liquid.md) · [blog-filter-js.md](blog-filter-js.md) · [main-article-liquid.md](main-article-liquid.md) · [pagination-liquid.md](pagination-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · `snippets/button.liquid` (doc chưa viết) · `docs/tasks/blog-article.md` · `docs/plans/blog-password-gift-card.md`

Section của trang blog (PRD-32): tiêu đề, bài nổi bật, hàng nút Newest / Oldest, lưới 6 bài mỗi trang, phân trang. `templates/blog.json` chỉ chứa section này. Viết tay. Máy chủ in mọi thứ; JS chỉ lo phần lọc. **Chưa commit** (2026-12-27).

## 0. Trước khi sửa tay
- Nguồn là file, không có generator. Ghi chú CSS ở khối `{% comment %}` ngay trước `{% stylesheet %}`.
- **Số 6 trong `paginate blog.articles by 6` phải khớp `PAGE_SIZE` trong `assets/blog-filter.js`.** Lệch thì View more và phần khôi phục khi Back tính sai, không báo lỗi.

## 1. Quyết định

### 1.1 Newest / Oldest là lọc theo tuổi bài, không phải sắp xếp
- **Vấn đề.** Mẫu có hàng Oldest / Newest. Đo trên cửa hàng (Task.00, 2026-12-27): `sort_by` không đổi thứ tự blog, luôn mới nhất trước.
- **Giải pháp.** Người dùng chốt: Newest = bài đăng trong N ngày, Oldest = bài cũ hơn N ngày (`new_post_days`). `cutoff` = giờ hiện tại trừ N × 86400 giây; `published_at >= cutoff` là mới. Máy chủ in số này ở `data-cutoff`, JS dùng đúng số đó, không dùng giờ máy khách.
- **Ưu.** Đúng trên toàn blog, không chỉ trang đang xem.
- **Nhược.** Cần JS. `now` có thể cũ do cache của Shopify (thời hạn chưa tra được, đã chấp nhận). Nhãn nghe như sắp xếp nhưng hành vi là lọc.
- **Cách khác đã cân nhắc** (kế hoạch mục 2, khi còn định sắp xếp):

| Cách | Được | Mất | Kết quả |
|---|---|---|---|
| A. `?sort_by` | JS ít | Shopify không làm theo | loại sau Task.00 |
| B. Đọc từ trang cuối | Đúng toàn blog | JS nhiều hơn | cách đọc này còn dùng cho Oldest |
| C. Đảo các bài đang hiện | Dễ nhất | Sai khi có từ 2 trang | loại |

### 1.2 Khi nào in hàng nút
`has_filter` đúng khi `paginate.items > 1` **và** bài mới nhất còn mới. Không đúng thì không in nút, `<blog-filter>` và thẻ script.
- Từ trang 2 bài đầu trang không phải bài mới nhất, nên `reference_article = blogs[blog.handle].articles.first` được lấy **trước** `paginate`.
- Trang 1 đổi sang `blog.articles.first`, để URL `/tagged/` chỉ có bài cũ không hiện nút. Từ trang 2 của `/tagged/` vẫn xét cả blog, Newest có thể rỗng (lead chấp nhận).

### 1.3 Bài nổi bật
Chỉ ở trang 1, không tag, `show_featured` bật. Lấy `featured_article`; nếu trống, bị ẩn, hoặc thuộc blog khác (so phần đầu của `handle`) thì lấy `blog.articles.first`. Bản của bài đó trong lưới vẫn in, kèm `hidden`.
- **Được:** danh sách giữ đủ bài của trang, để JS đọc và hiện lại khi lọc.
- **Mất:** HTML có một thẻ lặp; lưới trang 1 chỉ hiện 5 ô.

### 1.4 Một ảnh `high` duy nhất
`image-loading` trả `high`, `eager` hoặc `lazy` theo vị trí section. Có ảnh nổi bật thì nó nhận giá trị đó, lưới `lazy`. Không có thì ảnh đầu trong 3 thẻ đầu nhận, hai thẻ sau xuống `eager`. Thẻ từ hàng 2 luôn `lazy`.

## 2. Setting

| `id` | Chỉnh gì | Giá trị (mặc định đậm) | Hiệu lực |
|---|---|---|---|
| `show_featured` | khung bài nổi bật | **bật** | Ngay |
| `featured_article` | ghim bài | **trống** | Ngay |
| `show_date` | ngày trên thẻ | **bật** | Ngay |
| `show_author` | tác giả trên thẻ | **tắt** | Ngay |
| `show_excerpt` | trích đoạn | **bật** | Ngay |
| `new_post_days` | tuổi "bài mới" | 5–365, bước 5, **30** | Ngay |
| `color_scheme` | màu | **`scheme-1`** | Ngay |

`enabled_on` chỉ `blog`. Preset chỉ có `name`.

## 3. Cấu trúc và `data-*`

```
div.s-main-blog > div.s-main-blog__inner > h1
├ div.s-main-blog__featured (article-card, layout featured)
└ blog-filter [data-section-id data-page data-pages data-cutoff]
  ├ div[role=group] > button[data-blog-filter-button="newest|oldest"][aria-pressed]
  ├ p[data-blog-filter-error]
  ├ p[role=status][data-blog-filter-status][data-label-newest|oldest|all|error]
  └ div[data-blog-filter-results]
    ├ ul[data-blog-filter-server] > li[data-article-id][data-published-at]
    ├ ul[data-blog-filter-list][hidden]
    ├ p[data-blog-filter-empty][hidden]
    ├ div[data-blog-filter-pagination]
    └ button[data-blog-filter-more][hidden]
```
`data-published-at` đặt ở `li` vì `datetime` của thẻ mất khi tắt `show_date`.

Khóa locale `main_blog`: `empty`, `filter_label`, `newest`, `oldest`, `filtered_newest`, `filtered_oldest`, `filtered_all`, `filter_empty`, `filter_error`, `view_more`. **Đừng thêm `| escape` sau `| t`**: `t` đã tự escape, thêm nữa thì khách thấy `Couldn&#39;t` (bài học L4).

## 4. CSS (tầng 4, trong file)

| Quy tắc | Vì sao |
|---|---|
| Hàng nút `display: none`, hiện trong `@media (scripting: enabled)` | Tắt JS thì nút vô dụng |
| `blog-filter:not(:defined)` thì nút `visibility: hidden` | Script chưa chạy: không thấy, không focus, vẫn giữ chỗ |
| `.s-main-blog__filter-error` `min-height: 1lh` | Câu lỗi hiện không đẩy danh sách |
| Nút đang chọn gạch chân và đậm màu | Không chỉ khác màu |
| `[data-blog-filter-results]` `min-height: var(--stf-local-s-main-blog-results-hold)` | JS đặt biến; chưa đặt thì về `auto` |
| Thanh chạy `::after` khi chờ, không làm mờ | Chữ phụ scheme nâu chỉ 4,63:1 |
| Lưới `minmax(0, 1fr)`, 3 cột từ `48em` | Nội dung dài không đẩy rộng cột |

Biến công khai đặt tại đây: `--stf-sn-button-min-height: var(--stf-size-44)` cho nút View more.

## 5. JavaScript
Xem [blog-filter-js.md](blog-filter-js.md). Tắt JS: blog bình thường có phân trang.

## 6. Trạng thái biên

| Trạng thái | Hiện gì |
|---|---|
| 0 bài | câu `empty`, không nút, không phân trang |
| 1 bài | bài nổi bật (nếu bật), không nút |
| Không bài nào còn mới | không nút |
| Bài không ảnh | thẻ không có khung ảnh |

**Nợ đã nhận (P2).** Nhánh không lọc in `<ul>` không có `data-blog-filter-server`. Nếu sau khi khách mở trang, blog mất hết bài mới hoặc còn 1 bài, JS có thể gặp phải phản hồi của một trang đã quá cuối (0 bài, thiếu thuộc tính) và báo lỗi; tải lại là đúng. Sẽ thêm thuộc tính ở lượt sửa kế tiếp của file.

## 7. Trạng thái kiểm (2026-12-27, cửa hàng thử, Chromium)

| Mã | Kết quả |
|---|---|
| T01a-N1, P1; T03a-N4, N5 | ĐẠT |
| T01a-N2, N3; T03a-N1, N3 | ĐẠT, trừ các vế phải ẩn bài: CHƯA KIỂM |
| T03a-N2; a11y (AA); Lighthouse Perf; theme editor; iPhone | CHƯA KIỂM |

Lượt sửa 19:02 (bỏ `| escape`) sau lượt đo này, mới kiểm trên bản dựng tĩnh. CSS 1.973 B minified (lead ghi ở task).

## 8. Tự kiểm tra
1. `/blogs/<handle>` 7 bài: trang 1 hiện 6 bài (1 nổi bật + 5), trang 2 hiện 1.
2. Đếm `fetchpriority="high"` trong `main`: đúng 1.
3. N = 30, bài mới nhất 29,5 ngày: 2 nút. 30,5 ngày: 0 nút, 0 script `blog-filter.js`.
4. Tắt JS: 0 nút hiện, phân trang chạy.
5. Đổi số 6 ở `paginate`: đổi cả `PAGE_SIZE`.
6. Rộng 320px: 0 cuộn ngang.

Cập nhật tài liệu này khi đổi setting, `data-blog-filter-*`, số bài mỗi trang, hoặc khi nợ P2 được sửa.
