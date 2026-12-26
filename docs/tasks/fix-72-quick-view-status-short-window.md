# FIX-72: câu báo của xem nhanh che nút carousel ở cửa sổ thấp, chữ 200 %

Cỡ S. Mức P2, nợ ghi ở `docs/quick-view-liquid.md` mục "Nợ P2 của xem nhanh ở chữ 200 %". Lead lập theo quyền tự nhận đề xuất (người dùng, 22:24 2026-12-26, tới 07:00 27-12).

## Dữ kiện
- `sections/quick-view.liquid:255-271`: câu báo `position: absolute` ở mép trên ảnh; khi 3D mở và focus nằm trong mô hình thì dời xuống bằng `translate` (108 px, chữ 200 % là 216 px).
- Đo thật trước đây ở 1440×600, chữ 200 %: câu 101 ký tự che hết 6 chấm và nút sang slide sau. Câu tiếng Anh thật (40 ký tự) không che hết nút nào ở trang tĩnh.
- Cột thông tin bên phải cuộn được, có nút mua: câu báo không được chuyển sang đè cột này (ca `info200`).

**Điều phối (viết):** Sửa: `sections/quick-view.liquid` ở nháp · Đọc: `snippets/carousel.liquid`, `snippets/product-model.liquid` · Trang thật: không · Chờ: -
**Điều phối (đo):** Sửa: `sections/quick-view.liquid` · Đọc: `snippets/carousel.liquid` · Trang thật: có · Chờ: phần viết

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện trước khi sửa: `cover200` với `HEIGHT=600`, 768 và 1440, câu 100 ký tự ra FAIL | `tools/qa/quick-view-3d-a11y.cjs` | css-builder |
| A1 | Sau khi sửa: không nút nào (carousel, 3D, đóng) bị câu báo che hết, 768 và 1440, cao 600 và 900, chữ 100 % và 200 %, câu 40 và 100 ký tự | ca `cover,cover200` | css-builder, a11y-auditor |
| A2 | Cả câu báo đọc được, không cắt chữ; vẫn là vùng live đó, mỗi câu báo đúng một lần | ca `shift`, đo scrollHeight | a11y-auditor |
| A3 | Cột thông tin: không control nào bị che hết khi Tab và Shift+Tab | ca `info200` | a11y-auditor |
| P1 | CLS 0 khi câu hiện và mất; CSS tăng ≤ 80 B nén; section vẫn dưới trần 6144 B raw nén gọn | ca `shift`, `css-size.cjs` | css-builder |
| R1 | Không đổi `snippets/carousel.liquid`, JS, locale; theme check 0 lỗi | git diff, theme check | code-reviewer |

Không làm trong FIX này, giữ ở nợ: hàng chấm đè một phần nút mở 3D ở 768 (3/9 điểm đo) và header phủ phần trên nút toàn màn hình (còn bấm được 76×52 px, trên mức 24×24).
Nếu không có cách CSS nào đạt A1 mà giữ được A2, A3: DỪNG, ghi HỎI LEAD kèm số đo từng cách đã thử.

## Lịch sử
- 2026-12-26 23:08: css-builder, trang tĩnh: 48/48 ca không nút nào bị che hết (bản gốc: 768 che 6 chấm; 1440 che 6 chấm, next và có lúc 3 nút 3D), CSS +19 B nén, CLS 0. LEAD DỪNG, CHỜ NGƯỜI DÙNG: cách này đổi vẻ ngoài ở chữ 100 % với mọi khách (câu báo cao hơn 8 px, đệm 8/16 còn 4/8, sản phẩm có video thì câu báo luôn cách mép trên 108 px) để sửa một ca P2 (chữ 200 %, cửa sổ cao 600, câu dài khoảng 100 ký tự). Lead đề xuất giữ nợ. Bản nháp: tools/qa/.state/drafts-20261226/fix72/. Nếu dùng: chép vào theme, đo cover, cover200, info200, shift ở 768 và 1440 (ca shift 1440 phải sửa điều kiện dòng 558), theme check, rà code.
