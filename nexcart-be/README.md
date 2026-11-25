# Nexcart Backend (`nexcart-be`) — Hướng dẫn Kiến trúc

Backend API của Nexcart (cửa hàng cầu lông **single-shop**, thanh toán **COD** MVP) được xây dựng trên **NestJS 11**, **Prisma (PostgreSQL + pgvector)**, **Redis + BullMQ**, **Socket.IO**, **Clerk Auth** và **MinIO (S3)** theo mô hình **Modular Monolith với Domain/Service + `EventBus`**.

Tài liệu này giải thích kiến trúc đang chạy thực tế trong code để bạn dễ đọc code, debug và thêm tính năng mới.

---

## 1. Kiến trúc tổng thể: Service + Domain + `EventBus`

`nexcart-be/` không dùng `CommandBus` hay `QueryBus`, mà tách ranh giới rõ ràng theo 2 nhóm:

| Nhóm kiến trúc | Module áp dụng | Cách tổ chức thực tế |
| --- | --- | --- |
| **DDD + Service (+ `EventBus`)** *(nghiệp vụ phức tạp / bất đồng bộ)* | `Inventory`, `Sales`, `Payment`, `Notification`, `IAM` | Giữ `domain/` (Aggregate, Entity, Value Object, Port), `infrastructure/` (`Prisma*Repository`, Mapper, Adapter, BullMQ/Gateway), Service typed (`OrderService`, `CartService`, `InventoryService`, `PaymentService`, `UserApplicationService`...) và `@EventsHandler` / `EventBus` cho sự kiện liên module. |
| **Service / Repository trực tiếp** *(CRUD single-shop & AI/Realtime)* | `Store`, `Catalog`, `Chat`, `Ai`, `Recommendation` | Controller/Gateway mỏng gọi thẳng Service/Repository với DTO `class-validator` và truy vấn trực tiếp `PrismaService` (`StoreService`, `CatalogService`, `CategoryService`, `BrandService`, `ChatDomainService`, `AiChatService`, `RecommendationRepository`). |

```text
HTTP / WebSocket Request
        │
        ▼
  Controller / Gateway          ◄── Bind DTO/params + caller từ Clerk JWT, gọi trực tiếp Service
        │
        ▼
  Typed Service (*.service.ts)  ◄── Điều phối use case, kiểm tra quyền/idempotency, phát EventBus nếu cần
   ├── Domain Layer             ◄── Aggregate, Entity, Value Object, Port (invariants thuần, không biết Prisma)
   └── Infrastructure Layer     ◄── PrismaRepository, Mapper, Adapter, BullMQ, Socket.IO, Gateways
```

- **Aggregate / Entity (`domain/`):** Object nghiệp vụ kèm luôn invariants. Ví dụ: `InventoryItem.reserveStock()` ném `InsufficientStockDomainError` nếu tồn kho khả dụng không đủ; `Order.cancel()` chặn hủy đơn đã `PAID`; `Payment.complete()` sinh `PaymentCompletedEvent`.
- **Giao tiếp đồng bộ liên module:** `SalesModule` import `InventoryModule` và bind interface `IInventoryServiceAdapter` → `InventoryServiceAdapter` → gọi thẳng `InventoryService` (giữ cơ chế compensating `releaseStock` khi lỗi giữa chừng).
- **Giao tiếp bất đồng bộ qua `EventBus` (`@nestjs/cqrs`):** `OrderPlacedEvent` (`Sales` → `Notification`) và `PaymentCompletedEvent` / `PaymentFailedEvent` / `PaymentRefundedEvent` (`Payment` → `Sales`, `Notification`) giúp decoupling module không tạo phụ thuộc vòng.

---

## 2. Vòng đời một HTTP Request trong `nexcart-be`

Mỗi request đi vào API đều chạy qua pipeline dùng chung cấu hình tại `src/main.ts` và `src/app.module.ts`:

```mermaid
flowchart LR
    Req["HTTP Request"] --> MW["ParseQueryMiddleware"]
    MW --> Auth["ClerkAuthGuard (Global)"]
    Auth --> Roles["RolesGuard (Global)"]
    Roles --> Pipe["ValidationPipe (whitelist + transform)"]
    Pipe --> Ctrl["Controller"]
    Ctrl --> Svc["Typed Service + Domain / Prisma"]
    Svc --> Env["ResponseInterceptor (2xx) / AllExceptionsFilter (Error)"]
```

1. **`ParseQueryMiddleware`**: Parse query lồng nhau (`qs`).
2. **`ClerkAuthGuard` (`APP_GUARD`)**: Xác thực Clerk Bearer JWT, tra cứu PostgreSQL gắn `request.user` (`{ clerkId, userId, sub, email, role, buyerId }`). Route có `@Public()` vẫn đi qua (không chặn nếu thiếu token).
3. **`RolesGuard` (`APP_GUARD`)**: Nếu route có `@Roles(...)` (hiện gồm `Role.BUYER` và `Role.ADMIN`), kiểm tra `role` của user từ database.
4. **`ValidationPipe`**: Tự động ép kiểu và **lọc bỏ** mọi field không có decorator `class-validator` trong DTO (`whitelist: true`).
5. **`ResponseInterceptor` / `AllExceptionsFilter`**: Controller trả giá trị trực tiếp (không dùng `@Res()`); interceptor tự bọc về chuẩn `{ status, message, data, timestamp, path }`.

---

## 3. Đọc luồng code thực tế qua 1 ví dụ: Đặt hàng & Thanh toán

1. **Vào cửa (`Controller`):** `src/modules/sales/order.controller.ts` — nhận `PlaceOrderDto`, lấy `clerkId`, gọi `this.orderService.placeOrder(...)`.
2. **Điều phối (`OrderService`):** `src/modules/sales/order.service.ts` — kiểm tra `idempotencyKey`, tải `Cart`, xác thực singleton active `Shop` + `Address`, nhờ `InventoryServiceAdapter` giữ kho (`reserveStock`), lưu `Order` trong `$transaction`, phát `OrderPlacedEvent`. Nếu lưu đơn lỗi, tự gọi `releaseStock` bù trừ.
3. **Giao tiếp liên module (`Adapter` → `InventoryService`):** `src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts` gọi thẳng `InventoryService.reserveStock` / `releaseStock` / `confirmSale` exported từ `InventoryModule`.
4. **Bảo vệ đồng thời (`Aggregate` + `Repository`):** `src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts` & `prisma-inventory.repository.ts` — dùng optimistic locking (`version`, retry tối đa 3 lần trong `InventoryService.executeWithRetry`) + `$transaction` ghi song song tồn kho và sổ cái `stock_transactions`.
5. **Phản ứng bất đồng bộ qua `EventBus` (`@EventsHandler`):** `PaymentService.handleWebhook` (`payment/`) phát `PaymentCompletedEvent` → `PaymentEventsOrderHandler` (`sales/`) chốt đơn + gọi `confirmSale`, đồng thời `PaymentCompletedEventHandler` (`notification/`) đẩy job vào BullMQ (`notification-jobs`) để lưu DB và push WebSocket `/notifications`.

```mermaid
sequenceDiagram
    participant Client
    participant Sales as SalesModule (OrderService)
    participant Inv as InventoryModule (InventoryService)
    participant Pay as PaymentModule (PaymentService)
    participant Notif as NotificationModule

    Client->>Sales: POST /orders/place
    Sales->>Inv: InventoryServiceAdapter -> reserveStock()
    Sales-->>Notif: OrderPlacedEvent (EventBus -> BullMQ)
    Client->>Pay: POST /payments/init & Webhook
    Pay-->>Sales: PaymentCompletedEvent (EventBus)
    Pay-->>Notif: PaymentCompletedEvent (EventBus -> BullMQ)
    Sales->>Inv: InventoryServiceAdapter -> confirmSale() / releaseStock()
```

---

## 4. Bản đồ thư mục `src/`

```text
src/
├── app.module.ts              # Khai báo global guards, interceptors, filter và toàn bộ bounded contexts
├── main.ts                    # Bootstrap Express, CORS, ValidationPipe, Swagger (/api/doc)
├── config/                    # Validate env (zod envSchema), CORS
├── common/                    # Guard (RolesGuard, WsAuthGuard), Filter, Interceptor, StorageService (MinIO/S3), utils
└── modules/
    ├── iam/                   # Auth guard/JWT, Clerk webhook sync (UserSyncService), Users, Addresses (AddressService)
    ├── catalog/               # Products, Variants, Categories, Brands (CatalogService, CategoryService, BrandService)
    ├── store/                 # Single-shop profile & warehouse config (StoreService)
    ├── inventory/             # Stock & StockTransactions (InventoryService + Optimistic Lock Aggregate)
    ├── sales/                 # Cart & Orders + Payment event sync (CartService, OrderService, EventBus)
    ├── payment/               # Payment init, Webhook & Transactions (PaymentService, EventBus)
    ├── notification/          # BullMQ queue/worker + Socket.IO /notifications (NotificationService, EventBus)
    ├── chat/                  # Conversations & Messages HTTP + Socket.IO /chat (ChatDomainService)
    ├── ai/                    # Gemini RAG shopping chat & pgvector store (AiChatService)
    └── recommendation/        # Gợi ý sản phẩm bằng pgvector + SQL fallback (RecommendationRepository)
```

---

## 5. Lệnh phát triển thường dùng

```bash
# Cài dependencies & generate Prisma Client
npm install
npx prisma generate

# Chạy dev (tự generate Prisma Client + watch)
npm run start:dev

# Build production & kiểm tra type
npx tsc --noEmit
npm run build

# Chạy toàn bộ unit test (Jest)
npm run test

# Kiểm tra format (Prettier)
npx prettier --check "src/**/*.ts"
```

Tài liệu chi tiết từng miền nghiệp vụ xem tại [docs/llm/INDEX.md](../docs/llm/INDEX.md) và [docs/llm/architecture/backend-ddd-cqrs.md](../docs/llm/architecture/backend-ddd-cqrs.md).
