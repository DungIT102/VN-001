# footer-accordion.js — lý do, giải pháp, ưu nhược điểm

File: `assets/footer-accordion.js`
Liên quan: [site-footer-liquid.md](site-footer-liquid.md) · [impact-map.md](impact-map.md) · [base-css.md](base-css.md) · kế hoạch `docs/plans/site-footer.md` · task `docs/tasks/site-footer.md` · báo cáo `docs/reports/site-footer-t03-pr.md`, `docs/reports/site-footer-t06/summary.md`

Custom element `<footer-accordion>` (PRD-12b, Task.03). Nó bọc một `<details>` chứa danh sách link của footer. Ở màn hẹp (dưới 48em) `<details>` là accordion bình thường do trình duyệt lo. Từ 48em trở lên JS giữ `<details>` luôn mở và chặn việc đóng. Viết tay, không phụ thuộc thư viện, không phát hay nhận sự kiện tùy biến. Chỉ `sections/site-footer.liquid` nạp nó.

```
sections/site-footer.liquid ── sf_has_accordion ──▶ <script src=footer-accordion.js defer>
        │                                                        │ customElements.define('footer-accordion')
        └─ <footer-accordion><details><summary><h2>…</h2></summary><ul>…</ul></details></footer-accordion>
                                      ▲ matchMedia('(min-width: 48em)') ── CSS cùng breakpoint (site-footer {% stylesheet %})
```

## 0. Tóm tắt
| Mục | Giá trị |
|---|---|
| Thẻ | `footer-accordion` |
| Thuộc tính `data-*` | Không có. Đọc DOM con: `details`, `summary` đầu tiên |
| Sự kiện phát | Không |
| Sự kiện nhận | `click` trên `summary`; `change` của `matchMedia('(min-width: 48em)')` |
| Nạp | `<script src="{{ 'footer-accordion.js' | asset_url }}" defer>` do section in, CHỈ khi có block Links thu gọn |
| Byte | raw **1135 B** · min **679 B** · gzip **385 B** (T03-P1; ngân sách ≤ 0,5 KB gzip) |
| Tổng JS theme | 12378 B gzip = **12,09 KB** (trần 12,49 KB; trần toàn theme 16 KB) |

## 0.1 Trước khi sửa tay
- Nguồn sự thật: code file, rồi Biên bản T03 ("Chọn A", 2026-12-07). Không có generator, không build; file đưa lên nguyên bản (không minify trong repo, CLAUDE.md §6). Số min/gzip ở trên đo bằng công cụ QA, không phải file trong repo.
- **Ngưỡng `48em` nằm ở HAI nơi** và phải khớp: chuỗi `matchMedia` trong JS và `@media (min-width: 48em)` trong `{% stylesheet %}` của site-footer. Đổi một nơi thì ở khoảng giữa hai ngưỡng danh sách bị ẩn hoặc chevron hiện sai; không có lỗi báo.
- **Tên class `site-footer__details`/`__summary` không có trong JS** (JS dùng tag `details`/`summary`). Nhưng markup đổi sang không dùng `<details>`/`<summary>` thì JS im lặng thoát (`return`).

## 1. Quyết định

### 1.1 JS chỉ đồng bộ `open` và `tabindex`; danh sách hiện bằng CSS
**Vấn đề.** `<details>` đóng thì danh sách link không vào cây truy cập (accessibility tree), kể cả khi CSS ép hiện nó (a11y-auditor 2026-12-06, ghi trong task). Ở desktop danh sách phải mở sẵn và `<summary>` không được trở thành một nút Tab vô nghĩa.
**Giải pháp** (Biên bản 2026-12-07, người dùng "Chọn A"; G2a lead: "desktop hiện danh sách bằng CSS, JS chỉ đồng bộ `open`"):
```js
if (isDesktop) {
  details.open = true;
  summary.tabIndex = -1;
} else {
  summary.removeAttribute('tabindex');
  if (wasDesktop) details.open = false;
}
```
(trích `assets/footer-accordion.js`). Cộng với `click` bị `preventDefault()` khi `isDesktop`. CSS từ 48em ẩn chevron, bỏ `min-block-size` và `cursor` của summary, ép `::details-content` hiện.
**Ưu điểm.** `axe` sạch; `expanded=true` khớp danh sách đang hiện; 0 byte CSS thêm; 0 rủi ro CLS (không thay phần tử); không mở lại markup.
**Nhược điểm.** Trình đọc màn hình duyệt bằng con trỏ ảo nghe "nút, đã mở" nhưng không thao tác được ở desktop; xác nhận ở NVDA/VoiceOver (**CHỜ NGƯỜI**, T07-A3).
**Cách khác đã cân nhắc** (chép từ Biên bản; bảng Được/Mất giống [site-footer-liquid.md](site-footer-liquid.md) mục 1.3):
| Lựa chọn | Được | Mất | Hợp bối cảnh? |
|---|---|---|---|
| **A: summary là nút, `tabindex=-1`, `open` ở desktop** (chọn) | axe sạch, 0 B CSS thêm, 0 CLS | Con trỏ ảo nghe "nút, đã mở" | Có (người dùng chốt) |
| B: `role="generic"` trên summary | — | Trình duyệt bỏ qua `role`, hoặc axe báo `aria-roles` | Đã loại |
| C1: in sẵn `<h2>` cho desktop, CSS ẩn/hiện | Hết "nút, đã mở" | (Biên bản: dự phòng nếu NVDA/VoiceOver phiền) | Chưa làm |
| C2: JS thay phần tử | — | Rủi ro CLS ở `/cart` | Đã loại |
| `inert` trên summary | — | Mất `<h2>` khỏi cây truy cập | Đã loại |

### 1.2 Mobile lúc tải: không đụng `open`
Lúc tải ở mobile `isDesktop` ban đầu là `null` và `wasDesktop` falsy nên JS không đặt `open = false`: trạng thái ban đầu của `<details>` (đóng, vì markup không in `open`) giữ nguyên (P2 chấp nhận, chủ ý). Chỉ khi đã từng ở desktop rồi thu nhỏ xuống mobile mới đóng lại.

## 2. Thuộc tính, sự kiện, DOM
| Mục | Giá trị |
|---|---|
| Thẻ gốc | `<footer-accordion class="site-footer__accordion">` |
| Đọc | `this.querySelector('details')`, `this.querySelector('summary')`; thiếu một trong hai thì `return` sớm |
| Ghi | `details.open`; `summary.tabIndex` (-1 hoặc gỡ thuộc tính) |
| `click` (summary) | Ở desktop `event.preventDefault()`: bấm chuột, Enter, Space đều không đóng được. Ở mobile để nguyên |
| `change` (media) | Gọi `apply()`; `apply` bỏ qua nếu `media.matches === isDesktop` (không đổi) |
| Phát sự kiện | Không |

## 3. Vòng đời và dọn dẹp
| Bước | Việc |
|---|---|
| `connectedCallback` | Tạo `this.abortController = new AbortController()`; đăng ký `click` và `change` kèm `{ signal }`; gọi `apply()` một lần |
| `disconnectedCallback` | `this.abortController?.abort()` gỡ cả hai listener |
| Đăng ký | `if (!customElements.get('footer-accordion')) customElements.define(…)` để hai thẻ script (hai section thu gọn cùng trang) không báo lỗi đăng ký lại |
**Trong theme editor / Section Rendering API.** Section tải lại: phần tử cũ bị gỡ (abort), phần tử mới `connectedCallback` lại. Đo T03-N1 (Section Rendering ×5): listener sống = 4/4, tổng `add` 24, bản gỡ đã abort; 0 lỗi console theme (Chromium + Firefox). **Chưa kiểm:** editor thật, WebKit, cảm ứng (mốc template).
**Bẫy.** `disconnectedCallback` dùng `?.` vì `connectedCallback` có thể chưa chạy xong; nếu gỡ phần tử trước khi `connectedCallback` chạy thì không lỗi.

## 4. Hành vi theo khổ
| Khổ | `open` | summary | Click |
|---|---|---|---|
| ≥ 48em (1440) | Luôn true | `tabindex=-1` (Tab 0/150 lần dừng; 1 phần tử `tabindex=-1` trong `keyboard.json`) | Bị chặn |
| < 48em (375) | Theo người dùng; mặc định đóng | Không `tabindex` | Bình thường |
| Resize 1440 → 375 | true → false | gỡ `tabindex` | — |
| Resize 375 → 1440 | → true | `tabindex=-1` | — |
**Bẫy: trạng thái người dùng bị mất khi resize.** Mở accordion ở 375 rồi xoay ngang lên ≥ 48em: JS đặt `open = true`; quay lại < 48em: đóng hết, kể cả nhóm người dùng đã mở. Không ghi nhận là lỗi; chưa có yêu cầu giữ trạng thái.
**Khi JS không chạy:** CSS vẫn ép `::details-content` hiện danh sách ở ≥ 48em, nhưng `<details>` vẫn đóng nên danh sách có thể không vào cây truy cập (lý do tồn tại JS). Mức hỗ trợ `::details-content` của từng trình duyệt: chưa xác minh.

## 5. Khả năng truy cập
| Hạng mục | Kết quả |
|---|---|
| Desktop 1440 | summary Tab 0 lần; AX `expanded=true` ×4 khớp danh sách; 3 `<h2>` còn trong cây AX (T03-A1) |
| Mobile 375 | `expanded=false`; Enter/Space cập nhật; 0 bẫy focus (T03-A1) |
| Chuột/phím | Enter, Space mở/đóng đúng ở 375 (T03-N1, 2 accordion độc lập) |
| axe | `.site-footer` chỉ báo `landmark-unique` có sẵn của fixture (T03); 0 vi phạm ở 24 tổ hợp T07 |
| NVDA/VoiceOver | **CHỜ NGƯỜI** (T07-A3) |

## 6. Hiệu năng
| Hạng mục | Ngân sách | Số đo |
|---|---|---|
| JS | ≤ 512 B gzip | **385 B** gzip (679 B min) |
| Request | 1 khi có accordion | 1 ở `/` và `/cart` (375, cache tắt); "0 khi không thu gọn" chỉ đọc code |
| Long task (CPU ×4) | 0 | 0/9 lần tải, 0/18 chu kỳ resize 375↔1440; `connectedCallback` 0,2–0,5 ms (`tools/qa/site-footer-longtask.cjs`) |
| Đọc layout | không xen kẽ đọc-ghi | `matchMedia` + `open`/`tabIndex`, 0 đo layout |

## 7. Phạm vi ảnh hưởng
Chỉ `sections/site-footer.liquid` (thẻ `<script defer>` và markup). Không có asset khác phụ thuộc. Đổi tên thẻ hoặc breakpoint: sửa cả JS, markup, CSS của site-footer. Chi tiết [impact-map.md](impact-map.md).

## 8. Tự kiểm tra / Checklist khi sửa file này
1. `shopify theme check --path .` → 0 error.
2. `wc -c assets/footer-accordion.js` ≈ 1135 B; min ≈ 679 B, gzip ≈ 385 B (≤ 512 B); tổng JS theme gzip ≤ 12,49 KB.
3. 1440: mọi `details` có `open`, 0 lần Tab dừng ở summary trên 150 lần Tab (Chromium + Firefox); AX `expanded=true`.
4. 375: `details` đóng; Enter/Space mở/đóng; hai accordion độc lập.
5. Resize 1440 → 375 → 1440: 375 đóng, 1440 mở lại, `tabindex=-1` bật/tắt đúng.
6. Section Rendering API 5 lần: listener sống = số phần tử hiện có (4/4); không lỗi console.
7. Trang không có block Links thu gọn: 0 request `footer-accordion.js`.
8. Long task do file này = 0 (CPU ×4).

## Câu hỏi mở
1. **Người dùng:** NVDA/VoiceOver có phiền "nút, đã mở" ở desktop không? Nếu có, chuyển sang C1 (Biên bản).
2. **Chủ dự án:** có muốn giữ trạng thái đóng/mở của người dùng khi resize không (hiện mất).
3. **Chưa xác minh:** hỗ trợ `::details-content` ở các trình duyệt (WebKit chưa kiểm).

Cập nhật tài liệu này khi: đổi breakpoint `48em`, đổi tên thẻ `footer-accordion`, đổi markup `<details>`/`<summary>` của block Links, chuyển sang phương án C1, hoặc đổi byte (raw, min, gzip) hay ngân sách JS.

**FIX-29.** Class nằm trong khối `if (!customElements.get(…))`: trang có hai footer in script hai lần, class ở cấp cao nhất sẽ ném SyntaxError ở lần hai. Kiểm: `tools/qa/script-redeclare.cjs`.
