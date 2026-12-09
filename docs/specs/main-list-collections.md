# Block Spec: main-list-collections (PRD-13)

Nguồn: 4 ảnh PNG ngoài repo `C:\Users\Le Dung\Desktop\sources\` (KHÔNG Figma): `Collection-list-01` (desktop, chữ TRONG ảnh), `-02_setting` (setting section), `-03_pagination` (chữ NGOÀI ảnh, hover, phân trang), `Collection-card` (setting block). Ngày: 2026-12-09. Chỉ sự thật + câu hỏi. Số đo là px ẢNH (±2), ảnh 01 chụp trong editor (preview ~1294 px), 03 rộng 1877 px; giả định 1:1 CSS px (kém tin cậy). KHÔNG có ảnh mobile.

## 1. Tổng quan
Trang `list-collections`: tiêu đề trang "ALL COLLECTIONS" + lưới thẻ collection (ảnh collection + tên, bấm vào collection) + phân trang. Số collection/trang = số dòng (setting mới) x số cột desktop; thẻ hàng cuối thiếu thì giãn đều lấp hết hàng (yêu cầu người dùng, ảnh không thể hiện). Template `templates/list-collections.json` chưa có; section và block `collection-card` chưa có.

## 2. Cây cấu trúc
1. Tiêu đề trang: in hoa, căn giữa (gợi ý h1).
2. Lưới (gợi ý `<ul role="list">` > `<li>`): mỗi thẻ = một liên kết bao ảnh collection (phủ kín, trang trí `alt=""`) + tên. Inside: tên căn giữa chính giữa ảnh, chữ trắng (01). Outside: tên dưới ảnh, căn giữa (03).
3. Phân trang (gợi ý `<nav aria-label>`): số trang, trang hiện tại, nút next chỉ mũi tên.
- Panel card có Button text/Button style nhưng KHÔNG hiện trong ảnh (Q5). Mức heading của tên thẻ chưa quyết (gợi ý: chữ trong liên kết, không heading).

## 3. Bố cục và responsive (desktop, ảnh 01 và 03)
| Thuộc tính | Đo | Ghi chú |
|---|---|---|
| Cột | 3 (setting thanh trượt) | thẻ ~400 px bằng nhau |
| Khoảng cách cột / dòng | ~17 / ~18 px (01), ~16 (03) | "Column spacing: Small" |
| Lề lưới | ~31 (01), ~15 (03) | không nhất quán (Q3) |
| Tỉ lệ ảnh | 400x558 = ~5:7 | hint ảnh 1400x1600 (7:8) không khớp (Q6) |
| Thẻ | không bo góc, không viền, không bóng | |
| Tiêu đề trang | cao chữ hoa ~32 px; cách lưới ~48 px | font ước ~44 |
| Tên ngoài ảnh | cách đáy ảnh ~20 px; font ước ~14 | |
| Phân trang | ô 40x40, cách ô ~8, cách chữ ~55 px, căn giữa | |
- Hàng cuối lẻ: giãn đều; ảnh không thể hiện nên ảnh thẻ giãn rộng giữ tỉ lệ hay không: Q7.
- Mobile: chỉ biết "Stack collections on mobile" = bật; còn lại chưa xác định (Q2). Breakpoint tham chiếu `--stf-breakpoint-sm` 768, `--stf-breakpoint-md` 1024.

## 4. Ánh xạ token
Scheme chung theme (scheme-1: nền #FFFFFF, chữ #111111).
| Thuộc tính | Giá trị ảnh | Token | Tầng gợi ý |
|---|---|---|---|
| Nền / chữ ngoài ảnh | trắng / gần đen | `--stf-scheme-bg` / `--stf-scheme-text` | tĩnh toàn cục |
| Chữ trong ảnh | trắng cố định | CHƯA ÁNH XẠ #1 | tĩnh block |
| Tiêu đề trang | ~44 px | `--stf-fs-6xl`, `--stf-lh-6xl` | preset |
| Tên trong ảnh ("Heading size: Medium") | cao chữ hoa ~28 px | gần `--stf-fs-5xl`/`--stf-fs-4xl`: #4 | động theo setting |
| Tên ngoài ảnh | ~14 px | `--stf-fs-lg`, `--stf-lh-md` | preset |
| Trọng lượng | regular/medium (mắt) | `--stf-fw-regular`/`--stf-fw-medium` | preset |
| Gạch chân hover | 1 px, màu chữ | `--stf-border-thin`, `currentColor` | tĩnh |
| Khoảng cách cột/dòng | 16–18 | `--stf-space-16` (`--stf-gutter`) | tĩnh |
| Lề lưới | 15 / 31 | `--stf-space-16` / `--stf-pd-desktop` (32): #6 | tĩnh |
| Tiêu đề → lưới; chữ → phân trang | ~48; ~55 | `--stf-space-48`; `--stf-space-56` | tĩnh |
| Ô phân trang; khoảng cách ô | 40; 8 | `--stf-size-40` (`--stf-bh-sm`); `--stf-space-8` | tĩnh |
| Trang hiện tại | nền đậm, số trắng | `--stf-button-primary-bg` / `--stf-button-primary-text` | tĩnh |
| Số trang thường | chữ đậm không nền | `--stf-scheme-text` | tĩnh |
| Viền next | 1 px xám nhạt (màu không đo được) | `--stf-border-thin` + `--stf-scheme-border` hoặc `--stf-input-border` | tĩnh |
| Bo góc | 0 | `--stf-size-0` | tĩnh |
| Overlay | #000000 20% | CHƯA ÁNH XẠ #2 | động theo setting block |
| Zoom hover | "nhẹ" | CHƯA ÁNH XẠ #3 | tĩnh |
| Tỉ lệ ảnh | ~5:7 | CHƯA ÁNH XẠ #5 | tĩnh/setting |
| Thời lượng, easing | ước 0,3–0,6 s | `--stf-duration-base` (0.3s), `--stf-ease-out` | tĩnh |
| Focus | không có trong ảnh | `:focus-visible` base.css:465 | toàn cục |
Setting toàn cục có sẵn: `color_schemes`, `page_width`, `type_*`, `animations_enable`. Không có setting toàn cục cho số cột/dòng, overlay, khoảng cách lưới.

## 5. Trạng thái
| Trạng thái | Giao diện |
|---|---|
| Default | như 01 / 03, không viền/bóng |
| Hover | (03 "MIDI DRESSES") gạch chân 1 px dưới tên. Zoom ảnh và gạch chân chạy dần tới 100%: theo yêu cầu người dùng, ảnh tĩnh chỉ thấy trạng thái cuối |
| Focus-visible | ảnh không thể hiện → Q8 |
| Trang hiện tại | ô 40x40 nền đậm, số trắng đậm ("1") |
| Trang thường | số nhỏ không nền ("2") |
| Next | ô 40x40, viền 1 px, chevron phải |
| Không có trang kế / trước | ảnh không thể hiện → Q4 (chỉ thấy trang 1: không có prev) |
| Một trang | ảnh không thể hiện; hiểu là ẩn phân trang |
| Rỗng (không có collection) | ảnh không thể hiện → Q8 |
| Collection không có ảnh | ảnh không thể hiện → Q8 |
| Tên rất dài | ảnh không thể hiện (dài nhất thấy "ALL DRESSES", ~210 px / thẻ 400) → Q8 |

## 6. Chuyển động
| Thuộc tính | Ước lượng | Token | Cờ |
|---|---|---|---|
| Ảnh zoom in nhẹ (scale ~1,03–1,08) | cắt gọn trong khung thẻ | `--stf-duration-base`, `--stf-ease-out` (giả định) | `transform`, không layout |
| Gạch chân 0 → 100% chiều dài chữ | ~0,3 s, từ trái | như trên | animate `width` gây layout (cờ); cách làm chưa quyết |
Kích hoạt hover và focus-visible. `prefers-reduced-motion`: base.css:474; spec yêu cầu hai hiệu ứng tắt/về trạng thái cuối. Cảm ứng không hover: Q8.

## 7. Tài nguyên
Ảnh = ảnh collection admin, cắt phủ kín ~5:7; thẻ đầu hàng đầu là ứng viên LCP (~400x558 desktop). Font theo preset toàn theme. Icon: một chevron.
| Tên file | node-id | Khung | Dùng ở |
|---|---|---|---|
| `chevron-right` | không có (không Figma) | ~16x16 | nút next (đảo cho prev/RTL); chưa đối chiếu `assets/` |

## 8. Nội dung và i18n
Cần dịch: tiêu đề trang (in hoa do CSS), `aria-label` phân trang, "Next"/"Previous" (nút chỉ mũi tên cần tên truy cập), "Page n", trang hiện tại, thông báo rỗng. Đã có `main_search.pagination_label/previous/next/page_status` trong `locales/en.default.json`. Merchant nhập: tên và ảnh collection (admin). Tên ≤ 20 ký tự. RTL: đảo mũi tên.

## 9. Setting tham khảo trong ảnh (đối chiếu yêu cầu người dùng)
| Nơi | Nhãn nguyên văn | Kiểu, mặc định thấy | Người dùng |
|---|---|---|---|
| Section | Color scheme | ô trắng | BỎ (dùng scheme chung) |
| Section | Selected collections | collection_list, rỗng | chưa nói (Q1) |
| Section | Collections per row (desktop) | range, 3 | giữ |
| Section | Stack collections on mobile | bật | chưa nói (Q2) |
| Section | Add horizontal spacing | bật | chưa nói (Q3) |
| Section | Content position | Inside/Outside, Inside | chưa nói (Q8) |
| Section | Column spacing | select, Small | chưa nói |
| Section | Image size | select, Medium ("Original image ratio" tránh cắt) | chưa nói (Q6) |
| Section | MỚI: số dòng mỗi trang | | THÊM |
| Card | Color scheme | ô trong suốt | BỎ |
| Card | Collection ("From List collections") | collection | BỎ |
| Card | Image (1400x1600) | image_picker | BỎ |
| Card | Heading ({Title}), Heading size Medium | richtext, select | chưa nói (Q5) |
| Card | Button text (rỗng), Button style Outline/Solid/Link | | chưa nói (Q5) |
| Card | Image overlay #000000, opacity 20% | color, range | chưa nói |
Đối chiếu `theme-settings.csv`: không có setting toàn cục trùng nghĩa, ngoài `color_schemes`.

## 10. Tương phản (WCAG, tính bằng Node)
Ngưỡng: chữ 4.5; chữ lớn (>= 24 px) 3; UI 3. Nền ảnh là màu quan sát ước tính (không đo pixel); overlay đen = nền x (1 - độ mờ).
| Cặp | Tỉ lệ | Ngưỡng | Kết quả |
|---|---|---|---|
| Trắng trên ảnh xám nhạt (~#BCBDC4), overlay 0 / 20 / 40% | 1,87 / 2,91 / 4,85 | 3 | TRƯỢT ở 0 và 20% |
| Trắng trên ảnh be (~#C9C0B5), overlay 20 / 40% | 2,78 / 4,68 | 3 | TRƯỢT ở 20% |
| Trắng trên ảnh xám trung (~#9A9A9A), overlay 20% | 4,23 | 3 | Đạt (chữ lớn) |
| Trắng trên ảnh tối | >= 7 | 3 | Đạt |
| Trắng trên ảnh bất kỳ | phụ thuộc ảnh/overlay | 3 | NGUY CƠ |
| Chữ ngoài ảnh, số trang thường (#111111/#FFFFFF) | 18,88 | 4.5 | Đạt |
| Trang hiện tại (#FFFFFF/#111111) | 18,88 | 4.5 | Đạt |
| Viền next nếu `--stf-scheme-border` (~#E7E7E7/#FFFFFF) | 1,24 | 3 | TRƯỢT |
| Viền next nếu `--stf-input-border` (#8D8D8D/#FFFFFF) | 3,32 | 3 | Đạt |
| Mũi tên next, gạch chân hover | 18,88 | 3 | Đạt |
Trượt/nguy cơ: 3 cặp (2 chữ trong ảnh ở overlay 20%, 1 viền next). Vùng chạm: thẻ lớn; ô phân trang 40x40 (đạt 24x24, thiếu 44x44; cách nhau 8 px). Focus: thiết kế không có. Trang hiện tại phân biệt bằng nền đậm (không chỉ màu) nhưng cần `aria-current`.

## 11. Rủi ro hiệu năng
Lưới 3 x N ảnh lớn (nguồn 1400x1600): cần kích thước đúng cột, lazy dưới màn hình đầu, tỉ lệ cố định tránh CLS; thẻ đầu có thể là LCP. Gạch chân/zoom: tránh animate thuộc tính layout.

## 12. Chưa ánh xạ (7)
| # | Giá trị | Nơi dùng | Biến gần nhất |
|---|---|---|---|
| 1 | Chữ trắng cố định | tên "Inside" | `--stf-button-primary-text` (#FFFFFF), `--stf-scheme-text` đổi theo scheme |
| 2 | Overlay #000000 20% | ảnh thẻ | `--stf-overlay-backdrop-opacity` (dành drawer) |
| 3 | Zoom scale ~1,03–1,08 | ảnh hover | không có |
| 4 | Tên trong ảnh ~36 px, letter-spacing chặt | tên thẻ | `--stf-fs-5xl` 36, `--stf-fs-4xl` 30, `--stf-ls-tighter-*` |
| 5 | Tỉ lệ ảnh 5:7 | ảnh thẻ | không có |
| 6 | Lề 15 vs 31 px | lưới | `--stf-pd-desktop` 32, `--stf-space-16` |
| 7 | Mobile: lề, khoảng cách, cỡ chữ, phân trang | tất cả | không có ảnh |

## 13. Câu hỏi (mỗi câu kèm mặc định)
1. "Selected collections" còn không? Mặc định: bỏ, hiện tất cả collection của shop, phân trang.
2. Mobile: số cột, khoảng cách, phân trang? Mặc định: 1 cột (theo "Stack" bật), cách 16 px, phân trang thu gọn `1 2 >`.
3. Lề lưới (31 vs 15 px) và "Add horizontal spacing"? Mặc định: lề `--stf-pd-desktop`, cột `--stf-space-16`.
4. Nút prev khi trang 2+, next/prev khi không tồn tại, màu viền next? Mặc định: có prev, ẩn khi không có, viền `--stf-input-border` (3,32:1).
5. Heading richtext, Button text, Button style của card còn không? Mặc định: bỏ, thẻ chỉ có tên, cả thẻ là liên kết.
6. Tỉ lệ ảnh cố định 5:7 hay theo "Image size"? Mặc định: cố định 5:7, cắt phủ kín.
7. Hàng cuối giãn đều: ảnh giữ chiều cao hay đổi tỉ lệ? Mặc định: cùng chiều cao hàng, ảnh phủ kín.
8. Chữ trong hay ngoài ảnh (01 vs 03): setting Content position hay cố định? Mặc định: setting section, mặc định Outside (tương phản không phụ thuộc ảnh). Kèm trạng thái ảnh không thể hiện: không có ảnh (khung `--stf-scheme-bg-secondary` giữ tỉ lệ), rỗng ("No collections"), tên dài (tối đa 2 dòng), focus (vòng focus toàn cục + gạch chân), cảm ứng (không hover, tên luôn hiện).
