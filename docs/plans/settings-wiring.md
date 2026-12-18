# Kế hoạch đã chốt: settings-wiring (FIX-31)

## 0. Biên bản chốt
- **2026-12-18, người dùng "ok" phương án A:** một block nối các theme setting đã có trong `config/settings_schema.json` nhưng chưa có tác dụng (bo góc inputs/cards/badges/blocks, favicon, `card_quick_add_icon`, `card_quick_view_icon`). Sau block này, functional-qa bật/tắt từng setting CÒN LẠI trên storefront (giai đoạn 2, mục 11).
  - Được: một block, sửa gốc tại một chỗ, perf gần như không đổi. Mất (chấp nhận): sửa vùng nền tảng.
  - Đã loại B (tách bo góc cho chủ dự án tự sửa `css-variables`): thêm một vòng chờ, hai block thay vì một.
- **Quyền vùng nền tảng (chỉ block này, 12-18):** được sửa `snippets/css-variables.liquid` và `assets/base.css`. `config/settings_schema.json` KHÔNG đổi (setting id, option giữ nguyên để không mất dữ liệu merchant).
- **Inputs (người dùng "ok" A):** MỘT luật bo góc trong `base.css` cho ô nhập chữ, `select`, `textarea`; bỏ luật bo góc riêng của `newsletter-form`. Đã loại B (từng snippet đọc biến): lặp khoảng 7 file (§0.5 luật 4).
- **`radius_blocks`:** chưa phần tử nào đọc. Block này chỉ gán biến đúng giá trị; bo góc thật kiểm khi có block dùng (luật người dùng 12-18: setting chưa có đối tượng thì kiểm sau).
- **Icon (người dùng "ok" mặc định, chưa có link Figma):** dùng SVG có sẵn trong `assets/`. Option chưa có hình ("Eye", "Tote bag minimal") in icon mặc định của nút và ghi NỢ chờ designer gửi hình. Ánh xạ basket-minimal → `basket.svg`, basket-classic → `basket-modern.svg` là GIẢ ĐỊNH, chờ designer xác nhận.
- **Cách đổi setting khi kiểm (người dùng "ok. A" 12-18):** NGƯỜI DÙNG đổi trong theme editor theo danh sách lượt lead soạn (gom nhiều setting mỗi lượt); agent đo sau mỗi lượt. Agent KHÔNG sửa `config/settings_data.json`. Thứ tự giữ: nối 7 setting (block này) trước, kiểm thật giai đoạn 2 sau. Đã loại B (agent sửa tạm settings_data: rủi ro theme-editor-sync ghi đè, lỗi đã lặp 2 lần) và C (không có bằng chứng thật).
- **Ô tìm quốc gia (người dùng chọn B 12-18):** `.localization-form__search-input` (`snippets/localization-form.liquid:368`, đang `var(--stf-radius-sm)` cố định) theo `radius_inputs` như mọi ô nhập: xóa dòng `border-radius` để luật `:where()` của base.css áp dụng. Mất (chấp nhận): ở Square ô thành vuông góc thay vì bo nhỏ.
- **Hệ quả thấy được:** `card_quick_add_icon` mặc định "header" (Same as header icon). Header luôn dùng `cart.svg`, nên ở mặc định nút quick add đổi từ dấu `+` sang icon giỏ hàng. Đúng theo `docs/design-system/theme-settings.csv`.

## 1. AC của block
- **AC-1 bo góc:** Cho trước mỗi giá trị của `radius_inputs` / `radius_product_cards` / `radius_product_badges` / `radius_blocks`. Khi render. Thì biến `--stf-<x>-radius-factor` ở `:root` có giá trị số (square 0, rounded 1, pill 9999), không rỗng; `border-radius` computed của ô nhập (≥ 1 mẫu mỗi loại: text, email, number, select, textarea), media thẻ sản phẩm, badge thẻ sản phẩm khớp công thức.
- **AC-2 mặc định không đổi hình:** Với giá trị mặc định (mọi radius = square), `border-radius` computed của mọi phần tử trên bằng trước khi sửa (B0).
- **AC-3 favicon:** Có ảnh `favicon` thì `<head>` có đúng một `<link rel="icon">` trỏ ảnh 32×32; không có ảnh thì không in thẻ.
- **AC-4 icon:** Mỗi option của hai setting icon in đúng SVG theo bảng ánh xạ (mục 5); option chưa có hình in icon mặc định, không bao giờ in `arrow-right` (fallback của `icon.liquid`). Tên truy cập của nút không đổi.
- **AC-5 perf (phi chức năng):** CSS `base.css` tăng ≤ 200 B (trần ước tính, chốt sau lần đo đầu); không thêm request chặn render; Lighthouse `/` và `/collections/all` mobile+desktop BLOCK=theme trung vị Perf ≥ 91, A11y = 100.
- **AC-6 a11y (phi chức năng):** axe 0 vi phạm trên trang có ô nhập và thẻ sản phẩm ở 375/1440 với radius = pill/rounded; focus ring ô nhập vẫn thấy rõ (≥ 3:1) và theo bo góc; forced-colors giữ viền ô nhập.
- **AC-7 không hồi quy:** `theme check` 0 error; không tăng số cảnh báo; nút (`radius_buttons`) không đổi.

Issue (5W1H): *What* nối 7 theme setting chưa có tác dụng · *Why* merchant chọn mà không thấy đổi · *Where* css-variables, base.css, newsletter-form, product-card, layout/theme · *When* sau FIX-30 · *Who* lead + builder · *How* gán biến, một luật base.css, ánh xạ icon.

## 2. File và tầng
| File | Việc | Chủ | Task |
|---|---|---|---|
| `snippets/css-variables.liquid` | gán `input/card/badge/block_radius_factor` (case như `radius_buttons`) | liquid-builder | 01 |
| `layout/theme.liquid` | `<link rel="icon">` khi có `settings.favicon` (`image_url: width: 32, height: 32`), đặt sau meta viewport | liquid-builder | 01 |
| `snippets/product-card.liquid` | đọc 2 setting icon, ánh xạ tên SVG, fallback mặc định | liquid-builder | 01 |
| `assets/base.css` | luật bo góc ô nhập (tầng 1) | css-builder | 02 |
| `snippets/newsletter-form.liquid` | bỏ `border-radius` riêng của `.newsletter-form__input` (chỉ khi base.css đã phủ) | css-builder | 02 |
| snippet có ô nhập tự đặt `border-radius` (facet-filters, quantity-input, product-form, localization-form, cart-drawer, main-collection) | CHỈ đọc để soát; có luật đè thì báo lead | — | 02 |
| locales | không đổi (không chuỗi mới) | — | 05 N/A |
Không động tới: `config/settings_schema.json`, `config/settings_data.json`, `snippets/icon.liquid`, SVG trong `assets/`.

## 3–4. Cây block / Schema
Không block mới, không setting mới. Dùng lại 8 setting toàn cục có sẵn (§0.2).

## 5. Hợp đồng DOM và ánh xạ icon
- Markup nút quick add / quick view giữ nguyên (class, `data-quick-view`, `aria-label`); chỉ đổi `name` truyền vào `render 'icon'`.
- `card_quick_add_icon`: header → `cart`; icon-plus → `plus`; icon-cart → `cart`; icon-bag-modern → `bag-modern`; icon-bag-classic → `bag-classic`; icon-tote-bag-circle → `tote-bag-circle`; icon-tote-bag-modern → `tote-bag-modern`; icon-basket-minimal → `basket` (giả định); icon-basket-classic → `basket-modern` (giả định); icon-tote-bag-minimal → `cart` (NỢ: chưa có SVG).
- `card_quick_view_icon`: expand → `zoom-in`; magnifier → `search`; eye → `zoom-in` (NỢ: chưa có SVG).
- Favicon: `<link rel="icon" type="image/png" href="…">`, không `preload`.

## 6. Nhà của quy tắc CSS
| Quy tắc | Tầng | File |
|---|---|---|
| hệ số bo góc (biến) | 2a | `css-variables.liquid` |
| bo góc ô nhập chữ/select/textarea: `calc(var(--stf-input-radius-factor, 0) * var(--stf-button-r))`, selector `:where()` độ đặc hiệu 0 để snippet vẫn ghi đè được khi cần | 1 | `base.css` |
| bo góc media / badge thẻ sản phẩm | 3 | `product-card.liquid` (đã có, không đổi) |
Không đặt bo góc cho checkbox/radio/range. Không `!important`.

## 6b. Module và trách nhiệm
| Module | Trách nhiệm | Giao diện |
|---|---|---|
| `css-variables.liquid` | setting toàn cục → biến | `--stf-*-radius-factor` |
| `base.css` | luật chung cho ô nhập | selector phần tử, không class |
| `product-card.liquid` | chọn tên icon theo setting | tham số `name` của `icon.liquid` |
| `icon.liquid` | in SVG (không đổi) | `name`, `class` |
Ánh xạ icon đặt trong khối `{% liquid %}` có sẵn của `product-card.liquid`, tính MỘT lần mỗi thẻ. `product-card.liquid` đã chạm ngưỡng độ phức tạp (cảnh báo theme check, 12-15): task-planner chọn cách không tăng số cảnh báo (ví dụ một `case` phẳng); vượt thì báo lead, không tự tách snippet.

## 7. Hợp đồng JS
Không có JS.

## 9. Ngân sách
CSS base.css ≤ +200 B; newsletter −~70 B; css-variables +~4 dòng Liquid (biến đã in sẵn, byte inline không đổi đáng kể); DOM +1 node `<head>` khi có favicon; request mới: favicon (trình duyệt vốn tự tải, không chặn render). CLS: 0.

## 10. Phạm vi ảnh hưởng
- `base.css` (mọi trang): mọi `input`/`select`/`textarea` của theme; soát 7 snippet ở mục 2.
- `css-variables.liquid` (mọi trang): chỉ thêm giá trị cho biến đang rỗng.
- `product-card.liquid`: collection, search, recommendations, quick view, fixture `qa-*`.
- `layout/theme.liquid`: mọi trang.

## 11. Kiểm thử
- Trang: `/collections/all` (thẻ, bộ lọc, ô tìm), `/products/heeled-sandals` (số lượng, select biến thể), trang chủ (newsletter), giỏ (ghi chú). 375 và 1440.
- Đổi setting để kiểm: NGƯỜI DÙNG đổi trong theme editor theo lượt S0/L1–L4/R của `docs/tasks/settings-wiring.md` (Biên bản "ok. A"); agent KHÔNG sửa `config/settings_data.json`. Chỗ chỉ mắt người thấy (favicon trên tab) thì đo `<link rel=icon>` trong HTML.
- **Giai đoạn 2 (sau khi block merge):** functional-qa bật/tắt từng setting toàn cục còn lại, ghi `docs/reports/settings-audit.md` (setting → kỳ vọng → thấy gì → ĐẠT/KHÔNG ĐẠT/CHƯA CÓ ĐỐI TƯỢNG); lỗi tìm thấy thành block FIX riêng.

## 12. Rủi ro
- Luật `base.css` bị luật riêng của snippet đè: soát ở T02, đo computed từng loại ô.
- Đổi icon mặc định quick add thành giỏ hàng (mục 0): nếu người dùng muốn giữ `+`, đổi `default` trong schema là việc của chủ dự án.
