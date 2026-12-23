# product-description (PRD-19, F08): mô tả sản phẩm trên trang sản phẩm

## 0. Biên bản chốt
- **2026-12-23, người dùng "Ok":** làm ngay block mô tả sản phẩm, trước đợt refactor. Hiện `product.description` không in ở đâu; Theme Store bắt buộc (requirements mục 7).
- **2026-12-23, lead chọn (sẽ báo người dùng khi nghiệm thu):** block tĩnh ngay sau nút mua; hiện mở sẵn, không thu gọn; một setting tiêu đề.

| Lựa chọn vị trí | Được | Mất |
|---|---|---|
| **Block tĩnh trong `main-product` (chọn)** | Mọi trang sản phẩm có mô tả ngay, không sửa `templates/product.json` đang là file của người dùng; vẫn ẩn và chỉnh được trong editor | Chưa kéo đổi thứ tự được. F12 sẽ chuyển cả năm block chính sang sắp xếp được cùng lúc |
| Block thêm tay | Kéo thả ngay | Merchant phải tự thêm; quên là khách không thấy mô tả |

## 1. Kiến trúc (chuẩn tên mới, `CLAUDE.md` §5.1)
| File | Trách nhiệm | Giao diện |
|---|---|---|
| `snippets/rich-text.liquid` (mới, tầng 3) | Hiển thị HTML do merchant soạn (mô tả sản phẩm; sau này trang, bài viết) cho dễ đọc và không vỡ khung | `{% doc %}`: `content` (bắt buộc), `class` (tùy chọn). Class `sn-rich-text` |
| `blocks/_product-description.liquid` (mới) | Lấy mô tả của `closest.product`, in tiêu đề và gọi `rich-text` | Class `b-product-description`; setting `heading` |
| `sections/main-product.liquid` | Thêm một dòng `content_for 'block', type: '_product-description', id: 'description', closest.product: product` sau `buy-buttons`, trước `content_for 'blocks'`; thêm type vào `blocks` nếu Shopify bắt buộc, thêm vào preset như 4 block tĩnh kia | |

Không đụng `_product-accordion`, `size-chart` (CSS tương tự có sẵn; chuyển sang `rich-text` ở đợt refactor, ghi backlog). Quick view: không hiện mô tả.

**Setting:** `heading` (text, mặc định "Description", để trống thì không in tiêu đề). Lý do không có setting toàn cục nào thay được: chữ của riêng block. Không thêm lựa chọn thu gọn: chưa có yêu cầu.

**Hiển thị:** mô tả rỗng (kể cả chỉ có thẻ trống; có ảnh hoặc video thì KHÔNG phải rỗng) → không in gì, không để khoảng trống. Tiêu đề `h2` kiểu nhỏ như tiêu đề accordion. `rich-text` lo: khoảng cách đoạn, danh sách, cỡ heading bên trong không lớn hơn tiêu đề block, link nhận ra được không chỉ bằng màu, ảnh co theo khung, iframe `aspect-ratio` 16/9, bảng rộng cuộn ngang trong vùng riêng dùng được bằng bàn phím và có tên.

## 2. Task (đường nhanh gộp; nhánh `feat/prd-19-product-description-t01-02-content-style`, `Refs: PRD-19`)
Người làm: liquid-builder rồi css-builder. File được sửa: 3 file trên, `locales/en.default.json`, `locales/en.default.schema.json`. Fixture gitignored: `sections/qa-rich-text.liquid` + `templates/index.qa-rich-text.json` (đủ p, h1–h6, ul, ol, blockquote, link, bảng 6 cột, ảnh to, iframe, từ dài 60 ký tự).

| AC | Tiêu chuẩn | Cách kiểm | Người kiểm |
|---|---|---|---|
| N1 | `/products/qa-support` (có mô tả) in đủ nội dung một lần, sau nút mua, trước các block merchant thêm; đổi biến thể không làm mất, không nhân đôi | curl đếm + Playwright đổi biến thể | functional-qa |
| N2 | `/products/qa-action` (mô tả rỗng): 0 node của block | curl | code-reviewer |
| N3 | Tiêu đề trống: không có `h2`, nội dung vẫn có. Section `main-product` khác view (`qa-main-product-2x`): id không trùng | đọc code + curl | code-reviewer |
| A1 | axe 0 vi phạm mọi mức trong `.b-product-description` và `.sn-rich-text` ở 375 và 1440, scheme-1 và một scheme nền tối | `/products/qa-support`, `/?view=qa-rich-text` | a11y-auditor |
| A2 | 320px: `.sn-rich-text` không làm trang cuộn ngang; bảng rộng cuộn trong vùng riêng, Tab tới được, có tên, vòng focus không bị cắt; link có gạch chân | đo `scrollWidth`, Tab | a11y-auditor |
| P1 | Ảnh và iframe trong nội dung có `loading="lazy"`, không ghi trùng thuộc tính khi đã có; CLS của block 0 khi tải (iframe có chỗ sẵn; ảnh thiếu `width`/`height` do merchant thì không tính) | curl + đo CLS | functional-qa |
| P2 | CSS mới của hai file ≤ ~2 KB min (ước tính, chốt sau lần đo đầu); 0 JS | `node qa/css-size.cjs` | code-reviewer |
| R1 | `node tools/qa/naming.cjs check rich-text product-description` FAIL=0; `stylesheet-comments.cjs` 0 | lệnh | code-reviewer |
| R2 | `theme check` 0 error, không thêm cảnh báo; `validate_theme` sạch; không chuỗi cứng; preset không khai lại default; không lặp reset của `base.css`; §0.5 không P1; `templates/product.json` không đổi | lệnh + diff | code-reviewer |

**LƯU Ý:** block tĩnh không nằm trong preset thì vẫn được thêm với giá trị mặc định (shopify.dev, static blocks). JS đổi biến thể chỉ thay các vùng `data-product-region`: block này đứng ngoài. Đánh dấu bảng: chèn vùng cuộn quanh `<table` bằng `replace`, xử lý cả `</table>`.
**Rủi ro perf:** không (dưới màn hình đầu, không JS).

## Đổi sau khi chốt (người dùng chọn B, 2026-12-23)
Thêm setting `display` (select, nhãn "Display"): `open` "Always visible" (mặc định) | `collapsed` "Collapsed, opens on click". Thu gọn dùng `<details>`/`<summary>` cùng kiểu dáng với `_product-accordion`, không JS, đóng sẵn. Tiêu đề trống mà chọn thu gọn: summary dùng chữ mặc định qua `t` để luôn có tên.

| AC | Ngưỡng | Kiểm |
|---|---|---|
| N4 | `open`: giao diện và DOM như trước; `collapsed`: đóng sẵn, bấm và Enter/Space mở được, nội dung tìm được bằng trình đọc màn hình sau khi mở | functional-qa |
| N5 | `collapsed` + tiêu đề trống: summary vẫn có tên | curl |
| A3 | axe 0 ở cả hai kiểu, đóng và mở, 375 + 1440 | a11y-auditor |
| F1 | iframe có `title` nằm đầu dòng mới: đúng một `title`, giữ chữ của merchant | curl |
| F2 | số `<table` khác số `</table>`: không bọc, số `<div>` mở và đóng bằng nhau | curl |
| F3 | lồng ≤ 3 cấp; bỏ hoặc giải thích `overflow-wrap` trên h2 | code-reviewer |

Lead chấp nhận (2026-12-23): `title = "x"` (dấu cách quanh `=`), thẻ viết HOA và bảng HTML hỏng không được tối ưu; hiếm, nội dung vẫn hiện đủ. Ghi backlog.

**Trạng thái 2026-12-23: XONG-NỢ-KIỂM.** N1–N5, A1–A3, P1, F1–F3, R1, R2 ĐẠT (Chromium 375/1440); P2: 2388 B min, lead nhận trần 2,4 KB vì thêm kiểu thu gọn. Nợ: Firefox, WebKit, đổi giá theo biến thể (mọi biến thể thử cùng giá). CHỜ NGƯỜI: NVDA/VoiceOver, iPhone, theme editor.
