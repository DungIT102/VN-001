# Vị trí file và locale

> Tách nguyên văn khỏi `CLAUDE.md` 2026-12-26; số mục giữ nguyên. Ai tạo file mới hoặc sửa `locales/`.

## 2. Vị trí và tên file (theo cấu trúc theme Shopify; đã đối chiếu tài liệu Shopify về locale)
| Loại | Đặt ở | Tên |
|---|---|---|
| Section | `sections/` | `<id>.liquid`; section group: `sections/<tên>-group.json` |
| Theme block | `blocks/` | `<id>.liquid`; block riêng tư (chỉ block cha khai đích danh mới thêm được): `_<id>.liquid` |
| Snippet | `snippets/` | `<tên>.liquid` (kebab-case) |
| JS/CSS tải riêng | `assets/` | JS trùng tên custom element, ví dụ `faq-accordion.js`; CSS chung `base.css` |
| Template | `templates/` | `<tên>.json`; CHỈ sửa khi kế hoạch kiến trúc nêu (đặt block/section mặc định vào template) |
| Cài đặt toàn cục | `config/` | `settings_schema.json`, `settings_data.json` (vùng bảo vệ) |
| Chuỗi giao diện khách | `locales/` | mặc định `<ngôn-ngữ>.default.json` (ví dụ `en.default.json`); ngôn ngữ khác `fr.json`, `es-ES.json` |
| Chuỗi trong schema (tên setting, `info`, tên block, tùy chọn) | `locales/` | mặc định `<ngôn-ngữ>.default.schema.json` (ví dụ `en.default.schema.json`); ngôn ngữ khác `fr.schema.json`. KHÔNG phải `schema.en.default.json` |
| Tài liệu tham chiếu | `docs/` | `docs/<tên-file>.md` (mục trên) |

### Quy tắc thư mục (cứng)
Đặt file theo LOẠI, không theo ý muốn: block vào `blocks/`, section vào `sections/`, snippet vào `snippets/`, layout vào `layout/`, template vào `templates/`, cài đặt vào `config/`, chuỗi dịch vào `locales/`, JS và ảnh/SVG vào `assets/`, tài liệu vào `docs/`. Các thư mục theme đều PHẲNG: không tạo thư mục con (riêng `templates/` có thêm `customers/` và `metaobject/`), không tạo thư mục theme mới, không đặt file `.liquid` ngoài `layout/ sections/ blocks/ snippets/ templates/`, không đặt `.js`/`.css` ngoài `assets/` (CSS của block nằm TRONG thẻ `{% stylesheet %}`/`{% style %}` của file block). Người tạo file lần đầu (thường là liquid-builder ở Task.01) kiểm lại bằng `ls` sau khi tạo. Hook `.claude/hooks/path-guard.mjs` chặn tạo/sửa sai thư mục, sai đuôi file, sai tên locale (ví dụ `schema.en.default.json`) và tên mới không theo kebab-case; hook chỉ kiểm vị trí và đuôi, KHÔNG biết file là block hay section, nên người tạo file phải tự đối chiếu loại. Cần tắt tạm: tạo file rỗng `.claude/path-guard.off`.

Khi tạo hoặc đổi một block/section, các file đi kèm PHẢI nằm trong danh sách file của kế hoạch và đi cùng task sở hữu chúng: (1) `locales/<ngôn-ngữ>.default.json` cho mọi khóa dùng bằng filter `t`, và `locales/<ngôn-ngữ>.default.schema.json` cho mọi khóa `t:` trong schema; các file locale ngôn ngữ khác đang có thì thêm khóa cùng cấu trúc (giá trị tạm tiếng Anh, ghi "cần dịch" vào `docs/<tên-file>.md`); (2) snippet/asset mới mà block gọi tới; (3) `templates/*.json` hoặc section group chỉ khi kế hoạch yêu cầu; (4) `docs/<tên-file>.md` và, với file dùng chung, `docs/impact-map.md` (hai loại này do doc-writer viết ở nhánh tài liệu C2 của cùng block, không nằm trong task code). Chuỗi `t:` dùng ở Task.01 phải có khóa NGAY ở Task.01 (bản tối thiểu cho `theme check` sạch và để trình soạn thảo không hiện khóa thô); Task.05 hoàn thiện, đồng bộ các ngôn ngữ khác và rà chuỗi cứng.

`id` = tên block/section dạng kebab-case, trùng tên file trong `blocks/` hoặc `sections/`. Mã yêu cầu `PRD-xx` (GitHub Issue) dùng xuyên suốt tên nhánh, commit, PR.
