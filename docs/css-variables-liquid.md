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

## 2. Số đo
Khối css-variables trên home: +131 B (render, trước/sau FR-TOKENS). Chưa có gzip riêng.

## 3. Chưa ánh xạ token-map.csv
`--stf-overlay-backdrop-filter` và `--stf-overlay-backdrop-color` (Grep token-map.csv 2026-11-29: không thấy cả hai) cần chủ dự án thêm vào `docs/design-system/token-map.csv`.

## 4. Tự kiểm tra / Checklist khi sửa phần này
1. Home mặc định (blur 12, opacity 30): `curl` trang, `<style>` trong `<head>` có `--stf-overlay-backdrop-filter: blur(12px)` và `--stf-overlay-backdrop-color: rgb(0 0 0 / 0.3)`.
2. Computed `::backdrop` của dialog mở: RGBA (0,0,0,0.3), `backdrop-filter: blur(12px)`.
3. Đọc nhánh Liquid: blur 0 cho `none`.
4. Không có `for` mới trong snippet; `shopify theme check --path .` 0 error.

Cập nhật tài liệu này khi: đổi 2 biến trên, đổi setting overlay, hoặc có tài liệu phủ toàn file.
