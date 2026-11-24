# Nexcart Backend (`nexcart-be`) — Hướng dẫn Kiến trúc (DDD + CQRS)

Backend API của Nexcart được xây dựng trên **NestJS 11**, **Prisma (PostgreSQL + pgvector)**, **Redis + BullMQ**, **Socket.IO**, **Clerk Auth** và **MinIO (S3)** theo mô hình **Pragmatic Modular Monolith** kết hợp **DDD (Domain-Driven Design)** và **CQRS (Command Query Responsibility Segregation)**.

Tài liệu này giải thích bản chất kiến trúc đang chạy trong code thực tế để bạn dễ đọc code, debug và thêm tính năng mới.

---

## 1. Hiểu nhanh trong 2 phút: DDD và CQRS là gì?

### CQRS = Tách **Ghi (Command)** và **Đọc (Query)**
Thay vì nhồi mọi thứ vào một `Service` khổng lồ, NestJS `@nestjs/cqrs` chia thao tác thành 3 loại thông điệp đi qua Bus:

| Loại | Mục đích | Ví dụ trong `nexcart-be` | Đặc điểm |
| --- | --- | --- | --- |
| **Command** (`CommandBus`) | Tạo / sửa / xóa dữ liệu có nghiệp vụ | `PlaceOrderCommand`, `ReserveStockCommand` | Kiểm tra rule, chạy transaction, có thể phát Event |
| **Query** (`QueryBus`) | Chỉ đọc dữ liệu trả UI | `ListProductsQuery`, `GetCartQuery`, `GetInventoryQuery` | Thường đọc thẳng từ `PrismaService`, không cần load Aggregate nặng nề |
| **Event** (`EventBus`) | Phản ứng sau khi một việc đã xảy ra | `OrderPlacedEvent`, `PaymentCompletedEvent` | Tách rời module: `Payment` không import trực tiếp `Sales` hay `Notification` |

> **Tại sao dùng CQRS?**
> Đường **Đọc (Query)** cần join nhanh, phân trang, select nhẹ -> query thẳng Prisma. Đường **Ghi (Command)** cần bảo vệ dữ liệu khỏi sai sót -> đi qua nghiệp vụ và transaction chặt chẽ.

### DDD = Đưa "Luật nghiệp vụ" vào đúng chỗ (`Domain`)
Trong các module phức tạp, thay vì để logic kiểm tra rải rác khắp Controller hay Service, code được chia thành **3 lớp (layers)** từ trong ra ngoài:

```text
HTTP / WebSocket Request
        │
        ▼
  Controller / Gateway          ◄── Nhận DTO, lấy user từ JWT, đẩy sang CommandBus / QueryBus
        │
        ▼
  Application Layer             ◄── Command/Query/Event Handlers (điều phối từng bước của 1 use case)
   ├── Domain Layer             ◄── Aggregate, Entity, Value Object, Port (luật nghiệp vụ thuần, không biết Prisma)
   └── Infrastructure Layer     ◄── PrismaRepository, Mapper, Adapter, Gateway (làm việc thật với DB/Stripe/BullMQ)
```

- **Aggregate / Entity (`domain/`):** Là object đại diện cho thực thể nghiệp vụ **kèm luôn hàm bảo vệ luật (invariants)**. Ví dụ: `InventoryItem.reserveStock()` tự ném lỗi nếu tồn kho khả dụng không đủ; `Order.cancel()` từ chối hủy nếu đơn đã `PAID`; `Payment.complete()` sinh ra `PaymentCompletedEvent`.
- **Value Object (`domain/value-objects/`):** Giá trị bất biến tự kiểm tra hợp lệ khi khởi tạo (ví dụ `Money` không cho số âm, `Email` kiểm tra định dạng).
- **Port (`domain/ports/` hoặc `repositories/`):** Chỉ là `interface` (ví dụ `IOrderRepository`, `IInventoryServiceAdapter`). Lớp Application/Domain gọi interface này chứ **không** viết thẳng `prisma.order.create(...)` bên trong nghiệp vụ thuần.
- **Infrastructure (`infrastructure/`):** Cài đặt cụ thể của Port bằng Prisma (`PrismaOrderRepository`), Mapper chuyển đổi qua lại giữa Prisma row ↔ Domain Aggregate (`OrderMapper`), hoặc Adapter gọi sang module khác (`InventoryServiceAdapter`).

---

## 2. Tại sao không phải module nào cũng giống nhau?

`nexcart-be/` áp dụng **Pragmatic DDD** (chọn độ phức tạp vừa đủ với bài toán của từng module, tránh over-engineering):

| Nhóm kiến trúc | Module áp dụng | Cách tổ chức thực tế |
| --- | --- | --- |
| **Full DDD + CQRS** *(miền giao dịch cốt lõi)* | `Inventory`, `Sales`, `Payment`, `Notification`, `IAM` | Có `domain/` (Aggregate, Value Object, Port), `application/` (Commands, Queries, Events), `infrastructure/` (`Prisma*Repository`, Mapper, BullMQ/Gateway). |
| **CQRS mỏng (Prisma trực tiếp)** *(miền CRUD / Read-heavy)* | `Catalog`, `Social`, `Store` | Giữ Controller + Command/Query Handlers với DTO validation, query/persist trực tiếp qua `PrismaService` (không dựng Mapper/Repository trung gian dư thừa). |
| **Service / Repository trực tiếp** *(Realtime & AI)* | `Chat`, `Ai`, `Recommendation` | Controller/Gateway mỏng gọi thẳng `ChatDomainService`, `AiChatService` hoặc `RecommendationRepository` (pgvector SQL). |

---

## 3. Vòng đời một HTTP Request trong `nexcart-be`

Mỗi request đi vào API đều chạy qua pipeline dùng chung cấu hình tại `src/main.ts` và `src/app.module.ts`:

```mermaid
flowchart LR
    Req["HTTP Request"] --> MW["ParseQueryMiddleware"]
    MW --> Auth["ClerkAuthGuard (Global)"]
    Auth --> Roles["RolesGuard (Global)"]
    Roles --> Pipe["ValidationPipe (whitelist + transform)"]
    Pipe --> Ctrl["Controller"]
    Ctrl --> Bus["CommandBus / QueryBus hoặc Domain Service"]
    Bus --> Env["ResponseInterceptor (2xx) / AllExceptionsFilter (Error)"]
```

1. **`ParseQueryMiddleware`**: Parse query lồng nhau (`qs`).
2. **`ClerkAuthGuard` (`APP_GUARD`)**: Xác thực Clerk Bearer JWT, tra cứu PostgreSQL gắn `request.user` (`{ clerkId, userId, sub, email, role, buyerId, sellerId }`). Route có `@Public()` vẫn đi qua (không chặn nếu thiếu token).
3. **`RolesGuard` (`APP_GUARD`)**: Nếu route có `@Roles(...)`, kiểm tra `role` của user từ database.
4. **`ValidationPipe`**: Tự động ép kiểu và **lọc bỏ** mọi field không có decorator `class-validator` trong DTO (`whitelist: true`).
5. **`ResponseInterceptor` / `AllExceptionsFilter`**: Controller chỉ cần `return` object bình thường (không dùng `@Res()`); interceptor tự bọc về chuẩn `{ status, message, data, timestamp, path }`.

---

## 4. Đọc luồng code thực tế qua 1 ví dụ: Đặt hàng & Thanh toán

Nếu muốn hiểu kiến trúc này nhanh nhất, hãy đọc đúng 5 file theo thứ tự sau:

1. **Vào cửa (`Controller`):** `src/modules/sales/order.controller.ts` — nhận `PlaceOrderDto`, lấy `clerkId`, gửi `PlaceOrderCommand` vào `commandBus.execute(...)`.
2. **Điều phối (`CommandHandler`):** `src/modules/sales/application/commands/place-order.handler.ts` — tải `Cart`, kiểm tra cùng 1 seller và có `Address`, nhờ `InventoryServiceAdapter` giữ kho (`reserveStock`), lưu `Order` trong `$transaction`, phát `OrderPlacedEvent`. Nếu lưu đơn lỗi, tự gọi `releaseStock` bù trừ.
3. **Giao tiếp liên module qua `CommandBus` (`Adapter`):** `src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts` — thay vì `Sales` sửa thẳng bảng `inventory_items`, adapter gửi `ReserveStockCommand` sang `InventoryModule`.
4. **Bảo vệ đồng thời (`Aggregate` + `Repository`):** `src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts` & `prisma-inventory.repository.ts` — dùng optimistic locking (`version`) + `$transaction` ghi song song tồn kho và sổ cái `stock_transactions`.
5. **Phản ứng bất đồng bộ qua `EventBus` (`EventHandler`):** `HandleWebhookHandler` (`payment/`) phát `PaymentCompletedEvent` -> `PaymentEventsOrderHandler` (`sales/`) chốt đơn + gọi `ConfirmSaleCommand`, đồng thời `PaymentCompletedEventHandler` (`notification/`) đẩy job vào BullMQ (`notification-jobs`) để lưu DB và push WebSocket `/notifications`.

```mermaid
sequenceDiagram
    participant Client
    participant Sales as SalesModule (Orders)
    participant Inv as InventoryModule
    participant Pay as PaymentModule
    participant Notif as NotificationModule

    Client->>Sales: POST /orders/place
    Sales->>Inv: ReserveStockCommand (CommandBus)
    Sales-->>Notif: OrderPlacedEvent (EventBus -> BullMQ)
    Client->>Pay: POST /payments/init & Webhook
    Pay-->>Sales: PaymentCompletedEvent (EventBus)
    Pay-->>Notif: PaymentCompletedEvent (EventBus -> BullMQ)
    Sales->>Inv: ConfirmSaleCommand (hoặc ReleaseStockCommand nếu fail)
```

---

## 5. Bản đồ thư mục `src/`

```text
src/
├── app.module.ts              # Khai báo global guards, interceptors, filter và toàn bộ bounded contexts
├── main.ts                    # Bootstrap Express, CORS, ValidationPipe, Swagger (/api/doc)
├── config/                    # Validate env (zod envSchema), CORS
├── common/                    # Guard (RolesGuard, WsAuthGuard), Filter, Interceptor, StorageService (MinIO/S3), utils
└── modules/
    ├── iam/                   # Auth guard/JWT, Clerk webhook sync, Users, Addresses
    ├── catalog/               # Products, Variants, Categories, Brands (CQRS + Prisma trực tiếp)
    ├── store/                 # Seller Shops (CQRS + Prisma trực tiếp)
    ├── inventory/             # Stock & StockTransactions (Full DDD + Optimistic Lock)
    ├── sales/                 # Cart & Orders + Payment event sync (Full DDD + CQRS)
    ├── payment/               # Payment init, Webhook & Transactions (Full DDD + CQRS)
    ├── notification/          # BullMQ queue/worker + Socket.IO /notifications (DDD + Event)
    ├── chat/                  # Conversations & Messages HTTP + Socket.IO /chat
    ├── social/                # Video reviews, Comments, Reactions (CQRS + MinIO presigned URL)
    ├── ai/                    # Gemini RAG shopping chat & pgvector store
    └── recommendation/        # Gợi ý sản phẩm bằng pgvector + SQL fallback
```

---

## 6. Lệnh phát triển thường dùng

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

# Kiểm tra format (Prettier) & ESLint
npx prettier --check "src/**/*.ts"
npm run lint
```

Tài liệu chi tiết từng miền nghiệp vụ xem tại [docs/llm/INDEX.md](../docs/llm/INDEX.md) và [docs/llm/architecture/backend-ddd-cqrs.md](../docs/llm/architecture/backend-ddd-cqrs.md).
