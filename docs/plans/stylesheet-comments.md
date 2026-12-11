# Kế hoạch: stylesheet-comments (FIX-12) — bỏ chú thích khỏi CSS gửi xuống trình duyệt

## 0. Biên bản chốt
- 2026-12-11, người dùng "A + 3 mặc định" (mốc template, sau đo nền `docs/reports/template-baseline-20261211.md` và chẩn đoán `docs/reports/template-diag-20261211.md`).
- Bối cảnh đo: `compiled_assets/styles.css` = 138.665 B raw / ~24,7 KB truyền (chặn render, MỌI trang; preview theme dev VÀ theme A không subsetting dù tài liệu Shopify nói có). Shopify không minify: chú thích `/* */` đi thẳng xuống trình duyệt. Ước tính trên nguồn 37 file: 135.556 B raw / 22.697 B brotli → bỏ chú thích 105.893 B / 12.329 B brotli (−46%).
- Phương án A: chuyển MỌI chú thích `/* … */` trong `{% stylesheet %}` ra `{% comment %}` đặt NGAY TRÊN thẻ `{% stylesheet %}` của cùng file (Liquid không xuất phần này). Luật CSS giữ nguyên từng ký tự (trừ chú thích và khoảng trắng thừa do gỡ chú thích).
  - Được: −~10 KB nén CSS chặn render mọi trang; giữ chú thích "vì sao"; 0 request mới; rủi ro gần 0.
  - Mất: chạm 37 file dùng chung trong một task; chú thích theo khối (ghi kèm selector) thay vì theo dòng.
  - Loại: B (tách CSS lớp phủ ra `assets/*.css` nạp không chặn: thêm request, phá §3, nguy cơ chớp), C (tối ưu `product-card.js` ~52 ms bootup: riêng theme đã TBT 0).
- Mặc định 1: đo Lighthouse trước/sau home + collection mobile, BLOCK script Shopify (CLAUDE §1), ≥ 5 lượt mỗi bên.
- Mặc định 2: luật mới CLAUDE §3 "không chú thích trong `{% stylesheet %}`", mục kiểm cho code-reviewer + tự kiểm cho css-builder.
- Mặc định 3: `docs/codebase-map.md` thêm bất thường "preview không subsetting styles.css".
- Ngoài phạm vi: `assets/base.css` (vùng nền tảng, nạp qua `stylesheet_tag`; nếu muốn bỏ chú thích ở đó: đề xuất trong `docs/foundation-requests.md`). Chú thích trong `{% style %}` và `{% javascript %}` (không có / không dùng).

## 1. AC của block
- B1 (perf): tổng chú thích `/*` trong mọi khối `{% stylesheet %}` của `sections/ blocks/ snippets/` = 0 (script đếm).
- B2 (không hồi quy): CSS mỗi file sau khi chuẩn hóa (bỏ chú thích, gộp khoảng trắng) GIỐNG HỆT trước khi sửa, 37/37 file.
- B3 (perf): `styles.css` truyền tải (lhr `network-requests` transferSize) giảm ≥ 40% trên home và collection mobile; FCP trung vị không tệ hơn trước (trong dao động min–max); Perf riêng theme (BLOCK) không giảm.
- B4 (a11y): A11y Lighthouse = 100 home + collection; giao diện không đổi, chứng minh bằng CSS chuẩn hóa giống hệt `dev` (B2) + diff chỉ chú thích (lead quyết 12-11 ở G2a: preview chỉ một bản theme nên không có ảnh "trước" cùng điều kiện; so CSS chặt hơn so pixel).
- B5 (ranh giới): chỉ sửa trong khối chú thích/stylesheet của các file có `{% stylesheet %}`; `shopify theme check --path .` 0 error; theme dev upload thành công (không "Failed").

## 2. File và chủ sở hữu
| File | Chủ | Việc |
|---|---|---|
| 37 file `sections/ blocks/ snippets/*.liquid` có `{% stylesheet %}` (danh sách: script đếm) | css-builder | chuyển chú thích ra `{% comment %}` trên thẻ |
| `tools/qa/stylesheet-comments.cjs` (mới) | css-builder | đếm chú thích + so sánh CSS chuẩn hóa trước/sau (đọc bản trước từ `git show dev:<file>`) |
| `CLAUDE.md` §3, `.claude/agents/code-reviewer.md` B, `.claude/agents/css-builder.md` tự kiểm | lead | luật mới |
| `docs/codebase-map.md` | lead | bất thường subsetting |

## 3–4. Cây block / Schema
Không đổi.

## 5. Hợp đồng DOM
Không đổi (không đổi selector, class, markup).

## 6. Nhà của quy tắc CSS
Không đổi tầng; chỉ bỏ chú thích. Dạng khối chú thích:
```
{% comment %}
  CSS notes (kept out of the shipped stylesheet):
  - .selector: why …
  - MOVE→base.css: .selector — …
{% endcomment %}
{% stylesheet %}
```
Nếu file đã có `{% comment %}`/`{% doc %}` ngay trên thẻ: gộp vào khối đó, không tạo hai khối liền. Chú thích tiếng Anh như cũ (giữ nguyên văn, thêm selector đứng trước).

## 6b. Module và trách nhiệm
Không đổi trách nhiệm file. Script `stylesheet-comments.cjs` một việc: kiểm (không sửa file theme).

## 7. Ngân sách
CSS styles.css: kỳ vọng ~12–13 KB brotli (trần: ≤ 60% bản trước). JS 0 đổi. DOM 0 đổi.

## 8. Phạm vi ảnh hưởng
Mọi trang (styles.css). Rủi ro chính: gỡ nhầm phần CSS khi xóa chú thích nhiều dòng hoặc chú thích nằm giữa khai báo → B2 bắt được. Đường đi: nhanh (không JS, không đổi luật CSS); 1 task code + 1 lượt đo.
