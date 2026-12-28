# _product-videos.liquid — lý do, giải pháp, ưu nhược điểm

File: `blocks/_product-videos.liquid`
Liên quan: [product-videos-js.md](product-videos-js.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [main-product-liquid.md](main-product-liquid.md) · kế hoạch `docs/plans/product-page-plus.md`, task `docs/tasks/product-page-plus-d.md`

Block riêng tư, viết tay, PRD-19d. Đó là hàng "See it in action": mỗi video của sản phẩm (metafield `custom.action_videos`) là một nút tròn, bấm vào mở hộp thoại phát video. Merchant tự thêm block vào vùng block của `main-product`. Trách nhiệm duy nhất: lọc video dùng được và in markup cho hàng nút, hộp thoại và các `<template>`.

```
metafield custom.action_videos ─► _product-videos.liquid ─┬─► scroll-row (hàng nút tròn)
                                                          ├─► overlay-dialog (khung phát)
                                                          └─► <template> ─click─► product-videos.js ─► <video>
```

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có script nào sinh lại nó.
- Các `data-*`, class `.product-videos__button` và `commandfor` là hợp đồng với [product-videos.js](product-videos-js.md).
- **Bẫy:** đổi tên một `data-*` mà quên sửa JS thì không có lỗi nào hiện ra, chỉ là bấm không chạy.

| Mục | Giá trị |
|---|---|
| Nơi dùng | khai trong `blocks` của `sections/main-product.liquid` |
| Mã PRD | PRD-19d |
| JS | `assets/product-videos.js` (`type="module"`), kèm `scroll-row.js` qua snippet, `overlay-dialog.js` |
| Ngân sách | CSS tính chung 5 file của đợt d: trần 7.350 B min (task mục 5) |

## 1. Quyết định

### 1.1 Video nằm chờ trong `<template>`
**Vấn đề.** Thẻ `<video>` in thẳng vào trang có thể khiến trình duyệt tải video hoặc ảnh chờ dù khách chưa bấm. AC yêu cầu "0 byte trước khi bấm".
**Giải pháp.** Mỗi video một `<template data-video-index="i">`. Nội dung `<template>` là trơ: trình duyệt không tải gì. JS chép bản sao vào `[data-video-stage]` khi bấm.
```liquid
{{- video | video_tag: image_size: '1200x', controls: true, autoplay: false, muted: video_muted, preload: 'none', playsinline: true, class: 'product-videos__video' | replace: '<img ', '<img alt="" ' -}}
```
`video_muted` là `true`, trừ khi Theme setting `video_sound` bật ([settings-schema-json.md](settings-schema-json.md) mục 3g). Thuộc tính `muted` này là nguồn mà [product-videos.js](product-videos-js.md) đọc khi phát.
**Ưu.** Video không tải lúc vào trang.
**Nhược.** Không JS thì không phát được, nên `@media (scripting: none)` ẩn cả block. HTML trang nặng thêm theo số video.
- `video_tag` mặc định `preload="metadata"` và ảnh chờ cỡ `small`: phải đặt lại cả hai.
- `replace` thêm `alt=""` cho ảnh dự phòng: thiếu nó axe báo `image-alt` (task mục 5, vòng sửa T02).

**Cách khác đã cân nhắc.** Task không ghi phương án khác cho điểm này (xem Câu hỏi mở).

### 1.2 Dùng `overlay-dialog`
**Vấn đề.** Cần hộp thoại có trả focus, khóa cuộn, đóng bằng Esc.

| Lựa chọn (task 3.2) | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| `overlay-dialog` (chọn) | các hành vi trên có sẵn | thêm một điểm dừng Tab | Có |
| `<dialog>` riêng | markup gọn | lặp lại các hành vi đó | Không |

Block gọi `render 'overlay-dialog'` với `variant: 'modal'`, `title_hidden: true` (tiêu đề vẫn là tên hộp thoại cho trình đọc màn hình), `class: 'product-videos__dialog'`. Nút tròn mở bằng `command="show-modal"` và `commandfor`.

### 1.3 Đếm video hợp lệ trước
Tên nút là "Play video i of n", nên `n` phải biết trước khi in nút đầu. Vòng lặp đầu chỉ đếm mục có `media_type == 'video'` và `preview_image` khác rỗng; vòng sau mới in. Ví dụ metafield có 6 file, 1 là ảnh: `n` = 5.
Được: số đúng. Mất: lặp danh sách hai lần. Kết quả được gom bằng `capture` thành 3 chuỗi (nút, ảnh nhỏ, template).

### 1.4 Tiêu đề mặc định không in nghiêng
Mặc định nay là `See it in action @stylist` (trước đây `See it in action <em>@stylist</em>`).
**Vấn đề.** `<em>` kéo theo phông nghiêng `dmsans_i4`, 32 KB, ưu tiên VeryHigh, chỉ để phục vụ một chữ.
**Giải pháp.** Bỏ `<em>` trong `product_videos.settings.heading.default` (Task.06a; người dùng "Làm cả 2", 2026-12-22).
**Ưu.** Đo sau khi sửa: 0 request phông nghiêng.
**Nhược.** Khác chữ nghiêng mặc định cũ. Merchant vẫn in nghiêng được, khi đó phông lại tải.
- **Đừng coi đây là sửa LCP:** lợi ích về mili giây nằm trong nhiễu đo. Phép tách từng thấy −148 ms nhưng không lặp lại ở điều kiện nghiệm thu (cộng cả sửa ảnh hover: −23 ms, z −0,98). Lợi ích chắc chắn là bớt byte.
- **Lưu ý:** đổi `default` không đổi heading của block đã thêm vào template (giá trị đã lưu). Hành vi nền tảng này chưa kiểm trong dự án.

## 2. Setting và tham số
| Setting · id | Chỉnh gì | Mặc định | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading` (`inline_richtext`) | tiêu đề hàng | **See it in action @stylist** | `<h2>` của `scroll-row`; dạng chữ thuần làm tên nút mũi tên | Ngay |

Ngoài setting của block, block đọc Theme setting `video_sound` (mặc định tắt, hiệu lực Ngay).

Trước khi truyền vào `scroll-row`, `heading` được lọc bằng `safe-rich-text` (`inline: true`) qua `capture`, vì `scroll-row` coi `heading` là đã an toàn. Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Để trống `heading`: không in `<h2>`; tên mũi tên dùng `products.videos.title`. Vì `heading` có thể chứa HTML, `row_label` đi qua `strip_html`, đổi `&nbsp;` và `&amp;` rồi `strip`.

Đầu vào: `closest.product` (dự phòng `product`). Schema có `"tag": null` (không thẻ bọc) và một preset. Dữ liệu: metafield `custom.action_videos`, danh sách file video; `info` của setting hướng dẫn merchant tạo.

Khóa dịch: `products.videos.{title,dialog_title,play,position,previous,next}`; `product_videos.{name,settings.heading.{label,info,default}}`.

## 3. Cấu trúc HTML
```
product-videos#ProductVideos-<block.id>
├─ scroll-row.product-videos__row → ul → li.product-videos__item
│    └─ button.product-videos__button[data-index][commandfor] → img.product-videos__thumb[alt=""]
├─ dialog#ProductVideosDialog-<block.id>.product-videos__dialog
│    ├─ div.product-videos__player → [data-video-stage] · [data-video-prev] · [data-video-next]
│    ├─ p.visually-hidden[role=status][data-video-status][data-label]
│    ├─ ul.product-videos__thumbs → button[data-video-thumb][data-index]
│    └─ template[data-video-index]  (mỗi video một cái)
└─ script product-videos.js
```
Ảnh trong nút có `alt=""` vì tên nút đến từ `aria-label`.

## 4. CSS
Tầng 4 (`{% stylesheet %}`), không có `{% style %}`. Chú thích nằm trong `{% comment %}` phía trên.

| Selector | Vì sao |
|---|---|
| `.product-videos__item` | 96px dưới 48em (thấy 3 hình và một phần hình thứ tư ở 375); từ 48em năm hình chia cột, 56–128px |
| `.overlay-dialog.product-videos__dialog` | hai class để thắng cỡ của `modal`, không phụ thuộc thứ tự bundle; phủ kín màn hình, nền tối |
| `.product-videos__dialog :focus-visible` | vòng focus của `base.css` theo màu chữ scheme, không thấy trên nền đen |
| `html:has(.product-videos__dialog[open])` | bỏ `scrollbar-gutter` để không còn dải sáng cạnh màn đen |
| `mask-image` (dưới 48em) | mờ mép phải khi còn để cuộn; tắt khi hết, khi hàng tĩnh, khi đang focus. Trình duyệt không có `:has` thì không mờ |
| `.product-videos__player` | dưới 48em hai nút ở dưới video; từ 48em ở hai bên, không đè lên |
| `forced-colors` | vẽ `Highlight` cho ảnh nhỏ đang xem |

**Bẫy còn nợ (P2, `docs/refactor-backlog.md` 2026-12-23):** ở 1440 video rộng 1200px lúc mở (theo ảnh chờ `1200x`), nạp xong thành 1264px, nhảy nhẹ một lần. Hướng đề xuất: cho video kín khung với `object-fit: contain`, rồi kiểm lại thanh điều khiển của video dọc. Chưa sửa.

## 5. JavaScript
Xem [product-videos-js.md](product-videos-js.md).

## 6. Khả năng truy cập
- Tên nút "Play video i of n"; `aria-haspopup="dialog"`; nút trước/sau và ảnh nhỏ có `aria-label`.
- Báo cáo đợt d (T07-A1): axe 4.14.1, 375 và 1440, hộp thoại video mở: 0 vi phạm.
- **CHỜ NGƯỜI:** video mẫu có lời thoại thì cần phụ đề (WCAG 1.2.2). Block không tự tạo được phụ đề. NVDA/VoiceOver cũng chờ người.
- Tỉ lệ tương phản từng cặp màu: không có số trong báo cáo (chưa đo).

## 7. Hiệu năng
| Mục | Kết quả |
|---|---|
| Video lúc tải | 0 request trước khi bấm; bấm hình 1 chỉ tải video 1 (T03a-P1, `prd19d-action.cjs network`, chạy lại 2026-12-23 trên 5191d8d, Chromium) |
| Ảnh | `lazy`; ảnh nút tối đa 300px, ảnh nhỏ 200px |
| LCP trang đủ ba phần đợt d | 2.644 ms so 2.571 ms trang không có (+74); mobile, `BLOCK=theme`, 12 lượt. Vẫn > 2,5 s, để đợt refactor |

## 8. Trạng thái biên
| Trạng thái | Kết quả |
|---|---|
| Không có video dùng được | không in gì |
| 1 video | không nút trước/sau, không ảnh nhỏ |
| Hai block cùng loại | id theo `block.id`, không trùng |
| Đổi biến thể | block không đổi (metafield ở cấp sản phẩm, ngoài các `data-product-region`) |
| Không JS | ẩn cả block |

## 9. Phạm vi ảnh hưởng
Chỉ `main-product` khai block. File dùng chung nó gọi: `scroll-row`, `overlay-dialog`, `icon` (`arrow-left`, `arrow-right`). Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm có 5 video: 5 nút tròn, 5 `<template data-video-index>`, 0 `<video>` ngoài `<template>`.
3. Tab Network, tải trang và cuộn hết, chưa bấm: 0 request `.mp4`, `.m3u8`, `.mov`.
4. Sản phẩm 1 video: 0 `[data-video-next]`, 0 `[data-video-thumb]`. Sản phẩm không metafield: 0 `product-videos`.
5. Xóa `heading`: 0 `h2` trong block, tên mũi tên "Next: Videos".
6. axe ở 375 và 1440, hộp thoại mở: 0 vi phạm.
7. Tiếng: `video_sound` tắt thì cả 5 `<video>` trong `<template>` có `muted` (`prd19d-action.cjs dialog` FAIL=0, đã đo); bật thì không có `muted`. **Hộp thoại khi BẬT: CHƯA KIỂM.** `tools/qa/video-sound.cjs` không mở hộp thoại này.

Cập nhật tài liệu này khi: đổi `data-*`, đổi metafield hoặc setting, sửa lỗi 1200 → 1264px, hay thêm phụ đề.

## Câu hỏi mở
- Cách khác cho việc nạp video (ví dụ lấy qua Section Rendering API) có được cân nhắc không? Chưa thấy ghi; hỏi lead.
- Video có cần phụ đề không (chủ dự án)?
