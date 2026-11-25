# Remove Over-Engineered CQRS Command/Query Buses in nexcart-be tasks

## Design

[Remove Over-Engineered CQRS Command/Query Buses in nexcart-be](design.md)

## Global Constraints

- Keep external HTTP endpoints, DTO shapes, `ResponseInterceptor` envelopes, status codes, `@Public()` / `@Roles(...)` decorators, and WebSocket events 100% backward compatible so `nexcart-fe/` and `nexcart-admin/` require zero edits.
- Keep `EventBus` (`@nestjs/cqrs`) and `@EventsHandler` listeners (`OrderPlacedEvent`, `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) operational for cross-module domain events.
- Keep existing `domain/` aggregates, value objects, domain errors, ports, domain services, and `infrastructure/persistence/` repositories/mappers intact in `InventoryModule`, `SalesModule`, `PaymentModule`, and `IamModule`.
- Follow `AGENTS.md` conventions in `nexcart-be/`: single quotes, no semicolons, no trailing commas, grouped alphabetical imports without unused imports, and `_` prefix for intentionally unused args.

## Impact map

Entry: `nexcart-be/src/modules/{store,catalog,iam,notification,inventory,sales,payment}/*.controller.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
Flow:
- HTTP Controllers (`StoreController`, `ProductController`, `CategoryController`, `BrandController`, `AddressController`, `ClerkWebhookController`, `NotificationController`, `InventoryController`, `CartController`, `OrderController`, `PaymentController`) -> typed NestJS Services (`StoreService`, `CatalogService`, `CategoryService`, `BrandService`, `AddressService`, `UserSyncService`, `NotificationService`, `InventoryService`, `CartService`, `OrderService`, `PaymentService`) -> `domain/` + `infrastructure/` repositories or `PrismaService`
- Cross-module sync (`SalesModule` -> `InventoryModule`): `InventoryServiceAdapter` -> `InventoryService` (replaces `CommandBus`)
- Cross-module async: `OrderService` / `PaymentService` -> `EventBus` -> `PaymentEventsOrderHandler`, `OrderCreatedEventHandler`, `PaymentCompletedEventHandler`
State changes: None (internal refactor preserves exact PostgreSQL/Prisma read & write behavior).
External effects: BullMQ `'notification-jobs'`, Socket.IO `/notifications`, Clerk Svix webhook verification, Stripe/COD gateway calls remain unchanged.
Change candidates: `nexcart-be/src/modules/store/**`, `nexcart-be/src/modules/catalog/**`, `nexcart-be/src/modules/iam/**`, `nexcart-be/src/modules/notification/**`, `nexcart-be/src/modules/inventory/**`, `nexcart-be/src/modules/sales/**`, `nexcart-be/src/modules/payment/**`, `docs/llm/**`.
Verification: `cd nexcart-be && npx tsc --noEmit && npm run test && npm run build`, `grep -rnE "CommandBus|QueryBus|@CommandHandler|@QueryHandler" nexcart-be/src` == empty, `validate-llm-wiki.mjs`, `git diff --check`.
Verified at: b2dcd575c06b759c71ec9bed9962e63b040ba0be

## Tasks

### Task 1 — Flatten StoreModule and CatalogModule onto typed Services

Files:
- Create: `nexcart-be/src/modules/store/store.service.ts::StoreService`, `nexcart-be/src/modules/catalog/catalog.service.ts::CatalogService`, `nexcart-be/src/modules/catalog/category.service.ts::CategoryService`, `nexcart-be/src/modules/catalog/brand.service.ts::BrandService`
- Modify: `nexcart-be/src/modules/store/store.controller.ts::StoreController`, `nexcart-be/src/modules/store/store.module.ts::StoreModule`
- Modify: `nexcart-be/src/modules/catalog/catalog.controller.ts::ProductController`, `nexcart-be/src/modules/catalog/category.controller.ts::CategoryController`, `nexcart-be/src/modules/catalog/brand.controller.ts::BrandController`, `nexcart-be/src/modules/catalog/catalog.module.ts::CatalogModule`
- Modify/Rename spec: `nexcart-be/src/modules/catalog/application/commands/catalog-commands.spec.ts` -> `nexcart-be/src/modules/catalog/catalog.service.spec.ts`
- Remove: `nexcart-be/src/modules/store/application/{commands,queries}/**`, `nexcart-be/src/modules/catalog/application/{commands,queries}/**`

Interfaces: `StoreService` exports `getStore` & `updateStore`; `CatalogService`, `CategoryService`, and `BrandService` absorb both former handler methods and inline controller `PrismaService` CRUD (`updateProduct`, `deleteProduct`, category/brand `create`/`update`/`delete`); controllers retain identical routes, `@Public()`, `@Roles(Role.ADMIN)`, and DTO validation (`CreateProductRequestDto`, `UpdateProductRequestDto`, `UpdateStoreDto`, `UpsertCategoryDto`, `UpsertBrandDto`).
Change: Replace `CommandBus`/`QueryBus` and `CqrsModule` in `StoreModule` and `CatalogModule` with injected typed services (`StoreService`, `CatalogService`, `CategoryService`, `BrandService`), keeping controllers free of direct `PrismaService` calls and updating `catalog.service.spec.ts` to test `CatalogService.createProduct` (duplicate request/DB SKU, `priceOverride` default) and `CatalogService.publishProduct` (`404`, `403`, `400`, `ADMIN` publish).
Verify: `cd nexcart-be && npx tsc --noEmit && npx jest src/modules/catalog/catalog.service.spec.ts && ! grep -rnE "CommandBus|QueryBus|CqrsModule" src/modules/store src/modules/catalog` passes with zero bus/module matches.
Progress: done
Result: Refactored `StoreModule` (`StoreService`) and `CatalogModule` (`CatalogService`, `CategoryService`, `BrandService`), moved inline Prisma calls out of controllers, deleted 19 old Command/Query files; `tsc --noEmit`, `catalog.service.spec.ts` (`7/7` tests), and zero-bus grep passed.

### Task 2 — Flatten IamModule webhook/address commands and NotificationModule read query

Files:
- Create: `nexcart-be/src/modules/iam/address.service.ts::AddressService`, `nexcart-be/src/modules/iam/user-sync.service.ts::UserSyncService`
- Modify: `nexcart-be/src/modules/iam/address.controller.ts::AddressController`, `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts::ClerkWebhookController`, `nexcart-be/src/modules/iam/iam.module.ts::IamModule`
- Modify: `nexcart-be/src/modules/notification/notification.controller.ts::NotificationController`, `nexcart-be/src/modules/notification/notification.module.ts::NotificationModule`
- Remove: `nexcart-be/src/modules/iam/application/commands/**`, `nexcart-be/src/modules/notification/application/queries/**`

Interfaces: `AddressService.createAddress` and `UserSyncService.syncUser` replace `CreateAddressCommand`/`SyncUserCommand` while preserving `'IUserRepository'` usage (`User.createFromClerk`, `Email.create`, `UserRole.create`), `EventEmitterModule` in `IamModule`, and Svix verification in `ClerkWebhookController`. `NotificationController.findAll` reuses existing `NotificationService.findAll(userId)` (`PrismaNotificationRepository.findByUser`), while `NotificationModule` retains `CqrsModule` solely for `OrderCreatedEventHandler` and `PaymentCompletedEventHandler`.
Change: Wire `AddressController` -> `AddressService`, `ClerkWebhookController` -> `UserSyncService`, and `NotificationController.findAll` -> `NotificationService.findAll`; remove `CqrsModule` from `IamModule` and delete obsolete command/query folders.
Verify: `cd nexcart-be && npx tsc --noEmit && npx jest src/modules/iam src/common/guards && ! grep -rnE "CommandBus|QueryBus" src/modules/iam src/modules/notification` passes cleanly with zero `CommandBus`/`QueryBus` matches.
Progress: done
Result: Added `AddressService` and `UserSyncService`, updated `AddressController` and `ClerkWebhookController`, dropped `CqrsModule` from `IamModule`, wired `NotificationController.findAll` to `NotificationService.findAll`, deleted old command/query files; `tsc --noEmit`, `3/3` suites (`7/7` tests), and grep passed.

### Task 3 — Refactor InventoryModule to InventoryService and wire Sales InventoryServiceAdapter

Files:
- Create: `nexcart-be/src/modules/inventory/inventory.service.ts::InventoryService`
- Create test: `nexcart-be/src/modules/inventory/inventory.service.spec.ts`
- Modify: `nexcart-be/src/modules/inventory/inventory.controller.ts::InventoryController`, `nexcart-be/src/modules/inventory/inventory.module.ts::InventoryModule`
- Modify: `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts::InventoryServiceAdapter`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.spec.ts`
- Remove: `nexcart-be/src/modules/inventory/application/{commands,queries}/**`

Interfaces: `InventoryService` exports `getInventory(sku)`, `createInventoryItem(input)`, `adjustStock(sku, delta, reason)`, `reserveStock(sku, amount, reason)`, `releaseStock(sku, amount, reason)`, and `confirmSale(sku, amount, reason)` over injected `'IInventoryRepository'`. `InventoryModule` exports `InventoryService` alongside `'IInventoryRepository'` and drops `CqrsModule`. `InventoryServiceAdapter` injects `InventoryService` directly instead of `CommandBus`.
Change: Replace all 5 Inventory command handlers and `GetInventoryHandler` with `InventoryService`, extracting a shared `executeWithRetry` helper (`MAX_RETRIES = 3`, `ConcurrencyError` -> `409 Conflict`) reused across `reserveStock`, `releaseStock`, `confirmSale`, and `adjustStock`; preserve `InsufficientStockDomainError` -> `400 Bad Request` and duplicate SKU -> `409 Conflict`. Update `InventoryServiceAdapter` to call `InventoryService` directly while keeping multi-SKU compensating `releaseStock` rollback intact, and update `inventory-service.adapter.spec.ts` + add `inventory.service.spec.ts`.
Verify: `cd nexcart-be && npx tsc --noEmit && npx jest src/modules/inventory/inventory.service.spec.ts src/modules/sales/infrastructure/adapters/inventory-service.adapter.spec.ts && ! grep -rnE "CommandBus|QueryBus|CqrsModule" src/modules/inventory src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts` passes.
Progress: done
Result: Refactored `InventoryModule` to `InventoryService` (sharing `executeWithRetry` helper across stock mutations), dropped `CqrsModule`, rewired `InventoryServiceAdapter` to inject `InventoryService`, added `inventory.service.spec.ts` (`3` tests) and updated `inventory-service.adapter.spec.ts` (`1` test); `tsc --noEmit`, `2/2` suites (`4/4` tests), and grep passed.

### Task 4 — Refactor SalesModule (`CartService`, `OrderService`) retaining `EventBus`, Domain Aggregates & Payment Event Sync

Files:
- Create: `nexcart-be/src/modules/sales/cart.service.ts::CartService`, `nexcart-be/src/modules/sales/order.service.ts::OrderService`
- Modify: `nexcart-be/src/modules/sales/cart.controller.ts::CartController`, `nexcart-be/src/modules/sales/order.controller.ts::OrderController`, `nexcart-be/src/modules/sales/sales.module.ts::SalesModule`
- Modify/Rename spec: `nexcart-be/src/modules/sales/application/commands/place-order.handler.spec.ts` -> `nexcart-be/src/modules/sales/order.service.spec.ts`
- Remove: `nexcart-be/src/modules/sales/application/{commands,queries}/**`

Interfaces: `CartService` exports `getCart`, `addToCart`, `updateCartItem`, `removeFromCart` using `'ICartRepository'` + `PrismaService`; `OrderService` exports `placeOrder`, `listUserOrders`, `getOrder`, `getAdminStats`, `listAdminOrders`, `updateOrderStatus` using `'IOrderRepository'`, `'ICartRepository'`, `'ICatalogServiceAdapter'`, `'IInventoryServiceAdapter'`, `PrismaService`, and `EventBus` (`OrderPlacedEvent`). `SalesModule` retains `CqrsModule` solely for `EventBus` and `PaymentEventsOrderHandler` (`@EventsHandler`).
Change: Replace Cart and Order Command/Query handlers plus inline `this.prisma` logic in `OrderController` (`getAdminStats`, `listAdminOrders`, `updateOrderStatus`) with `CartService` and `OrderService`; update `order.service.spec.ts` preserving all `placeOrder` unit test assertions (404/401/400, `idempotencyKey` dedupe, compensating stock release on error, `OrderPlacedEvent` publication).
Verify: `cd nexcart-be && npx tsc --noEmit && npx jest src/modules/sales && ! grep -rnE "CommandBus|QueryBus" src/modules/sales` passes with zero `CommandBus`/`QueryBus` matches.
Progress: done
Result: Refactored `SalesModule` to `CartService` and `OrderService` (moving Admin order routes out of `OrderController`), kept `EventBus` and `PaymentEventsOrderHandler`, removed 15 old handler/command/query files, updated `order.service.spec.ts`; `tsc --noEmit`, `3/3` suites (`10/10` tests), and grep passed.

### Task 5 — Refactor PaymentModule (`PaymentService`) retaining `EventBus` & Payment Aggregate, then verify full suite

Files:
- Create: `nexcart-be/src/modules/payment/payment.service.ts::PaymentService`
- Create/Merge spec: `nexcart-be/src/modules/payment/payment.service.spec.ts`
- Modify: `nexcart-be/src/modules/payment/payment.controller.ts::PaymentController`, `nexcart-be/src/modules/payment/payment.module.ts::PaymentModule`
- Remove: `nexcart-be/src/modules/payment/application/commands/**` (`initialize-payment.*`, `handle-webhook.*`)

Interfaces: `PaymentService` exposes `initializePayment(input)` and `handleWebhook(provider, payload, headers)` using `'IPaymentRepository'`, `'PaymentGatewayFactory'`, `PrismaService`, and `EventBus` (`publishAll(...)` for `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`); `PaymentModule` retains `CqrsModule` solely for `EventBus`.
Change: Replace `InitializePaymentHandler` and `HandleWebhookHandler` with `PaymentService`; wire `PaymentController` directly to `PaymentService`; consolidate all assertions from `initialize-payment.handler.spec.ts` and `handle-webhook.handler.spec.ts` into `payment.service.spec.ts`; verify zero remaining `CommandBus`/`QueryBus`/`@CommandHandler`/`@QueryHandler` symbols across `nexcart-be/src`.
Verify: `cd nexcart-be && DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexcart" npx prisma validate && npx prisma generate && npx tsc --noEmit && npm run test && npm run build && ! grep -rnE "CommandBus|QueryBus|@CommandHandler|@QueryHandler" src/` exits `0`.
Progress: done
Result: Refactored `PaymentModule` to `PaymentService` (`initializePayment`, `handleWebhook`), merged specs into `payment.service.spec.ts`, kept `EventBus`; `prisma validate/generate`, `tsc --noEmit`, Jest `12/12` suites (`42/42` tests), `nest build`, and zero-bus grep exited `0` (`EventBus`/`@EventsHandler` verified intact).

## Files inspected, no change

- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts` — already follows Service/Repository pattern without `@nestjs/cqrs`.
- `nexcart-be/src/modules/ai/` & `nexcart-be/src/modules/recommendation/` — already follow Service/Repository pattern without `@nestjs/cqrs`.
- `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts` & `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts` — domain invariants remain unchanged.

## Approval Gate

Status: approved

## Decision Log

- `A1` (2026-11-25): Selected **Option A** — remove all `CommandBus` and `QueryBus` usage across `nexcart-be/` (`Store`, `Catalog`, `IAM`, `Notification`, `Inventory`, `Sales`, `Payment`), relocate inline controller `PrismaService` calls into typed services, and retain `EventBus` (`@nestjs/cqrs`) exclusively for asynchronous cross-module domain events.
- `A2` (2026-11-25): Retain all `domain/` aggregates, entities, value objects, domain errors, ports, and `infrastructure/persistence/` repositories/mappers in `Inventory`, `Sales`, `Payment`, and `IAM` while preserving 100% HTTP/WebSocket API contract compatibility.
