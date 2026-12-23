# FIX-39: bỏ link file lạ trong giỏ, chèn HTML an toàn vào mô tả (SEC-02, SEC-03, SEC-04)

Nguồn: `docs/security-audit.md`. Đường nhanh, một task, không JS, không setting mới, không khóa locale mới.

## Biên bản chốt
- 2026-12-23, người dùng "ok": (1) SEC-02 theo cách A, giỏ chỉ hiện tên file dạng chữ, không link; (2) sửa SEC-03 và SEC-04 ngay, không chờ refactor; (3) được ghi tạm một metafield mẫu vô hại vào sản phẩm `qa-test` trên store dev để thử accordion (G6), thử xong xóa.
- Cách khác đã loại: chỉ nhận file của chính shop (ai cũng tải file lên được qua form của shop nên không kín); bỏ phép chèn ở mô tả (mất lazy, mất tên khung và bảng).

## Giải pháp
| File | Trách nhiệm | Đổi |
|---|---|---|
| `snippets/cart-line-item.liquid` | một dòng giỏ | Bỏ nhánh `<a>`. Giá trị bắt đầu bằng `https://cdn.shopify.com/`, `/uploads/` hoặc `http:///uploads/` (dạng storefront tự đổi) và có `/uploads/` trong đường dẫn → in tên file (đoạn cuối, bỏ `?…`) bằng `option_label`; còn lại in nguyên giá trị. Xóa CSS và chú thích của `.cart-line-item__property-link` |
| `snippets/rich-text.liquid` | HTML mô tả | Mọi chuỗi chèn vào không chứa `"` hay `'`: thuộc tính viết không nháy (`loading=lazy`), khoảng trắng trong giá trị thành `&#32;`. Chèn giữa một giá trị thuộc tính thì vẫn nằm trong giá trị đó |
| `snippets/size-chart.liquid` | bảng size | `loading=lazy` không nháy, cùng lý do |

Giới hạn đã biết (lead nhận 2026-12-23, code-reviewer P2-2): `<table` nằm trong thuộc tính KHÔNG nháy, trong chú thích giả (`<!x …>`, `<?x …>`) hoặc trong thẻ đóng (`</p <table …>`) vẫn có thể thành thẻ thật. Chỉ người viết được HTML thô mới tạo ra được; chặn thêm thì nặng Liquid mà vẫn sót.

Vòng sửa 1 (code-reviewer P2-1, P2-3): chỉ chèn sau `<img`, `<iframe` khi đó đúng là tên thẻ; chỉ in `title` của iframe khi nhãn khác rỗng.

## AC
| Mã | Ngưỡng | Kiểm | Ai |
|---|---|---|---|
| N1 | `security-cart-search.cjs a b c`: 0 `<a>` trong dòng thuộc tính ở `/cart` và ngăn giỏ, trước và sau khi đổi số lượng; giá trị cdn hiện đúng `Invoice: x.pdf`; `/uploads/ok.pdf` hiện `ok.pdf` | script | builder (FAIL → PASS), lead chạy lại |
| N2 | `security-cart-search.cjs d`: chữ thường `A&B <3 "quoted" Đặng` đúng từng ký tự; giá trị không phải file không bị cắt | script + đọc code | lead |
| N3 | `security-rich-text.cjs`: mọi mẫu PASS, `window.__sec` null | script | builder (FAIL → PASS), lead chạy lại |
| N4 | `/?view=qa-rich-text`: ảnh và iframe thiếu `loading` vẫn có `lazy`; cái có sẵn giữ nguyên; iframe có `title` "Embedded content N"; mỗi bảng nằm trong khung `role="group" tabindex="0" aria-label="Table N"` (đọc từ DOM, nhãn có dấu cách thật) | script đọc DOM | lead |
| A1 | axe 0 vi phạm trên `/?view=qa-rich-text` (phạm vi `.sn-rich-text`) và dòng giỏ có thuộc tính file | axe | a11y-auditor |
| R1 | Chỉ 3 file trên đổi; `theme check` 0 error, `validate_theme` sạch cho 3 file; 0 tham chiếu `property-link` còn lại trong theme; không chuỗi chèn nào chứa nháy | git diff, Grep | code-reviewer |
| R2 | `stylesheet-comments.cjs` 0; §0.5; không luật CSS nào khác đổi | code-reviewer | code-reviewer |
