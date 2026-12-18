# settings-wiring — kế hoạch task (FIX-31)
Nguồn: `docs/plans/settings-wiring.md` (Biên bản 12-18, AC-1..7); không có spec Figma (nguồn setting: `docs/design-system/theme-settings.csv`). 2026-12-18, task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ. 12.2: (1) không JS đạt · (2) sửa file dùng chung TRƯỢT · (3) 0 setting/trạng thái mới đạt · (4) không ảnh LCP đạt · (5) không dữ liệu động đạt.
**Rủi ro perf:** (a) ảnh LCP: không (favicon không preload) · (b) JS lúc tải: không (kế hoạch §7) · (c) xê dịch: không (bo góc tĩnh, icon in ở máy chủ) · (d) file nạp mọi trang: CÓ (`base.css`, `css-variables`, `theme.liquid`) → perf-auditor: có (T06). **Hiệu ứng:** không có hiệu ứng mới.
| Task | Agent | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|
| B0 đo trước | functional-qa | 0,25 ngày | theme dev chạy | không |
| t01-02 | liquid-builder → css-builder | 0,5 ngày + đợt editor 0,25 | B0 | `fix/FIX-31-settings-wiring-t01-02` |
| 06 | perf-auditor | 0,25 ngày | lượt R | không (trừ khi tối ưu) |
N/A: **03** không JS (§7 kế hoạch) · **04** không trạng thái mới · **05** không chuỗi mới (§2) · **07** AC-6 đo trong t01-02 (A1, A2); tên truy cập không đổi, không cần NVDA/VO. Ước tính ban đầu, chưa hiệu chỉnh. Không phụ thuộc block chưa merge.

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| Tách T01/T02 | nhánh một builder | 2 đợt editor (~10 lượt) | kém |
| Gộp t01-02 | 4+1 lượt cho cả hai; < 1 ngày | nhánh có 2 builder | tốt |
| Icon `case` 13 `when` | dễ đọc | Complexity 123 → ~136 | trái yêu cầu |
| Icon chuỗi filter | 0 quyết định | dựa tập option cố định | tốt |
Đề xuất: gộp + chuỗi filter; bù kém hiển nhiên bằng `{% comment %}` và N5. Baseline `theme check` `dev` 12-18: 0 error, 6 cảnh báo, `product-card` LiquidComplexity 123.

## 1. AC của block → AC task
| AC block | AC task |
|---|---|
| AC-1 | T0102-N1 |
| AC-2 | B0-N1, T0102-N2 |
| AC-3 | T0102-N3 |
| AC-4 | B0-N2, T0102-N4, T0102-N5 |
| AC-5 | T0102-P1, T06-P1, T06-P2 |
| AC-6 | T0102-A1, T0102-A2 |
| AC-7 | T0102-N2, T0102-R1 |

## 2. Thứ tự và lượt editor
B0 → code t01-02 → code-reviewer → đợt editor S0, L1–L4, R → cổng → snapshot → T06 → C1/C2 → merge.
Trước L1 lead nhắc người dùng ghi giá trị hiện tại 7 setting (`settings_data.json` chỉ có `radius_buttons` = rounded). Mỗi lượt: người dùng lưu → lead probe → người kiểm đo (một agent mỗi lúc, §13).
| Lượt | Người dùng đặt | Đo |
|---|---|---|
| S0 | không đổi (mặc định) | N1 biến, N2, N3, N4 |
| L1 | Inputs radius Rounded · Product cards Rounded · Product badges Pill · Blocks Rounded · Quick add icon Plus · Quick view icon Magnifier · Favicon: ảnh PNG vuông ≥ 32 px | N1, N2, N3, N4, A1, A2 |
| L2 | Inputs Pill · Badges Rounded · Quick add Basket minimal · Quick view Eye | N1, N2, N4, A1, A2 |
| L3 | Quick add Tote bag minimal | N4 |
| L4 | Quick add Basket classic | N4 |
| R | về bản ghi trước L1 (4 radius Square, Quick add "Same as header icon", Quick view Expand, xóa favicon) | N2, N3, T06 |
Option quick add còn lại (Cart, Bag modern/classic, Tote bag circle/modern) chứng minh bằng đọc code (N5).

## 3. Chi tiết từng task

### B0 — đo trước khi sửa
- **Mục tiêu:** chụp hiện trạng mặc định để so AC-2/AC-4. **Agent:** functional-qa · 0,25 ngày. **Đầu vào:** `dev` @8635d0c.
- **Làm:** viết `tools/qa/settings-wiring-measure.cjs <outDir> <tag>` (dùng `preview.cjs`, `settle`), dùng lại mọi lượt; nộp dòng README cho lead. **KHÔNG làm:** sửa file theme, `config/*`.
- **Phần tử (375, 1440):** `/collections/all`: `.facet-filters__select`, `__price-input`, `__input` (checkbox), `.main-collection__size-input` (radio), `.product-card__media`, `__badge`, `__icon--add`, `__icon--quick-view` · `/products/heeled-sandals`: `.quantity-input__field`, `.product-form__variant-select`, `.button` đầu · `/`: `.newsletter-form__input` · `/search?q=a`: `input[type=search]` main-search · `/cart` (giỏ ≥ 1 dòng, `CART_VARIANT_IDS`): `.cart-note__field`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-B0-N1 | N | Có `border-radius` computed 4 góc của MỌI phần tử trên, kèm `--stf-button-r`, `--stf-radius-md`, `--stf-radius-xs` và 4 `--stf-*-radius-factor` ở `:root` | script, tag `b0`; phần tử vắng ghi lý do. Không tính: section `qa-*` | functional-qa | `docs/reports/settings-wiring-b0/b0.json` | AC-2 |
| AC-B0-N2 | N | Ghi SVG 2 nút icon thẻ đầu `/collections/all` 1440: chuỗi `d` các `path` (bỏ khoảng trắng) khớp file `assets/*.svg` nào; `aria-label`; số `link[rel~=icon]` ở `/` | so nội dung từng `assets/*.svg`; kỳ vọng `plus`/`zoom-in`, 0 icon | functional-qa | `b0.json` | AC-4 |
| AC-B0-R1 | R | Không đổi file theme | `git status --porcelain` trước = sau | functional-qa | log | DoD |
P, A: không áp dụng (chỉ đo). **Đầu ra:** `b0.json`, script.

### Task.01-02 — Liquid + style (gộp)
- **Mục tiêu:** 7 setting có tác dụng. **Agent:** liquid-builder (3 file Liquid) rồi css-builder (2 file CSS) · 0,5 ngày. **Đầu vào:** B0, kế hoạch §2, §5, §6, §6b.
- **Làm:** (1) `css-variables`: gán 4 `*_radius_factor` bằng `case` như `radius_buttons` (:44-52), không đổi dòng in :268-272; (2) `theme.liquid`: `<link rel="icon" type="image/png">` sau meta viewport khi `settings.favicon != blank`; (3) `product-card`: 2 tên icon trong `{% liquid %}` có sẵn (gần :111-123) bằng chuỗi filter, truyền vào `render 'icon'` :452, :463; (4) `base.css`: một luật `:where()` theo §6; (5) bỏ `border-radius` `.newsletter-form__input` :141.
- **KHÔNG làm:** `config/*`, `icon.liquid`, SVG, markup nút (class, `data-quick-view`, `aria-label`), `radius_buttons`, 6 file chỉ-soát (kế hoạch §2).
- **File được phép sửa:** `snippets/css-variables.liquid`, `layout/theme.liquid`, `snippets/product-card.liquid`, `assets/base.css`, `snippets/newsletter-form.liquid`, `snippets/localization-form.liquid` (chỉ xóa `border-radius` :368, người dùng chọn B 12-18), `docs/plans/settings-wiring.md`, `docs/tasks/settings-wiring.md`.
- **LƯU Ý:**
  1. Biến đang rỗng (`--x: ;`): `var(--x, 1)` không lấy fallback, `calc` hỏng → bo góc 0; square sau sửa cũng 0 (AC-2).
  2. base.css: loại `[type=checkbox]`, `[type=radio]`, `[type=range]`; đặc hiệu 0 bằng `:where()`, không `!important` (kế hoạch §6). Reset :351-390 chưa có `border-radius` ô nhập (Grep 12-18); đặt cạnh khối `input, textarea, select` :375.
  3. Bỏ luật newsletter SAU khi có luật base: class thắng `:where`, còn để thì L1/L2 đo ra công thức của snippet (fallback 1, không phải 0). Không chú thích trong `{% stylesheet %}` (§3, FIX-12).
  4. Chuỗi filter: `remove_first: 'icon-'` rồi `replace` 'header'→'cart', 'basket-minimal'→'basket', 'basket-classic'→'basket-modern', 'tote-bag-minimal'→'cart'; quick view 'expand'→'zoom-in', 'magnifier'→'search', 'eye'→'zoom-in'. Lý do + NỢ trong `{% comment %}`; sửa mô tả :9-11 ("+" submit).
  5. Quick add mặc định `+` → giỏ hàng là đúng (Biên bản mục 0). `image_url` cần `width` hoặc `height`, không phóng to quá ảnh gốc (Shopify Dev MCP, filter `image_url`); favicon không `preload`.
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T0102-N1 | N | 4 biến factor ở `:root` (input, card, badge, block): S0 `0,0,0,0`, L1 `1,1,9999,1`, L2 `9999,1,1,1` (cards và blocks chỉ có Square/Rounded trong schema: không có Pill; L2 giữ Rounded từ L1), 0 rỗng; ở L1/L2 `border-radius` mỗi góc của 7 ô nhập B0 (email, number ×2, select ×1 = `.facet-filters__select` đo computed khi drawer đóng, search, textarea; B0 12-18: `.product-form__variant-select` vắng trên heeled-sandals — trang dùng radio) = factor_input × `--stf-button-r`, media = factor_card × `--stf-radius-md`, badge = factor_badge × `--stf-radius-xs` | `settings-wiring-measure.cjs` tag `s0/l1/l2`, 375 và 1440, px cùng viewport, sai số ≤ 0,5 px. Không tính: checkbox, radio, nút (N2) | functional-qa | `l1.json`, `l2.json` | AC-1 |
| AC-T0102-N2 | N | Ở S0 và R, `border-radius` mọi phần tử của `b0.json` = B0; ở L1/L2 checkbox, radio, `.button`, 2 nút icon = B0 | cùng script, diff với `b0.json`, ngưỡng 0 px, 375 và 1440 | functional-qa | `s0.json`, `r.json`, bảng diff | AC-2, AC-7 |
| AC-T0102-N3 | N | `/`: S0 và R 0 `link[rel~=icon]`; L1 đúng 1, trong `<head>` sau `meta[name=viewport]`, `href` chứa `width=32` và `height=32`; 0 `link[rel=preload]` trỏ favicon | đếm selector trên HTML (`preview.cjs` hoặc curl qua proxy) | functional-qa | đoạn HTML 3 lượt | AC-3 |
| AC-T0102-N4 | N | SVG 2 nút (thẻ đầu `/collections/all` 1440) khớp file: S0 `cart`/`zoom-in`, L1 `plus`/`search`, L2 `basket`/`zoom-in`, L3 `cart`, L4 `basket-modern`; 0 lần khớp `arrow-right.svg` mọi lượt; `aria-label` 2 nút = B0 nguyên văn | so chuỗi `d` như AC-B0-N2 | functional-qa | `s0..l4.json` | AC-4 |
| AC-T0102-N5 | N | 13/13 `options[].value` của `card_quick_add_icon`, `card_quick_view_icon` (`settings_schema.json`) → tên sau chuỗi filter = kế hoạch §5, và `assets/<tên>.svg` tồn tại | bảng option → tên → `ls` | code-reviewer | bảng | AC-4 |
| AC-T0102-P1 | P | `base.css` tăng ≤ 200 B so với `dev` 20 998 B (trần ước tính, chốt sau lần đo đầu); `newsletter-form.liquid` không tăng; `<head>` thêm ≤ 1 thẻ (`link rel=icon` khi có favicon), 0 `stylesheet`/`preload` mới; khối `:root` của css-variables không thêm dòng | `wc -c`, `git diff dev -- <file>` | code-reviewer | số byte, đoạn diff | AC-5 |
| AC-T0102-A1 | A | axe 0 vi phạm mọi mức ở L1 và L2, 375 và 1440, `include` = ô nhập của N1 + `.product-card` trên trang chứa chúng, ở vị trí nghỉ (§13); 2 nút icon có tên truy cập = B0 (4.1.2) | axe + `settle()`, cuộn từng node bị báo vào giữa | a11y-auditor | JSON axe 8 tổ hợp | AC-6 |
| AC-T0102-A2 | A | L2, 1440: Tab tới `.newsletter-form__input`, `.quantity-input__field`, `.facet-filters__select` thì vòng focus hiện, tương phản ring/nền kề ≥ 3:1 (1.4.11, 2.4.7), ảnh thấy ring theo bo góc; `forced-colors: active` thì `border-style`/`border-width` ô nhập = chế độ thường | Playwright emulate, computed + ảnh, công thức WCAG | a11y-auditor | ảnh, số tương phản | AC-6 |
| AC-T0102-R1 | R | `git diff --name-only dev <nhánh>` ⊆ File được phép sửa; `git -C <repo> diff --quiet dev <nhánh> -- config/settings_schema.json config/settings_data.json` mã 0; `shopify theme check --path .` 0 error, ≤ 6 cảnh báo, LiquidComplexity `product-card` ≤ 123; theme dev upload 5 file thành công | lệnh nêu | code-reviewer | log lệnh | AC-7 |
| AC-T0102-R2 | R | 0 khai báo lặp base.css (mục 7 Reset, 8 Kiểu chữ) hoặc snippet tầng 3 được render, trừ khai báo có chú thích lý do; §0.5 luật 1–5 không còn P1; mỗi đoạn diff gắn một AC/LƯU Ý (U3); `node tools/qa/stylesheet-comments.cjs` 0 | bảng khai báo → dòng base.css; bảng §0.5; bảng diff → AC | code-reviewer | 3 bảng | DoD |
- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng (§9) đạt, cổng lead qua. 10 AC vì gộp 2 tầng.
- **Lượt kiểm chứng:** code-reviewer trước đợt editor; functional-qa, a11y-auditor theo mục 2, ≤ 2 AC mỗi lượt agent. **Đầu ra:** 4 biến factor, luật `:where()`, 2 tên icon, favicon, byte base.css cho T06.

### Task.06 — rà soát perf (cấp block)
- **Agent:** perf-auditor · 0,25 ngày · sau lượt R. **File:** không đổi (đổi thì nhánh `perf/FIX-31-settings-wiring-t06`).
| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | `/` và `/collections/all`, mobile + desktop: trung vị 5 lần Perf ≥ 91, A11y = 100 | `tools/qa/lighthouse-store-cookie.mjs`, `BLOCK` theme (§1) | perf-auditor | 20 JSON + bảng trung vị | AC-5 |
| AC-T06-P2 | P | Số request chặn render mỗi trang = lần đo gần nhất cùng trang (`/`: PRD-11d T06); CLS ≤ 0,1 | audit `render-blocking-resources`, CLS cùng các lần trên | perf-auditor | bảng so | AC-5 |
N, A, R: không áp dụng (chỉ đo; A11y trong P1).

## 4. Rủi ro (kèm mặc định)
- `border-radius` riêng ở localization-form :295/:368/:401, facet-filters :320/:330, main-collection :424, variant-options :160: builder xác nhận không trên ô nhập chữ; có thì báo lead (mặc định không sửa, ghi nợ).
- Người dùng vắng đợt editor → N1–N4, A1–A2 CHƯA KIỂM (mặc định: hỏi ghi nợ kiểm, §12.4).

## 5. Câu hỏi mở
1. basket-minimal → `basket`, basket-classic → `basket-modern` (giả định) — designer; mặc định kế hoạch §5.
2. "Eye", "Tote bag minimal" chưa có SVG — designer; mặc định `zoom-in`/`cart`, NỢ.
3. Pill với `textarea`/`select` (9999 × r) thành viên thuốc cao — designer; mặc định theo công thức AC-1.
4. Không có `input[type=text]` ngoài form thẻ quà tặng (`product-form.liquid:97`) — lead; mặc định mẫu "text" = `type=search` ở `/search`.
5. `/collections/all` có thẻ mang badge? — B0 trả lời; không có thì phần badge N1 CHƯA KIỂM, lead chọn trang khác.
6. Kế hoạch §11 "người kiểm ép giá trị bằng fixture" trái Biên bản mục 0 (người dùng đổi trong editor) — task theo Biên bản; lead sửa §11.
- 2026-12-18 (lead): người dùng chọn B — thêm `snippets/localization-form.liquid` vào File được phép sửa của t01-02 (xóa `border-radius` của `.localization-form__search-input` :368); AC-T0102-N1/N2 đo thêm ô này ở L3 (bằng radius L2 vì inputs vẫn Pill) và R (0px).
