# cart-page.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-page.js`
Liên quan: [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [cart-json.md](cart-json.md) · [impact-map.md](impact-map.md) · `docs/plans/main-cart.md`

Custom element `<cart-page>` (PRD-18, PRD-20a), viết tay. Đây là **loader**: nó không chứa logic giỏ, chỉ (1) chặn submit sai, (2) nạp `cart-drawer-update.js` bằng `import()` ở lần tương tác đầu, (3) giữ và phát lại thao tác đầu tiên khi module chưa sẵn, (4) đồng bộ trang với drawer và thẻ sản phẩm qua sự kiện `cart:updated`, (5) cứu focus sau thêm nhanh từ thẻ gợi ý. Người gọi: `sections/main-cart.liquid`.

**PRD-20b (2026-12-23):** thêm tín hiệu mở công cụ, giữ lại submit của form công cụ, và đọc câu "added" khi thẻ trong trang thêm hàng mà trang ở lại (mục 3.3, 3.4). **PRD-20c (2026-12-24):** ô mã giảm giá đã gỡ, và file này không đổi. **PRD-20d (2026-12-25):** hộp thoại sửa tùy chọn của dòng dùng lại hai phần đó (mục 3.3, 3.5).

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Tên `data-*` và selector trong `SCOPE` do `main-cart.liquid` + `cart-line-item`/`quantity-input` in ra; đổi bên Liquid mà quên ở đây **không báo lỗi**, chỉ mất chức năng.
- Chú thích đầu file mô tả đúng hành vi hiện tại (đối chiếu với code, khớp).

## 1. Vì sao là loader nhỏ nạp lười
- **Vấn đề.** Cập nhật giỏ cần ~13 KB raw logic. Nạp sẵn ở `/cart` thì vượt tinh thần "JS lúc tải ≤ 16 KB" và nặng không cần (khách có thể chỉ đọc).
- **Giải pháp** (Biên bản 2026-12-15, CLAUDE §0.5 luật 6: tách theo thời điểm nạp): `cart-page.js` lúc tải, `cart-drawer-update.js` chỉ `import()` khi có ý định (`pointerover`, `focusin`, `click`, `change`, `keydown` bên trong `[data-cart-items]`) hoặc khi một nguồn khác phát `cart:updated`.
- **Ưu.** `cart-drawer-update.js` 0 request lúc tải `/cart` (T06-P1); JS theme lúc tải `/cart` = 5.424 B gz (gốc 4.658) = 34% trần 16 KB.
- **Nhược.** Thao tác đầu tiên đến trước khi module sẵn phải được giữ rồi phát lại (độ phức tạp, mục 3). `pointerover`/`focusin` chỉ để khởi động sớm nạp module.
- **Cách khác đã cân nhắc:**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **Loader + import lười** | JS lúc tải nhỏ | Cơ chế giữ/phát lại | **Chọn** |
| Nạp luôn module ở `/cart` | Đơn giản, không phát lại | +2.446 B gz lúc tải (minified, `qa/js-size.cjs` 2026-12-16) | Loại: AC-18-5 yêu cầu module chỉ nạp khi có tương tác |
| Bỏ phát lại click đầu | Loader nhỏ hơn | Trượt "click đầu" | Loại (Biên bản trần 800 B) |
| Để module tự suy selector | Bỏ `SCOPE` | Sửa lại module chung | Loại (Biên bản trần 800 B) |

### 1.1 Trần 800 B gz
Trần ban đầu 500 B gz; **người dùng "Đồng ý đề xuất A" (2026-12-15) nâng ≤ 800 B** vì chuỗi selector `SCOPE` và phát lại click đầu không nén được. Đo: 766 B gz (báo cáo T03b/T06-P1), raw `wc -c` = 3.535 B (2026-12-16). Còn dư 34 B: thêm vài dòng là chạm trần.

## 2. Hợp đồng
| Mục | Giá trị |
|---|---|
| Thẻ | `cart-page` (đăng ký có bảo vệ `if (!customElements.get('cart-page'))`) |
| Thuộc tính đọc | `data-update-src` (URL module, từ `asset_url`), `id` (so với `event.detail.source`) |
| `SCOPE` truyền vào `attach` | `content: '[data-cart-content]'`, `live: '[data-cart-live]'`, `items: '[data-cart-items]'`, `empty: '.main-cart__empty-message'`, `note: '[name="note"]'`, `errorPrefix: 'CartPage-Error-'` |
| Thuộc tính đọc bởi module qua `el.dataset` | `sectionId` (`data-section-id`), `errorNetwork` (`data-error-network`) |
| Sự kiện nghe (trên `document`) | `cart:updated`; `close` (capture, chỉ xử lý khi phát từ trong `cart-drawer`) |
| Sự kiện nghe (trên `window`, FIX-76) | `pagehide` → phát `change` trên ô ghi chú đang focus và đã sửa (mục 3.6) |
| Sự kiện phát (trên `document`) | `cart:refresh` (không `detail`), khi `cart:updated` đến từ chính trang này |
| Sự kiện nghe trên phần tử | `submit`, `pointerover`, `focusin`, `click` (thêm một listener `noteCardControl`), `change`, `keydown`, `toggle` (capture, `[data-cart-tool]`), `overlay:open` (PRD-20d); `change` còn có một listener gọi `keepNote` (FIX-76); `click` còn gọi `noteEditedLine`; `cart-tools:swap` tạm trong `redraw` |
| Form bỏ qua | `[data-product-card-form]` (hằng `CARD_FORM`): không chặn, chỉ nhớ `opener = event.submitter` |
| Phương thức | `onIntent(event)`, `load()` (Promise `api \| null`), `keepNote(field)` (FIX-76), `hold(event, control)`, `noteCardControl(target)`, `noteEditedLine(event)`, `adoptTool(sheet)`, `checkTool(sheet)` (PRD-20d), `redraw(detail)`, `reloadOnce()`, `recoverFocus()`; `api` ∈ `undefined` / `null` (import lỗi) / đối tượng `attach` trả (danh sách ở [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 11.1) |
Phần tử `[data-key]`, `[data-quantity-field]`, `[data-quantity-action]`, `.cart-line-item__remove` thuộc snippet; `WATCHED` dùng chúng để biết sự kiện nào cần giữ.

## 3. Luồng và cơ chế
```
tương tác trong [data-cart-items] ──onIntent──► load() ──import(data-update-src)──► attach(this, signal, SCOPE)
                                  └ click/change/Enter: giữ `held` ─────────── sau khi có api: phát lại vào đúng control
cart:updated (source = this.id) ──► document 'cart:refresh' ──► cart-drawer.js refresh() (drawer + bong bóng header)
cart:updated (source khác: drawer, 'product-card') ──► redraw(detail) ──► load → refresh → (lỗi vẽ lại: reload 1 lần | đọc "added") → recoverFocus
```
| Cơ chế | Vấn đề nếu không có | Cách làm |
|---|---|---|
| Chặn `submit` | Enter trong ô số kích nút Checkout mặc định của form | `preventDefault` trừ khi submitter có `name` = `checkout`, **chỉ khi `api !== null`**; form thẻ sản phẩm được tha (mục 3.1) |
| Giữ & phát lại | Click − đầu tiên bị mất vì module chưa sẵn | `held = [new event.constructor(type, event), control]`; sau khi có `api` gọi `control.dispatchEvent(event)` nếu `control.isConnected`. Chỉ giữ MỘT sự kiện (cái cuối) |
| `preventDefault` khi giữ | Enter submit form; link xóa điều hướng | Chặn keydown Enter và click vào `<a>` trong lúc `api === undefined` |
| Một import mỗi phần tử | Nạp đúp | `this.pending ??= import(…)`; thất bại không thử lại |
| Chống vòng lặp | `cart:updated` → `cart:refresh` → … | Drawer nghe `cart:refresh`; module chỉ phát `cart:updated` ở cuối chuỗi, không phát từ `refresh()` (xem [cart-drawer-update-js.md](cart-drawer-update-js.md) mục 10) |
**Bẫy:** `refresh()` của trang (do `cart:updated` từ drawer) không phát lại `cart:updated`, nếu không sẽ vòng. Đừng sửa module để `refresh()` phát sự kiện.

### 3.1 Vì sao bỏ qua `form[data-product-card-form]` (PRD-20a)
- **Vấn đề.** Giỏ trống in thẻ sản phẩm gợi ý BÊN TRONG `<cart-page>`. `submit` nổi bọt lên đây, bị `preventDefault`, nên `product-card.js` thấy `defaultPrevented` và bỏ qua: bấm thêm nhanh không có gì xảy ra.
- **Giải pháp.** `event.target.matches(CARD_FORM)` thì để yên cho `product-card.js`.
- **Ưu:** loader chỉ xử lý form giỏ của nó. **Nhược:** loader phải biết một `data-*` của thẻ sản phẩm.

### 3.2 Cứu focus (`recoverFocus`)
- **Vấn đề.** Thêm xong, trang render lại và nút đã mở ngăn giỏ bị thay. Đóng ngăn giỏ thì focus rơi về `<body>` (WCAG 2.4.3).
- **Giải pháp.** Chạy sau `refresh()` và sau sự kiện `close` của ngăn giỏ. Chỉ hành động khi `opener` đã rời DOM và không còn `dialog[open]`; nếu focus bị mất (trống, ở phần tử tổ tiên như `<main>`, hoặc trong dialog đã đóng) thì focus `[data-cart-items]`. `close` không nổi bọt nên nghe ở pha capture, và đợi thêm một task vì WebKit ổn định focus sau sự kiện.
- **Ưu:** không sửa `cart-drawer.js`. **Nhược:** đích là danh sách, không phải nút cũ (nút đó không còn).
- **Bẫy:** `opener` bị quên ngay cả khi focus đang ở chỗ khác, để lần đóng sau không kéo focus về danh sách.

### 3.3 Nhánh công cụ giỏ (PRD-20b; nơi dùng: hộp thoại sửa dòng, PRD-20d)
- Mở một `[data-cart-tool]` bên trong `<cart-page>` (hoặc đã mở sẵn lúc gắn) thì gọi `load()`; submit của `[data-cart-tool-form]` khi module chưa sẵn được giữ bằng `hold()` và phát lại.
- Trên `/cart`, nơi in `[data-cart-tool]` là hộp thoại `#CartPage-LineEdit` ([cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md)); `[data-cart-tool-form]` đến cùng section tùy chọn khi khách mở ([cart-line-edit-liquid.md](cart-line-edit-liquid.md)). Bảng ghi chú vẫn chỉ có ở ngăn giỏ, ngoài `<cart-page>`.

### 3.4 Thêm hàng từ thẻ trong trang mà trang ở lại (PRD-20b, sửa ở FIX-45)
- **Vấn đề.** Thẻ gợi ý nằm trong `<cart-page>` sắp bị vẽ lại, nên `product-card.js` không cho thẻ đọc câu "added". Và nếu không vẽ lại được, trang vẫn hiện giỏ cũ: khách dễ thêm lần hai.
- **Giải pháp.** Lúc BẤM, `noteCardControl` ghi nút vào `cardControls` (`WeakSet`). Khi nhận `cart:updated` với `detail.outcome === 'stay'`, `redraw` nạp module và `refresh()`. Thấy `cart-tools:swap` (HTML mới đã vào) và `detail.opener` là nút đã ghi thì `api.announce('added')`. Không thấy (module hỏng hoặc request section lỗi) thì `reloadOnce()`.
- **Được:** món vừa thêm luôn hiện ra; mỗi lần thêm một câu đọc. **Mất:** đường hỏng tải lại trang và không có câu đọc "đã thêm" (P2).
- **`isReloading`:** hai lần thêm có thể cùng lỗi; `reload()` lần hai sẽ khởi động lại lần đầu.
- **Đã bỏ:** cách đọc câu `data-added` lưu sẵn khi làm mới lỗi (bản trước FIX-45).
- **Focus.** `recoverFocus` giữ `opener = [data-cart-items]` sau khi đưa focus về. Đổi giỏ ngay trên trang (`source` = `this.id`) thì `opener = null`.
- **Kiểm** (trang thật, 2026-12-24): thêm nhanh và đường hỏng đạt ở Chromium, WebKit 1440. **Chưa kiểm:** theme editor, Firefox, NVDA/VoiceOver.

### 3.5 Bút chì sửa dòng giỏ (PRD-20d, 2026-12-25)
`noteEditedLine` và `checkTool` giống hệt bản ở ngăn giỏ; lý do và phần lặp: [cart-drawer-js.md](cart-drawer-js.md) mục 3.6. Riêng ở đây có `adoptTool`:
- **Vấn đề.** Dòng giỏ hiện ngay khi trang tải, nên khách có thể bấm bút chì trước khi `cart-page.js` chạy. Hộp thoại mở, nhưng không ai ghi lại đó là dòng nào.
- **Giải pháp** (lead chọn, 2026-12-25). Lúc gắn, hộp thoại sửa dòng đang mở mà thiếu `data-edit-url` thì đóng lại; công cụ khác đang mở thì `checkTool`.
- **Ưu.** Không bao giờ sửa nhầm dòng; bấm lần nữa là chạy. **Nhược.** Khách thấy hộp thoại tự đóng. Trên WebKit, bấm bằng chuột thì focus về danh sách giỏ, không về bút chì (chấp nhận).

### 3.6 Ghi chú giỏ được loader lưu khi module chưa gắn (FIX-76, 2026-12-27)
- **Vấn đề.** Ô `textarea[name="note"]` của block `_cart-note` nằm ngoài `[data-cart-items]`. `onIntent` bỏ qua nó, nên gõ ghi chú không kéo module nạp. Gõ xong bấm link rời trang là mất ghi chú. Checkout không mất vì form gửi `note`.
- **Giải pháp.** `keepNote(field)` tự gửi `POST cart/update.js` (đường dẫn qua `Shopify.routes.root`), `keepalive: true` để request sống qua lúc rời trang. Thành công thì đặt `field.defaultValue = note`, nên module không gửi lại.
- **Hàm giống hệt** `keepNote` của ngăn giỏ. Bảng điều kiện, thứ tự ghi, Ưu, Nhược, Cách khác: [cart-drawer-js.md](cart-drawer-js.md) mục 3.4. Khác ở đây: `NOTE` là `[name="note"]`, không có listener `overlay:close`, và gửi hỏng thì không báo gì (chữ còn trong ô, Checkout vẫn gửi).
- **Chờ trước khi gắn module.** `load()` đợi `noteSave` xong, tối đa `NOTE_WAIT_MS` = 5000 ms, rồi kiểm `signal.aborted` (phần tử đã gỡ thì không `attach`), rồi mới `attach`. Quá 5 s thì vẫn gắn, request cũ để chạy tiếp.
- **Đo.** Đạt trên trang thật 2026-12-27 (Chromium 1440 và 375, Firefox 1440, WebKit 375): rời trang bằng link, bấm Back khi module chưa gắn và đã gắn, Checkout ngay sau khi gõ, mất mạng, lần ghi đầu treo, focus. `cart-hold` 13/13. Chưa đạt, có từ trước: máy chủ không bao giờ trả lời thì hàng đợi của `cart-drawer-update.js` đứng (ghi backlog).

## 4. Khi `import()` lỗi (api === null)
Bộ nạp thôi chặn: `submit` đi native (nút Update/Checkout vẫn gửi form), link xóa theo `href`. Sau import lỗi chỉ phát lại **click vào link** (theo `href`); Enter đã giữ **bị mất**, bấm Enter lần nữa sẽ gửi form (comment đầu file). Không thử lại trong cùng trang. Ghi chú vẫn được `keepNote` lưu vì `api` không có (mục 3.6). Đây là "trả về form gốc": trang vẫn mua được như không JS. Đã đo 2026-12-16 (Chromium, `qa/main-cart-func.cjs` chế độ `blocked`): form và link xóa đều chạy; trong kịch bản đó Enter đầu tiên đã gửi được form.

## 5. Vòng đời và editor
- `connectedCallback`: tạo `AbortController`; mọi listener gắn `{ signal }`; `api`, `pending`, `held` đặt lại.
- `disconnectedCallback`: `abort()`, `pending = null` (phần tử mới nạp lại module; trình duyệt cache). Trong `load()`, nếu `signal.aborted` thì trả `null` và không phát lại.
- Editor nạp lại section: phần tử mới → `connectedCallback` mới → `attach` mới; không biến toàn cục (closure riêng). Kiểm thật trong editor: **CHỜ NGƯỜI** (AC-T01b-N3).

### 5.1 `import()` nhận URL đầy đủ (FIX-42, 2026-12-23)
`load()` gọi `import(new URL(this.dataset.updateSrc, location.href))`. File này là script thường; theme editor nạp nó từ tên miền khác, khi đó `import('//…')` lỗi và bị `.catch()` nuốt: **giỏ ở `/cart` chỉ hỏng trong editor**. Đừng rút gọn về `import(this.dataset.updateSrc)`. Lý do đầy đủ: [cart-drawer-js.md](cart-drawer-js.md) mục 1.1.

`cart-page.js` không nghe `cart:refresh`: ứng dụng đổi giỏ phải phát **cả** `cart:refresh` (ngăn giỏ, số ở header) **và** `cart:updated` với `detail.source` khác `id` của `<cart-page>` (bảng ở `/cart` vẽ lại). Đã chạy thử thật ở `/cart`, 1440, Chromium: ĐẠT, không lặp vô hạn ([_cart-apps-liquid.md](_cart-apps-liquid.md) mục 5.1). Vùng ứng dụng nằm ngoài `<cart-page>` nên handler `submit` ở đây không chặn form của ứng dụng.

## 6. Byte
Sau FIX-76 (`node tools/qa/js-size.cjs`, 2026-12-27): raw 18.548 B, minified 6.718 B, gzip 2.535 B. Cùng `cart-drawer.js` là 4.499 B gzip.

Sau PRD-20d (`js-size.cjs`, 2026-12-25): raw 9.599 B, minified 3.687 B, gzip 1.471 B. Bảng dưới là mốc trước.

**Lưu ý:** hai số PRD-20d này không khớp mốc 2.199 B gzip mà task FIX-76 ghi là "hiện tại" của file. Phần tăng giữa hai mốc chưa được ghi ở đây.

| Số đo (sau FIX-45) | Giá trị | Điều kiện |
|---|---|---|
| Raw | 7.909 B | `wc -c`, 2026-12-24 |
| Minified | 2.954 B | tự đo, esbuild `--minify` |
| Minified + gzip | 1.236 B | số của lead. Tự đo với `gzip -9`: 1.239 B |

Lịch sử: T03b/T06-P1 766 B gzip (raw 3.535 B); sau PRD-20b 3.044 B min, 1.269 B gzip (`tools/qa/js-size.cjs`, 2026-12-23). JS theme lúc tải `/cart` đo ở T06-P1 là 5.424 B gzip (gốc `dev@49bed4c` 4.658 B), chưa đo lại. Mọi trần JS đã hết hiệu lực từ 2026-12-17 (CLAUDE §1); vẫn ghi số.

## 7. Tự kiểm tra / Checklist khi sửa file này
1. Mở `/cart`: 0 request `cart-drawer-update.js` lúc tải; sau `pointerover` lên một dòng: đúng 1 request.
2. Bấm + ngay khi trang vừa tải: số lượng tăng đúng 1 (phát lại), 1 `POST /cart/change.js`.
3. Chặn `cart-drawer-update.js` (`page.route` abort): bấm Update gửi form gốc; click link xóa đi theo `href`.
4. Enter trong ô số: không kích Checkout; tới được trang thanh toán chỉ khi bấm nút Checkout.
5. Đổi số lượng ở trang: drawer và `[data-cart-count]` header cập nhật (nhận `cart:refresh`), không vòng lặp (đếm request ≤ 1 `?sections=` ở drawer).
6. Ghi lại gzip của file để theo dõi (không còn trần).
7. (FIX-45) Giỏ trống có gợi ý, bấm thêm nhanh: 0 `dialog[open]`, `.main-cart` có 1 dòng không tải lại, đếm `cart:updated` trên `document` = 1, focus ở `[data-cart-items]`. Chặn `cart-drawer-update.js`: trang tải lại đúng 1 lần.

8. (PRD-20c) Tải `/cart`, không tương tác: 0 request `cart-drawer-update.js`; `cart-page [data-cart-tool]` = 1 phần tử (`#CartPage-LineEdit`, từ PRD-20d).
9. (PRD-20b) Giỏ trống, `data-after-add` = `none` hoặc `page`: bấm thêm ở thẻ gợi ý: 0 điều hướng, giỏ có 1 dòng, `[data-cart-live]` đọc "added" đúng 1 lần, focus ở `[data-cart-items]`.

10. (FIX-42) `node qa/cross-origin-import.cjs cross` (từ `tools/`): ca `a-cart-page` PASS.
11. (PRD-20d) `node qa/cart-line-edit.cjs open --place page` (từ `tools/`): mã thoát 0.
12. (FIX-76) `/cart`, chưa tương tác gì với dòng giỏ: gõ ghi chú rồi bấm ngay một link → `/cart.js` có đúng ghi chú, đúng 1 `POST cart/update.js`. Kịch bản: `node tools/qa/cart-note-early.cjs`; đạt 2026-12-27.

Cập nhật tài liệu này khi: đổi `keepNote`/`NOTE_WAIT_MS`, đổi `SCOPE`/`WATCHED`/`CARD_FORM`, đổi tên sự kiện `cart:updated`/`cart:refresh`, đổi chữ ký `attach`, hoặc đổi cách cứu focus.

## Câu hỏi mở
- Editor (nạp lại section), NVDA/VoiceOver, Lighthouse `/cart`: CHƯA KIỂM / CHỜ NGƯỜI.

Đã đóng (2026-12-16): (a) import lỗi — chặn module bằng `qa/main-cart-func.cjs <out> chromium blocked`: gõ số + Enter gửi form gốc ngay lần đầu, link xóa điều hướng và xóa đúng dòng. (b) Chỉ giữ MỘT thao tác cuối khi chờ module: lead đã nhận (Lịch sử task 2026-12-15, cùng cách `main-product-loader`).
