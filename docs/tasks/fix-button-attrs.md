# fix-button-attrs — task (FIX-10)
Nguồn: `docs/plans/fix-button-attrs.md` (chốt 2026-12-07). Lập 2026-12-07. DỰ THẢO.

## 0. Tóm tắt
**Đường:** nhanh, 1 task gộp. 12.2: (1) không JS đạt; (2) sửa file chung `snippets/button.liquid` KHÔNG đạt; (3) 0 setting/trạng thái mới đạt; (4) không ảnh LCP đạt; (5) không dữ liệu động đạt. Vẫn nhanh vì diff chỉ là khoảng trắng; rủi ro file chung bù bằng AC so HTML. Lead duyệt.
Được/Mất: nhanh được 1 nhánh, 1 lượt, mất axe chạy lại; đầy đủ thừa vì DOM không đổi.

**Rủi ro perf:** (a) ảnh LCP: không · (b) JS lúc tải: không · (c) xê dịch: không (chỉ khoảng trắng) · (d) file nạp mọi trang: không (snippet theo nơi dùng) → perf-auditor: không.
Task.01 · liquid-builder · ≤ 0,25 ngày (ước tính ban đầu) · nhánh `fix/FIX-10-button-attr-whitespace` · không phụ thuộc. Task.02–07: N/A (không CSS/JS/trạng thái/chuỗi).

## 1. AC block → AC task
AC-1 → N1 · AC-2 → R1 · AC-3 → P1, A1.

## 3. Task.01 — khoảng trắng thuộc tính + bỏ preset trùng
- **Làm:** lưu HTML `dev` trước sửa (scratchpad); trong `snippets/button.liquid` mỗi thuộc tính có điều kiện in kèm một dấu cách trong thân `if`; bỏ khóa `settings` của `button_1`, `button_2` trong preset `blocks/header-button.liquid`.
- **KHÔNG làm:** đổi tham số, thứ tự, giá trị thuộc tính; đụng CSS/JS/locale; mở PRD-08.
- **File được phép sửa:** `snippets/button.liquid`, `blocks/header-button.liquid`, `docs/plans/fix-button-attrs.md`, `docs/tasks/fix-button-attrs.md`.
- **LƯU Ý:**
  1. `button.liquid:86–98`: `{%- -%}` làm thuộc tính dính nhau; dấu cách phải nằm TRONG thân `if` (kế hoạch, Vấn đề 1).
  2. Dòng 90 nhánh `type="button"` đã có dấu cách: không để thành hai.
  3. Giữ `{% doc %}`, dòng 99 `{{ attributes }}`, thứ tự thuộc tính.
  4. `header-button.liquid:127–128` trùng default `blocks/button.liquid` (`label` :73, `style` :56): chỉ còn `"type": "button"`.
  5. Snippet dùng ở blocks/button, cart-drawer, countdown-timer, main-cart, main-search, newsletter-form; impact-map thuộc nhánh tài liệu C2.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | Thuộc tính cách nhau một dấu cách; tập thuộc tính và giá trị mỗi nút khớp `dev` @4997ec0 | `curl -s` qua proxy 127.0.0.1:9239: `/`, `/cart`, `/search?q=a`, `/?view=qa-site-footer`, `/?view=qa-countdown-timer`; dò thẻ mở nhiều dòng của nút class `button`: sau khi bỏ nội dung trong dấu nháy kép, ký tự ngay sau dấu nháy đóng KHÔNG là chữ cái/`-` (0 thuộc tính dính) và không có dấu cách thừa trước `>` (lead sửa 2026-12-07: regex cũ khớp cả `="giá trị`); so thuộc tính chuẩn hóa với bản trước: 0 khác biệt | functional-qa | số khớp, diff rỗng | AC-1 |
| AC-T01-R1 | R | Preset trùng default = 0; diff ⊆ 4 file được phép | `node tools/qa/preset-dupes.cjs` 0 ở `blocks/header-button.liquid`; `git diff --name-only dev..HEAD`; `shopify theme check --path .` 0 error; `validate_theme` sạch; theme dev upload 200/302 | code-reviewer | log lệnh | AC-2 |
| AC-T01-P1 | P | 0 byte CSS/JS đổi | `git diff --stat dev..HEAD`: không `assets/`, không dòng `{% stylesheet %}`/`{% style %}`/`<script` | code-reviewer | diff stat | AC-3 |
| AC-T01-A1 | A | Không vi phạm a11y mới (1.3.1, 4.1.2) | Đọc code, không chạy axe: diff chỉ khoảng trắng, `aria-label`/`disabled`/`type` còn nguyên; dựa N1 | code-reviewer | file:dòng diff | AC-3 |

**Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng đạt (CLAUDE.md mục 9), cổng lead qua.
- **Lượt:** code-reviewer + functional-qa, một lượt (functional-qa chỉ curl).
- **Bàn giao:** snippet in thuộc tính sạch, hook/thứ tự không đổi; preset chỉ `"type": "button"`; doc-writer cập nhật impact-map.

## 5. Câu hỏi mở
1. Lead: `/cart` cần giỏ có hàng; mặc định seed bằng `CART_VARIANT_IDS` (CLAUDE.md mục 13).
