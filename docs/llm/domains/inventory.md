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
- WHEN `PrismaInventoryRepository.save` observes `updateMany.count === 0` for 3 consecutive retries in `ReserveStockHandler`
- THEN the handler throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/inventory/application/commands/reserve-stock.handler.ts`, `nexcart-be/src/modules/inventory/application/commands/adjust-stock.handler.ts`

### INV-reserve-checks-available

The system SHALL reject reserving more stock than the currently available amount (`quantity - reserved`) with `400 Bad Request`.

#### Scenario: insufficient available stock rejected

- GIVEN an `InventoryItem` for `SKU-1` with `quantity: 5` and `reserved: 3` (available `2`)
- WHEN `ReserveStockCommand` requests `amount: 4`
- THEN `InventoryItem.reserveStock` throws `InsufficientStockDomainError` and `ReserveStockHandler` responds with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`, `nexcart-be/src/modules/inventory/application/commands/reserve-stock.handler.ts`

### INV-unique-sku-creation

The system SHALL reject creating a duplicate inventory item for an already registered SKU with `409 Conflict`.

#### Scenario: duplicate SKU rejected on create

- GIVEN an existing `InventoryItem` for `SKU-1`
- WHEN `POST /inventory` is called with `sku: "SKU-1"`
- THEN `CreateInventoryItemHandler` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/inventory/application/commands/create-inventory-item.handler.ts`

## Flow

1. **Query stock (`GET /inventory/:sku`)**: Public endpoint returning `{ id, productId, sku, quantity, reserved, available: quantity - reserved, location }` via `GetInventoryHandler`.
2. **Create item (`POST /inventory`)**: `CreateInventoryItemHandler` verifies SKU uniqueness, initializes `InventoryItem` (`quantity=0, reserved=0, version=0`), optionally calls `addStock(initialQuantity, 'Initial stock')`, and inserts the item plus initial `INBOUND` `StockTransaction`.
3. **Stock mutations (`PUT /inventory/:sku/adjust`, `POST /inventory/reserve`, `POST /inventory/release`, `POST /inventory/confirm-sale`)**: Each handler executes a retry loop (`MAX_RETRIES = 3`, linear backoff `50 * retries` ms) that loads the item by SKU, mutates the aggregate, increments `version`, appends a `StockTransaction`, and persists via `PrismaInventoryRepository.save`.
4. **Cross-module caller**: `SalesModule`'s `InventoryServiceAdapter` dispatches `ReserveStockCommand`, `ReleaseStockCommand`, and `ConfirmSaleCommand` over `CommandBus`.

## State changes

- `inventory_items`:
  - `addStock(amount)`: `quantity += amount`, `version += 1` (`INBOUND`, `+amount`).
  - `reserveStock(amount)`: `reserved += amount`, `version += 1` (`RESERVED`, `+amount`).
  - `releaseStock(amount)`: `reserved -= amount`, `version += 1` (`RELEASED`, `-amount`).
  - `confirmSale(amount)`: `quantity -= amount`, `reserved -= amount`, `version += 1` (`SOLD`, `-amount`).
  - `adjustStock(delta)`: `quantity += delta`, `version += 1` (`INBOUND` if `delta > 0`, `OUTBOUND` if `delta < 0`).
- `stock_transactions`: immutable ledger rows appended via `prisma.stockTransaction.createMany` after each mutation.

## Side effects

- Updates `inventory_items` (conditional on `where: { id, version: currentVersion - 1 }`) and inserts audit rows into `stock_transactions`. Note: `updateMany` and `createMany` are executed sequentially without an explicit `prisma.$transaction`. No events or external API calls are emitted.

## Authorization & constraints

- `GET /inventory/:sku`: marked `@Public()`.
- `PUT /inventory/:sku/adjust`: global `ClerkAuthGuard` + `RolesGuard` with `Role.ADMIN` only.
- `POST /inventory`, `POST /inventory/reserve`, `POST /inventory/release`, `POST /inventory/confirm-sale`: global `ClerkAuthGuard` + `RolesGuard` with `Role.SELLER` or `Role.ADMIN`.
- DTO constraints (`nexcart-be/src/modules/inventory/application/dtos/inventory.dto.ts`): `amount >= 1` for reserve/release/confirm-sale, `initialQuantity >= 0`, `delta !== 0` for adjust.
- Aggregate invariants: `releaseStock` requires `reserved >= amount`; `confirmSale` requires `reserved >= amount` and `quantity >= amount`.

## Error paths

- `400 Bad Request`: DTO validation failure, or `InsufficientStockDomainError` in `ReserveStockHandler`.
- `401 Unauthorized` / `403 Forbidden`: guard rejection on protected routes.
- `404 Not Found`: SKU does not exist (`GetInventoryHandler`, `AdjustStockHandler`, `ReserveStockHandler`, `ReleaseStockHandler`, `ConfirmSaleHandler`).
- `409 Conflict`: duplicate SKU on creation (`CreateInventoryItemHandler`) or optimistic-lock retry exhaustion (`ConcurrencyError` after 3 retries).
- `500 Internal Server Error`: unhandled aggregate `Error` (e.g., `delta === 0` or releasing more than `reserved`) caught by `AllExceptionsFilter`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](catalog.md)
- [Sales (Cart & Orders)](sales.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/inventory/application/commands/adjust-stock.handler.ts`
- `nexcart-be/src/modules/inventory/application/commands/confirm-sale.handler.ts`
- `nexcart-be/src/modules/inventory/application/commands/create-inventory-item.handler.ts`
- `nexcart-be/src/modules/inventory/application/commands/release-stock.handler.ts`
- `nexcart-be/src/modules/inventory/application/commands/reserve-stock.handler.ts`
- `nexcart-be/src/modules/inventory/application/dtos/inventory.dto.ts`
- `nexcart-be/src/modules/inventory/application/queries/get-inventory.handler.ts`
- `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`
- `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`
- `nexcart-be/src/modules/inventory/inventory.controller.ts`
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
