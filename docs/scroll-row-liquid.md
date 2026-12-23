# scroll-row.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/scroll-row.liquid`
Liên quan: [scroll-row-js.md](scroll-row-js.md) · [_product-videos-liquid.md](_product-videos-liquid.md) · [_product-style-with-liquid.md](_product-style-with-liquid.md) · [carousel-liquid.md](carousel-liquid.md)

Snippet viết tay, PRD-19d; PRD-19e thêm biến thể `arrows: 'over'`. Nó vẽ một hàng cuộn ngang: tiêu đề, hai nút mũi tên, danh sách mục. CSS lo cuộn và snap; custom element `<scroll-row>` chỉ lo mũi tên. Trách nhiệm duy nhất: khung của hàng. Mục bên trong do nơi gọi dựng và tạo kiểu.

## 0. Trước khi sửa tay
- Hợp đồng: `data-row-prev`, `data-row-next`, `data-row-list` (JS đọc), class `scroll-row__item` (nơi gọi phải gắn), `data-static` (JS ghi, CSS đọc).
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
**Ưu.** Cuộn bằng tay, trackpad hoạt động không cần JS. Đợt e dùng lại cho hàng gợi ý, hàng đã xem và Shop more.
**Nhược.** Ẩn thanh cuộn nên dựa vào mũi tên và mép mờ để khách biết còn nội dung.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | string | có | — | id duy nhất trên trang |
| `label` | string | có | — | chữ thuần (chưa escape) để đặt tên mũi tên |
| `items` | string | có | — | các `<li class="scroll-row__item">`, gom bằng `capture` |
| `heading` | string | không | trống | HTML an toàn; trống thì không in `<h2>` |
| `class` | string | không | trống | class thêm ở gốc |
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
└─ ul.scroll-row__list[role=list][data-row-list] → items
script scroll-row.js (type="module")
```
- Nút tên "Previous: <label>" và "Next: <label>" (`scroll_row.previous`, `scroll_row.next`): hai hàng trên một trang vẫn phân biệt được.
- `role="list"`: giữ ngữ nghĩa danh sách khi CSS bỏ dấu đầu dòng; quy ước chung của theme (`base.css:435`, `cart-drawer-liquid.md`, `main-cart-liquid.md`).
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
| `scripting: none` | ẩn mũi tên, trả lại thanh cuộn `thin` |
| `.scroll-row--over` | `position: relative; display: flow-root` để margin âm của danh sách không lọt ra ngoài, đỉnh gốc trùng đỉnh ảnh |
| `.scroll-row--over .scroll-row__arrow` | nền đặc `--stf-scheme-bg`, viền trong suốt (hiện ở forced-colors), quầng nền quanh khi `:focus-visible` vì vòng focus nằm trên ảnh |

Biến cho nơi gọi: `--stf-scroll-row-gap` (mặc định `--stf-space-8`), khai trên gốc. `_product-style-with` đặt `--stf-size-2`.

Chiều rộng mục do nơi gọi quyết: snippet chỉ đặt `flex: none`, `scroll-snap-align: start`.

## 5. Truy cập và trạng thái
| Trạng thái | Kết quả |
|---|---|
| Ở đầu | Prev `aria-disabled="true"`, vẫn focus được |
| Ở cuối | Next `aria-disabled="true"` |
| Thấy đủ mọi mục | `data-static`, hai mũi tên ẩn |
| Không JS | không mũi tên, cuộn được |

Dùng `aria-disabled` thay `disabled` để không mất focus (task T03a, LƯU Ý 1).

## 6. Nơi gọi (bản đồ ảnh hưởng)
| File | `class` | `arrows` |
|---|---|---|
| `blocks/_product-videos.liquid` | `product-videos__row` (đè thêm `mask-image` ở mobile) | trống |
| `blocks/_product-style-with.liquid` | `product-style-with__row` | trống |
| `sections/product-recommendations.liquid` (hàng gợi ý, hàng đã xem) | `product-recommendations__row product-recommendations__grid` (+ `--bordered`) | `over` |
| `sections/featured-collections.liquid` | `featured-collections__row` | `over` |

Hàng đã xem render với `items: ''`; JS xếp đủ `<li>` rồi mới đưa `<scroll-row>` ra trang. Vì script chèn qua Section Rendering không tự chạy, `product-recommendations.js` còn `import()` `scroll-row.js`.

Xem [impact-map.md](impact-map.md).

## 7. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. 375px, hàng dài: đầu hàng Prev `aria-disabled="true"`; bấm Next tới cuối thì Next `aria-disabled="true"`.
3. Hàng đủ chỗ (video ở lưới 1440, 5 mục): có `data-static`, mũi tên ẩn.
4. Tắt JS: 0 mũi tên hiện, hàng vẫn cuộn.
5. Tab vào mục ở mép: vòng focus không bị cắt.
6. Hai hàng trên trang: id khác nhau, tên mũi tên khác nhau.
7. Hàng `over`: tâm mũi tên lệch tâm ảnh ≤ 4px; bấm vào thẻ giữa hai mũi tên vẫn mở được.

Cập nhật tài liệu này khi: thêm nơi gọi, đổi tham số hoặc `data-row-*`, hoặc đổi biến `--stf-scroll-row-*`.

## Câu hỏi mở
- Không có.
