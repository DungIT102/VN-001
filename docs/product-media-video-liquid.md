# product-media-video.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/product-media-video.liquid`
Liên quan: [_product-media-liquid.md](_product-media-liquid.md) · [quick-view-liquid.md](quick-view-liquid.md) · [quick-view-js.md](quick-view-js.md) · [carousel-slider-js.md](carousel-slider-js.md) · [_product-videos-liquid.md](_product-videos-liquid.md) · [impact-map.md](impact-map.md) · task `docs/tasks/product-3d-media.md`

Snippet in trình phát của MỘT video sản phẩm: thẻ `<video>` cho video tải lên, `<iframe>` cho YouTube hoặc Vimeo. Viết tay, có từ PRD-29 T03b (2026-12-25). Trang sản phẩm và xem nhanh cùng gọi nó. Trách nhiệm duy nhất: markup trình phát. Slide bao ngoài, kích thước và việc dừng video thuộc nơi gọi.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Không có generator.
- Sửa ở đây là đổi hai nơi cùng lúc (mục 3).
- Snippet không có `{% stylesheet %}`, không JS, không khóa dịch.

## 1. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `media` | media | có | — | Media có `media_type` là `video` hoặc `external_video`. Loại khác: không in gì, không báo lỗi |
| `class` | string | có | — | Class của nơi gọi, đặt lên trình phát. Nơi gọi định cỡ qua class này |
| `loading` | string | không | `lazy` | `eager` cho trình phát hiện ngay khi gallery xuất hiện |

Đầu ra:
| `media_type` | Filter của Shopify | Tham số cố định |
|---|---|---|
| `video` | `video_tag` | `image_size: '1200x'`, `controls: true`, `autoplay: false`, `preload: 'metadata'`; `muted` theo setting (mục 2.4) |
| `external_video`, host `vimeo` | `external_video_url` rồi `external_video_tag` | `muted: '1'` hoặc `'0'` theo setting |
| `external_video`, host khác (YouTube) | `external_video_url` rồi `external_video_tag` | `mute: '1'` hoặc `'0'` theo setting |

Snippet đọc thêm Theme setting `video_sound` (không phải tham số `render`): tắt hoặc chưa lưu thì video bắt đầu tắt tiếng.

## 2. Quyết định
### 2.1 Tách thành snippet dùng chung
- **Vấn đề.** Theme Store yêu cầu xem nhanh có rich media, mà trước đó chỉ trang sản phẩm phát được video. Chép hai filter sang section quick view là lặp code.
- **Giải pháp.** Chuyển đoạn video của `_product-media` vào snippet, hai nơi cùng gọi.
- **Ưu.** Bản vá `alt=""` (mục 2.2) chỉ viết một lần cho hai nơi này.
- **Nhược.** Snippet in cả khoảng trắng quanh thẻ. Nơi nào nối chuỗi thì phải `capture` rồi `strip`, như `_product-media` đang làm.
- **Cách khác.** Kế hoạch ban đầu (`docs/plans/product-3d-media.md`) giữ video như cũ và chỉ tách snippet cho mô hình 3D. Task đổi thành tách riêng `product-media-video` (mục D8). Lý do đổi chưa được ghi chi tiết.

### 2.2 Chèn `alt=""` cho ảnh dự phòng
- **Vấn đề.** `video_tag` in thêm một `<img>` không có `alt` bên trong `<video>`, dành cho trình duyệt không phát được video (WCAG 1.1.1).
- **Giải pháp.** `| replace: '<img ', '<img alt="" '`.
- **Bẫy:** cách này dựa vào chuỗi `<img ` do Shopify sinh ra. Shopify đổi markup thì `alt` biến mất mà không báo lỗi.

### 2.3 Không tự phát, không tự có kích thước
- Video tải lên khai `autoplay: false`; snippet không truyền tùy chọn tự phát nào cho video ngoài.
- Kích thước do class của nơi gọi quyết định, để chỗ được giữ trước khi trình phát tải xong. **Bẫy:** quên khai CSS cho class truyền vào thì trình phát về cỡ mặc định của trình duyệt.

### 2.4 Tiếng lúc bắt đầu theo Theme setting `video_sound` (`home-feedback-4`)
- **Vấn đề.** Người dùng yêu cầu mọi video bắt đầu tắt tiếng, và bật hay tắt nằm trong setting.
- **Giải pháp.**
```liquid
if settings.video_sound
  assign video_muted = false
  assign muted_flag = '0'
endif
...
echo media | external_video_url: mute: muted_flag | external_video_tag: class: class, loading: video_loading
```
YouTube gọi tham số là `mute`, Vimeo gọi là `muted`. `external_video_url` chuyển nguyên tham số sang trình phát. Vì thế phải rẽ theo `media.host`.
- **Ưu.** Khách vẫn tự bật hay tắt tiếng bằng điều khiển của trình phát.
- **Nhược.** Một setting cho mọi video, không bật riêng từng video. Bảng so phương án: [settings-schema-json.md](settings-schema-json.md) mục 3g.
- **Bẫy:** đổi `mute` thành `muted` cho YouTube (hay ngược lại) thì không có lỗi nào hiện ra, chỉ là tiếng sai.
- **Đã kiểm / chưa kiểm** (task `home-feedback-4`): video tải lên và YouTube thật, cả tắt lẫn bật: `video-sound.cjs` FAIL=0. **Vimeo CHƯA KIỂM** (cửa hàng không có sản phẩm thử).

## 3. Nơi gọi (Grep `render 'product-media-video'`, 2026-12-25)
| File | `class` | `loading` |
|---|---|---|
| `blocks/_product-media.liquid` | `product-media__video` | `eager` cho media đầu, còn lại `lazy` |
| `sections/quick-view.liquid` | `quick-view__video` | như trên |

`blocks/_product-videos.liquid` KHÔNG gọi snippet này; nó có đoạn `replace` tương tự của riêng nó.

Ví dụ (từ `{% doc %}`):
```liquid
{%- render 'product-media-video', media: media, class: 'product-media__video', loading: 'lazy' -%}
```

## 4. Khả năng truy cập
| Mục | Hiện trạng | Nguồn |
|---|---|---|
| Tên trình phát | Shopify đặt theo `alt` của media; `alt` trống thì theo tên sản phẩm. `aria-label` trên `<video>`, `title` trên `<iframe>` | `{% doc %}` của snippet |
| Tab vào trình phát ở slide khuất | Không do snippet xử lý. `carousel-slider.js` đặt `inert` cho slide khuất có `<iframe>` hoặc `<video controls>`, ở cả hai nơi gọi ([carousel-slider-js.md](carousel-slider-js.md) mục 16) | code, commit c02e5854 |
| Video không có `alt` trên trang thật | **CHƯA KIỂM** | commit f6f4797b |
| NVDA/VoiceOver, iPhone | **CHƯA KIỂM** | commit f6f4797b |

**Chuyển slide (FIX-57):** video của slide vừa rời tự dừng, ở trang sản phẩm và xem nhanh. **Bẫy:** `carousel-slider.js` nhận ra video nhờ thuộc tính `controls`. Bỏ `controls: true` ở snippet này thì slide khuất không còn được canh, và không có lỗi nào hiện ra.

**Nợ:** trên WebKit, phím mũi tên bên trong trình phát vẫn đổi slide; trình phát Vimeo thật chưa thử.

## 5. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Sản phẩm có video tải lên: mỗi slide video có 1 `<video controls>`, không có `autoplay`; mọi `<img>` bên trong có `alt=""`.
3. Sản phẩm có YouTube (`/products/qa-video`): slide đó có 1 `<iframe>` có `title`.
4. Truyền một media ảnh: snippet in 0 phần tử.
4b. `video_sound` tắt: `<video>` có `muted`, iframe YouTube có `mute=1`, Vimeo có `muted=1`. Bật: `<video>` không `muted`, `mute=0` / `muted=0`. `QA_BASE=<theme dev> node tools/qa/video-sound.cjs off` rồi `on`: `FAIL=0` (không kiểm Vimeo).
5. Kiểm cả hai nơi gọi: trang sản phẩm, và xem nhanh (`tools/qa/quick-view-video.cjs`, `tools/qa/quick-view-video-a11y.cjs`: 0 dòng `FAIL`).

Cập nhật tài liệu này khi: thêm tham số, đổi tùy chọn của hai filter, có nơi gọi thứ ba, hoặc `carousel-slider.js` đổi cách nhận ra trình phát.

## Câu hỏi mở
- `blocks/_product-videos.liquid` có nên gọi chung snippet này không? Chưa thấy ghi nhận; cần hỏi lead.
- Lý do chọn `image_size: '1200x'`: chưa được ghi nhận (chuyển nguyên từ `_product-media`).
