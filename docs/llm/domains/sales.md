# Sales (Cart & Orders)

Covers shopping cart operations, order placement orchestration, order status transitions, and order queries across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/`.

## Requirements

### SALES-cart-quantity-zero-removes

The system SHALL remove an item from the cart when its quantity is updated to `0` or less.

#### Scenario: updating cart item quantity to zero removes it

- GIVEN a cart containing an item with SKU `SKU-1`
- WHEN `PUT /cart/:cartId/items/SKU-1` is called with `{ quantity: 0 }`
- THEN `Cart.updateItemQuantity` removes `SKU-1` from the cart and `UpdateCartItemHandler` persists the updated cart

Evidence: `nexcart-be/src/modules/sales/cart.controller.ts`, `nexcart-be/src/modules/sales/application/commands/update-cart-item.handler.ts`, `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`

### SALES-order-ownership-and-nonempty

The system SHALL reject placing an order when the cart does not exist (`404`), belongs to another user (`401`), or is empty (`400`).

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `PlaceOrderHandler` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items
- WHEN `POST /orders/place` is called
- THEN `PlaceOrderHandler` throws `HttpException` with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`

### SALES-order-reserves-stock-before-creation

The system SHALL reserve inventory stock for every item in the cart via `InventoryModule` before converting the cart into an order and publishing `OrderPlacedEvent`.

#### Scenario: out-of-stock item blocks order placement

- GIVEN a non-empty cart containing an item whose requested quantity exceeds available inventory
- WHEN `POST /orders/place` is called
- THEN `InventoryServiceAdapter.reserveStock` dispatches `ReserveStockCommand`, fails on insufficient stock, and `PlaceOrderHandler` throws `HttpException` (`400 Bad Request`) without publishing `OrderPlacedEvent`

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`

### SALES-order-single-seller-and-compensating-release

The system SHALL restrict `POST /orders/place` to single-seller carts with a valid buyer address and release all previously reserved inventory items if any SKU reservation or order persistence step fails.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid single-seller cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `ReleaseStockCommand` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`

### SALES-order-status-transitions

The system SHALL enforce valid `Order` aggregate transitions: only unpaid, non-cancelled orders can be marked paid or cancelled; only `PAID` orders can be completed; and only orders with `paymentStatus === PAID` can be refunded.

#### Scenario: cancelling a paid order rejected

- GIVEN an `Order` aggregate with `status: PAID`
- WHEN `order.cancel()` is invoked
- THEN the aggregate throws an error preventing cancellation

Evidence: `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`

### SALES-payment-event-sync

The system SHALL confirm the order (`CONFIRMED`) and finalize inventory sale (`ConfirmSaleCommand`) on `PaymentCompletedEvent`, and cancel pending orders (`CANCELLED`) while releasing reserved stock on `PaymentFailedEvent`.

#### Scenario: payment completion confirms order and deducts inventory

- GIVEN an `Order` in `PENDING` status with reserved inventory
- WHEN `PaymentCompletedEvent` is published for that order
- THEN `PaymentEventsOrderHandler` transitions the order via `markAsPaid()` to `CONFIRMED` and dispatches `ConfirmSaleCommand` for each order item

Evidence: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`

## Flow

1. **Cart (`GET /cart`, `POST /cart/items`, `PUT /cart/:cartId/items/:sku`, `DELETE /cart/:cartId/items/:sku`)**: `CartController` dispatches `GetCartQuery`, `AddToCartCommand`, `UpdateCartItemCommand`, and `RemoveFromCartCommand`. `PrismaCartRepository` loads the buyer's 1:1 `Cart` (hydrating `userId` with `buyer.user.clerkId`), resolves `productVariantId` by `sku`, and saves item changes inside `prisma.$transaction`.
2. **Place order (`POST /orders/place`)**: Guarded by `ClerkAuthGuard`. `PlaceOrderHandler`:
   1. Loads and validates the cart (exists, owned by caller's `clerkId`, non-empty).
   2. Batch-fetches variant prices, `variantId`, `sellerId`, and `shopId` by `sku` via `CatalogServiceAdapter` and enforces single-seller carts + a buyer-owned delivery `Address` (`buyerAddressId` or default address).
   3. Reserves stock per item via `InventoryServiceAdapter.reserveStock` -> `ReserveStockCommand` ([INV-reserve-checks-available](inventory.md#inv-reserve-checks-available)), automatically releasing prior reserved items if a later SKU fails.
   4. Generates `ORD-<year>-<timestamp>-<rand>`, builds an `Order` via `OrderDomainService.convertCartToOrder`, persists `Order` + `OrderItem` rows inside `prisma.$transaction` via `PrismaOrderRepository.create`, marks the cart `CHECKOUT`, saves the cart, and publishes `OrderPlacedEvent` on `EventBus` (releasing reserved stock if persistence/checkout fails).
3. **Read orders & payment event sync (`GET /orders/user/me`, `GET /orders/:orderNumber`)**: Guarded by `ClerkAuthGuard`. `ListUserOrdersHandler` resolves `Buyer` by `user.clerkId` and returns non-deleted orders ordered by `createdAt desc`. `GetOrderHandler` looks up an order by unique `orderCode`. `PaymentEventsOrderHandler` listens to `PaymentCompletedEvent`, `PaymentFailedEvent`, and `PaymentRefundedEvent` to keep `Order` and `Inventory` synchronized.

## State changes

- `carts` & `cart_items`: created per `Buyer` (`buyerId` unique) and replaced atomically inside `prisma.$transaction` using `productVariantId` resolved by `sku`.
- `orders` & `order_items`: persisted inside `prisma.$transaction` on placement (`PENDING`), then transitioned by `PaymentEventsOrderHandler` (`CONFIRMED` on `PaymentCompletedEvent`, `CANCELLED` on `PaymentFailedEvent` / `PaymentRefundedEvent`).
- Observed remaining gaps: `PrismaCartRepository.findBySessionId` always returns `null` (guest carts unsupported); `PlaceOrderHandler` does not yet enforce `idempotencyKey` deduplication.

## Side effects

- Dispatches `ReserveStockCommand` (with compensating `ReleaseStockCommand` on failure) and `ConfirmSaleCommand` / `ReleaseStockCommand` on payment events into `InventoryModule`.
- Publishes `OrderPlacedEvent` on `EventBus`, consumed by `OrderCreatedEventHandler` in `NotificationModule` to enqueue an `ORDER_UPDATE` notification.

## Authorization & constraints

- Both `CartController` and `OrderController` are protected by the global `ClerkAuthGuard` and resolve `requireClerkId(user)`; `CartController` `PUT`/`DELETE` and `GET /orders/:orderNumber` still do not verify resource ownership.
- DTO validation (`nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`): `AddToCartDto` requires `productId`, `sku`, and `quantity >= 1`; `UpdateCartItemDto` requires `quantity >= 0`; `PlaceOrderDto` requires `cartId` and accepts optional `buyerAddressId`, `shippingMethod` (`GHTK | GHN`), `shippingFee >= 0`, and `note`.
- Frontend/admin contract notes: `nexcart-fe/src/features/cart/cart.service.ts` sends `{ cart_id, product_variant_id, quantity }` to `POST /cart/items`; `PlaceOrderPayload` in `nexcart-fe/src/features/order/order.service.ts` includes `buyerAddressId`, `shippingMethod`, `shippingFee`, and `note`; `nexcart-fe/src/app/(buyer)/cart/page.tsx` renders an ungrouped single-shop cart table; buyer checkout confirmation calls `POST /orders/create-momo-payment`; seller orders UI was pruned; `nexcart-admin/src/app/(dashboard)/orders/page.tsx` is a placeholder page.

## Error paths

- `400 Bad Request`: missing user/session identifier (`GetCartHandler`, `AddToCartHandler`), empty cart, multi-seller cart, missing/unowned buyer address, insufficient stock (`PlaceOrderHandler`), missing order identifier (`GetOrderHandler`), or DTO validation failures.
- `401 Unauthorized`: invalid/missing Clerk token (`ClerkAuthGuard`) or cart ownership mismatch (`PlaceOrderHandler`).
- `404 Not Found`: cart, cart item SKU (`UpdateCartItemHandler`), order, or inventory SKU not found.
- `409 Conflict`: inventory optimistic-lock retry exhaustion during reservation.
- `500 Internal Server Error`: unhandled domain `Error`.

## Tests

- `nexcart-be/src/modules/sales/application/commands/place-order.handler.spec.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.spec.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.spec.ts`

(Verified via Jest 29.7.0 `npm run test` covering multi-seller rejection, address checks, partial/post-reservation `releaseStock` compensation, and `Payment` event order sync.)

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](catalog.md)
- [Inventory](inventory.md)
- [Payment](payment.md)
- [Notification](notification.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`
- `nexcart-be/src/modules/sales/application/commands/add-to-cart.handler.ts`
- `nexcart-be/src/modules/sales/application/commands/place-order.handler.spec.ts`
- `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`
- `nexcart-be/src/modules/sales/application/commands/remove-from-cart.handler.ts`
- `nexcart-be/src/modules/sales/application/commands/update-cart-item.handler.ts`
- `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
- `nexcart-be/src/modules/sales/application/events/order-placed.event.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.spec.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`
- `nexcart-be/src/modules/sales/application/queries/get-cart.handler.ts`
- `nexcart-be/src/modules/sales/application/queries/get-order.handler.ts`
- `nexcart-be/src/modules/sales/application/queries/list-user-orders.handler.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`
- `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`
- `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/catalog-service.adapter.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.spec.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/cart.mapper.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/order.mapper.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`
- `nexcart-be/src/modules/sales/order.controller.ts`
- `nexcart-fe/src/app/(buyer)/cart/page.tsx`
- `nexcart-fe/src/app/(buyer)/checkout/[step]/page.tsx`
- `nexcart-fe/src/features/cart/cart.service.ts`
- `nexcart-fe/src/features/order/order.service.ts`
- `nexcart-admin/src/app/(dashboard)/orders/page.tsx`
