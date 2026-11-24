# Delta

Merged into docs/llm/: 2026-11-24

## ADDED Requirements

### PAY-init-owner-and-amount-match

Page: `docs/llm/domains/payment.md`
Search: checked every page with prefix PAY; no existing requirement covers order ownership and amount verification during payment initialization.

Requirement:

````md
### PAY-init-owner-and-amount-match

The system SHALL reject `POST /payments/init` when the target order does not exist (`404`), belongs to another user (`403`), or has a `finalPrice` different from the requested amount (`400`).

#### Scenario: payment init for another user's order rejected

- GIVEN an existing `Order` owned by buyer A
- WHEN buyer B calls `POST /payments/init` with that `orderId`
- THEN `InitializePaymentHandler` throws `ForbiddenException`

#### Scenario: payment amount mismatch rejected

- GIVEN an existing `Order` owned by buyer A with `finalPrice: 50000`
- WHEN buyer A calls `POST /payments/init` with `amount: 1000`
- THEN `InitializePaymentHandler` throws `BadRequestException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
````

### PAY-webhook-publishes-domain-events

Page: `docs/llm/domains/payment.md`
Search: checked every page with prefix PAY; no existing requirement covers publishing `Payment` domain events after webhook processing.

Requirement:

````md
### PAY-webhook-publishes-domain-events

The system SHALL publish queued `Payment` domain events (`PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) to `EventBus` after saving payment state in `HandleWebhookHandler`.

#### Scenario: completed webhook publishes PaymentCompletedEvent

- GIVEN a pending `Payment` linked to an `Order` whose buyer has internal `userId: "u-1"`
- WHEN `POST /payments/webhook/stripe` delivers a valid `payment_intent.succeeded` event
- THEN `HandleWebhookHandler` persists the payment as `COMPLETED` and publishes `PaymentCompletedEvent` with `userId: "u-1"` to `EventBus`

Evidence: `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
````

### SALES-order-single-seller-and-compensating-release

Page: `docs/llm/domains/sales.md`
Search: checked every page with prefix SALES; no existing requirement covers single-seller order enforcement or compensating stock release on partial/downstream failure.

Requirement:

````md
### SALES-order-single-seller-and-compensating-release

The system SHALL restrict `POST /orders/place` to single-seller carts with a valid buyer address and SHALL release all previously reserved inventory items if any SKU reservation or order persistence step fails.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid single-seller cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `ReleaseStockCommand` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
````

### SALES-payment-event-sync

Page: `docs/llm/domains/sales.md`
Search: checked every page with prefix SALES; no existing requirement covers synchronizing `Order` status and inventory sale confirmation from `Payment` domain events.

Requirement:

````md
### SALES-payment-event-sync

The system SHALL confirm the order (`CONFIRMED`) and finalize inventory sale (`ConfirmSaleCommand`) on `PaymentCompletedEvent`, and cancel pending orders (`CANCELLED`) while releasing reserved stock on `PaymentFailedEvent`.

#### Scenario: payment completion confirms order and deducts inventory

- GIVEN an `Order` in `PENDING` status with reserved inventory
- WHEN `PaymentCompletedEvent` is published for that order
- THEN `PaymentEventsOrderHandler` transitions the order via `markAsPaid()` to `CONFIRMED` and dispatches `ConfirmSaleCommand` for each order item

Evidence: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`
````
