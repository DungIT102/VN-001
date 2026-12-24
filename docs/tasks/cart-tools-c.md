# cart-tools-c — kế hoạch task (PRD-20c: gỡ mã giảm giá, Order note, Est. shipping)
Nguồn: `docs/plans/cart-tools.md` (KH, gồm 2b), `docs/plans/remove-cart-discount.md` (GỠ), đều chốt 2026-12-24; video, không Figma. task-planner, 2026-12-24. G2a: lead duyệt.

## 0. Tóm tắt
**Đường:** đầy đủ (12.2: có JS, sửa file dùng chung, > 3 trạng thái, dữ liệu động).
**Rủi ro perf:** (a) LCP: không · (b) JS lúc tải: `cart-drawer.js`, `cart-page.js` thêm ít dòng · (c) xê dịch: có · (d) mọi trang: HTML hai bảng, CSS → perf-auditor cấp block: **không**; CR đọc byte, FQ đo request và CLS, LCP đo ở mốc sau 20d (KH P1).

| Task | Việc | Agent | Cỡ (≤ 1 ngày) | Phụ thuộc | Nhánh `feat/PRD-20c-…` |
|-|-|-|-|-|-|
| 00 | Gỡ mã giảm giá | liquid → js-builder | S | `dev` có PRD-21a, FIX-42/43/44 | `cart-tools-t00-remove-discount` |
| 01-02 | Markup, style bảng và khối vận chuyển, locale | liquid → css-builder | L | 00 | `cart-tools-t01-02-frame-style` |
| 03a | Bảng, ghi chú tự lưu | js-builder | M | 01-02 | `cart-tools-t03a-note` |
| 03b | Ước tính vận chuyển | js-builder | L | 03a | `cart-tools-t03b-shipping` |
| 07 | Rà soát a11y | a11y-auditor | M | 03b | chỉ khi đổi file |

t00 tách riêng: sửa vi phạm Theme Store, merge được ngay. 04 N/A: trạng thái nằm ở 01-02 (CSS) và 03. 05 N/A: chỉ có locale `en`, khóa đủ ở 01-02. 06 N/A: chạy một lần sau 20d.

**Thứ tự merge:** PRD-21a + FIX-42/43/44 → PRD-22 → 20c (câu hỏi 1). Chỉ trùng `locales/en.default.json` (20c không sửa `overlay-dialog.liquid`): thêm từng khóa bằng Edit, không chép đè file.

**Dialog dùng gì**
| | Được | Mất |
|-|-|-|
| A. `overlay-dialog` + class riêng | Không lặp markup | Class riêng cùng độ đặc hiệu với `overlay-dialog.liquid:72–79`, thắng thua theo thứ tự bundle |
| B. Thêm biến thể vào snippet đó | Một nhà cho mọi dialog | Đụng file PRD-22 đang sửa |
| **C. Snippet `cart-sheet`, mang `data-overlay-dialog`** | Dùng lại hết `overlay-dialog.js`; không chạm file chung | Lặp ~15 dòng markup đầu bảng và CSS nút X |

**Chọn C**, nhận phần lặp, gộp khi refactor.

## 1. AC block → AC task
**KH:** N3 → T03b-N1, N2, N3 · N5 → T01-N2, T03a-N4 · N6 → T03a-N3, T03b-N4 · A1–A3 → T07-A1, A2, A3 · P1 → T03b-P1 · P2 → T01-P1, T03b-R1 · R1 → mọi AC R · R2 → T00-R2 · S1 → T03b-S1.
**GỠ:** N1, N2, A1, R1 → T00-N1, N2, A1, R1.

## 2. Hợp đồng (cần đổi thì báo lead)
**H1. DOM ngăn giỏ.** Hai `<dialog data-overlay-dialog data-cart-tool="note|shipping">`, id `CartDrawer-NoteSheet`, `CartDrawer-ShippingSheet`, là con của `<cart-drawer>`, đứng SAU `#CartDrawer-Dialog`, KHÔNG lồng bên trong (sửa 2026-12-24, lỗi Tab trên WebKit, mục 7): ngoài hai vùng `apply()` thay (`cart-drawer-update.js:322`, `:292`) nên vẽ lại không đóng bảng, không mất chữ. Không đặt giữa content và vùng app (`cart-drawer.liquid:144` dùng `+`). In cả khi giỏ trống; theo setting. Hàng nút ở footer: `<button type="button" id="CartDrawer-Note-Open|CartDrawer-Shipping-Open" command="show-modal" commandfor aria-haspopup="dialog">`; nút Shipping theo thêm `cart.requires_shipping`.
**H2. Dialog lồng.** `close` không nổi bọt nên `cart-drawer.js:39` không nhận `close` của bảng; `cart-page.js:61` nhận (capture) nhưng dừng ở `:103` vì ngăn còn mở. Esc đóng dialog trên cùng. Bấm nền: `overlay-dialog.js:30`. Ngăn đóng bằng code khi bảng mở thì bảng vẫn modal và khóa cả trang → `cart-drawer.js` đóng bảng trong listener `close` của ngăn.
**H3. Focus trả về.** `overlay-dialog.js:94` bỏ cuộc khi nút mở đã bị vẽ lại. Module nghe `overlay:close`: tìm nút theo id; nút không còn thì `#CartDrawer-Items` hoặc thông báo giỏ trống. Giỏ thành trống khi bảng mở: đóng bảng.
**H4. Vị trí (CSS thuần).** Bảng ở top layer, tính theo viewport, cùng công thức với ngăn (`overlay-dialog.liquid:123–126`, `:141–145`): rộng 100 %, từ 48em `min(var(--stf-size-600), 100%)`; `margin: auto 0 0 auto`; `max-height: 100%`, thân tự cuộn. Lề VẬT LÝ như ngăn (luôn bên phải, cả RTL), không dùng lề logic. Lớp mờ: `::backdrop` phủ cả viewport để bấm đâu cũng đóng, nhưng chỉ TÔ vùng dưới đầu ngăn bằng `linear-gradient` một màu (`--stf-overlay-backdrop-color`), `no-repeat`, vị trí `right bottom`, rộng bằng ngăn, cao `calc(100% - đầu ngăn)`; đầu ngăn = `size-36 + 2 × space-16 + border-thin`.
**H5. Ghi chú.** `textarea#CartDrawer-Note[name=note][form=CartDrawer-Form][autofocus]`, giữ id. Lưu ở `overlay:close` (WebKit có thể không phát `change` khi dialog đóng), cạnh `change`, `focusout` có sẵn (`:556`, `:564`; `saveNote` tự chống trùng). POST ghi chú có `keepalive`. Lỗi: giữ chữ, hiện `p#CartDrawer-Note-Error` (dưới hàng nút, không `role`) và đọc một lần qua `#CartDrawer-Live`; module ghi lại dòng này sau mỗi lần vẽ, xóa khi lưu được. Textarea không còn bị thay, nên `apply()` phải chép ghi chú server vào ô CHƯA sửa (`value === defaultValue`).
**H6. `cart-shipping.liquid`** (`id_prefix` P, `form_id`), ruột dùng chung cho hai giỏ: gốc `[data-cart-shipping][data-cart-tool-src]` + `data-text-*`; `select#P-Country` in sẵn option nước đang dùng (có ngay ô để focus); `div[data-province-field][hidden]` > `select#P-Province`; `input#P-Zip[autocomplete=postal-code]`; mỗi ô có `<label>` và dòng lỗi `#P-…-Error` nối `aria-describedby`; `[data-shipping-result][role=status]` TRÊN nút `#P-Estimate[type=submit][form]`; `p[data-cart-tool-error][role=alert]`. Ô không có `name`. Form rỗng `[data-cart-tool-form]` ngoài form giỏ như 20b: P = `CartDrawer-Shipping` · `CartPage-Shipping-{{ block.id }}`; form = `CartDrawer-ShippingForm` · `CartPage-ShippingForm-{{ section.id }}`. Kết quả đọc trong bảng vì `#CartDrawer-Live` bị khóa khi bảng mở.
**H7. `sections/cart-shipping-fields.liquid`** chỉ in `<select>` chứa `country_option_tags` (nước trong vùng giao, kèm `data-provinces`; tra shopify.dev 12-24); không preset, không id. Tải một lần mỗi trang.
**H8. Nạp module.** `bindTools` thêm `overlay:open` (nổi bọt) cho dialog, giữ `toggle` cho `<details>`. `attach(el, api, signal)` trả `{ submit(controlId) }`. Loader giữ thao tác sớm như `held` hiện có.

## 3. Thao tác × tình huống
| Thao tác | Module đã gắn | Chưa gắn (J5) | Bị chặn | Việc khác đang chạy |
|-|-|-|-|-|
| Bấm Order note, Est. shipping | 03a-A1 | mở được: 03a-N2 | mở được: 03a-N2 | giỏ vẽ lại: 03a-N3 |
| X, Esc, bấm nền | 03a-N1 | 03a-N2 | 03a-N2 | đang lưu: lưu nền: 03a-N4 |
| Gõ ghi chú rồi đóng | 03a-N1 | giữ, lưu khi gắn: 03a-N2 | chữ còn, có báo, Checkout gửi: 03a-N2 | POST lỗi: 03a-N1 |
| Đóng rồi Checkout ngay | 03a-N4 | 03a-N4 | 03a-N2 | POST đang bay: 03a-N4 |
| Ngăn đóng khi bảng mở | 03a-N3 | 03a-N3 | 03a-N3 | |
| Estimate, Enter ở Postal code | 03b-N1 | giữ một lần, phát lại: 03b-N3 | lỗi mạng: 03b-N3 | nước chưa tải xong: chờ rồi gửi: 03b-N3 |
| Bấm Estimate liên tiếp | 03b-N2 | 03b-N3 | | chỉ kết quả lần cuối |
| Đổi nước, bang, mã | xóa kết quả: 03b-N2 | giữ giá trị: 03b-N3 | | đang tính: hủy: 03b-N2 |
| Giỏ đổi khi có phí | 03b-N4 | | | đang tính: hủy, xóa: 03b-N4 |
| Đóng bảng khi đang tính | tính tiếp, mở lại thấy kết quả: 03b-N2 | | | |

**Tắt JS:** link giỏ sang `/cart`; ô ghi chú `_cart-note` nằm trong form ở đó, Update cart và Checkout đều gửi. Est. shipping ẩn (`@media (scripting: none)`), khách xem phí khi thanh toán.
**Ngoài phạm vi:** bấm View cart khi hàng đợi đang bận thì ghi chú còn chờ bị mất; ở `/cart` ghi chú gõ khi module chưa nạp chỉ gửi cùng form (đều có từ trước).

## 4. Cách kiểm chung
Từ `tools/`: `QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… CART_VARIANT_IDS=a,b QA_NO_POPUP=1 MSYS_NO_PATHCONV=1`; WebKit qua `H2=1 node qa/gzip-proxy.mjs 9242`. **CR** code-reviewer, **FQ** functional-qa, **AX** a11y-auditor; mỗi lượt ≤ 2 AC, script mới có lượt dựng riêng. Bằng chứng (BC): **L** log, **F** file:dòng, **Ả** ảnh.
- **FD:** `/`, giỏ 2 dòng, mở ngăn bằng click thật (mở từ `evaluate` thì Chromium có thể gộp Esc đóng cả hai: lỗi giả). **FP:** `/cart?view=qa-cart-tools`, `main-cart` là section đầu.
- **Script:** viết mới **CS** = `cart-sheets.cjs <note|early|redraw|place|ship|race|xss|load>` (FQ). Sửa `cart-apps.cjs` (bỏ các ca discount: `:201`, `:333`, `:563`), `cart-tools-a11y.cjs` (T07). Bỏ `cart-discount.cjs` và dòng README.
- **Tương phản dưới lớp mờ:** phần sau bảng bị khóa (inert), WCAG 1.4.3 miễn trừ thành phần không hoạt động: KHÔNG tính, axe báo thì ghi riêng. Chữ TRONG bảng tính đủ.

## 5. Chi tiết task
Bàn giao giữa các task = hợp đồng mục 2.
### Task.00 — gỡ mã giảm giá
**Làm:** (1) sửa hai fixture `cart.qa-*.json` TRƯỚC khi bỏ block; (2) xóa `blocks/_cart-discount.liquid`, `snippets/cart-discount.liquid`, `assets/cart-discount.js`; (3) bỏ ô Discount, form rỗng, type trong schema, khóa `cart_discount.*`, `main_cart.blocks.discount`, `settings.allow_discounts_in_cart`; (4) `config/settings_schema.json`: chỉ bỏ object `cart_discounts` (`:1686–1691`); (5) `showLoadError` (`cart-drawer-update.js:135`) đọc `[data-cart-tool-error]`.
**KHÔNG:** bỏ `enqueue`, `say`, `bindTools`, `cart-tools:swap`; bỏ `cart.page.discounts` hay giảm giá trong `cart-summary`, `cart-line-item`.
**File:** các file trên · `snippets/cart-tools.liquid` · `sections/cart-drawer.liquid` · `sections/main-cart.liquid` · `assets/cart-drawer-update.js` · `locales/en.default{,.schema}.json` · `docs/plans/{cart-tools,remove-cart-discount}.md` · `docs/tasks/cart-tools-c.md`.
**LƯU Ý:** fixture còn tham chiếu block đã bỏ thì theme dev có thể từ chối tải (CLAUDE §13).

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T00-N1 | Mã áp qua `/discount/QA-ORDER` hiện tên và số tiền ở FD và FP | Tổng khớp `/cart.js`; 0 ô nhập mã | FQ | L, Ả |
| T00-N2 | Giỏ như trước | `cart-apps.cjs survive`, `enter` thoát 0; ngăn không cuộn ngang ở 320, 375, 1440 | FQ | L |
| T00-A1 | axe 0 vi phạm mọi mức trong `cart-drawer` và `cart-page` | FD, FP × 375, 1440, ghi chú mở và đóng | AX | L |
| T00-R1 | Không còn dấu vết | `grep -rnE "cart[-_]discount\|data-discount"` ở assets, blocks, config, layout, locales, sections, snippets, templates = 0; theme check 0; `validate_theme` sạch | CR | L |
| T00-R2 | `settings_schema.json` chỉ mất một setting; 0 file của người dùng (KH R2; đúng cho mọi task) | Đọc `git diff` | CR | L |

P: không áp dụng (chỉ gỡ).

### Task.01-02 — khung và style
**Làm:** `cart-sheet.liquid` (`{% doc %}`: `id`, `title`, `tool`, `content`; H1, H4), `cart-shipping.liquid` (H6), `cart-shipping-fields.liquid` (H7), block `_cart-shipping` (`<details data-cart-tool="shipping">`, kiểu summary như `_cart-discount` cũ); đổi `cart-tools` thành hàng nút; khóa `cart_shipping.*`, `cart_drawer.note_placeholder`, `note_error`; CSS cho đang tính, kết quả, lỗi ô, lỗi mạng.
**KHÔNG:** sửa `overlay-dialog.*`, `base.css`; thêm setting; viết JS.
**File:** `snippets/cart-sheet.liquid`, `snippets/cart-shipping.liquid`, `sections/cart-shipping-fields.liquid`, `blocks/_cart-shipping.liquid` (mới) · `snippets/cart-tools.liquid` · `sections/cart-drawer.liquid` · `sections/main-cart.liquid` · `locales/en.default{,.schema}.json`. Fixture FP thêm block (không stage).
**LƯU Ý**
- Thời lượng: `calc(var(--stf-duration-base) / 2)` = 0,15 s (`base.css:181`). Luật giảm chuyển động (`base.css:476–487`) KHÔNG phủ `::backdrop`: viết riêng. Hiện/ẩn cần `@starting-style` và `allow-discrete` cho `display`, `overlay`.
- `cart-drawer.liquid:206` (`:has([open])`) hết tác dụng: bỏ cùng chú thích.
- `note_error` phải đúng cả khi module bị chặn: "Your note isn't saved yet. It will be sent when you check out."
- C3: tên cách giao dài phải xuống dòng.

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T01-N1 | Bảng trùng ngăn | **CS** `place`: mép trái, phải, đáy lệch ≤ 1 px so với `#CartDrawer-Dialog` ở 320, 375, 768, 1440, LTR và `dir=rtl`; đầu ngăn không bị tô; opacity về 1 trong ≤ 0,2 s, giảm chuyển động ≤ 0,01 s | FQ | L, Ả |
| T01-N2 | Tổ hợp hai setting × `requires_shipping` in đúng nút, bảng, form; tắt hết thì 0 hàng | Đọc nhánh Liquid; lập bảng 8 ca | CR | F |
| T01-N3 | Dữ liệu bẩn: ghi chú `</textarea><b>x`, 500 ký tự liền | Hiện nguyên văn, không cuộn ngang ở 320 | FQ | L |
| T01-P1 | CSS | `css-size.cjs` file mới + `cart-tools`: ≤ 2,5 KB min (trần ước tính, chốt sau lần đo đầu) | CR | L |
| T01-A1 | Tên và tương phản | Ô có `<label>`, dialog có tên, id không trùng khi `/cart` có cả hai giỏ; chữ ≥ 4,5:1, viền ô và focus ≥ 3:1; X ≥ 24 px, nút hàng và Estimate cao ≥ 44 px | AX | L |
| T01-R1 | Quy ước | `naming.cjs check` file mới FAIL=0; `stylesheet-comments.cjs` 0; theme check 0; `validate_theme` sạch; 0 khai báo lặp `base.css` không lý do; 0 preset trùng default; 0 setting mới; 0 `<form>` lồng; §0.5 không còn P1 | CR | L |

### Task.03a — bảng và ghi chú
**Làm:** H2, H3, H5, H8. `cart-drawer.js`: giữ `change` của ghi chú và submit của `[data-cart-tool-form]` khi module chưa gắn; import hỏng thì hiện lỗi (note: dòng H5; shipping: `[data-cart-tool-error]`).
**KHÔNG:** logic phí; đổi luật focus dòng hàng (FIX-44).
**File:** `assets/cart-drawer.js` · `assets/cart-drawer-update.js` · `assets/cart-page.js`.
**LƯU Ý**
- `cart-page.js:42` để submit chạy tự nhiên khi `api === null`: form công cụ sẽ tải lại `/cart`. Luôn chặn form này, hiện lỗi.

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T03a-N1 | FD: gõ rồi đóng bằng X, Esc, bấm nền → ngăn vẫn mở, focus về `#CartDrawer-Note-Open`, đúng 1 POST ghi chú, `/cart.js` khớp; không sửa thì 0 POST; POST 500 → chữ còn, dòng lỗi hiện, Live ghi 1 lần | **CS** `note`, Chromium và WebKit, 1440 và 375 | FQ | L |
| T03a-N2 | Module giữ 3 s: bảng mở và đóng được, ghi chú lưu 1 lần sau khi gắn. Module bị chặn: chữ còn, dòng lỗi hiện, Checkout gửi đúng `note` | **CS** `early`; request bị chặn đếm ≥ 1 | FQ | L |
| T03a-N3 | Bấm "+" (change.js chậm 2 s), mở bảng, gõ: sau khi vẽ lại bảng còn mở, chữ và con trỏ nguyên, đóng thì focus về nút mới. Giỏ thành trống: bảng đóng, focus không ở `body`. `cartDrawer.close()` khi bảng mở: 0 `dialog[open]`, trang bấm được | **CS** `redraw` | FQ | L |
| T03a-N4 | Gõ, đóng, bấm Checkout ngay (POST chậm 2 s): form gửi mang chữ mới. Ghi chú sửa ở FP hiện trong bảng chưa sửa. Tắt JS: ghi chú ở `/cart` lưu bằng Update | **CS** `note`; `cart-nojs.cjs` bước 4 | FQ | L |
| T03a-A1 | Bàn phím: mở bằng Enter và Space, focus vào ô đầu, Tab không ra khỏi bảng, Esc lần 1 đóng bảng, lần 2 đóng ngăn (2.1.1, 2.1.2, 2.4.3) | Phím thật, Chromium và WebKit | AX | L |
| T03a-R1 | Mọi listener theo `signal`; không `requestAnimationFrame`, không style inline; `cross-origin-import.cjs cross` thoát 0; §0.5 không còn P1; ghi byte (`js-size.cjs`) | Đọc code, lệnh | CR | F, L |

P: đo ở T03b-P1.

### Task.03b — ước tính vận chuyển
**Làm:** `cart-shipping.js`: tải nước (H7) khi mở lần đầu; bang từ `data-provinces`; prepare → async (KH mục 1, 2); mỗi lần bấm một `AbortController`. Trước prepare chờ hàng đợi rỗng bằng `enqueue` một job `{ isChanged: false }`; không gửi prepare qua `post` của job (bị tính là ghi giỏ).
**KHÔNG:** sửa hàng đợi.
**File:** `assets/cart-shipping.js` (mới) · `assets/cart-drawer-update.js` (chỉ khi H8 thiếu, báo lead).
**LƯU Ý**
- 422 xong mà gọi async thì nhận giá của địa chỉ TRƯỚC: dừng hẳn.
- `currency` trong mức phí có thể `null` (ví dụ của shopify.dev): lùi về tiền tệ của giỏ. Giá là đơn vị chính, không chia 100.
- Ở `/cart` khối bị thay mỗi lần vẽ lại, và `rememberView` (`:79`) không giữ `<select>`: module giữ nước, bang và dựng lại ngay trong `cart-tools:swap`.
- `localization.country.name` theo ngôn ngữ khách, value có thể khác: so cả value lẫn chữ; không khớp thì option trống "Select a country".

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T03b-N1 | FD và FP: VN ra 30.000₫, FR 520.000₫; US thiếu bang hoặc ZIP: lỗi đúng ô, `aria-invalid`, focus vào ô lỗi đầu, 0 request async, giá cũ mất; US đủ: có mức hoặc câu không giao tới. Mức giá 0 (giả) in "Free"; danh sách rỗng (giả): câu không giao tới | **CS** `ship` | FQ | L, Ả |
| T03b-N2 | Bấm Estimate 5 lần nhanh, đổi nước khi đang tính: chỉ hiện kết quả lần cuối; đổi ô khi có giá: giá mất; async `null` mãi: dừng sau ≤ 10 lần, báo thử lại; đóng bảng khi đang tính, mở lại thấy kết quả | **CS** `race`, làm chậm bằng `page.route` | FQ | L |
| T03b-N3 | Module giữ 3 s: Estimate và Enter được phát lại 1 lần, giá trị đã chọn còn. Danh sách nước chậm 3 s: Estimate chờ rồi gửi. Module hoặc section bị chặn: lỗi mạng hiện, trang không tải lại, không Checkout | **CS** `early`, FD và FP | FQ | L |
| T03b-N4 | FP: có giá rồi bấm "+": giá mất, khối vẫn mở, nước, bang, mã và focus nguyên | **CS** `redraw` | FQ | L |
| T03b-S1 | Tên mức phí, lỗi 422 và mã bưu chính chứa `<img src=x onerror=…>` | Hiện thành chữ; 0 lần `onerror` chạy (**CS** `xss`) | FQ | L |
| T03b-P1 | Tải `/` và `/cart` không thao tác: 0 request tới `cart-drawer-update.js`, `cart-shipping.js`, `cart-shipping-fields`. Khối ở FP hiện lỗi và kết quả: CLS ≤ 0,1 | **CS** `load`, chặn font | FQ | L |
| T03b-R1 | Chỉ `textContent`; không chuỗi cứng; `cross-origin-import.cjs cross` 0 FAIL; §0.5 không còn P1; ghi byte JS | Đọc code, lệnh | CR | F, L |

A: kiểm ở T07-A2.

### Task.07 — rà soát a11y (AX; sửa `cart-tools-a11y.cjs` trước)
| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T07-A1 | axe 0 vi phạm mọi mức, kể cả minor | `cart-tools-a11y.cjs a1`: từng bảng, khối ở FP, có giá, lỗi ô, lỗi mạng × 375, 1440 | AX | L |
| T07-A2 | Mỗi kết quả, lỗi ghi đúng 1 lần ở vùng live KHÔNG bị khóa (4.1.3); lỗi gắn ô; focus thấy được, không bị che | `a2`, chỉ bàn phím, FD và FP | AX | L |
| T07-A3 | 320×640, 375×667, 375×667 chữ 200 %: bảng không cuộn ngang, cuộn tới được X, mọi ô, Estimate; đóng bảng thì tới được Checkout | `a3`; chỉ tính `cart-drawer`, `cart-page` | AX | L |
| T07-A4 | NVDA, VoiceOver đọc tên bảng, giá, lỗi; iPhone: bàn phím ảo không che ô đang gõ; editor thật mở được hai bảng | Thử tay | người dùng | xác nhận |

## 6. Câu hỏi mở
1. Lead chốt: PRD-22 trước 20c.
2. Người dùng chốt 12-24: chỉ nước cửa hàng có giao.
3. Người dùng chốt 12-24: họ tự xóa dòng `cart_discounts`; CSV đã xóa, commit cùng t00.

## 7. Lịch sử
- 2026-12-24, lead (quyền tự chốt 24-12): **ước tính vận chuyển CHỜ NGƯỜI DÙNG**, nên t01-02 và 03a CHỈ làm Order note. Bỏ khỏi lượt này: H6, H7, phần Shipping của H1, H8 và mọi AC 03b. T01-N2 còn 2 ca (`cart_note` bật, tắt); T01-A1 bỏ Estimate; T01-P1 trần 1,5 KB min. Không viết sẵn code cho Shipping.
- 2026-12-24, t00 XONG, ebef696. Áp mã qua `/discount/<mã>` trên proxy trả 401, nên đo bằng `cart/update.js {discount}`. T00-A1 ở `/cart`: ghi chú luôn mở (block `_cart-note`), không có trạng thái đóng. Nợ: hiển thị sau link thật, trang thanh toán, Firefox, NVDA/VO, editor.
- 2026-12-24, thêm vào T01-02: hai đường kẻ sát nhau trên hàng Order note (viền footer + `border-block` của `.sn-cart-tools`, có từ trước) → bỏ đường thừa.
- 2026-12-24, t01-02, lead chốt: T01-P1 trần 2,2 KB min cho `cart-sheet` + `cart-tools` (đo 2172 B; 1,5 KB không đủ cho dialog tự chứa). H4: đầu ngăn = `max(size-36, 1lh) + 2 × space-16 + border-thin` (tiêu đề ngăn cao hơn nút X ở 1440); giới hạn: tiêu đề ngăn hai dòng thì lớp mờ lấn vào. Tiêu đề bảng `heading-3xl`, nhỏ hơn tiêu đề ngăn một cấp nhìn thấy được. Câu lỗi in ở `cart-drawer[data-error-note]`.
- 2026-12-24, t01-02, code-reviewer 0 P0/P1. Lead chốt 4 P2: (1) ghi chú server chưa chép vào ô: 03a sửa (`syncNote`), KHÔNG merge 01-02 vào `dev` khi thiếu 03a; (2) bỏ CẢ HAI đường của `.sn-cart-tools` là có chủ ý (xem ảnh 375: khoảng trắng đủ tách hàng); (3) lặp CSS nút X với `overlay-dialog`: gộp khi refactor; (4) trình duyệt không hiểu `1lh` thì không có lớp mờ riêng: chấp nhận, bấm ngoài vẫn đóng.
- 2026-12-24, t01-02, functional-qa: N1, N3, focus, đóng bảng, lưu ghi chú, hồi quy ĐẠT (Chromium 320–1440 LTR/RTL; WebKit, Firefox 1440). Lead thêm `autocomplete="off"` ở ô ghi chú: Firefox khôi phục chữ cũ khi tải lại rồi module tự lưu đè.
- 2026-12-24, t03a vòng 1: code-reviewer 1 P1 (thông báo giỏ mất khi bảng đang mở vì vùng live bị khóa, 4.1.3), P2 lỗi ghi chú ở nhánh `catch`; js-builder đang sửa ở scratchpad 333931320737/t03a/after.
- 2026-12-24, t03a: vòng 1 sửa xong (giữ câu báo tới khi đóng bảng), code-reviewer 0 P0/P1. functional-qa lượt 1: N1 ĐẠT (Chromium, WebKit × 1440, 375), N2 ĐẠT (1440). **Cách hiểu N1, lead chốt:** "đúng 1 POST" chỉ tính khi lưu thành công; POST 500 thì đóng bảng được gửi thử lại thêm một lần (WebKit X/nền), vẫn một dòng lỗi và đọc một lần. Script: `tools/qa/cart-sheets.cjs`.
- 2026-12-24, t03a functional-qa lượt 2: N3 ĐẠT (Chromium, WebKit × 1440, 375; code cũ FAIL 3/3), câu báo ĐẠT, N4 ĐẠT (Chromium; phần Checkout thêm WebKit 1440), hồi quy `survive`, `enter`, `steps` (FD), `cart-page-icon`, `cross`, `/cart` ĐẠT. Nợ: N4 ghi chú từ `/cart` trên WebKit, `steps a1-*`, request checkout thật khi POST ghi chú còn bay.
- 2026-12-24, t03a, a11y-auditor: KHÔNG ĐẠT, vòng sửa 2. (1) P0, WebKit: Tab từ bảng lọt ra ngăn giỏ, Enter xóa dòng hàng. **Lead đổi H1:** `#CartDrawer-NoteSheet` nằm trong `<cart-drawer>`, SAU `#CartDrawer-Dialog`, không lồng bên trong. Được: hết lọt, không cần JS bẫy phím. Mất: JS không được dựa vào quan hệ lồng nhau. (2) P1: câu lỗi nay ở hai dòng `[data-note-error]` (cạnh nút và trong bảng), nút và ô trỏ `aria-describedby`. (3) P1: chữ 200 % ở 375×667, hàng View cart/Checkout che dòng lỗi (`.cart-drawer__actions` sticky) → css-builder. Đạt: thông báo, cây trợ năng, bàn phím Chromium, axe khi có lỗi, 320×640.
- 2026-12-24, t03a vòng 2, CSS: hàng nút chìm thêm `size-24` khi footer thấp, `:has(:focus-visible)` kéo về đáy; dòng lỗi trong bảng cách ô `space-8`. Lead nhận: chữ 200 % lúc mới mở ngăn, Checkout hiện 77 % (375×667) hoặc 64 % (320×640), nhãn vẫn đọc được, cuộn hoặc focus thì thấy trọn.
- 2026-12-24, t03a vòng 2, code-reviewer: 0 P0/P1. P2-1 (320×256, zoom 400 %: hàng nút chìm 57 px, Checkout chỉ còn ~3 px): lead sửa bằng trần chìm `size-28` sau lượt a11y, đo lại 5 cỡ. P2-2 (bấm chuột ngay sau khi dùng bàn phím, chữ 200 %) và P2-5 (selector) ghi nợ. P2-3 (câu lỗi có thể đọc hai lần) CHỜ NGƯỜI, giữ cả hai đường.
- 2026-12-24, byte JS sau t03a: `cart-drawer.js` min 3768, gzip 1366; `cart-drawer-update.js` min 11705, gzip 4629. Nợ: `/cart` không báo khi lưu ghi chú lỗi (có từ trước, backlog).
- 2026-12-24, t03a: a11y-auditor lượt 2 (sau vòng 2) ĐẠT: A1a, A1b, A1d, A3 trên Chromium và WebKit, 1440 và 375, axe 0 vi phạm. Nhận: chữ 200 % ngay sau khi lưu lỗi, câu lỗi chỉ lộ 11–22 % lúc nghỉ, cuộn thì đọc trọn.
