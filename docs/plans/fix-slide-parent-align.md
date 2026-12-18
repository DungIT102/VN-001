# FIX-30 fix-slide-parent-align — kế hoạch

## 0. Biên bản chốt
- 2026-12-18: người dùng "ok" sửa lỗi `p */` trong block FIX riêng ngay sau PRD-11d (phát hiện ở PRD-11d T02, code-reviewer xác nhận).

## 1. Lỗi
`snippets/slide-frame.liquid:263` `overflow-wrap: anywhere; p */` — mảnh chú thích sót từ đợt chuyển chú thích CSS (c5e3538/23d2577). Trình duyệt đọc `p */ --stf-parent-align: …` là MỘT khai báo không hợp lệ và bỏ đi, nên `.slide__content` không đặt `--stf-parent-align`. Hậu quả: block `header-text` và `header-button` đặt trong slide (đọc `--stf-header-align: var(--stf-parent-align)`) luôn căn theo mặc định của chúng, không theo căn ngang của slide (`--stf-slide-x`).

## 2. Cách sửa
Xóa ` p */` (chỉ 4 ký tự + khoảng trắng). Không đổi luật nào khác. Không có phương án khác đáng cân nhắc.

## 3. File
`snippets/slide-frame.liquid` (css-builder). Không đổi markup, schema, locale, JS.

## 4. AC của block
- AC-1: computed `--stf-parent-align` trên `.slide__content` = giá trị `--stf-slide-x` của slide (start/center/end).
- AC-2: `header-text`/`header-button` trong slide căn theo slide; ngoài slideshow (block `header`, nơi đặt `--stf-parent-align` riêng) không đổi.
- AC-3 (perf): byte CSS −4 B, không request mới; (a11y) axe 0 trên fixture.

## 5. Ảnh hưởng
Slideshow trang chủ thật: tiêu đề/nút trong slide căn giữa có thể dời từ trái sang giữa — đúng ý setting merchant đã chọn, là thay đổi nhìn thấy được; báo người dùng.
