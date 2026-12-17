# site-header.js — lý do, giải pháp, ưu nhược điểm

File: `assets/site-header.js`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [header-group-json.md](header-group-json.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/site-header.md` · báo cáo `docs/reports/site-header.md`

Custom element `<site-header>` (PRD-04). Viết tay, không minify trong repo (Theme Store cấm file đã minify), 3.081 B raw (sau FIX-22). Section `sections/site-header.liquid` in `<script src defer>` **chỉ khi `sticky` bật**. Việc của nó: (1) ghi chiều cao header vào `--stf-sh-height` trên `<html>`; (2) đặt `data-transparent`/`data-solid` theo section đầu trang; (3) đặt `data-hidden` khi cuộn xuống (chỉ khi `hide_on_scroll` bật); (4) đặt `data-stuck` khi dính và đã cuộn qua các section phía trên (FIX-22). CSS đọc các thuộc tính này ([site-header-liquid.md](site-header-liquid.md) mục 4).

## 0. Trước khi sửa tay
- Nguồn sự thật: code, rồi Biên bản `docs/plans/site-header.md` (các dòng 2026-11-30 về trần JS).
- Không có generator. Tên cờ là **một từ** (`data-transparent`, `data-solid`, `data-hidden`): CSS trong section đọc đúng tên này; đổi tên một bên thì bên kia không báo lỗi, chỉ không chạy.
- File viết gọn (tên thuộc tính ngắn `this.a/i/r/f`) để giữ ngân sách byte; khi sửa, giữ đo lại byte (mục 7).

## 1. Hợp đồng
| Mục | Giá trị |
|---|---|
| Tên thẻ | `site-header` (phần tử gốc của section; bảo vệ bằng `customElements.get('site-header') \|\|`) |
| Thuộc tính đọc | `data-sticky`, `data-hide-on-scroll` (do Liquid in) |
| Thuộc tính ghi | `data-transparent`, `data-solid`, `data-hidden`, `data-stuck` (FIX-22; chỉ JS ghi, chỉ CSS site-header đọc) |
| Biến CSS ghi | `--stf-sh-height` trên `document.documentElement` |
| Sự kiện phát | Không |
| Sự kiện nghe | `shopify:section:load`, `shopify:section:unload` (trên `document`), `scroll` (passive), `focusin` (trên chính phần tử) |
| Phần tử mục tiêu | `main > .shopify-section:first-child [data-transparent-header-ready]` |
| Phụ thuộc DOM | Cha `.shopify-section` (wrapper) để tính `heightAbove(wrap)` (tổng `offsetHeight` các `.shopify-section` phía trên) |
| Phương thức | `heightAbove(wrap)` (nội bộ, dùng bởi `update`) |
| Trạng thái ban đầu | Do CSS (`:has()`), JS chỉ chuyển khi đã chạy |
| Trạng thái nội bộ | `this.a` AbortController, `this.i` IntersectionObserver, `this.r` ResizeObserver, `this.f` id rAF |

## 2. Quyết định
### 2.1 IntersectionObserver trực tiếp lên section hero, không sentinel
**Vấn đề.** Cần biết khi header trong suốt đã cuộn qua hero để đổi sang đặc. Nghe `scroll` rồi đo vị trí gây đọc layout liên tục.
**Giải pháp.** `IntersectionObserver` quan sát phần tử `[data-transparent-header-ready]` với `rootMargin: -h + 'px 0px 0px'` (`h` = chiều cao header). Khi hero còn giao với vùng dưới header: `data-transparent`; khi không: `data-solid`. Không còn hero tương thích: gỡ cả hai cờ.
**Ưu.** Không đọc layout trong lúc cuộn cho phần này. **Nhược.** Phải tạo lại observer mỗi khi `h` đổi (rootMargin cố định lúc tạo) và khi editor đổi section đầu.
**Cách khác.** Phần tử sentinel (kế hoạch ban đầu): bị bỏ. Lý do (người dùng "ok" mặc định, Biên bản 2026-11-30 C2): IO quan sát thẳng section ready thì bớt 1 node DOM và bớt byte JS; T03-N2 và T04-P1 (CLS 0) vẫn ĐẠT.

### 2.2 Quét lại khi editor nạp/gỡ section
**Vấn đề (code-reviewer T03, P1).** Trong theme editor, thêm hoặc đổi slideshow đầu trang không chạy lại `connectedCallback` của header, nên JS quan sát phần tử cũ.
**Giải pháp.** Nghe `shopify:section:load` và `shopify:section:unload`, gọi `observe()` trong `requestAnimationFrame` (đợi DOM mới xong).
**Ưu.** Đúng ở editor; đã kiểm functional-qa "editor nạp hero". **Nhược.** Chạy `observe()` cho mọi section nạp/gỡ, kể cả không liên quan (rẻ: chỉ `querySelector` + tạo observer).

### 2.3 Ngưỡng ẩn tính lười, không phụ thuộc vị trí cuộn lúc nạp
**Vấn đề (code-reviewer T03, P1 và P2).** Nếu tính ngưỡng một lần lúc connect thì sai khi trang nạp lại giữa chừng, hoặc khi section phía trên đổi cao (thanh thông báo xuống dòng).
**Giải pháp.** Trong hàm `update` (chạy trong rAF của sự kiện cuộn), đọc trước, ghi sau: `above = heightAbove(wrap)`, `y = scrollY`, `limit = above + offsetHeight`, `focused = :focus-within`. Rồi `data-hidden` chỉ khi `hide_on_scroll` bật (`canHide`) và `y !== last`: ẩn khi `y > last && y > limit && !focused`. (Bản cũ chỉ đọc `limit` khi cuộn xuống, trong vòng lặp riêng; FIX-22 gom vào `heightAbove` và đọc mỗi frame.)
**Ưu.** Đúng với thanh thông báo cao thay đổi; một lần đọc layout mỗi frame, trước khi ghi. **Nhược.** Đọc `offsetHeight` mỗi frame cuộn (trước FIX-22 chỉ khi cuộn xuống; số đo sau là của bản cũ: tối đa 3,7 ms với CPU ×4 chậm, T03-P2; không long task > 50 ms).
**Phụ thuộc cần biết.** Ngưỡng cộng chiều cao của thanh thông báo, nên thanh cao hơn thì header ẩn muộn hơn (xem [impact-map.md](impact-map.md)).

### 2.4 Không ẩn khi có focus bên trong
**Vấn đề.** Header trượt đi khi đang focus bên trong làm focus bị che (WCAG 2.2 mục 2.4.11).
**Giải pháp.** `focusin` bỏ `data-hidden`; điều kiện ẩn có `!this.matches(':focus-within')`.
**Nhược.** Người dùng bàn phím giữ focus trong header thì header không bao giờ tự ẩn.

### 2.5 Chỉ nạp khi `sticky` bật
**Vấn đề.** Header không sticky cuộn đi theo trang, nên không cần theo dõi cuộn hay chuyển sang đặc.
**Giải pháp (người dùng yêu cầu sửa P2, 2026-11-30).** Liquid chỉ in thẻ script khi `sticky`. Trong suốt ở đầu trang do CSS `:has()` (không cần JS).
**Nhược.** `hide_on_scroll` vô hiệu khi tắt sticky (đã nói trong `info`). `--stf-sh-height` không có khi tắt sticky → CSS dùng giá trị dự phòng 56 px.

### 2.6 `data-stuck`: bóng khi cuộn (FIX-22)
**Vấn đề.** Header bỏ viền dưới (chủ dự án yêu cầu); bóng chỉ nên hiện khi header đang dính và trang đã cuộn. CSS thuần không biết "đã cuộn qua các section phía trên" (phương án chỉ CSS bị loại; lý do ở `docs/plans/fix-header-shadow.md`).
**Giải pháp.** `t('stuck', y > 0 && y >= above)`: dính khi `scrollY > 0` và `scrollY ≥` tổng `offsetHeight` các section phía trên. Dùng `offsetHeight` và `scrollY`, **không dùng `getBoundingClientRect`**: khi header ẩn, `transform: translateY(-100%)` làm rect sai. Một listener `scroll` và một rAF (`this.f`) cho cả `data-stuck` lẫn `data-hidden`; chạy **cả khi `hide_on_scroll` tắt** (chỉ cần `data-sticky`); `this.f = requestAnimationFrame(update)` ngay lúc kết nối nên trạng thái đúng khi trang nạp giữa chừng. `focusin` chỉ đăng ký khi `canHide`. `disconnectedCallback` gỡ `data-stuck`.
**Ưu.** Không thêm listener hay rAF. **Nhược / giới hạn.** Đổi chiều cao section phía trên (ví dụ thanh thông báo xuống dòng) chỉ cập nhật ở lần cuộn kế tiếp, không có observer riêng. Đo (Chromium): JS gzip 749 → 806 B (+57 B).

## 3. Vòng đời
| Bước | Việc |
|---|---|
| `connectedCallback` | Tạo `AbortController` (`this.a`); tạo `ResizeObserver` quan sát chính nó: khi `offsetHeight` đổi → ghi `--stf-sh-height` rồi `observe()`; đăng ký `shopify:section:load/unload`; nếu có `data-sticky` thì đăng ký `scroll` passive và chạy `update` một lần; `focusin` chỉ khi có thêm `data-hide-on-scroll` |
| Cuộn | `this.f ||= requestAnimationFrame(update)`: tối đa một lần mỗi frame |
| `disconnectedCallback` | `this.a.abort()` (gỡ listener), `disconnect` IO và RO, `cancelAnimationFrame`, `removeAttribute('data-stuck')`, `removeProperty('--stf-sh-height')` |
**Bẫy.** `scroll` được đăng ký trên `window` (`addEventListener` trần) với `{ signal }`: gỡ bằng `abort()`, không cần `removeEventListener` thủ công. Observer lưu trên `this`, nên mỗi instance riêng. Nhiều instance `site-header` trên một trang không được hỗ trợ (cả hai ghi cùng `--stf-sh-height`): không có kịch bản như vậy trong kế hoạch.

## 4. Trong theme editor
- Đổi setting: section render lại, phần tử cũ `disconnectedCallback`, phần tử mới `connectedCallback`: đã kiểm bằng `shopify:section:load` trong fixture. **Editor thật (đổi sticky/ẩn/lớp phủ/màu): CHỜ NGƯỜI (T04-N3).**
- Thêm hoặc xóa section đầu trang: `shopify:section:load/unload` kích hoạt `observe()` (mục 2.2).

## 5. Khả năng truy cập và reduced-motion
JS không đổi focus, không tạo ARIA. Chuyển động trượt do CSS và chỉ chạy khi `prefers-reduced-motion: no-preference`; với reduced-motion header vẫn ẩn/hiện nhưng không có transition. Không ẩn khi focus bên trong (mục 2.4).

## 6. Hiệu năng
| Hạng mục | Số đo | Điều kiện |
|---|---|---|
| Kích thước raw | 3.081 B (sau FIX-22; trước đó 2.620 B) | `wc -c` 2026-12-17 |
| Gzip FIX-22 | 749 → 806 B | `docs/tasks/fix-header-shadow.md` |
| Min | 1.722 B (trước FIX-22: 1.581 B; trần PRD-04 ≤ 1,7 KB) | `node qa/js-size.cjs ../assets/site-header.js` từ `tools/`, 2026-12-17 |
| Gzip raw | 1.106 B | `gzip -c`, đo 2026-11-30 |
| Gzip của bản min cuối | chưa đo, đo bù ở mốc template (bản min trước vòng sửa 1: 567 B gzip) | |
| Tác vụ cuộn | tối đa 3,7 ms | T03-P2, CPU ×4 |
| Long task > 50 ms | 0 | T06 |
JS theme trang xấu nhất ~7,2 KB / 16 KB (Biên bản). Lịch sử trần: 0,8 → 1,1 → 1,55 → 1,7 KB, mỗi lần người dùng "ok".

## 7. Cách kiểm byte
Minify bằng công cụ của bạn (ví dụ `esbuild --minify`) rồi `wc -c`; `gzip -c <file> | wc -c`. Lệnh và công cụ minify js-builder đã dùng không được ghi lại: chưa xác minh.

## 8. Phạm vi ảnh hưởng
- Đọc: `data-transparent-header-ready` do section đầu trang đặt (hiện chỉ `sections/qa-transparent-ready.liquid`; PRD-11 sẽ thêm).
- Ghi: `--stf-sh-height` (CSS site-header đọc), bốn cờ `data-*` gồm `data-stuck` (chỉ CSS site-header đọc).
- Phụ thuộc cấu trúc: wrapper phải là `.shopify-section` chứa trực tiếp `<site-header>`, và `<main>` là cha trực tiếp của các section nội dung (selector `main > .shopify-section:first-child`). Đổi layout (`layout/theme.liquid`) làm gãy trong suốt.

## 9. Tự kiểm tra / Checklist khi sửa file này
1. `wc -c assets/site-header.js` = 3.081 B raw; bản min ≤ 1,7 KB (hiện 1.722 B, gzip 806 B).
2. Chặn font, `/` với fixture `?view=qa-site-header` ở 1440: CLS = 0 qua tải, 3 lần trong suốt↔đặc, 3 lần ẩn/hiện.
3. Cuộn xuống quá (header + section phía trên) thì `<site-header>` có `data-hidden`; cuộn lên 1 px thì mất.
4. Tab vào Menu khi đang ẩn → `data-hidden` mất.
5. Đầu trang có hero tương thích: `data-transparent`; cuộn qua: `data-solid`, mất `data-transparent`.
6. Tắt sticky: không có request `site-header.js`.
7. Xóa phần tử khỏi DOM: `getComputedStyle(document.documentElement).getPropertyValue('--stf-sh-height')` rỗng.
8. FIX-22: ở 1440 và 375, `scrollY = 0` → không `data-stuck`; cuộn qua section phía trên → có `data-stuck`; `hide_on_scroll` tắt vẫn có `data-stuck`. **Chưa kiểm:** Firefox, WebKit, editor thật.
9. Editor: thêm hero đầu trang không cần tải lại, header chuyển trong suốt.

Cập nhật tài liệu này khi: đổi cách tính `data-stuck`/`heightAbove`, đổi tên cờ `data-*`, đổi tên `--stf-sh-height`, đổi selector hero, đổi trần byte, hoặc PRD-05/11 thêm người nghe/ghi.
