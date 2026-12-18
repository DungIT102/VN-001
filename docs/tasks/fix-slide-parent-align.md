# FIX-30 fix-slide-parent-align — task

## 0. Đường: siêu nhỏ (một luật CSS, 1 file), lead lập theo CLAUDE §12.6 mở rộng cho FIX một dòng CSS; nhánh `fix/FIX-30-slide-parent-align` từ `dev`.

## Task.02 (fix) — css-builder
LƯU Ý: chỉ xóa ` p */` ở `snippets/slide-frame.liquid:263`; không định dạng lại, không sửa ké (U3). Rà luôn cả file xem còn mảnh chú thích sót nào khác (`*/` không có `/*`) trong `{% stylesheet %}` — có thì báo lead, không tự sửa.
File được phép sửa: `snippets/slide-frame.liquid`.

| AC | Nhóm | Tiêu chuẩn | Cách kiểm | Người kiểm | Bằng chứng |
|---|---|---|---|---|---|
| AC-F30-N1 | N | `--stf-parent-align` của `.slide__content` = start/center/end theo slide | fixture `/?view=qa-slideshow-controls-all` + section/slide có căn ngang start và end (đổi tạm trong fixture gitignored `templates/index.qa-slideshow-controls-all.json` nếu cần); `getComputedStyle(el).getPropertyValue('--stf-parent-align')` @1440 | functional-qa | JSON |
| AC-F30-N2 | N | `header-text`/`header-button` trong slide căn theo slide; block `header` ngoài slideshow trên `/` không đổi (so `text-align`/`justify-self` trước–sau) | cùng script, đo trước sửa (dev 327d1be) và sau | functional-qa | JSON trước/sau |
| AC-F30-P1 | P | CSS min giảm (≈ −4 B), 0 request mới | `wc -c`/đo bundle | code-reviewer | số |
| AC-F30-A1 | A | axe 0 vi phạm trong `.slideshow` @375/1440 | `slideshow-t07-a11y.cjs <out> axe <F2>` | functional-qa (chạy axe sẵn có) | log |
| AC-F30-R1 | R | diff đúng 1 dòng; `theme check --path .` 0 error; `node tools/qa/stylesheet-comments.cjs` 0; không mảnh `*/` lạc khác | `git diff`, lệnh | code-reviewer | lệnh + kết quả |

## Lịch sử
- 2026-12-18: lead lập (người dùng "ok" FIX-30 riêng sau PRD-11d).
