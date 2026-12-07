# social-icons.liquid — lý do, giải pháp, ưu nhược điểm

File: `snippets/social-icons.liquid`
Liên quan: [site-footer-liquid.md](site-footer-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [en-default-json.md](en-default-json.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/plans/site-footer.md` · báo cáo `docs/reports/site-footer-t02b-pr.md`

Snippet in danh sách icon liên kết tới các mạng xã hội của cửa hàng, đọc từ 9 Theme setting `social_*_link`. Viết tay, tầng 3 CSS (snippet render markup thì snippet sở hữu CSS), 0 JS. Nơi gọi duy nhất hiện nay: hàng dưới của `sections/site-footer.liquid`. Không có link nào được điền thì in 0 node.

```
config/settings_data.json: social_<mạng>_link ─▶ snippets/social-icons.liquid ─▶ snippets/icon.liquid ─▶ assets/<mạng>.svg
                                                       └─ aria-label ◀─ locales/en.default.json: social_icons.<mạng>
```

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị kiến trúc | Snippet |
| Nơi dùng | `sections/site-footer.liquid` (`render 'social-icons', class: 'site-footer__social'`) |
| Mã PRD | PRD-12b |
| JS | Không |
| CSS | 217 B min (trần 0,3 KB = 307 B) |
| DOM | 0 node khi không có link; mỗi mạng có link = `li` + `a` + icon |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file này. Danh sách mạng, tên setting, tên file svg và khóa dịch ghép theo một quy luật; sửa phải khớp cả bốn chỗ (mục 1.1).
- **Bẫy đặt tên:** snapchat là ngoại lệ: setting `social_snapchat_link` nhưng file icon là `assets/Snap-chat.svg` (viết hoa, có gạch ngang). Snippet đã đổi tên bằng một nhánh `if`. Icon sai tên không báo lỗi: `icon.liquid` rơi về `arrow-right.svg`.
- Social render thật **chưa kiểm** (store dev chưa có link): nợ kiểm trả ở mốc template.

## 1. Quyết định

### 1.1 Ghép tên theo vòng lặp trên một danh sách cố định
**Vấn đề.** 9 mạng xã hội, mỗi mạng một setting, một icon, một nhãn. Viết 9 khối `if` thì phình file và dễ lệch.
**Giải pháp.** Một danh sách `'facebook,instagram,youtube,tiktok,twitter,pinterest,snapchat,tumblr,vimeo' | split: ','`; mỗi phần tử ghép:
| Thứ | Quy luật | Ví dụ (`youtube`) |
|---|---|---|
| Setting | `'social_' + <mạng> + '_link'` đọc bằng `settings[si_setting]` | `social_youtube_link` |
| Icon | tên mạng; riêng `snapchat` → `Snap-chat` | `assets/youtube.svg` |
| Khóa dịch | `'social_icons.' + <mạng>` | `social_icons.youtube` = "YouTube" |
**Ưu điểm.** Thêm mạng = thêm 4 chỗ (danh sách, setting, svg, khóa). **Nhược điểm.** Ghép chuỗi nên Grep thường không thấy `social_facebook_link` trong snippet (tìm theo quy luật). Thứ tự hiển thị cố định theo danh sách, merchant không đổi được.
**Cách khác.** Không có phương án nào được ghi trong Biên bản/kế hoạch ngoài "thêm `snippets/social-icons.liquid`". Lý do chọn vòng lặp ghép tên: chưa được ghi nhận, cần hỏi liquid-builder.

### 1.2 Icon-only, tên truy cập là tên mạng
**Giải pháp.** Mỗi link là `<a class="social-icons__link" href aria-label="{{ 'social_icons.<mạng>' | t }}">` chứa icon SVG (qua `render 'icon'`, không có chữ). Tên truy cập là tên mạng ("Facebook", "X (Twitter)"…).
**Ưu điểm.** Gọn như thiết kế; trình đọc màn hình đọc đúng tên mạng. **Nhược điểm.** Nhãn chỉ là tên mạng, không nói "mở trong cửa sổ mới" hay "trang của cửa hàng" (chưa có yêu cầu).

### 1.3 `capture` rồi mới in `<ul>`
Các `<li>` được `capture` vào `si_items`; chỉ khi `si_items != blank` mới in `<ul class="social-icons">`. Lý do: không in `<ul>` rỗng (0 DOM rỗng). Đây là suy ra từ code; Biên bản không ghi riêng.

## 2. Tham số `render`
| Tên | Kiểu | Bắt buộc | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `class` | string | Không | trống | Class thêm vào `<ul>`, đã qua `escape`. Footer truyền `site-footer__social` để section đặt `grid-area` |

**Theme setting đọc** (hiệu lực **Ngay**: snippet đọc trực tiếp; xác định bằng Grep `social_` quy luật ghép):
| Setting · id | Mặc định (schema) | Mạng |
|---|---|---|
| `social_facebook_link` | trống | Facebook |
| `social_instagram_link` | trống | Instagram |
| `social_youtube_link` | trống | YouTube |
| `social_tiktok_link` | trống | TikTok |
| `social_twitter_link` | trống | X (Twitter) |
| `social_pinterest_link` | trống | Pinterest |
| `social_snapchat_link` | trống | Snapchat |
| `social_tumblr_link` | trống | Tumblr |
| `social_vimeo_link` | trống | Vimeo |
Cả 9 là setting kiểu `text` (không phải `url`), không có `default` trong `config/settings_schema.json`; `config/settings_data.json` không chứa khóa `social_*` (Grep), nên "trống" là giá trị hiện tại. **Bẫy:** kiểu `text` không kiểm định dạng URL, merchant gõ sai thì `href` sai mà không báo lỗi.

**Đầu ra**
| Điều kiện | HTML |
|---|---|
| Không link nào điền | Không in gì |
| Có ≥ 1 link | `<ul class="social-icons [class]" role="list">` + `<li class="social-icons__item"><a class="social-icons__link" href aria-label>icon</a></li>` mỗi mạng có URL |
Setting `show_social` của section chỉ quyết định có gọi snippet hay không (footer), snippet không biết nó.

## 3. Nơi gọi (Grep `render 'social-icons'`)
| Nơi | Lời gọi |
|---|---|
| `sections/site-footer.liquid` | `{%- render 'social-icons', class: 'site-footer__social' -%}` trong `capture sf_social`, chỉ khi `section.settings.show_social` |
Dòng trong `{% doc %}` của snippet không tính. Snippet gọi `render 'icon'` (nơi gọi mới của `icon.liquid`, 9 tên icon).

## 4. Ví dụ gọi
```liquid
{%- render 'social-icons', class: 'site-footer__social' -%}
```
(trích `{% doc %}` và `sections/site-footer.liquid`)

## 5. CSS
| Tầng | Nội dung |
|---|---|
| 3 `{% stylesheet %}` của snippet | `.social-icons` flex wrap, `gap: var(--stf-space-8)`; `.social-icons__link` inline-flex căn giữa, `min-inline-size`/`min-block-size: var(--stf-size-32)` (2.5.8) — 217 B min |
| 4 (section footer) | Vị trí: `.site-footer__social { grid-area: 1 / 2 / span 2 }` từ 48em |
Không đặt màu: icon đọc `currentcolor` từ scheme của footer. Kích cỡ icon do `icon.liquid` (`--stf-icon-size`).
**Bẫy.** Vùng chạm 32 px, đạt 2.5.8 (≥ 24) nhưng thấp hơn khuyến nghị 44 (CLAUDE.md §8). Chưa đo thật vì chưa có link.

## 6. Khả năng truy cập
| Hạng mục | Trạng thái |
|---|---|
| Tên truy cập | Tên mạng qua khóa `social_icons.*` (đọc code) |
| Vùng chạm ≥ 24 | 32 theo CSS; **đo thật CHƯA KIỂM** (nợ T02b, vế social) |
| Tương phản icon | **CHƯA KIỂM** (nợ T02b vế social). Icon dùng `currentcolor` của scheme |
| axe | 0 vi phạm ở 24 tổ hợp, nhưng store không có link nên danh sách không có mặt trong đo |
Nợ kiểm: nhập thử 1 URL ở T07/mốc template (task, P2 T01b) để đo vùng chạm, tương phản, axe.

## 7. Hiệu năng
CSS 217 B min (trần 307 B; T02b-P1, T06-P1); Liquid 0,15 ms trong footer (T06-P2, phân rã lô 2, khi chưa có link); 0 JS; icon SVG đọc từ `assets/` qua `icon.liquid` (không có `image_tag`).

## 8. Trạng thái và nội dung biên
| Trạng thái | Kết quả |
|---|---|
| 0 link | 0 node (không `<ul>`) |
| 1–9 link | Danh sách theo thứ tự cố định facebook → vimeo |
| URL có ký tự đặc biệt | `escape` ở `href` |
| Tên icon sai | `icon.liquid` rơi về `arrow-right.svg`, không lỗi |
| Link dài | Không có chữ, không tràn |
| `show_social` tắt | Section không gọi snippet |

## 9. Phạm vi ảnh hưởng
| Phụ thuộc | Hậu quả khi đổi |
|---|---|
| `config/settings_schema.json` (9 `social_*_link`, Grep: có đủ) | Đổi `id`: snippet ghép tên sẽ đọc rỗng, mất link, không báo lỗi |
| `assets/facebook.svg … Snap-chat.svg` (9 file có thật) | Đổi tên file: rơi về `arrow-right.svg` |
| `locales/en.default.json` `social_icons.*` (9 khóa) | Đổi khóa: `aria-label` hiện chữ thiếu dịch |
| `snippets/icon.liquid` | Đổi cách đặt cỡ icon thì kiểm lại |
| `sections/site-footer.liquid` (`grid-area`) | Đổi class `site-footer__social` thì hàng dưới lệch |
Chi tiết [impact-map.md](impact-map.md).

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Không link nào điền: footer có 0 `ul.social-icons`.
3. Điền 3 link (ví dụ facebook, instagram, snapchat): 3 `li`; tên truy cập "Facebook", "Instagram", "Snapchat"; icon snapchat là `Snap-chat.svg` (không phải mũi tên).
4. Mỗi `a` ≥ 24×24 px (kỳ vọng 32×32) ở 375 và 1440.
5. `node tools/qa/css-size.cjs snippets/social-icons.liquid` (từ `tools/`): 217 B ±5%; vượt 307 B thì dừng.
6. axe `.site-footer` ở 375/1440 với 3 link: 0 vi phạm.
7. Tương phản icon so với nền ở scheme-1..4 ≥ 3:1 (thành phần UI).

## Câu hỏi mở
1. **Liquid-builder/chủ dự án:** lý do chọn vòng lặp ghép tên và thứ tự mạng cố định chưa được ghi nhận.
2. **Designer:** vùng chạm 32 px (khuyến nghị 44), có link mở tab mới hay không, kích cỡ icon trong ảnh Figma (chưa xác minh khớp).
3. **Người dùng:** nhập thử link MXH để đóng nợ kiểm social (T02b, T05).

Cập nhật tài liệu này khi: thêm/bớt mạng, đổi tên setting `social_*_link`, đổi tên file svg, đổi khóa `social_icons.*`, hoặc có nơi gọi thứ hai.
