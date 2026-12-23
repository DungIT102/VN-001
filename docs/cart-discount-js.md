# cart-discount.js — lý do, giải pháp, ưu nhược điểm

File: `assets/cart-discount.js`
Liên quan: [cart-drawer-update-js.md](cart-drawer-update-js.md) · [cart-discount-liquid.md](cart-discount-liquid.md) · [cart-tools-liquid.md](cart-tools-liquid.md) · [_cart-discount-liquid.md](_cart-discount-liquid.md) · [cart-page-js.md](cart-page-js.md) · [impact-map.md](impact-map.md) · `docs/plans/cart-tools.md`

ES module (không phải custom element) cho công cụ mã giảm giá, ở cả ngăn giỏ và trang `/cart`. Nó chỉ được `import()` khi khách mở ô Discount. Người nạp là `cart-drawer-update.js`, qua `data-cart-tool-src` mà snippet `cart-discount` in ra. Viết tay.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Markup và chữ nằm ở [cart-discount-liquid.md](cart-discount-liquid.md). Đổi `data-discount-*` một bên mà quên bên kia thì **không báo lỗi**, chỉ mất chức năng.
- **Module không tự `fetch` POST.** Mọi lần ghi giỏ đi qua `api.enqueue()` ([cart-drawer-update-js.md](cart-drawer-update-js.md) mục 11). Module chỉ tự làm một việc đọc: `GET cart.js`.
- Mã và chữ chỉ được ghi bằng `textContent` và `setAttribute`.

## 1. Giao diện công khai
| Mục | Giá trị |
|---|---|
| Export | `attach(el, api, signal)` → `{ submit(controlId) }` |
| `el` | host giỏ (`<cart-drawer>` hoặc `<cart-page>`). Một lần `attach` phục vụ MỌI `[data-cart-discount]` bên trong |
| `api` dùng tới | `enqueue(job)`, `say(text)` |
| `submit(controlId)` | `controlId` là id của ô nhập hoặc nút Apply; dùng để tìm đúng bản công cụ |
| Sự kiện nghe trên `el` | `click` (`[data-discount-remove]`), `input` (`[data-discount-code]`), `toggle` (capture), `cart-tools:swap` |
| Sự kiện phát | Không. `cart:updated` do `cart-drawer-update.js` phát |
| Dọn dẹp | Mọi listener gắn `{ signal }`; `readCodes` nhận `signal` |

## 2. Quyết định

### 2.1 Đọc danh sách mã từ `/cart.js`, gửi lại cả danh sách
- **Vấn đề.** Liquid không cho danh sách mã đang dùng (Biên bản). `POST /cart/update.js {"discount": "A,B"}` **thay cả danh sách**, không cộng thêm. Mã sai vẫn nằm lại trong `discount_codes` với `applicable: false`. Gửi `""` xóa hết (đo trên store dev bằng curl, `docs/plans/cart-tools.md` mục 1).
- **Giải pháp.** Trước mỗi lần ghi, `readCodes()` đọc `cart.js` và chỉ giữ mã `applicable: true`. Sau đó:

| Việc | Gửi | Nếu phản hồi có mã `applicable: false` |
|---|---|---|
| Thêm (`addCode`) | mã đang dùng + mã mới | gửi lần hai: chỉ mã dùng được (mã mới được nhận) hoặc danh sách cũ (mã mới bị từ chối) |
| Gỡ (`dropCode`) | mã đang dùng trừ mã cần gỡ | gửi lần hai: chỉ mã dùng được |

  Ví dụ: đang có `A`, khách nhập `B`. Gửi `"A,B"`. Nếu `B` sai thì phản hồi ghi `B` là `applicable: false`, module gửi lại `"A"` và báo lỗi.
- **Ưu.** Sau một lượt thành công, giỏ không còn mã hỏng. Server quyết mã nào dùng chung được; nếu mã mới làm mã cũ mất hiệu lực thì câu `replaced` nói rõ mã nào bị thay.
- **Nhược.** Mỗi lần thêm hay gỡ tốn 1 GET và 1–2 POST. **Nếu POST lần hai lỗi, mã bị từ chối còn nằm trong giỏ**; danh sách trên màn hình không hiện nó vì chỉ vẽ mã dùng được.
- **Cách khác.** Lấy danh sách mã từ Liquid: không có dữ liệu. Phương án khác cho cách gửi: Biên bản không ghi.

### 2.2 Kết quả trả ra một nơi duy nhất
| `kind` hoặc tình huống | Điều kiện | Nơi đọc | `aria-invalid` |
|---|---|---|---|
| `applied` / `replaced` | mã được nhận | vùng live của giỏ (`api.say`) | không |
| gỡ thành công | | vùng live của giỏ (`data-text-removed`) | không |
| `empty` | ô trống sau `trim` (không gửi) | `[data-discount-error]` | có |
| `invalid` | mã có dấu phẩy (không gửi), hoặc server từ chối | `[data-discount-error]` | có |
| `duplicate` | trùng mã đang dùng, không phân biệt hoa thường (không POST) | `[data-discount-error]` | có |
| `network` | request lỗi | `[data-discount-error]` | chỉ khi đang thêm, không khi gỡ |

Lỗi hiện ở dòng `role="alert"` và không dời focus. Gõ vào ô thì lỗi và `aria-invalid` bị xóa (`clearError`).

### 2.3 Những chỗ khó đoán
| Cơ chế | Vấn đề nếu bỏ | Cách làm |
|---|---|---|
| `pending` (Set) | Enter lặp hay bấm đúp xếp hai việc | khóa `add:<mã>` / `remove:<mã>` viết thường; đang chờ thì bỏ qua |
| `version` | GET cũ về sau ghi đè danh sách mới | mỗi kết quả ghi tăng `version`; `sync()` chỉ nhận kết quả nếu `version` chưa đổi |
| `drawList` so sánh trước khi vẽ | vẽ lại làm mất focus ở nút gỡ | danh sách giống thì không đụng DOM |
| Xóa ô nhập TRONG job | lần vẽ lại giữ chữ đang gõ nên mã vừa áp sẽ quay lại | chỉ xóa khi ô vẫn còn đúng mã vừa gửi |
| `cart-tools:swap` → `drawAll` | HTML mới có danh sách rỗng | vẽ lại ngay từ biến `codes` trong bộ nhớ |
| `refocus` sau khi gỡ | nút vừa bấm đã mất | focus ô nhập, chỉ khi focus đang mất (body hoặc phần tử tổ tiên). Khách đã sang chỗ khác thì để yên |
| Hàm thay trong `replace` | mã chứa `$&` bị JavaScript hiểu là mẫu thay thế | `text.replace('[code]', () => code)` |
| Chặn dấu phẩy | một ô gửi nhiều mã | báo `invalid` |

## 3. Luồng
```
mở <details data-cart-tool="discount">
  └─ cart-drawer-update.js: import(data-cart-tool-src) → attach(el, api, signal)
       └─ sync(): GET cart.js → drawList
Enter / Apply → submit(form của công cụ) → tool.submit(control.id)
  └─ api.enqueue(job): GET cart.js → POST cart/update.js {discount, sections, sections_url} (1–2 lần)
        └─ isChanged → giỏ vẽ lại → cart-tools:swap → drawAll → cart:updated
  └─ api.say(...)  hoặc  showError(...)
```

## 4. Vòng đời, editor, byte
Trạng thái (`codes`, `version`, `pending`) nằm trong closure của `attach`, mỗi host một bản. `signal` abort thì listener mất và không ghi lỗi nữa. Không có custom element. Hành vi trong theme editor: **chưa kiểm**. Byte min/gzip: 3994/1637 (`tools/qa/js-size.cjs`, 2026-12-23), chỉ tải khi khách mở ô mã.

## 5. Kiểm thử đã chạy (nguồn: Lịch sử `docs/tasks/cart-tools-b.md`, 2026-12-23)
| Phạm vi | Kết quả |
|---|---|
| N1–N4, S1 (chữ `<img onerror>`), P1 request; Chromium 1440, 375 | 86/86 trước vòng sửa; N1–N3 chạy lại 46/46 sau sửa |
| N1, N3, N4; WebKit | 52/52 |
| CLS cao nhất khi mở, áp, gỡ | 0,041 |
| axe (T07-A1); Chromium 1440, 375 | 0 vi phạm mọi mức |
| Chỉ bàn phím, một câu thông báo mỗi kết quả (T07-A2); Chromium 1440 | đạt; câu `replaced` **chưa kiểm** |
| Reflow (T07-A3); Chromium 320, 375 | đạt 20/20 ở cỡ chữ thường; chữ 200% **chưa đạt** ở trang giỏ, đang sửa (Lịch sử task) |
| NVDA/VoiceOver | **CHỜ NGƯỜI** |
| Firefox, cảm ứng | **chưa kiểm** |

## 6. Nhược điểm đã ghi nợ (`docs/refactor-backlog.md`)
- Đổi số lượng và áp mã trong khoảng 1 s: hai câu vùng live đè nhau.
- Việc trong hàng đợi chạy ngay sau lỗi 422 của một dòng xóa mất dòng lỗi đó.
- Ngăn giỏ: Enter trước khi module nạp xong thì có thể phải bấm lại.
- Mỗi lần giỏ vẽ lại khi ô mã đang mở có thêm 1 GET `/cart.js`.

## 7. Tự kiểm tra / Checklist khi sửa file này
(Lệnh chạy từ `tools/`; tham số xem `tools/qa/README.md`.)
1. Tải `/` và chờ 5 s: 0 request `cart-discount.js`. Mở Discount lần đầu: 1 request; đóng mở lại: 0.
2. Mã đúng: đúng 1 POST `cart/update.js`; mã sai: 2 POST; gỡ: 1 POST; rỗng, trùng, có phẩy: 0 POST.
3. Sau mọi ca: 0 mã `applicable: false` trong `/cart.js`; tổng hiển thị = `total_price`.
4. Mã sai: chữ khách gõ còn nguyên, ô có `aria-invalid="true"`; gõ thêm một ký tự thì mất.
5. Gỡ một mã bằng bàn phím: focus về ô nhập, đúng 1 câu ở vùng live.
6. Nhập `<img src=x onerror=alert(1)>`: 0 phần tử `img` mới trong giỏ.
7. `node qa/cart-discount.cjs apply` (và `two`, `keep`, `perf`, `xss`): 0 FAIL.

Cập nhật tài liệu này khi: đổi chữ ký `attach`/`submit`, đổi `data-discount-*`/`data-text-*`, đổi cách gửi `discount`, hoặc đổi nơi đọc kết quả.

## Quyết định về phạm vi file
- Không tách (lead, 2026-12-23): ghi mã, vẽ danh sách và giữ focus cùng phục vụ một công cụ, dùng chung `codes`/`version`; tách ra thêm một request khi mở ô mà không nơi nào khác dùng lại.
