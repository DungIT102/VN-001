# media-columns.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/media-columns.liquid`
Liên quan: [_media-column-liquid.md](_media-column-liquid.md) · [media-tokens-liquid.md](media-tokens-liquid.md) (kèm `media-caption`) · [header-text-liquid.md](header-text-liquid.md) · [image-with-text-liquid.md](image-with-text-liquid.md) · kế hoạch `docs/plans/home-h1b.md`

Section viết tay cho 1–4 cột ảnh lớn trên một hàng, chữ nằm dưới ảnh. Nó lo bố cục vùng; mỗi cột là một block `_media-column`. Nó cũng là nơi duy nhất biết vị trí section và số cột, nên nó điền `sizes` và `loading` cho ảnh của block.

```
_media-column x n ──HTML có token──> media-columns ──render 'media-tokens'──> HTML cuối
   └─ media-caption                    ├─ đếm mục, chọn sizes, hạ cấp tiêu đề
                                       └─ static block header-text (id "heading")
```

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + theme block riêng tư |
| Nơi dùng | Thêm trong editor; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-23 (H1b) |
| JS | Không |
| Ngân sách | CSS 5 file H1b: 4.797 B min (trần 4.800); gzip chưa đo; DOM ≤ 15 phần tử mỗi mục (không tính `<br>`) |

Nguồn sự thật là code. Biên bản chốt ở `docs/plans/home-h1b.md`, quyết định bổ sung ở cuối `docs/tasks/home-h1b.md`. **Sửa CSS sau khi đã đo thì phải đo lại** (bài học C9).

## 1. Vì sao viết như vậy
**Chữ là setting của block, không phải block lồng.** Cả thẻ bấm được mà chỉ có một link, một điểm Tab. Cách khác (block lồng `header-text`, `text-link`): tự do hơn, nhưng muốn ảnh bấm được phải thêm link thứ hai không tên.

**Vuốt bằng CSS `scroll-snap`.** 0 JS, 0 request; mất nút mũi tên trên điện thoại. Cách khác (snippet `scroll-row`): có mũi tên, nhưng nạp JS và hàng đầu riêng không hợp bố cục mép tới mép.

**Token `media-sizes` / `media-loading` thay cho giá trị thật.** Theme block không biết section đứng thứ mấy và có bao nhiêu cột. Nếu block tự đặt `loading`, nó sẽ đoán sai ảnh nào là ảnh đầu. Vì vậy block in chữ giữ chỗ, section thay sau. Giá phải trả: dựa vào so khớp chuỗi. Chi tiết ở [media-tokens-liquid.md](media-tokens-liquid.md).

**Đếm mục bằng marker.** `item_count` đếm số `data-media-item=""` trong HTML đã capture. Chữ merchant đã `escape` nên không thể giả được dấu `"`. Mục trống không có marker nên không được đếm.

**Cấp tiêu đề mục.** Tiêu đề mục luôn in `h2`. Nếu phần đầu section có thẻ tiêu đề khác `h1`, section đổi thành `h3`. Đầu section là `h1` thì mục giữ `h2`. **Đầu section là `h3`–`h6` thì mục vẫn là `h3`** (hạn chế đã ghi nhận).

## 2. Setting
Mặc định in đậm. Tất cả hiệu lực **Ngay**.

| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng |
|---|---|---|---|
| `image_ratio` | Dáng ảnh | **portrait** (3/4) · square (1) · landscape (4/3) | biến `--stf-b-media-column-ratio`, `sizes` cho ảnh ngang |
| `mobile_layout` | Trên điện thoại | **swipe** · stack | class `--swipe` (chỉ khi ≥ 2 mục) |
| `gap` | Khoảng cách giữa ảnh | **tắt** (0) · bật (`--stf-space-8`) | class `--gap` |
| `color_scheme` | Màu | **scheme-1** | class `color-…` |

Block con: `_media-column`. Preset: static `header-text` (chữ để trống) và 2 cột.

## 3. Cấu trúc HTML
```
div.s-media-columns.color-…[--square|--landscape][--gap][--swipe]
  [div.s-media-columns__heading > header-text]
  div.s-media-columns__scroller [tabindex] [role="group" aria-label]
    ul.s-media-columns__list[role=list] > li.b-media-column
```
Luôn là `ul`/`li`, kể cả 1 mục. `role="list"` được in tường minh trên `ul`; lý do chưa được ghi nhận. Section không in gì khi cả tiêu đề lẫn danh sách rỗng (trừ trong editor).

## 4. CSS
Toàn bộ là tầng 4, không có `{% style %}`. Không có padding ngang: ảnh chạy sát mép.

| Biến | Loại | Đặt ở | Ý nghĩa |
|---|---|---|---|
| `--stf-b-media-column-ratio` | nút công khai của block | section (`--square` = 1, `--landscape` = 4 / 3); block mặc định 3 / 4 | dáng khung ảnh |
| `--stf-parent-align` | hợp đồng có sẵn | section đặt `center` | block tiêu đề đọc |
| `--stf-local-s-media-columns-gap`, `-item`, `-flow` | nội bộ | class `--gap`, `--swipe` | khoảng cách, rộng mục, hướng lưới |

- **Vuốt:** mỗi mục rộng `(100% - gap) / 1.2`, nên lộ một phần mục sau để khách biết còn nữa.
- **Từ 48em:** `repeat(auto-fit, minmax(22%, 1fr))`. 5 × 22% > 100% nên tối đa 4 cột; 1–3 mục chia đều hàng; mục thứ 5 xuống hàng.
- **`minmax(0, 1fr)`** ở `grid-auto-columns`: nếu dùng `1fr` thường, một từ dài (URL) đẩy cột rộng hơn màn hình.
- **`visibility: hidden` từ 48em trên `__scroller`, `visible` lại trên `ul`:** hàng không còn cuộn, nhưng `tabindex` vẫn nằm trong HTML. `visibility: hidden` gỡ điểm Tab thừa mà không cần JS, còn danh sách vẫn ở cây trợ năng. **Đừng đổi thành `display` hay xóa dòng `visible`.** `ariaSnapshot` của Playwright đếm sai ở trường hợp này; đo bằng CDP.
- **Focus khung cuộn:** `outline-offset` âm để viền không bị cắt ở mép màn hình; danh sách được đẩy xuống `z-index: -1` trong lúc focus, nếu không ảnh vẽ đè lên viền.

## 5. JavaScript
Không có. Cuộn và snap là CSS.

## 6. Khả năng truy cập
`tabindex` của `__scroller` có ba trạng thái. Đừng gộp lại:

| Trường hợp | Giá trị | Vì sao |
|---|---|---|
| Vuốt, không mục nào có link | `0` + `role="group"` + `aria-label` (`media_columns.scroll_label`) | không có gì bên trong để focus, người dùng bàn phím không cuộn được |
| Vuốt, có link | `-1` | Tab qua link đã cuộn hàng; `-1` chặn Firefox tự thêm một điểm Tab không tên |
| Không vuốt (stack hoặc 1 mục) | không in | không có vùng cuộn |

Đo 24-12 bằng `media-sections.cjs` ở Chromium, Firefox, WebKit × 1440, 768, 375, 320: axe 0, `failed=0`. Tương phản chữ chưa đo riêng.

Nợ kiểm: theme editor; Safari thật; NVDA/VoiceOver; viền focus hàng vuốt vẽ trên ảnh, qua ảnh tối có thể dưới 3:1; WebKit chưa thử bấm link, hover, cuộn tới cuối hàng.

## 7. Hiệu năng
Đo 24-12, `lighthouse-store-cookie.mjs`, `BLOCK=theme`, trang chủ, trung vị 9 lượt cho vị trí 3:

| Trang | Mobile Perf / LCP | Desktop Perf / LCP | CLS lớn nhất |
|---|---|---|---|
| base (không có section) | 93 / 2.839 ms | 91 / 1.598 ms | 0,001 |
| section ở vị trí 3 | 93 / 2.841 ms | 94 / 1.463 ms | 0,001 |

Đặt **đầu trang**: LCP điện thoại 3.234 ms (5 lượt, chỉ số của lượt đo đầu, máy có tải khác). Vượt 2,5 s, nợ cho đợt refactor.

## 8. Trạng thái biên và dành cho merchant
- Cột trống hẳn: ngoài trang không in; editor hiện khung và gợi ý.
- **Ảnh:** ảnh dọc nét nhất trong khung dọc. Ảnh ngang trong khung dọc hoặc vuông bị cắt hai bên và hơi mềm (theme tải bản rộng hơn để bù, chưa đủ 1:1).
- **Nhập nhãn link** và alt cho ảnh (alt nhập ở Content > Files). Hai mục chỉ có ảnh và link sẽ cùng tên "View more".
- Tối đa 4 cột một hàng.
- Đặt đầu trang thì LCP điện thoại khoảng 3,2–3,4 s (đo 24-12, mục 7).

## 9. Phạm vi ảnh hưởng
Dùng chung với `image-with-text`: `media-tokens`, `media-caption`. Đổi marker `data-media-item`, `data-media-link`, `data-media-title` hoặc `<!--/media-title-->` thì sửa cả section này; sai lệch không báo lỗi, chỉ ra sai số cột, `tabindex` hoặc cấp tiêu đề.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Trong `tools/`: `node qa/media-sections.cjs chromium` (rồi `firefox`, `webkit`), cần `QA_BASE`, `STORE_PASSWORD`: `failed=0`. Script dùng `?view=qa-home-h1b` và `qa-home-h1b-iwt1st` (file `templates/index.qa*.json` gitignored, máy mới phải dựng lại).
3. 1440×900, mục `mc2`: khung ảnh cao 720 px (chạm trần `80svh`), rộng bằng nửa màn hình.
4. 375, hàng vuốt: mục rộng `(rộng hàng - gap) / 1,2`; `gap` 0 hoặc 8 px.
5. Section đầu trang: đúng 1 ảnh `eager` + `fetchpriority="high"`; HTML không còn chuỗi `="media-loading"` hay `="media-sizes`.

Cập nhật tài liệu này khi đổi schema, marker của `media-caption`, cách tính `sizes` hoặc breakpoint.

## Câu hỏi mở
- Ảnh tỉ lệ ≤ 1,1 trong khung 3/4, và ảnh rộng hơn 4:3 trong khung Landscape, vẫn hơi mềm (ghi ở `docs/refactor-backlog.md`).
