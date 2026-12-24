# featured-collections.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/featured-collections.liquid`
Liên quan: [_collection-card-liquid.md](_collection-card-liquid.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · [scroll-row-js.md](scroll-row-js.md) · [impact-map.md](impact-map.md) · Kế hoạch `docs/plans/home-h1c.md`

Section "Shop more" (PRD-19e; PRD-23 thêm kiểu Beside, commit `813d55d`): tiêu đề (trên hàng, hoặc trong cột chữ bên cạnh) và một hàng cuộn các thẻ bộ sưu tập do chủ shop chọn. Viết tay, thêm được ở mọi trang (trừ header, footer, overlay). Trách nhiệm duy nhất: lấy danh sách bộ sưu tập và bố cục hàng; thẻ do `_collection-card` vẽ, cuộn do `scroll-row` lo.

## 0. Tóm tắt và trước khi sửa tay
| Mục | Giá trị |
|---|---|
| Đơn vị | section + static block `_collection-card` + snippet `scroll-row` |
| JS | không có file riêng; dùng `scroll-row.js` do snippet nạp |
| Ngân sách | CSS đợt e (ba file): trần ước tính 3.000 B; Lighthouse trang sản phẩm mobile: Perf 96, A11y 100, CLS 0, LCP 2.568 ms; desktop: Perf 98, LCP 968 ms (đo trước khi sửa ảnh) |

- **Bẫy:** `fc_sizes` chép bằng tay lề trang (20/24/32 px) vì `sizes` không đọc được `var()`. Đổi lề trang hoặc bề rộng thẻ thì sửa cả chuỗi này. Từ 75em: Above dùng `calc((100vw - 64px) / 3)`, Beside dùng `calc((100vw - 96px) / 4)`.
- **Bẫy:** đổi id static block `collection-card` hay tên tham số truyền cho thẻ thì không có lỗi nào báo.

## 1. Vì sao viết như vậy
Kế hoạch chốt (12-23): section mới, setting `collection_list`, dùng lại `_collection-card` và `scroll-row`.
- **Được:** thẻ giống trang `/collections`, mũi tên và cuộn dùng chung.
- **Mất:** hai file dùng chung thêm nơi gọi; `_collection-card` phải thêm tham số `sizes` (ảnh mobile đúng cỡ).
- Số cột và tỉ lệ ảnh cố định (3 / 1, `portrait_3_4`) theo video thiết kế, không làm setting (task 3.5).

### 1.1 Ảnh tải ngay hay lười
**Vấn đề.** Thẻ đặt `fetchpriority="high"` khi `index == 1`. Section này có thể đứng đầu trang hoặc dưới ảnh chính sản phẩm. Để 3 ảnh `eager` ở vị trí 3 trên trang sản phẩm thì LCP mobile tăng từ 2,57 lên 3,48 s, Perf tụt từ 95 xuống 89.
**Giải pháp.** Chỉ ảnh có thể là LCP mới `eager`, tối đa thẻ đầu. Xét lần lượt từ trên xuống:

| Điều kiện | `index` thẻ đầu | `eager_count` | Kết quả |
|---|---|---|---|
| `section.index == 1` | 1 | 1 | chỉ thẻ 1 `eager` + `high` |
| `section.index > 3`, hoặc trang sản phẩm (`request.page_type == 'product'`) | 2 | 0 | mọi thẻ `lazy` |
| còn lại (vị trí 2, 3; `nil` trong editor) | 2 | 2 | chỉ thẻ 1 `eager`, không `high` |

Trên trang sản phẩm, `section.index` là `nil` (editor) cũng rơi vào hàng `lazy`.

**Kết quả sau khi sửa** (trang sản phẩm, mobile, `BLOCK=theme`, xen kẽ 12 lượt mỗi trang): LCP có Shop more 2.568 ms, không có 2.570 ms; Perf 96/96.

**Nhược.** `index` truyền cho thẻ không còn là vị trí thật.

**Lưu ý:** cách này lệch CLAUDE §7 (vị trí 2, 3 `eager`), vì trên trang sản phẩm mọi ảnh `lazy` khi section không đứng đầu. Chờ người dùng xác nhận.

### 1.2 Kiểu Beside (PRD-23)
**Vấn đề.** Merchant cần đoạn giới thiệu đứng cạnh hàng bộ sưu tập, mà section đang chạy không được đổi.

| Cách | Được | Mất | Hợp dự án? |
|---|---|---|---|
| Một setting Above / Beside + `text`, `link_label`, `link` (chọn) | section cũ không đổi, merchant chỉ thấy ô cần | thêm 4 setting | Có: setting có sẵn không diễn đạt được |
| Chuyển tiêu đề sang block `header-text` | đồng bộ các section mới | mất tiêu đề merchant đã nhập ở `heading` | Không |

**Giải pháp.** `fc_beside` chỉ đúng khi `heading_position == 'beside'` VÀ (có `text`, hoặc có đủ cả `link` lẫn `link_label`). **`visible_if` chỉ ẩn ô nhập trong editor**, giá trị cũ vẫn còn, nên Liquid phải tự kiểm. Chọn Beside mà chưa nhập gì, hoặc chỉ một nửa link, thì in như Above để cột trái không trống. Nhánh Above giống từng byte bản trước (đo 3 section, 2 lượt).

**Bố cục.** Từ 75em: lưới `minmax(0, 1fr) minmax(0, 3fr)`, gap `--stf-space-32`, chữ canh đầu dòng, căn giữa dọc. Dưới 75em: chữ trên hàng, căn giữa.
- `minmax(0, …)` để từ rất dài không kéo cột rộng ra.
- `--stf-scroll-row-justify: start` từ 75em: hàng chỉ có 1–2 thẻ bám sát cột chữ, không bị đẩy ra giữa vùng phải. Dưới 75em vẫn `safe center`.

**Nhược.** Chữ căn giữa dọc theo cả hàng, gồm cả tên thẻ. Câu báo chưa chọn bộ sưu tập trong editor lệch tâm 8 px (lead quyết để nguyên).

## 2. Setting (hiệu lực Ngay)
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) |
|---|---|---|
| `heading` · text | Tiêu đề trên hàng | **Shop more**; để trống thì ẩn |
| `collections` · collection_list | Các thẻ, theo thứ tự chọn | tối đa 6, **trống** |
| `color_scheme` | Màu section | **scheme-1** |
| `heading_position` · select | Tiêu đề ở trên hay bên cạnh hàng | **above**, beside |
| `text` · textarea | Đoạn giới thiệu (Beside); giữ xuống dòng, thẻ HTML hiện thành chữ | **trống** |
| `link_label` · text | Chữ của link (Beside) | **trống** |
| `link` · url | Đích của link (Beside) | **trống** |

### Hướng dẫn cho chủ shop
1. Trong theme editor chọn **Add section** → **Featured collections**.
2. Ở **Collections**, chọn tối đa 6 bộ sưu tập. Thẻ hiện theo thứ tự trong danh sách.
3. Ảnh thẻ là ảnh của bộ sưu tập. Chưa đặt ảnh thì dùng ảnh một sản phẩm trong đó.
4. Muốn bỏ tiêu đề thì xóa trống ô **Heading**.
5. Muốn chữ đứng cạnh: chọn **Heading position** → **Beside the collections**, rồi nhập **Text**, hoặc cả **Link label** và **Link**. Chỉ khác trên màn hình lớn.
6. Nhãn link nên đủ nghĩa khi đứng một mình, ví dụ "Shop all dresses".

Chưa chọn gì: editor hiện tiêu đề và câu hướng dẫn (`featured_collections.editor_empty`), cửa hàng thật không hiện gì. Bộ sưu tập không tồn tại thì Shopify tự bỏ khỏi danh sách (lead thử: chọn 3, còn 2 thẻ).

## 3. Cấu trúc HTML
```
section.featured-collections.color-<scheme>#FeaturedCollections-<section.id>
├─ [div.featured-collections__intro]                 (chỉ Beside; section có thêm --beside)
│    h2 → p.featured-collections__text.body-lg → a.text-link.featured-collections__link
├─ h2.featured-collections__heading.heading-5xl      (khi heading khác rỗng; Beside thì nằm trong __intro)
└─ scroll-row.scroll-row--over.featured-collections__row
     └─ li.scroll-row__item → a.collection-card
```
- `h2` nằm ngoài `scroll-row` để căn giữa.
- Thứ tự DOM là thứ tự đọc và Tab: tiêu đề, chữ, link, rồi mũi tên và thẻ. Link do snippet `text-link` in.
- Tên nút mũi tên dùng `heading`; trống thì dùng `featured_collections.label` ("Collections").
- Tên link là tên bộ sưu tập, ảnh `alt=""`.

## 4. CSS (tầng 4, không có `{% style %}` riêng)
| Quy tắc | Vì sao |
|---|---|
| `--stf-scroll-row-item` | từ 48em: `(100% − 2 × gap) / 3`; dưới đó `(100% − gap) / 1.2` (thấy một phần thẻ kế) |
| `--stf-scroll-row-media-ratio: 3 / 4` | phải trùng `ratio` truyền cho thẻ, để mũi tên nằm giữa ảnh |
| `--stf-scroll-row-justify: safe center` | ít thẻ hơn một hàng thì căn giữa; `safe` để hàng tràn không bị cắt đầu |
| `.featured-collections .featured-collections__row` | hai class thắng margin của `.scroll-row` |
| `.featured-collections__intro`, `--beside`, `__link` | cột chữ và lưới 1:3; `__link` chỉnh `justify-self` để gạch chân vừa chữ, không định kiểu class của `text-link` |
| `__intro + __row` | thay cho `__heading + __row` (không khớp khi có `__intro`) |

## 5. Trạng thái
| Trạng thái | Kết quả |
|---|---|
| 0 bộ, cửa hàng thật | không in gì |
| 0 bộ, editor | tiêu đề + hướng dẫn |
| Đủ chỗ (≤ 3 thẻ ở desktop) | căn giữa, mũi tên ẩn (`data-static`) |
| Beside, không chữ và link thiếu một nửa | như Above |
| Beside, có chữ, thiếu link hoặc nhãn | 0 thẻ `a` trong `__intro` |
| Thẻ không ảnh | ô nền (`.collection-card__placeholder`); **chưa thử thật** (nợ kiểm) |

## 6. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. 1440px, 6 bộ: 3 thẻ trọn; 375px: 1 thẻ và một phần thẻ kế.
3. Section đứng đầu: đúng 1 ảnh `fetchpriority="high"` và chỉ ảnh đó `eager`; đứng thứ tư, hoặc trên trang sản phẩm mà không đứng đầu: 0 ảnh `eager`.
4. 2 bộ ở 1440px: căn giữa, 0 mũi tên.
5. Chưa chọn bộ nào: cửa hàng thật 0 phần tử, editor có câu hướng dẫn.
6. `/?view=qa-home-h1c-beside` (`b1` đủ chữ, `b2` chữ dài, `b3` Beside trống, `b4` Above có chữ, `b5` thiếu link, `b6` thiếu nhãn): 1440px `b1` chữ trái, 3 thẻ trọn (rộng khoảng 327 px); 1199px và 375px chữ trên hàng; `b3`, `b4` 0 `__intro`; `b5`, `b6` 0 `a` trong `__intro`; 320px không cuộn ngang.

Hai script `tools/qa/video-player.cjs`, `video-player-auto.cjs` và fixture `?view=qa-home-h1c` thuộc section video ([video-liquid.md](video-liquid.md)), không kiểm file này.

Nợ kiểm Beside (task mục 7): NVDA/VoiceOver, theme editor, cảm ứng thật, thứ tự `loading` trên trang sản phẩm.

Cập nhật tài liệu này khi: đổi setting, lề trang, số thẻ mỗi hàng, tỉ lệ ảnh, hoặc tham số của `_collection-card`/`scroll-row`.

## Câu hỏi mở
- Câu hỏi của lead về vị trí 2–3 đã đóng (mục 1.1). Còn chờ người dùng xác nhận chỗ lệch CLAUDE §7.
- Theme editor thật (thêm section, chọn 3 bộ) chờ người dùng (T01b-N2).
