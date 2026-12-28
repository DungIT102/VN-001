# shoppable-gallery.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/shoppable-gallery.liquid`
Liên quan: [_gallery-image-liquid.md](_gallery-image-liquid.md) · [shoppable-gallery-js.md](shoppable-gallery-js.md) · [look-view-js.md](look-view-js.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [video-player-js.md](video-player-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md`, `docs/plans/home-upgrade-10.md` · task `docs/tasks/home-upgrade-10.md`, `docs/tasks/home-feedback-2.md`, `docs/tasks/home-feedback-3.md` · [look-product-liquid.md](look-product-liquid.md)

Section in một lưới ảnh và video phong cách. Ảnh có từ 2 sản phẩm, hoặc có video và 1 sản phẩm, là một "bộ": bấm vào thì mở hộp xem bộ, trong đó mua được từng sản phẩm và đi sang bộ khác. Ảnh có đúng 1 sản phẩm và không video chỉ là link tới sản phẩm đó. Viết tay. `templates/index.json` đang đặt sẵn section này ở trang chủ; merchant cũng thêm được trong theme editor.

**Trách nhiệm duy nhất:** tiêu đề, lưới, khung rỗng của hộp xem bộ, và quyết định ảnh lưới nào tải sớm. Ảnh và nội dung của từng bộ thuộc block `_gallery-image`. Việc đổ nội dung vào hộp thuộc `look-view.js`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, chứa block riêng tư `_gallery-image` (tối đa 12) và static block `header-text` id `heading` |
| Yêu cầu | PRD-25, nâng cấp ở PRD-37 mục 10 |
| JS | `shoppable-gallery.js` nạp khi trang tải (chỉ khi có ít nhất một bộ); `look-view.js` chỉ nạp khi bấm |
| CSS | Trước vòng 2: 3.193 B minified / 986 B gzip, cộng `_gallery-image` là 6.646 / 1.858 B (`tools/qa/css-size.cjs`, 2026-12-28). Sau vòng 2 và 3: chưa đo riêng, xem mục 7 |
| Không đặt được ở | nhóm header, footer, `custom.overlay` |

**Trước khi sửa tay:** nguồn sự thật là file thật. Section nối với block và JS bằng **chuỗi chữ**: token `media-sizes`, `media-sizes-landscape`, `media-loading`, thẻ `<template data-look-template>`, và các `data-look-*`. Đổi một bên thì hỏng mà không báo lỗi.

```
_gallery-image.liquid ──li[data-look] + <template data-look-template>──► shoppable-gallery.liquid
                                                                          │ media-tokens → loading, sizes
                                                                          │ overlay-dialog (modal, một hộp)
                                                                          ▼
shoppable-gallery.js ──bấm ảnh, import──► look-view.js ──fetch──► <url sản phẩm>?section_id=quick-view
                                                │ dưới 48em: <url sản phẩm>?section_id=look-product
                                                │ import product-form.js, product-card.js, video-player.js
```

## 1. Quyết định

### 1.1 Bấm cả ảnh để mở hộp xem bộ
- **Vấn đề:** một ảnh có nhiều món, khách cần xem và mua cả bộ.
- **Giải pháp:** cả ảnh là một link tới sản phẩm đầu tiên, góc dưới có ô "icon móc áo + số sản phẩm". Khi JS chạy, bấm vào mở hộp xem bộ. Ảnh có **từ 2** sản phẩm làm vậy (vòng 2, người dùng: "Chỉ cho bộ sưu tập có từ 2 sản phẩm lên"). Từ vòng 4 (`home-feedback-4`), ảnh có video và 1 sản phẩm cũng mở hộp (hộp không có ảnh nhỏ, không nhãn đếm; mất: khi có JS không còn link sang trang sản phẩm, xem [_gallery-image-liquid.md](_gallery-image-liquid.md) mục 1.1). Ảnh có 1 sản phẩm, không video: link thẳng tới sản phẩm, không hộp, không tính trong nút lên/xuống.
- **Ưu điểm:** đúng yêu cầu "Shop our favorite looks như Styled on you: theo bộ, có cả video, bấm vào thì xem nhanh cả bộ". JS hỏng thì link vẫn tới sản phẩm.
- **Nhược điểm:** thêm một lần tải khi mở hộp. Khách không thấy món nào nằm ở đâu trên ảnh.

| Cách | Được | Mất |
|---|---|---|
| **A. Hộp xem bộ (hiện tại)** | Đi được giữa các bộ; chọn biến thể và mua ngay trong hộp; trang chủ không nặng thêm lúc tải | Một lần fetch cho mỗi sản phẩm được xem |
| B. Nút "Shop N products" mở ngăn kéo (bản trước) | Mọi sản phẩm in sẵn, không fetch | Không xem được video lớn và không đi giữa các bộ |

### 1.2 Section quyết định `sizes` và `loading` của ảnh lưới
- **Vấn đề:** block không biết section đứng thứ mấy, cũng không biết lưới có mấy cột.
- **Giải pháp:** block in token, section thay bằng `media-tokens`. Lưới tràn viền, không khe, nên bề rộng một ảnh chỉ là bề rộng cửa sổ chia cho số cột. Dưới 48em là hàng vuốt, mỗi thẻ rộng 80 %.

| Màn hình | `sizes` (4 cột) | Ví dụ |
|---|---|---|
| Từ 75em | `calc(100vw / 4)` | 1440: 360 px |
| Từ 48em | `calc(100vw / 4)` | 768: 192 px |
| Điện thoại | `calc(80vw)` | 375: 300 px |

- Ảnh ngang bị khung cắt hai bên nên cần nguồn rộng hơn cột. `sizes` của ảnh ngang nhân thêm `crop_factor`: ảnh 3:2 trong khung 4:5 cần `1,5 / 0,8 = 1,875`; trong khung vuông cần `1,5`.
- **Ảnh trong `<template>` không dùng token.** `media-tokens` chỉ dành cho ảnh lưới; ảnh lớn trong hộp ghi sẵn `sizes` và `loading` ([_gallery-image-liquid.md](_gallery-image-liquid.md) mục 1.5).

### 1.3 Ảnh nào tải sớm
| Vị trí section | Ảnh 1 | Ảnh khác |
|---|---|---|
| Đầu trang | `eager` và `fetchpriority="high"` | `lazy` |
| Thứ 2, thứ 3 | `eager` | `lazy` |
| Sau vị trí 3 | `lazy` | `lazy` |
| Trang sản phẩm, không đứng đầu | `lazy` | `lazy` |

Dòng cuối là vì ảnh chính của sản phẩm mới là ảnh quan trọng ở trang đó. Section đặt `media_index = 4` để `image-loading` trả về `lazy`.

### 1.4 Một vùng báo trong hộp xem bộ
- **Vấn đề:** hộp đổi nội dung (đang tải, đổi bộ, đang thêm, lỗi). Người dùng trình đọc màn hình cần nghe mỗi việc một lần.
- **Giải pháp:** một `p[role="status"][data-look-status]` nằm trong hộp, mang sẵn chữ đã dịch ở `data-loading`, `data-error`, `data-adding`, `data-added`, `data-failed`, `data-position`. `look-view.js` chọn chữ rồi ghi vào.
- **Ưu điểm:** không có chữ nào viết cứng trong JS. Thẻ nằm ngoài dòng chảy (`position: absolute`) nên hiện chữ không đẩy nội dung.
- **Nhược điểm:** khi có chữ, nó là một hộp đè lên góc trên trái của hộp xem bộ. Nợ đã ghi trong task: nó có thể che câu lỗi video vài giây.

**Kiểu của ô này (vòng 4).**
- **Vấn đề.** Người dùng muốn ô "Look 3 of 4" bỏ viền đen, thẩm mỹ hơn.
- **Giải pháp.** Nền `--stf-color-on-media`, chữ `--stf-color-overlay` (cùng cặp với nút lên/xuống bên cạnh), `border-radius: var(--stf-radius-xl)`, `box-shadow: var(--stf-shadow-sm)`, viền `--stf-border-thin` **trong suốt**. Ô cũng chứa "Adding", "Added" và câu lỗi: một dòng ra dạng viên, hai dòng ra hộp bo tròn.
- **Được:** cùng ngôn ngữ với nút bên cạnh, không phụ thuộc màu scheme. `forced-colors` bỏ nền và bóng, viền trong suốt hiện thành khung.
- **Mất:** không còn theo màu nền của color scheme. **Bẫy:** đừng xóa viền trong suốt, `forced-colors` sẽ mất khung.

**Ô khi chữ phóng to trên điện thoại (Task.06, 2026-12-29).**
- **Vấn đề.** Ở 320 px, chữ 200 %, câu lỗi dài cao 8 dòng và che kín nút phát/dừng video.
- **Giải pháp.** Dưới 48em và khung cửa sổ < 19rem: ô rời lớp phủ, nằm trong luồng giữa ảnh và sản phẩm, `sticky` dưới nút đóng. Chữ thường không đổi.
- **Được:** không che nút nào của ảnh. Đo trên theme dev, Chromium: nút video bị che 0 % ở 320, 375 và 1440 (trước 100 % ở 320 chữ 200 %).
- **Mất:** ô hiện ra thì đẩy phần sản phẩm xuống; ở chữ 150–175 %, cao 812 px, nút "Add to cart" đang focus có thể trôi dưới mép màn hình. Cuộn qua ảnh thì ô che một dải nội dung ở đầu cửa sổ.

### 1.5 Năm cột chỉ có từ 75em
Từ 48em tới dưới 75em, lựa chọn 5 cột chỉ hiện 4, như `collection-tabs`. Lý do ghi ở task `docs/tasks/home-h3.md`: 5 cột ở 768 px chỉ còn 144 px mỗi ảnh (số đo lúc lưới còn khe).

### 1.6 Lưới tràn viền, không khe
- **Vấn đề:** kế hoạch PRD-37 ghi nhận video mẫu có "4 ảnh/video tràn viền, sát nhau".
- **Giải pháp:** lưới không `gap`, không lề. Tiêu đề vẫn có lề `--stf-layout-padding`.
- **Nhược điểm:** không còn chỗ quanh ảnh cho vòng focus, và hàng vuốt cắt vòng vẽ ra ngoài. Vì vậy vòng focus vẽ **vào trong** ảnh ([_gallery-image-liquid.md](_gallery-image-liquid.md) mục 4).

### 1.7 Một hộp cho cả section
- **Vấn đề:** mỗi bộ một hộp thì 12 bộ in 12 hộp.
- **Giải pháp:** section in **một** `overlay-dialog` (`variant: 'modal'`, `id` là `LookView-<section.id>`, `title_hidden`), chỉ khi có ít nhất một bộ (từ 2 sản phẩm, hoặc 1 sản phẩm có video). Nội dung của bộ nằm trong `<template>` của block, tới lúc mở mới chép vào.
- **Ưu điểm:** ảnh, video của hộp không được tải khi trang tải.
- **Nhược điểm:** section đếm số bộ bằng cách `split` chuỗi `<template data-look-template>`. **Đổi cách viết thẻ này trong block thì hộp biến mất mà không báo lỗi.**

Nút lên, xuống chỉ in khi có từ 2 bộ. Ở bộ đầu và cuối, nút mang `aria-disabled="true"` chứ không `disabled`, để giữ focus.

### 1.9 Nút lên, xuống: icon nhỏ, cách nhau 16 px, giữa mép ảnh
- **Vấn đề:** người dùng muốn "tăng khoảng cách giữa 2 button" (vòng 2) và thu nhỏ icon (vòng 3). Ở màn nhỏ hoặc chữ 200 %, cặp nút dễ chui xuống dưới nút đóng.
- **Giải pháp:**
  - Icon là `arrow-left` / `arrow-right` xoay 90° (class `s-shoppable-gallery__step-icon`), như slideshow; trước là `chevron-up` / `chevron-down`. Cỡ `--stf-size-16` (trước 20 px), nút vẫn 44 px để dễ chạm.
  - Khe là `--stf-local-s-shoppable-gallery-steps-gap: min(var(--stf-space-16), 5vw, 5svh)` (trước 4 px). `vw`, `svh` giữ khe khỏi nở theo chữ trên màn nhỏ.
  - Dưới 48em cặp nút nằm giữa mép phải ảnh. `min(...)` trong `inset-block-end` hạ nó xuống khi giữa ảnh sẽ đụng nút đóng; `max(...)` giữ nó ở đáy khi không còn chỗ.
  - Dưới 48em ảnh lớn thấp bớt trên máy thấp: `max-height: min(60svh, max(var(--stf-size-320), 100svh - var(--stf-size-384)))`, để "Add to cart" còn trong màn (384 px là chỗ cho ảnh nhỏ và khối sản phẩm), và không dưới 320 px khi chữ to.
- **Ưu điểm:** icon gọn, vùng chạm không đổi; không JS.
- **Nhược điểm:** công thức khó đọc; đổi cỡ nút, lề hay cỡ nút đóng phải sửa số 44 và 3 × 44 trong công thức. Lượt đầu, màn thấp (394×660, 375×667) bị hụt nút thêm giỏ 5–12 px; sau lượt sửa đã thấy trọn (đáy 658, css-builder đo trên trang tĩnh).

### 1.10 Chừa chỗ cho nút đang focus; lề khối ảnh nhỏ
- **Vấn đề:** hộp đã cuộn, Shift+Tab về một nút thì nút có thể nằm dưới nút đóng (WCAG 2.4.11, focus không bị che).
- **Giải pháp:** `.overlay-dialog__body` có `scroll-padding-block-start: calc(var(--stf-size-64) + var(--stf-size-44))`. 64 là dải của nút đóng, 44 là một nút: Firefox không cuộn tới nút đã lọt một phần trong vùng đệm, nên phần bị che phải nằm hẳn ngoài.
- **Nhược điểm:** khi Tab, hộp cuộn chừa nhiều hơn dải bị che.
- Lề hai bên khối ảnh nhỏ (`__thumbs-slot`) là `min(var(--stf-space-24), 8vw)`, khớp lề của `look-product` bên dưới.

### 1.8 Cột sản phẩm: `quick-view` từ 48em, `look-product` dưới 48em
Từ 48em, phần chọn biến thể và mua không viết lại: `look-view.js` lấy cột thông tin của section `quick-view` qua Section Rendering API (tải HTML của một section riêng), bỏ phần ảnh của nó (cơ chế: [look-view-js.md](look-view-js.md)). Từ vòng 2 nó bỏ thêm số lượng, "Buy it now" và "View details" (hằng `LEFT_OUT`) theo yêu cầu "Bản xem nhanh chỉ có button Add to cart"; thêm giỏ gửi số lượng 1. Mất: từ hộp không còn đường tới trang sản phẩm. Quick view ở nơi khác không đổi.

**Dưới 48em (vòng 3).**
- **Vấn đề:** người dùng muốn điện thoại chỉ có thông tin như hình mẫu.
- **Giải pháp:** `look-view.js` tải section `look-product` khi mở: ảnh nhỏ bên trái; tên, giá, **một** ô chọn mọi biến thể bên phải; "Add to cart" hết bề ngang. Section này không có `presets` nên không nằm trong danh sách thêm của editor. Cột `[data-look-product-content]` chừa sẵn `min-height` 280 px (`--stf-size-200` + `--stf-size-80`), từ 48em vẫn là `--stf-size-360`.
- **Ưu điểm:** HTML trang chủ không thêm ô chọn (13 sản phẩm × mọi biến thể làm trang nặng).
- **Nhược điểm:** thêm một section; trên điện thoại không có ô màu; mỗi sản phẩm vẫn cần một lần tải.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Images per row on desktop · `columns_desktop` | Số ảnh mỗi hàng, từ 48em | `3` / **`4`** / `5` | `--stf-s-shoppable-gallery-columns` và `sizes` | Ngay |
| Image shape · `image_shape` | Hình khung ảnh | **`portrait`** (4:5) / `square` | `square` thêm class `s-shoppable-gallery--square`, class này đặt `--stf-b-gallery-image-ratio: 1`; đổi cả `sizes` | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<id>` trên thẻ gốc | Ngay |
| Tiêu đề | Chữ đầu section | "Shop our favorite looks" trong preset | static block `header-text` | Ngay |

Lý do theo kế hoạch: các setting này khác nhau theo từng section. Tỉ lệ ảnh thẻ toàn cục dành cho ảnh sản phẩm, không hợp ảnh phong cách.

Điện thoại luôn là hàng vuốt, một thẻ và một phần thẻ sau. Preset có sẵn 4 block ảnh trống.

**Khóa locale:**
| File | Khóa |
|---|---|
| `en.default.json` | `shoppable_gallery.editor_empty`; `look_view.title`, `.previous`, `.next`, `.position`; `quick_view.loading`, `.error`; `product_card.adding`, `.added`, `.add_error` |
| `en.default.schema.json` | `shoppable_gallery.name`, `.settings.columns_desktop.*`, `.settings.image_shape.*`, `.presets.heading`; `settings.color_scheme` |

Khóa của block ở [_gallery-image-liquid.md](_gallery-image-liquid.md) mục 2.

## 3. Cấu trúc HTML
```
shoppable-gallery.s-shoppable-gallery.color-{id}[.s-shoppable-gallery--square]
    [data-look-view-src][data-product-form-src][data-product-card-src][data-video-player-src]
  [div.s-shoppable-gallery__heading > header-text]                    khi tiêu đề có nội dung
  ul.s-shoppable-gallery__grid[role=list] > các li của _gallery-image
  hoặc p.s-shoppable-gallery__hint                                    0 ảnh, chỉ trong editor
  [overlay-dialog#LookView-<section.id>.s-shoppable-gallery__dialog]  khi có ≥ 1 bộ
     div.s-shoppable-gallery__look
       __look-media > [data-look-slot=media] + __steps > button[data-look-step="-1"|"1"]
       __look-info  > [data-look-slot=thumbs] + [data-look-product-content]
     p.s-shoppable-gallery__status[role=status][data-look-status]
[script shoppable-gallery.js (module)]                                khi có ≥ 1 bộ (look_count > 0)
```
- `<shoppable-gallery>` là custom element, mặc định inline, nên CSS đặt `display: block`.
- Bốn `data-*-src` là URL asset do Liquid in, vì JS không tự biết đường dẫn asset.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a | Token `--stf-space-…`, `--stf-size-…`, `--stf-layout-padding`, `--stf-color-overlay`, `--stf-color-on-media`, `--stf-z-raised` |
| 4 | Luật `.s-shoppable-gallery…` trong `{% stylesheet %}` |
| 5 | `{% style %}` đặt `--stf-s-shoppable-gallery-columns` theo `section.id`, **chỉ in khi khác 4**; với 5 cột in thêm luật trả về 4 ở 48em tới 74.99em |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-s-shoppable-gallery-columns` | Số ảnh mỗi hàng từ 48em | `4` | `{% style %}` của chính section |

| Biến của file khác | Chủ | Ở đây làm gì |
|---|---|---|
| `--stf-b-gallery-image-ratio` | `blocks/_gallery-image.liquid` | Đặt `1` khi khung vuông |
| `--stf-parent-align` | hợp đồng của các block tiêu đề | Đặt `center` |
| `--stf-od-inset` | `snippets/overlay-dialog.liquid` | Đọc để tính kích thước hộp |

Bố cục hộp:

| Điều kiện | Kết quả |
|---|---|
| Dưới 48em | Toàn màn hình; ảnh trên (khung vuông, cao tối đa theo công thức mục 1.9), khối `look-product` dưới; hộp trạng thái dừng trước nút đóng, lề trong `min(var(--stf-space-16), 3vw)` để câu lỗi còn trên màn ở 320 px chữ to |
| Từ 48em | Rộng `min(1024, …)`, cao `min(720, …, 72vw)` (tính theo token `--stf-size-1024`, `--stf-size-720`) |
| Từ 48em và panel rộng từ `37.5rem` (container `shoppable-look`) | Hai cột 7 : 5, chỉ cột phải cuộn |

**Bẫy:**
- Số mặc định 4 nằm ở ba chỗ: `var(…, 4)`, điều kiện `columns_desktop != '4'` và `default` của schema. Đổi một chỗ thì đổi cả ba.
- Giới hạn `72vw` giữ cột ảnh gần tỉ lệ 4:5 ở cửa sổ hẹp; `sizes` của ảnh lớn trong block dựa vào điều này.
- Điều kiện container viết bằng `rem`, nên chữ phóng to thì hộp quay về một cột.
- Section ghi đè `.overlay-dialog__panel`, `__header`, `__close`, `__body` vì `overlay-dialog` không có nút chỉnh cho chúng. `naming.cjs check` báo `FAIL=5` (N1); task ghi lead nhận là ngoại lệ, để refactor.
- `.s-shoppable-gallery__media-slot` nằm ngoài dòng chảy và `.s-shoppable-gallery__product` có `min-height`: khung có sẵn cỡ trước khi nội dung về, để không nhảy layout.

## 5. JavaScript
| File | Nạp khi nào | Việc |
|---|---|---|
| `shoppable-gallery.js` | Trang tải, khi có ít nhất một bộ. Trước vòng 4 có thêm biến `has_script` cho ảnh một sản phẩm có video; nay ảnh đó đã là bộ nên biến bị bỏ | Biến link thành nút mở hộp, xử lý Space, phát video khi rê chuột. Xem [shoppable-gallery-js.md](shoppable-gallery-js.md) |
| `look-view.js` | Lần bấm đầu tiên | Mở hộp, đổi bộ, đổi sản phẩm, đổi ô chọn của `look-product`, mua. Xem [look-view-js.md](look-view-js.md) |

Video trong hộp và video rê chuột trên lưới luôn tắt tiếng, không theo setting `video_sound` (tự chạy).

**Tắt JS:** ảnh là link tới sản phẩm đầu tiên (hoặc sản phẩm duy nhất); bộ có từ 2 sản phẩm còn có link từng sản phẩm trong `<noscript>`. `look-view.js` bị chặn thì bấm ảnh đi tới trang sản phẩm.

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe của hộp bộ đồ; hộp giữ và trả focus | ĐẠT (AC 10-A1) | theme dev, Chromium, 1440 và 375 |
| Dừng video trong hộp bằng phím; reduced motion không tự phát | ĐẠT (10-A1) | như trên |
| Đổi bộ, đang thêm, id không trùng | ĐẠT (09-N2, N3, A1) | trang tĩnh |
| Bộ 3 và 4; `video-caption` ở bộ 2; các nút axe `color-contrast` incomplete | **CHƯA KIỂM** | ghi ở task |
| NVDA, VoiceOver, Safari và cảm ứng thật | **CHỜ NGƯỜI** | 10-A2 |
| Vòng 3: ô chọn không cắt giá trị thành "…" (lần đầu KHÔNG ĐẠT, đã sửa) | `select-fit.cjs` FAIL=0 (12 ô; 375, 320, 375 chữ 200 %). Giá trị dài hơn dữ liệu thử vẫn có thể bị "…" | theme dev, Chromium, WebKit, Firefox |
| Vòng 3: nút focus không nằm dưới nút đóng; ảnh nhỏ đang focus thấy trọn (V4, V5) | ĐẠT | theme dev, Chromium |
| Vòng 3: `home-feedback-3.cjs` 375 | FAIL=0 | theme review, Chromium |
| Vòng 3: cùng script ở 1440 trên theme review | **CHƯA KIỂM** (cửa hàng trả HTML thay JSON giỏ; nghi bị chặn tạm, chưa chứng minh). Cùng code ở 1440 trên theme dev đạt | task `home-feedback-3` |
| Vòng 3: sản phẩm hết hàng, sản phẩm chỉ có link, qua mốc 48em khi đang mở | **CHƯA KIỂM** trên cửa hàng | task `home-feedback-3` |
| Thông báo "Added" đọc đúng một lần qua NVDA, VoiceOver (G2) | **CHỜ NGƯỜI** | task `home-feedback-3` |

Nợ P2: thân hộp thoại có `tabindex="0"` mà không có tên (có sẵn, `overlay-dialog.liquid`); sản phẩm một biến thể đã hết hàng thì focus ở lại cột trống tên.

## 7. Hiệu năng
| Chỉ số | Đo được | Nguồn |
|---|---|---|
| CSS section + block, trước vòng 2 | 6.646 B min / 1.858 B gzip | `css-size.cjs`, 2026-12-28 |
| CSS 4 file của vòng 3 (`look-product`, `shoppable-gallery`, `outfit-set`, `slideshow`), trước và sau lượt sửa a11y | 4.388 → 4.579 B gzip | task `home-feedback-3`, trước lần chỉnh số CSS cuối |
| Trước khi bấm: request `look-view.js`, video, ảnh hộp | 0 (AC 09-P1) | trang tĩnh |
| Mở hộp ở CPU ×4 | 72 ms (ngưỡng ≤ 200 ms) | trang tĩnh |
| Lighthouse **cả trang chủ** (không riêng section) | mobile Perf 85, A11y 100, LCP 2,66 s; desktop Perf 97, A11y 100, LCP 1,22 s | theme review, Lighthouse 13.6, trung vị 3 lượt, 2026-12-28 |

CLS riêng của section trên trang thật (10-P1): chưa đo. Mobile Perf của trang chủ chưa đạt mục tiêu 91.

Trần CSS từng file (kể cả 2.120 B ở task `home-h3`) đã bỏ từ 2026-12-28 (`CLAUDE.md` §1); cổng là Perf, LCP, CLS của trang.

## 8. Trạng thái và nội dung biên
| Tình huống | Kết quả |
|---|---|
| 0 ảnh | Trang khách không in gì; editor hiện "Add an image to show this section." |
| Block không có ảnh lẫn video dùng được | Ẩn ngoài editor |
| Ảnh có đúng 1 sản phẩm, không video | Link thẳng tới sản phẩm, không nhãn đếm, không hộp |
| Ảnh có đúng 1 sản phẩm, có video | Mở hộp, không nhãn đếm, không ảnh nhỏ |
| Không ảnh nào là bộ | Không có hộp, không nạp script |
| Chỉ 1 bộ | Hộp không có nút lên, xuống |
| Sản phẩm không tải được (lỗi 500, mất mạng) | Đi tới trang sản phẩm đó |
| Thêm vào giỏ thành công | Hộp đóng |
| Đóng hộp rồi request thêm giỏ lỗi | Không có câu báo (nợ, cần sửa `product-form.js`) |
| Sản phẩm bán theo gói đăng ký | Dưới 48em: `look-product` chỉ có link "Choose options" (cả khi trên 250 biến thể). Từ 48em: không mua được trong cột xem nhanh (có sẵn từ trước, ở backlog) |

## 9. Phạm vi ảnh hưởng
Section gọi `media-tokens`, `header-text`, `overlay-dialog`, `icon`; lúc chạy dùng section `quick-view` (từ 48em), section `look-product` (dưới 48em), `product-form.js`, `product-card.js`, `video-player.js`. Đổi một trong các thứ đó thì kiểm lại hộp xem bộ. Danh sách nơi dùng ở [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-gallery` (section `g1`, `g2`, `g3`). Fixture này **chưa có** block video; bản demo ở `/` có hai.
1. `shopify theme check --path .`: 0 error.
2. `node tools/qa/naming.cjs check sections/shoppable-gallery.liquid`: `FAIL=5`, đúng 5 dòng `.overlay-dialog…`. Nhiều hơn là lỗi mới.
3. `node tools/qa/css-size.cjs sections/shoppable-gallery.liquid blocks/_gallery-image.liquid`: ghi lại số mới (6.646 B min là số trước vòng 2, không còn là mốc).
4. Số cột ở 1440: `g1` 4, `g2` 3, `g3` 5. Ở 1024: `g3` còn 4. Ở 375: hàng vuốt, thẻ rộng 80 %. Ở 320: trang không cuộn ngang.
5. HTML: `g1` ảnh 1 là `eager` và `fetchpriority="high"`, `g2` ảnh 1 là `eager`, còn lại trong lưới là `lazy`. Không còn chữ `media-loading` hay `media-sizes`.
6. `node tools/qa/gallery-cart.cjs chromium 1440 n2` rồi `n3`: 0 dòng `FAIL` (biến môi trường ghi ở đầu script). `tools/qa/gallery-a11y.cjs` còn viết cho ngăn kéo cũ, **đừng dùng** tới khi sửa.

7. `node tools/qa/home-feedback-3.cjs` trên theme dev ở 375 và 1440: FAIL=0. Icon bước 16 px, nút ≥ 44 px, không đè nút đóng.
8. `QA_BASE=<địa chỉ theme dev> node tools/qa/select-fit.cjs chromium`: FAIL=0.
9. `QA_BASE=<địa chỉ theme dev> node tools/qa/home-feedback-4.cjs chromium 1440` và `375`: FAIL=0. Ô "Look x of n": không thấy viền, `border-radius` ≥ 8 px, không đè nút nào; ảnh một sản phẩm có video mở hộp (cần `/?view=qa-hf4`).

Cập nhật tài liệu này khi: đổi setting, số block tối đa, `data-*` của hộp, bố cục hộp; có số đo 10-P1; thêm video vào fixture; sửa `gallery-a11y.cjs`.

## Câu hỏi mở
- Vì sao khung mặc định là 4:5 và số cột mặc định là 4? Kế hoạch chỉ ghi giá trị. Cần chủ dự án hoặc designer xác nhận.
- Trần 12 ảnh: task `home-h3` ghi quyết định D9 theo lý do của danh sách mua cũ (in sẵn mọi biến thể). Nay không còn in danh sách đó. Cần lead xác nhận có giữ số 12 không.
- `shoppable_gallery.*` và `look_view.*` mới có tiếng Anh. Thêm ngôn ngữ khác thì cần dịch.
