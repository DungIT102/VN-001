# look-view.js — lý do, giải pháp, ưu nhược điểm

File: `assets/look-view.js`
Liên quan: [shoppable-gallery-js.md](shoppable-gallery-js.md) · [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [_gallery-image-liquid.md](_gallery-image-liquid.md) · [product-form-js.md](product-form-js.md) · [quick-view-js.md](quick-view-js.md) · [video-player-js.md](video-player-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 10 · task `docs/tasks/home-upgrade-10.md` (Task.09)

Module điều khiển **hộp xem bộ** của một `<shoppable-gallery>`: ảnh hoặc video bên trái, ảnh nhỏ các sản phẩm và cột mua hàng bên phải. Nó chỉ được tải khi khách bấm vào một bộ lần đầu. Viết tay. Đây không phải custom element.

**Trách nhiệm duy nhất:** nội dung và trạng thái của hộp xem bộ. Chọn biến thể và thêm giỏ là việc của `product-form.js`.

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- Các thứ file dựa vào, đổi một phía thì gãy:
  - markup của `sections/shoppable-gallery.liquid` (hộp thoại, `data-look-slot`, `data-look-product-content`, `data-look-status`) và của `blocks/_gallery-image.liquid` (`template[data-look-template]`);
  - `[id^="QuickViewTitle-"]` trong `sections/quick-view.liquid`: **phần tử cha** của tiêu đề này được lấy làm cả cột sản phẩm;
  - bốn hàm `fetchHtml`, `productSectionUrl`, `installStyle`, `bindProductForm` của `product-form.js`;
  - thuộc tính `data-loading` trên nút `[name="add"]`.

```
shoppable-gallery.js ──import() khi bấm lần đầu──► look-view.js
                                                     │ import: product-form.js, product-card.js, video-player.js
                                                     │ fetch <url sản phẩm>?section_id=quick-view
                                                     ▼
                                     <dialog> của section (overlay-dialog)
```

## 1. Giao diện công khai
| Tên | Kiểu | Ý nghĩa |
|---|---|---|
| `createLookView(root)` | export | `root` là `<shoppable-gallery>`; trả về đối tượng `LookView` |
| `open(link, detail)` | phương thức | `link` là `[data-look-open]` đã bấm; `detail` là `event.detail` (0 = mở bằng bàn phím) |
| `destroy()` | phương thức | Gỡ listener, ngắt `MutationObserver`, hủy request, đóng hộp |

Người gọi duy nhất: `openLook()` trong `shoppable-gallery.js`.

| Thuộc tính đọc trên `root` | Dùng để |
|---|---|
| `data-product-form-src` | `import()` `product-form.js` |
| `data-product-card-src` | `import()` `product-card.js` khi chưa có `window.productCardQuickAdd`. Thiếu thuộc tính thì lấy file cạnh `product-form.js` |
| `data-video-player-src` | `import()` `video-player.js` khi bộ có video |

| Móc trong hộp | Ý nghĩa |
|---|---|
| `data-look-slot="media"` / `"thumbs"` | Chỗ đổ ảnh/video và hàng ảnh nhỏ |
| `data-look-product-content` | Cột sản phẩm |
| `data-look-status` | Vùng `role="status"`; câu chữ lấy từ `data-loading`, `data-error`, `data-adding`, `data-added`, `data-failed`, `data-position` |
| `data-look-step="-1"` / `"1"` | Nút sang bộ trước, bộ sau |
| `data-look-product` + `data-product-url` + `aria-current` | Nút ảnh nhỏ của từng sản phẩm |

Hằng số trong file: `SECTION_ID = 'quick-view'`, `POSITION_MS = 3000` (câu "Look x of n" tự xóa sau 3 giây vì vùng này là một khung nhìn thấy được khi có chữ).

## 2. Quyết định

### 2.1 Mở hộp ngay, sản phẩm về sau
- **Vấn đề:** chờ mạng rồi mới mở thì cú bấm trông như không ăn.
- **Giải pháp:** `showLook()` chép `template` của bộ (ảnh, video, ảnh nhỏ) rồi gọi `showModal()`. Cột sản phẩm được tải sau; vùng status nói "đang tải".
- **Ưu điểm:** task đo hộp hiện sau 72 ms ở CPU ×4 (trang tĩnh, Task.09). Trước khi bấm: 0 request `look-view.js`, video, ảnh hộp (09-P1).
- **Nhược điểm:** cột sản phẩm trống một lúc; CSS của section phải chừa sẵn chiều cao.

### 2.2 Cột sản phẩm lấy từ section `quick-view`
- **Vấn đề:** hộp cần chọn biến thể, giá, số lượng, thêm giỏ. Viết lại thì có hai bản phải giữ cho khớp.
- **Giải pháp:** tải `productSectionUrl(url, 'quick-view')`, đọc bằng `DOMParser`, chỉ `importNode` phần tử cha của tiêu đề. Phần ảnh của quick view **không vào trang** nên không bị tải. `installStyle()` mang CSS của section theo.
- **Ưu điểm:** dùng lại toàn bộ hành vi của `product-form.js`.
- **Nhược điểm:** thêm một request mỗi khi đổi sản phẩm; phụ thuộc cấu trúc của `quick-view.liquid`; hộp có thêm số lượng, "Buy it now", "View details" mà video mẫu không có (mặc định H6: giữ).
- Cách khác: nguồn không ghi phương án nào khác đã cân nhắc.

### 2.3 Thêm tiền tố cho `id`
- **Vấn đề:** trang có thể đang giữ một hộp xem nhanh của **cùng** sản phẩm, nên `id` trùng.
- **Giải pháp:** `prefixIds()` thêm `<id hộp>-` vào `id` và vào các thuộc tính trỏ tới id: `for`, `form`, `aria-labelledby`, `aria-describedby`, `aria-controls`.
- **Bẫy:** phải đọc bằng `getAttribute('id')`. Trên `<form>`, `node.id` trả về ô `<input name="id">` chứ không phải chuỗi.
- **Nhược điểm:** section `quick-view` sau này dùng thêm một thuộc tính trỏ id khác (ví dụ `list`) thì phải thêm vào `ID_REFERENCES`.

### 2.4 Hỏng thì đi tới trang sản phẩm
| Chỗ hỏng | Kết quả |
|---|---|
| Không `import()` được `look-view.js` | `shoppable-gallery.js` chuyển tới `href` của link |
| Không `import()` được `product-form.js`, tải HTML lỗi, hoặc không thấy tiêu đề | `location.assign(url)` |
| `data-product-url` khác origin | `location.assign` tới link của bộ |
| Không `import()` được `product-card.js` | Bỏ qua; form gửi thường tới `/cart` |
| Không `import()` được `video-player.js` | Video giữ bộ điều khiển gốc của trình duyệt |

- **Được:** khách luôn còn đường mua. **Mất:** bị đưa khỏi trang chủ, không có câu giải thích.

### 2.5 Chỉ lựa chọn cuối cùng được hiện
Mỗi lần `showProduct()` tạo một `AbortController` mới và hủy cái cũ. Việc này vừa bỏ phản hồi đến muộn, vừa gỡ listener của form cũ (`bindProductForm` nhận `signal`). Cột được xóa **trước** khi tải, để không còn nút "Add to cart" cũ nằm dưới lựa chọn mới.

### 2.6 Đang thêm giỏ thì cú bấm đổi phải chờ
- **Vấn đề:** đổi sản phẩm giữa chừng sẽ cắt mối nối đang báo kết quả thêm giỏ.
- **Giải pháp:** nếu `[name="add"][data-loading]` còn, `onClick()` cất cú bấm cuối vào `this.waiting`. `MutationObserver` thấy `data-loading` mất thì `afterAdd()` chạy nó. Thêm **thất bại** thì không tự chuyển: câu lỗi ở lại. Thêm thành công mà vẫn phải chuyển thì câu "added" được đọc gộp với vị trí mới.
- **Ưu điểm:** task đo 57 ca, 0 ca lỗi (`check-adding`, ba engine, trang tĩnh).
- **Nhược điểm (nợ đã ghi):** đóng hộp rồi request mới lỗi thì không có câu báo; sửa được cần đổi `product-form.js`.

### 2.7 Focus và nút ở hai đầu
- Nút lên/xuống dùng `aria-disabled`, không dùng `disabled`, để giữ focus.
- Đóng hộp: focus về link đã bấm. Nếu trong hộp khách dùng chuột thì gọi `focus({ focusVisible: false })`, nên không hiện vòng focus.
- `onClose()` bỏ qua khi hộp đã được mở lại trước khi sự kiện `close` tới.

### 2.8 `cloneNode` thay cho `importNode`
`template.content.cloneNode(true)` được dùng vì WebKit có thể không nâng cấp `<video-player>` trong phần tử chép bằng `importNode`. **Lưu ý:** trong hộp thật lỗi này không tái hiện được, vì trang luôn đã gọi `customElements.define` trước. Đây là sửa phòng ngừa (task, lượt cuối 2026-12-28).

## 3. Video
`stopVideos()` không chỉ `pause()`: nó gỡ `source`, `src` rồi `load()` để ngừng tải. Ảnh bìa (`poster`) vẫn còn trong lúc hộp đóng.

## 4. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe 0, focus vào và về, Esc đóng | ĐẠT | 10-A1, theme dev, Chromium, 1440 và 375 |
| Video trong hộp dừng được bằng phím; reduced motion không tự phát | ĐẠT | 10-A1 |
| Đổi bộ đọc "Look 2 of 4" một lần | ĐẠT | 09-A1, trang tĩnh |
| `video-caption` của bộ 2; xem bộ 3 và 4 | **CHƯA KIỂM** | 10-A1 |
| NVDA, VoiceOver, Safari thật, thiết bị cảm ứng thật | CHỜ NGƯỜI | |

## 5. Byte và kết quả kiểm
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 10.057 B | `tools/qa/js-size.cjs`, commit 7b7afcb4, 2026-12-28 |
| Minified | 5.256 B | cùng lệnh |
| Minified + gzip | 1.970 B | cùng lệnh |

Trên cửa hàng (theme dev, Chromium 1440): `gallery-cart.cjs` các ca `add`, `addkey`, `err`, `ids`, `nomodule` ĐẠT (10-N4). WebKit còn 2 FAIL trên trang thử do file webm, không do code.

## 6. Tự kiểm tra khi sửa file này
1. `node tools/qa/gallery-cart.cjs chromium 1440 add,addkey` (đặt `QA_PATH`, `QA_BASE` theo đầu file script): giỏ có đúng biến thể đã chọn, số lượng đúng, hộp đóng, focus về ảnh đã bấm.
2. Cùng script, ca `ids`: 0 `id` trùng trước và sau khi mở.
3. Cùng script, ca `nomodule` (chặn `look-view.js`): bấm ảnh thì tới trang sản phẩm.
4. Mạng chậm 1,5 giây, bấm 5 ảnh nhỏ liên tiếp: chỉ sản phẩm bấm cuối được hiện.
5. Ở bộ đầu, nút "lên" có `aria-disabled="true"` và vẫn nhận focus.
6. Đóng hộp khi video đang chạy: video dừng, 0 request video mới.

Cập nhật tài liệu này khi: đổi markup hộp hoặc `template`, đổi cấu trúc `quick-view.liquid`, đổi export của `product-form.js`, hoặc trả xong nợ ở mục 2.6.

## Câu hỏi mở
- `stopVideos` và `loadQuickAdd` bị ghi là trùng lặp cần refactor (task, Task.09). File nào sẽ giữ bản chung?
