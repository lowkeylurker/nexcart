# Payment Module - Strict DDD Architecture

## Overview

The Payment module handles payment processing, gateway integration, and transaction recording following strict Domain-Driven Design principles. It acts as an Anti-Corruption Layer for external payment gateways.

## Architecture

### Domain Layer (`domain/`)

#### Aggregates

- **Payment** (`aggregates/payment.aggregate.ts`)
  - Root entity managing payment lifecycle
  - Business rules: `complete()`, `fail()`, `refund()`
  - Status transitions: PENDING → COMPLETED/FAILED → REFUNDED
  - Emits domain events for cross-module communication

#### Value Objects

- **Money** (`value-objects/money.vo.ts`)
  - Encapsulates amount and currency
  - Validates non-negative amounts
  - Provides arithmetic operations with currency validation

#### Domain Events

- **PaymentCompletedEvent** - Triggers order status update in Sales module
- **PaymentFailedEvent** - Notifies of payment failure
- **PaymentRefundedEvent** - Tracks refund operations

#### Repository Interfaces

- **IPaymentRepository** - Persistence abstraction
- **IPaymentGateway** - Strategy pattern for different payment providers

### Service Layer (`payment.service.ts`)

- **PaymentService.initializePayment** - Creates payment (`COD` or external gateway) and generates checkout URL
  - **Idempotency**: Rejects duplicate `PENDING` / `COMPLETED` payment records for the same order
  - **Flow**: Verify order owner & amount -> Create payment -> Call gateway -> Return result
- **PaymentService.handleWebhook** - Processes gateway callbacks
  - **Security**: Verifies webhook signatures
  - **Audit**: Records all webhook payloads in `PaymentTransaction`
  - **Flow**: Verify signature -> Update payment -> Publish domain events via `EventBus`

### Infrastructure Layer (`infrastructure/`)

#### Gateways

- **StripePaymentGateway** - Stripe integration
  - Creates payment intents
  - Verifies webhook signatures
- **CodPaymentGateway** - Cash on Delivery

  - No external gateway needed
  - Auto-generates transaction IDs

- **PaymentGatewayFactory** - Strategy selector
  - Returns appropriate gateway based on payment method

#### Persistence

- **PrismaPaymentRepository** - Prisma ORM implementation
  - Maps domain aggregates to Prisma models
  - Handles Payment and PaymentTransaction entities

### Presentation Layer

#### Controller

- **PaymentController**
  - `POST /payments/init` - Initialize payment (Protected)
  - `POST /payments/webhook/:provider` - Webhook endpoint (Public)

## Database Schema

### Payment Table

```prisma
model Payment {
  id            Int
  orderId       Int
  amount        Decimal
  currency      String
  status        PaymentStatus (PENDING, COMPLETED, FAILED, REFUNDED)
  method        PaymentMethod (STRIPE, MOMO, COD, etc.)
  transactionId String?
  paidAt        DateTime?
  createdAt     DateTime
  updatedAt     DateTime

  transactions  PaymentTransaction[]
}
```

### PaymentTransaction Table (Audit Log)

```prisma
model PaymentTransaction {
  id                   Int
  paymentId            Int
  gatewayTransactionId String?
  rawResponse          Json?  // Full webhook payload
  status               String
  createdAt            DateTime
}
```

## Payment Flow

### 1. Initialize Payment

```typescript
POST /payments/init
Headers:
  Authorization: Bearer <token>
  x-idempotency-key: <unique-key>
Body:
  {
    "orderId": "123",
    "amount": 100000,
    "currency": "VND",
    "method": "STRIPE"
  }

Response:
  {
    "success": true,
    "data": {
      "paymentId": "1",
      "checkoutUrl": "https://checkout.stripe.com/...",
      "clientSecret": "pi_xxx_secret_yyy"
    }
  }
```

### 2. User Completes Payment

- User redirected to gateway (Stripe, MoMo, etc.)
- User completes payment
- Gateway processes payment

### 3. Webhook Callback

```typescript
POST /payments/webhook/stripe
Headers:
  stripe-signature: <signature>
Body:
  {
    "type": "payment_intent.succeeded",
    "data": {
      "object": {
        "id": "pi_xxx",
        "metadata": {
          "orderId": "123"
        }
      }
    }
  }
```

### 4. Payment Completion

- Webhook verified
- Payment status updated to COMPLETED
- `PaymentCompletedEvent` emitted
- Sales module listens and updates order status

## Security Features

### 1. Idempotency

- Prevents duplicate payments for same order
- Uses `x-idempotency-key` header
- Checks existing payments before creation

### 2. Webhook Verification

- All webhooks verified using provider signatures
- Stripe: `stripe-signature` header
- MoMo: Request signature validation
- Invalid signatures rejected with 400

### 3. Audit Trail

- Every webhook stored in `PaymentTransaction`
- Full `rawResponse` preserved for debugging
- Immutable transaction records

## Supported Payment Methods

### Stripe

- Credit/Debit cards
- Payment intents API
- Webhook events: `payment_intent.succeeded`, `charge.failed`, `charge.refunded`

### Cash on Delivery (COD)

- No external gateway
- Payment marked PENDING until delivery confirmation
- Manual completion required

### MoMo (TODO)

- Vietnamese e-wallet
- QR code payments
- IPN callback handling

## Integration with Sales Module

```typescript
// Sales module listens to payment events via EventBus
@EventsHandler(PaymentCompletedEvent, PaymentFailedEvent, PaymentRefundedEvent)
export class PaymentEventsOrderHandler {
  async handle(event: PaymentCompletedEvent | PaymentFailedEvent | PaymentRefundedEvent) {
    // Update order status and invoke InventoryServiceAdapter.confirmSale / releaseStock
  }
}
```

## Environment Variables

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# MoMo
MOMO_PARTNER_CODE=...
MOMO_ACCESS_KEY=...
MOMO_SECRET_KEY=...
MOMO_RETURN_URL=http://localhost:3000/payment/return
MOMO_NOTIFY_URL=http://localhost:4000/payments/webhook/momo
```

## Testing

### Unit Tests

```bash
npm test -- payment
```

### Integration Tests

```bash
# Test webhook handling
curl -X POST http://localhost:4000/payments/webhook/stripe \
  -H "stripe-signature: xxx" \
  -d @webhook-payload.json
```

### Stripe CLI (Development)

```bash
stripe listen --forward-to localhost:4000/payments/webhook/stripe
stripe trigger payment_intent.succeeded
```

## Future Enhancements

- [ ] Add MoMo gateway implementation
- [ ] Implement payment retry logic
- [ ] Add subscription/recurring payments
- [ ] Support payment splitting
- [ ] Add fraud detection
- [ ] Implement 3D Secure
- [ ] Add payment analytics dashboard
