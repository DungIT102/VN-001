# Bản để sếp review (người dùng "Đồng ý" 2026-12-28)

Quyền và phạm vi: `docs/progress.md`, bảng quyền. Làm SAU khi `ghep-80`, `ghep-81`, `ghep-82-83`, `ghep-36` đã merge vào `dev`.

## 1. Trang chủ: thứ tự đề xuất
Theo video mẫu (`docs/plans/reference-home-cart.md`). Mỗi section chỉ một lần; dữ liệu thật, KHÔNG dùng collection `qa-test`, `qa-empty`, `sale`, `best-sellers`, `all` khi chưa xem có sản phẩm "QA…" nằm trong phần hiện ra.

| # | Section | Dữ liệu |
|---|---|---|
| 1 | `slideshow` | GIỮ NGUYÊN của người dùng |
| 2 | `rich-text` | câu giới thiệu ngắn |
| 3 | `collection-tabs` | `mini-dresses`, `midi-dresses`, `sandals` |
| 4 | `media-columns` | 2 ảnh có trong Files, link tới collection |
| 5 | `shop-the-image` | `bags` |
| 6 | `outfits` | 2 bộ, sản phẩm thật còn hàng |
| 7 | `video` | `demo-home.mp4`, bấm để phát |
| 8 | `featured-collections` | 4 collection có ảnh |
| 9 | `shoppable-gallery` | 4 ảnh, sản phẩm thật |
| 10 | `press-quotes` | KHÔNG bịa trích dẫn của báo có thật: dùng chữ mẫu của preset, ghi rõ là mẫu; chưa có logo thật thì bỏ section |
| 11 | `faq` | 3 câu chung chung, không hứa chính sách của cửa hàng |

Trang nặng hoặc LCP mobile tăng so với trang chủ hiện tại: bớt từ dưới lên, báo người dùng bớt phần nào.

**12:1x, đã viết sẵn, CHƯA áp vào theme:** `node tools/qa/.state/review-home.cjs` (bản nháp ở `.state/review/`), thêm `--apply` để sao lưu rồi ghi ba file. 9 section, bỏ `press-quotes` vì chưa có trích dẫn thật. Chỉ dùng sản phẩm còn hàng, không có sản phẩm QA.
**Người dùng "Đồng ý" 2026-12-28:** thay chữ và link nút của hai slide đầu trong `templates/index.json`, giữ nguyên ảnh: (1) "New season dresses", "Midi and mini styles for warm days.", nút "Shop dresses" tới `midi-dresses`; (2) "Bags to notice", "Beads, raffia and shells.", nút "Shop bags" tới `bags`. Slide 3 giữ nguyên.

**Người dùng "Đồng ý" 2026-12-28 (lần 2):** `templates/product.json`: accordion "News" thành "Shipping and returns" ("Shipping is calculated at checkout."), ẩn accordion "Details"; tạm ẩn section `recommendations` CHỈ ở theme review (`review-copy.cjs`), theme dev giữ nguyên; tải lại lên đúng theme 193390805288.

## 2. Gỡ phần thử
`qa-product-card-hover` ở `templates/index.json`; khối `custom-liquid` ở `templates/cart.json` và `sections/overlay-group.json`. Sao lưu ba file vào `tools/qa/.state/review-backup/` trước khi sửa. Không commit ba file này khi người dùng chưa bảo.

## 3. AC trước khi tải lên
| Mã | Tiêu chuẩn | Cách kiểm |
|---|---|---|
| RV-1 | Trang chủ, bộ sưu tập, sản phẩm, giỏ hàng (trống và có hàng), tìm kiếm ở 375 và 1440: không khung trống, không chữ mẫu thô, không chữ "QA" | ảnh cả trang, lead xem từng ảnh |
| RV-2 | Đường mua hàng: trang chủ → bộ sưu tập, lọc → sản phẩm, đổi biến thể → thêm giỏ → ngăn giỏ → trang giỏ; tìm kiếm, lọc | Playwright, Chromium và WebKit |
| RV-3 | Trang chủ: axe 0 vi phạm; Lighthouse A11y 100; CLS ≤ 0,1; ghi Perf, LCP (LCP mobile không chặn lượt này) | gate, Lighthouse |
| RV-4 | `theme check` 0 lỗi; 0 lỗi console của theme | lệnh |

## 4. Tải lên
Một theme MỚI, tên `VN-003 Review 2026-12-28`, chưa publish. Lệnh phải chứa `--unpublished`, không bao giờ `--live`, `--publish`, `--allow-live`; so ID trả về với danh sách theme trước đó để chắc là theme mới. Tải từ một bản sao sạch ở scratchpad: bỏ template và section `qa-*`, `docs/`, `tools/`, blog và file dở dang chưa merge. Xong thì thử mở link, ghi ID vào `docs/progress.md`.

**Kết quả 2026-12-28 13:4x, theme 193390805288:** RV-1 đạt trên theme review: năm trang ở 375 và 1440, ngăn giỏ 375 (`review/shots/`); giỏ có hàng và ngăn giỏ 1440 chỉ kiểm trên theme dev (429). RV-2 đạt trên theme dev (Chromium 1440, 375; WebKit 1440). RV-3 trang chủ, Lighthouse 3 lượt, trung vị: mobile Perf 79, A11y 100, LCP 2,61 s, TBT 494 ms, CLS 0; desktop Perf 95, A11y 100, LCP 1,28 s, CLS 0,001. **Mobile dưới mục tiêu 91 vì TBT: việc đầu tiên sau khi gửi sếp là tách từng section xem cái nào nặng.** RV-4: theme check 0 lỗi.
Tải trang trực tiếp trên cửa hàng: tối đa một trang mỗi 75 đến 90 giây, nếu không bị 429 (`local_rate_limited`).

**Tải lại bản mới (theme 193390805288, đã có vòng 4 từ 29-12):** `node tools/qa/.state/review-copy.cjs <thư mục mới>` rồi `shopify theme push --theme 193390805288 --nodelete`. Trước đó kéo về so xem có ai chỉnh trong editor không; file mới chưa commit phải thêm vào `NEW_FILES`.
**Dữ liệu demo là file CHƯA commit của người dùng:** `templates/index.json`, `sections/footer-group.json`, `sections/header-group.json` (thanh thông báo, khối "Sales Up 90%" tạm ẩn), `config/settings_data.json` (`magnifier`).

## 4b. Phạm vi và thứ tự (người dùng 2026-12-28)
- **Ưu tiên (09:57):** hoàn thiện (1) trang chủ, bộ sưu tập, sản phẩm, giỏ hàng, (2) tìm kiếm có bộ lọc TRƯỚC. Đã ghép `ghep-80` đến `ghep-36` và PRD-37. Còn: nợ kiểm và ca theme editor của năm trang → Task.06 đo Lighthouse năm trang, mobile và desktop.
- **Tạm dừng tới khi xong:** PRD-32 (blog), phần trang riêng của PRD-33 (mật khẩu, thẻ quà), PRD-34; không commit, không xóa phần dở.
- **Mục tiêu gần:** bản để SẾP REVIEW các phần trên. Sau review mới làm tiếp phần còn lại → refactor → nộp Theme Store.
- LCP mobile > 2,5 s ở bộ sưu tập, sản phẩm, tìm kiếm: người dùng "không sao", để đợt refactor; vẫn đo, ghi số, không làm chậm thêm.
- Sau ưu tiên trên: blog → ghép PRD-33, 34 → bảng AC do máy kiểm, bảng thao tác × khoảng chờ → tối đa 3 đề xuất từ `docs/plans/agent-watch.md`.

## 5. Gửi người dùng
Link xem trước, ảnh năm trang, danh sách đã xong và chưa xong, hạn chế đã biết (LCP mobile, dữ liệu QA ở trang tất cả sản phẩm và tìm kiếm).
