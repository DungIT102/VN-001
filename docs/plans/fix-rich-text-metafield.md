# FIX-40: lọc HTML lạ trong ô nội dung có định dạng (SEC-05, ĐÃ CHỐT 2026-12-23)

## Biên bản chốt
- 2026-12-23, người dùng: "Chốt A". Chỉ cho qua thẻ định dạng an toàn, phần còn lại hiện thành chữ; áp dụng cho mọi ô nội dung nối được metafield. Làm ngay sau khi PRD-20b merge, trước PRD-20c.
- Cái mất đã nhận: thêm một snippet và chút xử lý ở máy chủ; HTML tự chế trong metafield hiện thành chữ.
- Loại B (giữ nguyên, ghi cảnh báo): lỗ hổng còn đó.
- 2026-12-23, người dùng: "Ok. Làm theo đề xuất A" → lọc cả trong theme editor. Cái mất đã nhận: chữ trong editor có thể cập nhật chậm hơn khi đang gõ (theo tài liệu Shopify, chưa thử thật). Loại: in thô khi `request.design_mode` (mã lạ chạy trong phiên của người quản trị).

## Sự thật
- Theme editor ghi `{{ closest.product.metafields.custom.model_info.value }}` vào ô richtext (người dùng nối thử, 2026-12-23). Dạng `.value` không được escape: `onerror` chạy (`docs/security-audit.md`, SEC-05).
- Theme không phân biệt được HTML merchant gõ với giá trị metafield, vì khi tới Liquid cả hai đã nối thành một chuỗi. Vì vậy lọc cả chuỗi.

## Giải pháp
- Snippet mới lọc một chuỗi HTML bằng Liquid thuần, không JS, không CSS. Tách chuỗi theo `<`; một đoạn chỉ giữ dấu `<` khi khớp danh sách cho phép, còn lại thành `&lt;`.
- Danh sách cho phép lấy từ tài liệu Shopify về thẻ mà setting `richtext`, `inline_richtext` và `metafield_tag` tạo ra (builder tra trước khi viết). So khớp KHÍT cả thẻ và thuộc tính; `<a>` chỉ nhận `href`, `target`, `title`, `rel` với địa chỉ tương đối, `https:`, `http:`, `mailto:`, `tel:`.
- Thẻ đóng mở không cân do metafield: không được làm vỡ bố cục trang (xử lý như `rich-text.liquid` §3.2, hoặc ghi rõ giới hạn).
- KHÔNG áp cho mô tả sản phẩm (`product.description`) và `page.content`: ở đó merchant được phép viết HTML.
- Nơi áp: mọi setting `richtext`/`inline_richtext` của section và block (danh sách chốt bằng Grep lúc lập task). Setting toàn cục không nối được metafield nên bỏ qua.

## AC
| Mã | Ngưỡng | Kiểm |
|---|---|---|
| S1 | Metafield nối bằng `closest.product…value` chứa thẻ lạ, thuộc tính `on*`, `javascript:` (kể cả viết hoa, mã hóa ký tự, có tab), thẻ dở dang: 0 script chạy, 0 phần tử lạ | functional-qa, metafield thử tạm trên store (phải xin phép người dùng lần nữa) |
| N1 | Nội dung merchant gõ bằng mọi nút định dạng của editor: HTML ra giống trước từng ký tự | so HTML trước và sau |
| N2 | Chữ "A&B <3", tiếng Việt có dấu, xuống dòng: hiện đúng | functional-qa |
| R1 | Mọi nơi in setting richtext đều qua snippet; `closest.product` của editor không bị ảnh hưởng | Grep, code-reviewer |
| R2 | theme check 0 error; `validate_theme` sạch; `naming.cjs` FAIL=0 | code-reviewer |
| P1 | Thời gian máy chủ của trang sản phẩm không tăng quá nhiễu (`shopify theme profile`); 0 JS, 0 CSS | perf hoặc code-reviewer |
