# product-recommendations.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-recommendations.js`
Liên quan: [product-recommendations-liquid.md](product-recommendations-liquid.md) · [recently-viewed-js.md](recently-viewed-js.md) · [product-tabs-js.md](product-tabs-js.md) · [scroll-row-js.md](scroll-row-js.md) · [product-card-js.md](product-card-js.md) · [impact-map.md](impact-map.md)

Module viết tay, không phải custom element. Section in `<script type="module">`; một lần chạy phục vụ mọi instance. Việc: nạp gợi ý khi section gần màn hình, và (nếu bật) ghép hai module kia để ghi lịch sử, gắn tab, tải thẻ đã xem.

```
load → recently-viewed.js (ghi lịch sử)
gần màn hình → fetch data-url → thay ruột → import product-card.js, scroll-row.js
  → có lịch sử? import product-tabs.js → đưa template ra trang
  → chọn tab 2 → history.fetchCards() → chèn hàng
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật.
- **Phụ thuộc ngầm (đổi là gãy mà không báo lỗi):** `[data-product-recommendations]`, `.shopify-section`, `.product-recommendations__grid`, id gốc trùng id trong phản hồi, `template[data-pr-tabs]`, `template[data-pr-recent]`, `[data-pr-header]`, `[data-pr-status]`, `[data-row-list]`, `data-card-sizes`.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Đọc trên gốc | `data-url`, `data-product-card-src`, `data-scroll-row-src`, `data-product-id`, `data-recent-src`, `data-tabs-src`, `data-recent-url` |
| Ghi | `hidden` trên gốc; `data-busy` trên panel đã xem; class `visually-hidden` trên header |
| Nghe | `load`, `shopify:section:load`, `shopify:section:unload`, `product-tabs:select` |
| Export | không |

## 2. Quyết định
### 2.1 Chờ `load` rồi mới quan sát
Request gợi ý không được nằm trên đường LCP (đã đo: quan sát ngay thì fetch đi trước LCP). Giá: thẻ hiện trễ tới `load`.

### 2.2 IntersectionObserver trên `.shopify-section`, `rootMargin: '100% 0px'`
Quan sát wrapper vì gốc có thể bị `hidden`, mà phần tử ẩn không có hộp. Vì tải sớm một màn hình, ở 1440 request có thể đi khi chưa cuộn (lead 12-23: không phải lỗi).

### 2.3 Thay ruột, import lười, chỉ ẩn khi lỗi
`<script>` chèn bằng `replaceChildren` không chạy, nên phải `import()` `product-card.js` và `scroll-row.js`; lỗi import bị nuốt để thẻ vẫn thấy. Không có `.product-recommendations__grid` hoặc lỗi mạng thì `root.hidden = true`; abort thì không đổi gì. Gắn tab chạy SAU bước này, và lỗi ở tab cũng bị nuốt vì tab là phần thêm.

### 2.4 AbortController theo instance
`instances = new Map()` (root → controller). `start` bỏ qua gốc đã có; `stop` gọi `abort()`, gỡ observer và listener của tab.

### 2.5 Ghi lịch sử sau `load`, không chờ cuộn
Mọi lượt xem đều tính, kể cả khách không cuộn tới section. Setting tắt (không có `data-recent-src`) thì không nạp, không ghi.

### 2.6 Gắn tab (`addTabs`, `insertTabs`)
- Chỉ gắn cho phần tử đầu tiên khớp `[data-product-recommendations][data-tabs-src]`: thẻ đã xem ở section thứ hai sẽ lặp id.
- Không có id xem trước đó thì dừng, giữ tiêu đề.
- **Gỡ `scroll-row` khỏi panel trước khi đưa panel ra trang**, chỉ gắn lại khi đã đủ `<li>`: `<scroll-row>` bỏ cuộc khi danh sách rỗng.
- Tiêu đề thành `visually-hidden` (giữ `h2` cho dàn ý). **Có `a[href]` hoặc `button` thì không ẩn:** ẩn đi, focus sẽ vào phần tử không ai thấy.

### 2.7 Tải thẻ đã xem (`showRecent`)
- Đã có hàng hoặc đang tải thì không request lại. Sau lỗi hay 0 kết quả, hàng chưa gắn nên bấm lại tab sẽ tải lại.
- **`data-busy`, không phải `aria-busy`:** vùng `role="status"` nằm trong panel; trong vùng `aria-busy`, trình đọc màn hình có thể bỏ câu "đang tải".
- Chờ hai khung hình rồi mới ghi chữ: chữ đến cùng lúc với vùng live có thể không được đọc.
- Trước khi chèn: chép `data-card-sizes` vào `sizes` của mọi `img`.
- Lỗi → `data-error`; 0 thẻ → `data-empty`; có thẻ → xóa câu.

### 2.8 Tab kích hoạt ngay theo phím mũi tên (lead 12-23)
Chỉ có hai tab và AC đợt e yêu cầu thao tác bằng phím mũi tên. **Được:** một phím là chuyển và chọn. **Mất:** lướt qua tab đã xem là tải một request (chỉ lần đầu). Chi tiết phím: [product-tabs-js.md](product-tabs-js.md).

### 2.9 File này là điều phối
Phần lịch sử (`recently-viewed.js`) và phần tab (`product-tabs.js`) đã tách module. File này nạp gợi ý và nối hai module đó; lead chấp nhận như vậy (12-23).

## 3. Vòng đời và theme editor
| Sự kiện | Hành vi |
|---|---|
| Module chạy | `eachRoot(document, start)` |
| `shopify:section:load` | start gốc mới |
| `shopify:section:unload` | abort, ngắt observer |

Phát `unload` rồi `load` 3 lần: vẫn 1 tablist, chọn tab 1 lần = 1 request (AC T03-N5).

## 4. Byte và cách kiểm
| Hạng mục | Số | Điều kiện |
|---|---|---|
| File thô / gzip thô | 6.847 / 2.627 B | `wc -c`, `gzip -c` |
| Gzip (số lead cung cấp) | ba file JS của đợt e: 1.356 + 695 + 682 B | nguồn không ghi số nào của file nào |
| Trần JS | không còn (người dùng bỏ 12-17); các trần 660 / 7.870 B cũ hết hiệu lực | |
| Kiểm chứng đợt e | 10/10 AC Task.03 ĐẠT; Chromium 7 ca, Firefox 3 ca sạch | `tools/qa/prd19e-recent.cjs` |
| Lighthouse | trang sản phẩm mobile: Perf 96, A11y 100, CLS 0, LCP 2.568 ms; desktop: Perf 98, LCP 968 ms. Trang chủ thử Shop more đứng đầu, mobile: Perf 93, LCP 2.990 ms | task `product-page-plus-e` §5, T06 |

## 5. Ưu và nhược tổng
- **Ưu:** module tab và lịch sử chỉ nạp khi cần; thẻ do máy chủ render; dọn bằng AbortController.
- **Nhược:** `throw 0` để ép vào `catch`; fetch gợi ý không kiểm `response.ok`; gợi ý lỗi thì ẩn luôn, không thử lại.

## 6. Nợ và P2
Theme editor thật; NVDA/VoiceOver (chờ người); `throw 0`; panel chưa có `tabindex` khi rỗng (`docs/refactor-backlog.md`).

## 7. Tự kiểm tra khi sửa file này
1. Cache tắt: trước `load` có 0 request `recently-viewed.js`, `product-tabs.js`, `/recommendations`.
2. Chưa chọn tab 2: 0 `/search`; chọn: đúng 1; qua lại hai tab: không thêm.
3. Có 4 id lịch sử: 4 thẻ đúng thứ tự, 0 id trùng.
4. `/search` trả 500: câu lỗi; bấm lại tab: 4 thẻ.
5. Gợi ý trả 404: gốc `hidden`, 0 tab.
6. Hai section: đúng 1 tablist, ở section đầu.

## Câu hỏi mở
1. Vì sao gắn theo selector thay vì custom element: chưa ghi nhận.

Cập nhật tài liệu này khi: đổi `data-*`, `LOAD_MARGIN`, thời điểm nạp, hoặc hợp đồng với hai module kia.
