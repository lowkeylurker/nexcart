# BE Transactional Core Refactor (Phase 2 of 3)

This design covers **Phase 2 (Transactional Core)** of the three-phase `nexcart-be/` architecture refactor (following archived Phase 1: Core Foundation; preceding Phase 3: Module Simplification & Test Expansion).

## Goal

Make the `Cart` → `Order` → `Inventory` → `Payment` → `Notification` transactional lifecycle end-to-end atomic, verifiable, and event-driven in `nexcart-be/`.

## Scope

In scope:
- Fix `CartMapper` and `PrismaCartRepository` so `cart.userId` consistently uses `clerkId` (or maps buyer ownership accurately), `CartMapper.toPersistence` resolves real `ProductVariant.id` by `sku`, and `PrismaCartRepository.save` persists valid `cart_items` inside `prisma.$transaction`.
- Fix `CatalogServiceAdapter.getProductPrices` (and add a SKU-based lookup query in `CatalogModule` if needed, or query `prisma.productVariant` cleanly via `CatalogModule` query handler) to return `{ productId, variantId, sellerId, shopId, sku, name, price }` keyed by `sku`.
- Complete `Order` persistence and `PlaceOrderHandler`:
  - Extend `PlaceOrderDto` (`nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`) with optional `buyerAddressId?: number`, `shippingMethod?: ShippingMethod` (default `GHN`), `shippingFee?: number` (default `0`), and `note?: string`.
  - Enforce single-seller/shop cart validation in `PlaceOrderHandler` (reject multi-seller carts with `400 Bad Request`).
  - Resolve the buyer's delivery address (`buyerAddressId` belonging to buyer, or buyer's `isDefault` address; `400 Bad Request` if missing/not owned).
  - Implement `PrismaOrderRepository.create(order)` inside `prisma.$transaction` creating `Order` and nested `OrderItem` rows (`productVariantId`, `quantity`, `priceAtPurchase`).
  - Add compensating inventory release (`releaseStock`) in both `InventoryServiceAdapter.reserveStock()` (when a later SKU fails) and `PlaceOrderHandler` (when price lookup, address resolution, order persistence, or cart checkout fails after stock reservation).
- Wrap `PrismaInventoryRepository.save()` (`updateMany` optimistic lock + `stockTransaction.createMany`) inside `prisma.$transaction` so stock counts and audit ledger stay atomic.
- Harden `PaymentModule` and wire `Payment` → `Sales` / `Notification` events:
  - Update `InitializePaymentHandler` to verify the target `Order` exists (`404`), belongs to the authenticated caller (`403`), and matches `amount === order.finalPrice` (`400`, or reject mismatch).
  - Update `PrismaPaymentRepository.save()` to persist `transactionId`, `paidAt`, and hydrate `userId` from `order.buyer.userId` (and `Order.buyer` relation on `findByOrderId` / `findByGatewayTransactionId`).
  - Update `HandleWebhookHandler` to publish queued `Payment` domain events via `EventBus.publishAll(payment.getDomainEvents())` before calling `payment.clearDomainEvents()`.
  - Add `PaymentEventsOrderHandler` in `SalesModule` handling `PaymentCompletedEvent` (transition `Order` via `markAsPaid()`, persist `CONFIRMED`, and call `InventoryServiceAdapter.confirmSale(...)`) and `PaymentFailedEvent` / `PaymentRefundedEvent` (cancel `Order` when applicable and call `InventoryServiceAdapter.releaseStock(...)`).

Out of scope (deferred to Phase 3 or separate features):
- Implementing a real MoMo payment gateway adapter in `PaymentGatewayFactory` (only existing `STRIPE` mock and `COD` gateways are wired).
- Multi-seller order splitting in `POST /orders/place`.
- Refactoring `CatalogModule` `ProductMapper` or `ChatController` Prisma queries (Phase 3).

## Behavior

1. **Cart Persistence**: `CartMapper.toDomain` carries `clerkId` (from `cart.buyer.user.clerkId`) and `variantId` on each `CartItem`. `PrismaCartRepository.save()` resolves `productVariantId` by `sku` (never `parseInt(item.getId())`) and replaces `cart_items` inside `prisma.$transaction`.
2. **Order Placement & Compensating Release**:
   - `PlaceOrderHandler` loads the cart (`404` if missing), checks caller ownership (`401` if `cart.getUserId() !== command.userId`), checks non-empty (`400`), resolves `CatalogServiceAdapter` SKU metadata (requiring a single `sellerId` and valid `shopId`, else `400`), and validates the buyer's `Address` (`buyerAddressId` owned by buyer or buyer's `isDefault`, else `400`).
   - `InventoryServiceAdapter.reserveStock()` reserves each SKU sequentially; if item `k` fails, it automatically calls `releaseStock` on items `0..k-1` before rethrowing.
   - `PlaceOrderHandler` builds the `Order`, persists it via `PrismaOrderRepository.create()`, marks the cart `CHECKOUT`, and publishes `OrderPlacedEvent`. If any step after reservation throws, `PlaceOrderHandler` calls `releaseStock()` for all reserved items before rethrowing.
3. **Atomic Inventory Mutation**: `PrismaInventoryRepository.save()` executes `inventoryItem.updateMany` (checking `version: currentVersion - 1`) and `stockTransaction.createMany` inside a single `prisma.$transaction`.
4. **Payment Initialization & Event Synchronization**:
   - `InitializePaymentHandler` verifies `Order` existence (`404`), buyer ownership via `clerkId` (`403`), and `amount === order.finalPrice` (`400`), then persists `Payment` (`PENDING`). `COD` orders return `{ paymentId }` while leaving `Order` in `PENDING`.
   - `HandleWebhookHandler` verifies signature (`400`), writes `payment_transactions`, transitions `Payment` (`complete`, `fail`, or `refund`), persists `transactionId` and `paidAt`, and publishes domain events onto `EventBus`.
   - `PaymentCompletedEventHandler` (`NotificationModule`) receives `PaymentCompletedEvent` with a valid internal `userId` UUID (`order.buyer.userId`).
   - `PaymentEventsOrderHandler` (`SalesModule`) reacts to `PaymentCompletedEvent` by calling `order.markAsPaid()`, saving `Order` (`CONFIRMED`), and invoking `InventoryServiceAdapter.confirmSale(...)`; on `PaymentFailedEvent`, if the order is still unpaid (`PENDING_PAYMENT`), it calls `order.cancel()`, saves `Order` (`CANCELLED`), and calls `InventoryServiceAdapter.releaseStock(...)`.

## Edge cases

- **Multi-seller cart checkout**: Cart contains items belonging to two different `sellerId`s → rejected with `400 Bad Request` (`'Order placement is limited to a single seller per order'`) before reserving stock.
- **Partial reservation failure**: Cart has `[SKU-A, SKU-B]`; `SKU-A` succeeds, `SKU-B` throws `InsufficientStockDomainError` → `InventoryServiceAdapter.reserveStock` immediately releases `SKU-A` and propagates the `400` error.
- **Post-reservation order failure**: Stock reserved successfully, then `PrismaOrderRepository.create` throws → `PlaceOrderHandler` calls `releaseStock` for all items in the reservation batch and propagates the error.
- **Duplicate webhook delivery**: `HandleWebhookHandler` checks `payment.isPending()` before `complete()` and `payment.canBeRefunded()` before `refund()`, avoiding duplicate `PaymentCompletedEvent` or `confirmSale` execution.
- **Payment failure on already cancelled/paid order**: `PaymentEventsOrderHandler` checks `order.getStatus()` before transitioning (`cancel()` only when `PENDING_PAYMENT`, `refund()` only when `paymentStatus === PAID`), preventing unhandled domain `Error` crashes during async event handling.
- **Missing buyer address or unowned address**: `PlaceOrderDto.buyerAddressId` points to an address not belonging to the caller's `Buyer`, or buyer has no addresses → rejected with `400 Bad Request` before stock reservation.

## Interfaces

- `PlaceOrderDto` (`nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`):
  ```ts
  cartId: string
  idempotencyKey?: string
  buyerAddressId?: number
  shippingMethod?: ShippingMethod // 'GHTK' | 'GHN'
  shippingFee?: number
  note?: string
  ```
- `ProductPriceInfo` (`nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`): extended with `variantId: number`, `sellerId: string`, `shopId: number` so `Order` persistence has all required Prisma foreign keys without guessing.
- `Order` aggregate (`nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`): carries optional persistence metadata (`buyerId`, `sellerId`, `shopId`, `buyerAddressId`, `shippingMethod`, `shippingFee`, `note`) set by `OrderDomainService.convertCartToOrder` and consumed by `PrismaOrderRepository.create`.

## Verification

- `nexcart-be`: `npx prisma generate && npx tsc --noEmit && npm run build && npx prettier --check` on all modified files.
- Runtime verification via `ts-node` (and `.spec.ts` unit tests aligned with `jest`):
  - `InventoryServiceAdapter.reserveStock` compensating release when second SKU fails.
  - `PlaceOrderHandler` compensating release when `orderRepository.create` fails, plus single-seller and address validation checks.
  - `InitializePaymentHandler` rejecting unknown order (`404`), non-owner (`403`), and amount mismatch (`400`).
  - `HandleWebhookHandler` publishing `PaymentCompletedEvent` with non-empty `userId` to `EventBus`, and `PaymentEventsOrderHandler` updating `Order` + invoking `confirmSale`.
- `validate-llm-wiki.mjs` and `git diff --check`.

## Related context

- [Architecture Overview](../../../../../docs/llm/architecture/overview.md)
- [Sales (Cart & Orders)](../../../../../docs/llm/domains/sales.md)
- [Inventory](../../../../../docs/llm/domains/inventory.md)
- [Payment](../../../../../docs/llm/domains/payment.md)
- [Notification](../../../../../docs/llm/domains/notification.md)
- [Catalog](../../../../../docs/llm/domains/catalog.md)
