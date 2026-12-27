# pagination.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/pagination.liquid`
Liên quan: [main-list-collections-liquid.md](main-list-collections-liquid.md) · [main-search-liquid.md](main-search-liquid.md) · [base-css.md](base-css.md) · [css-variables-liquid.md](css-variables-liquid.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · [main-blog-liquid.md](main-blog-liquid.md) · [article-comments-liquid.md](article-comments-liquid.md)

Snippet dùng chung render phân trang có số trang và nút Trước/Sau cho một khối `{% paginate %}`. Viết tay, CSS tầng 3 nằm trong chính file. PRD-13 là nơi dùng đầu tiên; sau đó thêm collection, blog và bình luận bài viết (mục 2).

## 0. Trước khi sửa tay
Nguồn sự thật: file thật. **`main-search` có phân trang riêng** (khóa `main_search.*`), không dùng snippet này (Grep 2026-12-27: nơi gọi ở mục 2).

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `paginate` | object | có | — | đối tượng `paginate` trong `{% paginate %}`; **phải gọi bên trong khối đó** |
| `anchor` | string | không | trống | id của một phần tử trên trang (không kèm `#`). Snippet thêm `#<anchor>` vào mọi link trang để trang mới mở đúng chỗ đó. Chỉ `article-comments` truyền |

Đầu ra: `<nav class="pagination">` hoặc không gì cả khi `paginate.pages <= 1`.

## 2. Nơi gọi (Grep 2026-12-09)
Grep 2026-12-27:

| Nơi gọi | Truyền `anchor` |
|---|---|
| `sections/main-list-collections.liquid` | không |
| `sections/main-collection.liquid` | không |
| `sections/main-blog.liquid` (2 chỗ: trong `blog-filter` và khi không có nút lọc) | không |
| `snippets/article-comments.liquid` | `anchor: region_id` (`ArticleComments-` + id section) |

Ví dụ gọi thật: `{%- render 'pagination', paginate: paginate, anchor: region_id -%}`.

## 3. Hợp đồng markup
| Phần tử | Chi tiết |
|---|---|
| `nav.pagination` | `aria-label` = `pagination.label` |
| `ul.pagination__list[role=list]` | mỗi mục `li.pagination__item` |
| Trước/Sau | `a.pagination__link--previous` / `--next`, `aria-label` = `pagination.previous` / `pagination.next`, icon `chevron-left` |
| Số trang | `a.pagination__link.body-sm`, chữ ẩn "Page " (`visually-hidden`, khóa `pagination.page`) + số |
| Trang hiện tại | `span.pagination__link--current[aria-current="page"]` (không phải link) |
| Dấu "…" | `span.pagination__gap[aria-hidden]` |

## 4. Quyết định
### 4.1 Chỉ có icon `chevron-left`, lật bằng CSS
- **Vấn đề.** `assets/` chỉ có `chevron-left.svg` (Grep `chevron*`: left, down, up; không có right).
- **Giải pháp.** Next dùng cùng icon + class `pagination__icon--next` với `transform: scaleX(-1)`; RTL đảo lại (`:dir(rtl)`).
- **Được:** không thêm file svg. **Mất:** phụ thuộc CSS; thêm `chevron-right.svg` sau này thì phải bỏ luật lật.
- **Bẫy:** icon `aria-hidden` do snippet `icon`; tên truy cập nằm ở `aria-label` của link.

### 4.2 Trang hiện tại là `span`, không phải link
`aria-current="page"` trên phần tử không click được; chữ ẩn "Page" đọc "Page 2, current page".

### 4.3 Tên khóa riêng `pagination.*`
**Cách khác đã cân nhắc:** dùng chung khóa `main_search.*`: loại vì tên khóa gắn trang search (`pagination_label` "Search results pages"). Lý do quyết định chính thức chưa ghi trong Biên bản, cần hỏi chủ dự án.

### 4.4 Tham số `anchor`
- **Vấn đề.** Bình luận nằm dưới bài viết. Link trang không có `#...` thì trang mới mở ở đầu trang, người đọc phải cuộn lại. Đây là hệ quả của cách trình duyệt mở URL; lý do quyết định chính thức chưa được ghi nhận ngoài `{% doc %}` của snippet.
- **Giải pháp.** `anchor | escape | prepend: '#'` thành `anchor_fragment`, nối sau `paginate.previous.url`, `part.url` và `paginate.next.url`. Không truyền thì chuỗi rỗng, link như cũ.
- **Được:** không cần JS. **Mất:** nơi gọi phải đặt đúng `id` đó lên một phần tử; **sai id không báo lỗi**, trang chỉ mở ở đầu.

## 5. CSS (tầng 3)
| Quy tắc | Token |
|---|---|
| ô link: tối thiểu 40×40 | `--stf-size-40` |
| khoảng cách, lề trên | `--stf-space-8`, `--stf-space-56` |
| viền Trước/Sau | `--stf-input-border` (đo 3,32:1) |
| trang hiện tại | `--stf-button-primary-bg` / `--stf-button-primary-text`, `--stf-fw-bold` |
| icon | `--stf-icon-size: var(--stf-size-14)` |
| `forced-colors: active` | `Highlight`/`HighlightText` + `forced-color-adjust: none` |

CSS 1037 B minified (số cũ, lượt 2026-12-27 không đo lại). **Lưu ý:** ô 40px < 44 khuyến nghị (đạt ≥ 24; P2 dời); `color: inherit` ghi đè màu link của base.css.

## 6. Đã kiểm
Chromium: `?view=qa` 1×3 → 4 trang; trang 1 không Trước, trang 4 không Sau; axe 0; forced-colors thấy trang hiện tại. NVDA/VoiceOver: **CHỜ NGƯỜI**.

## 7. Phạm vi ảnh hưởng
R3 (4 file gọi, mục 2). Đổi tham số/class/khóa `pagination.*` → kiểm lại `/collections`, trang collection, trang blog và bài viết có hơn 10 bình luận.

## 8. Tự kiểm tra
1. `theme check --path .` 0 error (`TranslationKeyExists` cho `pagination.*`).
2. 12 collection, 3 thẻ/trang → nav 4 trang; `/collections?page=2` có Trước và Sau.
3. `/collections?page=4` không có Sau; trang 1 không có Trước.
4. 1 trang → không có `nav.pagination` trong HTML.
5. Trang hiện tại có `aria-current="page"`; ô đo 40×40 px.
6. Bài viết có 11 bình luận trở lên → link trang 2 kết thúc bằng `#ArticleComments-<id section>` (CHƯA KIỂM trên trang thật).

Cập nhật tài liệu này khi: thêm hoặc bỏ nơi gọi, đổi tham số, thêm `chevron-right.svg`, hoặc đổi khóa `pagination.*`.
