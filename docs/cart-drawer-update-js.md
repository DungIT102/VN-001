# cart-drawer-update.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-drawer-update.js`
Liên quan: [cart-page-js.md](cart-page-js.md) · [main-cart-liquid.md](main-cart-liquid.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-sheet-liquid.md](cart-sheet-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

ES module (không phải custom element) chứa TOÀN BỘ logic cập nhật giỏ của drawer: gọi Cart AJAX API, thay HTML vùng giỏ bằng HTML server render, cập nhật số đếm header, quản lý busy/lỗi/thông báo đọc. `assets/cart-drawer.js` nạp nó bằng `import()` khi drawer mở lần đầu hoặc khi có `cart:refresh`, rồi gọi `attach(el, signal)`. Viết tay. Người đọc nó: `cart-drawer.js` (qua `data-update-src`).

**PRD-18 (2026-12-15):** module nay dùng chung cho drawer và trang `/cart`: `attach(el, signal, scope = DRAWER)` nhận thêm phạm vi selector; người gọi thứ hai là `assets/cart-page.js`; module phát sự kiện `cart:updated`. Xem mục 10 (đoạn trên mô tả bản drawer, giữ nguyên số mục).

**PRD-20b (2026-12-23):** hàng đợi mở cho module công cụ (`enqueue`, `say`), khóa dòng giỏ (`key`) được theo dõi qua mỗi phản hồi, vẽ lại giữ công cụ đang mở. Xem mục 11 và 12.

**PRD-20c (2026-12-24):** ô mã giảm giá (module công cụ duy nhất) đã gỡ vì Theme Store cấm; ghi chú chuyển vào bảng `<dialog>`, lưu khi đóng và báo lỗi. Xem mục 14.

**PRD-20d (2026-12-25):** hàng đợi có nơi dùng thật: hộp thoại sửa tùy chọn của một dòng ([cart-line-edit-js.md](cart-line-edit-js.md)). Hợp đồng công cụ mở rộng, xem mục 15.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Module phụ thuộc vào ID/class/`data-*` do `sections/cart-drawer.liquid`, `snippets/cart-line-item.liquid`, `snippets/quantity-input.liquid` in ra (bảng mục 2). Đổi tên ở Liquid mà quên ở đây: **không báo lỗi**, chỉ mất chức năng (ví dụ `#CartDrawer-Live` sai tên → không còn thông báo đọc).
- Hàm này là kết quả 3 vòng sửa ở T03b (mục 3). Trước khi "đơn giản hóa", đọc mục 3: mỗi nhánh nhìn có vẻ thừa đều chặn một lỗi đã đo được.

## 1. Vì sao thiết kế thế này
- **Vấn đề.** Giỏ phải cập nhật không rời trang, giá theo tiền tệ/market của khách, thuế và tổng đúng.
- **Giải pháp** (Biên bản §0, người dùng "ok. Chốt đề xuất" 2026-12-02): Cart API + bundled section rendering. Mỗi thao tác `POST /cart/change.js` kèm `sections: [<section id>]`, `sections_url: location.pathname`; server trả HTML của chính section `cart-drawer`; JS thay vùng `#CartDrawer-Content`, chân, tiêu đề, và chép bong bóng đếm từ `<template id="CartDrawer-CountTemplate">`. Ghi chú đơn hàng: `POST /cart/update.js`. URL gốc lấy từ `window.Shopify.routes.root` (không hard-code `/`, báo cáo T03b-R1).
- **Ưu:** không lặp markup ở JS; tiền/thuế do server render (đúng market); chỉ chèn HTML server render (AC-T03b-R1).
- **Nhược:** mỗi thao tác là một round trip + parse HTML (đo: áp DOM trung vị 16 ms, max 47,1 ms với 3 dòng); module phải biết cấu trúc DOM của section (mục 2).
- **Cách khác đã cân nhắc** (Biên bản §0): render client từ `/cart.js` — loại vì lặp markup, tiền sai market, JS nặng. Không JS, tải lại trang mỗi +/− — loại.

## 2. Hợp đồng DOM/JS
| Tên | Nơi định nghĩa | Module làm gì với nó |
|---|---|---|
| `el.dataset.sectionId` | `data-section-id` trên `<cart-drawer>` | Id gửi trong `sections` và đọc từ `data[id]` |
| `el.dataset.errorNetwork` | `data-error-network` trên `<cart-drawer>` | Chuỗi lỗi mạng (đã `escape` ở Liquid) |
| `#CartDrawer-Content` | cart-drawer.liquid | Vùng bị thay (`replaceChildren`); nhận `aria-busy="true"` khi có request |
| `data-live-updated`, `data-live-removed`, `data-live-added` (FIX-19) | trên `#CartDrawer-Content` | Đọc từ **HTML mới** của mỗi phản hồi (đã có `count` mới), lưu vào `messages` (`updated`, `removed`, `added`) |
| `#CartDrawer-Live` | `<p aria-live="polite">` | `say(text)`: xóa rỗng, 50 ms sau ghi chuỗi (để chuỗi trùng vẫn được đọc lại) |
| `#CartDrawer-Items` | `<ul tabindex="-1">` | Đích focus khi xóa dòng |
| `.cart-drawer__empty-message` | giỏ rỗng | Đích focus dự phòng khi giỏ rỗng |
| `#CartDrawer-Dialog-title` | `<h2>` do overlay-dialog in (`<id>-title`) | Chép `textContent` từ HTML mới ("Cart (n)") |
| `.overlay-dialog__body`, `.overlay-dialog__footer`, `.overlay-dialog__panel` | snippet `overlay-dialog` | Lưu/khôi phục `scrollTop`; thay/xóa/thêm chân. **Phụ thuộc ngầm vào class của overlay-dialog** |
| `#CartDrawer-Note`, `dialog[data-cart-tool]` | bảng ghi chú, ngoài hai vùng bị thay | Lưu khi đóng, chép ghi chú server vào ô chưa sửa (mục 14) |
| `[data-note-error]`, `el.dataset.errorNote` | `cart-tools`, `cart-drawer.liquid` | Hai dòng câu lỗi ghi chú |
| `#CartDrawer-CountTemplate` | `<template>` | Lấy `content.firstElementChild`, thay MỌI `[data-cart-count]` trong `document` |
| `[data-key]` (= `item.key`), `data-line` | `cart-line-item` | `closest('[data-key]')` để biết dòng nào |
| `[data-quantity-field]`, `[data-quantity-action="increase\|decrease"]` | `quantity-input` | Ô số và nút −/+ |
| `.cart-line-item__remove` | `cart-line-item` | Link xóa (`<a href=url_to_remove>`), bị `preventDefault` khi chuột trái không phím phụ |
| `CartLine-Error-<key>` | `<p role="alert">` | `textContent` = mô tả 422 hoặc chuỗi lỗi mạng. Tiền tố lấy từ `scope.errorPrefix`: drawer `CartLine-Error-`, trang `/cart` `CartPage-Error-` (PRD-18; bản cũ ghi trang không dùng module này, đã lỗi thời). Selector bảng này là mặc định `DRAWER`; trang truyền `SCOPE` riêng (mục 10) |
| `CustomEvent cart:refresh` (nhận, trên `document`) | `cart-drawer.js` | `refresh()` = nạp lại section bằng `GET /?sections=<id>` |

**Bẫy.** `[data-cart-count]` bị `replaceWith` bằng bản sao của template: bong bóng trong header là **bản sao**, không phải node cũ. Mã khác giữ tham chiếu tới node đếm cũ sẽ trỏ vào node đã bị gỡ. Template dùng class `site-header__cart-count` — nếu đổi markup bong bóng ở `sections/site-header.liquid` mà quên template: header đổi giao diện ngay sau lần cập nhật đầu tiên.

## 3. Hàng đợi tuần tự, chống trùng, bỏ qua sự kiện của phần tử đã gỡ
Ba cơ chế này sinh ra từ 3 vòng sửa T03b (nguồn: báo cáo tiến trình 2026-12-03).

| Vòng | Lỗi đo được | Cơ chế đã thêm | Chỗ trong code |
|---|---|---|---|
| 1 | N2 KHÔNG ĐẠT Firefox 2/3: request dồn, kết quả sai thứ tự | **Hàng đợi tuần tự**: tối đa 1 request Cart API đang bay; trong lúc bận, hành động mới chỉ ghi đè trạng thái mong muốn (`want`: key → số lượng cuối, `wantNote`, `reload`); `drain()` xả hàng đợi. Chỉ phản hồi CUỐI được áp vào DOM | `busy`, `want`, `drain()`, `run()` |
| 2 | Enter trên ô số gửi 2 request (keydown + change) | **Chống trùng**: `sent` (key → số lượng của request gần nhất) và `update()` bỏ qua nếu số lượng đã được mong muốn/đang bay/vừa gửi | `sent`, `update()` |
| 3 | Chromium: `change` muộn trên ô ĐÃ bị thay bởi `apply()` → 2 request | **Bỏ qua sự kiện phần tử đã gỡ**: `commit()` thoát nếu `!el.contains(field)`; `committed` (WeakMap ô → số đã commit) chặn Enter rồi blur; `sent.clear()` đặt SAU `replaceChildren`; `sent.delete(key)` ở nhánh 422 | `commit()`, `committed`, nhánh `status === 422` |

- **Ưu:** 0 request chồng chéo; 5 click nhanh → 2 request tuần tự, trạng thái cuối = server; Enter = 1 request (đo ×3 Chromium + Firefox).
- **Nhược:** logic dài (≈ 270 dòng, 5,4 KB min), nhiều trạng thái chung (`want`, `sent`, `committed`, `reload`); một thay đổi nhỏ dễ làm hỏng chống trùng. Các lần bấm dồn trên cùng một dòng bị gộp (chỉ số lượng cuối được gửi), nên số request nhỏ hơn số lần bấm.
- **Cách khác đã cân nhắc:** hủy request cũ khi có request mới (kế hoạch §7 ban đầu ghi "hủy request cũ"). Code thực tế chọn tuần tự thay vì hủy; vòng 1 đo thấy request dồn sai thứ tự. Lý do không giữ phương án hủy được ghi qua kết quả đo, không có Biên bản riêng.
- Vòng 3 đã leo thang sang model mạnh hơn và sửa đúng một lần (báo cáo tiến trình).

## 4. Trạng thái: busy, lỗi, live
| Trạng thái | Cách thể hiện | Nguồn quyết định |
|---|---|---|
| Busy | `aria-busy="true"` trên `#CartDrawer-Content` suốt `drain()`; CSS làm mờ ảnh sản phẩm + `cursor: progress`; **nút không bị khóa** (bấm dồn vẫn vào hàng đợi) | Biên bản T04 A1 (2026-12-03): không mờ chữ vì axe `color-contrast` |
| Lỗi dòng 422 (vượt tồn kho) | `errors` map key → `description`; sau khi áp HTML ghi vào `#CartLine-Error-<key>`; ô số trở về số của server | AC-T04-N1 |
| Lỗi mạng / lỗi khác | `catch`: xóa hàng đợi, `load()` đồng bộ lại DOM; ghi chuỗi `data-error-network` vào dòng lỗi của `lastKey` nếu dòng còn, không thì đọc qua `#CartDrawer-Live` | AC-T04-A2 |
| Resync thất bại | `fail()`: trả mọi ô về `defaultValue` | — |
| Live | `liveKind` = `updated` (đổi số lượng) hoặc `removed` (quantity 0) của thao tác CUỐI chuỗi; `say()` đúng 1 lần/chuỗi | AC-T03b-A1, T04-A2 |
| Live "added" (FIX-19) | Không đi qua `liveKind`: chỉ `announce('added')` do nơi gọi `add` kích (mục 9); `say(messages.added)` | `docs/plans/fix-cart-added-announce.md` AC-B1 |
| Focus | Ở lại control khách đang đứng; chỉ đặt lại khi focus không ở đâu hoặc control đã mất (mục 13) | AC-T03b-A1, FIX44-A1 |

**Lưu ý (cần designer xác nhận):** busy chỉ mờ ảnh về `opacity: 0.6`. Giá trị 0.6 do builder tự chọn; không cần token (FR-CD-5 đóng: chỉ ảnh, trang trí). Màu chữ lỗi tạm là `--stf-scheme-text` (FR-CD-6), không phải đỏ.

## 5. Vòng đời
`attach(el, signal)`: mọi listener (`click`, `keydown`, `change`) gắn trên `el` kèm `{ signal }`; `fetch` nhận `signal`; `liveTimer` bị xóa khi `signal` abort. `disconnectedCallback` của `cart-drawer.js` abort → dừng mọi thứ. Module không giữ biến toàn cục (mỗi `attach` có closure riêng), nên editor nạp lại section → `attach` mới an toàn. Không nút thoát sớm nào bỏ sót dọn dẹp (T03a-R1).

## 6. Byte
| Phiên bản | Số đo | Điều kiện |
|---|---|---|
| Raw | 11.512 B | `wc -c` 2026-12-03 |
| Minified (esbuild `--minify`) | 5.380 B | tự đo 2026-12-03; báo cáo ghi 5.388 B (chênh 8 B, do bản đo khác cờ; số liệu cấp theme lấy bản báo cáo) |
| Minified + gzip -9 | 2.282 B | tự đo |
| Trần | ≤ 5,5 KB min (5.632 B) | Biên bản T04 (nâng từ 5 KB) |

## 7. Kiểm thử đã chạy
| AC | Kết quả |
|---|---|
| T03b-N1 (đúng endpoint, DOM khớp `/cart.js`) | ĐẠT Chromium + Firefox; **WebKit nợ** |
| T03b-N2 (5 nhanh, `cart:refresh`) | ĐẠT Firefox 8/8 và Chromium; 2 request tuần tự, 0 chồng |
| T03b-P1 (0 request module trước mở; 1 request/thao tác) | ĐẠT |
| T04-N1 (422 + lỗi mạng tại dòng) | ĐẠT |
| T04-A2 (live riêng 1 lần/thao tác) | ĐẠT |
| T03b-A1, T07-A1 (axe 0, 16 tổ hợp) | ĐẠT |
| Long task ≥ 50 ms sau đổi giỏ | Do script Shopify (checkout-web/analytics), ngoài theme |

## 8. Tự kiểm tra / Checklist khi sửa file này
1. `esbuild assets/cart-drawer-update.js --minify` → ≈ 5.380 B (trần 5.632 B).
2. Mở drawer lần đầu: đúng 1 request `cart-drawer-update.js`, chỉ sau khi mở.
3. Bấm + một lần: đúng 1 `POST /cart/change.js` có `sections`; tiêu đề "Cart (n)" và `[data-cart-count]` header khớp `/cart.js`.
4. Bấm + 5 lần nhanh: ≤ 2 request, không chồng; số cuối = server.
5. Gõ số vào ô, Enter: đúng 1 request.
6. Variant tồn kho thấp, đặt vượt: `#CartLine-Error-<key>` có chữ, ô số = số của server, `role="alert"`.
7. `page.route` chặn `/cart/change.js`: chữ "Something went wrong. Please try again." hiện ở dòng; DOM khớp server.
8. Xóa dòng cuối: giỏ rỗng, dialog vẫn mở, focus về thông điệp rỗng; `#CartDrawer-Live` đọc "Item removed. Cart: 0 items" đúng 1 lần.
9. Axe trên drawer ở trạng thái busy: 0 vi phạm.
10. (FIX-19) Quick view hoặc thẻ → Add (1440 và 375): `#CartDrawer-Live` nhận đúng 1 lần "Added to cart. Your cart has 1 item."; Add lần 2 → "Your cart has 2 items."; mở drawer từ header: 0 lần; chặn `?sections=` trả 500: chỉ "Something went wrong. Please try again.", 0 "Added".
11. (FIX-19) gzip `cart-drawer-update.js` = 2.317 B (trần +80 B so với 2.274 B).

Số byte sau PRD-20b (min/gzip, `tools/qa/js-size.cjs`, 2026-12-23): 5685/2446 → 9721/3936 B. Số byte và trần ở bước 1 và 11 là số cũ.

Cập nhật tài liệu này khi: đổi tên id/class/`data-*` ở mục 2, đổi hàng đợi/chống trùng (mục 3), đổi chuỗi live/lỗi, hoặc byte vượt 5,5 KB min.

## 9. FIX-19: `announce('added')` — thông báo "đã thêm vào giỏ" (2026-12-13)
Nguồn: Biên bản `docs/plans/fix-cart-added-announce.md`; code: `announce`, `refresh`, `messages` trong `attach`. Giao diện công khai của `attach()` lúc đó là `{ refresh, announce }`, danh sách hiện hành ở mục 11.1 (khi không có `<dialog>`: `{ refresh() {}, announce() {} }`). Người gọi: `assets/product-card.js` (`productCardQuickAdd.add`, dùng chung cho quick add thẻ, quick view qua `product-form.js`, PDP 17c); `assets/cart-drawer.js` (`cart:refresh`, mở) chỉ dùng `refresh`.

- **Vấn đề.** a11y-auditor FIX-18 T03 (AC-T03-A1): sau Add, drawer mở và focus vào drawer có tên nhưng `#CartDrawer-Live` rỗng, không ai báo "đã thêm" (WCAG 4.1.3). Lỗ hổng có từ trước FIX-18: live chỉ ghi khi đổi/xóa số lượng. Ở quick view, status "Added" nằm trong dialog đã đóng nên không được đọc.
- **Giải pháp** (người dùng "OK" phương án A, câu đọc mặc định):

| Bước | Chi tiết |
|---|---|
| Dữ liệu | `sections/cart-drawer.liquid` in `data-live-added` (khóa `cart_drawer.live_added`, `count: cart.item_count`). `apply()` đọc vào `messages.added` cùng `updated`/`removed` |
| Kích | `product-card.js` gọi `api?.announce('added')` NGAY SAU `drawer.open(opener)` |
| Ghi | `const announce = (kind) => { if (kind === 'added') say(messages.added); };` `say()` có sẵn (xóa rỗng, ghi trễ) nên câu lặp vẫn được đọc lại |
| Refresh lỗi | `refresh()` gán `messages.added = ''` đồng bộ TRƯỚC `run()`; chỉ một `apply()` thành công gán lại. Sau refresh lỗi/hủy, `announce('added')` đọc chuỗi rỗng = im lặng |

- **Quyết định refresh lỗi → im lặng** (câu hỏi mở 1 của task-planner, người dùng "ok" mặc định, 2026-12-13): không đọc N cũ vì có thể sai. **Bẫy (vòng sửa 1, code-reviewer P1):** `refresh()` KHÔNG BAO GIỜ reject (`drain` nuốt lỗi), nên "chỉ gọi announce khi refresh resolve" không phân biệt được thành công/thất bại; bản đầu có thể đọc N cũ. Sửa: xóa `messages.added` trước `run()`; `product-card.js` luôn gọi `announce`, drawer tự quyết. Kế hoạch §5 ghi `api?.announce?.(…)`, code là `api?.announce('added')` (tin code).
- **Ưu:** 0 CSS, không đổi giao diện; một nơi ghi live (drawer); dùng lại `say()` và `data-live-*`; áp một lần cho quick view, thẻ, PDP 17c; `product-card.js` không biết DOM drawer (§0.5 luật 3).
- **Nhược:** (1) trình đọc có thể đọc tên dialog trước rồi mới đọc câu (đo: t(Added) − t(dialog open) = +53…61 ms; thứ tự đọc thật CHỜ NGƯỜI); (2) `product-card.js` (nạp lúc tải) phụ thuộc thêm tên `announce`; (3) P2 ghi nợ `docs/refactor-backlog.md`: chain bận với `change.js` đang bay có thể đọc N cũ (hiếm); (4) chú thích đầu `assets/cart-drawer.js` còn `returns { refresh }` (lệch, đã ghi backlog).
- **Cách khác đã cân nhắc** (Biên bản chốt):

| Lựa chọn | Được | Mất | Kết luận |
|---|---|---|---|
| A: `announce('added')` + `data-live-added` | Không đổi giao diện; dùng lại vùng live | Sửa 4 file code; thứ tự đọc chưa chắc | **Chọn** |
| B: hiện dòng chữ "đã thêm" + `aria-describedby` | Thấy được bằng mắt | Đổi thiết kế khi chưa có Figma | Loại |
| C: đổi focus vào tiêu đề giỏ | Không thêm chuỗi | Không nói "đã thêm"; đổi hành vi focus PRD-07 | Loại |

- **Lưu ý (escape):** `data-live-added` KHÔNG `| escape` (CLAUDE §13: `t` tự escape giá trị nội suy); hai thuộc tính kia còn `| escape` (P2 backlog). Xem [cart-drawer-liquid.md](cart-drawer-liquid.md).
- **Số đo** (báo cáo kiểm 2026-12-13, Chromium, theme dev 127.0.0.1:9239):

| Kiểm | Kết quả |
|---|---|
| Quick view và size trên thẻ, 1440/375 | đúng 1 lần "Added to cart. Your cart has 1 item." |
| Add 2 lần | "1 item." rồi "2 items." |
| Add 422 | 0 lần "Added" |
| Mở từ header | 0 lần |
| Đổi/xóa số lượng | vẫn "Cart updated: 2 items" / "Item removed. Cart: 0 items" |
| Refresh `?sections=` 500 | chỉ "Something went wrong. Please try again."; 0 "Added" |
| Focus / Esc / axe | focus trong drawer; Esc trả opener; axe 0 vi phạm (dialog và toàn trang, 1440/375) |
| Byte gzip | `cart-drawer-update.js` 2274 → 2317 (+43, trần +80, nạp lười); `product-card.js` 1258 → 1283 (+25, trần +25, nạp lúc tải) |

NVDA + Chrome và VoiceOver + Safari: **CHỜ NGƯỜI** (mốc template).

## 10. PRD-18: dùng chung cho trang `/cart` (2026-12-15)
Nguồn: Biên bản `docs/plans/main-cart.md` mục 0, code: `DRAWER`, `attach`, `drain` (khối `finally`), `applyOverlay`, `applyCount`.

- **Vấn đề.** Trang `/cart` cần cùng hàng đợi/live/focus như drawer. Module cũ gắn cứng id `#CartDrawer-*`; viết module riêng sẽ lặp logic (CLAUDE §0.5 luật 4).
- **Giải pháp.** Chữ ký `attach(el, signal, scope = DRAWER)`. `scope` ánh xạ vai trò → selector trong `el`:

| Khóa `scope` | Bắt buộc | Drawer (`DRAWER`) | Trang (`SCOPE` của `cart-page.js`) | Nếu thiếu |
|---|---|---|---|---|
| `content` | có | `#CartDrawer-Content` | `[data-cart-content]` | `attach` trả `{ refresh() {}, announce() {} }` (no-op) |
| `live` | có (để đọc) | `#CartDrawer-Live` | `[data-cart-live]` | `say()` không ghi |
| `items` | có | `#CartDrawer-Items` | `[data-cart-items]` | focus dự phòng sang `empty` |
| `empty` | có | `.cart-drawer__empty-message` | `.main-cart__empty-message` | — |
| `note` | có | `#CartDrawer-Note` | `[name="note"]` | — |
| `errorPrefix` | có | `CartLine-Error-` | `CartPage-Error-` | — |
| `title`, `footer`, `count` | không | có | không khai | bước đó tắt (tiêu đề "Cart (n)", thay chân, chép bong bóng đếm) |
Mặc định `scope = DRAWER` nên `cart-drawer.js` gọi `attach(this, signal)` không đổi (hồi quy drawer = AC-18-4).
- **Sự kiện `cart:updated`.** Một điểm phát duy nhất, trong `finally` của `drain()`: `document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: el.id } }))` khi `isUpdated && !signal.aborted`. `isUpdated` thành `true` khi có ít nhất một `change.js` thành công (kể cả khi request sau trong cùng chuỗi lỗi, vì giỏ đã đổi) hoặc `update.js` ghi chú thành công. Vậy: **đúng một lần mỗi chuỗi nếu có ≥ 1 thành công; không phát khi không có thành công nào** (mọi request 422/lỗi mạng) và không phát từ `refresh()` một mình.
- **Ai dùng:** `cart-drawer.js` (`attach` mặc định; `refresh` ở `cart:refresh`); `cart-page.js` (truyền `SCOPE`, nghe `cart:updated`: nguồn là chính trang → phát `cart:refresh` để drawer + header cập nhật; nguồn khác → `api.refresh()`). Đồng bộ hai chiều không vòng lặp vì `refresh()` không phát `cart:updated`. Ngoài ra `product-card.js` gọi `announce` (mục 9).
- **Ưu:** một nguồn logic cho hai giao diện; tính năng drawer-only (`applyOverlay`, `applyCount`) tự tắt khi thiếu khóa. **Nhược:** module phải đọc cả hai bộ id; cờ tùy chọn tăng số nhánh; sửa là phải kiểm lại CẢ drawer và `/cart`; trang ghi chú dùng `[name="note"]` toàn `el`.
- **Cách khác đã cân nhắc:** module cập nhật riêng cho trang — loại (lặp logic, Biên bản).
- **Byte.** Raw 13.185 B (`wc -c`, 2026-12-16; bản mục 6 ghi 11.512 B trước PRD-18/FIX-19). Minified 5.685 B, gzip 2.446 B (`qa/js-size.cjs`, 2026-12-16). Trần hiện hành: gzip ≤ 2.717 B (T03a-P1); trần cũ 5.632 B min ở mục 6 (PRD-07) đã bị vượt 53 B và được trần gzip thay thế. Module nạp lười nên không cộng vào trần 16 KB lúc tải.
- **Số đo** (báo cáo `docs/reports/main-cart.md`, Chromium, 2026-12-15): axe 0 vi phạm ở nghỉ/Tab/busy/422/lỗi mạng × 1440/375/320 (T07-A1); xóa dòng cuối: CLS 0 sau FX-C1 (xem [main-cart-liquid.md](main-cart-liquid.md) mục 1.4; nguyên nhân gốc là `replaceChildren` của module thay nội dung ngắn lại).
- **Kiểm thêm.** (a) Trên `/cart` đổi số lượng: đúng 1 `POST /cart/change.js` có `sections`, 1 `cart:updated`. (b) Chặn `change.js` (422/abort): 0 `cart:updated`. (c) Đổi ở trang: drawer đóng/mở thấy số mới. (d) `attach(el, signal, {})` (không `content`) không lỗi.

## 11. PRD-20b: hàng đợi mở cho module công cụ (2026-12-23)
Nguồn: Biên bản `docs/plans/cart-tools.md`, hợp đồng H2–H4 trong `docs/tasks/cart-tools-b.md`; code `attach`, `bindTools`, `runJob`, `rememberView`/`restoreView`.

### 11.1 `enqueue(job)` và `say(text)`
- **Vấn đề.** Công cụ giỏ (lúc làm là ô mã giảm giá, nay đã gỡ) cũng ghi vào giỏ. Nếu nó tự `fetch` thì chạy chồng lên `change.js`, phản hồi về sai thứ tự (lỗi đã đo ở mục 3).
- **Giải pháp.** `attach()` nay trả `{ refresh, announce, enqueue, say, commit, currentKey, reportLine }` (`commit` thêm ở FIX-44, mục 13; `currentKey`, `reportLine` thêm ở PRD-20d, mục 15).

| Phần | Hợp đồng |
|---|---|
| `job` | `({ post, readCart, lineKey, sectionId }) => Promise<{ isChanged, html, staleText? }>` (`readCart`, `lineKey`, `staleText` từ PRD-20d, mục 15) |
| Khi nào chạy | không có request ghi nào khác; sau `want`, `wantNote` |
| `isChanged: true` | áp `html` (không có thì `load()`), phát `cart:updated` một lần |
| `enqueue` resolve | SAU khi giỏ đã vẽ lại, kể cả khi lần vẽ đầu hỏng mà lần thứ hai được. Không trả giá trị: module tự giữ kết quả |
| `enqueue` reject | job lỗi, hoặc job xong mà cả hai lần vẽ lại đều hỏng (màn hình còn giỏ cũ). Nơi gọi phân biệt bằng kết quả tự giữ |
| Job lỗi | làm mới giỏ TRƯỚC rồi mới reject, để câu lỗi của nơi gọi không bị vẽ đè. Không `say(errorNetwork)`, tránh đọc hai lần |
| Job lỗi sau khi một POST đã lưu | vẫn phát `cart:updated` |

- **Ưu:** một hàng đợi cho mọi thứ ghi vào giỏ. **Hiện trạng (PRD-20d):** nơi gọi `enqueue` duy nhất là `assets/cart-line-edit.js`, ở cả ngăn giỏ và `/cart`. **Nhược:** closure `attach`/`drain` dài thêm, quá 40 dòng (nợ); job treo thì cả hàng đợi đứng.
- **Cách khác:** Biên bản chốt "hàng đợi duy nhất ghi vào giỏ", không ghi phương án thay thế.

### 11.2 Nạp module khi mở công cụ
`bindTools` nghe `toggle` ở pha capture (`toggle` không nổi bọt), nghe thêm `overlay:open` (PRD-20d: không phải trình duyệt nào cũng phát `toggle` cho dialog; mở hai lần vô hại), và quét công cụ đã mở sẵn lúc gắn. `import()` URL `data-cart-tool-src`, rồi `attach(el, api, signal)` → `{ submit(controlId) }`. Nơi in `data-cart-tool-src`, `data-cart-tool-error`: [cart-line-edit-dialog-liquid.md](cart-line-edit-dialog-liquid.md); `data-cart-tool-form`: [cart-line-edit-liquid.md](cart-line-edit-liquid.md). Bảng ghi chú mang `data-cart-tool` nhưng không có module nên `load` trả `null`.

| Điểm khó đoán | Vì sao |
|---|---|
| Nhớ module theo **pathname**, không theo URL đầy đủ | theme dev in cùng một file với host khác nhau; import lần hai sẽ gắn công cụ hai lần |
| Import lỗi thì không thử lại, ghi `data-text-network` vào `[data-cart-tool-error]` và `data-state="error"`, mỗi lần mở | `showLoadError` dùng chung cho mọi công cụ |
| `submit` của `[data-cart-tool-form]` luôn bị `preventDefault`, chờ module rồi mới `tool.submit` | Enter trước khi module sẵn không làm gửi trang |
| Bản công cụ được chọn theo `document.activeElement`, rồi mới tới `submitter` | Enter bấm nút ĐẦU TIÊN của form; hai block chung một form |

### 11.3 Vẽ lại không mất gì
`apply()` nhớ trước khi thay: ô đang mở (theo id của `summary`), chữ trong ô của công cụ và ô ghi chú (`rememberView`), và control đang focus cùng vùng chọn (`rememberSpot`, cả vùng nội dung và chân). Sau khi thay: mở lại ô, trả chữ, phát `cart-tools:swap` trên `el`, rồi trả focus (`returnFocus`, mục 13). Control khách đang đứng được ưu tiên hơn `focusTarget` của dòng vừa sửa.
- **Chỉ trả chữ khi `value !== defaultValue`.** Ô chưa ai sửa không được đè ghi chú vừa lưu ở giỏ kia.
- **Lưu ghi chú thêm ở `focusout`.** Chữ được trả vào ô mới không sinh `change`. `writeNote` gán `defaultValue` khi lưu xong.
- `cart-tools:swap` phát sau MỌI lần `apply()`, kể cả khi không có công cụ nào; `cart-page.js` dùng nó để biết HTML mới đã vào.

Việc này đóng nợ "đang gõ ghi chú khi giỏ cập nhật thì ô mất focus".

## 12. Khóa dòng giỏ đổi sau khi ghi (`key`, PRD-20b T03c)
- **Vấn đề** (tái hiện được cả trước PRD-20b). `key` của một dòng có dạng `<variant>:<hash>`. Dòng có giảm giá tự động nhận `key` MỚI sau khi đổi số lượng; mã giảm giá áp từ nơi khác (link giảm giá) cũng có thể làm đổi. DOM và hàng đợi còn giữ `key` cũ, nên bấm "+" nhanh 5 lần chỉ lên 2: `change.js` trả 400 "no valid id or line parameter".
- **Giải pháp.** Sau mỗi phản hồi có `items`, `matchKeys` ghép khóa cũ với khóa mới, `followKeys` chuyển mọi thứ đang giữ theo khóa (`want`, `sent`, `errors`, `reports`, `focusTarget`, `lastKey`, khóa của job đang chờ) và ghi vào `renamed` (khóa in trên DOM → khóa hiện tại của server, đến lần vẽ lại sau).

| Thứ tự thử | Điều kiện ghép |
|---|---|
| 1 | khóa vẫn còn → giữ nguyên |
| 2 | **theo vị trí**: số dòng không đổi, cùng variant, cùng số lượng (dòng vừa đổi: đúng số lượng vừa gửi) |
| 3 | chỉ một dòng mất khóa và một dòng mới của variant đó |
| 4 | không chắc → `null` |

- **Không chắc thì không ghi.** `update()` gặp `null` thì vẽ lại từ server và đọc `data-error-network`, không đoán dòng. `REMOVED` (chuỗi rỗng) là dòng khách đã xóa: bỏ qua im lặng.
- **GIẢ ĐỊNH: server giữ thứ tự dòng.** Đo 2026-12-23 với 2 và 3 dòng có giảm giá cùng variant: 23 lần ghi (tăng, giảm, giữ số lượng; áp và gỡ mã), 0 lần đổi thứ tự. Đây là kết quả đo, không phải cam kết của Shopify.
- 422 không liệt kê giỏ nhưng vẫn có thể chặn số lượng và đổi khóa, nên đọc thêm `cart.js` (`readItems`). Đọc lỗi thì vẫn hiện câu 422.
- **Ưu:** bấm nhanh trên dòng có giảm giá hoạt động. **Nhược:** (a) dòng bị tách/gộp mà một phần giữ khóa cũ thì số lượng đang chờ có thể lệch; (b) phụ thuộc thứ tự; (c) xóa dòng thành công mà mọi lần vẽ lại đều lỗi thì bấm vào dòng cũ bị bỏ qua im lặng (nợ).
- **Cách khác:** so thêm `properties` qua `data-*` ở `cart-line-item` (chắc hơn, chưa làm, ghi ở `docs/refactor-backlog.md`).

**Kiểm (Lịch sử task):** T03c qua code review; WebKit bấm nhanh ở `/cart` 2/2; T03a Chromium N5 hồi quy đạt (đo ở PRD-20b).

**Checklist thêm khi sửa:** (12) dòng có giảm giá tự động, bấm "+" 5 lần nhanh: số cuối = 6 từ 1, 0 phản hồi 400. (13) Đang gõ trong bảng ghi chú, phát `cart:refresh`: bảng vẫn mở, chữ và `activeElement` giữ nguyên.

## 13. FIX-44: luật focus sau khi vẽ lại và `commit()` (2026-12-23)
Nguồn: Biên bản `docs/plans/fix-drawer-steps.md`; code `rememberSpot`, `restoreSpot`, `lineSelector`, `returnFocus`, `apply`. Áp dụng cho **cả ngăn giỏ và `/cart`**.

### 13.1 Focus ở lại nơi khách đang đứng
- **Vấn đề.** Trong lúc `change.js` đang chạy, khách Tab sang nút khác. Vẽ lại xong, focus bị kéo về ô của dòng vừa sửa.
- **Giải pháp.** Trước khi thay HTML, nhớ control đang focus. Control trong một dòng được nhớ theo **khóa dòng + loại** (`lineSelector`: nút −/+, ô số, hoặc thẻ kèm class đầu tiên), vì khóa dòng và `id` ghép từ nó có thể đổi (mục 12). Control khác được nhớ theo `id`, nên View cart, Checkout cần `id` (`CartDrawer-ViewCart`, `CartDrawer-Checkout`, `MainCart-Checkout-<block.id>`).

| Tình huống lúc vẽ lại | Focus sau đó |
|---|---|
| Đang ở control trong vùng bị thay, HTML mới còn nó | đúng control đó |
| Đang ở control trong vùng bị thay, HTML mới không còn | đích của dòng vừa sửa (`focusTarget`) |
| Đang ở ngoài vùng bị thay (nút Close, link header) | không đụng |
| Không ở đâu (`body`, dialog, danh sách dòng) và thao tác đặt `force` | đích của dòng vừa sửa |

  Dòng cuối dành cho WebKit: bấm chuột không đặt focus vào nút. "Không ở đâu" được tính là không có `activeElement`, phần tử active chứa vùng nội dung, hoặc khớp `scope.items`.
- **Ưu:** không giành focus của khách (người dùng bàn phím, trình đọc màn hình). **Nhược:** control mới ngoài dòng hàng mà không có `id` thì không tìm lại được; `lineSelector` dựa vào class đầu tiên của link, đổi thứ tự class có thể trỏ nhầm.
- **Cách khác:** Biên bản chỉ ghi lỗi của cách cũ (`force` thắng cả khi khách đã chuyển focus), không ghi phương án thay thế.

### 13.2 `api.commit(field, kind)`
Gửi số đang có trong ô như vừa được nhập, đi qua đúng đường `commit()` và `update()` (hàng đợi, chống trùng). `kind` là `'field'` (mặc định), `'increase'` hoặc `'decrease'`: quyết định focus về ô hay nút. Chỉ loader ngăn giỏ gọi, cho thao tác trước khi module gắn ([cart-drawer-js.md](cart-drawer-js.md) mục 3.2). Số bằng số máy chủ thì không gửi.

### 13.3 Byte, giới hạn, kiểm
- Byte (code-reviewer đo 2026-12-23): minified **10.313 B**, gzip **4.133 B**. Số ở mục 6, 8, 10 là số cũ.
- Giới hạn: module nạp hỏng thì số trong ô đổi nhưng tổng tiền chưa đổi; Checkout vẫn gửi đúng số. J5 còn hở ở `/cart`, xem `docs/refactor-backlog.md`.
- **Checklist thêm khi sửa:** (14) trễ `cart/change` 1500 ms, bấm + rồi chuyển focus sang "+" dòng khác, nút Close (hoặc link header ở `/cart`), Checkout: focus ở nguyên đó. (15) Không chuyển focus: focus ở đúng nút vừa bấm, kể cả bấm chuột trên WebKit.

## 14. PRD-20c: ghi chú trong bảng (2026-12-24)
Nguồn: `docs/tasks/cart-tools-c.md` (Task.03a, mục 7); code `saveNote`, `saveIfEdited`, `writeNote`, `settleNote`, `say`, `syncNote`, `closeOrphanSheets`, `returnToOpener`.

### 14.1 Khi nào lưu
- **Vấn đề.** WebKit có thể không phát `change` khi dialog đóng quanh ô đang sửa; khách lại có thể bấm Checkout ngay sau khi đóng.
- **Giải pháp.** Lưu ở `overlay:close`, cạnh `change` và `focusout`; `committed` chống gửi trùng. POST `cart/update.js` có `keepalive` nên vẫn chạy khi trang đã chuyển. Checkout còn gửi chính ô đó (`form="CartDrawer-Form"`). Ghi chú gõ trước khi module gắn được lưu ngay lúc `attach` (bảng còn mở thì lưu khi đóng).
- **Ưu:** đóng kiểu nào (X, Esc, bấm nền) cũng lưu. **Nhược:** ba sự kiện cùng dẫn tới một việc, phải giữ chống trùng.

### 14.2 Khi lưu lỗi

| Bước | Code |
|---|---|
| Giữ chữ; bỏ đánh dấu đã gửi (`committed.delete`) | `writeNote` |
| Ghi câu `data-error-note` vào mọi `scope.noteError`, ghi lại sau mỗi lần vẽ | `settleNote`, `showNoteError` |
| Đọc một lần; bảng đang mở thì đợi `overlay:close` | `say` |
| Gõ lại đúng như server thì xóa lỗi | `saveIfEdited` |

Gửi lại không có bộ hẹn giờ: vì đã bỏ đánh dấu, sự kiện lưu đến sau (ví dụ đóng bảng) gửi thêm một lần. Lead chốt: "đúng 1 POST" chỉ tính khi lưu thành công; POST 500 thì đóng bảng có thể gửi lại một lần, vẫn một dòng lỗi và đọc một lần (thấy trên WebKit khi đóng bằng X hoặc bấm nền).

Loader có đường ghi lỗi riêng cho trường hợp module này không tải được, lặp có chủ ý ([cart-drawer-js.md](cart-drawer-js.md) mục 3.4).

### 14.3 Vẽ lại, focus, vùng live
- Bảng nằm ngoài vùng bị thay nên không bị đóng. `syncNote` chép ghi chú server vào ô **chưa sửa** (ví dụ vừa sửa ở `/cart`).
- Giỏ thành trống: nút mở biến mất, `closeOrphanSheets` đóng bảng.
- Đóng bảng: `returnToOpener` tìm nút theo `commandfor` (nút có thể đã được vẽ lại, `overlay-dialog.js` không tìm lại được); không còn nút thì focus vào giỏ. Ngăn đang đóng thì không làm. Hộp thoại mở từ một dòng hàng thì chỉ tìm nút trong dòng đó (mục 15.4).
- **Bẫy:** bảng mở khóa `#CartDrawer-Live`. `say` giữ câu mới nhất (và câu từ chối 422 của dòng) rồi ghi khi bảng đóng; câu cũ bị câu mới thay.

### 14.4 Byte, chưa kiểm
- Số sau PRD-20c (2026-12-24): raw 33.120 B, minified 11.705 B, gzip 4.629 B. Số hiện hành ở mục 15.6.
- Script: `node qa/cart-sheets.cjs <note|early|redraw|live>` (từ `tools/`, cần `CART_VARIANT_IDS`).
- Chưa kiểm: lưu ghi chú từ `/cart` trên WebKit, Firefox, thanh toán thật khi đang lưu, theme editor, iPhone/Safari thật, NVDA/VoiceOver (câu lỗi có thể đọc hai lần).
- Trang `/cart` không khai `noteError` và `<cart-page>` không có `data-error-note` (đọc code, chưa chạy thử): lưu ghi chú lỗi ở đó không có dòng báo; ô vẫn gửi cùng form.

## 15. PRD-20d: hợp đồng cho công cụ sửa dòng (2026-12-25)
Nguồn: `docs/tasks/cart-tools-d.md` (H5, H7, mục 7); code `runJob`, `readCart`, `followKeys`, `reportLine`, `openerOf`, `rememberEdited`, `update`. Nơi dùng: [cart-line-edit-js.md](cart-line-edit-js.md).

### 15.1 Bảng tra
| Tên | Ai dùng | Làm gì |
|---|---|---|
| `enqueue(job, key)` | `cart-line-edit.js` | `key` là khóa **in trên DOM** của dòng đang sửa. Job chạy khi không còn lệnh ghi nào |
| `post(path, body, heir)` (trong job) | như trên | POST rồi theo dõi khóa dòng nếu phản hồi là cả giỏ. `heir` chỉ dùng với `cart/change.js` số lượng 0: khóa của dòng **thay chỗ** dòng bị xóa |
| `readCart(change)` (trong job) | như trên | đọc `/cart.js`, dời khóa, trả danh sách dòng; đọc lỗi thì reject. `change` = `{ key, quantity: 0, heir }` khi lệnh xóa không có phản hồi |
| `lineKey()` (trong job) | như trên | khóa hiện tại **của máy chủ** cho dòng đã truyền vào `enqueue`; rỗng hoặc `null` khi dòng mất. Vẫn trả lời sau khi job xong |
| `sectionId` (trong job) | như trên | id gửi trong `sections` |
| `reportLine(key, text)` | như trên, và `runJob` | ghi lỗi ở đúng dòng sau lần vẽ lại cuối; dòng đã mất thì đọc ở vùng live |
| `currentKey(key)` | Có trong `api`, nhưng hiện chỉ code trong file này gọi (Grep 2026-12-25) | khóa in trên DOM → khóa của máy chủ |

### 15.2 `add.js` không phải cả giỏ
- **Vấn đề.** Phản hồi của `add.js` có `items`, nhưng chỉ là món vừa thêm. Coi nó là cả giỏ thì mọi dòng khác bị xem như đã mất.
- **Giải pháp.** Chỉ theo dõi khóa khi phản hồi có `item_count`. Công cụ gọi `readCart()` sau khi thêm.

### 15.3 Dòng được thay (`heir`)
- **Vấn đề.** Đưa dòng cũ về 0 thì dòng đó bị ghi là `REMOVED`, focus và `data-edit-key` mất chỗ bám.
- **Giải pháp.** Có `heir` thì khóa cũ trỏ sang khóa của dòng mới, nên sau khi vẽ lại focus về bút chì của dòng mới.
- **Khe giữa lúc thay và lúc vẽ lại.** Số đang in trên hai dòng đó không còn nghĩa. Bấm `+` hoặc `-` trong khe này thì **không gửi**: giỏ vẽ lại và đọc câu `data-error-network` (biến `merged`). Gửi số tính từ con số cũ có thể làm sai số lượng.
- **Nhược.** Khách phải bấm lại.

### 15.4 Hộp thoại nhớ dòng của nó
`data-edit-key` do loader ghi khi bấm bút chì; mỗi lần vẽ lại, `rememberEdited` đổi sang khóa mới (rỗng khi dòng mất). `openerOf` tìm nút **trong dòng đó**. Trước đây nó lấy nút đầu tiên khớp `commandfor`, nên mở từ dòng 2 mà đóng thì focus về dòng 1. Dòng mất thì `closeOrphanSheets` đóng hộp thoại và focus vào giỏ.

### 15.5 Job lỗi hoặc vẽ lại lỗi
| Tình huống | Kết quả |
|---|---|
| Job reject | giỏ vẽ lại trước, rồi `enqueue` mới reject |
| POST đứt mạng | coi như **có thể đã ghi**, nên vẫn phát `cart:updated` cho giỏ kia |
| Job xong, vẽ lại lỗi, lần thứ hai được | `enqueue` resolve như thường: không có gì để báo |
| Job xong, cả hai lần vẽ lại đều lỗi | ghi `staleText` của job ở dòng hàng (job không trả thì `data-error-network`), vì màn hình còn giỏ cũ; rồi `enqueue` reject |

**Vì sao có `staleText`** (Task.07). Câu lỗi mạng chung không cho khách biết thay đổi đã được lưu. Chỉ công cụ biết mình vừa làm gì, nên nó đưa sẵn câu cho hàng đợi. **Giới hạn:** câu này có thể ghi lên dòng sau khi việc kế trong hàng đợi đã vẽ lại được giỏ (`docs/refactor-backlog.md`).

### 15.6 Byte, giới hạn, kiểm
- `node qa/js-size.cjs` (2026-12-25): raw 38.500 B, minified 13.070 B, gzip **5.143 B** (trước Task.07 5.127 B, trước PRD-20d 4.629 B). Số ở mục 6, 8, 10, 13.3, 14.4 là số cũ.
- Giới hạn: lưu ra kết cục "cả hai" hoặc "chưa rõ" **và** vẽ lại cũng hỏng thì số in là số cũ; bấm `+` lúc mạng về có thể mất 1 món (`docs/refactor-backlog.md`).
- Nợ (backlog): đóng cả ngăn khi đang lưu thì vùng live nằm trong dialog đã đóng, câu kết quả không được đọc. Các ca a11y khác của PRD-20d đạt ở Task.07 (2026-12-25): [cart-line-edit-js.md](cart-line-edit-js.md) mục 6. Hiệu năng (Task.06): cùng mục đó.
- **Checklist thêm khi sửa** (từ `tools/`): (16) `node qa/cart-line-edit.cjs redraw`: mã thoát 0. (17) `node qa/cart-line-edit-save.cjs save` và `node qa/cart-line-edit-fail.cjs fail`, `race`: mã thoát 0. (18) `cart-line-key.cjs`, `cart-apps.cjs enter`, `cart-sheets.cjs note`: mã thoát 0.

## 16. FIX-78: request có trần 15 giây, ghi chú gửi lúc rời trang (2026-12-27)
- **Vấn đề.** (1) Máy chủ nhận request mà không bao giờ trả lời thì hàng đợi đứng mãi: mọi thao tác sau không được gửi. (2) Module đang gửi số lượng, khách gõ ghi chú rồi bấm Back ngay thì ghi chú mất.
- **Giải pháp.** (1) `request()` bọc mọi lần gọi mạng của file: `AbortController` cộng `setTimeout` theo `REQUEST_LIMIT_MS` = 15000, tính cả lúc đọc thân trả lời. Hết trần thì đi vào đúng đường lỗi mạng có sẵn của nơi gọi. (2) Listener `pagehide` gửi ghi chú đang chờ bằng `writeNote`.
- **Vì sao 15 giây.** Mạng 3G chậm vẫn kịp; ngắn hơn thì cắt nhầm lần ghi đang chạy.
- **Ưu.** Hàng đợi luôn tự thoát; hợp đồng `attach`, `enqueue`, `send` không đổi; +132 B gzip (5143 → 5275).
- **Nhược.** Một chuỗi nhiều request vẫn có thể kẹt tới 30–45 giây. Máy chủ áp muộn sau khi hết trần thì giỏ có thể khác điều đã báo. `cart-line-edit.js` gặp ca này khi `add.js` hết trần (ghi backlog). Trang `/cart` không báo "ghi chú chưa lưu" (có từ trước; Checkout vẫn gửi ghi chú).
- **Cách khác.** `AbortSignal.timeout()`: gọn hơn, nhưng không gỡ được bộ đếm khi request xong sớm.
- **Đo:** `docs/tasks/fix-78-cart-queue-timeout.md`.

## Câu hỏi mở
- (PRD-20d) `currentKey` được đưa ra `api` theo H5 nhưng chưa module nào khác gọi: giữ hay bỏ? (lead)
- (PRD-20c) `/cart` có cần báo lỗi lưu ghi chú không? (lead)
- (PRD-18) `/cart`: T03b-N1 đã kiểm Chromium + Firefox; axe chỉ Chromium; WebKit CHƯA KIỂM.
- (FIX-19) NVDA/VoiceOver đọc câu "Added" trước hay sau tên dialog: CHỜ NGƯỜI, mốc template.
- Lý do chọn tuần tự thay cho "hủy request cũ" (kế hoạch §7): chỉ có số đo, không có Biên bản; hỏi lead nếu cần ghi lý do chính thức.
- Opacity ảnh khi busy = 0.6 (tự chọn): cần designer xác nhận; FR-CD-5 đã đóng (không cần token).
- Firefox: Tab sau 422 nhảy vào ô số (P2 cần thử tay).
