# Role
Act as a Senior Backend Architect specializing in NestJS, Strict DDD, and Distributed Transactions.

# Task
Initialize the **Sales** module (Bounded Context) following Strict DDD architecture.
This module is responsible for Shopping Cart management and the Order Checkout process.

# Context
- **The Coordinator:** The Sales module is the "Customer" of both Catalog (to get price/name) and Inventory (to reserve stock).
- **Integrity:** This module MUST ensure that an Order is only created if Stock is successfully reserved.
- **Idempotency:** The `PlaceOrder` command is a critical financial transaction and must implement the Idempotency pattern defined in `project.md`.

# Requirements

## 1. Database Schema (Prisma)
Define the schema for Sales in `infrastructure` context:
- `Cart`: `id`, `userId` (or `sessionId` for guest), `status` (ACTIVE, MERGED, CHECKOUT).
- `CartItem`: `cartId`, `productId`, `sku`, `quantity`, `addedAt`.
- `Order`:
    - `id`: UUID.
    - `orderNumber`: String (Human readable, e.g., "ORD-2026-001").
    - `userId`: String.
    - `totalAmount`: Decimal.
    - `status`: Enum (PENDING_PAYMENT, PAID, CANCELLED, COMPLETED).
    - `paymentStatus`: Enum (UNPAID, PAID, REFUNDED).
- `OrderItem`: `orderId`, `productId`, `sku`, `productName`, `unitPrice`, `quantity`.

## 2. Domain Layer (`src/modules/sales/domain/`)
- **Aggregate Root: `Order`**
    - **Properties:** `items` (OrderItem[]), `status`, `totalAmount` (Money VO).
    - **Logic:** `addItem()`, `calculateTotal()`, `markAsPaid()`, `cancel()`.
- **Aggregate Root: `Cart`**
    - **Logic:** `addItem()`, `removeItem()`, `merge()` (Guest cart -> User cart).
- **Services (Domain Services):**
    - `OrderDomainService`: Responsible for the complex logic of converting a `Cart` into an `Order`.

## 3. Application Layer (`src/modules/sales/application/`)
- **Feature: Place Order**
    - **Command:** `PlaceOrderCommand` (userId, cartId).
    - **Handler Logic (Crucial Step):**
        1. Load `Cart` aggregate.
        2. **Integration:** Call `IInventoryServiceAdapter.reserveStock(items)` (Synchronous or strictly orchestrated).
            - *If Inventory fails:* Throw `OutOfStockError`.
        3. Create `Order` aggregate from Cart.
        4. Save `Order` to Repository.
        5. Clear/Close `Cart`.
        6. Publish `OrderPlacedEvent`.

## 4. Infrastructure Layer (`src/modules/sales/infrastructure/`)
- **Persistence:** `PrismaOrderRepository`, `PrismaCartRepository`.
- **Adapters (Anti-Corruption Layer):**
    - `InventoryServiceAdapter`: Implements an interface to talk to the `Inventory` module (either via direct Module injection or Internal API). *For this Monorepo, direct injection of InventoryService (Application layer) is acceptable, but keep it wrapped in an Adapter interface to decouple Domain.*

## 5. Presentation Layer
- `CartController`: Add/Remove items.
- `OrderController`:
    - `POST /orders/place`: **Apply Idempotency Interceptor here.**

# Output
1.  Prisma Schema additions.
2.  Folder structure creation.
3.  Code for `Order` and `Cart` Aggregates.
4.  Code for `PlaceOrderHandler` with Inventory reservation logic hook.
5.  Code for `InventoryServiceAdapter` (Skeleton).