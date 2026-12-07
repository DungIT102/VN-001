# Kế hoạch: site-footer (PRD-12b, Footer group)

## 0. Biên bản chốt
**2026-12-06, người dùng: "Chốt phương án A với 3 mặc định".** Spec ở `docs/specs/site-footer.md`.

- **Phương án A:** `sections/site-footer.liquid` có 3 local block `newsletter`, `links`, `text` (như trust-icons). Hàng dưới nằm trong section.
  - Form newsletter tách thành `snippets/newsletter-form.liquid`, dùng chung với popup.
  - Chọn quốc gia/ngôn ngữ dùng lại `snippets/localization-form.liquid`, thêm `location: 'footer'`.
  - Logo thanh toán dùng `payment_type_svg_tag`.
  - Thêm `snippets/social-icons.liquid`.
  - Được: một form duy nhất, ít file.
  - MẤT (chấp nhận): sửa `newsletter-popup` đã merge, phải kiểm hồi quy popup.
- **Đã loại:**
  - B, ba theme block trong `blocks/`: thêm file và schema, chưa nơi nào dùng lại.
  - C, chép form inline: hai bản form và CSS sẽ lệch nhau.
- **Mặc định 1, màu:**
  - Nền theo `footer_color_scheme` (scheme-2 #111, không phải #1c1c1c của ảnh).
  - Ô email đảo màu scheme: nền ô = `--stf-scheme-text`, chữ và placeholder = `--stf-scheme-bg`. Đủ tương phản ở 4 scheme.
  - Chú thích dùng `--stf-scheme-text-secondary` (80%), không dùng 60% vì scheme-3 chỉ đạt 3,37.
- **Mặc định 2, mobile (< 48em):**
  - 1 cột.
  - Links có `collapse_on_mobile` thì dùng `<details>`. JS nhỏ giữ mở trên desktop.
  - Hàng dưới xếp dọc.
  - Social và ngôn ngữ ở hàng dưới, cạnh quốc gia. Follow on Shop đặt dưới Text.
- **Mặc định 3, setting:**
  - Đúng các setting trong ảnh panel. Phần panel bị cắt đáy coi như không còn setting.
  - In hoa theo `type_*_uppercase` toàn cục, như trust-icons, nên store mặc định không in hoa như ảnh.
  - Panel Newsletter chưa có ảnh: dùng setting như popup (heading, text, button, secondary text).
- **Lead:** tiêu đề cột là `<h2>`, cùng lý do `heading-order` như trust-icons.
- **G2a (lead 2026-12-06):** enabled_on thêm templates ["*"]; không limit 1 (id pi-* trùng chỉ ở fixture); data-posted giữ bằng capture + contains, không sửa newsletter-popup.js; desktop hiện danh sách bằng CSS, JS chỉ đồng bộ open.
- **2026-12-06, người dùng "ok. Chốt cách 1" (hai form customer):** đo thật: `?customer_posted=true` làm cả footer lẫn popup hiện success (posted là toàn trang); action form có `#<form id>`. Giải pháp: `assets/newsletter-popup.js` bỏ qua `data-posted` khi `location.hash` ≠ `#NewsletterPopup-Form` (không bật modal, gỡ `open`; success vẫn ghi `subscribed`), +~80 B; footer (variant inline) không `autofocus` khi lỗi. MẤT chấp nhận: sửa JS popup (trước ghi "không sửa"); footer vẫn hiện trạng thái khi gửi ở popup. Đã loại: như Dawn (popup bật nhầm), footer gửi AJAX (+1 KB, no-JS vẫn lẫn). DOM P1 đếm trừ dialog localization + SVG nội (lead).
- **2026-12-07, người dùng "chốt" (AC-T06-P2):** ngưỡng Liquid site-footer + snippet đổi từ "≤ 3 ms đề xuất" thành trung vị ≤ 6 ms (đo ~5,2 ms; localization footer 2,1 + Liquid riêng 2,1), giữ nguyên code. MẤT chấp nhận: thêm ~2 ms phía máy chủ, không ảnh hưởng điểm Lighthouse. Đã loại: dùng chung dialog localization với header (đụng PRD-06 đã nghiệm thu, rủi ro id trùng/a11y).
- **2026-12-07, người dùng "Đồng ý" (sau Task.03b):** mốc kích thước riêng của `assets/newsletter-popup.js` 1,4 KB → 1,5 KB min (1 KB = 1024 B); đo 1460 B sau Task.03b (+78 B, đúng ước tính ~80 B của "Chốt cách 1"). MẤT chấp nhận: +78 B JS chỉ nạp ở `/`.
- **Lead 2026-12-07 (Task.03b, làm rõ "cách 1", không đổi hướng):** phần JS popup ở dòng "Chốt cách 1" bị sót khỏi bảng Task.03, nay bổ sung ở Task.03b. Hash rỗng coi như popup: giữ hành vi cũ khi không có hash, đúng ghi chép đổi kế hoạch 2026-12-06. Gửi từ form khác thì không hẹn giờ mở popup ở lần tải đó (người dùng vừa đăng ký xong, không làm phiền). Bắt buộc gỡ `open`, vì Liquid in `<dialog open>` khi posted.
- **Lead 2026-12-06 (T01b):** info Follow on Shop dùng "[Manage payments](/admin/settings/payments)" thay "Learn more" (spec): không có URL help xác thực, §7 cấm hard-code http(s); lệch có chủ ý. Block Links/Text rỗng bỏ cả wrapper (0 DOM rỗng; mất highlight canvas trong editor).
- **2026-12-07, người dùng "ok" (CLAUDE §14):** trần AC-T02a-P1 phần tăng popup + snippet nâng 0,3 → 0,4 KB (đo đầu 360 B: 3 luật inline flex, ô đảo màu, placeholder). Được: giữ tương phản placeholder inline. MẤT chấp nhận: +~60 B CSS chỉ nạp trang có form.
- **2026-12-07, người dùng "b" (form inline):** ô và nút chia lưới `minmax(0,2fr) minmax(max-content,1fr)` (1440: ô ≈ 291, nút ≈ 145 so ảnh 287/149; nút không hẹp hơn chữ), làm trong T02a ở `newsletter-form`. MẤT chấp nhận: +30–60 B → trần P1 tăng thành ≤ 0,45 KB. Đã loại A (nút rộng theo chữ, lệch 22 px). Độ rộng form 448 = cột footer → chuyển sang T02b (lỗi AC, lead).
- **2026-12-07, người dùng "ok" (T02b):** (1) trần AC-T02b-P1 `site-footer` 1,8 → 2,8 KB min (đo đầu 2676 B / 822 gzip: chevron CSS ~350 B, `::details-content` ~100 B, vùng chạm 24). Được: giữ chevron accordion mobile + vùng chạm 2.5.8, không làm lại. MẤT chấp nhận: ~+0,3 KB gzip nạp mọi trang; code-reviewer chỉ luật cắt được. Loại B (icon snippet: thêm vòng markup), C (bỏ chevron: mất dấu hiệu mở). (2) AC-T02b-P2 LCP: "0 ứng viên LCP là ảnh/media trong footer"; chữ chấp nhận khi footer nằm trong viewport đầu (trang ngắn). (3) Lead chấp nhận: nhịp link 24 thay 16,5 (2.5.8 thắng, §0).
- **2026-12-07, người dùng "Chọn A" (T03):** summary desktop ≥48em giữ là nút gốc với `tabindex=-1`, `open` (expanded=true khớp danh sách đang hiện), click bị chặn; AC-T03-A1 đổi "summary không là nút" → "summary không nhận Tab, expanded=true khớp danh sách hiện, 3 h2 trong cây AX". Lý do: mọi `role` trên summary bị trình duyệt bỏ qua hoặc axe báo vi phạm (`generic` → `aria-roles`); `inert` mất h2. Được: axe sạch, 0 byte CSS thêm (site-footer sát trần 2,8 KB), 0 rủi ro CLS, không mở lại markup. MẤT chấp nhận: trình đọc màn hình duyệt con trỏ ảo nghe "nút, đã mở" không thao tác được ở desktop; xác nhận ở NVDA/VoiceOver T07, phiền thì chuyển C1 (in sẵn h2 desktop, CSS ẩn/hiện). Loại B (`role=generic`, axe vi phạm), C2 (JS thay phần tử: rủi ro CLS `/cart`).
- **2026-12-07, người dùng "ok" (T04):** trần `newsletter-form` 1,0 → 1,3 KB min; mọi trần CSS tính 1 KB = 1024 B. Lý do: lưới lỗi inline (grid-area, lỗi không làm nở cột nút) cần thêm ~260 B (đo 1198 B sau vòng 1); cắt bớt sẽ mất chống tràn ở 320 (a11y). Mất chấp nhận: +~0,3 KB CSS cuối trang ở trang có footer.
- **Còn mở cho designer (không chặn):** nền #1c1c1c, panel Newsletter, trạng thái form (T04: viền ô lỗi inline trùng màu nền ô ở cả 4 scheme, lỗi chỉ nhận ra bằng chữ — đạt AA; muốn tín hiệu viền/màu lỗi thì designer quyết, màu lỗi qua FR-CD-6). Trạng thái form tạm theo popup.

## 1. AC của block
1. **N:**
   - Cho trước footer-group gồm trust-icons rồi site-footer.
   - Thì mọi trang có 1 `.site-footer` sau trust-icons, trong `<footer>`.
   - Có 3 cột ở ≥ 75em, 2 cột ở 48–74.99em, 1 cột ở < 48em.
   - Hàng dưới có © năm + tên shop, "Powered by Shopify", logo thanh toán, quốc gia, theo đúng bật/tắt.
2. **N, form:**
   - Gửi email hợp lệ thì thấy thông báo thành công; email sai thì có lỗi kèm `aria-invalid` và `aria-describedby`.
   - Không có JS (form native).
   - Form ở footer và ở popup không làm nhau sai trạng thái: thành công ở footer không làm popup báo nhầm, hoặc người dùng chấp nhận hành vi đã ghi.
3. **N, hồi quy:**
   - Popup newsletter sau khi tách snippet giống hệt trước: markup, id, lỗi/thành công, `data-posted`.
   - Header selector không đổi.
4. **A:**
   - axe 0 vi phạm toàn trang `/`, `/cart`, `/search` × 375/1440 × scheme-1..4.
   - Links là `<nav aria-label>`. Ô email có `<label>`. Logo thanh toán là danh sách có nhãn.
   - Mọi chữ ≥ 4.5:1. Ranh giới ô và nút ≥ 3:1.
   - Vùng chạm liên kết ≥ 24×24.
5. **A, bàn phím:**
   - Accordion mobile mở/đóng bằng Enter/Space; `<details>` tự lo trạng thái.
   - Desktop không có summary nhận focus thừa.
   - Selector mở dialog và trả focus.
6. **P:**
   - JS mới ≤ 0,5 KB gzip, chỉ nạp khi có block Links bật collapse.
   - Không ảnh LCP. Logo và cờ có width/height, CLS 0.
   - CSS ≤ trần ước tính, chốt sau lần đo đầu.
   - DOM ≤ 120 node với preset.
7. **R:**
   - theme check 0 error, validate_theme sạch, preset trùng default 0, không lặp base.css.
   - Theme dev upload 200.

**Issue 5W1H:** Footer cho mọi trang (newsletter, menu, giới thiệu, quốc gia, thanh toán), merchant cấu hình trong Footer group, không phụ thuộc app, a11y 100.

## 2. File
| File | Việc | Chủ / tầng |
|---|---|---|
| `sections/site-footer.liquid` (mới) | markup, schema, 3 local block, CSS | liquid 01/05, css 02/04 |
| `snippets/newsletter-form.liquid` (mới) | form `customer`, tham số id/class/nhãn/biến thể; `{% stylesheet %}` riêng phần chung | liquid 01, css 02 |
| `sections/newsletter-popup.liquid` | gọi snippet thay form inline; dời CSS chung sang snippet | liquid 01, css 02 |
| `snippets/localization-form.liquid` | `location: 'footer'` (toggle, chiều mở) | liquid 01, css 02 |
| `snippets/social-icons.liquid` (mới) | danh sách link `social_*_link` + SVG trong `assets/` | liquid 01, css 02 |
| `assets/footer-accordion.js` (mới) | custom element `footer-accordion` | js 03 |
| `sections/footer-group.json` | thêm `site-footer` sau trust-icons | liquid 01 |
| `locales/en.default.json`, `en.default.schema.json` | khóa `site_footer.*`, `newsletter_form.*` (giữ khóa popup cũ nếu popup còn dùng) | liquid 01/05 |
| Không đụng | `base.css`, `css-variables`, `text-style-presets`, `config/*` (`footer_color_scheme` đã có) | — |

## 3. Cây block / preset
- `blocks`: `newsletter` (giới hạn 1), `links`, `text`. `max_blocks` 4. `enabled_on.groups: ["footer"]`.
- Preset và group gồm 3 block theo thứ tự Newsletter, Links, Text. Chỉ ghi giá trị khác default; chữ mẫu đặt ở `default`.

## 4. Schema
- **Dùng lại:**
  - `footer_color_scheme` cho màu.
  - `social_*_link` cho link social.
  - `shop.enabled_payment_types` cho logo thanh toán.
  - `localization` của Markets.
  - Preset chữ `heading-md`, `body-md`, `body-sm`.
- **Section** (đúng panel ảnh): `show_social`, `show_payment_icons`, `show_powered_by` (checkbox, mặc định true); header Country/region với `show_country_selector`, `show_country_name`, `show_country_flag`; header Language với `show_language_selector`.
  - Lý do không dùng setting toàn cục: footer khác header, và setting của section header không đọc được từ footer.
  - `info` chép từ ảnh.
- **Block links:**
  - `menu` (link_list, default `footer`, info "This menu won't show dropdown items.").
  - `collapse_on_mobile` (true), `show_menu_title` (true), `title` (inline_richtext, rỗng; hint "Replaces default menu title").
- **Block text:** `heading` (inline_richtext "About"), `content` (richtext như ảnh), `show_follow_on_shop` (true, info như ảnh; render `{{ shop | login_button: action: 'follow' }}` khi Shop Pay bật).
- **Block newsletter:** `heading`, `text`, `button_label`, `secondary_text` (richtext), giống nghĩa popup.

## 5. Hợp đồng DOM
- `<div class="site-footer color-scheme-N">`.
- Hàng trên `.site-footer__blocks`; mỗi block là `.site-footer__block` + `{{ block.shopify_attributes }}`; tiêu đề `<h2 class="site-footer__heading heading-md">`.
- **Links:** `<nav aria-label="{tiêu đề menu}">`.
  - Có collapse: `<footer-accordion><details><summary><h2>…</h2></summary><ul role="list">…</ul></details></footer-accordion>`.
  - Không collapse: `<h2>` + `<ul role="list">`.
- **Newsletter:** `{% render 'newsletter-form', id_prefix: 'Footer-' | append: section.id, variant: 'inline' %}`. id duy nhất theo section/block.
- **Hàng dưới** `.site-footer__bottom`:
  - Toggle localization; dialog render một lần trong section.
  - `.site-footer__social`.
  - `<p>` © + powered_by_link.
  - `<ul role="list" aria-label="{{ 'site_footer.payment_methods' | t }}">` logo.

## 6. Nhà của CSS
| Nhóm | Tầng / file |
|---|---|
| Lưới cột, kẻ full-bleed, hàng dưới, accordion mobile, ô email đảo màu (biến thể inline) | 4, `{% stylesheet %}` của site-footer |
| Form chung (input, lỗi, thành công) | 3, `{% stylesheet %}` của `newsletter-form`; popup giữ phần riêng |
| Social, vị trí footer của localization | 3, stylesheet của snippet tương ứng |
| `{% style %}` | không cần, không có biến theo instance |

Breakpoint `48em`/`75em`. Ánh xạ token theo spec mục 6. Khoảng 33/27/20/44 làm tròn về token gần nhất. Không lặp base.css; chữ dùng preset, không tự đặt font-size.

## 7–9. JS, ảnh, ngân sách
- **JS** `footer-accordion`:
  - Lấy `matchMedia('(min-width: 48em)')`. Trên desktop đặt `details.open = true`, summary `tabindex=-1` + `inert`/vai trò trình bày để không thành nút thừa. Mobile trả lại như cũ.
  - Dọn bằng `AbortController`.
  - Nạp `<script defer>` chỉ khi có block links bật collapse.
  - JS theme hiện tại 11,99 KB gzip, thêm ≤ 0,5 KB.
- **Asset:** logo thanh toán dùng SVG inline của Shopify; cờ có width/height cố định; không ảnh LCP.
- **Ngân sách:** CSS ước tính ~2,4 KB min (task-planner chốt), DOM ≤ 120, +1 request JS có điều kiện, CLS 0.

## 10–12. Ảnh hưởng, kiểm thử, rủi ro
- **Hồi quy:**
  - `newsletter-popup.liquid` và JS `data-posted`.
  - `localization-form` (header, drawer).
  - `footer-group.json` (mọi trang).
- **Kiểm:**
  - `/`, `/cart`, `/search`, fixture `?view=qa-site-footer`.
  - scheme 1–4 × 375/768/1440.
  - Menu rỗng, Text rỗng, 0 block, 1 thị trường (selector ẩn), 1–4 block.
- **Rủi ro, hai form `customer` trên một trang:** `form.posted_successfully?` có thể đúng cho cả footer lẫn popup.
  - Builder T01 phải kiểm thật.
  - Nếu có, phân biệt bằng `return_to`/anchor hoặc tag, kèm Được/Mất báo lead.
  - Không tự chọn.
