# Role
Act as a Senior Fintech Architect specializing in NestJS, DDD, and Payment Systems.

# Task
Initialize the **Payment** module following Strict DDD architecture.
This module handles payment processing, gateway integration, and transaction recording.

# Context
- **Criticality:** High. Requires Idempotency and strict Audit Logs.
- **Integration:** Acts as an Anti-Corruption Layer for external Payment Gateways (Stripe, Paypal, etc.).
- **Flow:** Sales Module requests payment -> Payment Module generates Link/Intent -> User pays -> Gateway calls Webhook -> Payment Module updates status -> Emits Event.

# Requirements

## 1. Database Schema (Prisma)
Define schema in `infrastructure`:
- `Payment`:
    - `id`: UUID.
    - `orderId`: String (Reference to Sales Module).
    - `userId`: String.
    - `amount`: Decimal.
    - `currency`: String (USD, VND).
    - `status`: Enum (PENDING, COMPLETED, FAILED, REFUNDED).
    - `method`: Enum (STRIPE, MOMO, COD).
- `PaymentTransaction` (Audit Log):
    - `id`: UUID.
    - `paymentId`: Relation.
    - `gatewayTransactionId`: String (ID from Stripe/Momo).
    - `rawResponse`: JSON (Full webhook payload for debugging).
    - `status`: String.

## 2. Domain Layer (`src/modules/payment/domain/`)
- **Aggregate Root: `Payment`**
    - **Logic:** `complete()`, `fail()`, `refund()`.
    - **Events:** `PaymentCompletedEvent` (Crucial for Sales module to mark Order as PAID).
- **Interface: `IPaymentGateway`** (Strategy Pattern)
    - `createPaymentIntent(amount: Money, orderId: string): Promise<GatewayResponse>`
    - `verifyWebhookSignature(payload: any, headers: any): boolean`

## 3. Application Layer (`src/modules/payment/application/`)
- **Command: `InitializePaymentCommand`**
    - **Input:** `orderId`, `amount`, `method`.
    - **Idempotency:** CRITICAL. Apply `IdempotencyKey` check here.
- **Command: `HandleWebhookCommand`**
    - **Logic:**
        1. Verify signature using `IPaymentGateway`.
        2. Find Payment by `gatewayTransactionId` or `metadata.orderId`.
        3. Update Payment status.
        4. Emit `PaymentCompletedEvent`.

## 4. Infrastructure Layer (`src/modules/payment/infrastructure/`)
- **Gateways:**
    - `StripePaymentGateway` implements `IPaymentGateway`.
    - `CodPaymentGateway` (Cash on Delivery) - Auto completes immediately or sets to pending.
- **Persistence:** `PrismaPaymentRepository`.

## 5. Presentation Layer
- `PaymentController`:
    - `POST /payments/init`: For frontend to start checkout.
    - `POST /payments/webhook/:provider`: Public endpoint for Gateways to call back.

# Output
1.  Prisma Schema additions.
2.  Folder structure creation.
3.  Code for `Payment` Aggregate.
4.  Code for `StripePaymentGateway` (Skeleton).
5.  Code for `HandleWebhookHandler`.