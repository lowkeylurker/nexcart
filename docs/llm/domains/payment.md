# Payment

Covers payment initialization, provider webhook handling, payment status transitions, and payment transaction auditing in `nexcart-be/`.

## Requirements

### PAY-duplicate-pending-rejected

The system SHALL reject initializing a new payment for an order that already has a `PENDING` payment with `409 Conflict`.

#### Scenario: duplicate payment init for pending order rejected

- GIVEN an existing `Payment` record for `orderId: "42"` in `PENDING` status
- WHEN `POST /payments/init` is called again with `orderId: "42"`
- THEN `InitializePaymentHandler` throws `ConflictException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`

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

### PAY-status-transitions

The system SHALL allow `complete()` only from `PENDING`, disallow `fail()` once `COMPLETED`, and allow `refund()` only from `COMPLETED`.

#### Scenario: refunding a pending payment rejected

- GIVEN a `Payment` aggregate in `PENDING` status
- WHEN `payment.refund()` is invoked
- THEN the aggregate throws an error rejecting the transition

Evidence: `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`

### PAY-webhook-publishes-domain-events

The system SHALL publish queued `Payment` domain events (`PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) to `EventBus` after saving payment state in `HandleWebhookHandler`.

#### Scenario: completed webhook publishes PaymentCompletedEvent

- GIVEN a pending `Payment` linked to an `Order` whose buyer has internal `userId: "u-1"`
- WHEN `POST /payments/webhook/stripe` delivers a valid `payment_intent.succeeded` event
- THEN `HandleWebhookHandler` persists the payment as `COMPLETED` and publishes `PaymentCompletedEvent` with `userId: "u-1"` to `EventBus`

Evidence: `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`

### PAY-webhook-signature-check

The system SHALL verify the provider webhook signature via the resolved payment gateway before recording a transaction or transitioning payment state, rejecting invalid signatures with `400 Bad Request`.

#### Scenario: invalid webhook signature rejected

- GIVEN a `POST /payments/webhook/:provider` request whose gateway `verifyWebhookSignature` returns `false`
- WHEN `HandleWebhookHandler` processes the webhook
- THEN it throws `BadRequestException('Invalid webhook signature')` without writing `payment_transactions` or updating `payments`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`

## Flow

1. **Initialize payment (`POST /payments/init`)**: Guarded by global `ClerkAuthGuard`. `InitializePaymentHandler` verifies the order exists (`404`), belongs to the caller (`403`), and matches `amount === order.finalPrice` (`400`), checks for an existing pending or completed payment for `orderId` (`409`), creates a `Payment` aggregate in `PENDING` status with internal `order.buyer.userId`, and persists it via `PrismaPaymentRepository.save`. For `COD`, it returns `{ paymentId }` directly. Otherwise it resolves the gateway via `PaymentGatewayFactory.getGateway(method)` and calls `createPaymentIntent(...)`; on gateway failure, it marks the payment `FAILED`, saves, and throws.
2. **Webhook processing (`POST /payments/webhook/:provider`)**: `@Public()` endpoint returning HTTP `200`. `HandleWebhookHandler` resolves the gateway, verifies the signature, extracts `{ eventType, gatewayTransactionId, orderId, status }`, looks up the payment by `orderId` or `gatewayTransactionId`, writes an audit row to `payment_transactions`, applies `complete()`, `fail()`, or `refund()` according to `eventType`, saves `Payment`, and publishes queued domain events via `EventBus.publishAll(...)`.

## State changes

- `payments`: created in `PENDING` status (`orderId` is `@unique`), then updated to `COMPLETED` (persisting `transactionId` and `paidAt`), `FAILED`, or `REFUNDED` on webhook events or gateway init failures. `PrismaPaymentRepository` hydrates `userId` from `order.buyer.userId`.
- `payment_transactions`: audit row appended on every matched webhook with `paymentId`, `gatewayTransactionId`, `rawResponse`, and `status`.

## Side effects

- Gateway adapters:
  - `StripePaymentGateway` (`nexcart-be/src/modules/payment/infrastructure/gateways/stripe-payment.gateway.ts`) is currently a mock returning `pi_mock_*` intents and `true` for `verifyWebhookSignature`.
  - `CodPaymentGateway` (`nexcart-be/src/modules/payment/infrastructure/gateways/cod-payment.gateway.ts`) returns a synthetic `cod_*` ID and `true` for signature verification.
  - `MOMO` in `PaymentGatewayFactory` throws `Error('MoMo gateway not implemented yet')`.
- Domain events published by `HandleWebhookHandler` onto `EventBus`: `PaymentCompletedEvent` (handled by `PaymentCompletedEventHandler` in `NotificationModule` and `PaymentEventsOrderHandler` in `SalesModule`), `PaymentFailedEvent`, and `PaymentRefundedEvent` (handled by `PaymentEventsOrderHandler`).

## Authorization & constraints

- `POST /payments/init`: requires `ClerkAuthGuard` ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)), verifies order ownership and exact `amount === order.finalPrice`.
- `POST /payments/webhook/:provider`: `@Public()`, relies on gateway signature verification.
- `InitializePaymentDto` requires `orderId` (non-empty string), `amount >= 0`, `method` in `['STRIPE', 'MOMO', 'COD']`, and 3-character `currency` (default `'VND'`).
- No frontend or admin caller currently invokes `/payments/init` or `/payments/webhook/:provider`.

## Error paths

- `400 Bad Request`: DTO validation failure (`ValidationPipe`), invalid `orderId` / `amount` mismatch (`InitializePaymentHandler`), or invalid webhook signature (`HandleWebhookHandler`).
- `401 Unauthorized`: missing or invalid Clerk JWT on `POST /payments/init`.
- `403 Forbidden`: caller does not own the target order (`InitializePaymentHandler`).
- `404 Not Found`: target order does not exist (`InitializePaymentHandler`).
- `409 Conflict`: existing `PENDING` or `COMPLETED` payment for `orderId` (`InitializePaymentHandler`).
- `200 OK` (no-op): webhook referencing an unknown payment or non-numeric payment ID.
- `500 Internal Server Error`: unimplemented `MOMO` gateway, unsupported provider, or gateway intent failure.

## Tests

- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.spec.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.spec.ts`

(Verified via Jest 29.7.0 `npm run test` covering `404`/`403`/`400`/`409` init checks, COD init, invalid webhook signature rejection, duplicate webhook suppression, and `PaymentCompletedEvent` publication.)

## Related

- [Architecture overview](../architecture/overview.md)
- [Sales (Cart & Orders)](sales.md)
- [Notification](notification.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.spec.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`
- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.spec.ts`
- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
- `nexcart-be/src/modules/payment/application/dtos/payment.dto.ts`
- `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/cod-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/payment-gateway.factory.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/stripe-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
- `nexcart-be/src/modules/payment/payment.controller.ts`
- `nexcart-be/src/modules/payment/payment.module.ts`
