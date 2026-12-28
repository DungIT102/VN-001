# product-set.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-set.js`
Liên quan: [outfit-set-liquid.md](outfit-set-liquid.md) · [outfit-set-js.md](outfit-set-js.md) · [outfits-liquid.md](outfits-liquid.md) · [product-card-js.md](product-card-js.md) · [cart-drawer-js.md](cart-drawer-js.md) · [cart-drawer-update-js.md](cart-drawer-update-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md`, `docs/plans/home-upgrade-10.md` · task `docs/tasks/home-h3.md`, `docs/tasks/home-upgrade-10.md`

Module này gửi `form[data-product-set]` mà không rời trang. Form đó nay do snippet `outfit-set` in; snippet cũ `product-set.liquid` đã bị xóa ở PRD-37, còn file JS này không đổi. Nó cũng giữ giá của mỗi món khớp với ô chọn và báo kết quả. Viết tay. Đây **không** phải custom element: mọi listener nằm ở `document` hoặc `window`.

Markup hiện tại chỉ có một nút thêm cả bộ. Code thêm từng món vẫn còn trong file nhưng không có gì gọi tới (mục 7).

**Trách nhiệm duy nhất:** hành vi của `form[data-product-set]`. File không tự gọi `fetch`. Việc gửi và việc "sau khi thêm thì làm gì" thuộc về `window.productCardQuickAdd.add()` trong `product-card.js`.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- Các thứ file dựa vào, đổi là gãy mà không báo lỗi: móc `data-*` ở mục 1; `window.productCardQuickAdd.drawer()` và `.add()`; ba kết quả `drawer`, `stay`, `leave`; `id` dạng `shopify-section-…` mà Shopify đặt cho section.
- **Bẫy:** section render `outfit-set` phải tự in thẻ script của `product-card.js`, `product-set.js` và `outfit-set.js`. Thiếu `product-card.js` thì form vẫn mua được nhưng chuyển sang trang giỏ.
- Nơi nạp hiện tại: chỉ `sections/outfits.liquid`, khi HTML các bộ có chuỗi `data-product-set`. `product-card.js` nạp bằng thẻ `defer`, hai file kia bằng `type="module"`.

```
sections/outfits.liquid ─ blocks/_outfit.liquid ─ snippets/outfit-set.liquid
   │ in <script>, p[data-product-set-notice]          │ in <outfit-set> và form[data-product-set]
   ▼                                                  ▼
outfit-set.js (chọn khung, không thêm giỏ)      product-set.js
                                                      │ add(url, FormData, opener, beforeOpen)
                                                      ▼
                                    product-card.js (window.productCardQuickAdd)
                                                      │ POST /cart/add.js, setting "sau khi thêm"
                                                      ▼
                                    cart-drawer ──► 'drawer' | 'stay' | 'leave' ──► câu báo
```

## 1. Giao diện công khai
Hợp đồng DOM theo `outfit-set.liquid` hiện tại:

```
outfit-set.sn-outfit-set
  form#OutfitSetForm-<prefix> [data-product-set][data-set-name][data-text-adding|added|failed|partial]
    .sn-outfit-set__stage > div [data-set-item]        (mỗi món một khung: giá, select hoặc input ẩn)
    .sn-outfit-set__tabs [data-outfit-tabs]            (từ 2 khung; việc của outfit-set.js)
    nút type="submit" · p[role=status][data-set-status] · template[data-set-cart-link]
```

| Móc đọc vào | Ở đâu | Ý nghĩa |
|---|---|---|
| `data-product-set` | form | Dấu nhận biết form |
| `data-set-name` | form | Tên bộ, ghép vào câu báo ở vùng báo của section |
| `data-text-adding`, `data-text-added`, `data-text-failed`, `data-text-partial` | form | Bốn câu đã dịch |
| `data-set-item` | khung của từng món | Phạm vi một món |
| `name="items[n][id]"`, `name="items[n][quantity]"` | khung món gửi được | Dữ liệu gửi; số `[id]` là số món. Món hết hàng hoặc chỉ có link không có hai trường này |
| `data-set-add-one` | **hiện không markup nào in** | Nhánh thêm riêng một món (mục 7) |
| `data-set-status` | cuối form | Vùng báo của form (`role="status"`) |
| `template[data-set-cart-link]` | trong form, chỉ khi gửi từ 2 món | Link tới giỏ, được chép ra khi cần |
| `data-price`, `data-compare-price`, `data-unit-price` | từng `option` | Giá đã định dạng |
| `data-set-price-current`, `data-set-sale-label` | dòng giá | Nơi ghi giá, nhãn giá giảm |
| `data-set-price-compare` và `data-set-price-compare-value` | dòng giá | Hộp giá cũ và chữ bên trong |
| `data-set-price-unit` và `data-set-price-unit-value` | dòng giá | Hộp đơn giá và chữ bên trong |
| `data-product-set-notice`, `data-text-named` | section | Vùng báo khi form đang bị ẩn; mẫu câu có `[set]` và `[message]` |

| Trạng thái ghi ra | Ở đâu | Khi nào |
|---|---|---|
| `data-ready` | form | Có ngăn giỏ dùng được. CSS của `outfit-set` hiện không đọc thuộc tính này |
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
- **Ưu điểm:** vẫn mua được khi chặn từng file JS (N5 ĐẠT: Chromium 375, WebKit 1440; đo với markup cũ, mục 5).
- **Nhược điểm:** khách rời sang trang giỏ, không có câu báo tại chỗ.

### 2.3 `aria-disabled` thay cho `disabled`
- **Vấn đề:** nút bị `disabled` mất focus, người dùng bàn phím bị đưa về đầu trang.
- **Giải pháp:** đặt `aria-disabled="true"`; lần bấm lặp bị bỏ qua nhờ `runs.has(form)`.
- **Ưu điểm:** bấm đôi chỉ gửi 1 request và focus ở nguyên nút.
- **Nhược điểm:** trình duyệt không tự làm mờ nút, CSS của snippet phải vẽ trạng thái bận (`.sn-outfit-set__submit[data-loading]`).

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
`openerFor()` chọn phần tử mà ngăn giỏ sẽ trả focus khi đóng. Markup hiện tại (`outfits`, `_outfit`, `outfit-set`) không đặt form trong `<dialog>`, nên chỉ nhánh "nút vừa bấm" đang chạy. Form trong hộp thoại: nút có `command="show-modal"` đã mở hộp thoại đó. **Bẫy:** nút đóng cũng có `commandfor`, nên phải lọc cả `command`. Form ngoài hộp thoại: nút vừa bấm.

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

Listener `click` cho `[data-set-add-one]` dựng `FormData` mới, chỉ có `items[0][id]` và `items[0][quantity]`. Nhánh này hiện không chạy (mục 7).

## 4. Vòng đời trong theme editor
`shopify:section:load` gọi `prepareForms()`: đặt lại `data-ready` và đồng bộ giá. Đã kiểm bằng thay markup 3 lần (1 lần bấm = 1 POST). **Theme editor thật CHƯA KIỂM** (nợ E27).

## 5. Byte và kết quả kiểm
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 9.978 B | `wc -c` trên bản làm việc Windows, 2026-12-28 |
| Minified | 4.766 B | `node tools/qa/js-size.cjs assets/product-set.js`, 2026-12-28 |
| Minified + gzip | 1.839 B | cùng lệnh; script coi file là "classic" vì không có `import`/`export` |
| `product-card.js` tải kèm, minified + gzip | 1.960 B | cùng lệnh, 2026-12-28 |

Bảng kết quả dưới đây đo ở `home-h3` (PRD cũ), **với markup `product-set.liquid` đã xóa**. Chưa chạy lại với `outfit-set`; các ca "từng món" không còn áp dụng.

| Hạng mục | Kết quả |
|---|---|
| Thêm cả bộ, từng món, giá theo ô chọn (N1) | ĐẠT: Chromium 375, WebKit 375 và 1440, Firefox 1440 |
| Bấm đôi, đổi ô, đổi tab khi đang gửi (N2) | ĐẠT: Chromium 375, WebKit 1440 |
| 429 giả lập, 500, mất mạng, 422 thật (N3) | ĐẠT: Chromium 375, WebKit 1440 |
| Năm setting "sau khi thêm", trang giỏ (N4) | ĐẠT: Chromium 1440. WebKit: bấm chuột rồi Esc thì focus ở `main`, lỗi có sẵn của `cart-drawer.js` |
| Rời trang rồi quay lại (N6) | ĐẠT bằng giả lập. **BFCache thật CHƯA KIỂM** (Playwright không có) |
| NVDA, VoiceOver, iPhone, theme editor thật | **CHƯA KIỂM** |

## 6. Tự kiểm tra khi sửa file này
Các script `tools/qa/outfits-*.cjs` viết cho markup cũ; `outfits-errors.cjs` và `outfits-resilience.cjs` còn tìm `[data-set-add-one]`. Đừng coi kết quả của chúng là đúng trước khi cập nhật. Kiểm tay trên trang có section `outfits`:
1. Bộ có N món mua được (N từ 2 trở lên), bấm nút thêm: đúng 1 POST `/cart/add.js`, `/cart.js` có đúng N biến thể, mỗi món 1.
2. Bấm đôi: vẫn đúng 1 POST, focus ở nguyên nút.
3. Đổi ô chọn: giá trong khung đó khớp `data-price` của `option` đã chọn.
4. Gây lỗi 422 khi gửi từ 2 món: thấy câu của Shopify, câu "Some items may already be in your cart." và link tới giỏ; số trên biểu tượng khớp `/cart.js`.
5. Chặn `product-card.js`: bấm nút thêm thì tới trang giỏ, các món đã ở trong giỏ.
6. Tìm `innerHTML`, `.style`, `querySelector('.` trong file: 0 kết quả.
7. `node tools/qa/js-size.cjs assets/product-set.js`: khoảng 1.839 B gzip. Số này để so sánh, không phải trần.

Cập nhật tài liệu này khi: đổi móc `data-*`, đổi chữ ký hay kết quả của `productCardQuickAdd.add()`, thêm nơi gọi, hoặc trả xong nợ kiểm ở mục 5.

## 7. Nợ sau PRD-37
| Nợ | Hiện trạng | Hậu quả |
|---|---|---|
| Nhánh thêm từng món | `ADD_ONE = '[data-set-add-one]'`, listener `click` và phần `ADD_ONE` trong `setBusy()` còn trong file; không snippet, section hay block nào in thuộc tính này | Code chết được tải về. **Đừng** in lại thuộc tính mà chưa kiểm: nhánh này chưa chạy lần nào với `outfit-set` |
| Chú thích đầu file JS | Còn ghi `snippets/product-set.liquid` và "one row", "the "Add" button of a row" | Người đọc code đi tìm file không còn |
| Script QA `outfits-*.cjs` | Còn theo markup cũ (mục 6) | Không dùng để nghiệm thu được |

## Câu hỏi mở
- Nhánh thêm từng món: xóa hay giữ để dùng lại? Cần chủ dự án quyết.
- [product-set-liquid.md](product-set-liquid.md) mô tả snippet đã xóa: xóa hay đánh dấu lịch sử? Cần lead quyết.
- Nguồn không ghi vì sao chọn listener ở `document` thay cho custom element (quy ước chung ở `CLAUDE.md` §7). Chú thích trong file chỉ nêu lợi ích. Cần lead xác nhận.
- Câu lỗi hiện ở cả notice và form khi đổi tab rồi quay lại (mục 2.5): giữ hay sửa, chờ nghe thử bằng NVDA/VoiceOver.
