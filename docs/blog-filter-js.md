# blog-filter.js — lý do, giải pháp, ưu nhược điểm

File: `assets/blog-filter.js`
Liên quan: [main-blog-liquid.md](main-blog-liquid.md) · [collection-facets-update-js.md](collection-facets-update-js.md) · `docs/tasks/blog-article.md` (Task.03)

Custom element `<blog-filter>`: lọc bài mới hoặc cũ ngay trên trang blog, View more, và hiện lại bộ lọc khi Back. ES module viết tay, chỉ nạp khi có hàng nút. Không import gì. Lý do chọn "lọc" thay "sắp xếp": [main-blog-liquid.md](main-blog-liquid.md) mục 1.1.

## 0. Trước khi sửa tay
- **`PAGE_SIZE = 6` phải bằng số trong `paginate blog.articles by 6`.**
- Thẻ bài là bản chép của HTML máy chủ (`importNode`). JS không dựng markup, không dùng `innerHTML`.
- Kích thước (lead đo 2026-12-27): raw 14.295 B, minified 7.200 B, gzip 2.837 B.

## 1. Giao diện

| Loại | Tên |
|---|---|
| Thẻ | `blog-filter` |
| Thuộc tính đọc | `data-section-id`, `data-page`, `data-pages`, `data-cutoff` |
| Phần con bắt buộc (`REQUIRED`) | `data-blog-filter-` + `error`, `status`, `results`, `server`, `list`, `empty`, `pagination`, `more`. Thiếu một thì không làm gì |
| Nút | `data-blog-filter-button="newest"` hoặc `"oldest"` |
| Câu đọc | `data-label-newest`, `-oldest`, `-all`, `-error` trên `status` |
| Bài | `li[data-article-id][data-published-at]` |
| Biến CSS ghi ra | `--stf-local-s-main-blog-results-hold` |
| Sự kiện phát | không có |
| Sự kiện nghe | `click` (element); `click`, `submit`, `pagehide`, `pageshow`, `resize` (window) |

Hằng số: `PAGE_SIZE` 6 · `MAX_REQUESTS` 2 · `FETCH_TIMEOUT_MS` 10000 · `ANNOUNCE_DELAY_MS` 100 · `STATE_KEY` `'blogFilter'`.

## 2. Vòng đời
`connectedCallback` gom phần con, tạo `AbortController` cho listener, lần đầu gọi `start()`. `disconnectedCallback` gỡ listener và `stop()` (hủy request, hủy hẹn giờ). Gắn lại (theme editor dời section) khi đang chờ thì chạy lại `job` cũ.

```
bấm nút ─ toggle ─┬ đang chọn → showAll (0 request)
                  └ run → begin → collect → fetchPage
                                    └ draw → save → finish
                          lỗi → fail
```
`view` = `{filter, shown}` đang hiện. `job` = `{filter, count, kind}` đang tải, `kind` là `filter`, `more` hoặc `restore`.

## 3. Cách đọc trang (`collect`)
- **Vấn đề.** Blog luôn mới nhất trước và Liquid chỉ cho một trang mỗi lần.
- **Giải pháp.** Newest đọc từ trang 1 xuôi xuống, dừng ở bài cũ đầu tiên. Oldest đọc từ trang cuối (`data-pages`) ngược lên, mỗi trang đảo ngược, dừng ở bài mới đầu tiên. Trang hiện tại lấy từ DOM; trang đã tải được nhớ trong `this.pages`. `found` là `Map` theo id để bài không lặp khi có bài mới đăng đẩy bài sang trang sau.
- **Ưu.** Ví dụ 7 bài, 4 mới: Newest 0 request, Oldest 1 request.
- **Nhược.** Một lần bấm có thể ra ít hơn 6 bài khi hết lượt request; View more lấy tiếp.
- **Cách khác:** đảo các bài đang hiện: sai khi có từ 2 trang (kế hoạch mục 2, cách C).

**Giới hạn mỗi lần bấm:** tối đa 2 trang **có bài**. Trang rỗng (blog vừa bớt bài) không tính (lead chốt 27-12): nếu tính, khách có thể thấy "không có bài khớp" trong khi có. Đổi lại, request tối đa là 2 cộng số trang rỗng, chặn bởi số trang và hạn 10 giây chung. `restore` được `ceil(count / 6) + 1`.

`fetchPage` gọi URL hiện tại thêm `page` và `section_id` (Section Rendering API của Shopify), giữ `view` và `/tagged/`.

| Phản hồi | Coi là |
|---|---|
| không 2xx, mất mạng, quá 10 giây | lỗi |
| 200, 0 bài, **thiếu** `[data-blog-filter-server]` | lỗi (không phải thứ đã xin) |
| 200, 0 bài, **còn** phần tử đó | trang rỗng, đọc tiếp |

Trang đã qua số cuối trả 200, có phần tử, 0 `li` (đo trên cửa hàng). Ngoại lệ đang nợ: [main-blog-liquid.md](main-blog-liquid.md) mục 6.

## 4. Khi lỗi, rời trang, Back

### 4.1 Lỗi
Danh sách giữ nguyên, `aria-pressed` về bộ lọc đang hiện, câu `filter_error` hiện và được đọc. Không tự thử lại. Lỗi khi `restore`: im lặng, hiện mọi bài.

### 4.2 Rời trang giữa chừng
Safari và Firefox hủy `fetch` ngay khi điều hướng bắt đầu, trước `pagehide`. `leavesPage` đoán từ click hoặc submit (nghe trên `window`, sau khi người khác đã có dịp `preventDefault`) để `fail` không báo lỗi giả. **Nợ P2-5:** link bị coi là rời trang nhưng thực ra không rời, trong lúc đang chờ, thì lỗi sau đó có thể không được báo.

### 4.3 `history.state`
- `save` ghi `history.state.blogFilter[sectionId] = {filter, shown}` bằng `replaceState`, giữ khóa khác; URL không đổi. Lỗi `replaceState` bị bỏ qua.
- `restore` chỉ chạy khi điều hướng là `back_forward` (hoặc `pageshow` từ bfcache chưa có bộ lọc). Trường hợp khác `save` xóa khóa.
- **Kiểm dữ liệu (SEC-07):** `history.state` script nào cũng ghi được. Chỉ nhận `newest` / `oldest` và `shown` là số nguyên từ 0 đến `data-pages × 6`. Số 0 hợp lệ (kết quả lọc rỗng).
- **Nợ (lead chọn A):** blog bớt hẳn một trang giữa lúc lọc và lúc Back thì `shown` vượt trần, bỏ lọc, hiện mọi bài.

## 5. Vẽ, focus, chiều cao, vùng live
- Bản chép gỡ `hidden`, nên bài nổi bật **có** trong danh sách lọc.
- Lọc thì ẩn danh sách máy chủ và phân trang; bỏ lọc đổi lại, không request.
- `holdHeight` đặt `min-height` cho vùng kết quả trước mỗi thao tác, để danh sách ngắn hơn không kéo trang lên. Rộng cửa sổ đổi thì bỏ; chỉ cao đổi (thanh địa chỉ điện thoại) thì giữ.
- View more: focus nút trước khi tải (Safari không focus nút khi bấm); xong, focus link bài mới đầu tiên nếu khách chưa đi nơi khác. Đang chờ dùng `aria-disabled`, không `disabled` để không mất focus.
- Lọc: focus ở lại nút. Nếu phần tử đang focus biến mất, tìm cùng bài, không có thì về nút lọc.
- Vùng live: xóa rồi ghi sau 100 ms. Lọc, bỏ lọc, rỗng, lỗi có đọc; View more và Back không.

## 6. Trạng thái kiểm (2026-12-27)

| Phần | Kết quả |
|---|---|
| Trang tĩnh Chromium, Firefox, WebKit | lượt 19:02 failed=0 |
| Rà code | 19:04: 0 P0, 0 P1 |
| T03b trên cửa hàng, T01a/T07 a11y, Perf, theme editor, iPhone (Back, xoay máy) | CHƯA KIỂM |

## 7. Tự kiểm tra (7 bài, 4 mới, N = 30)
1. Newest: 4 bài, 0 request.
2. Oldest: 3 bài cũ nhất trước, 1 request; bấm lại Oldest: mọi bài, 0 request.
3. Chặn mạng rồi bấm: danh sách không đổi, hiện câu lỗi, đọc 1 lần.
4. N = 365, Newest, View more (7 thẻ), mở bài, Back: còn Newest, 7 thẻ.
5. Sửa `history.state.blogFilter` thành `shown: -1` rồi tải trang qua Back: hiện mọi bài.

Cập nhật tài liệu này khi đổi hằng số, `data-blog-filter-*`, hoặc hợp đồng request.
