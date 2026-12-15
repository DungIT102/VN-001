# fix-swatch-url — kế hoạch task (FIX-20)
Nguồn: `docs/plans/fix-swatch-url.md` (đã chốt 2026-12-15); spec: N/A (FIX hành vi link, không đổi giao diện). Lập 2026-12-15 bởi task-planner. Trạng thái: DỰ THẢO.

## 0. Tóm tắt
**Đường:** đầy đủ rút gọn. Tiêu chí 12.2: (1) không JS: đạt; (2) không sửa file dùng chung: KHÔNG ĐẠT (`snippets/product-card.liquid` render ở collection, home, search, recommendations); (3) 0 setting, 0 trạng thái mới: đạt; (4) không ảnh LCP: đạt; (5) không nạp dữ liệu động mới: đạt. Vì (2) trượt nên không chọn nhanh. Gộp thành MỘT task T01 (một nhánh, một commit); kiểm: code-reviewer + functional-qa.
**Rủi ro perf (quy tắc 4 AC):** (a) ảnh LCP: không, không đổi markup ảnh · (b) JS lúc tải: không, 0 JS · (c) trạng thái xê dịch: không, chỉ đổi chuỗi thuộc tính `data-swatch-url` · (d) file nạp mọi trang: không (snippet render theo thẻ, không phải `base.css`/`theme.liquid`/`css-variables`) → perf-auditor cấp block: không.

| Task | Áp dụng | Agent chính | File (chủ sở hữu) | Ước tính | Phụ thuộc | Nhánh dự kiến |
|---|---|---|---|---|---|---|
| 01 | Có | liquid-builder | `snippets/product-card.liquid` | 0,1–0,25 ngày (ước tính ban đầu, chưa hiệu chỉnh) | không | `fix/fix-20-swatch-url-t01-frame` (theo `docs/progress.md`, nếu lead đặt tên khác thì theo lead) |
| 02 | N/A | | | | | Không CSS (kế hoạch: Ngân sách CSS 0 B) |
| 03 | N/A | | | | | Không JS (`assets/product-card.js:74` chỉ chép `data-swatch-url` vào href, giữ nguyên) |
| 04 | N/A | | | | | Không thêm trạng thái |
| 05 | N/A | | | | | Không chuỗi giao diện mới, không đổi locale |
| 06 | N/A cấp block | | | | | Không đổi DOM/CSS/JS, perf không đổi; Lighthouse đo ở mốc template |
| 07 | N/A cấp block | | | | | Không đổi DOM/ARIA/CSS, a11y không đổi; axe ở mốc template |

Được/Mất (§0.1) cho tách/gộp: gộp 01-05 thành một task: Được: 1 nhánh, 1 lượt kiểm; Mất: không có lượt riêng cho i18n/CSS (vốn không tồn tại). Hợp bối cảnh: có.

## 1. AC của block → AC task chứng minh
| AC block | AC task (ID) | Nhóm |
|---|---|---|
| AC-F20-1 | AC-T01-N1 (đo FAIL trước, PASS sau), AC-T01-N2 | N |
| AC-F20-2 | AC-T01-N3 | N |
| AC-F20-3 | AC-T01-N2 | N |
| AC-F20-4 | AC-T01-P1, AC-T01-R1, AC-T01-R2 | P/R |

## 2. Thứ tự và phụ thuộc
Một task. Không phụ thuộc block khác chưa merge, không foundation request. Thứ tự: (1) functional-qa chạy lệnh tái hiện trên code CHƯA sửa, nộp FAIL (U2); (2) liquid-builder sửa; (3) chạy lại đúng lệnh, nộp PASS; (4) code-reviewer + functional-qa.

## 3. Chi tiết từng task
### Task.01 — Khung/markup (gộp; sửa lỗi ghép URL)
- **Mục tiêu:** `swatch_url` chọn dấu nối `&` khi `product.url` đã có `?`, ngược lại `?`, để URL luôn chỉ có một `?` và giữ query sẵn có. **Agent:** liquid-builder. **Ước tính:** ≤ 0,25 ngày.
- **Đầu vào:** `docs/plans/fix-swatch-url.md`; lệnh tái hiện FAIL của functional-qa.
- **Làm:** (1) trong vùng gán `swatch_url` (dòng ~260–266) thay dòng 265 bằng logic chọn `&`/`?` theo `product.url contains '?'`; (2) giữ nguyên `swatch_variant_id`, `?variant=`→`variant=`; (3) chú thích ngắn trong `{% comment %}` nói VÌ SAO (url gợi ý đã có query).
- **KHÔNG làm:** đổi CSS/JS/schema/locale/DOM; tách swatch ra snippet (nợ LiquidComplexity nằm ở `docs/refactor-backlog.md`); định dạng lại dòng khác (U3); cắt query sẵn có.
- **File được phép sửa:** `snippets/product-card.liquid` (CHỈ vùng gán `swatch_url`, dòng ~260–266). Task.01 của FIX này không kèm `docs/specs` (N/A); `docs/plans/fix-swatch-url.md` và `docs/tasks/fix-swatch-url.md` đi cùng nhánh.
- **LƯU Ý riêng:**
  1. Dùng `{% liquid %}`/`assign` + `if product.url contains '?'`; Liquid không có toán tử ba ngôi (CLAUDE §7).
  2. Dòng 260 `assign swatch_url = product.url` là giá trị dự phòng khi không có variant id: giữ nguyên.
  3. `assets/quick-view.js:27` dùng `new URL()` nên đọc đúng `&`; không cần sửa (kế hoạch, Bối cảnh lỗi).
  4. LiquidComplexity hiện 124 (> 120, nợ có sẵn): sửa không được làm tăng; vượt thì báo số, lead quyết (kế hoạch AC-F20-4).
  5. Giá trị ghép in qua thuộc tính `data-swatch-url="{{ swatch_url }}"` (dòng 296): giữ nguyên cách in; `&` trong URL được Liquid escape thành `&amp;` trong HTML và DOM đọc lại thành `&`, nên kiểm bằng `getAttribute`, không đọc HTML thô.
- **AC của task:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm và ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Trên thẻ gợi ý, mọi `[data-swatch-url]` chứa đúng một `?`, có `variant=<số>` và giữ query sẵn có (`pr_prod_strat`). | Storefront `QA_BASE=http://127.0.0.1:9239` qua `tools/qa/preview.cjs`: functional-qa tự chọn một trang product có section `product-recommendations` với ≥ 1 thẻ có swatch; một lệnh `.cjs` đọc `getAttribute('data-swatch-url')` của mọi `input[data-swatch-url]` trong section đó; đếm `?` = 1, regex `[?&]variant=\d+`, chứa `pr_prod_strat=`. Không tính: thẻ ngoài section product-recommendations (vd. phần chính của trang), input không có `data-swatch-url`, thẻ không có swatch. U2: lệnh phải ra FAIL (≥ 1 URL có 2 dấu `?`) trên code hiện tại trước khi sửa, rồi PASS (0 URL sai) sau sửa. | functional-qa | log lệnh + URL trang product + số input đã đọc + 2 kết quả FAIL/PASS | AC-F20-1 |
| AC-T01-N2 | N | Trên thẻ gợi ý, chọn swatch màu khác rồi mở link tiêu đề thì trang sản phẩm chọn đúng variant của màu đó. | Cùng trang như N1, desktop 1440×900: bấm một swatch không phải mặc định, đọc href của link tiêu đề trong cùng thẻ, mở; so `variant` trong URL cuối với `?variant=` của `data-swatch-url` của swatch đã bấm và với option màu đang chọn trên trang product. Ngưỡng: 3 giá trị khớp, thử ≥ 2 thẻ. | functional-qa | ảnh chụp trang product + URL cuối + log so sánh | AC-F20-1, AC-F20-3 |
| AC-T01-N3 | N | Hồi quy: thẻ ở collection (url không query) vẫn ra `<product.url>?variant=<id>` đúng một `?`. | Cùng script, trang một collection có ≥ 1 thẻ có swatch; mọi `[data-swatch-url]` trong lưới collection khớp `^/products/[^?]+\?variant=\d+$` (hoặc có tiền tố `/collections/…/products/…` nếu theme dùng); so với kết quả trên `dev` trước sửa của cùng thẻ: giống hệt. Không tính: thẻ trong section khác (header search, gợi ý). | functional-qa | log mọi URL + so sánh trước/sau | AC-F20-2 |
| AC-T01-P1 | P | HTML thêm ≤ 0 byte ngoài ký tự `&`/`?` (không thêm phần tử, không đổi số node thẻ). | Đọc `git diff -- snippets/product-card.liquid`: 0 dòng thêm/xóa có thẻ HTML (`<`…`>`) hay thuộc tính mới ngoài khối `{% liquid %}`/`assign`/`if`/`{% comment %}`; 0 hunk trong `{% stylesheet %}`/`{% style %}`/`{% javascript %}`; `git diff --stat` chỉ 1 file theme. Không tính: file docs đi cùng nhánh. | code-reviewer | trích diff + `git diff --stat` | AC-F20-4 |
| AC-T01-R1 | R | Diff chỉ ở vùng gán `swatch_url` (~260–266) của đúng 1 file; 0 đổi CSS/JS/schema/locale; 0 định dạng lại. | `git diff dev..HEAD --stat` = 1 file `snippets/product-card.liquid` (+ 2 file docs đã nêu); mọi hunk nằm trong dòng ~260–266; bảng "đoạn diff → AC/LƯU Ý" (U3). | code-reviewer | bảng hunk → dòng + `--stat` | AC-F20-4 |
| AC-T01-R2 | R | `shopify theme check --path .` 0 error và LiquidComplexity của `product-card` ≤ 124; code sạch §0.5 luật 1–5 không còn P1 (hàm/khối ≤ ~40 dòng, lồng ≤ 3, không lặp). | Chạy `shopify theme check --path .`, lọc `snippets/product-card.liquid`: 0 error; ghi số LiquidComplexity so với 124; bảng "Luật §0.5 → kết quả". Vượt 124 thì báo số, lead quyết. | code-reviewer | log theme check + số complexity + bảng §0.5 | AC-F20-4 |

Nhóm A: không áp dụng vì không đổi DOM, ARIA, CSS hay thứ tự focus; chỉ đổi chuỗi trong một thuộc tính `data-*`. Task xong khi: mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt, cổng của lead qua.
- **DoD tầng:** theo CLAUDE.md mục 9 (Task.01); ngân sách riêng: JS 0 B, CSS 0 B, DOM thẻ không đổi.
- **Lượt kiểm chứng:** code-reviewer (P1, R1, R2) + functional-qa (N1–N3), một lượt song song; functional-qa dùng storefront một mình (CLAUDE §13), tối đa 2 AC/lượt (N1+N2 một lượt, N3 lượt khác, hoặc trần ~22 lượt công cụ).
- **Đầu ra bàn giao:** `data-swatch-url` chỉ có một `?`; không có class/`data-*`/setting/token mới. Nhánh tài liệu C2: `docs/product-card-liquid.md` (nếu có mục swatch URL), và tách dòng 15 trong `docs/plans/product-recommendations.md` (doc-writer, không thuộc T01).

## 4. Rủi ro và điểm cần người quyết
- LiquidComplexity có thể vượt 124 vì thêm một `if`: mặc định báo số, lead quyết; không tách snippet trong FIX này.
- Trang gợi ý trên fixture có thể không có thẻ có swatch: functional-qa chọn product khác; không có thì CHƯA KIỂM kèm lý do.

## 5. Câu hỏi mở
1. Tên nhánh T01 dự kiến (`fix/fix-20-swatch-url-t01-frame`): lead/git-branch-manager xác nhận; mặc định như bảng mục 0.

## Lịch sử thay đổi
- 2026-12-15: tạo bản DỰ THẢO.
- 2026-12-15 (lead, G2a): AC-T01-P1 đổi cách kiểm sang đọc diff (`tools/qa/dom-count.cjs` không tồn tại; code-reviewer không dùng storefront). Thứ tự storefront: lượt 1 functional-qa trước sửa = N1 (FAIL) + N3 (ghi baseline); lượt 2 sau sửa = N1 + N2; N3 sau sửa đi cùng lượt 2 nếu còn trong trần lượt, không thì lượt 3. Tên nhánh do git-branch-manager đặt. Trạng thái: ĐÃ DUYỆT.
- 2026-12-15 (lead, U1): AC-T01-R2 "≤ 124" hiểu hai cách (số cũ 124 trong backlog đã lỗi thời; trên dev trước sửa = 120, không warning). Lead quyết: R2 = LiquidComplexity ≤ 120 và tổng warning `theme check --path .` = 5 như `dev` (không phát sinh warning mới). Lần sửa 1 (`if contains '?'`) ra 121 → làm lại không thêm nhánh rẽ.
