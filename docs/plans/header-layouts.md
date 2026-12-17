# Kế hoạch header-layouts (PRD-04c: bố cục header desktop/mobile, dropdown Hover/Click) — ĐÃ CHỐT

Ảnh mẫu: `C:\Users\Le Dung\Desktop\Sources\` (KHÔNG phải `VN-003\Sources`): `Desktop layout*.png`, `Mobile layout*.png`, `Open dropdown items on...png`; setting cũ: `Header-02/03_Setting.png`. Không Figma. Nền: PRD-04 `docs/plans/site-header.md`, PRD-05b `docs/plans/menu-drawer-styles.md`.

## 0. Biên bản chốt
- 2026-12-17, người dùng "Chốt" **phương án A**: HTML/CSS + một file JS nhỏ chỉ tải khi chọn bố cục có menu ngang. Mất (chấp nhận): thêm một file JS.
- Đã loại: B chỉ CSS (`:hover`/`:focus-within`): không đóng được bằng Esc (WCAG 1.4.13), không làm được Click.
- Ba điểm đã chốt: (1) menu con của menu ngang LUÔN xổ xuống dưới; `drawer_style` (Below/Sidebar) chỉ điều khiển menu drawer. Khác theme mẫu. (2) Giữ icon tài khoản trên mobile, đặt cạnh giỏ hàng (ảnh không có). (3) Dưới 1200 px dùng nút Menu thay menu ngang.
- Mặc định của lead (chưa trình riêng, báo người dùng khi nghiệm thu):
  - a. Giá trị đã lưu giữ nguyên giao diện: `mobile_layout = logo_left` hiện là "menu trái, logo trái, icon phải" nên đổi NHÃN thành "Logo with menu left, navigation right", không đổi giá trị. `desktop_layout` mặc định vẫn `drawer`.
  - b. 768–1199 px: bố cục Drawer desktop hiện tại (nút Menu trái, logo giữa, icon phải).
  - c. Mục có menu con là `<details>`. Dòng đầu trong dropdown là link tới trang của mục cha (nhãn dịch được, ví dụ "View all Dresses"), bỏ khi url rỗng hoặc `#`. Chế độ Hover: rê chuột mở; bấm chuột vào tên mục mở trang của mục đó (url `#` hoặc rỗng: không điều hướng); Enter/Space mở/đóng. Chế độ Click: bấm hoặc Enter/Space mở/đóng.
  - d. Cấp 3 hiện sẵn, thụt dưới cấp 2; không có menu bay ngang.
  - e. Header trong suốt: khi một dropdown mở thì header có nền (nhất quán FIX-28).
  - f. `menu` rỗng: dùng bố cục Drawer.
- 2026-12-17 (lead, G2a): Esc khi bảng mở bằng hover mà focus ở ngoài thì đóng, không dời focus; bấm chuột ở chế độ Hover gọi `.click()` trên link đầu dropdown; menu từ 2 dòng: ghi số CLS, không chấm; `secondary_menu`, `drawer_menu` không hiện ở menu ngang (≥ 1200 px).

## 1. AC của block
1. Khi chọn từng `desktop_layout` ở ≥ 1200 px, thì vị trí logo, menu, icon đúng ảnh: `logo_left_inline` (logo, menu liền sau, icon phải); `logo_left_center` (logo trái, menu giữa, icon phải); `logo_center_inline` (menu trái, logo giữa, icon phải); `drawer` y hệt hiện tại.
2. Khi chọn từng `mobile_layout` ở < 768 px: `logo_left` (menu, logo | tài khoản, tìm kiếm, giỏ) y hệt hiện tại; `logo_left_menu_right` (logo | tài khoản, tìm kiếm, giỏ, menu); `logo_center` (menu, tìm kiếm | logo giữa | tài khoản, giỏ). 320 px không cuộn ngang, vùng chạm 44×44.
3. Dropdown: Hover và Click theo 0c; trên thiết bị cảm ứng (`pointerType` khác `mouse`) luôn là Click. Esc đóng và trả focus về mục cha; bấm ngoài hoặc focus ra ngoài thì đóng; mỗi lúc một dropdown mở; rê từ mục xuống bảng không bị đóng. (1.4.13, 2.1.1, 2.4.3)
4. JS lỗi hoặc tắt: dropdown vẫn mở/đóng bằng `<details>`, mọi link dùng được.
5. Thứ tự Tab khớp thứ tự nhìn thấy ở mọi bố cục; phần tử ẩn ở breakpoint đó không nhận Tab. Axe 0 vi phạm, đóng và mở.
6. Perf: bố cục `drawer` không tải thêm JS; CLS 0 khi tải và khi mở/đóng; Lighthouse home mobile và desktop ≥ 91, A11y 100.
7. Transparent, sticky, hide_on_scroll, menu Below/Sidebar, bộ chọn quốc gia, `<shopify-account>` chạy như cũ ở mọi bố cục. Menu nhiều mục thì xuống dòng, không tràn.

## 2. File
| File | Loại | Nội dung |
|---|---|---|
| `sections/site-header.liquid` | sửa | schema, modifier bố cục, thứ tự DOM, CSS lưới |
| `snippets/header-nav.liquid` | MỚI | menu ngang + dropdown, CSS của nó |
| `assets/header-nav.js` | MỚI | custom element `header-nav`: Hover/Click, Esc, bấm ngoài, focus ra ngoài |
| `locales/en.default.json`, `locales/en.default.schema.json` | sửa | chuỗi mới (dự án chỉ có tiếng Anh) |
| `docs/*` | C2 | `header-nav-liquid.md`, `header-nav-js.md`, `site-header-liquid.md`, `impact-map.md` |
Không động: `snippets/menu-drawer.liquid`, `assets/site-header.js`, `assets/menu-drawer.js`, `assets/base.css`, mọi JSON của người dùng.

## 3–4. Schema (không block mới; mega menu ngoài phạm vi)
| id | Thay đổi | Vì sao không dùng setting có sẵn |
|---|---|---|
| `mobile_layout` | thêm `logo_left_menu_right`, `logo_center`; default `logo_left`; bỏ `info` "More layouts…" | setting có sẵn, mở rộng |
| `desktop_layout` | thêm `logo_left_inline`, `logo_left_center`, `logo_center_inline`; default `drawer`; `info`: dưới 1200 px dùng nút Menu | như trên |
| `dropdown_open_on` | MỚI, select `hover`/`click`, default `hover`, `visible_if` khi `desktop_layout != 'drawer'`; nhãn "Open dropdown items on", info "Click mode is forced on touch devices." | không có setting toàn cục về cách mở menu; người dùng yêu cầu |
| `drawer_style` | chỉ sửa `info`: chỉ áp dụng cho menu drawer | |
Nhãn tùy chọn theo ảnh: "Logo left, navigation inline", "Logo left, navigation center", "Logo center, navigation inline", "Drawer"; "Logo left, navigation right", "Logo with menu left, navigation right", "Logo center, navigation split". Chữ menu: dùng `type_menu_*` có sẵn.

## 5. Hợp đồng DOM
- `.site-header__bar` mang modifier `--desktop-<layout>` và `--mobile-<layout>` (dấu `_` đổi thành `-`).
- Không đảo thứ tự nhìn bằng CSS `order`. Phần tử đứng hai chỗ (nút Menu, icon tìm kiếm ở mobile) thì in bản thứ hai CHỈ khi bố cục cần, ẩn bản thừa bằng `display: none` theo breakpoint. `data-search-drawer-trigger`, `commandfor` dùng được cho nhiều nút.
- `header-nav`: `<header-nav class="header-nav" data-open-on="hover|click"><nav aria-label><ul>`; mục lá là `<a>`, mục cha là `<details name="…"><summary>` + chevron; bảng `.header-nav__panel`. `aria-current="page"` cho trang hiện tại. Không `role="menu"`. `name` duy nhất theo `section.id`.

## 6. Hợp đồng CSS
Lưới và vị trí: tầng 4 trong `site-header.liquid`. Menu ngang và dropdown: tầng 3 trong `header-nav.liquid`. Không token mới, không base.css. Breakpoint 48em và 75em. Bảng: nền/chữ theo scheme của header (không trắng theo chữ trong suốt), `--stf-shadow-lg`, `--stf-z-dropdown`; `position: absolute` nên không xê dịch; cao tối đa theo khung nhìn, cuộn bên trong. Chuyển động: chỉ `opacity`/`transform` bằng CSS; tôn trọng reduced-motion. Header có nền khi dropdown mở: thêm điều kiện vào selector FIX-28, không luật lặp.

## 6b. Module và trách nhiệm
| Module | Một trách nhiệm | Giao diện | Ai dùng |
|---|---|---|---|
| `site-header.liquid` | bố cục thanh header | setting | header group |
| `header-nav.liquid` | markup + CSS menu ngang | `{% doc %}`: `menu`, `open_on`, `section_id` | site-header |
| `header-nav.js` | hành vi mở/đóng | `data-open-on`, `open` của `<details>` | header-nav.liquid |

## 7. Hợp đồng JS
`header-nav` chỉ ghi `open` trên `<details>`; hover dùng `pointerenter`/`pointerleave` với `pointerType === 'mouse'`, trễ đóng ngắn (hằng có tên). Dọn bằng `AbortController`. `<script defer>` in trong `header-nav.liquid`, chỉ khi menu ngang render. Không đặt style, không đo layout.

## 8–9. Asset và ngân sách
Không ảnh mới. CSS thêm ước tính ~2,5 KB min (chốt sau lần đo đầu). JS không trần, ghi byte. DOM: menu ngang ≤ 4 node mỗi mục lá.

## 10. Ảnh hưởng
Header có ở mọi trang. Kiểm lại: FIX-24, FIX-28, PRD-04b, PRD-05b, PRD-06b bằng script có sẵn: `site-header-transparent`, `header-below-solid`, `shopify-account`, `localization-dropdown-fn`, `header-sticky-nohide`.

## 11. Kiểm thử
KHÔNG sửa `sections/header-group.json` của người dùng. Fixture gitignored: trang `?view=qa-header-layouts` với `sections/qa-*.liquid` hoặc đặt `site-header` trong template. Menu của cửa hàng chưa có mục con: kế hoạch task phải nêu cách có menu 3 cấp để thử (tìm cách PRD-05b đã dùng trước). Ma trận: 4 desktop × 3 mobile (chọn cặp, không chạy hết), 320/375/768/1199/1200/1440, hover/click, trong suốt/đặc, Chromium + Firefox + WebKit (WebKit qua proxy HTTPS, `tools/qa/README.md`).

## 12. Rủi ro
Nhiều mục ở 1200 px: menu xuống dòng, header cao hơn, `--stf-sh-height` do JS cập nhật (chỉ khi sticky). Nút Menu bên phải nhưng drawer vẫn trượt từ bên trái: chấp nhận, báo người dùng.
