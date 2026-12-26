# policy-styles.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/policy-styles.liquid`
Liên quan: [theme-liquid.md](theme-liquid.md) · [main-page-liquid.md](main-page-liquid.md) · [rich-text-liquid.md](rich-text-liquid.md) · [base-css.md](base-css.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/store-pages.md`, task `docs/tasks/store-pages.md` (PRD-31, Task D)

Snippet chỉ có CSS cho các trang chính sách (`/policies/terms-of-service`, `/policies/shipping-policy`…). Shopify tự in HTML của các trang đó; theme chỉ chỉnh kiểu. Viết tay, không JS, không setting.

**Trách nhiệm duy nhất:** làm trang chính sách trông giống trang nội dung ([main-page-liquid.md](main-page-liquid.md)). **Giao diện công khai:** không có tham số, không có nút chỉnh CSS. Nơi gọi duy nhất: `layout/theme.liquid`.

## 0. Trước khi sửa tay
- Nguồn sự thật là file này; không có generator.
- **Nội dung chính sách nằm trong admin**, không nằm trong theme.
- Class `.shopify-policy__container` là của Shopify, theme không đổi được.

| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet, chỉ có `{% stylesheet %}` |
| JS | Không |
| CSS | 700 B minified, 336 B gzip (`tools/qa/minify-stylesheet.cjs`, 2026-12-26); trần 700 B. **Không còn chỗ thừa:** thêm một dòng thì phải bớt dòng khác |

## 1. Vì sao là một snippet do layout gọi
**Vấn đề.** Shopify không có loại template `policy`. Nội dung đi vào trang qua `content_for_layout`, nên không có section nào của theme ở đó để gắn CSS.

**Giải pháp.** `layout/theme.liquid` gọi snippet khi đang ở trang chính sách:
```liquid
{%- if request.page_type == 'policy' -%}{%- render 'policy-styles' -%}{%- endif -%}
```
```
Shopify admin (Policies) ─► content_for_layout ─► HTML .shopify-policy__container
layout/theme.liquid ─► render 'policy-styles' (không in HTML)     ▲
                        {% stylesheet %} ─► bundle CSS chung ─────┘ tô kiểu
```

**Ưu điểm.** Mọi luật của trang chính sách ở một file; không đụng `base.css`.

**Nhược điểm.** `{% stylesheet %}` được gom vào bundle của **mọi** trang. **Bẫy:** `if` trong layout không làm trang khác nhẹ hơn. Vì vậy trần chỉ 700 B, và phần giải thích nằm trong `{% comment %}`, ngoài CSS gửi cho khách. Lý do giữ điều kiện `if` chưa được ghi nhận, cần hỏi lead.

## 2. HTML của Shopify
Lấy từ hai trang thật (2026-12-26 14:33):
```
main#MainContent
└ div.shopify-policy__container
  ├ div.shopify-policy__title > h1
  └ div.shopify-policy__body > div.rte > nội dung merchant
```
Mọi luật neo vào `.shopify-policy__container`. Không dùng `.rte` làm selector, vì ứng dụng khác có thể in class đó ở trang khác.

**Bẫy:** Shopify đổi tên class thì trang chính sách mất kiểu mà không có lỗi nào báo.

## 3. CSS: từng quy tắc và lý do
CSS riêng của Shopify cho trang chính sách nạp trước file này. Nó đã căn giữa cột và tiêu đề, và giới hạn cột ở `65ch`; file này thay giới hạn đó.

| Selector (trong `.shopify-policy__container`) | Làm gì | Vì sao |
|---|---|---|
| gốc | rộng tối đa `--stf-container-md` (960px), đệm `--stf-space-64` và `--stf-layout-padding`, chữ `--stf-fs-md` | giống `main-page` |
| `h1` | cỡ `--stf-fs-5xl`, cách dưới `--stf-space-32` | bằng tiêu đề của `main-page`; `h1` của `base.css` lớn hơn một bậc |
| `* + *` | cách trên `--stf-space-12` | `base.css` bỏ hết margin. Thẻ trong dòng như `a`, `strong` không nhận margin dọc, nên chỉ khối được giãn |
| `:is(h2, h3, h4, h5, h6)` | chữ cỡ nội dung, đậm, cách trên `--stf-space-24`, `letter-spacing: 0` | như tiêu đề gõ trong `rich-text`; giãn chữ của tiêu đề lớn không hợp cỡ nhỏ |
| `h2` | `--stf-fs-lg`, font tiêu đề | cấp duy nhất nổi hơn |
| `:is(ul, ol)` | thụt đầu dòng `--stf-space-20` | trả lại chỗ cho dấu đầu dòng |
| `li` | cách trên `--stf-space-8` | tâm hai link ngắn ở hai dòng liền nhau cách nhau đủ 24px (WCAG 2.5.8) |
| `table`, `:is(th, td)` | mục 4 | |

**Bẫy thứ tự:** `* + *` đứng trước `:is(h2…)` và `li`. Hai luật sau thắng nhờ có thêm một thẻ trong selector.

## 4. Bảng rộng: xuống dòng, không cuộn
**Vấn đề.** Bảng nhiều cột rộng hơn điện thoại. Ở trang nội dung, snippet `rich-text` bọc bảng trong khung cuộn Tab tới được. Ở đây HTML do Shopify in, theme không bọc thêm được: khung cuộn làm bằng CSS sẽ không nhận bàn phím, là lỗi axe.

**Giải pháp.** Bảng luôn rộng 100%; chữ trong ô được ngắt ở bất kỳ đâu (`overflow-wrap: anywhere` kế thừa từ gốc). Đệm hai bên ô chỉ `--stf-space-4` để chừa chỗ cho chữ.

Lead chốt phương án A của css-builder (2026-12-26 14:50):

| Được | Mất |
|---|---|
| Không có vùng cuộn mà bàn phím không tới được | Bảng 6 cột ở 320px bị ngắt giữa từ |
| Giữ đúng trần 700 B | Hàng đầu của bảng không có nền; chữ trong ô căn giữa theo chiều dọc |

Viền bảng 1px, dòng tiêu đề trang cao 52px cũng thuộc quyết định này. Các phương án còn lại không được ghi trong task.

## 5. Kết quả kiểm
Trang thật, 2026-12-26 (Lịch sử 15:05), hai trang Terms of service (bảng 6 cột) và Shipping policy với chữ mẫu:

| Việc | Trạng thái |
|---|---|
| Tiêu đề giữa, cột ≤ 960px, 320px không cuộn ngang, `/` không đổi (D-N1) | đạt |
| axe 0 vi phạm trong `main`, đúng một `h1` (D-A1) | đạt |
| Trình đọc màn hình; loại chính sách khác hai trang trên | **CHƯA KIỂM** |

## 6. Phạm vi ảnh hưởng
Đổi dòng `render` hoặc CSS ở đây là chạm mọi trang (bundle chung). Đổi cỡ chữ hay bề rộng của `main-page` hoặc `rich-text` thì sửa cả file này, nếu không hai loại trang lệch nhau; hiện không có gì tự giữ chúng khớp.

## 7. Tự kiểm tra khi sửa file này
1. `node tools/qa/minify-stylesheet.cjs snippets/policy-styles.liquid`: `minBytes` ≤ 700.
2. `/policies/terms-of-service` ở 1440: `.shopify-policy__container` rộng ≤ 960px, `h1` ở giữa, đúng 1 `h1` trong `main`.
3. Cùng trang ở 320, có bảng 6 cột: `scrollWidth ≤ clientWidth`.
4. axe trong `main`: 0 vi phạm.
5. `/`: ảnh chụp không khác trước khi sửa.
6. `shopify theme check --path .`: 0 error.

Cập nhật tài liệu này khi: Shopify đổi HTML trang chính sách, đổi trần CSS, đổi cách xử lý bảng, hoặc đổi dòng `render` ở layout.

## Câu hỏi mở
- Lý do giữ điều kiện `request.page_type == 'policy'` khi CSS vẫn vào mọi trang. Cần hỏi lead.
- Cỡ chữ nội dung cùng bậc với trang nội dung; nếu chủ dự án chọn chữ lớn hơn cho `main-page` thì đổi cả ở đây.
