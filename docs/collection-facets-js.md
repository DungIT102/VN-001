# collection-facets.js — lý do, giải pháp, ưu nhược điểm

File: `assets/collection-facets.js`
Liên quan: [collection-facets-update-js.md](collection-facets-update-js.md) · [main-collection-liquid.md](main-collection-liquid.md) · [facet-buttons-liquid.md](facet-buttons-liquid.md) · [facet-dialogs-liquid.md](facet-dialogs-liquid.md) · [facet-filters-liquid.md](facet-filters-liquid.md) · [facet-sort-liquid.md](facet-sort-liquid.md) · [overlay-dialog-js.md](overlay-dialog-js.md) · [impact-map.md](impact-map.md) · `docs/plans/collection-facets-live.md`

Đây là **loader** của custom element `<collection-facets>` (PRD-22): script thường, `defer`, do `sections/main-collection.liquid:59` in ra. `/search` cũng sẽ dùng, đang ở nháp PRD-35. Viết tay. Nó giữ mọi listener, biến thao tác của khách thành trạng thái của form lọc, giữ thao tác khi module chưa nạp, lo thanh giá và đường lui. Việc lấy kết quả và vẽ lại nằm ở module nạp lười.

## 0. Trước khi sửa tay
- Nguồn sự thật: file thật. Selector `data-*` do năm file Liquid in ra: `main-collection`, `facet-buttons`, `facet-dialogs`, `facet-filters`, `facet-sort` (bảng ở [main-collection-liquid.md](main-collection-liquid.md) mục 3). Đổi bên Liquid mà quên ở đây **không báo lỗi**, chỉ mất chức năng.
- **Không có JS thì trang vẫn lọc được**: form GET và link sắp xếp là đường lui. Đừng làm gì khiến markup chỉ chạy khi có script.
- Script giả định mỗi trang có MỘT `<collection-facets>` (mục 6).

## 1. Vì sao tách loader và module
**Vấn đề.** Lọc không tải lại trang cần khá nhiều JS. Nạp hết lúc tải thì mọi lượt xem collection đều trả giá, kể cả khách không lọc.

**Giải pháp** (Biên bản 2026-12-23, "ok" phương án A; kế hoạch mục 6b). `collection-facets.js` nạp lúc tải (+1 request). `collection-facets-update.js` chỉ `import()` khi khách có ý định: rê chuột hoặc focus vào nút mở bảng, form, menu sắp xếp, chip.

```
main-collection.liquid ──<script defer>──► collection-facets.js (loader: listener, form state, thanh giá)
                                               │ import(data-update-src) khi có ý định
                                               ▼
                                   collection-facets-update.js ──fetch ?section_id=──► Shopify
```

| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| A (chọn): lọc tại chỗ, phần nặng nạp lười, form GET làm đường lui | Không tải lại trang; vẫn chạy khi JS hỏng | Thêm JS ở trang collection; phải kiểm focus, Back, mạng chậm | Có (người dùng chốt) |
| B: chỉ đổi giao diện, vẫn tải lại trang | Không thêm JS | Không đúng video mẫu | Không (Biên bản loại) |

**Thanh giá ở lại loader** (lead 2026-12-24). Được: thanh giá hiện ngay khi mở bảng, 0 request thêm. Mất: loader mang thêm khoảng 1 KB gzip và lệch `CLAUDE.md` §0.5 luật 1 (một việc mỗi file). Xét lại ở đợt refactor hoặc khi Lighthouse trượt vì loader.

## 2. Hợp đồng
| Mục | Giá trị |
|---|---|
| Thẻ | `collection-facets` (đăng ký có bảo vệ) |
| Thuộc tính trên gốc | `data-update-src` (URL module), `data-section-id` (module dùng) |
| `data-*` đọc trong cây | `data-facets-form`, `data-facets-sort`, `data-facets-active`, `data-facets-chip`, `data-facets-clear`, `data-facets-apply`, `data-facets-results`, `data-facets-range` (kèm `data-highest-price`, `data-currency`), `data-facets-thumb="min\|max"`, `data-columns` |
| Biến CSS ghi ra | `--stf-facet-filters-from`, `--stf-facet-filters-to` (%, trên `.facet-filters__range`) |
| Gọi module | `attach(this, signal)` |
| Module trả về | `commit(sort, keep)`, `restore()`, `sizes()` |
| Trạng thái module đọc và ghi | `renderedUrl` (URL mà markup đang hiển thị), `targetUrl` (URL vừa xin), `isPriceDirty`, `isLeaving`, `syncPrice()` |
| `api` | `undefined` chưa sẵn; `null` import lỗi; đối tượng khi đã sẵn |

Sự kiện nghe: trên phần tử `pointerover`, `focusin`, `change`, `click`, `submit`, `input`, `keydown`, `pointerdown`, `focusout`; trên `window` `popstate`, `pageshow`, `click`, `submit`, và `pointerup`/`pointercancel` trong lúc kéo. Không phát sự kiện tùy biến nào.

## 3. Giữ và phát lại thao tác
**Vấn đề.** Khách tick ô khi module còn đang tải thì thao tác bị mất.

**Giải pháp.** Mỗi thao tác được xếp vào `held` (`[ô, checked, value]` hoặc `[link]`). Module gắn xong thì `start()` áp lần lượt lên form rồi gọi `commit()` một lần.

| Tình huống | Xử lý |
|---|---|
| Khách dùng form trước khi loader chạy (bảng mở được không cần JS) | `holdEarlyActions()`: ô nào khác giá trị mặc định trong markup thì coi là của khách. Form có `autocomplete="off"` để trình duyệt không tự khôi phục giá trị cũ |
| `import()` treo | Hạn `IMPORT_TIMEOUT_MS` = 8000 ms, sau đó coi như lỗi |
| Giá đang gõ dở lúc phát lại | Không ghi đè ô đang gõ; gửi giá trị hoàn chỉnh cuối (`keep`) |
| Nút Show hoặc Enter gửi form native khi module chưa sẵn | Listener `submit` áp `held` vào form trước khi gửi |

`import(new URL(..., location.href))`: theme editor nạp asset từ tên miền khác, script thường không có URL gốc nên phải đưa URL đầy đủ.

## 4. Đường lui và `isLeaving`
| Khi | Hành vi |
|---|---|
| `import()` lỗi hoặc quá 8 s | `fallBack()`: áp thao tác đang giữ rồi `form.submit()` (hoặc `location.assign`); chỉ có Back/Forward thì `location.reload()` |
| Sau đó (`api === null`) | `send()` gửi form; link đi theo `href`; Enter theo mặc định trình duyệt |
| Request kết quả lỗi hoặc quá 10 s | Module tải lại trang tới đúng URL ([collection-facets-update-js.md](collection-facets-update-js.md) mục 3) |

**`isLeaving`.** WebKit từ chối mọi request từ lúc bắt đầu điều hướng tới `pagehide`. Nếu khách bấm vào sản phẩm khi đang chờ lọc, đường lui sẽ kéo khách về collection. Vì vậy loader nghe `click` và `submit` trên `window`; khi đó là cú bấm rời trang (`leavesPage()`), đặt `isLeaving = true` và không đường lui nào được điều hướng. Cờ được xóa khi khách lọc tiếp, đi Back/Forward hoặc trở lại từ BFCache.

Được: không nuốt cú bấm của khách (đo: Chromium, Firefox, WebKit đạt). Mất: chỉ nhận ra link và form; **rời trang bằng cách khác thì không nhận ra** (mục 6).

## 5. Lịch sử, giá, bảng lọc
- **`popstate` ở loader, không ở module** (câu 9 của task). Được: Back luôn đúng, kể cả sau khi tải lại trang. Mất: loader thêm ít byte. Đổi chỉ phần `#...` thì bỏ qua.
- **`pageshow` persisted** (BFCache): đồng bộ lại form theo URL, ghi trong `setTimeout` vì WebKit reset form `autocomplete="off"` ở task riêng.
- **Thanh giá:** hai range 0–100 không có `name`, chỉ đẩy giá trị vào hai ô số (ô số mới được gửi). Tay ở đầu mút = ô rỗng = không giới hạn. Được: luôn kéo chạm được hai đầu, không phụ thuộc bội số giá. Mất: giá lẻ phải gõ ô số. Kéo gửi 1 request khi thả; giữ phím mũi tên thì đợi `STEP_SETTLE_MS` = 600 ms.
- **Enter trong ô giá:** lọc, bảng vẫn mở (câu 5 của task).
- **Nút Show:** module sẵn thì đóng dialog. `overlay-dialog` trả focus về nút mở ở task sau `close`, nên `revealResults()` chạy trong `setTimeout` sau `close` (nếu cuộn trước, việc focus sẽ kéo trang lại).
- **Cỡ lưới:** server chỉ in `sizes` cho cỡ mặc định. Khách chọn cỡ khác thì loader gọi `api.sizes()` hoặc nạp module.

## 6. Giới hạn đã biết
| Giới hạn | Trạng thái |
|---|---|
| Hai section lọc trên một trang dùng chung URL | **Không hỗ trợ** (lead giữ là giới hạn; chưa thử) |
| WebKit: rời trang bằng gõ địa chỉ hoặc script gán `location` lúc đang chờ có thể bị kéo về collection | Đã biết, không sửa |
| URL có `filter.v.availability=0` mất tham số ở lần lọc kế (form chỉ có ô "In stock") | Đã biết |

## 7. Vòng đời và dọn dẹp
`connectedCallback` tạo `AbortController`, mọi listener gắn `signal`. `disconnectedCallback`: `abort()`, hủy `stepTimer`, `redrawTimer`, listener kéo (`drag`). Phần tử được gắn sau khi trang đã tải (editor) thì tự `syncSize()` vì không còn `pageshow`.

## 8. Byte
| Số đo | Giá trị | Điều kiện |
|---|---|---|
| Raw | 21.779 B | cây làm việc 2026-12-27, file xuống dòng CRLF |
| Gzip nguyên file | 6.480 B | node `zlib.gzipSync` mức 9, không minify, 2026-12-27 |
| Gzip theo sổ task | 3.297 B | ghi ở `docs/tasks/collection-facets-live.md` sau Task 03; số cũ, lượt 2026-12-27 CHƯA đo lại bản minify |

Kế hoạch ước loader khoảng 0,6 KB gzip; thực tế lớn hơn nhiều. Không có trần byte JS (`CLAUDE.md` §1).

## 9. Chưa kiểm
Theme editor thật (nợ kiểm K1), Safari/iPhone thật (kéo thanh giá bằng chạm; lọc, sang sản phẩm, Back qua BFCache), trình đọc màn hình (NVDA/VoiceOver), Firefox trên trang thật (mới đo riêng ca rời trang), tốc độ trang (Lighthouse T06 chưa đo).

## 10. Tự kiểm tra khi sửa file này
Chạy từ `tools/`, theme dev đang chạy (cú pháp đầy đủ ở `tools/qa/README.md`).
1. Tải `/collections/all`, chờ 5 s không chạm: đúng 1 request `collection-facets.js`, 0 `collection-facets-update.js`. Rê vào nút Filter: thêm đúng 1.
2. `node qa/collection-facets-behaviour.cjs` (history, race, fallback, zero, focus): 0 FAIL.
3. `node qa/collection-facets-price.cjs`: kéo 10 bước = 0 request khi kéo, 1 khi thả.
4. `node qa/leave-while-loading.cjs --browser firefox` và `--browser webkit`: PASS (đang chờ lọc mà bấm sản phẩm thì tới sản phẩm).
5. Chặn `collection-facets-update.js`, tick 1 ô: đúng 1 lần tải trang, URL có tham số lọc.
6. `theme check --path .`: 0 error.

Cập nhật tài liệu này khi: đổi tên `data-facets-*`, đổi giao diện loader và module, đổi hạn 8 s hoặc đường lui, hoặc tách thanh giá ra file riêng.

## Câu hỏi mở
- Gzip minify hiện tại của file sau Task 04 chưa đo lại (lead chạy `tools/qa/js-size.cjs`).
