# scroll-row.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/scroll-row.liquid`
Liên quan: [scroll-row-js.md](scroll-row-js.md) · [_product-videos-liquid.md](_product-videos-liquid.md) · [_product-style-with-liquid.md](_product-style-with-liquid.md) · [carousel-liquid.md](carousel-liquid.md)

Snippet viết tay, PRD-19d; PRD-19e thêm biến thể `arrows: 'over'`. Nó vẽ một hàng cuộn ngang: tiêu đề, hai nút mũi tên, danh sách mục, và (tùy chọn) hàng dấu vị trí. CSS lo cuộn và snap; custom element `<scroll-row>` lo mũi tên và kéo bằng chuột (PRD-37). Trách nhiệm duy nhất: khung của hàng. Mục bên trong do nơi gọi dựng và tạo kiểu.

## 0. Trước khi sửa tay
- Hợp đồng: `data-row-prev`, `data-row-next`, `data-row-list` (JS đọc), class `scroll-row__item` (nơi gọi phải gắn), `data-static` và `data-dragging` (JS ghi, CSS đọc); với dấu: `data-row-dots`, `data-text-dot` (JS đọc), class `scroll-row__dot` (JS gắn, CSS đọc).
- **Bẫy:** `heading` in nguyên văn, không escape. Chữ thuần phải `| escape` trước khi truyền.
- **Bẫy:** `items` phải là các `<li>`; gói thêm `div` thì `ul` sai cấu trúc và JS quan sát nhầm phần tử.

## 1. Vì sao viết hàng cuộn mới

**Vấn đề.** Hàng video và "Style it with" hiện nhiều mục cùng lúc.

| Lựa chọn (task 3.1) | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| `carousel` + `carousel-slider` | không thêm file | làm cho 1 slide mỗi khung: nhiều slide thì chỉ số nhảy, đọc sai; sửa là chạm slideshow, quick view | Không |
| CSS thuần, không mũi tên | 0 JS | trái video thiết kế; khó cuộn bằng chuột | Không |
| Cuộn CSS + `scroll-row` (chọn) | tắt JS vẫn cuộn; dùng chung 2 hàng | thêm 2 file ngoài kế hoạch | Có |

**Giải pháp.** `overflow-x: auto`, `scroll-snap-type: x mandatory`, ẩn thanh cuộn (`scrollbar-width: none`), nút mũi tên do JS điều khiển.
**Ưu.** Vuốt tay, trackpad hoạt động không cần JS (kéo bằng chuột thì cần, mục 4.1). Đợt e dùng lại cho hàng gợi ý, hàng đã xem và Shop more.
**Nhược.** Ẩn thanh cuộn nên dựa vào mũi tên và mép mờ để khách biết còn nội dung.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | string | có | — | id duy nhất trên trang |
| `label` | string | có | — | chữ thuần (chưa escape) để đặt tên mũi tên |
| `items` | string | có | — | các `<li class="scroll-row__item">`, gom bằng `capture` |
| `heading` | string | không | trống | HTML an toàn; trống thì không in `<h2>` |
| `class` | string | không | trống | class thêm ở gốc |
| `dots` | boolean | không | trống | `true`: in một nhóm rỗng sau danh sách để `scroll-row.js` điền dấu vị trí. Trống: không in gì |
| `arrows` | string | không | trống | `'over'`: thêm `scroll-row--over`, mũi tên nằm đè lên hàng; trống: ở header |

Ví dụ:
```liquid
{%- capture row_items -%}<li class="scroll-row__item">One</li>{%- endcapture -%}
{%- render 'scroll-row', id: 'Row-1', heading: 'Looks', label: 'Looks', items: row_items -%}
```

### 2.1 Biến thể `arrows: 'over'` (PRD-19e)
**Vấn đề.** Thiết kế đặt hai mũi tên đè hai mép, giữa chiều cao ảnh.
**Giải pháp.** Header thành lớp phủ (`position: absolute`); `::before` của nó rộng bằng một mục và có `aspect-ratio` của ảnh, nên cao đúng bằng ảnh; hai nút căn giữa theo chiều dọc. `pointer-events: none` trên lớp phủ để không chặn bấm vào thẻ. Cần phần tử giả vì tỉ lệ là chuỗi như "4 / 5", không nhân được.
**Ưu.** Một markup, nơi gọi cũ (không truyền `arrows`) có HTML không đổi.
**Nhược.** Snippet thêm một kiểu; nơi gọi phải khai đúng biến, thiếu thì mũi tên lệch mà không báo lỗi.

| Cách khác | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Markup riêng ở từng nơi | không chạm snippet | chép lại nút và danh sách (CLAUDE §0.5 luật 4) | Không |
| Tham số `arrows: 'over'` (chọn, task 3.1) | một markup | snippet thêm một kiểu | Có |

Nơi gọi khai trên gốc `<scroll-row>`:
| Biến | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|
| `--stf-scroll-row-item` | có | — | bề rộng một mục |
| `--stf-scroll-row-media-ratio` | có | — | tỉ lệ ảnh của mục; không được là `auto` (lớp mũi tên cao 0) |
| `--stf-scroll-row-inset` | không | `--stf-space-4` | chỗ cho vòng focus hai bên danh sách |
| `--stf-scroll-row-justify` | không | `normal` | căn khi ít mục hơn một hàng |
| `--stf-scroll-row-clip` | không | không cắt | `clip-path` của danh sách |

`clip-path`: hàng gợi ý ở gap `none` đặt inset `0px` và `inset(0 var(--stf-border-thin))`, để giấu đường kẻ 1px của thẻ đang đứng đầu khi cuộn (đúng cả RTL).

## 3. Đầu ra
```
scroll-row.scroll-row#<id>
├─ div.scroll-row__header
│    ├─ h2.scroll-row__heading          (khi heading khác rỗng)
│    └─ div.scroll-row__controls → button[data-row-prev] · button[data-row-next]
├─ ul.scroll-row__list[role=list][data-row-list] → items
└─ div.scroll-row__dots[role=group][aria-label][data-row-dots][data-text-dot]   (chỉ khi dots; rỗng, JS điền button)
script scroll-row.js (type="module")
```
- Nút tên "Previous: <label>" và "Next: <label>" (`scroll_row.previous`, `scroll_row.next`): hai hàng trên một trang vẫn phân biệt được.
- `role="list"`: giữ ngữ nghĩa danh sách khi CSS bỏ dấu đầu dòng; quy ước chung của theme (`base.css:435`, `cart-drawer-liquid.md`, `main-cart-liquid.md`).
- Nhóm dấu (khi `dots`): tên "Positions: <label>" (khóa mới `scroll_row.positions`); nhãn từng dấu là `carousel.go_to_slide` ("Go to slide X of Y"), Liquid in sẵn chỗ thay `[index]`, `[count]` vào `data-text-dot` để JS không cần chuỗi dịch riêng.
- Thẻ `<script>` in mỗi lần render; module cùng URL chỉ chạy một lần.

## 4. CSS (tầng 3)
| Selector | Vì sao |
|---|---|
| `.scroll-row__heading` | cùng kiểu với `.product-accordion__title` (theo thiết kế), đè preset `h2` của `base.css` |
| `.scroll-row:is(:not(:defined), [data-static]) .scroll-row__controls` | `visibility: hidden`: chưa có script hoặc thấy đủ mục thì không có nút chết, chỗ vẫn giữ (CLS 0) |
| `.scroll-row__arrow` | 36×36; `scroll-margin-top` để header không che vòng focus |
| `[aria-disabled='true']` | mờ đi khi ở đầu hoặc cuối |
| `.scroll-row .scroll-row__list` | hai class thắng `ul[role='list'] { padding: 0 }`; padding 4px bù margin âm 4px để vòng focus không bị cắt |
| `prefers-reduced-motion: no-preference` | chỉ khi đó mới `scroll-behavior: smooth` |
| `scripting: none` | ẩn mũi tên và hàng dấu, trả lại thanh cuộn `thin` |
| `(hover: hover) and (pointer: fine)` | `cursor: grab` khi đã có script và hàng không `data-static`; dùng `:where` để yếu hơn luật đang kéo |
| `[data-dragging]` | tắt `scroll-snap-type` và cuộn mượt để danh sách bám theo chuột; `user-select: none`; cả link và nút hiện `cursor: grabbing` |
| `.scroll-row__dots` và `.scroll-row__dot` | dấu vị trí, mục 4.2 |
| `(width < 48em) and (hover: none)` | ẩn mũi tên (và cả header khi không có tiêu đề) |
| `.scroll-row--over` | `position: relative; display: flow-root` để margin âm của danh sách không lọt ra ngoài, đỉnh gốc trùng đỉnh ảnh |
| `.scroll-row--over .scroll-row__arrow` | nền đặc `--stf-scheme-bg`, viền trong suốt (hiện ở forced-colors), quầng nền quanh khi `:focus-visible` vì vòng focus nằm trên ảnh |

Biến cho nơi gọi: `--stf-scroll-row-gap` (mặc định `--stf-space-8`), khai trên gốc. `_product-style-with` đặt `--stf-size-2`.

Chiều rộng mục do nơi gọi quyết: snippet chỉ đặt `flex: none`, `scroll-snap-align: start`.

### 4.1 Kéo chuột và ẩn mũi tên trên cảm ứng hẹp (PRD-37)
**Vấn đề.** Người dùng muốn giữ chuột trái kéo hàng sang hai bên, và mobile bỏ mũi tên, thay bằng vuốt.
**Giải pháp.** JS kéo hàng (chỉ chuột, xem [scroll-row-js.md](scroll-row-js.md) mục 3.5); CSS đọc `data-dragging`. Cảm ứng giữ vuốt sẵn có của trình duyệt. Điều kiện ẩn gồm cả hai vế: hẹp hơn 48em **và** không có hover, nên cửa sổ hẹp dùng chuột vẫn còn mũi tên. Áp cho mọi nơi gọi.
**Ưu.** Không tham số mới, nơi gọi không phải sửa. **Nhược.** Trên điện thoại, người không vuốt được thì không còn nút trong hàng.

### 4.2 Dấu vị trí (`home-feedback-2`)
**Vấn đề.** Người dùng muốn các dấu kiểu video mẫu (chấm nhỏ, vị trí hiện tại là vạch dài) thay dòng "View all" của New In. Ai đã lưu `show_view_all` = `true` vẫn có link; mặc định mới của `collection-tabs` là `false`.

**Giải pháp.**
| Cách viết | Vì sao |
|---|---|
| Hộp bấm là `button` cao `--stf-size-24`, hai dấu vẽ bằng `::before` (chấm) và `::after` (vạch) | vùng chạm lớn hơn hình vẽ |
| Dấu hiện tại: ẩn chấm, hiện vạch; các dấu sau nó `translate` thêm `--stf-local-scroll-row-travel` | chỉ đổi `translate`, `transform`, `opacity`, không xê dịch bố cục |
| `--stf-local-scroll-row-travel: min(var(--stf-size-40), 5vw)`, chừa sẵn bằng `padding-inline-end` | 12 dấu vẫn vừa ở 320px |
| `min-height: var(--stf-size-24)` | giữ chỗ trước khi JS điền (CLS 0) |
| `visibility: hidden` khi `:not(:defined)` hoặc `data-static` | không có dấu chết, chỗ vẫn giữ |
| `transition` nằm trong khối `prefers-reduced-motion: no-preference` | reduced motion thì đổi ngay |
| `forced-colors`: `ButtonText`, `Highlight` | màu nền tác giả bị thay ở chế độ này |
| `:dir(rtl)` đảo `transform-origin` và chiều `translate` | đúng phải sang trái |

Nút chỉnh công khai:
| Biến | Tác dụng | Mặc định | Nơi đặt |
|---|---|---|---|
| `--stf-scroll-row-dots-bleed` | cho hàng dấu lấn ra lề đệm của nơi gọi (`margin-inline` âm) | `0px` | `sections/collection-tabs.liquid`: `var(--stf-layout-padding)` |

**Ưu.** Không truyền `dots` thì HTML như cũ. **Nhược.** Dấu được co lại (`flex: 0 1`, `min-width: 0`) nên quá nhiều dấu thì hộp bấm có thể hẹp hơn 24px (đọc từ CSS, chưa đo); hiện nơi gọi duy nhất giới hạn `products_per_tab` tối đa 12. Không còn link "View all" mặc định ở New In.

## 5. Truy cập và trạng thái
| Trạng thái | Kết quả |
|---|---|
| Ở đầu | Prev `aria-disabled="true"`, vẫn focus được |
| Ở cuối | Next `aria-disabled="true"` |
| Thấy đủ mọi mục | `data-static`, hai mũi tên ẩn, không kéo được |
| Có dấu, từ 2 điểm dừng | mỗi dấu là `button` có tên; dấu hiện tại có `aria-current="true"` |
| Đang kéo, tới khi hàng đứng yên | `data-dragging` |
| Cảm ứng hẹp hơn 48em | không mũi tên, vuốt |
| Không JS | không mũi tên, không dấu, cuộn được |

Dùng `aria-disabled` thay `disabled` để không mất focus (task T03a, LƯU Ý 1).

## 6. Nơi gọi (bản đồ ảnh hưởng)
| File | `class` | `arrows` |
|---|---|---|
| `blocks/_product-videos.liquid` | `product-videos__row` (đè thêm `mask-image` ở mobile) | trống |
| `blocks/_product-style-with.liquid` | `product-style-with__row` | trống |
| `sections/product-recommendations.liquid` (hàng gợi ý, hàng đã xem) | `product-recommendations__row product-recommendations__grid` (+ `--bordered`) | `over` |
| `sections/featured-collections.liquid` | `featured-collections__row` | `over` |
| `sections/collection-tabs.liquid` (hàng thật và khuôn rỗng; **truyền `dots: true`**) | `row_class` | `over` |
| `sections/shop-the-image.liquid` | `row_class` | `over` |
| `sections/main-cart.liquid` (gợi ý bộ sưu tập, gợi ý sản phẩm) | `main-cart__suggestions main-cart__suggestions--collections` / `--products` | trống |

Hàng đã xem render với `items: ''`; JS xếp đủ `<li>` rồi mới đưa `<scroll-row>` ra trang. Vì script chèn qua Section Rendering không tự chạy, `product-recommendations.js` còn `import()` `scroll-row.js`.

Xem [impact-map.md](impact-map.md).

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error. CSS (`node qa/css-size.cjs ../snippets/scroll-row.liquid` từ `tools/`): số 3.079 B min / 1.026 B gzip đo trước khi thêm dấu, đã cũ; chưa đo lại riêng file này.
2. 375px, hàng dài: đầu hàng Prev `aria-disabled="true"`; bấm Next tới cuối thì Next `aria-disabled="true"`.
3. Hàng đủ chỗ (video ở lưới 1440, 5 mục): có `data-static`, mũi tên ẩn.
4. Tắt JS: 0 mũi tên hiện, hàng vẫn cuộn.
5. Tab vào mục ở mép: vòng focus không bị cắt.
6. Hai hàng trên trang: id khác nhau, tên mũi tên khác nhau.
7. Hàng `over`: tâm mũi tên lệch tâm ảnh ≤ 4px; bấm vào thẻ giữa hai mũi tên vẫn mở được.
8. (PRD-37) Cửa sổ 375px giả lập cảm ứng: 0 mũi tên, vuốt được; 375px dùng chuột: còn mũi tên. 1440px: kéo hàng 200px thì hàng dừng ở mép một thẻ (± 2px), không mở link.
9. (`home-feedback-2`) New In ở 320px với 12 sản phẩm: mọi dấu nằm trong khung, không cuộn ngang, mỗi hộp bấm ≥ 24×24; CLS 0; bật forced-colors vẫn thấy dấu.
10. Nơi gọi không truyền `dots`: HTML không có `scroll-row__dots`.

Cập nhật tài liệu này khi: thêm nơi gọi, đổi tham số (kể cả `dots`), `data-text-dot`, `data-row-*` hoặc `data-dragging`, hoặc đổi biến `--stf-scroll-row-*`.

## Câu hỏi mở
- Không có.
