# product-model.js — lý do, giải pháp, ưu nhược điểm

File: `assets/product-model.js`
Liên quan: [product-model-liquid.md](product-model-liquid.md) · [main-product-loader-js.md](main-product-loader-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [_product-media-liquid.md](_product-media-liquid.md) · [product-model-ar-js.md](product-model-ar-js.md) · [quick-view-js.md](quick-view-js.md) · [impact-map.md](impact-map.md) · task `docs/tasks/product-3d-media.md`

Custom element `<product-model>`: mở trình xem 3D của Shopify thay cho ảnh bìa, đóng nó, và báo lỗi khi không tải được. Viết tay, không build. File không nằm trong trang lúc tải: `main-product-loader.js` chỉ `import()` nó ở lần bấm "View in 3D" đầu tiên. Trách nhiệm duy nhất: vòng đời của một lần mở mô hình.

## 0. Trước khi sửa tay
- Nguồn sự thật: code, rồi Lịch sử của file task. Bảng hợp đồng ở mục 3 của file task đã cũ vài chỗ.
- **Bốn thứ dễ gãy mà không báo lỗi:** thứ tự nạp (mục 2.2), lúc focus (mục 2.4), điều kiện đóng khi rời slide (mục 2.5), và việc lấy trình xem ra khỏi trang TRƯỚC khi gọi `destroy()` (mục 2.7).
- Sửa file thì chạy lại các ca ở mục 6, cả WebKit: lỗi FIX-61 (mục 2.6) chỉ lộ trên Safari.

## 1. Giao diện công khai
| Loại | Tên | Ý nghĩa |
|---|---|---|
| Thẻ | `product-model` | Chỉ đăng ký một lần, dù file được nạp hai lần |
| Đọc | `data-state="loading"` lúc gắn vào trang | Khách đã bấm trước khi file tới: phần tử tự mở |
| Ghi | `data-state`: không có, `loading`, `open`, `error` | CSS của snippet đọc |
| Đọc | `data-media-id` | Khóa nhớ số lần mở hỏng |
| Đọc | `[data-model-open]`, `[data-model-close]`, `<template>` | Nút và trình xem do snippet in |
| Ghi | `data-model-viewer` trên hộp trình xem | CSS của snippet đọc |
| Sự kiện phát ra | không có | |
| Dùng của `<carousel-slider>` | `slides`, `index`, `go(index, 'instant')` | Đổi tên một trong ba thì việc đóng khi rời slide sai |
| Dùng của slide | `data-media-id` trên slide; cha của slide là track | Dùng làm gốc quan sát |

Ai nạp file: `assets/main-product-loader.js` (trang sản phẩm). `assets/quick-view.js` (xem nhanh, PRD-29 T03c).

**Hằng số**
| Tên | Giá trị | Dùng khi |
|---|---|---|
| `LOAD_TIMEOUT` | 10000 ms | Chờ script trình xem; rồi chờ giữa hai sự kiện `progress` của file mô hình; và làm dự phòng sau `load` |
| `UI_GRACE` | 3000 ms | Chờ thêm script nút phóng to khi trình xem đã sẵn sàng |
| `POSTER_GRACE` | 1000 ms | Mô hình đã tải xong mà trình xem chưa báo bỏ ảnh chờ |
| `SEEN_RATIO` | 0.01 | Slide lộ ít nhất 1% mới tính là đang thấy. Slide kề chạm mép track có tỷ lệ 0 |

## 2. Quyết định
Mục nào không có dòng "Cách khác" nghĩa là kế hoạch và Lịch sử task không ghi phương án thay thế.

### 2.1 Chỉ nạp khi bấm, qua loader
- **Vấn đề.** Phần lớn khách không mở 3D, nên file này không nên tải cùng trang.
- **Giải pháp.** Loader nghe `click` ở `document`, đặt `data-state="loading"` rồi `import(data-src)`. Phần tử vừa đăng ký thấy `loading` thì tự mở, nên lần bấm đầu không mất.
- **Cách khác** (task mục 3):

| Cách | Được | Mất | Kết luận |
|---|---|---|---|
| Loader `import()` từ `data-src` | Chưa bấm: 0 request; chạy cả ở khung vẽ lại khi đổi màu | Lần bấm đầu chờ một file; nơi đặt mới phải tự nạp | Chọn |
| Thẻ `<script src>` trong snippet | Tự đủ ở trang thường | Request lúc tải; xem nhanh và khung vẽ lại vẫn phải nạp riêng, vì script từ `DOMParser` không chạy | Loại |

### 2.2 Thứ tự mở
```
bấm → data-state=loading
  1. loadFeatures('model-viewer')            phiên bản lấy từ data-shopify-feature của thẻ
     loadFeatures('model-viewer-ui', '1.0')  chạy song song, hỏng thì bỏ qua
  2. customElements.whenDefined('model-viewer')
  3. sao chép thẻ từ <template>, append vào phần tử
  4. new Shopify.ModelViewerUI(viewer)       thêm hộp bọc và nút zoom, toàn màn hình
  5. đợi mô hình tải xong → focus vào trình xem → đợi ảnh chờ biến mất
→ data-state=open
```
- **Vì sao thư viện trước, thẻ sau.** Thẻ `<model-viewer>` vừa vào trang là Shopify tự nạp script của nó (task mục 1). Nạp trước thì theme mới bắt được lỗi.
- **Vì sao `ModelViewerUI` là tùy chọn.** Thiếu nút phóng to, mô hình vẫn xoay và phóng được bằng phím, chuột. Hỏng phần phụ không nên làm hỏng phần chính.
- **Cái mất.** Nút phóng to có thể thiếu nếu script của nó tới sau `UI_GRACE`.

### 2.3 Khi nào tính là hỏng
| Hỏng ở đâu | Dấu hiệu | Báo lỗi |
|---|---|---|
| Script trình xem bị chặn | `onLoad` nhận lỗi | ngay |
| Script treo, hoặc tải được nhưng không định nghĩa thẻ | không có gì | sau 10 giây |
| File `.glb` 404 | sự kiện `error` | ngay |
| File `.glb` treo | không có `progress` | 10 giây từ `progress` cuối; chưa có thì từ lúc chèn thẻ |

- **Mạng chậm không bị báo lỗi oan:** mỗi `progress` đặt lại đồng hồ.
- **Bấm lại phải là request mới.** Script hỏng: `dropScript` gỡ thẻ `<script>`, vì `loadFeatures` nhớ thẻ cũ. File `.glb` hỏng: thêm `?retry=n`, vì trình xem nhớ kết quả theo địa chỉ. Số `n` lưu trong `failures` theo `data-media-id`, vì đổi màu thay cả phần tử.
- **Đã chấp nhận** (task): script trình xem vẫn treo, hoặc file thứ hai của nó vẫn bị chặn, thì bấm lại báo lỗi lại.

### 2.4 Focus và ảnh chờ
- **Vấn đề.** Trình xem có ảnh chờ riêng, nhỏ và mờ. Phím mũi tên chỉ xoay được sau khi ảnh đó biến mất. `<model-viewer>` không có `tabindex`, còn phần nhận phím nằm kín trong shadow root.
- **Giải pháp.** Giữ ảnh bìa của theme tới khi có `poster-dismissed`. Trước đó đặt `tabIndex = 0` rồi `focus()` vào thẻ; bỏ ảnh chờ, trình xem tự chuyển focus vào phần bên trong. `tabindex` gỡ ở `focusout`.
- **Vì sao gỡ ở `focusout`.** Giữ lại thì Tab dừng hai lần trong một mô hình; gỡ khi đang focus thì Chromium làm rơi focus về `body` (task mục 6, LƯU Ý 3).
- **Dự phòng.** Không nhận được `poster-dismissed`: mở sau `POSTER_GRACE` cộng một khung hình; chỉ có `load` thì sau `LOAD_TIMEOUT`.
- **Không giật focus:** khách đã sang phần tử khác thì `focusViewer` không làm gì.
- **Cái mất.** Có khe ngắn giữa lúc focus và `open` mà phím mũi tên chưa được giữ lại; Shift+Tab ngay sau khi mở dừng thêm một lần. Cả hai là P2 đã chấp nhận.

### 2.5 Tự đóng khi slide rời khung
- **Vấn đề.** Để mô hình mở ở slide khuất thì tốn bộ nhớ, và trình xem khuất vẫn nhận Tab.
- **Giải pháp.** `IntersectionObserver` có gốc là track. Slide từng thấy mà nay khuất thì `close()`. Gốc là track nên cuộn trang không làm đóng; ở kiểu Lưới từ 48em mô hình cũng không tự đóng.
- **Ca slide rời đi trước khi file tới.** Lần báo đầu tiên thấy slide khuất thì chưa biết là "đã rời" hay "đang vào". `carouselElsewhere` hỏi carousel đang ở slide nào để phân biệt.
- **Focus.** Focus đang ở trong mô hình thì chuyển cho track trước khi đóng, để không rơi về `body`.
- **Cách khác.** Giữ mô hình mở khi đổi slide: là bản đầu, lead đổi (Lịch sử task 2026-12-25). **Cái mất được chấp nhận:** góc xoay đang xem.
- **Nợ P2.** `carousel-slider.js` hỏng hoặc chưa chạy, khách bấm 3D rồi vuốt đi: mô hình có thể mở trong slide khuất (`docs/refactor-backlog.md`).

### 2.6 `finishSlideChange` (FIX-61)
- **Vấn đề.** Khi bỏ ảnh chờ, trình xem gọi `focus()` mà không có `preventScroll`. Trên WebKit việc đó dừng cú trượt giữa chừng, rồi trình duyệt dính về slide bên cạnh và mô hình tự đóng.
- **Giải pháp.** Ngay sau `poster-dismissed`, gọi `carousel.go(carousel.index, 'instant')` để đi nốt quãng còn lại. Chỉ khi có hơn một slide.
- **Vì sao `instant`.** Trượt mượt lần hai sẽ khiến carousel coi slide này là slide đang xem.
- **Cái mất (nợ P2).** Khách đang vuốt RỜI slide đúng lúc mô hình mở xong thì bị kéo về một lần. Cần thử trên iPhone.

### 2.7 Đóng và dọn dẹp
| Đường đóng | Focus về đâu |
|---|---|
| Nút đóng, `Escape` | nút mở |
| Slide rời khung | track, nếu focus đang ở trong mô hình (trừ nút mở) |
| Mở hỏng | nút mở, nếu focus đang ở trong phần tử |
| Phần tử bị gỡ khỏi trang | không đổi |

- `this.run` là `AbortController` của một lần mở. `stop()` hủy nó, nên mọi callback về muộn không làm gì.
- **Bẫy:** `stop()` gỡ hộp trình xem ra khỏi trang rồi mới gọi `destroy()`. Làm ngược lại thì `destroy()` để một bản sao của thẻ vào chỗ cũ.
- `Escape` gọi `stopPropagation`, nên hộp thoại bao ngoài vẫn mở. Đang toàn màn hình thì bỏ qua `Escape`, để trình duyệt tự thoát.
- `disconnectedCallback` hủy listener và gọi `stop()`. Phần tử bị dời chỗ khi đang `loading` thì tự mở lại; nếu slide đã khuất thì đóng (Lịch sử task, J9).

### 2.8 Phím mũi tên
- **Vấn đề.** Phím nổi lên `<carousel-slider>` thì vừa xoay mô hình vừa đổi slide.
- **Giải pháp.** Khi `open`, `stopPropagation` cho mọi phím mũi tên và `preventDefault` để track không cuộn.
- **Ngoại lệ.** Có `Alt`, `Ctrl`, `Cmd`: để trình duyệt xử lý. Đang ở một nút mà bấm Lên, Xuống: vẫn cuộn trang.

## 3. Vòng đời
| Lúc | Việc |
|---|---|
| `connectedCallback` | Gắn `click`, `keydown`; `data-state` là `loading` thì `open()` |
| `open()` | Đang có `this.run` thì thoát ngay, nên bấm ba lần vẫn một mô hình |
| `disconnectedCallback` | Hủy listener, `stop()`, xóa trạng thái `open` |

`viewerReady` và `failures` dùng chung cho mọi mô hình trong trang: trình xem chỉ nạp một lần.

**Theme editor:** nạp lại section thì phần tử cũ tự dọn qua `disconnectedCallback`. Ca `section:unload/load` ba lần: **CHƯA KIỂM**; editor thật: **CHỜ NGƯỜI**.

## 4. Dung lượng
| Đo | Giá trị |
|---|---|
| Nguồn có chú thích | 13.282 B |
| Minified | 5.114 B |
| Minified và gzip | 1.972 B |

Đo bằng `node tools/qa/js-size.cjs assets/product-model.js`, 2026-12-26, bản 57ea2c95. File task ghi 1.940 B: số đó đo trước lần sửa cuối. JS của dự án không có trần byte. Khi bấm, trình duyệt còn tải khoảng 277 KB nén từ Shopify và file `.glb`.

## 5. Kết quả kiểm
| Ca | Kết quả | Nguồn (Lịch sử task) |
|---|---|---|
| `open`, `slide`, `keys` trên `/products/qa-3d`, Chromium 1440; `open`, `slide` ở 375 | ĐẠT, bản cuối | 08:24 |
| WebKit 375 qua proxy | Mọi ca hành vi ĐẠT. "0 pageerror" không đạt vì hai thông báo của script Shopify đi qua proxy, không trỏ file theme | 08:24 |
| Trang tĩnh Chromium: `recolor`, `grid`, `early`, `slide`, `ar`, `xr`, `fail` | 0 FAIL | 08:35 |
| Trang tĩnh: `late`, `enter`, `two` trên Chromium, Firefox, WebKit | 0 FAIL | 08:24 |
| Bàn phím, Firefox 1440 | ĐẠT, trước lần sửa cuối | 04:25 |

**Nợ, CHƯA KIỂM** (dòng 08:24 và 08:35):
- `section:unload/load` ba lần; asset ở tên miền khác.
- Trên trang thật: đổi màu; đổi slide trước khi file này tới; slide đang trượt vào ở WebKit. Mới có ở trang tĩnh.
- A11y, R2 và B-P2 được đo trước lần sửa cuối của file, chưa đo lại.

**CHỜ NGƯỜI:** vuốt trên iPhone, NVDA/VoiceOver, theme editor.

## 6. Tự kiểm tra khi sửa
1. `node tools/qa/product-model-static.cjs chromium`, rồi `firefox`, `webkit`: mã thoát 0. Script cần file script Shopify đã lưu ở một thư mục tạm (đường dẫn `FEATURE` đầu script); thiếu file thì không chạy được.
2. Đặt `MUTANT=seenonly`, `closealways`, `flip`, `noguard`, `steal`: mã thoát phải là 1. Ra 0 nghĩa là bài thử không còn bắt được lỗi.
3. `node tools/qa/product-model.cjs chromium 1440 open,slide,keys`, rồi 375: 0 dòng `FAIL`.
4. Bấm nút mở 3 lần khi đang tải: 1 `model-viewer` trong trang.
5. Mở xong, bấm bốn phím mũi tên: mô hình xoay, slide không đổi. `Escape`: ảnh bìa hiện lại, focus ở nút mở.
6. Chặn `.glb`: câu lỗi hiện, còn ảnh bìa. Bỏ chặn, bấm lại: mở được.

Cập nhật tài liệu này khi: đổi hằng số thời gian, `data-state`, điều kiện đóng, cách focus; `carousel-slider.js` đổi `slides`, `index`, `go`; hoặc Task.03c được commit.

## Câu hỏi mở
- Căn cứ chọn 10000, 3000 và 1000 ms: code nêu công dụng, chưa thấy ghi vì sao đúng các số này. Hỏi lead.
- `carouselElsewhere` trả về carousel nhưng nơi gọi chỉ cần đúng hoặc sai (P2 lead nhận nợ). Đổi khi nào?
- `tools/qa/product-model-static.cjs` phụ thuộc file ở thư mục tạm của một phiên cũ, có thể mất khi dọn máy. Có chép vào chỗ bền không? Hỏi lead.
