# stylesheet-comments — kế hoạch task (FIX-12)
Nguồn: plan `docs/plans/stylesheet-comments.md` (chốt 2026-12-11); không spec. Lập: task-planner. ĐÃ DUYỆT (lead, G2a 2026-12-11).

## 0. Tóm tắt
**Đường NHANH:** (1) không JS; (2) "không sửa file dùng chung" vi phạm hình thức (chạm 37 file) nhưng chỉ đổi chú thích, B2 có script so CSS chuẩn hóa; (3) 0 setting/trạng thái mới; (4) không ảnh LCP; (5) không dữ liệu động. Một task code, một lượt đo.

| Lựa chọn | Được | Mất | Hợp? |
|---|---|---|---|
| Nhanh: 1 task 37 file | 1 nhánh, 1 lượt kiểm, script chứng minh B2 | diff lớn khó đọc | Có (perf là cốt lõi §0) |
| Đầy đủ: chia 3–4 nhóm | diff nhỏ | nhiều nhánh, nhiều lượt kiểm | Không |
Đề xuất: nhanh; chấp nhận mất diff nhỏ vì N2 chặn hồi quy.

**Rủi ro perf:** (a) ảnh LCP: không · (b) JS lúc tải: không · (c) xê dịch: không (CSS giữ nguyên) · (d) file nạp mọi trang: CÓ, `styles.css` chặn render mọi trang, đây là mục tiêu giảm → perf-auditor cấp block: có (Task.06).

| Task | Áp dụng | Agent | File | Ước tính | Phụ thuộc | Nhánh |
|---|---|---|---|---|---|---|
| 01 | Có | css-builder | 37 file + script | ~1 ngày (chưa hiệu chỉnh) | không | `fix/fix-12-stylesheet-comments-t01-comments` |
| 02–05 | N/A: không markup, schema, JS, trạng thái, chuỗi mới (plan §3–5) | | | | | |
| 06 | Có | perf-auditor | không đổi | ~0,25 ngày | T01 lên theme dev | không nhánh |
| 07 | N/A: a11y không đổi; Lighthouse A11y ở T06 | | | | | |

## 1. AC block → AC task
B1 → T01-N1 · B2 → T01-N2, N3 · B3 → T06-P1, P2, P3 · B4 → T06-A1, T06-N1 · B5 → T01-R1, R2.

## 2. Thứ tự
T01 → lead đẩy theme dev → T06. Không chờ block chưa merge.

## 3. Chi tiết
### Task.01 — Chuyển chú thích ra khỏi `{% stylesheet %}` (css-builder, ~1 ngày)
- **Làm:** (1) viết `tools/qa/stylesheet-comments.cjs`, chỉ KIỂM, không sửa file theme: mặc định đếm `/*` trong mọi khối stylesheet của `sections/ blocks/ snippets/`; `--compare <ref>` lấy bản cũ bằng `git show <ref>:<path>` (execFileSync, không shell), bỏ chú thích, gộp khoảng trắng, so bản hiện tại; in khớp/lệch, mã thoát ≠ 0 khi lệch hoặc còn chú thích; ghi cách chạy ở đầu file, thêm 1 dòng `tools/qa/README.md`. (2) Chuyển chú thích của 37 file ra `{% comment %}` ngay trên thẻ theo plan §6, gộp vào khối comment/doc có sẵn. (3) `MOVE→base.css: <selector>`; chú thích tiếng Anh giữ nguyên văn, selector đứng trước.
- **KHÔNG làm:** đổi khai báo/markup/schema; sửa `assets/base.css`, `css-variables`, `text-style-presets`, `config/*`, `templates/*`, `{% style %}`.
- **File được phép sửa:** `docs/plans/stylesheet-comments.md`, `docs/tasks/stylesheet-comments.md`, `tools/qa/stylesheet-comments.cjs`, `tools/qa/README.md`, và 37 file (đối chiếu Grep `\{%-? *stylesheet`, không gồm `qa-*`):
  - `sections/`: announcement-bar, cart-drawer, collection-banner, countdown-timer, home, main-cart, main-collection, main-list-collections, main-search, newsletter-popup, quick-view, search-drawer, site-footer, site-header, slideshow, trust-icons
  - `blocks/`: _collection-card, _slide-video, header, header-button, header-text
  - `snippets/`: button, carousel, cart-line-item, facet-filters, icon, localization-form, menu-drawer, newsletter-form, overlay-dialog, pagination, product-card, product-card-sizes, quantity-input, slide-frame, social-icons, text-link
  - Mỗi tên là `<thư mục>/<tên>.liquid` (16+5+16=37).
- **LƯU Ý:**
  1. Chú thích nhiều dòng hoặc giữa khai báo: gỡ đúng `/* … */`, không nuốt `}`/`;`; gặp `/*` trong chuỗi `url()`/`content` thì giữ và báo lead (plan §8).
  2. Khối `{% comment %}` nằm NGOÀI, ngay trên thẻ (Liquid trong stylesheet lỗi, CLAUDE §3); nội dung không chứa `{% endcomment %}`; thẻ có thể là `{%- stylesheet`; tối đa MỘT khối comment liền thẻ mỗi file.
  3. Giữ UTF-8 không BOM (ký tự `→`) và kiểu xuống dòng của file.
- **AC:**

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T01-N1 | N | 0 chú thích trong stylesheet | `node tools/qa/stylesheet-comments.cjs` từ thư mục gốc: tổng 0, thoát 0, 37 file | code-reviewer | log | B1 |
| AC-T01-N2 | N | CSS chuẩn hóa giống bản `dev` | `… --compare dev`: 37/37 khớp, thoát 0; đối chứng: sửa 1 ký tự bản sao ở scratchpad, script phải báo lệch | code-reviewer | log + đối chứng | B2 |
| AC-T01-N3 | N | Không khối comment rỗng/trùng, không mất dấu MOVE | script in mỗi file: khối comment liền thẻ ≤ 1 và không rỗng; số `MOVE→base.css` cũ (`git show dev:`) = mới | code-reviewer | bảng file → khối, MOVE cũ/mới | B2 |
| AC-T01-R1 | R | Chỉ sửa file được phép; `+` chỉ là comment | `git diff --name-only dev` ⊆ danh sách trên; mọi dòng `+` trong 37 file nằm trong khối comment hoặc là dòng stylesheet đã gỡ chú thích (kiểm bằng AC-T01-N2) | code-reviewer | danh sách file, đếm dòng | B5 |
| AC-T01-R2 | R | `theme check` sạch, theme dev upload không lỗi | `shopify theme check --path .`: 0 error; log theme dev lead cung cấp: grep `Failed` = 0 | code-reviewer | lệnh + grep | B5 |
| AC-T01-R3 | R | Code sạch §0.5 cho script | bảng "Luật §0.5 → kết quả": không P1; một việc (kiểm), 0 ghi file theme, hàm ≤ ~40 dòng | code-reviewer | bảng luật | DoD tầng |

Nhóm P: không áp dụng (byte đo ở T06). Nhóm A: không áp dụng (CSS không đổi).
- **Task xong khi:** mọi AC ĐẠT kèm bằng chứng, DoD tầng theo CLAUDE.md mục 9, cổng của lead qua.
- **Lượt kiểm chứng:** code-reviewer (một lượt). Bỏ functional-qa, design-fidelity-qa, a11y-auditor: CSS không đổi, B2 do script.

### Task.06 — Đo perf trước/sau (perf-auditor, ~0,25 ngày, không đổi file)
- **Làm:** `tools/qa/lighthouse-store.mjs` với `BLOCK` đúng danh sách CLAUDE §1 (đối chiếu field `blocked` trong summary của "trước"), `/` và `/collections/all`, mobile, ≥ 5 lượt. "Trước" lấy từ `docs/perf/template-diag-20261211/{home,collection}-mobile-noplat/` (preview chỉ một bản theme; đo 2026-12-11).
- **LƯU Ý:** (1) không tính điểm "gần store thật" làm cổng (CLAUDE §1); (2) 403/429: thử lại tối đa 1 lần rồi báo CHƯA KIỂM (CLAUDE §13); (3) transferSize lấy từ `network-requests` của lhr.

| ID | Nhóm | Tiêu chuẩn | Cách kiểm, ngưỡng | Người kiểm | Bằng chứng | Chứng minh |
|---|---|---|---|---|---|---|
| AC-T06-P1 | P | transferSize `styles.css` giảm ≥ 40% | trung vị sau so trước, home và collection | perf-auditor | bảng byte, % | B3 |
| AC-T06-P2 | P | FCP không tệ hơn | FCP trung vị sau ≤ max của "trước" | perf-auditor | min/trung vị/max | B3 |
| AC-T06-P3 | P | Perf (BLOCK) trung vị không giảm | trung vị sau ≥ trước, ≥ 5 lượt mỗi bên | perf-auditor | summary json | B3 |
| AC-T06-A1 | A | Lighthouse A11y = 100 | mọi lượt home + collection mobile (BLOCK) | perf-auditor | summary json | B4 |
| AC-T06-N1 | N | Giao diện không đổi | dựa AC-T01-N2 (CSS giống hệt) và R1 (chỉ đổi comment); ảnh chụp: xem câu hỏi 1 | code-reviewer | tham chiếu hai AC | B4 |

Nhóm R: không áp dụng (không đổi file). **Task xong khi:** mọi AC ĐẠT hoặc CHƯA KIỂM có lý do.

## 5. Câu hỏi mở
1. B4 "pixel 0": preview chỉ một bản nên không có ảnh "trước" cùng điều kiện. Mặc định: coi N2 + R1 là bằng chứng; nếu cần ảnh thật, lead cấp baseline và giao design-fidelity-qa so 375/1440 home + collection. ĐÃ QUYẾT (lead 12-11): theo mặc định; plan B4 sửa cùng ngày.

## Lịch sử thay đổi
- 2026-12-11: bản đầu.
- 2026-12-11 (lead): duyệt G2a; câu hỏi 1 theo mặc định (B4 bằng chứng CSS giống hệt).
