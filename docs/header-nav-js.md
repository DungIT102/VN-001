# header-nav.js — lý do, giải pháp, ưu nhược điểm

File: `assets/header-nav.js`
Liên quan: [header-nav-liquid.md](header-nav-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [site-header-js.md](site-header-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/header-layouts.md` §7

Custom element `<header-nav>`: mở và đóng các `<details>` dropdown của menu ngang theo chế độ Hover hoặc Click. Viết tay, nạp bằng `<script src defer>` do `snippets/header-nav.liquid` in. **Trách nhiệm duy nhất:** ghi thuộc tính `open` của `<details>`. Không đặt style, không đo layout, không dựng markup.

## 0. Trước khi sửa tay
- Nguồn sự thật: code file này và Biên bản chốt mục 0 (đoạn lead G2a).
- `INLINE_NAV_QUERY = '(min-width: 75em)'` phải khớp breakpoint trong CSS của snippet và của section (xem [header-nav-liquid.md](header-nav-liquid.md) mục 0).
- Hợp đồng DOM đọc vào: thẻ `details`, `summary`, thuộc tính `data-open-on`, `data-header-nav-parent-link`. Đổi tên một trong ba ở snippet: JS không báo lỗi, chỉ mất hành vi.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Thẻ | `<header-nav>` |
| Thuộc tính đọc | `data-open-on` = `hover` hoặc `click` (do snippet ghi) |
| Thuộc tính ghi | `open` trên `<details>` (không ghi gì khác) |
| Hook đọc | `[data-header-nav-parent-link]` (link "View all") |
| Sự kiện phát | Chỉ `click` tổng hợp (`MouseEvent`) lên link "View all" khi bấm chuột trong chế độ Hover |
| Sự kiện nghe | `pointerdown`, `keydown`, `click`, `focusout`, `toggle` (capture) trên phần tử; `pointerenter`/`pointerleave` trên từng `details`; `keydown` Esc, `pointerdown` trên `document`; `change` của `matchMedia` |
| Phương thức | `closeAll(except)` và getter `openDetails`/`isHoverMode` dùng nội bộ; chưa có hợp đồng công khai ngoài `data-*` |
| Nơi gọi | `snippets/header-nav.liquid` (thẻ script) |

## 2. Bảng hành vi
| Thao tác | Hover mode (≥ 75em) | Click mode |
|---|---|---|
| Chuột rê vào mục | Mở ngay (`pointerenter`, chỉ `pointerType === 'mouse'`) | Không làm gì |
| Chuột rời mục và bảng | Đóng sau 200 ms, trừ khi focus bàn phím đang trong bảng (`:focus-visible`) | Không làm gì |
| Chuột bấm tên mục | Đi tới trang của mục (gọi `click` lên link "View all"); không có link thì giữ bảng mở | Mở/đóng theo `<details>` gốc |
| Chạm (touch/pen) | Click mode: chạm mở, chạm lại đóng, URL không đổi | như cột Hover vì không phải `mouse` |
| Enter/Space trên `summary` | Mở/đóng (click do bàn phím sinh ra, `event.detail === 0`) | như nhau |
| Esc | Đóng mọi bảng. Nếu focus đang trong bảng thì trả focus về `summary`; nếu focus ngoài thì không dời | như nhau |
| Bấm ngoài (`pointerdown`) | Đóng | như nhau |
| Focus rời khỏi mục (`focusout` với `relatedTarget` ngoài) | Đóng | như nhau |
| Mở bảng khác | Bảng cũ đóng (`toggle` + `closeAll`) | như nhau |
| Bấm link trong bảng | Đóng bảng trước khi rời trang (tránh bfcache khôi phục bảng đang mở). Ctrl/Meta/Shift/Alt: không đóng | như nhau |
| Thu viewport xuống dưới 75em | Đóng mọi bảng (`matchMedia` `change`) | như nhau |

Giá trị chế độ Hover chỉ có hiệu lực khi `data-open-on="hover"` **và** `inlineNav.matches` (getter `isHoverMode`).

## 3. Hằng số
| Hằng | Giá trị | Ý nghĩa |
|---|---|---|
| `HOVER_CLOSE_DELAY_MS` | 200 | Trễ đóng khi chuột rời; cho phép rê chéo từ mục xuống bảng không bị đóng (WCAG 1.4.13). Con số chọn bởi người làm; AC kiểm "đóng ≤ 500 ms" |
| `INLINE_NAV_QUERY` | `(min-width: 75em)` | Phải khớp CSS |
| `PARENT_LINK_SELECTOR` | `[data-header-nav-parent-link]` | Link "View all" |

## 4. Quyết định
### 4.1 `pointerType` đọc rồi xóa
**Vấn đề.** Trong chế độ Hover, bấm chuột vào `summary` phải đi tới trang mục cha, còn Enter/Space (cũng sinh `click`) phải mở/đóng. Chỉ nhìn `click` thì không phân biệt được. **Giải pháp.** `pointerdown` (capture) ghi `this.pointerType`; `keydown` xóa nó; `handleClick` **đọc rồi đặt lại `''`** (`const { pointerType } = this; this.pointerType = '';`), kèm điều kiện `event.detail > 0`. **Vì sao xóa:** theo chú thích trong code, mỗi `pointerdown` chỉ đỡ cho một `click`, để `click` tổng hợp về sau không bị coi là chuột thật. `click` mà `followParentLink` bắn lên link "View all" bay ngược lên `header-nav` khi giá trị đã xóa, nên không bị xử lý lần hai. **Ưu:** không phụ thuộc sự kiện không chuẩn. **Nhược:** trạng thái ẩn trong instance, phải nhớ đọc-xóa. **Cách khác:** dựa vào `event.detail` một mình; code dùng cả hai (`pointerType === 'mouse'` và `event.detail > 0`); lý do loại phương án một mình chưa được ghi nhận, cần hỏi js-builder.

### 4.2 Hằng nằm trong khối guard
**Vấn đề.** Thẻ `<script defer>` cổ điển in một lần mỗi lần snippet render. Hai header (hoặc editor render lại) in hai lần; `const` ở cấp toàn cục lần hai ném `SyntaxError: already been declared` và cả script hỏng (code-reviewer P1, T03 vòng 1). **Giải pháp.** Toàn bộ `const` đặt bên trong `if (!customElements.get('header-nav')) { … }`. **Nhược:** hằng không dùng được ngoài khối. **Ghi nhận:** `account-loader.js`, `site-header.js`, `footer-accordion.js` còn lỗi cùng kiểu, đề xuất FIX-29 (`docs/progress.md`).

### 4.3 Không JS thì `<details>` vẫn chạy
JS chỉ ghi `open`. Không có script: bấm `summary` mở/đóng bằng `<details>` gốc, mọi link dùng được, `name=` đóng bảng khác ở trình duyệt hỗ trợ (AC 4). Vì thế hover **không** là cách duy nhất mở bảng. Kết quả đã đo: N4 Chromium ĐẠT; **Firefox tắt JS: chưa kiểm** (công cụ treo).

### 4.4 Dọn dẹp
`connectedCallback` tạo `AbortController`, mọi listener truyền `{ signal }`; `disconnectedCallback` gọi `abort()` và `clearTimeout(closeTimer)`. Nghe `document` (Esc, pointerdown) cũng theo signal nên gỡ element là hết rò rỉ. Kiểm: mode `lifecycle` gỡ/gắn 5 lần, đếm listener `document` bằng CDP, hai instance độc lập. **Theme editor thật: chưa kiểm.**

## 5. Byte
| Hạng mục | Số |
|---|---|
| Minified | 2.807 B |
| gzip | 992 B |
JS không còn trần (người dùng bỏ 2026-12-17); chỉ ghi nhận. Bố cục `drawer` không nạp file này (snippet không render). Lighthouse: ghi "đo ở Task.06, xem báo cáo".

## 6. Cách kiểm
Từ `tools/`: `QA_BASE=<url> STORE_PASSWORD=… node qa/header-nav-behavior.cjs <chromium|firefox|webkit> <mode>`; script in PASS/FAIL theo mã AC và thoát 1 khi có FAIL.
| Mode | AC | Nội dung |
|---|---|---|
| `hover` | N1 | rê mở, ở trong bảng 1 s vẫn mở, rời đóng ≤ 500 ms, bấm tên → URL mục cha; `noParentLink` giữ URL |
| `click` | N2a | rê 1 s không mở; bấm mở, bấm lại đóng |
| `touch` | N2b | chạm mở/đóng, URL không đổi |
| `close` | N3 | một bảng mở; bấm ngoài, Tab ra, thu viewport 1440 → 1024 |
| `nojs` | N4 | chặn script / `javaScriptEnabled:false` |
| `lifecycle` | N5, P1 | gỡ/gắn 5 lần, đếm listener, hai instance, số request JS |
| `keyboard` | A1 | Enter/Space, Esc, cây AX (chỉ chromium) |
| `regress` | N6b | stuck, hide_on_scroll, nút Menu ở 1024/375, tìm kiếm |
Kết quả đã có (lịch sử task): N1 và N3 ĐẠT Chromium, Firefox, WebKit; N2 Chromium + WebKit; N5, N6, P1, A1 ĐẠT; axe 0 vi phạm 36/36 ô. **Chưa kiểm:** menu 3 cấp thật (mô phỏng), NVDA/VoiceOver, theme editor, tắt JS trên Firefox.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Mở trang có hai header (hoặc in snippet hai lần): console không có `already been declared`.
2. Chromium 1440, `hover`: bảng mở ngay khi rê; rời → đóng trong ≤ 500 ms (mặc định ~200 ms).
3. Bấm chuột vào tên mục có url: URL đổi sang url mục; Enter trên `summary`: mở/đóng, URL không đổi.
4. Esc khi focus trong bảng: bảng đóng, `document.activeElement` = `summary` của mục đó.
5. Thu cửa sổ từ 1440 → 1024 khi bảng mở: `header-nav details[open]` = 0.
6. `lifecycle`: số listener `document` sau 5 lần gỡ/gắn bằng ban đầu.
7. `shopify theme check --path .`: 0 error.

Cập nhật tài liệu này khi: đổi `HOVER_CLOSE_DELAY_MS` hay breakpoint, đổi `data-*`/selector đọc, thêm sự kiện phát ra, hoặc FIX-29 áp dụng cùng kiểu cho script khác.

## Ghi chú
- `event.detail > 0` là lớp chặn thứ hai: click từ bàn phím và phần lớn công nghệ hỗ trợ có `detail === 0`, nên dù `pointerType` còn sót cũng không bị coi là chuột.
- File có thêm một việc nhỏ ngoài "mở/đóng": đóng bảng khi rời trang (`closeOnNavigation`) và khi đổi viewport. Đều liên quan trạng thái `open` nên coi là một trách nhiệm; reviewer xác nhận.
