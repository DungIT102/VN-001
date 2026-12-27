# cart-drawer.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-drawer.js`
Liên quan: [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [cart-sheet-liquid.md](cart-sheet-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [theme-liquid.md](theme-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

Custom element `<cart-drawer>` (PRD-07). Nó là phần JS NHỎ chạy ở mọi trang: mở drawer khi bấm icon giỏ, trả focus khi đóng, và nạp lười module cập nhật giỏ ([cart-drawer-update-js.md](cart-drawer-update-js.md)). Viết tay, không sinh bằng script. Người đọc nó: trình duyệt (thẻ `<script defer>` ở `layout/theme.liquid`) và `sections/cart-drawer.liquid` (markup của thẻ).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có generator, không có bản minified trong repo (Theme Store cấm file minified).
- Tên thuộc tính/sự kiện mà `sections/cart-drawer.liquid`, `sections/site-header.liquid` và `cart-drawer-update.js` phụ thuộc: xem mục 2. Đổi là gãy mà **Liquid/JS không báo lỗi**.
- **Cập nhật 2026-12-23:** listener `cart:refresh` (trong `connectedCallback`) có hai nguồn phát. (1) `assets/cart-page.js`, ở trang `/cart`: khi nghe `cart:updated` có `detail.source` bằng `id` của chính `<cart-page>` (trang vừa đổi số lượng hay xóa dòng thành công, qua `cart-drawer-update.js`), nó gọi `document.dispatchEvent(new Event('cart:refresh'))`. (2) Ứng dụng tự đổi giỏ, phát kèm `cart:updated` ([_cart-apps-liquid.md](_cart-apps-liquid.md) mục 5.1). **Đừng bỏ listener:** không có nó thì sau khi sửa giỏ ở `/cart`, drawer và số ở header giữ dữ liệu cũ, và không có lỗi nào báo. Riêng `assets/product-card.js` chỉ phát sự kiện này khi đã định rời trang mà còn ở lại ([product-card-js.md](product-card-js.md)); đường thêm giỏ thường gọi thẳng `drawer.load()`, `api.refresh()`, `open()` (Biên bản C1-FIX2, tránh tải đôi), đổi chữ ký `load()`/`open()` là gãy quick add.

## 1. Vì sao tách đôi: file nhỏ mọi trang + module nạp lười
- **Vấn đề.** Kế hoạch gốc cho một file JS ≤ 3,5 KB min. Sau T03b, logic cập nhật giỏ đo **6.427 B min** (Biên bản 2026-12-03, T03b) — vượt trần, và phần lớn trang không bao giờ mở giỏ.
- **Giải pháp** (người dùng "ok", Biên bản T03b): `assets/cart-drawer.js` (mọi trang, mở/đóng, ≤ 2 KB min) + `assets/cart-drawer-update.js` (ES module, tải bằng `import()` khi mở drawer lần đầu hoặc khi có `cart:refresh`, ≤ 5 KB min; sau đổi thành 5,5 KB ở T04). URL module lấy từ thuộc tính `data-update-src` trên `<cart-drawer>` vì `asset_url` chỉ dùng được trong Liquid.
- **Ưu:** 0 request module trước khi mở (đã đo T03b-P1); JS mọi trang giữ nhỏ; khớp quyết định lộ trình "JS cart nạp lười qua overlay:open".
- **Nhược:** hai file phải khớp hợp đồng `attach(el, signal)`; lần mở đầu có độ trễ tải module (drawer vẫn mở ngay, nút −/+ chưa chạy tới khi module về); tải hỏng thì **không thử lại** (xem mục 4).
- **Cách khác đã cân nhắc:** (1) một file duy nhất ~6,4 KB: vượt trần 3,5 KB. (2) Render client từ `/cart.js` (loại từ Biên bản §0: lặp markup, tiền sai market, JS nặng). (3) Không JS, mỗi +/− tải lại trang: loại từ Biên bản §0 (phương án B).

### 1.1 Vì sao `import()` nhận URL đầy đủ (FIX-42, 2026-12-23)
- **Vấn đề.** Theme editor nạp asset từ tên miền khác trang (`cdn.shopify.com`). Trong script thường (không phải `type="module"`) khác tên miền, `import('//…')` không phân giải được vì URL gốc là `about:blank`. `.catch()` nuốt lỗi: ngăn giỏ mở được nhưng +, −, xóa im lặng.
- **Giải pháp.** `import(new URL(src, location.href))`.
- **Quy ước:** script thường gọi `import()` phải dùng URL đầy đủ. **Xóa đi thì giỏ (file này và `cart-page.js`), tìm kiếm (`search-drawer.js`), xem nhanh (`product-card.js`) hỏng CHỈ trong editor**; trang thật và theme dev vẫn chạy nên khó thấy.
- **Máy kiểm:** `node qa/cross-origin-import.cjs cross` (từ `tools/`, cần theme dev và `STORE_PASSWORD`): code cũ FAIL 4/4, code mới PASS 4/4; `same` PASS 4/4.
- **Ưu:** 0 request thêm. **Nhược:** biểu thức lặp ở 4 file.
- **Cách khác** (Biên bản `docs/plans/fix-editor-import.md`): thêm `https:` trong Liquid (theme dev dùng dạng địa chỉ khác, có thể hỏng); đổi 4 script sang `type="module"` (đổi cách nạp trên mọi trang, rủi ro lớn hơn). Không tách hàm chung: thêm file hay biến toàn cục đắt hơn phần lặp.
- Đã kiểm trong editor thật (Chrome): trang giỏ, ngăn giỏ, ngăn tìm kiếm. **Chưa kiểm:** xem nhanh trong editor thật, Firefox, WebKit.

## 2. Hợp đồng
| Mục | Giá trị | Ai dùng | Ghi chú |
|---|---|---|---|
| Tên thẻ | `cart-drawer` | `sections/cart-drawer.liquid` | Bọc `<dialog>` của `overlay-dialog` (phải là `<dialog>` **đầu tiên** bên trong) và các bảng công cụ; mỗi trang 1 instance (overlay-group) |
| `data-update-src` | URL `cart-drawer-update.js` | `load()` | Thiếu → `load()` trả `null`, drawer vẫn mở/đóng |
| `data-section-id` | `section.id` | `cart-drawer-update.js`; file này (mục 3.5) | So với `event.detail.sectionId` khi editor chọn section |
| `data-error-note` | Câu lỗi ghi chú | `warnUnsavedNote()`, update.js | Chỉ in khi `cart_note` |
| `dialog[data-cart-tool]`, `#CartDrawer-Note`, `[data-note-error]`, `#CartDrawer-Live` | Bảng ghi chú, ô, dòng lỗi, vùng live | listener `close`, `keepNote()`, `warnUnsavedNote()` | Mục 3.4 |
| `data-cart-drawer-trigger` | trên link giỏ header | click/keydown ủy quyền trên `document` | Thêm ở `sections/site-header.liquid`; nhiều link cùng thuộc tính cũng chạy |
| Sự kiện nhận | `click`, `keydown` (Space, trên `document`), `click`, `keydown` (Enter), `change` (ba cái này trên chính thẻ, mục 3.2), `overlay:open` (trên thẻ, mục 3.6), `overlay:close` (trên thẻ, mục 3.4), `change` cho ghi chú (trên thẻ) và `pagehide` (trên `window`, FIX-76, mục 3.4), `shopify:section:load`, `shopify:section:select`, `shopify:block:select`, `shopify:section:deselect` (mục 3.5), `cart:refresh`, `close` (trên dialog), `submit` | — | Mọi listener gắn với một `AbortController` |
| Sự kiện phát | không | — | Không phát sự kiện riêng; `overlay:open`/`overlay:close` do `overlay-dialog.js` phát |
| Phương thức | `open(trigger)`, `close()`, `load()`, `upgrade()`, `keepNote(field)`, `warnUnsavedNote()` | — | `load()` trả Promise của `attach(...)` hoặc `null`; trước `attach` đợi ghi chú đang lưu, tối đa 5 s (mục 3.4) |
| `this.api` | Kết quả `attach(...)`, chỉ có khi module **đã gắn** | `ownControl()` | Gán trong `handOver()`. `null` nghĩa là đang chờ hoặc nạp hỏng: loader còn phải tự lo +, −, Enter |
| `this.held` | `Map` ô số lượng → thao tác cuối (`increase`, `decrease`, `field`) | `hold()`, `handOver()` | Xóa sau khi giao |
| `api.commit(field, kind)` | Hàm của `cart-drawer-update.js` | `handOver()` | Chỉ loader ngăn giỏ gọi |
| `[data-quantity-field]`, `[data-quantity-action]`, `[data-quantity-input]` | Ô số, nút −/+, khung bọc | `holdStep()`, `holdEnter()`, `holdTyped()`, `cart-drawer-update.js` | In ở `snippets/quantity-input.liquid` |
| `[data-cart-apps]` | Vùng ứng dụng | `submit`, `ownControl()` | Loader bỏ qua form và ô nằm trong đó |
| `[data-line-edit]`, `data-edit-url`, `data-edit-key` (PRD-20d) | Bút chì của dòng giỏ; hai thuộc tính sau được ghi lên hộp thoại | `noteEditedLine()` | Mục 3.6 |
| `[data-cart-tool-src]`, `[data-cart-tool-error]`, `data-text-network`, `data-state` (PRD-20d) | Ruột hộp thoại công cụ | `checkTool()` | Mục 3.6 |

## 3. Hành vi từng phần
| Phần | Làm gì | Vì sao (nguồn) |
|---|---|---|
| `upgrade()` | Đặt `role="button"` + `aria-haspopup="dialog"` cho mọi `[data-cart-drawer-trigger]` | Kế hoạch §5: link giỏ nâng cấp thành nút khi có JS; không JS thì vẫn là link tới `/cart` |
| Click | `closest(trigger)`; bỏ qua nếu đã `preventDefault`, chuột không phải trái, hoặc có Meta/Ctrl/Shift/Alt; ngược lại `preventDefault()` + `open()` | Chuột giữa/Ctrl+click vẫn mở `/cart` trong tab mới (comment trong code) |
| Keydown Space | `preventDefault()` + `open()` trên phần tử `[data-cart-drawer-trigger]` | `role="button"` kích hoạt bằng Space; Enter đã đi qua click của link |
| `shopify:section:load` | gọi lại `upgrade()` | Editor nạp lại header → link mới mất `role` (comment trong code) |
| `cart:refresh` | `load()` rồi `api.refresh()` | Bên phát: `assets/cart-page.js` sau khi `/cart` tự đổi giỏ, và ứng dụng (mục 0). Đường thêm giỏ thường của product-card không dùng, nó gọi `load()` + `refresh()` trực tiếp |
| `close` trên dialog ngăn | Đóng mọi `dialog[data-cart-tool][open]`; rồi `setTimeout` một tác vụ và `trigger.focus()` nếu focus còn ở `body` hoặc trong `<cart-drawer>` | Bảng còn mở trong ngăn đã đóng vẫn modal và khóa cả trang. WebKit đặt focus SAU sự kiện `close`; handler khác đã chuyển focus thì không giành lại |
| `click`, `keydown` Enter, `change` (trên thẻ) | `holdStep()`, `holdEnter()`, `holdTyped()`: chỉ khi module chưa gắn và đích ngoài `[data-cart-apps]` (`ownControl()`) | FIX-43, FIX-44, mục 3.2 |
| `submit` | Form trong `[data-cart-apps]`: cho qua. Còn lại `preventDefault()` trừ khi `submitter.name === 'checkout'` | Chỉ nút Checkout được gửi form giỏ. Enter trong ô số lượng mang `submitter` là chính nút Checkout nên handler này không phân biệt được (mục 3.2) |

**Bẫy.** Trả focus ở đây là DỰ PHÒNG chồng lên cơ chế của `overlay-dialog.js` (FIX-02: trả focus về đúng nút đã mở, [overlay-dialog-js.md](overlay-dialog-js.md) mục 2b). Cả hai cùng chạy; `activeElement` đã ở chỗ hợp lệ thì file này không làm gì.

### 3.1 Form của ứng dụng được gửi bình thường (PRD-21a T03, 2026-12-23)
- **Vấn đề.** Handler `submit` chặn mọi thứ không phải nút Checkout, nên form của ứng dụng trong "App area" bấm mà không gửi.
- **Giải pháp.** Thêm dòng đầu `if (event.target.closest('[data-cart-apps]')) return;`. Xét `event.target` (cái form), không xét `submitter`: nút trong vùng ứng dụng mang `form="CartDrawer-Form"` là gửi form giỏ, vẫn bị chặn. Không `stopPropagation`.
- **Ưu:** một điều kiện. **Nhược:** phụ thuộc mới vào `data-cart-apps`, in ở `blocks/_cart-apps.liquid`, đặt trong `sections/cart-drawer.liquid`; đổi tên không báo lỗi.
- **Kết quả kiểm** (functional-qa, commit d5d3245): AC-T03-N1 ĐẠT 6/6, N2 ĐẠT 4/4, Chromium và WebKit. Đối chứng code cũ: 4 ca trong ngăn giỏ FAIL. +70 B gzip.
- **CHỜ NGƯỜI:** ứng dụng thật (AC-T03-N4, gồm đo CLS khi khối nạp muộn). **CHƯA KIỂM:** Firefox, theme editor thật.
- Ứng dụng tự đổi giỏ thì phát **cả** `cart:refresh` **và** `cart:updated`: [_cart-apps-liquid.md](_cart-apps-liquid.md) mục 5.1.

### 3.2 +, −, Enter và số gõ tay khi module chưa gắn (FIX-43, FIX-44, 2026-12-23)
- **Vấn đề.** Khi `cart-drawer-update.js` đang tải hoặc bị chặn: (a) Enter trong ô là gửi ngầm bằng nút submit mặc định, ở đây là Checkout, nên khách bị đưa sang thanh toán (`event.submitter` là nút Checkout, handler `submit` cho qua); (b) bấm +/− không có ai nghe nên mất im lặng.
- **Giải pháp** (Biên bản `docs/plans/fix-drawer-enter.md` và `docs/plans/fix-drawer-steps.md`).
```
click [data-quantity-action] ─► holdStep:  field.stepUp()/stepDown(), số đổi ngay
keydown Enter trong ô        ─► holdEnter: preventDefault
change (gõ số rồi rời ô)     ─► holdTyped
      (chỉ khi this.api chưa có và ngoài [data-cart-apps])
            └─► hold(field, action): this.held (mỗi ô một mục, thao tác cuối), load()
                  ├─ module gắn  ─► handOver(api): api.commit(field, action) cho từng ô
                  │                 còn trong trang và value khác defaultValue
                  └─ module hỏng ─► api = null, không gửi; số vẫn nằm trong ô
```
  Giá trị ô được đọc lúc giao, không phải lúc bấm. Ví dụ: số 1, bấm + ba lần thì ô hiện 4 ngay, sau đó gửi một lần với 4. Bấm + rồi − thì value bằng `defaultValue` nên không gửi gì. Hai dòng cùng bị sửa thì gửi đủ cả hai. `action` quyết định focus về nút −/+ hay ô số.
- Module nghe trên cùng thẻ nhưng gắn sau, và `ownControl()` đứng ngoài khi đã có `this.api`, nên không sự kiện nào bị xử lý hai lần.
- **Ưu:** khách thấy số đổi tức thì; không mất thao tác; module hỏng thì Checkout vẫn gửi đúng số đang hiện; trình duyệt tự giữ số trong `min`/`max` qua `stepUp()`/`stepDown()`.
- **Nhược:** thêm byte vào file nạp mọi trang (mục 5). Module hỏng thì số trong ô đổi nhưng **tổng tiền trong ngăn chưa đổi**; Checkout vẫn gửi đúng số.
- **Còn hở (J5, code-reviewer đọc code, CHƯA ĐO):** `/cart` chỉ giữ cú bấm cuối nên bấm + ba lần ra +1; ghi chú gõ rồi bấm View cart khi hàng đợi đang bận có thể mất. Ca này là khi module **đã** gắn, FIX-76 không chạm tới. Ghi chú gõ lúc module chưa gắn thì loader tự lưu ngay (FIX-76, mục 3.4). Xem `docs/refactor-backlog.md`.
- **Cách khác** (Biên bản): chỉ chặn Enter (khách bấm mà không thấy gì xảy ra); phát lại sự kiện tổng hợp (cách của FIX-43, lead thay bằng đổi số trong ô vì ít mẹo hơn); để tới đợt refactor (khách mạng chậm vẫn gặp).

### 3.3 Ở trang `/cart`, link giỏ là link thường (FIX-45, 2026-12-24)
- **Vấn đề.** Ở `/cart`, bấm biểu tượng giỏ mở ngăn đè lên trang giỏ: hai giỏ cùng lúc.
- **Giải pháp** (người dùng chốt). `isOnCartPage()` = có thẻ `<cart-page>` trong DOM (đã nâng cấp hay chưa). Khi đó click và phím Space không bị chặn, và `upgrade()` GỠ `role="button"`, `aria-haspopup`. Đọc mỗi lần dùng vì theme editor có thể thêm hoặc vẽ lại section.
- **Được:** không còn hai giỏ chồng nhau. **Mất:** bấm biểu tượng thì tải lại cả trang (khách bấm link thật).
- **Bẫy:** đổi tên thẻ `cart-page` thì ngăn lại mở ở `/cart`, không báo lỗi.
- **Kiểm** (trang thật, 2026-12-24): Chromium 1440 và 375, WebKit 1440 đạt; axe đạt. **Chưa kiểm:** theme editor thật, Firefox, NVDA/VoiceOver.
- Các dòng "click", "Space", "`upgrade()`" ở bảng mục 3 nay chỉ đúng ngoài `/cart`.

### 3.4 Ghi chú khi module không tải được (PRD-20c, 2026-12-24) hoặc chưa gắn (FIX-76, 2026-12-27)
- **Vấn đề.** Bảng ghi chú mở được mà không cần module (nút `command`). Module chậm: khách gõ, đóng hộp, bấm View cart trước khi module gắn thì mất ghi chú. `import()` hỏng: không ai lưu.
- **Giải pháp.** Khi chưa có module, `keepNote(field)` tự gửi `POST cart/update.js` (đường dẫn qua `Shopify.routes.root`), `keepalive: true` để request sống qua lúc rời trang. Thành công thì đặt `field.defaultValue = note`, nên module không gửi lại.

| `keepNote` chạy khi | Vì sao |
|---|---|
| `change` trên thẻ | Khách rời ô sau khi sửa |
| `overlay:close` (đóng hộp) | WebKit có thể không bắn `change` khi hộp đóng quanh ô đang sửa |
| `pagehide` trên `window`, **chỉ ô đang focus** | Rời trang khi còn đang ở trong ô. Chrome và Safari không bắn `change` lúc đó, nên loader tự phát `change` trên ô: chưa có module thì `keepNote` lưu, đã gắn thì module lưu. Ô khác có thể chứa chữ cũ do trình duyệt khôi phục |

| `keepNote` không làm gì khi | |
|---|---|
| Đã có `this.api` | Module tự lưu |
| Đích không khớp `NOTE` (`#CartDrawer-Note`) | |
| Chữ bằng `sentNote`, hoặc bằng `defaultValue` khi chưa gửi gì | Không gửi lại |

- **Module hỏng** thì `this.api` luôn trống, nên loader lưu mọi lần sửa.
- **Thứ tự ghi.** Hai request cùng bay có thể được áp ngược thứ tự. Nên bản mới nhất được gửi thêm một lần sau khi các lần trước trả lời. `noteSave` là Promise của các lần ghi đó.
- **Module đợi.** `load()` đợi `noteSave`, tối đa `NOTE_WAIT_MS` = 5000 ms, để một request treo không chặn module mãi. Sau đó kiểm `signal.aborted` (thẻ đã gỡ thì không `attach`).
- **Khi lưu hỏng.** `defaultValue` giữ nguyên, `sentNote` về `null`: chữ vẫn tính là chưa lưu. Ô có `form="CartDrawer-Form"` nên Checkout vẫn gửi; module gắn sau sẽ thử lại.
- **Câu "chưa lưu".** `warnUnsavedNote()` chỉ chạy khi `isFailed` (import hỏng) **và** không còn lần ghi nào đang chạy. Nó ghi `data-error-note` vào mọi `[data-note-error]`, sau 50 ms ghi vào `#CartDrawer-Live`. Đang mở bảng thì chờ đóng (vùng live đang bị khóa). Lưu được thì dòng lỗi trống; câu không đổi thì không ghi lại. Được gọi từ `handOver(null)`, `overlay:close`, và sau mỗi lần ghi.
- **Hai đường ghi lỗi, lặp có chủ ý.** Module làm việc này bằng `settleNote`/`say`. Khi module không tải được thì không có code của module để dùng, nên loader phải tự làm. **Sửa id, `data-note-error` hay độ trễ 50 ms thì sửa cả hai file.**
- **Ưu.** Ghi chú không mất khi rời trang sớm; 0 request lúc tải trang.
- **Nhược.**
  - `keepNote` lặp ở `cart-drawer.js` và `cart-page.js`. **Sửa một nơi thì sửa cả hai.**
  - Hai block `_cart-note` trên một trang: rời trang khi focus ở ô thứ hai chưa sửa thì ghi chú cũ có thể đè ghi chú mới (ghi backlog).
  - Lần ghi treo quá 5 s mà trả lời muộn có thể đè bản mới hơn (chấp nhận).
  - Module đã gắn và đang gửi số lượng, khách gõ ghi chú rồi bấm Back ngay: ghi chú được gửi ở `pagehide` (FIX-78, [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 16).
  - Thêm byte ở file nạp mọi trang (mục 5).
- **Cách khác đã cân nhắc.**

| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| Một module chung cho `keepNote` | Không lặp code | Thêm một file phải tải xong mới lưu được, đúng lỗi đang sửa | Loại (lead, 2026-12-27); gom khi refactor |
| Bản tối thiểu (bỏ thứ tự gửi và ca Back) | Ít byte hơn | Ghi chú cũ có thể đè mới; mất ghi chú khi Back | Loại |

- **Đo.** Đạt trên trang thật 2026-12-27 (Chromium 1440 và 375, Firefox 1440, WebKit 375): rời trang bằng link, bấm Back khi module chưa gắn và đã gắn, Checkout ngay sau khi gõ, mất mạng, lần ghi đầu treo, focus. `cart-hold` 13/13. Chưa đạt, có từ trước: máy chủ không bao giờ trả lời thì hàng đợi của `cart-drawer-update.js` đứng (ghi backlog).

### 3.5 Theme editor: chọn section thì ngăn mở (FIX-53, 2026-12-24)
- **Vấn đề.** Đo trong editor thật: chọn Cart drawer thì khung xem trước không đổi; ngăn đang mở mà chọn section khác thì nó vẫn che trang. Tài liệu Shopify yêu cầu phần đang chọn phải hiện và ở nguyên khi đang chọn.
- **Giải pháp.** Ba listener trên `document`:

| Sự kiện | Điều kiện | Làm gì |
|---|---|---|
| `shopify:section:select` | `detail.sectionId` bằng `data-section-id` | `open()` |
| `shopify:block:select` | thẻ nhận sự kiện nằm trong `<cart-drawer>` (khối trong App area) | `open()` |
| `shopify:section:deselect` | `detail.sectionId` bằng `data-section-id` | `close()` |

- Sau mỗi lần vẽ lại section, editor bắn `select` lần nữa, nên thẻ mới tự mở mà không cần nhớ trạng thái.
- **Ở `/cart` vẫn mở** khi chọn trong editor, khác với bấm biểu tượng giỏ (mục 3.3): ba listener không xét `isOnCartPage()`.
- Mở kiểu này không có nút nào đứng sau, nên khi đóng không trả focus về nút của lần mở trước.
- **Ưu.** Khách không bị ảnh hưởng (sự kiện chỉ có trong editor), 0 request thêm lúc tải. **Nhược.** Thêm byte vào file nạp ở mọi trang.
- **Cách khác.** Mở sẵn bằng Liquid khi `request.design_mode`: loại vì che trang ngay khi vào editor.
- **Kiểm.** `node qa/editor-drawers.cjs` (sự kiện mô phỏng): 0 trượt ở Chromium, Firefox, WebKit; bản cũ trượt 7.
- **CHƯA KIỂM trong editor thật (E22).** Điểm cần để ý: file không nghe `shopify:block:deselect`. Đang chọn một KHỐI trong ngăn rồi bấm thẳng sang section khác, nếu ngăn không đóng thì phải thêm xử lý.

### 3.6 Bút chì sửa dòng giỏ (PRD-20d, 2026-12-25)
- **Vấn đề.** Hộp thoại mở ngay bằng `command="show-modal"`, còn module có thể đang tải. Module về sau không biết khách đã bấm dòng nào; module hỏng thì hộp thoại trống trơn.
- **Giải pháp.**

| Hàm | Khi nào | Làm gì |
|---|---|---|
| `noteEditedLine(event)` | mọi `click` trên `[data-line-edit]` | ghi khóa dòng vào `data-edit-key`, URL vào `data-edit-url` của hộp thoại |
| `checkTool(sheet)` | `overlay:open` của hộp thoại có `[data-cart-tool-src]` | đặt `data-state="loading"`, xóa câu lỗi cũ, gọi `load()`. Module giỏ hỏng thì đặt `data-state="error"` và ghi `data-text-network` |

- **Ưu.** Khách luôn thấy hộp thoại đang tải hoặc báo lỗi, không bao giờ trống. Loader không chứa việc sửa dòng.
- **Nhược.** Hai hàm này lặp nguyên ở `cart-page.js`. Tách file chung thì thêm một request lúc tải, nên để đợt refactor quyết (`docs/refactor-backlog.md`). **Sửa một bên thì sửa cả hai.**
- Phần còn lại: [cart-line-edit-js.md](cart-line-edit-js.md).

## 4. Vòng đời và dọn dẹp
- `connectedCallback`: tạo `AbortController`, tìm `dialog`, gắn listener. Không có `<dialog>` thì thoát sớm.
- `disconnectedCallback`: `abort()` gỡ MỌI listener một lần; đặt `pending = null` để element mới (editor nạp lại section) `attach` lại — module được trình duyệt cache nên không tải lại.
- Chống định nghĩa hai lần: bọc bằng `if (!customElements.get('cart-drawer'))`.
- **`import()` hỏng bị nuốt** (`.catch(() => null)`) và `pending` giữ `null`: không retry. Hệ quả: nếu mạng lỗi đúng lúc mở lần đầu, +/− chỉ đổi số trong ô (tổng tiền không đổi), Enter bị chặn, giỏ không vẽ lại cho tới khi tải lại trang; drawer vẫn mở/đóng, link xóa vẫn chạy, Checkout vẫn gửi đúng số đang hiện. Lý do chọn "không retry" chưa được ghi nhận, cần hỏi js-builder/lead.
- Trong editor: thử gỡ/gắn lại — 0 rồi 1 bộ listener, mở 1 lần (T03a-R1 ĐẠT). Kiểm trong theme editor thật: CHỜ NGƯỜI (T03a-N2, kịch bản `docs/reports/cart-drawer-t03a-n2.md`).

## 5. Byte
Sau FIX-76 (`node tools/qa/js-size.cjs`, 2026-12-27): raw 15.165 B, minified 5.765 B, gzip 1.964 B. Cùng `cart-page.js` là 4.499 B gzip.

Sau PRD-20d (`js-size.cjs`, 2026-12-25): raw 12.050 B, minified 4.740 B, gzip 1.598 B.

Sau FIX-53 (`js-size.cjs`, 2026-12-24): minified 4.124 B, gzip 1.418 B.

Sau PRD-20c (`node qa/js-size.cjs`, 2026-12-24): raw 10.076 B, minified 3.768 B, gzip 1.366 B. Bảng dưới là các mốc trước.

| Số đo (sau FIX-45) | Giá trị | Điều kiện |
|---|---|---|
| Raw | 8.349 B | `wc -c`, 2026-12-24 |
| Minified | 3.145 B | tự đo, esbuild `--minify` |
| Minified + gzip | 1.153 B | số của lead. Tự đo với `gzip -9`: 1.160 B |

Lịch sử, để lần ra khi nào file lớn lên:

| Mốc | Minified | Gzip |
|---|---|---|
| T03b (2026-12-03) | 1.933 B | 797 B |
| Sau FIX-43 | 2.480 B | 972 B |
| Sau FIX-44 | 3.012 B | 1.113 B |

Không còn trần byte JS (CLAUDE §1, từ 2026-12-17); byte chỉ ghi nhận. File này nạp ở mọi trang.

JS mọi trang toàn theme: 7,7 KB min (báo cáo T06; trần 16 KB). Khi trang có carousel và drawer đã mở: ≈ 17,6 KB, vượt best practice 16 KB cấp theme (P2 trong báo cáo, chưa quyết).

## 6. Kiểm thử đã chạy (báo cáo nghiệm thu `docs/reports/cart-drawer.md`)
| AC | Kết quả |
|---|---|
| T03a-N1 mở/đóng 9/9 chu kỳ | ĐẠT Chromium, Firefox; **WebKit nợ** |
| T03a-A1 focus vào nút Close, trả icon | ĐẠT |
| T07-A1 Esc trả focus 16/16 | ĐẠT Chromium + Firefox |
| T03a-R1 gỡ/gắn lại | ĐẠT |
| T03a-N2 theme editor | CHỜ NGƯỜI |

## 7. Tự kiểm tra / Checklist khi sửa file này
1. `node qa/js-size.cjs ../assets/cart-drawer.js` (từ `tools/`): min ≈ 5.668 B, gzip ≈ 1.923 B (số ghi nhận, không phải trần).
2. Trang bất kỳ, chưa bấm gì: Network có `cart-drawer.js`, **không có** `cart-drawer-update.js`.
3. Bấm icon giỏ ở 1440 và 375: dialog mở (`:modal`), focus ở nút Close, tiêu đề "Cart (n)". Esc → focus về link giỏ.
4. Ctrl+click icon giỏ: mở `/cart` ở tab mới, drawer KHÔNG mở.
5. Tab tới icon giỏ, nhấn Space: drawer mở, trang không cuộn.
6. Gỡ `<cart-drawer>` khỏi DOM rồi gắn lại: bấm icon giỏ mở đúng một lần.
7. `dispatchEvent(new CustomEvent('cart:refresh'))` khi drawer đóng: có đúng 1 request `?sections=<id>`.
7b. Thêm giỏ từ thẻ sản phẩm (PRD-08): đúng 1 request `?sections=<id>` (không tải đôi), rồi drawer mở với giỏ khớp `/cart.js`.
8. (FIX-43) Module bị giữ 3 s: gõ 2 rồi Enter: 0 request tài liệu, ngăn còn mở, sau khi nạp đúng 1 `cart/change`. Module bị chặn: 0 request tài liệu; bấm Checkout: đúng 1 `POST /cart` có số vừa gõ. Kịch bản: `node qa/cart-apps.cjs enter` (từ `tools/`).
8b. (FIX-44) Module bị giữ 3 s: + ba lần từ số 1: ô hiện 4 ngay, sau khi nạp đúng 1 `cart/change`; + rồi −: 0 `cart/change`. Module bị chặn: + hai lần: ô hiện 3, Checkout gửi 1 `POST /cart` có số 3. Kịch bản: `node qa/cart-apps.cjs steps`.

9. (FIX-42) `node qa/cross-origin-import.cjs cross` và `same`: mỗi chế độ 4/4 PASS.
10. (PRD-21a) Form trong "App area" của ngăn giỏ: bấm gửi thì đi đúng 1 request; Enter ở ô số lượng khi module chưa gắn: 0 request tài liệu (`node qa/cart-apps.cjs form` và `enter`).
11. (PRD-20c, sửa ở FIX-76) `node qa/cart-sheets.cjs early`: module bị giữ 3 s thì ghi chú được lưu đúng 1 lần (nay do loader, trước khi module gắn); bị chặn mà lưu được thì không có dòng lỗi; chặn cả `cart/update.js` thì dòng lỗi hiện và Checkout gửi đúng `note`. Kèm `node tools/qa/cart-note-early.cjs`. Cả hai đạt 2026-12-27.
12. (PRD-20c) `cartDrawer.close()` khi bảng mở: 0 `dialog[open]`, trang bấm được.
13. (FIX-53) `node qa/editor-drawers.cjs chromium` (từ `tools/`): mã thoát 0.
14. (PRD-20d) `node qa/cart-line-edit.cjs open --place drawer` (từ `tools/`): mã thoát 0; ca `held` (module giữ 3 s) mở đúng dòng 2, ca `blocked` có chữ lỗi và đóng được.

Cập nhật tài liệu này khi: đổi tên thẻ/thuộc tính ở mục 2, đổi hợp đồng `attach`, đổi cách giữ và giao thao tác (`hold`, `handOver`, `commit`), hoặc thêm sự kiện phát.

**FIX-45 smoke:** `node qa/cart-page-icon.cjs` (từ `tools/`): ở `/cart` bấm hoặc Enter biểu tượng = đúng 1 lần tải `/cart`, 0 `dialog[open]`; ở `/`, collection, sản phẩm ngăn vẫn mở.
## Câu hỏi mở
- (FIX-53) Vì sao không nghe `shopify:block:deselect`? Lý do chưa được ghi nhận, cần hỏi lead; kết quả E22 trả lời có cần thêm không.
- Vì sao `import()` hỏng không retry? Lý do chưa được ghi nhận (hỏi js-builder/lead).
- (FIX-44) J5 còn hở ở `/cart` (mục 3.2, `docs/refactor-backlog.md`): khi nào sửa (chủ dự án).