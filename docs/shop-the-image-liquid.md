# shop-the-image.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/shop-the-image.liquid`
Liên quan: [media-tokens-liquid.md](media-tokens-liquid.md) mục 5 (`media-caption`) · [image-loading-liquid.md](image-loading-liquid.md) · [product-card-liquid.md](product-card-liquid.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · kế hoạch `docs/plans/home-h2.md`

Section viết tay: một ảnh có chữ bên dưới, cạnh tối đa 8 sản phẩm.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + static `header-text` (id `heading`) |
| Nơi dùng | Merchant tự thêm; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-24 (H2b) |
| JS | Không có JS mới (carousel dùng `scroll-row`) |
| Ngân sách CSS | trần 3.100 B min; đo sau sửa cuối 3.080 B |

## 1. Quyết định
### 1.1 Link chỉ phủ khối ảnh
**Vấn đề:** link của `media-caption` dùng `::after` phủ phần tử `position: relative` gần nhất. Đặt nhầm ở khung ngoài thì nó đè lên thẻ và nút mua.
**Giải pháp:** `position: relative` ở `__media`. **Ưu:** bấm ảnh tới `link`, bấm thẻ tới sản phẩm. **Nhược:** ai bỏ `position` của khối này sẽ làm link đè lên thẻ.

### 1.2 Chữ dưới ảnh, ảnh đứng trước trong DOM
Chữ dưới ảnh luôn đủ tương phản, và dùng lại được `media-caption`. Cách khác (chữ đè có lớp phủ) giống video hơn nhưng ảnh sáng dễ trượt tương phản.
Điện thoại cần ảnh trước, nên DOM luôn ảnh trước; `image_side: right` chỉ đổi `order` từ 48em. **Cái giá:** ở bên phải, focus đi từ phải sang trái (đã chấp nhận).

### 1.3 Khi nào ảnh đứng yên (`--follow`)
Cần đủ cả:
| Điều kiện | Vì sao |
|---|---|
| Grid và từ 5 thẻ | 3 hàng trở lên, cột sản phẩm cao hơn ảnh nhiều, không dính thì dưới ảnh trống |
| `text` trống | chữ dài đẩy link xuống dưới màn hình tới cuối section; Shift+Tab về link không thấy focus (WCAG 2.4.11) |
| rộng ≥ 48em | dưới đó xếp dọc |
| cao ≥ 36em | màn thấp với chữ 200 % thì ảnh chỉ còn 0–28 px |

Ảnh đứng ở `top` = `--stf-sh-height` (do `site-header.js` ghi) + `--stf-space-16`, và thấp bớt để tiêu đề, link vẫn trong màn hình.
**Được chấp nhận:** có đoạn chữ và danh sách dài thì dưới ảnh trống; chọn Carousel để tránh.

### 1.4 Ưu tiên tải và `sizes`
Ảnh theo `image-loading` (`section.index`): 1 → `eager` + `high`; > 3 → `lazy`; còn lại (kể cả `nil`) → `eager`. Thẻ `lazy` hết. Không có ảnh thì thẻ 1 nhận ưu tiên đó, trừ trang sản phẩm khi không đứng đầu.
Điện thoại khai `75vw` dù ảnh rộng cả màn hình: **cố ý**, màn đủ dày điểm ảnh và tệp nhẹ hơn nhiều. Từ 48em: `50vw`, hoặc `100vw` khi chỉ có một khối, chặn ở `page_width`. `sizes` của thẻ ghi cứng 64, 48, 40 px theo đệm trang.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) |
|---|---|---|
| `image` | Ảnh | trống |
| `title`, `text` | Chữ dưới ảnh | trống |
| `link`, `link_label` | Link; nhãn trống thì tiêu đề là link | trống |
| `products` | Chọn tay, tối đa 8 | trống |
| `collection` | Dùng khi không chọn tay; **8 sản phẩm đầu** | trống |
| `image_side` | Bên đặt ảnh (màn rộng) | left · **right** |
| `products_layout` | Kiểu bày | **grid** · carousel |
| `color_scheme` | Màu | **scheme-1** |

Tất cả hiệu lực **Ngay**.

## 3. Cấu trúc HTML
```
div.s-shop-the-image.color-…
  div.__heading
  div.__columns
    div.__media > img + div.sn-media-caption
    div.__products > ul.__grid | scroll-row | p.__hint (editor)
```
Tiêu đề chữ là `h2`; có tiêu đề section (không phải `h1`) thì đổi thành `h3` bằng chuỗi đánh dấu. `alt: image.alt | default: ''` để ảnh luôn có `alt`.

## 4. CSS
| Nút công khai | Mặc định | Section in khi |
|---|---|---|
| `--stf-s-shop-the-image-media-ratio` | `var(--stf-card-image-aspect-ratio)` | carousel và tỉ lệ thẻ `adapt` (4 / 5) |

- Từ 48em: hai cột bằng nhau (`auto-fit`, tối thiểu 34%). Thiếu một khối thì khối còn lại rộng cả hàng, thẻ 4 cột.
- Một thẻ duy nhất thì căn giữa, không viền.
- Ảnh cao tối đa `80svh`, kèm `width: 100%`.
- Zoom khi rê chỉ khi ảnh có link và không bật giảm chuyển động.

## 5. JavaScript
Không viết mới. Mũi tên carousel là của `scroll-row`.

## 6. Khả năng truy cập
Đã đo (task c): axe 0; sau khi thêm ngưỡng 36em: ảnh 312–400 px, 7/7 ca focus PASS. `scroll-row` không có vùng đặt tên (backlog). **Chưa kiểm:** NVDA/VoiceOver, iPhone, theme editor thật.

## 7. Hiệu năng
CLS 0 trong lượt đo lại sau CSS cuối. Đo tốc độ (Task.06, 24-12, Lighthouse chặn script Shopify, trung vị 9 lượt; "chênh" so với trang chủ cùng lúc đo không có section): vị trí 3 điện thoại Perf 92, LCP 2,91 s (chênh +0,13); máy tính 93, 1,37 s (+0,03); đứng đầu trang 93 / 2,91 s và 97 / 1,08 s. A11y 100, CLS ≤ 0,0014. LCP điện thoại trên 2,5 s là của cả trang (chờ máy chủ của bản xem thử khoảng 1,2 s), xử lý ở đợt refactor.

## 8. Trạng thái biên và hướng dẫn merchant
Không ảnh, chữ, sản phẩm: ngoài editor không in gì, kể cả tiêu đề.
- Chọn ảnh, rồi chọn tới 8 sản phẩm hoặc một bộ sưu tập.
- Có link mà không muốn dòng link riêng: để trống "Link label".
- Muốn ảnh đi theo khi cuộn: Grid, từ 5 sản phẩm, để trống đoạn chữ.
- Đoạn chữ dài: chọn Carousel.

## 9. Phạm vi ảnh hưởng
Gọi `header-text`, `media-caption`, `image-loading`, `product-card`, `scroll-row`; đọc `--stf-sh-height`. Xem [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. `?view=qa-home-h2-image` (fixture gitignored), 1440: hai cột bằng nhau (±1 px); 375: ảnh trên, thẻ dưới; 320 không cuộn ngang.
3. Bấm giữa thẻ: tới sản phẩm; bấm ảnh: tới `link`.
4. Từ `tools/`: `node qa/shop-the-image-focus.cjs chromium` và `firefox`: không FAIL.
5. Section vị trí 1: ảnh `eager` + `fetchpriority="high"`; vị trí > 3: `lazy`.

Cập nhật tài liệu này khi đổi schema, điều kiện `--follow`, `sizes` hoặc `media-caption`.
