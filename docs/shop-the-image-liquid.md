# shop-the-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/shop-the-image.liquid`
Liên quan: [media-tokens-liquid.md](media-tokens-liquid.md) mục 5 (`media-caption`) · [image-loading-liquid.md](image-loading-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · kế hoạch `docs/plans/home-h2.md`, `docs/plans/home-upgrade-10.md` (mục 5)

Section viết tay: một ảnh có chữ bên dưới, cạnh tối đa 8 sản phẩm. Màn lớn: sản phẩm cuộn trong khung cao bằng ảnh. Điện thoại: ảnh trên, sản phẩm vuốt ngang.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + static `header-text` (id `heading`) |
| Nơi dùng | Merchant tự thêm; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-24 (H2b), sửa ở PRD-37 |
| JS | Không có JS mới (carousel dùng `scroll-row`; khung cuộn chỉ CSS) |
| Ngân sách CSS | trần 3.100 B min, đo trước PRD-37: 3.080 B. PRD-37: +186 B gzip; **dạng min chưa đo lại** |

## 1. Quyết định
### 1.1 Link chỉ phủ khối ảnh
**Vấn đề:** link của `media-caption` dùng `::after` phủ phần tử `position: relative` gần nhất. Đặt nhầm ở khung ngoài thì nó đè lên thẻ và nút mua.
**Giải pháp:** `position: relative` ở `__media`. **Ưu:** bấm ảnh tới `link`, bấm thẻ tới sản phẩm. **Nhược:** ai bỏ `position` của khối này sẽ làm link đè lên thẻ.

### 1.2 Chữ dưới ảnh, ảnh đứng trước trong DOM
Chữ dưới ảnh luôn đủ tương phản, và dùng lại được `media-caption`. Cách khác (chữ đè có lớp phủ) giống video hơn nhưng ảnh sáng dễ trượt tương phản.
Điện thoại cần ảnh trước, nên DOM luôn ảnh trước; `image_side: right` chỉ đổi `order` từ 48em. **Cái giá:** ở bên phải, focus đi từ phải sang trái (đã chấp nhận).

### 1.3 Khung sản phẩm cuộn cạnh ảnh (`--framed`)
**Vấn đề.** Từ 5 thẻ trở lên cột sản phẩm cao hơn ảnh nhiều. Video mẫu cho sản phẩm lướt trong khi ảnh giữ chỗ.
**Giải pháp.** Chỉ CSS. Class `--framed` được in khi: kiểu `grid`, có sản phẩm, **và có ảnh** (chỉ có chữ dưới ảnh thì không, vì ảnh quyết định chiều cao khung). CSS áp khi rộng ≥ 48em **và cao ≥ 36em**:

| Quy tắc | Tác dụng |
|---|---|
| `__products`: `align-self: stretch; contain: size; overflow-y: auto` | khung cao đúng bằng khối ảnh (gồm chữ dưới), sản phẩm không làm hàng cao thêm |
| không đặt `overscroll-behavior-y` | cuộn hết khung thì trang cuộn tiếp |
| `__grid`: `margin-block: auto` | ít sản phẩm thì nằm giữa theo chiều dọc; tràn thì margin thành 0 |
| ảnh `max-height: calc(100svh - var(--stf-sh-height, var(--stf-size-56)))` | ảnh vừa màn hình dưới header (`--stf-sh-height` do `site-header.js` ghi) |
| `__item a`: `scroll-margin-block` theo `cqi` | link được focus kéo cả thẻ vào khung, vòng focus không bị cắt |

Màn thấp hơn 36em: giữ lưới thường, trang cuộn.
**Ưu:** không JS; ảnh và sản phẩm luôn cạnh nhau. **Nhược:** khách đang cuộn trang có thể "dừng" trong khung cho tới khi hết sản phẩm. **Bẫy:** `contain: size` làm khung cao 0 nếu không có gì quyết định chiều cao hàng, nên đừng bỏ điều kiện có ảnh.
**Cách khác đã bỏ:** ảnh `position: sticky` đi theo trang (class `--follow`, bản trước PRD-37). Class đó không còn.

### 1.4 Ưu tiên tải và `sizes`
Ảnh theo `image-loading` (`section.index`): 1 → `eager` + `high`; > 3 → `lazy`; còn lại (kể cả `nil`) → `eager`. Thẻ `lazy` hết. Không có ảnh thì thẻ 1 nhận ưu tiên đó, trừ trang sản phẩm khi không đứng đầu.
Ảnh trên điện thoại khai `75vw` dù rộng cả màn hình: **cố ý**, màn đủ dày điểm ảnh và tệp nhẹ hơn nhiều. Từ 48em: `50vw`, hoặc `100vw` khi chỉ có một khối, chặn ở `page_width`. `sizes` của thẻ ghi cứng 64, 48, 40 px theo đệm trang; dưới 48em chia cho 1.2 (lưới chỉ một sản phẩm: chia 1).

### 1.5 Điện thoại: hàng vuốt ngang
Dưới 48em cả hai kiểu là một hàng vuốt: một thẻ và một phần thẻ sau (`(100% - gap) / 1.2`), có `scroll-snap`. Một sản phẩm duy nhất trong lưới chiếm cả hàng. Kiểu `grid` làm bằng CSS của section, kiểu `carousel` dùng `scroll-row`. **Nhược:** hai đoạn CSS làm việc gần giống nhau (nợ refactor: gộp vào `scroll-row`).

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
    div.__media > img + div.sn-media-caption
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
- Zoom khi rê chỉ khi ảnh có link và không bật giảm chuyển động.
- Khoảng cách listing là `none`: thêm viền giữa các thẻ (`--bordered`).

## 5. JavaScript
Không viết mới. Mũi tên carousel là của `scroll-row`.

## 6. Khả năng truy cập
- PRD-37, trang tĩnh, Chromium, Firefox, WebKit: 04-A1 ĐẠT (Tab thì thẻ vào khung, đủ vòng focus). **Chưa kiểm:** Tab thật trên Safari, vuốt thật.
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
Gọi `header-text`, `media-caption`, `image-loading`, `product-card`, `scroll-row`; đọc `--stf-sh-height`. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. 768 và 1440, 6 và 8 sản phẩm: khung cao bằng khối ảnh ± 1 px; cuộn hết khung rồi nấc kế cuộn trang, cả hai chiều.
3. 375: ảnh trên, sản phẩm vuốt ngang, thấy một phần thẻ thứ hai; 320 và chữ 200 % không cuộn ngang trang.
4. 1440×900 và 1024×500, Tab qua từng thẻ: thẻ vào tầm nhìn, vòng focus đủ.
5. Bấm giữa thẻ: tới sản phẩm; bấm ảnh: tới `link`.
6. Section vị trí 1: ảnh `eager` + `fetchpriority="high"`; vị trí > 3: `lazy`.
7. **`tools/qa/shop-the-image-focus.cjs` còn dựa vào `--follow`**: sửa rồi mới dùng.

Cập nhật tài liệu này khi đổi schema, điều kiện `--framed`, `sizes` hoặc `media-caption`.

## Câu hỏi mở
- Ảnh ngang làm khung thấp hơn một thẻ: ai đo, ngưỡng nào thì bỏ khung (design fidelity / lead).
- Đo trang tĩnh: ở 1440×900 khối ảnh + chữ cao 947 px (cao hơn màn hình); cần người xem trên trang thật (design fidelity).
