# shoppable-gallery.js — lý do, giải pháp, ưu nhược điểm

File: `assets/shoppable-gallery.js`
Liên quan: [look-view-js.md](look-view-js.md) · [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [_gallery-image-liquid.md](_gallery-image-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-upgrade-10.md` mục 10 · task `docs/tasks/home-upgrade-10.md` (Task.09)

Custom element `<shoppable-gallery>`: phần JS duy nhất chạy **lúc tải** của lưới bộ đồ. Viết tay. Không có nó, mỗi bộ vẫn là link thường tới sản phẩm đầu tiên.

**Trách nhiệm duy nhất:** biến link thành nút mở hộp, và phát video khi rê chuột. Nội dung hộp là việc của [look-view.js](look-view-js.md).

## 0. Trước khi sửa tay
- Nguồn sự thật là file thật, không có script sinh.
- `sections/shoppable-gallery.liquid` in thẻ script `type="module"` chỉ khi có ít nhất một bộ mở cửa sổ (`look_count > 0`; `look_count` đếm số `<template data-look-template>` đã in).
- Bộ mở cửa sổ (`opens_window` trong `blocks/_gallery-image.liquid`): có ảnh bìa và từ 2 sản phẩm, hoặc đúng 1 sản phẩm có video (`home-feedback-4`). Bộ còn lại là link thường. File JS này không đổi: nó chỉ xử lý link có `data-look-open`.

## 1. Giao diện
| Thẻ, thuộc tính đọc | Ai in | Ý nghĩa |
|---|---|---|
| `<shoppable-gallery data-look-view-src>` | section | URL `look-view.js`. Ba thuộc tính `data-*-src` còn lại là của `look-view.js` |
| `[data-look]` | `_gallery-image` | Một bộ |
| `[data-look-open]` | `_gallery-image` | Link của bộ |
| `[data-look-video]` | `_gallery-image` | Video phát khi rê chuột |

| Ghi ra | Ở đâu | Khi nào |
|---|---|---|
| `role="button"`, `aria-haspopup="dialog"` | `[data-look-open]` | Khi element được gắn; gỡ khi rời trang |
| `data-playing` | `[data-look]` | Video đang chạy (CSS của block đọc) |

Không phát sự kiện riêng.

| Listener (trên element) | Việc |
|---|---|
| `click` | Mở hộp |
| `keydown`, `keyup` | Phím Space |
| `pointerover`, `pointerout` | Phát, dừng video (chỉ `pointerType === 'mouse'`) |
| `playing`, `pause` (pha capture, vì sự kiện media không nổi bọt) | Đặt, gỡ `data-playing` |
| `change` của `prefers-reduced-motion` | Dừng mọi video |

**Vòng đời:** `disconnectedCallback` hủy mọi listener bằng một `AbortController`, dừng video, gọi `view.destroy()`, gỡ `data-playing`, `role`, `aria-haspopup`. Theme editor nạp lại section thì element mới tự gắn lại.

## 2. Quyết định

### 2.1 Link thật, JS đổi vai thành nút
- **Vấn đề:** không có JS thì một nút không làm gì cả.
- **Giải pháp:** máy chủ in `<a href="<sản phẩm>">`; JS thêm `role="button"`. Vì đã hứa là nút nên phải nhận Space: chặn cuộn ở `keydown`, kích hoạt ở `keyup` như nút gốc.
- **Ưu điểm:** tắt JS hoặc file lỗi vẫn tới được sản phẩm.
- **Nhược điểm:** phải tự làm phím Space. Click kèm Ctrl, Meta, Shift, Alt hoặc chuột giữa vẫn là link.

### 2.2 `look-view.js` chỉ tải khi bấm
- **Giải pháp:** `openLook()` gọi `import()`; tạo `LookView` một lần rồi giữ ở `this.view`. Lỗi `import()` thì `location.assign(link.href)`.
- **Được:** trang chủ không nặng thêm lúc tải. **Mất:** lần bấm đầu phải chờ tải một file (kế hoạch mục 4).

### 2.3 Video chỉ chạy khi rê chuột
- Chạm trên điện thoại là để mở hộp, nên chỉ nhận `pointerType === 'mouse'`; cảm ứng chỉ thấy ảnh bìa.
- `prefers-reduced-motion: reduce` thì không phát.
- `video.play()` bị từ chối thì ảnh bìa ở lại, không báo gì.
- **Mất:** người dùng bàn phím không xem trước được video ở lưới; video xem được trong hộp.

## 3. Byte
| Đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 4.167 B | `tools/qa/js-size.cjs`, commit 7b7afcb4, 2026-12-28 |
| Minified | 2.216 B | cùng lệnh |
| Minified + gzip | 861 B | cùng lệnh |

## 4. Tự kiểm tra khi sửa file này
1. Trang có lưới, trước khi bấm: 0 request `look-view.js`.
2. Bấm một bộ, hoặc Tab tới rồi nhấn Enter hay Space: hộp mở. Ctrl+click: sản phẩm mở ở tab mới, hộp không mở.
3. Rê chuột vào bộ có video: `[data-look]` có `data-playing`; rời chuột thì mất. Bật reduced motion: không phát.
4. Chặn `look-view.js`: bấm thì tới trang sản phẩm (`gallery-cart.cjs ... nomodule`).
5. Tắt JS: link của mỗi bộ tới đúng sản phẩm (`gallery-cart.cjs ... nojs`).
6. Trong theme editor, sửa một setting của section rồi bấm lại: hộp mở đúng một lần. Trên theme editor thật: **chưa kiểm**.
7. `node tools/qa/home-feedback-4.cjs <engine> 375` (theme dev): bộ 1 sản phẩm có video mở hộp; FAIL=0.

Cập nhật tài liệu này khi: đổi móc `data-look*`, đổi cách tải `look-view.js`, hoặc đổi điều kiện phát video.
