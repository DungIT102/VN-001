# FIX-26: ảnh slideshow nhẹ hơn trên điện thoại

## Biên bản chốt
- 2026-12-17, người dùng "ok nhé" phương án A: dưới 48em, ảnh slide dùng bản ~550 px thay cho 750 px. Cùng cách với FIX-21 (banner collection).
- Được: ảnh slide 1 từ 77 KB còn 42 KB; home mobile giả lập qua proxy, 5 lượt: Perf 91 → 93, LCP 3.183 → 2.909 ms. Mất (chấp nhận): ảnh kém nét hơn một chút trên điện thoại. Desktop không đổi.
- Đã loại: chặn ảnh slide 2–3 hoặc ảnh sản phẩm (đo 5 lượt, điểm không tăng).
- Áp cho cả setting "Mobile image" và ảnh chờ của "Mobile video", vì chúng cùng đi qua `snippets/slide-frame.liquid`. Không setting mới.

## Việc
`snippets/slide-frame.liquid`: `<img>` dùng `sizes="(min-width: 48em) 100vw, 75vw"`; `<source media="(max-width: 47.99em)">` dùng `sizes="75vw"`.

## AC
| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| F26-N1 | 412 px, DPR 1,75: `currentSrc` của slide 1 có `width=550`, cả khi có ảnh mobile riêng; 1440 px DPR 1 vẫn `width=1500` | Playwright, `/` và fixture có ảnh mobile | lead |
| F26-P1 | Home mobile, 5 lượt: trung vị Perf ≥ 91 và LCP thấp hơn 3.183 ms; desktop trung vị ≥ 91 | `lighthouse-store-cookie.mjs`, proxy 9240 | lead |
| F26-P2 | `tools/qa/image-priority.cjs` ok mọi trang | script | lead |
| F26-R1 | Chỉ đổi `sizes` trong `slide-frame.liquid`; theme check và `validate_theme` sạch ở file này | `git diff`, lệnh | code-reviewer hoặc lead |

## Kết quả 2026-12-17
- N1 ĐẠT: 412 px DPR 1,75 tải 550 (cả `<source>` mobile); 375 px DPR 3 tải 1100; 1440 px tải 1500.
- P1 ĐẠT: home mobile 5 lượt Perf 93 [86–94], LCP 2.898 ms; desktop 3 lượt 95 [94–96]; A11y 100.
- P2 ĐẠT: image-priority.cjs 6/6. R1 ĐẠT: diff 2 chỗ `sizes` + 1 chú thích, validate_theme VALID.
- Còn: một lượt mobile 86 (LCP 3.929, nhiễu); LCP vẫn trên 2,5 s.

## Bổ sung FIX-27 (2026-12-17)
- Người dùng: "Hãy kiểm tra nếu cần thiết hãy cập nhật theo kích thước ảnh vào html nhé" (câu hỏi về độ nét Retina).
- Đo slide 1 (px tải / px cần khi phủ kín khung): MacBook 1440 DPR 2 2000/2850; desktop 1920 DPR 1 2000/1905; iPhone 390 DPR 3 1100/3795; 412 DPR 1,75 550/2158. Ba ảnh trên store chỉ rộng 2000 px.
- Sửa: `widths_list` thêm 2800. Sau sửa: 1440 DPR 2 chọn 2800; 1440 DPR 1 vẫn 1500; điện thoại vẫn 1100 và 550. Được: đủ nét hơn trên Mac khi ảnh gốc >= 2800. Mất: Mac tải nặng hơn khi ảnh gốc lớn.
- Không đổi cỡ trên điện thoại: bản 1500 nặng 313 KB so với 168 KB, nét hơn ít. Cách tốt hơn: merchant thêm Mobile image dọc.
