# product-info — task (PRD-39)
Nguồn: `docs/plans/product-info.md` (chốt 30-12), không spec. Trạng thái: DUYỆT (lead, 30-12).

## 0. Tóm tắt
**Đường: nhanh (kế hoạch đã chốt), cỡ M.** 12.2: đạt (1) không JS, (3) 4 setting, đóng/mở, (4) không ảnh. KHÔNG đạt (2) sửa `locales/`, (5) đọc metafield sản phẩm (máy chủ in).

| Đường | Được | Mất |
|---|---|---|
| Nhanh | một nhánh, ít hạn mức | không rà từng tầng |
| Đầy đủ | rà từng tầng | thêm nhánh, lượt kiểm |

**Đề xuất: nhanh**; T07 kiểm a11y và nội dung trên trang thật.

**Rủi ro perf:** (a) ảnh LCP: không, block không có ảnh · (b) JS lúc tải: không, `<details>` gốc · (c) xê dịch: không lúc tải (máy chủ in, đóng sẵn); mở mục là do khách bấm · (d) file nạp mọi trang: không sửa `base.css`/layout, nhưng `{% stylesheet %}` vào bundle mọi trang (ghi byte). Không gọi perf-auditor; lead đo (T06).

| Task | Tầng | Agent | Ước tính (chưa hiệu chỉnh) | Chờ |
|---|---|---|---|---|
| 01-02 | 01 khung, 02 nội dung và style, 05 i18n | liquid-builder, rồi css-builder | 30–45 + 15–25 phút | - |
| 03 hành vi | N/A: `<details>` đóng/mở và vùng cuộn đều của trình duyệt, không JS | - | - | - |
| 04 trạng thái | N/A: ẩn/hiện do Liquid in; không tải, không lỗi phía khách | - | - | - |
| 05 i18n | gộp vào 01-02 (vài khóa) | - | - | - |
| 06 | đo perf | theme-lead | 20–30 phút | 01-02, đẩy `demo-02` |
| 07 | kiểm a11y, nội dung | a11y-auditor, functional-qa | 20–30 phút | 01-02, đẩy `demo-02` |

Nhánh: `feat/PRD-39-product-info-t01-02-content-style`.

## 1. AC block → AC task
B1 → T01-R2, T07-N1 · B2 → T01-N2, T07-N1 · B3 → T01-N1 · B4 → T01-N3, T01-A1, T01-A2, T01-A3, T07-A1, T07-A2 · B5 → T06-P1, T06-P2.

## 2. Phụ thuộc, nơi đặt, trang thử
- Code ở `C:/Users/Le Dung/Desktop/VN-003-lifestyle` (không phải repo git, không chạy theme dev). Chỉ đẩy `demo-02` #193458077992, `--nodelete --only`.
- Metafield, metaobject đã có trên cửa hàng (kế hoạch mục 2); không chạy lại script dữ liệu.
- Nơi đặt: block riêng tư, chỉ `main-product` nhận. Va chạm: cột thông tin hẹp (T01-A3); header, thanh mua dính che focus (T01-A2); hai khối cùng nguồn (T01-A1); editor nạp lại section (không JS, không sao).
- Trang thật: `/products/short-halter-dress` (đủ 4), `/products/flat-leather-sandals` (giày), `/products/beaded-handbag` (không bảng size, Size & Fit chỉ còn fit note), `/products/qa-action` (không dữ liệu).
- Hồi quy: `/products/short-halter-dress?view=qa-support` (4 mục chữ + 1 mục rỗng) và `?view=qa-sec-metafield` (nguồn động, mã thử).
- KHÔNG đẩy trang thử tạm lên `demo-02` (người review đang xem). Đẩy 2 bước: (1) 4 file code, `product.json` để nguyên, so mục "Shipping and returns" đang có trước và sau; (2) `product.json` với 4 mục. Hai trang `qa-*` ở trên chỉ để dựng tĩnh.

## 3. Chi tiết

### Task.01-02 — nguồn nội dung, Size & Fit, style, i18n
**Điều phối (01):** Sửa: `blocks/_product-accordion.liquid`, `snippets/product-size-fit.liquid` (mới), `locales/en.default.json`, `locales/en.default.schema.json` · Đọc: `snippets/safe-rich-text.liquid`, `snippets/product-fit.liquid` · Trang thật: không · Chờ: -
**Điều phối (02):** Sửa: CSS trong `blocks/_product-accordion.liquid`, `snippets/product-size-fit.liquid` · Đọc: `snippets/size-chart.liquid`, `assets/base.css` · Trang thật: không · Chờ: phần 01

**Không động:** `main-product.liquid`, `_product-variant-picker`, `size-chart`, `product-fit`, template, vùng nền tảng. Đầu vào: kế hoạch mục 4–6.

**LƯU Ý (liquid-builder)**
1. `content_source` trống hoặc lạ → nhánh `custom`, giữ nguyên markup và khoảng trắng đầu ra. Chỉ `custom`, `shipping_returns` được đọc `content` (ô này vẫn lưu chữ mẫu ở nguồn khác).
2. Metaobject nháp trả `nil` (tài liệu Liquid `metaobject`); mục còn mà trường trống cũng phải ẩn. Shipping lùi về `content` khi thiếu mục hoặc thiếu trường. Rich text: chặn trống → `metafield_tag` → `safe-rich-text` (L5) → `strip_html | strip` quyết ẩn.
3. Bảng: tách dòng, `strip` từng dòng và ô (CRLF); số cột = dòng đầu, thiếu thì thêm `td` trống, thừa thì cắt; ô tiêu đề trống in `td` (axe cấm `th` rỗng). `escape` từng ô; fit note: `escape` RỒI `newline_to_br`.
4. Snippet chỉ nhận `product`, không đặt `id`: vùng cuộn dùng `aria-label` (tên trống thì `products.product.size_chart`). Không có gì thì in chuỗi rỗng.
5. Preset chỉ ghi khóa khác `default` (L3), Shipping `content: ""`; `theme check` không bắt preset hỏng, phải đẩy lên được. Khóa mới: `products.product.how_to_measure`, `product_accordion.*`.
6. Nháp không có git: chép 4 file ra scratchpad trước khi sửa; locale nháp khác bản chính, không chép đè.

**LƯU Ý (css-builder)**
1. `.product-accordion__content > * + *` chỉ tới thẻ bọc `metafield-rich_text_field`: trả nhịp đoạn, `ul/ol`, `li` có link cho con của thẻ bọc như chữ nhập tay.
2. Cha có `overflow-wrap: anywhere`: ô bảng đặt `normal` + `min-width` như `size-chart`, nếu không chữ gãy giữa từ.
3. Chỉ vùng `region` cuộn ngang; kiểm bảng không đẩy rộng cột thông tin (`min-width: 0`).
4. Không viết lại `border-collapse`, `:focus-visible` của `base.css` (C1). CSS bảng ở snippet, class `sn-product-size-fit…`; chú thích trong `{% comment %}`, rà ký tự sót (C2).

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T01-N1 | Block đã lưu không có `content_source` in HTML y hệt bản trước | `/products/short-halter-dress`, trước và sau bước đẩy (1): diff mọi `<details class="product-accordion">…</details>` = 0 byte | theme-lead | 2 file HTML, diff | B3 |
| AC-T01-N2 | Nguồn không có dữ liệu thì không in khung nào | đọc code, lần theo: note trống; fit, bảng, cách đo cùng trống; tham chiếu `nil` (xóa, nháp); trường trống; heading trống. Riêng Shipping in `content` nếu có chữ; chỉ có fit note thì vẫn hiện. Nháp/xóa trên trang thật: CHƯA KIỂM | code-reviewer | bảng ca → file:dòng | B2 |
| AC-T01-N3 | `size_table` bẩn vẫn ra bảng đủ cột | lần theo: dòng trống đầu/giữa/cuối; CRLF; thiếu ô; thừa ô; `a\|\|`; ô đầu trống; chỉ 1 dòng (không bảng). Mỗi hàng đúng số cột của dòng đầu, 0 hàng rỗng do dòng trống | code-reviewer | bảng đầu vào → đầu ra | B4 |
| AC-T01-N4 | Chữ từ dữ liệu không thành thẻ chạy được | mọi ô, `title`, fit note qua `escape` (`<b>x` hiện nguyên chữ); 3 rich text qua `safe-rich-text` | code-reviewer | file:dòng | B3 |
| AC-T01-P1 | Không thẻ bọc thừa, không JS (QH4, QH8, QC7) | ngoài khung cũ chỉ thêm fit note, vùng cuộn + bảng, `h3` + cách đo; ghi số node mỗi mục; 0 thẻ `script`, 0 file `assets/`; tắt JS mở được mục; `css-size.cjs` ghi byte trước/sau | code-reviewer | số node, byte | DoD |
| AC-T01-A1 | Tên và cấu trúc đúng khi 4 khối cùng trang (QH7) | `short-halter-dress`, mở cả 4: 0 `id` trùng; bảng có `caption`, `th scope="col"`, `th scope="row"`; vùng cuộn có tên; cách đo là `h3` | a11y-auditor | DOM, cây a11y | B4 |
| AC-T01-A2 | Bàn phím cuộn được bảng tới cột cuối (QC4; 2.1.1, 2.4.7, 2.4.11) | 320 px: Tab tới vùng, phím mũi tên tới hết; vòng focus thấy trọn, không bị header hay thanh mua che | a11y-auditor | ảnh, `scrollLeft` | B4 |
| AC-T01-A3 | Trang không cuộn ngang khi mở cả 4 mục (QC3) | 320 px và chữ 200 % ở 375: `scrollWidth` ≤ `clientWidth`, 0 chữ bị cắt; trang tĩnh CSS thật có thêm ô 60 ký tự liền (`gate.cjs`) | a11y-auditor | số đo | B4 |
| AC-T01-R1 | Sạch và đúng phạm vi | `shopify theme check --path` nháp: 0 error, 0 phát hiện mới ở 4 file; `validate_theme` sạch; diff với bản chép chỉ 4 file; 0 khai báo lặp `base.css`; `NAMING_ROOT=<nháp> naming.cjs check snippets/product-size-fit.liquid` FAIL=0; §0.5 không P1 | code-reviewer | log, bảng đối chiếu | DoD |
| AC-T01-R2 | Schema đúng kế hoạch mục 4 | 5 giá trị nguồn, mặc định `custom`; `visible_if` cho `content`; ID, default cũ giữ; 0 setting khác; preset cũ + 4, 0 khóa trùng default (`preset-dupes.cjs`, chạy từ gốc nháp); 0 khóa dịch thiếu | code-reviewer | bảng preset so default | B1 |

**Xong khi:** T01 ĐẠT. **Bàn giao:** khóa setting, class, ca đã tự thử, `theme check`.

### Task.06 — đo perf (lead)
**Điều phối (đo):** Sửa: không · Trang thật: có + đo · Chờ: Task.01-02 và `demo-02`
`/products/short-halter-dress`, `demo-02` trước và sau đẩy, mobile + desktop, trung vị 5 lượt.

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T06-P1 | LCP không xấu đi (Q0) | sau ≤ trước + 0,2 s | theme-lead | bảng số | B5 |
| AC-T06-P2 | Block gây CLS ≤ 0,01 lúc tải (QC1) | đo `layout-shift`, nguồn là `.product-accordion`; cả trang ≤ 0,1 | theme-lead | số đo | B5 |

### Task.07 — kiểm trên trang thật
**Điều phối (đọc):** Sửa: không · Trang thật: có · Chờ: Task.01-02 và `demo-02`
Lead sửa `templates/product.json` của bản dựng `demo-02`: 4 mục đúng thứ tự, `open_by_default` TẮT hết (mục Shipping cũ đang bật).

| ID | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|
| AC-T07-N1 | Đúng mục, đúng dữ liệu của sản phẩm | 4 trang thật: Designer note, Care, Shipping & Returns, Size & Fit đúng thứ tự, đóng sẵn, chữ khớp admin; `qa-action` chỉ còn Shipping nếu block có `content` | functional-qa | ảnh, bảng khớp | B1, B2 |
| AC-T07-A1 | axe 0 vi phạm mọi mức, mọi mục đang mở (QC2) | `short-halter-dress` 375 và 1440; mục đóng thì axe không quét. Chữ ô trên nền `th` ≥ 4,5:1 cả 4 scheme (tính từ token) | a11y-auditor | JSON, số | B4 |
| AC-T07-A2 | `forced-colors` còn thấy cấu trúc (QC2, QC4) | giả lập: dấu +/−, đường kẻ bảng, vòng focus còn thấy | a11y-auditor | ảnh | B4 |

## 4. Câu hỏi mở (không trả lời thì theo mặc định)
1. Hàng thừa ô so với dòng tiêu đề? Cắt ô thừa (mất chữ, merchant thấy ngay); thêm cột thì sinh tiêu đề rỗng.
2. `size_table` chỉ có dòng tiêu đề? Không in bảng.
3. Sản phẩm thiếu dữ liệu, trong editor? Không in gì, không câu báo (theo kế hoạch).
4. Merchant thêm hai khối Size & Fit (hai vùng cùng tên, axe `landmark-unique`)? Chấp nhận, không thêm tham số.
5. ĐÃ QUYẾT: không đẩy trang thử tạm, đẩy 2 bước (mục 2).
6. "Quá nhiễu đo" (B5)? +0,2 s như PRD-38.

## Lịch sử
- **30-12 13:0x:** T01-02 xong; code-reviewer 0 P0/P1; ĐÃ ĐẨY lên `demo-02` (live, người dùng cho phép). T01-N1 ĐẠT (mục Shipping cũ 0 byte khác). N2, N3, N4, P1, R1, R2 ĐẠT. T07-N1: lead kiểm 4 sản phẩm, đúng mục, đúng dữ liệu. T07-A1, A2, T01-A1, A3 ĐẠT. T01-A2 KHÔNG ĐẠT (vòng focus vùng bảng bị thanh mua che 4 px), sửa vòng 1 cùng font "How to measure": ĐÃ ĐẨY 1 file, chạy lại `pia2.cjs` trên trang thật: đáy vòng focus 731, mép thanh mua 731 (320×640: 559/559), ĐẠT. T06 (`short-halter-dress`, Lighthouse, trung vị 6 lượt xen kẽ, `demo-01` → `demo-02`): mobile Perf 90 → 88,5, LCP 2.480 → 2.329 ms, TBT 302 → 317 ms, CLS 0 → 0; desktop Perf 99 → 99,5, LCP 752 → 754 ms, CLS ≤ 0,0011; A11y 100 mọi lượt. P1, P2 ĐẠT (LCP không xấu hơn; CLS cả trang ≤ 0,01). Dao động mobile lớn (82–95 và 84–93): chênh 1,5 điểm nằm trong nhiễu. Perf mobile CHƯA tới mục tiêu 91, có sẵn từ `demo-01`. Số này gồm cả PRD-38 Task.10.
- Nợ: metaobject nháp hoặc bị xóa trên trang thật CHƯA KIỂM; kiểu bảng chép từ `size-chart.liquid` (P2, gộp ở đợt refactor); vùng bảng vẫn là điểm Tab khi không tràn (P2, giữ, bỏ thì cần JS); NVDA/VoiceOver CHỜ NGƯỜI; Firefox, WebKit chưa mở.
- 30-12 task-planner lập (đầu vào: đủ).
- 30-12 lead DUYỆT (G2a), câu hỏi mở theo mặc định; đổi cách kiểm T01-N1. Đường nhanh dù chạm `locales/` và metafield: máy chủ in, không JS, rà code và a11y vẫn đủ. Giao liquid-builder phần 01.
