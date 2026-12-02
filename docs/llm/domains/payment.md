# Payment

Covers payment initialization, provider webhook handling, payment status transitions, and payment transaction auditing in `nexcart-be/`.

## Requirements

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

### PAY-init-owner-and-amount-match

The system SHALL reject `POST /payments/init` when the target order does not exist (`404`), belongs to another user (`403`), or has a `finalPrice` different from the requested amount (`400`).

#### Scenario: payment init for another user's order rejected

- GIVEN an existing `Order` owned by buyer A
- WHEN buyer B calls `POST /payments/init` with that `orderId`
- THEN `PaymentService.initializePayment` throws `ForbiddenException`

#### Scenario: payment amount mismatch rejected

- GIVEN an existing `Order` owned by buyer A with `finalPrice: 50000`
- WHEN buyer A calls `POST /payments/init` with `amount: 1000`
- THEN `PaymentService.initializePayment` throws `BadRequestException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`

### PAY-status-transitions

The system SHALL allow `complete()` only from `PENDING`, disallow `fail()` once `COMPLETED`, and allow `refund()` only from `COMPLETED`.

#### Scenario: refunding a pending payment rejected

- GIVEN a `Payment` aggregate in `PENDING` status
- WHEN `payment.refund()` is invoked
- THEN the aggregate throws an error rejecting the transition

Evidence: `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`

### PAY-webhook-publishes-domain-events

The system SHALL publish queued `Payment` domain events (`PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) to `EventBus` after saving payment state in `PaymentService.handleWebhook`.

#### Scenario: completed webhook publishes PaymentCompletedEvent

- GIVEN a pending `Payment` linked to an `Order` whose buyer has internal `userId: "u-1"`
- WHEN `POST /payments/webhook/stripe` delivers a valid `payment_intent.succeeded` event
- THEN `PaymentService.handleWebhook` persists the payment as `COMPLETED` and publishes `PaymentCompletedEvent` with `userId: "u-1"` to `EventBus`

Evidence: `nexcart-be/src/modules/payment/payment.service.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`

### PAY-webhook-signature-check

The system SHALL verify the provider webhook signature via the resolved payment gateway before recording a transaction or transitioning payment state, rejecting invalid signatures with `400 Bad Request`.

#### Scenario: invalid webhook signature rejected

- GIVEN a `POST /payments/webhook/:provider` request whose gateway `verifyWebhookSignature` returns `false`
- WHEN `PaymentService.handleWebhook` processes the webhook
- THEN it throws `BadRequestException('Invalid webhook signature')` without writing `payment_transactions` or updating `payments`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`

## Flow

1. `POST /payments/init` validates the Clerk buyer, order and final amount. Managed COD accepts VND, creates a pending payment and audit entry in one transaction, and emits the order confirmation event after commit. Equivalent retries return the existing pending or completed payment ID. If the buyer starts after the cutoff, the route returns `409 COD_INIT_EXPIRED`.
2. Admin confirms COD collection through `PATCH /orders/:id/status` with `SUCCESS`. That transaction sets `COMPLETED` and `paidAt` and records a completed audit entry. Eligible cancellation or failure fails an existing pending payment and records a failed entry.
3. Legacy online initialization still uses the configured gateway. Webhooks are forwarded through the existing signature and domain event path for online payments. A matched COD payment is skipped before the webhook writes audit or changes payment status.

## State changes

- One `Payment` per order, enforced by a unique `orderId`. COD transitions append `PENDING`, `COMPLETED` or `FAILED` audit rows in `payment_transactions` on the corresponding first transition.
- A cancelled order that never initialized a payment has no payment or payment audit row.
- For legacy online providers, a matched webhook saves audit details with the provider reference and may emit events for Sales to apply fulfillment effects.

## Side effects

- Successfully initializing managed COD publishes `OrderPlacedEvent` once through the existing EventBus path. No external payment gateway is called for that setup.
- Online adapters retain their existing behavior. Stripe remains a development mock and the MoMo adapter is unimplemented.

## Authorization & constraints

- The global Clerk guard protects `POST /payments/init`. The service matches the owner and the exact saved total. The order status endpoint requires Admin when settling collection.
- The storefront calls `POST /payments/init` after placing an order and consumes the returned `paymentId` from the response envelope.

## Error paths

- `400` for invalid order ID, amount, managed payment method or COD currency. `401` for missing or invalid Clerk JWT.
- `403` when the caller does not own the order or COD is requested without a buyer role. `404` for missing or deleted orders.
- `409` for first COD setup at or past cutoff, ineligible order or payment state, unreconciled legacy COD orders, existing online payment, or exhausted transaction retries.

## Tests

- `nexcart-be/src/modules/payment/payment.service.spec.ts` covers COD setup, replay and expiry, order authorization, invalid webhook signatures and legacy completion events.
- `nexcart-be/test/checkout-cod.e2e-spec.ts` covers concurrent COD initialization and cancellation, audit entries, and legacy online order effects.

## Related

- [Architecture overview](../architecture/overview.md)
- [Sales (Cart & Orders)](sales.md)
- [Notification](notification.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts`
- `nexcart-be/src/modules/payment/application/dtos/payment.dto.ts`
- `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/cod-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/payment-gateway.factory.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/stripe-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
- `nexcart-be/src/modules/payment/payment.controller.ts`
- `nexcart-be/src/modules/payment/payment.module.ts`
- `nexcart-be/src/modules/payment/payment.service.spec.ts`
- `nexcart-be/src/modules/payment/payment.service.ts`
- `nexcart-be/src/modules/sales/order.service.ts`
- `nexcart-be/test/checkout-cod.e2e-spec.ts`
- `nexcart-fe/src/features/payment/payment.service.ts`
