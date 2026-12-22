# sticky-buy.js — lý do, giải pháp, ưu nhược điểm

File: `assets/sticky-buy.js`
Liên quan: [sticky-buy-liquid.md](sticky-buy-liquid.md) · [main-product-js.md](main-product-js.md) · [_product-buy-buttons-liquid.md](_product-buy-buttons-liquid.md) · task `docs/tasks/product-page-plus-d.md` (T03b, mục 3.3) · báo cáo `docs/reports/product-page-plus-d.md`

Custom element `<sticky-buy>` (PRD-19d), viết tay. Nó quyết định LÚC NÀO thanh mua dính hiện, và đưa khách từ thanh về phần chọn biến thể hoặc form "Notify me". Nó chỉ ghi trạng thái; giao diện và chuyển động do CSS của [snippet](sticky-buy-liquid.md) lo.

**Trách nhiệm duy nhất:** hành vi của thanh mua dính.

## 0. Trước khi sửa tay
Code là nguồn sự thật. File đọc DOM của file khác qua các selector sau; đổi tên ở đó thì phải sửa ở đây, nếu không thì **không báo lỗi, chỉ không chạy**.

| Hằng | Selector | Chủ sở hữu |
|---|---|---|
| `ROOT` | `[data-main-product]` | `sections/main-product.liquid` |
| `BUY_REGION` | `[data-product-region="buy"]` | `_product-buy-buttons` |
| `PICKER_INPUT` | `[data-product-region="picker"] input[data-option-input]` | picker, `variant-options` |
| `STICKY_HEADER` | `site-header[data-sticky]` | `sections/site-header.liquid` |

## 1. Giao diện
| Loại | Tên | Chi tiết |
|---|---|---|
| Thẻ | `sticky-buy` | đăng ký sau khi kiểm `customElements.get` |
| Ghi | `data-visible` | trên chính thẻ |
| Đọc | `data-sticky-options` | nút chọn biến thể |
| Đọc | `data-notify-target` | id form Notify hoặc khung kết quả |
| Sự kiện nhận | `click` (trên thẻ) | ủy quyền, sống qua lần thay vùng |
| | `product-form:variant-change` (trên root) | quan sát lại vùng `buy` |
| | `shopify:section:load` (trên `document`) | đo lại header |
| Sự kiện phát | không | |
| Phương thức | `static showLastPassed()` | chỉ dùng nội bộ |

Nạp: thẻ `<script type="module">` trong `sticky-buy.liquid`. Tắt `show_sticky_bar` thì không có thẻ, không tải.

## 2. Quyết định
### 2.1 `IntersectionObserver` trên vùng mua
- **Vấn đề.** Thanh chỉ hiện khi khách đã cuộn QUA nút mua. Lúc mới tải, nút mua còn ở dưới màn hình thì không hiện.
- **Giải pháp.** Quan sát vùng `buy` cùng section. Hết giao thì `isPast = true`. Mép trên bị co lại đúng chiều cao header dính (`rootMargin` đỉnh âm). Mép đáy nới `1000000px` để "còn ở dưới" cũng tính là giao; nên không giao chỉ còn một nghĩa: đã trôi hết lên trên.
- **Ưu.** Không nghe `scroll`, không đọc layout khi cuộn.
- **Nhược.** Tốn một file JS. **Bỏ số đáy lớn thì hỏng:** thanh hiện ngay lúc tải, và phím End nhảy qua vùng `buy` không làm `isIntersecting` đổi nên observer im lặng.
- **Cách khác** (task mục 3.3):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Observer (chọn) | chạy ở mọi trình duyệt | một file JS nhỏ | Có |
| CSS `animation-timeline: view()` | 0 JS | chưa có ở mọi trình duyệt | Không |

`root: document` được ghi rõ vì với root ngầm định, iframe khác nguồn (theme editor) bỏ qua `rootMargin` (chú thích trong code).

### 2.2 Chiều cao header lấy từ `ResizeObserver`
- **Vấn đề.** Vùng mua nằm sau header dính coi như đã khuất, nhưng đọc `offsetHeight` lúc tải gây tính layout sớm.
- **Giải pháp.** `ResizeObserver` báo một lần khi bắt đầu quan sát và mỗi khi header đổi cỡ; lúc đó mới đọc `offsetHeight` rồi tạo lại observer vùng mua. Không có header dính thì quan sát luôn với 0.
- **Ưu.** Đúng khi header đổi chiều cao hay được editor vẽ lại (`shopify:section:load`).
- **Nhược.** Observer bị tạo lại mỗi lần header đổi cỡ. Theo code, header đang tự ẩn khi cuộn vẫn được tính đủ chiều cao (chưa đo ảnh hưởng).

### 2.3 Nhiều section: chỉ một thanh
`showLastPassed()` gắn `data-visible` cho thanh CUỐI (thấp nhất trong trang) có `isPast`, gỡ ở các thanh khác. Nếu không, hai thanh `fixed` chồng lên nhau.

### 2.4 Nút chọn và "Notify me"
| Bấm | Việc |
|---|---|
| Nút chọn | focus ô đang chọn còn bật; không có (tổ hợp không tồn tại thì ô đó `disabled`) thì ô bật đầu tiên; cuộn nhãn ô vào giữa |
| Notify me, đích nằm trong `<details>` | mở `<details>`, focus `input[type="email"]` |
| Notify me, không có `<details>` (vừa gửi xong) | focus chính phần tử mang id (khung kết quả) |

`focusInView` gọi `focus({ preventScroll: true })` trước rồi `scrollIntoView({ block: 'center' })` không kèm `behavior`, để CSS quyết định chuyển động và để phần tử không nằm dưới header hay thanh. File cố ý không đọc class `.notify-form__*`: chỉ dùng id, `closest('details')` và loại ô.

Nút "Add to cart" không cần JS ở đây: nó là `submit` của form gốc.

## 3. Vòng đời và dọn dẹp
| Lúc | Làm |
|---|---|
| `connectedCallback` | không có `[data-main-product]` thì thoát; tạo `AbortController`; gắn 3 listener; `watchHeader()` |
| Đổi biến thể | [main-product.js](main-product-js.md) thay vùng `sticky`, thẻ `<sticky-buy>` còn nguyên; vùng `buy` là node mới nên `watchBuyRegion()` quan sát lại |
| `disconnectedCallback` | `abort()`, `disconnect()` hai observer, `isPast = false`, gọi `showLastPassed()` để thanh khác nhận lượt |

Theme editor: section nạp lại thì thẻ cũ tự dọn, thẻ mới tự chạy. Kiểm trong editor: **CHỜ NGƯỜI**.

## 4. Byte và kết quả đo
| Số | Điều kiện |
|---|---|
| 4.207 B raw, 1.715 B gzip | `wc -c`, `gzip -c` trên file nguồn |
| 1.696 B gzip khi phục vụ; 982 B min+gzip | báo cáo T03b-P1 |
| Thêm đúng 1 file JS theme | T03b-P1, có thanh so với tắt thanh |

- Ca `focus` và `bar` của `prd19d-action.cjs`: FAIL=0 (Fd và Fdgrid, 375×667 và 1440×500; sau vòng sửa 1). WebKit và Firefox 375 ẩn/hiện đúng.
- Báo cáo ghi một lần trình duyệt bị sập (renderer crash) trước đó, không tái hiện, nguyên nhân chưa rõ.
- **CHỜ NGƯỜI:** iPhone thật, NVDA/VoiceOver, theme editor (T07-A2).

## 5. Tự kiểm tra
1. Mở trang sản phẩm, chờ 5 s ở đầu trang: 0 thẻ có `data-visible`.
2. Cuộn qua vùng mua: có `data-visible`. Nhấn End từ đầu trang: cũng có.
3. Cuộn lại tới khi thấy ≥ 1px vùng mua dưới header: mất `data-visible`.
4. Đổi biến thể rồi lặp bước 2 và 3: kết quả như cũ.
5. Bấm nút chọn: ô radio đang chọn có focus, thấy trọn.
6. Biến thể hết hàng, bấm "Notify me": `<details>` mở, ô email có focus, 0 request POST.
7. Gõ Tab hết trang khi thanh hiện: không phần tử focus nào bị thanh che hết.
8. `node tools/qa/prd19d-action.cjs bar` và `focus`: FAIL=0.

Cập nhật tài liệu này khi: đổi một trong bốn selector ở mục 0, đổi tên sự kiện `product-form:variant-change`, đổi điều kiện hiện thanh hoặc cách mở form Notify.

## Câu hỏi mở
- T03b-N1, N2, N4: `prd19d-action.cjs bar`, `barvariant`, `barnotify` FAIL=0 (chạy lại 2026-12-23 trên 5191d8d, Chromium). T03b-N3 (Add đầu tiên từ thanh) đã qua cổng lúc commit fdd8b58 nhưng số đo không được lưu.
