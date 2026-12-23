# CLAUDE.md — Quy ước chung của dự án theme Shopify

> File này được MỌI subagent tự nạp. Chỉ ghi quy ước dùng chung; việc riêng của từng vai trò nằm trong `.claude/agents/<tên>.md`.
> Các chỗ đánh dấu `TODO(xác nhận)` là giả định — sửa cho khớp codebase thật trước khi dùng.

## 0. Triết lý dự án (người dùng yêu cầu 2026-12-06; MỌI agent áp dụng)

**Cốt lõi:** Lighthouse **Accessibility = 100** và **Performance > 90** (thang số nguyên: ≥ 91) trên home, collection, product, cả mobile và desktop. Khi một lựa chọn làm tụt một trong hai điểm này để đổi lấy độ trung thực thiết kế hay tính năng phụ, a11y và perf thắng, trừ khi người dùng quyết khác (ghi vào Biên bản chốt).

**Thứ tự khi hai điểm mâu thuẫn** (người dùng nêu 2026-12-17): nguyên tắc số 1 là **a11y**, số 2 là **performance**. Không bỏ tên truy cập, focus, vùng live hay tương phản để lấy byte hoặc mili giây; tìm cách khác, không có thì a11y thắng và ghi cái mất vào Biên bản chốt.

### 0.1 Đánh đổi phải phân tích rõ được và mất (design system và code)
Mọi đề xuất có từ hai lựa chọn trở lên phải trình bày theo khuôn dưới đây. Áp dụng cho lead khi bàn luận; figma-spec-analyst khi nêu điểm mơ hồ; task-planner khi chọn đường hoặc tách task; builder khi báo lệch kế hoạch; auditor và code-reviewer khi đề xuất cách sửa; doc-writer ở mục "cách khác đã cân nhắc".

| Lựa chọn | Được | Mất | Hợp bối cảnh dự án? |
|---|---|---|---|

Chấm "hợp bối cảnh" theo đúng thứ tự ưu tiên: (1) a11y 100 và perf > 90; (2) ràng buộc cứng (CSS 5 tầng §3, HTML/CSS trước JS, yêu cầu Theme Store); (3) dùng lại setting, token, snippet, block có sẵn (§0.2, `docs/codebase-map.md`); (4) merchant tự cấu hình được mà không cần dev; (5) chi phí bảo trì và hạn mức (ít file, ít task, ít JS). Kết thúc bằng **Đề xuất: X**, kèm một câu nêu rõ cái MẤT nào được chấp nhận và vì sao. Nếu một lựa chọn trội ở mọi mặt thì nói thẳng, không dựng bảng cho đủ thủ tục. Đánh đổi chạm điểm cốt lõi hay vùng nền tảng thì chỉ người dùng quyết.

### 0.2 Ưu tiên theme setting có sẵn
Khi block cần một giá trị cấu hình được, xét theo thứ tự: (1) **setting toàn cục có sẵn** (`config/settings_schema.json`, `docs/design-system/theme-settings.csv`: color scheme, font, bo góc, khoảng cách…), đọc qua biến tầng 2a; (2) **preset hoặc token có sẵn**; (3) chỉ trong trường hợp đặc biệt mới thêm **setting cấp block/section**. "Đặc biệt" nghĩa là giá trị phải khác nhau giữa các instance mà setting toàn cục không biểu diễn được, hoặc thiết kế đòi rõ ràng. Mỗi setting mới phải có lý do trong kế hoạch theo khuôn §0.1, trả lời câu hỏi vì sao setting có sẵn không đáp ứng được. Setting phải thân thiện với merchant: càng ít càng tốt; nhãn và `info` dễ hiểu, không dùng từ kỹ thuật; giá trị mặc định đẹp ngay khi thêm block; nhóm bằng `header`; không trùng nghĩa với setting toàn cục. Thêm setting toàn cục là việc của vùng nền tảng (§4).
**Setting thân thiện (người dùng yêu cầu 2026-12-22), kiểm từng setting khi đề xuất và khi review:** (1) merchant đọc nhãn là biết chỗ nào trên trang sẽ đổi; (2) lựa chọn đặt tên theo kết quả nhìn thấy ("Small / Medium / Large"), không theo số hay thuật ngữ; (3) mọi giá trị chọn được đều cho giao diện dùng được, không có tổ hợp làm vỡ bố cục hay trượt tương phản; (4) setting phụ thuộc nhau thì ẩn bằng `visible_if` khi không có tác dụng; (5) sắp theo thứ tự merchant làm: nội dung → bố cục → kiểu → nâng cao; (6) thiếu dữ liệu (metafield, ảnh, menu) thì `info` nói cần thêm gì, ở đâu.

### 0.3 Giao việc luôn kèm tiêu chí chấp nhận
Không lượt giao việc nào cho subagent được thiếu AC. Lead nêu AC ngay trong prompt (mã, ngưỡng, cách kiểm, người kiểm, bằng chứng cần có) hoặc trỏ đúng dòng AC trong `docs/tasks/<id>.md`. Việc ngoài kế hoạch task (chẩn đoán, sửa nhanh, viết script công cụ, cập nhật tài liệu, nâng cấp agent) cũng phải có 2–5 AC viết ngay trong prompt. AC phải đủ để một agent kiểm KHÁC, ở phiên khác, kiểm lại được mà không cần hỏi. Subagent nhận việc thiếu AC thì làm phần chắc chắn và ghi ở dòng đầu báo cáo "THIẾU AC: <phần nào>", không tự đặt AC. Báo cáo kết quả theo từng AC (§9).

### 0.4 Nhiều người, nhiều tài khoản Claude: mọi trạng thái nằm trong file
Người tiếp nhận (tài khoản khác, máy khác) bắt đầu từ `docs/handoff.md`. Điều gì cần để người sau làm tiếp (quyết định, quyền, điểm dừng, lỗi lặp, môi trường) phải được ghi vào file NGAY khi phát sinh, không chỉ để trong hội thoại. Không ghi bí mật (mật khẩu, token) vào file nào: chỉ ghi tên biến môi trường cần đặt.

### 0.5 Code sạch, module hóa, phân tách trách nhiệm (người dùng yêu cầu 2026-12-11; mọi agent viết, lập kế hoạch hoặc kiểm code)
Mục tiêu: mỗi đơn vị code làm MỘT việc, có giao diện rõ, thay được mà không phải sửa nơi khác. Sáu luật kiểm được (code-reviewer chấm mức; mức trong ngoặc):
1. **Một trách nhiệm mỗi đơn vị.** Section: lấy dữ liệu + bố cục vùng. Block: một đơn vị nội dung merchant kéo thả. Snippet: một mảnh markup dùng lại, kèm CSS của chính nó (tầng 3). File JS: một custom element hoặc một hành vi; phần nạp sớm (loader) tách khỏi phần nặng nạp lười bằng `import()`. File làm hai việc không liên quan (P1 nếu mới viết, P2 nếu có sẵn).
2. **Tách lớp theo công nghệ.** Liquid không chứa luật style (chỉ class, `data-*`, custom property trong `{% style %}`); CSS không thay hành vi; JS không đặt style inline và không dựng chuỗi markup mà máy chủ render được (đổi trạng thái bằng class/`aria-*`/`data-*`; markup lấy qua Section Rendering API hoặc `<template>`) (P1).
3. **Giao diện rõ, không chọc vào ruột nhau.** Snippet nhận dữ liệu qua tham số khai trong `{% doc %}`, không đọc biến ngoài phạm vi. JS giao tiếp qua `data-*`, sự kiện tùy biến, hoặc phương thức công khai ghi trong "Hợp đồng JS" của kế hoạch; không truy vấn class nội bộ (`__phần-tử`) hay sửa DOM của component khác (P1 khi phá hợp đồng; P2 khi hợp đồng chưa ghi mà code đã dựa vào).
4. **Không lặp từ lần thứ hai.** Logic hay markup giống nhau ở ≥ 2 nơi → dùng lại hoặc tách snippet/module chung. Nơi cần sửa nằm ngoài "File được phép sửa" thì ghi đề xuất cho lead, không tự sửa (P2; P1 nếu task vừa tạo bản sao của thứ đã có trong `docs/codebase-map.md`).
5. **Dễ đọc.** Tên nói đúng ý nghĩa (không `x`, `tmp`, `data2`); hàm ≤ ~40 dòng, lồng `if`/`for` ≤ 3 cấp (cả Liquid); không code chết, code bị chú thích, `console.log`; chú thích giải thích VÌ SAO, không kể lại code; không số ma thuật (dùng token hoặc hằng có tên) (P2 khi vượt mà không có lý do ghi cạnh code).
6. **Module hóa không trả bằng perf** (§0 đứng trên): không tách file làm tăng request lúc tải hay vượt ngân sách byte; tách theo THỜI ĐIỂM NẠP (lúc tải vs theo ý định) là cách module hóa được ưu tiên. Hai mục tiêu mâu thuẫn thì trình bày theo §0.1, không tự chọn.

## 1. Mục tiêu chất lượng (cổng nghiệm thu)

| Hạng mục | Mục tiêu dự án | Sàn bắt buộc của Theme Store |
|---|---|---|
| Lighthouse Performance (home / collection / product, mobile và desktop) | > 90 (≥ 91; từ 2026-12-06, trước đó ≥ 90) | ≥ 60 (trung bình ba trang, cả hai thiết bị) |
| Lighthouse Accessibility | = 100 (từ 2026-12-06; block đơn lẻ: 0 vi phạm axe mọi mức) | ≥ 90 (trung bình ba trang, cả hai thiết bị) |
| WCAG | 2.2 mức AA cho mọi component | — |
| JS | KHÔNG có trần byte (người dùng bỏ 2026-12-17; mọi trần JS trong kế hoạch, task, sổ cũ hết hiệu lực). Cổng là kết quả: Perf > 90, A11y = 100. Vẫn đo byte gzip và ghi báo cáo để lần ra nguyên nhân khi điểm tụt; "HTML/CSS trước, JS khi cần" (§7) và hiệu ứng CSS trước (§6) vẫn giữ | — |
| Resource hint mỗi template | ≤ 2 (best practice) | — |
| CLS / LCP (lab, mỗi trang, mobile và desktop) | ≤ 0.1 / **mong muốn < 2.0 s, chấp nhận ≤ 2.5 s** (người dùng 2026-12-22) | — |

- **Cách đo mục tiêu Perf (người dùng chốt 2026-12-11, sau chẩn đoán `docs/reports/template-diag-20261211.md`):** mục tiêu > 90 tính trên phần THEME kiểm soát: Lighthouse chặn script nền tảng Shopify (`tools/qa/lighthouse-store.mjs` env `BLOCK`: theme-hot-reload, `/cdn/wpm/`, web-pixels, perf-kit, shop-js, checkouts preloads, privacy-banner, webmcp, standard-actions, shop_events_listener, load_feature, origin_trials). Điểm "gần store thật" (chỉ chặn theme-hot-reload) ghi kèm làm số THAM KHẢO, không phải cổng; script Shopify ngoài tầm theme (đo 12-11: mất ~5–10 điểm mobile). Sàn Theme Store vẫn đo như thường.
- **LCP hai mức (người dùng 2026-12-22: "< 2s là mức mong muốn … có thể chấp nhận được ở mức <= 2.5s"):** đo như Perf (`BLOCK=theme`, trung vị 5 lượt). < 2,0 s: đạt mong muốn; 2,0–2,5 s: ĐẠT; > 2,5 s: KHÔNG ĐẠT (thay quyết định 12-20 chấp nhận LCP mobile 2,6–2,85 s). Trang trên 2,0 s ghi kèm số đo, phần tử LCP và phần chia thời gian (chờ máy chủ, chặn render, tải ảnh, trễ vẽ); không đổi cách đo để cho đạt. Mỗi block mới không được làm LCP trang chứa nó tăng quá nhiễu đo. **Thời điểm bắt buộc (người dùng chốt 2026-12-22): LCP xử lý ở ĐỢT REFACTOR TOÀN BỘ, bằng cách thiết kế lại hệ thống theme: cổng cuối ≤ 2.5 s, hướng tới < 2.0 s.** Trước đợt đó, LCP vượt mức không chặn snapshot hay merge vào `dev`, chỉ ghi số đo; điều kiện "không tăng" vẫn chặn.
- Điểm Lighthouse là điểm của CẢ TRANG. Ở cấp block ta kiểm bằng ngân sách (byte, DOM, CLS, ứng viên LCP); đo điểm thật ở mốc template.
- Lighthouse a11y 100 KHÔNG chứng minh tuân thủ WCAG: công cụ tự động chỉ bắt một phần. Vẫn phải kiểm bàn phím, zoom, tương phản, trình đọc màn hình.

## 2. Cấu trúc & tài liệu

```
sections/ blocks/ snippets/ assets/ templates/ config/ locales/ layout/   ← theme
docs/specs/<id>.md            ← Block Spec từ Figma (figma-spec-analyst)
docs/plans/<id>.md            ← Kế hoạch ĐÃ CHỐT: Biên bản chốt, AC của block, kiến trúc (theme-lead ghi sau khi người dùng nói "chốt"; ≤ 8 KB)
.claude/knowledge/refactor.md ← luật tái cấu trúc (sách kiến trúc + shopify.dev + số đo dự án) cho subagent `refactor`; docs/refactor-audit.md, docs/refactor-proposal.md là sổ đọc hiểu và đề xuất của đợt refactor
.claude/knowledge/security.md ← luật bảo mật front end (nguồn dữ liệu, cách in đúng, mẫu thử, mức) cho subagent `security-engineer`; docs/security-audit.md là sổ phát hiện SEC-nn
.claude/knowledge/architecture.md ← kiến thức và mẫu kế hoạch cho vai kiến trúc sư của theme-lead (không phải agent)
docs/tasks/<id>.md            ← Kế hoạch task 7 tầng + lưu ý + bàn giao (task-planner); docs/tasks/_roadmap.md là lộ trình nhiều block
docs/reports/<id>.md          ← Báo cáo kiểm thử gom lại (theme-lead)
docs/perf/baseline.json       ← số đo hiệu năng chuẩn để so hồi quy
docs/progress.md              ← sổ theo dõi 37 block + 13 block group
docs/foundation-requests.md   ← đề xuất thêm/sửa vào base.css, css-variables, text-style-presets, token
docs/impact-map.md            ← bản đồ ảnh hưởng của snippet/file dùng chung (doc-writer cập nhật ở nhánh tài liệu C2 của cùng block)
docs/<tên-file>.md             ← tài liệu tham chiếu từng file theme (doc-writer): phẳng, tên = tên file gốc, dấu chấm → gạch ngang (base.css → base-css.md)
docs/knowledge/               ← tài liệu kỹ thuật riêng của chủ dự án (nếu đã chép vào repo)
docs/codebase-map.md          ← bản đồ codebase hiện có: layout, base.css, config, snippets, locales... (codebase-mapper; có commit từ 2026-12-06, phương án A). ĐỌC TRƯỚC khi Grep khắp theme
docs/design-system/           ← nguồn sự thật token và setting (chủ dự án): file Excel gốc + bản CSV mà agent đọc (mục "Nguồn token và setting")
```

### Vị trí và tên file (theo cấu trúc theme Shopify; đã đối chiếu tài liệu Shopify về locale)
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

## 3. Kiến trúc CSS: 5 tầng, mỗi quy tắc có đúng một "nhà"

Nguyên tắc: tĩnh vs động tách bạch; dùng chung vs riêng tách bạch; chỉ tải thứ trang cần.

| Tầng | Nội dung | Nhà | Nạp thế nào |
|---|---|---|---|
| 1. Tĩnh, dùng chung toàn theme | reset, layout khung, tiện ích (visually-hidden…), focus ring, primitive dùng ở hầu hết trang | `assets/base.css` | `<link>` trong `<head>`, mọi trang. Mục tiêu mềm 15 KB minified (chủ dự án: chỉ để giữ hiệu năng, có thể linh động). Vượt thì KHÔNG tự cắt bớt: báo con số, phần tăng và lý do để chủ dự án quyết |
| 2a. Động, toàn cục | custom property sinh từ Theme settings (color scheme, font, cỡ, bo góc…) | `snippets/css-variables.liquid` (`{% style %}`) | inline trong `<head>`; CHỈ khai biến, không luật |
| 2b. Preset chữ | 4 preset chữ, lật theo mobile/desktop | `snippets/text-style-presets.liquid` | inline trong `<head>` |
| 3. Tĩnh, dùng chung một nhóm | thành phần nhiều block cùng dùng nhưng không phải toàn cục | snippet có `{% stylesheet %}` riêng; snippet nào render markup thì snippet đó sở hữu CSS | tự gom vào bundle, chỉ khi trang có snippet đó |
| 4. Tĩnh, riêng một block/section | luật của chính file đó | `{% stylesheet %}` trong file block/section | bundle `styles.css`, lọc theo cây render, mỗi file chỉ tính MỘT lần dù có n instance |
| 5. Động, theo instance | giá trị từ setting của block/section | `{% style %}` trong file block/section | inline, MỖI instance một thẻ (không khử trùng lặp) |

Một file `.liquid` được có song song một `{% stylesheet %}` (tối đa MỘT thẻ mỗi file) và `{% style %}`.

### Quy tắc từng thẻ
- `{% stylesheet %}`: KHÔNG render Liquid (viết Liquid vào đây gây lỗi cú pháp hoặc mất style). Mọi giá trị biến đổi phải đi qua `var(--…)`.
- `{% style %}`: render Liquid, nhưng in n thẻ cho n instance. Vì vậy chỉ khai báo CUSTOM PROPERTY (không luật bố cục), neo vào định danh duy nhất của instance (`#shopify-section-{{ section.id }}` hoặc class/id sinh từ `block.id` trên phần tử gốc), KHÔNG dùng `:root`. Chỉ phát biến khi giá trị khác mặc định (`{% if %}`) để giảm DOM.
- Cầu nối: `{% style %}` khai biến riêng của file (`--stf-s-main-cart-gap`, §5.1), neo vào id Shopify của instance; `{% stylesheet %}` đọc bằng `var(--stf-s-main-cart-gap, <mặc định token>)`.
- Không đặt cài đặt cấp block/section vào `css-variables.liquid` (làm phình mọi trang). Không đặt luật tĩnh vào `{% style %}`.
- Không lặp luật đã có ở tầng thấp hơn (đã có trong base.css thì không viết lại ở block).
- **Không chú thích trong `{% stylesheet %}`** (người dùng chốt 2026-12-11, FIX-12): Shopify gộp nguyên văn mọi khối vào `compiled_assets/styles.css` (không minify; preview đo được KHÔNG subsetting theo trang), nên chú thích thành byte chặn render ở mọi trang (đo: ~46% byte nén). Chú thích "vì sao" và dấu `MOVE→base.css` đặt trong `{% comment %}` NGAY TRÊN thẻ `{% stylesheet %}`, mỗi dòng mở đầu bằng selector liên quan. Kiểm: `node tools/qa/stylesheet-comments.cjs` (0 chú thích).
- Chữ: dùng class/biến của preset có sẵn; block không tự định nghĩa lại font-size, line-height, weight.
- Thứ tự cascade: `base.css` và các snippet inline nằm TRÊN `{{ content_for_header }}`; bundle `{% stylesheet %}` đến từ `content_for_header` nên nạp SAU và thắng khi cùng độ đặc hiệu. Vì vậy không dựa vào thứ tự để thắng cascade: dùng selector một class, không `!important`. `TODO(xác nhận)`: dùng `@layer` hay không (nếu có thì khai thứ tự layer ở đầu base.css).
- Snippet render trong `<head>` (css-variables, text-style-presets) phải RẺ: không vòng lặp qua catalog. Phía trên `content_for_header` không có đối tượng `Shopify` của JS.

### Gợi ý thứ tự `<head>` trong `layout/theme.liquid` (theo best practice của Shopify về tài nguyên first-paint)
1. meta, title → 2. `base.css` (`stylesheet_tag`, có thể `preload: true`) → 3. render `css-variables`, `text-style-presets` → 4. font (`font_face`, preload tối đa một font quan trọng) → 5. `{{ content_for_header }}` (giữ nguyên, không filter/capture/bọc điều kiện/đưa vào snippet).

### Khi cần CSS mà không phải của file mình
Nếu rule thuộc tầng 1/2a/2b, agent KHÔNG tự sửa file đó (xem mục 4). Ghi vào `docs/foundation-requests.md`: đoạn CSS sẵn để dán, tầng đích, lý do, các block dùng nó. Trong lúc chờ, dùng tạm tầng 4 kèm dòng `MOVE→base.css: <selector>` trong `{% comment %}` trên thẻ stylesheet (CLAUDE §3, FIX-12).

## 4. Vùng nền tảng (mặc định: chỉ ĐỀ XUẤT, không tự sửa)

Chủ dự án tự viết tay các file nền tảng. Chế độ hiện tại: **ĐỀ XUẤT** (đổi thành **TỰ SỬA** nếu muốn agent được sửa).

- `assets/base.css`
- `snippets/css-variables.liquid`
- `snippets/text-style-presets.liquid`
- `config/settings_schema.json`, `config/settings_data.json`
- Bộ token Figma gốc và `Theme setting.xlsx` (nay nằm ở `docs/design-system/`, xem mục "Nguồn token và setting")

`TODO(xác nhận)`: đường dẫn thật của các file trên.

### Nguồn token và setting (`docs/design-system/`)
Hai bảng Excel của chủ dự án là NGUỒN SỰ THẬT, agent chỉ đọc, không sửa:
- Bảng chuyển đổi **biến design system (Figma) ↔ biến đang dùng trong codebase** (`--stf-*`): `docs/design-system/token-map.csv`.
- Bảng **Theme settings** (setting id, kiểu, mặc định, mô tả, token liên quan): `docs/design-system/theme-settings.csv`.
Agent KHÔNG đọc được file `.xlsx` (là file nhị phân); chúng đọc bản CSV UTF-8 xuất từ Excel (File > Save As > "CSV UTF-8 (Comma delimited)", mỗi sheet một file, đặt tên `<tên-bảng>.<tên-sheet>.csv` nếu có nhiều sheet). File `.xlsx` gốc để cùng thư mục cho người dùng. Cột nào tên gì thì giữ nguyên; agent đọc theo dòng tiêu đề, không giả định thứ tự cột.
Quy tắc dùng: (1) mọi giá trị trong spec/CSS phải trỏ về tên biến có trong `token-map.csv`; biến không có trong bảng vào "Chưa ánh xạ", không tự đặt tên; (2) setting id, kiểu, mặc định của block/section toàn cục lấy từ `theme-settings.csv`, không tự bịa; (3) khi `.xlsx` mới hơn `.csv` (so ngày sửa bằng `ls -l`), dừng và nhắc người dùng xuất lại CSV; (4) bảng và file nền tảng ở mục 4 là của chủ dự án: thiếu hoặc mâu thuẫn thì ghi `docs/foundation-requests.md`, không tự sửa.

## 5. Quy ước đặt tên

| Đối tượng | Quy tắc |
|---|---|
| File section/block | kebab-case, danh từ: `main-product.liquid`, `product-price.liquid` |
| Snippet | kebab-case `<vai trò>-<đối tượng>`: `responsive-image.liquid` |
| Asset JS | trùng tên custom element: `product-form.js` |
| Asset CSS | chỉ khi có lý do ngoại lệ (xem mục 3); trùng tên section/block |
| Custom element | kebab-case `<domain>-<component>`, bắt buộc có dấu gạch ngang |
| CSS class | BEM có tiền tố loại file, xem §5.1: `sn-product-form__submit--sold-out` |
| CSS custom property | toàn cục `--stf-<nhóm>-<tên>`; riêng của một file `--stf-<danh tính>-<tên>` theo §5.1: `--stf-sn-carousel-height` |
| Setting id (schema) | snake_case |
| Khóa dịch | phân cấp bằng dấu chấm, mỗi cấp snake_case: `products.product.add_to_cart` |
| Biến JS | camelCase; boolean bắt đầu bằng `is`/`has` |

### 5.1 Tên biến CSS và class: nhìn tên biết ngay của ai (người dùng yêu cầu 2026-12-23)
**Một danh tính cho mỗi file:** `<tiền tố loại>-<tên file>` (bỏ `_` đầu tên block). Class bắt đầu bằng danh tính đó; MỌI biến bắt đầu bằng `--stf-` (tiền tố dự án, người dùng chốt 2026-12-23), biến riêng thêm danh tính ngay sau. Viết đủ tên, không viết tắt (`sh`, `od`, `lc`).

| Thuộc về | Class | Biến | Ví dụ |
|---|---|---|---|
| Toàn cục (`base.css`, `css-variables`, `text-style-presets`) | không tiền tố | `--stf-<nhóm>-<tên>` | `.heading-5xl`, `--stf-space-md` |
| Section | `s-` | `--stf-s-…` | `.s-main-cart__row`, `--stf-s-main-cart-gap` |
| Block | `b-` | `--stf-b-…` | `.b-product-media__zoom` |
| Snippet | `sn-` | `--stf-sn-…` | `.sn-carousel__dot`, `--stf-sn-carousel-height` |
| Nội bộ một file | — | `--stf-local-<danh tính>-…` | `--stf-local-sn-carousel-bar-from` |

1. **Class** tuân thủ BEM (người dùng chốt 2026-12-23): `khối__phần-tử--biến-thể`, khối = danh tính file; tối đa một `__` (không `khối__a__b`); biến thể luôn đi kèm class gốc (`sn-button sn-button--solid`), không đứng một mình; phần tử chỉ nằm trong khối của nó; selector một class, không theo thẻ hay lồng sâu. `--biến-thể` là kiểu cố định do máy chủ in; TRẠNG THÁI (mở, đang tải, hết hàng) dùng `aria-*`/`data-*` (§6), không tạo class mới.
2. **Biến toàn cục chỉ khai ở file toàn cục.** File khác chỉ đọc; muốn khác đi thì đặt biến riêng rồi lấy biến toàn cục làm mặc định. Không đặt nhóm toàn cục tên `s`, `b`, `sn`, `local`.
2b. **Id của Shopify (`#shopify-section-{{ section.id }}`, id theo `block.id`) chỉ để gắn GIÁ TRỊ cho từng instance trong `{% style %}`**, không dùng làm selector cho luật chung: id đổi theo template và instance, `{% stylesheet %}` không chạy Liquid, snippet không có id.
3. **Biến không có `local` là nút chỉnh công khai:** file ngoài được ĐẶT, chỉ file chủ ĐỌC, và file chủ luôn có giá trị mặc định. Ghi trong `{% comment %}` trên `{% stylesheet %}`. **Biến `--stf-local-` là nội bộ:** file khác không đặt, không đọc (trừ JS của chính thành phần đó).
4. **Không định kiểu class của file khác.** Cần chỉnh thành phần con: đặt nút chỉnh công khai, dùng biến thể của nó, hoặc bọc bằng phần tử của mình.
5. Giá trị nhiều file cùng đọc (ví dụ chiều cao header) là biến toàn cục: đề xuất qua `docs/foundation-requests.md` (§4).
6. JS chọn phần tử bằng `data-*`, không bằng class (§0.5). `shopify-*`, `--shopify-*` do Shopify đặt: giữ nguyên.
7. **Đuôi tên biến** (sau danh tính file) tối đa 3 từ, theo thứ tự phần → thuộc tính → trạng thái: `--stf-s-main-cart-row-gap` (người dùng chốt 2026-12-23).
7b. **Từ viết tắt và đuôi dài xét theo NGỮ CẢNH, không để máy tự kết luận** (người dùng 2026-12-23): `naming.cjs` in dòng `REVIEW`; người viết và code-reviewer đọc chỗ dùng rồi quyết theo `docs/naming-glossary.md`. Vẫn hiểu được hai cách: lead gom lại hỏi người dùng một lần (tên, chỗ dùng, đề xuất), ghi kết quả vào bảng để không hỏi lại.
8. **Tên class và nút chỉnh công khai cố định sau khi phát hành theme** (người dùng chốt 2026-12-23): merchant có thể đã viết CSS riêng dựa vào chúng. Đổi hết trước khi nộp Theme Store; sau đó muốn đổi phải hỏi người dùng.

**Hiệu lực:** file MỚI theo chuẩn này ngay. File cũ giữ tên cũ, chỉ đổi trong đợt refactor toàn bộ, trọn cụm một lần; không đổi lẻ, không để một file có hai kiểu tên. Setting id, khóa locale KHÔNG đổi. Tên file cũ KHÔNG đổi. Đợt refactor TẠO FILE MỚI mang tên chuẩn (theo Shopify, §5, tham khảo `README.md` III.1) trong thư mục riêng (mặc định `refactor-project`, hỏi người dùng trước khi tạo), được thêm hoặc bớt file so với theme cũ, theo bảng file người dùng duyệt SAU khi đã chốt phương án tối ưu (README khác file này thì theo file này) (người dùng 2026-12-24; `.claude/knowledge/refactor.md` 8c); không ghi đè theme cũ. Máy kiểm: `node tools/qa/naming.cjs check <đường dẫn>` → `FAIL=0`.

## 6. Quy ước CSS (đơn vị & kỹ thuật)

- Không hard-code màu, cỡ chữ, khoảng cách, bo góc, bóng, thời lượng/easing. Giá trị thô được phép: `0`, `100%`, `auto`, `1px` (đường kẻ), `currentColor`, `inherit`.
- `padding`, `height`, `width`, `font-size`, `line-height` dùng `rem`; `letter-spacing` dùng `em`; breakpoint, container, radius, border dùng `px`.
- Breakpoint: `TODO(xác nhận)` 768px và 1200px — lấy đúng giá trị trong token/base.css, không tự đặt thêm.
- Ưu tiên layout tự thích ứng (grid `auto-fill`/`minmax`, `clamp()`, container query + `cqi`, `aspect-ratio`, `subgrid`) trước `@media`.
- Chuyển động: chỉ `transform` và `opacity` chạy trên compositor; tránh animate `width/height/top/left/margin/padding`; thuộc tính chỉ gây vẽ lại (`color`, `background-color`, `box-shadow`) chỉ chấp nhận cho hiệu ứng ngắn, vùng nhỏ; luôn tôn trọng `prefers-reduced-motion`.
- **Hiệu ứng: CSS trước, JS chỉ khi CSS không làm được** (người dùng yêu cầu 2026-12-17; mọi agent). Lý do: `transform`/`opacity` khai bằng CSS chạy ở compositor nên vẫn mượt khi main thread bận, và `prefers-reduced-motion` được xử lý ở một nơi. Thứ tự chọn: (1) CSS `transition` giữa hai trạng thái; (2) CSS `@keyframes` khi cần điểm xuất phát riêng, lặp, hoặc nhiều chặng; (3) JS chỉ khi (1) và (2) không làm được, kèm lý do trong kế hoạch. **Khuôn mặc định (2026-12-22): CSS viết sẵn giao diện của MỌI trạng thái, JS chỉ chuyển trạng thái**; phương án nào khác khuôn này phải nêu lý do. JS được phép ghi TRẠNG THÁI (`data-*`, `aria-*`, class, biến CSS) và nghe `transitionend`/`animationend`; thời lượng, easing, thuộc tính chuyển động nằm trong CSS. Không chạy hiệu ứng bằng `requestAnimationFrame`, `setInterval` hay `element.animate()` nếu chưa có lý do đó (P1).
- Không Sass/SCSS, không file đã minify trong repo (Theme Store cấm cả hai; ngoại lệ ES6 và thư viện bên thứ ba).
- Dark/light, 4 preset chữ, color scheme do token và `light-dark()` xử lý; block không tự viết khối dark mode.

## 7. Quy ước Liquid, schema, JavaScript

- Liquid KHÔNG có toán tử ba ngôi; dùng `{% liquid %}` với `assign`/`if`. Không có `request.variant_id`; dùng `product.selected_or_first_available_variant`.
- Mọi chuỗi hiển thị qua `t` filter, kể cả `aria-label` và văn bản ẩn cho trình đọc màn hình.
- Phần tử gốc của theme block mang `{{ block.shopify_attributes }}`. Theme block có ít nhất một `preset`, không khai local block, không đọc `settings` của block con từ cha.
- `product.variants` bị cắt ở 250: dùng `product_option_value` và Section Rendering API.
- `image_tag`: luôn truyền `width`/`height`/`sizes`/`widths`; `loading` đặt tường minh; ảnh có thể là LCP do theme tự quyết, KHÔNG làm setting cho merchant (người dùng chốt 2026-12-17, FIX-23): theo `section.index`: 1 → `eager` + `fetchpriority="high"`; > 3 → `lazy`; còn lại, gồm `nil` (editor, section tĩnh, Section Rendering API) → `eager` (so sánh dạng `section.index > 3` vì so với `nil` luôn sai); không dùng cho ảnh trong `assets/`. **Ngoại lệ hàng nhiều thẻ `featured-collections` (người dùng "Ok" 2026-12-23; đo ở vị trí 3 trang sản phẩm mobile: LCP 2,56 → 3,59 s, Perf 96 → 89):** đứng đầu trang → chỉ thẻ 1 `eager` + `high`; trên trang sản phẩm (không đứng đầu) hoặc vị trí > 3 → `lazy` hết; còn lại → chỉ thẻ 1 `eager`.
- **Dữ liệu không do theme viết** (tham số URL, từ khóa tìm kiếm, thuộc tính dòng giỏ, ghi chú, metafield, `localStorage`): in bằng đúng filter của ngữ cảnh (`escape` trong HTML, `json` trong `<script>`, `url_encode` trong tham số URL); URL do người khác nhập chỉ thành link khi khớp danh sách cho phép; JS dùng `textContent`, không `innerHTML`. Bảng đầy đủ: `.claude/knowledge/security.md` mục 3 (người dùng 2026-12-23).
- Không hard-code `http(s)://`, không host ngoài, không chức năng phụ thuộc app, không nội dung giả (đếm ngược/tồn kho/lượt xem).
- JS: ưu tiên HTML/CSS (`<details>`, `<dialog>` + `showModal()`, popover, scroll-snap). Nếu cần JS: custom element trong `assets/`, nạp bằng `<script src defer>` hoặc `type="module"`, dọn trong `disconnectedCallback` bằng `AbortController`, chịu được editor nạp lại section và nhiều instance. Không jQuery.
- `{% javascript %}` mặc định KHÔNG dùng (nạp mọi trang, chạy một lần, không chạy lại khi editor/Section Rendering API thay markup). Ngoại lệ: thành phần toàn cục hoặc đoạn rất ngắn.

## 8. Quy ước khả năng truy cập (tối thiểu cho mọi component)

- HTML ngữ nghĩa trước, ARIA sau; nút là `<button>`, điều hướng là `<a>`.
- Thao tác được 100% bằng bàn phím; `:focus-visible` rõ ràng; không `outline: none` nếu chưa có thay thế; không `tabindex` dương.
- Tương phản chữ ≥ 4.5:1 (chữ lớn ≥ 3:1); thành phần UI và focus ≥ 3:1; vùng chạm ≥ 24×24 CSS px (khuyến nghị 44×44).
- Tôn trọng `prefers-reduced-motion` và `forced-colors`; reflow ở 320px/zoom 400% không cuộn ngang.
- Mọi ảnh có `alt` đúng ngữ cảnh (trang trí: `alt=""`).

## 9. Quy trình theo tầng task (Definition of Done theo tầng)

Mỗi yêu cầu chia thành task theo tầng bởi task-planner (`docs/tasks/<id>.md`); mọi agent làm đúng mục Task.NN được giao và bám LƯU Ý, DoD, "File được phép sửa" trong đó; 1 task = 1 PR; trần 0,5–1 ngày/task. Perf và a11y nằm TRONG từng task, không dồn cuối.

| Task | Tầng | Agent chính | Perf phải đạt ngay | A11y phải đạt ngay |
|---|---|---|---|---|
| 01 | Khung: schema + settings + markup rỗng | liquid-builder | không JS; ảnh có sẵn chỗ (width/height hoặc `aspect-ratio`) | element đúng ngữ nghĩa, thứ tự heading, landmark |
| 02 | Nội dung + style token (không JS) | liquid-builder (nội dung) + css-builder (style) | ảnh dưới màn hình đầu `loading="lazy"`, ảnh LCP không lazy; `sizes` đúng; không animate thuộc tính layout | tương phản đạt; `:focus-visible` rõ; `prefers-reduced-motion` |
| 03 | Hành vi (JS) | js-builder | JS `defer`/module; không đọc-ghi layout xen kẽ; gỡ listener khi element bị gỡ | thao tác bằng bàn phím; `aria-expanded`… cập nhật đúng |
| 04 | Trạng thái (loading, lỗi, hết hàng…) | js-builder + css-builder | không gây layout shift khi đổi trạng thái | thông báo qua `aria-live` khi cần |
| 05 | i18n | liquid-builder | — | không hard-code chuỗi, kể cả `aria-label` |
| 06 | Rà soát Performance | perf-auditor | Lighthouse, `shopify theme profile`, TBT và byte JS (ghi nhận) | — |
| 07 | Rà soát A11y | a11y-auditor | — | bàn phím + NVDA/VoiceOver (người kiểm) |

Điều kiện chung của một block "xong": `shopify theme check` 0 error và `validate_theme` sạch (CHƯA CHẠY vì MCP lỗi = nợ kiểm, mục 13) · code-reviewer không còn P0/P1 · a11y-auditor 0 vi phạm axe trên tổ hợp đã chọn · design-fidelity-qa không còn lệch P0/P1 · ngân sách (CSS, JS, DOM, CLS, ảnh) trong mức kế hoạch · sửa file dùng chung thì `docs/impact-map.md` đã cập nhật · mọi file mới/đổi có tài liệu `docs/<tên-file>.md` tạo hoặc cập nhật (doc-writer, nhánh tài liệu C2 của cùng block).

**Tiêu chuẩn chấp nhận (AC) của task.** Mỗi task trong `docs/tasks/<id>.md` có bảng AC-Tnn-<nhóm><k> đo được, chia 4 nhóm: N nghiệp vụ · P performance · A a11y · R ranh giới (mỗi AC có cách kiểm, ngưỡng, người kiểm, bằng chứng). Mọi agent báo kết quả theo từng AC bằng một trong bốn trạng thái, kèm bằng chứng (lệnh và kết quả, số đo, file:dòng, ảnh chụp):
**ĐẠT** (có bằng chứng) · **KHÔNG ĐẠT** · **CHƯA KIỂM** (thiếu công cụ, URL hay điều kiện; nói rõ thiếu gì) · **CHỜ NGƯỜI** (chỉ người dùng kiểm được, ví dụ NVDA/VoiceOver).
Task xong khi mọi AC là ĐẠT (hoặc CHỜ NGƯỜI đã được người dùng xác nhận) VÀ DoD chung ở trên đạt. Không có bằng chứng thì không phải ĐẠT; CHƯA KIỂM không được tính là xong, trừ khi người dùng cho phép ghi nợ kiểm (mục 12.4). Vòng lặp kiểm chứng theo task, đường nhanh và cách quay lại sửa: mục 12. Không agent nào tự sửa, bỏ hay nới AC; AC sai thì báo lead để task-planner sửa.

**AC một nghĩa, sửa có tái hiện, diff có lý do** (người dùng "ok" 2026-12-15, U1–U3; nguồn: 5 lần lead phải ghi "cách hiểu AC" sau khi đo ở PRD-17d):
- **U1 AC một nghĩa.** AC có đếm, thời điểm hay phạm vi đo phải ghi rõ: đếm ở đâu (trang, section, phần tử), fixture và vị trí của nó (ví dụ section ở top ≈ 941 px), và **Không tính** (log trình duyệt, vùng có sẵn của snippet dùng chung…). task-planner viết; lead hỏi ở G2a "AC này còn hiểu hai cách được không?". Người kiểm gặp AC hiểu được hai cách: báo kết quả theo CẢ HAI cách, không tự chọn; lead quyết rồi ghi Lịch sử task.
- **U2 Tái hiện trước khi sửa.** AC KHÔNG ĐẠT (và block FIX): người kiểm nộp kèm MỘT lệnh tái hiện (`tools/qa/…` hoặc lệnh đọc) ra FAIL. Builder sửa xong chạy lại đúng lệnh đó, nộp PASS trước khi bàn giao (lệnh cần storefront: lead xếp lượt, mỗi lúc một agent). Người kiểm lượt sau chỉ xác nhận, không dựng lại kịch bản.
- **U3 Mỗi đoạn diff có lý do.** Báo cáo builder có bảng "đoạn diff → AC/LƯU Ý phục vụ"; không định dạng lại, không sửa ké code không liên quan (kể cả trong file được phép sửa). code-reviewer: đoạn diff không gắn AC/LƯU Ý nào = P2 (P1 nếu đổi hành vi).

Mức phát hiện thống nhất: **P0** chặn nghiệm thu · **P1** phải sửa trước khi merge · **P2** nên sửa/ghi nợ.

## 10. Ngôn ngữ

Báo cáo và trao đổi bằng tiếng Việt. Tên file, class, biến, khóa locale, commit message bằng tiếng Anh.

## 11. Git (chỉ cục bộ, người dùng tự đẩy và merge)

- Nhánh nền của MỌI công việc là `dev`: mỗi block bắt đầu chồng nhánh mới từ `dev`; không commit lên `dev`. Block cần block khác chưa merge vào `dev` thì dừng và hỏi người dùng.
- Chỉ `git-branch-manager` được tạo nhánh và commit. Mọi agent khác không chạy lệnh ghi của Git.
- Sau mỗi task qua cổng (DoD tầng + code-reviewer không còn P0/P1) tạo một nhánh XẾP CHỒNG lên nhánh task trước: `<loại>/<mã>-<mô tả>-tNN-<tầng>` (`t01-frame`, `t02-content-style`, `t03-behavior`, `t04-states`, `t05-i18n`; `perf/…-t06`, `a11y/…-t07`; tài liệu: `docs/<mã>-<mô tả>`). Một task = một nhánh = một commit; `git diff <nhánh-trước>..<nhánh-sau>` ra đúng phần việc của task.
- KHÔNG BAO GIỜ: push, pull, fetch, merge, rebase, reset, restore, clean, stash, amend, `--no-verify`, xóa hoặc đổi tên nhánh, mở hoặc merge PR. Hook `.claude/hooks/git-guard.mjs` (khai trong `.claude/settings.json`) chặn các lệnh này cho mọi agent và siết chặt hơn cho `git-branch-manager` (chỉ cho `git add <file cụ thể>`, `commit -m`, `switch`, `branch` tạo mới, các lệnh đọc).
- **Ngoại lệ merge vào `dev` (người dùng duyệt 2026-12-03; từ 2026-12-06 TỰ ĐỘNG, không chờ người dùng yêu cầu):** lead tự khởi động merge khi block đạt XONG/XONG-NỢ-KIỂM và nhánh tài liệu C2 đã snapshot, khi block FIX/siêu nhanh vừa snapshot nhánh cuối, khi block mới cần block cũ, hoặc khi người dùng yêu cầu; lead báo kết quả sau. Chỉ git-branch-manager, chỉ CỤC BỘ, chỉ khi đang đứng ở `dev`, đúng dạng `git merge --no-ff -m "merge: <PRD-xx> <mô tả> into dev" <nhánh cuối của block>` (hoặc `git merge --abort` khi xung đột). Quy trình hai bước do theme-lead điều phối: (1) git-branch-manager chế độ "kiểm merge" (chỉ đọc) trả CẦN / CHƯA CẦN / KHÔNG ĐƯỢC kèm bằng chứng; (2) CẦN thì git-branch-manager chế độ "merge" thực thi, lead chạy `shopify theme check --path .` trên `dev` sau merge. KHÔNG bao giờ merge vào `main`/`staging`/`production`/`release/*`, không push; xung đột hay theme check lỗi → `git merge --abort` (nếu còn dở) và báo người dùng, không tự giải xung đột. Nợ kiểm không chặn merge vào `dev` (trả ở mốc template trước `dev` → `staging`). Hook git-guard cưỡng chế các điều kiện trên.
- Commit message bằng tiếng Anh theo Conventional Commits, kèm `Refs: PRD-xx`. Không commit lên nhánh nền/bảo vệ (`main`, `staging`, `production`, `dev`, `release/*`).
- Tài liệu quy trình chia hai loại. (a) SỔ LÀM VIỆC, không commit, khai trong `.gitignore`: `docs/reports/`, `docs/perf/`, `docs/tasks/_roadmap.md`. (a') QUY TRÌNH VÀ SỔ CHUYỂN GIAO, có commit (phương án A, người dùng chốt 2026-12-06, để người khác/tài khoản khác tiếp tục): `CLAUDE.md`, `.claude/` (trừ `settings.local.json`), `tools/package*.json`, `tools/qa/*.cjs|*.mjs` + `README.md` (không `.auth/`, `.state/`, ảnh, JSON kết quả), `docs/progress.md`, `docs/codebase-map.md`, `docs/handoff.md`. Không stage chúng trong commit của task; lead gom vào commit `chore(handoff): …` trên nhánh `chore/handoff-<YYYYMMDD>` tách từ `dev` ở điểm dừng an toàn (sau merge block), rồi merge vào `dev` theo luật merge tự động. Vì các file này tracked từ `dev` @handoff trở đi: KHÔNG `git switch` sang nhánh tạo TRƯỚC mốc đó trên thư mục đang làm (git sẽ gỡ CLAUDE.md/.claude/sổ khỏi cây hoặc từ chối switch); xem nhánh cũ bằng `git worktree add`. (b) TÀI LIỆU ĐỂ REVIEW, commit cùng nhánh: `docs/specs/<id>.md`, `docs/plans/<id>.md`, `docs/tasks/<id>.md` đi cùng nhánh `t01` của block; `docs/foundation-requests.md` đi cùng task đã sửa nó; `docs/impact-map.md` và `docs/<tên-file>.md` đi cùng nhánh tài liệu C2 (doc-writer). Hai loại này KHÔNG làm chế độ "chuẩn bị" dừng vì cây làm việc bẩn.
- Task.06/07 chỉ rà soát và không đổi file nào thì KHÔNG tạo nhánh; kết quả nằm trong `docs/reports/<id>.md` (sổ làm việc). Có đổi file (tối ưu, sửa a11y) thì tạo nhánh `perf/…-t06` hoặc `a11y/…-t07` như thường.
- Không stage file ngoài danh sách của task, file nền tảng chưa được phép, hay file rác/nhạy cảm (`.env`, log, báo cáo Lighthouse); báo lại cho người dùng.
- Muốn xem nhánh cũ khi agent đang làm: dùng `git worktree add ../<repo>-review-t01 <nhánh>` thay vì `git switch` trên thư mục đang làm.

## 12. Vòng lặp làm việc, đường nhanh, quay lại sửa, nợ kiểm

### 12.0 Chốt giải pháp trước khi xây (bàn luận)
Mỗi block đi qua: (1) figma-spec-analyst đọc thiết kế và ghi spec (chỉ sự thật, không giải pháp); (2) **theme-lead bàn luận với người dùng** và chốt giải pháp; (3) chỉ SAU KHI người dùng nói rõ "chốt" mới ghi `docs/plans/<id>.md` và giao task-planner, builder. Lý do theme-lead (agent chính) làm việc này: subagent không giữ được cuộc trò chuyện với người dùng.
- Mỗi lượt bàn luận: tối đa 3 phương án tối ưu nhất theo ngữ cảnh block (đã lọc theo ràng buộc cứng ở mục 1, 3, 4 và bản đồ codebase), kèm một đề xuất; tối đa 3 câu hỏi, mỗi câu có mặc định; tối đa 3 lượt trước khi đề nghị chốt theo đề xuất. Quy tắc chi tiết nằm trong `theme-lead.md`.
- Không có "chốt" thì không xây. Phiên chạy tự động (`scripts/auto-resume.mjs`) KHÔNG tự chốt: block chưa chốt dừng ở `CHỜ-CHỐT-GIẢI-PHÁP`.
- Đổi hướng sau khi chốt phải bàn lại với người dùng và ghi thêm một dòng vào Biên bản chốt.

### 12.1 Vòng lặp một task
Làm → kiểm chứng NGAY trong task → soạn PR → snapshot Git. Kiểm chứng không dồn về cuối block: mỗi task do đúng các agent có tên trong cột "Người kiểm" của AC kiểm, MỘT lượt song song, mỗi agent được gọi một lần với toàn bộ AC của nó. Task qua cổng GT khi: mọi AC là ĐẠT (hoặc CHỜ NGƯỜI đã được xác nhận, hoặc nợ kiểm đã được cho phép, mục 12.4) và code-reviewer không còn P0/P1.
Sau khi mọi task đã snapshot, nghiệm thu block (G5): tổng hợp bằng chứng từ AC của các task thành từng AC của block (`docs/plans/<id>.md`), chỉ chạy THÊM phần tích hợp: nhiều instance trên template thật, tổ hợp scheme × preset × viewport chưa phủ, hồi quy các nơi dùng file chung (`docs/impact-map.md`). Không chạy lại cái đã ĐẠT.

### 12.2 Hai đường: nhanh và đầy đủ
task-planner phân loại từng block (ghi ở mục 0 của `docs/tasks/<id>.md` kèm lý do); lead duyệt; người dùng đổi được. Không chắc thì chọn đầy đủ.
Block đi đường NHANH khi đúng TẤT CẢ: (1) không JS (Task.03 N/A); (2) không sửa file dùng chung, chỉ gọi snippet/block có sẵn; (3) ≤ 5 setting trong schema của block VÀ ≤ 3 "trạng thái hiển thị" (đếm trạng thái làm GIAO DIỆN ĐỔI hình dạng/bố cục: mở/đóng, rỗng, lỗi, đang tải, hết hàng, đã chọn; KHÔNG đếm default, hover, focus-visible, active, disabled thông thường; mỗi biến thể màu/scheme không phải trạng thái); (4) không có ảnh có thể là LCP; (5) không nạp dữ liệu product/variant động. `TODO(xác nhận)`: ngưỡng này là mặc định tạm; chủ dự án chỉnh cho khớp thực tế.

| | Đầy đủ | Nhanh |
|---|---|---|
| Task | tách đến Task.01…05, mỗi task một nhánh | gộp 01+02 (nhánh `t01-02`), rồi 05; tối đa 2 nhánh code |
| Kiểm chứng | từng task: một lượt theo cột "Người kiểm" | code-reviewer mỗi nhánh; a11y-auditor + design-fidelity-qa MỘT lượt sau `t01-02`; bỏ functional-qa (không hành vi); AC nhóm P bằng đọc code và ngân sách byte |
| Nghiệm thu block (G5) | có | bỏ; gộp vào mốc template |
| Task.06 / 07 | cấp block khi cần, và mốc template | chỉ ở mốc template, chạy cho nhiều block cùng lúc |
| Tài liệu | ngay sau G5 | theo lô (cuối ngày, nhiều block), nhánh `docs/batch-YYYYMMDD` |
| KHÔNG đổi | DoD a11y/perf đạt ngay trong task; `theme check` sạch; tương phản đo bằng công thức; NVDA/VoiceOver ở mốc cuối; Git chỉ cục bộ | |

Đang làm mà phát hiện block vi phạm một tiêu chí nhanh: builder báo lead, task-planner cập nhật kế hoạch sang đường đầy đủ.

### 12.3 Quay lại từ đâu khi kiểm chứng thấy lỗi
Nguyên tắc: sửa ở TẦNG GÂY RA LỖI, không vá bù ở tầng sau (markup sai thì sửa markup, không bù bằng CSS). Người kiểm đề xuất nguyên nhân gốc cho từng AC KHÔNG ĐẠT; lead quyết.

| Nguyên nhân gốc | Quay lại | Chạy lại sau khi sửa |
|---|---|---|
| Markup, schema, locale, nội dung (kể cả lỗi lộ ra ở task sau) | liquid-builder (task sở hữu file đó) | code-reviewer + AC đã trượt + AC của task sau phụ thuộc vào phần vừa sửa |
| Style, trạng thái hiển thị | css-builder | như trên, cộng design-fidelity-qa hoặc a11y-auditor nếu AC của họ trượt |
| Hành vi | js-builder | như trên, cộng functional-qa và a11y-auditor |
| Hợp đồng DOM/JS thiếu, ngân sách sai | theme-lead bàn lại với người dùng (thêm dòng vào Biên bản chốt) → task-planner (sửa AC, ghi lịch sử thay đổi) | builder của task bị đổi |
| Spec sai, thiếu trạng thái, tương phản trượt từ thiết kế | figma-spec-analyst và designer (người) → theme-lead bàn lại với người dùng → task-planner | như trên |
| Thiếu token, lỗi ở file nền tảng | `docs/foundation-requests.md`, chủ dự án tự sửa; trong lúc chờ dùng tạm tầng 4, ghi `MOVE→base.css: <selector>` trong `{% comment %}` trên thẻ stylesheet | block cần nó |
| Perf rớt ở mốc template do nhiều block cộng lại | perf-auditor chỉ ra block vượt ngân sách | builder của block đó, không làm lại cả trang |
| Công cụ hay môi trường (URL, Lighthouse, axe) | lead và người dùng, không phải builder | AC đang CHƯA KIỂM |

Quy tắc đi kèm:
1. Task chưa snapshot: sửa trong cùng task. Đã snapshot: builder sửa, git-branch-manager tạo nhánh `fix/<mã>-<mô tả lỗi>` xếp chồng (không viết lại, không rebase); lead báo người dùng nhánh cũ còn lỗi ở đâu.
2. Gọi lại tối thiểu. Agent đã ĐẠT và không bị ảnh hưởng thì không gọi lại.
3. Tối đa 3 vòng mỗi cổng. Cùng một AC trượt 2 lần = nghi nguyên nhân gốc ở kế hoạch hoặc spec: dừng đổ cho builder: theme-lead bàn lại với người dùng rồi nhờ task-planner chỉnh task.
4. Mỗi vòng ghi vào `docs/progress.md`: AC trượt, nguyên nhân gốc, agent sửa, số vòng.

### 12.4 Nợ kiểm (khi chưa có môi trường kiểm)
Một số AC cần trang render (URL preview, Lighthouse, axe, Playwright). Lead kiểm môi trường ở đầu phiên và ghi vào `docs/progress.md`. Thiếu môi trường thì KHÔNG được báo ĐẠT. Nếu người dùng cho phép "ghi nợ kiểm" (hỏi một lần cho cả phiên hoặc cả block), task được snapshot với trạng thái **XONG-NỢ-KIỂM** khi: (a) mọi AC kiểm được bằng đọc code hoặc grep là ĐẠT; (b) danh sách AC nợ được ghi vào `docs/progress.md`, thân commit (dòng `Unverified: …`) và mô tả PR; (c) nợ phải được trả bằng kiểm thật ở mốc template, trước khi người dùng merge `dev` → `staging`. AC nợ vẫn là CHƯA KIỂM, không được đổi thành ĐẠT. Chưa được cho phép thì task đứng ở CHƯA KIỂM và lead báo người dùng cần gì.

### 12.5 Chạy tuần tự và tiếp tục sau khi hết phiên
Bối cảnh: gói Claude Pro tính hạn mức theo phiên 5 giờ và theo tuần; phiên có thể bị cắt giữa chừng. Quy tắc để cắt phiên không làm hỏng việc:
1. **Tối đa HAI luồng, không chồng lấn** (người dùng chốt cách A 2026-12-23; thay luật "mỗi lúc một block"). Hai block chạy cùng lúc chỉ khi: (a) danh sách file theme của hai bên KHÔNG trùng file nào (lead đối chiếu bằng `git diff --name-only` và "File được phép sửa" trước khi mở, và lại mỗi khi danh sách đổi; trùng, hoặc một bên cần kết quả của bên kia, thì làm tuần tự); (b) luồng 1 ở thư mục chính, là luồng duy nhất chạy theme dev và storefront; luồng 2 viết code ở thư mục nháp `../VN-003-<tên>` (`git worktree`, nhánh `…-draft` do git-branch-manager tạo), KHÔNG chạy theme dev, không commit ở đó; (c) tới lượt, lead chép đúng các file của task từ thư mục nháp vào thư mục chính, trên nhánh task chính thức, rồi mới kiểm trên storefront, qua đủ cổng và commit; (d) đo mốc "trước khi sửa" ở thư mục chính TRƯỚC khi chép; (e) merge vào `dev` từng block một. Trong một block, quy tắc song song ở mục 12.1 giữ nguyên.
2. **Ghi trạng thái cuối mỗi block** vào `docs/progress.md`: trạng thái (CHỜ-CHỐT-GIẢI-PHÁP | ĐÃ-CHỐT | ĐANG-LÀM | XONG | XONG-NỢ-KIỂM | DỪNG-DO-HẠN-MỨC | DỪNG-CHỜ-NGƯỜI), từng Task.01–07 (XONG/CHƯA/N-A), nhánh cuối cùng, số vòng sửa, nợ kiểm, việc kế tiếp, kèm dòng **Điểm dừng**: `<task đã XONG cuối> → <task kế tiếp> · nhánh <tên> · còn thay đổi chưa commit: có/không`.
3. **Cập nhật dòng "Điểm dừng" sau mỗi task qua cổng và đã snapshot** (không chờ hết block), để phiên bị cắt vẫn khôi phục được.
4. **Phiên mới tiếp tục từ đâu:** lead đọc `docs/progress.md`, thấy block ĐANG-LÀM hoặc DỪNG-DO-HẠN-MỨC thì làm tiếp từ task chưa XONG đầu tiên, sau khi đối chiếu nhánh và `git status`. Không khớp thì hỏi người dùng. Task bị cắt giữa chừng (chưa qua cổng) coi là chưa làm: builder đọc lại diff hiện có, hoàn thiện hoặc làm lại, không giả định phần dở là đúng.
5. **Quyền đã cấp** (chạy `shopify theme dev`, ghi nợ kiểm, đẩy lên theme dev) được ghi ở đầu `docs/progress.md` kèm phạm vi (cả dự án | block | chỉ phiên này) và ngày. Phiên mới đọc và dùng lại quyền phạm vi "cả dự án" hoặc đúng block đang làm, không hỏi lại. Quyền cấp "chỉ phiên này" hết hiệu lực khi phiên đóng.
6. **Tin sổ khi git khớp:** task đã XONG mà nhánh, commit và cây làm việc khớp sổ thì không thẩm tra lại nội dung; chỉ đối chiếu rẻ (nhánh, commit, `git status`, số AC nợ kiểm so với dòng `Unverified:`). Không khớp thì hỏi người dùng, không đoán.
7. **Phiên tự động chỉ chạy block đã chốt.** Block ở `CHỜ-CHỐT-GIẢI-PHÁP` chờ người dùng bàn luận ban ngày; ban đêm máy chỉ thực thi block `ĐÃ-CHỐT` hoặc `ĐANG-LÀM`. Thiếu Biên bản chốt trong `docs/plans/<id>.md` thì coi như chưa chốt.
8. `docs/progress.md` có commit từ 2026-12-06 (phương án A, mục 11): người tiếp nhận lấy bản mới nhất từ `dev` (lead commit sổ ở nhánh `chore/handoff-<ngày>` tại điểm dừng an toàn). Thay đổi chưa commit của sổ chỉ nằm trên máy đang làm: trước khi bàn giao, gom commit handoff.
9. **Sổ gọn (trần 15 KB).** Mỗi block chỉ giữ MỘT dòng Điểm dừng (thay tại chỗ, không thêm "(cũ)"). Khi block XONG hoặc sổ vượt 15 KB, lead chuyển nhật ký chi tiết của block đó sang `docs/reports/progress-history-<YYYY-MM-DD>.md` (gitignored), để lại một hàng trong bảng block. Lịch sử chỉ tra bằng Grep khi cần.

### 12.6 Đường siêu nhanh (thay đổi chỉ ở chữ/tài liệu)
Thay đổi CHỈ gồm: chuỗi locale, `info`/nhãn schema, thứ tự option, tài liệu `docs/` → không cần spec/kế hoạch task mới (lead ghi một dòng Biên bản + một mục ngắn ≤ 10 dòng trong `docs/tasks/<id>.md`), builder sửa, CHỈ code-reviewer kiểm (2–4 AC), rồi snapshot. Có đổi markup/CSS/JS/setting id thì KHÔNG phải siêu nhanh.

## 13. Kinh nghiệm đã kiểm chứng (đọc trước khi thử lại)
- **theme check:** `shopify theme check <file>` lỗi non-interactive; luôn dùng `shopify theme check --path .` cho cả theme rồi lọc file của mình.
- **Hook chặn trong Bash:** chuyển hướng `>`/`<`, pipe `|` (với một số lệnh), `cd`, `$()`, `git check-ignore`, `sed -i`. Dùng `curl -s -o <scratchpad>/x.html URL`, `git -C "<repo>" …`, công cụ Edit/Write. File tạm chỉ ở scratchpad, KHÔNG trong thư mục theme khi `shopify theme dev` chạy.
- **MCP lỗi (một quy tắc cho mọi agent; thay các chỉ dẫn cũ).**
  - **Subagent** (không hỏi được người dùng): thử MỘT lần. Lỗi thì chép nguyên văn lỗi, làm nốt phần không cần MCP trong lượt đó, ghi phần cần MCP là CHƯA KIỂM (ví dụ "validate_theme: CHƯA CHẠY — <lỗi>") và báo lead ở dòng đầu báo cáo. Không lặp cảnh báo, không tự thay MCP bằng cách khác rồi báo ĐẠT. Riêng figma-spec-analyst: Figma lỗi thì dừng spec (không đoán từ trí nhớ).
  - **Lead:** nhận báo lỗi thì DỪNG trước bước kế tiếp, báo người dùng (server, lỗi nguyên văn, `/mcp` → Reconnect/Re-authenticate) và chờ, như kiểm đầu phiên.
  - **DoD:** `theme check --path .` 0 error là bắt buộc. `validate_theme` CHƯA CHẠY không phải "sạch": chỉ được snapshot dưới dạng nợ kiểm (mục 12.4, ghi `Unverified: validate_theme`) và phải chạy bù khi MCP có lại.
  - **Phiên tự động:** MCP lỗi → `SESSION_STATUS=NEEDS_USER`. Ngoại lệ duy nhất: chỉ Figma lỗi mà việc còn lại của phiên không cần Figma (spec đã có, không có AC fidelity cần ảnh Figma mới) thì ghi một dòng vào `docs/progress.md` và chạy tiếp.
- **Shopify (đã thử thật 2026-10-31):** theme block KHÔNG hỗ trợ `max_blocks` ("Invalid schema: 'max_blocks' is not a valid attribute") → giới hạn số block con bằng CSS. Static block trong theme block: `{% content_for 'block', type: '<type>', id: '<id>' %}` + preset `"blocks": { "<id>": { "type": …, "static": true, … } }`; schema cha KHÔNG cần khai `"blocks"`. Block có `{% style %}` phát `<style>` là phần tử anh em → đếm con bằng `:nth-of-type`/class, không `:nth-child`.
- **Schema `range` phải có ≥ 3 bước** (thử thật 2026-11-28): `min 1, max 2, step 1` bị theme dev từ chối ("Range settings must have at least 3 steps") → MỌI trang dev 500. `theme check` và `validate_theme` KHÔNG bắt lỗi này: 2 giá trị thì dùng `select`. Section/block mới phải được theme dev upload thành công (HTTP 200/302) mới tính R1 đạt.
- **Chromium làm tròn `border-width` lẻ** (1.5px → 1px kể cả DPR 2): không dùng token border lẻ cho độ dày khác biệt (FR-19).
- **Filter `t` tự escape giá trị nội suy** với khóa không đuôi `_html` (thử thật 2026-11-01): viết `{{ 'k' | t: value: v }}`, KHÔNG `| t: … | escape` (escape kép `&amp;amp;`) và không cần escape `v` trước.
- **Theme dev sau khi đổi nhánh** (thử thật 2026-11-30, gặp 3 lần): `sections/*-group.json` có thể được tải lên TRƯỚC section mà nó tham chiếu → "Failed to upload file sections/header-group.json … does not refer to an existing section file", trang render thiếu group. Sau MỌI lần `git switch`/merge trên thư mục đang chạy theme dev: chạy `node qa/theme-dev-resync.cjs --log <log theme dev> --urls "/,<trang cần kiểm>"` (từ `tools/`; 2026-12-06, người dùng duyệt) — script đọc phần log mới, `touch` file lỗi và file bị tham chiếu theo thứ tự blocks → snippets → sections → templates → group, rồi probe; mã thoát 0 mới được đo hay kiểm chứng. Cũng xảy ra với template/section mới (merge PRD-11: `index.json` trước `slideshow`, `slideshow` trước `_slide-image`). Bản ghi instance cũ (`.shopify/dev/*.json` + `.lock`) có PID bị Windows tái dùng: KHÔNG `taskkill` theo gợi ý CLI; xóa `.lock`, đổi tên `.json` → `.json.stale` (cần người dùng cho phép).
- **Dừng theme dev trước khi merge vào `dev`** (người dùng "ok" 2026-12-18; Lỗi lặp 2 lần: 12-17, 12-18): theme dev chạy `--theme-editor-sync` khi git switch sang `dev` để merge thì tải bản JSON cũ lên rồi kéo ngược về, ghi đè `config/*.json`, `locales/*.json` vừa merge (1 s sau merge). Trước MỖI lần gọi git-branch-manager chế độ "merge" (block, handoff, tài liệu theo lô): lead TỰ dừng theme dev (đúng PID đang nghe cổng 9239, dòng lệnh đúng là theme dev của dự án; người dùng cho phép không cần hỏi, 2026-12-23) và sao lưu, ghi sha1 các file bẩn của người dùng; merge xong, lead chạy `git -C <repo> diff --quiet HEAD -- config locales` (sạch mới tiếp), so JSON trên store với máy (khác thì hỏi người dùng), rồi lead bật lại theme dev, probe trang và chạy `theme-dev-resync.cjs` như mục trên. Phiên tự động không có người: không merge, in `SESSION_STATUS=NEEDS_USER`.
- **Storefront 429 / mất phiên mật khẩu** (thử thật 2026-12-03: 2 lượt functional-qa hết 30 lượt vì thăm dò chờ hết chặn; Playwright headless gọi `/cart/*.js` bị 429 trong khi curl thì không). Luật cho MỌI agent kiểm: (1) mở trang qua `tools/qa/preview.cjs` (dùng lại phiên đã lưu, cầu dao 429); không tự POST `/password` trong script riêng; (2) gặp 429, bị đẩy về `/password` sau khi đăng nhập, hay `tools/qa/.state/blocked.json` còn hạn → thử lại TỐI ĐA 1 lần, rồi báo CHƯA KIỂM ngay (lỗi nguyên văn, URL, giờ) ở dòng đầu báo cáo; KHÔNG thăm dò, không vòng chờ, không `sleep` dài; (3) seed giỏ bằng variant id cố định (`CART_VARIANT_IDS`), một request `add.js` nhiều dòng; (4) mỗi lúc MỘT agent dùng storefront. Lead kiểm proxy/storefront bằng một lệnh rẻ TRƯỚC khi giao lượt kiểm; hỏng thì khởi động lại theme dev (người dùng dừng tiến trình cũ), không để agent tự xoay xở.
- **Agent kiểm hết lượt không báo cáo** (người dùng "ok" 2026-12-04, sau PRD-11 T03): lead giao MỖI lượt agent kiểm dùng storefront tối đa 2 AC hoặc 1 trình duyệt (AC lớn như ma trận nhiều vế thì 1 AC/lượt); prompt luôn ghi trần lượt (~22–24). Agent kiểm: đến trần đó thì DỪNG đo và ghi báo cáo dở theo từng mục (ĐẠT / CHƯA KIỂM + phần còn thiếu), không cố làm cho đủ. **Tách lượt dựng công cụ khỏi lượt đo** (người dùng "ok" 2026-12-20, lần 4: perf-auditor vừa viết proxy/script cắt CSS vừa chạy 15 lượt Lighthouse trong một lượt): việc cần script, proxy hay fixture đo MỚI thì lượt 1 chỉ dựng và chạy thử một lần (nộp lệnh đo nguyên văn), lượt 2 mới chạy đo theo đúng lệnh đó.
- **Bẫy đo "cuộn về đầu" khi mở overlay từ header** (lead chẩn đoán 2026-12-06, FIX-08 bị hủy): đã cuộn xuống thì header có `data-hidden` (hide_on_scroll); `page.click('.site-header__menu')` của Playwright tự cuộn để lộ nút ẩn → scrollY về 0, và đóng dialog trả focus về nút trong header ẩn cũng kéo trang lên. Người dùng thật chỉ bấm được Menu khi header HIỆN, khi đó scrollY giữ nguyên (Chromium 1440/375, Firefox 1440). Khi đo: cuộn xuống rồi cuộn lên một chút (`mouse.wheel`) để header hiện, rồi `page.mouse.click` theo tọa độ; không kết luận lỗi khóa cuộn từ `page.click` trên header ẩn.
- **Đo sau tương tác phải chờ hết hiệu ứng** (người dùng duyệt 2026-12-10; lỗi lặp PRD-08b T01/T03): axe chạy ngay sau Tab/hover/click đo trúng phần tử đang fade opacity → `color-contrast` giả (nút "Choose options" thẻ sản phẩm: ngay = 1 vi phạm, chờ = 0). Mọi agent kiểm: sau thao tác và TRƯỚC axe, đo computed style hay chụp ảnh, gọi `await settle(page, '<phạm vi>')` từ `tools/qa/preview.cjs` (chờ `document.getAnimations()` xong, trần 1,5 s). Vi phạm chỉ hiện khi không `settle` thì không phải lỗi theme; vẫn ghi vào báo cáo.
- **Font swap gây CLS** trên trang nhiều chữ (FR-21): khi đo CLS, chặn font bằng `page.route` để tách nguyên nhân trước khi quy cho block.
- **Axe "partially obscured" do kịch bản đo** (người dùng "ok" 2026-12-10; PRD-08b T07): `target-size` báo "partially obscured" khi phần tử đang nằm dưới header dính hoặc ngoài viewport (script chèn/gỡ phần tử phụ như `qa-probe` SAU khi focus làm lưới dời) KHÔNG phải lỗi block. Mọi agent kiểm: gỡ phần tử phụ TRƯỚC khi focus, cuộn phần tử về giữa viewport (`scrollIntoView({block:'center'})`) + `settle()` rồi mới axe; gặp vi phạm loại này thì đo lại MỘT lần ở vị trí nghỉ, sạch thì ghi "artifact đo" trong báo cáo, không tính KHÔNG ĐẠT. AC axe 0 vi phạm hiểu là ở vị trí nghỉ. **Vị trí nghỉ** (người dùng "ok" 2026-12-14, lần 4 PRD-17d T02) = cuộn CHÍNH phần tử bị báo (từng node axe trả về) vào giữa viewport, KHÔNG cuộn khối cha cao hơn viewport (tâm khối cha có thể đẩy phần tử con xuống dưới header dính); đọc `relatedNodes` của axe để biết phần tử che (ví dụ `.site-header` = artifact). Mẫu: `tools/qa/product-recommendations-a11y.cjs` (trường `reMeasured`).

## 14. Hạ tầng kiểm thử dùng chung
- **Fixture theo block:** `templates/index.qa-<id>.json` (gitignored), xem qua `?view=qa-<id>`. Một block một file để số đo (nhất là CLS) không bị section khác kéo theo. `templates/index.qa.json` cũ giữ cho hồi quy chung. Section kiểm thử tạm: `sections/qa-*.liquid` (gitignored), không bao giờ stage.
- **Thư viện script `tools/qa/`** (gitignored, Node + Playwright + axe có sẵn trong `tools/`): TRƯỚC khi viết script mới, đọc `tools/qa/README.md` và dùng script có sẵn. Viết script mới có giá trị dùng lại (đo computed theo selector, axe giới hạn section, CLS theo section, chặn font, đếm node, Tab order) thì lưu vào `tools/qa/<tên>.cjs` với đầu file ghi cách chạy và tham số, rồi thêm một dòng vào `tools/qa/README.md`. Script dùng một lần thì để ở scratchpad. **Agent kiểm (không có Edit) KHÔNG ghi `tools/qa/README.md`** và không dùng Write lên file đã có: nộp dòng README trong báo cáo, lead nối bằng Edit (người dùng "đồng ý" 2026-12-15, Lỗi lặp: Write ghi đè cả README).
- **Ngân sách CSS ước tính** (task-planner, lead): CSS gốc của block + số modifier tĩnh × ~60 B + 15% dư; ghi "trần ước tính, chốt sau lần đo đầu". Vượt sau lần đo đầu ≤ 20% thì lead chốt lại với người dùng một câu, không coi là builder sai.