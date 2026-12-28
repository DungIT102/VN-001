# scroll-row.js — lý do, giải pháp, ưu nhược điểm

File: `assets/scroll-row.js`
Liên quan: [scroll-row-liquid.md](scroll-row-liquid.md) · [_product-videos-liquid.md](_product-videos-liquid.md) · [_product-style-with-liquid.md](_product-style-with-liquid.md)

Custom element `<scroll-row>`, viết tay, PRD-19d. Nó lo hai nút mũi tên, việc kéo bằng chuột (PRD-37) và các dấu vị trí (PRD-37 vòng 2, `home-feedback-2`) của một danh sách ngang. Vuốt, snap và độ mượt là của CSS. Không có nó, danh sách vẫn cuộn được.

## 0. Trước khi sửa tay
- Markup do `snippets/scroll-row.liquid` in. Đổi `data-row-*` phải sửa cả hai file.
- **Bẫy:** thiếu mục đầu, `data-row-prev` hoặc `data-row-next` thì `connectedCallback` dừng im lặng. Mũi tên khi đó vẫn hiện (thẻ đã "defined") nhưng bấm không chạy.

## 1. Giao diện
| Mục | Giá trị |
|---|---|
| Tên thẻ | `scroll-row` (chốt `customElements.get` trước `define`) |
| Đọc | `[data-row-list]`, `[data-row-prev]`, `[data-row-next]`; tùy chọn `[data-row-dots]` và `data-text-dot` của nó |
| Ghi | `aria-disabled` trên hai nút; `data-static`, `data-dragging` trên thẻ gốc; `scrollLeft` của danh sách; trong `[data-row-dots]`: các `button.scroll-row__dot` với `aria-label`, `aria-current` |
| Sự kiện nghe | `click` trên hai nút và trên `[data-row-dots]`; trên danh sách: `focusin`, `pointerdown/move/up/cancel`, `lostpointercapture`, `dragstart`, `wheel` (passive), `click` và `scroll` tạm thời; `keydown` trên thẻ gốc |
| Sự kiện phát | không |
| Phương thức công khai | không (`markEnds`, `step`, `reveal`, lớp `RowDrag`, `RowDots` và hàm `itemEdges`, `stopsOf` là nội bộ) |

| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| `PAGE_SHARE` | 0.9 | Một bước mũi tên |
| `FULLY_SEEN` | 0.99 | Ngưỡng "thấy trọn" |
| `DRAG_THRESHOLD` | 5px | Tới mức này vẫn là click |
| `REST_DELAY` | 150ms | Không còn sự kiện `scroll` chừng này thì coi là đã dừng |
| `DIRECTED_TRAVEL` | 50px | Hàng đã dời từ mức này thì đi tiếp theo hướng kéo |
| `EDGE_SLACK` | 4px | Thả quá mép một chút thì về lại mép đó |

## 2. Vòng đời
| Lúc | Việc |
|---|---|
| `connectedCallback` | tạo `RowDrag`, gắn listener bằng `AbortController`; có `[data-row-dots]` thì tạo `RowDots`; `IntersectionObserver` (`root` là danh sách) quan sát mục đầu và cuối, hoặc **mọi mục** khi có dấu |
| `disconnectedCallback` | `controller?.abort()`, `observer?.disconnect()`, `dots?.disconnect()` (dừng `ResizeObserver`), `drag?.release()` (bỏ lần nhấn, gỡ `data-dragging`) |

Section nạp lại trong theme editor thì thẻ cũ tự dọn, thẻ mới tự nối.
Observer chỉ quan sát các mục có lúc nối. Thêm hay bớt mục bằng JS sau đó thì nó không biết; hiện không nơi nào làm vậy (`collection-tabs.js` chèn cả một `<scroll-row>` mới).

## 3. Quyết định

### 3.1 `IntersectionObserver` thay vì đọc layout khi cuộn
**Vấn đề.** Cần biết đã ở đầu hay cuối hàng. Đọc `scrollLeft`, `scrollWidth` trong sự kiện `scroll` dễ gây tính layout liên tục (task T03a-R1: "không đọc layout khi cuộn").
**Giải pháp.** Mục đầu thấy trọn = đang ở đầu; mục cuối thấy trọn = đang ở cuối; cả hai = `data-static`.
```js
this.observer = new IntersectionObserver((entries) => { ... }, { root: this.list, threshold: FULLY_SEEN });
```
**Ưu.** Trình duyệt tự báo, không có listener `scroll`.
**Nhược.** Ngưỡng 0,99 thay vì 1 vì bề rộng lẻ pixel làm mục trọn vẹn đo ra dưới 1. Mục rộng hơn khung sẽ không bao giờ "thấy trọn".

### 3.2 Một bước bằng 90% bề rộng nhìn thấy
`step()` gọi `this.drag.release()` rồi `this.list.scrollBy({ left: forward * this.list.clientWidth * PAGE_SHARE })`; `forward` đảo dấu `direction` khi RTL (vì `scrollLeft` ở RTL ≤ 0). Ví dụ khung 400px: mỗi lần 360px, mục bị cắt ở mép vẫn còn trong tầm mắt. Snap CSS chỉnh tiếp vào đầu mục.
Không truyền `behavior`: CSS quyết, nên reduced motion thì nhảy ngay.

### 3.3 `aria-disabled` thay vì `disabled`
`disabled` làm mất focus khi khách đang đứng trên nút. Đổi lại, JS phải tự bỏ qua cú bấm: `step()` thoát khi `aria-disabled="true"`.

### 3.4 `reveal`: kéo mục đang focus vào khung
**Vấn đề.** Tab tới mục bị cắt ở mép: snap `mandatory` có thể kéo ngược, mục vẫn bị cắt.
**Giải pháp.** Chỉ khi `:focus-visible` (bàn phím), đợi một `requestAnimationFrame` cho trình duyệt cuộn xong, rồi cuộn đầu mục về đầu hàng bằng `distanceToStart()` (trừ `paddingInlineStart`; RTL dùng mép phải). Trước đó gọi `drag.release()`.
**Vì sao bỏ qua chuột:** cuộn lúc nhấn làm đích dời đi trước khi cú click tới.
**Firefox** cho chính vùng cuộn nhận focus: không tìm thấy mục thì thoát.
**Nhược.** Đây là chỗ duy nhất đọc layout (`getBoundingClientRect`, `getComputedStyle`), chỉ khi focus. `requestAnimationFrame` ở đây để canh thời điểm, không dùng chạy hiệu ứng.
`reveal` được thêm ngoài mục "Làm" của task để đạt AC a11y (task mục 5).

### 3.5 Kéo bằng chuột: `RowDrag` (PRD-37)
**Vấn đề.** Người dùng muốn giữ chuột trái kéo hàng. Trình duyệt chỉ cho vuốt bằng cảm ứng, không cho kéo bằng chuột.

**Giải pháp.** Trình tự một lần kéo:
1. `press`: chỉ nhận `pointerType === 'mouse'`, nút trái, không kèm Ctrl/Meta/Shift/Alt; bỏ qua hàng `data-static` và đích trong `input, select, textarea`.
2. `move`: ngang quá 5px mới là kéo: đặt `data-dragging`, `setPointerCapture`, xóa vùng chữ đang chọn; rồi ghi `scrollLeft`. Nút chuột đã nhả mà không có `pointerup` thì dọn.
3. `drop`: thả bằng `pointerup` thì `swallowClick()` chặn đúng một `click` ở pha capture (tự hủy ở tác vụ kế), để kéo không mở link. Rồi `settle(travel)`.
4. `settle`: chọn mép bằng `restingEdge`, `scrollTo` mượt (`prefers-reduced-motion`: `instant`). Chỉ khi tới nơi (hoặc 150ms không còn `scroll`) mới gỡ `data-dragging`. **Bẫy:** gỡ ngay lúc thả thì snap `mandatory` làm hàng nhảy cứng.

`dragstart` bị chặn trong lúc đang nhấn, vì kéo link hoặc ảnh sẽ hủy các sự kiện con trỏ. Lăn chuột hoặc gõ phím trong lúc hàng đang về mép thì `interrupt()` thôi lái.

**Chọn mép dừng.** `travel` là quãng hàng đã cuộn do kéo (`scrollLeft` mới trừ cũ, nên đúng cả RTL).
| `travel` | Kết quả |
|---|---|
| Dưới 50px | Mép thẻ gần nhất |
| Từ 50px | Mép gần nhất **theo hướng kéo**; được tính cả mép vừa vượt quá không hơn 4px |

Ví dụ: thẻ rộng 448px, kéo 200px. Mép gần nhất vẫn là chỗ cũ, nên bản đầu bật hàng lại (lỗi 10-N1 trên trang thật, sửa 2026-12-28). Quy tắc hướng kéo đưa hàng sang thẻ kế: đo trên cửa hàng 0 → 456 và 0 → 342.

**Ưu.** Thẻ rộng hay hẹp đều nhích được; click, Ctrl+click, chuột giữa giữ nguyên. **Nhược.** Kéo quá 50px thì không quay lại được bằng cách thả, phải kéo ngược. Lý do chọn đúng 50px và 4px không được ghi ngoài chú thích code.
**Cách khác.** Luôn về mép gần nhất (quy tắc ban đầu của task): loại vì lỗi ở ví dụ trên.
**Chưa kiểm.** RTL (lúc viết xong phần JS), vuốt trên WebKit.

### 3.6 Dấu vị trí: `RowDots` (`home-feedback-2`)
**Vấn đề.** Người dùng muốn thay dòng "View all" dưới hàng New In bằng các dấu như video mẫu.

**Giải pháp.** Một `button` cho mỗi **điểm dừng** của hàng, tức mỗi vị trí cuộn khác nhau (không phải mỗi trang, cũng không phải mỗi mục).
1. `itemEdges(list)`: `scrollLeft` cần để từng mục nằm ở mép đầu, ghìm trong khoảng cuộn được (đúng cả RTL). `RowDrag` dùng chung hàm này.
2. `stopsOf(list)`: bỏ mép trùng nhau (chênh không quá `EDGE_SLACK`), vì các mục cuối cùng chung điểm cuối. Ví dụ 8 thẻ, thấy trọn 4: 5 dấu.
3. `build()`: thêm bớt nút cho đủ số; 1 điểm dừng thì không có nút nào; nút còn lại được dùng lại nên focus không mất. Nhãn lấy từ `data-text-dot`, thay `[index]`, `[count]`.
4. `mark(seen)`: dấu hiện tại là mục đầu tiên thấy trọn; mục cuối thấy trọn thì là dấu cuối. Không mục nào thấy trọn thì giữ dấu cũ.
5. `press(dot)`: `drag.release()` rồi `list.scrollTo({ left })`, không truyền `behavior` nên reduced motion thì nhảy ngay.

| Lúc | Việc |
|---|---|
| Đổi cỡ danh sách hoặc mục đầu (kể cả hàng vừa hết ẩn) | `ResizeObserver` gọi `build()` |
| Danh sách `clientWidth` = 0 (tab đang ẩn) | giữ nguyên |
| Đang cuộn, kéo, vuốt, bấm mũi tên | `IntersectionObserver` gọi `mark()`, không đọc layout khi cuộn |
| Nút đang focus bị bỏ | `keepFocus()`: sang dấu hiện tại; không còn dấu thì sang link hoặc nút đầu tiên trong danh sách |

**Ưu.** Số dấu đúng theo bề rộng thật; hàng không có `[data-row-dots]` không thêm việc gì. **Nhược.** Hàng có dấu phải quan sát mọi mục và thêm một `ResizeObserver`; `ResizeObserver` chỉ theo danh sách và **mục đầu**, mục khác tự đổi cỡ thì số dấu không dựng lại.
**Cách khác.** Kế hoạch chỉ chốt cách "một dấu cho mỗi vị trí thẻ" (task mục 0.2); không ghi phương án nào khác.

## 4. Dung lượng
**Bảng dưới đo trước `home-feedback-2`, đã cũ; chưa đo lại.** Task.03 chỉ ghi +837 B gzip cho ba file JS cộng lại (`docs/tasks/home-feedback-2.md`).

| Đo | Giá trị |
|---|---|
| raw (`wc -c`, 2026-12-28) | 9.257 B (trước PRD-37: 3.100 B) |
| gzip của bản raw (`gzip -c \| wc -c`) | 3.301 B |
| minified (`js-size.cjs`) | 4.646 B (trước: 1.629 B) |
| minified + gzip | 1.853 B (trước: 749 B) |

Nạp bằng `<script type="module">` trong snippet, chỉ trên trang có hàng. Từ PRD-19e, `product-recommendations.js` cũng `import()` nó, vì script chèn bằng `replaceChildren` không chạy.

## 5. Cách khác đã cân nhắc
Xem [scroll-row-liquid.md](scroll-row-liquid.md) mục 1 (`carousel-slider`, CSS thuần).

## 6. Tự kiểm tra khi sửa
1. 375px, đầu hàng: Prev `aria-disabled="true"`, Next `"false"`.
2. Bấm Next một lần: cuộn khoảng 90% bề rộng khung (snap có thể lệch một chút).
3. Cuối hàng: Next `"true"`, mục cuối thấy trọn.
4. Hàng đủ chỗ: thẻ gốc có `data-static`.
5. Nạp lại HTML section rồi bấm một lần: chỉ chuyển một lần.
6. Tab qua mọi mục (Chromium và Firefox): mỗi mục thấy trọn, 0 lỗi console.
7. Kéo chuột 200px: hàng dừng ở mép thẻ kế (± 2px), 0 điều hướng; click ngay sau đó mở link. Lệch ≤ 5px vẫn mở link.
8. Kéo 30px (thẻ rộng): hàng về mép gần nhất.
9. Hàng có dấu: số dấu bằng số điểm dừng (8 thẻ thấy 4: 5 dấu); đúng 1 dấu có `aria-current="true"`; bấm dấu 3 thì thẻ thứ 3 nằm ở mép đầu; tab đang ẩn rồi hiện có dấu; hàng đủ chỗ: 0 dấu nhìn thấy.
10. Đứng focus ở một dấu rồi đổi bề rộng cho số dấu ít đi: focus không rơi về `body`.

Cập nhật tài liệu này khi: đổi `data-row-*`, `data-text-dot`, cách tính điểm dừng, `data-dragging`, hằng số, cách chọn mép khi thả, hoặc cho thêm/bớt mục động.

## Câu hỏi mở
- Lý do chọn con số 0,9 chỉ có trong chú thích code (giữ mục cắt ở mép trong tầm mắt); chưa thấy người chốt.
- T03a-N2: `prd19d-action.cjs rows` FAIL=0 (chạy lại 2026-12-23 trên 5191d8d, Chromium); không còn mở.
- Chưa kiểm trên cửa hàng (`home-feedback-2`): vuốt trên máy thật: CHỜ NGƯỜI. Đổi tab New in ở 375 trên theme review: ĐẠT 28-12 21:24 (1 lượt); hai lần dừng trước đó sát lúc bị 429, nguyên nhân là suy ra.
