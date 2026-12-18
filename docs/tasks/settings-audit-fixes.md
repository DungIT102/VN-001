# settings-audit-fixes — kế hoạch task (FIX-33)
Nguồn: `docs/plans/settings-audit-fixes.md` (đã chốt 2026-12-18), `docs/reports/settings-audit.md` (G1-F1, G3b-F5; không có spec Figma). Lập: task-planner, 2026-12-18. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường: ĐẦY ĐỦ.** Theo 12.2: (1) không JS: đạt · (2) không sửa file dùng chung: TRƯỢT (`snippets/menu-drawer.liquid` render ở header mọi trang) · (3) 0 setting mới, 1 trạng thái mới (lưới có viền): đạt · (4) không ảnh LCP: đạt · (5) không dữ liệu động: đạt. Vẫn gộp t01-02 (cùng là CSS, không đổi markup/schema); t05 riêng vì bị chặn bởi quyền sửa schema.
Gộp t01-02, t05 riêng: Được = CSS không chờ quyền schema; Mất = thêm 1 nhánh. Gộp cả ba: cả block chờ quyền schema (loại).
**Rủi ro perf:** (a) ảnh LCP: không, không đụng ảnh · (b) JS lúc tải: không · (c) xê dịch: có nhẹ, viền 1px mỗi hàng khi gap `none`; khung chờ `product-recommendations.liquid:73-75` chưa tính viền → đo CLS (P2) · (d) file nạp mọi trang: có nhẹ, `menu-drawer.liquid` trong bundle `styles.css`, chỉ thêm khai báo vào luật có sẵn, trần +200 B (P1). → perf-auditor cấp block: không (byte: code-reviewer; CLS: design-fidelity-qa; Lighthouse ở mốc template).
| Task | Tầng | Áp dụng | Agent | File (chủ) | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|---|
| t01-02 | 01+02 | Có, CSS gộp | css-builder | 3–4 file (css-builder) | 0,75 ngày | Bước 0 (S0) | `fix/fix-33-settings-audit-fixes-t01-02-content-style` |
| 03 | Hành vi | N/A: 0 JS (kế hoạch mục 2) | | | | | |
| 04 | Trạng thái | N/A: không loading/lỗi mới | | | | | |
| t05 | 05 | Có, 1 chuỗi `info` | liquid-builder | `locales/en.default.schema.json` | 0,25 ngày | Câu hỏi mở 1 | `fix/fix-33-settings-audit-fixes-t05-i18n` |
| 06/07 | Cấp block | Không lập: axe + 320px nằm trong AC-T01-02-A1 | | | | | |
Ước tính ban đầu, chưa hiệu chỉnh.

## 1. AC của block → AC task
| AC block | AC task | Nhóm |
|---|---|---|
| AC-1 viền lưới gap `none` | AC-T01-02-N1 | N |
| AC-2 weight/ls drawer | AC-T01-02-N2 | N |
| AC-3 count + nhãn lọc | AC-T01-02-N3 | N |
| AC-4 `info` `page_width` | AC-T05-N1, N2 | N |
| AC-5 price range + rating | AC-T01-02-N4 (chỉ đo) | N |
| AC-6 axe, byte, 0 JS, CLS | AC-T01-02-A1, P1, P2, R1 | A/P/R |

## 2. Thứ tự và phụ thuộc
Bước 0 → t01-02 → t05. Không cần block khác chưa merge, không có foundation request chặn. Sản phẩm `qa-price-range-rating`: người dùng chạy `create` (`tools/qa/qa-products.mjs`); chưa có thì N4 = CHƯA KIỂM.

## 3. Chi tiết từng task
**Bước 0 (S0, trước khi sửa; lead giao functional-qa):** theme #193039761704 ở settings hiện tại (`settings-audit-push.cjs … reset`), lưu JSON computed vào scratchpad, 375 và 1440: border-width từng thẻ + gap `.main-collection__grid` ở `/collections/all`; fw/ls/tt mọi phần tử có `--stf-ff-menu`/`--stf-tt-menu` trong drawer mở; tt/ls của `.main-collection__count`, `.main-collection__filter-button`. "Mặc định không đổi" = bằng tệp S0.

### Task.01-02 — Khung + Nội dung/style (CSS)
- **Mục tiêu:** viền ngăn thẻ khi gap `none`; drawer đọc weight/ls menu; count và nhãn lọc thôi đọc biến menu. **Agent:** css-builder. **Ước tính:** 0,75 ngày.
- **Đầu vào:** S0; kế hoạch mục 0; `assets/base.css` Reset (297), Kiểu chữ (520).
- **Làm:** (1) `main-collection.liquid` lưới :374-379 và `product-recommendations.liquid` lưới :81 đọc `--stf-product-grid-border-width` · (2) `menu-drawer.liquid` thêm `font-weight`, `letter-spacing` vào các phần tử đang đọc `--stf-ff-menu`/`--stf-tt-menu` (:257, :285, :388, :429, :442, :455, :524) · (3) `main-collection.liquid:325-326, 370-371` bỏ biến menu · (4) đo AC-5, không đổi code.
- **KHÔNG làm:** không sửa `site-header.liquid`, `header-nav.liquid` (nợ PRD-04c), `css-variables.liquid`, `base.css`, schema, locale; không thêm setting/JS.
- **File được phép sửa:** `C:/Users/Le Dung/Desktop/VN-003/sections/main-collection.liquid`, `.../sections/product-recommendations.liquid`, `.../snippets/menu-drawer.liquid`; `.../sections/main-list-collections.liquid` CHỈ nếu Câu hỏi mở 2 = có; `C:/Users/Le Dung/Desktop/VN-003/snippets/css-variables.liquid` CHỈ dòng 177 (người dùng "ok" 12-18, vòng sửa P2); `docs/foundation-requests.md`; `docs/plans/settings-audit-fixes.md`, `docs/tasks/settings-audit-fixes.md`.
- **LƯU Ý riêng:**
  1. Không viền đôi: gap `none` = `0` (`css-variables.liquid:177`), nên mỗi thẻ một viền thành 2px. Phương án: (A) thẻ chỉ `border-inline-end` + `border-block-end`, lưới `overflow: clip` + lề âm bằng độ dày cắt mép phải/dưới → chỉ đường GIỮA thẻ; (B) lưới viền trên/trái + thẻ phải/dưới → khung kín; (C) `box-shadow`/`outline` chồng 2px, loại. Mặc định A (Câu hỏi mở 3). Dùng `--stf-scheme-border` và biến độ dày có sẵn.
  2. Cascade: `--stf-fw-menu`/`--stf-ls-menu` chỉ phát khi khác `inherit`/0 (`css-variables.liquid:275-281`). Fallback `inherit` ghi đè weight preset `body-sm` (:384, :452) và `heading-lg` (:521) bằng weight của cha → đổi mặc định. Fallback phải là biến preset phần tử đang dùng, ví dụ `var(--stf-fw-menu, var(--stf-fw-text-body-sm))`. Nguồn: `menu-drawer.liquid:214`.
  3. Count/nhãn lọc: giữ computed của S0. S0 = `uppercase` → chữ hoa cố định (lý do trong `{% comment %}` trên thẻ stylesheet), bỏ `letter-spacing`; S0 = `none` → xóa 2 dòng. Gắn setting khác là đổi thiết kế (Câu hỏi mở 4).
  4. `product-recommendations.liquid:81` phải là grid thẻ sản phẩm; carousel thì báo lead (Câu hỏi mở 5).
  5. Đẩy mã lên theme #193039761704 (lead, trước mỗi lượt đo): chép file sửa vào `<scratchpad>/audit-theme` (hoặc `git archive <nhánh> <file>`), `shopify theme push --theme 193039761704 --only <file> --path <scratchpad>/audit-theme`; đổi setting bằng `node qa/settings-audit-push.cjs <audit-theme dir> <overrides.json|reset>` (từ `tools/`, `MSYS_NO_PATHCONV=1`); chờ ~30 s, kiểm `:root` rồi đo qua `preview.cjs` với `PREVIEW_THEME_ID=193039761704`; mỗi lúc MỘT agent dùng storefront.
- **AC của task**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-02-N1 | N | Gap `none`: đúng 1 đường kẻ giữa hai thẻ kề, không viền đôi; gap khác: 0 viền | Override `listing_column_gap=none`; `/collections/all` (`.main-collection__grid`, 12 thẻ đầu) và `/products/heeled-sandals` (lưới recommendations); 375 và 1440. `settings-audit-g1-measure.cjs` + `getComputedStyle` từng thẻ: mọi cặp kề, tổng border chung = 1px; mép phải/dưới theo Câu hỏi mở 3 (A: 0). Lặp `md`, `2xl`: border mọi thẻ = 0 như S0. Không tính: thẻ skeleton | functional-qa | JSON per-card + ảnh | AC-1 |
| AC-T01-02-N2 | N | Drawer đổi weight/ls theo setting; mặc định không đổi | `/` ở 375 (và 1440 nếu có nút Menu), mở drawer; override `type_menu_weight=700`, `type_menu_letter_spacing=2`: computed 700 và 2px cho MỌI phần tử `font-family: var(--stf-ff-menu)` (liệt kê bằng grep: link, summary, back, tiêu đề panel). Mặc định: bằng S0, 0 chênh. `settings-audit-g3b-measure.cjs`. Không tính: `.header-nav` desktop | functional-qa | JSON S0 vs sau | AC-2 |
| AC-T01-02-N3 | N | Count và nhãn lọc không đổi theo setting menu | `/collections/all`, 375 và 1440: `.main-collection__count`, `.main-collection__filter-button` có tt/ls = S0 ở mặc định và sau `type_menu_uppercase=false` + `type_menu_letter_spacing=2`; `grep -nE "stf-(tt\|ls)-menu" sections/main-collection.liquid` = 0 dòng | functional-qa | JSON + grep | AC-3 |
| AC-T01-02-N4 | N | `card_show_price_range`, `card_show_rating` đúng | `/collections/qa-test`, thẻ `qa-price-range-rating`, 375 và 1440 (`settings-audit-g5-measure.cjs`): bật → giá có "From" và sao rating có tên truy cập đọc được; tắt từng cái → 0 phần tử tương ứng. Chưa có sản phẩm = CHƯA KIỂM | functional-qa | JSON + ảnh | AC-5 |
| AC-T01-02-P1 | P | Byte CSS thêm ≤ 200 B | Tổng byte khối `{% stylesheet %}` các file sửa: `git show dev:<file>` vs file làm việc (script node trong scratchpad); chênh ≤ 200 B (trần ước tính, chốt sau lần đo đầu) | code-reviewer | bảng byte | AC-6 |
| AC-T01-02-P2 | P | Viền lưới không gây CLS | Gap `none`, `/collections/all` và `/products/heeled-sandals`, 375 và 1440, chặn font: `tools/qa/product-recommendations-cls.cjs` và script CLS main-collection (đọc `tools/qa/README.md`, ví dụ `mc-t02b-cls.cjs`); CLS ≤ 0,1 và chênh S0 ≤ 0,01 | design-fidelity-qa | log CLS | AC-6 |
| AC-T01-02-A1 | A | Axe 0 vi phạm mọi mức; không cuộn ngang ở 320px (1.4.10) | Axe theo trang `/collections/all` (gap `none`), `/products/heeled-sandals`, `/` với drawer mở ở `weight=700`, `ls` = max schema; 375 và 1440, vị trí nghỉ + `settle()`. 320px: `scrollWidth <= clientWidth` của `html` và drawer | a11y-auditor | JSON axe + số đo | AC-6 |
| AC-T01-02-R1 | R | Đúng ranh giới, sạch | `git diff --name-only dev..HEAD` ⊆ file được phép; `shopify theme check --path .` 0 error; `node tools/qa/stylesheet-comments.cjs` = 0; diff không chứa `<script`/`{% javascript`/`{% schema`; 0 giá trị thô mới; 0 `!important` | code-reviewer | lệnh + kết quả | AC-6 |
| AC-T01-02-R2 | R | Code sạch, không lặp tầng thấp | §0.5 luật 1–5: 0 P1; bảng khai báo thêm → dòng `base.css` (mục 7, 8) hoặc snippet tầng 3: 0 khai báo lặp, trừ khai báo có chú thích lý do | code-reviewer | bảng "Luật §0.5 → kết quả" + bảng đối chiếu | DoD |
- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng (N4 nợ kiểm nếu chưa có sản phẩm, cần người dùng cho phép), DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** CLAUDE.md mục 9 + CSS ≤ +200 B, 0 JS, CLS ≤ 0,1.
- **Lượt kiểm chứng:** code-reviewer; functional-qa (N1+N3, N2+N4); design-fidelity-qa (P2); a11y-auditor (A1).
- **Đầu ra bàn giao:** tệp S0 và tệp sau; danh sách selector drawer đã áp weight/ls; nợ: `header-nav.liquid:142-145`, `site-header.liquid:321-342` chưa đọc `--stf-fw-menu`/`--stf-ls-menu`.

### Task.05 — i18n (`info` của `page_width`)
- **Mục tiêu:** khóa dịch nêu đúng phạm vi áp của `page_width`. **Agent:** liquid-builder. **Ước tính:** 0,25 ngày.
- **Đầu vào:** Grep `page_width` cho thấy dùng ở `main-product`, `main-list-collections`, `announcement-bar`, `blocks/_product-media`. `settings_schema.json:1096-1103` chỉ có nhãn, KHÔNG có `info`.
- **Làm:** thêm khóa `info.<tên snake_case>` vào `locales/en.default.schema.json`, chữ nêu: trang sản phẩm, danh sách collection, thanh thông báo; không từ kỹ thuật (CLAUDE 0.2).
- **KHÔNG làm:** không sửa `config/settings_schema.json` (vùng nền tảng); không có locale schema khác (`ls locales`: chỉ `en.default.*`).
- **File được phép sửa:** `C:/Users/Le Dung/Desktop/VN-003/locales/en.default.schema.json`; `C:/Users/Le Dung/Desktop/VN-003/config/settings_schema.json` CHỈ 1 dòng `"info"` của `page_width` (người dùng "có" 12-18).
- **LƯU Ý riêng:** (1) theo mẫu `info.` sẵn có (`settings_schema.json:603`); (2) khóa chưa được schema trỏ tới thì AC-4 chưa ĐẠT.
- **AC của task**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T05-N1 | N | Khóa mới nêu đủ 3 phạm vi | `node -e` đọc `locales/en.default.schema.json`: khóa tồn tại, chuỗi chứa "product", "collection", "announcement", ≤ 200 ký tự, không chứa "CSS", "px", "container" | code-reviewer | lệnh + chuỗi | AC-4 |
| AC-T05-N2 | N | Schema trỏ đúng khóa, theme check sạch | `grep -n "page_width" -A8 config/settings_schema.json` có `"info": "t:info.<khóa N1>"`; `shopify theme check --path .` 0 error. (Câu hỏi mở 1 đã trả lời 12-18: liquid-builder thêm dòng `info` vào settings_schema.json — file được phép của t05) | code-reviewer | lệnh + kết quả | AC-4 |
| AC-T05-R1 | R | Đúng ranh giới | `git diff --name-only` = đúng 1 file được phép; JSON hợp lệ; khóa nằm nhóm `info.`, snake_case | code-reviewer | lệnh + kết quả | DoD |
Nhóm P, A: không áp dụng vì chuỗi chỉ hiện trong trình soạn thảo, 0 byte ở storefront.
- **Task xong khi:** mọi AC ĐẠT (N2 CHỜ NGƯỜI đã xác nhận), DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** CLAUDE.md mục 9 (Task.05: không hard-code chuỗi).
- **Lượt kiểm chứng:** code-reviewer.
- **Đầu ra bàn giao:** tên khóa `info.<…>` để gắn vào schema; nợ: phương án A (khung chung toàn trang) là block riêng.

## 4. Rủi ro và điểm cần người quyết
Kiểu viền lưới (Câu hỏi mở 3). Menu desktop vẫn không đọc weight/ls (AC-2 chỉ phủ drawer; đã chấp nhận). Chưa đẩy mã mới lên theme thử thì số đo là của mã cũ (LƯU Ý 5).

## 5. Câu hỏi mở
1. Ai thêm `"info"` vào `page_width` trong `config/settings_schema.json`? Lead xin người dùng. Mặc định: người dùng tự thêm một dòng sau t05; AC-T05-N2 CHỜ NGƯỜI.
2. `main-list-collections.liquid:65` là lưới thẻ COLLECTION: có áp viền? Lead. Mặc định: không (AC-1 nói lưới sản phẩm).
3. Viền chỉ giữa thẻ (A) hay khung kín (B)? Người dùng/lead. Mặc định: A.
4. Count/nhãn lọc lấy kiểu chữ từ đâu sau khi tách menu? Lead. Mặc định: giá trị cố định bằng S0.
5. `product-recommendations.liquid:81` có là grid thẻ sản phẩm (không phải carousel)? Builder xác minh trước khi sửa. Mặc định: có.

Lịch sử thay đổi: 2026-12-18 tạo bản dự thảo.

## 6. Lịch sử
- 2026-12-18 lead: Câu hỏi mở 1 = có (settings_schema.json 1 dòng info vào file được phép t05; AC-T05-R1 hiểu là đúng 2 file); Câu hỏi 2–5 = mặc định.
- 2026-12-18 lead (người dùng "ok" B): t01-02 thêm bước liquid-builder gắn class modifier lên phần tử gốc menu-drawer (chỉ khi setting khác mặc định), css-builder viết lại phần drawer theo class đó; AC-T01-02-P1 trần đổi 200 B → 1200 B; AC-T01-02-R2: lặp khối viền lưới ở main-collection/product-recommendations chấp nhận P2, có dòng foundation-requests.
- 2026-12-18 · lead: AC-T01-02-P2 trượt vòng 1 (CLS 0,25–0,83 /products/heeled-sandals gap none; gốc có sẵn css-variables:177 phát '0' trần trong calc()) → người dùng "ok" sửa '0px'; thêm css-variables.liquid (1 dòng) vào file được phép t01-02; đo lại U2 12/12 lần ≤ 0,1 (1440: 0,0117 = mốc D1 0,0118).
