# outfits.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/outfits.liquid`
Liên quan: [_outfit-liquid.md](_outfit-liquid.md) · [outfit-set-liquid.md](outfit-set-liquid.md) · [outfit-set-js.md](outfit-set-js.md) · [product-set-js.md](product-set-js.md) · [section-tabs-js.md](section-tabs-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · [collection-tabs-liquid.md](collection-tabs-liquid.md) · [quick-view-dialog-liquid.md](quick-view-dialog-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md`, `docs/plans/home-upgrade-10.md` · task `docs/tasks/home-upgrade-10.md`, `docs/tasks/home-feedback-2.md`

Section cho khách mua cả bộ đồ: mỗi bộ là một ảnh cạnh một khung sản phẩm và cột ảnh nhỏ, từ hai bộ trở lên thì có hàng tab tên bộ. Viết tay. `templates/index.json` đang đặt sẵn section này ở trang chủ; merchant cũng thêm được trong theme editor.

**Trách nhiệm duy nhất:** tiêu đề, hàng tab bộ, vùng báo chung và khung chứa các bộ. Nội dung từng bộ thuộc block `_outfit`, phần mua thuộc snippet `outfit-set`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, chứa block riêng tư `_outfit` (tối đa 6) và static block `header-text` id `heading` |
| Yêu cầu | PRD-25, nâng cấp ở PRD-37 mục 6 và `home-feedback-2` |
| JS | `section-tabs.js` (từ 2 bộ); `product-card.js`, `product-set.js`, `outfit-set.js` (khi có phần mua) |
| CSS | Không còn trần byte (người dùng bỏ 2026-12-28). Trước `home-feedback-2`: `outfits` + `_outfit` 2.751 B min, `outfit-set` 2.881 B min / 915 B gzip; chưa đo riêng sau đó |
| Không đặt được ở | nhóm header, footer, `custom.overlay` |

**Trước khi sửa tay:** nguồn sự thật là file thật. Section và block ràng buộc nhau bằng **chuỗi chữ** (mục 1.2). Đổi thứ tự hoặc cách viết thuộc tính ở `_outfit.liquid` là hàng tab hỏng mà không báo lỗi.

```
_outfit.liquid ──HTML (data-outfit-label, id, token ảnh)──► outfits.liquid
      ▲                                                       │ cắt chuỗi → hàng tab
      │ render                                                │ media-tokens → loading, sizes
outfit-set.liquid                                             ▼
                        section-tabs.js (đổi bộ) · outfit-set.js (đổi món) · product-set.js (mua)
```

## 1. Quyết định

### 1.1 Tab chạy được cả khi JS tắt hoặc hỏng
- **Vấn đề:** kế hoạch ban đầu dùng `hidden` và `<noscript>`. `base.css` ẩn `[hidden]` bằng `!important` nên `:target` không mở lại được, và `<noscript>` không giúp khi JS bật mà file hỏng.
- **Giải pháp:** tab là link `#id`. Khi chưa có `data-upgraded`, CSS chỉ hiện bộ đầu, hoặc bộ trùng với `:target`. JS xong mới giao việc cho `hidden` và `aria-selected`.

| Cách | Được | Mất |
|---|---|---|
| **A. Link và `:target` (chọn)** | Một cơ chế cho cả tắt lẫn hỏng; nâng cấp không đổi hình | Không có JS: trang cuộn tới bộ và thêm mục lịch sử |
| B. In hết, JS ẩn bớt | Không cần `:target` | Trang co mạnh khi nâng cấp |

- **Nhược điểm thêm:** gạch chân đúng tab khi không có JS cần năm selector `:nth-child(2)` đến `:nth-child(6)`. **Bẫy:** tăng `max_blocks` quá 6 thì phải thêm selector.
- Luật dùng `:has` được viết tách riêng, để trình duyệt không hiểu `:has` không bỏ luôn các luật còn lại.

### 1.2 Section đọc tên bộ từ HTML của block
- **Vấn đề:** theme block không cho section cha đọc `settings` của block con.
- **Giải pháp:** block in `data-outfit-label` và `id`. Section `capture` toàn bộ rồi `split` để dựng tab, cùng cách với `collection-tabs`.
- **Ưu điểm:** không thêm setting trùng, không cần JS dựng tab.
- **Nhược điểm:** ràng buộc bằng chuỗi. Dấu cắt là `data-outfit-label="`, có cả dấu nháy, vì chữ của merchant đã `escape` không thể chứa dấu nháy thật.
- **Bẫy:** `id` phải đứng **sau** `data-outfit-label` trong thẻ gốc của `_outfit`, vì section lấy `id="` đầu tiên sau dấu cắt. Section in lại tên nguyên văn; **đừng `escape` lần hai**.
- Tên trống thì section điền "Look {số}" vào cả tab, `data-outfit-label` và `data-set-name` (thay đúng chuỗi `data-set-name=""` mà form của `outfit-set` in).

### 1.3 In sẵn mọi bộ
Đổi tab không gọi mạng, khác `collection-tabs`. Mọi khung sản phẩm của mọi bộ đều nằm trong HTML; ảnh của chúng `lazy`. **Mất:** HTML lớn hơn. Trần 6 bộ được đặt khi phần mua còn là các dòng gọn, vì mỗi bộ có thể tới 6 × 50 lựa chọn biến thể; `outfit-set` vẫn in chừng đó `option`, thêm ảnh lớn và ảnh nhỏ cho từng món.

### 1.4 Chỉ ảnh của bộ đầu được tải sớm
`media-tokens` thay token ảnh theo vị trí section. Nếu bộ đầu không có ảnh, section đặt `media_index = 4` để không ảnh nào phía sau được tải sớm thay, vì ảnh đó đang nằm trong tab ẩn.

`sizes` không đọc được `var()`, nên section tính bằng `settings.page_width`. Ví dụ với 1410: nửa trang là `1410 / 2 = 705` px; ảnh ngang bị khung 4:5 cắt nên cần `705 × 15 / 8 = 1321` px. Liquid bỏ phần thập phân.

### 1.5 Vùng báo đặt ngay dưới hàng tab
- **Vấn đề:** khách đổi tab khi đang thêm thì vùng báo trong form bị ẩn. Lúc đầu vùng báo của section nằm cuối, cách tab 1.198 px (375) và 924 px (1440).
- **Giải pháp:** chuyển `[data-product-set-notice]` lên trước `.s-outfits__panels`.
- **Nhược điểm:** khi có câu báo, các bộ bị đẩy xuống.

Các số trên đo lúc phần mua còn là `product-set` (PRD-25). Lúc đó độ dời là 0,029 (1440) và 0,043 (375); với `outfit-set` **chưa đo lại**.

### 1.6 Nút thêm cả bộ và Theme Store
Nút chỉ thêm nhiều dòng thường vào giỏ, **không giảm giá theo bộ và không gộp thành một dòng**, vì đó là việc của app bundle. Kế hoạch `home-h3` ghi một rủi ro nhỏ: nếu reviewer từ chối thì bỏ nút. Từ PRD-37 đây là nút thêm **duy nhất** của bộ, nên bỏ nút thì khách chỉ còn mua lẻ qua trang sản phẩm.

### 1.7 Một màu nền cho ảnh sản phẩm (`home-feedback-2`)
- **Vấn đề:** ảnh sản phẩm có nền riêng (bản demo `#f0f0f0`) khác nền scheme nên thấy mép ảnh. Người dùng muốn nền đồng nhất như video.
- **Giải pháp:** setting `product_background`. Có giá trị thì section in trong `{% style %}` hai nút chỉnh của `outfit-set`: `--stf-sn-outfit-set-media-background` và `--stf-sn-outfit-set-media-color`. Để trống: không in gì, `outfit-set` dùng nền phụ và màu chữ của scheme.
- **Màu chữ:** không theo scheme được nữa, nên Liquid đo `color_contrast` của nền với `#ffffff` và `#000000`, lấy màu cao hơn. Dùng đen thuần vì chỉ cặp đen và trắng mới đạt 4,5:1 trên mọi màu đặc (với `#121212`, xám giữa còn khoảng 4,3:1).
- **Màu trong suốt:** được trộn sẵn vào nền scheme (`color_mix` theo `alpha`) và in thành màu đặc, vì ô chọn sơn nền thêm một lớp: hai lớp trong suốt làm chữ còn khoảng 2:1.
- **Ưu:** merchant tự chỉnh, chữ luôn đọc được. **Nhược:** thêm một setting; merchant phải chọn màu khớp ảnh của mình; nền trong suốt không nhìn xuyên xuống scheme.
- **Chưa kiểm:** giá trị `color_contrast` thật và `color_mix` với màu có alpha trên cửa hàng.

### 1.8 Khung quick view nằm trong `<template>`
- **Vấn đề:** kính lúp trên ảnh món đồ cần khung `quick-view-dialog`. Id của khung cố định, mà một section không biết section khác (hay ngăn giỏ rỗng) đã in chưa.
- **Giải pháp:** khi có phần mua và `settings.card_quick_view_show` bật, in khung trong `<template data-quick-view-template>` (id trong template không tính). `outfit-set.js`, trong `connectedCallback`, chép một bản vào cuối `body` nếu trang chưa có `[data-quick-view-root]`.
- **Ưu:** không trùng `id`, section thêm trong editor cũng được. **Nhược:** mỗi section outfits mang một bản template trong HTML; không có JS thì không có khung.
- Khung theo `card_quick_view_color_scheme`. Kính lúp thì không: nó dùng màu của mục 1.7. Lead quyết ẩn kính lúp dưới 48em như thẻ sản phẩm (quick view không mở ở đó).

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Image side · `image_side` | Ảnh nằm bên nào, chỉ màn hình lớn | **`left`** / `right` | `right` thêm class `s-outfits--image-right`, class này đặt `--stf-b-outfit-media-order: 1` từ 48em | Ngay |
| Background behind product photos · `product_background` | Nền khung sản phẩm và ảnh nhỏ (color) | **trống** (theo scheme); bản demo `#f0f0f0` | hai biến `--stf-sn-outfit-set-media-…` (mục 1.7) | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<id>` trên thẻ gốc | Ngay |
| Tiêu đề | Chữ đầu section | "New outfits" trong preset | static block `header-text`, xem [header-text-liquid.md](header-text-liquid.md) | Ngay |

Theo kế hoạch, `image_side` và `color_scheme` nằm ở cấp section vì chúng khác nhau theo từng section.

## 3. Cấu trúc HTML
```
section-tabs.s-outfits.color-{id}[data-tabs-src]
  [div.s-outfits__heading > header-text]
  [div.s-outfits__tabs[role=group][aria-label][data-section-tabs] > a.s-outfits__tab[id][href]]   từ 2 bộ
  [p.s-outfits__notice[role=status][data-product-set-notice][data-text-named]]                    khi có phần mua
  div.s-outfits__panels > các khung _outfit
[script section-tabs.js]   [script product-card.js, product-set.js, outfit-set.js]
[template[data-quick-view-template]]   khi có phần mua và card_quick_view_show
[style: hai biến media]               khi product_background có giá trị
```
- `role="group"` cho hàng link vì lúc chưa có JS chúng **chưa phải** tab. JS mới đổi thành `tablist`.
- `aria-current="true"` ở tab đầu, JS gỡ khi nâng cấp.
- Section biết "có phần mua" bằng cách tìm chuỗi `data-product-set` trong HTML các bộ; form của `outfit-set` in thuộc tính đó.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a | Token `--stf-space-…`, `--stf-size-…`, `--stf-layout-padding`, `--stf-page-width` |
| 4 | Luật `.s-outfits…` trong `{% stylesheet %}` |
| 5 | `{% style %}` chỉ khi `product_background` có giá trị (mục 1.7); hướng ảnh vẫn đi bằng class |

- Nút chỉnh công khai của section: không có. Section **đặt** `--stf-b-outfit-media-order` (chủ là `_outfit`), `--stf-parent-align` (hợp đồng của các block tiêu đề) và, khi có `product_background`, `--stf-sn-outfit-set-media-background`, `--stf-sn-outfit-set-media-color` (chủ là `outfit-set`, không đặt thì theo scheme).
- `display: block` là cần thiết: custom element mặc định là inline.
- Khung bộ được chọn bằng `[data-section-tab-panel]`, không bằng `.b-outfit`, vì section không định kiểu class của block.
- `.s-outfits__notice` khi rỗng không chiếm chỗ nhưng vẫn được render, vì nó là vùng live.
- Đổi bộ: mờ dần bằng `opacity` với `@starting-style`.

## 5. JavaScript
Section không có JS riêng. Script được in có điều kiện: 1 bộ thì không in `section-tabs.js`; không có phần mua thì không in ba file kia.

| File | Việc |
|---|---|
| `section-tabs.js` | Đổi bộ ([section-tabs-js.md](section-tabs-js.md)) |
| `outfit-set.js` | Cột ảnh nhỏ thành tab; đưa khung quick view vào trang (mục 1.8) ([outfit-set-js.md](outfit-set-js.md)) |
| `product-set.js` | Thêm cả bộ, giá, câu báo ([product-set-js.md](product-set-js.md)) |
| `product-card.js` | `product-set.js` cần khi thêm giỏ |

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe | 0 vi phạm (AC 10-A1) | theme dev, Chromium, 375 và 1440 |
| Tab bộ bằng phím | ĐẠT: mũi tên, Home, End, Space; Ctrl + bấm | PRD-25 |
| Vùng chạm của tab bộ | ≥ 44 px | `min-height`, `min-width` trong CSS |
| Tab ảnh nhỏ trong bộ | 36/36 tổ hợp (10-A1) | như axe |
| Sau `home-feedback-2`: axe trang chủ và các cửa sổ | 0 vi phạm | a11y-auditor, theme dev, Chromium 1440 và 375 |
| Kính lúp: mở, Esc, focus về, thêm giỏ | trang tĩnh ĐẠT (T03-N3, js-builder); theme dev lead chạy `home-feedback-2.cjs` FAIL=0 | ngăn giỏ rỗng mở trước kính lúp, theme editor: **CHƯA KIỂM** |
| Bộ đồ thứ hai trên theme dev | **CHƯA KIỂM** | |
| Firefox tắt JS | **CHƯA KIỂM** | Playwright dừng đột ngột (PRD-25) |
| NVDA, VoiceOver, Safari thật, theme editor thật | **CHƯA KIỂM** / CHỜ NGƯỜI | |

Tồn tại đã biết (PRD-25): Firefox, Shift+Tab, header dính che một phần ô chọn (20/44 px). Đây là lỗi của header, đã ghi backlog. Chưa đo lại với `outfit-set`.

## 7. Hiệu năng
| Chỉ số | Đo được | Điều kiện |
|---|---|---|
| CSS `outfits` + `_outfit` | 2.751 B min / 978 B gzip | `css-size.cjs`, 2026-12-28, trước `home-feedback-2` |
| Đổi món trong bộ và lúc nâng cấp | CLS 0, khung lệch 0 px (AC 05-P1) | trang tĩnh |
| Hai cột ở 1440 | 665 / 665 px | PRD-25; CSS hai cột không đổi |
| Lighthouse **cả trang chủ** (không riêng section) | mobile Perf 85, A11y 100; desktop Perf 97, A11y 100 | theme review, trung vị 3 lượt, 2026-12-28 |
| CLS lúc tải và khi đổi bộ với `outfit-set`; LCP khi đứng đầu trang | **chưa đo** | |
| CLS khi đổi món bằng JS thật trên cửa hàng, sau `home-feedback-2` | **CHƯA KIỂM** | |

Phần dưới section có thể dời khi đổi tab bộ, vì các bộ cao thấp khác nhau. Lead chấp nhận ở PRD-25, như bố cục Grid của `collection-tabs`.

## 8. Trạng thái và nội dung biên
| Tình huống | Kết quả |
|---|---|
| 0 bộ | Không in gì; trong editor hiện "Add an outfit to show this section." |
| 1 bộ | Không có hàng tab |
| Bộ không ảnh, không sản phẩm | Không in, không có tab; chỉ hiện trong editor |
| Tên có `<b>` hoặc `&` | Hiện thành chữ |
| Tên rất dài | Xuống dòng, tab rộng tối đa 100 % |
| Tắt JS | Tab bộ là link; trong bộ, các món xếp dọc, cột ảnh nhỏ ẩn, "Add all" vẫn gửi được |

## 9. Phạm vi ảnh hưởng
Section gọi `media-tokens`, `header-text`, `quick-view-dialog` và nạp bốn file JS ở mục 5. `sections/cart-drawer-empty.liquid` cũng in một khung quick view. Đổi một trong các file đó thì kiểm lại section này; danh sách nơi dùng ở [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-outfits`.
1. `shopify theme check --path .`: 0 error.
2. HTML: section 3 bộ có 3 link trong `data-section-tabs`; bộ thiếu tên hiện "Look 3"; section 1 bộ có 0 tab.
3. Chỉ 1 ảnh bộ mỗi section không phải `lazy`. Section đứng đầu trang: `eager` kèm `fetchpriority="high"`. HTML không còn chữ `media-loading` hay `media-sizes`.
4. 1440: hai cột bằng nhau (±1 px); `image_side` = Right thì ảnh bên phải. 375: ảnh nằm trên. 320: trang không cuộn ngang.
5. Tắt JS, bấm tab bộ 2: bộ 2 hiện, bộ 1 ẩn, đầu bộ 2 không bị header che.
5b. `product_background` = `#f0f0f0`: khung và ảnh nhỏ cùng màu, không thấy mép ảnh, chữ đen; đặt màu tối: chữ trắng; để trống: không có `{% style %}`.
5c. Trang có 2 section outfits: đúng một `#quick-view-dialog`; bấm kính lúp mở quick view, Esc đóng, focus về kính lúp.
6. `node tools/qa/outfits-cart.cjs chromium 1440 n1`: 0 dòng `FAIL` (biến môi trường ghi ở đầu script). `tools/qa/outfits-a11y.cjs` còn tìm class `.sn-product-set` đã xóa, **đừng dùng** tới khi sửa.

Cập nhật tài liệu này khi: đổi setting, `max_blocks`, thứ tự thuộc tính của `_outfit`, vị trí vùng báo, snippet phần mua; có số đo còn thiếu; sửa `outfits-a11y.cjs`.

## Câu hỏi mở
- Lý do chọn khung ảnh 4:5 và hai cột bằng nhau không có trong nguồn đã đọc. Cần chủ dự án hoặc designer xác nhận.
- `docs/refactor-backlog.md` (mục PRD-26) viết "khi outfits …" sẽ dùng chung hàng tab, trong khi section đã dùng `<section-tabs>`. Cần lead xem lại dòng đó.
