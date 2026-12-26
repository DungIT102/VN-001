# FIX-70: form nhận tin ở chân trang, ô email bị ép khi chữ phóng to

Cỡ S, AC do lead viết (người dùng cho lead tự nhận đề xuất tới 07:00 2026-12-27). P2, có từ trước, a11y-auditor thấy ở FIX-64.

**Vấn đề** (đọc code 2026-12-26): `snippets/newsletter-form.liquid`, luật `.newsletter-form--inline` có `grid-template-columns: minmax(0, 2fr) minmax(max-content, 1fr)`. Nút không bao giờ hẹp hơn nhãn, còn ô email được phép co về 0. Chữ 200 % hoặc nhãn nút dài: nút chiếm gần hết hàng, đè sát ô email, viền focus nằm trên nền trắng.

**Hướng:** khi không đủ chỗ cho cả hai thì nút xuống hàng dưới, chỉ bằng CSS, không media query theo px. Builder chọn cách (flex-wrap với cơ sở theo rem, hoặc container query) và nêu lý do. Thứ tự DOM hiện tại: ô, lỗi, nút.

**File được sửa:** `snippets/newsletter-form.liquid` (chỉ stylesheet và ghi chú CSS). Nơi gọi: `sections/site-footer.liquid:26` (inline), `sections/newsletter-popup.liquid:30` (popup, không được đổi).

## AC
| Mã | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| A1 (A) | Chữ 200 %, 320 và 375: ô email rộng ít nhất 8rem hoặc trọn hàng; ô và nút cách nhau ≥ 8 px; nhãn không bị cắt; viền focus của ô và nút không bị phần tử kia đè; không thêm cuộn ngang | trang tĩnh ba trình duyệt, rồi trang thật | css-builder, lead |
| A2 (A) | Nhãn nút 30 ký tự, chữ 100 %, 320: như A1 | trang tĩnh | css-builder |
| N1 (R) | Chữ 100 %, nhãn "Subscribe": ô, nút, dòng lỗi lệch ≤ 0,05 px (làm tròn của trình duyệt) so với bản cũ ở 320, 375, 768, 1440; bản popup lệch 0 px | đo trước, sau | css-builder |
| N2 (N) | Trạng thái lỗi: câu lỗi trọn hàng, đứng dưới ô email, trình đọc màn hình vẫn nối qua `aria-describedby`; thứ tự Tab ô rồi nút khớp thứ tự nhìn thấy | trang tĩnh | css-builder |
| P1 (P) | CSS tăng ≤ 150 B đã nén | `tools/qa/css-size.cjs` | css-builder |
| C4 (R) | Sau khi focus ô email và chờ Shopify chèn div.h-captcha: ô, nút, form lệch 0 px, ở inline và popup, 320 và 1440; hCaptcha vẫn nạp, không bị display none | trang thật | css-builder, lead |
| R1 | theme check 0; 0 chú thích trong stylesheet; naming không thêm FAIL; ghi chú CSS nói đúng; bản cũ phải FAIL A1 bằng cùng phép đo | lệnh, đọc diff | code-reviewer |

## Lịch sử
- 2026-12-26 22:30: lead lập, chờ lượt đo trang sản phẩm xong mới mở trình duyệt.
- 2026-12-26 22:44: css-builder xong ở nháp (scratchpad/nl-fix): đổi grid sang flex-wrap. Trang tĩnh ba trình duyệt: A1, A2, N2 ĐẠT, bản cũ FAIL A1 mọi ca (320: nút đè lên ô 13,7 px); P1 +4 B nén, gzip −2 B. N1: popup, 320 và 375 lệch 0; 768 và 1440 lệch 1/64 px ở Chromium, WebKit: lead đặt dung sai 0,05 px. Mất, lead chấp nhận: khi nút xuống hàng, câu lỗi nằm dưới nút; ở 320 chữ 100 %, nhãn dài hơn Subscribe vài ký tự cũng xuống hàng. Còn: rà code, trang thật.
- 2026-12-26 22:47: A1 ĐẠT trên trang thật (chân trang ở /collections/all, 320 và 375, chữ 100 và 200 %, Chromium, Firefox, WebKit: 12/12); bản cũ FAIL 2 ca (320: nút đè ô 18,5 px, ô còn 66 px). Script tools/qa/newsletter-inline-wrap.cjs. Trang dư ngang 80 px ở 320 và 25 px ở 375 giống nhau ở hai bản: lỗi header đã biết, chờ người dùng.
- 2026-12-26 22:47: code-reviewer: 0 P0, 0 P1, 3 P2, validate_theme VALID. P2-1 sửa câu ghi chú NF:103; P2-2 tài liệu (bảng câu cần thay ở báo cáo); P2-3 lead chốt: khi xếp chồng, câu lỗi nằm dưới nút. Còn phải đo: phần tử hCaptcha Shopify chèn sau khi focus ô email có chiếm chỗ trong hàng flex không.
- 2026-12-26 22:51: Trang thật, KHÔNG ĐẠT ca mới (AC C4): 8 giây sau khi focus ô email, Shopify chèn div.h-captcha (0 px) làm con cuối của form: 1440 ô hẹp 290,67 xuống 278,67 px; 320 form cao 44 lên 56 px (khe gap 12 px). Đo bằng scratchpad/nl-captcha.cjs. Giao css-builder vòng 2.
- 2026-12-26 23:00: Vòng 2 (css-builder): C4, C5, A1, P1, R1 ĐẠT. Phần tử hCaptcha đưa ra khỏi luồng bằng '> div { position: absolute }' cho cả inline lẫn popup; HEAD FAIL cả 4 ca (popup cũng cao thêm 12 px), tức lỗi có từ trước. Lead rà diff và đo lại nhãn, ô, nút ở Firefox, WebKit: 8/8. C4 mới đo ở Chromium. Chấp nhận mất: theme không được thêm div con trực tiếp trong form, đã ghi ở ghi chú CSS. Script: tools/qa/newsletter-captcha-gap.cjs.
- 2026-12-26 23:12: C4 ĐẠT cả Firefox và WebKit, inline và popup, 320 và 1440 (lead).
