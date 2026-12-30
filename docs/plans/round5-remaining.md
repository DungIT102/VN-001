# Vòng 5: việc còn lại (bàn giao 2026-12-29)

> Người dùng, 29-12 09:0x: "Không giao việc nữa. Làm nốt công việc rồi lưu thông tin để tôi chuyển sang phiên mới". Lead không giao agent mới từ lúc đó.
> Nguồn đầy đủ: `docs/plans/home-feedback-5.md`, `docs/plans/preload-near.md` (Biên bản), `docs/tasks/home-feedback-5.md`, `docs/tasks/preload-near.md` (AC, Lịch sử).
> Công cụ, log giữ lại: `tools/qa/.state/round5/` (chỉ có trên máy này). Bản cũ để so: `tools/qa/.state/base-1958d50a`. Nháp: `../VN-003-home10`, KHÔNG xóa; so bằng `diff --strip-trailing-cr`, không theo git HEAD của nháp.

## 1. Trạng thái từng phần
| Phần | Code ở đâu | Đã đạt | Còn thiếu |
|---|---|---|---|
| S slideshow (S02, S05) | ĐÃ GHÉP bản chính, chưa commit | theme check, validate_theme; che khuất, tương phản ảnh thật; TS05-N1, R1 | lỗi lăn chuột (mục 2); chú thích sai; A2 nền trắng/đen, A3, N1 đến N4 trên cửa hàng |
| S03 slide cao | nháp `assets/carousel-slider.js` | N1, N2, N3 tĩnh FAIL=0 ba trình duyệt | làm N4, N5 (mục 2) trên CÙNG file; code-reviewer; ghép; hồi quy carousel trên cửa hàng (danh sách ở Lịch sử task) |
| V03 + K1 cửa sổ bộ đồ | nháp `assets/shoppable-gallery.js`, `look-view.js` | tĩnh FAIL=0 ba trình duyệt; code-reviewer 0 P0/P1; hai P2 cuối đã sửa | SẴN SÀNG GHÉP; rồi trên cửa hàng: `speed`, `idle`, `bytes`, `k1-speed`, axe |
| K2, K3 tab, section Video | ĐÃ GHÉP bản chính, chưa commit | tĩnh FAIL=0; code-reviewer 0 P0/P1, lead soát diff vòng sửa | hồi quy trên cửa hàng (mục 3); `tabs-speed`, `video-speed` |
| P01 + P03 hoãn JS trang chủ | nháp (11 file Liquid + `assets/late-scripts.js`) | code-reviewer 0 P0/P1; vòng sửa 1 viết xong, ca liên quan PASS | chạy lại TRỌN BỘ ba trình duyệt trên bản cuối; rà lại; ghép CÙNG LƯỢT; bfcache thật; đo LCP, không lợi rõ thì gỡ |

File chưa commit thuộc vòng 5 ở bản chính: `snippets/{carousel,slide-frame}.liquid`, `sections/slideshow.liquid`, `blocks/_slide-video.liquid`, `locales/en.default.schema.json`, `assets/{collection-tabs,video-player}.js`. Của PRD-32 (blog), KHÔNG gộp: `sections/main-{product,article,blog}.liquid`, `snippets/article-*.liquid`, `assets/blog-filter.js`, `templates/{article,blog}.json`, docs và script blog. Của người dùng, để nguyên: danh sách ở `docs/handoff.md` mục 4.

File P01 (11 file Liquid, ghép cùng `assets/late-scripts.js`): `layout/theme.liquid`; `snippets/{late-script,product-card,scroll-row,localization-form}.liquid`; `sections/{collection-tabs,outfits,shoppable-gallery,video,site-footer,newsletter-popup}.liquid`. Không chép file khác từ nháp (`templates/index.json` ở đó cũ hơn).

## 2. Lỗi chặn nghiệm thu S: lăn chuột (P0, a11y-auditor tái hiện trên cửa hàng)
`carousel-slider.js` `onWheel`: slide cao hơn khung thì một nấc lăn nhảy sang slide kế, khách dùng chuột không đọc được phần dưới (320 × 256 mất 276 px; 320 × 600 chữ 200 % mất 1.516 px). Sửa ở nháp: slide hiện tại chưa tới mép theo hướng lăn thì không chặn sự kiện. AC: TS03-N4, N5. Tái hiện: `tools/qa/.state/round5/run.cjs 200 <…>/tall2.cjs` (sửa hằng `SP` trong `tall2.cjs` về thư mục này).

## 3. Hồi quy tab, video: phần lớn do ca thử cũ
Bản 1958d50a trượt gần như cùng danh sách, nên không phải lỗi mới. Nguyên nhân đã tra:
- `video-player.cjs:49,54`, `video-player-auto.cjs:316` tìm `[data-video-cover]`; section nay dùng `[data-video-toggle]` (`sections/video.liquid:155`). Không bấm được nút nên các ca đó KHÔNG chứng minh gì.
- `collection-tabs.cjs` đòi thấy "View all" (`viewAllSeen`), trang thử trả `null` cho nút này.
Việc: cập nhật ba script, chạy lại cũ và mới bằng `k-regress.cjs old new`. Kết quả so 09:0x (Chrome, 375 và 1440): `collection-tabs.cjs` cũ 8 = mới 8, cùng ca; `video-player.cjs` cũ 8 = mới 8, cùng ca; `video-player-auto.cjs` cũ 14, mới 18. Hai ca CHỈ trượt ở bản mới, cả hai bề rộng: `a1-15pct-no-start`, `a4-reduced-no-autoplay`: `mp4` 0 → 3, video tự chạy vẫn đứng yên đúng. Trang thử có đúng 3 video bấm phát, nên NGHI là phần `metadata` tải sẵn của chúng; xác nhận bằng tên file rồi sửa ca chỉ đếm mp4 của video tự chạy. Các ca a1-hidden-below, a5, a6, a7 trượt ở cả hai bản: chưa tra nguyên nhân. Log: `tools/qa/.state/round5/k-old-*`, `k-new-*`.

## 4. Thứ tự làm tiếp
1. Không còn agent hay luồng nào chạy lúc bàn giao. Bản sao code nháp chưa ghép: `tools/qa/.state/round5/draft-assets`, `draft-p`. Kiểm theme dev cổng 9239 còn chạy không. Nên đo sớm lợi LCP của P (bước 6): không lợi rõ thì gỡ, khỏi tốn các bước còn lại của P.
2. js-builder: TS03-N4, N5. css-builder: chú thích `blocks/_slide-video.liquid:154`, `sections/slideshow.liquid:62`; hợp đồng `--stf-carousel-button-fit` ghi ở `snippets/carousel.liquid`; đo `--stf-carousel-bar-travel` (`carousel.liquid:572`) ở 320 × 600 chữ 200 %.
3. Sửa ca thử ở mục 3, chạy hồi quy.
4. Ghép V03 + K1, rồi S03; mỗi phần: theme check, validate_theme, kiểm trên trang thật.
5. Rà lại P03, chạy trọn `hf5-late-js.cjs` ba trình duyệt, ghép P01 + P03, so HTML với `tools/qa/.state/hf5-before/`.
6. Máy rảnh: đo tốc độ tab, video, bộ đồ; đo riêng lợi LCP của P trên trang ghi lại (`lighthouse-replay.mjs`, mỗi lần một vòng).
7. `lessons-check.cjs scan` từng báo 3 phát hiện mới, chưa xem nguồn: xử lý trước khi commit. Thêm dòng README cho năm script vòng 5. Tài liệu, commit qua git-branch-manager.
8. **Người dùng 29-12 14:3x: kiểm và sửa xong thì TẠO MỘT THEME MỚI, đẩy lên, gửi link theme editor để họ xem; `dev-test` chỉ đẩy khi họ nói đẩy.** Quyền này là đúng một theme mới, `--unpublished`; không publish, không `--live`, `--allow-live`, không ghi vào theme có sẵn, không xóa theme nào. Tên: `VN-003 Round 5 2026-12-29`. **Nội dung = bản ở máy, cả code, setting và nội dung (người dùng 29-12 16:2x: "bản mới làm ở local"), KHÔNG lấy setting của `dev-test`;** dùng để demo cho sếp, gửi cả link editor và link xem trước. So danh sách theme trước và sau; ghi ID. Sau đó, đẩy lên `dev-test` (LIVE): điều kiện ở bảng quyền, `docs/progress.md`. Trước khi đẩy, kéo về so với `tools/qa/.state/dev-test-backup-20261229`; có người sửa thì báo người dùng. Gửi link, chỗ nên bấm thử, cách khôi phục.
9. Sau vòng 5: gộp bài học trùng luật (AC ở `docs/queue.md`).

## 5. Quyết định đã có, không hỏi lại
- Dấu slideshow điện thoại và desktop GIỮ KHÁC nhau. Bỏ tải sẵn ngăn giỏ, ngăn tìm kiếm. Không tạo "VN-003 Compare".
- P: không bao giờ thêm biến thể khác màu khách đang chọn; phải lui thì sang trang sản phẩm của màu đó (lead quyết 29-12).
- V03: vuốt cách nhau 600 ms vẫn tải lại video: chấp nhận, ca `bytes` đo số thật (lead quyết 29-12).
- CHỜ NGƯỜI: iPhone thật (vuốt dọc, phát video, bộ đồ), NVDA/VoiceOver, theme editor.
