# Delta

Merged into docs/llm/: 2026-11-30

## ADDED Requirements

### SALES-cod-fulfillment-settlement

Page: `docs/llm/domains/sales.md`
Search: checked the registered SALES requirements and retired IDs. No existing requirement covers this behavior.

Requirement:

````md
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
````

### INV-order-reservation-atomic-ledger

Page: `docs/llm/domains/inventory.md`
Search: checked the registered INV requirements and retired IDs. No existing requirement covers this behavior.

Requirement:

````md
### INV-order-reservation-atomic-ledger

The system SHALL apply order-scoped reserve, sale and release mutations with optimistic locking and corresponding ledger records in the order transaction.

#### Scenario: any failed checkout write rolls back every SKU

- GIVEN two SKUs can be reserved for an order
- WHEN a later checkout write fails within the shared transaction
- THEN neither reservation nor ledger record commits

#### Scenario: terminal transition settles the reservation once

- GIVEN an order has a managed stock reservation
- WHEN an Admin completes or cancels the order and repeats the same transition
- THEN only one sale or release for each order SKU is recorded

Evidence: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/test/checkout-cod.e2e-spec.ts`
````

## MODIFIED Requirements

### SALES-order-ownership-and-nonempty

Previously: Partial and direct checkout were covered. Checkout with an explicit selection of every cart item could fail after saving the order.

Baseline:

````md
### SALES-order-ownership-and-nonempty

The system SHALL support partial cart checkout (`selectedSkus`) and direct checkout (`directItems`) in `POST /orders/place`, rejecting missing/unowned/empty carts (`404`/`401`/`400`), invalid `selectedSkus` (`400`), or empty `directItems` (`400`), while keeping unselected items in the active cart and leaving the cart untouched on direct checkout.

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items and no `directItems`
- WHEN `POST /orders/place` is called
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `400 Bad Request`

#### Scenario: partial cart checkout preserves unselected cart items

- GIVEN a caller's active cart with SKUs `SKU-1` and `SKU-2`
- WHEN `POST /orders/place` is called with `selectedSkus: ['SKU-1']`
- THEN the created order contains only `SKU-1` and `SKU-2` remains in the caller's `ACTIVE` cart

#### Scenario: direct buy-now checkout bypasses cart

- GIVEN a caller with an active cart containing `SKU-1`
- WHEN `POST /orders/place` is called with `directItems: [{ sku: 'SKU-2', quantity: 1 }]`
- THEN the created order reserves and contains only `SKU-2` while `SKU-1` remains unchanged in the caller's `ACTIVE` cart

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
````

Replacement:

````md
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
````

### SALES-order-reserves-stock-before-creation

Previously: Stock was reserved independently before order and cart writes.

Baseline:

````md
### SALES-order-reserves-stock-before-creation

The system SHALL reserve inventory stock for every item in the cart via `InventoryModule` before converting the cart into an order and publishing `OrderPlacedEvent`.

#### Scenario: out-of-stock item blocks order placement

- GIVEN a non-empty cart containing an item whose requested quantity exceeds available inventory
- WHEN `POST /orders/place` is called
- THEN `InventoryServiceAdapter.reserveStock` calls `InventoryService.reserveStock`, fails on insufficient stock, and `OrderService.placeOrder` throws `HttpException` (`400 Bad Request`) without publishing `OrderPlacedEvent`

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
````

Replacement:

````md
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
````

### SALES-order-single-shop-and-compensating-release

Previously: Replay looked up a globally unique key and the checkout path attempted to release any reserved items after a persistence failure.

Baseline:

````md
### SALES-order-single-shop-and-compensating-release

The system SHALL assign placed orders (`POST /orders/place`) to the singleton active `Shop` with a valid buyer delivery address, enforce idempotency via `idempotencyKey` when supplied, and release reserved inventory items if reservation/persistence fails or if an admin transitions the order to `CANCELLED` or `FAIL`.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid buyer cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `InventoryService.releaseStock` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/src/modules/sales/order.controller.ts`
````

Replacement:

````md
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
````

### PAY-duplicate-pending-rejected

Previously: Both COD and online payment initialization rejected a duplicate pending payment.

Baseline:

````md
### PAY-duplicate-pending-rejected

The system SHALL reject initializing a new payment for an order that already has a `PENDING` payment with `409 Conflict`.

#### Scenario: duplicate payment init for pending order rejected

- GIVEN an existing `Payment` record for `orderId: "42"` in `PENDING` status
- WHEN `POST /payments/init` is called again with `orderId: "42"`
- THEN `PaymentService.initializePayment` throws `ConflictException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`
````

Replacement:

````md
### PAY-duplicate-pending-rejected

The system SHALL return the existing payment ID for equivalent authorized COD initialization retries with a pending or completed payment and preserve duplicate rejection for online payment.

#### Scenario: concurrent COD initialization

- GIVEN an owned eligible order without a payment
- WHEN two equivalent COD init requests reach the backend
- THEN both return the same payment ID and there is one payment and one PENDING audit entry

#### Scenario: late first COD initialization

- GIVEN a managed order has reached its deadline and still has no payment
- WHEN its buyer attempts the first initialization
- THEN HTTP 409 is returned without creating a payment

#### Scenario: online duplicate initialization

- GIVEN an order already has a pending online payment
- WHEN the caller requests another online initialization
- THEN the API returns HTTP 409

Evidence: `nexcart-be/src/modules/payment/payment.service.ts`, `nexcart-be/src/modules/payment/payment.service.spec.ts`
````

### NOTIF-async-queue-persist-and-push

Previously: Order placement triggered the queued buyer notification before COD initialization.

Baseline:

````md
### NOTIF-async-queue-persist-and-push

The system SHALL process queued notification jobs on BullMQ queue `'notification-jobs'` by persisting the notification with `isRead: false` and emitting `'server:new_notification'` to the recipient's Socket.IO room `user-${userId}`.

#### Scenario: queued order notification persisted and pushed

- GIVEN an `OrderPlacedEvent` handled by `OrderCreatedEventHandler` (or a `POST /notifications` manual dispatch)
- WHEN `NotificationProcessor` consumes the job from `'notification-jobs'`
- THEN it creates a `Notification` row in PostgreSQL with `isRead: false`, emits `'server:new_notification'` to room `user-${userId}` via `NotificationGateway`, and calls the configured email service

Evidence: `nexcart-be/src/modules/notification/notification.constants.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification-queue.service.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification.processor.ts`, `nexcart-be/src/modules/notification/infrastructure/push/socket-push.service.ts`, `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`
````

Replacement:

````md
### NOTIF-async-queue-persist-and-push

The system SHALL persist queued notifications with `isRead: false` and emit `server:new_notification` to the recipient's Socket.IO room, queuing the buyer's COD order confirmation after the first successful COD initialization.

#### Scenario: initialized COD order notification is pushed

- GIVEN the buyer's first successful COD initialization has committed
- WHEN `OrderCreatedEventHandler` enqueues the event and BullMQ consumes the job
- THEN the recipient's notification is persisted and pushed, and an equivalent COD retry does not enqueue it again

#### Scenario: placement without COD remains unconfirmed

- GIVEN a buyer's order is awaiting initial COD setup
- WHEN the order placement transaction commits
- THEN the COD order confirmation is not yet queued

Evidence: `nexcart-be/src/modules/payment/payment.service.ts`, `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification.processor.ts`, `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`
````
