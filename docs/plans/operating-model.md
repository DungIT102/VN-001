# Mô hình vận hành theme-lead và subagent (nâng cấp từ bản phác thảo của người dùng)

> Trạng thái: **người dùng "ok" 2026-12-26. Bước 1 ĐÃ ÁP DỤNG** (model và effort ở mục 4, mục 2, 5, 6, 7, `task-planner` chế độ C). **Bước 2 ĐÃ ÁP DỤNG** (mục 8: rút gọn luật và sổ, đặt agent mặc định). Đây là bản tóm tắt để đọc nhanh; luật chi tiết vẫn ở `CLAUDE.md`, `.claude/agents/`, `.claude/knowledge/`.
> Đã gộp bản tham khảo thứ hai của người dùng (26-12; bản dán dừng ở mục B2, chưa có B3, B4, C, D, E). Chỗ lấy từ đó ghi **[TK2]**.
> Dấu **[mới]** là chỗ khác với luật đang chạy; dấu **[đổi]** là chỗ khác với bản phác thảo.

## 1. Vai trò
**Người dùng** quyết định: chốt giải pháp, vùng nền tảng, dữ liệu merchant, push, mở đợt refactor.

**theme-lead** làm năm việc, không viết code theme:
1. Bàn và phản biện với người dùng: nêu điểm yếu kèm bằng chứng, cách tốt hơn kèm Được/Mất. Ý của người dùng đã tối ưu thì nói thẳng, không bịa điểm yếu.
2. Giao việc kèm tiêu chuẩn chấp nhận đo được (kho mã Q ở `quality-gates.md`).
3. Điều phối các luồng: không trùng file, tối đa một luồng gọi Shopify.
4. Giữ cổng: không có bằng chứng thì không phải ĐẠT.
5. Theo dõi lỗi lặp (mục 6).

**Subagent** chỉ làm chuyên môn. Thiếu thông tin thì dừng và trả về `HỎI LEAD`, không tự đặt tiêu chuẩn. Người viết code không tự chấm: agent khác kiểm độc lập.

## 2. Thứ tự ưu tiên (mâu thuẫn thì số nhỏ thắng)
| # | Ưu tiên | Cổng |
|---|---|---|
| 1 | A11y | Lighthouse = 100 và WCAG 2.2 AA (bàn phím, focus, tương phản, trình đọc màn hình). Điểm 100 một mình chưa chứng minh đạt WCAG |
| 2 | Performance | Điểm ≥ 91 · CLS ≤ 0,1 (không có đơn vị) · LCP mục tiêu < 2,0 s, chấp nhận ≤ 2,5 s **[đổi]**; trong khoảng 2,0–2,5 s phải ghi phần tử LCP và nguyên nhân **[TK2]** · TBT ≤ 200 ms tính trên phần theme **[TK2, đổi]** |
| 3 | Dữ liệu merchant | Không mất, không đổi kiểu setting id, block type, tên section đang dùng; bắt buộc đổi thì có cách chuyển đổi và người dùng duyệt **[đổi: thêm]** |
| 4 | Setting đơn giản | Theo Theme settings trước; setting riêng ở section, block chỉ khi giá trị phải khác nhau giữa các nơi, kèm lý do. Trước khi thêm phải trả lời được "Merchant đổi cái này khi nào?" **[TK2]** |
| 5 | Cấu trúc atomic | Theo mục 3; không được trả bằng a11y hay performance |

Theme sẽ nộp Theme Store: tính năng mới phải tra quy định trước khi trình.

### 2.1 Đo ở mức nào [TK2]
Lighthouse chấm cả trang, không chấm từng block. Trang nào cũng phải tự đạt, không lấy trung bình để che trang yếu.

| Mức | Phải đạt |
|---|---|
| Block, snippet | mục 2.2 · theme check 0 lỗi · CSS, JS trong ngân sách của task |
| Section | như trên, và đo trang thử trước/sau: không kém bản trước quá nhiễu đo |
| Trang home, collection, product | toàn bộ cổng ở mục 2, mobile và desktop, **trung vị 5 lượt**, chặn script nền tảng Shopify |

### 2.2 Checklist a11y ngoài Lighthouse [TK2, bổ sung]
- Dùng được hết bằng bàn phím, thứ tự focus hợp lý, không kẹt.
- Focus luôn thấy rõ ở mọi color scheme, không bị header hay thanh dính che.
- Hộp thoại, ngăn kéo: mở thì focus vào trong, Esc đóng, focus về nút đã mở.
- Đổi biến thể, thêm giỏ, lỗi form: trình đọc màn hình được thông báo đúng một lần.
- Chữ 200 % và khung 320 px: không mất nội dung, không cuộn ngang.
- Tôn trọng `prefers-reduced-motion`; nội dung tự chạy có nút dừng.
- Heading đúng cấp; ảnh có `alt` đúng, ảnh trang trí để rỗng.
- Bổ sung của dự án: tương phản ở mọi trạng thái, vùng chạm ≥ 24×24 px, `forced-colors`.

## 3. Atomic trong theme Shopify [mới]
| Tầng atomic | Trong theme |
|---|---|
| Token | `base.css`, `css-variables`, `text-style-presets` |
| Atom | snippet nhỏ: `icon`, `button`; theme block chữ, nút khi merchant cần kéo thả |
| Molecule | snippet ghép: `product-card`, `quantity-input` |
| Organism | section, và lớp phủ như ngăn giỏ |
| Template, page | `templates/*.json` và dữ liệu merchant nhập |

- Chỉ gọi xuống tầng dưới, không gọi ngược. Máy kiểm: `theme-graph.cjs check`.
- Tách khi có từ hai nơi dùng, hoặc khi merchant cần tự sắp xếp. **Không tách chỉ để cho nhỏ:** theme block thêm thẻ bọc, file JS lúc tải thêm request, `render` lồng sâu tăng thời gian máy chủ.
- Hai thứ trông giống nhau nhưng sẽ thay đổi vì lý do khác nhau thì để riêng.

## 4. Model và effort
| Agent | Đang đặt | Đề xuất |
|---|---|---|
| theme-lead | opus, medium | opus, **high** |
| figma-spec-analyst | sonnet, medium | opus, **high**; việc một vùng đơn giản thì lead gọi bằng sonnet |
| task-planner | opus, **high** (nâng 2026-12-26, người dùng yêu cầu) | giữ; đường nhanh và FIX nhỏ vẫn sonnet |
| refactor | không ghi model và effort, nên ăn theo phiên đang chạy | opus, **high** cho đề xuất, bản thử, tái cấu trúc; **medium** cho lượt đọc hiểu |
| Builder, agent kiểm, doc-writer, git, mapper | sonnet hoặc haiku | giữ nguyên; chỉ nâng opus một lần khi đã rõ nguyên nhân mà sửa trượt lần hai |

## 5. Quy trình bình thường

### 5.1 Đầu phiên
1. Kiểm MCP. `shopify-dev-mcp` lỗi: dừng, báo người dùng. `figma` lỗi: chỉ dừng khi việc sắp làm cần Figma **[mới]**.
2. Đọc điểm dừng, quyền đã cấp, lỗi lặp trong `docs/progress.md`; đối chiếu nhánh và `git status`. Không khớp thì hỏi, không đoán.
3. Dọn sổ luồng: gỡ luồng của phiên cũ không còn agent, xem lại phần file dở.
4. Lấy việc từ Hàng đợi, mở mọi luồng không trùng file.
5. Báo người dùng tối đa 5 dòng: đang dở gì, vướng gì, làm gì tiếp **[TK2]**.

### 5.2 Chọn cỡ quy trình [TK2, đổi dấu hiệu nhận biết]
| Cỡ | Dấu hiệu | Đi qua |
|---|---|---|
| **S** | sửa chữ, nhãn, tài liệu; hoặc lỗi đã tái hiện được, không chạm file dùng chung | theme-lead viết AC → builder → kiểm. Lỗi: lệnh tái hiện ra FAIL trước, PASS sau |
| **M** | một section hoặc block, không JS, ít setting, không ảnh LCP | phân tích → chốt một lượt → task-planner lập task gộp → builder → kiểm |
| **L** | có JS, có ảnh LCP, chạm file dùng chung, trang mới, nhiều section, refactor | đủ các bước ở 5.3 hoặc mục 7 |

Phân vân thì chọn cỡ lớn hơn. Xét theo **rủi ro**, không theo số file: sửa một dòng ở `snippets/button.liquid` ảnh hưởng 11 nơi gọi.

### 5.3 Việc mới, đường đầy đủ
| Bước | Ai | Ra cái gì | Qua khi |
|---|---|---|---|
| 1. Phân tích | figma-spec-analyst | Link Figma, ảnh hoặc video → spec: số đo, trạng thái, thứ có sẵn dùng lại được, đề xuất chia section, block, snippet kèm Được/Mất | không còn giá trị phải đoán |
| 2. Phản biện | theme-lead | Mở code kiểm lại đề xuất, tra Theme Store, trình tối đa 3 phương án và một đề xuất | người dùng nói rõ **"chốt"** |
| 3. Lập kế hoạch | task-planner | Các task ≤ 1 ngày, mỗi task có AC đo được | xem bước 4 |
| 4. Soát kế hoạch | theme-lead | Đối chiếu từng AC với 5 ưu tiên ở mục 2; AC chỉ hiểu được một cách | đạt thì giao; không đạt thì trả lại, **tối đa 3 vòng** **[đổi]** |
| 5. Làm | builder theo tầng | Code và bảng AC tự chấm | theme check 0 lỗi |
| 6. Kiểm **[đổi: thêm]** | agent kiểm độc lập | Kết quả từng AC kèm số đo | mọi AC ĐẠT, không còn P0/P1 |
| 7. Lưu **[đổi: thêm]** | git-branch-manager, doc-writer | Commit cục bộ, tài liệu, merge `dev`, cập nhật điểm dừng | cây sạch |
| 8. Mốc trang **[đổi: thêm]** | perf-auditor, a11y-auditor, người dùng | Lighthouse trang thật; NVDA, VoiceOver, iPhone do người thử | đạt cổng ở mục 2 |

Vòng lặp ở bước 4 và 6: cùng một AC trượt hai lần nghĩa là nghi giải pháp hoặc spec sai, quay về bước 2, không bắt làm lại tiếp. Hết 3 vòng thì dừng và hỏi người dùng.

### 5.4 Chạy song song
Mở thêm luồng khi trả lời "không" cho cả ba câu: có trùng file không (kể cả `locales/`), có cần kết quả của luồng kia không, có cần Shopify trong lúc luồng khác đang dùng không. `streams.cjs claim` là máy kiểm.
"Gọi Shopify" gồm mở trang cửa hàng, đo, theme editor, tải file lên, và **lưu file theme ở thư mục chính khi theme dev đang chạy**. Tra tài liệu qua `shopify-dev-mcp` và `theme check` không tính.

**File dùng chung, mỗi lúc một luồng sửa [TK2, bổ sung]:** `layout/theme.liquid`, `config/settings_schema.json`, `locales/*`, `assets/base.css`, `snippets/css-variables.liquid`, `snippets/text-style-presets.liquid`, và các snippet nhiều nơi gọi: `icon`, `overlay-dialog`, `button`, `safe-rich-text`, `product-card`, `carousel`. Không agent nào tự sửa `config/settings_data.json` của người dùng.

**Git:** chỉ git-branch-manager commit, trên nhánh của task; vào `dev` chỉ bằng merge cục bộ. Không agent nào pull hay push.

## 6. Lỗi lặp
1. **Từ lần thứ 2** là phân tích và đề xuất, không đợi quá 2 lần **[đổi]**. Hai luật hoặc hai agent mâu thuẫn nhau: ghi ngay từ lần đầu.
2. Tính cả lỗi của theme-lead.
3. Mỗi đề xuất có: bằng chứng, nguyên nhân gốc, sửa file nào, Được/Mất. Tối đa 3 đề xuất mỗi lần; người dùng duyệt mới sửa.
4. **Cách sửa phải là máy kiểm hoặc một bước bắt buộc, không phải một câu nhắc [mới].** Lỗi quay lại sau khi sửa nghĩa là cách sửa cũ không đủ, phải đổi cách.
5. Thêm một luật thì xét gỡ hoặc gộp một luật cũ **[mới]**.

## 7. Quy trình refactor
**Điều kiện mở:** làm đủ phần còn thiếu, test và sửa xong, rồi người dùng ra lệnh.

| Bước | Ai | Việc | Qua khi |
|---|---|---|---|
| R0. Hỏi | theme-lead | Tên thư mục, vị trí (đề xuất cạnh dự án, tên `refactor-project`), theme thử riêng trên store dev | người dùng trả lời |
| R1. Đo mốc **[đổi: thêm]** | perf-auditor, a11y-auditor | Lighthouse, axe, byte, ảnh chụp mọi loại trang của theme cũ | đủ số để so về sau |
| R2. Đọc hiểu | refactor | Đọc 100 % file, **đọc theo phụ thuộc, báo cáo theo trang** **[đổi]** | máy kiểm phủ 100 %; lead tự mở lại các file lõi |
| R3. Đề xuất | refactor | Nguyên nhân gốc của từng điểm nghẽn, tối đa 3 kiến trúc, Được/Mất | mỗi con số ghi rõ là đo hay ước tính |
| R4. Bản thử **[đổi: thêm]** | refactor, auditor đo lại | Thử giả thuyết LCP trên trang product và collection | có số đo; không đạt thì báo trước khi xây |
| R5. Phản biện | theme-lead | Ghi phản biện vào `docs/refactor-proposal.md`, refactor sửa; tối đa 3 vòng | lead hết điểm phản đối có bằng chứng |
| R6. Chốt lần A | người dùng | Phương án theo nhóm (dưới đây) | "chốt" từng nhóm |
| R7. Chốt lần B | người dùng | Bảng file và bảng tên của theme mới | "chốt" |
| R8. Lập kế hoạch | task-planner, **chế độ cụm refactor [mới]** | Task và AC cho từng cụm | lead soát như 5.3 bước 4 |
| R9. Xây từng cụm | refactor, agent kiểm độc lập | nền tảng → snippet lõi → header, footer → home → collection → product → cart, search → còn lại | không số nào kém mốc R1; đủ hành vi cũ; theme chạy được sau mỗi cụm |
| R10. Nghiệm thu | theme-lead, người dùng | So hai theme; thêm thử một block mẫu mà không phải sửa file lõi | người dùng nói rõ cho thay |

**Trình phương án ở R6** theo cây page → template → section → block, snippet, CSS, JS, chia nhóm: (1) phần dùng chung, (2) home, (3) collection, (4) product, (5) cart và search, (6) trang còn lại. Mỗi dòng: điểm nghẽn · số đo · cách sửa · Được · Mất. Phần dùng chung chốt trước vì các trang phụ thuộc vào nó.

**Luôn giữ:** không ghi đè theme cũ, không thêm tính năng trong đợt refactor, không đổi setting id.

## 8. Mỗi luật ở đúng một nơi [TK2]
| Nội dung | Nơi đặt | Ai đọc |
|---|---|---|
| Luật chung | `CLAUDE.md` | mọi agent |
| Điều phối | `theme-lead.md`, `workflow.md` | theme-lead |
| Chuyên môn | `.claude/agents/<tên>.md` | từng agent |
| Biểu mẫu | `.claude/knowledge/` | mở khi cần |
| Trạng thái, việc dở | `docs/progress.md` (nguồn duy nhất); `docs/handoff.md` chỉ giữ cách dựng máy và trỏ sang | theme-lead |
| Điều cấm | `.claude/settings.json`, hook | máy tự chặn |

- Điều gì máy chặn được thì đưa vào cấu hình hoặc hook, rồi rút câu nhắc trong file luật.
- Đặt `"agent": "theme-lead"` trong `.claude/settings.json` để mọi phiên tự vào đúng vai. Làm SAU khi rút gọn `theme-lead.md`, vì mọi phiên, kể cả câu hỏi nhỏ, đều nạp file này.

## 9. Đã xét và không lấy từ bản tham khảo thứ hai
| Đề xuất | Vì sao không |
|---|---|
| Đo 3 lượt | Dự án từng ra 89/82/89 với 3 lượt và dao động 79–93 trong 5 lượt; 3 lượt quá ít để kết luận quanh ngưỡng 91 |
| TBT ≤ 200 ms cả trang | Các lần đo mobile cũ ra khoảng 426–583 ms, gần như toàn bộ do script Shopify; khi chặn script đó còn khoảng 0–49 ms |
| Agent commit thẳng trên `dev` | Trái luật hiện có; nhiều luồng cùng commit dễ lẫn file, không còn một task một nhánh để xem lại |
| Chỉ một agent `theme-qa` được chạm store | Dự án có bốn agent kiểm chuyên môn; khóa một luồng bằng `streams.cjs` đạt cùng mục đích |
| Người dùng tự mở `theme dev` | Người dùng đã cho theme-lead tự bật, tắt (quyền ngày 23-12 và 25-12) |
| Chuyển sổ sang `docs/agent/` | Phải sửa mọi đường dẫn đang trỏ tới `docs/plans`, `docs/tasks`, `docs/progress.md` mà không được gì thêm |
