# FIX-53: chọn ngăn giỏ, ngăn tìm kiếm trong theme editor thì ngăn phải hiện (ĐÃ CHỐT 2026-12-24)

## 0. Biên bản chốt
- 2026-12-24, người dùng: "Hãy làm luôn 3 đề xuất với Opus đi" (đề xuất 1 trong ba việc lead trình).
- Hiện trạng, đo trong editor thật: chọn Cart drawer hoặc Search drawer thì khung xem trước không đổi; đổi thiết lập Search drawer khi ngăn đang mở thì ngăn đóng; ngăn giỏ đang mở thì chọn section khác nó vẫn che trang.
- Theme Store / tài liệu Shopify (themes/architecture/sections): phần được chọn phải hiện và ở nguyên khi đang chọn.
- Cách làm: như `newsletter-popup.js`: `shopify:section:select` đúng section thì mở, `deselect` thì đóng. Editor bắn lại `select` với `detail.load = true` sau khi vẽ lại section, nên ngăn tự mở lại sau mỗi lần sửa.
- Loại: mở sẵn bằng Liquid khi `request.design_mode` (che trang ngay khi vào editor).

## 1. Phạm vi
`assets/cart-drawer.js`, `assets/search-drawer.js`. KHÔNG sửa Liquid (`search-drawer.liquid`, `cart-drawer.liquid` có `<form action>` viết tay nên Shopify từ chối tải lên). Soát, không sửa: `menu-drawer.js` (thuộc section header, header luôn hiện nên không cần).

## 2. AC
- N1 Bắn `shopify:section:select` lên thẻ `#shopify-section-<id>` thật: ngăn mở, đủ chức năng như mở bằng nút (giỏ: +/−, module nạp; tìm: gõ ra kết quả). Section khác: không mở. `deselect`: đóng.
- N2 Sửa khi đang mở (thay section rồi bắn `load`, `select` với `load: true`): ngăn mở lại, 1 lần bấm + = +1, 0 listener thừa.
- N3 Chọn khối trong ngăn giỏ (App area, Custom Liquid; `shopify:block:select`): ngăn đang hiện.
- N4 Trên trang `/cart` trong editor: chọn Cart drawer vẫn cho xem ngăn; biểu tượng giỏ ở header vẫn là link thường.
- N5 Khách (không phải editor): 0 thay đổi hành vi; mở, đóng, Esc, trả focus như cũ. `cart-drawer`, `search-drawer` suites không trượt thêm so với bản cũ.
- A1 Mở qua editor không để focus trả nhầm về nút của lần mở trước; axe 0 khi mở.
- P1 0 request thêm cho khách lúc tải; ghi byte gzip trước, sau.
- R1 theme check 0 error, `validate_theme` sạch; diff chỉ hai file JS và script kiểm; chú thích đầu file cập nhật.
