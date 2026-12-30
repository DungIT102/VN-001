# shoppable-gallery.js — lý do, giải pháp, ưu nhược điểm

File: `assets/shoppable-gallery.js`
Liên quan: [look-view-js.md](look-view-js.md) · [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [_gallery-image-liquid.md](_gallery-image-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 10 · task `docs/tasks/home-upgrade-10.md` (Task.09)

Custom element `<shoppable-gallery>`: phần JS duy nhất chạy **lúc tải** của lưới bộ đồ. Viết tay. Không có nó, mỗi bộ vẫn là link thường tới sản phẩm đầu tiên.

**Trách nhiệm:** những gì lưới cần trước và lúc bấm: biến link thành nút, phát video khi rê chuột, và tải sẵn cho hộp (mục 2.4). Nội dung hộp là việc của [look-view.js](look-view-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- `sections/shoppable-gallery.liquid` in thẻ script `type="module"` chỉ khi có ít nhất một bộ mở cửa sổ (`look_count > 0`; `look_count` đếm số `<template data-look-template>` đã in).
- Bộ mở cửa sổ (`opens_window` trong `blocks/_gallery-image.liquid`): có ảnh bìa và từ 2 sản phẩm, hoặc đúng 1 sản phẩm có video (`home-feedback-4`). Bộ còn lại là link thường; file này chỉ đổi vai link có `data-look-open`.

## 1. Giao diện
| Thẻ, thuộc tính đọc | Ai in | Ý nghĩa |
|---|---|---|
| `<shoppable-gallery data-look-view-src>` | section | URL `look-view.js` |
| `data-product-form-src`, `data-video-player-src` | section | Nạp sẵn ở đây (`assets/shoppable-gallery.js:194-197`); `look-view.js` cũng đọc. `data-product-card-src` chỉ `look-view.js` đọc |
| `template[data-look-template]`, `[data-look-media]`, `[data-look-product]` | `_gallery-image` | Nguồn của video và HTML tải sẵn |
| `[data-look]` | `_gallery-image` | Một bộ |
| `[data-look-open]` | `_gallery-image` | Link của bộ |
| `[data-look-video]` | `_gallery-image` | Video phát khi rê chuột |

| Ghi ra | Ở đâu | Khi nào |
|---|---|---|
| `role="button"`, `aria-haspopup="dialog"` | `[data-look-open]` | Khi element được gắn; gỡ khi rời trang |
| `data-playing` | `[data-look]` | Video đang chạy (CSS của block đọc) |

Không phát sự kiện riêng.

| Phương thức cho `look-view.js` | Hợp đồng |
|---|---|
| `importAsset(src)` (`:184-186`) | `import()` có sổ lỗi chung: hỏng thì thử lại ngay một lần bằng URL thêm `?retry=n` (`:19-28`) |
| `takeMedia(look)` (`:262-270`) | Trả phần tử `[data-look-media]` đã chuẩn bị của đúng bộ, một lần; video hỏng hoặc sai bộ thì `null` |
| `takeHtml(url)` (`:287-291`) | Promise của lượt gọi lúc `pointerdown` cho đúng URL đó, một lần; kết quả `null` khi lỗi; chưa gọi thì `undefined` |

| Listener (thêm cho tải sẵn, `:100`, `:114-122`) | Việc |
|---|---|
| `pointerdown` | Gọi sẵn HTML sản phẩm đầu |
| `close` (capture, của hộp) | Chuẩn bị video cho bộ đang lộ nếu chưa từng |
| đổi mốc `48em`, `visibilitychange`, đổi reduced motion | `redoVideo()` |
| `cart:updated` | Bỏ HTML đã gọi sẵn |
| `pagehide` / `pageshow` | Bỏ video và HTML / chuẩn bị lại video |

| Listener (trên element) | Việc |
|---|---|
| `click` | Mở hộp |
| `keydown`, `keyup` | Phím Space |
| `pointerover`, `pointerout` | Phát, dừng video (chỉ `pointerType === 'mouse'`) |
| `playing`, `pause` (pha capture, vì sự kiện media không nổi bọt) | Đặt, gỡ `data-playing` |
| `change` của `prefers-reduced-motion` | Dừng mọi video |

**Vòng đời:** `disconnectedCallback` hủy mọi listener bằng một `AbortController`, ngắt observer của bộ, bỏ video và HTML đã tải sẵn, dừng video, gọi `view.destroy()`, gỡ `data-playing`, `role`, `aria-haspopup`. Theme editor nạp lại section thì element mới tự gắn lại.

## 2. Quyết định

### 2.1 Link thật, JS đổi vai thành nút
- **Vấn đề:** không có JS thì một nút không làm gì cả.
- **Giải pháp:** máy chủ in `<a href="<sản phẩm>">`; JS thêm `role="button"`. Vì đã hứa là nút nên phải nhận Space: chặn cuộn ở `keydown`, kích hoạt ở `keyup` như nút gốc.
- **Ưu điểm:** tắt JS hoặc file lỗi vẫn tới được sản phẩm.
- **Nhược điểm:** phải tự làm phím Space. Click kèm Ctrl, Meta, Shift, Alt hoặc chuột giữa vẫn là link.

### 2.2 `look-view.js` là module riêng
- **Giải pháp:** `openLook()` gọi `importAsset()` (`:171-181`); tạo `LookView` một lần rồi giữ ở `this.view`. Lỗi thì `location.assign(link.href)`. File được nạp sẵn khi lưới tới gần (mục 2.4), nếu chưa thì nạp lúc bấm.
- **Được:** trang chủ không nặng thêm lúc tải. **Mất:** khách bấm trước khi qua cổng vẫn phải chờ.

### 2.3 Video chỉ chạy khi rê chuột
- Chạm trên điện thoại là để mở hộp, nên chỉ nhận `pointerType === 'mouse'`; cảm ứng chỉ thấy ảnh bìa.
- `prefers-reduced-motion: reduce` thì không phát.
- `video.play()` bị từ chối thì ảnh bìa ở lại, không báo gì.
- **Mất:** người dùng bàn phím không xem trước được video ở lưới; video xem được trong hộp.

### 2.4 Tải sẵn (Task.V03 và Task.K1)
**Vấn đề:** bấm rồi mới nạp `look-view.js`, rồi video, rồi `product-form.js`, rồi HTML sản phẩm: khách chờ từng bước.

| Lúc nào | Tải cái gì | Ở đâu |
|---|---|---|
| Qua cổng "gần" (đã `load`, đã cuộn, cách ≤ 1 màn hình), lưới có ít nhất một `[data-look-template]` | `look-view.js`; `product-form.js`; `video-player.js` nếu có bộ video và chưa có `<video-player>` | `:123-127`, `:193-200` |
| Cùng lúc, rồi 200 ms sau mỗi lần độ lộ đổi (`AHEAD_SWITCH_MS`) | `<video>` `preload="metadata"` của **một** bộ lộ nhiều nhất (bằng nhau thì theo thứ tự HTML), là phần tử tách rời, chưa gắn vào trang | `:203-236` |
| `pointerdown` trên link bộ | HTML sản phẩm đầu, `section_id` = `quick-view` (từ 48em) hoặc `look-product` | `:273-284` |

**Bẫy:** video nằm trong `<template>` không được tải; phải `document.adoptNode` bản chép (`:229`). Bỏ video thì gỡ hết `<source>` rồi `load()` để ngừng tải (`:244-252`).

**Cổng "gần"** (`:33-66`) có **ba bản chép** (file này, `collection-tabs.js`, `video-player.js`); **đổi một nơi phải đổi cả ba**. Khác biệt duy nhất về tiết kiệm dữ liệu: hai bản kia thoát ngay khi `saveData`, bản này không, để `run` vẫn nạp được hai file.

| Trường hợp | `look-view.js`, `video-player.js` | `product-form.js` | Video | HTML |
|---|---|---|---|---|
| `saveData` | vẫn nạp | không (`:196`) | không (`:222`) | không (`:277`) |
| `prefers-reduced-motion` | vẫn nạp | vẫn nạp | không (`:222`) | vẫn gọi |
| Tab ẩn, hoặc hộp đang mở | - | - | không chuẩn bị (`:222`) | - |
| Đã nhận 429 cho HTML (`isRateLimited`, mọi section) | - | - | vẫn tải | thôi (`:73`, `:277`) |
| Chuột giữa, phải, hoặc kèm Ctrl, Meta, Shift, Alt | - | - | - | không (`:275`) |
| Bộ đã gọi một lần trong lượt xem trang (`earlyLooks`) | - | - | - | không (`:277-278`) |

`pointerdown` **không** chờ `load` hay cuộn. Vuốt cũng sinh `pointerdown`, nên một lần vuốt trên bộ cũng có thể gọi HTML.

**Khi khách bấm:** `look-view.js` lấy video bằng `takeMedia`, HTML bằng `takeHtml` ([look-view-js.md](look-view-js.md) mục 2.12).

**Khi lỗi:** tất cả im lặng. Import sẵn hỏng thì lúc bấm thử lại bằng URL mới; video hỏng thì hộp chép `<template>` như cũ; HTML được đọc hết thân ở mọi mã (`:69-77`), lỗi cho `null` và hộp gọi mới.

- **Cái mất đã chấp nhận:** khoảng 38 KB JS và phần đầu một video cho khách không bấm; vuốt chậm (cách 600 ms) làm video được `load()` lại (lead chấp nhận); bấm bộ **khác** bộ đã chuẩn bị rồi đóng thì bộ đang lộ có thể không được chuẩn bị lại tới khi độ lộ đổi, chỉ mất phần nhanh hơn.
- **Cách khác đã loại:** dựa vào cache HTTP thay vì dùng lại chính phần tử `<video>`; tải trọn video (`preload="auto"`); tải sẵn mọi bộ (`docs/tasks/home-feedback-5.md` phần V, `docs/plans/preload-near.md`).
- **Phần HTML (K1) còn chờ quyết GIỮ hay BỎ:** đo `k1-speed` chưa làm. Muốn tắt: bỏ dòng `:114` và `prefetchProduct`.

| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Tải trước, bản thật | 316 KB ở 375, 640 KB ở 1440 | 29-12, cửa hàng, Chrome, bộ 7,2 Mbps (AC-TV03-P3) |
| Bấm tới có thông tin sản phẩm, **bản thử** (chỉ `product-form.js` và HTML): desktop | 1.075 → 870 ms, khoảng còn chồng nhau | Biên bản `preload-near`, 20 Mbps, trễ 40 ms |
| Như trên, mobile 412 px | 1.392 → 815 ms, khoảng còn chồng nhau | 9 Mbps, trễ 80 ms, CPU ×4 |
| Bản thật nhanh hơn bao nhiêu (TV03-P1 `speed`, TK1-P2 `k1-speed`) | **CHƯA ĐO** | |

iPhone thật: CHƯA KIỂM (iOS có thể không tải trước).

## 3. Byte
Minified + gzip: 2.406 B (29-12, `docs/tasks/home-feedback-5.md`, sau Task.V03; trước đó 861 B). Raw và minified của bản này: chưa đo.

## 4. Tự kiểm tra khi sửa file này
1. Không cuộn, tới `load` + 5 s: 0 request `look-view.js`, 0 mp4 của bộ. `node tools/qa/hf5-look-video.cjs chromium`: FAIL=0 (trang tĩnh).
2. Bấm một bộ, hoặc Tab tới rồi nhấn Enter hay Space: hộp mở. Ctrl+click: sản phẩm mở ở tab mới, hộp không mở.
3. Rê chuột vào bộ có video: `[data-look]` có `data-playing`; rời chuột thì mất. Bật reduced motion: không phát.
4. Chặn `look-view.js`: bấm thì tới trang sản phẩm (`gallery-cart.cjs ... nomodule`).
5. Tắt JS: link của mỗi bộ tới đúng sản phẩm (`gallery-cart.cjs ... nojs`).
6. Trong theme editor, sửa một setting của section rồi bấm lại: hộp mở đúng một lần. Trên theme editor thật: **chưa kiểm**.
7. `node tools/qa/home-feedback-4.cjs <engine> 375` (theme dev): bộ 1 sản phẩm có video mở hộp; FAIL=0.

Cập nhật tài liệu này khi: đổi móc `data-look*`, đổi cổng "gần" hay thứ được tải sẵn, đổi `importAsset`/`takeMedia`/`takeHtml`, hoặc đổi điều kiện phát video.
