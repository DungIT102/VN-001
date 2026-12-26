# reveal-on-scroll.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/reveal-on-scroll.liquid`
Liên quan: [theme-liquid.md](theme-liquid.md) mục 1k · [base-css.md](base-css.md) · [custom-liquid-liquid.md](custom-liquid-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · kế hoạch [reveal-on-scroll](plans/reveal-on-scroll.md) · task [reveal-on-scroll](tasks/reveal-on-scroll.md)

Snippet làm các section trượt nhẹ 24px lên chỗ của mình khi khách cuộn tới. Viết tay, không có JavaScript. Nó làm một việc với hai phần: in đúng một thuộc tính `data-reveal-on-scroll` vào thẻ `<main>`, và mang theo CSS bám vào thuộc tính đó. Nơi gọi duy nhất là `layout/theme.liquid`; layout quyết định bật hay tắt.

**Trạng thái kiểm (2026-12-26):** code đã rà; chuyển động, giảm chuyển động và link neo đạt trên trang thật ở ba trình duyệt (mục 6.1). Hiệu năng P1, P2 đạt. **Chưa kiểm:** NVDA/VoiceOver; N2, N4, P2 ngoài Chromium.

## 0. Trước khi sửa tay

| Câu hỏi | Trả lời |
|---|---|
| Nguồn sự thật | File snippet. Không có script nào sinh ra hay ghi đè nó |
| Thiết kế Figma | Không có |
| Tham số | Không có |
| Mặc định | **Bật**: cả hai setting mặc định `true`, nên hiệu ứng có ngay trên mọi cửa hàng |
| JavaScript | 0 byte |
| CSS | 561 B minified, 344 B gzip (`tools/qa/css-size.cjs`); trần của task: 1.200 B |

**Bẫy:** snippet được gọi *bên trong* thẻ mở `<main …>`. Thêm bất kỳ thẻ HTML nào vào file là vỡ thẻ `<main>` của mọi trang.

### Setting

| Setting id | Mặc định | Hiệu lực |
|---|---|---|
| `animations_enable` | bật | **Ngay**. Công tắc chung; hiện chỉ hiệu ứng này đọc nó |
| `animations_reveal_on_scroll` | bật | **Ngay**. Tắt một trong hai là hết hiệu ứng |
| `animations_style`, `animations_page_transition` | `style_1`, bật | **Chưa nối**. Người dùng quyết giữ lại trong schema, chưa làm |

## 1. Vì sao dùng `animation-timeline: view()`

**Vấn đề.** Muốn section trượt vào đúng lúc nó xuất hiện. Animation thường chạy theo giây, bắt đầu ngay khi tải trang, nên section ở dưới đã chạy xong trước khi khách cuộn tới.

**Giải pháp.** `animation-timeline: view()` thay đồng hồ bằng vị trí của phần tử trong màn hình: cuộn tới đâu, animation chạy tới đó.

```css
animation: sn-reveal-on-scroll-in linear backwards;
animation-timeline: view(block 0);
animation-range: entry 0% entry 50%;
```

**Vì sao `view(block 0)`, không phải `view()`.** `block 0` nghĩa là đo từ đúng mép màn hình. Viết `view()` trống thì trình duyệt đo từ mép đã trừ `scroll-padding` của `html`. Ở trang sản phẩm, `snippets/sticky-buy.liquid` đổi `scroll-padding-bottom` từ `auto` thành 81px lúc thanh mua hiện ra. Mốc trượt dời theo, section đang trượt giật lùi: đo được ở 375px, độ dịch tăng từ 14,5 lên 20,5px giữa lúc cuộn xuống. Với `block 0` thì hết giật (mục 6.1).

`entry 0%` là lúc mép trên của section chạm đáy màn hình. `entry 50%` là giữa chặng đi vào. Ví dụ section cao 600px, màn hình 900px: bắt đầu khi mép trên vừa chạm đáy màn hình, xong khi đã thấy 300px.

| Lựa chọn | Được | Mất |
|---|---|---|
| **CSS `view()`, chỉ trượt (chọn)** | 0 JS, không giảm tương phản, không chạm section đầu trang | Trình duyệt cũ không có hiệu ứng; hiệu ứng nhẹ |
| CSS `view()`, mờ dần và trượt | Rõ hơn | Rủi ro điểm a11y (mục 2) |
| JS `IntersectionObserver` | Chạy ở mọi trình duyệt | JS trên mọi trang; JS lỗi thì nội dung có thể kẹt ở trạng thái ẩn |

**Trình duyệt không hỗ trợ thì section đứng yên**, nội dung hiện đủ, vì mọi luật nằm trong `@supports (animation-timeline: view())`. Theo task: Chrome và Edge từ bản 115, Safari từ bản 26 có hỗ trợ; Firefox bản ổn định chưa chắc. Cả ba trình duyệt của bộ công cụ thử (Chromium 159, Firefox 159, WebKit 27.2) đều hỗ trợ.

## 2. Vì sao chỉ trượt 24px, không mờ dần

- **Vấn đề.** Section đang mờ thì chữ nhạt đi. Axe hoặc Lighthouse chấm đúng lúc đó có thể báo trượt tương phản. Nội dung `opacity: 0` cũng có thể làm chậm LCP.
- **Giải pháp.** Keyframe chỉ có `from { transform: translateY(var(--stf-space-24)); }`. Không khai `to`, nên đích là vị trí gốc. Chữ luôn đậm đủ.
- **Được.** `transform` không đẩy nội dung bên cạnh, không đổi chiều cao trang.
- **Mất.** Hiệu ứng nhẹ. Hai section khác màu nền đứng cạnh nhau thì lúc trượt lộ một dải nền trang, cao tối đa 24px.
- **Cách khác.** Cho các con bên trong trượt để nền đứng yên: loại, vì nhiều animation mỗi section và phải bám cấu trúc của 10 file. Trượt 16px là phương án lùi nếu 24px quá lộ.

Quãng 24px và dải nền đã được chủ dự án chốt (mục 9).

## 3. Section nào trượt

```css
[data-reveal-on-scroll] > .shopify-section ~ .shopify-section:has(> :is(…10 class…))
  :not(:has(.b-custom-liquid), :target, :has(:target))
```

(Trong file, selector viết liền một dòng, không có khoảng trắng trước `:not`.)

| Phần selector | Việc | Vì sao |
|---|---|---|
| `[data-reveal-on-scroll] >` | Chỉ con trực tiếp của `<main>` khi setting bật | Header, footer, overlay group nằm ngoài `<main>` nên không bị chạm |
| `.shopify-section ~ .shopify-section` | **Bỏ section đầu tiên** | Đó là nội dung chính hoặc ảnh LCP |
| `:has(> :is(…))` | Danh sách trắng theo class gốc của section | Mục 3.1 |
| `:not(:has(.b-custom-liquid))` | Bỏ `rich-text` có block Custom Liquid | Mã ngoài có thể chứa `position: fixed` |
| `:not(:target, :has(:target))` | Bỏ section là đích, hoặc chứa đích, của link `#…` | Trình duyệt cuộn tới vị trí đang dịch; section về chỗ thì đích chui lên tối đa 24px, có thể nằm dưới header dính |

### 3.1 Vì sao là danh sách trắng

- **Vấn đề.** Phần tử cha có `transform` trở thành khung chứa của mọi `position: fixed` bên trong. Thanh mua dính ở đáy màn hình sẽ nhảy theo section.
- **Giải pháp.** Chỉ 10 section đã đọc code và biết là an toàn mới được trượt.
- **Cách khác.** Danh sách đen ("bỏ section có `fixed`"): loại, vì `apps`, `home`, `custom-liquid` chứa mã của app hoặc merchant, không biết trước bên trong có gì.
- **Mất.** **Section mới mặc định đứng yên**, phải khai tay (mục 5).

| Class được trượt | File |
|---|---|
| `.s-rich-text` | `sections/rich-text.liquid` |
| `.s-faq` | `sections/faq.liquid` |
| `.s-contact-form` | `sections/contact-form.liquid` |
| `.featured-collections` | `sections/featured-collections.liquid` |
| `.s-collection-tabs` | `sections/collection-tabs.liquid` |
| `.s-media-columns` | `sections/media-columns.liquid` |
| `.s-press-quotes` | `sections/press-quotes.liquid` |
| `.product-recommendations` | `sections/product-recommendations.liquid` |
| `.trust-icons` | `sections/trust-icons.liquid` |
| `.s-video` | `sections/video.liquid` |

`.trust-icons` ở footer group không trượt, vì nằm ngoài `<main>`.

| Section bị loại | Lý do |
|---|---|
| `main-product`, `main-cart`, `main-collection` | Có thanh `fixed`, ngăn kéo hoặc dialog; `main-collection` còn đo vị trí so với màn hình bằng JS |
| `image-with-text`, `shop-the-image`, `shoppable-gallery`, `outfits` | Có cột dính (`sticky`); hai cái sau còn mở dialog |
| `apps`, `home`, `custom-liquid` | Mã ngoài có thể dùng `fixed` |
| `main-page`, `main-search`, `main-list-collections`, `collection-banner`, `slideshow` | Nội dung chính hoặc ảnh đầu trang; `slideshow` đã có chuyển động riêng |
| `announcement-bar`, `countdown-timer` | Quá thấp (khoảng 40px): trượt 24px là quá nửa chiều cao |

`sticky` không hỏng hẳn khi cha có `transform`, chỉ lệch tối đa 24px lúc section đang vào. Vì vậy `image-with-text` và `shop-the-image` có thể thêm sau, nhưng cần tiêu chí kiểm riêng cho cột dính.

## 4. Các luật CSS còn lại

| Luật | Vì sao | Nếu làm khác |
|---|---|---|
| `animation-timeline`, `animation-range` viết **sau** `animation` | Viết tắt `animation` đặt lại cả hai về mặc định | Viết trước thì hiệu ứng mất timeline cuộn |
| `backwards` | Section đứng sẵn ở vị trí thấp 24px trước khi vào màn hình, không giật; chạy xong thì không giữ gì | `both` hoặc `forwards` làm section mãi là một lớp xếp chồng riêng |
| `linear` | Tiến độ đi thẳng theo tay cuộn | — |
| `@media (prefers-reduced-motion: no-preference)` bọc tất cả | Luật chung ở `base.css` chỉ rút ngắn thời lượng; animation này chạy theo vị trí cuộn, không theo giây, nên luật chung **không tắt được** | Bỏ `@media` này là khách chọn giảm chuyển động vẫn thấy section trượt |
| `:has(>` cho danh sách trắng | Chỉ nhìn một cấp, trình duyệt ít phải tính lại khi DOM đổi | `:has()` quét sâu chỉ dành cho `.b-custom-liquid` và `:target` |

### 4.1 Bật tắt bằng thuộc tính

| Lựa chọn | Được | Mất |
|---|---|---|
| **Thuộc tính trên `<main>`, CSS tĩnh trong `{% stylesheet %}` (chọn)** | Một điều kiện ở layout; đúng 5 tầng CSS | Tắt rồi CSS (561 B) vẫn có thể nằm trong bundle, không khớp phần tử nào |
| `{% style %}` trong snippet | Tắt là 0 byte | Luật tĩnh nằm sai tầng; thêm CSS inline mỗi trang |

## 5. Khai thêm một section mới

1. Kiểm section và **mọi block, snippet nó gọi**: không có `position: fixed`, không có cột `sticky`, không nhận block `@app` hay Custom Liquid, không có JS đo vị trí so với màn hình. Có một thứ thì để section đứng yên.
2. Kiểm section không phải nội dung chính của trang và cao hơn hẳn 48px (24px phải dưới nửa chiều cao).
3. Lấy class của phần tử gốc, là **con trực tiếp** của `.shopify-section`. Class nằm sâu hơn thì `:has(>` không khớp.
4. Thêm class vào danh sách trong `:is(…)` ở `snippets/reveal-on-scroll.liquid`. Không sửa file section.
5. Thêm cùng class vào hằng `ALLOWED` của `tools/qa/reveal-on-scroll.cjs`, và một dòng vào bảng mục 3.1.
6. Section cố ý đứng yên thì ghi lý do vào khối `{% comment %}` của snippet.

**Đổi tên class gốc của một trong 10 section thì hiệu ứng mất mà không báo lỗi.** Sửa tên ở cả snippet này.

## 6. Khả năng truy cập và hiệu năng

| Mục | Trạng thái |
|---|---|
| Giảm chuyển động | Không luật nào áp dụng, section đứng yên (đo ở mục 6.1) |
| Tương phản | Không đổi: không có `opacity` |
| Link neo | Section chứa đích không trượt (đo ở mục 6.1) |
| Tắt bằng setting thật (Chromium) | Ba tổ hợp tắt × 3 trang: thẻ main như khi chưa có tính năng, 0 animation |
| Section bị loại, thanh mua dính, ngăn giỏ (Chromium) | 8 trang: section đầu, image-with-text, rich-text có custom-liquid đứng yên; thanh mua và ngăn giỏ lệch 0 px lúc một section đang trượt (375×812) |
| axe khi section đang trượt dở, Tab hết trang (Chromium) | Hiệu ứng thêm 0 vi phạm ở 22 điểm dừng; mọi phần tử của theme nằm trọn màn hình |
| Lighthouse Accessibility | 100 ở mọi lượt (trang chủ, collection, sản phẩm) |
| LCP | Section đầu không bao giờ trượt. Section thứ hai có thể đã ló ra lúc tải nếu section đầu thấp. Lighthouse trước/sau trên tên miền thật (mobile, đo chung 4 block): LCP trang chủ 2.643 → 2.508, collection 2.566 → 2.511, sản phẩm 3.162 → 3.164 ms; A11y 100, CLS 0; chi tiết ở tasks/reveal-on-scroll.md. Khi cuộn, CPU chậm 4 lần: không thêm long task (trung vị 0 và 0) |
| CLS, cuộn ngang, tác vụ dài | **Chưa đo** trên trang thật |

`product-recommendations` và `video` dùng `IntersectionObserver`; điểm kích hoạt lệch tối đa 24px, đã chấp nhận.

### 6.1 Kết quả trên trang thật (2026-12-26)

Chromium, Firefox, WebKit; 1440×900 và 375×812.

| Lệnh | Kiểm gì | Kết quả |
|---|---|---|
| `n1` | Section trượt đúng quãng | 27/27 lượt (9 trang thử × ba trình duyệt); đủ 10/10 loại section ở mốc 25 % |
| `steady` | Đổi `scroll-padding` giữa quãng trượt thì section không giật lùi | 12/12 |
| `n3` | Giảm chuyển động, hoặc không hỗ trợ: đứng yên | Đạt |
| `n5` | Link `#…` dừng đúng chỗ | 24/24 ca, lệch 0px |

## 7. Phạm vi ảnh hưởng

Mọi trang dùng layout (R4), nhưng chỉ section thuộc danh sách trắng từ vị trí thứ hai trở đi thực sự dịch chuyển. Thêm phần tử `position: fixed` vào một trong 10 section đó thì phải gỡ class khỏi danh sách.

## 8. Tự kiểm tra khi sửa file này

Script: `tools/qa/reveal-on-scroll.cjs` với `n1`, `n3`, `n5`, `steady`. Trang thử: `/?view=qa-home-h1`; đổi bằng biến `ROS_PATH`.

1. Bật cả hai setting: thẻ `<main>` có đúng một `data-reveal-on-scroll`. Tắt một trong hai: không có thuộc tính, 0 animation tên `sn-reveal-on-scroll-in`.
2. Section thuộc danh sách, cao hơn 200px: ở 25% chặng vào thì dịch xuống hơn 0 và không quá 24px; từ 50% trở đi là 0px; `opacity` luôn là 1.
3. Section đầu trang, `image-with-text`, `rich-text` có Custom Liquid: 0 animation.
4. Bật giảm chuyển động: cuộn hết trang, `transform` của mọi `.shopify-section` là `none`.
5. Mở link `#…` tới tiêu đề trong section thuộc danh sách: điểm dừng lệch không quá 1px so với khi gỡ thuộc tính khỏi `#MainContent`.
6. Trang sản phẩm ở 375px: thanh mua dính cách đáy lệch không quá 1px so với khi gỡ thuộc tính.
7. `theme check --path .`: 0 error. `tools/qa/css-size.cjs`: không quá 1.200 B minified.
8. `steady` trên trang sản phẩm có `product-recommendations` (`?view=qa-product-recommendations`): FAIL = 0, độ dịch chỉ giảm khi cuộn xuống. Đổi `view(block 0)` thành `view()` thì lệnh này phải FAIL.

## 9. Đã chốt với chủ dự án (2026-12-26)

- Giữ quãng 24px, chấp nhận dải nền giữa hai section khác màu.
- Bốn section có cột dính hoặc hộp thoại đứng yên.

Cập nhật tài liệu này khi: thêm hoặc bớt class trong danh sách, đổi quãng trượt, nối `animations_style` hoặc `animations_page_transition`, hoặc có kết quả của P1, P2.
