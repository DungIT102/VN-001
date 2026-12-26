# shoppable-gallery.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/shoppable-gallery.liquid`
Liên quan: [_gallery-image-liquid.md](_gallery-image-liquid.md) · [product-set-liquid.md](product-set-liquid.md) · [product-set-js.md](product-set-js.md) · [outfits-liquid.md](outfits-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · [site-header-js.md](site-header-js.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Section in một lưới ảnh phong cách. Mỗi ảnh có thể dẫn tới một sản phẩm, hoặc mở ngăn kéo để mua các sản phẩm có trong ảnh. Viết tay. Merchant thêm section trong theme editor; chưa template chính thức nào đặt sẵn nó.

**Trách nhiệm duy nhất:** tiêu đề, lưới, câu báo chung, và quyết định ảnh nào tải sớm. Từng ảnh thuộc block `_gallery-image`, danh sách mua thuộc snippet `product-set`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, chứa block riêng tư `_gallery-image` (tối đa 12) và static block `header-text` id `heading` |
| Yêu cầu | PRD-25, Task.01-02b |
| JS | Không có file riêng. Nạp `product-card.js` và `product-set.js`, chỉ khi có danh sách mua |
| CSS | 1.001 B minified; cộng `_gallery-image` là 2.073 B, trần 2.120 B |
| Không đặt được ở | nhóm header, footer, `custom.overlay` |

**Trước khi sửa tay:** nguồn sự thật là file thật. Section nối với block bằng **chuỗi chữ**: `data-product-set` (do `product-set` in) và các token `media-sizes`, `media-sizes-landscape`, `media-loading`. Đổi một bên thì hỏng mà không báo lỗi.

```
_gallery-image.liquid ──HTML (token ảnh, data-product-set)──► shoppable-gallery.liquid
   ▲            ▲                                               │ media-tokens → loading, sizes
   │ render     │ render                                        │ có data-product-set → câu báo, script
product-set   overlay-dialog (drawer-end)                       ▼
                                                     product-set.js ghi vào câu báo
```

## 1. Quyết định

### 1.1 Nút trên ảnh, không phải chấm trên từng món
- **Vấn đề:** một ảnh có nhiều món, khách cần cách mua từng món.
- **Giải pháp:** nút "Shop N products" mở ngăn kéo có danh sách.

| Cách | Được | Mất |
|---|---|---|
| **A. Nút mở ngăn kéo (chọn)** | Đủ vùng chạm; dùng lại `overlay-dialog` và danh sách của `outfits` | Khách không thấy món nào nằm ở chỗ nào trên ảnh |
| B. Chấm trên từng món | Chỉ đúng chỗ | Merchant phải kéo tọa độ; ảnh bị cắt theo cỡ màn hình thì chấm lệch; chấm sát nhau khó chạm |

### 1.2 Section quyết định `sizes` và `loading`
- **Vấn đề:** block không biết section đứng thứ mấy, cũng không biết lưới có mấy cột.
- **Giải pháp:** block in token, section thay bằng `media-tokens`. `sizes` không đọc được `var()` nên section tính bằng px.

Ví dụ với 4 cột (lề hai bên cộng khe):
| Màn hình | Phần trừ | `sizes` | Bề rộng một ảnh |
|---|---|---|---|
| Từ 75em | `3 × 32 + 64 = 160` | `calc((100vw - 160px) / 4)` | 1440: 320 px |
| Từ 48em | `3 × 20 + 48 = 108` | `calc((100vw - 108px) / 4)` | 768: 165 px |
| Điện thoại | `16 + 40 = 56` | `calc((100vw - 56px) / 2)` | 375: 159,5 px |

- Ảnh ngang bị khung cắt hai bên nên cần nguồn rộng hơn cột. Ảnh 3:2 trong khung 4:5 cần `1,5 / 0,8 = 1,875` lần; trong khung vuông cần `1,5` lần.
- **Bẫy:** các số 64, 48, 40 và 32, 20, 16 chép từ token lề và khe. Đổi token mà quên sửa ở đây thì ảnh vẫn hiện, nhưng trình duyệt tải sai cỡ.

### 1.3 Ảnh nào tải sớm
| Vị trí section | Ảnh 1 | Ảnh khác |
|---|---|---|
| Đầu trang | `eager` và `fetchpriority="high"` | `lazy` |
| Thứ 2, thứ 3 | `eager` | `lazy` |
| Sau vị trí 3 | `lazy` | `lazy` |
| Trang sản phẩm, không đứng đầu | `lazy` | `lazy` |

Dòng cuối là vì ảnh chính của sản phẩm mới là ảnh quan trọng ở trang đó. Section đặt `media_index = 4` để `image-loading` trả về `lazy`.

### 1.4 Câu báo chung bám dưới header
- **Vấn đề:** khách đóng ngăn kéo khi đang thêm hàng thì vùng báo trong form bị ẩn theo, kết quả tới mà không ai thấy.
- **Giải pháp:** một `p[role="status"][data-product-set-notice]` giữa tiêu đề và lưới, `product-set.js` ghi vào đó. Khi có chữ, nó `position: sticky` ngay dưới header.
- **Ưu điểm:** đang ở ảnh cuối vẫn thấy kết quả.
- **Nhược điểm:** nó giữ chỗ dưới header cả khi header đang ẩn, để header hiện lại không đè lên. Link ảnh và nút trên ảnh phải có `scroll-margin` để không bị nó che ([_gallery-image-liquid.md](_gallery-image-liquid.md) mục 4).
- Khi rỗng, thẻ không chiếm chỗ nhưng vẫn được render, vì nó là vùng live.
- Câu báo **không** kèm tên bộ như `outfits`, vì ảnh không có tên. Vì vậy thẻ này không có `data-text-named`. **Bẫy:** truyền `set_name` cho `product-set` ở đây mà không thêm `data-text-named` thì JS lỗi.

### 1.5 Năm cột chỉ có từ 75em
Từ 48em tới dưới 75em, lựa chọn 5 cột chỉ hiện 4, như `collection-tabs`. Lý do ghi trong task: 5 cột ở 768 px chỉ còn 144 px mỗi ảnh.

### 1.6 Dùng khe của trang, không dùng khe của lưới sản phẩm
Lưới dùng `--stf-layout-gutter`. Khe của danh sách sản phẩm là setting và có thể bằng 0: khi đó không còn chỗ cho vòng focus của ảnh có link, và `sizes` không theo được.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Images per row on desktop · `columns_desktop` | Số ảnh mỗi hàng, từ 48em | `3` / **`4`** / `5` | `--stf-s-shoppable-gallery-columns` và `sizes` | Ngay |
| Image shape · `image_shape` | Hình khung ảnh | **`portrait`** (4:5) / `square` | `square` thêm class `s-shoppable-gallery--square`, class này đặt `--stf-b-gallery-image-ratio: 1`; đổi cả `sizes` | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<id>` trên thẻ gốc | Ngay |
| Tiêu đề | Chữ đầu section | "Shop our favorite looks" trong preset | static block `header-text` | Ngay |

Lý do theo kế hoạch: các setting này khác nhau theo từng section. Tỉ lệ ảnh thẻ toàn cục dành cho ảnh sản phẩm, không hợp ảnh phong cách.

Điện thoại luôn 2 cột. Preset có sẵn 4 block ảnh trống.

**Khóa locale của section:** `shoppable_gallery.editor_empty` (`en.default.json`); trong `en.default.schema.json` là `shoppable_gallery.name`, `.settings.columns_desktop.*`, `.settings.image_shape.*`, `.presets.heading`. Khóa của block ở [_gallery-image-liquid.md](_gallery-image-liquid.md) mục 2.

## 3. Cấu trúc HTML
```
div.s-shoppable-gallery.color-{id}[.s-shoppable-gallery--square]
  [div.s-shoppable-gallery__heading > header-text]                            khi tiêu đề có nội dung
  [p.s-shoppable-gallery__notice[role=status][data-product-set-notice]]       khi có product-set
  ul.s-shoppable-gallery__grid[role=list] > các li của _gallery-image
  hoặc p.s-shoppable-gallery__hint                                            0 ảnh, chỉ trong editor
[script product-card.js (defer), product-set.js (module)]                     khi có product-set
```
Section in `ul`, mỗi block in một `li`, theo mô tả của Task.01-02b.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a | Token `--stf-space-…`, `--stf-layout-padding`, `--stf-layout-gutter`, `--stf-z-raised` |
| 4 | Luật `.s-shoppable-gallery…` trong `{% stylesheet %}` |
| 5 | `{% style %}` đặt `--stf-s-shoppable-gallery-columns` theo `section.id`, **chỉ in khi khác 4** |

| Nút chỉnh công khai | Tác dụng | Mặc định | Nơi đang đặt |
|---|---|---|---|
| `--stf-s-shoppable-gallery-columns` | Số ảnh mỗi hàng từ 48em | `4` | `{% style %}` của chính section |

| Biến của file khác | Chủ | Ở đây làm gì |
|---|---|---|
| `--stf-b-gallery-image-ratio` | `blocks/_gallery-image.liquid` | Đặt `1` khi khung vuông |
| `--stf-parent-align` | hợp đồng của các block tiêu đề | Đặt `center` |
| `--stf-sh-height` | `assets/site-header.js` ghi lên `<html>` | Đọc, dự phòng `var(--stf-size-56)` khi JS header không chạy |

**Bẫy:** số mặc định 4 nằm ở ba chỗ: `var(…, 4)`, điều kiện `columns_desktop != '4'` và `default` của schema. Đổi một chỗ thì đổi cả ba.

## 5. JavaScript
Không có JS mới (AC R1 của task). Mở ngăn kéo dùng `command="show-modal"` và `overlay-dialog`; thêm vào giỏ dùng `product-set.js`. Hai thẻ script chỉ in khi HTML của các ảnh có `data-product-set`, vì `product-card.js` không nạp sẵn ở mọi trang.

## 6. Khả năng truy cập
**Đang kiểm, xem `docs/tasks/home-h3.md`** (AC A1 của Task.01-02b: axe ở 375 và 1440, vùng chạm, tương phản chữ trên nút, chữ 200 %, thứ tự Tab ở Firefox). Chưa có kết luận nào.

Những gì code đã làm, chưa phải kết quả kiểm: vùng live cho kết quả, `aria-label` của nút kèm tên các món, `scroll-margin` cho link và nút, vòng focus của link bao cả ảnh. NVDA, VoiceOver, iPhone và theme editor thật: **CHƯA KIỂM**.

## 7. Hiệu năng
| Chỉ số | Đo được | Ngưỡng |
|---|---|---|
| CSS section + block | 1.001 + 1.072 = 2.073 B min (`tools/qa/css-size.cjs`, 2026-12-25) | 2.120 B; còn 47 B |
| Số phần tử DOM trong fixture | `g1` 209, `g2` 49, `g3` 19 | ghi nhận |
| CLS lúc tải, lúc mở và đóng ngăn kéo; 0 request ảnh món khi ngăn kéo đóng | **chưa đo** (AC P1) | CLS ≤ 0,01 |
| Lighthouse, LCP ở vị trí 3 và đầu trang | **chưa đo** (Task.06) | LCP ≤ trang gốc + 0,15 s, Perf ≥ 91 |

Trần ban đầu trong task là 1.500 B (ước tính), con số hiện tại lấy ở Lịch sử task.

## 8. Trạng thái và nội dung biên
| Tình huống | Kết quả |
|---|---|
| 0 ảnh | Trang khách không in gì; editor hiện "Add an image to show this section." |
| Block chưa có ảnh | Ẩn ngoài editor, kể cả khi đã chọn sản phẩm (lead chốt là chủ ý) |
| Không ảnh nào có từ 2 sản phẩm | Không có câu báo, không nạp hai script |
| Thêm hàng ở chế độ ngăn giỏ | Ngăn kéo đóng rồi ngăn giỏ mở; Esc trả focus về nút trên ảnh |
| Thêm hàng ở chế độ ở lại | Ngăn kéo còn mở, có câu báo |
| Đóng ngăn kéo lúc đang gửi rồi lỗi 500 | Câu báo của section hiện lỗi, form vẫn giữ câu lỗi |
| Tắt JS | Mọi sản phẩm khách thấy đều có link; `product-set.js` bị chặn thì form gửi tới trang giỏ |

Bốn dòng cuối là AC N2, N3, đã ĐẠT: N2 ở Chromium 1440 và 375, Firefox và WebKit 1440; N3 ở Chromium và WebKit 1440.

**Đã biết:** WebKit, bấm chuột rồi Esc thì focus về `main`. Đây là lỗi có sẵn của `cart-drawer.js`; bằng bàn phím thì script kiểm vẫn tính lỗi.

## 9. Phạm vi ảnh hưởng
Section gọi `media-tokens`, `header-text`, nạp `product-card.js` và `product-set.js`, đọc `--stf-sh-height`. Đổi một trong các thứ đó thì kiểm lại section này. Danh sách nơi dùng ở [impact-map.md](impact-map.md), mục PRD-25.

Nợ đã ghi trong `docs/refactor-backlog.md`: khung câu báo và khung gợi ý lặp 7 khai báo với `outfits` và `_outfit`.

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-gallery` (section `g1`, `g2`, `g3`).
1. `shopify theme check --path .`: 0 error.
2. `node tools/qa/naming.cjs check sections/shoppable-gallery.liquid`: `FAIL=0`.
3. `node tools/qa/css-size.cjs sections/shoppable-gallery.liquid blocks/_gallery-image.liquid`: tổng ≤ 2.120 B min.
4. Số cột ở 1440: `g1` 4, `g2` 3, `g3` 5. Ở 1024: `g3` còn 4. Ở 375: mọi section 2. Ở 320: trang không cuộn ngang.
5. HTML: `g1` ảnh 1 là `eager` và `fetchpriority="high"`, `g2` ảnh 1 là `eager`, còn lại `lazy`. Không còn chữ `media-loading` hay `media-sizes`.
6. `node tools/qa/gallery-cart.cjs chromium 1440 n2` rồi `n3`: 0 dòng `FAIL` (biến môi trường ghi ở đầu script).

Cập nhật tài liệu này khi: có kết quả AC A1, N1, P1 hoặc Task.06; đổi setting, số block tối đa, token lề và khe, vị trí câu báo, hoặc trần CSS.

## Câu hỏi mở
- Vì sao khung mặc định là 4:5 và số cột mặc định là 4? Kế hoạch chỉ ghi giá trị. Cần chủ dự án hoặc designer xác nhận.
- Trần 12 ảnh: task ghi quyết định D9 (chung lý do "mỗi bộ tới 6 × 50 option"), không nêu căn cứ riêng cho số 12. Cần lead xác nhận.
- `shoppable_gallery.*` mới có tiếng Anh. Thêm ngôn ngữ khác thì cần dịch.
