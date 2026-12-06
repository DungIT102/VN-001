# Block Spec: site-footer (PRD-12b)

Nguồn: ẢNH PNG ngoài repo `C:\Users\Le Dung\Desktop\sources\` (không Figma). Ngày 2026-12-06. Chỉ SỰ THẬT và câu hỏi.
Cách đo: Chromium + Playwright (`tools/`), canvas `getImageData` trên file PNG. GIẢ ĐỊNH 1 px ảnh = 1 CSS px, sai số ±2 px (ảnh chụp trong editor, preview rộng 1293). Script ở scratchpad `sf1-4.cjs`. 1rem = 16px.
Nhiễu: `Footer-Trust icons_01.png` có tint xanh nhẹ do Footer đang chọn (nền #181a1e, trắng #f7f9fd). Ngoài vùng block chọn, `FOOTER_01.png` không tint: nền #1c1c1c, chữ #ffffff; ưu tiên giá trị này.

## 1. Ảnh đã đọc (WxH)
`Footer-Trust icons_01.png` 1596x725 (nguồn đo chính) · `FOOTER_01.png` 1608x489 (Newsletter đang chọn) · `FOOTER_02__SETTING.png` 301x663 (panel Footer, cắt đáy) · `footer - links setting.png` 293x437 · `footer - text setting.png` 293x468 · `Footer group.png` 270x128 · `Newsletter Popup-01.png` 1587x999 và `-02.png` 293x863 (đối chiếu).
KHÔNG có: ảnh mobile; panel block Newsletter; trạng thái lỗi/thành công/focus/hover; ảnh social, ngôn ngữ.

## 2. Cấu trúc
- Footer group: Trust icons, rồi Footer. Section Footer > "Add block" (không thấy bộ đếm tối đa) > `Newsletter – Newsletter`, `Links – Footer menu`, `Text – About`.
- Hàng trên, 3 cột: (1) Newsletter: "NEWSLETTER", giới thiệu "SIGN UP TO OUR NEWSLETTER TO RECEIVE EXCLUSIVE OFFERS.", form (ô e-mail và nút cùng hàng), chú thích 2 dòng "BY SIGNING UP TO OUR NEWSLETTER, YOU AGREE WITH OUR PRIVACY POLICY."; (2) Links: "FOOTER MENU", 1 mục "SEARCH"; (3) Text: "ABOUT" + đoạn 3 dòng.
- Kẻ ngang toàn bề rộng, rồi hàng dưới: TRÁI selector quốc gia (cờ, "VIETNAM (VND ₫)", chevron xuống); PHẢI xếp dọc "© 2026 - DEV-SOMEHOW POWERED BY SHOPIFY" và 6 logo thanh toán (Visa, Mastercard, Amex, PayPal, Diners, Discover).
- KHÔNG thấy: social, selector ngôn ngữ, Follow on Shop (setting đều bật): vị trí chưa xác định (Q5).
- Gợi ý HTML (dữ kiện): `<footer>`; Links = `<nav>` có nhãn + `<ul>`; ô e-mail có `<label>`; selector = nút; logo thanh toán = danh sách có nhãn.

## 3. Setting trên panel (nguyên văn)
`footer_color_scheme` đã có (`config/settings_schema.json:469`). `theme-settings.csv` KHÔNG có `show_country_*`, `show_language_selector`, show social/payment/powered by.
**Section "Footer"** (cắt đáy, có thể còn setting dưới: Q2):
| Nhãn | Kiểu | Chọn | Trùng toàn cục? |
|---|---|---|---|
| Color scheme (+ "Edit scheme") | color_scheme, 7 ô | ô tối thứ 2 | TRÙNG `footer_color_scheme` |
| Show social media (info "Configure your social links in your brand settings or your theme social media settings.") | checkbox | bật | link ở `social_*_link` (`settings_schema.json:1814-1866`); cờ bật/tắt chưa có |
| Show payment icons | checkbox | bật | chưa có |
| Show "Powered by Shopify" | checkbox | bật | chưa có |
| (header) Country/region selector (info "To add a country/region, go to your markets settings.") | | | |
| Show country/region selector, Show country name, Show country flag | checkbox x3 | bật | TRÙNG ý `show_country_selector/name/flag` của `site-header.liquid` (:488,:493) |
| (header) Language selector (info "To add a language, go to your language settings.") | | | |
| Show language selector | checkbox | bật | trùng `show_language_selector` (`site-header.liquid:504`) |
**Block Links:** Menu (info "This menu won't show dropdown items.") link_list = "Footer menu"; Collapse on mobile = bật; Show menu title = bật; Title (richtext AI/B/I/link, hint "Replaces default menu title") = rỗng; Remove block. Repo chưa có setting link_list cho footer.
**Block Text:** Heading (AI/B/I/link) = "About"; Content (AI, "Aa", B, I, link, list chấm, list số) = "Use this text area to tell your customers about your brand and vision. You can change it in the theme editor."; Show Follow on Shop = bật (info "To allow customers to follow your store on the Shop app from your storefront, Shop Pay must be enabled. Learn more"); Remove block.
**Block Newsletter:** KHÔNG có ảnh panel (Q3). Popup đã có "Heading", "Button text", "Text", "Secondary text" (`newsletter-popup.liquid:255-276`): có thể trùng nghĩa, chưa xác nhận.

## 4. Bố cục desktop (`Footer-Trust icons_01.png`, preview x 296..1588)
| Mục | Đo |
|---|---|
| Lề trái / phải nội dung | x=326 / 1558: ~30 px (`--stf-pd-desktop` = 32, khớp ±2); nội dung rộng ~1232 |
| X đầu cột | 326, 928, 1175 (cách mép 0/602/849); cột 3 rộng 383; gap giữa cột chưa tách được |
| Ô e-mail | x 326..612 (rộng 287), y 423..467 (cao 45) |
| Nút | x 625..773 (149), cao 45; gap ô-nút 12; form rộng 448 |
| Nhịp dọc | top Footer y=276; cap-top tiêu đề 354 (≈78 trên); tiêu đề→giới thiệu 33; giới thiệu→ô 27; ô→chú thích 20; chú thích đáy 512→kẻ 594 = 82 |
| Kẻ ngang | y=594, x 296..1588 (tràn, không theo lề) |
| Hàng dưới | kẻ→© 44; © y 638-647; logo y 664..687 (24 cao), cách © 16; cờ 20x15; padding đáy ≥35 (ảnh cắt, chưa biết) |
| Logo | 6 logo ~38x24, pitch 54-55 (gap ~16), mép phải 1557 = mép phải © |
Text 3 dòng pitch ~16.5, rộng tối đa 358. Mobile: chưa có ảnh mobile (chỉ biết có "Collapse on mobile"); điểm gãy chưa có. Nhiều mục Links hay chữ dài: chưa xác định (Q8).

## 5. Chữ (đều IN HOA, dù nội dung gõ thường)
Cap-height: tiêu đề, giới thiệu, Links, Text, ©, quốc gia = 10 hàng; placeholder và chữ nút = 9; line pitch ~16.5.
| Loại | Ánh xạ gần nhất | Ghi chú |
|---|---|---|
| Tiêu đề cột | `--stf-fs-md` (desktop 13), `.heading-md`/`.body-md`; medium/semibold nhìn bằng mắt | preset CHƯA CHẮC |
| Giới thiệu, Links, Text, ©, quốc gia | `.body-md` (13, `--stf-lh-md` 20) | pitch 16.5 KHÔNG khớp lh-md 20, lh-sm 18, lh-xs 16 |
| Chú thích | `.body-xs`(11) hoặc `.body-md` | CHƯA ÁNH XẠ |
| Placeholder, nút | `.body-sm` (12; như popup `newsletter-popup.liquid:46`) | nút cao 45 ≈ `--stf-bh-md` 44 |
In hoa: `type_*_uppercase` mặc định false (`settings_schema.json:641,741,1075`): chưa rõ cái nào (Q9). Letter-spacing hơi rộng: bậc `--stf-ls-wider-*` không đo được.

## 6. Màu (scheme-2: bg #111111, text #ffffff, text_secondary .8, border .1, input_bg #111111, input_text #ffffff, input_border .4, button_primary_bg #ffffff, button_primary_text #111111)
| Thuộc tính | Pixel | Token | Ghi chú |
|---|---|---|---|
| Nền Footer | #1c1c1c | `--stf-scheme-bg` #111111: LỆCH | động theo scheme |
| Chữ chính | #ffffff | `--stf-scheme-text` | khớp |
| Chú thích | #a1a3a7 (tint) ≈ trắng 60% = #a4a4a4 | `--stf-scheme-text-secondary` (.8 = #d2d2d2): KHÔNG khớp | độ mờ .6 chưa có token |
| Kẻ | #333333 (FOOTER_01 y=354) | `--stf-scheme-border` + `--stf-border-thin` | khớp |
| Ô e-mail nền | #f5f9fd (tint) ≈ #ffffff | `--stf-input-bg` #111111: LỆCH | ô sáng trên nền tối (Q4) |
| Viền ô | rim 1 px #dbdde1 (tint) | `--stf-input-border` (.4): KHÔNG khớp | |
| Placeholder | tối nhất #595c64 (tint) | `--stf-input-text` #ffffff: LỆCH | màu thật chưa biết |
| Nút nền / chữ | #f5f9fd / #02040a | `button_primary_bg` #ffffff / `button_primary_text` #111111 | khớp ±tint |
| Khoảng cách | gap form 12, ~30, ~78/82, 44, 33/27/20, 16 | `--stf-space-12`, `--stf-space-16`, `--stf-pd-desktop` 32, `--stf-space-80`; 44 ≈ `--stf-space-48`; 33/27/20 không token | không làm tròn |
| Bo góc, bóng | vuông, không | N/A | |

## 7. Tương phản (WCAG 2.x, tính bằng Node)
| Cặp | Hex | Tỉ lệ | Kết quả |
|---|---|---|---|
| Chữ chính / nền | #ffffff / #1c1c1c | 17.04 | Đạt |
| Chú thích .6 / nền | #a4a4a4 / #1c1c1c | 6.84 | Đạt |
| Placeholder / nền ô | #595c64 / #f5f9fd | 6.32 | Đạt (màu thật ≥ giá trị này) |
| Chữ nút / nền nút | #02040a / #f5f9fd | 19.38 | Đạt |
| Ô sáng / nền trang (ranh giới UI) | #f5f9fd / #1c1c1c | 16.11 | Đạt |
| Rim ô / nền trang | #dbdde1 / #181a1e | 12.81 | Đạt (rim/nền ô 1.29, không là ranh giới) |
| Nút nền / nền trang | #f5f9fd / #1c1c1c | 16.11 | Đạt |
| Kẻ / nền | #333333 / #1c1c1c | 1.35 | trang trí, không áp dụng |
Theo token: scheme-2 text 18.88, secondary 12.12, mờ .6 7.22, input_border 3.81. scheme-1: 18.88 / 5.92 / mờ .6 = 4.95 / input_border 3.32. scheme-3 (#785c43): text 6.16, secondary 4.62, mờ .6 = **3.37 TRƯỢT**, input_border = **2.35 TRƯỢT** (UI <3). scheme-4: 14.83 / 9.99 / 6.27 / 3.62.
Cặp trượt: trong ảnh 0; có điều kiện 2 (scheme-3: chú thích .6; viền input). Vùng chạm: ô và nút cao 45 (đạt); liên kết, ©, selector quốc gia chỉ cao chữ ~10: chưa xác định (Q8). Focus: không có trong thiết kế.

## 8. Form Newsletter
- Nhãn ô: không thấy nhãn hiển thị; placeholder "E-MAIL" (popup repo: nhãn ẩn "Email"). Nút "SUBSCRIBE". Chú thích khác chữ popup ("By entering your address, you confirm that you have read our privacy policy.").
- Thấy: default (ô rỗng). THIẾU: lỗi, thành công, focus, hover, disabled/đang gửi (Q6). Popup đã có lỗi `aria-invalid` và `success` (`newsletter-popup.liquid:37-39,61,73`; `locales/en.default.json:113-118`): tham chiếu, không phải thiết kế footer.
- Khác popup: footer ô và nút cùng hàng, nút sáng, viền ô gần nền; popup xếp dọc, nút đen.
- Hover/focus của liên kết, nút quốc gia: không có. Rỗng (Links không menu, Text rỗng, 0 block): không có.

## 9. Chuyển động, tài nguyên, i18n
- Chuyển động: không dữ kiện ("Collapse on mobile" ngụ ý accordion; animate height là cờ layout).
- Tài nguyên: 6 logo ~38x24, cờ 20x15, chevron; không ảnh LCP. Rủi ro hiệu năng thấp; cần kích thước cố định cho logo và cờ để tránh CLS.
- i18n: chuỗi giao diện: "Subscribe", e-mail, lỗi/thành công, "© <năm> - <shop>", "Powered by Shopify", nhãn nav và danh sách thanh toán. Nội dung merchant: tiêu đề, giới thiệu, chú thích, Text (richtext). RTL: hàng dưới cần đảo.

## 10. Tái sử dụng trong repo (chỉ ghi vị trí)
- Newsletter: KHÔNG snippet; inline ở `sections/newsletter-popup.liquid:29-73`, CSS :134-196, locale `en.default.json:111-119`.
- Localization: `snippets/localization-form.liquid` (tham số :12-15; `location` chỉ 'header'|'drawer' :41-43), dùng ở `sections/site-header.liquid:81,127`.
- Social: chỉ setting `social_*_link` và `assets/facebook.svg, instagram.svg, tiktok.svg, youtube.svg`; không snippet render. Payment: không snippet; chỉ `assets/payment.svg` và `sections/trust-icons.liquid:183`.
- Link list: mẫu `site-header.liquid:391-410`. `sections/footer-group.json` chỉ có trust-icons; `layout/theme.liquid` chưa render group; chưa có file footer.

## 11. Chưa ánh xạ (8)
1 Nền #1c1c1c. 2 Chữ mờ 60%. 3 Ô e-mail sáng, viền rim, placeholder (không khớp token input scheme-2). 4 Line pitch 16.5 cho 13 px. 5 Khoảng 33/27/20/44 px. 6 Rộng logo 38, gap cột, padding đáy hàng dưới. 7 Preset và letter-spacing của tiêu đề/chú thích. 8 Setting chưa có trong `theme-settings.csv` (show social/payment/powered by, show_country_*/language cấp footer, Collapse on mobile, Show menu title, Show Follow on Shop).

## 12. Câu hỏi cho designer (mặc định kèm theo)
1. Nền #1c1c1c vs scheme-2 #111111 (cũng là Q7 của trust-icons). Mặc định: scheme-2. Được: không thêm scheme, tương phản 18.88. Mất: lệch ảnh. Thêm scheme #1c1c1c: được khớp ảnh; mất: đụng vùng nền tảng §4.
2. Panel Footer cắt đáy: còn setting nào? Mặc định: không.
3. Ảnh panel block Newsletter (tag, nhãn, thông báo)? Mặc định: như popup.
4. Ô e-mail: sáng như ảnh hay theo token scheme? Mặc định: theo ảnh. Được: đúng thiết kế, ranh giới 16:1. Mất: cần màu ngoài token (#3). Theo token: được dùng token, viền 3.81; mất: khác ảnh, scheme-3 viền 2.35 trượt.
5. Vị trí social, ngôn ngữ, Follow on Shop? Mặc định: hàng dưới cạnh quốc gia; Follow on Shop dưới Text.
6. Trạng thái form (lỗi, thành công, focus, đang gửi)? Mặc định: như popup.
7. Tiêu đề cột là heading thật (mức nào)? Mặc định: `<h2>`.
8. Mobile: số cột, accordion Links, hàng dưới, vùng chạm liên kết? Mặc định: 1 cột, accordion, hàng dưới xếp dọc.
9. In hoa do preset/setting hay CSS cố định? Weight tiêu đề? Mặc định: CSS cố định, tiêu đề medium.
10. Chú thích: độ mờ .6 cố định hay `text_secondary` (.8)? Mặc định: `text_secondary` (an toàn mọi scheme, scheme-3 4.62).
11. Số block tối đa mỗi loại và độ rộng cột khi 1-2 block? Mặc định: tối đa 4, tỉ lệ cột như ảnh.
12. Kẻ #333 giữa trust icons/footer và kẻ y=594 tràn full-bleed: đúng thiết kế? Mặc định: có.
