# Block Spec: newsletter-popup (PRD-10, popup đăng ký nhận bản tin)

Nguồn: ẢNH PNG trong `Sources/` (KHÔNG dùng Figma, không có node-id). Ngày lập: 2026-12-03. Chỉ ghi SỰ THẬT quan sát được và câu hỏi còn mơ hồ; không có giải pháp kiến trúc, không có AC.

Ảnh đã đọc:
- `Newsletter Popup-01.png` (1587x999): ảnh chụp EDITOR (cột trái ≈ 295 px là cây "Home page"; vùng xem trước x 297-1587, ≈ 1290x999) với popup đang mở trên nền trang bị mờ. Cây cho thấy "Newsletter popup" nằm trong "Overlay group" (Cart drawer, Search drawer, Newsletter popup), được chọn.
- `Newsletter Popup-02.png` (293x863): panel setting section "Newsletter popup", CUỘN (thấy từ "Edit scheme" đến "Secondary text", có thể còn setting bên dưới/ở trên: Q9).
- Không có ảnh mobile, không có ảnh trạng thái nào khác. Không gọi Figma MCP.

Cách đo: đọc pixel PNG bằng canvas Chromium (script ở scratchpad `...\scratchpad\nl\m.cjs`, không trong theme). Đơn vị "px ảnh", coi 1:1 = CSS px (giả định như spec cart-drawer/search-drawer; ảnh editor có thể bị scale, xem `docs/specs/overlay-dialog.md` Q2). Chữ nhỏ có răng cưa nên điểm tối nhất của chữ sáng hơn màu thật; màu chữ đọc là ƯỚC LƯỢNG.

## 1. Tổng quan
- Tên: newsletter-popup. Popup đăng ký email nằm góc DƯỚI-TRÁI vùng xem trước (cạnh trái popup cách mép trái vùng xem trước 28 px, x 325 so với 297; cạnh dưới cách đáy ảnh 24 px, y 975 so với 999), trên nền trang bị mờ/tối (blur + phủ tối). Không thấy header phía trên backdrop (giống các overlay khác).
- Là một SECTION trong Overlay group (ảnh 01 cây). Ảnh không cho thấy block con (không có "Add block" dưới mục): Q6.
- Nơi dùng: panel setting cho biết section này giới hạn bởi "Show only on home page" (bật), "Hide for account holders" (bật), "Show once to visitors" (bật), "Delay until the popup appears" = 5 sec. Tức là popup CHỈ hiện sau trễ, tự động, chứ không do người dùng bấm.
- Ảnh tham chiếu: `Sources/Newsletter Popup-01.png` (popup mở), `Sources/Newsletter Popup-02.png` (setting).
- Đã lập sẵn một mô tả khái quát popup trong `docs/specs/overlay-dialog.md` (variant `popup`, mục 1, 4); spec này đo chi tiết hơn.

## 2. Cây cấu trúc (từ trên xuống, theo thứ tự đọc)
Popup trắng 480x403 (x 325-804, y 573-975), góc vuông, không đổ bóng thấy được, không viền thấy được.
1. **Nút đóng** (góc trên phải): tròn ≈ 28 px, tâm ≈ (771, 607), tức cách mép phải popup ≈ 19-20 và cách mép trên ≈ 20; icon X nhỏ ≈ 10 px, màu ≈ #1C1C1C. Nền nút ≈ #EDEDED (lấy theo spec cart/search-drawer, tâm nút không đo lại được vì trùng icon). Nằm TRONG popup, không nằm ngoài.
2. **Tiêu đề** "SIGNUP FOR OUR NEWSLETTER": in hoa, ≈ 2 dòng ("SIGNUP FOR OUR" / "NEWSLETTER"), căn trái, x bắt đầu 373. Cap ≈ 29-30, dòng cách nhau ≈ 36, leading rất chặt (≈ 1.0), chữ đậm vừa/regular, grotesque hẹp (tracking âm), màu ≈ #1C1C1C. Đỉnh chữ ≈ y 625 (cách mép trên popup ≈ 52). Setting: richtext "Heading" (2 dòng là do chiều rộng, không có dấu xuống dòng thấy được).
3. **Mô tả** "DESCRIBE WHAT YOUR CUSTOMERS WILL RECEIVE WHEN SUBSCRIBING TO YOUR NEWSLETTER.": in hoa, nhỏ (cap ≈ 9-10; ≈ 12 px chữ), tracking rộng, ≈ 2 dòng, dòng cách nhau ≈ 17, màu ≈ #1C1C1C, căn trái, x 373-733. Setting: richtext "Text". Khoảng cách tiêu đề → mô tả ≈ 30 (y 690 → 720).
4. **Form email** (một cột, hai điều khiển xếp dọc, rộng đầy vùng nội dung 384 px, x 373-756):
   - Ô nhập email: cao ≈ 43 (y 775-817), nền trắng, viền 1 px ≈ #DDDDDD (đọc tại điểm tâm cạnh trái/trên), góc vuông, placeholder "E-MAIL" in hoa, tracking rộng, màu ≈ #606060 (điểm tối nhất), bắt đầu x 389 (padding trái ≈ 16). Không có icon, không có nhãn hiển thị phía trên (nhãn chỉ là placeholder: xem a11y).
   - Nút "SUBSCRIBE": cao ≈ 45 (y 829-873), rộng 384, nền đặc ≈ #1C1C1C, chữ trắng in hoa tracking rộng, căn GIỮA ngang và dọc, góc vuông. Khoảng hở ô nhập → nút ≈ 12 (817 → 829). Setting: text "Button text" (nút "Subscribe" một dòng; không rõ có icon: không thấy).
5. **Chữ phụ / pháp lý** "BY ENTERING YOUR ADDRESS, YOU CONFIRM THAT YOU HAVE READ OUR PRIVACY POLICY.": in hoa, nhỏ (≈ 11-12), tracking rộng, 2 dòng, màu xám ≈ #777777, căn trái, x 373-727, y 895-925. Khoảng cách nút → chữ phụ ≈ 24. Setting: richtext "Secondary text" (có công cụ link: dự kiến chèn liên kết chính sách riêng tư). KHÔNG có checkbox đồng ý: chỉ là câu thông báo (đồng ý ngầm khi bấm đăng ký).
6. Khoảng cách chân: chữ phụ → mép dưới popup ≈ 50; padding ngang trái/phải = 48 (373 - 325; 804 - 756).
7. **Ảnh**: popup trong ảnh 01 KHÔNG có ảnh, nhưng setting có "Image", "1000 x 1000px .jpg recommended" (ô chọn ảnh + "Explore free images") và ô trống ở giá trị hiện tại. Chưa rõ ảnh hiện ở đâu khi có (cột trái? trên cùng?): Q1.
8. **Lớp phủ (overlay/backdrop)**: toàn vùng xem trước bị phủ tối + làm mờ (blur lớn, chi tiết trang vẫn nhận ra: bầu trời, núi, hai người). Màu mẫu ngoài popup: ≈ #705B4C (trên), ≈ #2E5256 (dưới), nền thật chưa biết nên độ mờ/phủ chưa tính được. Popup KHÔNG chiếm giữa màn hình: nằm góc.

### Gợi ý ngữ nghĩa HTML (dữ kiện, không phải quyết định)
- Dialog (không hẳn modal dạng chặn: popup tự mở sau 5 s, có lớp phủ mờ nên coi là modal) có tên truy cập; tiêu đề thành `h2` (trong dialog), nút đóng `<button>`; form POST tới `contact` kiểu `customer` (thẻ Liquid `form 'customer'` với `contact[tags]=newsletter`: dữ kiện Shopify, thiết kế không nói); ô email có `<label>` (placeholder không thay nhãn), `type="email"`, `autocomplete="email"`, `required`; nút `type="submit"`; chữ phụ là đoạn `<p>`.

### Tái sử dụng có sẵn trong repo (dữ kiện, không phải đề xuất)
- `snippets/overlay-dialog.liquid`: variant `popup` đã tồn tại (CSS: `margin: auto 0 0` bottom sheet ở mobile; từ 48em `width: min(--stf-size-480, 100% - inset)`, `margin: auto auto var(--stf-layout-gutter) var(--stf-layout-gutter)` = góc dưới-trái). Tham số: `id`*, `title`* (tên truy cập; `title_hidden` để ẩn), `variant`, `content`, `footer`, `header` (HTML thêm giữa title và nút đóng), `scheme`, `class`. Mở bằng `command="show-modal"` + `commandfor` (nút bấm); KHÔNG có sẵn mở tự động theo thời gian. Header có sẵn: tiêu đề trái + nút đóng 36x36 `--stf-scheme-bg-secondary` cuối hàng (`align-self:flex-start`); có sẵn `--stf-od-pad` padding, `--stf-od-inset`.
- Khác thiết kế (sự thật, chỉ đối chiếu): (a) thiết kế đặt nút đóng nổi góc trên phải (cách mép ≈ 20) và tiêu đề nằm SAU nó với tiêu đề cách mép trên ≈ 52, chiều cao header riêng không thấy, không có kẻ dưới; có sẵn thì header có `h2` + nút đóng cùng hàng. (b) nút đóng 28 px nền ≈ #EDEDED (có sẵn 36 px, `bg-secondary` #F9F9F9): lệch lặp lại như cart/search-drawer. (c) padding 48 (có `--stf-space-48`); chưa đối chiếu giá trị `--stf-od-pad` thực.
- Snippet `button.liquid` (tag `button`, `type` submit, `label`, `style` solid|outline|soft, `class`, `form_id`, `name`/`value`): nút SUBSCRIBE đặc nền tối có thể là `style: solid`; chưa đối chiếu chữ in hoa/tracking với `--stf-button-*` (7 biến ngoài token-map, `docs/codebase-map.md`).
- Snippet `icon.liquid` + `assets/close.svg`, `close-small.svg`, `email.svg` có sẵn; popup không dùng icon ngoài X.
- Form newsletter/customer có sẵn trong theme: KHÔNG có. Grep `form 'customer'`, `newsletter`, `contact` trong `sections/ snippets/ blocks/ templates/ locales/`: 0 kết quả (`locales/en.default.json` cũng không có khóa newsletter). Form có sẵn gần nhất về cấu trúc: `sections/search-drawer.liquid` (form GET `/search`, label `visually-hidden`, input), `snippets/localization-form.liquid`, form giỏ trong `cart-drawer`.
- Overlay group: `sections/overlay-group.json` (type `custom.overlay`) đang chứa `cart-drawer`, `search-drawer`; ảnh 01 cho thấy "Newsletter popup" là mục thứ ba (sau Search drawer). `docs/specs/overlay-dialog.md` đã ghi cùng ý.
- Nút `data-*` mở drawer có sẵn là của cart/search; popup này không có trigger bấm (mở theo thời gian).
- Không thấy trong repo: JS đếm giờ/mở tự động, lưu cookie/localStorage ("show once"), nhận biết khách đã đăng nhập (`customer`), kiểm trang chủ (`template.name`): đó là dữ kiện về khoảng trống, không phải đề xuất.

## 3. Bố cục và responsive
| Phần | Đo (px ảnh) | Ghi chú |
|---|---|---|
| Popup | 480 x 403 (x 325-804, y 573-975), nền #FFFFFF | khớp `--stf-size-480` của variant popup; chiều cao theo nội dung |
| Vị trí | dưới-trái; cách mép trái vùng xem trước 28, cách đáy 24 | có sẵn `--stf-layout-gutter` (chưa đối chiếu giá trị); 28 vs 24 lệch nhau 4 px: Q2 |
| Padding ngang | 48 trái, 48 phải | = `--stf-space-48` |
| Padding trên | ≈ 52 tới đỉnh chữ tiêu đề (cap) | cao dòng đầu chưa rõ: Q2 |
| Padding dưới | ≈ 50 sau chữ phụ | |
| Nút đóng | 28 px, cách mép ≈ 20 trên / ≈ 19-20 phải | nằm trên cùng, chồng lên vùng tiêu đề |
| Tiêu đề | 2 dòng, pitch ≈ 36, cap ≈ 29-30 | y 625-690 |
| Mô tả | 2 dòng, pitch ≈ 17 | y 718-750, khoảng trên ≈ 30 |
| Ô email | 384 x ≈ 43, viền 1 | y 775-817 |
| Nút | 384 x ≈ 45 | y 829-873, hở ô email ≈ 12 |
| Chữ phụ | 2 dòng, pitch ≈ 17 | y 895-925, khoảng trên ≈ 24 |
- Mobile: KHÔNG có ảnh. Hành vi có sẵn của variant popup dưới 48em là bottom sheet (`margin: auto 0 0`); thiết kế mobile chưa xác định (Q3). Ảnh (Image setting) trên mobile: chưa xác định.
- Nội dung dài/ngắn: tiêu đề/mô tả/chữ phụ là richtext, độ dài do merchant; popup cao theo nội dung; chiều cao tối đa và cuộn nội bộ chưa có ảnh (Q4). Tiêu đề 2 dòng do hẹp (chữ 36 px trong 384 px).
- Co giãn: rộng popup cố định 480 (có `min(480, 100% - inset)` có sẵn); ô và nút giãn đầy vùng nội dung.
- Hành vi mở: hiện sau 5 s (setting range, giá trị tối đa/bước chưa thấy: Q9).

## 4. Bảng ánh xạ token
Tra `docs/design-system/token-map.csv` (cột `bien_codebase`), `assets/base.css` (có `--stf-size-480`, `--stf-size-16/20/24/32/40/48/56`, `--stf-space-*`, `.heading-*`, `.body-*` preset), scheme-1 mặc định: text #111111, text-secondary #646464 (token-map dòng 353), bg #FFFFFF, bg-secondary #F9F9F9, border rgba(17,17,17,.1) (dòng 357), `--stf-input-text` #111111, `--stf-input-border` #E8E8E8 (token-map dòng 367, ghi "Cố ý sửa (a11y)"; ghi chú cột scheme-1.input_border = #8D8D8D), `--stf-input-bg` (code-only, Theme settings), `--stf-overlay-backdrop-blur`/`--stf-overlay-backdrop-opacity` (code-only, Theme settings). Ảnh popup dùng scheme sáng (nền trắng, chữ đen); panel setting có "Edit scheme" (chọn scheme riêng cho section).
| Thuộc tính | Giá trị đo | Token | Tầng CSS gợi ý | Ghi chú |
|---|---|---|---|---|
| Nền popup | #FFFFFF | `--stf-scheme-bg` | động theo scheme | khớp; popup dùng scheme riêng hay `modal_color_scheme`: Q8 |
| Chữ tiêu đề / mô tả / nút đóng icon | ≈ #1C1C1C (điểm tối nhất) | `--stf-scheme-text` (#111111) | động theo scheme | chênh do răng cưa, coi khớp |
| Chữ phụ (pháp lý) | ≈ #777777 | `--stf-scheme-text-secondary` (#646464) | động theo scheme | #777777 trượt sát (4,48); xem mục 10, Q5 |
| Placeholder "E-MAIL" | ≈ #606060 | `base.css` đã set `::placeholder` = `--stf-scheme-text-secondary` | tĩnh toàn theme | nếu đúng token thì #646464; khác ảnh nhẹ (6,29 vs 5,92, cả hai đạt) |
| Viền ô email | ≈ #DDDDDD, 1 px | `--stf-input-border` = #E8E8E8 + `--stf-border-thin` | tĩnh dùng chung | LỆCH: ảnh #DDDDDD, token #E8E8E8 (1,23:1, không đạt 3:1 UI); token-map ghi "Cố ý sửa (a11y)" nhưng #E8E8E8 vẫn nhạt hơn #8D8D8D của scheme-1.input_border: Q5 |
| Nền ô email | #FFFFFF | `--stf-input-bg` (code-only) | động toàn cục | |
| Chữ nhập email (khi gõ) | chưa có ảnh | `--stf-input-text` | | |
| Nền nút SUBSCRIBE | ≈ #1C1C1C | `--stf-button-*`? chưa đối chiếu; scheme-1 `--stf-scheme-text`/`--stf-scheme-button`? chưa tra | động | CHƯA ÁNH XẠ: tên token nền nút chưa xác định (Chưa ánh xạ 1) |
| Chữ nút | #FFFFFF | token chữ nút chưa tra | | cùng nhóm Chưa ánh xạ 1 |
| Nền nút đóng | ≈ #EDEDED (theo spec cart/search) | không có (gần nhất `--stf-scheme-bg-secondary` #F9F9F9) | | CHƯA ÁNH XẠ (lặp) |
| Kích thước nút đóng | 28 | `--stf-size-36` có sẵn trong overlay-dialog; 28 không có `--stf-size-28`? (Grep base.css cần xác nhận) | | search-drawer spec nói có `--stf-size-28` trong base.css: dùng được nếu đúng |
| Padding ngang | 48 | `--stf-space-48` / `--stf-size-48` | tĩnh riêng block | |
| Khoảng cách tiêu đề→mô tả | ≈ 30 | CHƯA ÁNH XẠ (gần 32 `--stf-space-32`, không làm tròn) | | Chưa ánh xạ 2 |
| Khoảng hở ô email → nút | ≈ 12 | `--stf-size-12` / `--stf-space-12`? (có theo search-drawer spec) | | |
| Khoảng cách nút → chữ phụ | ≈ 24 | `--stf-size-24` / `--stf-space-24` | | |
| Padding trên (tới cap tiêu đề) | ≈ 52 | CHƯA ÁNH XẠ (đo thô; có thể 48 + nửa dòng) | | Chưa ánh xạ 3 |
| Khoảng cách mép nút đóng | ≈ 20 | `--stf-space-20` / `--stf-size-20` | | |
| Chiều cao ô email / nút | ≈ 43 / ≈ 45 | CHƯA ÁNH XẠ (gần 40 `--stf-size-40` hoặc `--stf-bh-sm`; 48 `--stf-bh-lg`: không làm tròn) | | Chưa ánh xạ 4; 43 vs 45 có thể là lệch đo, cùng chiều cao: Q2 |
| Padding trái trong ô email | ≈ 16 | `--stf-space-16` | | |
| Vị trí popup so với mép | 28 trái / 24 dưới | `--stf-layout-gutter`? (chưa đối chiếu giá trị) | | Chưa ánh xạ 5 nếu không khớp |
| Bo góc popup, ô, nút, nút đóng | 0 / 0 / 0 / tròn | ô và nút: `--stf-input-radius-factor`/`--stf-button-radius-factor` (setting radius; mặc định codebase `square` = 0); nút đóng `--stf-radius-full` | | ảnh vuông ở mọi chỗ trừ nút đóng |
| Bóng đổ | không thấy | — | | |
| Lớp phủ | tối + mờ | `--stf-overlay-backdrop-blur`, `--stf-overlay-backdrop-opacity` (Theme settings, mặc định 12 px, 30 %) | động toàn cục | độ mờ ảnh trông MẠNH hơn 12 px (chi tiết gần mất): có thể do scale ảnh: Q10 |
| Preset chữ — tiêu đề | cao cap ≈ 29-30 (≈ 36-38 px font, leading ≈ 1.0), in hoa | `.heading-xl`? hoặc `.heading-lg` (`base.css` 574-626) — chưa gán chắc | | KHÔNG gán được từ ảnh; kiểm giá trị `--stf-fs-xl/lg` thực: Q7 |
| Preset chữ — mô tả, chữ phụ, nhãn nút, placeholder | ≈ 12 px, in hoa, tracking rộng | `.body-sm`/`.body-xs` hoặc preset nhãn (nút: `--stf-ff-button`) — chưa gán chắc | | Q7 |
| `text-transform` | in hoa ở mọi chuỗi | `--stf-tt-*` (token-map nhóm text-transform, có sẵn trong css-variables) hoặc CSS | | không rõ do CSS hay nội dung: Q6 |

Phân biệt: có setting trong Theme settings: backdrop blur/opacity, `drawer_color_scheme`/`modal_color_scheme`, bán kính input/button. Không có setting (token tĩnh): `--stf-space-*`, `--stf-size-*`, `--stf-border-thin`.

## 5. Trạng thái
| Trạng thái | Có trong ảnh? | Ghi chú |
|---|---|---|
| Mở (default, form rỗng) | Có (01) | popup hiện, ô email rỗng, nút SUBSCRIBE bật |
| Đóng / chưa mở (trước 5 s, sau khi đóng) | THIẾU ảnh, nhưng suy ra từ setting | "Show once to visitors": đã đóng/đã xem thì không hiện lại — cơ chế nhớ chưa có (Q4) |
| Hover nút SUBSCRIBE / nút đóng / ô email | THIẾU | |
| Focus-visible (ô email, nút, nút đóng) | THIẾU | không vòng focus nào; ô có viền 1 px nhạt, cần focus rõ |
| Đang gửi (loading/submitting) | THIẾU | không spinner, không nút vô hiệu |
| Đăng ký thành công | THIẾU | không có thông báo thành công, màn hình cảm ơn, mã giảm giá |
| Lỗi email (rỗng, sai định dạng, đã đăng ký) | THIẾU | không có viền đỏ, không có thông báo lỗi |
| Lỗi mạng/máy chủ | THIẾU | |
| Disabled | THIẾU | |
| Popup không có ảnh vs có ảnh | Chỉ "không ảnh" thấy | setting ảnh có, bố cục có ảnh không có |
| Đã đăng nhập (ẩn) / không phải trang chủ (ẩn) | Suy từ setting, không có ảnh | |
| Mobile (bottom sheet?) | THIẾU | |
| Chế độ editor (theme editor luôn hiện popup để chỉnh) | Có gợi ý: ảnh 01 hiện popup trong editor ngay cả khi delay 5 s | cách hiện trong editor chưa nói |

## 6. Chuyển động
Ảnh tĩnh: KHÔNG thấy chuyển động. Dữ kiện có sẵn: overlay-dialog trượt `transform`+`opacity` `--stf-duration-base` `--stf-ease-out` (`docs/specs/overlay-dialog.md`). Hướng/kiểu xuất hiện của popup góc (trượt lên từ dưới? fade?), có dùng `animations_enable`/`animations_style` toàn cục không: chưa xác định (Q10). Gắn cờ: backdrop-filter blur phủ cả trang (rủi ro hiệu năng, đã có ở overlay-dialog); popup hiện sau 5 s có thể làm xê dịch bố cục nếu chiếm chỗ (nếu là lớp phủ top-layer thì không).

## 7. Tài nguyên
- Ảnh: setting "Image" khuyến nghị 1000 x 1000 px .jpg (vuông 1:1). Popup trong ảnh KHÔNG hiện ảnh. Không phải ứng viên LCP (popup mở sau 5 s, sau khi trang đã có LCP); nếu có ảnh, lazy.
- Icon: X đóng (≈ 10 px trong nút 28 px). Đã có `assets/close.svg` và `close-small.svg` trong repo (không đọc nội dung ở lượt này; chưa xác nhận cỡ nào khớp). Chưa đặt file vào `docs/specs/newsletter-popup/assets/`. Bảng xuất:
| Tên file đề xuất | Node-id | Khung | Dùng ở |
|---|---|---|---|
| close | n/a (ảnh) | ≈ 10x10 trong nút 28 | nút đóng |
- Font/weight: heading font hẹp (tracking âm, nhìn như sans cô đọng, KHÁC `abril_fatface_n4` đang là heading trong `settings_data.json`: kiểm tra Q7), body sans regular, nút chữ in hoa tracking rộng: chưa xác định tên font.

## 8. Nội dung và i18n
Chuỗi cần dịch: tên truy cập dialog (chưa có chuỗi trong thiết kế; tiêu đề thật là nội dung merchant), nhãn ô email (placeholder "E-mail" + nhãn cho trình đọc), nhãn nút đóng, thông báo thành công/lỗi/đang gửi (chưa có thiết kế). Nội dung do merchant nhập (richtext có đậm, nghiêng, liên kết, biểu tượng dữ liệu động): Heading, Text, Secondary text; text thuần: Button text; ảnh. Mặc định trong panel: Heading "Signup for our newsletter", Button text "Subscribe", Text "Describe what your customers will receive when subscribing to your newsletter.", Secondary text "By entering your address, you confirm that you have read our privacy policy." Chữ in hoa trong popup do CSS hay chuỗi: chuỗi mặc định trong panel là chữ thường/hoa đầu câu, popup in hoa → CÓ KHẢ NĂNG CAO là CSS `text-transform` (Q6). Độ dài tối đa hợp lý: tiêu đề ≤ 2-3 dòng; chữ phụ ≤ 3 dòng. RTL: không nói; nút đóng ở góc trên phải sẽ đổi theo logic hướng.

## 9. Setting đề xuất cho merchant (dữ kiện từ `Newsletter Popup-02.png` + repo)
Panel (đọc từ trên xuống; BỊ CẮT ở đáy sau Secondary text và ở đầu trên "Edit scheme"):
| Thành phần panel | Kiểu (đọc từ ảnh) | Giá trị trong ảnh | Ghi chú |
|---|---|---|---|
| Color scheme (chỉ thấy liên kết "Edit scheme") | color_scheme | không thấy lựa chọn | thanh chọn scheme ở phần bị cắt phía trên |
| Delay until the popup appears | range + ô số, đơn vị "sec" | 5 sec | min/max/bước chưa thấy: Q9 (ghi chú codebase: range ≥ 3 bước) |
| Show only on home page | checkbox/toggle | BẬT | |
| Hide for account holders | toggle | BẬT | |
| Show once to visitors | toggle | BẬT | cách nhớ: Q4 |
| Image | image_picker (Select, "Explore free images") | trống | "1000 x 1000px .jpg recommended" |
| Heading | richtext (có biểu tượng dữ liệu động, đậm, nghiêng, liên kết, AI) | "Signup for our newsletter" | |
| Button text | text (biểu tượng dữ liệu động) | "Subscribe" | |
| Text | richtext | "Describe what your customers will receive when subscribing to your newsletter." | |
| Secondary text | richtext | "By entering your address, you confirm that you have read our privacy policy." | |
- `docs/design-system/theme-settings.csv`: Grep `newsletter|popup|subscribe|signup|email` → 0 dòng. Setting của section KHÔNG có trong CSV (CSV chỉ liệt kê setting toàn cục). Setting toàn cục liên quan overlay có sẵn trong CSV: `overlay_backdrop_blur` (0-16, mặc định 12), `overlay_backdrop_opacity` (0-60 bước 5, mặc định 30), `modal_color_scheme`, `drawer_color_scheme` (dòng 159-162 theo overlay-dialog spec), `animations_enable`, `animations_style` (dòng 154-155).
- Không thấy setting: vị trí popup, độ rộng, bật/tắt chữ phụ, nhãn placeholder email, chuỗi thành công/lỗi, ẩn/hiện nút đóng, thẻ khách hàng (`customer.tags`), tắt trên mobile.

## 10. Kiểm tra a11y từ thiết kế
Công thức WCAG 2.x (Node), màu là điểm tối nhất của vùng chữ so với nền trắng/tối chiếm đa số:
| Cặp | Màu | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|---|
| Tiêu đề / nền popup | #1C1C1C / #FFFFFF | 17,04 | 3 (chữ lớn) / 4,5 | Đạt |
| Mô tả / nền | #1C1C1C / #FFFFFF | 17,04 | 4,5 | Đạt |
| Chữ nút SUBSCRIBE / nền nút | #FFFFFF / #1C1C1C | 17,04 | 4,5 | Đạt |
| Placeholder "E-MAIL" / nền ô | #606060 / #FFFFFF | 6,29 | 4,5 | Đạt (nếu token `text-secondary` #646464 thì 5,92, đạt) |
| Chữ phụ pháp lý / nền | #777777 / #FFFFFF | 4,48 | 4,5 | TRƯỢT sát (0,02): nếu token `text-secondary` #646464 thì 5,92 đạt |
| Viền ô email / nền popup | #DDDDDD / #FFFFFF | 1,36 | 3 (thành phần UI) | TRƯỢT (ô nhập chỉ nhận biết qua viền nhạt; nếu theo token `--stf-input-border` #E8E8E8 thì 1,23, vẫn trượt) |
| Nút đóng #EDEDED / nền popup | 1,17 | 3 | Không đạt nếu chỉ dựa nền; icon X #1C1C1C trên #EDEDED = 14,56 (đạt) nên nhận biết được qua icon: chấp nhận |
| Nút SUBSCRIBE #1C1C1C / nền popup | 17,04 | 3 | Đạt |
| Icon X / nền nút | #1C1C1C / #EDEDED | 14,56 | 3 | Đạt |
Tổng: 2 cặp trượt (chữ phụ 4,48 sát và phụ thuộc token; viền ô email 1,36). Các tỉ lệ trên là TÍNH THẬT bằng node. Chưa xét dark scheme và các scheme khác (ảnh chỉ scheme sáng); chữ trong thông báo thành công/lỗi chưa có.
- Vùng chạm: nút đóng 28x28 (≥ 24, dưới 44 khuyến nghị); ô email cao ≈ 43 (đạt ≥ 24); nút SUBSCRIBE ≈ 384x45 (đạt); liên kết chính sách riêng tư trong chữ phụ: cỡ ≈ 12 px chữ, vùng chạm theo dòng ≈ 17 px cao (có thể < 24: câu hỏi Q5, ngoại lệ "inline" của WCAG 2.5.8 áp dụng cho liên kết trong văn bản).
- Focus: ảnh KHÔNG có dấu hiệu focus nào (Q8). Ô email cần focus-visible thay thế (viền nhạt 1 px không đủ).
- Chỉ dựa màu: không có thông báo lỗi/thành công trong ảnh nên chưa thể xét; nhãn ô email chỉ là placeholder (biến mất khi gõ: cần nhãn thật).
- Khác (dữ kiện, không phải quyết định): popup tự mở sau 5 s có lớp phủ: chiếm focus và có thể ngắt người dùng đang đọc (WCAG 3.2.1/2.2.x tùy cách làm); cần thoát bằng Esc, đóng trả focus; người dùng cuộn đọc/trình đọc màn hình bị ngắt giữa chừng.

## 11. Rủi ro hiệu năng từ thiết kế
- Mở tự động sau 5 s: nếu kèm JS nạp mọi trang là ngân sách JS (hiện đã eager 8,462 B: `overlay-dialog.js` + `cart-drawer.js`, `docs/codebase-map.md`; trần 16 KB).
- Backdrop blur (setting mặc định 12 px) phủ cả trang khi popup mở: chi phí GPU trên thiết bị yếu (đã có ở overlay-dialog).
- Ảnh tuỳ chọn 1000x1000 (nếu hiện): phải có kích thước cố định, lazy, không thuộc LCP; popup không nên đẩy bố cục (là lớp phủ top-layer thì CLS = 0).
- Lỗi/thành công thay nội dung form: nguy cơ xê dịch bố cục bên trong popup (khối thông báo cần chỗ cố định hoặc thay nguyên khối).
- Form gửi tới Shopify có thể trả về trang đầy đủ (không AJAX): rủi ro reload trang; chưa thiết kế.

## 12. Chưa ánh xạ / Câu hỏi cho designer
Chưa ánh xạ (5 nhóm giá trị):
1. Nền nút SUBSCRIBE ≈ #1C1C1C và chữ trắng: tên token nút (scheme/`--stf-button-*`) chưa đối chiếu, vị trí: nút gửi.
2. Khoảng cách tiêu đề → mô tả ≈ 30 px (không khớp 32 chính xác, không làm tròn).
3. Padding trên tới cap tiêu đề ≈ 52 px (không khớp token 48/56 chính xác).
4. Chiều cao ô email ≈ 43 và nút ≈ 45 px (gần `--stf-size-40`/`--stf-bh-lg` 48, không làm tròn).
5. Vị trí popup so mép vùng xem trước 28 trái / 24 dưới (so với `--stf-layout-gutter`; chưa đối chiếu giá trị).
Kèm lệch từ spec trước, lặp lại: nền nút đóng #EDEDED (không có token), viền ô email #DDDDDD (token `--stf-input-border` #E8E8E8). Tổng: 5 nhóm chưa ánh xạ + 2 lệch lặp lại.

Câu hỏi (mặc định an toàn trong ngoặc):
1. Ảnh ("Image" 1000x1000) hiện ở đâu khi merchant chọn ảnh (cột trái/trên đầu/nền) và khi không chọn thì bố cục có giữ nguyên như ảnh 01? (mặc định: không ảnh = như ảnh 01; có ảnh = ảnh vuông phía trên nội dung, popup 480 giữ nguyên rộng)
2. Số đo chính xác (popup 480 và gutter 28/24; chiều cao ô email 43 vs nút 45; padding trên 52; ảnh editor có scale?). (mặc định: popup 480, gutter `--stf-layout-gutter`, ô và nút cùng chiều cao 44-48 theo `--stf-bh-*`, padding 48 mọi phía)
3. Mobile (375/768): bottom sheet đầy chiều rộng, padding, nút đóng, thứ tự, có ẩn hoàn toàn trên mobile không? (mặc định: bottom sheet theo variant popup có sẵn, padding 24, nút/ô đầy rộng)
4. Hành vi mở/đóng: delay tính từ lúc nào, "Show once" nhớ theo cookie/localStorage trong bao lâu, đóng bằng X/Esc/bấm nền có tính là "đã xem", có hiện sau khi đăng ký xong không? (mặc định: nhớ bằng localStorage, đóng hay đăng ký xong đều tính đã xem, bấm nền đóng được)
5. Viền ô email #DDDDDD (1,36:1, trượt 3:1 UI) và chữ phụ #777777 (4,48:1): dùng token nào? (mặc định: viền `--stf-input-border` nhưng đề nghị tăng độ đậm; chữ phụ `--stf-scheme-text-secondary` #646464)
6. Chữ in hoa (tiêu đề, mô tả, chữ phụ, placeholder, nút) do CSS hay nội dung? (mặc định: CSS `text-transform: uppercase`)
7. Font, size, tracking cho tiêu đề (≈ 36 px, leading 1.0, tracking âm, font hẹp: có đúng font heading của theme `abril_fatface_n4`?) và các chữ nhỏ: preset nào trong 4 preset? (mặc định: tiêu đề `.heading-xl`/`.heading-lg`, còn lại `.body-sm`/`.body-xs`, in hoa)
8. Dấu hiệu focus-visible, hover (nút, ô, nút đóng); scheme: popup dùng scheme riêng của section ("Edit scheme") hay `modal_color_scheme`? (mặc định: scheme riêng section, focus ring theo base.css, hover nút đổi nhẹ độ sáng)
9. Phần bị cắt của panel setting (đầu và đáy): thanh chọn scheme; có setting khác (thẻ khách hàng, nhãn email, thông báo thành công/lỗi, ẩn mobile, vị trí)? Giá trị min/max/bước của delay? (mặc định: delay 0-30, bước 1, scheme chọn được; thông báo thành công/lỗi là chuỗi dịch của theme, không phải setting)
10. Chuyển động mở/đóng (trượt lên hay fade, thời lượng, easing), có tuân `animations_enable`; độ mờ nền (blur 12 px mặc định có khớp ảnh?). (mặc định: fade + trượt lên 16 px bằng transform/opacity, dùng `--stf-duration-base`, tôn trọng reduced-motion, blur theo Theme settings)
11. Trạng thái chưa có thiết kế: đang gửi, thành công (thông báo hay thay nội dung hay mã giảm giá, có tự đóng không), lỗi email (rỗng, sai định dạng, đã đăng ký), lỗi mạng. (mặc định: thông báo ngay trong popup bằng `aria-live`, popup giữ nguyên chiều cao; thành công thay nội dung form bằng một dòng cảm ơn, giữ nút đóng)
12. Form gửi tới đâu (Shopify `contact[tags]=newsletter` qua `form 'customer'`), có thu thêm trường nào (tên), có checkbox consent không (ảnh chỉ có câu thông báo)? (mặc định: chỉ email, không checkbox, đồng ý ngầm bằng câu thông báo như ảnh)
13. Popup "Show only on home page" và "Hide for account holders": đây là hành vi mong muốn khi merchant xem trong editor? (mặc định: trong editor popup luôn hiện để chỉnh, bỏ qua delay/điều kiện)
