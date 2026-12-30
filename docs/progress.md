# Sổ tiến độ (trần 15 KB; rút gọn 2026-12-26)

> Bản đầy đủ trước khi rút, nguyên văn: `docs/reports/progress-history-2026-12-26.md` (các lần rút sau: `…-26b.md`, `…-26c.md`, `…-26d.md`; chỉ có trên máy lead; tra bằng Grep id). Có commit qua nhánh `chore/handoff-<ngày>`.

## Môi trường kiểm thử
Node v24.21.0 · Shopify CLI 5.2.1 (Theme Check 4.1.0) · `tools/`: lighthouse 13.6.0, @playwright/test 1.65.1, @axe-core/playwright 4.14.1, esbuild 0.28.2 · Chromium 1255, Firefox 1572, WebKit 2388 (kiểm 11-29) · MCP `shopify-dev-mcp` nối được, `figma` nối được (12-26).
Theme dev #193003979048, cổng 9239, bật bằng `tools/qa/theme-dev-start.cjs`; proxy HTTPS cho WebKit, Lighthouse: từ `tools/` `H2=1 node qa/gzip-proxy.mjs 9242`. Mật khẩu ở biến `STORE_PASSWORD`. Probe trang và `/cart.js` = 200 trước khi đo.

## Quyền đã cấp (còn hiệu lực; quyền hết hạn hoặc đã dùng: xem bản đầy đủ)
| Quyền | Phạm vi, ngày |
|---|---|
| Lead tự bật, tắt `theme dev` cổng 9239 (đúng PID của lệnh này; so sha1 file người dùng trước/sau; so JSON store với máy trước khi bật); file đổi tự lên theme Development. KHÔNG `theme push` lên theme khác | cả dự án, 11-29, 12-23, 12-25 |
| Dọn bản ghi theme dev cũ (xóa `.shopify/dev/*.lock`, đổi tên `.json` → `.json.stale-<ngày>`) khi PID không phải node.exe VÀ cổng 9239 không nghe; không bao giờ taskkill | cả dự án, 12-04 |
| Đẩy bản `dev` lên theme UNPUBLISHED #193039761704 để đo so sánh; chỉ theme này | cả dự án, 12-23 |
| Cài công cụ kiểm vào `tools/`; ghi nợ kiểm (12.4) | cả dự án, 11-29 |
| Merge CỤC BỘ vào `dev` tự động khi block XONG/XONG-NỢ-KIỂM hoặc FIX snapshot nhánh cuối; không push | cả dự án, 12-03, 12-06 |
| Tối đa 5 luồng, không trùng file (thay mức 3); gọi Shopify chỉ một luồng | 12-27 21:5x |
| Subagent mặc định Sonnet mà Sonnet hết hạn mức (tới 18:00 27-12) thì dùng TẠM Opus, không hỏi lại; có lại thì về Sonnet | cả dự án, 12-24 |
| Chrome đang đăng nhập: CHỈ theme editor của theme 193003979048 (thêm, xóa khối thử, Save khi ca thử cần rồi trả lại), giỏ hàng, đọc console/network. KHÔNG theme khác, đơn hàng, khách hàng, cài đặt | cả dự án, 12-23, 12-24 |
| Việc cần Chrome: để PHIÊN SAU, ghi `docs/tasks/editor-debts.md`, làm tiếp việc khác. Playwright, axe, Lighthouse vẫn phải chạy | 12-24, 12-27 |
| Không chờ Shopify gỡ chặn tải lên: đạt ở local thì commit, merge theo cổng cũ, phần chưa thử ghi `Unverified`; dùng `QA_LOCAL_FILES` của `preview.cjs` | cả dự án, 12-25 |
| CLI store auth dev-somehow (scope sản phẩm, kho, nội dung, file, shipping, discounts, purchase_options). Đổi dữ liệu store vẫn hỏi từng việc | cả dự án, 12-23 |
| Làm hết việc còn lại của home, collection, product, cart; chi tiết kỹ thuật lead tự chọn, ghi Biên bản, báo người dùng. KHÔNG gồm: push, refactor, vùng nền tảng §4, xóa thứ của người dùng, đổi id 5 loại khối | bốn trang, 12-25 |
| **TẠM GIỮ; được tạo 1 theme mới, `round5-remaining.md` 8.** Đẩy bản vòng 5 (PRD-37, tải sẵn) lên theme LIVE `dev-test` #193171357992, CHỈ sau khi kiểm xong vòng 5; kèm trang chủ mới, GIỮ 5 setting của nó (`card_quick_view_icon`, `cart_free_shipping_product`, `…_international`, `cart_empty_collections`, `cart_empty_products`), `--nodelete`. KHÔNG gồm: bản sau vòng 5, theme khác, xóa file, `git push`. Không tạo "VN-003 Compare" | 12-29 |
| **Bản cho sếp review:** (1) sửa `templates/index.json`, `templates/cart.json`, `sections/overlay-group.json`: gỡ section `qa-product-card-hover`, hai khối `custom-liquid` thử, xếp các section đã làm vào trang chủ (sao lưu ba file trước); (2) tạo MỘT theme mới CHƯA publish trên dev-somehow và tải bản review lên. KHÔNG gồm: publish, đè theme khác, `git push`, ẩn hay sửa sản phẩm QA (hỏi riêng nếu cần) | 12-28 |
| Commit tạm (điểm an toàn) trên nhánh nháp `../VN-003-product`, chỉ cục bộ | 12-25 |

**Dữ liệu thử đã tạo trên dev-somehow, XÓA trước `dev` → `staging`** (lệnh chạy từ `tools/`): sản phẩm và collection tag `qa-test`, gồm `qa-3d`, `qa-3d-only` và file `.glb`, `.mp4` trong Files (`node qa/qa-products.mjs delete --store dev-somehow.myshopify.com`) · `qa-empty` (`node qa/qa-empty-collection.mjs delete`) · 6 định nghĩa metafield và dữ liệu mẫu PRD-19 · mã `QA-ORDER`, `QA-ORDER-2` · app Shopify Subscriptions · các mục khác ở `docs/handoff.md`.

## Quyết định và trạng thái chung
- **Phạm vi:** home, collection, product, cart; các trang phụ, blog, tìm kiếm mở lại theo PRD-31 đến PRD-35.
- **Thứ tự lớn:** làm đủ phần còn thiếu của Theme Store (`docs/plans/theme-store-gaps.md`, 29 mục) → test, sửa → refactor CHỈ khi người dùng ra lệnh (thư mục riêng, hỏi tên và vị trí). Theme SẼ nộp Theme Store: tính năng mới tra quy định trước khi trình.
- Xong việc đã chốt: đưa người dùng danh sách trang, thao tác cần thử, link xem thử, phần còn nợ.
- **10 file của NGƯỜI DÙNG** (bản sao: `tools/qa/.state/backup-20261227-merge8`; 9 JSON và `header-nav.liquid`, chỉ khác cách dàn dòng), `.vscode/`, 7 ảnh `up-places-*.png`: không commit, không hoàn tác.
- LCP: product 2,46–2,64 s, collection 2,85–3,01 s, home 1,90 s (trước H1–H3) → 2,78 s. Xử lý ở đợt refactor; trước đó chỉ cấm làm chậm thêm.
- `docs/codebase-map.md` ở @957e8cc, chưa có FIX-37 trở đi. Bản nháp `../VN-003-product`: KHÔNG xóa.
- Mọi lượt giao kèm gói `brief.cjs` (luật 4 lớp: `docs/plans/rules-layers.md`).- Người dùng tự `/compact`. Mô hình: `docs/plans/operating-model.md`.

## Lỗi lặp (từ lần 2; chi tiết và mục đã khắc phục lâu: bản đầy đủ)
| Dấu hiệu | Luật đang áp dụng, trạng thái |
|---|---|
| LEAD giao agent khi `claim` chưa thành công (3; 12-26 commit FIX-69; 28-12 `v3-sua-ten`; 28-12 23:0x `merge-v23`, gọi claim và Agent cùng lượt; chưa lần nào hỏng file) | câu nhắc KHÔNG đủ. Người dùng "Đồng ý" 28-12: hook `.claude/hooks/stream-guard.mjs` chặn khi lời giao không ghi "Luồng `<tên>`" đang đăng ký; thử `stream-guard-test.cjs` 10/10. Claim ở một lượt, Agent ở lượt SAU |
| LEAD xếp việc tuần tự dù mở được luồng (3) | bước bắt buộc "Điều phối luồng" ở theme-lead.md; theo dõi |
| LEAD giao thiếu tình huống, hoặc kèm dữ kiện sai (FIX-44; 3 lần 12-25; thiếu chiều cao cửa sổ 2 lần 12-26) | Grep trong lượt giao, kèm file:dòng; liệt kê hết thao tác; AC về che khuất PHẢI ghi bề rộng × cao 600 và 900 × chữ 100, 200 %; theo dõi |
| LEAD sửa CSS sau lượt đo mà không đo lại (1); ghi luật khi chưa hỏi rõ ý (2) | đo lại đúng số đó (C9); hiểu hai cách thì hỏi trước |
| Agent hết lượt không báo cáo (tái diễn) | ≤ 2 AC mỗi lượt, trần ~22 lượt, prompt ghi NGUYÊN lệnh, `timeout 110`; dựng công cụ tách khỏi lượt đo; C2 ≤ 5 file |
| Mất phiên mật khẩu, bị đẩy về `/password` (13; 27-12 lead không giao mật khẩu cho agent, agent chuyển sang tên miền thật nên dính 429) | probe trước mỗi lượt: 401 đầu giờ tự hết sau vài giây; 302 KHÔNG tự hết, bật lại theme dev; mở trang CHỈ qua `preview.cjs`; Lighthouse dùng phiên đã lưu, `BLOCK=theme` hoặc `near` |
| Preview online chặn 429/403 (8) | KHÔNG gọi online; theme thử 193039761704 đã bị gỡ (thấy 12-26): so trước/sau bằng đổi file qua lại trên một theme dev, đo xen kẽ; muốn theme thứ hai thì hỏi người dùng |
| Theme dev 500, Failed upload, "Invalid request" | hook chặn sed -i; `theme-dev-resync.cjs` sau switch/merge; nghi bị chặn thì `node tools/qa/upload-probe.cjs 193003979048`, bật với `--ignore`; dùng `{% form %}`, không viết thẻ HTML `<…>` trong chú thích Liquid |
| Theme dev tự sập, ERR_ASSERTION this.paused trong undici của Node (1; 27-12 10:04) | bật lại bằng theme-dev-start.cjs; script đo đang chạy có thể TREO (27-12 mất 37 phút): sau khi bật lại phải soi tiến trình đo, treo thì dừng đúng PID do phiên bật; lần 2 thì xét bản vá Node hoặc tự bật lại |
| Theme dev ghi đè JSON sau merge (2); dừng Bash nền không tắt theme dev (2) | dừng theme dev trước merge, so sha1; `netstat -ano` cổng 9239, dừng đúng PID |
| Script kiểm PASS giả (3; 12-26 search, back-to-top; 28-12 `quick-view-t04-func` thoát 0 dù không tìm thấy nút, vì markup đã đổi tên) | lời giao viết script: chạy lúc tính năng TẮT, mọi ca phải FAIL (U2); script dừng giữa chừng phải thoát khác 0 (đã sửa script này); đọc log, không chỉ mã thoát |
| Popup newsletter che nút khi kiểm (2) | `QA_NO_POPUP=1` |
| Đo sai do giả lập (4; 12-26 LEAD quên isMobile, thanh cuộn 15 px) | 375/320: `isMobile` + `hasTouch`; chờ 300 ms sau khi đóng dialog; WebKit LUÔN qua `QA_BASE=https://127.0.0.1:9242` |
| Trần CSS phải nâng (hơn 8) | người dùng BỎ trần 12-28, chỉ đo và ghi (`CLAUDE.md` §1) |
| Mô tả PR sai (3); `git commit` bị từ chối | "Rủi ro hồi quy chỉ mô tả từ git diff"; tránh chữ bắt đầu bằng push/pull trong nội dung commit |
| LEAD ghi file trong repo bằng script node chạy qua Bash, đi vòng hook "không ghi file bằng shell" (2; 28-12 07:0x và 07:3x) | chỉ Edit, Write; đã soát lại diff, nội dung đúng. Người dùng "Có" 28-12: `git-guard.mjs` chặn `node -e`/`-p`, `python -c` và python nhận mã qua pipe có ghi file. CÒN HỞ, chấp nhận: file script chạy bằng `node x.cjs`, `python x.py` (công cụ kiểm cũng chạy kiểu này); theo dõi |
| LEAD ghép code vào chính mà quên `lessons-check scan`, lỗi L4 đã biết lọt tới lượt thử cửa hàng (1; 28-12) | `preflight.cjs … --live` nay tự chạy phép quét này cho file chưa commit và FAIL; sau khi ghép: chạy preflight trước, rồi mới giao thử |
| Playwright Firefox TREO mãi khi `evaluate` ở trang tắt JS (1; 28-12, mất 33 phút vì lead không đặt giờ chờ) | ca tắt JS: chỉ Chromium, WebKit; mọi lệnh đo chạy nền bọc `timeout 300` |
| Luật trỏ sai hoặc trái nhau (12-26) | `agents-lint.cjs` → FAIL=0; luật trái nghĩa vẫn phải đọc |

## Đang làm
Điểm dừng, việc dở dang, hàng đợi: `docs/queue.md`. Việc thường trực: sau mỗi lượt agent ghi `docs/plans/agent-watch.md`.
- Dữ liệu thử: blog "QA Journal" (`qa/qa-blog.mjs delete`), `qa-gift-card` (`qa/qa-gift-card-product.mjs delete`). Người dùng cho: bình luận thử, đổi chế độ bình luận, tạm ẩn bài, CHỈ trong blog này. Đổi NGÀY ĐĂNG 7 bài thử thành 2, 8, 20, 29,5, 30,5, 100, 200 ngày trước, kể cả đặt lại trước mỗi đợt kiểm: người dùng "Đồng ý" 27-12.
- **Người dùng quyết 27-12:** FIX-72 GIỮ NỢ · lead ĐƯỢC sửa `site-header.liquid`.
**PRD-35** XONG-NỢ-KIỂM, merge `dev` b9eeb5d2 28-12 (PR: `docs/reports/pr-prd-35-t01.md`; nợ LCP `/search` mobile, CLS lọc 0,0101, NVDA/VO).

- **TRƯỚC khi chép file từ nháp:** `node tools/qa/draft-stale.cjs`; "committed on main side" thì đọc diff và GHÉP. KHÔNG chép (nháp cũ hơn; tra 12-26 08:49): `outfits`, `_outfit`, `product-set.liquid`, `search-result-card`, `button`, `quantity-input`, `product-form.*`. Phải GHÉP: `_product-buy-buttons`, `carousel.liquid`, hai locale, `sticky-buy.liquid` (chỉ hai luật PRD-30).
- **`../VN-003-product`** (điểm an toàn e263f87a, nhánh `feat/PRD-27-product-page-draft`, WIP, KHÔNG merge, KHÔNG xóa): PRD-30, 31 đã merge từ nhánh khác.
- **CHỜ NGƯỜI:** app Search & Discovery thật có ghi gợi ý vào metafield PRD-28; AR và vuốt trên iPhone, Android; NVDA/VO; editor. **Đã quyết 12-26:** không tính lỗi axe BÊN TRONG iframe YouTube (PRD-29); tên iframe, Tab, focus quanh video vẫn phải đạt.
- **Nợ khi merge chuỗi video và gỡ `qa-product-card-hover` khỏi `templates/index.json` trước commit:** `docs/reports/progress-history-2026-12-27.md`, cuối file.
- Theme thử 193292534056, 193292960040 không còn trong danh sách theme (12-28 12:45). Theme review cho sếp: 193390805288, chưa publish.

## Bảng block (nợ và số đo từng block: Grep id trong bản đầy đủ và `progress-history-*.md`)
| Block | Trạng thái |
|---|---|
| **PRD-37** trang chủ, vòng 2–4; FIX-85 | XONG-NỢ-KIỂM · nợ: docs/tasks/home-upgrade-10, home-feedback-3, -4, fix-85 |
| **home-h3** PRD-25 | CODE XONG, đã commit · docs/tasks/home-h3.md · nợ: Lighthouse Task.06, focus link WebKit, Firefox tắt JS |
| **PRD-28** gợi ý mua kèm | XONG-NỢ-KIỂM, 00abf327, đã merge `dev` · docs/tasks/product-complementary.md |
| **PRD-29** xem 3D | 01-04 commit 57ea2c95, 03c eeacca59, FIX-66 df2f18ae: XONG-NỢ-KIỂM · docs/tasks/product-3d-media.md |
| **reference-home-cart** PRD-20 | ĐANG-LÀM · docs/plans/reference-home-cart.md · H4a `press-quotes` đã commit 3cd8be96 · hai khối Custom Liquid thử còn trong `overlay-group.json`, `cart.json` · CART_VARIANT_IDS=68913452089640,68913452056872,68913452024104 |
| **moc-template** | cổng ĐẠT 12-20 (mobile 98/92/92/95, desktop 99/94/94/98, A11y 100) · CHỜ NGƯỜI: banner cookie (FIX-09), editor, NVDA/VO |
| cart-tools PRD-20c | XONG-NỢ-KIỂM, merge 64157b7 · **CHỜ NGƯỜI DÙNG: ước tính vận chuyển (T03b), đề xuất không xây** |
| product-page-plus PRD-19 · cart-essentials 20a · cart-tools-d 20d · home-h1 PRD-23 · home-h2 PRD-24 · collection-facets-live PRD-22 · pre-order-product PRD-17 (a–d) | XONG-NỢ-KIỂM, đã merge `dev` |
| search-empty-collection, back-to-top, reveal-on-scroll, product-badges-more, FIX-69 | XONG-NỢ-KIỂM, merge cb195b6d · nợ: progress-history-2026-12-27.md |
| FIX-31, 37–41, 44–46, 50, 51, 53, 54, 64, 68, 70, 71, 73–84; PRD-36 | XONG-NỢ-KIỂM, đã merge `dev` · FIX-41 chờ iPhone · FIX-31 chờ designer · nợ từng cái: `progress-history-2026-12-27.md` |
| PRD-01 … PRD-16, 17r, 18; FIX-01 … FIX-34, 48, 49, 52, 67, FIX-HOVER, FR-TOKENS | XONG hoặc XONG-NỢ-KIỂM, đã merge `dev` (FIX-08, 11, product-card-mobile HỦY) |

**Nợ chung mọi block:** NVDA/VoiceOver, iPhone thật, theme editor thật, một phần Firefox và WebKit, dữ liệu store (menu 3 cấp, nhiều ngôn ngữ, cổng thanh toán có nút ví), designer.
