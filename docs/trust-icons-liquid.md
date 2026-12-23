# trust-icons.liquid — lý do, giải pháp, ưu nhược điểm

File: `sections/trust-icons.liquid`
Liên quan: [footer-group-json.md](footer-group-json.md) · [theme-liquid.md](theme-liquid.md) · [settings-schema-json.md](settings-schema-json.md) · [settings-data-json.md](settings-data-json.md) · [en-default-schema-json.md](en-default-schema-json.md) · [base-css.md](base-css.md) · [slideshow-liquid.md](slideshow-liquid.md) · [impact-map.md](impact-map.md) · spec `docs/specs/trust-icons.md` · kế hoạch `docs/plans/trust-icons.md` · task `docs/tasks/trust-icons.md` · báo cáo `docs/reports/trust-icons.md`

Section "Trust icons" (PRD-12a): dải tối đa 4 mục (icon + tiêu đề + mô tả ngắn, ví dụ "Fast shipping") ở chân mọi trang. Viết tay. Nó nằm trong section group `footer` (`sections/footer-group.json`), group này được `layout/theme.liquid` bọc trong thẻ `<footer>`. Không có JS. Người đọc: merchant (editor) và trình duyệt.

```
layout/theme.liquid ─ <footer> ─▶ sections/footer-group.json ─▶ sections/trust-icons.liquid
                                                                   │   │
                config/settings_data.json: footer_color_scheme ────┘   └─▶ snippets/icon.liquid ─▶ assets/<tên>.svg
                (class color-<id>)                                         (khi không có custom_icon)
```

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Đơn vị | Section, block `item` khai LOCAL trong section (không phải theme block) |
| Nơi dùng | `sections/footer-group.json` (mọi template). `enabled_on`: `templates: ["*"]`, `groups: ["footer"]` nên merchant cũng thêm được vào trang |
| Mã PRD | PRD-12a |
| JS | 0 B (không `<script>`, không `{% javascript %}`) |
| CSS | 1.758 B min / 526 B gzip trong `{% stylesheet %}` (T02-P1); trần 1,9 KB |
| Ngân sách khác | CLS 0; Liquid 0,90 ms (T06-P2); không ứng viên LCP; bundle CSS mỗi trang +~1.763 B (T06-P1) |

## 0b. Trước khi sửa tay
- Nguồn sự thật: code. Biên bản quyết định: `docs/plans/trust-icons.md` mục 0.
- `sections/footer-group.json` **có thể bị editor ghi đè** khi merchant sửa nội dung (xem [footer-group-json.md](footer-group-json.md) mục 0). Preset trong schema của section và nội dung group phải khớp nhau (hiện cùng 4 Item); giữ bản git làm bản đối chiếu.
- **Đổi `id` của block `item` hoặc của setting `heading` làm mất dữ liệu merchant đã nhập** (không báo lỗi). Tên block trong editor lấy từ setting `heading` (ghi chú T05 của task), nên giữ id `heading`.
- Class `trust-icons__*` và id `trust-icons-item-<block.id>` là hợp đồng giữa markup, `{% style %}` và `{% stylesheet %}`. Đổi một nơi, sửa cả ba.
- Chủ dự án chưa áp FR-TI-1 (preset `.subheading`): khối `.trust-icons__heading--subheading` còn nằm ở section kèm chú thích `MOVE→text-style-presets: FR-TI-1`. Khi áp, xóa khối đó và đổi class ở markup.

## 1. Vì sao chọn đơn vị kiến trúc này
**Vấn đề.** Cần dải niềm tin ở chân mọi trang, tối đa 4 mục, merchant tự sửa chữ/icon, không JS, và chia sẻ footer với `site-footer` (PRD-12b) sau này.
**Giải pháp (người dùng "ok, chốt A theo 3 mặc định", 2026-12-06).** Phương án A: `sections/trust-icons.liquid`, block `item` khai trong section, `max_blocks: 4`, không JS; đặt trong group `footer`.
**Ưu điểm.** Ít file, ít CSS (Biên bản). `max_blocks` hợp lệ ở section, còn theme block thì không (CLAUDE.md mục 13).
**Nhược điểm.** Dùng Item ở nơi khác (ví dụ trang sản phẩm) thì phải chuyển sang theme block, một chiều (Biên bản "MẤT (chấp nhận)"). Hiện Item chỉ dùng ở footer.
**Cách khác đã cân nhắc** (chép từ Biên bản):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: section + block local** (chọn) | Ít file, ít CSS | Dùng Item nơi khác phải chuyển sang theme block | Có (Biên bản chốt) |
| B: theme block `blocks/icon-text.liquid` | Dùng lại được ở nhiều section | Thêm file, style tổng quát, "chưa cần" | Đã loại |
| Item thẳng vào group | — | Group chỉ chứa section (ràng buộc nền tảng) | Đã loại |

## 2. Setting và tham số
Hiệu lực: **Ngay** = section đọc trực tiếp. Mặc định in đậm.

**Theme setting**
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `footer_color_scheme` (toàn cục, MỚI) | Màu nền/chữ/kẻ của dải | color scheme, **`scheme-2`** | `ti_scheme = settings.footer_color_scheme.id` → class `color-<id>` trên `.trust-icons`; dùng chung với `site-footer` (PRD-12b) | Ngay |

**Section**
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `heading_style` | Kiểu chữ tiêu đề Item | **heading** · subheading | `heading` → class `heading-md`; `subheading` → modifier `trust-icons__heading--subheading` (đọc `--stf-*-subheading`). In hoa theo `type_heading_uppercase` / `type_subheading_uppercase` của preset, code không ép | Ngay |

**Block `item`** (tối đa 4, `max_blocks: 4` ở section)
| Setting · id | Chỉnh gì | Giá trị | Ảnh hưởng ở đâu | Hiệu lực |
|---|---|---|---|---|
| `icon` | Icon có sẵn | **none** · delivery · shipping · payment · returns · warranty · help · message · phone · email · location · store · gift-box | `render 'icon', name:` chỉ khi không có `custom_icon` và `icon != 'none'` | Ngay |
| `custom_icon` | Ảnh tự tải | image_picker, trống | Thay icon; `image_tag` có `alt: ''` | Ngay |
| `icon_width` | Cỡ icon từ 768 px | range 12–64 px, bước 2, **24** | `--stf-ti-icon-w` (chỉ phát khi ≠ 24); `width`/`height`/`widths`/`sizes` của `<img>` | Ngay |
| `icon_width_mobile` | Cỡ icon dưới 768 px | range 12–64 px, bước 2, **20** | `--stf-ti-icon-w-mobile` (chỉ phát khi ≠ 20) | Ngay |
| `heading` | Tiêu đề | inline_richtext, **"Worldwide delivery"** | `<h2>`; trống thì bỏ thẻ | Ngay |
| `content` | Mô tả | inline_richtext, **"Receive your order anywhere in the world."** | `<p class="… body-md">`; trống thì bỏ thẻ | Ngay |

`heading` và `content` in qua `safe-rich-text` (`inline: true`): thẻ ngoài danh sách cho phép hiện thành chữ (FIX-40). Xem [safe-rich-text-liquid.md](safe-rich-text-liquid.md).

Preset: 4 Item. Item 1 dùng `default`; Item 2–4 chỉ ghi `heading`/`content` khác default (Fast shipping, Customer service, Secure payment). Chữ mặc định đi qua `t:` ở `default` của schema; chữ trong preset là nội dung merchant, không qua `t`.

### 2.1 Vì sao thêm setting mới (CLAUDE.md §0.2)
| Setting mới | Vì sao setting có sẵn không đáp ứng (Biên bản/kế hoạch §4) |
|---|---|
| `footer_color_scheme` | Chưa có setting nào cho footer; đúng khuôn `header_color_scheme`, `announcement_color_scheme`. Section không có `color_scheme` riêng (Biên bản mặc định 1). **MẤT:** lệch ảnh setting (ảnh đặt ở panel section) |
| `heading_style`, `icon`, `custom_icon`, `icon_width(_mobile)`, `heading`, `content` | "Thiết kế đòi, giá trị theo instance; không setting toàn cục nào tương ứng" (kế hoạch §4) |

## 3. Cấu trúc HTML
```
div.trust-icons.color-<id>                 (chỉ khi section.blocks.size > 0)
  ul.trust-icons__list[role=list]
    li.trust-icons__item#trust-icons-item-<block.id> {{ block.shopify_attributes }}
      <style>…</style>                      (chỉ khi cỡ icon khác 24/20; nằm TRONG <li>)
      span.icon.trust-icons__icon | img.trust-icons__icon[alt=""]
      h2.trust-icons__heading.heading-md    (khi heading != blank)
      p.trust-icons__text.body-md           (khi content != blank)
```
| Thẻ | Vì sao |
|---|---|
| `<ul>`/`<li>` | 4 mục ngang hàng là một danh sách; kiểm T01-A1: 1 list, 4 listitem |
| `role="list"` trên `<ul>` | Lý do chưa được ghi nhận (xem Câu hỏi mở) |
| `<h2>` (không phải `<h3>`) | Lead điều chỉnh (Biên bản): footer theo sau MỌI template; trang chỉ có `<h1>` mà theo sau là `<h3>` thì axe `heading-order` trượt (mục tiêu a11y 100) |
| `<p>` mô tả | Đoạn văn ngắn |
| Không `<a>` | Lead tự quyết "Item không link" |
| Landmark | Section KHÔNG tự là `<footer>`: `layout/theme.liquid` bọc group bằng `<footer>` (G2a), để tránh axe `region` cho riêng dải này |
| `<style>` trong `<li>` | Giữ `<ul>` chỉ chứa `<li>` (axe `list`); đồng thời `<style>` không là anh em của `<li>` nên `:nth-child` trên `<li>` vẫn đúng |
| Không render khi 0 Item | Lead tự quyết: 0 Item thì không markup |

Ảnh custom: `image_url: width: 2×icon_width`; `width`=`height`=`2×icon_width`; `widths: "<w>, <2w>"`; `sizes: "(min-width: 768px) <w>px, <w_mobile>px"`; `loading: 'lazy'`; `alt: ''`. Ví dụ icon_width 40 → `width="80"`, `widths="40, 80"`. **Bẫy:** `icon.liquid` rơi về `arrow-right.svg` khi tên icon sai, không báo lỗi; vì vậy markup chỉ gọi khi `icon != 'none'` và danh sách option khớp tên file trong `assets/`.

## 4. CSS: nhà của từng quy tắc
| Quy tắc | Tầng | Nhà |
|---|---|---|
| Grid 1 / 2 / 4 cột, kẻ, đệm, căn giữa, khoảng icon–tiêu đề–mô tả, modifier subheading | 4 | `{% stylesheet %}` trong file |
| `--stf-ti-icon-w`, `--stf-ti-icon-w-mobile`, neo `#trust-icons-item-{{ block.id }}`, chỉ khi khác 24/20 | 5 | `{% style %}` trong `<li>` (1 thẻ mỗi Item khác mặc định) |
| Màu nền, chữ, kẻ | 2a | biến scheme qua class `color-<id>` (`--stf-scheme-border`, `--stf-scheme-text-secondary`) |
| Cỡ chữ, font, line-height | preset | class `.heading-md`, `.body-md` (nằm ở `assets/base.css`, Grep) |

Bố cục (breakpoint `48em` = 768 px, `75em` = 1200 px):
| Khổ | Cột | Kẻ |
|---|---|---|
| < 768 | 1 | ngang giữa Item (`border-block-start-width`) |
| 768–1199 | 2 | dọc cho Item chẵn (`:nth-child(even)`), ngang cho Item từ thứ 3 |
| ≥ 1200 | `grid-auto-flow: column` + `grid-auto-columns: minmax(0, 1fr)` | dọc giữa Item kề nhau; ít hơn 4 Item vẫn chia đều (3 Item = 475 px mỗi cột ở fixture B) |
Đáy dải có kẻ (`border-block-end` của `.trust-icons`); không kẻ mép trái/phải. Kẻ dùng `border` (không phải `box-shadow`) để còn thấy trong `forced-colors`.

### 4.1 Quyết định chữ và line-height (Biên bản)
**Vấn đề.** Ảnh thiết kế dùng font, cỡ, line-height riêng (~17 px); nếu block tự đặt thì lặp luật preset và rời khỏi font toàn cục.
**Giải pháp.** Người dùng: "font thì dùng chung font setting toàn cục nhé". Tiêu đề `heading-md`, mô tả `body-md` (12 px mobile, 13 px desktop); line-height theo preset (`--stf-lh-heading`/`--stf-lh-body`, 20 px ở 13 px). Block không ghi đè line-height (CLAUDE.md §3).
**Hệ quả (có chủ đích).** Dải cao **201 px** so với **~193 px** của ảnh (đo T02-N1, 1440). Tâm-tâm tiêu đề → mô tả 32 px (ảnh ~31). Khác font so với ảnh không tính lệch fidelity.
**Ưu.** Đổi font ở Theme settings thì dải đổi theo; 0 luật font riêng. **Nhược.** Lệch nhẹ so với ảnh; chữ 12 px ở mobile.
**Cách khác.** Đã thử `heading-sm`/`body-sm` (G2a), design-fidelity-qa đo chữ 12 px, tâm-tâm 26 px so với ảnh ~13 px/31 px nên lead đổi sang `-md` (T02 vòng 1).

### 4.2 Màu chữ mô tả: 80%, không phải 60% của ảnh
**Vấn đề.** Ảnh dùng chữ mờ 60%; không có token 60%, và 60% trên scheme-3 = 3,37:1 (trượt 4,5:1).
**Giải pháp.** `color: var(--stf-scheme-text-secondary)` (token 80% sẵn có). **MẤT:** chữ sáng hơn ảnh một chút. Cũng chấp nhận: nền scheme-2 `#111111` thay `#1c1c1c` của ảnh (Câu hỏi mở).

### 4.3 Trần CSS 1,9 KB
Trần đầu 1,4 KB (ước tính). Đo đầu 1.825 B / gzip 568 (bố cục 3 khổ + kẻ theo khổ, Subheading 6 biến, cỡ img). Người dùng: "ok. Tôi đồng ý nâng trần css của trust-icons" → 1,9 KB min (2026-12-06). Số đo cuối **1.758 B min / 526 B gzip** sau khi css-builder cắt phần thừa (T02-P1). **Bẫy:** quy tắc CLAUDE.md §14: vượt sau lần đo đầu ≤ 20% thì lead chốt lại với người dùng một câu, không coi là builder sai. Lần này người dùng đã đồng ý nâng trần.

### 4.4 Bẫy CSS
- **`<style>` không phải anh em của `<li>`** nhưng nó là con đầu của `<li>`: đừng viết `li > :first-child` cho icon.
- Biến `--stf-icon-size` đặt trên `.trust-icons__icon` (mobile = `var(--stf-ti-icon-w-mobile, var(--stf-size-20))`, từ 768 = `var(--stf-ti-icon-w, var(--stf-size-24))`); `icon.liquid` đặt kích thước bằng `:where` nên luật một class của block thắng.
- `{% style %}` chia px cho `16.0`: `40 / 16.0 = 2.5rem`. Viết `16` (số nguyên) thì Liquid bỏ phần thập phân.
- Khối `.trust-icons__heading--subheading` là bản chép tạm của 6 thuộc tính preset (FR-TI-1). Đổi `--stf-*-subheading` ở css-variables thì khối này đọc theo; thêm thuộc tính mới ở preset thì khối này KHÔNG tự có.
- `min-width: 0` ở `.trust-icons__item` gần thừa (P2 mở).

## 5. JavaScript
Không có. Lý do ghi nhận: Biên bản "không JS"; Item không link, không trạng thái động (task mục 0: Task.03/04 N/A). Mọi thứ là HTML/CSS tĩnh.

## 6. Khả năng truy cập
| Hạng mục | Kết quả (nguồn) |
|---|---|
| axe (gồm best-practice) trong `.trust-icons` | 0 vi phạm ở 8 tổ hợp (T01-A1, T07-A1); `heading-order` 0 |
| Cây truy cập | 1 list, 4 listitem, 4 heading cấp 2; icon và ảnh không vào cây (T01-A1) |
| Tương phản (công thức WCAG, T02-A1) | xem bảng dưới |
| Reflow | 320×568 và 320×256 không cuộn ngang (T02-A2) |
| `forced-colors` | còn kẻ trái/trên/đáy 1 px (T02-A2) |
| Bàn phím, reduced-motion | không phần tử tương tác, không animation |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (T07-A2, `docs/reports/trust-icons-t07-a2.md`) |
| Ngoài block | axe `region` ở skip-link `layout/theme.liquid` có từ trước, không do block (FIX đề xuất) |

Tương phản (tỉ số, 8 cặp, đổi class scheme trong DOM):
| Scheme | Tiêu đề | Mô tả |
|---|---|---|
| scheme-1 | 18.88 | 5.92 |
| scheme-2 (mặc định) | 18.88 | 12.17 |
| scheme-3 | 6.16 | **4.63 (sát ngưỡng 4.5, P2 theo dõi)** |
| scheme-4 | 14.83 | 9.98 |

## 7. Hiệu năng
| Hạng mục | Ngân sách | Số đo | Điều kiện |
|---|---|---|---|
| JS | 0 | 0 B | T01-P1 |
| CSS min | ≤ 1,9 KB (1.900 B) | 1.758 B; gzip 526 B | T02-P1, `tools/qa/css-size.cjs` |
| Bundle CSS mỗi trang | ≤ T02-P1 + 10% | +~1.763 B | T06-P1 (chưa đo byte sau minify trên theme đẩy lên: nợ) |
| Liquid | ≤ 2 ms trung vị | 0,90 ms | T06-P2, `qa/liquid-profile-file.cjs` |
| CLS `.trust-icons` | 0 | 0 | T02-P2, 1440 và 375, fixture A/B, đã chặn font |
| LCP | không ứng viên | 0 ứng viên là ảnh trong section | T02-P2 |
| DOM | ≤ 30 node (4 Item) | số thực chưa có trong báo cáo tổng (chưa xác minh) | kế hoạch §7–9 |
Lighthouse cả trang: ở mốc template, chưa đo.

## 8. Trạng thái và nội dung biên
| Trạng thái | Hành vi | Nguồn kiểm |
|---|---|---|
| 0 Item | Không render markup nội dung | T01-N2, fixture E |
| 1–3 Item | Chia đều ở ≥ 1200 | T02-N1 (B: 3 cột 475 px) |
| Item thiếu `heading` hoặc `content` | Bỏ `<h2>` hoặc `<p>` tương ứng | fixture D |
| `icon = none` và không `custom_icon` | Không có phần tử icon | T01-N2 |
| Có cả `custom_icon` và `icon` | `custom_icon` thắng | code |
| Chữ dài 1,5× | 0 tràn ở 320 | fixture C |
| Thêm trust-icons vào template trang | Cho phép (`enabled_on.templates: ["*"]`); nhớ footer đã có dải này | G2a, chấp nhận |

## 9. Phạm vi ảnh hưởng
| File dùng chung | Việc | Kiểm lại |
|---|---|---|
| `layout/theme.liquid` | `<footer>{% sections 'footer-group' %}</footer>` (R4) | `/`, `/cart`, `/search` có 1 `.trust-icons` trong `<footer>` sau `</main>`, trước overlay-group; product/collection là nợ kiểm |
| `config/settings_*.json` | `footer_color_scheme` (R2) | đổi scheme: nền/chữ/kẻ đổi |
| `snippets/icon.liquid` | nơi gọi mới (R1) | tên icon khớp `assets/*.svg` |
| `locales/en.default.schema.json` | khóa `trust_icons.*`, `footer_group.name`, `settings.footer_color_scheme` (R1) | editor không hiện khóa thô (CHỜ NGƯỜI) |
Chi tiết: [impact-map.md](impact-map.md) mục PRD-12a.

## 10. Tự kiểm tra khi sửa
1. `shopify theme check --path .` → 0 error.
2. Theme dev upload `sections/trust-icons.liquid` và `sections/footer-group.json`: HTTP 200/302; sau `git switch` chạy `node qa/theme-dev-resync.cjs` (group có thể lên trước section).
3. `/`: đúng 1 `.trust-icons`, nằm trong `<footer>`, sau `main#MainContent`; 4 `<li>`.
4. Cột ở 1440/1024/768/375/320 = 4/2/2/1/1; cột bằng nhau, lệch 0 px; fixture 3 Item ≥ 1200 = 475 px mỗi cột.
5. Icon: mặc định 24 px (≥ 768) và 20 px (< 768); Item `icon_width` 40 / mobile 16 có đúng 1 `<style>` và icon 40/16 px.
6. Dải cao 201 px ở 1440 (lệch ~193 px của ảnh là chủ đích). Tâm-tâm tiêu đề → mô tả 32 px.
7. `node tools/qa/css-size.cjs ../sections/trust-icons.liquid` (từ `tools/`): 1.758 B ±5%; vượt 1.900 B thì dừng và báo.
8. axe trong `.trust-icons` ở 375/1440 × scheme-1/2: 0 vi phạm; `heading-order` 0.
9. Tương phản 4 scheme ≥ 4.5 (thấp nhất scheme-3 mô tả 4.63).
10. Đổi `footer_color_scheme` sang scheme-1: nền trắng, chữ đen; kẻ đổi theo.
11. 0 Item: không có `.trust-icons`.

## Câu hỏi mở
1. **Chủ dự án:** áp FR-TI-1 (preset `.subheading` ở `snippets/text-style-presets.liquid`) không? Hiện chưa áp; khi áp thì thêm dòng vào impact-map và xóa khối tạm.
2. **Chủ dự án:** lý do thêm `role="list"` cho `<ul>` chưa được ghi nhận trong Biên bản/kế hoạch (kế hoạch §5 có ghi trong hợp đồng DOM, không nêu lý do).
3. **Designer:** nền `#1c1c1c` của ảnh vs `#111111` của scheme-2 (dùng scheme-2); ảnh 7 scheme, store 4; panel section bị cắt đáy (Biên bản "Mở, chuyển designer").
4. **Chủ dự án:** scheme-3 mô tả 4.63:1 sát ngưỡng; chấp nhận hay đổi token khi đổi nền scheme-3 (P2).
5. **Người dùng:** CHỜ NGƯỜI: panel editor (T05-N2: 0 khóa thô, `info` custom_icon) và NVDA/VoiceOver (T07-A2). Nợ kiểm khác: product/collection (theme chưa có template), Lighthouse cả trang, byte bundle đã minify, Firefox/WebKit.
6. **Lead/chủ dự án:** skip-link `region` ở `layout/theme.liquid` (có từ trước) nên có FIX riêng không.
7. **Chủ dự án:** số DOM thực của 4 Item chưa có trong báo cáo tổng; cần đo nếu muốn đối chiếu trần 30 node.
8. **Chủ dự án:** thêm `footer_color_scheme` vào `docs/design-system/theme-settings.csv` (agent không sửa CSV).

Cập nhật tài liệu này khi: đổi class `trust-icons__*` hoặc id Item, thêm/đổi setting, áp FR-TI-1, đổi preset chữ (`heading-md`, `body-md`), đổi trần CSS hoặc số đo, thêm Item vào template khác, hoặc PRD-12b đổi cách dùng `footer_color_scheme`.
