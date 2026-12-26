# fix-sticky-zoom: thanh mua dính vẫn gọn khi chữ phóng 200 % (FIX-56)
Cỡ S, lead tự viết AC (2026-12-26). Code đã có ở thư mục chính, chưa commit.

**Chuyện:** ở 375 px, chữ 200 %, thanh mua cao khoảng 230 px trong khi `--stf-sticky-buy-space` chỉ chừa 161 px, nên thanh che nội dung ở cuối trang và câu báo của `product-set`.
**File được phép sửa:** `snippets/sticky-buy.liquid` (chỉ khối `{% stylesheet %}` và chú thích ngay trên)
**Chỉ đọc:** `assets/base.css`, `snippets/css-variables.liquid`, `snippets/product-form.liquid`, `docs/impact-map.md` (Grep `sticky-buy`)
**KHÔNG làm:** đổi markup, JS, schema, locale, tên class, tên biến.

## AC
**Ai:** CR code-reviewer; FN functional-qa
| ID | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Chữ cỡ thường: kích thước ảnh, nút, khoảng cách ở mọi màn hình ≥ 320 px không đổi so với HEAD | tính từng `min()` theo token ở 320 px | CR |
| N2 | 375 và 320 px, chữ 200 %: thanh cao không quá `--stf-sticky-buy-space` | trang thật | FN |
| A1 | Chữ bị cắt bớt vẫn còn đủ trong DOM và khách xem được đầy đủ ở nơi khác trên trang; nút giữ tên truy cập; vùng chạm ≥ 24×24 px ở 320 px | đọc code | CR |
| N3 | Hết hàng, chữ 200 %, khung 320 px, nhãn nút dài (`Sold out` và `Nicht mehr verfügbar`): nút tùy chọn rộng ≥ 24 px, 0 cuộn ngang, không chữ nào tràn khỏi nút, thanh cao không quá `--stf-sticky-buy-space`; N1 vẫn đúng | trang tĩnh, đo hộp bằng Playwright, trước và sau | FN |
| R1 | CSS đúng mọi luật nhóm CSS trong gói việc; 0 P0/P1 | đọc trọn khối `{% stylesheet %}` | CR |
| R2 | Mỗi đoạn diff phục vụ N1, N2 hoặc A1; mỗi chỗ khó hiểu có lý do trong chú thích trên thẻ | `git diff HEAD` | CR |
| R3 | `shopify theme check --path .` 0 error ở file này; `validate_theme` sạch | chạy lệnh | CR |

## Lịch sử task
- 2026-12-26: dùng làm task thử cho gói việc `brief.cjs` (`docs/plans/rules-layers.md`).
- 2026-12-26, code-reviewer: 0 P0/P1, 2 P2; N1, A1, R1, R2, R3 ĐẠT (theme check 0 lỗi, validate_theme VALID). P2-1 rem trong @container và trần vw: giữ, lý do đã có ở chú thích, chờ câu ngoại lệ trong luật. P2-2 có từ trước: hết hàng, chữ 200 %, 320 px, nhãn dịch dài có thể ép nút tùy chọn dưới 24 px: ghi nợ. **N2 CHƯA KIỂM** (functional-qa, trang thật): thêm ca hết hàng, không tùy chọn có giá so sánh, nhiều tùy chọn tên dài.
- 2026-12-26, css-builder làm N3 (P2-2) trên bản nháp tools/qa/.state/fix56-n3/snippets/sticky-buy.liquid, CHƯA chép vào snippets/: thêm @container (width < 15rem) .sticky-buy__button { max-width: 65%; padding-inline: var(--stf-space-4); } ngay sau luật nút gốc, kèm một dòng chú thích. Lead chạy lại measure.cjs (trang tĩnh): trước 5 ca FAIL, sau 0; ca không tùy chọn ở 320 cao 321 → 141 px. Builder đo N1: 12 ca lệch 0 px. CÒN: chép vào thư mục chính khi có lượt Shopify, code-reviewer (RÀ NHỎ), theme check, validate_theme, đo lại bằng font thật (trang thử dùng Arial; ca nhãn dài chữ HOA ở 320 chỉ dư khoảng 5 px) cùng N2.
- 2026-12-26 03:23: N3 đã chép vào snippets/. code-reviewer (RÀ NHỎ) phần N3 và FIX-63: 0 P0/P1; CR1-CR3, R1 ĐẠT; theme check 264 file 0 lỗi, validate_theme hai file VALID; 2 P2 để lại (gộp hai khối @container khi có dịp; docs/notify-form-liquid.md:61 sửa ở nhánh tài liệu). Trang thật, Chromium, font thật, chữ 200 %, 375 và 320 px: 16/16 ca ĐẠT N2 và N3, thanh cao 105-141 px so với chỗ chừa 161 (tools/qa/sticky-buy-zoom.cjs bar; đã ẩn header và nút Add to cart chính vì hai chỗ đó làm trang rộng 400 px: nợ header có từ 24-12, FIX-64). FIX-63: tương phản chữ lỗi 4 scheme 6,16-18,88:1, ĐẠT. Nhãn dài và giá so sánh ở sản phẩm không tùy chọn là giả lập trong trang.
- 2026-12-26 03:27: đo lại 32/32 ĐẠT Chromium (100 % và 200 %); WebKit 31/32, ca trượt do script, chưa chạy lại. COMMIT 70ac0e1d (FIX-56), 2bae8e82 (FIX-63), cục bộ. Nợ: WebKit chạy lại, Firefox, iPhone, NVDA.
