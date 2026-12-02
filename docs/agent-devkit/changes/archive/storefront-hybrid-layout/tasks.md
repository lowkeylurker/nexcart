# Kế hoạch cập nhật storefront NexCart

## Design

[Bố cục kết hợp cho storefront](design.md)

## Global Constraints

- Hệ Sport tiếp tục cung cấp màu, chữ và khoảng cách.
- Hợp đồng search, SKU, giỏ, checkout/COD và các luồng Admin tuân theo ứng dụng hiện tại.
- Phạm vi dữ liệu giới hạn ở đọc catalog, không gồm schema, migration hoặc thiết lập CMS.

## Impact map

- **Entry:** `HomePage` cho `/`, `CategoryDetailPage` cho `/category/[slug]`, `ProductController.listProducts` cho `GET /catalog/products`.
- **Flow:** Home prefetch category và product rồi hydrate `HomeClient`. Category prefetch chi tiết danh mục rồi list theo ID và page. Server và client dùng product query keys, `getProductsWithFiltersApi` hoặc `getProductsApi`, `normalizeProduct`, controller và `CatalogService.listProducts`. Nút chọn ở các bố cục mới tới `ProductDetailClient` để dùng thao tác SKU/giỏ hiện tại.
- **State changes:** URL và cache danh mục theo bộ lọc. Các lần đọc mới dùng Prisma để truy vấn catalog. Thao tác mua tiếp tục ghi giỏ qua `useCart` ở luồng hiện có.
- **External effects:** Đọc SQL và hiển thị ảnh catalog qua cơ chế ảnh storefront. Thao tác mới trong danh sách là điều hướng. Ghi giỏ phát sinh từ luồng chọn SKU hiện tại sau khi khách thao tác.
- **Change candidates:** `HomeClient`, trang/hợp đồng query của danh mục vợt, service phân trang catalog và kiểm thử Jest, kiểu dữ liệu và phần chuẩn hóa sản phẩm của storefront, tài liệu Sport và wiki Catalog.
- **Verification:** Jest catalog, typecheck, Next build, smoke trình duyệt với danh mục và SKU thử.
- **Verified at:** `d7b5ad14bad58242e844d58c3bfe816ed78144a0`

## Tasks

### Task 1 — Mở tùy chọn đọc thông số cho danh sách catalog

Files: `nexcart-be/src/modules/catalog/catalog.controller.ts::ProductController.listProducts`, `nexcart-be/src/modules/catalog/catalog.service.ts::ListProductsInput`, `ProductListDto`, `CatalogService.listProducts`, `nexcart-be/src/modules/catalog/catalog.service.spec.ts`, `nexcart-fe/src/features/product/product.service.ts::normalizeProduct`, `nexcart-fe/src/types/entities/product.ts::ProductListItem`.

Interfaces: Tùy chọn `includeSpecifications=true` trên GET hiện có trả `specifications` có cặp `field` và `content` để Task 3 dùng. Response cũ giữ nguyên các trường. Dùng cùng cấu trúc thông số như API chi tiết, nơi response không có ID thông số.

Change: Parse giá trị tùy chọn tại controller. Chọn sản phẩm, lọc giá, sắp xếp và phân trang theo đường hiện có, sau đó mới đọc thông số một lần theo tập ID của trang. Trả mảng rỗng khi sản phẩm thiếu thông số hoặc trang rỗng không cần truy vấn bổ sung. Cập nhật type cho cặp nhãn–giá trị được API trả thật, dùng nhánh chuẩn hóa sản phẩm hiện có.

Verify: Tại `nexcart-be/`, chạy `npm test -- --runInBand catalog.service.spec.ts`. Thêm ca tùy chọn tắt giữ shape và không truy vấn thông số. Bật với hai sản phẩm có và thiếu dữ liệu cho kết quả đúng theo từng ID. Sau lọc giá và phân trang chỉ truy vấn ID xuất hiện trong response. Trang rỗng bỏ qua đọc thông số. Kiểm tra HTTP GET có và không có tham số trên catalog thử. Tại `nexcart-fe/`, chạy `npx tsc --noEmit`.

Progress: done

Result: Jest catalog và HTTP đọc PostgreSQL xác nhận shape mặc định, thông số khớp chi tiết, phân trang và ca thiếu dữ liệu. TypeScript storefront đạt.

### Task 2 — Dựng trang chủ Sân Xanh với vợt nổi bật

Files: `nexcart-fe/src/app/(buyer)/(home)/home-client.tsx::HomeClient`, `nexcart-fe/src/app/tokens.css` và `DESIGN.md` phần storefront. Điều chỉnh nhỏ cho header mobile và thẻ dùng chung để các điều khiển nằm trong màn hình, tên sản phẩm truy cập được bằng bàn phím và thiếu SKU có giá dự phòng. Gỡ hai carousel chỉ được gọi từ Home cũ.

Interfaces: Dùng `useCategoriesQuery`, `useProductsQuery`, `ProductCard`, ảnh sân có sẵn và route `/product/[slug]`. Đặt các token bán kính theo phạm vi dùng được ở Task 3.

Change: Tổ chức điều hướng danh mục bên trái trên desktop, chuyển xuống ngay sau header trên mobile trước ảnh sân. Tách liên kết cước/quấn cán và quả cầu theo slug đã có dưới nhóm Cước và cầu. Đặt khu vợt nổi bật trước lưới, lấy mẫu theo doanh số và tồn kho thực tế của danh sách đã tải, loại mẫu khỏi lưới, dùng giá thấp nhất trong các SKU còn tồn sau chiết khấu. **Chọn phân loại** dẫn tới trang chi tiết. Nút mua và giỏ chạy ở luồng SKU hiện có. Trình bày trạng thái chờ, rỗng, lỗi và thử lại. Giữ đường xem toàn catalog cả khi thiếu dữ liệu. Dùng token bo góc riêng cho hai trang. Giữ màu xanh tự nhiên ở ảnh sân trang chủ và ghi phạm vi này trong tài liệu Sport.

Verify: Trên `/` tại 320, 390, 768 và 1440 px, kiểm tra vị trí danh mục, thứ tự focus, ảnh, lưới và chữ tiếng Việt. Dùng hai vợt có số bán bằng nhau để xác nhận ưu tiên ID nhỏ hơn, gồm một SKU hết tồn có giá thấp nhất và hai SKU còn tồn có giá sau chiết khấu khác nhau để xác nhận nhãn **Từ** và giá. Với một giá duy nhất còn tồn, bỏ nhãn **Từ**. Thử catalog không có vợt còn tồn, thiếu một slug, phản hồi danh sách rỗng và lỗi rồi thử lại. Với ảnh sản phẩm thiếu, dùng ảnh dự phòng hiện có. Liên kết tới đúng chi tiết vợt và SKU thêm vào giỏ hiển thị đúng trong drawer.

Progress: done

Result: Chrome với catalog PostgreSQL đã xác nhận bố cục ở 320, 390, 768 và 1440 px, bốn liên kết danh mục, vợt còn hàng đúng mẫu, không lặp trong lưới, điều khiển header nằm trong viewport và đúng SKU trong giỏ khách. TypeScript và build Next production đạt.

### Task 3 — Đưa Phòng Thông Số vào danh mục vợt

Files: `nexcart-fe/src/app/(buyer)/category/[slug]/page.tsx::CategoryDetailPage`, `nexcart-fe/src/app/(buyer)/category/[slug]/category-detail-client.tsx::CategoryDetailClient`, `nexcart-fe/src/app/(buyer)/product/filter-form.tsx::ProductFilterForm` (tùy chọn phạm vi category nếu cần), `docs/llm/domains/catalog.md`.

Interfaces: Dùng projection của Task 1 và token của Task 2. Server dựng cùng chuỗi query mà client sẽ dùng với key React Query hiện hữu. Phân trang danh mục vợt dùng liên kết có thể focus và giữ các tham số hợp lệ trong URL. Chỉ route vợt dùng projection và giao diện so thông số.

Change: Hiện mỗi sản phẩm một hàng với thông số và giá. Mobile nhóm nhãn–giá trị theo từng sản phẩm. Hiện **Chưa cập nhật** cho giá thiếu biến thể hoặc từng thông số thiếu. Đọc và giữ lọc hãng, giá, số sao cùng phân trang theo ID danh mục vợt thật. Form ở route này giữ phạm vi vợt và reset trang khi áp dụng lọc. Để các caller khác tiếp tục dùng mặc định hiện tại. Giữ liên kết chi tiết, trạng thái rỗng, xóa lọc, lỗi đọc và thử lại. Khi có chứng cứ, cập nhật wiki Catalog theo [delta](delta.md), gồm ba yêu cầu về dữ liệu danh sách, điều hướng trang chủ và đối chiếu thông số.

Verify: Trên danh mục vợt, dùng sản phẩm có đủ bốn thông số và sản phẩm thiếu mức căng, xác nhận chỉ hàng thiếu hiện giá trị dự phòng. Tại 320, 390, 768 và 1440 px, kiểm tra nhãn cùng giá trị, focus và không tràn ngang. Thêm dữ liệu đủ hai trang rồi lọc hãng/giá, sang trang 2, reload và back/forward, đối chiếu URL, request và danh sách. Áp bộ lọc mới ở trang 2 phải về trang 1. Thử kết quả rỗng và request lỗi, danh mục giày, `/product` và search để kiểm tra các caller cũ. Chọn SKU thật từ hàng vợt, thêm vào giỏ và xác nhận checkout nhận đúng SKU qua luồng sẵn có với buyer thử. Chạy `npx tsc --noEmit`, lint và `npm run build` tại `nexcart-fe/`. Ghi riêng lỗi có sẵn và các ca phụ thuộc Clerk/DB nếu môi trường không hỗ trợ.

Progress: done

Result: Chrome xác nhận thông số từ catalog thật, thiếu thông số với fixture chỉ đọc, lọc giá giữ khi áp lọc khác, kết quả rỗng, danh mục giày và /product. Fixture hai sản phẩm mỗi trang kiểm tra điều khiển bàn phím, URL lọc, reload và back ở 320 px. Wiki validator đạt.

## Verification limits

- Giỏ khách đã kiểm tra trên trình duyệt. Chưa thực hiện checkout với buyer Clerk đã đăng nhập.
- Build production chạy trong bản sao tạm để tránh xung đột với Next dev. Lint frontend hiện lỗi cấu hình `next/core-web-vitals` đã có. Kiểm tra toàn bộ format frontend và lint backend còn lỗi ở các tệp ngoài phạm vi, còn các tệp đã sửa qua Prettier frontend hoặc ESLint catalog.
- Prisma generate, backend build và 68 ca Jest đạt. API đọc thông số đã xác nhận qua HTTP với PostgreSQL cục bộ.

## Files inspected, no change

- `nexcart-fe/src/app/(buyer)/(home)/page.tsx::HomePage` và `nexcart-fe/src/features/product/queries.ts::productKeys` — điểm hydrate query trang chủ và danh mục.
- `nexcart-fe/src/components/layout/header/buyer-header/buyer-header.tsx::BuyerHeader` và `menu-bar.tsx::MenuBar` — header tìm kiếm, danh mục, giỏ và breakpoint hiện có.
- `nexcart-fe/src/components/features/product/index.tsx::ProductCard`, `product-card.tsx::ClientProductCard` và `nexcart-fe/src/hooks/useCart.ts::useCart` — thẻ sản phẩm và luồng giỏ được tái sử dụng.
- `nexcart-fe/src/app/(buyer)/product/[slug]/product-detail-client.tsx::ProductDetailClient` và `nexcart-fe/src/components/shared/pagination.tsx::PaginationComponent` — chọn biến thể và giữ tham số khi chuyển trang.
- `nexcart-be/prisma/seed.ts` và `nexcart-be/prisma/schema.prisma` — slug và thông số hiện có để lập ca thử, cùng quan hệ `ProductSpecification`.

## Approval Gate

Status: approved

## Decision Log

- Người dùng duyệt triển khai và yêu cầu xóa `docs/prototypes/badminton/` sau nghiệm thu.

- Đề xuất chọn vợt nổi bật từ trang catalog đã tải của Home, ưu tiên mẫu còn tồn có lượt bán cao. Nút **Chọn phân loại** đến trang sản phẩm hiện có.
- Đề xuất projection opt-in vì danh sách hiện tại thiếu thông số và truy vấn từng trang chi tiết sẽ tăng số request theo số sản phẩm.
