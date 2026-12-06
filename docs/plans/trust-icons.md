# Kế hoạch: trust-icons (PRD-12a, Footer group)
Spec `docs/specs/trust-icons.md` · ảnh `Desktop\Sources\Footer-Trust icons_*.png` · bản đồ `docs/codebase-map.md` mục 13.

## 0. Biên bản chốt
- **2026-12-06, người dùng: "ok, chốt A theo 3 mặc định".**
- **Phương án A:**
  - `sections/trust-icons.liquid`, block `item` khai trong section (local), `max_blocks: 4`, không JS.
  - Được: ít file, ít CSS.
  - MẤT (chấp nhận): dùng Item nơi khác phải chuyển sang theme block (một chiều). Hiện Item chỉ dùng ở footer.
- **Đã loại:**
  - B, theme block `blocks/icon-text.liquid`: thêm file, style tổng quát, chưa cần.
  - Item thẳng vào group: group chỉ chứa section.
- **Mặc định 1, màu:**
  - Setting toàn cục MỚI `footer_color_scheme` (color_scheme, default `scheme-2`), đặt sau `slideshow_color_scheme`, dùng chung trust-icons và site-footer (PRD-12b).
  - Section không có color scheme riêng.
  - MẤT: lệch ảnh setting (ảnh đặt ở panel section).
- **Mặc định 2, bố cục:**
  - < 768: 1 cột, kẻ ngang.
  - 768–1199: 2 cột.
  - ≥ 1200: 4 cột.
  - < 4 Item chia đều.
- **Mặc định 3, `heading_style`:**
  - Heading | Subheading = preset chữ của tiêu đề Item.
  - In hoa theo `type_heading_uppercase` / `type_subheading_uppercase` (hiện false). Không ép in hoa trong code.
- **Lead tự quyết:**
  - Icon trên tiêu đề, căn giữa, ẩn khỏi cây truy cập.
  - 0 Item thì không render.
  - Item không link.
- **Lead điều chỉnh:** tiêu đề Item là `<h2>`, không phải `<h3>` như đã báo.
  - Lý do: footer theo sau mọi template; `<h3>` sau trang chỉ có `<h1>` trượt `heading-order` (mục tiêu a11y 100).
- **Chữ mô tả:** dùng token chữ phụ có sẵn của scheme (80%), không phải 60% như ảnh (không có token).
  - Lý do: 60% trên scheme-3 = 3,37:1, trượt.
  - MẤT: chữ sáng hơn ảnh một chút.
- **Quyền:** liquid-builder sửa `config/settings_schema.json`, `config/settings_data.json` + khóa locale schema, CHỈ `footer_color_scheme`.
- **G2a (lead, 2026-12-06):** footer group bọc `<footer>` trong layout; tiêu đề `heading-sm` hoặc modifier đọc `--stf-*-subheading`; mô tả `body-sm`; `enabled_on: templates [*], groups [footer]` (merchant thêm được vào trang); T06 Liquid ≤ 2 ms. Chi tiết `docs/tasks/trust-icons.md` mục 5.
- **2026-12-06 (người dùng "ok. Tôi đồng ý nâng trần css của trust-icons"):** trần CSS 1,4 → **1,9 KB min** (đo đầu 1.825 B / gzip 568; bố cục 3 khổ + kẻ theo khổ, Subheading 6 biến, cỡ img). css-builder vẫn cắt phần code-reviewer chỉ ra là thừa.
- **2026-12-06 (người dùng "font thì dùng chung font setting toàn cục nhé"):** font tiêu đề/mô tả lấy từ setting toàn cục qua preset (`heading-md` → `--stf-ff-heading`, Subheading → `--stf-ff-subheading`, `body-md` → `--stf-ff-body`); không setting font riêng cho block; khác font so với ảnh thiết kế KHÔNG tính lệch fidelity.
- **2026-12-06 (lead, theo quyết định font toàn cục của người dùng):** line-height tiêu đề/mô tả theo preset toàn cục (`--stf-lh-heading`/`--stf-lh-body`, 20 px ở 13 px) thay ~17 px của ảnh → dải 201 px vs ảnh ~193 px: lệch CÓ CHỦ ĐÍCH, block không ghi đè line-height của preset (CLAUDE §3).
- **Mở, chuyển designer (không chặn):**
  - Nền #1c1c1c vs scheme-2 #111111: dùng scheme-2.
  - Ảnh 7 scheme, store 4.
  - Panel section bị cắt đáy.

## 1. AC của block
| Mã | Cho trước – Khi – Thì |
|---|---|
| AC-1 N | Mọi template (/, collection, product, cart) hiện trust-icons sau `</main>`, trước overlay-group. Preset 4 Item: 4 cột ≥ 1200, 2 cột 768–1199, 1 cột < 768, kẻ `--stf-scheme-border` giữa Item và ở đáy. |
| AC-2 N | Chọn Icon thì SVG inline qua `snippets/icon.liquid`, rộng `icon_width` / `icon_width_mobile` (< 768). Custom icon thay icon. None + không ảnh thì không có phần tử icon. |
| AC-3 N | Đổi `footer_color_scheme` thì nền/chữ/kẻ đổi. Đổi `heading_style` thì preset tiêu đề đổi. 0 Item thì không markup nội dung. |
| AC-4 A | axe 0 vi phạm mọi mức: 375/1440 × scheme-1/2, trên / và product. Không `heading-order`. Icon không vào cây truy cập. |
| AC-5 A | Tiêu đề và mô tả ≥ 4.5:1 trên 4 scheme của store (bảng công thức; trượt thì báo). Reflow 320 và zoom 400% không cuộn ngang. `forced-colors` thấy kẻ. |
| AC-6 P | JS mới 0 B. CSS ≤ 1,4 KB min (trần ước tính, chốt sau đo đầu). Ảnh icon có width/height, lazy, sizes. CLS section 0. Không ứng viên LCP. |
| AC-7 R | `theme check --path .` 0 error. Theme dev upload OK (200). Không lặp luật base.css. Preset chỉ ghi giá trị khác default. Không `{% javascript %}`. |

Issue 5W1H: Trust icons ≤ 4 Item · niềm tin mọi trang · footer group · merchant · PRD-12a · section + local block, không JS.

## 2. File
| File | Việc | Chủ | Tầng |
|---|---|---|---|
| `sections/trust-icons.liquid` | mới | liquid-builder (markup, schema); css-builder (`{% stylesheet %}`, `{% style %}`) | 01, 02 |
| `sections/footer-group.json` | mới, `type: footer`, trust-icons 4 Item như preset | liquid-builder | 01 |
| `layout/theme.liquid` | `{% sections 'footer-group' %}` sau `</main>` (dòng 20), trước overlay-group | liquid-builder | 01 |
| `config/settings_schema.json`, `config/settings_data.json` | CHỈ `footer_color_scheme` | liquid-builder | 01 |
| `locales/en.default.schema.json` (+ ngôn ngữ khác nếu có) | khóa schema | liquid-builder | 01, 05 |
| `locales/en.default.json` | chỉ nếu có chuỗi khách (dự kiến không) | liquid-builder | 05 |
| `templates/index.qa-trust-icons.json` | fixture (gitignored) | liquid-builder | 01 |
| `snippets/icon.liquid` | gọi lại, KHÔNG sửa | — | — |
| `docs/trust-icons-liquid.md`, `docs/impact-map.md` | tài liệu | doc-writer | C2 |

## 3. Cây block / preset
- Section: `blocks: [{type: "item"}]` (local), `max_blocks: 4`, `enabled_on.groups: ["footer"]`.
- Preset 4 Item:
  - Item 1 dùng default.
  - Item 2–4 chỉ ghi heading/content khác default:
    - Fast shipping / Super fast shipping in 48 hours.
    - Customer service / We are available from Monday to Friday to answer your questions.
    - Secure payment / Your payment information is processed securely.
- `footer-group.json` có cùng nội dung.

## 4. Schema
Dùng lại có sẵn:
- Màu: `footer_color_scheme`.
- In hoa: `type_heading_uppercase` / `type_subheading_uppercase`.
- Chữ: preset heading / subheading / body.
- Icon: `snippets/icon.liquid` + `assets/*.svg`.

Setting mới (thiết kế đòi, giá trị theo instance; không setting toàn cục nào tương ứng):
- Section `heading_style`: select heading | subheading, default heading.
- Item `icon`: select, default none.
  - Tùy chọn: none, delivery, shipping, payment, returns, warranty, help, message, phone, email, location, store, gift-box.
- Item `custom_icon`: image_picker, info "128 × 128 px .png hoặc .svg. Thay icon ở trên."
- Item `icon_width` / `icon_width_mobile`: range 12–64, step 2, px, default 24 / 20.
- Item `heading`: inline_richtext, default "Worldwide delivery".
- Item `content`: inline_richtext, default "Receive your order anywhere in the world."

Nhãn viết cho merchant; khóa `t:` trong `en.default.schema.json`.

## 5. Hợp đồng DOM
```
<div class="trust-icons {scheme class}">                     (chỉ khi section.blocks.size > 0)
  <ul class="trust-icons__list" role="list">
    <li class="trust-icons__item" id="trust-icons-item-{{ block.id }}" {{ block.shopify_attributes }}>
      icon: render 'icon' (class trust-icons__icon) | image_tag (class trust-icons__icon, alt "", lazy)
      <h2 class="trust-icons__heading {preset heading|subheading}">   (khi heading != blank)
      <p class="trust-icons__text {preset body}">                      (khi content != blank)
```
Class scheme và preset chữ: dùng đúng cơ chế section hiện có (đối chiếu `site-header`, `slideshow`, bản đồ).

## 6. Nhà của CSS
| Quy tắc | Tầng | Nhà |
|---|---|---|
| Grid: 1/2 cột; ≥ 1200 `grid-auto-flow: column; grid-auto-columns: 1fr`. Kẻ, padding, căn giữa, khoảng icon–tiêu đề–mô tả. | 4 | `{% stylesheet %}` |
| `--stf-ti-icon-w`, `--stf-ti-icon-w-mobile` (chỉ khi khác 24/20), neo `#trust-icons-item-{{ block.id }}` | 5 | `{% style %}` |
| Màu | 2a | biến scheme có sẵn |
| Cỡ chữ, in hoa | 2b | preset có sẵn |

- Breakpoint, khoảng cách: token có sẵn. Giá trị "Chưa ánh xạ" của spec → token gần nhất; không có thì ghi `docs/foundation-requests.md`.
- Kẻ bằng `border` để giữ trong `forced-colors`.

## 7–9. JS, ảnh, ngân sách
- JS: không.
- Ảnh icon: `image_tag`.
  - width = height = 2 × icon_width; widths ×1, ×2; sizes = icon_width px.
  - lazy, `alt=""`.
  - Không LCP.
- Ngân sách:
  - CSS ≤ 1,4 KB min.
  - JS 0.
  - DOM ≤ 30 node (4 Item).
  - Request mới 0 (trừ ảnh icon lazy).
  - CLS 0.

## 10. Ảnh hưởng và kiểm thử
- `theme.liquid` chạm mọi template: kiểm /, collection, product, cart trả 200 và overlay-group không đổi.
- Settings: theme dev upload OK, editor mở được Theme settings.
- Fixture `?view=qa-trust-icons`: 4/3/1 Item, có icon, có ảnh, chữ dài.
- Trang thật: /, product.
- Tổ hợp: scheme-1/2 × heading/subheading × 320/375/768/1440.
