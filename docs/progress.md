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
| Cài công cụ kiểm thử vào `tools/`; ghi nợ kiểm (12.4) | cả dự án, 11-29 |
| Merge CỤC BỘ vào `dev` tự động khi block XONG/XONG-NỢ-KIỂM hoặc FIX snapshot nhánh cuối; không push | cả dự án, 12-03, 12-06 |
| Tối đa 3 luồng, không trùng file, một luồng gọi Shopify; lượt trang thật chuyển linh hoạt | cả dự án, 12-26 |
| Subagent mặc định Sonnet mà Sonnet hết hạn mức (tới 18:00 27-12) thì dùng TẠM Opus, không hỏi lại; có lại thì về Sonnet | cả dự án, 12-24 |
| Chrome đang đăng nhập: CHỈ theme editor của theme 193003979048 (thêm, xóa khối thử, Save khi ca thử cần rồi trả lại), giỏ hàng, đọc console/network. KHÔNG theme khác, đơn hàng, khách hàng, cài đặt | cả dự án, 12-23, 12-24 |
| Không nối được Chrome: cứ làm tiếp, ca cần editor thật ghi `docs/tasks/editor-debts.md`; nối được thì thử hết. Playwright, axe, Lighthouse vẫn phải chạy | 12-24 |
| Không chờ Shopify gỡ chặn tải lên: đạt ở local thì commit, merge theo cổng cũ, phần chưa thử ghi `Unverified`; dùng `QA_LOCAL_FILES` của `preview.cjs` | cả dự án, 12-25 |
| CLI store auth dev-somehow (scope sản phẩm, kho, nội dung, file, shipping, discounts, purchase_options). Đổi dữ liệu store vẫn hỏi từng việc | cả dự án, 12-23 |
| Làm hết việc còn lại của home, collection, product, cart; chi tiết kỹ thuật lead tự chọn, ghi Biên bản, báo người dùng. KHÔNG gồm: push, refactor, vùng nền tảng §4, xóa thứ của người dùng, đổi id 5 loại khối | bốn trang, 12-25 |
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
- Mọi lượt giao kèm gói `brief.cjs` (luật 4 lớp: `docs/plans/rules-layers.md`). Ba mục luật nâng cấp 12-26 chưa commit.
- 12-26: người dùng tự gõ `/compact`, không thêm hook. Mô hình: `docs/plans/operating-model.md`.

## Lỗi lặp (từ lần 2; chi tiết và mục đã khắc phục lâu: bản đầy đủ)
| Dấu hiệu | Luật đang áp dụng, trạng thái |
|---|---|
| LEAD giao agent khi `claim` chưa thành công (1; 12-26, commit FIX-69) | thấy "ĐƯỢC GIAO" mới giao |
| LEAD xếp việc tuần tự dù mở được luồng (3) | bước bắt buộc "Điều phối luồng" ở theme-lead.md; theo dõi |
| LEAD giao thiếu tình huống, hoặc kèm dữ kiện sai (FIX-44; 3 lần 12-25; thiếu chiều cao cửa sổ 2 lần 12-26) | Grep trong lượt giao, kèm file:dòng; liệt kê hết thao tác; AC về che khuất PHẢI ghi bề rộng × cao 600 và 900 × chữ 100, 200 %; theo dõi |
| LEAD sửa CSS sau lượt đo mà không đo lại (1); ghi luật khi chưa hỏi rõ ý (2) | đo lại đúng số đó (C9); hiểu hai cách thì hỏi trước |
| Agent hết lượt không báo cáo (tái diễn) | ≤ 2 AC mỗi lượt, trần ~22 lượt, prompt ghi NGUYÊN lệnh, `timeout 110`; dựng công cụ tách khỏi lượt đo; C2 ≤ 5 file |
| Mất phiên mật khẩu, bị đẩy về `/password` (13; 27-12 lead không giao mật khẩu cho agent, agent chuyển sang tên miền thật nên dính 429) | probe trước mỗi lượt: 401 đầu giờ tự hết sau vài giây; 302 KHÔNG tự hết, bật lại theme dev; mở trang CHỈ qua `preview.cjs`; Lighthouse dùng phiên đã lưu, `BLOCK=theme` hoặc `near` |
| Preview online chặn 429/403 (8) | KHÔNG gọi online; theme thử 193039761704 đã bị gỡ (thấy 12-26): so trước/sau bằng đổi file qua lại trên một theme dev, đo xen kẽ; muốn theme thứ hai thì hỏi người dùng |
| Theme dev 500, Failed upload, "Invalid request" | hook chặn sed -i; `theme-dev-resync.cjs` sau switch/merge; nghi bị chặn thì `node tools/qa/upload-probe.cjs 193003979048`, bật với `--ignore`; dùng `{% form %}`, không viết thẻ HTML `<…>` trong chú thích Liquid |
| Theme dev tự sập, ERR_ASSERTION this.paused trong undici của Node (1; 27-12 10:04) | bật lại bằng theme-dev-start.cjs; script đo đang chạy có thể TREO (27-12 mất 37 phút): sau khi bật lại phải soi tiến trình đo, treo thì dừng đúng PID do phiên bật; lần 2 thì xét bản vá Node hoặc tự bật lại |
| Theme dev ghi đè JSON sau merge (2); dừng Bash nền không tắt theme dev (2) | dừng theme dev trước merge, so sha1; `netstat -ano` cổng 9239, dừng đúng PID |
| Script kiểm PASS giả khi tính năng chưa bật (2; 12-26 search, back-to-top) | lời giao viết script: chạy lúc tính năng TẮT, mọi ca phải FAIL (U2) |
| Popup newsletter che nút khi kiểm (2) | `QA_NO_POPUP=1` |
| Đo sai do giả lập (4; 12-26 LEAD quên isMobile, thanh cuộn 15 px) | 375/320: `isMobile` + `hasTouch`; chờ 300 ms sau khi đóng dialog; WebKit LUÔN qua `QA_BASE=https://127.0.0.1:9242` |
| Nội dung bị cắt ở chữ 200 % (≥ 6 nơi) | nút: FIX-64; slide: FIX-68; hộp thoại: FIX-69; còn header, newsletter ở `docs/refactor-backlog.md` |
| Trần CSS phải nâng sau lần đo đầu (hơn 8) | vượt ≤ 25 % có lý do: lead tự chốt; theo dõi |
| Mô tả PR sai (3); `git commit` bị từ chối | "Rủi ro hồi quy chỉ mô tả từ git diff"; tránh chữ bắt đầu bằng push/pull trong nội dung commit |
| Luật trỏ sai hoặc trái nhau (12-26) | `agents-lint.cjs` → FAIL=0; luật trái nghĩa vẫn phải đọc |
| Thư mục nháp báo 2 error theme check | thiếu section thử `qa-product-card-hover`: chép sang |

## Luồng song song (thay tại chỗ)
**ĐANG CHẠY (27-12, cập nhật 09:05):** đứng ở dev, không push. Theme dev 9239 và proxy 9242 do lead bật (nền trong phiên này, hết phiên thì tắt).
- FIX-75 e7977e75, FIX-77 f0dbd02b, FIX-76 b905626f: trang thật ĐẠT, đã commit và merge `dev` 27-12 trưa. KẾ: `lh-404`. Không còn câu nào chờ người dùng quyết.
- **Lighthouse dev @dad63adc** (BLOCK=theme, proxy 9242, trung vị): mobile trang chủ 92 (14 lượt, 83–94, LCP 2,92 s; 5/14 lượt LCP từ 3,75 s, sát ngưỡng), bộ sưu tập 92 (2,88 s), sản phẩm 94 (2,72 s); desktop 95, 95, 98; A11y 100 cả sáu. `docs/perf/dev-20261227/`. Không so A/B với bản trước.
- **Người dùng quyết 27-12:** FIX-72 GIỮ NỢ · lead ĐƯỢC sửa `site-header.liquid`, phần dàn dòng của họ commit chung · sửa ghi chú giỏ ("ok" 08:57), không đụng `cart-drawer-update.js` · hai chính sách ĐÃ CÓ từ 26-12 (chữ mẫu), `policy-styles` xong · E24 ĐẠT với app thật; sản phẩm thử `qa-plan-sold-out` gắn nhóm gói "QA subscription".
- `cart-drawer-update.js`, `header-nav.liquid` của người dùng chỉ khác `dev` ở cách dàn dòng (`site-header.liquid` đã commit chung FIX-75). Sao lưu 11 file: `tools/qa/.state/backup-20261227-merge7` (có sha1.txt).
- 6 setting GIỮ trong schema, không làm: badge_preorder_show, cart_shipping_calculator, cart_gift_wrapping, cart_installments, animations_style, animations_page_transition (quyết lại khi nộp Store).
**Chưa merge vào `dev`:** không có.

| Việc | Cỡ | Sửa | Đọc | Trang thật | Chờ việc | Chờ người dùng |
|---|---|---|---|---|---|---|
| `lh-404` đo Lighthouse trang 404 bằng IGNORE_STATUS=1 | S | - | - | đo | - | - |

- **Chưa commit ở thư mục chính:** 11 file của người dùng (gồm `assets/cart-drawer-update.js`), `.vscode/`, 7 ảnh `up-places-*.png`.
- **TRƯỚC khi chép file từ nháp:** `node tools/qa/draft-stale.cjs`; "committed on main side" thì đọc diff và GHÉP. KHÔNG chép (nháp cũ hơn; tra 12-26 08:49): `outfits`, `_outfit`, `product-set.liquid`, `search-result-card`, `button`, `quantity-input`, `product-form.*`. Phải GHÉP: `_product-buy-buttons`, `carousel.liquid`, hai locale, `sticky-buy.liquid` (chỉ hai luật PRD-30).
- **`../VN-003-product`** (điểm an toàn e263f87a, nhánh `feat/PRD-27-product-page-draft`, WIP, KHÔNG merge, KHÔNG xóa): còn PRD-30, PRD-31.
- **CHỜ NGƯỜI:** app Search & Discovery thật có ghi gợi ý vào metafield PRD-28; AR và vuốt trên iPhone, Android; NVDA/VO; editor. **Đã quyết 12-26:** không tính lỗi axe BÊN TRONG iframe YouTube (PRD-29); tên iframe, Tab, focus quanh video vẫn phải đạt.
- **Nợ khi merge chuỗi:** Vimeo thật, mũi tên trong trình phát WebKit, > 8 ảnh kèm video, YouTube đang phát rồi đóng, Lighthouse Task.06 của H3; gỡ section `qa-product-card-hover` khỏi `templates/index.json` trước khi commit.
- Chờ người dùng cho xóa theme thử 193292534056, 193292960040.

## Bảng block (nợ và số đo từng block: Grep id trong bản đầy đủ và `progress-history-*.md`)
| Block | Trạng thái |
|---|---|
| **home-h3** PRD-25 | CODE XONG, đã commit · docs/tasks/home-h3.md · nợ: Lighthouse Task.06, focus link WebKit, Firefox tắt JS |
| **PRD-28** gợi ý mua kèm | XONG-NỢ-KIỂM, 00abf327, đã merge `dev` · docs/tasks/product-complementary.md |
| **PRD-29** xem 3D | 01-04 commit 57ea2c95, 03c eeacca59, FIX-66 df2f18ae: XONG-NỢ-KIỂM · docs/tasks/product-3d-media.md |
| **reference-home-cart** PRD-20 | ĐANG-LÀM · docs/plans/reference-home-cart.md · H4a `press-quotes` đã commit 3cd8be96 · hai khối Custom Liquid thử còn trong `overlay-group.json`, `cart.json` · CART_VARIANT_IDS=68913452089640,68913452056872,68913452024104 |
| **moc-template** | cổng ĐẠT 12-20 (mobile 98/92/92/95, desktop 99/94/94/98, A11y 100) · CHỜ NGƯỜI: banner cookie (FIX-09), editor, NVDA/VO |
| cart-tools PRD-20c | XONG-NỢ-KIỂM, merge 64157b7 · **CHỜ NGƯỜI DÙNG: ước tính vận chuyển (T03b), đề xuất không xây** |
| product-page-plus PRD-19 · cart-essentials 20a · cart-tools-d 20d · home-h1 PRD-23 · home-h2 PRD-24 · collection-facets-live PRD-22 · pre-order-product PRD-17 (a–d) | XONG-NỢ-KIỂM, đã merge `dev` |
| search-empty-collection, back-to-top, reveal-on-scroll, product-badges-more, FIX-69 | XONG-NỢ-KIỂM, merge cb195b6d · nợ: NVDA/VO, máy thật, editor; P2 ở chữ 200 %: 3 ô màu cùng 2 nhãn ở 320 và 360, nhãn 24 ký tự đứng một mình |
| FIX-75 header, FIX-77 thanh thông báo (chữ 200 %), FIX-76 ghi chú giỏ | XONG-NỢ-KIỂM · nợ: NVDA/VO, máy thật, editor; 75, 77: Firefox, WebKit; 75: logo_left_menu_right và giỏ 99 trên trang thật |
| FIX-70, FIX-71, FIX-73, FIX-74 | XONG-NỢ-KIỂM, đã merge `dev` · nợ: NVDA/VO, máy thật; FIX-73: 375 px, forced-colors; FIX-74: đổi màu nhiều ảnh sang 1 ảnh, 1 ảnh kèm video, Firefox, WebKit |
| FIX-68, FIX-64, FIX-31, 37–41, 44, 45, 46, 50, 51, 53, 54 | XONG-NỢ-KIỂM, đã merge `dev` · FIX-41 chờ iPhone · FIX-31 chờ designer · nợ từng cái: `progress-history-2026-12-27.md` |
| PRD-01 … PRD-16, 17r, 18; FIX-01 … FIX-34, 48, 49, 52, 67, FIX-HOVER, FR-TOKENS | XONG hoặc XONG-NỢ-KIỂM, đã merge `dev` (FIX-08, 11, product-card-mobile HỦY) |

**Nợ chung mọi block:** NVDA/VoiceOver, iPhone thật, theme editor thật, một phần Firefox và WebKit, dữ liệu store (menu 3 cấp, nhiều ngôn ngữ, cổng thanh toán có nút ví), designer.
