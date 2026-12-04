# Crawl catalog cầu lông ShopVNB

## Goal

Lấy toàn bộ sản phẩm cầu lông có thể tìm thấy qua sitemap và danh mục công khai ShopVNB, xuất dữ liệu có nguồn gốc để duyệt, rồi nhập các bản ghi đã duyệt vào NexCart. Giữ nguyên 12 mẫu Yonex đã nhập và ảnh thật đang hiển thị.

## Scope

- Vợt, giày, quần áo, quả cầu, cước và quấn cán, túi, balo, phụ kiện và thiết bị được VNB phân loại cho cầu lông.
- Thu thập mã sản phẩm nguồn, URL chuẩn, tên, hãng, đường dẫn danh mục, giá VND tại thời điểm đọc, trạng thái bán nguồn, thông số, biến thể công khai xác định được, URL ảnh, thời điểm đọc và kết quả xác minh. Bản ghi xuất giữ cả trường nguồn và trường chuẩn hóa.
- Tennis, pickleball, running, tin tức, cửa hàng, đánh giá và dữ liệu tài khoản nằm ngoài phạm vi. Mặt hàng dùng chung được nhận nếu trang nguồn có bằng chứng thuộc danh mục cầu lông. Mặt hàng chưa xác định được đưa vào hàng duyệt.
- Bản đầu là CLI chạy theo đợt. Lịch đồng bộ, giao diện duyệt, tải gallery về MinIO và thay đổi bố cục storefront thuộc phạm vi riêng.

### Ràng buộc chung

- Chỉ đọc URL HTTPS công khai được `robots.txt` cho phép trên host ShopVNB. Chỉ theo chuyển hướng trong danh sách host được phép và kiểm tra lại URL đích.
- Giai đoạn crawl và duyệt xuất file ngoài DB catalog. Lệnh ghi chỉ nhận manifest đã duyệt và đích DB được chỉ định.
- SKU nguồn ổn định nhận dạng sản phẩm. Mười hai mẫu seed hiện có và các bản ghi NexCart đã tồn tại được giữ nguyên.
- Tồn kho NexCart khởi tạo bằng 0 cho SKU mới. Giá và tình trạng bán ở VNB là dữ liệu tham khảo, phục vụ lần duyệt.

### Nguồn đã kiểm tra

Ngày 03/12/2026, sitemap chính có 213 sitemap con sản phẩm. Sitemap danh mục có 548 URL cho nhiều môn, gồm cả trang nhóm theo hãng. Hai số này mô tả cấu trúc nguồn. Tổng số sản phẩm cầu lông duy nhất được xác định sau khi lập danh sách và phân loại. Mẫu 12 vợt xác nhận giá bán và giá so sánh có thể xuất hiện cùng trang, trạng thái hàng có thể thiếu và ảnh thật được phục vụ từ CDN VNB. [Sitemap chính](https://shopvnb.com/sitemaps.xml) · [Sitemap danh mục](https://shopvnb.com/sitemap/danh-muc.xml) · [robots.txt](https://shopvnb.com/robots.txt) · [Yonex GR303](https://shopvnb.com/vot-cau-long-yonex-gr303.html)

## Behavior

1. `discover` lập danh sách từ nhóm sitemap sản phẩm. Sitemap danh mục và liên kết từ danh mục cầu lông cung cấp ngữ cảnh phân loại và URL bổ sung nếu công khai. URL được chuẩn hóa và khử trùng. Dùng danh mục gốc, breadcrumb và đường dẫn sản phẩm đã đối chiếu để phân loại. URL mơ hồ được đọc khi được phép rồi xếp vào một trong ba nhóm cầu lông, ngoài phạm vi hoặc cần duyệt. Tên và slug chỉ là tín hiệu hỗ trợ.
2. `crawl` chạy một yêu cầu tại một thời điểm, giãn tối thiểu 1,5 giây giữa các yêu cầu cùng host. Ghi checkpoint theo URL chuẩn, thời điểm tải và trạng thái để tiếp tục sau khi ngắt. Với `429`, tôn trọng `Retry-After` và giới hạn lần thử. Với `403`, dừng host và xuất các URL còn dở. `404/410` được ghi nguồn đã mất. Lỗi mạng hoặc `5xx` thử lại tối đa ba lần với khoảng chờ tăng dần rồi ghi báo cáo. Crawler đọc HTML công khai, ưu tiên schema/microdata, canonical, breadcrumb và bảng thông số. Khu vực Ajax, quản trị, đăng nhập và các đường dẫn bị robots chặn được loại ở bước phát hiện và khi chuyển hướng.
3. `validate` đối soát theo ID sản phẩm VNB và URL chuẩn. Giữ hãng, danh mục và thông số chưa ánh xạ trong dữ liệu xuất. Ánh xạ hãng và danh mục về slug chuẩn NexCart bằng bảng ánh xạ có thể duyệt, tái sử dụng sáu nhóm cầu lông hiện có. Loại trang con theo kiểu thương hiệu khỏi taxonomy NexCart. Khi một sản phẩm xuất hiện ở nhiều danh mục, manifest chọn một danh mục NexCart và giữ mọi đường dẫn có bằng chứng trong nguồn.
4. Manifest duyệt chốt tên, mô tả tiếng Việt viết lại từ thông số, giá bán NexCart, thông số dùng trên storefront, ảnh CDN VNB đúng mẫu, dữ liệu giao hàng và biến thể có bằng chứng. Giữ giá bán nguồn, giá so sánh và thời điểm đọc ở các trường tách biệt. Giá thiếu, giá theo khoảng chưa gắn với SKU, dữ liệu giao hàng thiếu và ảnh thiếu được báo để bổ sung hoặc giữ tại staging. Chỉ áp dụng mức giá được duyệt, mặc định NexCart không tạo khuyến mãi từ chênh lệch giá VNB.
5. Khi có SKU hoặc ID biến thể công khai, dùng nó làm khóa và nhập các tổ hợp xác nhận được. Một mẫu thực sự chỉ có một cấu hình có thể dùng một biến thể mặc định đã duyệt. Các màu, size và hạng cân chưa đủ bằng chứng ở lại staging. Dùng tên biến thể có nghĩa với bộ chọn hiện tại. Các URL gallery công khai được lưu trong manifest để đối chiếu. Storefront dùng ảnh chính và ảnh từng biến thể xác định được từ CDN đã cho phép. Lưu nguồn ảnh và URL gốc để truy vết. Điều khoản VNB được đối chiếu trước khi mở rộng sử dụng ảnh; mô tả nhập là nội dung viết lại. [Điều khoản VNB](https://shopvnb.com/dieu-khoan-su-dung.html)
6. `import --dry-run` báo bản ghi sẽ tạo, bản ghi khớp, xung đột, hạng mục cần bổ sung và 12 ID mẫu được giữ lại. `import --apply` yêu cầu manifest đã duyệt đúng hash và đích DB rõ ràng. Dùng namespace `SVNB-<sourceProductId>` và SKU biến thể ổn định. Tạo product, specs, variants, liên kết shop và inventory số lượng 0 trong một transaction cho mỗi lô. Ghi nhật ký ID vừa tạo và đối soát bằng SKU khi tiếp tục sau lỗi. Chạy lại bỏ qua bản ghi đã nhận diện khớp. Bản ghi trùng slug, SKU hoặc nội dung không đủ để xác nhận cùng sản phẩm cần duyệt. Các hàng đã xóa mềm vẫn tham gia đối soát khóa.
7. Chạy thử 60 sản phẩm phân bố theo nhóm cầu lông có dữ liệu, có mẫu nhiều biến thể và URL ngoài phạm vi. Sau đó crawl toàn bộ vào staging, tổng hợp tỷ lệ thiếu và đối soát trước khi diễn tập import trên DB thử nghiệm. Kiểm tra danh mục, tìm kiếm, lọc giá, ảnh, tồn kho và trang chủ ở kích thước crawl thật. Sau khi duyệt manifest, nhập DB đích theo lô và dừng ở lô lỗi. Lưu bản sao trước đợt nhập và báo cáo các ID mới để cô lập chính xác nếu phải xử lý sự cố.

## Edge cases

| Tình huống | Xử lý |
| --- | --- |
| URL có tham số chi nhánh hoặc cùng ID trên nhiều URL | Dedupe theo ID nguồn và canonical. Giữ một dòng chuẩn và ghi URL phụ trong báo cáo. |
| Nhóm hàng dùng chung, thiếu breadcrumb hoặc phân loại mâu thuẫn | Đưa vào duyệt, yêu cầu bằng chứng cầu lông trước khi nhận vào manifest nhập. |
| Giá liên hệ, biến thể tải qua đường dẫn bị chặn hoặc thiếu kích thước vận chuyển | Giữ bản ghi crawl với lý do. Cho phép duyệt bổ sung dữ liệu có nguồn trước khi nhập. |
| CDN lỗi, ảnh sai mẫu, ảnh truy cập ngoài host hoặc kiểu file không hợp lệ | Ghi lỗi và giữ bản ghi để duyệt. URL cần tải thành công và đúng mẫu trước khi nhập. |
| Có bản ghi đã được chỉnh sửa trong NexCart hoặc trùng khóa với hàng đã xóa mềm | So sánh SKU, slug và danh tính nguồn. Bỏ qua trường hợp khớp đã nhập, báo xung đột còn lại. |
| Mất kết nối giữa các lô hoặc commit xong trước khi cập nhật checkpoint | PostgreSQL rollback lô chưa commit. Lần chạy tiếp đối soát SKU, báo lô đã ghi và tiếp từ dữ liệu còn thiếu. |
| Catalog thử nghiệm lớn làm tìm kiếm, lọc giá hoặc vợt nổi bật trên trang chủ suy giảm | Dừng nhập DB đích và ghi phát hiện cụ thể. Đánh giá truy vấn hoặc chọn vợt nổi bật ở thay đổi riêng nếu cần. |

## Interfaces

- `npm --prefix nexcart-be run shopvnb:catalog -- discover|crawl|validate|import`. CLI nhận thư mục làm việc, manifest, đích DB khi cần và chế độ dry-run/apply.
- Artifact theo lần chạy gồm `urls.jsonl`, `products.jsonl`, `review.csv`, manifest có hash và nhật ký nhập. Báo cáo đối soát có tổng khám phá, cầu lông hợp lệ, ngoài phạm vi, cần duyệt, URL chết, URL bị chặn và URL còn chưa xử lý.
- Tái sử dụng Prisma Product, ProductVariant, Brand, Category, ProductSpecification, ShopProductVariant và InventoryItem. Gallery và dữ liệu nguồn bổ sung ở artifact. DB catalog hiện hiển thị sản phẩm hoạt động ngay khi insert. Điểm duyệt nằm trước `apply`, nên kế hoạch dùng staging ngoài catalog công khai.
- Seed `seed:shopvnb` và fixture 12 mẫu cung cấp dữ liệu hồi quy. Pipeline toàn bộ dùng CLI riêng. Quyền xác nhận manifest thuộc người vận hành NexCart.

## Verification

- Fixture cho vợt, giày nhiều size, cầu, phụ kiện, hàng thiếu giá, sản phẩm tennis/pickleball, mã trùng, chuyển hướng và CDN hợp lệ/xấu.
- Test crawler với `403`, `429 Retry-After`, `404/410`, hết retry `5xx` và tiếp tục bằng checkpoint. Đối soát số URL theo từng trạng thái, có thể tra URL và lý do khi chưa đủ độ bao phủ.
- DB thử nghiệm kiểm tra dry-run không ghi, một lô lỗi rollback, rerun không trùng, 12 mẫu và tồn kho hiện có giữ đúng giá trị, SKU mới tồn kho 0, API trả giá/cấu hình/ảnh đã duyệt.
- Smoke ở quy mô snapshot trên danh sách, tìm kiếm, lọc giá, chi tiết nhiều biến thể và ảnh Next.js. Đối chiếu vợt có hàng nổi bật trên trang chủ và đo thời gian truy vấn lọc giá so với baseline trước khi nhập.

## Related context

- [Catalog](../../../llm/domains/catalog.md)
- [Inventory](../../../llm/domains/inventory.md)
