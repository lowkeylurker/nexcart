# Backend DDD + CQRS Architecture Guide

Documents how Domain-Driven Design (DDD) and Command Query Responsibility Segregation (CQRS) are applied across modules in `nexcart-be/` after the three-phase backend refactoring.

## Architectural Model: Pragmatic Modular Monolith

`nexcart-be/` is organized as a NestJS Modular Monolith sharing a single PostgreSQL/Prisma schema (`nexcart-be/prisma/schema.prisma`). Rather than forcing every CRUD endpoint through heavy DDD ceremony, modules follow one of three structural tiers matched to domain complexity:

| Tier | Modules | Internal Layers | Rationale |
| --- | --- | --- | --- |
| **Full DDD + CQRS** | `InventoryModule`, `SalesModule`, `PaymentModule`, `NotificationModule`, `IamModule` | `domain/` (Aggregates, Entities, Value Objects, Ports) + `application/` (Commands, Queries, Events) + `infrastructure/` (Prisma repositories, mappers, cross-module adapters, queues/gateways) | Protects state machines, optimistic concurrency, compensating stock rollbacks, and multi-module event reactions. |
| **Slim CQRS (Prisma-direct)** | `CatalogModule`, `SocialModule`, `StoreModule` | Controllers + DTO validation (`class-validator`) + Command/Query Handlers querying `PrismaService` directly | Avoids synthetic mappers and unused repository boilerplate for straightforward CRUD and paginated reads. |
| **Service / Repository** | `ChatModule`, `AiModule`, `RecommendationModule` | Thin HTTP Controllers / Socket.IO Gateways delegating to `ChatDomainService`, `AiChatService`, or `RecommendationRepository` | Centralizes WebSocket + HTTP shared logic (`ChatDomainService`) or pgvector raw SQL queries (`PrismaVectorStore`, `RecommendationRepository`). |

## Global Request & Response Pipeline

Configured in `nexcart-be/src/main.ts` and `nexcart-be/src/app.module.ts`:

1. **Query parsing**: `ParseQueryMiddleware` parses nested query strings for all routes (`*`).
2. **Authentication (`APP_GUARD`)**: `ClerkAuthGuard` verifies Bearer tokens via Clerk and resolves `AuthenticatedUser` (`clerkId`, internal `userId` UUID, `sub`, `email`, `role`, `buyerId`, `sellerId`) onto `request.user`. Routes decorated with `@Public()` opt out (performing best-effort token hydration if a valid Bearer token is present).
3. **Authorization (`APP_GUARD`)**: `RolesGuard` reads `@Roles(...)` metadata and verifies the caller's role in PostgreSQL by `clerkId`.
4. **Input validation**: Global `ValidationPipe({ whitelist: true, transform: true })` validates DTOs decorated with `class-validator` and strips undecorated properties (`@CustomQuery(Dto)` additionally enables `forbidNonWhitelisted`).
5. **Controller dispatch**: Controllers extract caller identity helpers (`requireClerkId`, `requireUserId`, `requireSellerId`) and dispatch commands/queries via `CommandBus`/`QueryBus` or domain services without `@Res()`.
6. **Uniform envelopes & errors**: `LoggingInterceptor` logs timing; `ResponseInterceptor` wraps return values into `{ status, message, data, timestamp, path }`; `AllExceptionsFilter` formats `HttpException` responses cleanly and turns unhandled errors into HTTP `500`.

## Layer Responsibilities in Full DDD Modules

Using `SalesModule` (`nexcart-be/src/modules/sales/sales.module.ts`) and `InventoryModule` (`nexcart-be/src/modules/inventory/inventory.module.ts`) as canonical examples:

- **Controller (`*.controller.ts`)**: Transport-only adapter; binds route params/body DTOs and user context, then calls `commandBus.execute(...)` or `queryBus.execute(...)`.
- **Application (`application/commands/`, `queries/`, `events/`)**:
  - **Commands** mutate state: load aggregates or validate cross-aggregate preconditions, invoke domain methods, persist via repository ports, execute cross-module adapters, and emit `EventBus` events (`PlaceOrderHandler`, `InitializePaymentHandler`, `HandleWebhookHandler`).
  - **Queries** read data: bypass write aggregates and project directly from `PrismaService` (`ListProductsHandler`, `GetCartHandler`, `GetInventoryHandler`).
  - **Event handlers** react across bounded contexts (`PaymentEventsOrderHandler` in `SalesModule`; `OrderCreatedEventHandler` & `PaymentCompletedEventHandler` in `NotificationModule`).
- **Domain (`domain/aggregates/`, `entities/`, `value-objects/`, `ports/`, `services/`)**: Encapsulates business invariants (`InventoryItem.reserveStock`, `Order.markAsPaid`, `Order.cancel`, `Payment.complete`, `Money`, `Email`) and declares DI token interfaces (`'IOrderRepository'`, `'IInventoryRepository'`, `'IInventoryServiceAdapter'`).
- **Infrastructure (`infrastructure/persistence/`, `adapters/`, `gateways/`, `queue/`)**: Implements domain ports using `PrismaService` inside `$transaction` blocks (`PrismaInventoryRepository`, `PrismaOrderRepository`, `PrismaCartRepository`), translates cross-module calls (`InventoryServiceAdapter` dispatching `ReserveStockCommand` / `ReleaseStockCommand` / `ConfirmSaleCommand` over `CommandBus`), or runs external integrations (BullMQ `'notification-jobs'`, Socket.IO `/chat` & `/notifications`, Stripe/COD gateways).

## Cross-Module Communication Rules

1. **Synchronous commands via Port + Adapter**: Cross-module mutations go through injected interfaces backed by `CommandBus` (e.g., `SalesModule` imports `InventoryModule` and calls `IInventoryServiceAdapter` -> `InventoryServiceAdapter` -> `ReserveStockCommand`).
2. **Asynchronous reactions via `EventBus`**: Lifecycle milestones (`OrderPlacedEvent`, `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) are published to `EventBus`, keeping `PaymentModule` decoupled from `SalesModule` and `NotificationModule`.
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
- `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`
- `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`
- `nexcart-be/src/modules/sales/sales.module.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/order.controller.ts`
- `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`
- `nexcart-be/src/modules/catalog/catalog.module.ts`
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`

## Related

- [Architecture Overview](overview.md)
- [Wiki Index](../INDEX.md)
- [IAM & Users](../domains/iam.md)
- [Inventory](../domains/inventory.md)
- [Sales (Cart & Orders)](../domains/sales.md)
- [Payment](../domains/payment.md)
- [Notification](../domains/notification.md)
