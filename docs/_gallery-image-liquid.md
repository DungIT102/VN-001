# _gallery-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_gallery-image.liquid`
Liên quan: [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [shoppable-gallery-js.md](shoppable-gallery-js.md) · [look-view-js.md](look-view-js.md) · [video-player-js.md](video-player-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md`, `docs/plans/home-upgrade-10.md` · task `docs/tasks/home-upgrade-10.md`

Một "bộ" của section `shoppable-gallery`, in thành một `li`. Nó là ảnh, video, hoặc cả hai. Có sản phẩm thì cả ảnh là link và có ô "icon móc áo + số". Viết tay. Tên file bắt đầu bằng `_` nên đây là block riêng tư: chỉ section khai đích danh mới thêm được, hiện chỉ có `sections/shoppable-gallery.liquid`.

**Trách nhiệm duy nhất:** nội dung của một bộ: ô trên lưới, và `<template>` chứa ảnh lớn hoặc video cùng các nút ảnh nhỏ cho hộp xem bộ. Hộp do section in, phần chọn và mua do `look-view.js` đổ vào, `loading` và `sizes` của ảnh lưới do section lo.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, `"tag": null` |
| Nơi dùng | `sections/shoppable-gallery.liquid`, tối đa 12 block mỗi section |
| Yêu cầu | PRD-25, nâng cấp ở PRD-37 mục 10 |
| JS | Không có file riêng; `shoppable-gallery.js` và `look-view.js` của section đọc HTML của block |
| CSS | 3.453 B minified / 872 B gzip (`tools/qa/css-size.cjs`, 2026-12-28) |

**Trước khi sửa tay:** nguồn sự thật là file thật. Giữ nguyên văn ba token `media-sizes`, `media-sizes-landscape`, `media-loading`, thẻ `<template data-look-template>` và các `data-look-*`: section và JS tìm đúng các chữ này. Sai một chữ thì hỏng mà không báo lỗi.

## 1. Quyết định

### 1.1 Dạng in theo ảnh và số sản phẩm
| Có hình để hiện? | Số sản phẩm | In ra |
|---|---|---|
| Không | bất kỳ | Không in; trong editor là câu gợi ý |
| Có | 0 | Chỉ ảnh |
| Có | 1 | Link tới sản phẩm, ô số, `<template>` (không có ảnh nhỏ) |
| Có | Từ 2 | Như trên, thêm `<noscript>` link từng sản phẩm, và ảnh nhỏ trong `<template>` |

"Hình để hiện" (`cover`) chọn theo thứ tự:
1. Setting `image`.
2. Không có thì ảnh xem trước của `video`.
3. Vẫn không có, nhưng có video và có sản phẩm: ảnh đại diện của sản phẩm đầu; sản phẩm cũng không có ảnh thì in hình giữ chỗ `product-1`. Lý do ghi trong code: video chưa có ảnh xem trước không được làm sản phẩm của nó biến khỏi trang.

- Số sản phẩm đếm **cả món hết hàng**. Sản phẩm nháp hoặc bị ẩn vẫn nằm trong danh sách dưới dạng phần tử trống, nên block bỏ qua khi `handle == blank`.
- **Bẫy:** đừng thay vòng lặp đếm bằng `products.size`, vì sẽ đếm cả phần tử trống.
- **Bẫy:** video chỉ dùng được khi bộ có sản phẩm (trên lưới lẫn trong hộp). Bộ 0 sản phẩm chỉ hiện ảnh bìa. `info` của setting `video` ghi "Needs at least one product".

### 1.2 Tên của link kèm tên các món, cạnh ô móc áo
- **Vấn đề:** ô chỉ có icon `cloth-hanger` và một con số. Người dùng trình đọc màn hình không biết link nào là bộ nào.
- **Giải pháp:** ô số mang `aria-hidden="true"`. Ảnh có `alt` rỗng. Tên của link là một đoạn `visually-hidden`: "Shop 3 products: A, B, C" (khóa `shoppable_gallery.shop_products_named`).
- **Ưu điểm:** tên nói rõ số món và món nào.
- **Nhược điểm:** `alt` của ảnh trên lưới không còn được đọc khi bộ có sản phẩm. Bộ 0 sản phẩm thì `alt` của ảnh vẫn dùng.

### 1.3 Không có JS vẫn tới được sản phẩm
- **Vấn đề:** hộp xem bộ cần JS.
- **Giải pháp:** ảnh là `<a>` thật tới sản phẩm đầu tiên. Từ 2 sản phẩm, `<noscript>` in thêm link từng sản phẩm. `shoppable-gallery.js` mới thêm `role="button"` cho link.
- **Nhược điểm:** danh sách tên được lặp vòng thêm trong HTML.

### 1.4 Video trên lưới chỉ phát khi rê chuột
- **Vấn đề:** 4 video cùng tải và chạy thì nặng trang.
- **Giải pháp:** `<video>` trên lưới có `muted loop playsinline preload="none"`, `aria-hidden`, `tabindex="-1"`, đè lên ảnh và trong suốt (`opacity: 0`). Rê chuột vào thì phát, JS đặt `data-playing` và video hiện; rời thì dừng. Cảm ứng chỉ thấy ảnh bìa. Bật reduced motion thì không phát.
- Biểu tượng play (đĩa đen 50 %) đánh dấu bộ có video, ẩn khi đang phát. Chú thích trong code nói đĩa giữ icon trắng đạt 3:1 trên ảnh trắng.
- **Cái mất:** khách cảm ứng và khách dùng bàn phím chỉ xem video trong hộp.
- `poster` là một GIF trong suốt, để khung video không che ảnh bìa.
- Nguồn video do snippet `video-source` chọn: cạnh ngắn tối đa 720 cho lưới.

### 1.5 `<template>` cho hộp xem bộ
- **Vấn đề:** ảnh lớn và video của hộp không được tải khi trang tải.
- **Giải pháp:** in trong `<template data-look-template>` (trình duyệt không tải gì bên trong):

| Phần | Nội dung |
|---|---|
| `[data-look-media]` | Có video mp4: `<video-player data-mode="auto">`. Không: ảnh lớn. Không cả hai: hình giữ chỗ |
| `[data-look-thumbs]` | Chỉ khi ≥ 2 sản phẩm: `role="group"`, mỗi món một `button[data-look-product][data-product-url]`, món đầu `aria-current="true"` |

- Ảnh trong `<template>` ghi thẳng `sizes` và `loading: 'eager'`. **Đừng dùng token ở đây:** `media-tokens` không được đụng ảnh này.
- Video trong hộp: nguồn lớn cạnh ngắn tối đa 1080; thêm nguồn 720 cho màn hình dưới 48em nếu hai URL khác nhau. Giữ `controls` trong HTML, `video-player.js` mới thay bằng một nút play/pause.
- Ảnh nhỏ là nút thường dùng `aria-current`, không phải tab.

### 1.6 Câu lỗi khi video hỏng
- **Vấn đề:** file video lỗi thì người nhìn chỉ thấy nút đứng yên.
- **Giải pháp:** `span[role="status"][data-video-status]` mang sẵn `video.loading` và `video.error`. Bình thường nó `visually-hidden`. Khi `video-player.js` đặt `data-error` trên `<video-player>`, CSS đưa nó ra đầu khung video, chừa nút bên dưới và cột nút đóng, lên, xuống ở bên phải.
- **Ưu điểm:** người nhìn và trình đọc màn hình nhận cùng một câu. Đo ở trang tĩnh: tương phản ≥ 6,2:1, không xê dịch layout.
- **Nhược điểm:** khối CSS này lặp ở `sections/video.liquid` (nợ đã ghi, để refactor).
- Video trên lưới hỏng thì không có câu báo: ảnh bìa vẫn ở đó.

### 1.7 Ảnh lưới in token thay vì giá trị thật
Block không biết vị trí section và số cột, nên in token cho section thay. Ảnh có tỉ lệ trên 0,9 dùng `media-sizes-landscape`: khung là 4:5 (0,8) hoặc vuông, ảnh từ khoảng vuông trở lên bị cắt nên cần nguồn rộng hơn. **Nhược điểm:** block chỉ chạy đúng trong section có gọi `media-tokens`.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Image · `image` | Ảnh, hoặc ảnh bìa của video | **trống** | `.b-gallery-image__image`, ảnh lớn, `poster` | Ngay |
| Video · `video` | Video của bộ | **trống** | Video lưới và video trong hộp | Ngay |
| Products in this image · `products` | Sản phẩm trong bộ | **trống**, tối đa 6 | Link, ô số, ảnh nhỏ trong hộp | Ngay |

`id` cũ `image` và `products` giữ nguyên, nên dữ liệu merchant đã lưu còn nguyên (AC B8).

**Khóa locale:**
| File | Khóa |
|---|---|
| `en.default.json` | `shoppable_gallery.shop_products` (`one`, `other`), `.shop_products_named`, `.editor_empty_item`; `look_view.products_label`; `video.label`, `.play`, `.pause`, `.play_described`, `.pause_described`, `.loading`, `.error` |
| `en.default.schema.json` | `shoppable_gallery.image_block.name`, `.settings.image.label`, `.info`, `.settings.video.label`, `.info`, `.settings.products.label`, `.info` |

Video có `alt` thì tên nút là "Play video: <alt>", không có thì "Play video".

## 3. Cấu trúc HTML
```
li.b-gallery-image[data-look?][shopify_attributes]
  chưa có hình (chỉ editor):  p.b-gallery-image__hint
  0 món:                      img.b-gallery-image__image
  ≥ 1 món:
    a.b-gallery-image__link[data-look-open][href=sản phẩm đầu]
      img[alt=""]
      [video.b-gallery-image__video[data-look-video] + icon play.b-gallery-image__play]
      span.b-gallery-image__badge[aria-hidden] > icon cloth-hanger + .b-gallery-image__count
      span.visually-hidden  ("Shop N products: …")
    [noscript > ul.b-gallery-image__products > li > a.b-gallery-image__product]   ≥ 2 món
    template[data-look-template]
      div.b-gallery-image__look-media[data-look-media] > video-player | img
      [div.b-gallery-image__thumbs[data-look-thumbs] > button.b-gallery-image__thumb]
```
- `data-look` chỉ có khi bộ có hình **và** có sản phẩm. Số "Look 2 of 4" đếm theo đó.
- `alt` lấy từ ảnh, thiếu thì là chuỗi rỗng. Truyền `nil` thì `image_tag` bỏ luôn thuộc tính và axe báo lỗi.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 4 | Luật `.b-gallery-image…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-b-gallery-image-ratio` | `aspect-ratio` của ảnh lưới và khung gợi ý | `4 / 5` | `sections/shoppable-gallery.liquid`, class `s-shoppable-gallery--square`, giá trị `1` |

**Bẫy:**
- Vòng focus của link vẽ **vào trong** ảnh (`::after`): viền trắng giữa hai dải tối, để đọc được trên mọi ảnh. Lưới không có khe và hàng vuốt cắt vòng vẽ ngoài.
- Ô số là đen trên trắng, rê chuột thì đảo màu; viền trong suốt giữ cạnh ở `forced-colors`.
- Nút play/pause trong hộp do `video-player.js` điều khiển qua `data-state` và `hidden`; đổi tên class `__toggle-pause`, `__toggle-play` thì sửa cả luật `[data-state='playing']`.
- Câu lỗi video hiện bằng cách gỡ từng thuộc tính của `visually-hidden`. Đổi `visually-hidden` ở nền tảng thì kiểm lại.

## 5. JavaScript
Block không có JS riêng. Lúc tải: [shoppable-gallery-js.md](shoppable-gallery-js.md). Khi mở hộp: [look-view-js.md](look-view-js.md). Video trong hộp: [video-player-js.md](video-player-js.md). Kế hoạch `home-h3` ghi: chọn block trong editor **không** tự mở hộp.

## 6. Khả năng truy cập
AC 10-A1 ĐẠT (theme dev, Chromium, 1440 và 375): axe của hộp bộ đồ, giữ và trả focus, video trong hộp dừng được bằng phím, reduced motion không tự phát. **CHƯA KIỂM:** xem bộ 3 và 4, `video-caption` ở bộ 2. **CHỜ NGƯỜI:** NVDA, VoiceOver, Safari và cảm ứng thật. Video theo kế hoạch không có phụ đề hay âm thanh điều chỉnh được: video có lời nói cần chữ có sẵn trong hình.

## 7. Hiệu năng
- Nguồn ảnh lưới tối đa 1800 px, 9 cỡ trong `widths`. Khung có `aspect-ratio` nên ảnh có chỗ sẵn trước khi tải.
- Video lưới `preload="none"`; mọi thứ trong `<template>` không tải trước khi mở hộp (AC 09-P1, đo trên trang tĩnh: 0 request).

## 8. Trạng thái và nội dung biên
| Tình huống | Trang khách | Theme editor |
|---|---|---|
| Không ảnh, không video | Không in, kể cả đã chọn sản phẩm | "Choose an image to show it here." |
| Video chưa có ảnh xem trước, có sản phẩm | Ảnh bìa lấy từ sản phẩm đầu | Như trang khách |
| Video có ảnh xem trước, 0 sản phẩm | Chỉ ảnh bìa, không phát | Như trang khách |
| Mọi sản phẩm đang nháp hoặc bị ẩn, có ảnh | Chỉ ảnh (đọc code, chưa thử) | Như trang khách |
| Video trong hộp hỏng | Câu "This video can't be played." đầu khung | Như trang khách |
| Tên sản phẩm có `<` hoặc `&` | Link và `aria-label` in qua `escape`; tên ẩn in qua filter `t` | Như trang khách |

## 9. Phạm vi ảnh hưởng
Chỉ section `shoppable-gallery`. Đổi `video-source`, `icon`, `video-player.js` hoặc `media-tokens` thì kiểm lại block này; xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-gallery` (**chưa có** block video; phần video kiểm ở trang chủ bản demo).
1. `node tools/qa/naming.cjs check blocks/_gallery-image.liquid`: `FAIL=0`.
2. `g1`: ảnh 1 không có ô số; ảnh 2, 3, 4 có ô số 1, 3, 6.
3. `g2`: block thứ hai chưa có ảnh nên bị ẩn (2 ảnh).
4. `g1` khung 4:5, `g2` khung vuông (rộng bằng cao, ±1 px).
5. Bấm ảnh 3 của `g1`: hộp mở, 3 ảnh nhỏ; bấm ảnh 2: hộp không có ảnh nhỏ.
6. Trang chủ: rê chuột lên bộ có video thì phát, rời thì dừng; bật reduced motion thì không phát.
7. `node tools/qa/gallery-cart.cjs chromium 1440 ids`: 0 `id` trùng, 0 dòng `FAIL`.
8. Theme editor: thêm, sửa, xóa ảnh và video, 0 khóa dịch thô. Bước này đang là nợ **E27** (`docs/tasks/editor-debts.md`).

Cập nhật tài liệu này khi: đổi setting, `data-look-*`, token ảnh, nút chỉnh công khai, cách đặt tên link; thêm video vào fixture; hoặc trả xong nợ E27.

## Câu hỏi mở
- Vì sao tối đa 6 sản phẩm mỗi bộ? Kế hoạch chỉ ghi con số. Cần lead xác nhận.
- Các cỡ trong `widths` và giới hạn video 720, 1080 chọn theo căn cứ nào? Chưa được ghi nhận, cần hỏi lead.
