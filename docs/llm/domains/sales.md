# Sales (Cart & Orders)

Covers shopping cart operations, order placement orchestration, order status transitions, and order queries across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/`.

## Requirements

### SALES-cart-auto-init-and-hydration

The system SHALL return a hydrated `CartDto` from `GET /cart` without failing with `404` when an authenticated buyer has no cart yet, initializing an active cart with empty `items` and hydrating existing items with product/variant metadata and available stock.

#### Scenario: buyer with no cart receives empty active cart

- GIVEN an authenticated buyer with no `ACTIVE` cart in PostgreSQL
- WHEN `GET /cart` is called
- THEN `CartService.getCart` creates or returns an `ACTIVE` cart with `items: []` and HTTP `200`

#### Scenario: cart items include variant display metadata and stock

- GIVEN an active cart containing SKU `SKU-1`
- WHEN `GET /cart` is called
- THEN each item in `CartDto.items` includes `productName`, `productSlug`, `variantName`, `imageUrl`, `price`, `discount`, `effectivePrice`, and `stock`

Evidence: `nexcart-be/src/modules/sales/cart.service.ts`, `nexcart-be/src/modules/sales/cart.controller.ts`

### SALES-cart-quantity-zero-removes

The system SHALL remove an item from the cart when its quantity is updated to `0` or less.

#### Scenario: updating cart item quantity to zero removes it

- GIVEN a cart containing an item with SKU `SKU-1`
- WHEN `PUT /cart/:cartId/items/SKU-1` is called with `{ quantity: 0 }`
- THEN `Cart.updateItemQuantity` removes `SKU-1` from the cart and `CartService.updateCartItem` persists the updated cart

Evidence: `nexcart-be/src/modules/sales/cart.controller.ts`, `nexcart-be/src/modules/sales/cart.service.ts`, `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`

### SALES-cod-fulfillment-settlement

The system SHALL enforce forward-only Admin transitions on managed COD orders and atomically settle or release the order's reservation once with its payment and audit state.

#### Scenario: shipping is unpaid until collected

- GIVEN a shipping COD order with pending payment and reserved stock
- WHEN an Admin marks the order SUCCESS after collection
- THEN the order becomes SUCCESS, the payment becomes COMPLETED with a paid timestamp, audit is recorded and stock is sold once

#### Scenario: failed or cancelled fulfillment releases stock

- GIVEN an order eligible for FAIL or CANCELLED
- WHEN Admin transitions the order and retries that same transition
- THEN the first transition releases stock and fails any pending COD payment with one audit entry, and the retry does not change stock or audit

#### Scenario: abandoned reservation expires

- GIVEN a pending order at its COD initialization deadline with no payment
- WHEN the expiry worker runs
- THEN the order is cancelled and stock is released atomically

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/order.service.spec.ts`, `nexcart-be/test/checkout-cod.e2e-spec.ts`

### SALES-order-ownership-and-nonempty

The system SHALL validate buyer ownership and cart contents and support full cart, partial cart and direct checkout, consuming only purchased cart items.

#### Scenario: another buyer's cart is rejected

- GIVEN a cart owned by buyer A
- WHEN buyer B submits its ID
- THEN the request returns HTTP 401

#### Scenario: empty cart or invalid selection is rejected

- GIVEN an empty cart, a missing cart, or a selection of unknown or zero SKUs
- WHEN its buyer submits a cart checkout
- THEN a missing cart returns HTTP 404 and invalid content returns HTTP 400

#### Scenario: checkout consumes the whole cart

- GIVEN a buyer cart holds one SKU
- WHEN checkout selects that SKU explicitly or omits the selection field
- THEN one order is created and the same reusable cart becomes empty

#### Scenario: partial and direct checkout preserve unrelated cart items

- GIVEN a buyer cart holds SKU-1 and SKU-2
- WHEN the buyer checks out SKU-1 only or uses direct checkout
- THEN partial checkout retains SKU-2 and direct checkout leaves the cart unchanged

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/order.service.spec.ts`

### SALES-order-placement-response-dto

The system SHALL return a serialized `OrderDto` (including `id`, `orderNumber`, `orderCode`, `finalPrice`, `shippingFee`, `shippingMethod`, `status`, `paymentStatus`, `items`, `createdAt`, and `updatedAt`) from `POST /orders/place`.

#### Scenario: order placement returns serialized OrderDto for COD payment init

- GIVEN a successful `POST /orders/place` call with `shippingMethod: 'GHN'` and `shippingFee: 30000`
- WHEN `OrderService.placeOrder` returns the persisted order
- THEN the response payload exposes string `id`, `orderNumber` / `orderCode`, numeric `finalPrice`, numeric `shippingFee`, `shippingMethod`, and `items` without requiring domain entity methods

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/order.controller.ts`

### SALES-order-reserves-stock-before-creation

The system SHALL commit all SKU reservations and their ledger, the new order and cart changes together.

#### Scenario: insufficient stock rejects checkout

- GIVEN a selected SKU is short of the requested available stock
- WHEN the buyer places the order
- THEN the request returns HTTP 400 and the order, cart, stock and ledger remain unchanged

#### Scenario: downstream database error rolls back the checkout

- GIVEN checkout can reserve every SKU but a later cart write fails
- WHEN the transaction is aborted
- THEN no order, reservation or cart mutation commits

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/test/checkout-cod.e2e-spec.ts`

### SALES-order-single-shop-and-compensating-release

The system SHALL place orders for the active shop and a valid owned delivery address, scope order replay to the buyer and use database rollback for failed placement.

#### Scenario: same buyer retry returns the original order

- GIVEN a committed order with a buyer-scoped key and request fingerprint
- WHEN that buyer retries with the same key and normalized input
- THEN the original order is returned without reserving more stock or rereading the mutated cart

#### Scenario: changed request is rejected

- GIVEN the same buyer reuses a key with a different normalized request
- WHEN the order endpoint receives the request
- THEN the request returns HTTP 409

#### Scenario: other buyers have independent keys

- GIVEN two buyers use the same key with valid inputs
- WHEN they place orders
- THEN each receives only their own order

#### Scenario: shipping total is authoritative

- GIVEN an order with a valid carrier selection and a different client-supplied fee
- WHEN the buyer places the order
- THEN the saved and returned amount uses the backend fee schedule

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/prisma/schema.prisma`

### SALES-order-status-transitions

The system SHALL enforce valid `Order` aggregate transitions: only unpaid, non-cancelled orders can be marked paid or cancelled; only `PAID` orders can be completed; and only orders with `paymentStatus === PAID` can be refunded.

#### Scenario: cancelling a paid order rejected

- GIVEN an `Order` aggregate with `status: PAID`
- WHEN `order.cancel()` is invoked
- THEN the aggregate throws an error preventing cancellation

Evidence: `nexcart-be/src/modules/sales/domain/aggregates/order.aggregate.ts`

### SALES-payment-event-sync

The system SHALL confirm the order (`CONFIRMED`) and finalize inventory sale via `InventoryServiceAdapter.confirmSale` on `PaymentCompletedEvent`, and cancel pending orders (`CANCELLED`) while releasing reserved stock on `PaymentFailedEvent`.

#### Scenario: payment completion confirms order and deducts inventory

- GIVEN an `Order` in `PENDING` status with reserved inventory
- WHEN `PaymentCompletedEvent` is published for that order
- THEN `PaymentEventsOrderHandler` transitions the order via `markAsPaid()` to `CONFIRMED` and invokes `InventoryServiceAdapter.confirmSale` for each order item

Evidence: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`

## Flow

1. Cart reads initialize a reusable cart for the authenticated buyer. Cart mutations in `CartService` read the buyer's cart and save the change in a serializable transaction. Cart checkout shares the same transaction boundary with the cart write.
2. `POST /orders/place` checks Clerk buyer role, address, cart ownership and item selection. A caller can use the entire cart, pass `selectedSkus` or send `directItems` for buy-now. An optional opaque key in the header or body is unique per buyer. A matching fingerprint replays the existing order before reading its cart contents.
3. `OrderService.placeOrder` resolves current variant prices. Shipping below a 1,000,000 VND subtotal is 30,000 VND for GHN or 25,000 VND for GHTK. Shipping is free at or above that subtotal. The backend uses those rates even when an older client sends a fee. The order, all SKU reservations, ledger rows and purchased cart lines commit together.
4. The storefront persists the buyer's checkout payload and key before placing the order, then saves the returned order ID and amount before calling [COD initialization](payment.md#flow). Reloading the same browser tab can resume either step. Receipt lookup uses the order code in the URL. Order detail and buyer history use saved shipping details and the linked payment status.
5. Admin orders expose `allowedTransitions`. A COD order can move through `PENDING → CONFIRMED → SHIPPING → SUCCESS` once COD is initialized. Admin can cancel pending or confirmed orders and fail shipping orders. The terminal update commits with the associated stock and payment mutations. The worker cancels uninitialized COD orders past their cutoff. The legacy online event handler retains order-derived transition checks for fulfillment side effects.

## State changes

- An order starts `PENDING` with a 30-minute cutoff for COD setup. When checkout consumes every cart line, the same cart is still usable for subsequent items.
- `SUCCESS` marks the pending COD payment `COMPLETED` and deducts the order's reserved stock. `FAIL` and `CANCELLED` release the reservations and fail an existing pending COD payment. The stock and payment audit rows are written with the transition.
- Older orders retain a null cutoff after migration. The Admin endpoint returns no allowed transitions for older COD orders and older orders without a payment. Checkout requires explicit reconciliation before mutating their stock through an order transition.

## Side effects

- `PaymentService` publishes `OrderPlacedEvent` on the first successful COD setup after committing the payment and audit record. Notifications use the [existing queue](notification.md#flow).
- The scheduled sweep checks once a minute for pending orders without a payment at their cutoff and runs the same transactional cancellation used by Admin.

## Authorization & constraints

- The global Clerk guard and route roles protect checkout and Admin operations. Buyer order reads check ownership, while Admin can read across buyers. The checkout and cart mutations check their own cart ownership.
- `POST /cart/items` accepts `productId`, `sku` and `quantity`. `POST /orders/place` accepts either cart checkout with optional selection or buy-now items, plus address, carrier, note, and optional idempotency key. The current Storefront always supplies the key.
- The threshold and fees are an internal schedule. Checkout makes no carrier quote request.

## Error paths

- `400` for invalid input, selection, owned-address resolution or insufficient stock. The transaction rolls back all checkout changes when a write fails.
- `401` for invalid Clerk token or a foreign cart on placement. `403` for an unauthorized status change, unauthorised order read or wrong route role.
- `404` for missing cart/order or inventory SKU. `409` for conflicting checkout payloads, unsupported status changes, unreconciled legacy orders or exhausted transaction retries.

## Tests

- `nexcart-be/src/modules/sales/order.service.spec.ts` covers full/partial/direct checkout, shipping prices, replay and validation.
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.spec.ts` covers legacy event transitions.
- `nexcart-be/test/checkout-cod.e2e-spec.ts` exercises ownership, competing cart and SKU writes, rollback, COD transitions, expiry and legacy online payment events against migrated PostgreSQL.

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](catalog.md)
- [Inventory](inventory.md)
- [Payment](payment.md)
- [Notification](notification.md)

## Sources

- `nexcart-admin/src/app/(dashboard)/orders/page.tsx`
- `nexcart-admin/src/app/(dashboard)/page.tsx`
- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/prisma/serializable-transaction.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`
- `nexcart-be/src/modules/payment/payment.service.ts`
- `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
- `nexcart-be/src/modules/sales/application/events/order-placed.event.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.spec.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/cart.service.ts`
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
- `nexcart-be/src/modules/sales/order.service.spec.ts`
- `nexcart-be/src/modules/sales/order.service.ts`
- `nexcart-be/test/checkout-cod.e2e-spec.ts`
- `nexcart-fe/src/app/(buyer)/cart/page.tsx`
- `nexcart-fe/src/app/(buyer)/checkout/[step]/page.tsx`
- `nexcart-fe/src/app/(buyer)/checkout/complete/page.tsx`
- `nexcart-fe/src/app/(buyer)/checkout/page.tsx`
- `nexcart-fe/src/contexts/order-context.tsx`
- `nexcart-fe/src/features/cart/cart.service.ts`
- `nexcart-fe/src/features/order/order.service.ts`
