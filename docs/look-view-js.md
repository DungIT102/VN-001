# look-view.js — lý do, giải pháp, ưu nhược điểm

File: `assets/look-view.js`
Liên quan: [shoppable-gallery-js.md](shoppable-gallery-js.md) · [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [_gallery-image-liquid.md](_gallery-image-liquid.md) · [look-product-liquid.md](look-product-liquid.md) · [product-form-js.md](product-form-js.md) · [quick-view-js.md](quick-view-js.md) · [quick-view-liquid.md](quick-view-liquid.md) · [video-player-js.md](video-player-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 10 · task `docs/tasks/home-feedback-2.md`, `docs/tasks/home-feedback-3.md`

Module điều khiển **hộp xem bộ** của một `<shoppable-gallery>`: ảnh hoặc video của bộ, ảnh nhỏ các sản phẩm và cột mua hàng. Nó chỉ được tải khi khách bấm vào một bộ lần đầu. Viết tay. Đây không phải custom element.

**Trách nhiệm duy nhất:** nội dung và trạng thái của hộp xem bộ. Thêm giỏ là việc của `product-form.js`; riêng ô chọn biến thể của cột điện thoại được xử lý ở đây (mục 2.10).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- Các thứ file dựa vào, đổi một phía thì gãy:
  - markup của `sections/shoppable-gallery.liquid` (hộp thoại, `data-look-slot`, `data-look-product-content`, `data-look-status`) và của `blocks/_gallery-image.liquid` (`template[data-look-template]`);
  - `sections/quick-view.liquid`: `[id^="QuickViewTitle-"]` (**phần tử cha** của nó là cả cột), `[data-quantity-field]`, `[data-quantity-input]`, `[name="return_to"]`, `[data-quick-view-details]`;
  - `sections/look-product.liquid`: `[data-look-product-info]`, `[data-look-variant]`;
  - bốn hàm `fetchHtml`, `productSectionUrl`, `installStyle`, `bindProductForm` của `product-form.js`;
  - thuộc tính `data-loading` trên nút `[name="add"]`;
  - mốc 48em phải khớp CSS của hộp (`WIDE_QUERY`).

```
shoppable-gallery.js ──import() khi bấm lần đầu──► look-view.js
                                                     │ import: product-form.js, product-card.js, video-player.js
                                                     │ fetch ?section_id=quick-view    (từ 48em)
                                                     │ fetch ?section_id=look-product  (dưới 48em)
                                                     ▼
                                     <dialog> của section (overlay-dialog)
```

## 1. Giao diện công khai
| Tên | Kiểu | Ý nghĩa |
|---|---|---|
| `createLookView(root)` | export | `root` là `<shoppable-gallery>`; trả về đối tượng `LookView` |
| `open(link, detail)` | phương thức | `link` là `[data-look-open]` đã bấm; `detail` là `event.detail` (0 = mở bằng bàn phím) |
| `destroy()` | phương thức | Gỡ listener, ngắt `MutationObserver`, hủy request, đóng hộp |

Người gọi: `shoppable-gallery.js`.

| Thuộc tính đọc trên `root` | Dùng để |
|---|---|
| `data-product-form-src` | `import()` `product-form.js` |
| `data-product-card-src` | `import()` `product-card.js` khi chưa có `window.productCardQuickAdd`. Thiếu thuộc tính thì lấy file cạnh `product-form.js` |
| `data-video-player-src` | `import()` `video-player.js` khi bộ có video |

| Móc trong hộp | Ý nghĩa |
|---|---|
| `data-look-slot="media"` / `"thumbs"` | Chỗ đổ ảnh/video và hàng ảnh nhỏ |
| `data-look-product-content` | Cột sản phẩm; file đặt `aria-busy`, `tabindex="-1"` lên đây |
| `data-look-status` | Vùng `role="status"`; câu chữ lấy từ `data-loading`, `data-error`, `data-adding`, `data-added`, `data-failed`, `data-position`. File đặt thêm `aria-atomic="false"` |
| `data-look-step="-1"` / `"1"` | Nút sang bộ trước, bộ sau |
| `data-look-product` + `data-product-url` + `aria-current` | Nút ảnh nhỏ của từng sản phẩm |
| `data-look-product-info`, `select[data-look-variant]` | Cột và ô chọn của `look-product` |

| Hằng số | Giá trị |
|---|---|
| `SECTION_ID`, `PHONE_SECTION_ID` | `'quick-view'`, `'look-product'` |
| `WIDE_QUERY` | `(min-width: 48em)` |
| `FOCUS_FALLBACKS` | ô chọn, radio đang chọn, nút `add`, link (theo thứ tự) |
| `LEFT_OUT` | phần bỏ khỏi cột `quick-view`: số lượng, "Buy it now", "View details" |
| `POSITION_MS` | 3000 (câu "Look x of n" tự xóa vì vùng này là khung nhìn thấy được khi có chữ) |

## 2. Quyết định

### 2.1 Mở hộp ngay, sản phẩm về sau
- **Vấn đề:** chờ mạng rồi mới mở thì cú bấm trông như không ăn.
- **Giải pháp:** `showLook()` chép `template` của bộ (ảnh, video, ảnh nhỏ) rồi gọi `showModal()`. Cột sản phẩm được tải sau; vùng status nói "đang tải".
- **Ưu điểm:** hộp hiện ngay; trước khi bấm không tải `look-view.js`, video hay ảnh của hộp.
- **Nhược điểm:** cột sản phẩm trống một lúc; CSS của section phải chừa sẵn chiều cao.
- Danh sách bộ để lên/xuống chỉ gồm `[data-look]` **có** `[data-look-template]`, tức bộ mở cửa sổ: từ 2 sản phẩm, hoặc đúng 1 sản phẩm **có video** (`home-feedback-4`). Cả hai đều tính vào "Look x of n". Bộ 1 sản phẩm không video là link thường, không tính.
- Bộ 1 sản phẩm có video không có ảnh nhỏ sản phẩm: `showLook()` lấy sản phẩm từ `href` của `[data-look-open]`. Lý do mở cửa sổ (quyết định người dùng 28-12, phương án B): cửa sổ là chỗ duy nhất khách xem và dừng được video. **Mất:** bấm vào bộ đó không đi thẳng tới trang sản phẩm nữa.

### 2.2 Cột sản phẩm: hai section theo bề rộng
- **Vấn đề:** hộp cần chọn biến thể, giá, thêm giỏ. Trên điện thoại, góp ý vòng 3 yêu cầu chỉ hiện thông tin gọn như hình mẫu.
- **Giải pháp:** từ 48em tải `quick-view`, `DOMParser` đọc, lấy phần tử cha của tiêu đề, `trimColumn()` bỏ phần thừa rồi `importNode`. Dưới 48em tải `look-product` và lấy `[data-look-product-info]`. Phần ảnh của quick view không vào trang nên không bị tải. `installStyle()` mang CSS theo.
- **Ưu điểm:** dùng lại hành vi của `product-form.js`; điện thoại có cột riêng gọn.
- **Nhược điểm:** thêm một request mỗi lần đổi sản phẩm; hai markup phải giữ khớp; điện thoại không có ô màu.
- **Cách khác:** in sẵn ô chọn vào HTML trang chủ, loại vì làm trang nặng.

**`trimColumn()`** (chỉ cột `quick-view`): góp ý vòng 2 là cửa sổ bộ chỉ có "Add to cart". Nó bỏ số lượng, "Buy it now", "View details" **trước khi** cột vào trang, và lặp lại mỗi lần đổi biến thể. Thay ô số lượng bằng input ẩn `quantity=1`. Quick view ở nơi khác không đổi. **Mất:** từ hộp không còn đường tới trang sản phẩm.

### 2.3 Thêm tiền tố cho `id`
- **Vấn đề:** trang có thể đang giữ một hộp xem nhanh của **cùng** sản phẩm, nên `id` trùng.
- **Giải pháp:** `prefixIds()` thêm `<id hộp>-` vào `id` và vào `for`, `form`, `aria-labelledby`, `aria-describedby`, `aria-controls`.
- **Bẫy:** phải đọc bằng `getAttribute('id')`. Trên `<form>`, `node.id` trả về ô `<input name="id">`.
- **Nhược điểm:** section sau này dùng thêm thuộc tính trỏ id khác (ví dụ `list`) thì phải thêm vào `ID_REFERENCES`.

### 2.4 Hỏng thì đi tới trang sản phẩm
| Chỗ hỏng | Kết quả |
|---|---|
| Không `import()` được `look-view.js` | `shoppable-gallery.js` chuyển tới `href` của link |
| Không `import()` được `product-form.js`, tải HTML lỗi, hoặc thiếu markup | `location.assign(url)` |
| `data-product-url` khác origin | `location.assign` tới link của bộ |
| Không `import()` được `product-card.js` | Bỏ qua; form gửi thường tới `/cart` |
| Không `import()` được `video-player.js` | Video giữ bộ điều khiển gốc |
| Tải **biến thể** khác lỗi (dưới 48em) | Ở lại hộp, trả về biến thể cũ, báo lỗi (mục 2.10) |

- **Được:** khách luôn còn đường mua. **Mất:** bị đưa khỏi trang chủ, không có câu giải thích.

### 2.5 Chỉ lựa chọn cuối cùng được hiện
Mỗi lần `showProduct()` tạo `AbortController` mới, hủy cái cũ (bỏ phản hồi muộn, gỡ listener form cũ) và gọi `cancelVariant()`. Cột được xóa **trước** khi tải, để không còn nút "Add to cart" cũ dưới lựa chọn mới.

### 2.6 Đang thêm giỏ thì mọi thay đổi phải chờ
- **Vấn đề:** thay markup giữa chừng sẽ cắt mối nối đang báo kết quả thêm giỏ.
- **Giải pháp:** còn `[name="add"][data-loading]` thì ba thứ cùng chờ: cú bấm đổi (`this.waiting`, chỉ giữ cú cuối), phản hồi biến thể (`this.settle`), đổi bố cục (`redraw()`). `MutationObserver` thấy `data-loading` mất thì `afterAdd()` chạy lần lượt. Thêm **thất bại** thì không tự chuyển bộ hay sản phẩm: câu lỗi ở lại.
- **Ưu điểm:** kết quả thêm giỏ luôn được báo.
- **Nhược điểm (nợ đã ghi từ đợt trước):** đóng hộp rồi request mới lỗi thì không có câu báo.

### 2.7 Focus và nút ở hai đầu
- Nút lên/xuống dùng `aria-disabled`, không dùng `disabled`, để giữ focus.
- Đóng hộp: focus về link đã bấm; nếu khách dùng chuột thì `focus({ focusVisible: false })`.
- `onClose()` bỏ qua khi hộp đã được mở lại trước khi sự kiện `close` tới.

### 2.8 `cloneNode` thay cho `importNode`
`template.content.cloneNode(true)` được dùng vì WebKit có thể không nâng cấp `<video-player>` trong phần tử chép bằng `importNode`. **Lưu ý:** lỗi này không tái hiện được trong hộp thật; đây là sửa phòng ngừa.

### 2.9 Giữ focus khi thay markup
- **Vấn đề:** xóa cột đang có focus thì focus rơi về `body`, ra ngoài hộp.
- **Giải pháp:** `focusedControl()` nhớ điều khiển đang focus bằng `id`, hoặc link, hoặc nút `add`. `holdFocus()` cho chính cột `tabindex="-1"` và focus nó trong lúc trống. `refocus()` tìm bản tương ứng (bỏ `:disabled`), không có thì theo `FOCUS_FALLBACKS`. Nếu khách đã chuyển chỗ khác thì không kéo về.
- **Bẫy:** chỉ gỡ `tabindex` khi cột không còn được focus.
- **Nợ:** sản phẩm một biến thể **đã hết hàng** không có điều khiển nào để nhận, focus ở lại cột trống tên.

### 2.10 Ô chọn của cột điện thoại
- **Vấn đề:** ô chọn mọi biến thể không phải radio theo tùy chọn, nên không đi qua `bindProductForm`.
- **Giải pháp:** `changeVariant()` làm theo thứ tự:
  1. Ghi ngay `id` vào form trong cùng sự kiện, để bấm "Add to cart" liền sau vẫn đúng biến thể.
  2. Hủy request cũ; đặt `aria-busy="true"` (CSS giấu giá cũ); báo "loading", không báo lặp và không đè "adding".
  3. Tải `look-product` với `variant=`; `swapVariant()` thay cột và giữ focus.
- Lỗi mạng hoặc thiếu markup: `restoreVariant()` đưa ô và `id` về `option` có `defaultSelected` (đúng biến thể có giá đang hiện). Đang có câu "failed" thì giữ nguyên; đang có "added" thì **nối thêm** câu lỗi.
- `aria-atomic="false"` để khi nối thêm, trình đọc chỉ đọc phần mới, không đọc lại "Added". Đây là chỗ dựa **chưa nghe thử**: NVDA/VoiceOver là CHỜ NGƯỜI.
- **Được:** không bao giờ hiện giá của biến thể này với `id` của biến thể khác. **Mất:** có một khoảng giá trống khi chờ; logic riêng song song với `product-form.js`.
- **Cách khác:** gộp cấu trúc `answer` vào `bindProductForm`: chấp nhận không làm (lead, sau rà JS).

### 2.11 Qua mốc 48em khi đang mở
`matchMedia(WIDE_QUERY)` đổi thì `redraw()` tải lại cùng sản phẩm bằng bố cục kia, lấy `variant` từ input `id` để giữ biến thể. Chờ nếu đang thêm giỏ. **Chấp nhận:** xoay máy khi ô màu của `quick-view` đang chờ thì về biến thể trước.

## 3. Video
`stopVideos()` không chỉ `pause()`: nó gỡ `source`, `src` rồi `load()` để ngừng tải. `poster` vẫn còn trong lúc hộp đóng.

## 4. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe 0, "Loading…" và "Added to cart" đọc đúng một lần, focus không rơi (Q1–Q4, Q7) | ĐẠT | a11y-auditor, theme dev, Chromium 375 và 1440, Firefox và WebKit 375, 320×568, chữ 200 % |
| Ô chọn cắt giá trị (Q6) | Lượt đó KHÔNG ĐẠT, đã sửa bằng CSS; xem [look-product-liquid.md](look-product-liquid.md) mục 6 |
| Đổi ô chọn, lỗi tải, giữ focus (N1–N3, J1–J7, A2; G1–G3) | ĐẠT | js-builder, trang tĩnh, ba engine; code-reviewer rà G1–G3 ĐẠT |
| Qua mốc 48em khi đang mở; sản phẩm hết hàng, chỉ có link | **CHƯA KIỂM** trên cửa hàng ở lượt a11y | |
| NVDA, VoiceOver (kể cả G2) | CHỜ NGƯỜI | |

## 5. Byte và kết quả kiểm
| Đo | Giá trị | Ghi chú |
|---|---|---|
| Minified + gzip | 2.966 B | Sau sửa G1–G3 (trước Task.03: 2.114 B; sau Task.03: 2.783 B). Sau đó chỉ dời một chú thích |
| Raw, minified | chưa đo lại | |

`tools/qa/home-feedback-3.cjs` trên theme dev, sau K1–K4: FAIL=0 ở Chromium, Firefox, WebKit, 375 và 1440. Sau sửa V: Chromium 375 và 1440 FAIL=0.

## 6. Tự kiểm tra khi sửa file này
1. `node --check assets/look-view.js`: không lỗi.
2. `node tools/qa/home-feedback-3.cjs chromium 375` và `chromium 1440`: FAIL=0.
3. Dưới 48em: đổi ô chọn rồi bấm thêm ngay: giỏ có đúng biến thể, số lượng 1, một thông báo.
4. Mạng chậm, đổi ô chọn hai lần: chỉ biến thể cuối được hiện; chặn request: giá và ô chọn về biến thể cũ.
5. Đổi bề rộng qua 48em khi đang mở: đúng bố cục, giữ biến thể.
6. Từ 48em: cột không có ô số lượng, "Buy it now", "View details"; form có đúng một input `quantity` giá trị 1.
7. Bấm 5 ảnh nhỏ liên tiếp trên mạng chậm: chỉ sản phẩm cuối được hiện.
8. Đóng hộp khi video đang chạy: video dừng, focus về ảnh đã bấm.
9. `node tools/qa/home-feedback-4.cjs <engine> 375` (theme dev, ca "one" cần `templates/index.qa-hf4.json`): bộ 1 sản phẩm có video mở hộp, video tắt tiếng và có nút, không ảnh nhỏ, Esc trả focus; FAIL=0. Thiếu template thì script in CHƯA KIỂM.

Cập nhật tài liệu này khi: đổi markup hộp hoặc `template`, cấu trúc `quick-view.liquid` hoặc `look-product.liquid`, export của `product-form.js`, mốc 48em, hoặc trả xong nợ ở mục 2.6, 2.9.

## Câu hỏi mở
- `stopVideos` và `loadQuickAdd` bị ghi là trùng lặp cần refactor (đợt `home-upgrade-10`). File nào giữ bản chung?
- File này nay làm hai việc: điều khiển hộp và xử lý ô chọn biến thể của cột điện thoại. Có tách module không?
