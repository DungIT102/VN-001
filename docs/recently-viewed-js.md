# recently-viewed.js — lý do, giải pháp, ưu nhược điểm

File: `assets/recently-viewed.js`
Liên quan: [recently-viewed-liquid.md](recently-viewed-liquid.md) · [product-recommendations-js.md](product-recommendations-js.md) · [product-tabs-js.md](product-tabs-js.md) · tasks `docs/tasks/product-page-plus-e.md`

ES module (không phải custom element), viết tay (PRD-19e). Trách nhiệm duy nhất: giữ lịch sử id sản phẩm đã xem trong trình duyệt này và lấy thẻ của chúng. Nó không biết gì về tab. Nơi nạp duy nhất: `product-recommendations.js`, bằng `import()` sau `load`, và chỉ khi setting `show_recently_viewed` bật.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- **Khóa `localStorage` là `recently-viewed`** (mảng JSON id dạng chuỗi, mới nhất trước). Đổi khóa thì dữ liệu cũ nằm lại trên máy khách và không còn được xóa khi khách từ chối.

## 1. Giao diện công khai
| Export | Tham số | Kết quả |
|---|---|---|
| `recordView(productId)` | chuỗi id | ghi vào lịch sử; bỏ qua id không phải số |
| `viewedBefore(currentId)` | id đang xem | tối đa 10 id, không có id đang xem |
| `fetchCards(searchUrl, ids, signal)` | URL nền, mảng id, `AbortSignal` | Promise mảng `<li>` theo thứ tự `ids`; reject khi lỗi mạng, HTTP lỗi, hoặc phản hồi không có section |

Sự kiện nhận: `visitorConsentCollected` trên `document`. Sự kiện phát: không.

## 2. Quyết định
### 2.1 Lịch sử nằm trong trình duyệt, tối đa 10
- **Vấn đề:** cần biết khách đã xem gì.
- **Giải pháp:** `localStorage`. Lịch sử không được gửi đi lưu ở đâu; id chỉ được ghép vào request lấy thẻ. `MAX_SHOWN = 10`, `MAX_STORED = 11` vì sản phẩm đang xem cũng được lưu nhưng không hiện. Ghi mới: id đang xem lên đầu, bỏ bản trùng.
- **Ưu:** không cần tài khoản hay máy chủ riêng.
- **Nhược:** đổi máy hay trình duyệt là không còn lịch sử.

### 2.2 Lỗi hoặc dữ liệu lạ coi như không có
- **Vấn đề:** `localStorage` có thể bị chặn, đầy, hoặc chứa dữ liệu hỏng.
- **Giải pháp:** mọi lần đọc, ghi, xóa đều trong `try`. Chỉ giữ chuỗi khớp `^\d+$` (`ID_PATTERN`) vì id đi vào câu tìm kiếm.
- **Ví dụ:** lưu `["abc","1&x=2","123"]` thì chỉ `123` được dùng.
- **Nhược:** hỏng thì im lặng, không có thông báo để dò lỗi.

### 2.3 Tôn trọng Customer Privacy API
- **Vấn đề:** store có thể cho khách từ chối lưu tùy chọn.
- **Giải pháp:** `isAllowed()` đọc `window.Shopify?.customerPrivacy?.preferencesProcessingAllowed?.()`. Chỉ khi trả đúng `false` mới coi là từ chối: không đọc, không ghi, và **xóa lịch sử đã lưu** (`forgetIfRefused`, chạy khi `recordView`). Khách từ chối sau khi trang đã mở cũng bị xóa nhờ listener `visitorConsentCollected` (gắn một lần vì module chỉ chạy một lần).
- **Ưu:** không còn dữ liệu sau khi từ chối.
- **Nhược:** theme không tự nạp API này. Không có API thì coi là được phép.

### 2.4 Một request cho mọi id
`fetchCards` đặt `q` = `id:A OR id:B`, đọc `.shopify-section` đầu tiên trong phản hồi, gom `li[data-product-id]` vào `Map`, rồi xếp theo `ids`. Sản phẩm không tìm thấy thì vắng mặt. Vì sao dùng `/search` với section tĩnh: [recently-viewed-liquid.md](recently-viewed-liquid.md) mục 1.

## 3. Vòng đời và theme editor
Không có `connectedCallback`/`disconnectedCallback`. Listener duy nhất sống suốt trang. Request hủy được bằng `signal` người gọi đưa vào.

## 4. Byte và số đo
| Hạng mục | Số | Điều kiện |
|---|---|---|
| File thô / gzip thô | 2.860 / 1.351 B | `wc -c`, `gzip -c`, có chú thích |
| Gzip (số lead cung cấp) | ba file JS của đợt e: 1.356 + 695 + 682 B | nguồn không ghi số nào của file nào |
| Trần JS | không có (người dùng bỏ 12-17) | |
| Kiểm chứng đợt e | Chromium 7 ca, Firefox 3 ca sạch | `tools/qa/prd19e-recent.cjs` |
| Lighthouse | trang sản phẩm mobile: Perf 96, A11y 100, CLS 0, LCP 2.568 ms; desktop: Perf 98, LCP 968 ms. Trang chủ thử Shop more đứng đầu, mobile: Perf 93, LCP 2.990 ms | task `product-page-plus-e` §5, T06 |

## 10. Tự kiểm tra khi sửa
1. Xóa `localStorage`, mở 3 sản phẩm rồi sản phẩm thứ tư: mảng có 4 id, id đang xem đứng đầu.
2. Mở lại một sản phẩm: vẫn 4 id, không trùng.
3. Gieo 11 id rồi mở 1 sản phẩm mới: còn 11.
4. Giả `preferencesProcessingAllowed` trả `false`: 0 lần ghi, 0 tab, không còn khóa `recently-viewed`.
5. Cho `localStorage` ném lỗi: 0 tab, tiêu đề vẫn hiện, 0 lỗi console.
6. `/search` trả 500: `fetchCards` reject, giao diện hiện câu lỗi.

Cập nhật tài liệu này khi: đổi khóa lưu, giới hạn 10, luật quyền riêng tư, hoặc URL lấy thẻ.

## Câu hỏi mở
1. Tắt `show_recently_viewed` thì module không được nạp: lịch sử cũ không bị xóa, kể cả khi khách từ chối sau đó. Nguồn chưa nói có chấp nhận không (chủ dự án).
2. Lý do chọn con số 10 không được ghi ngoài Biên bản "tối đa 10".
