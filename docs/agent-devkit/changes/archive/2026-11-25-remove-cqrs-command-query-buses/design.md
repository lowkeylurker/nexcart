# Remove Over-Engineered CQRS Command/Query Buses in nexcart-be

## Goal

Standardize `nexcart-be/` onto a uniform **Modular Monolith Service + Domain/Repository + `EventBus`** architecture by removing `CommandBus` and `QueryBus` across all 7 `@nestjs/cqrs` modules (`Store`, `Catalog`, `IAM`, `Notification`, `Inventory`, `Sales`, `Payment`), moving inline `PrismaService` calls out of controllers into typed NestJS services, and preserving domain aggregates, optimistic locking, cross-module `EventBus` domain events, and 100% HTTP/WebSocket contract compatibility.

## Previous work

- [BE Single-Shop Consolidation & Admin Refactor](../2026-11-24-be-single-shop-and-admin-refactor/design.md) — [tasks](../2026-11-24-be-single-shop-and-admin-refactor/tasks.md)

## Scope

In scope:
- **User-confirmed architectural decisions:**
  1. **Option A (Remove `CommandBus` & `QueryBus`, keep `EventBus`):** Replace all `@CommandHandler` / `@QueryHandler` classes and `CommandBus` / `QueryBus` injection in `StoreModule`, `CatalogModule`, `IamModule`, `NotificationModule`, `InventoryModule`, `SalesModule`, and `PaymentModule` with typed `@Injectable()` NestJS services. Retain `CqrsModule` and `EventBus` / `@EventsHandler` exclusively for asynchronous cross-module domain events (`OrderPlacedEvent`, `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`).
  2. **Preserve Domain & Persistence Layers:** Keep existing `domain/` aggregates, entities, value objects, domain errors, ports, domain services, and `infrastructure/persistence/` repositories/mappers intact in `InventoryModule`, `SalesModule`, `PaymentModule`, and `IamModule`.
- **Move inline controller DB logic into services:**
  - Relocate direct `this.prisma` calls from `ProductController`, `CategoryController`, `BrandController` into `CatalogService`, `CategoryService`, and `BrandService`.
  - Relocate Admin order endpoints (`GET /orders/admin/stats`, `GET /orders/admin`, `PATCH /orders/:id/status`) from `OrderController` into `OrderService`.
- **Update cross-module & test wiring:**
  - Replace `CommandBus` inside `InventoryServiceAdapter` with injected `InventoryService` (exported by `InventoryModule`), keeping compensating `releaseStock` behavior intact.
  - Consolidate duplicated `MAX_RETRIES = 3` optimistic-lock retry logic in `InventoryService` via a shared private helper.
  - Convert handler-level unit tests (`catalog-commands.spec.ts`, `place-order.handler.spec.ts`, `inventory-service.adapter.spec.ts`, `initialize-payment.handler.spec.ts`, `handle-webhook.handler.spec.ts`) and add `InventoryService` coverage without dropping any existing test cases.
- **Keep `nexcart-fe/` & `nexcart-admin/` unchanged:** Preserve every HTTP route, method, query parameter, request DTO, `ResponseInterceptor` envelope, status code, `@Public()` / `@Roles(...)` decorator, and WebSocket event.

Out of scope:
- Changing any Prisma schema model, SQL migration, seed data, HTTP route path, or FE/Admin code.
- Rewriting `EventEmitter2` (`UserApplicationService`), `ChatModule`, `AiModule`, or `RecommendationModule`.
- Removing Domain Aggregates, Value Objects, Ports, or Prisma Repositories (`Inventory`, `Sales`, `Payment`, `IAM`).

## Behavior

1. **Controllers stay transport-only:** Each HTTP controller binds DTOs, route params, and caller identity (`requireClerkId`, `requireUserId`, `user.buyerId`, `user.role`), then invokes strongly-typed methods on its injected service (`StoreService`, `CatalogService`, `CategoryService`, `BrandService`, `AddressService`, `ClerkWebhookController -> UserSyncService`, `NotificationService`, `InventoryService`, `CartService`, `OrderService`, `PaymentService`).
2. **Domain integrity preserved:**
   - `InventoryService` executes `InventoryItem` mutations (`reserveStock`, `releaseStock`, `confirmSale`, `adjustStock`) inside a shared `executeWithRetry` loop (`MAX_RETRIES = 3`) over `IInventoryRepository`, mapping `InsufficientStockDomainError` to `400` and exhausted `ConcurrencyError` to `409`.
   - `OrderService` preserves cart ownership validation, `idempotencyKey` deduplication, singleton active `Shop` resolution, multi-SKU compensating stock release via `InventoryServiceAdapter`, `OrderPlacedEvent` publication on `EventBus`, and Admin COD status transitions.
   - `PaymentService` preserves `InitializePayment` validation (`404` order missing, `403` ownership, `400` amount mismatch, `409` duplicate pending/completed), webhook signature verification, audit row persistence (`payment_transactions`), `Payment` aggregate transitions, and `EventBus.publishAll(...)` domain events.
3. **Cross-module communication:**
   - Synchronous (`SalesModule` -> `InventoryModule`): `InventoryServiceAdapter` injects `InventoryService` directly (instead of dispatching commands over `CommandBus`).
   - Asynchronous (`Sales`/`Payment` -> `Sales`/`Notification`): unchanged `EventBus` + `@EventsHandler` (`PaymentEventsOrderHandler`, `OrderCreatedEventHandler`, `PaymentCompletedEventHandler`).

## Edge cases

- **No `@EventsHandler` breakage when cleaning `CqrsModule`:** Modules that publish or listen to domain events (`SalesModule`, `PaymentModule`, `NotificationModule`) MUST retain `CqrsModule` in `imports` so NestJS registers `EventBus` and `@EventsHandler(...)` subscribers at startup. Conversely, `StoreModule`, `CatalogModule`, `InventoryModule`, and `IamModule` neither publish nor subscribe to `EventBus` events and drop `CqrsModule` cleanly.
- **No circular module dependency between `InventoryModule` and `SalesModule`:** `SalesModule` already imports `InventoryModule`; `InventoryModule` exports `InventoryService` without importing `SalesModule`, so dependency flow stays unidirectional (`SalesModule -> InventoryModule`).
- **Preserve controller return shapes for `ResponseInterceptor`:** Controllers returning plain payloads (`StoreController`, `ProductController`, `CategoryController`, `BrandController`, `AddressController`, `InventoryController`, `OrderController`) and controllers returning `{ message, data }` / `{ success, data }` (`NotificationController`, `PaymentController`, `CartController`) keep exact response structures so FE/Admin contracts never shift.
- **Dual IAM structure clarity:** `UserSyncService` injects `'IUserRepository'` (preserving Clerk upsert via `User` aggregate + `Email`/`UserRole` VOs) and `AddressService` enforces the first-default / single-default address rule in `BuyerAddress` without changing `UserApplicationService`.

## Interfaces

- `nexcart-be/src/modules/store/store.service.ts::StoreService`: `getStore()`, `updateStore(input)`.
- `nexcart-be/src/modules/catalog/catalog.service.ts::CatalogService`: `listProducts(query)`, `getProductDetails(id?, slug?)`, `createProduct(input)`, `updateProduct(id, dto)`, `deleteProduct(id)`, `publishProduct(id, userRole)`.
- `nexcart-be/src/modules/catalog/category.service.ts::CategoryService`: `listCategories(parentId?)`, `getCategoryBySlug(slug)`, `createCategory(dto)`, `updateCategory(id, dto)`, `deleteCategory(id)`.
- `nexcart-be/src/modules/catalog/brand.service.ts::BrandService`: `listBrands()`, `createBrand(dto)`, `updateBrand(id, dto)`, `deleteBrand(id)`.
- `nexcart-be/src/modules/iam/address.service.ts::AddressService`: `createAddress(input)` + `nexcart-be/src/modules/iam/user-sync.service.ts::UserSyncService`: `syncUser(input)`.
- `nexcart-be/src/modules/notification/notification.service.ts::NotificationService`: reuse existing `findAll(userId)` (`PrismaNotificationRepository.findByUser`).
- `nexcart-be/src/modules/inventory/inventory.service.ts::InventoryService`: `getInventory(sku)`, `createInventoryItem(input)`, `adjustStock(sku, delta, reason)`, `reserveStock(sku, amount, reason)`, `releaseStock(sku, amount, reason)`, `confirmSale(sku, amount, reason)`.
- `nexcart-be/src/modules/sales/cart.service.ts::CartService`: `getCart(userId, sessionId?)`, `addToCart(input)`, `updateCartItem(cartId, sku, quantity, userId)`, `removeFromCart(cartId, sku, userId)`.
- `nexcart-be/src/modules/sales/order.service.ts::OrderService`: `placeOrder(input)`, `listUserOrders(userId)`, `getOrder(id?, orderNumber?, callerBuyerId?, callerRole?)`, `getAdminStats()`, `listAdminOrders(query)`, `updateOrderStatus(id, status)`.
- `nexcart-be/src/modules/payment/payment.service.ts::PaymentService`: `initializePayment(input)`, `handleWebhook(provider, payload, headers)`.

## Verification

- `cd nexcart-be && DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexcart" npx prisma validate && npx prisma generate && npx tsc --noEmit && npm run test && npm run build` exits `0`.
- `grep -rnE "CommandBus|QueryBus|@CommandHandler|@QueryHandler" nexcart-be/src` returns empty (`0` matches).
- `grep -rnE "OrderPlacedEvent|PaymentCompletedEvent|PaymentFailedEvent|PaymentRefundedEvent" nexcart-be/src` confirms `EventBus` and `@EventsHandler` bindings remain intact.
- `node "/home/levion/Documents/projects/nexcart/.agents/skills/document-wiki/scripts/validate-llm-wiki.mjs" "/home/levion/Documents/projects/nexcart"` and `git diff --check` exit `0` after `delta.md` merge and wiki updates.

## Related context

- [Backend DDD + CQRS Architecture Guide](../../../../llm/architecture/backend-ddd-cqrs.md)
- [IAM & Users](../../../../llm/domains/iam.md)
- [Catalog](../../../../llm/domains/catalog.md)
- [Inventory](../../../../llm/domains/inventory.md)
- [Store (Shops)](../../../../llm/domains/store.md)
- [Sales (Cart & Orders)](../../../../llm/domains/sales.md)
- [Payment](../../../../llm/domains/payment.md)
- [Notification](../../../../llm/domains/notification.md)
