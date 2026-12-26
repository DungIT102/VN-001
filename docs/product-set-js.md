# product-set.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-set.js`
Liên quan: [product-set-liquid.md](product-set-liquid.md) · [outfits-liquid.md](outfits-liquid.md) · [product-card-js.md](product-card-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Module này gửi form của snippet `product-set` mà không rời trang: thêm cả bộ hoặc từng món. Nó cũng giữ giá của mỗi dòng khớp với ô chọn và báo kết quả. Viết tay. Đây **không** phải custom element: mọi listener nằm ở `document` hoặc `window`.

**Trách nhiệm duy nhất:** hành vi của `form[data-product-set]`. File không tự gọi `fetch`. Việc gửi và việc "sau khi thêm thì làm gì" thuộc về `window.productCardQuickAdd.add()` trong `product-card.js`.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- Các thứ file dựa vào, đổi là gãy mà không báo lỗi: móc `data-*` ở mục 1; `window.productCardQuickAdd.drawer()` và `.add()`; ba kết quả `drawer`, `stay`, `leave`; `id` dạng `shopify-section-…` mà Shopify đặt cho section.
- **Bẫy:** section dùng `product-set` phải tự in thẻ script của **cả hai** file `product-card.js` và `product-set.js`. Thiếu `product-card.js` thì form vẫn mua được nhưng chuyển sang trang giỏ, và nút "Add" từng món không hiện.

```
snippets/product-set.liquid ──form, data-*──► product-set.js
                                                 │ add(url, FormData, opener, beforeOpen)
                                                 ▼
                               product-card.js (window.productCardQuickAdd)
                                                 │ POST /cart/add.js, setting "sau khi thêm"
                                                 ▼
                               cart-drawer ──► 'drawer' | 'stay' | 'leave' ──► câu báo
```

## 1. Giao diện công khai
| Móc đọc vào | Ở đâu | Ý nghĩa |
|---|---|---|
| `data-product-set` | form | Dấu nhận biết form |
| `data-set-name` | form | Tên bộ, ghép vào câu báo ở vùng báo của section |
| `data-text-adding`, `data-text-added`, `data-text-failed`, `data-text-partial` | form | Bốn câu đã dịch |
| `data-set-item` | từng dòng | Phạm vi một món |
| `data-set-add-one` | nút "Add" | Thêm riêng món đó |
| `data-set-status` | cuối form | Vùng báo của form (`role="status"`) |
| `template[data-set-cart-link]` | trong form | Link tới giỏ, được chép ra khi cần |
| `data-price`, `data-compare-price`, `data-unit-price` | từng `option` | Giá đã định dạng |
| `data-set-price-current`, `data-set-sale-label` | dòng giá | Nơi ghi giá, nhãn giá giảm |
| `data-set-price-compare` và `data-set-price-compare-value` | dòng giá | Hộp giá cũ và chữ bên trong |
| `data-set-price-unit` và `data-set-price-unit-value` | dòng giá | Hộp đơn giá và chữ bên trong |
| `data-product-set-notice`, `data-text-named` | section | Vùng báo khi form đang bị ẩn; mẫu câu có `[set]` và `[message]` |

| Trạng thái ghi ra | Ở đâu | Khi nào |
|---|---|---|
| `data-ready` | form | Nút "Add" từng món dùng được |
| `data-loading` | form và nút đã bấm | Đang gửi |
| `aria-disabled="true"` | mọi nút của form | Đang gửi |
| `data-error`, `data-success` | form | Có kết quả |
| `data-form-id` | vùng báo của section | Form nào đã ghi vào đó |

| Sự kiện | Chiều | Chi tiết |
|---|---|---|
| `cart:refresh` | phát ở `document` | Ngăn giỏ và số trên biểu tượng làm mới |
| `cart:updated`, `detail.source` = `product-set` | phát ở `document` | Trang giỏ làm mới |
| `cart:updated`, `detail.outcome` = `leave` | nghe | `product-card.js` đã làm mới giỏ rồi, không làm lại |
| `submit`, `click`, `change`, `shopify:section:load` | nghe ở `document` | |
| `pagehide`, `pageshow` | nghe ở `window` | |

Hai sự kiện phát ra chỉ dùng khi giỏ **có thể** đã đổi mà không có câu trả lời nói rõ: 422 khi gửi nhiều món, và khi quay lại trang.

## 2. Quyết định

### 2.1 Nghe ở `document`, không dùng custom element
- **Giải pháp:** ba listener ủy quyền cho mọi form. File là module nên trình duyệt chỉ chạy một lần dù nhiều section cùng in thẻ script.
- **Ưu điểm:** form thêm vào sau vẫn chạy; editor nạp lại section không tạo listener lặp, nên không cần dọn dẹp.
- **Nhược điểm:** trạng thái của từng lần thêm phải giữ trong `Map` tên `runs` (form → lần thêm đang chạy).
- **Cách khác:** nguồn không ghi phương án custom element đã được cân nhắc. Xem Câu hỏi mở.

### 2.2 Không có ngăn giỏ dùng được thì để form gửi thường
- **Vấn đề:** khách có thể bấm trước khi JS gắn xong, hoặc một file JS hỏng.
- **Giải pháp:** `usableQuickAdd()` trả về `null` khi thiếu `productCardQuickAdd` hoặc thiếu `<cart-drawer>`. Khi đó listener `submit` không chặn gì, form tới trang giỏ.
- **Ưu điểm:** vẫn mua được khi chặn từng file JS (N5 ĐẠT: Chromium 375, WebKit 1440).
- **Nhược điểm:** nút "Add" từng món không có đường này, vì form gửi cả bộ. Vì vậy CSS ẩn nó tới khi có `data-ready`.

### 2.3 `aria-disabled` thay cho `disabled`
- **Vấn đề:** nút bị `disabled` mất focus, người dùng bàn phím bị đưa về đầu trang.
- **Giải pháp:** đặt `aria-disabled="true"`; lần bấm lặp bị bỏ qua nhờ `runs.has(form)`.
- **Ưu điểm:** bấm đôi chỉ gửi 1 request và focus ở nguyên nút.
- **Nhược điểm:** trình duyệt không tự làm mờ nút, CSS của snippet phải vẽ trạng thái bận.

### 2.4 Shopify có thể thêm dở
- **Vấn đề:** gửi 2 món mà 1 món vượt số còn trong kho thì Shopify trả 422, nhưng món kia **vẫn vào giỏ** (lead thử thật 2026-12-24). Câu lỗi không nêu tên món.
- **Giải pháp:** 422 với nhiều món thì hiện câu của Shopify, thêm "Some items may already be in your cart.", thêm link tới giỏ, và phát hai sự kiện làm mới. Thêm một món thì chỉ hiện câu của Shopify.

| Cách | Được | Mất |
|---|---|---|
| **A. Báo câu trên và làm mới giỏ (chọn)** | Nói đúng sự thật, ít code, không thêm request | Không nêu đích danh món nào đã vào |
| B. Đọc giỏ trước và sau để nêu tên | Rõ nhất | Thêm một request trước **mọi** lần thêm, cho một ca hiếm |
| C. Tự gỡ món vừa thêm | Giỏ như cũ | Mạng rớt giữa chừng thì sai nặng hơn |

### 2.5 Báo kết quả ở nơi khách đang nhìn thấy
- **Vấn đề:** khách đổi tab hoặc đóng hộp thoại khi request còn chạy. Vùng báo trong form lúc đó bị ẩn.
- **Giải pháp:** `report()` luôn ghi vào form. Nếu là **kết quả** và form đang ẩn thì ghi thêm vào `[data-product-set-notice]` của section, kèm tên bộ. Nơi báo được chọn lúc **ghi**, không phải lúc bấm.
- Nếu có hộp thoại khác đang mở thì `reportWhenReachable()` chờ nó đóng, vì mọi thứ ngoài hộp thoại `showModal` không được đọc và không với tới được.
- **Ưu điểm:** không kết quả nào bị mất.
- **Nhược điểm:** đổi tab lúc đang gửi rồi quay lại thì câu lỗi có ở cả hai nơi. Lead chấp nhận, chờ nghe bằng NVDA/VoiceOver mới quyết sửa. Hộp thoại bị gỡ khỏi trang khi đang mở (chỉ gặp trong editor) thì câu báo nằm lại tới `pagehide`; lead chấp nhận.

### 2.6 Trả focus về đúng nút
`openerFor()` chọn phần tử mà ngăn giỏ sẽ trả focus khi đóng. Form trong hộp thoại: nút có `command="show-modal"` đã mở hộp thoại đó. **Bẫy:** nút đóng cũng có `commandfor`, nên phải lọc cả `command`. Form ngoài hộp thoại: nút vừa bấm.

### 2.7 Rời trang khi đang gửi, rồi quay lại
- **Vấn đề:** Safari và Firefox hủy request **trước** `pagehide`; Chromium còn giữ. Nếu không xử lý, khách quay lại thấy câu lỗi giả hoặc nút bận mãi.
- **Giải pháp:** `pagehide` đánh dấu `hasLeft` và xóa câu báo; request không bị hủy. Nếu lúc đó còn request, còn kết quả chờ, hoặc đang có câu lỗi thì đặt `isCartStale`. `pageshow` với `persisted` mở khóa nút và làm mới giỏ khi `isCartStale` bật.
- **Nhược điểm:** ở Safari và Firefox, bấm link khi đang thêm thì câu lỗi có thể thoáng hiện tới lúc trang mới về (backlog, lead chấp nhận).

### 2.8 Giá theo ô chọn
Máy chủ in giá đã định dạng vào từng `option`; JS chỉ chép chữ bằng `textContent`. JS không tự định dạng tiền. `pageshow` chạy lại việc này vì trình duyệt khôi phục lựa chọn cũ khi Back hoặc tải lại.

## 3. Luồng một lần thêm
| Bước | Việc |
|---|---|
| 1 | Dựng `FormData` **trước** khi đổi trạng thái, nên đổi ô chọn sau đó không ảnh hưởng |
| 2 | `setBusy`, ghi câu "Adding" |
| 3 | `add('<form.action>.js', body, opener, beforeOpen)` |
| 4a | `drawer`: đóng hộp thoại chứa form (nếu có), xóa câu báo; ngăn giỏ tự thông báo |
| 4b | `stay`: ghi câu "Added", đặt `data-success` |
| 4c | `leave`: nút giữ bận, không ghi "Added" |
| 4d | Lỗi: 422 dùng `description` của Shopify nếu là chuỗi; còn lại dùng câu lỗi chung; không tự gửi lại |

Nút "Add" của một dòng dựng `FormData` mới, chỉ có `items[0][id]` và `items[0][quantity]`.

## 4. Vòng đời trong theme editor
`shopify:section:load` gọi `prepareForms()`: đặt lại `data-ready` và đồng bộ giá. Đã kiểm bằng thay markup 3 lần (1 lần bấm = 1 POST). **Theme editor thật CHƯA KIỂM** (nợ E27).

## 5. Byte và kết quả kiểm
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 9.749 B | `wc -c`, 2026-12-25 |
| Minified | 4.766 B | `node qa/js-size.cjs ../assets/product-set.js` (chạy từ `tools/`), 2026-12-25 |
| Minified + gzip | 1.839 B | cùng lệnh; script coi file là "classic" vì không có `import`/`export` |
| `product-card.js` tải kèm, minified + gzip | 1.831 B | cùng lệnh |

| Hạng mục | Kết quả |
|---|---|
| Thêm cả bộ, từng món, giá theo ô chọn (N1) | ĐẠT: Chromium 375, WebKit 375 và 1440, Firefox 1440 |
| Bấm đôi, đổi ô, đổi tab khi đang gửi (N2) | ĐẠT: Chromium 375, WebKit 1440 |
| 429 giả lập, 500, mất mạng, 422 thật (N3) | ĐẠT: Chromium 375, WebKit 1440 |
| Năm setting "sau khi thêm", trang giỏ (N4) | ĐẠT: Chromium 1440. WebKit: bấm chuột rồi Esc thì focus ở `main`, lỗi có sẵn của `cart-drawer.js` |
| Rời trang rồi quay lại (N6) | ĐẠT bằng giả lập. **BFCache thật CHƯA KIỂM** (Playwright không có) |
| NVDA, VoiceOver, iPhone, theme editor thật | **CHƯA KIỂM** |

## 6. Tự kiểm tra khi sửa file này
Chạy từ gốc repo với biến môi trường ghi ở đầu mỗi script.
1. `node tools/qa/outfits-cart.cjs chromium 375 n1,n2`: thêm cả bộ a thì `/cart.js` có đúng 4 biến thể, mỗi món 1; mỗi ca bấm đôi đúng 1 POST.
2. `node tools/qa/outfits-errors.cjs chromium 375 n3`: sau lỗi, 5 giây có 0 POST mới; bấm lại thì thêm được.
3. Cùng script, ca `t8all`: thấy câu của Shopify, câu "Some items may already be in your cart." và link tới giỏ; số trên biểu tượng khớp `/cart.js`. Ca `t8one`: chỉ có câu của Shopify.
4. `node tools/qa/outfits-resilience.cjs chromium 375 n5`: chặn từng file vẫn mua được; 0 nút "Add" nhìn thấy mà bấm không chạy.
5. Tìm `innerHTML`, `.style`, `querySelector('.` trong file: 0 kết quả.
6. Từ `tools/`: `node qa/js-size.cjs ../assets/product-set.js`: khoảng 1.839 B gzip. Số này để so sánh, không phải trần.

Cập nhật tài liệu này khi: đổi móc `data-*`, đổi chữ ký hay kết quả của `productCardQuickAdd.add()`, thêm nơi gọi, hoặc trả xong nợ kiểm ở mục 5.

## Câu hỏi mở
- Nguồn không ghi vì sao chọn listener ở `document` thay cho custom element (quy ước chung ở `CLAUDE.md` §7). Chú thích trong file chỉ nêu lợi ích. Cần lead xác nhận.
- Câu lỗi hiện ở cả notice và form khi đổi tab rồi quay lại (mục 2.5): giữ hay sửa, chờ nghe thử bằng NVDA/VoiceOver.
