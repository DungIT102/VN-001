# collection-tabs.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/collection-tabs.liquid`
Liên quan: [_collection-tab-liquid.md](_collection-tab-liquid.md) · [collection-tabs-js.md](collection-tabs-js.md) · [collection-tab-cards-liquid.md](collection-tab-cards-liquid.md) · [scroll-row-liquid.md](scroll-row-liquid.md) · kế hoạch `docs/plans/home-h2.md`

Section viết tay: một hàng tab bộ sưu tập và sản phẩm của tab đầu. Máy chủ chỉ in thẻ của tab đầu; các tab khác do JS lấy khi khách chọn.

## 0. Tóm tắt và trước khi sửa
| Mục | Giá trị |
|---|---|
| Đơn vị | Section + block `_collection-tab` + static `header-text` (id `heading`) |
| Nơi dùng | Merchant tự thêm; cấm ở group `header`, `footer`, `custom.overlay` |
| Mã PRD | PRD-24 (H2a) |
| JS | `collection-tabs.js` (module), chỉ in khi section được in |
| Ngân sách CSS | trần 3.000 B min (đo 2.967 ở task a); CSS trạng thái tải trần riêng 400 B |

Nguồn sự thật là code; lý do lấy từ kế hoạch và `docs/tasks/home-h2.md`.

## 1. Quyết định
### 1.1 Chỉ in tab đầu
**Vấn đề:** in thẻ của mọi tab thì HTML phình (kế hoạch ước 3 tab × 8 thẻ thêm khoảng 160 KB) và máy chủ trả trang chậm hơn.
**Giải pháp:** in tab đầu, tab khác lấy qua Section Rendering API.
**Ưu:** trang nhẹ; tắt JS thì tab vẫn là link tới bộ sưu tập. **Nhược:** lần chọn đầu phải chờ mạng.
**Cách khác:**
| Cách | Được | Mất |
|---|---|---|
| In hết trong `<template>` | Bấm là có ngay | HTML nặng |
| Tab chỉ là link | Không JS | Khách rời trang chủ |

### 1.2 Lấy bộ sưu tập của tab đầu từ HTML đã capture
**Vấn đề:** section không đọc được setting của block.
**Giải pháp:** `capture` output của block, `split: 'data-tab-handle="'`, rồi `collections[first_handle]`; `replace_first` thêm `aria-current="true"`.
**Ưu:** một hàng tab liền nhau, đúng mẫu ARIA. **Nhược:** section phụ thuộc chuỗi đánh dấu của block. **Đổi tên `data-tab-handle` hoặc `data-view-all` ở block là gãy, không báo lỗi.** Chữ merchant đã `escape` nên không giả được dấu nháy.
**Cách khác:** block in cả tab lẫn panel. Loại: block không biết mình đứng đầu nên phải in mọi thẻ, và thứ tự Tab sai tới khi JS dời DOM.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng |
|---|---|---|---|
| `products_per_tab` | Số sản phẩm mỗi tab | 4–12, **8** | `limit`, `data-limit` |
| `layout` | Kiểu bày | **carousel** · grid | `scroll-row` hoặc lưới |
| `columns_desktop` | Số thẻ một hàng | 3 · **4** · 5 | biến cột, `sizes` |
| `show_view_all` | Link "View all" | **bật** | cuối section |
| `color_scheme` | Màu | **scheme-1** | class `color-…` |

Tất cả hiệu lực **Ngay**. `paragraph` trong schema khuyên tối đa 6 tab; nhiều hơn thì hàng tab cuộn ngang.

## 3. Cấu trúc HTML
```
collection-tabs.s-collection-tabs
  div.__heading > header-text
  div.__tabs[role=group] > a.b-collection-tab ...
  p.visually-hidden[role=status]
  div.__panels > div.__panel > scroll-row | ul.__grid | div.__message
  a.__view-all
  template[data-collection-tabs-row] · template[data-collection-tabs-message]
```
Khi chưa có JS, tab là `<a>` thật trong `role="group"`. JS mới đổi thành `tablist`. Status nằm ngoài `__panels` để không bị vùng `aria-busy` nuốt. Hai `template` để JS không phải tự dựng markup.

Không tab nào có bộ sưu tập thì ngoài editor **không in gì**.

## 4. CSS
| Biến công khai | Mặc định | Section in khi |
|---|---|---|
| `--stf-s-collection-tabs-columns` | 4 | `columns_desktop` khác 4 |
| `--stf-s-collection-tabs-media-ratio` | `var(--stf-card-image-aspect-ratio)` | tỉ lệ thẻ toàn cục là `adapt` (đặt 4 / 5) |

- Carousel dưới 48em: một thẻ và 0,2 thẻ kế. Grid: 2 cột.
- **5 cột chỉ từ 75em.** Từ 48em tới dưới 75em vẫn 4, vì thẻ khoảng 135 px cắt tên. `sizes` tính theo đúng số này.
- `sizes` ghi cứng px (64, 48, 40) vì không đọc được `var()`. Đổi đệm trang thì sửa theo.
- "View all" bị ẩn bằng `visibility: hidden` khi panel đang hiện câu báo (câu báo đã có link cùng đích). **Giữ chỗ** nên trang bên dưới không nhảy. Selector `:has() +` cần "View all" đứng ngay sau `__panels`.
- Listing gap `none`: thêm class `--bordered` để kẻ một đường giữa các thẻ.

## 5. JavaScript
Xem [collection-tabs-js.md](collection-tabs-js.md). Hai section cùng trang chạy độc lập.

## 6. Khả năng truy cập
Đã đo (task a, b): axe 0; tương phản chữ tab thấp nhất 6,16:1 trên các bảng màu; A1, A2 của task b ĐẠT. Tab cao tối thiểu 44 px; tab đang chọn có gạch chân, không chỉ dựa vào màu. **Chưa kiểm:** NVDA/VoiceOver, iPhone, theme editor thật.

## 7. Hiệu năng
Ảnh: tối đa thẻ 1 tải sớm. `section.index == 1`: `eager` + `high`; vị trí > 3 hoặc trang sản phẩm: `lazy` hết; còn lại (kể cả `nil`): thẻ 1 `eager`. Đo tốc độ (Task.06, 24-12, trung vị 9 lượt; "chênh" so với trang chủ không có section): vị trí 3 điện thoại Perf 93, LCP 2,86 s (chênh +0,08); máy tính 94, 1,35 s; đứng đầu trang 93 / 2,84 s và 97 / 1,04 s. A11y 100, CLS ≤ 0,0014; đổi tab ở Grid CLS ≤ 0,005. LCP điện thoại trên 2,5 s là của cả trang, xử lý ở đợt refactor.

## 8. Trạng thái biên
| Tình huống | Hiện gì |
|---|---|
| Bộ sưu tập rỗng | "No products yet" + link |
| Editor, chưa tab nào có bộ sưu tập | câu nhắc chọn bộ sưu tập |
| Carousel đổi tab | giữ chiều cao lớn nhất đã thấy |
| Grid đổi tab | cao theo nội dung, phần dưới có thể xê dịch (đã chấp nhận) |

Đã biết: ở lưới 2 cột với chữ 200 %, giá trong thẻ bị cắt; lỗi có sẵn của `product-card` (FIX-48).

## 9. Phạm vi ảnh hưởng
Gọi `product-card`, `scroll-row`, `header-text`, `product-tabs.js`, `product-card.js`, `scroll-row.js`. Xem [impact-map.md](impact-map.md). Vòng lặp thẻ có cả ở `collection-tab-cards.liquid`: **sửa class của `li` thì sửa cả hai**.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .`: 0 error.
2. Từ `tools/`: `node qa/collection-tabs-static.cjs` (fixture `?view=qa-home-h2-tabs`, gitignored): không có dòng FAIL.
3. 1440, 5 cột: 5 thẻ một hàng; 768–1199: 4 thẻ. 375 Grid: 2 cột.
4. 320 px, 7 tab: hàng tab cuộn, trang không cuộn ngang.

Cập nhật tài liệu này khi đổi schema, `data-*`, biến công khai hoặc đệm trang.
