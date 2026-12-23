# scroll-row.js — lý do, giải pháp, ưu nhược điểm

File: `assets/scroll-row.js`
Liên quan: [scroll-row-liquid.md](scroll-row-liquid.md) · [_product-videos-liquid.md](_product-videos-liquid.md) · [_product-style-with-liquid.md](_product-style-with-liquid.md)

Custom element `<scroll-row>`, viết tay, PRD-19d. Nó chỉ lo hai nút mũi tên của một danh sách ngang. Cuộn, snap và độ mượt là của CSS. Không có nó, danh sách vẫn cuộn được.

## 0. Trước khi sửa tay
- Markup do `snippets/scroll-row.liquid` in. Đổi `data-row-*` phải sửa cả hai file.
- **Bẫy:** thiếu mục đầu, `data-row-prev` hoặc `data-row-next` thì `connectedCallback` dừng im lặng. Mũi tên khi đó vẫn hiện (thẻ đã "defined") nhưng bấm không chạy.

## 1. Giao diện
| Mục | Giá trị |
|---|---|
| Tên thẻ | `scroll-row` (chốt `customElements.get` trước `define`) |
| Đọc | `[data-row-list]`, `[data-row-prev]`, `[data-row-next]` |
| Ghi | `aria-disabled` trên hai nút; `data-static` trên thẻ gốc |
| Sự kiện nghe | `click` trên hai nút, `focusin` trên danh sách |
| Sự kiện phát | không |
| Phương thức công khai | không (`markEnds`, `step`, `reveal` là nội bộ) |

Hằng số: `PAGE_SHARE = 0.9`, `FULLY_SEEN = 0.99`.

## 2. Vòng đời
| Lúc | Việc |
|---|---|
| `connectedCallback` | gắn listener bằng `AbortController`; `IntersectionObserver` (`root` là danh sách) quan sát mục đầu và mục cuối |
| `disconnectedCallback` | `controller?.abort()`, `observer?.disconnect()` |

Section nạp lại trong theme editor thì thẻ cũ tự dọn, thẻ mới tự nối.
Observer chỉ quan sát mục đầu và cuối lúc nối. Thêm hay bớt mục bằng JS sau đó thì nó không biết; hiện không nơi nào làm vậy.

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
`this.list.scrollBy({ left: direction * this.list.clientWidth * PAGE_SHARE })`. Ví dụ khung 400px: mỗi lần 360px, mục bị cắt ở mép vẫn còn trong tầm mắt. Snap CSS chỉnh tiếp vào đầu mục.
Không truyền `behavior`: CSS quyết, nên reduced motion thì nhảy ngay.

### 3.3 `aria-disabled` thay vì `disabled`
`disabled` làm mất focus khi khách đang đứng trên nút. Đổi lại, JS phải tự bỏ qua cú bấm: `step()` thoát khi `aria-disabled="true"`.

### 3.4 `reveal`: kéo mục đang focus vào khung
**Vấn đề.** Tab tới mục bị cắt ở mép: snap `mandatory` có thể kéo ngược, mục vẫn bị cắt.
**Giải pháp.** Chỉ khi `:focus-visible` (bàn phím), đợi một `requestAnimationFrame` cho trình duyệt cuộn xong, rồi cuộn đầu mục về đầu hàng (trừ `paddingLeft`).
**Vì sao bỏ qua chuột:** cuộn lúc nhấn làm đích dời đi trước khi cú click tới.
**Firefox** cho chính vùng cuộn nhận focus: không tìm thấy mục thì thoát.
**Nhược.** Đây là chỗ duy nhất đọc layout (`getBoundingClientRect`, `getComputedStyle`), chỉ khi focus. `requestAnimationFrame` ở đây để canh thời điểm, không dùng chạy hiệu ứng.
`reveal` được thêm ngoài mục "Làm" của task để đạt AC a11y (task mục 5).

## 4. Dung lượng
| Đo | Giá trị |
|---|---|
| raw (`wc -c`) | 3.100 B |
| gzip của bản raw (`gzip -c \| wc -c`) | 1.296 B |
| minified + gzip | chưa đo |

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

Cập nhật tài liệu này khi: đổi `data-row-*`, hằng số, hoặc cho thêm/bớt mục động.

## Câu hỏi mở
- Lý do chọn con số 0,9 chỉ có trong chú thích code (giữ mục cắt ở mép trong tầm mắt); chưa thấy người chốt.
- T03a-N2: `prd19d-action.cjs rows` FAIL=0 (chạy lại 2026-12-23 trên 5191d8d, Chromium); không còn mở.
