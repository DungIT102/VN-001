# cart-drawer-update.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-drawer-update.js`
Liên quan: [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-liquid.md](cart-drawer-liquid.md) · [cart-line-item-liquid.md](cart-line-item-liquid.md) · [quantity-input-liquid.md](quantity-input-liquid.md) · [site-header-liquid.md](site-header-liquid.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-drawer.md`

ES module (không phải custom element) chứa TOÀN BỘ logic cập nhật giỏ của drawer: gọi Cart AJAX API, thay HTML vùng giỏ bằng HTML server render, cập nhật số đếm header, quản lý busy/lỗi/thông báo đọc. `assets/cart-drawer.js` nạp nó bằng `import()` khi drawer mở lần đầu hoặc khi có `cart:refresh`, rồi gọi `attach(el, signal)`. Viết tay. Người đọc nó: `cart-drawer.js` (qua `data-update-src`).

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
| `#CartDrawer-Note`, `.cart-drawer__note[open]` | footer | Giữ nội dung đang gõ và trạng thái mở của `<details>` qua lần thay chân |
| `#CartDrawer-CountTemplate` | `<template>` | Lấy `content.firstElementChild`, thay MỌI `[data-cart-count]` trong `document` |
| `[data-key]` (= `item.key`), `data-line` | `cart-line-item` | `closest('[data-key]')` để biết dòng nào |
| `[data-quantity-field]`, `[data-quantity-action="increase\|decrease"]` | `quantity-input` | Ô số và nút −/+ |
| `.cart-line-item__remove` | `cart-line-item` | Link xóa (`<a href=url_to_remove>`), bị `preventDefault` khi chuột trái không phím phụ |
| `CartLine-Error-<key>` | `<p role="alert">` | `textContent` = mô tả 422 hoặc chuỗi lỗi mạng. Tiền tố `CartLine` chỉ đúng với drawer; trang `/cart` dùng `CartPage-Error-…` và không có module này |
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
| Focus | Sau thao tác: về nút −/+/ô số tương ứng; xóa dòng → `#CartDrawer-Items` (hoặc thông điệp rỗng); chỉ khi focus đang ở trong vùng hoặc `force` | AC-T03b-A1 |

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

Cập nhật tài liệu này khi: đổi tên id/class/`data-*` ở mục 2, đổi hàng đợi/chống trùng (mục 3), đổi chuỗi live/lỗi, hoặc byte vượt 5,5 KB min.

## 9. FIX-19: `announce('added')` — thông báo "đã thêm vào giỏ" (2026-12-13)
Nguồn: Biên bản `docs/plans/fix-cart-added-announce.md`; code: `announce`, `refresh`, `messages` trong `attach`. Giao diện công khai của `attach()` nay là `{ refresh, announce }` (khi không có `<dialog>`: `{ refresh() {}, announce() {} }`). Người gọi: `assets/product-card.js` (`productCardQuickAdd.add`, dùng chung cho quick add thẻ, quick view qua `product-form.js`, PDP 17c); `assets/cart-drawer.js` (`cart:refresh`, mở) chỉ dùng `refresh`.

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

## Câu hỏi mở
- (FIX-19) NVDA/VoiceOver đọc câu "Added" trước hay sau tên dialog: CHỜ NGƯỜI, mốc template.
- Lý do chọn tuần tự thay cho "hủy request cũ" (kế hoạch §7): chỉ có số đo, không có Biên bản; hỏi lead nếu cần ghi lý do chính thức.
- Opacity ảnh khi busy = 0.6 (tự chọn): cần designer xác nhận; FR-CD-5 đã đóng (không cần token).
- Firefox: Tab sau 422 nhảy vào ô số (P2 cần thử tay).
