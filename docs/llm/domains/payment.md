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

### PAY-status-transitions

The system SHALL allow `complete()` only from `PENDING`, disallow `fail()` once `COMPLETED`, and allow `refund()` only from `COMPLETED`.

#### Scenario: refunding a pending payment rejected

- GIVEN a `Payment` aggregate in `PENDING` status
- WHEN `payment.refund()` is invoked
- THEN the aggregate throws an error rejecting the transition

Evidence: `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`

### PAY-webhook-signature-check

The system SHALL verify the provider webhook signature via the resolved payment gateway before recording a transaction or transitioning payment state, rejecting invalid signatures with `400 Bad Request`.

#### Scenario: invalid webhook signature rejected

- GIVEN a `POST /payments/webhook/:provider` request whose gateway `verifyWebhookSignature` returns `false`
- WHEN `HandleWebhookHandler` processes the webhook
- THEN it throws `BadRequestException('Invalid webhook signature')` without writing `payment_transactions` or updating `payments`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`

## Flow

1. **Initialize payment (`POST /payments/init`)**: Guarded by `ClerkAuthGuard`. `InitializePaymentHandler` checks for an existing pending payment for `orderId`, creates a `Payment` aggregate in `PENDING` status, and persists it via `PrismaPaymentRepository.save`. For `COD`, it returns `{ paymentId }` directly. Otherwise it resolves the gateway via `PaymentGatewayFactory.getGateway(method)` and calls `createPaymentIntent(...)`; on gateway failure, it marks the payment `FAILED`, saves, and throws.
2. **Webhook processing (`POST /payments/webhook/:provider`)**: `@Public()` endpoint returning HTTP `200`. `HandleWebhookHandler` resolves the gateway, verifies the signature, extracts `{ eventType, gatewayTransactionId, orderId, status }`, looks up the payment by `orderId` or `gatewayTransactionId`, writes an audit row to `payment_transactions`, and applies `complete()`, `fail()`, or `refund()` according to `eventType`.

## State changes

- `payments`: created in `PENDING` status (`orderId` is `@unique`), then updated to `COMPLETED`, `FAILED`, or `REFUNDED` on webhook events or gateway init failures. Note: `PrismaPaymentRepository.save` does not persist `transactionId`, `paidAt`, or `userId`.
- `payment_transactions`: audit row appended on every matched webhook with `paymentId`, `gatewayTransactionId`, `rawResponse`, and `status`.

## Side effects

- Gateway adapters:
  - `StripePaymentGateway` (`nexcart-be/src/modules/payment/infrastructure/gateways/stripe-payment.gateway.ts`) is currently a mock returning `pi_mock_*` intents and `true` for `verifyWebhookSignature`.
  - `CodPaymentGateway` (`nexcart-be/src/modules/payment/infrastructure/gateways/cod-payment.gateway.ts`) returns a synthetic `cod_*` ID and `true` for signature verification.
  - `MOMO` in `PaymentGatewayFactory` throws `Error('MoMo gateway not implemented yet')`.
- Domain events gap: `Payment` queues `PaymentCompletedEvent`, `PaymentFailedEvent`, and `PaymentRefundedEvent`, and `NotificationModule` defines `PaymentCompletedEventHandler`, but `HandleWebhookHandler` clears domain events without publishing them to `EventBus`.

## Authorization & constraints

- `POST /payments/init`: requires `ClerkAuthGuard` ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)); does not verify caller ownership of `orderId` or match `amount` against the persisted order total.
- `POST /payments/webhook/:provider`: `@Public()`, relies on gateway signature verification.
- `InitializePaymentDto` requires `orderId` (non-empty string), `amount >= 0`, `method` in `['STRIPE', 'MOMO', 'COD']`, and 3-character `currency` (default `'VND'`).
- No frontend or admin caller currently invokes `/payments/init` or `/payments/webhook/:provider`.

## Error paths

- `400 Bad Request`: DTO validation failure (`ValidationPipe`) or invalid webhook signature (`HandleWebhookHandler`).
- `401 Unauthorized`: missing or invalid Clerk JWT on `POST /payments/init`.
- `409 Conflict`: existing `PENDING` payment for `orderId` (`InitializePaymentHandler`).
- `200 OK` (no-op): webhook referencing an unknown payment or non-numeric payment ID.
- `500 Internal Server Error`: unimplemented `MOMO` gateway, unsupported provider, gateway intent failure, or invalid aggregate transition (e.g., failing a `COMPLETED` payment).

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Sales (Cart & Orders)](sales.md)
- [Notification](notification.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`
- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
- `nexcart-be/src/modules/payment/application/dtos/payment.dto.ts`
- `nexcart-be/src/modules/payment/domain/aggregates/payment.aggregate.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/cod-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/payment-gateway.factory.ts`
- `nexcart-be/src/modules/payment/infrastructure/gateways/stripe-payment.gateway.ts`
- `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
- `nexcart-be/src/modules/payment/payment.controller.ts`
- `nexcart-be/src/modules/payment/payment.module.ts`
