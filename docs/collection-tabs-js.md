# collection-tabs.js — lý do, giải pháp, ưu nhược điểm

File: `assets/collection-tabs.js`
Liên quan: [collection-tabs-liquid.md](collection-tabs-liquid.md) · [collection-tab-cards-liquid.md](collection-tab-cards-liquid.md) · [product-tabs-js.md](product-tabs-js.md)

Custom element `<collection-tabs>`: biến các link thành tab ARIA và nạp thẻ khi khách chọn. Một trách nhiệm: nạp và đổi panel. Bàn phím và ARIA của tab do `connectTabs` trong `product-tabs.js` lo.

## 0. Trước khi sửa tay
Viết tay. Hợp đồng DOM nằm ở `sections/collection-tabs.liquid` và `blocks/_collection-tab.liquid`. Kích thước (24-12): 15.128 B raw, `gzip -c` 5.040 B (chưa minify); minified 8.038 B, minified+gzip 2.807 B (T03-04). Kế hoạch ước khoảng 1,8 KB gzip.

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
`disconnectedCallback`: abort listener, ngắt `ResizeObserver`, hủy request và hẹn giờ.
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

Cập nhật tài liệu này khi đổi `data-*`, sự kiện, URL nạp hoặc thời gian chờ.
