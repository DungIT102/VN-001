# Tải sẵn trước khi khách cần (ĐÃ CHỐT 2026-12-29)

## 0. Biên bản chốt
Người dùng 29-12: "Đồng ý" với: làm tải sẵn cho tab bộ sưu tập, section Video, cửa sổ bộ đồ; bỏ ngăn giỏ và ngăn tìm kiếm; tạo thêm MỘT theme chưa publish tên "VN-003 Compare" trên dev-somehow để đo trước và sau.
**Đổi cùng ngày:** không tạo Compare; người dùng "Đồng ý, đẩy lên dev-test sau khi kiểm xong vòng 5" (theme LIVE #193171357992). Trước khi đẩy: kéo lại `dev-test` so với bản sao `tools/qa/.state/dev-test-backup-20261229/` xem có ai sửa không; đẩy từ bản sao sạch, giữ 5 setting (tên ở bảng quyền), `--nodelete`, không file `qa-*`, blog hay file dở dang. Đo: theme review là bản trước, `dev-test` là bản sau (AC-TK2-P3, T06). Muốn tách riêng lợi của phần P: đo trên trang ghi lại trước khi đẩy.

| Phần | Làm gì | File | Mất đã chấp nhận |
|---|---|---|---|
| K1 Bộ đồ | Cùng lúc với V vòng 5: tải thêm `product-form.js`; ở `pointerdown` (chuột, chạm) gọi sẵn HTML sản phẩm đầu của bộ, lúc mở dùng lại đúng lượt gọi đó | `shoppable-gallery.js`, `look-view.js` (làm trong Task.V03) | 38 KB JS; đo lại, không lợi rõ thì bỏ phần HTML |
| K2 Tab | Khi gần màn hình: gọi sẵn tab KẾ tab đang chọn, một tab, mọi thiết bị, dùng lại `prefetch()` có sẵn | `collection-tabs.js` | 100 KB, một lượt gọi máy chủ |
| K3 Section Video | Khi gần màn hình: `preload="metadata"`, chỉ kiểu bấm để phát | `video-player.js` | khoảng 0,5 MB |

Luật chung: sau `load` VÀ sau lần cuộn đầu; cách ≤ 1 chiều cao màn hình; bỏ khi `saveData`; mỗi thứ một lần; đọc hết thân trả về; lỗi thì im lặng, lúc bấm tải như thường; 429 thì thôi. Không setting mới, không file JS chung mới trừ khi ba nơi lặp cùng một đoạn.
AC của block: **K-1** nhanh hơn, hai khoảng đo tách hẳn (K1 được phép chỉ ghi số để quyết) · **K-2** không cuộn thì 0 request mới; Perf, LCP không kém · **K-3** hành vi, focus, câu báo khi bấm không đổi · **K-4** `saveData`, lỗi mạng, 429, theme editor, gỡ phần tử: không hỏng.

Lời người dùng: "Cách này có áp dụng được cho các phần khác để tối ưu hơn trải nghiệm người dùng không? Có thể phân tích và đề xuất giải pháp này".

## Hiện trạng (đọc code 29-12, bản 1958d50a)
| Phần | Tải lúc nào | Bằng chứng |
|---|---|---|
| Gợi ý sản phẩm, đã xem gần đây | ĐÃ tải sẵn khi gần màn hình | `product-recommendations.js:107-119` |
| Xem nhanh (máy tính) | ĐÃ tải sẵn khi rê chuột, focus; điện thoại không có xem nhanh | `product-card.js:168-180` |
| Bộ lọc bộ sưu tập | ĐÃ tải sẵn khi rê, focus vào bộ lọc | `collection-facets.js:143` |
| Khu mua trang sản phẩm | ĐÃ tải khi chạm vào khu đó | `main-product-loader.js:196` |
| Tab bộ sưu tập (trang chủ) | Chuột: khi rê. Điện thoại: chỉ khi bấm | `collection-tabs.js:211-216` |
| Cửa sổ bộ đồ: thông tin sản phẩm | chỉ khi chạm: `product-form.js` rồi mới tới HTML sản phẩm | `look-view.js:250-252` |
| Section Video (bấm để phát) | chỉ khi bấm | `sections/video.liquid:132` |
| Video của slide | khi slide hiện | `_slide-video.liquid:102`, `slide-video.js` |
| Ngăn giỏ, ngăn tìm kiếm | JS tải khi mở lần đầu | `cart-drawer.js:120`, `search-drawer.js:52` |
| Chuyển trang | Shopify tự tải trước lúc khách chạm xuống (Chromium) | shopify.dev, use-speculation-rules |

## Ba mức
1. **Gần màn hình:** thứ nhẹ, khả năng dùng cao, nằm ngay trong phần đó.
2. **Khi có dấu hiệu:** rê, chạm xuống, focus.
3. **Không tải trước:** nặng hoặc ít khi dùng.

Luật chung: chỉ sau sự kiện `load`; không khi `saveData`; mỗi thứ một lần; mỗi lúc một lượt gọi HTML; hỏng thì im lặng, lúc bấm tải lại như thường. Đo: lúc tải trang 0 request mới, Perf và LCP không kém; thời gian chạm → hiện giảm, hai khoảng tách hẳn; ghi số KB tải trước.

## Kết quả đo tương tác (29-12)
Bản thử do trình duyệt chèn, không sửa theme; trang chủ, theme dev, Chrome, 5 lượt xen kẽ mỗi bản. Mobile 412 px, chạm, 9 Mbps, trễ 80 ms, CPU ×4; desktop 1440, 20 Mbps, trễ 40 ms. Dừng ở phần đó 2 s rồi nhấn; tính từ `pointerdown`, ms, trung vị [khoảng]. Dữ liệu và script: `tools/qa/.state/perf-home-20261228/near-interaction.jsonl`, `near.cjs`.

| Phần, tới khi | Desktop: nay → thử | Mobile: nay → thử |
|---|---|---|
| Bộ đồ, có thông tin sản phẩm | 1.075 [985–1.104] → 870 [673–1.234] | 1.392 [980–1.451] → 815 [791–1.115] |
| Tab, có thẻ sản phẩm | 632 [562–752] → 154 [143–162] | 1.261 [1.086–1.589] → 575 [441–689] |
| Section Video, video chạy (`metadata`) | 421 [407–438] → 114 [105–123] | 716 [672–1.347] → 232 [198–247] |
| Ngăn giỏ, module xong | 221 [204–224] → 170 [155–221] | 509 [367–691] → 594 [496–654] |
| Ngăn tìm kiếm, module xong | 199 [175–234] → 142 [132–153] | 467 [353–510] → 402 [315–531] |

- Tách hẳn khoảng đo: tab, video (cả hai thiết bị); tìm kiếm chỉ desktop. Bộ đồ: trung vị giảm, khoảng còn chồng. Ngăn giỏ: không đáng kể, mobile không lợi.
- `preload="auto"` không nhanh hơn rõ `metadata` (desktop 103, mobile 264) mà tải 7,3–8,1 MB (desktop), 2,4–2,7 MB (mobile), so với 0,44–0,5 MB.
- Tải trước: tab 100 KB, JS bộ đồ 38 KB. Tab ở gần đầu trang nên lượt gọi chạy ngay sau `load`, cả khi khách không cuộn.

## Kết quả Lighthouse (29-12, trang ghi lại, chặn script Shopify, 6 vòng xen kẽ, mỗi vòng một trình duyệt mới; chỉ để SO)
| Bản | Mobile Perf, LCP, TBT | Desktop Perf, LCP, TBT |
|---|---|---|
| Hiện tại | 93 [87–93], 3.008 ms, 55 ms | 98 [96–98], 1.068 ms, 0 |
| Tải sẵn sau `load` | 93 [93–93], 3.008 ms, 71 ms | 98 [96–98], 1.088 ms, 0 |
| Chỉ sau lần cuộn đầu | 93 [88–94], 3.006 ms, 94 ms | 98 [95–98], 1.090 ms, 0 |

Điểm không đổi, mọi khoảng đo chồng nhau: tải sẵn làm tương tác nhanh hơn, KHÔNG nâng điểm. LCP mobile vẫn trên 2,5 s (việc của phần P vòng 5).
**Bẫy phải thành AC:** `fetch` tải sẵn mà không đọc hết thân thì kết nối treo, Speed Index 18,6 s, Perf mobile 79–83, desktop 88. Bản thử, script: `variants5.mjs`, `near-m/`, `near-d/` (cùng thư mục trên). `lighthouse-replay.mjs` hỏng ở lượt mở thứ 9 trong một trình duyệt (`FAILED_DOCUMENT_REQUEST`, chưa rõ gốc): chạy nhiều lần, mỗi lần 1 vòng.

**Đề xuất sau khi đo:** làm tab, section Video (`preload="metadata"`), cửa sổ bộ đồ; bỏ #4. Tab: đọc hết thân, chỉ gọi khi khách đã cuộn (0 lượt gọi thừa cho người thoát ngay, điểm như nhau).

## Đề xuất ban đầu (trước khi đo)
| # | Phần | Mức | Được | Mất |
|---|---|---|---|---|
| 1 | Cửa sổ bộ đồ: thêm `product-form.js` và thông tin sản phẩm đầu của bộ gần nhất | JS mức 1, HTML mức 2 (chạm xuống) | Chạm là có cả video lẫn sản phẩm | Thêm vài chục KB JS (CHƯA ĐO) |
| 2 | Tab bộ sưu tập trên điện thoại: tab kế tiếp | 1 | Đổi tab lần đầu gần như không chờ | Một lượt gọi máy chủ mỗi khách cuộn tới |
| 3 | Section Video: phần đầu của video | 1 | Bấm là chạy sớm hơn | Khách không bấm vẫn tốn dữ liệu |
| 4 | Ngăn giỏ, ngăn tìm kiếm: chỉ JS | 2 (chạm, rê, focus vào nút) | Mở lần đầu nhanh hơn | Gần như không |

Không làm: tải trọn video; tải sẵn mọi tab, mọi bộ; mô hình 3D; dựng sẵn cả trang (prerender: thống kê bị ghi khi khách chưa xem, giỏ có thể cũ). Video slide: để sau, đang nằm ở đầu trang nên dễ tranh đường với ảnh LCP.
