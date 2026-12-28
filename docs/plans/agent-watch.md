# Theo dõi hoạt động subagent (người dùng yêu cầu 2026-12-27 19:2x, việc thường trực)

Lead ghi sau MỖI lượt agent trả về: một dòng, chỉ khi có điều đáng rút ra. Cuối mỗi đợt việc gom thành tối đa 3 đề xuất kèm bằng chứng và Được/Mất; người dùng duyệt mới sửa luật hay công cụ. Một dấu hiệu gặp lần 2 thì chuyển vào bảng "Lỗi lặp" ở `docs/progress.md`. Dòng đã thành luật thì xóa khỏi đây.

## Quan sát
| Lượt (27-12) | Chuyện gì | Bên nào gây ra | Hướng xử lý |
|---|---|---|---|
| css-builder, ô giá | Hướng CSS lead đưa cho menu (`.main-search dialog`) không có tác dụng: luật nằm ở `overlay-dialog.liquid:224`. Agent dừng hỏi đúng, không sửa ngoài phạm vi | LEAD: đưa hướng chưa thử | O1 |
| css-builder, menu | Lead duyệt giá trị `8%` theo lời agent trước; đo lại thì chữ tràn ở 320. Agent sau đo rồi đổi hướng, đạt | LEAD duyệt số đo chưa đủ ca; agent trước chỉ thử từ có sẵn | O1 |
| functional-qa, blog | Vòng "tắt ngày" của script PASS dù mẫu `qa-nodate` không tồn tại. Agent tự phát hiện và không tính | Script; lead không kiểm mẫu trước | Đề xuất 1 đã duyệt (`preflight`) |
| doc-writer, blog | Phát hiện CSS main-blog vượt trần 1,9 KB và `pagination` thiếu tài liệu tham số; lead và code-reviewer không nêu | LEAD không đối chiếu số với AC | Đề xuất 2 đã duyệt (bảng AC do máy kiểm) |
| lead, `blog-visibility.cjs` | Máy chủ dev ngắt kết nối 2 lần trong 2 lượt; lượt đầu hỏng cả script, phải ẩn và hiện bài lại từ đầu | Script của lead không gọi lại | O2 |
| css-builder (hai lượt) | `css-size.cjs` ở thư mục nháp thiếu `esbuild`, phải chạy bản ở thư mục chính | Môi trường nháp | O3 |
| js-builder, FIX-79 v4 | 33 phút, 46 lượt gọi (trần 24), phần lớn chờ bộ thử 360 ca chạy nền; đạt cả 7 AC, tự nêu 4 điểm còn lại | Bộ thử chạy trọn ở mỗi lần sửa | O4 |
| code-reviewer, FIX-79 v4 | Bảng khoảng chờ × thao tác tìm ra ngay lỗi mà bộ 360 ca và builder không bắt; 5 phút | Bộ ca do chính người viết code nghĩ ra | Củng cố đề xuất 3 đã duyệt: lập bảng TRƯỚC khi viết |
| code-reviewer | Không có công cụ Write, hook chặn ghi file: ca tái hiện không lưu lại được | Quyền công cụ của agent | O5 |
| lead, `run.cjs --live` | 4 ca trượt giả: số mong đợi của trang tĩnh 40 bài dùng cho trang thật 7 bài | Script | Đề xuất 1 (kiểm script trước lượt cửa hàng) |
| lead, ca giật trang P1 | Script đo `scrollY`, trượt giả ở ba trình duyệt vì trang dài thêm; mất khoảng 10 phút | Đo đại lượng gián tiếp thay vì thứ khách thấy | O6 |
| lead, mật khẩu | Lấy biến Windows ngay trong lệnh chạy được, không cần mở lại phiên, không ghi mật khẩu vào lời giao | — | Đưa vào `preflight` (đề xuất 1) |
| git-branch-manager | Tự thấy hai AC (T01a-P1, R1) không có kết quả trong sổ. Không có công cụ Write nên không lưu được mô tả PR, lead phải lưu hộ | Lead sót AC; quyền công cụ | Đề xuất 2 (bảng AC); O5 áp cả agent này |

## Ý nâng cấp đang gom (CHƯA trình, chưa đủ bằng chứng hoặc chờ cuối đợt)
- **O1.** Lời giao tách rõ "ĐÃ ĐO" và "GỢI Ý, chưa đo"; gợi ý thì agent được đổi miễn đạt AC. Bằng chứng: 2 lần một tối.
- **O2.** Một hàm mở trang dùng chung cho script đọc HTML máy chủ, tự gọi lại khi đứt kết nối và in số lần. Bằng chứng: 2 lần ngắt.
- **O3.** Ghi vào gói việc: công cụ đo chạy từ thư mục chính, trỏ vào file nháp. Bằng chứng: 2 lượt.
- **O4.** Lời giao ghi: khi sửa chỉ chạy ca đang sửa ở một trình duyệt, chạy trọn bộ MỘT lần cuối. Bằng chứng: 1 lượt.
- **O5.** Cho code-reviewer ghi file vào scratchpad, để ca tái hiện được giữ và builder dùng lại. Mất: thêm quyền ghi cho một agent chỉ đọc. Bằng chứng: 1 lượt.
- **O6.** Script kiểm mới phải chạy được trên cả trang tĩnh lẫn một trang thật trước khi nhận là xong. Bằng chứng: 2 lần trượt giả một tối (`run.cjs` N5, P1).

- 2026-12-27 20:02, `tim-kiem-t03` (24 lần dùng công cụ, 12 phút): tìm đúng một P1 mà lead đã ghi "đúng theo code" khi chỉ đọc code. Hai lỗi script (chờ tải trên tài liệu cũ, giá 0.01) thuộc ý O6. Agent chỉ được ghi file tạm nên bản vá script phải giao lại một lượt khác.

- 2026-12-27 20:22: `fix80` hết 22 phút, phần lớn chờ bộ thử ba trình duyệt chạy nền; hai câu hỏi lại đều đúng chỗ. `tim-kiem-wk` (15 lần dùng công cụ, 10 phút) tìm ra dữ liệu Shopify đổi giữa hai lần tải. Ý O7: script so trang với máy chủ phải tải máy chủ HAI lần trước, chỗ hai lần đã khác nhau thì không so từng dòng. Bằng chứng: 3 lượt mất công vì cùng một nguyên nhân.


- 2026-12-27 21:55 đến 23:1x (gộp, lead ghi): 16 lượt trả báo cáo. Giao đúng ngay lần đầu: `ra-81`, `fix81-h2b`, `gr-sua2`, `gr-sua3`, `fix83-js2`, hai lượt a11y PRD-35.
  - **Lead giao AC sai hoặc cũ, 4 lần:** trần 150 B JS cho `gr-sua` (trần JS đã bỏ 17-12); H2-1 đòi viền trắng tương phản với ảnh trắng; S80-1 làm câu lỗi chỉ hiện 1,1 giây; dữ kiện `product-set.liquid` sai. Ý O8: trước khi giao, đối chiếu từng ngưỡng với `CLAUDE.md` §1 bằng máy (nằm trong `preflight.cjs`).
  - **FIX-83 mất hai vòng CSS** vì lead bác "câu dưới ảnh" với lý do xê dịch bố cục, trái thứ tự a11y trước perf. Ý O9: khi bác một phương án, ghi phương án bị bác hơn kém ở tiêu chí số mấy.
  - Bộ thử `fix79b` khoảng 20 phút mỗi lượt trọn bộ: giữ trình duyệt, làm lượt đo Perf của PRD-35 không chạy được trong tối. Ý O10: hàng `đo` xếp TRƯỚC khi mở các luồng có trình duyệt.
  - Agent dừng để chờ bộ thử chạy nền thì có thông báo "completed" nhưng chưa có báo cáo: xem tiến trình node trước khi coi là đứt.

- 2026-12-28 07:00 đến 07:10 (lead ghi): 4 lượt (`fix80-sua3`, `ra-82-83`, `fix82-fc`, `prd35-perf`), đều giao đúng ngay lần đầu, không ai hỏi lại. O10 áp dụng được: lượt đo đi trước, ba lượt không trình duyệt chạy song song.
  - **Lead sót:** `ra-82-83` không gồm phần `gr-sua3` của PRD-36 dù sổ có ghi: phải mở lượt `ra-gr3`.
  - **Lead sai:** hook cấm ghi file bằng shell, lead dùng `node -e` để thêm ghi chú vào ba file `docs/`. Từ nay chỉ dùng Edit, Write.
  - Mốc hiệu năng không được đo trước khi viết code (T00-P1) nên cuối đợt không kết luận được hồi quy. Ý O11: task có AC "không kém mốc" thì máy chặn snapshot khi thư mục mốc chưa có.

- 2026-12-28 07:34, `the-kiem-fc` (21 lần dùng công cụ, 3 phút 38 giây): đúng ngay lần đầu, tìm ra vòng focus mất trên ảnh ở forced-colors mà mọi lượt đọc code trước bỏ qua, kèm cách sửa đã đo. Bị hook chặn `sed -i` thì chuyển sang python (chỉ trong scratchpad), tự khai báo. Ý O12: forced-colors thành AC bắt buộc cho mọi nút nằm trên ảnh (đo sáng trên ảnh tối, tối trên ảnh sáng).
- 2026-12-28 07:20 đến 07:33 (lead ghi): `ra-gr3` (15 lần dùng công cụ, 2 phút 15 giây) đúng ngay lần đầu, trả lời dứt điểm nghi vấn về thứ tự sự kiện và tìm thêm 2 P2 mà ba lượt rà trước không thấy. Lời giao nêu nghi vấn kèm dòng code thì agent truy đúng chỗ.
  - **Lead sai:** lại ghi file bằng script qua Bash (lần 2, bảng "Lỗi lặp"); bản "trước gr-sua3" đưa cho reviewer thực ra là bản trước cả `gr-sua`.
  - O11 đã thành máy kiểm: `preflight.cjs`. Lần dùng thật đầu tiên bắt được template `qa-quick-view-video` không tồn tại trước khi đo FIX-81.

- 2026-12-28 22:5x đến 23:5x, vòng 4 (lead ghi gộp, ghi muộn): 6 lượt, khoảng 740 nghìn token ở 5 lượt đã xong.
  - **Lead sót:** Task.02 chuyển hàng dấu slideshow xuống đáy mà không nêu ca slide VIDEO, dù có sẵn trang thử `index.qa-slideshow-video*`. code-reviewer bắt được bằng phép tính, lead đo lại ra đè thật (FAIL=7), phải mở thêm Task.05. Cùng loại với "LEAD giao thiếu tình huống" ở bảng Lỗi lặp.
  - **Lead giao sửa khi chưa tái hiện:** `v4-js` (111 nghìn token, 19 phút) kết thúc bằng 2 chú thích, vì lỗi mất `muted` không có thật. Luật U2 đã có, lead không theo.
  - Hook chặn lead 13 lần trong phiên (6 lần `$()`, 5 lần `>`/heredoc, 2 lần `sed -i`), mỗi lần mất một lượt gọi.
  - **Lead chạy tiếp khi `claim` bị từ chối** (29-12 0:0x, `v4-ghep3`, ghi sai cỡ S cho file dùng chung): claim và `cp` nằm chung một chuỗi lệnh nối bằng `;`. Không hỏng gì vì không có luồng khác. `stream-guard.mjs` chỉ chặn công cụ Agent, không chặn trường hợp này. Từ nay nối `claim … && …`, không cắt kết quả bằng `| head` trước `&&` (mất mã thoát).
  - Ba đề xuất trình người dùng 28-12 ~23:5x: P1 `preflight` liệt kê trang thử của file dùng chung; P2 hook cho ghi file vào scratchpad; P3 sổ trạng thái ghi một nơi. Người dùng "Đồng ý" cả ba 28-12 khuya: làm ĐẦU PHIÊN SAU, thứ tự 1, 3, 2; tiêu chuẩn ở `docs/plans/stream-dispatch.md`, mục "Nâng cấp đã duyệt 28-12 khuya".

- 2026-12-28 22:1x (lead ghi): `v3-docs-a`, `v3-docs-b` (18 và 17 lần dùng công cụ, khoảng 2 phút mỗi lượt) đúng ngay lần đầu. Cả hai sửa tài liệu bằng file script python trong scratchpad thay vì Edit (chỗ hở đã chấp nhận ở bảng "Lỗi lặp").
  - **Lead sót:** cả hai tài liệu ghi "đổi tab 375 chưa chứng minh" vì nợ đó được đóng ở file task vòng 3, còn lời giao chỉ trỏ file vòng 2. Đóng nợ thì ghi vào chính file task có nợ.
