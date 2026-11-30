# base.css — lý do, giải pháp, ưu nhược điểm (phần token FR-TOKENS)

File: `assets/base.css`
Liên quan: [css-variables-liquid.md](css-variables-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [foundation-requests.md](foundation-requests.md) · [impact-map.md](impact-map.md) · kế hoạch `docs/tasks/fr-tokens.md`

**Tài liệu CHƯA phủ toàn file.** `base.css` là file của chủ dự án, viết tay; tài liệu này chỉ ghi 6 token trong base.css (cộng 2 biến ở css-variables, 8 tên chưa ánh xạ) mà FR-TOKENS thêm (2026-11-29). Nó là tầng 1 (tĩnh, toàn theme), nạp bằng `<link>` ở `<head>` mọi trang; `snippets/overlay-dialog.liquid` và `snippets/carousel.liquid` đọc các token này bằng `var()`.

## 0. Trước khi sửa tay
- Nguồn sự thật: chính `assets/base.css`; lý do từng token nằm ở [foundation-requests.md](foundation-requests.md) (FR-OD-1, 2 phần tên, 4, FR-CAR-1, 2).
- Không có generator ghi đè file này. Mọi token dưới đây khai trong `:root` có sẵn.
- **7 tên chưa có trong `docs/design-system/token-map.csv`** (xem mục 3): chủ dự án cần thêm vào bảng, agent không tự sửa CSV.

## 1. Bảng token đã thêm
| Token | Giá trị | Mục trong base.css | Nơi dùng (Grep) | Lý do |
|---|---|---|---|---|
| `--stf-size-600` | `37.5rem` | 1 Token gốc, cạnh `--stf-size-576` | `overlay-dialog.liquid`: `width: min(var(--stf-size-600),100%)` (drawer ≥ 48em) | FR-OD-4: rộng drawer chưa có token |
| `--stf-opacity-50` | `0.5` | 1 Token gốc, nhóm "Opacity" mới | `carousel.liquid`: `opacity` của `::before` chấm thường | FR-CAR-1 |
| `--stf-duration-base` | `0.3s` | 2 Token theme, nhóm "Motion" (cuối khối) | `overlay-dialog.liquid`: `--stf-od-motion` | FR-OD-1 |
| `--stf-ease-out` | `cubic-bezier(0.32, 0.72, 0, 1)` | như trên | `overlay-dialog.liquid`: `--stf-od-motion` | FR-OD-1 |
| `--stf-color-on-media` | `rgb(255 255 255)` | 5 Màu toàn cục cố định | `carousel.liquid`: `--stf-carousel-fg` (`.carousel--hero`) | FR-CAR-2 |
| `--stf-color-scrim` | `rgb(0 0 0 / 0.7)` | 5 | `carousel.liquid`: `--stf-carousel-dim` | FR-CAR-2 |
| `--stf-color-divider` | `#ebebeb` | 5 Màu toàn cục cố định (cuối khối) | `sections/announcement-bar.liquid`: `border-top` giữa các mục modal (Grep 2026-11-30; không nơi dùng khác) | FR-AB-2 (ĐÃ ÁP, @f158e6b). Không đổi theo scheme; đường kẻ trang trí, 1.19:1 với trắng |

(Bảng có 7 token trong base.css kể cả `--stf-color-divider` thêm sau FR-TOKENS; token thứ 7 nằm ở css-variables, xem [css-variables-liquid.md](css-variables-liquid.md).)

## 2. Các quyết định (người dùng chốt 2026-11-29)
### 2.1 Tên chung `--stf-duration-base` / `--stf-ease-out`
**Vấn đề.** Đề xuất ban đầu FR-OD-1 là token riêng của overlay (`--stf-overlay-duration`, `--stf-overlay-ease`). **Giải pháp.** Đổi thành tên chung để block khác dùng lại. **Ưu.** Một nguồn chuyển động cho toàn theme. **Nhược.** Đổi giá trị là ảnh hưởng mọi nơi dùng (hiện chỉ overlay-dialog). **Lý do (người dùng xác nhận 2026-11-29):** mọi chuyển động của theme dùng chung hai token này, không riêng dialog; vì vậy tên không mang tiền tố `overlay`.

### 2.2 Màu on-media/scrim ở mục 5, ngoài color scheme
**Vấn đề.** Nút/chấm hero nằm trên ảnh, nền không đổi theo scheme sáng/tối. **Giải pháp.** Đặt ở mục 5 "Màu toàn cục cố định" (không `light-dark()`, không trong khối scheme). **Ưu.** Tương phản độc lập scheme (chấm thường 3.53:1, hiện tại 5.31:1, đo không đổi). **Nhược.** Merchant không đổi được bằng Theme settings. **Cách khác:** mục 1 (token gốc, như FR-CAR-2 ban đầu ghi): không chọn, vì đây là màu có ngữ nghĩa, không phải thang số.

### 2.3 `--stf-size-600` = 600 px, khác biến Figma
**Bẫy:** biến Figma `size-600` = 24 px (code là `--stf-size-24`). Theo quy ước code (số = px, như `--stf-size-576: 36rem`) thì `--stf-size-600: 37.5rem` đúng. Khi đối chiếu Figma với code **đừng ghép theo tên**. Có ghi chú ngay trong base.css. **Lưu ý:** 600 px do người làm ước lượng từ ảnh; cần designer xác nhận (spec overlay-dialog Q2).

## 3. Chưa ánh xạ token-map.csv
Cần chủ dự án thêm: `--stf-size-600`, `--stf-opacity-50`, `--stf-duration-base`, `--stf-ease-out`, `--stf-color-on-media`, `--stf-color-scrim`, `--stf-color-divider` (FR-AB-2, cũng chưa có trong token-map), `--stf-overlay-backdrop-filter` (token thứ 7, css-variables). `--stf-overlay-backdrop-color` cũng không có trong token-map (Grep 2026-11-29), nên danh sách thực tế là 8 tên; kế hoạch ghi 7.

## 4. Số đo (FR-TOKENS)
| Hạng mục | Trước | Sau | Điều kiện |
|---|---|---|---|
| base.css minified | 14.369 B | 14.558 B (+189) | esbuild minify |
| base.css gzip | 3.000 B | 3.078 B | như trên |
| Computed style | 246 giá trị | giống hệt | `tools/qa/token-computed.cjs` |
| Tương phản chấm hero | 3.53 / 5.31 | 3.53 / 5.31 | `tools/qa/contrast-carousel-dots-c1.cjs` |

Sau FR-AB-2: base.css minified **14.587 B** (+29 B so với 14.558 B; số từ commit f158e6b, gzip chưa đo lại). Mục tiêu mềm 15 KB minified: còn dư ~413 B.

## 5. Tự kiểm tra / Checklist khi sửa phần này
1. Grep từng tên trong bảng mục 1: đúng 1 khai báo trong `assets/base.css`.
2. `base.css` minified ≈ 14.587 B (±) và gzip ≈ 3.078 B (gzip chưa đo lại sau FR-AB-2); lệch nhiều thì có thay đổi ngoài FR-TOKENS.
3. Mở `?view=qa-overlay-dialog`, drawer ở 1440px: rộng 600 px; transition 0.3s.
4. Mở `?view=qa-carousel` hero: nút trắng `rgb(255,255,255)`, nền `rgba(0,0,0,0.7)`, chấm thường opacity 0.5.
5. `shopify theme check --path .`: 0 error.

Cập nhật tài liệu này khi: đổi tên/giá trị 7 token trên, token-map.csv được thêm các tên, hoặc có tài liệu phủ toàn file.
