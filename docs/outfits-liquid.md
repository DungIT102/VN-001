# outfits.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/outfits.liquid`
Liên quan: [_outfit-liquid.md](_outfit-liquid.md) · [product-set-liquid.md](product-set-liquid.md) · [product-set-js.md](product-set-js.md) · [section-tabs-js.md](section-tabs-js.md) · [media-tokens-liquid.md](media-tokens-liquid.md) · [image-loading-liquid.md](image-loading-liquid.md) · [header-text-liquid.md](header-text-liquid.md) · [collection-tabs-liquid.md](collection-tabs-liquid.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/home-h3.md` · task `docs/tasks/home-h3.md`

Section cho khách mua cả bộ đồ: mỗi bộ là một ảnh cạnh danh sách sản phẩm, từ hai bộ trở lên thì có hàng tab. Viết tay. Merchant thêm section này trong theme editor; chưa template JSON nào trong repo đặt sẵn nó.

**Trách nhiệm duy nhất:** tiêu đề, hàng tab và khung chứa các bộ. Nội dung từng bộ thuộc block `_outfit`, danh sách mua thuộc snippet `product-set`.

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Section, chứa block riêng tư `_outfit` (tối đa 6) và static block `header-text` id `heading` |
| Yêu cầu | PRD-25, commit 96160c86 |
| JS | `section-tabs.js` (từ 2 bộ), `product-card.js` và `product-set.js` (khi có danh sách mua) |
| CSS | `outfits` + `_outfit`: 2.740 B minified, trần 2.800 B |
| Không đặt được ở | nhóm header, footer, `custom.overlay` |

**Trước khi sửa tay:** nguồn sự thật là file thật. Section và block ràng buộc nhau bằng **chuỗi chữ** (mục 1.2). Đổi thứ tự hoặc cách viết thuộc tính ở `_outfit.liquid` là hàng tab hỏng mà không báo lỗi.

```
_outfit.liquid ──HTML (data-outfit-label, id, token ảnh)──► outfits.liquid
      ▲                                                       │ cắt chuỗi → hàng tab
      │ render                                                │ media-tokens → loading, sizes
product-set.liquid                                            ▼
                                          section-tabs.js (đổi bộ) · product-set.js (mua)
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
- Tên trống thì section điền "Look {số}" vào cả tab, `data-outfit-label` và `data-set-name`.

### 1.3 In sẵn mọi bộ
Đổi tab không gọi mạng, khác `collection-tabs`. Lý do: mỗi bộ tối đa 6 dòng gọn, không phải thẻ sản phẩm. **Mất:** HTML lớn hơn. Vì vậy có trần 6 bộ, do mỗi bộ có thể tới 6 × 50 lựa chọn biến thể.

### 1.4 Chỉ ảnh của bộ đầu được tải sớm
`media-tokens` thay token ảnh theo vị trí section. Nếu bộ đầu không có ảnh, section đặt `media_index = 4` để không ảnh nào phía sau được tải sớm thay, vì ảnh đó đang nằm trong tab ẩn.

`sizes` không đọc được `var()`, nên section tính bằng `settings.page_width`. Ví dụ với mặc định 1410: nửa trang là `1410 / 2 = 705` px; ảnh ngang bị khung 4:5 cắt nên cần `705 × 15 / 8 = 1321` px. Liquid bỏ phần thập phân.

### 1.5 Vùng báo đặt ngay dưới hàng tab
- **Vấn đề:** khách đổi tab khi đang thêm thì vùng báo trong form bị ẩn. Lúc đầu vùng báo của section nằm cuối, cách tab 1.198 px (375) và 924 px (1440).
- **Giải pháp:** chuyển `[data-product-set-notice]` lên trước `.s-outfits__panels`.
- **Nhược điểm:** khi có câu báo, các bộ bị đẩy xuống: dời 0,029 ở 1440 và 0,043 ở 375.

### 1.6 Nút thêm cả bộ và Theme Store
Nút chỉ thêm nhiều dòng thường vào giỏ, **không giảm giá theo bộ và không gộp thành một dòng**, vì đó là việc của app bundle. Kế hoạch ghi một rủi ro nhỏ: nếu reviewer từ chối thì bỏ nút, phần còn lại vẫn dùng được.

## 2. Setting
| Setting · id | Chỉnh gì | Giá trị (mặc định đậm) | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| Image side · `image_side` | Ảnh nằm bên nào, chỉ màn hình lớn | **`left`** / `right` | `right` thêm class `s-outfits--image-right`, class này đặt `--stf-b-outfit-media-order: 1` từ 48em | Ngay |
| `color_scheme` | Bảng màu | **`scheme-1`** | class `color-<id>` trên thẻ gốc | Ngay |
| Tiêu đề | Chữ đầu section | "New outfits" trong preset | static block `header-text`, xem [header-text-liquid.md](header-text-liquid.md) | Ngay |

Theo kế hoạch, hai setting này nằm ở cấp section vì chúng khác nhau theo từng section.

## 3. Cấu trúc HTML
```
section-tabs.s-outfits.color-{id}[data-tabs-src]
  [div.s-outfits__heading > header-text]
  [div.s-outfits__tabs[role=group][aria-label][data-section-tabs] > a.s-outfits__tab[id][href]]   từ 2 bộ
  [p.s-outfits__notice[role=status][data-product-set-notice][data-text-named]]                    khi có product-set
  div.s-outfits__panels > các khung _outfit
[script section-tabs.js]   [script product-card.js, product-set.js]
```
- `role="group"` cho hàng link vì lúc chưa có JS chúng **chưa phải** tab. JS mới đổi thành `tablist`.
- `aria-current="true"` ở tab đầu, JS gỡ khi nâng cấp.

## 4. CSS: nhà của từng quy tắc
| Tầng | Nội dung |
|---|---|
| 1, 2a | Token `--stf-space-…`, `--stf-size-…`, `--stf-layout-padding`, `--stf-page-width` |
| 4 | Luật `.s-outfits…` trong `{% stylesheet %}` |
| 5 | Không có `{% style %}`: hướng ảnh đi bằng class |

- Nút chỉnh công khai của section: không có. Section **đặt** `--stf-b-outfit-media-order` (chủ là `_outfit`) và `--stf-parent-align` (hợp đồng của các block tiêu đề).
- `display: block` là cần thiết: custom element mặc định là inline.
- Khung bộ được chọn bằng `[data-section-tab-panel]`, không bằng `.b-outfit`, vì section không định kiểu class của block.
- `.s-outfits__notice` khi rỗng không chiếm chỗ nhưng vẫn được render, vì nó là vùng live.
- Đổi bộ: mờ dần bằng `opacity` với `@starting-style`.

## 5. JavaScript
Section không có JS riêng. Script được in có điều kiện: 1 bộ thì không in `section-tabs.js`; không có danh sách mua thì không in hai file kia. Trang không có section: 0 request cho `section-tabs.js` và `product-set.js`.

## 6. Khả năng truy cập
| Hạng mục | Kết quả | Điều kiện |
|---|---|---|
| axe | 0 vi phạm | 375 và 1440, mọi trạng thái đã đo |
| Tab bằng phím | ĐẠT | mũi tên, Home, End, Space; Ctrl + bấm |
| Vùng chạm của tab | ≥ 44 px | |
| `prefers-reduced-motion` | `base.css` xử lý | theo chú thích trong code |
| NVDA, VoiceOver, iPhone, theme editor thật | **CHƯA KIỂM** | nợ ghi trong commit |
| Firefox tắt JS | **CHƯA KIỂM** | Playwright dừng đột ngột |

Tồn tại đã biết: Firefox, Shift+Tab, header dính che một phần ô chọn (20/44 px). Đây là lỗi của header, đã ghi backlog.

## 7. Hiệu năng
| Chỉ số | Đo được | Ngưỡng |
|---|---|---|
| CLS lúc tải | 0 (1440, 375, 320) | ≤ 0,01 |
| CLS lúc nâng cấp (trễ 2 s) và khi đổi tab | 0 trong section | ≤ 0,01 |
| Hai cột ở 1440 | 665 / 665 px | lệch ≤ 1 px |
| CSS `outfits` + `_outfit` | 2.740 B min | 2.800 B |
| Lighthouse, LCP khi đứng thứ 3 và đứng đầu trang | **chưa đo** (Task.06) | LCP ≤ trang gốc + 0,15 s, Perf ≥ 91 |

Phần dưới section có thể dời khi đổi tab, vì các bộ cao thấp khác nhau. Lead chấp nhận, như bố cục Grid của `collection-tabs`.

## 8. Trạng thái và nội dung biên
| Tình huống | Kết quả |
|---|---|
| 0 bộ | Không in gì; trong editor hiện "Add an outfit to show this section." |
| 1 bộ | Không có hàng tab |
| Bộ không ảnh, không sản phẩm | Không in, không có tab; chỉ hiện trong editor |
| Tên có `<b>` hoặc `&` | Hiện thành chữ |
| Tên rất dài | Xuống dòng, tab rộng tối đa 100 % |

## 9. Phạm vi ảnh hưởng
Section gọi `media-tokens`, `header-text` và nạp ba file JS dùng chung. Đổi một trong các file đó thì kiểm lại section này; danh sách nơi dùng ở [impact-map.md](impact-map.md), mục PRD-25.

## 10. Tự kiểm tra khi sửa file này
Fixture: `/?view=qa-home-h3-outfits`.
1. `shopify theme check --path .`: 0 error.
2. HTML: section 3 bộ có 3 link trong `data-section-tabs`; bộ thiếu tên hiện "Look 3"; section 1 bộ có 0 tab.
3. Chỉ 1 ảnh lớn mỗi section không phải `lazy`. Section đứng đầu trang: `eager` kèm `fetchpriority="high"`. HTML không còn chữ `media-loading` hay `media-sizes`.
4. 1440: hai cột bằng nhau (±1 px); `image_side` = Right thì ảnh bên phải. 375: ảnh nằm trên. 320: trang không cuộn ngang.
5. Tắt JS, bấm tab 2: bộ 2 hiện, bộ 1 ẩn, đầu bộ 2 không bị header che.
6. `node tools/qa/outfits-a11y.cjs chromium 375 axe,keys,clsup,clstab`: axe 0, CLS ≤ 0,01.

Cập nhật tài liệu này khi: đổi setting, `max_blocks`, thứ tự thuộc tính của `_outfit`, vị trí vùng báo, có số đo Task.06, hoặc trả xong nợ kiểm.

## Câu hỏi mở
- Lý do chọn khung ảnh 4:5 và hai cột bằng nhau không có trong nguồn đã đọc. Cần chủ dự án hoặc designer xác nhận.
- `docs/refactor-backlog.md` (dòng PRD-26) viết "khi outfits chuyển sang section-tabs", nhưng section đã dùng `<section-tabs>` từ commit 96160c86. Lead sửa dòng đó.
