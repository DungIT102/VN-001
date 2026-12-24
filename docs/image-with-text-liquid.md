# image-with-text.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/image-with-text.liquid`
Liên quan: [_image-text-row-liquid.md](_image-text-row-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [media-columns-liquid.md](media-columns-liquid.md) · kế hoạch `docs/plans/home-h1b.md`

Section viết tay cho các hàng "ảnh cạnh chữ" kể chuyện. Nó quyết bên đặt ảnh và ảnh có đứng yên khi cuộn không; nội dung mỗi hàng là block `_image-text-row`. Không có block tiêu đề section (cần tiêu đề thì đặt section `rich-text` phía trên).

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + theme block riêng tư |
| Nơi dùng | Thêm trong editor; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-23 (H1b) |
| JS | Không |
| Ngân sách | CSS 5 file H1b: 4.797 B min (trần 4.800); gzip chưa đo |

Nguồn: code, `docs/plans/home-h1b.md`, cuối `docs/tasks/home-h1b.md`. Mục 2 của tài liệu thiết kế ghi ảnh sát mép trên máy tính là sai; theo video, lead chốt hàng nằm trong bề rộng trang từ 48em.

## 1. Vì sao viết như vậy
**Section chỉ đặt biến, không định kiểu class của block.** Block mở bốn nút công khai `--stf-b-image-text-row-media-*`; section đặt giá trị. Đổi ruột block không làm vỡ section.

**Đổi bên bằng cột lưới, không đổi thứ tự DOM.** DOM luôn là ảnh rồi chữ, nên trên điện thoại ảnh luôn ở trên và trình đọc màn hình đọc cùng thứ tự.

**Ảnh đứng yên bằng `position: sticky`.** 0 JS, đọc trọn mọi hàng. Cách khác (đổi ảnh theo vị trí cuộn): giống video thiết kế hơn, nhưng cần JS và khó cho trình đọc. Cái mất: chỉ thấy rõ khi chữ dài hơn ảnh.

**Luôn `h2`.** Section không có tiêu đề riêng; luôn `h3` sẽ nhảy cấp.

**Token `sizes`/`loading`:** block không biết vị trí section, nên section gọi `media-tokens` với `sizes: '(min-width: 48em) 50vw, 75vw'` và `index: section.index`.

## 2. Setting
Mặc định in đậm, hiệu lực **Ngay**.

| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng |
|---|---|---|---|
| `image_side` | Bên đặt ảnh (từ 48em) | **left** · right · alternate | `--right`, `--alternate` (hàng chẵn đổi bên) |
| `sticky_image` | Giữ ảnh trong tầm nhìn khi cuộn (từ 48em) | **tắt** · bật | `--sticky` |
| `color_scheme` | Màu | **scheme-1** | class `color-…` |

Preset: 1 hàng.

## 3. Cấu trúc HTML
```
div.s-image-with-text.color-…[--right|--alternate][--sticky]
  ul.s-image-with-text__list[role=list]
    li.b-image-text-row ...
```
Không có nội dung thì không in (trừ editor). "Hàng chẵn" tính theo hàng đã in: hàng trống không in nên không làm lệch nhịp so le.

## 4. CSS và nút công khai
| Biến | Mặc định (ở block) | Section đặt khi |
|---|---|---|
| `--stf-b-image-text-row-media-column` | 1 | `2` cho `--right`, và hàng chẵn của `--alternate` |
| `--stf-b-image-text-row-media-position` | `static` | `--sticky`: `sticky` |
| `--stf-b-image-text-row-media-room` | 0 | `--sticky`: `20svh` |
| `--stf-b-image-text-row-media-max` | `80svh` | `--sticky`: `calc(100svh - var(--stf-size-56) - var(--stf-space-32))` |

- Dưới 48em: ảnh sát mép, xếp dọc. Từ 48em: đệm trên dưới `--stf-space-64`, ngang `--stf-layout-padding`, hàng cách `--stf-space-8`, rộng tối đa `--stf-page-width`.
- **`room` 20svh:** ảnh trượt được ít nhất chừng đó mà khoảng trắng không quá 1/5 màn hình (kế hoạch yêu cầu không quá nửa màn). Ở cao 900 px là 180 px.
- **`max` khi sticky:** ảnh còn nguyên trong màn hình bên dưới một thanh header cao `--stf-size-56`. **Header hai dòng có thể che mép ảnh**; section cố ý không đọc biến của `site-header`.

## 5. JavaScript
Không có.

## 6. Khả năng truy cập
Thứ tự đọc là ảnh rồi chữ; đổi bên chỉ là hình thức. Một link mỗi hàng. Đo 24-12: axe 0, từ 120 ký tự không tràn (`media-sections.cjs`, ba trình duyệt, 1440/768/375/320). Tương phản chữ chưa đo riêng.
Nợ kiểm: theme editor, Safari thật, NVDA/VoiceOver, viền focus trên ảnh tối, WebKit bấm link và hover.

## 7. Hiệu năng
Đo 24-12, `BLOCK=theme`, trang chủ: ở vị trí 3 (trung vị 9 lượt) mobile 93 / LCP 2.842 ms, desktop 93 / 1.442 ms, CLS 0,001 (base: 2.839 và 1.598 ms). Đầu trang: LCP mobile 3.367 ms (5 lượt, số của lượt đầu), phần tử LCP là ảnh đầu; vượt 2,5 s, nợ cho đợt refactor.

## 8. Dành cho merchant
- Ảnh giữ tỉ lệ gốc; từ 48em cao tối đa 80% màn hình nên ảnh dọc bị cắt bớt.
- Nhập nhãn link và alt. Hai hàng chỉ có ảnh và link sẽ cùng tên "View more".
- "Keep image in view while scrolling" chỉ rõ trên màn hình rộng khi chữ dài hơn ảnh.
- Đặt đầu trang thì LCP điện thoại khoảng 3,2–3,4 s (đo 24-12).
- Giới hạn 4 cột thuộc section `media-columns`, không áp ở đây.

## 9. Phạm vi ảnh hưởng
`media-tokens`, `media-caption` dùng chung với `media-columns`. Block `_image-text-row` chỉ dùng ở đây.

## 10. Tự kiểm tra khi sửa
1. `theme check --path .`: 0 error.
2. `node qa/media-sections.cjs chromium|firefox|webkit` (trong `tools/`, `?view=qa-home-h1b` và `-iwt1st`, fixture gitignored): `failed=0`.
3. 1440×900, `--sticky`: ảnh đứng ở `top` 72 px; `__media::after` cao 180 px. Tắt setting hoặc ở 375: không sticky.
4. 1440, `--alternate`: hàng 1 ảnh trái, hàng 2 ảnh phải, mỗi cột bằng nửa khung (±1 px).
5. Section đầu trang: chỉ ảnh hàng 1 `eager` + `fetchpriority="high"`.

Cập nhật tài liệu này khi đổi schema, bốn biến `media-*`, chiều cao header hoặc `sizes`.
