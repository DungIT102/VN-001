# Đang làm và hàng đợi (tách khỏi `docs/progress.md` 2026-12-28)

> Nơi DUY NHẤT ghi điểm dừng, việc dở dang và hàng đợi; `docs/handoff.md` chỉ trỏ tới đây. `tools/qa/streams.cjs` đọc hai bảng dưới: giữ nguyên dòng tiêu đề. Xong một việc: `node tools/qa/streams.cjs release <tên> --done`. Kết quả từng AC ở cuối Lịch sử của file task, không chép vào đây.

**ĐIỂM DỪNG 29-12 ~1:00 (đọc trước tiên).** Vòng 4 (`home-feedback-4`) XONG-NỢ-KIỂM, đã lên theme review: https://dev-somehow.myshopify.com?preview_theme_id=193390805288. Không còn luồng nào chạy. Theme dev và proxy đã tắt: bật lại theo `docs/handoff.md` mục 4.
- **COMMIT, MERGE VÒNG 4:** đang làm; `git log --oneline -6 dev` cho biết đã merge chưa.
- **HỎI NGƯỜI DÙNG đầu phiên:** dấu mờ của slideshow từ 48em (máy tính) có sửa giống điện thoại (đĩa tối sau hàng dấu, dấu trắng đặc) không? Được: dấu rõ trên ảnh sáng (điện thoại đo 1,22 → 4,0). Mất: thêm nền tối trên ảnh, khác thiết kế gốc. Đề xuất: sửa.
- Đêm 29-12 người dùng nhờ làm xong thì tắt máy: chỉ cho lần đó, đã hết hiệu lực, không tự tắt máy ở phiên khác.
- **ĐẦU PHIÊN SAU, làm trước:** ba nâng cấp cách làm việc người dùng đã "Đồng ý" 28-12 khuya: `docs/plans/stream-dispatch.md`, mục "Nâng cấp đã duyệt 28-12 khuya".
- **SAU ĐÓ: tối ưu Performance mobile trang chủ** (người dùng 28-12 ~20:00: "Hãy làm tất cả xong đo lại và tối ưu trên mobile để tăng perf lên nhé"; mục tiêu ≥ 91, LCP ≤ 2,5 s, a11y vẫn 100). Kế hoạch, số đo, bước kế: `docs/plans/perf-mobile-home.md`, đợt 2.
- **Người dùng "Đồng ý" 28-12 ~23:2x:** hook `stream-guard.mjs` tự chặn việc giao agent khi chưa đăng ký luồng: XONG, bật ở `.claude/settings.json`, thử 10/10; chưa thấy nó chạy ở một lượt giao thật. Lời giao phải ghi Luồng `<tên>`.
- **Theme review 193390805288, unpublished, đã có vòng 4.** Còn một lần thử `home-feedback-3.cjs chromium 1440` ở đó (hai lần trước cửa hàng trả HTML thay JSON của giỏ). Tải lại: `node tools/qa/.state/review-copy.cjs <thư mục mới>` rồi `shopify theme push --theme 193390805288 --nodelete`, trước đó kéo về so xem có ai chỉnh trong editor không; file mới chưa commit phải thêm vào `NEW_FILES`.
- **Lighthouse trang chủ trên theme review:** trước vòng 2 (trung vị 3 lượt): mobile 85, A11y 100, LCP 2,66 s, TBT 436 ms; desktop 97, 100, 1,22 s. Có FIX-85: mobile 74 (52–83), nhiễu lớn, CHƯA chứng minh được là nhanh hơn. TBT mobile phần lớn là script Shopify (345/392/241 ms trên 436/456/202).
- **Dữ liệu demo là file CHƯA commit của người dùng:** `templates/index.json`, `sections/footer-group.json`, `sections/header-group.json` (thanh thông báo, khối "Sales Up 90%" tạm ẩn), `config/settings_data.json` (`magnifier`).
- Luật, sổ, `tools/qa/` đã gom vào `chore/handoff-20261229`; còn chưa commit: phần blog dở và file của người dùng. `docs/codebase-map.md` cũ 67 file: gọi codebase-mapper chế độ cập nhật.
- **Script QA viết cho giao diện cũ, sửa rồi mới dùng:** `gallery-a11y`, `outfits-a11y`, `outfits-nojs`, `outfits-resilience`, `outfits-errors`, `video-player`, `video-player-auto`, `shop-the-image-focus`, `localization-search-a11y`, `localization-search-fn` (ca N2), `slideshow-controls-touch`.
- Trước khi ghép nháp blog: `node tools/qa/draft-stale.cjs blog`; trong các file cần ghép chỉ `cart-drawer-update.js` đã đổi ở bên chính, nháp hơn đúng 4 dòng nên chép được; `main-search.liquid` KHÔNG chép.

## Dở dang: từ 3 việc thì không giao việc code mới (người dùng "Đồng ý" 28-12)
| Xong code, chưa thử cửa hàng | Còn thiếu |
|---|---|
| PRD-32 | blog ở thư mục chính, chưa commit: AA, bình luận 01c (blog đang `CLOSED`), Perf |
| PRD-33, PRD-34 | ghép, thử cửa hàng |

## Hàng đợi (thứ tự là ưu tiên)
| Việc | Cỡ | Sửa | Đọc | Trang thật | Chờ việc | Chờ người dùng |
|---|---|---|---|---|---|---|

**ƯU TIÊN (người dùng 2026-12-28 09:57):** hoàn thiện (1) trang chủ, bộ sưu tập, sản phẩm, giỏ hàng, (2) tìm kiếm có bộ lọc TRƯỚC. Đã ghép `ghep-80` đến `ghep-36` và PRD-37. Còn: nợ kiểm và ca theme editor của năm trang → Task.06 đo Lighthouse năm trang, mobile và desktop. TẠM DỪNG tới khi xong: PRD-32 (blog), phần trang riêng của PRD-33 (mật khẩu, thẻ quà), PRD-34; không commit, không xóa phần dở.
**MỤC TIÊU GẦN (người dùng 2026-12-28):** bản để SẾP REVIEW các phần trên. Sau review mới làm tiếp phần còn lại → refactor → nộp Theme Store. LCP mobile > 2,5 s ở bộ sưu tập, sản phẩm, tìm kiếm: người dùng "không sao", để đợt refactor; vẫn đo, ghi số, không làm chậm thêm. Kế hoạch, AC của bản review: `docs/plans/review-build.md`.

Sau ưu tiên trên: blog → ghép PRD-33, 34 → bảng AC do máy kiểm, bảng thao tác × khoảng chờ → tối đa 3 đề xuất từ `docs/plans/agent-watch.md`.
