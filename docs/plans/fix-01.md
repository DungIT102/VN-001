# Kế hoạch FIX-01 — dọn 4 lỗi P1 từ bản đồ codebase

## 0. Biên bản chốt
- 2026-11-29 · người dùng: "Chốt" (theo đề xuất, mọi câu hỏi lấy mặc định).
- Phương án: FIX gộp một lượt, đường NHANH (không JS, không file dùng chung/nền tảng, không ảnh, không dữ liệu động), nhánh duy nhất `t01-02`; không có Task.05 riêng vì khóa locale đi cùng task.
- Đã loại: sửa `config/settings_schema.json` để bỏ `t:settings.rounded` (vùng nền tảng, và chỉ cần thêm khóa locale).
- Quyết định: (1) `gap: 1.2rem` → `var(--stf-space-20)` (1.25rem, token gần nhất; lệch +0.8px chấp nhận); (2) XÓA `<h1>Home</h1>` (chữ giữ chỗ); (3) mã yêu cầu `FIX-01`.
- Tách ra ngoài: header/footer section group (block riêng, làm sau).
- Mở: không.

## 1. AC của block
1. Cho trước block header-button có `alignment = right`, khi render, thì `--stf-header-align` computed = `end` trên phần tử gốc (class `header-buttons--align-right` có luật tương ứng).
2. Cho trước trang chủ, khi render, thì `sections/home.liquid` không còn thẻ `<style>` thô; luật nằm trong `{% stylesheet %}` (không Liquid bên trong), `gap` computed = 20px (1.25rem), không còn `<h1>Home</h1>`.
3. Schema `home` không còn chuỗi cứng: `name` và preset `name` dùng `t:`; khóa tồn tại trong `locales/en.default.schema.json`.
4. Khóa `t:settings.rounded` tồn tại trong `locales/en.default.schema.json` (mục `settings`).
5. Phi chức năng: `shopify theme check --path .` 0 error mới; theme dev upload không lỗi (home GET 200); DOM trang chủ không tăng; không thêm JS; CSS không tăng đáng kể (±100 B).

Issue (5W1H): What: sửa 4 lỗi P1 · Why: căn phải hỏng, CSS sai tầng, chuỗi cứng, thiếu khóa locale · Where: 3 file dưới · Who: liquid-builder, css-builder · When: trước block mới · How: đường nhanh, 1 nhánh.

## 2. File và chủ sở hữu (task t01-02)
| File | Việc | Chủ |
|---|---|---|
| `blocks/header-button.liquid` | dòng 58: `.header-buttons--algin-right` → `.header-buttons--align-right` (chỉ trong `{% stylesheet %}`) | css-builder |
| `sections/home.liquid` | markup: xóa `<h1>Home</h1>`, class `section-wrapper` → `home__wrapper`; schema `name`/preset `name` → `t:names.home`; xóa `<style>` thô | liquid-builder |
| `sections/home.liquid` | nội dung `{% stylesheet %}` mới cho `.home__wrapper` (flex column, center, `gap: var(--stf-space-20)`) | css-builder |
| `locales/en.default.schema.json` | thêm `names.home` = "Home" (nếu chưa có) và `settings.rounded` = "Rounded" | liquid-builder |
Không động tới: `config/*`, `assets/base.css`, `snippets/css-variables.liquid`, `templates/index.json` (section type `home` giữ nguyên, dữ liệu merchant không mất).

## 3–4. Cây block / schema
Không đổi cấu trúc: `home` vẫn `"blocks": [{"type":"@theme"}]`, `settings: []`. Preset chỉ có `name`.

## 5–6. Hợp đồng DOM / CSS
- `<div class="home__wrapper">` + `{% content_for 'blocks' %}`. Không heading.
- CSS tầng 4 trong `{% stylesheet %}` của `home.liquid`; không `{% style %}`; không lặp reset base.css.

## 7–8. JS / ảnh: không có.
## 9. Ngân sách: JS 0 · CSS ≈ như cũ · DOM −1 node · request 0 · CLS 0.
## 10. Phạm vi ảnh hưởng: `home` chỉ dùng ở `templates/index.json`; `header-button` dùng trong block `header` (index.json). Class `section-wrapper` chỉ có trong home.liquid (grep 2026-11-29).
## 11. Kiểm thử: `http://127.0.0.1:9239/` (index); ép `alignment=right` qua fixture `templates/index.qa-fix-01.json` (gitignored) hoặc đọc code + computed.
## 12. Rủi ro: gap lệch 0.8px so với cũ (đã chấp nhận).
