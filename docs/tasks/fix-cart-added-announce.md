# fix-cart-added-announce — kế hoạch task (FIX-19)
Nguồn: `docs/plans/fix-cart-added-announce.md` (chốt 2026-12-12, phương án A); không spec Figma (FIX a11y, không đổi giao diện). Task-planner, 2026-12-13. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường: ĐẦY ĐỦ, gọn (1 task gộp `t01-03`, gồm cả 05).** Theo 12.2: (1) không JS: KHÔNG thỏa (sửa 2 file JS) · (2) không sửa file dùng chung: KHÔNG thỏa (`sections/cart-drawer.liquid` render ở `layout/theme.liquid` mọi trang; `product-card.js` dùng bởi thẻ, quick view, PDP 17c) · (3) 0 setting, 0 trạng thái hiển thị mới: thỏa · (4) không ảnh LCP: thỏa · (5) không dữ liệu động: KHÔNG thỏa (POST giỏ). Trượt 3 → đầy đủ.

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Gộp 01+03+05 thành 1 task, 1 nhánh | 1 lượt code-reviewer, 1 chuỗi lượt storefront; liquid (2 dòng) chỉ kiểm được khi JS đã đọc nó | 2 builder nối tiếp trong 1 task; task dài hơn ~3 KB | có: thay đổi < 30 dòng, ≤ 0,5 ngày |
| Tách T01 (liquid) rồi T03 (js) | mỗi nhánh 1 agent | thêm 1 nhánh + 1 lượt code-reviewer; T01 không có hành vi để kiểm storefront | kém (§0 mục 5: ít task) |
**Đề xuất: gộp**; chấp nhận mất "1 agent/nhánh" vì ranh giới file giữa 2 builder rõ (bảng file dưới).

**Tầng:** Task.01 áp dụng (thuộc tính `data-live-added`, gộp) · Task.02 N/A (kế hoạch §4: CSS 0, vùng live đã `visually-hidden`, không đổi giao diện) · Task.03 áp dụng (gộp) · Task.04 N/A (không thêm trạng thái hiển thị; `data-loading`/`data-error` giữ nguyên) · Task.05 gộp vào task (chỉ `locales/en.default.json`; Glob `locales/`: không có file ngôn ngữ khác ngoài `en.default.schema.json`, không đụng) · Task.06/07: không lập riêng; perf đọc byte (code-reviewer), a11y ở lượt a11y-auditor của task; NVDA/VoiceOver CHỜ NGƯỜI ở mốc template.
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP: không (không ảnh) · (b) JS lúc tải: không chạy thêm lúc tải; chỉ +≤ 25 B gzip byte `product-card.js` (code đổi chạy khi Add) → code-reviewer đo `js-size.cjs` · (c) xê dịch: không (chỉ ghi chữ vào `#CartDrawer-Live` đã `visually-hidden`, 0 phần tử hiển thị mới) · (d) file nạp mọi trang: `cart-drawer.liquid` render mọi trang nhưng chỉ +1 thuộc tính HTML, 0 CSS/JS → không thuộc nhóm base.css/layout/css-variables → perf-auditor cấp block: **không**.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| t01-03 (01+03+05) | khung + hành vi + i18n | liquid-builder → js-builder | xem 3. | 2–4 giờ (ước tính ban đầu, chưa hiệu chỉnh) | dev @b2f37ee (FIX-18 đã merge) | `fix/FIX-19-cart-added-announce-t01-03` |

## 1. AC của block → AC task chứng minh
| AC block | AC task | Nhóm |
|---|---|---|
| AC-B1 | AC-T01-N1, AC-T01-N2, AC-T01-A1 | N, A |
| AC-B2 | AC-T01-N4, AC-T01-A1, AC-T01-A2 | N, A |
| AC-B3 | AC-T01-N3 | N |
| AC-B4 | AC-T01-P1 | P |
| AC-B5 | AC-T01-R1, AC-T01-R2 | R |
| CHỜ NGƯỜI (NVDA/VoiceOver) | mốc template, không thuộc task | — |

## 2. Thứ tự
liquid-builder (cart-drawer.liquid + locale) → js-builder (2 file JS; đọc `data-live-added` vừa có) → tự chấm R1/R2 cơ học → code-reviewer (P1, R1, R2; đọc, song song) → functional-qa lượt 1 (N1, N2) → lượt 2 (N3, N4) → a11y-auditor lượt 3 (A1, A2). Mỗi lúc MỘT agent dùng storefront; mỗi lượt ≤ 2 AC, trần ~22 lượt gọi (§13).
Lệnh script chạy từ `tools/`: `QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1`, `STORE_PASSWORD` từ biến môi trường. Fixture `/collections/all?view=qa-quick-view&page=3`, sp `short-sequinned-strappy-dress`; dọn giỏ (`/cart/clear.js`) trước/sau mỗi ca. Sau `git switch`: `node qa/theme-dev-resync.cjs` trước khi đo.
Script: mở rộng `qa/fix18-t03-a11y.cjs` (đã có hook `__live` ghi mọi thay đổi `#CartDrawer-Live`) và chế độ `error` của `qa/fix18-quickadd.cjs`; hoặc tạo `qa/fix19-live.cjs` (chế độ `qv|card|error|repeat|stepper|header`) + một dòng `tools/qa/README.md` (việc của agent kiểm, ngoài danh sách file task).

## 3. Chi tiết
### Task t01-03 — Khung + hành vi + i18n (≤ 0,5 ngày)
- **Mục tiêu:** sau Add thành công, drawer (nơi duy nhất ghi live) đọc một lần "Added to cart. Your cart has N items." theo `cart.item_count` mới.
- **Đầu vào:** kế hoạch §1, §5; `say()` `assets/cart-drawer-update.js:31–37`, `messages` dòng 27, 107, `return { refresh }` dòng 15, 268; `add` `assets/product-card.js:18–33` (bản sau FIX-18).
- **Làm:**
  1. liquid-builder: `data-live-added="{{ 'cart_drawer.live_added' | t: count: cart.item_count }}"` trên `#CartDrawer-Content` (`sections/cart-drawer.liquid:25`); khóa `cart_drawer.live_added.one` "Added to cart. Your cart has {{ count }} item." / `.other` "... {{ count }} items." trong `locales/en.default.json`.
  2. js-builder, `cart-drawer-update.js`: thêm `added` vào `messages` (khởi tạo dòng 27 và gán dòng 107); trả `{ refresh, announce }` ở CẢ dòng 15 (nhánh không dialog: `announce() {}`) và 268; `announce(kind)` gọi `say(messages.added)` chỉ khi `kind === 'added'`.
  3. js-builder, `product-card.js`: giữ `api` từ `drawer.load()`, sau `drawer.open(opener)` gọi `api?.announce?.('added')`; cập nhật chú thích hợp đồng dòng 9–12.
- **KHÔNG làm:** ghi thẳng vào `#CartDrawer-Live` từ `product-card.js`; đổi chữ ký `add(url, body, opener, beforeOpen)`, thứ tự frame của FIX-18, `cart-drawer.js`, `product-form.js`, `quick-view.js`, CSS; sửa `| escape` của `data-live-updated/removed` có sẵn (ngoài phạm vi, xem mục 4).
- **File được phép sửa:** `sections/cart-drawer.liquid`, `locales/en.default.json` (liquid-builder); `assets/cart-drawer-update.js`, `assets/product-card.js` (js-builder); `docs/plans/fix-cart-added-announce.md`, `docs/tasks/fix-cart-added-announce.md` (không có spec).
- **LƯU Ý:**
  1. Thuộc tính mới KHÔNG nối `| escape` sau `t` (CLAUDE §13: `t` tự escape giá trị nội suy; kế hoạch AC-B5), dù 2 thuộc tính bên cạnh đang có; không chép mẫu cũ.
  2. Pluralize `one`/`other` theo tham số `count` (cùng kiểu `live_updated`, `en.default.json:80`); khóa sai tên → chuỗi "translation missing" vào live (N1 bắt).
  3. Câu lặp: dùng `say()` có sẵn (xóa rồi ghi sau 50 ms) để lần Add thứ 2 vẫn là một mutation mới; không viết hàm ghi live thứ hai (§0.5 luật 4).
  4. Chuỗi `.then((api) => api?.refresh())` hiện làm rơi `api`: phải giữ tham chiếu để gọi `announce` sau `open`; `load()` trả `null` khi import lỗi → `api?.announce?.(…)` không ném lỗi. `announce` chỉ nhận `'added'` (khóa lạ như `'constructor'` không được lọt vào `messages[kind]`).
  5. Add lỗi 422/abort: `add` reject trước nhánh mở drawer nên không gọi `announce`; đừng chuyển `announce` vào `.catch` hay `finally`. Mở drawer từ header (`cart-drawer.js:78–83`) không qua `add` → không được đọc "added"; không đặt `announce` trong `open()`/`refresh()`.
  6. `refresh()` lỗi (nuốt ở `.catch`) thì `messages.added` là chuỗi của lần apply cũ (N sai) hoặc rỗng: xem Câu hỏi mở 1.
- **Bảng AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Cho giỏ rỗng, khi Add từ quick view thành công, thì `#CartDrawer-Live` nhận đúng 1 lần chữ khác rỗng = "Added to cart. Your cart has 1 item." | Script `qv` (hook `__live`, MutationObserver) ở 1440×900 và 375×812: đếm chữ khác rỗng chứa "Added to cart" trong 2 s sau `dialog[open]` = 1; chuỗi khớp tuyệt đối; 0 chuỗi "Cart updated"/"Item removed" | functional-qa (lượt 1, cùng N2) | log `__live` 2 viewport | AC-B1 |
| AC-T01-N2 | N | Quick add "+"/size trên thẻ (không quick view) đọc đúng 1 lần, N = `item_count` của `/cart.js` | Script `card` ở 1440 và 375, cùng fixture: số chữ "Added…" = 1; N trong chuỗi = `item_count` thật | functional-qa (lượt 1, cùng N1) | log `__live` + `/cart.js` | AC-B1 |
| AC-T01-N3 | N | Add lỗi không đọc "added"; Add cùng sp 2 lần liên tiếp đọc cả 2 lần với số nhiều đúng | (a) chế độ `error` (`page.route('**/cart/add*')` 422 rồi abort) ở 1440: 0 chữ "Added…", drawer không `open`; (b) `repeat` ở 1440: Add, đóng drawer (Esc), Add lại: `__live` có 2 chữ "Added…" ("1 item." rồi "2 items."), mỗi chữ có mutation rỗng ngay trước | functional-qa (lượt 2, cùng N4) | log `__live` từng ca | AC-B3 |
| AC-T01-N4 | N | Hồi quy: đổi/xóa số lượng trong drawer đọc đúng 1 lần câu updated/removed; mở drawer từ header không đọc "added" | 1440: giỏ 1 dòng, mở từ nút giỏ header → 0 chữ "Added…" trong 2 s; bấm "+" stepper → đúng 1 chữ "Cart updated: 2 items"; xóa dòng → đúng 1 chữ "Item removed…" | functional-qa (lượt 2, cùng N3) | log `__live` 3 bước | AC-B2 |
| AC-T01-A1 | A | Câu "added" ghi SAU khi dialog `open`; focus vào drawer và Esc trả focus về opener như FIX-18 (WCAG 4.1.3, 2.4.3) | `qa/fix18-t03-a11y.cjs` (mở rộng ghi mốc thời gian) 1440 và 375, quick view + thẻ: t(chữ "Added…") > t(`open`); `activeElement` trong `cart-drawer dialog`; Esc → `activeElement` = opener; `settle()` trước đo | a11y-auditor (lượt 3, cùng A2) | log thời điểm + activeElement | AC-B1, AC-B2 |
| AC-T01-A2 | A | axe 0 vi phạm mọi mức (kể cả minor) khi drawer mở sau Add | `qa/fix18-t03-a11y.cjs` 1440 và 375, axe giới hạn `cart-drawer dialog[open]` + toàn trang, `settle(page,'cart-drawer')`, vị trí nghỉ (§13) | a11y-auditor (lượt 3, cùng A1) | JSON axe 2 viewport | AC-B2, DoD tầng |
| AC-T01-P1 | P | Byte trong ngân sách kế hoạch §6, 0 phần tử hiển thị mới | Từ `tools/`: `git show dev:assets/<f>` ra scratchpad, `node qa/js-size.cjs` bản dev và bản task: `product-card.js` +≤ 25 B gzip (lúc tải); `cart-drawer-update.js` +≤ 80 B gzip (nạp lười, ghi riêng); diff liquid chỉ +1 thuộc tính; `#CartDrawer-Live` vẫn `visually-hidden`, 0 CSS đổi | code-reviewer | log js-size trước/sau + diff | AC-B4 |
| AC-T01-R1 | R | Code sạch §0.5 luật 1–5: 0 P1. Drawer là nơi duy nhất ghi `#CartDrawer-Live`; `product-card.js` 0 truy vấn DOM drawer; chữ ký `add` không đổi | Bảng "Luật §0.5 → kết quả"; `grep -n "CartDrawer" assets/product-card.js` = 0 dòng; `grep -rn "CartDrawer-Live" assets/` chỉ ở `cart-drawer-update.js`; so dòng `add:` trước/sau; 0 `console.log`, hàm ≤ ~40 dòng, lồng ≤ 3 | code-reviewer | bảng + file:dòng + grep | AC-B5, DoD tầng |
| AC-T01-R2 | R | Chỉ 4 file + 2 doc; locale đúng; theme check và validate_theme sạch | `git diff --name-only dev` ⊆ danh sách; `en.default.json` có `cart_drawer.live_added.one/other` (JSON hợp lệ); thuộc tính mới không có `\| escape`; 0 chuỗi tiếng Anh cứng trong 2 file JS (grep "Added"); `shopify theme check --path .` (từ gốc repo) 0 error; `validate_theme` sạch (hoặc CHƯA CHẠY + lỗi nguyên văn, nợ kiểm §13); Nhóm CSS: không áp dụng (0 CSS đổi) | code-reviewer | diff, grep, log theme check/validate | AC-B5, DoD tầng |
**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng 01/03/05 (CLAUDE.md mục 9) đạt, cổng của lead qua.
- **DoD tầng:** CLAUDE.md mục 9; số riêng: `product-card.js` +≤ 25 B gzip, `cart-drawer-update.js` +≤ 80 B gzip, CSS 0.
- **Lượt kiểm chứng:** code-reviewer (P1, R1, R2) · functional-qa lượt 1 (N1, N2), lượt 2 (N3, N4) · a11y-auditor lượt 3 (A1, A2). Không design-fidelity-qa, không perf-auditor (mục 0).
- **Đầu ra bàn giao:** hợp đồng mới `#CartDrawer-Content[data-live-added]`; `attach()` trả `{ refresh, announce }`; `add` gọi `announce('added')` sau `open` (áp dụng cho quick view, thẻ, PDP 17c qua `product-form.js:81`). doc-writer (C2): `docs/cart-drawer-update-js.md`, `docs/product-card-js.md`, `docs/cart-drawer-liquid.md`, `docs/en-default-json.md`, dòng `cart-drawer-update.js`/`product-card.js` trong `docs/impact-map.md`.

## 4. Rủi ro và điểm cần người quyết
- Trình đọc đọc tên dialog rồi mới đọc câu polite; thời điểm thật chỉ xác nhận bằng NVDA/VoiceOver (CHỜ NGƯỜI, mốc template; đã chấp nhận ở Biên bản).
- `data-live-updated/removed` có sẵn dùng `| t … | escape` (lệch CLAUDE §13 nhưng `count` là số nên vô hại). Không sửa trong FIX-19; lead xem có ghi `docs/refactor-backlog.md` không.
- PDP 17c chưa xây: hồi quy "added" ở PDP kiểm khi làm 17c.

## 5. Câu hỏi mở
1. `refresh()` lỗi thì có đọc "added" với N cũ không? Ai: lead/người dùng. Mặc định: KHÔNG đọc (js-builder chỉ gọi `announce` khi `refresh` resolve); nếu chọn đọc thì N có thể sai.

## Lịch sử thay đổi
- 2026-12-13 (task-planner): tạo mới.
