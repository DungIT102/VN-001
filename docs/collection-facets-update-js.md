# collection-facets-update.js — lý do, giải pháp, ưu nhược điểm

File: `assets/collection-facets-update.js`
Liên quan: [collection-facets-js.md](collection-facets-js.md) · [main-collection-liquid.md](main-collection-liquid.md) · [facet-buttons-liquid.md](facet-buttons-liquid.md) · [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [quick-view-js.md](quick-view-js.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · `docs/tasks/collection-facets-live.md`

ES module do loader `collection-facets.js` nạp. Nó xin server HTML của section ở URL mới rồi chép vào trang. Nơi dùng: `main-collection.liquid:65` (`data-update-src`); `/search` đang ở nháp PRD-35. Viết tay. Mọi markup đến từ server; module không dựng chuỗi HTML. Giao diện công khai: `export const attach(host, signal)`, trả đối tượng có `commit(sort, keep)`, `restore()`, `sizes()`.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. `REQUIRED` liệt kê các vùng `data-facets-*` phải có trong phản hồi; thiếu vùng nào thì tải lại cả trang. Các vùng này do section và bốn snippet `facet-*` in ra (bảng ở [main-collection-liquid.md](main-collection-liquid.md) mục 3).
- Module dựa vào hành vi của file KHÁC (mục 6). Đổi các file đó không báo lỗi ở đây.

## 1. Lấy và thay kết quả
```
commit(): buildUrl từ form ─► history.pushState ─► request()
request(): hủy request cũ ─► giữ chiều cao + aria-busy (thanh chạy) ─► fetch ?section_id= ─► DOMParser
render(): kiểm REQUIRED ─► số, nhãn, menu sắp xếp, form (tại chỗ), giá, chip, lưới ─► vùng live
```
| Quyết định | Được | Mất |
|---|---|---|
| Lấy HTML qua `section_id` (Section Rendering API), đọc bằng `DOMParser` | HTML luôn từ server; tài liệu parse ra không chạy script, không tải ảnh | Phải xóa `section_id` còn lặp trong link phản hồi |
| Request mới hủy request cũ | Kết quả cũ không đè kết quả mới (đo N5 đạt) | |
| Form lọc cập nhật TẠI CHỖ (ghép theo `data-filter`, `name=value`) | Ô đang focus vẫn là node cũ; vị trí cuộn, nhóm mở/đóng giữ nguyên | Code đối chiếu phức tạp hơn thay cả khối |
| Ô đang focus mà server `disabled`: hoãn tới khi rời ô | Giữ focus | Trang lệch server trong chốc lát |
| Script trong lưới mới (`product-card.js` khi trang mở ở 0 kết quả) được thêm vào `<head>` một lần | 0 request lúc tải | Phải tự làm vì script chèn bằng HTML không chạy |

`buildUrl` = URL hiện tại, bỏ `page`, `section_id` và mọi tên do form quản, rồi thêm giá trị form khác rỗng.

## 2. Trạng thái đang tải
| Cơ chế | Chi tiết |
|---|---|
| `aria-busy="true"` | Trên `[data-facets-results]` từ lúc xin tới khi vẽ xong hoặc hủy. CSS ở `facet-dialogs.liquid:179-192` vẽ **thanh chạy 2 px** ở mép trên vùng kết quả ([facet-dialogs-liquid.md](facet-dialogs-liquid.md) mục 4) |
| `--stf-main-collection-results-hold` | CSS đọc biến ở `facet-dialogs.liquid:170-177`. Giữ chiều cao cũ để phần dưới không bị kéo lên (CLS). Bảng lọc đang mở thì đo cả vùng; không thì đo theo nội dung. Lưới đang là dòng rỗng thì giữ ít nhất một màn hình. Nhả khi đóng bảng hoặc đổi cỡ lưới, không nhả trong lúc còn `aria-busy` |
| Link phân trang | Trong lúc chờ, trỏ về **trang 1** của bộ lọc mới |

- **Giữ chiều cao.** Được: CLS đạt ở các ca thường. Mất: còn khoảng trống tạm dưới lưới, tối đa một màn hình khi không có dialog mở.
- **Thanh chạy, không làm mờ kết quả** (lead 2026-12-24). Thẻ vẫn bấm được trong lúc chờ nên chữ trong đó vẫn phải đủ 4,5:1 (WCAG 1.4.3). Chữ phụ ở scheme 3 lúc nghỉ chỉ 4,63:1, nên `opacity` dưới 0,977 là trượt; mờ nhẹ đến mức đó thì mắt không thấy. Bản thử mờ 0,75 làm giá gạch còn 3,42:1 (a11y-auditor).

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| Làm mờ kết quả | Dễ thấy đang tải | Trượt tương phản, hoặc mờ quá ít để thấy | Không |
| Thanh chạy (chọn) | Mọi chữ giữ nguyên tương phản, bớt CSS | Khách đã cuộn quá mép trên lưới (bấm phân trang) không thấy thanh | Có |

- **Phân trang về trang 1** (lead 2026-12-24). Được: không ra trang rỗng. Mất: bấm "3" trong lúc chờ sẽ tới trang 1.

## 3. Đường lui
| Khi | Hành vi |
|---|---|
| Lần fetch bị từ chối | Thử lại **một lần** (Firefox hủy fetch ngay khi điều hướng bắt đầu) |
| Quá `FETCH_TIMEOUT_MS` = 10000 ms (chung hai lần thử) | Coi như lỗi |
| HTTP lỗi, hoặc HTML thiếu vùng | `download` trả chuỗi rỗng hoặc `render` ném lỗi |
| Lỗi, và `host.isLeaving` false | `location.replace(URL mới)`: khách vẫn tới đúng kết quả |
| Lỗi, và đang rời trang | Không làm gì |
| `pagehide` hoặc gỡ phần tử | Hủy request, bỏ `aria-busy` |

**Giới hạn (WebKit):** rời trang không qua link hay form (gõ địa chỉ, script gán `location`) trong lúc chờ vẫn có thể bị kéo về collection.

`render()` kiểm đủ vùng TRƯỚC lần ghi đầu tiên, nên phản hồi hỏng không để lại trang cập nhật một nửa.

## 4. Vùng live
Có hai vùng `role="status"`: `data-facets-status="page"` (ngoài trang) và `"drawer"` (trong bảng lọc, vì trang sau dialog modal bị `inert`). Module **chọn vùng lúc ghi chữ**, sau `ANNOUNCE_DELAY_MS` = 100 ms: bảng đang mở thì ghi "drawer", đóng thì ghi "page". Trước đó xóa cả hai để câu trùng lần trước vẫn được đọc lại. Chữ đọc là số sản phẩm (`data-facets-count`).

## 5. Focus
| Tình huống | Focus đi đâu |
|---|---|
| Ô lọc đang focus | Giữ nguyên node |
| Gỡ một chip | Chip cùng vị trí mới, hết thì chip trước, hết nữa thì vùng `data-facets-active` (nó có `tabindex="-1"`) |
| Thẻ sản phẩm đang focus bị thay | Cùng link (bỏ phần query của link `/products/`), rồi link cùng vị trí, rồi nút Filter |
| Đóng xem nhanh sau khi lưới đã bị thay | `restoreUsed()`: cùng cách trên, chỉ khi focus thật sự mất |
| "Clear all" ở dòng rỗng, kết quả mới không còn link đó | Nút Filter (`focusFilterButton()`) |

**Nhớ control đã bấm (`used`, `findUsed`).** Listener `click` và `close` gắn ở `document` (pha capture, gỡ theo `signal`), vì dialog của xem nhanh hay ngăn giỏ nằm ngoài vùng kết quả.
- `used`: link hoặc nút trong lưới mà khách bấm sau cùng. Bấm một control ngoài mọi dialog là việc mới, nên `findUsed` bị bỏ.
- `findUsed`: được đặt khi phản hồi gỡ mất `used` trong lúc dialog của nó đang mở hoặc đang tải.
- `stop()` (gỡ phần tử, `pagehide`) đặt cả hai về `null`.

`restoreUsed()` chạy sau **hai** `setTimeout` lồng nhau, để chủ của dialog trả focus trước. Dùng `click` (không phải `focusin`) vì WebKit không focus thứ được bấm chuột.

## 6. Phụ thuộc ngầm (đổi ở file kia là gãy, không báo lỗi)
| Dựa vào | Ở đâu |
|---|---|
| `overlay-dialog.js` trả focus đúng một task sau `close` | `restoreUsed()` chờ hai task |
| `quick-view.js` giữ `aria-busy` trên `a[data-quick-view]` tới khi dialog mở | `renderResults()` biết khách đang chờ dialog |
| Link trang trí trong thẻ sản phẩm có `tabindex="-1"` (`.product-card__zone`) | `RESULT_LINKS` loại chúng khỏi ứng viên focus |

## 7. Byte, vòng đời
| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 21.028 B | cây làm việc 2026-12-27, file xuống dòng CRLF |
| Gzip nguyên file | 6.900 B | node `zlib.gzipSync` mức 9, không minify, 2026-12-27 |
| Minified + gzip | 3.301 B | số cũ (đo trước bản file hiện tại, CHƯA đo lại); số của lead. Tự đo esbuild `--minify` + `gzip -9`: 3.314 B (khác công cụ nén) |
| Loader `collection-facets.js`, minified + gzip | 3.297 B | số cũ của lead, CHƯA đo lại |

`signal` abort: hủy request, hủy timer đọc, bỏ `aria-busy`, mọi listener gỡ theo `signal`.

## 8. Số đo CLS và giới hạn đã biết
Trang thật, Chromium, 2026-12-24 (functional-qa).

| Ca | 1440 | 375 |
|---|---|---|
| Cao nhất trong các ca thường | 0,0162 | 0,0728 |
| Đóng bảng sớm rồi cuộn tới chân lưới khi mạng chậm (`early-close*`, cuối trang) | **0,759** | **0,96** |

- Ca thứ hai được **chấp nhận** (lead). Được: không để khoảng trống dài hơn một màn hình. Mất: giật khi mạng chậm VÀ khách đã cuộn hết lưới.
- **Back/Forward giữa hai trạng thái đều rỗng:** CLS 0,15 (1440) và 0,26 (375), đo trên **trang giả lập**, chưa đo trang thật. Chấp nhận vì hiếm.
- **Task.04 đã chấm ĐẠT trên trang thật** (a11y-auditor, functional-qa, 2026-12-24): Chromium 1440 và 375, WebKit 1440; axe khi đang chờ 0 vi phạm ở 1440 và 375.
- **Chưa kiểm:** theme editor thật, Safari/iPhone thật, Firefox (ngoài ca rời trang), NVDA/VoiceOver, tương phản khi chờ ở scheme 2–4 trên trang thật. Ca `hang` và BFCache đạt ở bản trước, chưa đo lại sau bản cuối (phần đó không đổi).
- **Lighthouse của trang (T06):** Perf 93 mobile / 95 desktop, A11y 100, LCP 2778 / 1206 ms, CLS 0 / 0,0006 (2026-12-24, trung vị 5 lượt, theme dev qua proxy, `BLOCK=theme`); trước PRD-22: 93 / 95, 2768 / 1184 ms, tức trong nhiễu. LCP mobile còn trên 2,5 s, xử lý ở đợt refactor. Module này không tải lúc mở trang (0 request ở 10 lượt). Tick một ô khi CPU chậm 4 lần: tác vụ dài nhất 78–103 ms.

## 9. Tự kiểm tra khi sửa file này
Chạy từ `tools/`.
1. `node qa/collection-facets-states.cjs` (busy, live, chips, cls): PASS; CLS mỗi ca ≤ 0,1 trừ `early-close*` cuối trang.
2. `node qa/collection-facets-behaviour.cjs`: 0 FAIL.
3. Trễ phản hồi 1500 ms, tick 1 ô: `aria-busy="true"` tới khi thay xong; đúng 1 vùng live nhận chuỗi không rỗng.
4. Trả HTTP 500 cho request `section_id`: đúng 1 lần tải trang tới URL mới.
5. `theme check --path .`: 0 error.
6. Lọc ra 0 sản phẩm, bấm "Clear all" ở dòng rỗng: focus ở nút Filter.
7. Trong lúc chờ (bước 3): thanh 2 px ở mép trên lưới, chữ thẻ không đổi màu.

Cập nhật tài liệu này khi: đổi `REQUIRED`, `data-facets-*`, hạn 10 s, biến giữ chiều cao, hoặc một trong ba phụ thuộc ở mục 6.
