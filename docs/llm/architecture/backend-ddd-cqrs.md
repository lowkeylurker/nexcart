# Backend Domain & Service Architecture Guide

Documents how Domain-Driven Design (DDD), application services, and `EventBus` domain events are organized across modules in `nexcart-be/` (replacing earlier `CommandBus` / `QueryBus` boilerplate with typed services while preserving domain aggregates and cross-module event subscribers).

## Architectural Model: Modular Monolith with Domain + EventBus

`nexcart-be/` is organized as a NestJS Modular Monolith sharing a single PostgreSQL/Prisma schema (`nexcart-be/prisma/schema.prisma`). Each module injects typed `@Injectable()` services instead of routing through `CommandBus` or `QueryBus`, matching structural complexity to two tiers:

| Tier | Modules | Internal Layers | Rationale |
| --- | --- | --- | --- |
| **DDD + Service (+ `EventBus`)** | `InventoryModule`, `SalesModule`, `PaymentModule`, `NotificationModule`, `IamModule` | `domain/` (Aggregates, Entities, Value Objects, Ports) + typed Services (`InventoryService`, `OrderService`, `CartService`, `PaymentService`, `NotificationService`, `UserApplicationService`, `AddressService`, `UserSyncService`) + `infrastructure/` (Prisma repositories, mappers, cross-module adapters, BullMQ/gateways) + `@EventsHandler` / `EventBus` | Protects state machines, optimistic concurrency, compensating stock rollbacks, and decoupled async domain event reactions without `CommandBus`/`QueryBus` indirection. |
| **Service / Repository (Prisma-direct)** | `StoreModule`, `CatalogModule`, `ChatModule`, `AiModule`, `RecommendationModule` | Transport-only HTTP Controllers / Socket.IO Gateways delegating to typed Services/Repositories (`StoreService`, `CatalogService`, `CategoryService`, `BrandService`, `ChatDomainService`, `AiChatService`, `RecommendationRepository`) | Eliminates synthetic mappers, CQRS boilerplate, and controller-level `PrismaService` coupling for straightforward single-shop CRUD, reads, WebSocket chat, and pgvector SQL queries. |

## Global Request & Response Pipeline

Configured in `nexcart-be/src/main.ts` and `nexcart-be/src/app.module.ts`:

1. **Query parsing**: `ParseQueryMiddleware` parses nested query strings for all routes (`*`).
2. **Authentication (`APP_GUARD`)**: `ClerkAuthGuard` verifies Bearer tokens via Clerk and resolves `AuthenticatedUser` (`clerkId`, internal `userId` UUID, `sub`, `email`, `role`, `buyerId`) onto `request.user`. Routes decorated with `@Public()` opt out (performing best-effort token hydration if a valid Bearer token is present).
3. **Authorization (`APP_GUARD`)**: `RolesGuard` reads `@Roles(...)` metadata and verifies the caller's role in PostgreSQL by `clerkId`.
4. **Input validation**: Global `ValidationPipe({ whitelist: true, transform: true })` validates DTOs decorated with `class-validator` and strips undecorated properties (`@CustomQuery(Dto)` additionally enables `forbidNonWhitelisted`).
5. **Controller dispatch**: Controllers extract caller identity helpers (`requireClerkId`, `requireUserId`) and invoke typed methods on injected services directly without `@Res()`.
6. **Uniform envelopes & errors**: `LoggingInterceptor` logs timing; `ResponseInterceptor` wraps return values into `{ status, message, data, timestamp, path }`; `AllExceptionsFilter` formats `HttpException` responses cleanly and turns unhandled errors into HTTP `500`.

## Layer Responsibilities in Domain + Service Modules

Using `SalesModule` (`nexcart-be/src/modules/sales/sales.module.ts`) and `InventoryModule` (`nexcart-be/src/modules/inventory/inventory.module.ts`) as canonical examples:

- **Controller (`*.controller.ts`)**: Transport-only adapter; binds route params/body DTOs and user context, then calls typed service methods directly (`OrderService`, `CartService`, `InventoryService`).
- **Services & Event Handlers (`*.service.ts`, `application/events/`)**:
  - **Services** orchestrate reads and writes cleanly in typed methods: load aggregates or validate preconditions, invoke domain methods, persist via repository ports (`IOrderRepository`, `IInventoryRepository`, `ICartRepository`, `IPaymentRepository`), execute cross-module adapters, and publish `EventBus` domain events (`OrderService.placeOrder`, `PaymentService.initializePayment`, `PaymentService.handleWebhook`).
  - **Event handlers** (`@EventsHandler`) react asynchronously across bounded contexts (`PaymentEventsOrderHandler` in `SalesModule`; `OrderCreatedEventHandler` & `PaymentCompletedEventHandler` in `NotificationModule`).
- **Domain (`domain/aggregates/`, `entities/`, `value-objects/`, `ports/`, `services/`)**: Encapsulates business invariants (`InventoryItem.reserveStock`, `Order.markAsPaid`, `Order.cancel`, `Payment.complete`, `Money`, `Email`) and declares DI token interfaces (`'IOrderRepository'`, `'IInventoryRepository'`, `'IInventoryServiceAdapter'`).
- **Infrastructure (`infrastructure/persistence/`, `adapters/`, `gateways/`, `queue/`)**: Implements domain ports using `PrismaService` inside `$transaction` blocks (`PrismaInventoryRepository`, `PrismaOrderRepository`, `PrismaCartRepository`), bridges synchronous cross-module calls (`InventoryServiceAdapter` invoking exported `InventoryService`), or runs external integrations (BullMQ `'notification-jobs'`, Socket.IO `/chat` & `/notifications`, Stripe/COD gateways).

## Cross-Module Communication Rules

1. **Synchronous calls via Port + Service Injection**: Cross-module mutations inject exported services behind port interfaces (e.g., `SalesModule` imports `InventoryModule` and binds `IInventoryServiceAdapter` -> `InventoryServiceAdapter` -> `InventoryService`).
2. **Asynchronous reactions via `EventBus`**: Lifecycle milestones (`OrderPlacedEvent`, `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) are published to `EventBus` (`@nestjs/cqrs`), keeping `PaymentModule` decoupled from `SalesModule` and `NotificationModule`.
3. **Database integrity**: Multi-table or optimistic-lock mutations (`PrismaInventoryRepository.save`, `PrismaCartRepository.save`, `PrismaOrderRepository.create`, `ChatDomainService.addMessage`) execute atomically inside `prisma.$transaction`.

## Sources

- `nexcart-be/README.md`
- `nexcart-be/src/app.module.ts`
- `nexcart-be/src/main.ts`
- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/common/common.module.ts`
- `nexcart-be/src/common/guards/roles.guard.ts`
- `nexcart-be/src/common/interceptors/response.interceptor.ts`
- `nexcart-be/src/common/filters/all-exceptions.filter.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-be/src/modules/inventory/inventory.module.ts`
- `nexcart-be/src/modules/inventory/inventory.controller.ts`
- `nexcart-be/src/modules/inventory/inventory.service.ts`
- `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`
- `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`
- `nexcart-be/src/modules/sales/sales.module.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/cart.service.ts`
- `nexcart-be/src/modules/sales/order.controller.ts`
- `nexcart-be/src/modules/sales/order.service.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
- `nexcart-be/src/modules/payment/payment.service.ts`
- `nexcart-be/src/modules/store/store.service.ts`
- `nexcart-be/src/modules/catalog/catalog.module.ts`
- `nexcart-be/src/modules/catalog/catalog.service.ts`
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`

## Related

- [Architecture Overview](overview.md)
- [Wiki Index](../INDEX.md)
- [IAM & Users](../domains/iam.md)
- [Inventory](../domains/inventory.md)
- [Sales (Cart & Orders)](../domains/sales.md)
- [Payment](../domains/payment.md)
- [Notification](../domains/notification.md)
