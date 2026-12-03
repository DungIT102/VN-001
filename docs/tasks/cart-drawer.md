# cart-drawer — kế hoạch task (PRD-07)
Nguồn: `docs/specs/cart-drawer.md`, `docs/plans/cart-drawer.md` (ĐÃ CHỐT 2026-12-02, phương án A). 2026-12-02, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ. (1) có JS → VI PHẠM; (2) sửa layout, site-header → VI PHẠM; (3) 0 setting, trạng thái mở/đóng, rỗng, ghi chú mở, đang tải, lỗi → > 3, VI PHẠM; (4) không LCP → đạt; (5) cart/variant động → VI PHẠM.
**Rủi ro perf:** (a) không: drawer đóng lúc tải, ảnh lazy · (b) có: JS defer MỌI trang · (c) có: đang tải, lỗi, rỗng↔có hàng, thay HTML, count header · (d) có: layout, overlay-group, site-header mọi trang → perf-auditor cấp block: **có**.
Ước tính 4,5–6 ngày, ban đầu, chưa hiệu chỉnh.

| Task | Áp dụng | Agent chính | File (chủ) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 Khung | có | liquid-builder | section, group, 2 snippet, main-cart, cart.json, layout, header, 2 locale, fixture | 0,75–1 | `dev` đã có PRD-06 | `feat/PRD-07-cart-drawer-t01-frame` |
| 02 Style | có | css-builder | 4 `{% stylesheet %}` | 0,75–1 | 01 | `…-t02-content-style` |
| 03a Mở/đóng | có | js-builder | `cart-drawer.js`, layout (1 dòng script) | 0,5–0,75 | 02 | `…-t03a-behavior` |
| 03b Cập nhật | có | js-builder | `cart-drawer.js`, `cart-drawer-update.js` (mới) | 0,75–1 | 03a | `…-t03b-behavior` |
| 04 Trạng thái | có | js-builder + css-builder | JS (`cart-drawer-update.js`), stylesheet section + `cart-line-item` | 0,5–0,75 | 03b | `…-t04-states` |
| 05 i18n | có | liquid-builder | 2 locale, thẻ `t` | 0,25 | 04 | `…-t05-i18n` |
| 06 Perf | cấp block (b, c, d) | perf-auditor | — | 0,25–0,5 | 05 | `perf/PRD-07-cart-drawer-t06` nếu đổi file |
| 07 A11y | cấp block | a11y-auditor | — | 0,5 | 05 | `a11y/PRD-07-cart-drawer-t07` nếu đổi file |

## 1. AC của block → AC task
| AC block | AC task |
|---|---|
| 1 mở, CART (n), tiền, focus | T01-N1, T03a-N1, T03a-A1 |
| 2 Cart API, count, live, lỗi | T03b-N1, T03b-N2, T03b-A1, T04-N1, T04-A1 |
| 3 rỗng | T01-N2, T02-N1 |
| 4 không JS | T01-N3 |
| 5 perf | T01-P1, T02-P1, T03a-P1, T03b-P1, T04-P1, T06-P1 |
| 6 a11y | T01-A1, T02-A1, T02-A2, T04-A1, T05-A1, T07-A1, T07-A2 |
| 7 editor, id | T01-A1, T03a-N2 (CHỜ NGƯỜI) |
Lỗ hổng: không.

## 2. Thứ tự và phụ thuộc
01 → 02 → 03a → 03b → 04 → 05 → 06 ∥ 07. **Điều kiện trước T01:** người dùng đã merge chuỗi PRD-06 vào `dev` (Biên bản (3)); chưa thì git-branch-manager DỪNG. Dùng, KHÔNG sửa: overlay-dialog (.liquid/.js), `icon`, `button`, base.css, css-variables, `config/*`.
**Fixture:** `templates/index.qa-cart-drawer.json` (gitignored, `?view=qa-cart-drawer`), T01 tạo. Giỏ có hàng: `tools/qa/cart-drawer-seed.cjs` gọi `POST /cart/add.js` (variant id ở đầu script) rồi tải lại; giỏ 0/1/3/20 dòng, tên dài, không ảnh, tồn kho thấp.
**Tra MCP (2026-12-02):** (a) bundled `sections` ≤ 5, > 5 → 400 (best-practices/performance/use-section-rendering-api); (b) `/cart/change.js` một dòng/lần, `id` = `line_item.key` (khuyến nghị) hoặc `line` 1-based; vượt kho → 422 `description`, giỏ lấy mức tối đa (api/ajax/reference/cart); (c) `/cart/update.js` KHÔNG kiểm tồn kho dòng đã có; (d) trang giỏ: form POST `routes.cart_url`, `updates[]`, submit `name="checkout"`, xóa = `<a href="{{ item.url_to_remove }}">` (architecture/templates/cart). −/+ không JS: chưa tra được, T01 xác minh.

## 3. Chi tiết từng task

### Task.01 — Khung
- **Mục tiêu:** markup + schema drawer và trang giỏ, chạy không JS. **Agent:** liquid-builder · 0,75–1 · **Đầu vào:** kế hoạch §2–5, §8.
- **Làm:** section (`settings: []`, `enabled_on.groups ["custom.overlay"]`, không preset) + group + `{% sections 'overlay-group' %}` cuối body; 2 snippet `{% doc %}`; main-cart + `cart.json`; `data-cart-drawer-trigger`; template count; khóa `t` tối thiểu; fixture.
- **Xác minh MCP (ghi vào báo cáo):** −/+ và xóa không JS (`routes.cart_change_url` `line`/`quantity`, `updates[]` + nút cập nhật, `url_to_remove`); chọn cách có tài liệu; không có → báo lead.
- **KHÔNG làm:** CSS, JS, `<script>` (03a: asset chưa có → MissingAsset), `config/*`.
- **File được phép sửa:** `sections/cart-drawer.liquid`, `sections/overlay-group.json`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid`, `sections/main-cart.liquid`, `templates/cart.json`, `layout/theme.liquid`, `sections/site-header.liquid` (1 thuộc tính), `locales/en.default.json`, `locales/en.default.schema.json`, `docs/foundation-requests.md`, `docs/specs/cart-drawer.md`, `docs/plans/cart-drawer.md`, `docs/tasks/cart-drawer.md`.
- **LƯU Ý riêng:**
  1. overlay-dialog tách body/footer (overlay-dialog.liquid:51–54): một `<form>` không bao cả hai → control ở footer gắn `form="CartDrawer-Form"`. Footer chỉ in khi không rỗng: giỏ rỗng → 0 footer (AC-3).
  2. Vùng JS sẽ thay có id ổn định ở CẢ rỗng lẫn có hàng; tiêu đề `#CartDrawer-Dialog-title` nằm ngoài body.
  3. Template count chép NGUYÊN site-header.liquid:100–103 (gồm `hidden` khi 0, chữ ẩn pluralize).
  4. Group JSON có thể upload trước section (CLAUDE §13): "Failed" trong log → `touch` group. `range` (nếu có) ≥ 3 bước.
  5. Ảnh `line_item.image` (ảnh biến thể), widths 88/176, sizes 88px, lazy, width/height theo tỉ lệ; thiếu ảnh → khung giữ chỗ. Giá `final_line_price | money`, total `money_with_currency`.
  6. `updates[]` không kiểm tồn kho (MCP (c)).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Giỏ 3 dòng: tiêu đề n = `cart.item_count`; dòng có ảnh biến thể, tên link, biến thể " / ", thành tiền; total kèm mã; grep 0 "₫"/"VND" | `preview.cjs` + grep | code-reviewer | HTML, grep | AC-1 |
| AC-T01-N2 | N | Giỏ rỗng: `cart_empty_message` + link `cart_empty_button_*` (trống → chuỗi locale); 0 footer | fixture | code-reviewer | HTML | AC-3 |
| AC-T01-N3 | N | JS tắt, Chromium + WebKit: icon → `/cart`; đổi số lượng (ô `updates[]` + nút Update), xóa (`url_to_remove`), ghi chú, checkout đổi đúng giỏ (`/cart.js` sau mỗi bước); −/+ chỉ có khi JS (Biên bản lead 2026-12-02) | Playwright | functional-qa | log | AC-4 |
| AC-T01-P1 | P | 0 `<script>` mới; ảnh `lazy` + width/height; DOM drawer ≤ 35 + 18 × dòng, không tính path SVG (3 dòng ≤ 89, ghi số; Biên bản "ok" 2026-12-02) | đếm DOM | code-reviewer | số | AC-5 |
| AC-T01-A1 | A | 0 id trùng (trang + main-cart); dialog có tên; −/+/xóa tên kèm tên SP; ảnh `alt` đúng; heading không nhảy cấp (1.1.1, 1.3.1, 4.1.2) | CDP AX | a11y-auditor | cây AX | AC-6, 7 |
| AC-T01-R1 | R | File ⊆ danh sách; theme check 0; `validate_theme` sạch; upload section + group HTTP 200/302; header diff 1 thuộc tính; preset trùng default: N/A (0 preset, kế hoạch §3) | lệnh, diff | code-reviewer | log | DoD 01 |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (CLAUDE.md mục 9) đạt, cổng của lead qua. **Lượt:** code-reviewer, functional-qa, a11y-auditor. **Đầu ra:** id vùng thay, `data-key`, cách gửi không JS, DOM, fixture + seed.

### Task.02 — Style
- **Mục tiêu:** panel, dòng, stepper, chân dính, giỏ rỗng, main-cart theo spec §2–3. **Agent:** liquid-builder (class preset) rồi css-builder · 0,75–1 · **Đầu vào:** class T01.
- **Làm:** tầng 4 section/main-cart, tầng 3 hai snippet; danh sách cuộn, chân dính; lưới ảnh 88 | chữ | giá; hẹp: giá dưới tên (spec Q1); chưa ánh xạ → token gần nhất + chú thích FR-CD-2.
- **KHÔNG làm:** hover/busy/lỗi (04), `{% style %}`, luật cho overlay-dialog (nút đóng giữ nguyên, Biên bản).
- **File được phép sửa:** `{% stylesheet %}` của `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid`; `docs/foundation-requests.md`. Thêm markup (chỉ thêm class preset chữ vào phần tử có sẵn, liquid-builder) của 4 file `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid`.
- **LƯU Ý riêng:**
  1. Ảnh tỉ lệ khác nhau: giữ chỗ bằng width/height (`height: auto`), không cắt.
  2. Chữ phụ `--stf-scheme-text-secondary` (#646464, 5,92:1), KHÔNG #777777 (4,48; Biên bản).
  3. Tên dài ở 320 (cột ≈ 144 px): `min-width: 0` + xuống dòng, giá không tràn.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T02-N1 | N | 1440 so `Cart drawer-01/02.png` (lề 32, ảnh 88, gap 24, dòng cách 16, rỗng căn giữa; ±2 px); 20 dòng: cuộn, chân đứng yên; 375/320 tên dài không tràn; 0 lệch P0/P1 | rect + ảnh | design-fidelity-qa | ảnh, bảng | AC-3 |
| AC-T02-P1 | P | CSS đường drawer (cart-drawer + cart-line-item + quantity-input, nạp mọi trang) ≤ 3,35 KB min; main-cart (chỉ /cart) ≤ 1 KB min; 0 transition thuộc tính layout | `minify-stylesheet.cjs` | code-reviewer | byte | AC-5 |
| AC-T02-A1 | A | Chữ chính/phụ/nút ≥ 4,5:1, glyph −/+/xóa ≥ 3:1 trên scheme drawer mặc định + scheme 2; ghi số (1.4.3, 1.4.11) | công thức WCAG | a11y-auditor | bảng | AC-6 |
| AC-T02-A2 | A | −/+/xóa/tên ≥ 24×24 (ghi so 44) (2.5.8); 320 và 1280@400%: 0 cuộn ngang trong panel (1.4.10); focus ring không bị `overflow` cắt (2.4.7); 320×256 (vùng cuộn overlay-dialog 32 px) ngoài phạm vi: P2 + FR-CD-4 | rect, ảnh | a11y-auditor | ảnh | AC-6 |
| AC-T02-R1 | R | 0 hard-code (CLAUDE §6); Lặp tầng thấp: 0 với base.css mục 7 Reset (295–496), mục 8 Kiểu chữ (517+), stylesheet overlay-dialog (58–205), icon, button, trừ khai báo có chú thích | bảng đối chiếu | code-reviewer | bảng | DoD 02 |
| AC-T02-R2 | R | 0 font-size/line-height tự đặt trong 4 stylesheet (chữ qua class preset, CLAUDE §3); markup diff so @81a4859 chỉ thêm class | grep + git diff | code-reviewer | grep, diff | DoD 02 |
**Task xong khi:** như T01. **Lượt:** code-reviewer, design-fidelity-qa, a11y-auditor. **Đầu ra:** byte CSS từng file, FR mới (nếu có).

### Task.03a — Hành vi: mở/đóng, trigger, count
- **Mục tiêu:** custom element `cart-drawer`, mở từ icon header, đóng/Esc, `cart:refresh`. **Agent:** js-builder · 0,5–0,75 · **Đầu vào:** id T01, kế hoạch §7.
- **Làm:** delegation click `[data-cart-drawer-trigger]` trên document; link → `role="button"` + `aria-haspopup="dialog"`, Enter/Space; `open()` = `showModal()`; `<script … defer>` vào layout.
- **KHÔNG làm:** fetch Cart API (03b), trạng thái busy/lỗi (04), sửa overlay-dialog.js.
- **File được phép sửa:** `assets/cart-drawer.js`, `layout/theme.liquid` (1 dòng script).
- **LƯU Ý riêng:**
  1. Editor nạp lại section → `connectedCallback` lại: gỡ listener document ở `disconnectedCallback` (AC block 7).
  2. Space trên `role=button` phải `preventDefault`; JS lỗi thì link vẫn tới `/cart`.
  3. Không fetch, không đọc layout lúc tải (0 request).
  4. Đóng đã có (`command="close"` của overlay-dialog): không viết lại.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03a-N1 | N | Click/Enter/Space icon → mở, URL không đổi; Esc/X/backdrop đóng; 3 vòng × 3 engine | Playwright | functional-qa | log | AC-1 |
| AC-T03a-N2 | N | Editor: sửa section → mở vẫn chạy, không nhân đôi hành vi | kịch bản (functional-qa soạn) | người dùng (CHỜ NGƯỜI) | xác nhận | AC-7 |
| AC-T03a-P1 | P | JS ≤ 3,5 KB min (tạm, cả file sau 03b/04); 0 request mạng tới lúc thao tác; lúc tải 0 long task do script; lúc mở drawer task chứa handler ≤ 150 ms (CPU ×4, tiền lệ PRD-01 AC-T06-P2); logic JS không tính showModal ≤ 5 ms | esbuild + network log + longtask | perf-auditor | JSON | AC-5 |
| AC-T03a-A1 | A | Focus vào dialog khi mở, Esc trả focus về icon; icon đọc "button, has popup dialog" (2.1.1, 2.4.3, 4.1.2) | bàn phím + AX | a11y-auditor | log | AC-1, 6 |
| AC-T03a-R1 | R | `disconnectedCallback` gỡ 100% listener (đếm CDP trước/sau gỡ element); 0 `{% javascript %}`, 0 jQuery; diff layout đúng 1 dòng | CDP + diff | code-reviewer | log | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** `open()`, `cart:refresh`.

### Task.03b — Hành vi: cập nhật qua Cart API
- **Mục tiêu:** −/+/xóa/ghi chú qua Cart API + bundled sections, count, focus, live. **Agent:** js-builder · 0,75–1 · **Đầu vào:** 03a.
- **Làm:** `/cart/change.js` (ghi chú `/cart/update.js`) kèm `sections` ≤ 5; thay body/footer/tiêu đề; chép template count vào `[data-cart-count]`; hủy request cũ; `cart:refresh` render lại.
- **KHÔNG làm:** CSS, hiệu ứng busy (04), re-render header.
- **File được phép sửa:** `assets/cart-drawer.js`, `assets/cart-drawer-update.js` (mới), `sections/cart-drawer.liquid` (chỉ 1 thuộc tính `data-update-src`, nếu chưa có).
- **LƯU Ý riêng:**
  0. `import()` động bằng URL asset lấy từ thuộc tính data trên `<cart-drawer>` (ví dụ `data-update-src="{{ 'cart-drawer-update.js' | asset_url }}"`). Thuộc tính này là markup: nếu chưa có thì liquid-builder thêm 1 thuộc tính vào `sections/cart-drawer.liquid` trong task này. Nạp khi `overlay:open`/mở lần đầu hoặc `cart:refresh`; tải hỏng → drawer vẫn mở, form không JS (/cart) vẫn dùng được; không preload (Biên bản 2026-12-03, T03b).
  1. Định danh dòng bằng `id: data-key` (MCP (b)); `line` lệch sau khi xóa/bấm dồn.
  1b. (code-reviewer T01, P2) Enter trong ô số của drawer gửi form bằng nút Checkout (submit đầu tiên, `form="CartDrawer-Form"`) → chặn `submit` không đến từ nút checkout. id chứa `:` (key) → dùng `getElementById`/`CSS.escape`.
  2. KHÔNG thay cả `<dialog>` (đóng, mất focus): chỉ thay vùng trong; footer có thể xuất hiện/biến mất (T01 lưu ý 1).
  3. 422: giỏ đã về mức tối đa → render lại rồi hiện lỗi tại dòng; mạng lỗi → giữ HTML cũ.
  4. Id section trong group sinh động: đọc `data-section-id`; giữ `scrollTop` body sau khi thay.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T03b-N1 | N | +, −, xóa, ghi chú: đúng endpoint kèm `sections`; vùng giỏ, tiêu đề, count header khớp `/cart.js`; xóa dòng cuối → rỗng, dialog vẫn mở; 3 engine | Playwright + network | functional-qa | log | AC-2, 3 |
| AC-T03b-N2 | N | + 5 lần nhanh → trạng thái cuối khớp server, 0 lỗi console; `cart:refresh` sau `/cart/add.js` → cập nhật | Playwright | functional-qa | log | AC-2 |
| AC-T03b-P1 | P | cart-drawer.js ≤ 2 KB min (nạp mọi trang); cart-drawer-update.js ≤ 5 KB min; 0 request cart-drawer-update.js trước khi mở drawer; mỗi thao tác đúng 1 request; long task cập nhật 3 dòng ≤ 50 ms ở CPU ×4 | network + longtask | perf-auditor | JSON | AC-5 |
| AC-T03b-A1 | A | Focus sau thao tác ở lại nút tương ứng (xóa → tiêu đề danh sách); `#CartDrawer-Live` đọc kết quả 1 lần/thao tác (2.4.3, 4.1.3) | AX + log live | a11y-auditor | log | AC-2, 6 |
| AC-T03b-R1 | R | Chỉ chèn HTML server render; URL theo `window.Shopify.routes.root`; diff ⊆ danh sách | đọc code | code-reviewer | file:dòng | DoD 03 |
**Task xong khi:** như T01. **Lượt:** functional-qa, perf-auditor, a11y-auditor, code-reviewer. **Đầu ra:** hook busy/lỗi cho 04 (`aria-busy` trên phần tử nào, id lỗi dòng).

### Task.04 — Trạng thái
- **Mục tiêu:** đang tải, lỗi dòng, hover/focus, forced-colors. **Agent:** liquid-builder (khóa locale + data-attr chuỗi) → js-builder (bật/tắt) → css-builder (style) · 0,5–0,75 · **Đầu vào:** hook 03b.
- **Làm:** `aria-busy` lúc fetch, mờ + giữ kích thước, khóa nút; lỗi vào `#CartLine-Error-{key}`; hover trong `@media (hover: hover)`; forced-colors viền stepper/nút.
- **KHÔNG làm:** markup mới ngoài các thuộc tính `data-*` chứa chuỗi trên `<cart-drawer>`, spinner, animate dòng (spec Q11 mặc định).
- **File được phép sửa:** `assets/cart-drawer-update.js` (và `assets/cart-drawer.js` nếu cần), `{% stylesheet %}` của `sections/cart-drawer.liquid`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid`, `locales/en.default.json` (3 khóa: lỗi mạng chung, live cập nhật có số món pluralize, live đã xóa), `sections/cart-drawer.liquid` phần markup (chỉ thuộc tính `data-*` trên `<cart-drawer>`).
- **LƯU Ý riêng:**
  0. Chuỗi lỗi mạng chung: liquid-builder thêm khóa locale + in qua data-attribute/template.
  0b. (ĐÃ LÀM ở T03b vòng 3: `sent.delete(key)` nhánh 422.)
  0c. (a11y-auditor T03b, P2) `#CartDrawer-Live` đang lặp tiêu đề "Cart (n)" (cart-drawer-update.js:95-96): cùng chuỗi lặp lại (422 ở mức tối đa) trình đọc màn hình có thể không đọc lại. Thêm chuỗi live riêng qua locale (ví dụ "Cart updated: N items", "Item removed") in bằng data-attribute/template — liquid-builder thêm khóa, js-builder dùng; xóa rỗng trước khi ghi. Đối chiếu thêm: Tab khi giỏ rỗng có điểm dừng BODY (headless, nghi chrome trình duyệt) với focus trap T03a.
  1. Chữ lỗi xuất hiện đẩy dòng dưới: giữ chỗ hoặc chỉ shift có `hadRecentInput`; đo tách.
  2. `disabled` làm rơi focus khỏi nút đang bấm → ưu tiên `aria-disabled` + chặn click; chọn có chủ đích.
  3. Reduced-motion có ở base.css:471; không viết lại.
  4. css-builder xóa vế 'FR-CD-3: no preset class hooks…' trong chú thích đầu stylesheet `sections/cart-drawer.liquid` (~:91, chú thích cũ, P2 code-reviewer T02); cân nhắc thay `.cart-drawer__empty .button` bằng class một-class truyền qua `render 'button', class:` (P2).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T04-N1 | N | Ép busy, 422 (tồn kho thấp), lỗi mạng (`page.route` abort), hover, focus × 1440/375: lỗi tại dòng, số lượng = server; 0 lệch P0/P1 | ảnh | design-fidelity-qa | ảnh | AC-2 |
| AC-T04-P1 | P | CLS = 0 (không tính `hadRecentInput`): mở/đóng ×3, +/−/xóa ×3, lỗi, rỗng↔có hàng; chặn font; 1440/375 | mẫu `menu-drawer-cls.cjs` | perf-auditor | JSON | AC-5 |
| AC-T04-A1 | A | Busy và lỗi không chỉ bằng màu; lỗi đọc qua `role=alert`; forced-colors thấy viền stepper, ring focus (1.4.1, 4.1.3, 2.4.7) | AX + ảnh forced | a11y-auditor | ảnh, log | AC-2, 6 |
| AC-T04-R1 | R | Lặp tầng thấp: 0 (như T02-R1); 0 `!important`; CSS đường drawer ≤ 3,9 KB min (trần ước tính, chốt sau lần đo đầu), main-cart ≤ 1 KB min; JS cart-drawer.js ≤ 2 KB min, cart-drawer-update.js ≤ 5,5 KB min | bảng, minify | code-reviewer | bảng, byte | AC-5, DoD 04 |
| AC-T04-A2 | A | Lỗi mạng hiển thị chuỗi locale (0 hard-code); `#CartDrawer-Live` đọc chuỗi riêng (không lặp tiêu đề) đúng 1 lần/thao tác, kể cả khi 422 lặp cùng mức (4.1.3) | `page.route` abort + 422 lặp ×2; ghi log nội dung live | a11y-auditor | log live | AC-2, 6 |
**Task xong khi:** như T01. **Lượt:** design-fidelity-qa, perf-auditor, a11y-auditor, code-reviewer.

### Task.05 — i18n
- **Mục tiêu:** hoàn thiện khóa `cart_drawer.*`, `cart.*`, 0 chuỗi cứng. **Agent:** liquid-builder · 0,25 · **Đầu vào:** khóa T01, chuỗi live/lỗi 03b–04.
- **Làm:** tiêu đề pluralize, nhãn −/+/xóa kèm tên SP, live, lỗi mạng, ghi chú, thuế/ship, tên schema.
- **KHÔNG làm:** class, markup ngoài `t`, CSS, JS (chuỗi JS lấy từ `data-*` do Liquid in).
- **File được phép sửa:** `locales/en.default.json`, `locales/en.default.schema.json`, `sections/cart-drawer.liquid`, `sections/main-cart.liquid`, 2 snippet (chỉ thẻ `t`).
- **LƯU Ý riêng:** chỉ có locale `en`; `t` tự escape nội suy, không `| escape` (CLAUDE §13); lỗi 422 dùng `description` của Shopify.
  1. (code-reviewer T04, P2) thêm class preset `body-sm` cho `<p class="cart-line-item__error">` (snippets/cart-line-item.liquid:68) — markup, không đặt font-size trong CSS; thêm `snippets/cart-line-item.liquid` vào file được phép sửa của T05.
  2. (code-reviewer T04, P2) 3 chuỗi `cart_drawer.error_network/live_updated/live_removed` in vào thuộc tính HTML (sections/cart-drawer.liquid:22, 25): bản dịch không chứa `"`; khóa không nội suy chuỗi nên có thể thêm `| escape` an toàn — liquid-builder chọn, ghi lý do.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | 0 chuỗi cứng (Liquid, `aria-label`, JS, schema); 0 MissingTranslation; tiêu đề đúng số ít/nhiều với n = 0, 1, 2 | grep + theme check | code-reviewer | log | AC-6 |
| AC-T05-A1 | A | Chuỗi 1,5× ở 320: 0 cuộn ngang, tên nút đủ (1.4.10, 4.1.2) | thay DOM + AX | a11y-auditor | ảnh | AC-6 |
| AC-T05-R1 | R | File ⊆ danh sách; theme check 0; upload OK | lệnh | code-reviewer | log | DoD 05 |
Nhóm P: không áp dụng vì chỉ đổi chuỗi. **Task xong khi:** như T01. **Lượt:** code-reviewer, a11y-auditor.

### Task.06 — Perf (cấp block)
perf-auditor · 0,25–0,5.
LƯU Ý: thử `contain`/`content-visibility` cho thân drawer giảm chi phí layout khi mở; đo long task mở với giỏ 20 dòng (script tools/qa/cart-drawer-t03a-perf.cjs).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | A/B `dev` vs t05, giỏ rỗng/3 dòng, mobile ≥ 10 lần: chênh trung vị ≤ 2 điểm, CLS ≤ 0,1; JS theme ≤ 16 KB; DOM, `theme profile` ghi số | `lighthouse-ab.mjs`, `liquid-profile-file.cjs` | perf-auditor | JSON | AC-5 |

### Task.07 — A11y (cấp block)
a11y-auditor · 0,5.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T07-A1 | A | Drawer rỗng/3 dòng/lỗi × 1440/375 + main-cart (cùng trang menu-drawer, localization): axe 0; Tab vòng, Esc trả focus (2.1.1, 2.1.2, 2.4.3) | Playwright + axe | a11y-auditor | log | AC-6 |
| AC-T07-A2 | A | NVDA + VoiceOver: tên dialog có số, tên −/+/xóa có tên SP, live đọc 1 lần | kịch bản | người dùng (CHỜ NGƯỜI) | xác nhận | AC-6 |

## 4. Rủi ro và điểm cần người quyết (kèm mặc định)
- Kế hoạch §2 giao `<script>` cho T01 nhưng asset có ở 03a → MissingAsset; mặc định dời sang 03a.
- −/+ không JS: chưa thấy tài liệu ngoài `updates[]` + nút cập nhật; T01 xác minh, không có → lead bàn lại (AC-4).
- Xóa: tài liệu dùng `<a url_to_remove>`, kế hoạch §5 ghi `button`; T01 chọn `<a>` thì JS nâng cấp; lead xác nhận.

## 5. Câu hỏi mở
1. Chuyển dòng `<script>` từ T01 sang 03a? (lead; mặc định: có)
2. Variant tồn kho thấp + sản phẩm không ảnh trên store dev cho fixture? (người dùng; mặc định: người dùng tạo trước T01, chưa có → T04-N1 phần 422 CHƯA KIỂM)
3. Không JS kiểm cả Firefox? (lead; mặc định: không)

## Lịch sử thay đổi
- 2026-12-03 (lead, đường siêu nhanh 12.6 sau merge dev): Biên bản thêm 3 quyết định "ok" của C2 (data-cart-total, alt ảnh dòng, không retry import) + ghi chú sự cố Esc do extension. Chỉ tài liệu; lead tự xác minh bằng `git diff`.
- 2026-12-03 (lead): T04 thực tế đặt `data-live-updated/removed` trên `#CartDrawer-Content` (phần tử server render lại; đọc từ HTML mới), `data-error-network` trên `<cart-drawer>`; thêm LƯU Ý 1, 2 cho T05 từ code-reviewer T04.
- 2026-12-03: Biên bản "người dùng ok, T04": Task.04 thêm liquid-builder đứng trước (khóa locale + `data-*` chuỗi trên `<cart-drawer>`), file `locales/en.default.json` và markup `data-*` của `sections/cart-drawer.liquid`; AC-T04-R1 trần CSS đường drawer 3,35 → 3,9 KB min, cart-drawer-update.js 5 → 5,5 KB min; thêm AC-T04-A2 (chuỗi lỗi mạng + live riêng).
- 2026-12-02: lập bản đầu (task-planner).
- 2026-12-02: AC-T01-N3 nói rõ đường không JS = ô `updates[]` + Update ở `/cart`, −/+ chỉ khi JS (lead, theo Biên bản dòng T01).
- 2026-12-02: AC-T01-P1 trần DOM 35 + 18 × dòng (người dùng "ok"; lead sửa tại chỗ chỉ con số).
- 2026-12-03: Task.02: (1) AC-T02-P1 tách ngân sách: đường drawer ≤ 3,2 KB min, main-cart ≤ 1 KB min; (2) thêm markup (chỉ class preset chữ) 4 file vào "File được phép sửa", agent liquid-builder rồi css-builder; (3) thêm AC-T02-R2. Lý do: Biên bản 2026-12-03 (người dùng "ok"), FR-CD-3.
- 2026-12-03: Biên bản "T02 vòng 3": (1) AC-T02-P1 trần đường drawer 3,2 → 3,35 KB min (main-cart giữ ≤ 1 KB); (2) AC-T02-A2 ghi 320×256 (vùng cuộn overlay-dialog 32 px) ngoài phạm vi: P2 + FR-CD-4; (3) Task.04 thêm LƯU Ý 4 (xóa chú thích cũ FR-CD-3 ở cart-drawer.liquid ~:91, cân nhắc class một-class cho `.cart-drawer__empty .button`).
- 2026-12-03: Biên bản "người dùng ok, T03b" (nạp lười): (1) mục 0 và Task.03b thêm `assets/cart-drawer-update.js` (mới), 03b được thêm 1 thuộc tính `data-update-src` vào cart-drawer.liquid, LƯU Ý import() động; (2) AC-T03b-P1: cart-drawer.js ≤ 2 KB min, cart-drawer-update.js ≤ 5 KB min, 0 request update trước khi mở; (3) Task.04 JS chuyển sang `cart-drawer-update.js`, thêm LƯU Ý chuỗi lỗi mạng chung. (4) lead: AC-T04-R1 đổi ngân sách CSS/JS theo Biên bản T02 vòng 3 và T03b; AC-T03a-P1 (đã snapshot) giữ nguyên văn lịch sử.
- 2026-12-03: Biên bản "người dùng ok, T03a": (1) AC-T03a-P1 đổi "long task script = 0 ở CPU ×4" thành: lúc tải 0 long task script, task handler lúc mở ≤ 150 ms, logic JS ngoài showModal ≤ 5 ms; (2) Task.06 thêm LƯU Ý thử `contain`/`content-visibility`, đo long task mở giỏ 20 dòng.
