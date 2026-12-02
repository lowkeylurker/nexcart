# Storefront NexCart kết hợp Sân Xanh, Quầy Vợt và Phòng Thông Số

## Goal

Dùng Sân Xanh làm trang chủ của shop cầu lông, đưa đường vào danh mục lên sớm và dùng một cây vợt nổi bật làm điểm nhấn. Ở danh mục vợt, khách đọc được các thông số chính ngay khi duyệt.

## Scope

- Trang chủ `/`, phần trình bày danh mục `/category/vot-cau-long` và dữ liệu đọc cần cho các hàng thông số.
- Hệ Sport tiếp tục cung cấp màu, chữ và khoảng cách. Bo nhẹ riêng cho hai trang trong phạm vi này, với bán kính 8 px cho điều khiển, 14 px cho thẻ và 16 px cho ảnh chính. Ghi biến thể này trong `DESIGN.md`. Giữ màu xanh sân trong ảnh chính `/images/hero-racket.jpg` ở trang chủ. Ảnh sản phẩm lấy từ catalog.
- Hợp đồng search, SKU, giỏ, checkout/COD và các luồng Admin tuân theo ứng dụng hiện tại. Phạm vi dữ liệu giới hạn ở đọc catalog, không gồm schema, migration hoặc thiết lập CMS.

## Behavior

### Trang chủ

1. Desktop dùng menu danh mục bên trái. Bên phải lần lượt là ảnh sân và lời giới thiệu gọn, một cây vợt nổi bật, rồi lưới hàng. Mobile đặt lối tắt ngay sau header có ô tìm kiếm, trước ảnh sân. Dùng một khối điều hướng responsive để thứ tự focus đồng nhất với thứ tự đọc.
2. Tra slug từ danh sách danh mục công khai. Hiển thị **Vợt** và **Giày** theo hai danh mục tương ứng. Nhóm **Cước và cầu** chứa hai liên kết trực tiếp tới **Cước & Quấn cán** và **Quả cầu lông**. Đây là hai danh mục riêng trong dữ liệu. **Xem tất cả** vào `/product` để các nhóm khác vẫn truy cập được.
3. Trong trang dữ liệu catalog đã tải cho Home, chọn sản phẩm thuộc danh mục vợt và có ít nhất một biến thể còn tồn. Lấy mục có `sold` cao nhất, hòa thì chọn ID nhỏ hơn. Dùng ảnh, tên và giá thấp nhất sau chiết khấu trong các biến thể còn tồn, có nhãn **Từ** khi giá các biến thể còn tồn khác nhau. Khu nổi bật dẫn qua **Chọn phân loại** tới `/product/[slug]` để khách chọn đúng SKU và thực hiện nút mua hiện có. Loại sản phẩm này khỏi lưới chung để tránh lặp. Lưới dùng thẻ sản phẩm hiện có. Giữ mục gợi ý cá nhân và thông tin chính sách hiện có sau khu mua hàng.

### Danh mục vợt

1. Desktop đặt bộ lọc hiện có cạnh danh sách. Mỗi hàng có ảnh, tên, giá, trọng lượng/cỡ cán, điểm cân bằng, độ cứng và mức căng tối đa. Trên mobile, gói thông số thành nhóm cặp nhãn–giá trị trong từng hàng. Tên và nút **Chọn phân loại** dẫn về trang chi tiết tương ứng.
2. Đọc thông số từ `ProductSpecification`, gồm các nhãn đang dùng trong catalog như `Trọng lượng / Cán`, `Điểm cân bằng`, `Độ cứng thân vợt`, `Mức căng tối đa`. Dùng giá hiển thị catalog đã tính chiết khấu. So sánh bằng cách đọc các hàng ngay trong danh sách, không cần chọn mẫu vào bảng riêng.
3. Trên route vợt, dùng `category.id` lấy từ slug và các tham số `brandId`, `minPrice`, `maxPrice`, `rating`, `page` cho cùng truy vấn ở server và client. Gửi bộ lọc mới về trang 1. Khi chuyển trang, giữ bộ lọc. 3U/4U và cỡ cán được trình bày theo dữ liệu thật. Bộ lọc riêng theo thông số và cách tìm kiếm toàn shop thuộc luồng khác.

## Edge cases

- Khi danh mục chưa tải, để lối **Xem tất cả** hoạt động. Chỉ hiện lối tắt khi slug tương ứng có trong dữ liệu, kể cả khi nhóm Cước và cầu chỉ còn một liên kết.
- Nếu không có vợt thỏa tồn kho trong dữ liệu đã tải, ẩn khu nổi bật và cho phép duyệt lưới. Đang tải, rỗng và lỗi có trạng thái riêng. Lỗi danh sách có **Thử lại**. Giá hoặc thông số thiếu hiển thị **Chưa cập nhật**. Không suy đoán 3U/4U từ dữ liệu khối lượng mặc định, và không hiển thị giá 0 cho sản phẩm thiếu biến thể.
- Danh mục rỗng vẫn hiện bộ lọc và cho phép xóa lọc. Lỗi mạng không được trình bày như kết quả rỗng. Route slug không tồn tại tiếp tục dùng đường báo lỗi hiện tại.
- Kiểm tra thứ tự focus, chữ tiếng Việt, điều khiển bị che bởi header cố định và tràn ngang từ 320 px tới desktop.

## Interfaces

- `GET /catalog/products` nhận tùy chọn `includeSpecifications=true`. Khi bật, mỗi sản phẩm trên trang hiện tại có `specifications: { field: string, content: string }[]`, mảng rỗng nếu chưa có. Khi vắng mặt hoặc giá trị khác `true`, giữ response hiện tại. Lấy thông số theo lô từ các ID đã phân trang.
- Home dùng API và cache hiện có. Danh mục vợt yêu cầu tùy chọn mới trong cùng request danh sách. Trang chi tiết tiếp tục là điểm chọn phiên bản, số lượng và vào giỏ/checkout. Danh mục khác dùng trình bày và dữ liệu cũ.

## Verification

- Jest catalog cho request có và không có tùy chọn, sản phẩm thiếu thông số, phân trang và lọc giá. Typecheck và build theo scripts hiện có.
- Smoke trên trình duyệt ở 320, 390, 768 và 1440 px với catalog thử. Kiểm tra lối vào danh mục, giá/chiết khấu, vợt còn tồn và hết tồn, thiếu thông số, lỗi đọc API, lọc rồi chuyển trang, focus bàn phím và luồng chọn SKU.
- Smoke thêm SKU vào giỏ với buyer thử. Trường hợp môi trường thiếu Clerk hoặc DB, ghi phần kiểm tra bị giới hạn trong kết quả triển khai.

## Related context

- [Catalog](../../../../llm/domains/catalog.md)
- [Store](../../../../llm/domains/store.md)
- [Sales](../../../../llm/domains/sales.md)

## Previous work

- [Thiết kế Sport và chuyển sang single-shop](../2026-11-24-fe-admin-sport-redesign-and-single-shop/design.md)
- [Danh sách việc của đợt thiết kế Sport](../2026-11-24-fe-admin-sport-redesign-and-single-shop/tasks.md)
