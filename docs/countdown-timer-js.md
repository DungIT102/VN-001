# countdown-timer.js — lý do, giải pháp, ưu nhược điểm

File: `assets/countdown-timer.js`
Liên quan: [countdown-timer-liquid.md](countdown-timer-liquid.md) · [site-header-js.md](site-header-js.md) · [header-group-json.md](header-group-json.md) · Kế hoạch `docs/plans/countdown-timer.md` · Báo cáo `docs/reports/countdown-timer.md`

Custom element `<countdown-timer>` đếm ngược từng giây tới một mốc do server đưa qua `data-*`. File viết tay, không build, nạp bằng `<script defer>` chỉ khi section có timer. Nó ghi lại 4 ô số, nút dừng và áp hành vi hết giờ. Markup do [countdown-timer.liquid](countdown-timer-liquid.md) sinh.

## 0. Trước khi sửa tay
- Nguồn sự thật: file này + Biên bản chốt §0 của kế hoạch. Không có generator.
- Hợp đồng với Liquid: tên `data-tz`, `data-end`, `data-local`, `data-expiry`, `data-unit`, class `.countdown-timer__toggle`, `.countdown-timer`. Đổi một bên mà quên bên kia **không báo lỗi**, chỉ làm timer đứng yên.
- Byte hiện tại: **1.735 B minified / 872 B gzip** (báo cáo). Trần 1,7 KB do người dùng nâng từ 1,5 KB ở T04 (đo lúc đó 1.612 B); 1.735 B vượt trần 1,7 KB (1.740 nếu tính 1,7 × 1024) hay không tùy cách quy đổi KB: **Chưa xác minh**, xem Câu hỏi mở. File thô hiện 3.078 B (`wc -c`).

## 1. Thuộc tính đầu vào
| Thuộc tính | Giá trị | Khi nào |
|---|---|---|
| `data-tz` | `shop` \| `local` | luôn |
| `data-end` | epoch giây | `shop` |
| `data-local` | `YYYY-MM-DDTHH:MM` | `local` |
| `data-expiry` | `leave_zero` \| `hide_timer` \| `hide_section` | luôn |
Phần tử con cần: `[data-unit="days|hours|minutes|seconds"]`, `.countdown-timer__toggle` (`aria-pressed`). Không phát hay nhận sự kiện tùy chỉnh. Không chuỗi cứng (nút/nhãn do Liquid sinh qua `t`).

## 2. Mốc thời gian: tách số, không parse chuỗi
**Vấn đề.** `new Date('2026-12-05T10:00')` phụ thuộc cách engine parse chuỗi; trước đây khác nhau giữa trình duyệt cho dạng không offset. (Lý do này là suy ra từ cách viết code; Biên bản không ghi riêng: **Chưa xác minh**.)
**Giải pháp (trong code):**
- `shop`: `endMs = Number(end) * 1000`.
- `local`: `local.match(/\d+/g)` rồi `new Date(+p[0], p[1] - 1, +p[2], +p[3], +p[4])`: giờ đồng hồ theo múi giờ máy khách. Cần ≥ 5 nhóm số, nếu không `endMs = NaN`.
- `endMs` NaN → `connectedCallback` dừng (return) sau khi gán ô; không lỗi console.
**Bẫy:** tháng JS đếm từ 0 nên `p[1] - 1`. Nếu `Number(end)` rỗng thì `0` không NaN: Liquid phải luôn truyền `data-end` đúng khi `shop`.
Đã đo: `local` VN và LA chênh đúng 15 h, `shop` không đổi theo múi giờ (T03-N3); lệch 0 s trên 3 engine (T03-N1).

## 3. Vòng đời và dọn dẹp
| Bước | Việc |
|---|---|
| `connectedCallback` | tạo `AbortController`, tính `endMs`, gom ô và nút, đọc `paused` từ `aria-pressed`, gắn `click` (nút) và `visibilitychange` (document) |
| `disconnectedCallback` | `abort()` + `stop()` (xóa `setTimeout`) |
**Truyền thẳng controller làm options.** Trong code: `el.addEventListener('focusout', …, this.abort)` — `AbortController` có getter `signal`, nên đối tượng này được hiểu như `{ signal }`. Ưu: ít byte hơn viết `{ signal: this.abort.signal }`. Nhược: ngầm, người đọc dễ tưởng nhầm; sửa thành cách thông thường nếu cần rõ hơn (chú thích trong code nói điều này).
Dùng `if (!customElements.get(...))` để section lặp hoặc script nạp 2 lần không ném lỗi.
**Reconnect (editor nạp lại / DOM bị chuyển):** trạng thái dừng khôi phục từ `aria-pressed` của DOM (T03 vòng sửa P2: reconnect giữ trạng thái dừng). Đã đo: Section Rendering ×5 thì listener 0 còn lại, 1 timeout mỗi instance (T03-N2); dừng độc lập giữa các instance.

## 4. Tick: canh giây từ Date.now, chỉ ghi ô đổi
- `left = max(0, floor((endMs - now)/1000))`; ngày `min(99, …)`; ghi qua `padStart(2,'0')`.
- Lập lịch `setTimeout(tick, 1005 - (now % 1000))`: canh sát đầu giây kế (+5 ms đệm) thay vì `setInterval(1000)` trôi dần. Lý do chọn con số 1005: **Chưa xác minh** (Biên bản không ghi).
- Chỉ gán `textContent` khi chữ đổi: tránh đụng DOM không cần thiết; 0 long task (T03-P2), profile ~2,3 ms (T06).
- Ví dụ: `now % 1000 = 250` → chờ 755 ms → tick rơi ngay sau mốc giây tròn.
- **Ưu:** không trôi, tự sửa sau khi tab ẩn. **Nhược:** hết giờ đẩy các tick cuối cùng sát mốc; ngày > 99 hiển thị 99 nhưng giờ/phút là phần dư thật (P2).

## 5. Nút dừng, tab ẩn
- Click đảo `paused`, cập nhật `aria-pressed`, `stop()` hoặc `tick()`.
- `visibilitychange`: tab ẩn → `stop()`, tab hiện → `tick()` trừ khi đang dừng. Đáp ứng WCAG 2.2.2 (nút) và tiết kiệm CPU (kế hoạch §7).
- Khởi động: `if (endMs <= Date.now() || (!document.hidden && !this.paused)) this.tick()`: hết giờ thì luôn tick một lần để áp hành vi, kể cả khi tab ẩn/đang dừng.
- Tên nút cố định, chỉ `aria-pressed` đổi (T03-A1).

## 6. Hết giờ: 3 kiểu
| `data-expiry` | Phần tử bị ẩn | Ghi chú |
|---|---|---|
| `leave_zero` | không ẩn | 4 ô `00` |
| `hide_timer` | chính `<countdown-timer>` | nút dừng nằm trong nên ẩn theo |
| `hide_section` | `.countdown-timer` (root, `closest`) | **không ẩn** khi `window.Shopify?.designMode` (editor vẫn thấy thanh `00`) |
**Hoãn ẩn khi focus (WCAG 2.4.3).** Vấn đề: ẩn phần tử đang giữ focus làm focus rơi về `body`. Giải pháp: nếu `el.contains(document.activeElement)` thì thêm `focusout` và chỉ `el.hidden = true` khi `relatedTarget` không còn nằm trong `el`; không thì ẩn ngay. (Biên bản §0, perf T04.) Đã đo: 3 engine, tick tự nhiên và lúc kết nối (T04-N1).
**Nhược/ghi nhận:** `hide_timer`/`hide_section` co thanh một lần khi đang xem (được phép, Biên bản G2a). Trong cửa sổ ≤ 26 h ở `local` JS áp, nên co một lần (P2).

## 7. Cách khác đã cân nhắc
| Phương án | Vì sao không |
|---|---|
| Không JS, chỉ hiện ngày | Biên bản: không đúng thiết kế đếm ngược |
| `setInterval(1000)` | Lý do loại chưa được ghi nhận (chọn `setTimeout` canh giây theo kế hoạch §7); cần hỏi js-builder/lead |
| `live region` cho đồng hồ | AC 4: đồng hồ KHÔNG là live region; mốc đọc qua `<time>` ẩn |

## 8. Tự kiểm tra / Checklist khi sửa file này
1. `wc -c assets/countdown-timer.js` thô ≈ 3.078 B; min/gzip kiểm lại: kỳ vọng 1.735 / 872 B (trần 1,7 KB).
2. Fixture hẹn +2 phút: giây giảm mỗi ~1 s, 0 long task; so đồng hồ máy: lệch ≤ 1 s.
3. Đổi múi giờ máy VN ↔ LA với `local`: chênh đúng 15 h; `shop`: không đổi.
4. Bấm nút dừng: `aria-pressed="true"`, số đứng yên; bấm lại: chạy tiếp.
5. Chuyển tab ẩn rồi hiện: số khớp thời gian thật.
6. Hết giờ cả 3 kiểu: `leave_zero` 4 ô `00`; `hide_timer` thanh còn nhưng timer ẩn; `hide_section` thanh ẩn (ngoài editor, giữ trong editor).
7. Đặt focus vào nút dừng rồi hết giờ với `hide_timer`: phần tử chưa ẩn tới khi Tab đi chỗ khác.
8. Section Rendering ×5: 0 listener còn sót, 1 timeout/instance.
9. Ngày sai: console 0 lỗi, không timer.

## Câu hỏi mở
- Trần JS: 1.735 B so với "1,7 KB" (1.700 hay 1.741 B?) cần lead/chủ dự án xác nhận cách tính KB.
- Lý do `1005` ms và loại `setInterval`: chưa ghi nhận, cần hỏi js-builder.
- Lý do tách số thay vì parse chuỗi: chưa ghi nhận, cần hỏi js-builder.

Cập nhật tài liệu này khi: đổi tên thuộc tính `data-*`, đổi cách tính mốc, thêm/bớt kiểu hết giờ, đổi kích thước byte, hoặc đổi markup nút dừng trong section.
