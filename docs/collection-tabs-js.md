# collection-tabs.js — lý do, giải pháp, ưu nhược điểm

File: `assets/collection-tabs.js`
Liên quan: [collection-tabs-liquid.md](collection-tabs-liquid.md) · [collection-tab-cards-liquid.md](collection-tab-cards-liquid.md) · [product-tabs-js.md](product-tabs-js.md)

Custom element `<collection-tabs>`: biến các link thành tab ARIA và nạp thẻ khi khách chọn. Một trách nhiệm: nạp và đổi panel. Bàn phím và ARIA của tab do `connectTabs` trong `product-tabs.js` lo.

## 0. Trước khi sửa tay
Viết tay. Hợp đồng DOM nằm ở `sections/collection-tabs.liquid` và `blocks/_collection-tab.liquid`. Kích thước: minified+gzip 3.107 B (29-12, `docs/tasks/preload-near.md`, sau Task.K2; trước đó 2.807 B). Raw và minified của bản này: chưa đo. Kế hoạch block ước khoảng 1,8 KB gzip.

## 1. Quyết định
### 1.1 Nâng cấp từ link, không dựng tab sẵn
**Vấn đề:** JS hỏng thì tab chết. **Giải pháp:** thứ tự `import(data-tabs-src)` → tạo panel, đặt ARIA → `connectTabs` → mới gắn listener chặn click → `data-upgraded`. Bước nào lỗi trước đó thì không click nào bị hủy. **Ưu:** luôn còn link. **Nhược:** phải tạo đủ panel rỗng trước khi nối, vì `connectTabs` cần panel có sẵn.
Ctrl, Cmd, Shift, Alt + bấm: bị `stopPropagation` ở pha capture, trình duyệt tự mở thẻ hoặc cửa sổ mới. Space được xử lý thêm vì link chỉ nhận Enter.

### 1.2 Nạp thẻ
URL = `tab.href` + `section_id=collection-tab-cards`. Trả lời hợp lệ khi `response.ok` và có `[data-collection-tab-cards]`.

1. Thay chuỗi `tab-cards-scope` bằng `id` của tab **trước** khi phân tích HTML, để `id` không trùng giữa tab và giữa section.
2. Cắt theo `data-limit`.
3. Gán `sizes` từ `data-card-sizes`, kể cả ảnh trong `<template>` (ảnh hover).
4. Đưa thẻ vào hàng **trước**, gắn hàng sau: `<scroll-row>` bỏ cuộc nếu danh sách rỗng.
5. `import()` `product-card.js` (và `scroll-row.js` nếu carousel), vì HTML chèn vào không chạy `<script>`.

Rê chuột 100 ms (`INTENT_MS`) thì nạp trước; chỉ chuột. Không nạp trước theo focus: mũi tên tới tab nào thì tab đó được chọn ngay. Đổi tab nhanh thì hủy request cũ bằng `AbortController`. Sau lỗi 429, mọi instance thôi nạp trước (`isThrottled` dùng chung).

**Cách khác:** để `product-card` tự chạy lại nhờ custom element (kế hoạch ban đầu). Sai: nó nghe ở `document` và script nằm trong thẻ, nên phải `import()`.

### 1.3 Giữ panel cũ khi đang tải
`product-tabs` ẩn panel cũ ngay khi chọn; `onSelect` hiện lại nó cho tới khi có kết quả. **Ưu:** không có khung trống. **Nhược:** panel còn mang tên tab cũ trong lúc tải (đã chấp nhận vì khớp nội dung đang hiện).

### 1.4 Gọi sẵn thẻ của tab kế (Task.K2)
**Vấn đề:** nạp trước khi rê chuột (mục 1.2) không giúp điện thoại, nên khách bấm tab là phải chờ máy chủ.

**Giải pháp:** nâng cấp xong, `upgrade()` gọi `whenNear(this, signal, …)` (`assets/collection-tabs.js:146`). Qua cổng thì `prefetchNext()` (`:150-155`) gọi `prefetch()` cho **một** tab đứng sau tab đang chọn lúc đó, mọi thiết bị, một lần cho mỗi phần tử (`hasPrefetchedNext`, `:151`).

**Cổng "gần"** (`:76-110`), cần đủ:
- đã `load` và đã cuộn (`scrollY > 0` hoặc có sự kiện `scroll`) (`:100`);
- phần tử cách màn hình tối đa một chiều cao màn hình, `rootMargin` tính bằng px theo `innerHeight` (`:89-96`); đổi chiều cao thì tạo observer mới (`:107`).

**Bẫy:** cổng này có **ba bản chép**: file này, `video-player.js` và `shoppable-gallery.js`. **Đổi một nơi phải đổi cả ba.** Khác biệt duy nhất về tiết kiệm dữ liệu: bản ở đây và ở `video-player.js` thoát ngay trong cổng khi `saveData` (`collection-tabs.js:77`), còn bản của `shoppable-gallery.js` để hàm `run` tự quyết ([shoppable-gallery-js.md](shoppable-gallery-js.md) mục 2.4).

| Không gọi sẵn khi | Ở đâu |
|---|---|
| `navigator.connection.saveData` | `:77` |
| Chưa `load`, chưa cuộn, hoặc phần còn xa | `:100`, `:93` |
| Đang có lượt nạp trước (`ahead`) hoặc đang nạp (`pending`), hoặc không còn tab kế | `:154` |
| Panel của tab kế đã có `data-state` | `:270-271` |
| Đã từng nhận 429 (`isThrottled`, mọi instance của file này) | `:22`, `:271` |
| `product-tabs.js` không tải được (không nâng cấp) | `:137` |

`prefers-reduced-motion` không được xét: đây không phải chuyển động.

**Khi khách bấm:** `load()` thấy `ahead` đúng tab thì dùng lại chính lượt đó (`:282-283`), không gọi lần hai.

**Khi lỗi:** thân trả lời được đọc hết ở mọi mã trạng thái (`:23-24`). Lỗi (HTTP, mạng, không phải section) cho `null`, `ahead` bị quên, giao diện không đổi (`:275-278`); bấm thì gọi mới. **Ngoại lệ:** khách bấm khi lượt đó còn đang bay rồi nó mới lỗi thì panel hiện câu lỗi (`:292-296`); bấm lại mới gọi mới.

- **Ưu:** đổi tab lần đầu chờ ít hơn, kể cả trên điện thoại.
- **Cái mất đã chấp nhận:** thêm một lượt gọi máy chủ và khoảng 100 KB cho khách cuộn tới mà không đổi tab; rê sang tab thứ ba làm mất lượt gọi sẵn (chỉ có một ô `ahead`); thêm ba bản chép cổng (đổi lại: không thêm request JS).
- **Cách khác đã loại:** tải sẵn ngay sau `load` không chờ cuộn (khách thoát ngay vẫn tốn một lượt gọi, điểm Lighthouse như nhau); tải sẵn mọi tab (không làm, `docs/plans/preload-near.md`).

| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Tới khi có thẻ, **bản thử** do trình duyệt chèn: desktop 1440 | 632 → 154 ms (trung vị) | 29-12, trang chủ, theme dev, Chrome, 20 Mbps, trễ 40 ms, 5 lượt xen kẽ, dừng 2 s rồi bấm |
| Như trên, mobile 412 px | 1.261 → 575 ms | 9 Mbps, trễ 80 ms, CPU ×4, chạm |
| Bản thật nhanh hơn bao nhiêu (AC-TK2-P2), Lighthouse (AC-TK2-P3) | **CHƯA ĐO** | |

## 2. Giao diện
| Thuộc tính đọc | Ý nghĩa |
|---|---|
| `data-tabs-src`, `data-product-card-src`, `data-scroll-row-src` | URL module |
| `data-card-sizes`, `data-limit`, `data-layout` | `sizes`, số thẻ, `carousel` hoặc `grid` |
| `data-text-loading`, `data-text-loaded`, `data-text-error`, `data-text-empty` | câu cho vùng status và panel |
| `data-collection-tab`, `data-view-all` | tab và nhãn "View all" |

| Trạng thái ghi ra | Nơi |
|---|---|
| `data-upgraded` | gốc |
| `data-busy` | tab đang tải |
| `aria-busy` | hộp panel |
| `data-state` = `ready` · `empty` · `error` | từng panel (không có = chưa nạp) |
| `--stf-local-s-collection-tabs-hold` | hộp panel, carousel; xóa khi bề rộng đổi |

`ready`, `empty` không nạp lại; `error` nạp lại khi bấm.

| Sự kiện nghe | Việc |
|---|---|
| `product-tabs:select` | đổi "View all", nạp hoặc hiện panel |
| `shopify:block:select` | mở tab được chọn trong editor; chưa nâng cấp thì nhớ lại |
| `pagehide` / `pageshow` (`persisted`) | hủy request / nạp lại khi Back từ bfcache |

Không phát sự kiện riêng, không có phương thức công khai.

## 3. Vòng đời
`disconnectedCallback`: abort listener (kèm listener và observer của cổng "gần", `:108`), ngắt `ResizeObserver`, hủy request và hẹn giờ.
**Bẫy (J9):** editor dời section đúng lúc đang tải thì request bị hủy, mà tab mới vẫn được chọn: thẻ cũ hiện mãi. Vì vậy `connectedCallback` chạy lại thì dùng lại panel đã có (`prepareTabs`) và gọi `recover()` để nạp tiếp tab đang chọn. **Trạng thái phải đọc từ DOM, đừng cất chỉ trong biến.**

## 4. Câu đọc và focus
Status chỉ nói "đang tải" khi quá 500 ms (`SLOW_MS`), và chỉ khi đó mới nói "đã tải"; lỗi và rỗng luôn được đọc. Focus đang ở thứ bị ẩn thì về tab đang chọn. Quick view đang mở: chờ đóng rồi mới trả focus.

## 5. Giới hạn đã biết
- Rê qua lại giữa các tab chưa nạp xong có thể gửi lặp request (backlog).
- `revealTab` lặp hàm `reveal` của `product-tabs.js` (backlog).
- Nếu `product-card.js` không tải được, link và form vẫn dùng được.
- **Chưa kiểm:** theme editor thật (mới giả lập bằng thay HTML và bắn sự kiện), NVDA/VoiceOver, iPhone.

## 6. Tự kiểm tra khi sửa
Từ `tools/`: `node qa/collection-tabs.cjs <ca> [--browser firefox|webkit] [--width 375]`; exit 0 = PASS, 1 = FAIL, 2 = chưa đo được.
1. `switch`, `modified`: chọn lại tab đã nạp = 0 request; Ctrl + bấm không đổi tab.
2. `slow`, `error`: panel cũ còn thấy tới khi có kết quả; bấm lại sau lỗi thì có thẻ.
3. `ids`: 0 `id` trùng giữa hai section.
4. `keyboard`, `focus`: mũi tên, Home, End, Space; focus không về `body`.
5. `reattach`, `editor`, `cross`, `fallback`, `cls`: PASS; CLS ≤ 0,01.
6. Tải sẵn: `node tools/qa/preload-near.cjs chromium tabs-gate,tabs-once,tabs-click,tabs-fail,tabs-life`: FAIL=0 (WebKit có ca SKIP). Không cuộn, tới `load` + 5 s: 0 request `collection-tab-cards`.

Đã đạt 29-12 trên cửa hàng, Chrome: `collection-tabs.cjs` 72/72 PASS ở cả bản 1958d50a và bản mới. iPhone thật: CHƯA KIỂM.

Cập nhật tài liệu này khi đổi `data-*`, sự kiện, URL nạp, thời gian chờ hoặc cổng "gần".
