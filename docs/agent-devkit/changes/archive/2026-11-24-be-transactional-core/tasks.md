# BE Transactional Core Refactor tasks

## Design

[BE Transactional Core Refactor (Phase 2 of 3)](design.md)

## Global Constraints

- Wrap `PrismaInventoryRepository.save()` (`updateMany` + `stockTransaction.createMany`) inside `prisma.$transaction`.
- Resolve `ProductVariant` by exact `sku` (including `variantId`, `sellerId`, and active `shopId`) rather than product `slug` or `parseInt(item.getId())`.
- `POST /orders/place` accepts single-seller carts only (`400 Bad Request` for multi-seller carts) and requires a buyer-owned `Address` (`buyerAddressId` or buyer's `isDefault`).
- Any reservation or persistence failure after reserving stock must release previously reserved SKUs via `ReleaseStockCommand`.
- `HandleWebhookHandler` must publish domain events onto `EventBus`, and `PaymentEventsOrderHandler` must handle `PaymentCompletedEvent` / `PaymentFailedEvent` / `PaymentRefundedEvent` safely without throwing unhandled errors on already-transitioned orders.

## Impact map

Entry: `nexcart-be/src/modules/sales/cart.controller.ts::CartController`, `nexcart-be/src/modules/sales/order.controller.ts::OrderController`, `nexcart-be/src/modules/payment/payment.controller.ts::PaymentController`, and `HandleWebhookHandler` -> `EventBus`
Flow: `POST /cart/items` -> `CartMapper`/`PrismaCartRepository` (`$transaction`); `POST /orders/place` -> `PlaceOrderHandler` -> `CatalogServiceAdapter` (by SKU) + buyer `Address` check -> `InventoryServiceAdapter.reserveStock` (with rollback) -> `PrismaOrderRepository.create` (`$transaction`) -> `Cart.markAsCheckout` -> `OrderPlacedEvent`; `POST /payments/init` -> `InitializePaymentHandler` (order ownership & amount check); `POST /payments/webhook/:provider` -> `HandleWebhookHandler` -> `EventBus.publishAll` -> `PaymentCompletedEventHandler` (`NotificationModule`) & `PaymentEventsOrderHandler` (`SalesModule`) -> `ConfirmSaleCommand` / `ReleaseStockCommand`
State changes: `carts`/`cart_items` (`productVariantId` fixed), `inventory_items` + `stock_transactions` (atomic `$transaction`), `orders`/`order_items` (created and transitioned `PENDING` -> `CONFIRMED` / `CANCELLED`), `payments` (`transactionId`, `paidAt`, `status`), `payment_transactions`
External effects: `OrderPlacedEvent` & `PaymentCompletedEvent` -> BullMQ `'notification-jobs'` -> Socket.IO `/notifications`
Change candidates: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/cart.mapper.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/catalog-service.adapter.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`, `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`, `nexcart-be/src/modules/sales/domain/ports/i-catalog-service.adapter.ts`, `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.command.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`, `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/sales.module.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`, `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`, `nexcart-be/src/modules/payment/payment.module.ts`
Verification: `npx prisma generate && npx tsc --noEmit && npm run build`, `prettier --check`, `ts-node` runtime assertion suite covering inventory transaction + compensating release + order creation + payment verification & event sync, `validate-llm-wiki.mjs`, `git diff --check`
Verified at: 21bcef84d026dd7df7fce68fdf10e5f49c8b009e

## Tasks

### Task 1 — Make `PrismaInventoryRepository.save` atomic and add compensating release in `InventoryServiceAdapter`

Files: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts::PrismaInventoryRepository`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts::InventoryServiceAdapter`
Interfaces: Provides atomic stock mutation + ledger persistence and rollback-safe batch `reserveStock` for `PlaceOrderHandler` (Task 3).
Change: Wrap `updateMany` optimistic lock check and `stockTransaction.createMany` inside `this.prisma.$transaction(...)` in `PrismaInventoryRepository.save`; update `InventoryServiceAdapter.reserveStock` to track succeeded SKU reservations and call `this.releaseStock(reservedSoFar)` if a subsequent SKU throws before rethrowing.
Verify: Run `npx tsc --noEmit` in `nexcart-be/` and `ts-node` runtime assertion verifying `SKU-1` is released when `SKU-2` reservation throws.
Progress: done
Result: npx tsc --noEmit passed (0 errors); ts-node assertion confirmed $transaction wrap on PrismaInventoryRepository.save and ReleaseStockCommand compensation when SKU-2 fails

### Task 2 — Fix `CartMapper`, `PrismaCartRepository`, and `CatalogServiceAdapter` SKU lookup

Files: `nexcart-be/src/modules/sales/infrastructure/persistence/cart.mapper.ts::CartMapper`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts::PrismaCartRepository`, `nexcart-be/src/modules/sales/domain/ports/i-catalog-service.adapter.ts::ICatalogServiceAdapter`, `nexcart-be/src/modules/sales/infrastructure/adapters/catalog-service.adapter.ts::CatalogServiceAdapter`, `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts::ProductPriceInfo`
Interfaces: Consumes `Cart` domain aggregate; produces accurate `cart.userId` (`clerkId`), `productVariantId` persistence in `cart_items`, and `ProductPriceInfo` (`productId`, `variantId`, `sellerId`, `shopId`, `price`) by SKU for Task 3.
Change: Include `buyer.user.clerkId` in `PrismaCartRepository` queries so `CartMapper.toDomain` sets `cart.userId` to `clerkId`; fix `PrismaCartRepository.save` and `create` to resolve `productVariantId` by `sku` inside `prisma.$transaction`; update `CatalogServiceAdapter.getProductPrices` to query `productVariant` by `sku` (including `product` and `shopProductVariants` / `seller.shops`) and compute effective variant price `price * (1 - discount / 100)`.
Verify: Run `npx tsc --noEmit` in `nexcart-be/` and `ts-node` check verifying `CartMapper.toDomain` exposes `clerkId` and `CatalogServiceAdapter` maps variant ID/price/sellerId/shopId by SKU.
Progress: done
Result: npx tsc --noEmit passed (0 errors); ts-node assertions confirmed CartMapper clerkId/variantId mapping and CatalogServiceAdapter SKU lookup with discount calculation

### Task 3 — Implement `PrismaOrderRepository.create` and complete `PlaceOrderHandler` with compensation

Files: `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts::Order`, `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts::OrderDomainService`, `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts::PlaceOrderDto`, `nexcart-be/src/modules/sales/application/commands/place-order.command.ts::PlaceOrderCommand`, `nexcart-be/src/modules/sales/order.controller.ts::OrderController`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts::PlaceOrderHandler`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts::PrismaOrderRepository`
Interfaces: Consumes Task 1 `InventoryServiceAdapter` rollback and Task 2 `Cart` + `ProductPriceInfo`; produces persisted `Order` rows and `OrderPlacedEvent` for Task 4–5.
Change: Add optional `buyerAddressId`, `shippingMethod`, `shippingFee`, and `note` to `PlaceOrderDto` / `PlaceOrderCommand` / `Order`; validate single-seller cart (`400` if multiple sellers or missing shop) and buyer-owned delivery `Address` (`400` if missing/unowned); implement `PrismaOrderRepository.create(order)` inside `prisma.$transaction` creating `Order` + `OrderItem` rows (using `variantId`); wrap post-reservation steps in `PlaceOrderHandler` with compensating `inventoryAdapter.releaseStock` on failure.
Verify: Run `npx tsc --noEmit` in `nexcart-be/` and `ts-node` assertions verifying multi-seller rejection (`400`), missing address rejection (`400`), order creation persistence, and compensating `releaseStock` when `orderRepository.create` fails.
Progress: done
Result: npx tsc --noEmit passed (0 errors); ts-node assertions verified multi-seller 400, missing address 400, $transaction order creation, and compensating releaseStock on create failure

### Task 4 — Harden `InitializePaymentHandler` & `PrismaPaymentRepository`, and publish events in `HandleWebhookHandler`

Files: `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts::PrismaPaymentRepository`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts::InitializePaymentHandler`, `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts::HandleWebhookHandler`, `nexcart-be/src/modules/payment/payment.module.ts::PaymentModule`
Interfaces: Reads `Order` + `buyer.user` from Prisma; emits `PaymentCompletedEvent`, `PaymentFailedEvent`, and `PaymentRefundedEvent` onto `EventBus` for `NotificationModule` and Task 5.
Change: Update `PrismaPaymentRepository` to persist `transactionId` and `paidAt` (when `COMPLETED`) and hydrate `userId` via `order.buyer.userId`; update `InitializePaymentHandler` to verify the order exists (`404 NotFoundException`), belongs to `userId` (`403 ForbiddenException`), and matches `amount === order.finalPrice` (`400 BadRequestException`); inject `EventBus` into `HandleWebhookHandler` and publish `payment.getDomainEvents()` across `completed`, `failed`, and `refunded` transitions before clearing.
Verify: Run `npx tsc --noEmit` in `nexcart-be/` and `ts-node` assertions verifying `InitializePaymentHandler` (`404`, `403`, `400`) and `HandleWebhookHandler` publishing `PaymentCompletedEvent` with non-empty `userId`.
Progress: done
Result: npx tsc --noEmit & npm run build passed (0 errors); ts-node assertions verified 404/403/400 checks on InitializePaymentHandler and EventBus.publishAll on HandleWebhookHandler with internal userId

### Task 5 — Add `PaymentEventsOrderHandler` in `SalesModule` to sync `Order` status and inventory sale

Files: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts::PaymentEventsOrderHandler`, `nexcart-be/src/modules/sales/sales.module.ts::SalesModule`
Interfaces: Consumes `PaymentCompletedEvent`, `PaymentFailedEvent`, and `PaymentRefundedEvent` from Task 4, `IOrderRepository` from Task 3, and `IInventoryServiceAdapter` (`confirmSale`, `releaseStock`) from Task 1.
Change: Implement `@EventsHandler(PaymentCompletedEvent, PaymentFailedEvent, PaymentRefundedEvent)` (or dedicated handler classes registered in `SalesModule` `EventHandlers`) that loads `Order` by `orderId`, transitions `PENDING_PAYMENT` -> `PAID` (`CONFIRMED`) + calls `inventoryAdapter.confirmSale` on `PaymentCompletedEvent`, transitions `PENDING_PAYMENT` -> `CANCELLED` + calls `inventoryAdapter.releaseStock` on `PaymentFailedEvent`, and calls `order.refund()` on `PaymentRefundedEvent` when paid, logging and exiting cleanly if order is missing or already in target state.
Verify: Run `npx tsc --noEmit && npm run build` in `nexcart-be/` and `ts-node` assertions verifying `PaymentCompletedEvent` confirms order + calls `confirmSale` and `PaymentFailedEvent` cancels order + releases stock.
Progress: done
Result: npx tsc --noEmit & npm run build passed (0 errors); ts-node assertions verified PaymentCompletedEvent -> PAID + confirmSale and PaymentFailedEvent -> CANCELLED + releaseStock

## Files inspected, no change

- `nexcart-be/prisma/schema.prisma` — verified `Order`, `OrderItem`, `Payment`, `PaymentTransaction`, `Cart`, `CartItem`, `ShippingMethod`, and `InventoryItem` columns and constraints.
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts` — already consumes `PaymentCompletedEvent` and relies on non-empty `event.userId`.
- `nexcart-be/src/modules/payment/domain/events/payment-completed.event.ts` — verified event payload fields (`paymentId`, `orderId`, `userId`, `amount`, `currency`, `completedAt`).
- `nexcart-be/src/modules/payment/domain/events/payment-failed.event.ts` — verified event payload fields.
- `nexcart-be/src/modules/payment/domain/events/payment-refunded.event.ts` — verified event payload fields.

## Approval Gate

Status: approved

## Decision Log

None.
