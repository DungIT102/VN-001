# Sổ tiến độ (trần 15 KB; rút gọn 2026-12-26)

> Bản đầy đủ trước khi rút, nguyên văn: `docs/reports/progress-history-2026-12-26.md` (các lần rút sau: `…-26b.md`, `…-26c.md`; chỉ có trên máy lead; tra bằng Grep id). Có commit qua nhánh `chore/handoff-<ngày>`.

## Môi trường kiểm thử
Node v24.21.0 · Shopify CLI 5.2.1 (Theme Check 4.1.0) · `tools/`: lighthouse 13.6.0, @playwright/test 1.65.1, @axe-core/playwright 4.14.1, esbuild 0.28.2 · Chromium 1255, Firefox 1572, WebKit 2388 (kiểm 11-29) · MCP `shopify-dev-mcp` nối được, `figma` nối được (12-26).
Theme dev #193003979048, cổng 9239, bật bằng `tools/qa/theme-dev-start.cjs`; proxy HTTPS cho WebKit, Lighthouse: từ `tools/` `H2=1 node qa/gzip-proxy.mjs 9242`. Mật khẩu ở biến `STORE_PASSWORD`. Probe trang và `/cart.js` = 200 trước khi đo.

## Quyền đã cấp (còn hiệu lực; quyền hết hạn hoặc đã dùng: xem bản đầy đủ)
| Quyền | Phạm vi, ngày |
|---|---|
| Lead tự bật, tắt `theme dev` cổng 9239 (đúng PID của lệnh này; so sha1 file người dùng trước/sau; so JSON store với máy trước khi bật); file đổi tự lên theme Development. KHÔNG `theme push` lên theme khác | cả dự án, 11-29, 12-23, 12-25 |
| Dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) khi PID không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án, 12-04 |
| Đẩy bản `dev` lên theme UNPUBLISHED #193039761704 để đo so sánh; chỉ theme này | cả dự án, 12-23 |
| Cài công cụ kiểm thử vào `tools/`; ghi nợ kiểm (12.4) | cả dự án, 11-29 |
| Merge CỤC BỘ vào `dev` tự động khi block XONG/XONG-NỢ-KIỂM hoặc FIX snapshot nhánh cuối; không push | cả dự án, 12-03, 12-06 |
| Không giới hạn số luồng, không trùng file, một luồng gọi Shopify; lượt trang thật chuyển linh hoạt theo nhu cầu | cả dự án, 12-25 |
| Subagent mặc định Sonnet mà Sonnet hết hạn mức (tới 18:00 27-12) thì dùng TẠM Opus, không hỏi lại; có lại thì về Sonnet | cả dự án, 12-24 |
| Chrome đang đăng nhập: CHỈ theme editor của theme 193003979048 (thêm, xóa khối thử, Save khi ca thử cần rồi trả lại), giỏ hàng, đọc console/network. KHÔNG theme khác, đơn hàng, khách hàng, cài đặt | cả dự án, 12-23, 12-24 |
| Không nối được Chrome: cứ làm tiếp, ca cần editor thật ghi `docs/tasks/editor-debts.md`; nối được thì thử hết. Playwright, axe, Lighthouse vẫn phải chạy | 12-24 |
| Không chờ Shopify gỡ chặn tải lên: đạt ở local thì commit, merge theo cổng cũ, phần chưa thử ghi `Unverified`; dùng `QA_LOCAL_FILES` của `preview.cjs` | cả dự án, 12-25 |
| CLI store auth dev-somehow (scope sản phẩm, kho, nội dung, file, shipping, discounts, purchase_options). Đổi dữ liệu store vẫn hỏi từng việc | cả dự án, 12-23 |
| Làm hết việc còn lại của home, collection, product, cart; chi tiết kỹ thuật lead tự chọn, ghi Biên bản, báo người dùng. KHÔNG gồm: push, refactor, vùng nền tảng §4, xóa thứ của người dùng, đổi id 5 loại khối | bốn trang, 12-25 |
| Dùng Chrome tạo và đăng ĐÚNG năm thứ trên dev-somehow: trang About us, Contact, FAQs; chính sách Terms of service (có bảng 6 cột), Shipping policy; chữ mẫu. Đã có nội dung thì dừng, hỏi. Không sửa menu, cài đặt khác. ĐÃ DÙNG phần trang 14:20: About us, FAQs đã tạo (trang Contact có sẵn từ 2025, trống, không sửa). CÒN hai chính sách: hộp lưu đòi đồng ý bản miễn trừ của Shopify, chờ người dùng đồng ý riêng | PRD-31, 12-26 14:15 |
| Gửi THẬT form liên hệ đúng HAI lần (fields-send email sai `a@b`; success-send `qa-contact@example.com`). Dùng xong ghi ĐÃ DÙNG | PRD-31, 12-25 |
| Người dùng đi ngủ: cần chọn thì lead lấy theo ĐỀ XUẤT của mình, ghi lại, báo khi họ dậy. Đã gồm: merge chuỗi nhánh vào `dev` ngay sau khi commit 03c (trước PRD-30). KHÔNG gồm: push, refactor, vùng nền tảng §4, xóa thứ của người dùng, nới a11y hoặc perf | tới khi người dùng trở lại, 12-26 |
| Commit tạm (điểm an toàn) trên nhánh nháp `../VN-003-product`, chỉ cục bộ | 12-25 |

**Dữ liệu thử đã tạo trên dev-somehow, XÓA trước `dev` → `staging`** (lệnh chạy từ `tools/`): sản phẩm và collection tag `qa-test`, gồm `qa-3d`, `qa-3d-only` và file `.glb`, `.mp4` trong Files (`node qa/qa-products.mjs delete --store dev-somehow.myshopify.com`) · `qa-empty` (`node qa/qa-empty-collection.mjs delete`) · 6 định nghĩa metafield và dữ liệu mẫu PRD-19 · mã `QA-ORDER`, `QA-ORDER-2` · app Shopify Subscriptions · các mục khác ở `docs/handoff.md`.

## Quyết định và trạng thái chung
- **Phạm vi (12-25):** chỉ home, collection, product, cart. Riêng 404, about, contact, FAQ, trang chính sách mở lại ở PRD-31. Blog, bài viết tạm ngưng.
- **Thứ tự lớn:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`, 29 mục) → test, sửa → refactor CHỈ khi người dùng ra lệnh (thư mục riêng, hỏi tên và vị trí). Theme SẼ nộp Theme Store: tính năng mới tra quy định trước khi trình.
- Xong các việc đã chốt: đưa người dùng danh sách trang, thao tác cần thử, link xem thử và phần còn nợ.
- **12 file của NGƯỜI DÙNG** (`config/settings_data.json`, `sections/*-group.json`, `templates/*.json`, `site-header.liquid`, `header-nav.liquid`): không commit, không hoàn tác. Riêng `templates/product.json` được commit trong nhánh 01-02 của PRD-30.
- LCP: product 2,46–2,64 s, collection 2,85–3,01 s, home 1,90 s (trước H1–H3) → 2,78 s. Xử lý ở đợt refactor; trước đó chỉ cấm làm chậm thêm.
- `docs/codebase-map.md` ở @957e8cc, chưa có FIX-37 trở đi. Bản nháp `../VN-003-product`: KHÔNG xóa.
- 12-26: người dùng tự gõ `/compact`, không thêm hook, không đặt mốc %. Mô hình vận hành: `docs/plans/operating-model.md`, bước 1, 2 đã áp dụng.
- 12-26 (người dùng "Đồng ý"): luật tách theo 4 lớp (`docs/plans/rules-layers.md`, `tools/qa/brief.cjs`), CHƯA commit; bản trước khi sửa: 4ff4261f ở `chore/handoff-20261226`, worktree `../VN-003-handoff`. Mọi lượt giao kèm gói `brief.cjs`; còn thử với task-planner, liquid-builder.

## Lỗi lặp (từ lần 2; chi tiết và mục đã khắc phục lâu: bản đầy đủ)
| Dấu hiệu | Luật đang áp dụng, trạng thái |
|---|---|
| LEAD xếp việc tuần tự dù mở được luồng (3) | bước bắt buộc "Điều phối luồng" ở theme-lead.md; theo dõi |
| LEAD giao thiếu tình huống, hoặc kèm dữ kiện sai (FIX-44; 3 lần 12-25; thiếu chiều cao cửa sổ 2 lần 12-26) | Grep trong lượt giao, kèm file:dòng; liệt kê hết thao tác; AC về che khuất PHẢI ghi bề rộng × cao 600 và 900 × chữ 100, 200 %; theo dõi |
| LEAD sửa CSS sau lượt đo mà không đo lại (1); ghi luật khi chưa hỏi rõ ý (2) | đo lại đúng số đó (C9); hiểu hai cách thì hỏi trước |
| Agent hết lượt không báo cáo (tái diễn) | ≤ 2 AC mỗi lượt, trần ~22 lượt, prompt ghi NGUYÊN lệnh, `timeout 110`; dựng công cụ tách khỏi lượt đo; C2 ≤ 5 file |
| Mất phiên mật khẩu, bị đẩy về `/password` (9) | mở trang CHỈ qua `preview.cjs`; probe trước mỗi lượt; Lighthouse dùng phiên đã lưu, `BLOCK=theme` hoặc `near` |
| Preview online chặn 429/403 (8) | KHÔNG gọi online; theme thử 193039761704 đã bị gỡ (thấy 12-26): so trước/sau bằng đổi file qua lại trên một theme dev, đo xen kẽ; muốn theme thứ hai thì hỏi người dùng |
| Theme dev 500, Failed upload, "Invalid request" | hook chặn sed -i; `theme-dev-resync.cjs` sau switch/merge; nghi bị chặn thì `node tools/qa/upload-probe.cjs 193003979048`, bật với `--ignore`; dùng `{% form %}`, không viết thẻ HTML `<…>` trong chú thích Liquid |
| Theme dev ghi đè JSON sau merge (2); dừng Bash nền không tắt theme dev (2) | dừng theme dev trước merge, so sha1; `netstat -ano` cổng 9239, dừng đúng PID |
| Popup newsletter che nút khi kiểm (2) | `QA_NO_POPUP=1` |
| Đo sai do giả lập (3) | 375/320: `isMobile` + `hasTouch`; chờ 300 ms sau khi đóng dialog; WebKit LUÔN qua `QA_BASE=https://127.0.0.1:9242` |
| Chữ trong nút, ô bị cắt ở chữ 200 % (≥ 5 nơi) | gốc ở `button.liquid`; người dùng duyệt FIX-64, đang ở Hàng đợi |
| Trần CSS phải nâng sau lần đo đầu (hơn 8) | vượt ≤ 25 % có lý do: lead tự chốt; theo dõi |
| Mô tả PR sai (3); `git commit` bị từ chối | "Rủi ro hồi quy chỉ mô tả từ git diff"; tránh chữ bắt đầu bằng push/pull trong nội dung commit |
| Luật trỏ script không có, hoặc hai luật trái nhau (12-26) | sửa file luật xong chạy `agents-lint.cjs` → FAIL=0; luật trái nghĩa máy không bắt được, vẫn phải đọc |
| LEAD hỏi quyết định mà chưa nêu hết điểm mất (PRD-28, 12-26; 1) | tra shopify.dev TRƯỚC khi hỏi, không phải sau |
| Thư mục nháp báo 2 error theme check | thiếu section thử `qa-product-card-hover`: chép sang |

## Luồng song song (thay tại chỗ)
**ĐIỂM DỪNG 12-26 13:55 (ĐANG CHẠY):** `dev` = 0babe004 (đã gồm 03c, FIX-66, PRD-26 Medium, handoff). Theme dev 9239, proxy 9242 ĐANG BẬT. Đứng ở `feat/PRD-30-product-blocks-t01-02-frame-style`. **PRD-30 ĐÃ COMMIT 33258459, d5dbbeb2, tài liệu 52a84ecf (đang đứng ở `docs/PRD-30-product-blocks`), chưa merge.** ĐANG CHẠY 14:01: css-builder FIX-64a (`fix64a-css`, giữ trang thật), js-builder `section-snap.cjs` (`snap-script`). PRD-31 chờ người dùng tạo trang About us, Contact, FAQs và chính sách Terms, Shipping (đã nhờ 14:01). Nợ: thẻ quà tặng. Số đo PRD-30 (số đo: `docs/tasks/product-blocks.md`, Lịch sử): ba trình duyệt, a11y, app, LCP +20 ms, editor thật (thêm trùng, chọn, xóa, ẩn, đổi biến thể: ĐẠT; đã Undo, không Save). CHỜ NGƯỜI: kéo khối trong editor, NVDA/VoiceOver, Safari iPhone. `templates/product*.json` ĐÃ chuyển, KHÔNG chạy `--write` lại; mẫu cũ ở `tools/qa/.state/backup-20261226-f12`. **Kế:** FIX-64a commit → tắt theme dev, sao lưu 13 file người dùng, merge vào `dev`, bật lại, probe → **FIX-64** (đưa lên trước PRD-31 vì nút mua tràn ở chữ 200 %) → PRD-31 → FIX-67. Phiên bị cắt: `streams.cjs list` rồi đọc diff từng file.
**Chuỗi nhánh CHƯA merge vào `dev`** (xếp chồng, cũ → mới): 96160c86 outfits → 96212bd3 trả góp → 4a6a38dc FIX-55 → ea0b8b90 FIX-59 → f6f4797b video xem nhanh → c02e5854 FIX-57 → 6e41f206 gallery → 70ac0e1d FIX-56 → 2bae8e82 FIX-63 → 7c908e30 FIX-62 → 20cc56e6 FIX-65 → 3cd8be96 PRD-26 → 00abf327 PRD-28 → 57ea2c95 PRD-29 (01-04) → df2f18ae FIX-66 → eeacca59 PRD-29 03c → bb10ed05 PRD-26 Medium → nhánh tài liệu.

| Hàng đợi, theo thứ tự | Cần trang thật | Ghi chú, mở khi |
|---|---|---|
| 2d. FIX-64a nút Add to cart tràn form ở chữ 200 % (docs/tasks/fix-product-form-zoom.md) | CÓ | ngay sau khi PRD-30 commit xong; không cần chờ PRD-31 |
| 3. PRD-30 (docs/tasks/product-blocks.md) → PRD-31 (docs/tasks/store-pages.md, có danh sách chép; 8 ca hồi quy) | CÓ | lần lượt; locale ghép TỪNG KHÓA; sau PRD-30 sửa impact-map (danh sách dòng: bản 26b) |
| 3b. FIX-67 thẻ của sản phẩm chỉ có 3D, video thiếu ảnh bìa (`docs/refactor-backlog.md`, dòng cuối) | CÓ | sau PRD-30; `product-card` là file dùng chung |
| 4. FIX-64 nút tự xuống dòng ở `button.liquid`, bỏ các bản vá | CÓ | sau PRD-30, 31 |
| FIX mới, P2, xem nhanh ở chữ 200 %: câu báo dài che nút carousel khi cửa sổ cao 600; chấm đè nút mở 3D và header che nút toàn màn hình ở 768 | CÓ | người dùng xem; sau PRD-30 |
| 2b. Merge chuỗi vào `dev`, commit handoff (sổ, luật, `tools/qa/`) | theme dev TẮT | NGAY sau khi commit 03c, trước PRD-30 (người dùng đồng ý 12-26) |
| 2c. Chrome đã nối: E27, E28, E29 ĐẠT; còn E22, E24, E31 (sau FIX-66) ở `docs/tasks/editor-debts.md` | CÓ | lượt trang thật trống; chỉ theme 193003979048 |
| Trần CSS `product-model.liquid`: đo 4.147 B, mức cũ 3.700 B (+12 %, lần nâng thứ hai): hỏi người dùng, đề xuất nâng 4.200 B vì phần tăng là luật tránh nút, chữ đè nhau khi khung hẹp, chữ 200 % (a11y) | không | người dùng; không chặn commit 03c |
| Đưa lệnh `gate.cjs` vào file ba builder | không | người dùng duyệt sửa file agent |
| Snippet policy-styles (PRD-31 D); ghi chú giỏ mất khi rời trang (backlog 111 c); đo 404 bằng `IGNORE_STATUS=1` | có, tùy việc | người dùng tạo 2 chính sách; người dùng sửa xong `cart-drawer-update.js`; có template 404 |

- **Chưa commit ở thư mục chính:** sổ, luật, tài liệu, `tools/qa/`; và 13 file của người dùng (12 file ở trên, thêm `assets/cart-drawer-update.js`).
- **TRƯỚC khi chép file từ nháp:** `node tools/qa/draft-stale.cjs`; "committed on main side" thì đọc diff và GHÉP. KHÔNG chép (nháp cũ hơn; tra 12-26 08:49): `outfits`, `_outfit`, `product-set.liquid`, `search-result-card`, `button`, `quantity-input`, `product-form.*`. Phải GHÉP: `_product-buy-buttons`, `carousel.liquid`, hai locale, `sticky-buy.liquid` (chỉ hai luật PRD-30).
- **`../VN-003-product`** (điểm an toàn e263f87a, nhánh `feat/PRD-27-product-page-draft`, WIP, KHÔNG merge, KHÔNG xóa): còn PRD-30, PRD-31.
- **CHỜ NGƯỜI:** app Search & Discovery thật có ghi gợi ý vào metafield PRD-28; AR và vuốt trên iPhone, Android; NVDA/VO; editor. **Đã quyết 12-26:** không tính lỗi axe BÊN TRONG iframe YouTube (PRD-29); tên iframe, Tab, focus quanh video vẫn phải đạt.
- **Nợ khi merge chuỗi:** Vimeo thật, mũi tên trong trình phát WebKit, > 8 ảnh kèm video, YouTube đang phát rồi đóng, Lighthouse Task.06 của H3; gỡ section `qa-product-card-hover` khỏi `templates/index.json` trước khi commit.
- Theme thử chờ người dùng cho xóa: 193292534056, 193292960040.

## Bảng block (nợ và số đo từng block: Grep id trong bản đầy đủ và `progress-history-*.md`)
| Block | Trạng thái |
|---|---|
| **home-h3** PRD-25 | CODE XONG, đã commit, chưa merge đủ · docs/tasks/home-h3.md · nợ: Lighthouse Task.06, focus link WebKit, Firefox tắt JS |
| **PRD-28** gợi ý mua kèm | XONG-NỢ-KIỂM, 00abf327, chưa merge · docs/tasks/product-complementary.md |
| **PRD-29** xem 3D | 01-04 commit 57ea2c95, 03c eeacca59, FIX-66 df2f18ae: XONG-NỢ-KIỂM · docs/tasks/product-3d-media.md |
| **reference-home-cart** PRD-20 | ĐANG-LÀM · docs/plans/reference-home-cart.md · H4a `press-quotes` đã commit 3cd8be96 · hai khối Custom Liquid thử còn trong `overlay-group.json`, `cart.json` · CART_VARIANT_IDS=68913452089640,68913452056872,68913452024104 |
| **moc-template** | cổng ĐẠT 12-20 (mobile 98/92/92/95, desktop 99/94/94/98, A11y 100) · CHỜ NGƯỜI: banner cookie (FIX-09), editor, NVDA/VO |
| cart-tools PRD-20c | XONG-NỢ-KIỂM, merge 64157b7 · **CHỜ NGƯỜI DÙNG: ước tính vận chuyển (T03b), đề xuất không xây** |
| product-page-plus PRD-19 · cart-essentials 20a · cart-tools-d 20d · home-h1 PRD-23 · home-h2 PRD-24 · collection-facets-live PRD-22 · pre-order-product PRD-17 (a–d) | XONG-NỢ-KIỂM, đã merge `dev` |
| FIX-48, 49, 52 | XONG, đã merge `dev` |
| FIX-31, 37–41, 44, 45, 46, 50, 51, 53, 54 | XONG-NỢ-KIỂM, đã merge `dev` · FIX-41 chờ iPhone · FIX-31 chờ designer · E22–E26 ở editor-debts.md |
| mobile-real-device FIX-34 | XONG, merge 9f2c7bc |
| PRD-01 … PRD-16, 17r, 18; FIX-01 … FIX-33, FIX-HOVER, FR-TOKENS | XONG hoặc XONG-NỢ-KIỂM, đã merge `dev` (FIX-08, 11, product-card-mobile HỦY) |

**Nợ chung mọi block:** NVDA/VoiceOver, iPhone thật, theme editor thật, một phần Firefox và WebKit, dữ liệu store (menu 3 cấp, nhiều ngôn ngữ, cổng thanh toán có nút ví), designer.
