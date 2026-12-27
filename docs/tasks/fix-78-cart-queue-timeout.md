# FIX-78: hàng đợi giỏ kẹt khi máy chủ không trả lời; ghi chú mất khi Back lúc đang gửi số lượng

Cỡ S+. Có từ trước FIX-76. Người dùng đồng ý sửa `assets/cart-drawer-update.js` 2026-12-27 12:50 (file có phần dàn dòng chưa commit của họ: GIỮ NGUYÊN).

## Dữ kiện (đọc code 27-12)
- `attach()` giữ một hàng đợi, mỗi lúc MỘT request (`busy`, `drain`, `run`). Không request nào có giới hạn thời gian: `post` (dòng 48), `readItems` (346), `load` (545), `send` trong `runJob`.
- Tái hiện lỗi 1: `cart-note-early.cjs chromium 1440 "^CAP (page attached|drawer)"`: ghi chú treo thì nút + không gửi gì, 3 ca FAIL ở cả 4 cấu hình trình duyệt.
- Lỗi 2 (đọc code, CHƯA tái hiện): `saveNote` khi `busy` chỉ đặt `wantNote`; trang bị hủy trước khi `drain` tới lượt thì mất ghi chú. Từ FIX-76, loader phát `change` lúc `pagehide` nên `saveNote` có chạy.
- Đường lỗi sẵn có của `drain` (catch): `load(ctrl)` đồng bộ lại rồi báo `data-error-network`; `writeNote` hỏng thì `settleNote(false)` báo ghi chú chưa lưu. Dùng lại, không thêm câu chữ hay khóa locale.

**Hướng lead đề xuất**
1. Mỗi request có trần thời gian, một hằng có tên, 15 s (gồm cả đọc thân trả lời), vẫn dừng theo `signal`. Hết trần thì đi vào đường lỗi sẵn có. 15 s: mạng 3G chậm vẫn kịp, khách không bị kẹt mãi.
2. Module nghe `pagehide` (theo `signal`): còn `wantNote` thì gửi ngay bằng `writeNote` (đã `keepalive`), không chờ hàng đợi.
Có cách tốt hơn thì nêu kèm Được/Mất, không tự đổi hướng.

**Điều phối (viết):** Sửa: `tools/qa/.state/drafts-20261227/fix78/cart-drawer-update.js`, `tools/qa/cart-note-early.cjs` · Trang thật: có, sau lượt đo Firefox/WebKit
**Điều phối (đo cuối):** Sửa: `assets/cart-drawer-update.js` · Trang thật: có · Chờ: phần viết, rà code

## AC
| Mã | Đạt khi | Cách kiểm | Ai |
|---|---|---|---|
| N1 | Tái hiện trên bản hiện tại: 3 ca CAP FAIL; ca mới "bấm +, `cart/change.js` chậm 3 s, gõ ghi chú, Back ngay" ở `/cart` và rời trang ở ngăn giỏ (ghi rõ nếu KHÔNG tái hiện) | `cart-note-early.cjs` | js-builder |
| N2 | Ghi chú treo mãi: trong 15 s ±1 hàng đợi chạy tiếp, nút + đúng số ở `/cart.js`, báo ghi chú chưa lưu đúng một lần, chữ còn trong ô | cùng script | js-builder, lead |
| N3 | `cart/change.js` treo mãi: sau 15 s ±1 giỏ vẽ lại theo máy chủ, báo lỗi mạng đúng một lần, bấm + lần sau chạy; request đọc giỏ (`cart.js`, `?sections=`) treo cũng không kẹt | cùng script | js-builder, lead |
| N4 | Ca Back lúc đang gửi số lượng: ghi chú VÀ số lượng đều đúng trên máy chủ; ghi chú không đổi thì 0 request thừa | cùng script | js-builder, lead |
| N5 | Không hồi quy: trọn `cart-note-early` (gồm 3 ca CAP, bỏ dòng bỏ qua), `cart-hold` 13/13, `cart-sheets` note, early, redraw, live, công cụ sửa dòng giỏ | Chromium 1440, 375, Firefox, WebKit | lead |
| A1 | Hết trần: focus không nhảy, thông báo qua vùng live đúng một lần, `aria-busy` được gỡ | cùng script | js-builder, lead |
| P1 | ≤ +250 B gzip so với 5143 B; 0 request thêm khi bình thường | `js-size.cjs` | js-builder |
| R1 | Chỉ đổi phần cần; phần dàn dòng của người dùng còn nguyên; hợp đồng `attach`/`enqueue`/`send` với các module công cụ không đổi; naming FAIL=0; theme check 0 lỗi; 0 P0/P1 | git diff | code-reviewer |

## Lịch sử
- 2026-12-27 12:52: lead lập.
- 2026-12-27, js-builder, bản nháp, Chromium 1440: N1 tái hiện (3 ca CAP kẹt > 30 s; N4 mất ghi chú ở /cart, ngăn giỏ, cả hai cùng lúc); N2, N3, N4, A1 ĐẠT; P1 +132 B gzip. Lead chấp nhận: /cart không có câu báo ghi chú chưa lưu (có từ trước, chữ còn trong ô, Checkout vẫn gửi); script đo 14–17 s vì gồm vòng change.js. Kẹt tối đa theo chuỗi 30–45 s. Đã áp vào assets/, chờ rà code rồi đo N5.
- 2026-12-27 14:0x, code-reviewer: 0 P0/P1, 3 P2. Sửa: hai câu chú thích. Backlog: cart-line-edit.js khi add.js hết trần. Chấp nhận: hai ghi chú gửi song song lúc rời trang có thể áp ngược thứ tự (trước đây mất hẳn bản mới). lessons-baseline cập nhật vì dòng readItems đổi chữ (fetch thành request), vẫn 35 phát hiện.
- 2026-12-27, lead đo N5 và A1 trên trang thật (theme dev, WebKit qua proxy 9242): cart-sheets note, early, redraw, live 0 FAIL; cart-line-key 0; cart-line-edit-save, -fail, race 0; cart-note-early chromium 1440 và 375, firefox 1440, webkit 375 ĐẠT; cart-hold chromium 1440, webkit 375 ĐẠT. Safari lần đầu báo 8 ca: 7 ca do phép đo (request bị hủy khi rời trang bị ghi là lỗi trang; Safari không đặt focus vào nút khi bấm chuột), 1 ca do lệnh chuyển trang của Playwright bị hủy; chỉnh hẹp trong hai script rồi chạy lại cả 8: ĐẠT. A1 do bộ đo của lead chạy, không có lượt a11y-auditor riêng. CHỜ NGƯỜI: iPhone thật.
