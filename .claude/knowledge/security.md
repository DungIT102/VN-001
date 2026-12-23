# Bảo mật front end cho theme (tri thức cho `security-engineer`; builder và reviewer tra khi cần)

> Nguồn: shopify.dev (URL ở mục 8, tra 2026-12-23), code dự án. Phần lớn tài liệu bảo mật của Shopify viết cho APP; nguyên tắc escape áp dụng cho theme vì cùng chạy trên storefront. Điều nào sai với thực tế thì sửa đúng dòng đó và ghi ngày.

## 1. Theme chịu trách nhiệm tới đâu
| Theme kiểm soát | Shopify hoặc merchant kiểm soát |
|---|---|
| Escape mọi giá trị in ra; cách JS chèn HTML; link, iframe, script theme tự thêm; dữ liệu lưu trong trình duyệt | Checkout, đăng nhập, cookie phiên, header HTTP và CSP, chống DDoS, CAPTCHA, app bên thứ ba |

- Theme không đặt được header HTTP. CSP của Shopify khá thoáng để app và theme chạy được, và không chặn markup do chính theme in ra: coi nó là lưới đỡ, không phải biện pháp chính.
- Hậu quả nặng nhất ở theme: script lạ chạy trên trang bán hàng đọc được thứ khách nhập, đổi nội dung, dẫn khách sang trang giả.

## 2. Ai ghi được dữ liệu (nguồn)
| Nguồn | Ai ghi được | Tin tới đâu |
|---|---|---|
| Tham số URL, `search.terms`, `predictive_search.terms`, hash | Bất kỳ ai gửi link cho nạn nhân | Không tin |
| `item.properties`, `cart.note`, `cart.attributes`, mã giảm giá | Khách; người lạ qua link thêm vào giỏ | Không tin |
| Bình luận blog, form liên hệ in lại sau khi lỗi (`form.*`) | Bất kỳ ai | Không tin |
| `localStorage`, `sessionStorage`, `postMessage` | Script khác cùng trang; `postMessage` thì mọi trang | Không tin; kiểm kiểu, và `origin` với message |
| Metafield, metaobject | Merchant, nhân viên, mọi app có quyền | Thấp: app khác ghi đè được không gian tên chung |
| Tên sản phẩm, biến thể, bộ sưu tập, menu | Nhân viên, app nhập hàng | Escape như chữ |
| Mô tả sản phẩm, bài viết, setting `html`/`liquid` | Merchant cố ý viết HTML | Được in HTML theo thiết kế; không chuyển sang đích khác |
| Setting `richtext`/`inline_richtext` | Merchant gõ, HOẶC metafield nối trong editor (SEC-05, 2026-12-23) | Thấp như metafield: Shopify không escape giá trị nối vào, Liquid không phân biệt được hai nguồn |
| HTML trả về từ Section Rendering cùng domain | Theme | Tin như chính Liquid đã render ra nó |

## 3. Đích và cách in đúng
| Đích | Dùng | Sai thường gặp |
|---|---|---|
| Chữ HTML, thuộc tính có nháy | `escape` một lần (`escape_once` khi đầu vào đã escape); `t` tự escape biến với khóa không đuôi `_html` | Thuộc tính không nháy; escape hai lần; khóa `_html` nhận biến chưa escape |
| Trong `<script>` | `json`, không thêm nháy quanh | `escape` trong `<script>` không chặn được |
| Tham số URL | `url_encode` | Nối chuỗi thô |
| Cả một URL do người khác nhập | Danh sách cho phép: đường dẫn bắt đầu bằng một dấu `/` (không phải `//` hay `/\`), hoặc `https://` + host biết trước | Chỉ chặn `javascript:`; dùng `contains` thay cho so phần đầu; `escape` không vô hiệu `javascript:` |
| `{% style %}`, thuộc tính `style` | Chỉ số, màu, lựa chọn từ schema | In setting chữ tự do hoặc metafield vào CSS: không filter nào làm nó an toàn |
| Rich text metafield | `metafield_tag` | In `.value` thô |
| Setting `richtext`/`inline_richtext`, chỉ trong nội dung phần tử | `{% render 'safe-rich-text', content: x %}`, thêm `inline: true` khi nằm trong tiêu đề hay `<p>` | In thô `{{ x }}` |
| JS: chữ | `textContent`, `setAttribute` với thuộc tính cố định | `innerHTML`, `insertAdjacentHTML`, `outerHTML`, `document.write` |
| JS: khối HTML từ máy chủ | `fetch` cùng origin → `DOMParser` → chuyển node | `DOMParser` chỉ trơ khi còn nằm ngoài trang: `onerror` và link `javascript:` sống lại khi node vào trang, nên Liquid phía sau vẫn phải escape đúng |
| JS: URL, `import()`, `location` | `new URL(giá trị, location.href)` rồi so `origin` | Lấy URL từ tham số trang; `import()` URL ghép từ dữ liệu |
| JS: chạy chuỗi như code | Không bao giờ | `eval`, `new Function`, `setTimeout('…')` |

## 4. Checklist rà
1. **Liquid:** mọi output có dữ liệu ở mục 2: filter đúng ngữ cảnh? Mọi `data-*` mà JS đọc lại rồi chèn vào HTML hoặc URL?
2. **JS:** Grep `innerHTML|outerHTML|insertAdjacentHTML|document.write|eval\(|new Function|srcdoc|import\(|location\.(assign|href|replace)|window.open|postMessage|DOMParser`. Với mỗi chỗ: giá trị từ đâu tới?
3. **Link:** `target="_blank"` có `rel="noopener"`; link do người khác nhập qua danh sách cho phép; không chuyển hướng theo tham số URL (`return_to`, `checkout_url`).
4. **Iframe và nhúng:** chỉ từ host cần thiết, có `title`, `allow` hẹp; nội dung nhúng do merchant dán giữ nguyên quyền của họ.
5. **Script ngoài:** không host ngoài (CLAUDE §7). Không sửa, không parse `content_for_header`: CAPTCHA và script nền tảng nằm ở đó.
6. **Form:** dùng thẻ `form` của Liquid để có đủ `form_type`, `action`; form tự dựng hoặc thêm vào trang bằng JS phải còn được CAPTCHA nhận; lỗi in lại không kèm dữ liệu thô.
7. **Trình duyệt lưu gì:** không email, tên, địa chỉ, token trong `localStorage`; kiểm kiểu khi đọc ra; hỏng thì bỏ qua, không làm vỡ trang.
8. **Prototype, DOM:** không gộp object từ JSON lạ vào cấu hình; `id`/`name` lấy từ dữ liệu có thể che biến toàn cục (DOM clobbering) khi JS đọc `window.x`.
9. **Che lấp giao diện:** lớp phủ của theme không nhận nội dung lạ; HTML merchant nhập trong mô tả không phủ được nút mua ngoài ý muốn (góp ý, không phải lỗ hổng).
10. **Repo:** không mật khẩu, token, URL có token trong file được commit; `tools/` và script kiểm không vào theme.
11. **Phụ thuộc dev:** `npm audit --prefix tools` chỉ để tham khảo, không ảnh hưởng khách.

## 5. Mẫu thử vô hại
Chỉ đặt cờ, không gửi đi đâu. Sau khi tải trang, đọc `window.__sec` và đếm `[data-sec]`: cả hai phải rỗng.
- Chữ/thuộc tính: `"><img src=x onerror="window.__sec=1" data-sec>` · `' onfocus='window.__sec=1`
- Trong script/JSON: `</script><script>window.__sec=1</script>`
- URL: `javascript:window.__sec=1` · `//example.invalid/uploads/x` · `/\example.invalid` · `https://cdn.shopify.com.example.invalid/x`
- Escape hai lần: `A&B <3 "quoted" Đặng` phải hiện đúng từng ký tự.
- Đi qua mọi đường render: trang tải thường, Section Rendering (JS cập nhật), vùng `aria-live`, thuộc tính `title`/`aria-label`.

## 6. Mức
| Mức | Khi nào |
|---|---|
| P0 | Người lạ chạy được script trên trang của khách khác chỉ bằng link hoặc nội dung công khai; lộ bí mật hay dữ liệu cá nhân |
| P1 | Script hoặc link lạ cần thêm một bước của nạn nhân hoặc một app xấu; chuyển hướng mở; form mất CAPTCHA |
| P2 | Chỉ tự hại mình, hoặc chỉ merchant đủ quyền mới làm được; thiếu một lớp gia cố |

Merchant sửa được code theme thì không cần XSS qua setting: đừng chấm P0/P1 cho setting chỉ quản trị viên ghi. Metafield thì khác, vì app ghi được.

## 7. Tiêu chí cuối (cổng của đợt refactor)
- S1: 0 phát hiện P0, P1 còn mở. S2: mọi mẫu ở mục 5 trên mọi nguồn "Không tin" ra `window.__sec` rỗng, ở cả tải thường và Section Rendering. S3: 0 `eval`/`new Function`/`document.write`; mỗi `innerHTML` còn lại có lý do ghi cạnh code. S4: 0 host script ngoài. S5: dữ liệu bình thường không bị escape hai lần. S6: A11y, Performance, LCP không kém mốc sau khi gia cố.

## 8. Đã biết ở dự án và nguồn
- 2026-12-23, security-pass-1 đã rà giỏ hàng, tìm kiếm, mô tả sản phẩm: kết quả ở `docs/security-audit.md` (thay dòng "Chưa rà" bên dưới cho ba nhóm đó).
- 2026-12-23, đã thử: người lạ đặt được `item.properties` bằng link `/cart/add?id=…&properties[k]=v` và permalink `?properties=…&storefront=true`. `theme dev` chặn 403 request khác site nên không kết luận được cho storefront thật.
- 2026-12-23, đã thử: chèn chuỗi có dấu nháy vào HTML của merchant (`split`/`replace` theo `<img`, `<iframe`, `<table`) biến markup nằm trong thuộc tính thành thẻ chạy được.
- 2026-12-23, `cart-line-item`: link file khách tải lên chỉ nhận `https://cdn.shopify.com/` hoặc `/uploads/`, còn lại in chữ. Storefront tự thêm `http://` vào giá trị gõ tay có `/uploads/` khi in HTML; `/cart.js` giữ nguyên.
- Chưa rà (Grep nhanh 2026-12-23, KHÔNG phải kết luận): JS không có `innerHTML`, `eval`, `document.write`; có 6 file dùng `DOMParser` (`cart-drawer-update`, `main-product`, `product-recommendations`, `quick-view`, `recently-viewed`, `search-drawer-results`); nhiều `import()` lấy URL từ `data-*`; `product-card.js` gán `href` từ `data-swatch-url`; `recently-viewed` ghép URL từ id trong `localStorage`; `snippets/rich-text.liquid` xử lý HTML mô tả bằng chuỗi.
- Escape theo ngữ cảnh: https://shopify.dev/docs/apps/build/security/storefront/escape-every-value-for-its-context
- In nội dung lạ dưới dạng chữ, vai trò CSP: https://shopify.dev/docs/apps/build/security/app-server/render-untrusted-content-as-text
- XSS qua metafield dùng chung: https://shopify.dev/docs/apps/build/security/app-security-checks/theme-extension-xss
- CAPTCHA trong theme: https://shopify.dev/docs/storefronts/themes/trust-security/captcha
- Yêu cầu Theme Store (`content_for_header`): https://shopify.dev/docs/storefronts/themes/store/requirements
