# Bảng từ dùng khi đặt tên biến CSS và class

Dùng cùng `CLAUDE.md` §5.1. `tools/qa/naming.cjs check` đọc bảng này: từ ngắn hoặc trông như viết tắt mà chưa có ở đây thì in dòng `REVIEW` để người xem, không tính là lỗi.

**Cách quyết một từ lạ:** người viết và `code-reviewer` đọc ngữ cảnh trước (tên file, thuộc tính CSS đang dùng biến, token gần nghĩa). Là từ đầy đủ, dễ hiểu thì ghi "dùng". Là viết tắt mà có từ đầy đủ rõ nghĩa thì viết đầy đủ. Vẫn hiểu được hai cách thì lead gom lại hỏi người dùng MỘT lần, kèm chỗ dùng và đề xuất, rồi ghi kết quả vào đây.

| Từ | Quyết định | Nghĩa, lý do | Ai, ngày |
|---|---|---|---|
| min | dùng | tên hàm CSS `min()` | lead, 2026-12-23 |
| max | dùng | tên hàm CSS `max()` | lead, 2026-12-23 |
| top | dùng | từ đầy đủ | lead, 2026-12-23 |
| end | dùng | từ đầy đủ, theo thuộc tính logic của CSS | lead, 2026-12-23 |
| gap | dùng | tên thuộc tính CSS | lead, 2026-12-23 |
| row | dùng | từ đầy đủ | lead, 2026-12-23 |
| bar | dùng | từ đầy đủ | lead, 2026-12-23 |
| dot | dùng | từ đầy đủ | lead, 2026-12-23 |
| tab | dùng | từ đầy đủ | lead, 2026-12-23 |
| box | dùng | từ đầy đủ | lead, 2026-12-23 |
| nav | dùng | tên thẻ HTML `<nav>` | lead, 2026-12-23 |
| sh, od, lc, md | không dùng | tên file viết tắt: ghi đủ tên file | người dùng, 2026-12-23 |
| was | dùng | từ đầy đủ (giá cũ: price-was) | lead, 2026-12-24 |
| out | dùng | từ đầy đủ (sold-out) | lead, 2026-12-24 |
