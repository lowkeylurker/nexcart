# Inventory

Covers SKU-level stock tracking, stock reservation/release/sale confirmation, manual stock adjustment, and optimistic concurrency control in `nexcart-be/`.

## Requirements

### INV-adjust-admin-only

The system SHALL restrict manual stock adjustments (`PUT /inventory/:sku/adjust`) to authenticated `ADMIN` users and prevent reducing total quantity below the currently reserved amount.

#### Scenario: reducing stock below reserved rejected

- GIVEN an `InventoryItem` with `quantity: 10` and `reserved: 6`
- WHEN `adjustStock(-5, reason)` is executed
- THEN the aggregate rejects the adjustment because `quantity + delta < reserved`

Evidence: `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`

### INV-optimistic-concurrency-retry

The system SHALL use version-checked optimistic locking on stock mutations, retrying up to 3 times on `ConcurrencyError` before failing with `409 Conflict`.

#### Scenario: concurrent updates exhaust retries

- GIVEN two concurrent updates targeting the same SKU and `version`
- WHEN `PrismaInventoryRepository.save` observes `updateMany.count === 0` for 3 consecutive retries in `InventoryService`
- THEN `InventoryService` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`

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

### INV-reserve-checks-available

The system SHALL reject reserving more stock than the currently available amount (`quantity - reserved`) with `400 Bad Request`.

#### Scenario: insufficient available stock rejected

- GIVEN an `InventoryItem` for `SKU-1` with `quantity: 5` and `reserved: 3` (available `2`)
- WHEN `InventoryService.reserveStock` is called with `amount: 4`
- THEN `InventoryItem.reserveStock` throws `InsufficientStockDomainError` and `InventoryService` responds with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`

### INV-unique-sku-creation

The system SHALL reject creating a duplicate inventory item for an already registered SKU with `409 Conflict`.

#### Scenario: duplicate SKU rejected on create

- GIVEN an existing `InventoryItem` for `SKU-1`
- WHEN `POST /inventory` is called with `sku: "SKU-1"`
- THEN `InventoryService.createInventoryItem` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`

## Flow

1. **Query stock (`GET /inventory/:sku`)**: Public endpoint returning `{ id, productId, sku, quantity, reserved, available: quantity - reserved, location }` via `InventoryService.getInventory`.
2. **Create item (`POST /inventory`)**: `InventoryService.createInventoryItem` verifies SKU uniqueness, initializes `InventoryItem` (`quantity=0, reserved=0, version=0`), optionally calls `addStock(initialQuantity, 'Initial stock')`, and inserts the item plus initial `INBOUND` `StockTransaction`.
3. **Stock mutations (`PUT /inventory/:sku/adjust`, `POST /inventory/reserve`, `POST /inventory/release`, `POST /inventory/confirm-sale`)**: `InventoryService` delegates mutations through a shared `executeWithRetry` helper (`MAX_RETRIES = 3`, linear backoff `50 * retries` ms) that loads the item by SKU, mutates the aggregate, increments `version`, appends a `StockTransaction`, and persists via `PrismaInventoryRepository.save`.
4. **Cross-module caller**: `SalesModule`'s `InventoryServiceAdapter` injects and calls `InventoryService` (`reserveStock`, `releaseStock`, `confirmSale`) with the caller's PostgreSQL transaction. Checkout and settlement retry the enclosing serializable transaction so they can reread every SKU. Standalone inventory mutations continue to retry a single SKU.

## State changes

- `inventory_items`:
  - `addStock(amount)`: `quantity += amount`, `version += 1` (`INBOUND`, `+amount`).
  - `reserveStock(amount)`: `reserved += amount`, `version += 1` (`RESERVED`, `+amount`).
  - `releaseStock(amount)`: `reserved -= amount`, `version += 1` (`RELEASED`, `-amount`).
  - `confirmSale(amount)`: `quantity -= amount`, `reserved -= amount`, `version += 1` (`SOLD`, `-amount`).
  - `adjustStock(delta)`: `quantity += delta`, `version += 1` (`INBOUND` if `delta > 0`, `OUTBOUND` if `delta < 0`).
- `stock_transactions`: immutable ledger rows appended via `prisma.stockTransaction.createMany` after each mutation.

## Side effects

- Updates `inventory_items` (conditional on `where: { id, version: currentVersion - 1 }`) and inserts audit rows into `stock_transactions` atomically inside `prisma.$transaction`. No events or external API calls are emitted.

## Authorization & constraints

- `GET /inventory/:sku`: marked `@Public()`.
- `PUT /inventory/:sku/adjust`: global `ClerkAuthGuard` + `RolesGuard` with `Role.ADMIN` only.
- `POST /inventory`, `POST /inventory/reserve`, `POST /inventory/release`, `POST /inventory/confirm-sale`: global `ClerkAuthGuard` + `RolesGuard` with `Role.ADMIN`.
- DTO constraints (`nexcart-be/src/modules/inventory/application/dtos/inventory.dto.ts`): `amount >= 1` for reserve/release/confirm-sale, `initialQuantity >= 0`, `delta !== 0` for adjust.
- Aggregate invariants: `releaseStock` requires `reserved >= amount`; `confirmSale` requires `reserved >= amount` and `quantity >= amount`.

## Error paths

- `400 Bad Request`: DTO validation failure, or `InsufficientStockDomainError` in `InventoryService.reserveStock`.
- `401 Unauthorized` / `403 Forbidden`: guard rejection on protected routes.
- `404 Not Found`: SKU does not exist (`InventoryService` queries/mutations).
- `409 Conflict`: duplicate SKU on creation (`InventoryService.createInventoryItem`) or optimistic-lock retry exhaustion (`ConcurrencyError` after 3 retries).
- `500 Internal Server Error`: unhandled aggregate `Error` (e.g., `delta === 0` or releasing more than `reserved`) caught by `AllExceptionsFilter`.

## Tests

- `nexcart-be/src/modules/inventory/inventory.service.spec.ts` (covers `reserveStock` `400` insufficient stock, `409` 3-retry `ConcurrencyError` exhaustion, and `adjustStock` below `reserved` guard under Jest 29).
- `nexcart-be/test/checkout-cod.e2e-spec.ts` verifies the stock ledger for successful checkout, sale, release and transaction rollback.

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](catalog.md)
- [Sales (Cart & Orders)](sales.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/inventory/application/dtos/inventory.dto.ts`
- `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`
- `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`
- `nexcart-be/src/modules/inventory/inventory.controller.ts`
- `nexcart-be/src/modules/inventory/inventory.service.spec.ts`
- `nexcart-be/src/modules/inventory/inventory.service.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
- `nexcart-be/src/modules/sales/order.service.ts`
- `nexcart-be/test/checkout-cod.e2e-spec.ts`
