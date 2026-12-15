# product-recommendations.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-recommendations.js`
Liên quan: [product-recommendations-liquid.md](product-recommendations-liquid.md) · [product-card-js.md](product-card-js.md) · [main-product-js.md](main-product-js.md) · [main-product-loader-js.md](main-product-loader-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/product-recommendations.md` · tasks `docs/tasks/product-recommendations.md` · báo cáo `docs/reports/product-recommendations.md`

JS cổ điển dạng module (không phải custom element), viết tay. Người nạp: `sections/product-recommendations.liquid` in `<script type="module" src>` ngay sau `</section>`. Một lần chạy phục vụ mọi instance, kể cả section do theme editor thêm hoặc nạp lại. Việc duy nhất: khi section sắp vào màn hình thì lấy HTML gợi ý từ API và thay ruột khung.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không generator. Số byte min lấy từ báo cáo (repo không có bản minified).
- **Phụ thuộc ngầm (đổi là gãy mà không báo lỗi):** `[data-product-recommendations]`, `.shopify-section` (wrapper do Shopify tạo), `.product-recommendations__grid`, `root.id` phải trùng id trong phản hồi, `data-url`, `data-product-card-src`.
- **Trạng thái cuối:** `root.hidden = true` chỉ đặt ở đây; CSS giữ chỗ nằm trong section, xem [product-recommendations-liquid.md](product-recommendations-liquid.md) mục 1.2. Đổi chỗ đặt `hidden` thì CSS giữ chỗ lệch.
- **Lệch với kế hoạch:** `docs/plans/product-recommendations.md` §6b/§7 mô tả "bỏ `hidden` sau khi fetch". Code thật không bỏ `hidden` (gốc không có `hidden` lúc tải; Biên bản 12-15).

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Cách nạp | `<script type="module" src>` trong section. Không `defer` (đã bỏ vì thừa: module mặc định deferred, commit 4420867) |
| Thuộc tính đọc trên gốc | `data-product-recommendations` (selector), `data-url` (địa chỉ API), `data-product-card-src` (URL `product-card.js`), `id` |
| Thuộc tính ghi | chỉ `hidden` trên gốc (khi lỗi hoặc rỗng) |
| Sự kiện nhận | `window` `load` (nếu trang chưa `complete`), `shopify:section:load`, `shopify:section:unload` (trên `document`) |
| Sự kiện phát | không |
| Phương thức công khai | không (không gắn gì lên `window`) |
| Người gọi | chỉ `sections/product-recommendations.liquid` |
| Phụ thuộc đi | `fetch`, `DOMParser`, `IntersectionObserver`, `import()` của `assets/product-card.js` |

## 2. Quyết định

### 2.1 Chờ `load` rồi mới quan sát (Biên bản 2026-12-15 "ok B", T03-04-P2 vế 4)
- **Vấn đề:** ở fixture 1440, section nằm trong khoảng `rootMargin`, nên fetch phát trước LCP (332 ms). Request gợi ý không được nằm trên đường LCP.
- **Giải pháp:** `start()` kiểm `document.readyState === 'complete'`; chưa thì chờ `window.addEventListener('load', …, { once: true, signal })`. Chỉ sau đó mới tạo `IntersectionObserver`. Section vẫn nằm trong vùng ngay lúc `load` thì request đi lúc đó, sau LCP.
- **Ưu:** request nằm sau `load`; tiêu chí "không trên đường LCP" đo bằng request sau `load` VÀ sau `responseEnd` ảnh LCP (người dùng "ok A", vế 4 trượt lần 2).
- **Nhược:** thẻ hiện trễ thêm tới `load`; tăng trần JS 600 → 640 → 660 B gz; trần JS lúc tải product 7.800 → 7.850 → 7.870 B (đo thật 647 B nên người dùng "Có" theo §14).
- **Cách khác đã cân nhắc:** quan sát ngay, fetch sớm (loại: trượt vế 4); `requestIdleCallback`/`setTimeout`: không có trong Biên bản, chưa xác minh.

### 2.2 IntersectionObserver trên wrapper `.shopify-section`, `rootMargin: '100% 0px'`
- **Vấn đề:** cần nạp trước khi khách tới (không thấy khung trống), mà không nạp khi chưa cần.
- **Giải pháp:** hằng `LOAD_MARGIN = '100% 0px'` (một viewport theo chiều dọc). Quan sát `root.closest('.shopify-section')`, không phải gốc: gốc có thể bị `hidden` sau đó, và phần tử `hidden` không có hộp để quan sát. Lần đầu `isIntersecting` thì `observer.disconnect()` rồi `load`.
- **Ưu:** một lần fetch; khung giữ chỗ (không `hidden`) vẫn quan sát được.
- **Nhược:** phụ thuộc wrapper do Shopify tạo (`closest` trả `null` thì `observe(null)` ném lỗi; wrapper luôn có trong storefront và editor, chưa xác minh trường hợp khác).

### 2.3 Thay ruột, import `product-card.js` lười, chỉ ẩn khi lỗi thật
- **Vấn đề:** `<script>` trong HTML chèn bằng `replaceChildren` KHÔNG chạy, nên thẻ chèn vào mất hành vi (quick add, swatch).
- **Giải pháp:** `fetch(root.dataset.url, { signal })` → `DOMParser` → `doc.getElementById(root.id)` → nếu không có `.product-recommendations__grid` thì `throw 0` → `root.replaceChildren(...source.childNodes)` → `await import(root.dataset.productCardSrc).catch(() => {})`. URL `data-product-card-src` là cùng `asset_url` với host `main-product` nên trình duyệt chỉ có một module; guard `window.productCardQuickAdd` trong `product-card.js` chặn listener nhân đôi (xem [product-card-js.md](product-card-js.md) mục 1).
- Lỗi import bị nuốt: thẻ đã chèn, phải còn thấy.
- `catch` ngoài: `if (!signal.aborted) root.hidden = true`. 404/422 (trang lỗi không có lưới), phản hồi rỗng và lỗi mạng đều vào đây. Abort do editor gỡ section không đổi gì.
- **Ưu:** quick add, swatch dùng nguyên `product-card`; không dựng chuỗi markup trong JS (máy chủ render, §0.5-2).
- **Nhược:** (a) `throw 0` là cách ép vào `catch` cho gọn byte; code có chú thích nhưng là mùi (P2 ghi nợ); (b) `response.ok` không kiểm, dựa vào "không có lưới" để nhận biết lỗi; (c) không có chú thích ở nơi phân biệt 404 và 422.
- **Cách khác đã cân nhắc:** (Biên bản) dùng `<template>`/Section Rendering API đều là cùng cơ chế; gắn `<script>` thủ công: không có trong Biên bản.

### 2.4 AbortController theo instance, `Map` trong module
- **Giải pháp:** `instances = new Map()` (root → controller). `start(root)` bỏ qua nếu đã có. `stop(root)` gọi `abort()` rồi xóa. `signal` truyền cho `fetch`, listener `load` (`{ signal }`) và `signal.onabort = () => observer.disconnect()`.
- **Vì sao Map:** một lần chạy module phục vụ n instance; editor bắn `shopify:section:load` nhiều lần cho cùng gốc mà không có `disconnectedCallback`.
- **Nhược:** không phải custom element nên không có `disconnectedCallback`; việc dọn dựa vào sự kiện editor. Gỡ section ngoài editor (ví dụ JS khác xóa node) không dọn (chưa xác minh có nơi nào làm vậy).
- **Cách khác:** custom element (kế hoạch §7 cho js-builder tự chọn "custom element hoặc gắn theo `[data-…]`"; lý do chọn cách gắn selector chưa được ghi riêng, cần hỏi js-builder).

### 2.5 Bảng Được/Mất cho thời điểm fetch (Biên bản 12-15, "ok B" rồi "ok A")
| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|
| Quan sát ngay khi module chạy | Code ngắn hơn | Fetch 332 ms trước LCP ở fixture 1440: trượt P2 vế 4 | Không (perf) |
| **Chờ `load` rồi quan sát (chọn)** | Request sau LCP | trần file 600 → 660 B gz; thẻ trễ tới `load` | Có (người dùng chấp nhận) |
| Nạp trong `main-product-loader.js` | Không file mới | Phạm §0.5-1; JS lúc tải tăng | Không |

## 3. Vòng đời và editor
| Sự kiện | Hành vi |
|---|---|
| Module chạy | `eachRoot(document, start)` |
| `shopify:section:load` | `eachRoot(event.target, start)`: gốc mới (đã giữ chỗ, chưa có gợi ý) được nạp |
| `shopify:section:unload` | `eachRoot(event.target, stop)`: abort fetch, ngắt observer |
| Sửa setting trong editor | Shopify render lại section → gốc mới → fetch lại (đã mô phỏng ĐẠT bằng `tools/qa/product-recommendations-editor.cjs`; editor thật: nợ kiểm AC-17d-6) |
| Chèn lại thẻ | `product-card.js` đã chạy thì guard chặn nhân listener |

## 4. Byte và cách kiểm
| Hạng mục | Số | Điều kiện |
|---|---|---|
| File thô | 2.580 B (`wc -c`, có chú thích) | 2026-12-15 |
| Gzip của file thô | 1.212 B (`gzip -c`) | không phải số ngân sách |
| Minified + gzip (số ngân sách) | **656 / 660 B** | báo cáo G5 |
| JS lúc tải product | **7.867 / 7.870 B gz** (7.211 + 656) | `node tools/qa/js-size.cjs` |
| `product-card.js` | nạp lười, không cộng vào trần | CLAUDE §1 (chốt 12-12) |

## 5. Ưu và nhược tổng
- **Ưu:** 656 B gz; không CLS thêm; thẻ dùng nguyên hành vi `product-card`; không `console.log`; dọn bằng AbortController.
- **Nhược:** thẻ trễ tới `load`; trần byte sát (còn 4 B ở file, 3 B ở trang: **thêm vài byte là vượt, phải hỏi người dùng, không tự nâng**); `throw 0`; không có đường thử lại sau lỗi (lỗi thì ẩn vĩnh viễn trong phiên).

## 6. Nợ và P2 (từ báo cáo G5)
| Mục | Trạng thái |
|---|---|
| Theme editor thật (AC-17d-6, AC-T03-04-N4) | NỢ KIỂM; mô phỏng sự kiện đã ĐẠT |
| Ảnh thẻ `adapt` lệch giữ chỗ | P2 |
| API trả ít hơn `limit` (vùng co lại); count 10 chưa kiểm | P2 / nợ kiểm |
| Tiêu đề nhiều dòng, vendor, rating lệch giữ chỗ | P2 |
| `throw 0` | P2 |
| NVDA/VoiceOver | CHỜ NGƯỜI |
| Firefox/WebKit, dark mode, preset chữ 2–4 | Chưa phủ |
| Href swatch hai dấu `?` (`snippets/product-card.liquid`) | Ngoài phạm vi; FIX riêng (người dùng quyết 12-15) |

## 7. Tự kiểm tra khi sửa file này
1. `node tools/qa/js-size.cjs`: tổng JS lúc tải product ≤ 7.870 B gz; file ≈ 656 B (≤ 660).
2. Mở `/products/qa-three-options` 1440, mạng bình thường: Network thấy đúng 1 request `/recommendations/products` và nó bắt đầu sau `load` và sau `responseEnd` ảnh LCP (`tools/qa/product-recommendations-lcp-order.cjs`).
3. Cuộn tới: 4 thẻ (mặc định `products_to_show` 4), `document.querySelector('[data-product-recommendations]').hidden === false`, `product-card.js` đúng 1 request.
4. Chặn request (404 hoặc offline): gốc `hidden === true`, 0 lỗi console ngoài "Failed to load resource".
5. Mô phỏng `shopify:section:unload` giữa lúc fetch: gốc KHÔNG `hidden`, không lỗi (`product-recommendations-editor.cjs`).
6. Bắn `shopify:section:load` hai lần cho cùng gốc: chỉ 1 fetch.
7. Quick add trên thẻ gợi ý bằng Space: `POST /cart/add.js` 200, drawer mở.
8. Không `console.log`, không `style` inline trong file.

## Câu hỏi mở
1. Vì sao chọn "gắn theo selector" thay vì custom element: chưa ghi nhận, cần hỏi js-builder.
2. Có thêm kiểm `response.ok` hoặc đường thử lại không: chưa ai quyết (P2 ghi nợ); cần chủ dự án.
3. `requestIdleCallback` thay cho chờ `load`: chưa có trong Biên bản, không xác minh.
4. Số byte min của file: lấy từ báo cáo, chưa tự đo lại (repo không có minifier chạy tại đây).

Cập nhật tài liệu này khi: đổi selector/`data-*`, đổi `LOAD_MARGIN`, đổi thời điểm quan sát, đổi chỗ đặt `hidden`, đổi ngân sách byte, hoặc editor thật được kiểm.
