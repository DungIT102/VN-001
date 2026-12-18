# css-variables.liquid — lý do, giải pháp, ưu nhược điểm (phần token FR-TOKENS)

File: `snippets/css-variables.liquid`
Liên quan: [base-css.md](base-css.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [foundation-requests.md](foundation-requests.md) · [impact-map.md](impact-map.md)

**Tài liệu CHƯA phủ toàn file.** Snippet là file của chủ dự án, viết tay, `{% style %}` inline trong `<head>` mọi trang, sinh biến từ Theme settings. Tài liệu này chỉ ghi 2 biến FR-TOKENS thêm vào khối "Overlays". Người đọc: `snippets/overlay-dialog.liquid` (`::backdrop`).

## 0. Trước khi sửa tay
- Nguồn sự thật: code snippet và `config/settings_schema.json` (`overlay_backdrop_blur`, `overlay_backdrop_opacity`).
- Không có generator ghi đè. Giữ [foundation-requests.md](foundation-requests.md) (FR-OD-2, FR-OD-5) làm bản đối chiếu.
- Snippet nằm trong `<head>`: phải rẻ, chỉ khai biến, không `for`.

## 1. Hai biến thêm (khối "Overlays")
| Biến | Giá trị trong code | Nơi dùng | FR |
|---|---|---|---|
| `--stf-overlay-backdrop-color` | `rgb(0 0 0 / var(--stf-overlay-backdrop-opacity))` | `overlay-dialog.liquid`: `background` của `::backdrop` | FR-OD-2 |
| `--stf-overlay-backdrop-filter` | `blur(<n>px)` nếu `settings.overlay_backdrop_blur > 0`, ngược lại `none` | `overlay-dialog.liquid`: `backdrop-filter: var(--stf-overlay-backdrop-filter,none)` | FR-OD-5 |

Hai biến cũ vẫn giữ: `--stf-overlay-backdrop-blur`, `--stf-overlay-backdrop-opacity` (script QA `tools/qa/measure-dialogs.cjs` còn đọc).

### 1.1 Màu backdrop cố định đen
**Vấn đề.** Dùng `--stf-scheme-text` làm màu phủ sẽ ra lớp trắng ở scheme tối. **Giải pháp.** `rgb(0 0 0 / var(--stf-overlay-backdrop-opacity))`, opacity lấy từ setting. **Ưu.** Thay `color-mix(...)` trong snippet bằng một biến; computed không đổi (so 4 số RGBA). **Nhược.** Đen cố định, merchant không đổi màu. **Cách khác:** `color-mix` ngay trong snippet (bản cũ): đã bỏ để mọi giá trị nền nằm ở token.

### 1.2 FR-OD-5: blur 0 → `none` (đổi có chủ đích)
**Vấn đề.** Trước đây `blur(0px)` vẫn tạo lớp lọc (backdrop root) dù merchant muốn tắt. **Giải pháp.** Nhánh Liquid `if > 0`. **Kết quả.** Blur mặc định 12 → `blur(12px)` như cũ; blur 0 → `none` (khác trước). **Nhược:** nhánh 0 chỉ kiểm bằng đọc code (không sửa `settings_data.json` để thử). Đo 2026-11-29: blur không gây long task lần mở, nên đây là tùy chọn cho merchant/GPU yếu (theo FR-OD-5).

## 1b. FIX-31 (2026-12-18): nối 4 hệ số bo góc (người dùng "ok" phương án A; quyền sửa file này chỉ cho block này)
Bốn biến `--stf-input-radius-factor`, `--stf-badge-radius-factor`, `--stf-card-radius-factor`, `--stf-block-radius-factor` vẫn được in ra `:root` (khối cuối snippet) nhưng trước FIX-31 không có `assign` nào, nên giá trị in ra là rỗng. Mỗi biến nay có một khối `case` đặt cạnh khối `button_radius_factor`.

| Setting | Biến Liquid → biến CSS | square | rounded | pill | Ai đọc biến |
|---|---|---|---|---|---|
| `radius_inputs` | `input_radius_factor` → `--stf-input-radius-factor` | **0** | 1 | 9999 | luật `:where(input…)` trong [base-css.md](base-css.md) |
| `radius_product_badges` | `badge_radius_factor` → `--stf-badge-radius-factor` | **0** | 1 | 9999 | `.product-card__badge` ([product-card-liquid.md](product-card-liquid.md)) |
| `radius_product_cards` | `card_radius_factor` → `--stf-card-radius-factor` | **0** | 1 | (schema không có) | media thẻ sản phẩm |
| `radius_blocks` | `block_radius_factor` → `--stf-block-radius-factor` | **0** | 1 | (schema không có) | **chưa phần tử nào** |

- **Vấn đề.** `--x: ;` (giá trị rỗng) là khai báo hợp lệ, nên `var(--x, 0)` KHÔNG rơi về dự phòng `0`. `calc(var(--stf-card-radius-factor, 0) * var(--stf-radius-md))` thành `calc( * 12px)`, không hợp lệ lúc tính giá trị, và `border-radius` về giá trị khởi đầu 0. Merchant chọn "Rounded" nhưng ảnh, badge, ô nhập luôn vuông. Lỗi không báo gì, kể cả `theme check`.
- **Giải pháp.** Cùng mẫu `case` như `button_radius_factor`; `else` = 0 để giá trị lạ cũng ra số. Pill = 9999 như nút: nhân với bán kính cơ sở ra giá trị đủ lớn để bo kín. `radius_product_cards` và `radius_blocks` chỉ có square/rounded trong `config/settings_schema.json`, nên không có nhánh `pill`.
- **Ưu.** Sửa một chỗ cho cả bốn; CSS nơi dùng (thẻ, badge) không phải sửa; mặc định (square) cho 0 nên hình không đổi (T0102-N2: 0 khác biệt). **Nhược.** Sửa vùng nền tảng (chỉ được phép trong block này). `radius_blocks` mới có biến, chưa có phần tử dùng: chọn Rounded chưa thấy gì, kiểm sau khi có block dùng (Biên bản). Ô nhập pill thành "sân vận động" trên `textarea`/`select` cao: designer cần xem (mục Câu hỏi mở của báo cáo).
- **Cách khác đã cân nhắc (Biên bản FIX-31 §0).** B: để chủ dự án tự sửa `css-variables`: được là chủ dự án giữ quyền file nền tảng; mất là thêm một vòng chờ và hai block thay vì một. Không hợp vì perf gần như không đổi và sửa gốc tại một chỗ. **Mất được chấp nhận:** agent sửa vùng nền tảng. Giữ bản `dev` làm bản đối chiếu.
- **Số đo (báo cáo FIX-31, 375 và 1440).** Thứ tự input / card / badge / block: S0 (mặc định) 0 / 0 / 0 / 0; L1 1 / 1 / 9999 / 1; L2 9999 / 1 / 1 / 1 (đúng giá trị mong đợi). Ô nhập, media thẻ = factor × 6px / × 12px, badge = factor × 6px. Kích thước byte `<style>` chưa đo riêng (biến đã in sẵn, chỉ đổi giá trị).

## 2. Số đo
Khối css-variables trên home: +131 B (render, trước/sau FR-TOKENS). Chưa có gzip riêng.

## 3. Chưa ánh xạ token-map.csv
`--stf-overlay-backdrop-filter` và `--stf-overlay-backdrop-color` (Grep token-map.csv 2026-11-29: không thấy cả hai) cần chủ dự án thêm vào `docs/design-system/token-map.csv`.

## 4. Tự kiểm tra / Checklist khi sửa phần này
1. Home mặc định (blur 12, opacity 30): `curl` trang, `<style>` trong `<head>` có `--stf-overlay-backdrop-filter: blur(12px)` và `--stf-overlay-backdrop-color: rgb(0 0 0 / 0.3)`.
2. Computed `::backdrop` của dialog mở: RGBA (0,0,0,0.3), `backdrop-filter: blur(12px)`.
3. Đọc nhánh Liquid: blur 0 cho `none`.
4. Không có `for` mới trong snippet; `shopify theme check --path .` 0 error.

## 1c. FIX-33 (2026-12-18): `grid_gap` none = `0px`

Nguồn: Biên bản chốt `docs/plans/settings-audit-fixes.md` §0 (dòng 5); báo cáo `docs/reports/settings-audit-fixes.md`. Quyền sửa file chỉ cho một dòng này. Mục THÊM, không đổi số mục cũ.

**Vấn đề:** nhánh `when 'none'` gán `grid_gap = '0'`. `--stf-product-grid-gap: 0` trong `calc()` cùng độ dài (placeholder của product-recommendations) là **không hợp lệ**: khai báo vô hiệu, placeholder mất chiều cao, CLS 0,25–0,83 ở gap none.

**Giải pháp:** `assign grid_gap = '0px'`.

| | |
|---|---|
| Ưu | Sửa gốc: mọi `calc` dùng biến hưởng; không đổi nơi đọc |
| Nhược | Chạm file nền tảng. `--stf-product-grid-border-width` (dòng sau) vẫn dùng `0` trần ở nhánh khác none: an toàn vì Grep không thấy nơi nào đọc nó |
| Cách khác | Vá từng nơi dùng `calc`: xem [product-recommendations-liquid.md](product-recommendations-liquid.md) mục 11 |

**Đo (báo cáo):** vòng 1 trước sửa KHÔNG ĐẠT (CLS 0,25–0,83); sau sửa product 375 = 0, 1440 = 0,0117 (mốc 0,0118); collection 0.

**Kiểm:** đặt `listing_column_gap` none, xem nguồn trang tìm `--stf-product-grid-gap: 0px`.

Cập nhật tài liệu này khi: đổi 2 biến trên, đổi setting overlay, hoặc có tài liệu phủ toàn file.
