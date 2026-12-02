# Kế hoạch: localization (PRD-06) — ĐÃ CHỐT
Spec: `docs/specs/localization.md` · Nguồn ảnh `Sources/Header-01*.png`, `Header-02/03_Setting.png`, `Drop-down menus style-sidebar-01/02.png` (không Figma).

## 0. Biên bản chốt
- 2026-12-01, người dùng "Chốt đề xuất": **Phương án A** — snippet `snippets/localization-form.liquid` (form `localization` của Shopify), render ở header (`sections/site-header.liquid`, chỗ chừa dòng ~77) và chân drawer (`snippets/menu-drawer.liquid`, sau nav account). Nút mở (cờ + mã tiền tệ + ký hiệu + chevron) mở `overlay-dialog` (PRD-01) chứa danh sách nước (và ngôn ngữ); mỗi dòng là nút submit của form. 0 B JS mới.
- Đã loại: B popover thả xuống (cần CSS anchor positioning chưa đủ hỗ trợ; danh sách dài khó dùng; chồng lên dialog drawer); `<select>` tự submit (cần JS, không hiện cờ).
- Ràng buộc người dùng (2026-12-01, áp mọi block): quốc gia, tiền tệ, ngôn ngữ theo khu vực khách (Shopify Markets: `localization.country`, `.currency`, `available_countries`, `available_languages`, `language`), KHÔNG cứng "VND ₫"/cờ.
- Người dùng nhận mặc định 3 câu: (1) danh sách: cờ + tên nước + mã tiền tệ mỗi dòng, đánh dấu nước đang chọn; ngôn ngữ trong cùng dialog chỉ khi ≥ 2 ngôn ngữ; chưa có ô tìm kiếm; desktop drawer phải, mobile phủ toàn màn hình. (2) Cờ chữ nhật 20×15 bo nhẹ ở cả hai nơi; định dạng "mã + ký hiệu" ở cả hai; header mobile KHÔNG hiện bộ chọn (chỉ chân drawer); 1 market và 1 ngôn ngữ → ẩn cả cụm + vạch ngăn. (3) 4 toggle trong ảnh panel vào schema `site-header` (Show country/region selector, Show country name, Show country flag, Show language selector); chân drawer dùng chung.
- 2026-12-01 (người dùng "ok", sau G2a task-planner): ĐỔI §5 — chỉ MỘT form + dialog danh sách mỗi trang, in trong `sections/site-header.liquid` NGOÀI phần tử `<site-header>` và ngoài dialog drawer (tránh CSS cha: chữ trắng header trong suốt, luật drawer Sidebar/Below; DOM danh sách 1 lần); hai nút mở (header desktop, chân drawer) là `<button command="show-modal" commandfor="{dialog_id}">` trỏ cùng dialog; nút submit trong dialog thuộc form đó. Không thêm `return_to` (form tag tự in). Không danh sách dự phòng `<details>` nếu `command` chạy không JS ở 3 engine. Store dev: người dùng thêm market thứ 2 (vd US/USD) trước T01; không thêm ngôn ngữ thứ 2 (nhánh ngôn ngữ CHƯA KIỂM).
- 2026-12-01 (lead, T01): ngân sách DOM cụm = 12 + 6 × số nước (mỗi dòng: li, nút, cờ, 2 span; đo 180 với 29 nước); id form `LocalizationForm-{section.id}` (không dùng `localization_form` mặc định).
- 2026-12-01 (người dùng "ok", T02): trần CSS snippet 2,1 KB min sau T02 (đo 2.084 B), ~2,6 KB sau T04; chân drawer dính đáy panel (như ảnh sidebar) làm ở T04, mở rộng file được phép T04 sang `snippets/menu-drawer.liquid` (chỉ `{% stylesheet %}`).
- 2026-12-02 (người dùng "ok", T04 vòng sửa c): header không có drawer (3 menu rỗng) thì mobile không mở được bộ chọn (nút header ẩn < 48em). Sửa: `site-header.liquid` truyền `always_visible: true` cho part 'toggle' khi `has_drawer` false → snippet gắn `localization-form__trigger--always`, hiện cả mobile. Mở rộng file T04: `sections/site-header.liquid` (chỉ lời gọi render toggle header), markup toggle của `snippets/localization-form.liquid` (+ `{% doc %}`). Loại: `:has()` dò `.site-header__menu` từ snippet (ghép phụ thuộc class site-header). Trần CSS snippet có thể vượt 2,6 KB nhẹ: chốt sau đo.
- 2026-12-02 (người dùng "ok", T04): trần CSS snippet localization-form nâng lên 2,8 KB min (đo 2.747 B sau (c) + gạch chân dày `aria-current` cho WCAG 1.4.1).
- Tương phản chữ trắng trên hero (3,42:1): theo quyết định PRD-04 (lớp phủ gradient merchant chỉnh + `info` cảnh báo), không thêm gì.
- Designer (không chặn): trạng thái mở thật, cờ tròn/chữ nhật, mobile, ngôn ngữ, 9 giá trị chưa ánh xạ (token gần nhất).

## 1. AC của block
1. Cho trước store có ≥ 2 market, Khi tải trang ở market X, Thì nút hiện cờ/mã/ký hiệu tiền tệ của market X (không cứng); đổi nước trong danh sách → trang tải lại với tiền tệ/giá của market mới. Kiểm ≥ 2 market.
2. Cho trước toggle (selector, flag, name, language), Khi đổi, Thì header và chân drawer cùng đổi; selector tắt hoặc chỉ 1 market + 1 ngôn ngữ → không render cụm (0 node, 0 vạch).
3. Không JS: form vẫn đổi nước được (nút submit trong `<dialog>` mở bằng `command`/fallback của overlay-dialog — xác minh ở T01; nếu dialog cần JS thì danh sách dự phòng `<details>`).
4. A11y: nút mở có tên đầy đủ (nước + tiền tệ, không chỉ cờ); cờ `alt=""`; danh sách là nút có tên, nước đang chọn `aria-current="true"`; dialog có tiêu đề; Tab/Esc/focus trả về nút; vùng chạm ≥ 24×24; tương phản ≥ 4,5:1 (trừ trường hợp hero đã chấp nhận); axe 0.
5. Perf: 0 JS mới; CSS snippet ≤ 1,8 KB min (trần ước tính, chốt sau đo đầu); cờ trong danh sách `loading="lazy"` + `width/height`; DOM ≤ 12 + 5 × số nước (ghi số với store dev); CLS 0 (nút có kích thước cố định).
6. Editor: đổi toggle → render lại đúng cả 2 vị trí; 0 id trùng (2 instance form/dialog trên một trang).

Issue 5W1H: bộ chọn quốc gia/tiền tệ/ngôn ngữ (What) theo Shopify Markets (Why: giá đúng khu vực) ở header desktop và chân drawer (Where), dùng form `localization` + overlay-dialog (How).

## 2. File (đường dẫn · chủ · task)
| File | Việc | Chủ | Task |
|---|---|---|---|
| `snippets/localization-form.liquid` | mới: form, nút mở, nội dung dialog, `{% stylesheet %}` | liquid-builder (markup) · css-builder (stylesheet) | 01, 02, 04 |
| `sections/site-header.liquid` | render snippet ở chỗ chừa (desktop); +4 setting schema | liquid-builder | 01 |
| `snippets/menu-drawer.liquid` | render snippet ở chân panel (sau nav account) | liquid-builder | 01 |
| `locales/en.default.json`, `en.default.schema.json` | chuỗi nút/tiêu đề dialog/nhãn; nhãn 4 setting | liquid-builder | 01, 05 |
| Dùng lại, KHÔNG sửa | `snippets/overlay-dialog.liquid`, `assets/overlay-dialog.js`, `snippets/icon.liquid`, `assets/chevron-down-small.svg`, base.css | — | — |
| Fixture `templates/index.qa-localization.json` (gitignored) | trang kiểm | liquid-builder | 01 |
| Tài liệu C2 | `docs/localization-form-liquid.md`, cập nhật `site-header-liquid.md`, `menu-drawer-liquid.md`, impact-map | doc-writer | C2 |

## 3. Cây block / preset
Không block. Snippet nhận tham số: `location` ('header' | 'drawer'), `section_id` (id duy nhất), 4 cờ setting.

## 4. Schema (site-header, id ổn định)
header "Country/region selector" · `show_country_selector` (checkbox, true) · `show_country_name` (checkbox, false) · `show_country_flag` (checkbox, true) · header "Language selector" · `show_language_selector` (checkbox, true). Nhãn nguyên văn ảnh panel.

## 5. Hợp đồng DOM
`{% form 'localization', id: 'Localization-{location}-{section_id}', class: 'localization-form localization-form--{location}' %}` · nút mở `<button type="button" class="localization-form__toggle" aria-haspopup="dialog" command="show-modal" commandfor="{dialog_id}">` gồm cờ (`image_url`/`image_tag` của country — xác minh MCP T01, `alt=""`, 20×15), tên nước (tùy setting), mã + ký hiệu tiền tệ, chevron `aria-hidden`; tên truy cập luôn có nước + tiền tệ (chữ ẩn nếu cần). Dialog `render 'overlay-dialog'` id `{dialog_id}`, title qua `t`, variant drawer-end (mobile toàn màn hình do overlay-dialog). Danh sách `<ul role="list">` mỗi nước `<button type="submit" name="country_code" value="{iso}" aria-current?>`; ngôn ngữ `name="language_code"`; `input type="hidden" name="return_to" value="{request.path}"`. Vạch ngăn header `aria-hidden` (ẩn khi cụm ẩn).

## 6. Hợp đồng CSS
Tầng 3 `{% stylesheet %}` của snippet (nút, cờ, danh sách, mục đang chọn, vạch); token gần nhất cho 9 giá trị chưa ánh xạ (P2); chữ preset có sẵn; header mobile ẩn bằng breakpoint dự án; không lặp base.css/overlay-dialog/icon.

## 7. JS
Không JS mới. Mở/đóng/focus do `assets/overlay-dialog.js` (đã nạp mọi trang). Form submit gốc.

## 8. Asset
Cờ: ảnh Shopify CDN, lazy trong danh sách, eager không cần (không LCP). Không thêm request JS.

## 9. Ngân sách
CSS ≤ 1,8 KB min · JS 0 · DOM ≤ 12 + 5 × số nước · cờ lazy · CLS 0.

## 10. Phạm vi ảnh hưởng
`sections/site-header.liquid` (mọi trang), `snippets/menu-drawer.liquid` (mọi trang có drawer); overlay-dialog thêm nơi gọi (R2). Kiểm lại header 1440/375, drawer 2 kiểu, announcement modal.

## 11. Kiểm thử
Store dev cần ≥ 2 market (người dùng cấu hình Markets nếu chưa có — hỏi ở T01); ép 1 market; toggle 4 setting; tên nước dài; 1440/375/320; scheme header trong suốt/đặc; không JS.

## 12. Rủi ro
- Store dev chỉ 1 market → không kiểm được AC-1 (cần người dùng thêm market).
- Cờ quốc gia qua `image_url`: xác minh MCP; nếu không có, dùng mã nước chữ (không cứng ảnh).
- Hai form/dialog trên một trang: id duy nhất theo `location` + `section_id`.
