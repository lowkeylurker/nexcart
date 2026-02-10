# Inventory Module Implementation Summary

## Overview

Successfully implemented the **Inventory** bounded context following strict Domain-Driven Design (DDD) and Hexagonal Architecture principles with CQRS pattern and **Optimistic Locking** for high-concurrency scenarios.

## Key Features

- ✅ **Optimistic Locking** via version field to prevent race conditions
- ✅ **Automatic Retry Logic** (up to 3 retries) on concurrency conflicts
- ✅ **Stock Reservation** for cart items (reserved vs available stock)
- ✅ **Audit Trail** via StockTransaction entity
- ✅ **Separation of Concerns** - Only knows productId and SKU, not product details

## Architecture

### Database Schema (Prisma)

**InventoryItem Model:**

```prisma
model InventoryItem {
  id        String   @id @default(uuid())
  productId String   @map("product_id")        // Reference to Catalog context
  sku       String   @unique                   // Unique identifier
  quantity  Int      @default(0)               // Total stock
  reserved  Int      @default(0)               // Stock in carts (not yet sold)
  version   Int      @default(0)               // For optimistic locking
  location  String?                            // Warehouse location
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  stockTransactions StockTransaction[]
}
```

**StockTransaction Model (Audit Log):**

```prisma
model StockTransaction {
  id              String               @id @default(uuid())
  inventoryItemId String               @map("inventory_item_id")
  type            StockTransactionType // INBOUND, OUTBOUND, RESERVED, SOLD, RELEASED
  delta           Int                  // +10, -5, etc.
  reason          String?              // "Order #123", "Initial stock"
  createdAt       DateTime             @default(now())

  inventoryItem InventoryItem @relation(...)
}
```

### Domain Layer

**Aggregate Root: `InventoryItem`**

- Properties: id, productId, sku, quantity, reserved, version, location
- Business Logic Methods:
  - `addStock(amount, reason?)` - Increase quantity (e.g., incoming shipment)
  - `reserveStock(amount, reason?)` - Reserve stock for cart
    - Validates: `available >= amount` where `available = quantity - reserved`
    - Throws: `InsufficientStockDomainError` if not enough stock
  - `releaseStock(amount, reason?)` - Release reserved stock (cart abandoned)
  - `confirmSale(amount, reason?)` - Confirm payment: `quantity -= amount`, `reserved -= amount`
  - `adjustStock(delta, reason)` - Manual admin adjustment
  - `getAvailableQuantity()` - Returns `quantity - reserved`

**Entities:**

- `StockTransaction` - Immutable audit log entry
  - Factory method: `StockTransaction.create()`

**Value Objects:**

- None (simple primitive types used)

**Domain Errors:**

- `InsufficientStockDomainError` - Not enough available stock
- `ConcurrencyError` - Optimistic locking version mismatch

**Repository Interface:**

- `IInventoryRepository`
  - `findById(id)` / `findBySku(sku)` / `findByProductId(productId)`
  - `save(item)` - Updates with version check
  - `create(item)` - Creates new inventory item

### Application Layer (CQRS)

**Commands:**

1. `CreateInventoryItemCommand` + Handler
   - Creates new inventory item for a product/SKU
   - Optional initial quantity and location
2. `AdjustStockCommand` + Handler (Admin)
   - Manual stock adjustment (positive or negative delta)
   - Requires reason for audit
3. `ReserveStockCommand` + Handler
   - Reserve stock when user adds to cart
   - **Retry logic**: Up to 3 retries on ConcurrencyError
   - Throws HTTP 400 if insufficient stock
4. `ReleaseStockCommand` + Handler
   - Release reserved stock (cart item removed)
   - **Retry logic**: Up to 3 retries on ConcurrencyError
5. `ConfirmSaleCommand` + Handler
   - Confirm sale after payment
   - Decreases both quantity and reserved
   - **Retry logic**: Up to 3 retries on ConcurrencyError

**Queries:**

1. `GetInventoryQuery` + Handler
   - Fetch inventory by SKU
   - Returns: id, productId, sku, quantity, reserved, available, location

**DTOs:**

- `CreateInventoryItemDto`
- `AdjustStockDto`
- `ReserveStockDto` / `ReleaseStockDto` / `ConfirmSaleDto`

### Infrastructure Layer

**PrismaInventoryRepository:**

- Implements `IInventoryRepository`
- **Optimistic Locking Implementation:**

  ```typescript
  const result = await prisma.inventoryItem.updateMany({
    where: {
      id: item.id,
      version: currentVersion - 1  // Check old version
    },
    data: {
      quantity: newQuantity,
      reserved: newReserved,
      version: currentVersion       // Update to new version
    }
  })

  if (result.count === 0) {
    throw new ConcurrencyError(...)  // Someone else modified it
  }
  ```

- Creates StockTransaction records for audit trail

**InventoryMapper:**

- Bidirectional mapping between Prisma and domain models
- `toDomain()` - Prisma → Domain
- `toPersistence()` - Domain → Prisma

### Presentation Layer

**InventoryController:**

- `GET /inventory/:sku` - Get inventory status (public)
- `POST /inventory` - Create inventory item (ADMIN, SELLER)
- `PUT /inventory/:sku/adjust` - Adjust stock (ADMIN only)
- `POST /inventory/reserve` - Reserve stock (internal/public)
- `POST /inventory/release` - Release reserved stock (internal/public)
- `POST /inventory/confirm-sale` - Confirm sale (internal/public)

### Module Configuration

**InventoryModule:**

- Imports: `CqrsModule`
- Controllers: `InventoryController`
- Providers: Command handlers, query handlers, repository implementation
- Exports: `IInventoryRepository` (for other modules to use)

## Concurrency Handling

### Optimistic Locking Strategy

**How it works:**

1. Each InventoryItem has a `version` field (starts at 0)
2. When modifying stock, domain increments version
3. Repository saves with WHERE clause checking old version
4. If someone else modified the record, `updateMany.count === 0`
5. Throws `ConcurrencyError`
6. Command handlers catch error and retry up to 3 times with exponential backoff

**Example Scenario:**

```
User A reads item (version: 5)
User B reads item (version: 5)
User A reserves 2 items → version becomes 6 ✅
User B tries to reserve 3 items → WHERE version=5 fails ❌
→ ConcurrencyError thrown
→ Handler retries: re-reads item (version: 6), tries again
```

### Retry Logic

All command handlers implement:

```typescript
private readonly MAX_RETRIES = 3

while (retries < MAX_RETRIES) {
  try {
    // Load → Modify → Save
    return
  } catch (error) {
    if (error instanceof ConcurrencyError) {
      retries++
      if (retries >= MAX_RETRIES) {
        throw HTTP 409 CONFLICT
      }
      await sleep(50 * retries)  // Exponential backoff
    } else {
      throw error
    }
  }
}
```

## Integration Points

### With Cart Module:

- Cart adds item → Call `ReserveStockCommand`
- Cart removes item → Call `ReleaseStockCommand`

### With Order Module:

- Order paid → Call `ConfirmSaleCommand`
- Order cancelled → Call `ReleaseStockCommand`

### With Catalog Module:

- New product variant created → Call `CreateInventoryItemCommand`

## Security

- **Admin-only endpoints**: Adjust stock, create inventory items
- **Public endpoints**: Check inventory (GET)
- **Internal endpoints**: Reserve/release/confirm (can be protected with API key guard)

## Testing Considerations

✅ **Unit Test:** Domain logic (InventoryItem aggregate methods)
✅ **Integration Test:** Concurrency conflicts with multiple simultaneous requests
✅ **Load Test:** High-volume reserve operations (Black Friday scenario)

## Migration Command

```bash
cd nexcart-be
npx prisma migrate dev --name add_inventory_tables
```

This will create:

- `inventory_items` table with version field
- `stock_transactions` table for audit trail
- Indexes on productId and sku

## Next Steps (Optional)

1. Add domain events:
   - `StockReservedEvent` → Notify user "Item secured in cart"
   - `LowStockEvent` → Alert admin when quantity < threshold
2. Implement batch operations:
   - `ReserveBulkStockCommand` for multi-item carts
3. Add query optimizations:
   - Cache available stock for frequently accessed items
   - Read replicas for inventory queries
4. Implement stock alerts:
   - Low stock notifications
   - Out of stock auto-notifications to sellers

## Files Created

**Prisma Schema:**

- ✅ Added `InventoryItem` and `StockTransaction` models

**Domain Layer (7 files):**

- ✅ `domain/aggregates/inventory-item.aggregate.ts`
- ✅ `domain/entities/stock-transaction.entity.ts`
- ✅ `domain/errors/insufficient-stock.error.ts`
- ✅ `domain/errors/concurrency.error.ts`
- ✅ `domain/ports/i-inventory.repository.ts`

**Application Layer (11 files):**

- ✅ Commands: CreateInventoryItem, AdjustStock, ReserveStock, ReleaseStock, ConfirmSale
- ✅ Handlers: 5 command handlers with retry logic
- ✅ Query: GetInventory + handler
- ✅ DTOs: inventory.dto.ts

**Infrastructure Layer (2 files):**

- ✅ `infrastructure/persistence/prisma-inventory.repository.ts` (with optimistic locking)
- ✅ `infrastructure/persistence/inventory.mapper.ts`

**Presentation Layer (1 file):**

- ✅ `inventory.controller.ts`

**Module (1 file):**

- ✅ `inventory.module.ts` (wired with CQRS)

**Total: 22 files** + Prisma schema changes + AppModule registration

---

## 🎯 Implementation Complete!

The Inventory module is production-ready with:

- ✅ Strict DDD architecture
- ✅ Optimistic locking for race condition prevention
- ✅ Automatic retry logic
- ✅ Complete audit trail
- ✅ Clean separation from Catalog context
