# overlay-dialog.js — lý do, giải pháp, ưu nhược điểm

File: `assets/overlay-dialog.js`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/overlay-dialog.md` §7

Script nhỏ (IIFE, không custom element) bổ sung cho `<dialog>`: fallback cho trình duyệt chưa có Invoker Commands, đóng khi bấm backdrop, phát sự kiện `overlay:open`/`overlay:close`, trả focus về nút mở ở mọi đường (FIX-02, mục 2b). Nơi dùng production đầu tiên: [announcement-bar-liquid.md](announcement-bar-liquid.md). Viết tay. Nạp một lần, `defer`, mọi trang, từ `layout/theme.liquid`.

## 0. Trước khi sửa tay
Nguồn sự thật: code. Không generator. Các block PRD-03/05/07/09/10 phụ thuộc tên sự kiện và `detail.id`: đổi là gãy chúng. Không có thuộc tính `data-*` nào ngoài `data-overlay-dialog` (đặt bởi snippet).

## 1. Vì sao ủy quyền trên `document`, không custom element
**Vấn đề.** Theme editor thay markup section; init theo instance sẽ mất listener hoặc nhân đôi. **Giải pháp.** Mọi listener gắn một lần trên `document`, không giữ state theo instance. **Ưu:** sống qua Section Rendering (đo: thay `outerHTML` 3 lần, listener document 24→24); nhiều instance chạy độc lập. **Nhược:** không có `disconnectedCallback` để dọn; vài biến module (`opener`, `downOnBackdrop`) là trạng thái toàn cục. **Cách khác:** custom element `<overlay-dialog>` — loại theo Biên bản (lead quyết ủy quyền sự kiện, kế hoạch §7); lý do chi tiết ngoài đó chưa ghi nhận.

## 2. Hành vi
| Phần | Làm gì | Vì sao |
|---|---|---|
| Fallback | Nếu `!('command' in HTMLButtonElement.prototype)`: click vào `[commandfor]` có `command="show-modal"` → `showModal()`; `"close"` → `close()` | Trình duyệt chưa có Invoker Commands |
| Backdrop | `pointerdown` ghi nhận có bắt đầu trên chính `dialog[data-overlay-dialog]` không; `click` có target là dialog **và** `downOnBackdrop` → `close()` | Panel lấp đầy dialog nên target = dialog nghĩa là backdrop; yêu cầu pointerdown cũng ở backdrop để kéo-thả chọn chữ từ panel ra ngoài không đóng nhầm |
| Sự kiện | `overlay:open`, `overlay:close` (bubbles, **cancelable**, `detail.id`) trên dialog | PRD-03/05/07/09/10 nạp lười cart/search |
| Khử trùng | `WeakSet opened`: mỗi lần mở chỉ phát `overlay:open` một lần | Đường native phát qua `toggle`, đường fallback phát ngay sau `showModal()`; cả hai có thể xảy ra |
| `toggle` (capture) | `newState === 'open'` và `dialog.open` → `emitOpen` | Đường native không qua click handler |
| `close` (capture) | Xóa khỏi `opened`, phát `overlay:close`, trả focus | `close` không bubble nên bắt capture ở document; phủ cả Esc |
| Ghi nút mở | Mọi click vào `[commandfor]` có `command="show-modal"` tới dialog khớp selector, khi dialog đang đóng và click chưa bị `preventDefault`: `opener = button`, `byPointer = event.detail > 0` | Ghi ở **mọi đường** (native lẫn fallback). WebKit không focus nút khi nhấn chuột nên không dựa vào `activeElement` lúc mở |
| Trả focus | Xem mục 2b | Thay cho điều kiện `tabIndex` cũ (đã bỏ) |

## 2b. Hợp đồng trả focus (FIX-02, 2026-11-30)
Hợp đồng: đóng dialog (Esc, nút đóng, backdrop) thì focus về **đúng nút đã mở**, ở mọi đường mở (chuột, Enter, Space), có hoặc không có Invoker Commands native. Với nhiều nút cùng `commandfor` (announcement-bar có n chevron), mỗi lần mở ghi đè `opener` bằng nút vừa bấm.

**Vấn đề.** Trước FIX-02, `opener` chỉ được ghi ở nhánh fallback, và nhánh trả focus bỏ qua khi `activeElement` có `tabIndex >= 0`. WebKit đặt focus vào track carousel (`tabIndex 0`) sau khi đóng, nên trên announcement-bar focus về track thay vì chevron. Trước đó cũng ghi nhận: WebKit native, đóng bằng chuột thì focus về `<main>`.
**Giải pháp.** (1) Ghi `opener` ở click listener trước `if (hasCommand) return`. (2) Bỏ điều kiện `tabIndex`. (3) Trong `close`: chờ một tác vụ rồi `focus()`, trừ các trường hợp dưới. Ví dụ: WebKit đặt focus vào track *sau* sự kiện `close`; lời gọi `focus()` ở tác vụ kế đến sau, nên thắng.
**Ưu.** Đúng ở cả 3 engine (Chromium, Firefox, WebKit) × native/fallback (báo cáo FIX-02: mọi AC ĐẠT). Không thêm listener ngoài `document`. **Nhược.** Có heuristic (bảng dưới) và `+113 B` gzip.
**Cách khác đã cân nhắc.** Giữ điều kiện `tabIndex`: loại vì chính nó là gốc lỗi (WebKit đặt focus vào track `tabIndex 0`, điều kiện coi đó là "người dùng đã tự đặt focus" nên không trả). Dùng `focusin` để phát hiện người dùng chuyển focus: loại vì trình duyệt tự đặt focus khi đóng cũng sinh `focusin` (Biên bản FIX-02 2026-11-30, lead).

### Khi nào KHÔNG trả focus
| Điều kiện | Vì sao |
|---|---|
| Có `pointerdown` hoặc `keydown` (capture, trên `document`) sau `close` | Người dùng cố ý chuyển focus (Esc keydown xảy ra **trước** `close`, và `close` reset cờ `moved = false`, nên không tính) |
| Dialog đã mở lại trước khi tác vụ chạy (`dialog.open`) | Tránh kéo focus khỏi dialog |
| `opener` không còn trong DOM (`!isConnected`) | Editor thay `outerHTML` section làm nút bị gỡ; `focus()` vô tác dụng, nhưng không ném lỗi |
| Handler `overlay:close` gọi `event.preventDefault()` | Consumer giữ quyền kiểm soát focus |
| Handler `overlay:close` đổi focus **đồng bộ** ra ngoài dialog | Phát hiện bằng so `activeElement` trước và ngay sau `dispatchEvent` |
| Click mở bị `preventDefault` trước khi tới `document` | Native không mở (invoker bị hủy); code giữ cùng hành vi trên mọi đường: `if (... event.defaultPrevented) return` |
| Click mở nhưng dialog vẫn đóng ở tác vụ kế | `setTimeout` xóa `opener` nếu `!dialog.open`, để `opener` cũ không sống sang lần mở/đóng bằng JS khác |

**Bẫy: handler đổi focus BẤT ĐỒNG BỘ.** Code chỉ so `activeElement` ngay sau `dispatchEvent`. Handler gọi `focus()` trong `setTimeout`/`requestAnimationFrame`/`await` sẽ bị nút mở **giật lại** focus ở tác vụ kế. Handler như vậy **phải** gọi `event.preventDefault()`.
```js
document.addEventListener('overlay:close', (e) => {
  if (e.detail.id !== 'my-dialog') return;
  e.preventDefault();                       // giữ focus cho mình
  requestAnimationFrame(() => myInput.focus());
});
```
`overlay:open` cũng `cancelable: true` (vì dùng chung hàm `emit`) nhưng `preventDefault()` **không có tác dụng** (dialog đã mở).

### `focusVisible`
`back.focus({ focusVisible: false })` chỉ khi `quiet = byPointer && !viaKey`: mở bằng chuột (`event.detail > 0`) VÀ đóng không dùng bàn phím (lần nhập cuối là `pointerdown`). Mục đích: không hiện vòng focus thừa sau mở và đóng bằng chuột; đóng bằng Esc/Enter/Space vẫn hiện vòng (WCAG 2.4.7). Mở bằng chuột rồi đóng bằng Esc: `keydown` đặt `viaKey = true`, nên có vòng. **Giới hạn:** Firefox, mở chuột × đóng Esc không vòng; đó là heuristic của trình duyệt (P2 đã biết, báo cáo C1). `focusVisible` là tùy chọn của `focus()`; trình duyệt không hỗ trợ thì bỏ qua (vòng do trình duyệt tự quyết).

## 3. Hợp đồng sự kiện (cho block sau)
```js
document.addEventListener('overlay:open', (e) => { if (e.detail.id === 'cart-dialog') { /* nạp lười */ } });
```
| Sự kiện | Phát trên | `detail` | Khi nào |
|---|---|---|---|
| `overlay:open` | `<dialog>` | `{ id }` | Mở xong, đúng một lần mỗi lần mở. `cancelable` nhưng `preventDefault()` vô tác dụng |
| `overlay:close` | `<dialog>` | `{ id }` | Mỗi lần đóng (nút, Esc, backdrop). `cancelable`: `preventDefault()` chặn việc trả focus (mục 2b) |

## 4. Bẫy và giới hạn đã biết
- **Nút mở/đóng phải `type="button"`**: fallback không `preventDefault`; nút trong form sẽ submit.
- **Opener giữ 1 node:** biến `opener` giữ tham chiếu nút mở. Nếu section chứa nút bị gỡ khi dialog đang mở, node đó còn được giữ tới khi đóng (rò rỉ nhỏ, 1 node); `focus()` trên node đã gỡ bị bỏ qua nhờ `isConnected`.
- **Chỉ một `opener` toàn trang:** hai dialog mở chồng nhau dùng chung một biến; mở dialog thứ hai ghi đè nút của dialog thứ nhất. Chưa kiểm ca lồng nhau (chưa xác minh).
- **Đã sửa ở FIX-02 (2026-11-30):** "WebKit native: đóng bằng chuột thì focus về `<main>`" và "trên đường native `opener` không được ghi". Hai ghi chú cũ không còn đúng; xem mục 2b.
- **Handler `overlay:close` đổi focus bất đồng bộ phải gọi `preventDefault()`** (mục 2b).
- **Firefox:** mở chuột × đóng Esc không có vòng focus (heuristic `focusVisible`, P2).
- Editor thật chưa kiểm (chỉ mô phỏng): nợ ở PRD-03 (AC-T04-N3, CHỜ NGƯỜI).

## 5. Byte và vòng đời
| Đo | Giá trị |
|---|---|
| raw (`wc -c`, 2026-11-30) | 4317 B (trước FIX-02: 2818 B) |
| minified | chưa đo lại sau FIX-02 (trước FIX-02: 1128 B) |
| gzip (min+gzip) | **696 B** sau FIX-02 (trước: 582 B, +113 B; số 696 do lead/js-builder cung cấp, tôi chưa đo lại; 582 + 113 = 695, chênh 1 B do làm tròn) |
| Ngân sách | ≤ 1 KB min+gzip (tổng); FIX-02 cho phép tăng ≤ 150 B |
Không có `connectedCallback`/`disconnectedCallback`, không `AbortController` (listener tồn tại cùng trang). Không ghi style inline, không đọc layout.

## 6. Tự kiểm tra khi sửa
1. `wc -c assets/overlay-dialog.js` ≈ 4317; gzip bản minified ≤ 1024 B (hiện 696 B).
2. Chromium native: bấm nút mở → dialog mở, `overlay:open` phát đúng 1 lần (nghe thử bằng listener đếm).
3. Xóa `command` khỏi `HTMLButtonElement.prototype` trước khi nạp → vẫn mở/đóng, `overlay:open` vẫn đúng 1 lần.
4. Bấm backdrop → đóng; nhấn chuột trong panel, kéo ra backdrop rồi thả → KHÔNG đóng.
5. Esc → `overlay:close` phát 1 lần, focus về nút mở (Chromium, Firefox).
6. Thay `outerHTML` của section chứa dialog 3 lần → vẫn mở/đóng được.
7. Focus: {chuột, Enter, Space} × {Esc, nút đóng, backdrop} × 3 engine → `activeElement` là đúng nút đã bấm (27 tổ hợp, 0 lệch). Với announcement-bar ≥ 2 thông báo: mở từ chevron thứ 2, đóng → focus ở chevron thứ 2, không phải `DIV.carousel__track`.
8. Đóng rồi `pointerdown` ngoài dialog, chờ 100 ms → focus ở lại chỗ vừa bấm. Xóa nút mở trước khi đóng → 0 `pageerror`.
9. Handler `overlay:close` có `preventDefault()` → focus không về nút mở. Handler gọi `.focus()` đồng bộ vào phần tử ngoài dialog → focus ở lại đó.
10. Click mở bị `preventDefault` (listener capture trên nút) → dialog không mở; sau đó `showModal()`/`close()` dialog khác bằng JS → focus không nhảy về nút cũ.
11. Mở bằng chuột, đóng bằng chuột: `back.matches(':focus-visible')` = false; mở và đóng bằng bàn phím: true (kịch bản FIX-02 AC-T01-A1).

## Câu hỏi mở
2. Lead/người dùng: định nghĩa "cố ý chuyển focus" (`pointerdown`/`keydown` sau `close`) đã đủ chưa. Task FIX-02 ghi mặc định "đủ"; chưa có xác nhận riêng.
3. Số byte minified sau FIX-02: chưa đo (cần esbuild `--minify` trong `tools/`).
1. Lý do chọn ủy quyền document thay vì custom element chỉ ghi ở mức "chịu editor nạp lại"; nếu cần lý do sâu hơn hỏi lead/theme-lead.

Cập nhật tài liệu này khi: đổi quy tắc trả focus (mục 2b), đổi tên sự kiện/`detail`, đổi selector `data-overlay-dialog`, hoặc byte vượt 1 KB gzip.
