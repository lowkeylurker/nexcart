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

### SALES-order-single-shop-and-compensating-release

The system SHALL assign placed orders (`POST /orders/place`) to the singleton active `Shop` with a valid buyer delivery address, enforce idempotency via `idempotencyKey` when supplied, and release reserved inventory items if reservation/persistence fails or if an admin transitions the order to `CANCELLED` or `FAIL`.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid buyer cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `ReleaseStockCommand` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/src/modules/sales/order.controller.ts`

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

1. **Cart (`GET /cart`, `POST /cart/items`, `PUT /cart/:cartId/items/:sku`, `DELETE /cart/:cartId/items/:sku`)**: `CartController` resolves `requireClerkId(user)` and dispatches `GetCartQuery`, `AddToCartCommand`, `UpdateCartItemCommand`, and `RemoveFromCartCommand`. Both `PUT` and `DELETE` pass caller `clerkId` into handlers to verify cart ownership (`401` on mismatch); `PrismaCartRepository` loads the buyer's 1:1 `Cart`, resolves `productVariantId` by `sku`, and saves item changes inside `prisma.$transaction`.
2. **Place order (`POST /orders/place`)**: Guarded by `ClerkAuthGuard`. `PlaceOrderHandler`:
   1. Checks `idempotencyKey` (header `idempotency-key` or `dto.idempotencyKey`) via `PrismaOrderRepository.findByIdempotencyKey` and returns any matching existing order immediately.
   2. Loads and validates the cart (exists, owned by caller's `clerkId`, non-empty) and resolves the buyer's delivery `Address` (`buyerAddressId` or default address) plus the singleton active `Shop` (`isDeleted: false`).
   3. Batch-fetches variant prices and `variantId` by `sku` via `CatalogServiceAdapter`.
   4. Reserves stock per item via `InventoryServiceAdapter.reserveStock` -> `ReserveStockCommand` ([INV-reserve-checks-available](inventory.md#inv-reserve-checks-available)), automatically releasing prior reserved items if a later SKU fails.
   5. Generates `ORD-<year>-<timestamp>-<rand>`, builds an `Order` via `OrderDomainService.convertCartToOrder`, persists `Order` + `OrderItem` rows (with `idempotencyKey`) inside `prisma.$transaction`, marks the cart `CHECKOUT`, saves the cart, and publishes `OrderPlacedEvent` on `EventBus` (releasing reserved stock if persistence/checkout fails).
3. **Read orders, Admin COD operations & payment event sync**:
   - Buyer routes: `GET /orders/user/me` (`ListUserOrdersHandler`) returns non-deleted buyer orders; `GET /orders/:orderNumber` (`GetOrderHandler`) enforces buyer ownership unless caller role is `Role.ADMIN`.
   - Admin routes (`@Roles(Role.ADMIN)`): `GET /orders/admin/stats` returns revenue aggregate (excluding `CANCELLED`/`FAIL`), status counts, customer/product counts, and recent orders; `GET /orders/admin` paginates orders by optional `status` and `search`; `PATCH /orders/:id/status` validates status via `UpdateOrderStatusDto`, blocks transitions from terminal `CANCELLED`/`SUCCESS`, updates status, and calls `inventoryAdapter.releaseStock` when marked `CANCELLED` or `FAIL`.
   - `PaymentEventsOrderHandler` listens to `PaymentCompletedEvent`, `PaymentFailedEvent`, and `PaymentRefundedEvent` to keep `Order` and `Inventory` synchronized.

## State changes

- `carts` & `cart_items`: created per `Buyer` (`buyerId` unique) and replaced atomically inside `prisma.$transaction` using `productVariantId` resolved by `sku`.
- `orders` & `order_items`: persisted inside `prisma.$transaction` on placement (`PENDING`), uniquely keyed on optional `idempotencyKey`, and transitioned by Admin (`PATCH /orders/:id/status`) or `PaymentEventsOrderHandler`.
- Observed remaining note: `PrismaCartRepository.findBySessionId` always returns `null` (guest carts unsupported).

## Side effects

- Dispatches `ReserveStockCommand` (with compensating `ReleaseStockCommand` on failure or admin `CANCELLED`/`FAIL`) and `ConfirmSaleCommand` / `ReleaseStockCommand` on payment events into `InventoryModule`.
- Publishes `OrderPlacedEvent` on `EventBus`, consumed by `OrderCreatedEventHandler` in `NotificationModule` to enqueue an `ORDER_UPDATE` notification.

## Authorization & constraints

- Both `CartController` and `OrderController` are protected by the global `ClerkAuthGuard` and resolve `requireClerkId(user)` or `user.buyerId`/`user.role`; ownership checks are enforced on `CartController` `PUT`/`DELETE`, `PlaceOrderHandler`, and `GetOrderHandler` (`ADMIN` exempt on `GET /orders/:orderNumber`). Admin order endpoints (`GET /orders/admin/stats`, `GET /orders/admin`, `PATCH /orders/:id/status`) require `@Roles(Role.ADMIN)`.
- DTO validation (`nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`): `AddToCartDto` requires `productId`, `sku`, and `quantity >= 1`; `UpdateCartItemDto` requires `quantity >= 0`; `PlaceOrderDto` requires `cartId` and accepts optional `buyerAddressId`, `shippingMethod` (`GHTK | GHN`), `shippingFee >= 0`, `note`, and `idempotencyKey`.
- Frontend/admin contract notes: `nexcart-fe/src/features/cart/cart.service.ts` posts `{ cart_id, product_variant_id, quantity }` to `POST /cart/items`; `nexcart-fe/src/app/(buyer)/cart/page.tsx` renders an ungrouped single-shop cart table; COD confirmation works without active online payment; `nexcart-admin/src/app/(dashboard)/page.tsx` calls `GET /orders/admin/stats` and `nexcart-admin/src/app/(dashboard)/orders/page.tsx` calls `GET /orders/admin` and `PATCH /orders/:id/status`.

## Error paths

- `400 Bad Request`: missing user/session identifier (`GetCartHandler`, `AddToCartHandler`), empty cart, missing active `Shop`, missing/unowned buyer address, insufficient stock (`PlaceOrderHandler`), terminal order transition (`CANCELLED` / `SUCCESS`), missing order identifier (`GetOrderHandler`), or DTO validation failures.
- `401 Unauthorized`: invalid/missing Clerk token (`ClerkAuthGuard`) or cart ownership mismatch (`PlaceOrderHandler`, `UpdateCartItemHandler`, `RemoveFromCartHandler`).
- `403 Forbidden`: non-owner buyer calling `GET /orders/:orderNumber` or non-`ADMIN` calling `/orders/admin*` / `PATCH /orders/:id/status`.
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
- `nexcart-admin/src/app/(dashboard)/page.tsx`
