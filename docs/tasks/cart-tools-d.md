# cart-tools-d — kế hoạch task (PRD-20d: sửa biến thể trong giỏ)
Nguồn: `docs/plans/cart-tools.md` (KH, chốt 2026-12-23), code nhánh 20c. 2026-12-24. Người dùng chốt làm (câu 1: A) 2026-12-24; lead soát lại theo code mới trước T01-02.

## 0. Tóm tắt
**Đường:** đầy đủ (12.2: có JS, file dùng chung, biến thể động).
**Rủi ro perf:** (a) LCP: không (không ảnh) · (b) JS lúc tải: hai loader thêm ít dòng · (c) xê dịch: có · (d) mọi trang: vỏ, CSS → perf-auditor: **có**, T06.

| Task | Việc | Agent | Cỡ | Phụ thuộc | Nhánh `feat/PRD-20d-cart-line-edit-…` |
|-|-|-|-|-|-|
| 01-02 | Bút chì, vỏ, section, CSS, locale | liquid → css-builder | M | 20c 03a đã snapshot (trùng file) | `t01-02-frame-style` |
| 03a | Mở, tải, chọn | js-builder | M | 01-02 | `t03a-open` |
| 03b | Lưu | js-builder | L (≤ 1 ngày) | 03a, M1–M3 | `t03b-save` |
| 06 | Đo 20c + 20d | perf-auditor | S | 03b | chỉ khi đổi file |
| 07 | Rà soát a11y | a11y-auditor | M | 03b | như trên |

04 N/A: nằm trong 01-02 và 03. 05 N/A: chỉ có `en`, làm ở 01-02.
**Theme Store: RỦI RO CHƯA RÕ** (shopify.dev `/docs/storefronts/themes/store/requirements` mục 8, tra 12-24): không nêu tên, nhưng câu "limited alternative to an existing app" có thể áp vào; chưa rõ app tương đương. Câu 1.
**Vỏ: `overlay-dialog` `drawer-end`.** Được: không ghi đè CSS, không nhảy chiều cao như `modal`. Mất: che ngăn giỏ.

## 1. AC block → AC task
N4 → T03b-N1, N2, N3 · N6 → T03a-N4 · A1–A3 → T07-A1, A2, A3 · P1 → T03a-P1, T06-P1 · P2 → T01-P1, T03b-R1 · R1 → mọi AC R · R2 → T01-R1 · S1 → T03b-S1.
## 2. Hợp đồng
**H1. Bút chì** trong `.cart-line-item__actions`, trước nút xóa: `button.cart-line-item__edit[data-line-edit][data-edit-url="{{ item.url }}"][command="show-modal"][commandfor="{P}-LineEdit"][aria-haspopup="dialog"]`, tên "Edit options of X", icon `edit`. P = `CartDrawer` | `CartPage`. KHÔNG in: 1 biến thể · có `item_components` · có `parent_relationship` hoặc là cha của dòng khác · thẻ quà tặng · sản phẩm không còn hay hết hàng toàn bộ. Tắt JS: ẩn.
**H2. Vỏ** `snippets/cart-line-edit-dialog.liquid` (`id_prefix`), luôn in kể cả giỏ trống, NGOÀI vùng vẽ lại và `<form>` giỏ: ngăn giỏ đặt trước `#CartDrawer-Content`; `/cart` sau `[data-cart-live]`. Ruột: `[data-cart-tool-src][data-product-form-src][data-text-*]` > `p[data-line-edit-status][role=status]`, `p[data-cart-tool-error][role=alert]`, `div[data-line-edit-content]`.
**H3. CÓ mang `data-cart-tool="line-edit"`** qua tham số mới `tool` của `overlay-dialog`. Hệ quả: `say()` giữ câu tới khi đóng (vùng live của giỏ đang bị khóa), câu cần nghe ngay phải nằm TRONG hộp thoại; `bindTools` nạp module, chuyển submit; đóng theo ngăn; `openerOf` lấy nhầm bút chì ĐẦU TIÊN → sửa theo H5.
**H4. `sections/cart-line-edit.liquid`** (không preset), lấy bằng edit-url + `section_id`; đổi tùy chọn: bỏ `variant`, thêm `option_values`. Gốc `[data-variant-id][data-selling-plans][data-requires-plan]`: tên, `product-price`, `variant-options` (`variant: 'pdp'`), `p[data-plan-note][hidden]`, `form[data-cart-tool-form]` có Save (`id`, `type=submit`); hết hàng thì `disabled`, chữ "Sold out". KHÔNG `[data-product-form]`: `bindProductForm` sẽ tự gửi.
**H5. Dòng đang sửa:** `data-edit-key` trên dialog, là key đang in trong DOM. Loader ghi khi bấm (module có thể chưa gắn); `apply()` dời như `spot.key`; đọc qua `api.currentKey`. `openerOf` tìm trong dòng đó; dòng mất → đóng, `focusCart()`.
**H6. `assets/cart-line-edit.js`:** `attach(el, api, signal)` → `{ submit }`; nghe `overlay:open`/`overlay:close`, gồm ca đã mở lúc gắn. `bindTools`, `cart-page.js` nghe thêm `overlay:open`. Đóng: hủy request, xóa ruột.
**H7. GIỮ `enqueue`, `runJob`, `result.html`** (20d là nơi gọi duy nhất), sửa: (a) `send` chỉ `followCart` khi phản hồi có `item_count` (`items` của `add.js` không phải cả giỏ); (b) job có `readCart()` = đọc `/cart.js` + `followCart`; (c) thay dòng: key cũ trỏ sang key mới thay vì `REMOVED` (focus, `data-edit-key` tự theo); `want` của key cũ thì bỏ và báo; (d) `api.reportLine(key, text)` ghi lỗi ở dòng hàng.
**H8. Lưu = một job:** `readCart` → `add.js` (`id` ở gốc, `quantity`, `properties` nguyên vẹn, `selling_plan` nếu biến thể mới có) → `readCart` → `change.js` key cũ về 0 kèm `sections` → `{ isChanged: true, html }`. **`/cart.js` quyết định, không phải mã lỗi:** so tổng số lượng các dòng cùng biến thể, thuộc tính, gói trước và sau add: tăng đủ → xóa tiếp; một phần → trả về số trước, báo lỗi; không tăng → báo lỗi. Xóa lỗi mà dòng cũ đã mất → thành công; còn → "cả hai".
**H9. Kết cục.** Thành công: `api.say`, đóng, focus bút chì dòng mới. Lỗi: chữ trong hộp thoại. Cả hai: ẩn tùy chọn, Save, hiện câu báo. Đóng khi đang lưu: lưu tiếp, không kéo focus, lỗi qua `reportLine`.
**H10. Focus:** nội dung về thì vào radio đang chọn CHỈ KHI focus còn ở chỗ lúc mở. `product-form.js` nay luôn kéo focus về radio sau khi đổi: sửa để giữ control khách đang đứng.
**Module (§0.5):** loader: key, báo hỏng · `cart-drawer-update`: hàng đợi, focus · `cart-line-edit.js`: hộp thoại, job · section: dữ liệu · `installStyle` dời từ `quick-view.js` sang `product-form.js`, dùng chung.

## 3. Thao tác × tình huống
| Thao tác | Thường | Module giữ, chặn | Mạng lỗi | Giỏ đang đổi |
|-|-|-|-|-|
| Bấm bút chì | 03a-N1 | 03a-N2 | 03a-N2 | 03a-N4 |
| Đổi tùy chọn (hết hàng, > 250) | 03a-N3 | 03a-N2 | 03a-N3 | 03a-N4 |
| X, Esc, bấm nền | 03a-N1 | 03a-N2 | 03a-N2 | đang lưu: 03b-N4 |
| Save (`_…`, trùng dòng, giảm tự động, gói) | 03b-N1, N2 | – | 03b-N3 | 03a-N4 |
| Save hai lần, Enter, biến thể cũ | 03b-N4 | – | 03b-N3 | 03b-N4 |

Không có bút chì (1 biến thể, bundle, thẻ quà tặng, tắt JS): 01-N1, N2.
**Ngoài phạm vi:** rời trang giữa add và xóa (giỏ có cả hai).

## 4. Cách kiểm chung
Env, viết tắt (CR, FQ, AX, L, F, Ả), FD, FP: `cart-tools-c.md` mục 4; PA = perf-auditor. Route chặn, làm chậm phải khớp ≥ 1 lần. Script mới **LE** = `cart-line-edit.cjs <print|open|pick|redraw|save|fail|race|load>`, dựng ở lượt riêng.
**Hàng có sẵn:** `qa-ten-sizes` (Chocolate/M hết) · `qa-unit-price` (giảm tự động) · `qa-price-range-rating` (gói) · `qa-stock-states` (S còn 3) · `qa-over-250` · `qa-one-image`. Bundle, thẻ quà tặng: đọc code.
**Đo trước 03b (FQ, 1 lượt curl), ghi mục 7:** M1 S × 5: mã, câu lỗi, có nhận một phần không · M2 `_a`, `selling_plan` còn nguyên không · M3 add có đổi key dòng cũ không.

## 5. Chi tiết task
### Task.01-02
**Làm:** H1–H4, khóa `cart_line_edit.*`, CSS đang tải, lỗi, cả hai. **KHÔNG:** JS, setting, sửa `variant-options`, `base.css`.
**File:** `snippets/cart-line-edit-dialog.liquid`, `sections/cart-line-edit.liquid` (mới) · `snippets/{cart-line-item,overlay-dialog}.liquid` · `sections/{cart-drawer,main-cart}.liquid` · `locales/en.default{,.schema}.json` · `docs/plans/cart-tools.md` · `docs/tasks/cart-tools-d.md`.
**LƯU Ý**
- Không truyền `footer` cho vỏ: `applyOverlay` có thể trúng footer lồng.
- Vỏ, section không có `data-key`: `domLines()` tính là dòng hàng.

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T01-N1 | Giỏ `qa-ten-sizes` + `qa-one-image`: 1 bút chì, ở dòng đầu (FD, FP); tắt JS ở `/cart`: 0 nhìn thấy | LE `print` | FQ | L |
| T01-N2 | Mỗi điều kiện "KHÔNG in" của H1 có nhánh đúng | Bảng điều kiện → dòng | CR | F |
| T01-N3 | Tên và giá trị 80 ký tự liền (sửa DOM): ngăn, trang, hộp thoại không cuộn ngang ở 320, 1440 | LE `print` | FQ | L, Ả |
| T01-P1 | CSS thêm ≤ 1,4 KB min (ước tính, chốt sau lần đo đầu) | `css-size.cjs` trước, sau | CR | L |
| T01-A1 | Bút chì ≥ 32 px, tên có tên sản phẩm; Save cao ≥ 44; chữ ≥ 4,5:1, icon và focus ≥ 3:1; 0 id trùng ở `/cart` | FD, FP × 375, 1440 | AX | L |
| T01-R1 | `naming.cjs` file mới FAIL=0; `stylesheet-comments.cjs`, theme check 0; `validate_theme` sạch; 0 khai báo lặp `base.css`; 0 setting; thiếu `tool` thì `overlay-dialog` in như cũ; 0 file của người dùng; §0.5 0 P1 | Lệnh, `git diff` | CR | L |

### Task.03a — mở và chọn
**Làm:** H5, H6, H10, `installStyle`; module giỏ hỏng thì loader ghi `[data-cart-tool-error]` mỗi lần mở. **KHÔNG:** ghi giỏ; merge 03a riêng.
**File:** `assets/cart-line-edit.js` (mới) · `assets/{cart-drawer,cart-page,cart-drawer-update,product-form,quick-view}.js`.
**LƯU Ý:** module gắn một lần cho mọi dòng, không giữ URL lần trước. `import` cần URL đầy đủ (J1).

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T03a-N1 | Giỏ 2 dòng, bút chì dòng 2: tên, tùy chọn khớp dòng 2, focus ở radio đang chọn; X, Esc, bấm nền → ngăn còn mở, focus về bút chì dòng 2 | LE `open`, FD, FP, Chromium, WebKit | FQ | L |
| T03a-N2 | Module giỏ giữ 3 s: hộp thoại mở ngay, rồi đúng dòng 2. Chặn từng module (giỏ, sửa, `product-form`), section 500: có chữ lỗi, X đóng được, không chuyển trang | LE `open`, FD, FP | FQ | L |
| T03a-N3 | Đổi 3 lần nhanh (trễ 1 s): đúng lần cuối. 500: về lựa chọn trước, có chữ lỗi. Chocolate/M: Save khóa. `qa-over-250`: đổi được màu, cỡ | LE `pick`, FD | FQ | L |
| T03a-N4 | "+" ở `qa-unit-price` (trễ 2 s), mở bút chì: vẽ lại xong vẫn mở, đóng → focus bút chì dòng đó. Dòng bị xóa nơi khác + `cart:refresh`: tự đóng, focus không ở `body` | LE `redraw`, FD | FQ | L |
| T03a-A1 | Đổi tùy chọn (trễ 1 s) rồi Tab đi: focus ở nguyên chỗ mới; không rời: ở radio. Cả hộp thoại này, quick view, trang sản phẩm | LE `pick`, `quick-view-t03b-a11y.cjs`, `main-product-variant-change.cjs` | AX | L |
| T03a-P1 | Tải `/`, `/cart`, không thao tác: 0 request `cart-line-edit`, `product-form.js`, `cart-drawer-update.js` | LE `load` | FQ | L |
| T03a-R1 | Listener theo `signal`; `cross-origin-import.cjs cross` 0 FAIL; 0 bản sao `installStyle`; §0.5 0 P1 | Đọc code, lệnh | CR | F, L |

### Task.03b — lưu
**Làm:** H7–H9. **KHÔNG:** `productCardQuickAdd`.
**File:** `assets/cart-line-edit.js` · `assets/cart-drawer-update.js`.
**LƯU Ý:** add có thể đổi key dòng cũ (J4). So thuộc tính bỏ qua thứ tự khóa. Đóng SAU khi `enqueue` xong (J6).

| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T03b-N1 | `qa-ten-sizes` × 3 có `Note`, `_ref`, đổi cỡ: `/cart.js` có 1 dòng mới × 3 đủ hai thuộc tính, dòng cũ mất, dòng khác nguyên; focus bút chì dòng mới; số trên icon giỏ khớp | LE `save`, FD, FP, Chromium, WebKit | FQ | L |
| T03b-N2 | Trùng dòng (2 + 1): một dòng × 3. `qa-unit-price` cạnh dòng khác: đúng dòng đổi. Gói: giữ; section giả thiếu gói: báo TRƯỚC khi lưu, lưu ra mua một lần; giả bắt buộc gói: Save khóa | LE `save`, FD | FQ | L |
| T03b-N3 | S × 5 (422 thật), add đứt mạng: giỏ như trước, có chữ lỗi, lưu lại được. `change.js` 500, đứt mạng: giỏ có cả hai, có câu báo, Save ẩn. Add đã ghi mà mất phản hồi: vẫn xóa dòng cũ, 1 `add.js` | LE `fail`, FD | FQ | L |
| T03b-N4 | Save bấm đúp, Enter: 1 `add.js`. Biến thể cũ: 0 POST, đóng. Đang tải biến thể: 0 POST. Đóng khi đang lưu (trễ 2 s), sang nút khác: focus ở nguyên; add lỗi: chữ ở dòng cũ | LE `race`, FD | FQ | L |
| T03b-S1 | Thuộc tính, `description` 422 chứa `<img src=x onerror=…>`: hiện thành chữ, chạy 0 lần | LE `fail` | FQ | L |
| T03b-R1 | H7 a–d đúng; `cart-line-key.cjs`, `cart-apps.cjs enter`, `cart-sheets.cjs note` thoát 0; §0.5 0 P1; ghi byte JS | Đọc code, lệnh | CR | F, L |

### Task.06 và 07
| ID | Tiêu chuẩn | Cách kiểm | Ai | BC |
|-|-|-|-|-|
| T06-P1 | `/`, `/cart` có 2 dòng: Perf ≥ 91, A11y 100; LCP không tăng quá nhiễu so với `dev` trước 20c | `lighthouse-store.mjs`, `BLOCK=theme`, trung vị 5, hai thiết bị | PA | L |
| T06-P2 | CLS ≤ 0,1 từ bấm bút chì tới lưu xong, section và add trễ 1 s; không tính `hadRecentInput` | FD, FP × 375, 1440, chặn font | PA | L |
| T07-A1 | axe 0 vi phạm mọi mức: đang tải, đã tải, hết hàng, lỗi, cả hai | `cart-tools-a11y.cjs a1` thêm ca; FD, FP × 375, 1440 | AX | L |
| T07-A2 | Chỉ bàn phím: mở, chọn, lưu; Tab không thoát; Esc lần 1 đóng hộp thoại, lần 2 đóng ngăn; mỗi kết quả ghi 1 lần ở vùng live không bị khóa (4.1.3) | `a2`, Chromium, WebKit | AX | L |
| T07-A3 | 320×640, 375×667, 375 chữ 200 %: không cuộn ngang trong giỏ; tới được X, mọi tùy chọn, Save, rồi Checkout | `a3` | AX | L |
| T07-A4 | NVDA, VoiceOver, iPhone, theme editor thật | Thử tay | người dùng | xác nhận |

## 6. Câu hỏi mở
1. **Người dùng:** Theme Store? A làm (được: đổi cỡ tại giỏ; mất: có thể phải gỡ) · B hỏi Shopify trước (được: chắc; mất: chờ) · C bỏ (được: hết rủi ro; mất: tính năng). **ĐÃ TRẢ LỜI 2026-12-24: A, làm ngay bằng Opus.** Mặc định A; báo TRƯỚC T01-02.
2. **Người dùng:** biến thể mới không có gói? Mặc định: cho lưu, báo trước là mua một lần (được: không kẹt; mất: dễ mất gói). Khác: khóa Save.
3. **Lead:** sửa thêm 5 file ngoài KH mục 3 (`overlay-dialog.liquid`; `product-form`, `quick-view`, `cart-page`, `cart-drawer`.js)? Mặc định: có (được: không lặp code; mất: thêm hồi quy).

## 7. Lịch sử
- 2026-12-24: bản đầu.
- 2026-12-24, lead mở block (người dùng chốt A). Câu 2: cho lưu, báo trước là mua một lần. Câu 3: có, sửa thêm 5 file. Nền: `dev` f479912b (đã có FIX-49, 51, 53, 54).
- Soát theo code mới: form của `cart-drawer`, `main-cart` nay là `{% form %}`, không viết lại `<form … action>` (Shopify từ chối tải lên); `product-form` in ô `id` disabled khi hết hàng (FIX-51); `cart-drawer.js` mở ngăn khi chọn trong editor (FIX-53); ảnh dòng giỏ theo màu (FIX-54): sau khi đổi màu dòng mới phải hiện ảnh màu mới.
- **M1:** không còn ca "nhận một phần" thật: `qa-stock-states` S × 5 và `qa-unit-price` 1 L × 15 đều 200, đủ số. T03b-N3 thay "S × 5 (422 thật)" bằng 422 giả + `/cart.js` giả nhận một phần, cộng 422 thật khi thêm biến thể hết hàng (`qa-stock-states` M).
- **M2:** `_a`, `Note` có ký tự đặc biệt, `selling_plan` còn nguyên trong `/cart.js`; `properties: null` được nhận.
- **M3:** add dòng khác không đổi key dòng cũ; key của món giảm giá tự động ĐỔI khi số lượng của chính nó đổi (gồm ca gộp vào dòng trùng). Dòng mới nằm ĐẦU giỏ.
- **THAY vỏ ở mục 0, H2, H3 (lead, 2026-12-24):** dùng lại `snippets/cart-sheet.liquid` (có từ 20c, sau bản nháp), KHÔNG dùng `overlay-dialog`, KHÔNG sửa `overlay-dialog.liquid`. Vỏ `snippets/cart-line-edit-dialog.liquid` chỉ dựng ruột rồi render `cart-sheet` với id `{P}-LineEdit`, tool `line-edit`. Đặt: ngăn giỏ SAU `#CartDrawer-Dialog` (cạnh bảng ghi chú, không lồng: WebKit làm Tab thoát ra); `/cart` trong `<cart-page>`, ngoài vùng vẽ lại và ngoài form. Thêm tham số tùy chọn `is_page` cho `cart-sheet`: nền phủ cả trang (mặc định chỉ phủ phần ngăn dưới tiêu đề); không truyền thì in như cũ. Vùng nội dung có `min-height` để bảng không nhảy khi nội dung về (T06-P2).
  Được: 0 sửa file dùng chung lớn, đóng theo ngăn, trả focus, khóa vùng live đã có sẵn ở `cart-drawer.js`, `cart-drawer-update.js`. Mất: thêm một biến thể CSS. T01-R1 đọc `thiếu tool thì overlay-dialog in như cũ` thành `thiếu is_page thì cart-sheet in như cũ`.
- **T01-02 Liquid xong (2026-12-24), hợp đồng cho T03:** bút chì `button[data-line-edit][data-edit-url]` (đã có `?variant=`, nối `&section_id=cart-line-edit`); `cart-line-item` nhận `edit_dialog_id`, không truyền thì không in bút chì. Ruột `[data-cart-tool-src][data-product-form-src]` + `data-text-{network,loading,error,saving,saved,failed,both,plan-required}`; `p[data-line-edit-status][role=status]`, `p[data-cart-tool-error][role=alert]`, `div[data-line-edit-content]`. Section: `[data-line-edit-product][data-variant-id][data-selling-plans][data-requires-plan]` (variant-id rỗng = tổ hợp không tồn tại: Shopify trả biến thể khác nên section so lại), `p[data-plan-note][hidden]`, `form[data-cart-tool-form]`, nút `[data-line-edit-save]`. JS tự khóa Save theo gói; phải xóa ruột khi đóng vì hai vỏ ở /cart dùng chung id.
- **Trạng thái (lead chốt):** JS đặt `data-state="loading|error|both"` và `aria-busy` trên `.sn-cart-line-edit-dialog`; không có `data-state` = đã tải xong. `edit.svg` đổi sang `currentColor`.
- Chưa kiểm bằng hàng thật: bundle, dòng cha con, thẻ quà tặng, sản phẩm bắt buộc gói.
- **Trần CSS T01-P1 nâng lên 1,95 KB min** (đo: +1.902 B, gzip +777 B): người dùng "ok. làm theo đề xuất". Đo điểm Performance ở T06.
- **CR T01-02 (0 P0/P1 ở Liquid, CSS); việc cho T03, KHÔNG merge t01-02 riêng vào `dev`:** (H1) `openerOf` (`cart-drawer-update.js:142, 590`) kéo focus về bút chì dòng 1 dù mở từ dòng 2; (H3) `closeOrphanSheets` chỉ đóng khi không còn bút chì nào; (H4) nghe thêm `overlay:open` vì `toggle` của dialog không có ở mọi trình duyệt; (H5) dời focus trước khi đặt `data-state=both` hoặc `error` lúc ruột trống. T06: đo `shopify theme profile` với giỏ dài (vòng lặp cart.items trong từng dòng).
- **Sửa sau CR (lead):** gói bút chì và nút xóa trong một `span` (bỏ mẹo margin); `--stf-main-cart-qty-col` 160 → 200 và ngưỡng 35rem → 37.5rem ở `main-cart.liquid` để hai nút nằm cùng hàng trên máy tính (mất: khung 560 đến 600 px chuyển sang bố cục hẹp). File của task gồm thêm `snippets/cart-sheet.liquid`, `assets/edit.svg`, `assets/cart-line-edit.js` (bản tạm).
- **T01-02 qua cổng (2026-12-25):** T01-N1, N3, S, A1 đạt (Chromium, WebKit); CSS sau khi sửa: tổng giảm 265 B so với bản đầu; ô số lượng và tiêu đề Quantity căn mép đầu cột (lệch có chủ ý, trước là căn giữa). Nhánh `feat/PRD-20d-cart-line-edit-t01-02-frame-style`, KHÔNG merge riêng.
- **T03a code xong (2026-12-25, js-builder), hợp đồng cho T03b:** `attach` trả `{ submit() {} }`, viết lưu ở đó; `opening` (AbortController của lần mở) bị hủy khi đóng nên job lưu KHÔNG dùng signal này; key dòng: `api.currentKey(sheet.dataset.editKey)`, rỗng khi dòng mất; `root.dataset.state === loading` thì bỏ qua submit; thêm `saving`, `failed`, `both` vào `sayInto`; ghi chú mất gói và khóa Save theo gói đặt ở cuối `render()`; `followKeys` còn coi dòng bị thay là mất cho tới H7c. **Lead chốt:** `aria-busy` chuyển sang `[data-line-edit-content]` để câu trạng thái không bị nuốt (sửa ở đầu T03b, kèm bỏ luật CSS cursor ở vỏ).
- **CR T03a vòng 1 (2026-12-25): KHÔNG ĐẠT, 2 P1, suy từ code, chưa tái hiện.** (1) `product-form.js:53-55` keepFocus: focus ở thư viện ảnh trang sản phẩm (ngoài scope) bị thay khi đổi màu thì rơi về body; sửa: sau khi thay, nếu active không còn isConnected thì focus về radio. (2) `cart-page.js:58`: bấm bút chì ở /cart trước khi script chạy thì hộp thoại mở mà không có data-edit-url; lead chọn cách A: lúc gắn, hộp thoại sửa đang mở mà thiếu editUrl thì close(), hộp thoại khác thì checkTool().
  P2 sửa cùng lượt: loader chỉ ghi khóa + URL, phần loading và xóa lỗi đưa vào checkTool; keepFocus với control không id chỉ nhận khi số phần tử khớp trước và sau bằng nhau; đổi tên tham số details thành tool.
  Chuyển aria-busy: open(), close() và `bindProductForm(content, …)` (dễ sót), chú thích đầu file, luật CSS cursor + notes ở cart-line-edit-dialog.liquid.
- **CR dặn T03b:** job giữ `job.key` và followKeys dời nó (currentKey(khóa cũ) sai sau renamed.clear()); H7a: không đưa items của add.js vào followCart; H7c xong TRƯỚC apply(result.html); khóa mới lấy từ so hai lần readCart; reportLine ghi sau lần vẽ lại cuối; đọc biến thể, thuộc tính, gói trước khi vào job; đang lưu chặn cả đổi tùy chọn; submit có thể nhận id của radio; kết quả muộn chỉ ghi vào đúng lần mở; dời focus trước data-state=both; so lại thuộc tính và gói trước khi ghi (matchKeys có thể bám dòng lạ cùng biến thể); saving dùng lại CSS loading.
- Để T07 kiểm: đổi sang biến thể hết hàng thì vùng status trống, chỉ có Save khóa.
- **T03a qua cổng (2026-12-25):** 2 P1 và 5 mục P2 đã sửa, tái hiện FAIL rồi PASS; N1-N4, A1, P1, R1 đạt; validate_theme 7/7, theme check 0 error. Lead đọc lại diff phần sửa; code-reviewer sẽ rà lại phần này cùng T03b. Hợp đồng đổi: aria-busy ở `[data-line-edit-content]`; `data-state=loading` do checkTool ghi lúc `overlay:open`; module phải tự gỡ. Giới hạn chấp nhận: WebKit, bấm chuột bút chì ở /cart trước khi script chạy thì focus về danh sách giỏ.
- **T03b lệch H8, lead chấp nhận (2026-12-25):** add.js trả 200 và /cart.js liệt kê đủ kể cả khi hết hàng hoặc vượt tồn; change.js kế tiếp mới cắt, làm khách mất cả hai dòng (đo thật, qa-stock-states). Job nay là readCart, add, readCart, change.js dòng MỚI giữ nguyên số lượng (xác nhận, 422 nếu thiếu), readCart, change.js dòng cũ về 0. Giá: thêm 1 POST, 1 GET mỗi lần lưu. Câu "S×5 đều 200" ở M1 không chứng minh còn hàng. AC đếm: một lần lưu = 1 add.js, 2 change.js; giả "xóa lỗi" thì chỉ chặn change.js có quantity 0. JS gzip: cart-line-edit 2.809 B, cart-drawer-update 5.073 B.
- **T07 kiểm thêm:** ghi chú mất gói không nằm trong vùng live.
- **CR vòng 1 T03b (2026-12-25): 1 P1, 6 P2. Lead chốt theo quyền đêm 24-12:**
  - P1-1 (add đã ghi, mất phản hồi, /cart.js cũng hỏng; đóng, mở lại, lưu: thừa hàng): thêm kết cục CHƯA RÕ, ẩn tùy chọn và Save như both, câu trung tính bảo khách xem lại giỏ, lần mở sau vẽ lại giỏ trước khi cho lưu. Được: câu báo đúng. Mất: thêm một khóa locale. Loại: dùng both (nói sai khi chưa thêm gì), giữ starts qua các lần mở (có thể mất hàng).
  - Vì CHƯA RÕ không cho lưu lại trong cùng lần mở, bỏ hẳn starts (hết P2-1a). P2-1b: takeBack cắt tối đa bằng quantity của lần lưu.
  - P2-2 (+/- trong khe từ heir tới lần vẽ lại): theo nhánh không rõ dòng nào. P2-3: so items của phản hồi xóa dòng cũ. P2-4b: hai lần vẽ lại đều hỏng thì nói errorNetwork. P2-5: sửa chú thích.
  - Ghi nợ: P2-4a (đóng cả ngăn khi đang lưu thì vùng live nằm trong dialog đã đóng) cho T07; P2-6 (noteEditedLine, checkTool lặp ở hai loader) vào backlog.
- **Sửa xong CR vòng 1 (2026-12-25 04:47), tái hiện FAIL rồi PASS cho P1-1, P2-1b, P2-2, P2-3, P2-4b.** Lead xác nhận: xóa dòng cũ mất phản hồi, và add 422/500, mà không đọc được giỏ đều là CHƯA RÕ; dòng mới bị cắt sau xác nhận cũng dùng câu CHƯA RÕ; vẽ lại hỏng thì lần mở sau vẽ lại trước. Giới hạn chấp nhận: add đứt mạng, giỏ đọc được mà chưa thấy món, rồi máy chủ mới ghi: bấm Save lại thì thừa (đánh đổi để lưu lại được khi mạng đứt). T07 nghe: vẽ lại hỏng thì vùng live nói Options updated cùng lúc dòng báo lỗi. gzip: cart-line-edit 2.859 B, cart-drawer-update 5.127 B.
- **CR vòng 2 T03b (2026-12-25): 0 P0/P1, R-a đến R-e đạt.** Sửa cùng lượt kế, sau khi functional-qa trả storefront: P2-1 (both cũng bật isCartStale, một dòng), P2-3 (chú thích ở takeLine), P2-4 (sau xác nhận mà giỏ không còn dòng mới thì failed, không phải both). P2-2 vào backlog.
- **T03b qua cổng (2026-12-25):** N1 (ngăn, /cart; Chromium, WebKit), N2, N3, N4, S1 đạt; N3c, N3e thêm ở /cart; G1, G2 (P2-1, P2-4) tái hiện FAIL rồi PASS; theme check 0 error, validate_theme sạch 4 file. gzip: cart-line-edit 2.871 B, cart-drawer-update 5.127 B. Chưa kiểm: theme editor, Firefox, 320/375 px, trình đọc màn hình, giảm giá tự động đổi khóa dòng giữa lúc lưu, gói bắt buộc thật, N2 ở /cart và WebKit.
- **T07 vòng 1 (2026-12-25): A1 đạt 48/48; A2 trượt vế hết hàng; A3 đạt, có lỗi focus ở chữ 200 %.** Lead chốt theo quyền đêm 24-12 (06:29):
  - 4.1.3: đổi màu làm hết hàng thì status in nhãn của Save đang khóa (mất: đổi cỡ có thể nghe hai lần). Loại: aria-disabled (vẫn không báo).
  - 4.1.3: câu mất gói chuyển từ p trong section sang status (role=status trên nội dung vừa chèn thường không được đọc).
  - Lưu xong mà vẽ lại hỏng: một câu riêng saved_stale, bỏ Options updated. Mất: thêm một khóa locale.
  - 2.4.7: bọc từng radio và nhãn trong variant-options__choice ở snippet dùng chung variant-options (trang sản phẩm, xem nhanh, bảng này). Mất: thêm một phần tử mỗi giá trị; phải đo lại bố cục ba nơi.
  - A3 hiểu theo cách chặt: focus phải thấy được cả ở chữ 200 %.
  - Ghi nợ (backlog): đóng cả ngăn khi đang lưu, vùng live nằm trong dialog đã đóng; dòng lỗi dính che một phần ô màu ở chữ 200 %; bút chì 32 px (đạt 24, mong 44).
- **Focus ở chữ 200 %, bổ sung (2026-12-25, lead chốt theo quyền đêm 24-12, 06:38):** chỉ bọc span thì radio 1 px vẫn làm trình duyệt cuộn thiếu (HTML tĩnh, số lần viền bị cắt trên 24: Chromium 375 còn 3, WebKit còn 17). Thêm cho radio width và height 100 % kèm scroll-margin space-8: Chromium 0, Firefox 1, WebKit 8 (đo chờ 15 ms, có thể quá sớm). Được: focus thấy được. Mất: khoảng 200 B thay vì 120 B. WebKit đo lại trên trang thật; còn trượt thì mới xét scrollIntoView bằng JS.
- **CR T07 (2026-12-25): 0 P0/P1, 4 P2.** P2-1 (mở lại bảng làm mất câu đã lưu) sửa ngay theo cách B; P2-2 vào backlog; P2-3 (câu mất gói nằm dưới Save) đo ở chữ 200 %, builder đo 375×667 thấy trọn; P2-4 doc-writer sửa sau khi đo xong. enqueue nay resolve khi lần vẽ lại thứ hai được: đã rà, hai nơi gọi đều đúng.
- **Focus ở chữ 200 %, kết quả đo HTML tĩnh (2026-12-25), số lần viền bị cắt trên 192, cũ → mới:** Chromium 76 → 0, Firefox 74 → 2, WebKit 64 → 38. Bố cục lệch 0 px, CSS +202 B. WebKit không cuộn khi radio đã lộ một phần, CSS không sửa hết được. Lead: ghi nợ thay vì thêm JS (viền còn thấy một phần; 2.4.11 chỉ cấm che hết). Cần đo thêm: forced-colors, viền focus có thể bị luật :checked đè.
- **T07 sửa xong (2026-12-25):** P2-1 theo cách B (staleText thay isCartStale), viền focus trong forced-colors (luật :checked:focus-visible, HTML tĩnh FAIL 4 → 0). gzip cart-line-edit 2.977 B, cart-drawer-update 5.143 B. Đang đo lại trên trang thật ba nơi (a11y-auditor).
- **T07 qua cổng (2026-12-25), đo trang thật:** A1 48/48; A2 đạt (trừ closed-saving ở ngăn, backlog); A3 đạt cả cách hiểu chặt. variant-options ở trang sản phẩm, xem nhanh, bảng sửa (Chromium): bố cục lệch 0 px (18 ca), focus chữ 200 % 0 lần bị cắt (bản cũ 7/20, 15/20, 11/18), đổi biến thể đúng, axe 0, forced-colors nhìn khác; câu mất gói nằm trọn khung khi tới Save. Nợ: WebKit 375 chữ 200 % trang sản phẩm 2/20 bị header che một phần. T07-A4: CHỜ NGƯỜI (NVDA, VoiceOver, iPhone, theme editor, gói thật).
- **T06 đạt (2026-12-25, lead đo):** P1 trung vị 5 lượt, BLOCK=theme: / mobile 93, LCP 2.775 ms (mốc H2 2,78 s), desktop 93, 1.444 ms; /cart 2 dòng mobile 95, 2.582 ms, desktop 99, 580 ms; A11y 100, CLS ≤ 0,001. LCP mobile trên 2,5 s: refactor. P2: 0 ở 1440, 0,022 ở 375 (cart-line-edit-cls.cjs, BREAK=1 bị bắt cả 4 ca). Chưa đo: giỏ dài (vòng lặp n × n trong cart-line-item).
