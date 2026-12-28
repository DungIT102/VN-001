# site-header.js — lý do, giải pháp, ưu nhược điểm

File: `assets/site-header.js`
Liên quan: [site-header-liquid.md](site-header-liquid.md) · [header-group-json.md](header-group-json.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/site-header.md` · báo cáo `docs/reports/site-header.md`

Custom element `<site-header>` (PRD-04). Viết tay, không minify trong repo (Theme Store cấm file đã minify). Section `sections/site-header.liquid` in `<script src defer>` **chỉ khi `sticky` bật**. Việc của nó: (1) giữ `--stf-sh-height` trên `<html>` đúng với chiều cao header (giá trị đầu tiên do script ngắn trong section ghi, FIX-85, mục 2.7); (2) đặt `data-stuck` khi dính và đã cuộn qua các section phía trên: **nguồn trạng thái duy nhất** cho "trong suốt hay đặc" và cho bóng (FIX-22, FIX-24); (3) đặt `data-hidden` khi cuộn xuống (chỉ khi `hide_on_scroll` bật). Từ FIX-24 JS **không còn** `data-transparent`, `data-solid`, `IntersectionObserver`: trong suốt là CSS thuần ([site-header-liquid.md](site-header-liquid.md) mục 4). Mọi chuyển động là CSS; file này chỉ ghi trạng thái.

## 0. Trước khi sửa tay
- Nguồn sự thật: code, rồi Biên bản `docs/plans/site-header.md` (các dòng 2026-11-30 về trần JS).
- Không có generator. Cờ ghi là `data-stuck` và `data-hidden`: CSS trong section đọc đúng tên này; đổi tên một bên thì bên kia không báo lỗi, chỉ không chạy. **Tên cũ `data-transparent` và `data-solid` đã bỏ (FIX-24): CSS hay code viết tay theo tên cũ KHÔNG báo lỗi, chỉ không bao giờ khớp.**
- Dự án không còn trần byte JS (người dùng bỏ 2026-12-17); byte chỉ là số ghi nhận (mục 6).

## 1. Hợp đồng
| Mục | Giá trị |
|---|---|
| Tên thẻ | `site-header` (phần tử gốc của section; bảo vệ bằng `customElements.get('site-header') \|\|`) |
| Thuộc tính đọc | `data-sticky`, `data-hide-on-scroll` (do Liquid in) |
| Thuộc tính ghi | `data-stuck`, `data-hidden` (chỉ JS ghi, chỉ CSS site-header đọc) |
| Biến CSS ghi | `--stf-sh-height` trên `document.documentElement`: chỉ ghi khi chiều cao mới khác giá trị đang có. Nơi ghi thứ hai: script trong `sections/site-header.liquid` (mục 2.7) |
| Sự kiện phát | Không |
| Sự kiện nghe | `scroll` (passive, trên `window`), `focusin` (trên chính phần tử, chỉ khi `data-hide-on-scroll`) |
| Phụ thuộc DOM | Cha `.shopify-section` (wrapper) để tính `heightAbove(sectionWrapper)` (tổng `offsetHeight` các `.shopify-section` phía trên) |
| Phương thức | `heightAbove(sectionWrapper)` (nội bộ, dùng bởi `update`) |
| Hằng | `DIRECTION_CHANGE_THRESHOLD = 8` (px) |
| Vị trí hằng (FIX-29) | trong khối `if (!customElements.get(…))`: hai header in script hai lần, khai báo ở cấp cao nhất sẽ ném SyntaxError. Kiểm: `tools/qa/script-redeclare.cjs` |
| Trạng thái ban đầu | Do CSS: section đầu mang `data-transparent-header-ready` và header chưa có `data-stuck` thì trong suốt (không cần JS) |
| Trạng thái nội bộ | `this.abortController`, `this.resizeObserver`, `this.frameId` (id rAF) |

## 2. Quyết định
### 2.1 (đã bỏ ở FIX-24) IntersectionObserver trên section hero
**Vấn đề (hiện trạng trước FIX-24, đo 2026-12-17 ở `docs/plans/fix-motion.md` mục 1).** `data-transparent` giữ đến hết slideshow vì IO quan sát section đầu: ở `y = 700` nền vẫn `rgba(0,0,0,0)`. Người dùng muốn header chỉ trong suốt ở vị trí gốc, cuộn đi thì đặc, cuộn về lại trong suốt.
**Giải pháp.** Bỏ IO, `data-transparent`, `data-solid`. Trạng thái duy nhất là `data-stuck` (mục 2.6): CSS trong suốt khi có `[data-transparent-header-ready]` ở section đầu và header **không** có `data-stuck`. Sticky tắt thì JS không chạy, `data-stuck` không bao giờ được đặt, header luôn trong suốt trên hero (đúng ý, vì nó cuộn đi cùng trang).
**Ưu.** Một nguồn trạng thái thay cho ba; bớt một observer. **Nhược.** Tải lại trang giữa trang có thể nháy đặc ngắn (Biên bản fix-motion: mặc định chấp nhận); trong suốt phụ thuộc `:has()` (đã có từ trước).
**Cách khác (đã bỏ trước đó).** Phần tử sentinel: bỏ từ Biên bản 2026-11-30 C2.

### 2.2 (đã bỏ ở FIX-24) Quét lại khi editor nạp/gỡ section
Trước đây nghe `shopify:section:load/unload` để `observe()` lại hero. Không còn observer nên không còn người nghe; code hiện tại không có `shopify:section:*`. Trong editor, trạng thái đúng nhờ CSS và `data-stuck` đọc lại ở lần cuộn/khung kế tiếp.

### 2.3 Ngưỡng ẩn tính lười, không phụ thuộc vị trí cuộn lúc nạp
**Vấn đề (code-reviewer T03, P1 và P2).** Nếu tính ngưỡng một lần lúc connect thì sai khi trang nạp lại giữa chừng, hoặc khi section phía trên đổi cao (thanh thông báo xuống dòng).
**Giải pháp.** Trong hàm `update` (chạy trong rAF của sự kiện cuộn), đọc trước, ghi sau: `heightAbove`, `y = scrollY`, `hideLimit = heightAbove + offsetHeight`, `isFocusedInside = :focus-within`. Rồi `data-hidden` chỉ khi `hide_on_scroll` bật (`canHide`).
**FIX-24: chống rung (ngưỡng 8 px).** Hiện trạng đo trước FIX-24: cuộn rung ±2 px × 10 làm `data-hidden` đổi 10 lần. Nay có `turnAnchorY` (điểm xa nhất đã đạt theo hướng hiện tại) và hằng `DIRECTION_CHANGE_THRESHOLD = 8`:
- `y <= hideLimit` (còn trong vùng header/section trên): `isScrollingDown = false`, neo = `y` → luôn hiện khi về vị trí gốc.
- Đang cuộn theo hướng hiện tại (xuống: `y >= turnAnchorY`; lên: `y <= turnAnchorY`): chỉ dời neo.
- Đi ngược hướng hiện tại: chỉ khi `|y - turnAnchorY| >= 8` mới đổi hướng và neo lại.
Rồi `toggleAttribute('data-hidden', isScrollingDown && !isFocusedInside)`. Ví dụ: đang xuống ở `y = 500`, cuộn lên 2 px (`y = 498`): chưa đổi hướng, vẫn ẩn; lên 8 px (`y = 492`): đổi hướng, hiện. Con số 8 là "khoảng 8 px" đã nói với người dùng (Biên bản fix-motion mục 0); AC 24-N2: rung ±2 px × 10 → 0 lần đổi.
**Ưu.** Đúng với thanh thông báo cao thay đổi; một lần đọc layout mỗi frame, trước khi ghi; không rung. **Nhược.** Đọc `offsetHeight` mỗi frame cuộn (trước FIX-22 chỉ khi cuộn xuống; số đo sau là của bản cũ: tối đa 3,7 ms với CPU ×4 chậm, T03-P2; không long task > 50 ms).
**Phụ thuộc cần biết.** Ngưỡng cộng chiều cao của thanh thông báo, nên thanh cao hơn thì header ẩn muộn hơn (xem [impact-map.md](impact-map.md)).

### 2.4 Không ẩn khi có focus bên trong
**Vấn đề.** Header trượt đi khi đang focus bên trong làm focus bị che (WCAG 2.2 mục 2.4.11).
**Giải pháp.** `focusin` bỏ `data-hidden`; điều kiện ẩn có `!isFocusedInside` (`this.matches(':focus-within')`).
**Nhược.** Người dùng bàn phím giữ focus trong header thì header không bao giờ tự ẩn.

### 2.5 Chỉ nạp khi `sticky` bật
**Vấn đề.** Header không sticky cuộn đi theo trang, nên không cần theo dõi cuộn hay chuyển sang đặc.
**Giải pháp (người dùng yêu cầu sửa P2, 2026-11-30).** Liquid chỉ in thẻ `<script src>` (và script ghi sớm ở mục 2.7) khi `sticky`. Trong suốt ở đầu trang do CSS `:has()` (không cần JS). Trong code: `connectedCallback` gắn `ResizeObserver` rồi `return` sớm nếu không có `data-sticky`.
**Nhược.** `hide_on_scroll` vô hiệu khi tắt sticky (đã nói trong `info`). `--stf-sh-height` không có khi tắt sticky → CSS dùng giá trị dự phòng 56 px.

### 2.6 `data-stuck`: bóng khi cuộn (FIX-22)
**Vấn đề.** Header bỏ viền dưới (chủ dự án yêu cầu); bóng chỉ nên hiện khi header đang dính và trang đã cuộn. CSS thuần không biết "đã cuộn qua các section phía trên" (phương án chỉ CSS bị loại; lý do ở `docs/plans/fix-header-shadow.md`).
**Giải pháp.** `this.toggleAttribute('data-stuck', y > 0 && y >= heightAbove)`: dính khi `scrollY > 0` và `scrollY ≥` tổng `offsetHeight` các section phía trên. Dùng `offsetHeight` và `scrollY`, **không dùng `getBoundingClientRect`**: khi header ẩn, `transform: translateY(-100%)` làm rect sai. Một listener `scroll` và một rAF (`this.f`) cho cả `data-stuck` lẫn `data-hidden`; chạy **cả khi `hide_on_scroll` tắt** (chỉ cần `data-sticky`); `this.f = requestAnimationFrame(update)` ngay lúc kết nối nên trạng thái đúng khi trang nạp giữa chừng. `focusin` chỉ đăng ký khi `canHide`. `disconnectedCallback` gỡ `data-stuck`.
Từ FIX-24 `data-stuck` còn là nguồn "đã đặc": CSS đọc `:not([data-stuck])` để trong suốt. Cũng từ FIX-24 `this.f` đổi tên `this.frameId`. **Ưu.** Không thêm listener hay rAF. **Nhược / giới hạn.** Đổi chiều cao section phía trên (ví dụ thanh thông báo xuống dòng) chỉ cập nhật ở lần cuộn kế tiếp, không có observer riêng. Đo (Chromium): JS gzip 749 → 806 B (+57 B).

### 2.7 Ghi `--stf-sh-height` sớm (FIX-85)
**Vấn đề.** File này nạp `defer`, nên lần ghi đầu xảy ra sau khi cả trang đã dựng. Ghi một biến lên `<html>` lúc đó làm trình duyệt tính lại style toàn trang. Đo khi chặn riêng lệnh ghi này (trang chủ 375, CPU×4, theme dev, chặn script Shopify, 6 lượt): TBT 107 → 2 ms, long task 276 → 113 ms.

**Giải pháp.** Script nội tuyến ngay sau `</site-header>` ghi biến khi DOM còn nhỏ ([site-header-liquid.md](site-header-liquid.md) mục 5). `ResizeObserver` ở đây so chiều cao với giá trị đang có trên `<html>` và chỉ ghi khi khác:
```js
const height = this.offsetHeight;
if (height === headerHeight) return;
headerHeight = height;
if (height !== parseFloat(rootStyle.getPropertyValue('--stf-sh-height'))) rootStyle.setProperty('--stf-sh-height', height + 'px');
```
`headerHeight` chặn việc đọc lại khi chiều cao không đổi; phép so thứ hai chặn việc ghi đè đúng giá trị script sớm vừa ghi.

**Ưu.** Bớt một lần tính lại style cả trang. **Nhược.** Thêm một script nội tuyến, một lần đọc layout sớm, và biến nay có hai nơi ghi.

**Số đo** (nguồn: Lịch sử `docs/tasks/fix-85.md`; trang chủ 375, CPU×4, chặn script Shopify, 8 lượt xen kẽ, trung vị [khoảng]):
| Chỉ số | Trước | Sau |
|---|---|---|
| TBT | 86 [79..135] ms | 1,5 [0..31] ms |
| Tính kiểu + bố cục | 843 [813..957] ms | 755 [738..777] ms |
| Long task | 246 [179..308] ms | 209 [156..290] ms (hai khoảng chồng nhau: chưa chứng minh được là giảm) |
| CLS | 0 | 0 |

**Điểm Lighthouse trang thật CHƯA chứng minh được là tăng.** Trên theme review, mobile 5 lượt: 83, 77, 52, 62, 74 (trung vị 74); đợt trước 3 lượt: 85, 85, 91. Máy đo hai đợt không cùng tốc độ nên không so được; phải đo xen kẽ cũ/mới lại. Lợi ích mới chỉ thấy ở phép đo đã chặn script Shopify.

## 3. Vòng đời
| Bước | Việc |
|---|---|
| `connectedCallback` | Tạo `AbortController`; tạo `ResizeObserver` quan sát chính nó: khi `offsetHeight` đổi và khác giá trị đang có trên `<html>` → ghi `--stf-sh-height` (mục 2.7); nếu có `data-sticky` thì đăng ký `scroll` passive, chạy `update` một lần trong rAF; `focusin` chỉ khi có thêm `data-hide-on-scroll` |
| Cuộn | `this.frameId ||= requestAnimationFrame(update)`: tối đa một lần mỗi frame |
| `disconnectedCallback` | `abort()` (gỡ listener), `resizeObserver.disconnect()`, `cancelAnimationFrame`, `removeAttribute('data-stuck')` và `'data-hidden'`, `removeProperty('--stf-sh-height')` |
**Bẫy.** `scroll` được đăng ký trên `window` (`addEventListener` trần) với `{ signal }`: gỡ bằng `abort()`, không cần `removeEventListener` thủ công. Observer lưu trên `this`, nên mỗi instance riêng. Nhiều instance `site-header` trên một trang không được hỗ trợ (cả hai ghi cùng `--stf-sh-height`): không có kịch bản như vậy trong kế hoạch. File và script sớm vẫn được viết để hai header không ném lỗi.

## 4. Trong theme editor
- Đổi setting: section render lại, phần tử cũ `disconnectedCallback`, phần tử mới `connectedCallback`: đã kiểm bằng `shopify:section:load` trong fixture. **Editor thật (đổi sticky/ẩn/lớp phủ/màu): CHỜ NGƯỜI (T04-N3).**
- Thêm hoặc xóa section đầu trang: không còn người nghe `shopify:section:*` (mục 2.2); trong suốt do CSS đọc `[data-transparent-header-ready]` nên tự đúng. Cần kiểm lại ở editor thật (CHỜ NGƯỜI).

## 5. Khả năng truy cập và reduced-motion
JS không đổi focus, không tạo ARIA. Chuyển động trượt do CSS và chỉ chạy khi `prefers-reduced-motion: no-preference`; với reduced-motion header vẫn ẩn/hiện nhưng không có transition. Không ẩn khi focus bên trong (mục 2.4).

## 6. Hiệu năng
| Hạng mục | Số đo | Điều kiện |
|---|---|---|
| Kích thước raw | 3.054 B (sau FIX-24; FIX-22: 3.081 B; trước đó 2.620 B). **Đã cũ:** file đổi ở FIX-85, chưa đo lại | `wc -c assets/site-header.js`, 2026-12-17 |
| FIX-85 vòng 1 | +23 B gzip (vòng 2 sau đó chỉ ghi G1–G4 ĐẠT, không ghi byte) | `docs/tasks/fix-85.md` |
| Gzip của file raw | 1.174 B | `gzip -c assets/site-header.js`, 2026-12-17 |
| Gzip FIX-22 (bản min) | 749 → 806 B; kế hoạch fix-motion ghi "hiện 806 B gz" làm số ghi nhận | `docs/tasks/fix-header-shadow.md`, `docs/plans/fix-motion.md` |
| Min / gzip của bản min sau FIX-24 | 1.498 B / 682 B | `tools/qa/js-size.cjs`, 2026-12-17 |
| Tác vụ cuộn | tối đa 3,7 ms | T03-P2, CPU ×4 |
| Long task > 50 ms | 0 | T06 |
**Không còn trần byte JS** (người dùng bỏ 2026-12-17; các trần 0,8 → 1,7 KB và 16 KB trong Biên bản cũ hết hiệu lực). Cổng là Perf > 90, A11y = 100.

## 7. Cách kiểm byte
Minify bằng công cụ của bạn (ví dụ `esbuild --minify`) rồi `wc -c`; `gzip -c <file> | wc -c`. Lệnh và công cụ minify js-builder đã dùng không được ghi lại: chưa xác minh.

## 8. Phạm vi ảnh hưởng
- Đọc: không đọc `data-transparent-header-ready` nữa (CSS đọc). JS chỉ đọc `data-sticky`, `data-hide-on-scroll`.
- Ghi: `--stf-sh-height` (cùng ghi với script sớm trong section; nhiều section và snippet đọc, danh sách ở [impact-map.md](impact-map.md)), hai cờ `data-stuck`, `data-hidden` (chỉ CSS site-header đọc).
- Phụ thuộc cấu trúc: wrapper phải là `.shopify-section` chứa trực tiếp `<site-header>` (để tính `heightAbove`). CSS trong suốt cần `<main>` là cha trực tiếp của các section nội dung (selector `main > .shopify-section:first-child`); đổi layout (`layout/theme.liquid`) làm gãy trong suốt.

## 9. Tự kiểm tra / Checklist khi sửa file này
1. Tải trang bình thường, header sticky, bọc `document.documentElement.style.setProperty` để đếm: `--stf-sh-height` được ghi đúng 1 lần (từ script sớm), file này ghi 0 lần. Sau tải, đổi bề rộng và chữ 200 %: biến = `offsetHeight` của header (± 0,5 px) ở 1440, 768, 375, 320.
2. Chặn font, `/` với fixture `?view=qa-site-header` ở 1440: CLS = 0 qua tải, 3 lần trong suốt↔đặc, 3 lần ẩn/hiện.
3. Cuộn xuống quá (header + section phía trên) thì `<site-header>` có `data-hidden`; cuộn lên 8 px trở lên thì mất; lên 2 px thì vẫn ẩn.
4. Tab vào Menu khi đang ẩn → `data-hidden` mất.
5. Trang có hero đánh dấu `data-transparent-header-ready`: `y = 0` không `data-stuck` và nền header `rgba(0,0,0,0)`; cuộn qua vị trí gốc: có `data-stuck`, nền đặc; cuộn ngược về: trong suốt lại. Grep `data-solid|data-transparent` trong `assets/site-header.js` → 0 (ngoài chuỗi chú thích `data-transparent-header-ready`).
5b. Cuộn rung ±2 px × 10: `data-hidden` đổi 0 lần (AC 24-N2).
6. Tắt sticky: không có request `site-header.js`.
7. Xóa phần tử khỏi DOM: `getComputedStyle(document.documentElement).getPropertyValue('--stf-sh-height')` rỗng.
8. FIX-22: ở 1440 và 375, `scrollY = 0` → không `data-stuck`; cuộn qua section phía trên → có `data-stuck`; `hide_on_scroll` tắt vẫn có `data-stuck`. **Chưa kiểm:** Firefox, WebKit, editor thật.
9. Editor: thêm hero đầu trang không cần tải lại, header chuyển trong suốt (CHỜ NGƯỜI; không còn người nghe `shopify:section:*`).

**Chưa kiểm (FIX-85):** hai header và gắn lại section chỉ thử trên trang tĩnh; tắt JS trên Firefox; menu xổ 1440.

Cập nhật tài liệu này khi: đổi nơi ghi `--stf-sh-height` (file này hoặc script sớm), đổi cách tính `data-stuck`/`heightAbove`, đổi ngưỡng 8 px, đổi tên cờ `data-*`, đổi tên `--stf-sh-height`, đổi selector hero, hoặc PRD-05/11 thêm người nghe/ghi.
