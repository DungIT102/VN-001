# search-drawer.js — lý do, giải pháp, ưu nhược điểm

File: `assets/search-drawer.js`
Liên quan: [search-drawer-results-js.md](search-drawer-results-js.md) · [search-drawer-liquid.md](search-drawer-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [site-header-liquid.md](site-header-liquid.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md)

Custom element `<search-drawer>` (PRD-09), phần JS NHỎ chạy ở mọi trang: mở drawer khi bấm icon kính lúp, trả focus khi đóng, nạp lười module kết quả lần mở đầu. Viết tay, không sinh bằng script, không minified trong repo. Cùng mẫu với [cart-drawer-js.md](cart-drawer-js.md).

## 0. Trước khi sửa tay
Nguồn sự thật: file. Selector `[data-search-drawer-trigger]` (đặt ở `site-header.liquid`) và `data-results-src` (đặt ở `search-drawer.liquid`) là hợp đồng: đổi tên không báo lỗi.

## 1. Vì sao tách đôi và vì sao trần 1,3 KB
- **Vấn đề.** Logic tìm kiếm (debounce, hủy request, tab, live) không cần ở mọi trang.
- **Giải pháp.** File nhỏ mọi trang (mở/đóng) + ES module `search-drawer-results.js` `import()` lần mở đầu (Biên bản T03a/§0).
- **Số đo.** Raw 2.193 B (`wc -c`); minified 1.294 B / 637 B gzip (T03a, lead đo; chưa đo lại bằng tay trong lượt này). Trần ban đầu 0,8 KB; người dùng "chốt" nâng lên 1,3 KB để **giữ trả focus về icon theo WCAG 2.4.3**. Toàn theme 9 file JS: 21.064 B min / 9.155 B gzip ≤ 16 KB.
- **Sau FIX-53** (`js-size.cjs`, 2026-12-24): 1.680 B minified / 716 B gzip. Không còn trần byte JS (CLAUDE §1, từ 2026-12-17); các trần ở trên là lịch sử.
- **Nợ mốc template:** gộp trình mở drawer chung cho cart + search (sửa `cart-drawer.js`, tiết kiệm ~1 KB).
- **Cách khác:** một file duy nhất (tổng hai phần 1.294 + 2.479 = 3.773 B min mọi trang, vượt trần 1,3 KB); render client không dùng (xem search-drawer-liquid mục 1).

## 2. Hợp đồng
| Mục | Giá trị | Ghi chú |
|---|---|---|
| Tên thẻ | `search-drawer` | `sections/search-drawer.liquid`; bọc `<dialog>`; bảo vệ `customElements.get` chống định nghĩa 2 lần |
| `data-results-src` | URL `search-drawer-results.js` | Thiếu → `pending = 1`, drawer vẫn mở, không nạp module |
| `data-section-id` | `section.id` | so với `event.detail.sectionId` khi editor chọn section (FIX-53, mục 3.1) |
| `data-error-text` | — | không đọc ở file này |
| Phương thức | `open(trigger = null)`, `close()`, `upgrade()` | `open()` không có `trigger` thì khi đóng không trả focus về đâu |
| Trigger | `[data-search-drawer-trigger]` trên link search header | nhiều link cùng thuộc tính cũng chạy |
| Nhận | `click`, `keydown` (chỉ Space), `shopify:section:load`, `shopify:section:select`, `shopify:section:deselect`, `close` (dialog) | gắn trên `document`, một `AbortController` |
| Phát | không | |
| Hành vi | `upgrade()` đặt `role="button"` + `aria-haspopup="dialog"` | không JS: vẫn là link `/search` |
| Bỏ qua | `defaultPrevented`, `button`≠0, `repeat`, Meta/Ctrl/Shift/Alt | Ctrl+click vẫn mở `/search` (T03a-N1) |

## 3. Vòng đời
- `connectedCallback`: tạo `AbortController`, lấy `dialog`, `upgrade()`, gắn 6 listener (`{ signal }`): 5 trên `document`, 1 trên dialog.
- Mở: `open(trigger)` lưu `trigger`, gọi `dialog.showModal()`; lần đầu `import(src).then(m => signal.aborted || m.attach(this, signal)).catch(() => 0)`. Lỗi tải module bị nuốt, **không thử lại** (`pending` giữ truthy).
- `close`: `setTimeout` rồi `trigger.focus()` nếu `trigger.isConnected`, dialog đã đóng và `activeElement` là `body` hoặc nằm trong dialog (WebKit đặt focus sau `close`).
- `disconnectedCallback`: `abort()`, đặt `abort/pending/trigger = null`. Kết quả đo T03a-R1: số listener `document` 3 → 0 → 3 qua gỡ/gắn/`outerHTML`, `showModal` đúng 1 lần.
- Editor: `shopify:section:load` gọi lại `upgrade()` (header nạp lại làm link mất `role`).

### 3.1 Theme editor: chọn section thì ngăn mở (FIX-53, 2026-12-24)
- **Vấn đề.** Chọn Search drawer trong editor thì khung xem trước không đổi; sửa thiết lập khi ngăn đang mở thì ngăn đóng. Tài liệu Shopify yêu cầu phần đang chọn phải hiện và ở nguyên.
- **Giải pháp.** `shopify:section:select` có `detail.sectionId` bằng `data-section-id` thì `open()`; `shopify:section:deselect` thì `close()`. Sau mỗi lần vẽ lại, editor bắn `select` lần nữa nên thẻ mới tự mở. Không nghe sự kiện khối: section này không nhận khối.
- **Ưu.** Khách không bị ảnh hưởng (sự kiện chỉ có trong editor), 0 request thêm. **Nhược.** Thêm byte vào file nạp ở mọi trang.
- **Cách khác.** Mở sẵn bằng Liquid khi `request.design_mode`: loại vì che trang ngay khi vào editor.
- **Kiểm.** `node qa/editor-drawers.cjs` (sự kiện mô phỏng): 0 trượt ở Chromium, Firefox, WebKit. Theme editor thật (E22): **CHƯA KIỂM**.

## 4. Bẫy
1. **`pending` trong code** chứa Promise hoặc `1` (code-reviewer P2: khó đọc).
2. Ô nhập có chữ + Esc: lần 1 xóa, lần 2 đóng (hành vi gốc `type=search`, người dùng "ok").
3. Hai drawer cùng mở: bấm cart rồi search: chỉ 1 dialog (T03a-N1).
4. `window.Shopify.routes.root` ở module, không ở file này.

5. **`import()` phải nhận URL đầy đủ** (FIX-42, 2026-12-23): `import(new URL(src, location.href))`. File là script thường; theme editor nạp nó từ tên miền khác, `import('//…')` sẽ lỗi và bị nuốt, ngăn tìm kiếm không ra kết quả **chỉ trong editor**. Lý do: [cart-drawer-js.md](cart-drawer-js.md) mục 1.1. Máy kiểm: `node qa/cross-origin-import.cjs cross`, ca `c-search-drawer`.

## 5. Kiểm
| Lần | Kết quả | Điều kiện |
|---|---|---|
| N1 27/27 | ĐẠT | Chromium, Firefox; WebKit **CHƯA KIỂM** (mất phiên) |
| 0 request module trước mở, 1 sau 27 lần mở | ĐẠT | T03a-N1 |
| Editor nạp lại section | **CHỜ NGƯỜI** (T03a-N2) | |

## 6. Tự kiểm tra
1. `node qa/js-size.cjs ../assets/search-drawer.js` (từ `tools/`): ≈ 1.680 B min / 716 B gzip (số ghi nhận).
2. Mọi trang: đúng 1 `script[src*="search-drawer.js"]` có `defer`; 0 request `search-drawer-results.js` trước khi mở.
3. Click icon: dialog mở, focus ở `#SearchDrawer-Input`; Esc: focus về icon (Enter, Space, chuột).
4. Ctrl+click icon: mở `/search`, drawer không mở.
5. Trong console: `document.querySelectorAll('search-drawer').length` = 1.
6. Gỡ rồi gắn lại thẻ: mở một lần chỉ gọi `showModal` một lần.
7. (FIX-53) `node qa/editor-drawers.cjs chromium`: mã thoát 0.

Cập nhật tài liệu này khi: đổi selector trigger, `data-results-src`, tên hợp đồng `attach(el, signal)`, hoặc gộp trình mở với cart-drawer.
