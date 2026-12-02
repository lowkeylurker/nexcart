# Kế hoạch checkout và vòng đời COD

## Design

[Checkout và vòng đời COD](design.md)

## Global Constraints

- Giữ hai endpoint checkout của PRD, các route đọc đơn, mã trạng thái hiện có và response envelope hiện có.
- Dùng giao dịch PostgreSQL qua Prisma cho các thay đổi cần commit cùng nhau. Tiếp tục dùng optimistic lock theo SKU và ghi ledger trong cùng giao dịch với tồn kho.
- Kiểm tra Clerk buyer ở luồng mua và quyền `ADMIN` ở luồng vận hành. Giữ nguyên luồng thanh toán online cho đơn cũ.

## Impact map

Entry: `OrderController.placeOrder`, `PaymentController.initializePayment`, `OrderController.updateOrderStatus`, `OrderController.getOrder`; `/checkout`, `/checkout/complete`, `/user/orders` và Admin `/orders`.

Flow: Storefront → order service → catalog/giỏ/stock adapter và Prisma order repository → payment service → payment repository; Admin → order service → Prisma order và inventory adapter. Luồng đọc hydrate qua order mapper. `PaymentEventsOrderHandler` và `OrderCreatedEventHandler` nhận các sự kiện từ hai luồng hiện tại.

State changes: `carts`, `cart_items`, `orders`, `order_items`, `inventory_items`, `stock_transactions`, `payments`, `payment_transactions` và bản nháp trong `sessionStorage`.

External effects: notification qua EventBus, Redis/BullMQ và Socket.IO. Đơn COD dùng bảng giá nội bộ, không gọi hãng vận chuyển trong transaction.

Change candidates: Prisma schema/migration, repositories và adapter Sales/Inventory, Sales/Payment services, order mapper và DTO, Storefront checkout/biên nhận/lịch sử, Admin orders, Jest tests. Từng vị trí được ghi theo task bên dưới.

Verification: Jest service tests, HTTP E2E với PostgreSQL thử nghiệm, smoke buyer/admin với Clerk và Redis, Prisma generate, TypeScript, build ba ứng dụng. Baseline tại SHA bên dưới trong đợt audit: 61 unit test đạt; `test:e2e` thiếu config; hai Next build exit 0 với env thử và Storefront báo lỗi config ESLint. Chạy lại trước mỗi đợt thực hiện. Thiết kế này chưa được xác minh runtime.

Verified at: `45fbab08cfdbf1443f7ecaa4b3e2304118988a60`

## Tasks

### Task 1 — Migration và chỗ dùng chung transaction

Files: `nexcart-be/prisma/schema.prisma::Order`, migration checkout COD mới trong `nexcart-be/prisma/migrations/`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts::PrismaOrderRepository`, `nexcart-be/src/modules/sales/domain/ports/i-order.repository.ts::IOrderRepository`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts::PrismaCartRepository`, `nexcart-be/src/modules/sales/domain/ports/i-cart.repository.ts::ICartRepository`, `nexcart-be/src/modules/sales/cart.service.ts::CartService`, `nexcart-be/src/modules/sales/domain/ports/i-inventory-service.adapter.ts::IInventoryServiceAdapter`, `nexcart-be/src/modules/inventory/inventory.service.ts::InventoryService`, `nexcart-be/src/modules/inventory/domain/ports/i-inventory.repository.ts::IInventoryRepository`, `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts::PrismaInventoryRepository`.

Interfaces: Cung cấp unique theo buyer, fingerprint và `codInitExpiresAt`, cùng thao tác order/cart/stock nhận transaction từ caller. Luồng độc lập vẫn tự quản lý transaction như trước.

Change: Migration giữ nguyên dữ liệu cũ và mốc hết hạn `null` cho các đơn cũ. Tái sử dụng optimistic lock và ledger, cho phép đọc/ghi cart cùng transaction với checkout và tránh việc một cart mutation ghi lại snapshot cũ. Trước rollout lập danh sách đơn COD cũ còn mở và đối soát với trạng thái payment, order items và ledger. Cần xử lý hoặc ghi nhận tình trạng từng đơn trước khi bật luồng mới. Đơn chưa đối soát không được tự chốt hoặc tự trả tồn.

Verify: `npx prisma generate`, `npx tsc --noEmit`, Jest `inventory.service.spec.ts` và `cart.service.spec.ts`. Chạy migration trên PostgreSQL thử có fixture cũ. Hai buyer được dùng cùng key, một buyer không tạo hai đơn có cùng key, đơn cũ giữ mã và số liệu, hàng tồn và ledger rollback cùng nhau khi chủ động gây lỗi, cart update đồng thời giữ thay đổi đã được commit.

Progress: done

Result: Prisma generate và backend typecheck đạt. Migration chạy trên database thử đã có đơn cũ; mã đơn, tổng 125.000₫ và phí 25.000₫ được giữ, fingerprint và cutoff vẫn null. E2E kiểm tra key theo buyer, cart update đồng thời và rollback ledger.

### Task 2 — Đặt đơn nguyên tử và gửi lại an toàn

Files: `nexcart-be/src/modules/sales/order.controller.ts::OrderController.placeOrder`, `nexcart-be/src/modules/sales/order.service.ts::OrderService.placeOrder`, `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts::PlaceOrderDto`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts::InventoryServiceAdapter`, `nexcart-be/src/modules/sales/order.service.spec.ts`.

Interfaces: Dùng transaction và khóa từ Task 1. Giữ shape `OrderDto`. Cung cấp đơn `PENDING` với mốc hết hạn cho Task 3, sử dụng kết quả đã commit khi replay.

Change: Xác thực buyer/cart/địa chỉ, áp dụng biểu phí server và fingerprint của design. Ghi đơn, toàn bộ reservation và ledger, cùng các cập nhật giỏ trong một transaction. Thử lại hữu hạn từ đầu nếu giao dịch xung đột. Checkout hết giỏ để lại giỏ rỗng hoạt động, checkout một phần chỉ xóa SKU đã chọn và mua ngay giữ nguyên giỏ. Rút `OrderPlacedEvent` khỏi bước đặt đơn để Task 3 phát sau khi COD được khởi tạo.

Verify: Jest `order.service.spec.ts` mở rộng với giỏ một dòng gửi `selectedSkus`, toàn bộ giỏ thiếu `selectedSkus`, mua một phần và mua ngay. Thêm các ca header/body xung đột, SKU hoặc địa chỉ sai, cart người khác, biểu phí ở hai phía ngưỡng, client gửi phí khác, replay sau khi giỏ đổi, payload khác cùng khóa, khóa cũ thiếu fingerprint, hai buyer cùng khóa và lần gọi không có khóa. Giả lập lỗi ghi cart sau khi tạo order → không có thay đổi nào được commit. Task 5 chứng minh rollback và tranh chấp trên DB thật.

Progress: done

Result: Jest và HTTP E2E kiểm tra toàn bộ/một phần giỏ, mua ngay, uy quyền, giá/phí và key. Một lần checkout thắng khi tranh cùng dòng hoặc SKU cuối. Lỗi ghi giỏ rollback đơn và tất cả reservation.

### Task 3 — Khởi tạo, hết hạn và chốt COD

Files: `nexcart-be/src/modules/payment/payment.service.ts::PaymentService.initializePayment`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts::PrismaPaymentRepository`, `nexcart-be/src/modules/payment/domain/repositories/payment.repository.interface.ts::IPaymentRepository`, `nexcart-be/src/modules/sales/order.service.ts::OrderService`, `nexcart-be/src/modules/sales/sales.module.ts::SalesModule`, `nexcart-be/src/modules/sales/infrastructure/persistence/order.mapper.ts::OrderMapper`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts::PrismaOrderRepository`, `nexcart-be/src/modules/payment/payment.service.spec.ts`, `nexcart-be/src/modules/sales/order.service.spec.ts`.

Interfaces: Dùng đơn có `codInitExpiresAt`, transaction và ledger của Task 1/2. Cung cấp `codInitialized`, payment status đọc từ DB, phí, phương thức và ghi chú đã lưu, `allowedTransitions` cho Admin và lỗi `COD_INIT_EXPIRED` cho Task 4.

Change: Kiểm tra owner, tổng tiền, tiền tệ và phương thức trước khi tạo `Payment.PENDING` cùng audit. Replay payment tương đương trả cùng ID kể cả sau hạn nếu đã khởi tạo thành công. Chặn tạo mới từ mốc hết hạn. Đăng ký quét mỗi phút qua `ScheduleModule`, chỉ hủy đơn mới chưa có COD đã quá hạn. Dùng cùng điều kiện cạnh tranh cho init, quét và thao tác Admin. Thực thi ma trận trạng thái của design, ghi sale hoặc release cùng order/payment/audit, phát `OrderPlacedEvent` sau commit init đầu tiên, tránh nhánh thanh toán online ghi tồn lần hai. Giữ tương thích đọc đơn cũ. Khi thiếu payment row ở đơn cũ, giữ cách biểu diễn cũ, nhưng không suy ra trạng thái thu tiền từ shipping của đơn COD mới.

Verify: Jest `payment.service.spec.ts`, `order.service.spec.ts`, `payment-events-order.handler.spec.ts`. Các ca chính gồm hai init tương đương, sai chủ/amount/currency/method, trước và đúng hạn, hết hạn vs init/hủy, `SUCCESS` thu tiền/giảm tồn đúng một lần, `FAIL`/`CANCELLED` chỉ trả tồn, transition sai, lặp terminal, admin từ buyer, rollback lỗi ghi SKU thứ hai, đơn cũ vẫn đọc và đơn online cũ giữ đường đi. Dùng đồng hồ kiểm soát được trong test và xác nhận cùng status khi replay không thêm audit hoặc phát event lần nữa.

Progress: done

Result: Jest và HTTP E2E kiểm tra init lặp, cutoff khi init phải chờ khóa, hủy cùng lúc init, kết thúc đơn đúng một lần, rollback khi SKU thứ hai lỗi, và nhánh payment event online cũ.

### Task 4 — Nối lại Storefront và thao tác Admin

Files: `nexcart-fe/src/contexts/order-context.tsx::OrderProvider`, `nexcart-fe/src/app/(buyer)/checkout/page.tsx::SinglePageCheckout`, `nexcart-fe/src/app/(buyer)/checkout/complete/page.tsx::CheckoutCompletePage`, `nexcart-fe/src/app/user/orders/order-table.tsx::OrderTable`, `nexcart-fe/src/features/order/types.ts::Order`, `nexcart-fe/src/features/order/order.service.ts::placeOrderApi`, `nexcart-fe/src/features/payment/payment.service.ts::initializePaymentApi`, `nexcart-admin/src/app/(dashboard)/orders/page.tsx::OrdersPage`.

Interfaces: Dùng response và lỗi của Task 2/3. Giữ envelope hiện tại và lấy phí/tổng tiền cuối từ backend thay cho phí gửi từ UI.

Change: Phân vùng bản nháp theo buyer, đóng băng key và payload khi submit, lưu định danh đơn trước bước init. Mở checkout sau reload dùng draft cũ trước khi lấy cart hiện tại. Khi nhận `COD_INIT_EXPIRED`, hiển thị lỗi, đóng lượt và về giỏ. Màn hoàn tất dùng đúng order code, chỉ hiện thành công cho đơn COD đã khởi tạo còn hiệu lực hoặc đã giao thành công. Lịch sử dùng trạng thái thanh toán thật. Admin dùng `allowedTransitions` để hiển thị thao tác, hỏi xác nhận đã thu tiền trước `SUCCESS`.

Verify: `npx tsc --noEmit` và `npm run build` ở Storefront/Admin. Smoke với hai buyer trong cùng browser và một admin, lần lượt làm mất response sau khi đặt đơn và sau khi init bằng công cụ dev của trình duyệt. Reload → tiếp tục đúng giai đoạn, mỗi lượt chỉ có một đơn và một payment, đổi buyer → không dùng nhầm draft. Kiểm tra receipt theo URL khi cache có đơn khác, phí/ghi chú và trạng thái sau reload, đơn chưa init hoặc đã hủy không hiện thành công, và shipping chưa thu COD.

Progress: todo

Result: none

### Task 5 — Kiểm chứng HTTP với DB và notification thật

Files: `nexcart-be/test/jest-e2e.json`, `nexcart-be/test/checkout-cod.e2e-spec.ts` (planned), `docs/llm/domains/sales.md`, `docs/llm/domains/payment.md`, `docs/llm/domains/inventory.md`, `docs/llm/domains/notification.md`.

Interfaces: Dùng script `npm run test:e2e` và Jest hiện có. Suite HTTP dùng PostgreSQL thử nghiệm, áp dụng migration và fixture riêng. Smoke dùng Clerk, Redis và Socket.IO với tài khoản thử.

Change: Phục hồi cấu hình trỏ tới suite E2E và kiểm chứng các nhánh quan trọng qua API, đối chiếu dữ liệu trực tiếp. Ghi kết quả chạy thực tế khi triển khai và cập nhật wiki theo [delta](delta.md) sau khi có chứng cứ.

Verify: Chạy `npm run test:e2e -- --runInBand` với PostgreSQL thử nghiệm. Đặt đơn nhiều SKU, gây lỗi ở mutation cart hoặc ở lần ghi SKU cuối, rồi kiểm tra rollback. Chạy song song cùng key, khác key mua cùng dòng cart, hai buyer mua SKU cuối, hai init và job hết hạn cạnh tranh với init. Kiểm tra số dòng `RESERVED`/`SOLD`/`RELEASED`, payment và audit cho cả đơn giao, hủy và timeout. Chạy smoke buyer/admin, xác nhận chỉ buyer đích nhận thông báo đặt đơn sau init. Chạy Prisma generate, Jest, backend typecheck và build cả ba ứng dụng, ghi riêng lỗi baseline và điều kiện môi trường.

Progress: todo

Result: none

## Verification limits

- Task 4 và Task 5 còn chờ smoke test trên Storefront và Admin với hai buyer và một admin trong môi trường Clerk thử nghiệm. Các file env tại workspace dùng giá trị placeholder. Suite HTTP E2E dùng thật PostgreSQL, Redis, BullMQ, Socket.IO và role guards, với bước xác minh danh tính Clerk được thay bằng fixture.
- Suite E2E dùng `CHECKOUT_E2E_DATABASE_URL` trỏ đến PostgreSQL thử đã chạy migration và `CHECKOUT_E2E_REDIS_PORT` trỏ đến Redis thử. Chạy `npm run test:e2e -- --runInBand` tại `nexcart-be/`.
- Phần rollout áp dụng cho database đích. Migration và fixtures hiện mới chạy trên database thử nghiệm.

## Rollout

Sau khi áp dụng migration ở môi trường đích và trước khi mở luồng mới, truy vấn đọc dưới đây liệt kê các đơn cũ cần đối soát. Kiểm tra lịch sử thanh toán COD và đối chiếu từng dòng đơn với bút toán tồn trước khi quyết định giữ, chốt hay trả hàng. Tồn giữ tổng theo SKU không đủ để suy ra tồn thuộc từng đơn cũ. Không điền cutoff hoặc phát sinh bút toán hàng loạt cho các đơn này.

```sql
SELECT o.order_code, o.status, p.method, p.status AS payment_status,
       pv.sku, oi.quantity, i.reserved AS sku_reserved
FROM orders o
LEFT JOIN payments p ON p."orderId" = o.id
LEFT JOIN order_items oi ON oi.order_id = o.id
LEFT JOIN product_variants pv ON pv.id = oi.product_variant_id
LEFT JOIN inventory_items i ON i.sku = pv.sku
WHERE o.is_deleted = false
  AND o.cod_init_expires_at IS NULL
  AND o.status IN ('PENDING', 'CONFIRMED', 'SHIPPING')
  AND (p.id IS NULL OR p.method = 'COD')
ORDER BY o.id, oi.id;
```

## Files inspected, no change

- `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts::Cart.markAsCheckout` — giải thích lỗi giỏ rỗng. Luồng đặt đơn mới có thể tiêu thụ dòng giỏ mà không đổi aggregate invariant này.
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts::PaymentEventsOrderHandler` — kiểm tra đường đi online cần giữ và tránh chạy hai lần cho COD.
- `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts::OrderCreatedEventHandler` — sẽ tiếp tục nhận payload cũ qua EventBus.
- `docker-compose.yml` — PostgreSQL, Redis và MinIO hiện có hỗ trợ môi trường thử nghiệm.

## Approval Gate

Status: approved

## Decision Log

None.
