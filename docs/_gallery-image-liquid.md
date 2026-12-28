# _gallery-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_gallery-image.liquid`
Liên quan: [shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) · [shoppable-gallery-js.md](shoppable-gallery-js.md) · [look-view-js.md](look-view-js.md) · [look-product-liquid.md](look-product-liquid.md) · [video-player-js.md](video-player-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md`, `docs/plans/home-upgrade-10.md` · task `docs/tasks/home-feedback-2.md`, `docs/tasks/home-feedback-3.md`

Một "bộ" của section `shoppable-gallery`, in thành một `li`. Nó là ảnh, video, hoặc cả hai. Một sản phẩm và không có video thì cả ảnh là link thường; một sản phẩm có video, hoặc từ hai sản phẩm, thì bấm mở hộp xem bộ (ô "icon móc áo + số" chỉ có từ hai sản phẩm). Viết tay. Tên file bắt đầu bằng `_` nên đây là block riêng tư, hiện chỉ có `sections/shoppable-gallery.liquid` dùng.

**Trách nhiệm duy nhất:** nội dung của một bộ: ô trên lưới, và `<template>` chứa ảnh lớn hoặc video cùng các nút ảnh nhỏ cho hộp xem bộ. Hộp do section in, phần chọn và mua do `look-view.js` đổ vào, `loading` và `sizes` của ảnh lưới do section lo.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Theme block riêng tư, `"tag": null` |
| Nơi dùng | `sections/shoppable-gallery.liquid`, tối đa 12 block mỗi section |
| Yêu cầu | PRD-25, nâng cấp ở PRD-37 |
| JS | Không có file riêng; `shoppable-gallery.js` và `look-view.js` đọc HTML của block |
| CSS | chưa đo lại sau PRD-37 vòng 2, 3 |

**Trước khi sửa tay:** nguồn sự thật là file thật. Giữ nguyên văn ba token `media-sizes`, `media-sizes-landscape`, `media-loading`, thẻ `<template data-look-template>` và các `data-look-*`: section và JS tìm đúng các chữ này. Sai một chữ thì hỏng mà không báo lỗi.

## 1. Quyết định

### 1.1 Dạng in theo ảnh, số sản phẩm và video
| Có hình để hiện? | Số sản phẩm | Video | In ra |
|---|---|---|---|
| Không | bất kỳ | bất kỳ | Không in; trong editor là câu gợi ý |
| Có | 0 | bất kỳ | Chỉ ảnh |
| Có | 1 | không | Link thường tới sản phẩm. **Không** ô số, không `data-look-open`, không `<template>` |
| Có | 1 | có | Link có `data-look-open`, `<template>` (chỉ phần media). **Không** ô số, không ảnh nhỏ, không `<noscript>` |
| Có | Từ 2 | bất kỳ | Link có `data-look-open`, ô số, `<noscript>` link từng sản phẩm, `<template>` có ảnh nhỏ |

Block tính một biến `opens_window`, dùng cho cả `data-look-open` lẫn `<template>`:
```liquid
if product_count > 1
  assign opens_window = true
elsif product_count == 1 and video_url != blank
  assign opens_window = true
endif
```

- **Vấn đề (bộ một món có video):** hộp là nơi duy nhất xem và dừng được video bằng phím hay cảm ứng (chú thích trong code). Người dùng chọn: bộ có video luôn mở cửa sổ, kể cả một sản phẩm (`home-feedback-4`).
- **Được:** khách cảm ứng và bàn phím xem được video; bộ một món không video vẫn đi thẳng tới sản phẩm.
- **Mất:** khi có JS, bộ một món có video không còn link sang trang sản phẩm: bấm là mở cửa sổ, và cột sản phẩm trong cửa sổ đã bỏ "View details" ([shoppable-gallery-liquid.md](shoppable-gallery-liquid.md) mục 1.8). Tắt JS thì link vẫn tới sản phẩm. Bộ này cũng được tính trong "Look x of n" và nút lên/xuống (vì có `<template>`).
- **Cách khác:** giữ link thẳng như trước (A): mất đường xem video cho cảm ứng và bàn phím. Người dùng chọn B.

"Hình để hiện" (`cover`) chọn theo thứ tự:
1. Setting `image`.
2. Không có thì ảnh xem trước của `video`.
3. Vẫn không có, nhưng có video và có sản phẩm: ảnh đại diện của sản phẩm đầu; không có nữa thì hình giữ chỗ `product-1`. Lý do ghi trong code: video chưa có ảnh xem trước không được làm sản phẩm của nó biến khỏi trang.

- Số sản phẩm đếm **cả món hết hàng**. Sản phẩm nháp hoặc bị ẩn vẫn nằm trong danh sách dưới dạng phần tử trống, nên block bỏ qua khi `handle == blank`.
- **Bẫy:** đừng thay vòng lặp đếm bằng `products.size`, vì sẽ đếm cả phần tử trống.
- **Bẫy:** video chỉ dùng được khi bộ có sản phẩm. Bộ 0 sản phẩm chỉ hiện ảnh bìa.

### 1.2 Tên của link kèm tên các món
- **Vấn đề:** ô chỉ có icon `cloth-hanger` và một con số. Người dùng trình đọc màn hình không biết link nào là bộ nào.
- **Giải pháp:** ô số mang `aria-hidden="true"`. Ảnh có `alt` rỗng. Tên của link là đoạn `visually-hidden`: "Shop 3 products: A, B, C" (khóa `shoppable_gallery.shop_products_named`). Bộ một món: "Shop 1 product: A".
- **Ưu điểm:** tên nói rõ số món và món nào.
- **Nhược điểm:** `alt` của ảnh trên lưới không được đọc khi bộ có sản phẩm.

### 1.3 Không có JS vẫn tới được sản phẩm
- **Giải pháp:** ảnh là `<a>` thật tới sản phẩm đầu. Từ 2 sản phẩm, `<noscript>` in thêm link từng sản phẩm. `shoppable-gallery.js` mới thêm `role="button"`.
- **Nhược điểm:** danh sách tên được lặp vòng thêm trong HTML.

### 1.4 Video trên lưới chỉ phát khi rê chuột
- **Vấn đề:** nhiều video cùng tải và chạy thì nặng trang.
- **Giải pháp:** `muted loop playsinline preload="none"`, `aria-hidden`, `tabindex="-1"`, đè lên ảnh và trong suốt. Rê chuột thì phát, JS đặt `data-playing`. Cảm ứng chỉ thấy ảnh bìa. Reduced motion thì không phát.
- Biểu tượng play (đĩa đen 50 %) đánh dấu bộ có video, ẩn khi đang phát.
- **Cái mất:** khách cảm ứng và bàn phím chỉ xem video trong hộp (bộ có video và có sản phẩm nay đều có hộp, mục 1.1).
- Video lưới và video trong hộp tự chạy nên **luôn tắt tiếng**, kể cả khi Theme setting `video_sound` bật.
- `poster` là một GIF trong suốt, để khung video không che ảnh bìa.
- Nguồn video do snippet `video-source` chọn: cạnh ngắn tối đa 720 cho lưới.

### 1.5 `<template>` cho hộp xem bộ (từ 2 sản phẩm, hoặc 1 sản phẩm có video)
- **Vấn đề:** ảnh lớn và video của hộp không được tải khi trang tải.
- **Giải pháp:** in trong `<template data-look-template>` (trình duyệt không tải gì bên trong):

| Phần | Nội dung |
|---|---|
| `[data-look-media]` | Có video mp4: `<video-player data-mode="auto">`. Không: ảnh lớn. Không cả hai: hình giữ chỗ |
| `[data-look-thumbs]` | `role="group"`, mỗi món một `button[data-look-product][data-product-url]`, món đầu `aria-current="true"`. Chỉ in từ 2 sản phẩm |

- Ảnh trong `<template>` ghi thẳng `sizes` và `loading: 'eager'`. **Đừng dùng token ở đây:** `media-tokens` không được đụng ảnh này.
- Video trong hộp: cạnh ngắn tối đa 1080; thêm nguồn 720 cho dưới 48em nếu hai URL khác nhau. Giữ `controls` trong HTML, `video-player.js` mới thay bằng một nút play/pause.
- Ảnh nhỏ là nút thường dùng `aria-current`, không phải tab. `sizes` là `(min-width: 48em) 80px, 48px`.

### 1.6 Câu lỗi khi video hỏng
- **Vấn đề:** file video lỗi thì người nhìn chỉ thấy nút đứng yên.
- **Giải pháp:** `span[role="status"][data-video-status]` mang sẵn `video.loading` và `video.error`, bình thường `visually-hidden`. Khi `video-player.js` đặt `data-error`, CSS đưa nó ra đầu khung video, chừa nút bên dưới và cột nút đóng, lên, xuống bên phải.
- **Ưu điểm:** người nhìn và trình đọc màn hình nhận cùng một câu.
- **Nhược điểm:** khối CSS này lặp ở `sections/video.liquid` (nợ để refactor).
- Video trên lưới hỏng thì không có câu báo: ảnh bìa vẫn ở đó.

### 1.7 Ảnh lưới in token thay vì giá trị thật
Block không biết vị trí section và số cột, nên in token cho section thay. Ảnh có tỉ lệ trên 0,9 dùng `media-sizes-landscape`: khung 4:5 hoặc vuông, ảnh từ khoảng vuông trở lên bị cắt nên cần nguồn rộng hơn. **Nhược điểm:** block chỉ chạy đúng trong section có gọi `media-tokens`.

### 1.8 Ảnh nhỏ xuống hàng thay vì cuộn ngang
- **Vấn đề:** trình duyệt không cuộn tới nút được focus khi nút đã lộ một phần, nên hàng cuộn ngang để ảnh và vòng focus bị cắt (đo được cắt 25 px).
- **Giải pháp:** `.b-gallery-image__thumbs` dùng `flex-wrap: wrap`, bỏ `overflow-x`. Trần bề rộng 23 % hàng (và `17vw` dưới 48em) để 4 ảnh vẫn đứng một hàng ở cột hẹp hoặc chữ 200 %.
- **Ưu điểm:** ảnh đang focus luôn thấy trọn (V5 ĐẠT, theme dev, Chromium).
- **Nhược điểm:** cửa sổ rộng có từ 6 ảnh nhỏ thì xuống hàng hai.
- **Cách khác:** giữ hàng cuộn ngang: loại vì lý do ở trên.

**Cỡ dưới 48em:** ảnh rộng 48 px, khe 4 px theo hình mẫu. Padding đúng bằng vòng focus để vòng không đè ảnh; hai padding tạo khe; `margin-inline` âm cho ảnh đầu thẳng hàng với sản phẩm bên dưới. Nút vẫn ≥ 44 px để dễ chạm.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Image · `image` | Ảnh, hoặc ảnh bìa của video | **trống** | ảnh lưới, ảnh lớn, `poster` | Ngay |
| Video · `video` | Video của bộ | **trống** | Video lưới và video trong hộp | Ngay |
| Products in this image · `products` | Sản phẩm trong bộ | **trống**, tối đa 6 | Link, ô số, ảnh nhỏ trong hộp | Ngay |

`id` `image` và `products` giữ nguyên, nên dữ liệu merchant đã lưu còn nguyên.

| File | Khóa locale |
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
    a.b-gallery-image__link[href=sản phẩm đầu][data-look-open nếu ≥ 2, hoặc 1 có video]
      img[alt=""]
      [video.b-gallery-image__video[data-look-video] + icon play.b-gallery-image__play]
      [span.b-gallery-image__badge[aria-hidden] > icon cloth-hanger + .b-gallery-image__count]   ≥ 2
      span.visually-hidden  ("Shop N products: …")
    [noscript > ul.b-gallery-image__products > li > a.b-gallery-image__product]   ≥ 2
    [template[data-look-template]]                                                 ≥ 2, hoặc 1 có video
      div.b-gallery-image__look-media[data-look-media] > video-player | img
      div.b-gallery-image__thumbs[data-look-thumbs] > button.b-gallery-image__thumb   ≥ 2
```
- `data-look` có khi bộ có hình **và** có sản phẩm, kể cả một món. `look-view.js` chỉ đếm "Look x of n" trên các bộ có `<template>`.
- `alt` lấy từ ảnh, thiếu thì chuỗi rỗng. Truyền `nil` thì `image_tag` bỏ luôn thuộc tính và axe báo lỗi.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 4 | Luật `.b-gallery-image…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}` |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-b-gallery-image-ratio` | `aspect-ratio` của ảnh lưới và khung gợi ý | `4 / 5` | `sections/shoppable-gallery.liquid`, giá trị `1` cho ảnh vuông |

**Bẫy:**
- Vòng focus của link vẽ **vào trong** ảnh (`::after`): viền trắng giữa hai dải tối. Lưới không có khe và hàng vuốt cắt vòng ngoài.
- Ô số là đen trên trắng, rê chuột thì đảo màu; viền trong suốt giữ cạnh ở `forced-colors`.
- Ảnh nhỏ đang chọn đổi 2 px padding thành vạch chân (`forced-colors` vẫn thấy).
- Nút play/pause trong hộp do `video-player.js` điều khiển qua `data-state` và `hidden`; đổi tên `__toggle-pause`, `__toggle-play` thì sửa cả luật `[data-state='playing']`.
- Câu lỗi video hiện bằng cách gỡ từng thuộc tính của `visually-hidden`.

## 5. JavaScript
Block không có JS riêng. Lúc tải: [shoppable-gallery-js.md](shoppable-gallery-js.md). Khi mở hộp: [look-view-js.md](look-view-js.md). Video trong hộp: [video-player-js.md](video-player-js.md). Kế hoạch `home-h3` ghi: chọn block trong editor **không** tự mở hộp.

## 6. Khả năng truy cập
| Hạng mục | Trạng thái |
|---|---|
| a11y vòng 2: trang chủ và các cửa sổ | PASS, axe 0 vi phạm, theme dev |
| Ảnh nhỏ focus thấy trọn ở chữ 200 % (V5) | ĐẠT |
| NVDA, VoiceOver, vuốt trên máy thật | CHỜ NGƯỜI |

Video theo kế hoạch không có phụ đề hay âm thanh điều chỉnh được: video có lời nói cần chữ có sẵn trong hình.

## 7. Hiệu năng
Nguồn ảnh lưới tối đa 1800 px, 9 cỡ trong `widths`. Khung có `aspect-ratio` nên ảnh có chỗ sẵn. Video lưới `preload="none"`; mọi thứ trong `<template>` không tải trước khi mở hộp.

## 8. Trạng thái và nội dung biên
| Tình huống | Trang khách | Theme editor |
|---|---|---|
| Không ảnh, không video | Không in, kể cả đã chọn sản phẩm | "Choose an image to show it here." |
| Video chưa có ảnh xem trước, có sản phẩm | Ảnh bìa lấy từ sản phẩm đầu | Như trang khách |
| Video có ảnh xem trước, 0 sản phẩm | Chỉ ảnh bìa, không phát | Như trang khách |
| Đúng 1 sản phẩm, không video | Link thường, không hộp | Như trang khách |
| Đúng 1 sản phẩm, có video | Mở hộp: video, không ảnh nhỏ | Như trang khách |
| Mọi sản phẩm nháp hoặc ẩn, có ảnh | Chỉ ảnh (đọc code, chưa thử) | Như trang khách |
| Video trong hộp hỏng | Câu "This video can't be played." đầu khung | Như trang khách |
| Tên sản phẩm có `<` hoặc `&` | `escape`; tên ẩn qua filter `t` | Như trang khách |

## 9. Phạm vi ảnh hưởng
Chỉ section `shoppable-gallery`. Đổi `video-source`, `icon`, `video-player.js`, `media-tokens` thì kiểm lại block này; xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-gallery` (**chưa có** block video; phần video kiểm ở trang chủ bản demo).
1. `node tools/qa/naming.cjs check blocks/_gallery-image.liquid`: `FAIL=0`.
2. Bộ một sản phẩm không video: link thường, 0 ô số, 0 `<template>`, bấm vào tới trang sản phẩm.
2b. Bộ một sản phẩm có video: bấm mở hộp; video tắt tiếng có một nút phát/dừng, 0 ảnh nhỏ, 0 ô số; Esc đóng và focus về link. `QA_BASE=<theme dev> node tools/qa/home-feedback-4.cjs chromium 1440` (ca "one" cần `templates/index.qa-hf4.json`): `FAIL=0`.
3. Bộ từ 2 sản phẩm: ô số đúng; bấm thì hộp mở, số ảnh nhỏ bằng số sản phẩm.
4. Ảnh 4:5, bản vuông thì rộng bằng cao (±1 px).
5. Dưới 48em: ảnh nhỏ rộng 48 px, khe 4 px; Tab qua từng ảnh, không ảnh nào bị cắt, kể cả chữ 200 %.
6. Trang chủ: rê chuột lên bộ có video thì phát, rời thì dừng; bật reduced motion thì không phát.
7. `node tools/qa/gallery-cart.cjs chromium 1440 ids`: 0 `id` trùng.
8. Theme editor: thêm, sửa, xóa ảnh và video, 0 khóa dịch thô. Đang là nợ **E27** (`docs/tasks/editor-debts.md`).

Cập nhật tài liệu này khi: đổi setting, `data-look-*`, điều kiện `opens_window`, token ảnh, nút chỉnh công khai, cách đặt tên link; thêm video vào fixture; hoặc trả xong nợ E27.

## Câu hỏi mở
- Vì sao tối đa 6 sản phẩm mỗi bộ? Kế hoạch chỉ ghi con số. Cần lead xác nhận.
- Các cỡ trong `widths` và giới hạn video 720, 1080 chọn theo căn cứ nào? Cần hỏi lead.