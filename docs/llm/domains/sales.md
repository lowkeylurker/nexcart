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

### SALES-order-status-transitions

The system SHALL enforce valid `Order` aggregate transitions: only unpaid, non-cancelled orders can be marked paid or cancelled; only `PAID` orders can be completed; and only orders with `paymentStatus === PAID` can be refunded.

#### Scenario: cancelling a paid order rejected

- GIVEN an `Order` aggregate with `status: PAID`
- WHEN `order.cancel()` is invoked
- THEN the aggregate throws an error preventing cancellation

Evidence: `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`

## Flow

1. **Cart (`GET /cart`, `POST /cart/items`, `PUT /cart/:cartId/items/:sku`, `DELETE /cart/:cartId/items/:sku`)**: `CartController` dispatches `GetCartQuery`, `AddToCartCommand`, `UpdateCartItemCommand`, and `RemoveFromCartCommand`. `PrismaCartRepository` loads the buyer's 1:1 `Cart` via `user.clerkId` and saves item changes by replacing all `cartItems` inside `prisma.cart.update`.
2. **Place order (`POST /orders/place`)**: Guarded by `ClerkAuthGuard`. `PlaceOrderHandler`:
   1. Loads and validates the cart (exists, owned by caller, non-empty).
   2. Reserves stock per item via `InventoryServiceAdapter.reserveStock` -> `ReserveStockCommand` ([INV-reserve-checks-available](inventory.md#inv-reserve-checks-available)).
   3. Fetches product prices via `CatalogServiceAdapter.getProductPrices` -> `GetProductDetailsQuery`.
   4. Generates `ORD-<year>-<timestamp>-<rand>` and builds an `Order` via `OrderDomainService.convertCartToOrder`.
   5. Calls `orderRepository.create(order)`, marks the cart `CHECKOUT`, saves the cart, and publishes `OrderPlacedEvent` on `EventBus`.
3. **Read orders (`GET /orders/user/me`, `GET /orders/:orderNumber`)**: Guarded by `ClerkAuthGuard`. `ListUserOrdersHandler` resolves `Buyer` by `user.clerkId` and returns non-deleted orders ordered by `createdAt desc`. `GetOrderHandler` looks up an order by unique `orderCode`.

## State changes

- `carts` & `cart_items`: created per `Buyer` (`buyerId` unique) and rewritten on every `PrismaCartRepository.save`.
- `orders` & `order_items`: Prisma `OrderStatus` (`PENDING | SHIPPING | SUCCESS | FAIL | CANCELLED | CONFIRMED`) maps to domain `OrderStatus` (`PENDING_PAYMENT | PAID | COMPLETED | CANCELLED`) in `OrderMapper`.
- Observed implementation gaps in current source:
  - `PrismaOrderRepository.create` (`nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`) currently throws `Error('Use PlaceOrderHandler to create orders')`, so step 5 of `PlaceOrderHandler` cannot persist new orders until implemented.
  - `CartMapper.toPersistence` maps `productVariantId: parseInt(item.getId(), 10) || 0`, and `PrismaCartRepository.findBySessionId` always returns `null`.
  - `PlaceOrderHandler` does not release previously reserved stock if a later item or persistence step fails, and does not yet enforce `idempotencyKey`.

## Side effects

- Dispatches `ReserveStockCommand` into `InventoryModule`, mutating `inventory_items.reserved` and appending `RESERVED` `stock_transactions`.
- Publishes `OrderPlacedEvent` on `EventBus`, consumed by `OrderCreatedEventHandler` in `NotificationModule` to enqueue an `ORDER_UPDATE` notification.

## Authorization & constraints

- `CartController` has no `@UseGuards` decorators and does not verify cart ownership on `PUT`/`DELETE`.
- `OrderController` applies `@UseGuards(ClerkAuthGuard)` on all routes; `GET /orders/:orderNumber` does not check ownership. Note: `OrderController` and `CartController` read `user.sub`, whereas `ClerkAuthGuard` populates `user.clerkId`.
- DTO validation (`nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`): `AddToCartDto` requires `productId`, `sku`, and `quantity >= 1`; `UpdateCartItemDto` requires `quantity >= 0`; `PlaceOrderDto` requires `cartId`.
- Frontend/admin contract notes: `nexcart-fe/src/features/cart/cart.service.ts` sends `{ cart_id, product_variant_id, quantity }` to `POST /cart/items`; buyer checkout confirmation calls non-existent `POST /orders/create-momo-payment`; seller orders calls non-existent `PUT /orders/update`; `nexcart-admin/src/app/(dashboard)/orders/page.tsx` is a placeholder page.

## Error paths

- `400 Bad Request`: missing user/session identifier (`GetCartHandler`, `AddToCartHandler`), empty cart or insufficient stock (`PlaceOrderHandler`), missing order identifier (`GetOrderHandler`), or DTO validation failures.
- `401 Unauthorized`: invalid/missing Clerk token (`ClerkAuthGuard`) or cart ownership mismatch (`PlaceOrderHandler`).
- `404 Not Found`: cart, order, or inventory SKU not found.
- `409 Conflict`: inventory optimistic-lock retry exhaustion during reservation.
- `500 Internal Server Error`: `PrismaOrderRepository.create` stub error or unhandled domain `Error`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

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
- `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`
- `nexcart-be/src/modules/sales/application/commands/remove-from-cart.handler.ts`
- `nexcart-be/src/modules/sales/application/commands/update-cart-item.handler.ts`
- `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
- `nexcart-be/src/modules/sales/application/events/order-placed.event.ts`
- `nexcart-be/src/modules/sales/application/queries/get-cart.handler.ts`
- `nexcart-be/src/modules/sales/application/queries/get-order.handler.ts`
- `nexcart-be/src/modules/sales/application/queries/list-user-orders.handler.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`
- `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`
- `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/catalog-service.adapter.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/cart.mapper.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/order.mapper.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts`
- `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`
- `nexcart-be/src/modules/sales/order.controller.ts`
- `nexcart-fe/src/app/(buyer)/cart/page.tsx`
- `nexcart-fe/src/app/(buyer)/checkout/[step]/page.tsx`
- `nexcart-fe/src/app/seller/orders/page.tsx`
- `nexcart-fe/src/features/cart/cart.service.ts`
- `nexcart-fe/src/features/order/order.service.ts`
- `nexcart-admin/src/app/(dashboard)/orders/page.tsx`
