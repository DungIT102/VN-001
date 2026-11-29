# overlay-dialog.js — lý do, giải pháp, ưu nhược điểm

File: `assets/overlay-dialog.js`
Liên quan: [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/overlay-dialog.md` §7

Script nhỏ (IIFE, không custom element) bổ sung cho `<dialog>`: fallback cho trình duyệt chưa có Invoker Commands, đóng khi bấm backdrop, phát sự kiện `overlay:open`/`overlay:close`, trả focus. Viết tay. Nạp một lần, `defer`, mọi trang, từ `layout/theme.liquid`.

## 0. Trước khi sửa tay
Nguồn sự thật: code. Không generator. Các block PRD-03/05/07/09/10 phụ thuộc tên sự kiện và `detail.id`: đổi là gãy chúng. Không có thuộc tính `data-*` nào ngoài `data-overlay-dialog` (đặt bởi snippet).

## 1. Vì sao ủy quyền trên `document`, không custom element
**Vấn đề.** Theme editor thay markup section; init theo instance sẽ mất listener hoặc nhân đôi. **Giải pháp.** Mọi listener gắn một lần trên `document`, không giữ state theo instance. **Ưu:** sống qua Section Rendering (đo: thay `outerHTML` 3 lần, listener document 24→24); nhiều instance chạy độc lập. **Nhược:** không có `disconnectedCallback` để dọn; vài biến module (`opener`, `downOnBackdrop`) là trạng thái toàn cục. **Cách khác:** custom element `<overlay-dialog>` — loại theo Biên bản (lead quyết ủy quyền sự kiện, kế hoạch §7); lý do chi tiết ngoài đó chưa ghi nhận.

## 2. Hành vi
| Phần | Làm gì | Vì sao |
|---|---|---|
| Fallback | Nếu `!('command' in HTMLButtonElement.prototype)`: click vào `[commandfor]` có `command="show-modal"` → `showModal()`; `"close"` → `close()` | Trình duyệt chưa có Invoker Commands |
| Backdrop | `pointerdown` ghi nhận có bắt đầu trên chính `dialog[data-overlay-dialog]` không; `click` có target là dialog **và** `downOnBackdrop` → `close()` | Panel lấp đầy dialog nên target = dialog nghĩa là backdrop; yêu cầu pointerdown cũng ở backdrop để kéo-thả chọn chữ từ panel ra ngoài không đóng nhầm |
| Sự kiện | `overlay:open`, `overlay:close` (bubbles, `detail.id`) trên dialog | PRD-03/05/07/09/10 nạp lười cart/search |
| Khử trùng | `WeakSet opened`: mỗi lần mở chỉ phát `overlay:open` một lần | Đường native phát qua `toggle`, đường fallback phát ngay sau `showModal()`; cả hai có thể xảy ra |
| `toggle` (capture) | `newState === 'open'` và `dialog.open` → `emitOpen` | Đường native không qua click handler |
| `close` (capture) | Xóa khỏi `opened`, phát `overlay:close`, trả focus | `close` không bubble nên bắt capture ở document; phủ cả Esc |
| Trả focus | `setTimeout` một tick: nếu `activeElement` trống / `tabIndex < 0` / còn nằm trong dialog thì `opener.focus()` | WebKit có thể đặt focus sau sự kiện `close` |

## 3. Hợp đồng sự kiện (cho block sau)
```js
document.addEventListener('overlay:open', (e) => { if (e.detail.id === 'cart-dialog') { /* nạp lười */ } });
```
| Sự kiện | Phát trên | `detail` | Khi nào |
|---|---|---|---|
| `overlay:open` | `<dialog>` | `{ id }` | Mở xong, đúng một lần mỗi lần mở |
| `overlay:close` | `<dialog>` | `{ id }` | Mỗi lần đóng (nút, Esc, backdrop) |

## 4. Bẫy và giới hạn đã biết
- **Nút mở/đóng phải `type="button"`**: fallback không `preventDefault`; nút trong form sẽ submit.
- **Opener giữ 1 node:** biến `opener` giữ tham chiếu nút mở. Nếu section chứa nút bị gỡ khi dialog đang mở, node đó còn được giữ tới khi đóng (rò rỉ nhỏ, 1 node); `focus()` trên node đã gỡ không có tác dụng.
- **Chỉ một `opener`:** trên đường native, `opener` không được ghi (chỉ fallback gán), nên trả focus qua `setTimeout` chỉ chạy ở fallback; native do trình duyệt tự trả focus.
- **WebKit native:** đóng bằng chuột thì focus về `<main>` (hành vi trình duyệt; bằng bàn phím đúng). P2, không mở rộng hợp đồng (Biên bản dòng 11).
- Editor thật chưa kiểm (chỉ mô phỏng): nợ ở PRD-03.

## 5. Byte và vòng đời
| Đo | Giá trị |
|---|---|
| raw | 2818 B |
| minified | 1128 B |
| gzip | 582 B (CDN brotli body 648 B) |
| Ngân sách | ≤ 1 KB min+gzip |
Không có `connectedCallback`/`disconnectedCallback`, không `AbortController` (listener tồn tại cùng trang). Không ghi style inline, không đọc layout.

## 6. Tự kiểm tra khi sửa
1. `wc -c assets/overlay-dialog.js` ≈ 2818; gzip bản minified ≤ 1024 B.
2. Chromium native: bấm nút mở → dialog mở, `overlay:open` phát đúng 1 lần (nghe thử bằng listener đếm).
3. Xóa `command` khỏi `HTMLButtonElement.prototype` trước khi nạp → vẫn mở/đóng, `overlay:open` vẫn đúng 1 lần.
4. Bấm backdrop → đóng; nhấn chuột trong panel, kéo ra backdrop rồi thả → KHÔNG đóng.
5. Esc → `overlay:close` phát 1 lần, focus về nút mở (Chromium, Firefox).
6. Thay `outerHTML` của section chứa dialog 3 lần → vẫn mở/đóng được.

## Câu hỏi mở
1. Lý do chọn ủy quyền document thay vì custom element chỉ ghi ở mức "chịu editor nạp lại"; nếu cần lý do sâu hơn hỏi lead/theme-lead.

Cập nhật tài liệu này khi: đổi tên sự kiện/`detail`, đổi selector `data-overlay-dialog`, hoặc byte vượt 1 KB gzip.
