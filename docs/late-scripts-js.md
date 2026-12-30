# late-scripts.js: lý do, giải pháp, ưu nhược điểm

File: `assets/late-scripts.js`
Liên quan: [late-script-liquid.md](late-script-liquid.md) · [theme-liquid.md](theme-liquid.md) · [product-card-js.md](product-card-js.md) · [product-set-js.md](product-set-js.md) · [collection-tabs-js.md](collection-tabs-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-feedback-5.md` · task `docs/tasks/home-feedback-5.md`

Đây là phần nạp JS hoãn của trang chủ. Nó được nhúng thẳng vào `<head>` (không tải file riêng), đọc các thẻ `<script type="text/late">` do [late-script-liquid.md](late-script-liquid.md) in, rồi chạy chúng sau khi trang đã tải. Trong lúc chờ, nó giữ lượt bấm sớm của khách và phát lại. Viết tay, không build. Trách nhiệm: chạy file hoãn đúng thứ tự và không làm mất lượt bấm.

## 0. Trước khi sửa tay
- Nguồn sự thật: code. Script thường, không `import`/`export` ở mức file, không tạo biến toàn cục (cả file là một hàm tự chạy).
- **Trần 15.000 byte** (kế hoạch: bộ lọc `inline_asset_content` chỉ nhận file dưới 15 KB). Ngày 2026-12-29 file là **14.985 byte raw** (`wc -c`), còn dư 15 byte. **Muốn thêm thì phải cắt trước.** gzip 2.440 byte (task).
- Đổi tên `data-*`, class hay tên file JS mà file này đọc thì không có lỗi nào hiện ra, lượt bấm chỉ không được giữ.
- Chỉ trang chủ, không trong theme editor ([theme-liquid.md](theme-liquid.md) mục 1l).

## 1. Vì sao hoãn
**Vấn đề.** Trang chủ có 11 file JS của các section. Chúng tranh băng thông và CPU với ảnh LCP (ảnh lớn nhất màn đầu). LCP mobile đo trước khi hoãn là 3.269 ms (mục 8), mục tiêu dự án là tối đa 2.500 ms.

**Giải pháp.** Thẻ ở các section dưới màn đầu in `type="text/late"`. Trình duyệt không biết loại này nên **không tải, không chạy**. File này chạy chúng sau.

**Ưu.** Đường tải đầu không còn 11 request. **Nhược.** Thêm một đoạn JS nhúng trong HTML trang chủ. Thao tác không được giữ phải chờ tới `load` (mục 7).

**Cách khác đã cân nhắc** (kế hoạch mục 0, chốt cách B):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A. Hoãn đơn giản (chỉ chạy sau `load`, không giữ gì) | ít code | bấm sớm mất tác dụng hoặc nhảy trang | Không: bản `LOADER=simple` của bộ thử trượt 124 ô |
| B. Hoãn và giữ lượt bấm | LCP như A, lượt bấm không mất | thêm JS nhúng, mạng chậm thì lượt bấm đầu phải chờ | Đã chọn |

**Vì sao không chỉ dùng `defer`?** Thẻ gốc đã là `defer` hoặc `type="module"`, tức "trước khi hoãn" chính là `defer`. Hai loại đó vẫn được tải trong lúc trang đang tải và chạy trước `DOMContentLoaded`, nên không nhường đường cho ảnh LCP. Số "trước" ở mục 8 là số của cách này.

## 2. Khi nào chạy
| Điều gì xảy ra | Kết quả |
|---|---|
| `window` báo `load` | `run()` |
| Khách bấm một thứ cần giữ (mục 3) | `runAfterFrame()`: chờ một khung hình rồi `run()`; kèm hẹn giờ `NO_FRAME_MS` = 300 vì tab nền không vẽ khung |
| `run()` chạy khi HTML chưa đọc xong | chờ `DOMContentLoaded` rồi mới thêm file |

Chờ một khung hình để nút kịp hiện trạng thái bận trước khi các file chạy.

**Bản trước còn chạy ở `pointerdown`, `touchstart`, `keydown`** (kế hoạch ghi vậy). Đã bỏ: chạm đầu kéo 11 file chạy chen trước `click`, làm lượt chạm chậm hơn. Code hiện không nghe ba sự kiện này.

**Thêm file** (`addScripts`):
1. Gom mọi thẻ `text/late` theo `src`, nên một `src` chỉ chạy một lần.
2. Bỏ `src` đã có thẻ gốc trên trang (section màn đầu đã in).
3. Mỗi `src` còn lại thành một `<script>` mới, `module` hoặc thường, `async = false`: chạy đúng thứ tự HTML, file lỗi không chặn file sau.

**File lỗi:** chờ `ERROR_GRACE_MS` = 300 ms rồi ghi vào `failed`. Nếu lượt bấm cuối là link `mailto`, `tel` hay tải xuống thì thêm lại đúng một lần (WebKit dừng cả file đang tải khi bấm link đó dù trang không đổi).

## 3. Giữ và phát lại
Ba bộ nghe đặt trên `window`, pha capture, nên chạy trước mọi listener của theme.

| Khách làm | Được giữ khi chưa sẵn sàng | Sẵn sàng khi | Coi là hỏng khi |
|---|---|---|---|
| Gửi `form[data-product-card-form]` hoặc `form[data-product-set]` | có | có `window.productCardQuickAdd`, `cart-drawer` đã định nghĩa (nếu trang có); form bộ: thêm `product-set.js` đã chạy | `product-card.js` lỗi; form bộ: thêm `product-set.js` lỗi |
| Bấm `a[data-quick-view]` từ 48em | có | như thẻ, và có `[data-quick-view-root]` | `product-card.js` lỗi, không có vỏ lẫn template, hoặc `outfit-set.js` lỗi khi chưa có vỏ |
| Bấm `[data-look-open]` | có | `shoppable-gallery` đã định nghĩa | `shoppable-gallery.js` lỗi |
| Bấm `[data-collection-tab]`, `[data-section-tabs] a`, `[data-outfit-tabs] a` | có | phần tử `collection-tabs`, `section-tabs`, `outfit-set` chứa nó có `data-upgraded` | file tương ứng lỗi |
| Đổi `[data-swatch-url]` (chọn màu) | có | có `window.productCardQuickAdd` | `product-card.js` lỗi |

Ba loại tab chờ `data-upgraded`, không chờ file về: chúng còn `import()` thêm một module, phát lại sớm là trình duyệt chuyển trang.

**Cách giữ.**
- Nút của form đang giữ có `data-loading`, `aria-disabled="true"`. Link đang giữ có `aria-busy="true"`. Gỡ **ngay trước** khi phát lại, vì `product-card.js` bỏ qua nút đang bận.
- Form bấm lại cùng nút (bộ: cùng form): nuốt lượt mới, chỉ gửi một lần.
- Click cùng khóa thì lượt sau thay lượt trước. Xem nhanh và xem bộ chung khóa `dialog`. Tab cùng nhóm: tab bấm sau cùng thắng.
- Không giữ click có Ctrl, Meta, Shift, Alt, nút chuột khác nút trái, hoặc đã `preventDefault`.

**Cách phát lại.** `tick()` chạy mỗi `CHECK_MS` = 50 ms; lượt nào sẵn sàng hoặc hỏng thì gửi, theo thứ tự giữ. Mỗi lượt còn có hẹn giờ riêng `HOLD_LIMIT_MS` = 5000 ms kể từ lúc bấm.
- Form: `requestSubmit(nút)`, giữ mã biến thể của nút.
- Link: `MouseEvent('click')` mới, giữ `detail`, `clientX`, `clientY` (`detail` 0 là bấm bằng phím). Bỏ lượt nếu link đã rời DOM; với hộp thoại, bỏ nếu khách đã sang ô nhập hoặc hộp thoại modal khác.
- Màu: bắn lại `change`.

**Đường lui.** Quá giờ hoặc file hỏng thì lượt vẫn được gửi. Lúc đó không còn listener của theme nên trình duyệt tự làm: form sang `/cart`, link chuyển trang. File về muộn không làm lại lượt đã gửi.

**Rời trang** (`beforeunload`, `pagehide`): bỏ mọi lượt đang giữ, trừ lượt chọn màu (lựa chọn vẫn còn trên màn hình). Link `mailto`, `tel`, tải xuống không tính là rời trang. Quay lại từ bfcache (`pageshow` với `persisted`): sau 600 ms thêm lại các file đã lỗi.

## 4. Quy tắc không bao giờ thêm sai màu
Lead quyết: không thêm biến thể khác màu khách đang chọn.

**Vấn đề.** Khách chọn màu đỏ trước khi `product-card.js` chạy. Lưới cỡ và nút "+" trên thẻ vẫn là của màu in sẵn (ví dụ xanh). Gửi nguyên là thêm nhầm áo xanh.

**Giải pháp** (`submitAgain`):
1. Màu đang giữ và `product-card.js` đã chạy: vẽ màu đó trước.
2. Màu vẫn chưa vẽ được (`isColorPending`): `location.assign` sang trang sản phẩm của màu.
3. Lưới cỡ bị thay: tìm nút **cùng chữ**, còn bấm được, trong lưới mới. Không có (hết hàng) thì sang trang của màu.
4. Focus đang ở `body` thì đưa về nút mới rồi `requestSubmit`.

**Ưu.** Không bao giờ gửi sai màu. **Nhược.** Đôi khi khách bị chuyển sang trang sản phẩm thay vì có món trong giỏ.

Khi `product-card.js` về, `drawColors()` vẽ các màu khách đã chọn mà chưa được giữ và chưa được nghe. Vẽ hai lần sẽ xóa câu kết quả thêm giỏ.

**Ngoại lệ dọn dẹp:** `product-card.js` lỗi trên trang có ô màu thì 5 listener giữ lại (chặn thêm sai màu), không còn hẹn giờ. Các trường hợp khác, khi mọi file đã trả lời, không còn lượt giữ, và mọi tab đã nâng cấp (hoặc quá 5 s), thì gỡ hết listener và hẹn giờ.

## 5. Thao tác × kết quả
"Giữ" = phát lại một lần khi sẵn sàng. "Gốc" = trình duyệt tự làm.

| Thao tác | Trước khi file sẵn sàng | File lỗi hoặc quá 5 s | Bấm hai lần |
|---|---|---|---|
| Thêm giỏ ở thẻ | Giữ: +1 dòng, ngăn giỏ mở | gửi thường, sang `/cart` (màu chờ vẽ: trang của màu) | 1 POST |
| Thêm cả bộ | Giữ: thêm mọi món | gửi thường, sang `/cart` | 1 POST |
| Xem nhanh từ 48em | Giữ: hộp thoại mở | trang sản phẩm | 1 hộp thoại |
| Xem nhanh dưới 48em | Gốc: trang sản phẩm | như cột trước | 1 lần chuyển |
| Mở bộ đồ | Giữ: cửa sổ mở | theo link của nút | 1 cửa sổ |
| Tab bộ sưu tập, tab outfits | Giữ: tab chọn, URL giữ nguyên | theo link của tab | tab bấm sau cùng |
| Chọn màu | Giữ: đổi ảnh, link, cỡ | chỉ nút tròn đổi; file về muộn thì thẻ theo màu đang chọn | màu sau cùng |
| Accordion footer, video | Gốc | Gốc | Gốc |
| Mũi tên hàng cuộn | ẩn trong lúc chờ, vẫn vuốt được (task) | như cột trước | |

Kết quả chạy bộ thử nằm ở mục 9. Bảng này đối chiếu với code và bảng 5.2 của task.

## 6. Giới hạn đã nhận
- **Hai sản phẩm cùng lui** (file lỗi hoặc quá 5 s): chỉ lượt sau vào giỏ, vì lần gửi thường thứ hai thay lần chuyển trang đầu.
- Thêm giỏ từ thẻ đọc hai câu ở vùng live (thẻ và ngăn giỏ). Hành vi này có cả khi không hoãn. Ghi backlog, nghe thử bằng NVDA.
- Khi có thứ chặn điều hướng, focus có thể rơi về `body`. Nợ P2, rất hiếm.
- Trang chủ có section Press quotes: `sections/press-quotes.liquid` vẫn in thẻ gốc `section-tabs.js` nên file đó không được hoãn.

## 7. Cái mất
Chỉ các thao tác ở mục 3 được giữ. Mũi tên hàng cuộn, ô tìm quốc gia, nâng cấp accordion và video chờ tới `load`. Đường gốc của trình duyệt vẫn dùng được trong lúc đó.

## 8. Số đo
**Điều kiện chung:** trang chủ ghi lại, **chặn script Shopify**, 6 vòng xen kẽ, máy có điểm chuẩn 1805 đến 1927 (dưới mức 2000 tự đặt). **Chỉ để so sánh, không phải điểm trên theme thật.** Đo trên bản ghép đầu, trước các vòng sửa sau.

| Lighthouse | Trước | Có hoãn |
|---|---|---|
| Mobile Perf | 91 [87 đến 94] | 94,5 [94 đến 95] |
| Mobile LCP (ms) | 3.269 [2.931 đến 3.830] | 2.817 [2.779 đến 2.855] |
| Desktop Perf | 97 [95 đến 98] | 98 [98] |
| Desktop LCP (ms) | 1.196 [1.085 đến 1.473] | 1.006 [1.005 đến 1.046] |

LCP mobile vẫn trên 2.500 ms. TBT và CLS không kém. Hoãn đơn giản ra LCP mobile 2.780 ms, nên giữ lượt bấm gần như không tốn thêm.

Trên cửa hàng (lead): 0 request của 11 file trước `load`, đủ 11 sau đó (đạt TP03-P1); CLS 0.

**AC-TP03-P2 (chạm thêm giỏ đầu tiên trước `load`, tới khung hình kế tối đa 200 ms, CPU chậm 4 lần): KHÔNG ĐẠT.**
| Lượt đo | Bản ghép đầu | Bản hiện tại | Không hoãn |
|---|---|---|---|
| Gộp hai bộ, `HOLD_LOAD=1`, n = 14, 14, 13 | 304 ms | 264 ms | 272 ms |
| Bộ thứ ba, `load` đã xong lúc xử lý click (dao động 248 đến 832) | 408 ms | 376 ms | 328 ms |

Trang không hoãn cũng không đạt 200 ms. Lead ghi nợ để refactor.

## 9. Kiểm và chưa kiểm
`THEME_DIR=<thư mục theme> node tools/qa/hf5-late-js.cjs <chromium|firefox|webkit>`. **Nhớ đặt `THEME_DIR`:** mặc định script đọc thư mục nháp. Task ghi: 23 ca × 3 trình duyệt thoát 0 trên trang tĩnh (bỏ qua bfcache thật, video ở WebKit); `LOADER=simple` phải trượt.

| Hạng mục | Trạng thái |
|---|---|
| bfcache thật (bấm Back của trình duyệt) | **CHƯA KIỂM** (chỉ giả lập) |
| iPhone thật | **CHƯA KIỂM** |
| NVDA, VoiceOver | **CHƯA KIỂM** |
| Lighthouse trên theme thật (`dev-test`), AC-T06-P1 | **CHƯA KIỂM** |

## 10. Thêm một file mới vào diện hoãn
1. Ở nơi in thẻ, bọc bằng `capture` rồi gọi `render 'late-script'` ([late-script-liquid.md](late-script-liquid.md) mục 3).
2. File JS phải chạy đúng khi được thêm sau `load`. Ví dụ **đừng** chờ `DOMContentLoaded`: sự kiện đó đã qua.
3. File phải nâng cấp được phần tử đã có trong HTML.
4. Nếu khách bấm trước khi file chạy mà đường gốc sai (không phải link hay form), thêm luật giữ vào `linkPress`, `onSubmit` hoặc `onChange`. **Chỉ còn 15 byte:** phải cắt trước.
5. Thêm ca vào `tools/qa/hf5-late-js.cjs`, chạy ba trình duyệt, kiểm `/` và một trang khác.

## 11. Tự kiểm tra khi sửa
1. `wc -c assets/late-scripts.js`: tối đa 15.000.
2. `/` (375): 0 request của 11 file JS hoãn trước `load`, đủ 11 sau đó.
3. Chạm "Add to cart" trước `load`: đúng 1 món (đã đo 5/5 lượt).
4. Chọn màu rồi thêm giỏ trước khi `product-card.js` chạy: vào giỏ đúng màu, hoặc sang trang của màu. 0 lần sai màu.
5. `/collections/all`, trang sản phẩm: 0 thẻ `text/late`, không có phần nhúng.

Cập nhật tài liệu này khi: đổi hằng `*_MS`, đổi selector giữ, đổi điều kiện hoãn, hoặc đo lại trên theme thật.

## Câu hỏi mở
- Kế hoạch ghi phần nạp chạy cả ở `pointerdown`/`keydown`/`touchstart` và `shopify:section:load` nạp thẻ mới. Code không làm hai việc đó (editor được loại hẳn khỏi diện hoãn). Task-planner nên sửa kế hoạch.
- Chú thích đầu file ghi listener gỡ hết khi không còn gì chờ, ngoại lệ lỗi `product-card.js`: đã khớp code. AC-TP03-R1 "0 listener" đã được lead cho phép lệch ở ngoại lệ này.
- Trần 15 KB của `inline_asset_content` lấy từ kế hoạch, doc này chưa đối chiếu tài liệu Shopify.
