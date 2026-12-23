# base.css — lý do, giải pháp, ưu nhược điểm (phần token FR-TOKENS)

File: `assets/base.css`
Liên quan: [css-variables-liquid.md](css-variables-liquid.md) · [overlay-dialog-liquid.md](overlay-dialog-liquid.md) · [carousel-liquid.md](carousel-liquid.md) · [foundation-requests.md](foundation-requests.md) · [impact-map.md](impact-map.md) · [site-header-liquid.md](site-header-liquid.md) · kế hoạch `docs/tasks/fr-tokens.md`, `docs/tasks/fr-sh.md`

**Tài liệu CHƯA phủ toàn file.** `base.css` là file của chủ dự án, viết tay; tài liệu này chỉ ghi 6 token trong base.css (cộng 2 biến ở css-variables, 8 tên chưa ánh xạ) mà FR-TOKENS thêm (2026-11-29), cộng phần FR-SH thêm (2026-11-30): 4 token `--stf-z-*`, luật `.skip-link` và luật wrapper header (mục 2.4). Nó là tầng 1 (tĩnh, toàn theme), nạp bằng `<link>` ở `<head>` mọi trang; `snippets/overlay-dialog.liquid`, `snippets/carousel.liquid` đọc các token FR-TOKENS bằng `var()`, `layout/theme.liquid` và `sections/site-header.liquid` dùng phần FR-SH.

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

| `--stf-z-header` | `100` | 5 Màu toàn cục cố định (sau `--stf-color-divider`, nhóm "Thang z-index") | `base.css`: `.shopify-section:has(> site-header)` | FR-SH-1 (ĐÃ ÁP @443a633) |
| `--stf-z-dropdown` | `200` | như trên | **Chưa nơi nào dùng** (Grep 2026-12-01; dành cho mega menu) | FR-SH-1 |
| `--stf-z-overlay` | `300` | như trên | **Chưa nơi nào dùng** (dialog ở top layer không cần z-index) | FR-SH-1 |
| `--stf-z-skip` | `400` | như trên | `base.css`: `.skip-link` | FR-SH-1 |

(Bảng có 11 token trong base.css kể cả `--stf-color-divider` và 4 token `--stf-z-*` thêm sau FR-TOKENS; token thứ 7 của FR-TOKENS nằm ở css-variables, xem [css-variables-liquid.md](css-variables-liquid.md).) Thang z-index: header 100 < dropdown 200 < overlay 300 < skip link 400 (nằm trong `:root`, ngay sau `--stf-color-divider`).

## 2. Các quyết định (người dùng chốt 2026-11-29)
### 2.1 Tên chung `--stf-duration-base` / `--stf-ease-out`
**Vấn đề.** Đề xuất ban đầu FR-OD-1 là token riêng của overlay (`--stf-overlay-duration`, `--stf-overlay-ease`). **Giải pháp.** Đổi thành tên chung để block khác dùng lại. **Ưu.** Một nguồn chuyển động cho toàn theme. **Nhược.** Đổi giá trị là ảnh hưởng mọi nơi dùng (hiện chỉ overlay-dialog). **Lý do (người dùng xác nhận 2026-11-29):** mọi chuyển động của theme dùng chung hai token này, không riêng dialog; vì vậy tên không mang tiền tố `overlay`.

### 2.2 Màu on-media/scrim ở mục 5, ngoài color scheme
**Vấn đề.** Nút/chấm hero nằm trên ảnh, nền không đổi theo scheme sáng/tối. **Giải pháp.** Đặt ở mục 5 "Màu toàn cục cố định" (không `light-dark()`, không trong khối scheme). **Ưu.** Tương phản độc lập scheme (chấm thường 3.53:1, hiện tại 5.31:1, đo không đổi). **Nhược.** Merchant không đổi được bằng Theme settings. **Cách khác:** mục 1 (token gốc, như FR-CAR-2 ban đầu ghi): không chọn, vì đây là màu có ngữ nghĩa, không phải thang số.

### 2.3 `--stf-size-600` = 600 px, khác biến Figma
**Bẫy:** biến Figma `size-600` = 24 px (code là `--stf-size-24`). Theo quy ước code (số = px, như `--stf-size-576: 36rem`) thì `--stf-size-600: 37.5rem` đúng. Khi đối chiếu Figma với code **đừng ghép theo tên**. Có ghi chú ngay trong base.css. **Lưu ý:** 600 px do người làm ước lượng từ ảnh; cần designer xác nhận (spec overlay-dialog Q2).

### 2.4 FR-SH: thang z-index, skip link, wrapper header (người dùng cho agent áp 2026-11-30)
**Vấn đề.** Skip link và z-index của header từng nằm trong `{% stylesheet %}` của `site-header.liquid` kèm chú thích `MOVE→base.css`. Skip link cần style ở MỌI trang (markup ở `layout/theme.liquid`), nhưng bundle section chỉ có khi trang có header; gỡ header thì chữ "Skip to content" lộ ra không style.
**Giải pháp.** Chuyển hẳn vào base.css (tầng 1):
```css
.skip-link {
  position: fixed;
  inset: 0 auto auto 0;
  z-index: var(--stf-z-skip);
  padding: var(--stf-size-12) var(--stf-size-16);
  color: var(--stf-scheme-text);
  background-color: var(--stf-scheme-bg);
  transform: translateY(-100%);
}
.skip-link:focus-visible { transform: none; }

.shopify-section:has(> site-header) {
  position: relative;
  z-index: var(--stf-z-header);
}
```
Vị trí: `.skip-link` ngay sau `.visually-hidden`; wrapper header ngay sau `.skip-link:focus-visible`, trước mục 8 "Kiểu chữ". Fallback `var(--stf-z-header, 100)` đã bỏ vì token luôn có ở `:root`.
**Ưu.** Skip link có style ở mọi trang; một nguồn cho thang z-index (mega menu, drawer dùng lại). **Nhược.** `base.css` nạp mọi trang nên +415 B min (mục 4); wrapper dùng `:has()` (đã dùng sẵn ở section). Tên `--stf-z-*` chưa ánh xạ token-map (mục 3).
**Bẫy.** Luật sticky `.shopify-section:has(> site-header[data-sticky])` trong section (đặc hiệu cao hơn) vẫn thắng `position: relative`; kiểm computed `position` = `sticky` khi bật sticky. Skip link `position: fixed` + `transform` nên không chiếm chỗ và không gây CLS. **`.skip-link` chỉ hiện khi `:focus-visible`**: chuột/cảm ứng không thấy, đúng chủ ý.
**Cách khác đã cân nhắc.** Giữ ở section kèm `MOVE→` (hiện trạng cũ): loại vì skip link mất style khi gỡ header và vì chủ dự án muốn thang z-index dùng chung.

### 2.5 `html { scrollbar-gutter: stable }` (FR-NP-2, PRD-10, người dùng chọn "B" 2026-12-03)
Luật nằm trong khối `html` cùng `text-size-adjust` (mục reset).
- **Vấn đề.** `snippets/overlay-dialog.liquid` khóa cuộn bằng `overflow: hidden`, thanh cuộn biến mất và trang dịch ngang 15 px (Chromium Windows). Drawer do khách bấm không tính CLS (`hadRecentInput`), nhưng newsletter-popup TỰ MỞ nên tính: CLS 0,007 (1440) / 0,011 (375).
- **Giải pháp.** `scrollbar-gutter: stable` ở `html`: chỗ thanh cuộn luôn được giữ. Sau khi áp, đo CLS 0 ở 18/18 lượt; cart/search drawer mở/đóng CLS 0, logo không dịch (T04-P1). Luật thừa trong snippet đã gỡ ([overlay-dialog-liquid.md](overlay-dialog-liquid.md) 4.2b).
- **Ưu.** Sửa tận gốc cho mọi dialog; không cần JS. **Nhược / bẫy (R4: mọi trang).** Trên thanh cuộn cổ điển, trang ngắn không cuộn (ví dụ 404) ở 1440 có **dải trống 15 px bên phải**, lệch với nền full-bleed; người dùng đã chấp nhận. Không ảnh hưởng thanh cuộn overlay (macOS, di động). Header sticky: chưa xác minh riêng sau thay đổi này (xem [impact-map.md](impact-map.md)).
- **Cách khác.** (a) Chỉ gutter khi modal mở (hiện trạng cũ): loại vì popup tự mở gây CLS.- **Chủ dự án:** base.css là file nền tảng của bạn; luật này do agent áp theo cho phép 2026-12-03. Giữ bản `dev` làm bản đối chiếu nếu bạn muốn gỡ.
- Số byte base.css sau FR-NP-2: **chưa đo lại** (thêm một khai báo ~28 B raw).

### 2.6 FIX-31 (2026-12-18): một luật bo góc cho ô nhập (người dùng "ok" phương án A; quyền sửa base.css chỉ cho block này)
Luật nằm ngay sau khối `input, textarea, select` (màu chữ và nền ô nhập):
```css
:where(input:not([type=checkbox], [type=radio], [type=range], [type=hidden]), select, textarea) {
  border-radius: calc(var(--stf-input-radius-factor, 0) * var(--stf-button-r));
}
```
- **Vấn đề.** Setting `radius_inputs` không có tác dụng: biến `--stf-input-radius-factor` rỗng ([css-variables-liquid.md](css-variables-liquid.md) mục 1b), và chỉ `newsletter-form` tự đọc nó. Mỗi ô nhập khác (bộ lọc, số lượng, ghi chú giỏ, ô tìm) tự quyết bo góc hoặc không bo.
- **Giải pháp.** Một luật tầng 1 cho mọi ô nhập chữ, `select`, `textarea`. Bán kính = hệ số × `--stf-button-r` (ô nhập bo theo nút): Square 0, Rounded 1 × `--stf-button-r`, Pill 9999 × `--stf-button-r`. Mẫu `:where()` cho **độ đặc hiệu 0**: mọi selector một class của snippet vẫn thắng nếu cần ghi đè, không cần `!important` (CLAUDE.md §3). Fallback `0` trong `var()` chỉ áp khi biến chưa khai (hiện luôn có giá trị, vì css-variables nay `assign` đủ).
- **Loại trừ.** `checkbox`, `radio`, `range`, `hidden` không bo (hộp tick, thanh trượt, ẩn). **Bẫy:** các type khác như `submit`, `button`, `file`, `color` cũng khớp selector; chưa khảo sát theme có dùng chúng không.
- **Ưu.** Một chỗ thay 7 snippet (Biên bản: facet-filters, quantity-input, product-form, localization-form, cart-drawer, main-collection, newsletter-form); thêm ô nhập mới tự theo setting. **Nhược.** R4: mọi trang có ô nhập; **một snippet đặt `border-radius` riêng cùng độ đặc hiệu trở lên sẽ đè và setting không còn tác dụng ở đó** (không báo lỗi). Pill trên `textarea` và `select` cao ra hình "sân vận động": designer cần xem.
- **Cách khác đã cân nhắc (Biên bản FIX-31 §0).**

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): một luật `:where()` trong base.css | 1 chỗ, +185 B | sửa vùng nền tảng | Có |
| B: từng snippet tự đọc `--stf-input-radius-factor` | không động base.css | lặp khoảng 7 file (§0.5 luật 4) | Không |

- **Số đo (T0102-P1, T0102-A1/A2).** base.css raw (file nguồn, chưa minify, `wc -c`) 20.998 B → **21.183 B (+185 B)**, trần ước tính ≤ +200 B (bảng 4 đo minified, không so trực tiếp). Computed ở 375 và 1440: ô nhập (select bộ lọc, ô giá, số lượng, newsletter, ghi chú giỏ, ô tìm, ô tìm quốc gia) = factor × 6px; mặc định Square cho 0 px. axe 0 vi phạm ở Rounded và Pill (5 trang × 375/1440); focus ring 2 px theo bo góc, tương phản 18,88:1; forced-colors giữ viền. Lighthouse BLOCK=theme: `/` mobile 93, desktop 93; `/collections/all` mobile 93, desktop 94; A11y 100.
- **Chủ dự án:** luật này do agent áp theo cho phép 2026-12-18. Giữ bản `dev` làm bản đối chiếu. Snippet đã bỏ luật riêng: [newsletter-form-liquid.md](newsletter-form-liquid.md) mục 5, [localization-form-liquid.md](localization-form-liquid.md) mục 6.

### 2.7 FIX-41 (2026-12-23): iPhone không tự phóng to khi chạm ô nhập (người dùng "ok" cách A; quyền sửa base.css chỉ cho luật này)
```css
@supports (-webkit-touch-callout: none) {
  :is(input, textarea, select):not([hidden]) {
    font-size: max(1em, 1rem);
  }
}
```
- **Vấn đề.** Safari trên iOS phóng to cả trang khi ô được focus có chữ dưới 16px. Luật cũ dùng selector theo thẻ (`input, textarea, select`, độ đặc hiệu 0,0,1) nên **thua một class** như `.body-sm`; ô mang class đó vẫn còn 12px ở mobile.
- **Giải pháp.** `:is(input, textarea, select):not([hidden])` có độ đặc hiệu 0,1,1: `:is()` góp 0,0,1 (một thẻ), `:not([hidden])` góp 0,1,0 (một thuộc tính). Nên nó thắng mọi selector một class (0,1,0) mà không cần `!important`. `max(1em, 1rem)` nghĩa là ít nhất 16px; ô vốn to hơn thì giữ cỡ của nó.
- **Ưu.** Một chỗ cho mọi ô, ô mới tự được bảo vệ. `@supports (-webkit-touch-callout: none)` chỉ khớp iOS/iPadOS, nên Android và máy tính không đổi.
- **Nhược.** Trên iPhone và iPad, chữ trong ô thành 16px, to hơn chữ xung quanh (đã chấp nhận). Selector 0,1,1 cũng đè các quy tắc một class đặt `font-size` cho ô nhập trên iOS (không báo lỗi). Ô số lượng phải nới rộng, xem [quantity-input-liquid.md](quantity-input-liquid.md). R4: mọi trang.
- **Cách khác đã cân nhắc** (Biên bản `docs/plans/fix-ios-input-zoom.md`):

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): tăng độ đặc hiệu luật trong base.css | một chỗ | chữ ô nhập 16px trên iOS | Có |
| B: lặp luật ở từng file | không động base.css | lặp ở bốn file, ô mới dễ quên | Không |
| C: khóa phóng to toàn trang (`maximum-scale`, `user-scalable`) | hết phóng to | chặn người mắt kém phóng to, hỏng A11y | Không |

- **Kiểm chứng.** Đo trên Chromium giả lập luật iOS (đổi điều kiện `@supports` thành `@media all`, `tools/qa/ios-input-font.cjs`). **CHƯA thử trên iPhone thật** (chờ người dùng). Ô người nhận thẻ quà tặng (`product-form`) chưa đo.
- **Số đo.** base.css 15.243 B min / 3.304 B gzip → **15.262 B min / 3.309 B gzip** (+19 / +5 B; số do lead cung cấp).

## 3. Chưa ánh xạ token-map.csv
Cần chủ dự án thêm 4 tên `--stf-z-header`, `--stf-z-dropdown`, `--stf-z-overlay`, `--stf-z-skip` (FR-SH-1; Grep 2026-11-30 không thấy trong token-map) và: `--stf-size-600`, `--stf-opacity-50`, `--stf-duration-base`, `--stf-ease-out`, `--stf-color-on-media`, `--stf-color-scrim`, `--stf-color-divider` (FR-AB-2, cũng chưa có trong token-map), `--stf-overlay-backdrop-filter` (token thứ 7, css-variables). `--stf-overlay-backdrop-color` cũng không có trong token-map (Grep 2026-11-29), nên danh sách thực tế là 8 tên (kế hoạch ghi 7), cộng 4 tên `--stf-z-*` = 12 tên chưa ánh xạ.

## 4. Số đo (FR-TOKENS)
| Hạng mục | Trước | Sau | Điều kiện |
|---|---|---|---|
| base.css minified | 14.369 B | 14.558 B (+189) | esbuild minify |
| base.css gzip | 3.000 B | 3.078 B | như trên |
| Computed style | 246 giá trị | giống hệt | `tools/qa/token-computed.cjs` |
| Tương phản chấm hero | 3.53 / 5.31 | 3.53 / 5.31 | `tools/qa/contrast-carousel-dots-c1.cjs` |

Sau FR-AB-2: base.css minified **14.587 B** (+29 B so với 14.558 B; số từ commit f158e6b, gzip chưa đo lại).
Sau FR-SH (đo lại 2026-12-01, `esbuild` minify trên bản hiện tại): **15.002 B min / 3.220 B gzip** (+415 B so với 14.587). Mục tiêu mềm CLAUDE.md "15 KB minified": **vượt 15.000 B đúng 2 B**, nhưng chưa tới 15 KiB (15.360 B). Cách hiểu "15 KB" (1.000 hay 1.024) chưa được chủ dự án xác nhận; theo CLAUDE.md mục 3 phải báo lead, không tự cắt. Báo cáo kế hoạch FR-SH ghi cùng số 15.002.

## 5. Tự kiểm tra / Checklist khi sửa phần này
1. Grep từng tên trong bảng mục 1: đúng 1 khai báo trong `assets/base.css`.
2. `base.css` minified ≈ 15.262 B và gzip ≈ 3.309 B (sau FIX-41, 2026-12-23); lệch nhiều thì có thay đổi mới chưa ghi ở đây.
2b. Tab đầu tiên ở `/`: "Skip to content" hiện ở góc trên trái, `z-index` computed 400; trên trang không có header (fixture) vẫn có style; wrapper header computed `z-index` 100, `position` `sticky` khi bật sticky.
3. Mở `?view=qa-overlay-dialog`, drawer ở 1440px: rộng 600 px; transition 0.3s.
4. Mở `?view=qa-carousel` hero: nút trắng `rgb(255,255,255)`, nền `rgba(0,0,0,0.7)`, chấm thường opacity 0.5.
5. `shopify theme check --path .`: 0 error.
6. (FR-NP-2) Computed `html` `scrollbar-gutter` = `stable` ở mọi trang. Trang ngắn/404 ở 1440 (Chromium Windows, thanh cuộn cổ điển): dải 15 px bên phải, dự kiến. `/` mở popup: CLS = 0.
7. (FIX-31) base.css raw = 21.196 B (`wc -c`, đo 2026-12-23; ngay sau FIX-31 là 21.183 B). Square (mặc định): computed `border-radius` của ô nhập = 0px; Rounded: 6px; Pill: 9999 × 6px (cắt theo kích thước ô). Checkbox/radio luôn 0 theo luật này.
8. (FIX-41) `node qa/ios-input-font.cjs n1` (từ `tools/`): mọi ô nhập của theme ≥ 16px khi giả lập luật iOS; `n3` (không giả lập, 375 và 1440): lệch 0px so với base.css ở git HEAD.

Cập nhật tài liệu này khi: đổi `scrollbar-gutter` ở `html` (FR-NP-2), đổi tên/giá trị 11 token trên, đổi `.skip-link` hoặc wrapper header, dùng `--stf-z-dropdown`/`--stf-z-overlay` lần đầu, đổi luật bo góc ô nhập (mục 2.6), đổi luật cỡ chữ iOS (mục 2.7), token-map.csv được thêm các tên, hoặc có tài liệu phủ toàn file.
