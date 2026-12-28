# shop-the-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/shop-the-image.liquid`
Liên quan: [media-tokens-liquid.md](media-tokens-liquid.md) mục 5 (`media-caption`) · [image-loading-liquid.md](image-loading-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · kế hoạch `docs/plans/home-h2.md`, `docs/plans/home-upgrade-10.md` (mục 5) · task `docs/tasks/home-feedback-2.md`

Section viết tay: một ảnh có chữ nằm đè ở đáy ảnh, cạnh tối đa 8 sản phẩm. Màn lớn: sản phẩm cuộn trong khung cao bằng ảnh. Điện thoại: ảnh trên, sản phẩm vuốt ngang.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + static `header-text` (id `heading`) |
| Nơi dùng | Merchant tự thêm; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-24 (H2b), sửa ở PRD-37 (gồm `home-feedback-2`) |
| JS | Không có JS mới (carousel dùng `scroll-row`; khung cuộn chỉ CSS) |
| CSS | Không còn trần byte (người dùng bỏ 2026-12-28). Số 3.080 B min là trước PRD-37; chưa đo riêng file này sau `home-feedback-2` |

## 1. Quyết định
### 1.1 Link chỉ phủ khối ảnh
**Vấn đề:** link của `media-caption` dùng `::after` phủ phần tử `position: relative` gần nhất. Đặt nhầm ở khung ngoài thì nó đè lên thẻ và nút mua.
**Giải pháp:** `position: relative` ở `__media`. **Ưu:** bấm ảnh tới `link`, bấm thẻ tới sản phẩm. **Nhược:** ai bỏ `position` của khối này sẽ làm link đè lên thẻ.

### 1.2 Chữ đè lên đáy ảnh, ảnh đứng trước trong DOM
**Vấn đề.** Người dùng yêu cầu ảnh cao bằng cả khối và chữ nằm trên hình như video. Video không có lớp tối, nhưng không có nó thì chữ trắng trên ảnh sáng không đọc được.
**Giải pháp.** `__media` là grid một ô: ảnh và `div.s-shop-the-image__caption` cùng ở ô đó, chữ `align-self: end`. Lớp tối là `linear-gradient` từ trong suốt tới 80% `--stf-color-scrim`. Luật chỉ áp khi có ảnh (selector `__image ~ __caption`); không có ảnh thì chữ như cũ. Không đặt `position` cho khung bọc, để link vẫn phủ cả khối; `z-index` chỉ giữ chữ trên ảnh đã zoom. Khung bọc không in khi không có chữ. CSS nhắm `data-media-title` và `data-media-link`, không nhắm class của `media-caption`.
**Được:** giống video, vẫn dùng lại `media-caption`, chữ dài thì khối cao thêm chứ không bị cắt.
**Mất:** lớp tối che phần dưới ảnh (video không có).

| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| Chữ đè có lớp tối (chọn) | đúng yêu cầu, đủ tương phản trên ảnh bất kỳ | che một phần ảnh | Có |
| Chữ đè không lớp tối (video) | ảnh trọn | ảnh sáng làm chữ mất | Không: a11y trước |
| Chữ dưới ảnh (bản trước) | luôn đủ tương phản | người dùng không chấp nhận | Không |

**Kiểu chữ trên ảnh (người dùng muốn giống video).** Tiêu đề viết hoa; khi là link thì chỉ gạch chân lúc rê chuột hoặc focus bàn phím. **Mất:** chữ hoa ở đây không theo `type_heading_uppercase`; màn cảm ứng không có gạch chân.
**Vòng focus** vẽ trên `::after` phủ cả khối, lùi vào trong, hai màu, để `overflow: clip` không cắt trên ảnh.

Điện thoại cần ảnh trước, nên DOM luôn ảnh trước; `image_side: right` chỉ đổi `order` từ 48em. **Cái giá:** ở bên phải, focus đi từ phải sang trái (đã chấp nhận).

### 1.3 Khung sản phẩm cuộn cạnh ảnh (`--framed`)
**Vấn đề.** Từ 5 thẻ trở lên cột sản phẩm cao hơn ảnh nhiều. Video mẫu cho sản phẩm lướt trong khi ảnh giữ chỗ.
**Giải pháp.** Chỉ CSS. Class `--framed` được in khi: kiểu `grid`, có sản phẩm, **và có ảnh** (chỉ có chữ dưới ảnh thì không, vì ảnh quyết định chiều cao khung). CSS áp khi rộng ≥ 48em **và cao ≥ 36em**:

| Quy tắc | Tác dụng |
|---|---|
| `__products`: `align-self: stretch; contain: size; overflow-y: auto; scrollbar-width: none` | khung cao đúng bằng khối ảnh (chữ đè trên ảnh), sản phẩm không làm hàng cao thêm; không thấy thanh cuộn |
| `__products`: chỉ `margin-inline`, `padding-inline` | không đệm trên dưới, nên khung cao đúng bằng ảnh |
| không đặt `overscroll-behavior-y` | cuộn hết khung thì trang cuộn tiếp |
| `__grid`: `margin-block: auto` | ít sản phẩm thì nằm giữa theo chiều dọc; tràn thì margin thành 0 |
| ảnh `max-height: calc(100svh - var(--stf-sh-height, var(--stf-size-56)))` | ảnh vừa màn hình dưới header (`--stf-sh-height`: xem mục 9) |
| `__item a`: `scroll-margin-block` theo `cqi` | link được focus kéo cả thẻ vào khung, vòng focus không bị cắt |

Màn thấp hơn 36em: giữ lưới thường, trang cuộn.
**Ưu:** không JS; ảnh và sản phẩm luôn cạnh nhau. **Nhược:** khách đang cuộn trang có thể "dừng" trong khung cho tới khi hết sản phẩm. **Bẫy:** `contain: size` làm khung cao 0 nếu không có gì quyết định chiều cao hàng, nên đừng bỏ điều kiện có ảnh.
**Không thanh cuộn (`home-feedback-2`, người dùng yêu cầu).** Vẫn cuộn bằng chuột, chạm, phím. **Mất:** không còn thanh cuộn báo hiệu còn hàng; thẻ bị cắt ở mép dưới là dấu hiệu. **Giới hạn:** ảnh cao bằng khung chỉ áp cho dạng lưới (đã chấp nhận). Video mẫu có ảnh cao hơn một màn hình; bản này giữ trần một màn hình.
**Cách khác đã bỏ:** ảnh `position: sticky` đi theo trang (class `--follow`, bản trước PRD-37). Class đó không còn.

### 1.4 Ưu tiên tải và `sizes`
Ảnh theo `image-loading` (`section.index`): 1 → `eager` + `high`; > 3 → `lazy`; còn lại (kể cả `nil`) → `eager`. Thẻ `lazy` hết. Không có ảnh thì thẻ 1 nhận ưu tiên đó, trừ trang sản phẩm khi không đứng đầu.
Ảnh trên điện thoại khai `75vw` dù rộng cả màn hình: **cố ý**, màn đủ dày điểm ảnh và tệp nhẹ hơn nhiều. Từ 48em: `50vw`, hoặc `100vw` khi chỉ có một khối, chặn ở `page_width`. `sizes` của thẻ ghi cứng 64, 48, 40 px theo đệm trang; dưới 48em chia cho 1.2 (lưới chỉ một sản phẩm: chia 1).

### 1.5 Điện thoại: hàng vuốt ngang
Dưới 48em cả hai kiểu là một hàng vuốt: một thẻ và một phần thẻ sau (`(100% - gap) / 1.2`), có `scroll-snap`. Một sản phẩm duy nhất trong lưới chiếm cả hàng. Kiểu `grid` làm bằng CSS của section, kiểu `carousel` dùng `scroll-row`. **Nhược:** hai đoạn CSS làm việc gần giống nhau (nợ refactor: gộp vào `scroll-row`). Lưới vuốt đặt `scrollbar-width: none`, nên **không kéo được bằng chuột** ở cửa sổ hẹp; vẫn chạm, trackpad, Shift + lăn, Tab (đã chấp nhận).

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) |
|---|---|---|
| `image` | Ảnh | trống |
| `title`, `text` | Chữ dưới ảnh | trống |
| `link`, `link_label` | Link; nhãn trống thì tiêu đề là link | trống |
| `products` | Chọn tay, tối đa 8 | trống |
| `collection` | Dùng khi không chọn tay; **8 sản phẩm đầu** | trống |
| `image_side` | Bên đặt ảnh (màn rộng) | left · **right** |
| `products_layout` | Kiểu bày; `info` mới: lưới cuộn cạnh ảnh ở màn lớn, vuốt ở điện thoại | **grid** · carousel |
| `color_scheme` | Màu | **scheme-1** |

Tất cả hiệu lực **Ngay**.

## 3. Cấu trúc HTML
```
div.s-shop-the-image.color-…[--image-right][--single][--framed]
  div.__heading
  div.__columns
    div.__media > img + [div.s-shop-the-image__caption > div.sn-media-caption]
    div.__products > ul.__grid | scroll-row | p.__hint (editor)
```
Tiêu đề chữ là `h2`; có tiêu đề section (không phải `h1`) thì đổi thành `h3` bằng chuỗi đánh dấu. `alt: image.alt | default: ''` để ảnh luôn có `alt`.

## 4. CSS
| Nút công khai | Tác dụng | Section in khi |
|---|---|---|
| `--stf-s-shop-the-image-media-ratio` (4 / 5) | tỉ lệ ảnh thẻ cho lớp mũi tên của carousel và cho `scroll-margin-block` khi focus | tỉ lệ thẻ là `adapt` (token chung lúc đó là `auto`), cả hai kiểu bày. Không in thì dùng `--stf-card-image-aspect-ratio` |

- Từ 48em: hai cột bằng nhau (`auto-fit`, tối thiểu 34%). Thiếu một khối thì khối còn lại rộng cả hàng, thẻ 4 cột.
- Lưới hai cột thẻ; một thẻ duy nhất thì căn giữa, không viền.
- Ảnh cao tối đa `80svh` (trong `--framed`: cao tối đa phần màn hình dưới header), kèm `width: 100%`.
- Chữ và link trên ảnh màu `--stf-color-on-media`; lớp tối dùng `--stf-color-scrim` (20%, 55%, 80%). Chú thích trong code: khoảng 4,9:1 cho chữ trắng trên ảnh trắng.
- Zoom khi rê chỉ khi ảnh có link và không bật giảm chuyển động.
- Khoảng cách listing là `none`: thêm viền giữa các thẻ (`--bordered`).

## 5. JavaScript
Không viết mới. Mũi tên carousel là của `scroll-row`.

## 6. Khả năng truy cập
- PRD-37, trang tĩnh, Chromium, Firefox, WebKit: 04-A1 ĐẠT (Tab thì thẻ vào khung, đủ vòng focus). **Chưa kiểm:** Tab thật trên Safari, vuốt thật.
- `home-feedback-2`, chữ trên ảnh: thấp nhất 4,88:1 trên ảnh trắng tinh (css-builder, trang tĩnh, ba trình duyệt, bốn cỡ); trên ảnh thật ≥ 6,80:1 (a11y-auditor, theme dev). axe trang chủ 0 vi phạm.
- **Nợ P2:** Firefox coi khung cuộn sản phẩm là một điểm Tab không có tên.
- Kiểu tiêu đề thật (preset chữ) css-builder không kiểm được trên trang tĩnh; lead sau đó xem ảnh theme dev 1440, khớp hình mẫu.
- `scroll-row` không có vùng đặt tên (backlog). **Chưa kiểm:** NVDA/VoiceOver, iPhone, theme editor thật.

## 7. Hiệu năng
- PRD-37 (04-P1) ĐẠT trên trang tĩnh.
- Số Lighthouse riêng của section: đo trước PRD-37 (24-12, script Shopify bị chặn, trung vị 9 lượt): vị trí 3 điện thoại Perf 92, LCP 2,91 s (chênh +0,13 so với trang không có section); máy tính 93, 1,37 s (+0,03). Chưa đo lại cho layout mới.

## 8. Trạng thái biên và hướng dẫn merchant
| Trường hợp | Kết quả |
|---|---|
| Không ảnh, chữ, sản phẩm (ngoài editor) | không in gì, kể cả tiêu đề |
| Không ảnh, có chữ | không có khung cuộn, lưới thường |
| Màn cao dưới 36em | không có khung cuộn |
| Ảnh ngang | khung thấp; **có thể thấp hơn một thẻ, chưa đo (nợ P2)** |
| 1–2 sản phẩm trong khung | nằm giữa theo chiều dọc |

- Chọn ảnh, rồi chọn tới 8 sản phẩm hoặc một bộ sưu tập.
- Có link mà không muốn dòng link riêng: để trống "Link label".
- Muốn sản phẩm cuộn cạnh ảnh: chọn Grid và phải có ảnh. Ảnh dọc cho khung cao hơn.

## 9. Phạm vi ảnh hưởng
Gọi `header-text`, `media-caption`, `image-loading`, `product-card`, `scroll-row`; đọc `--stf-sh-height` (script inline của `sections/site-header.liquid` ghi giá trị đầu, `assets/site-header.js` cập nhật; FIX-85). Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. 1440×900 và 1024×768, 6 và 8 sản phẩm: khung cao bằng khối ảnh ± 1 px, không thấy thanh cuộn; cuộn hết khung rồi nấc kế cuộn trang, cả hai chiều.
3. 375: ảnh trên, sản phẩm vuốt ngang, thấy một phần thẻ thứ hai; 320 và chữ 200 % không cuộn ngang trang.
4. 1440×900 và 1024×500, Tab qua từng thẻ: thẻ vào tầm nhìn, vòng focus đủ.
5. Bấm giữa thẻ: tới sản phẩm; bấm ảnh: tới `link`. Chữ ở đáy ảnh, viết hoa; rê chuột thì tiêu đề là link có gạch chân; không ảnh thì chữ như thường.
6. Section vị trí 1: ảnh `eager` + `fetchpriority="high"`; vị trí > 3: `lazy`.
7. **`tools/qa/shop-the-image-focus.cjs` còn dựa vào `--follow`**: sửa rồi mới dùng.

Cập nhật tài liệu này khi đổi schema, điều kiện `--framed`, `sizes` hoặc `media-caption`.

## Câu hỏi mở
- Ảnh ngang làm khung thấp hơn một thẻ: ai đo, ngưỡng nào thì bỏ khung (design fidelity / lead).