# Role
Act as a Senior Backend Architect specializing in NestJS, DDD, and High-Concurrency Systems.

# Task
Initialize the **Inventory** module (Bounded Context) following Strict DDD architecture.
This module is responsible for managing stock levels, handling reservations, and tracking stock movements.

# Context
- **Separation of Concerns:** The Inventory module DOES NOT know about Product details (name, image, price). It only knows `productId` (as a reference ID) and `sku`.
- **Concurrency Requirement:** Use **Optimistic Locking** (via a `version` field) to handle race conditions when multiple users try to reserve stock simultaneously.

# Requirements

## 1. Database Schema (Prisma)
Define the schema for Inventory in `infrastructure` context. We need:
- Model `InventoryItem`:
    - `id`: UUID.
    - `productId`: String (Indexed, Foreign Key reference to Catalog context logically).
    - `sku`: String (Unique).
    - `quantity`: Int (Current available stock).
    - `reserved`: Int (Stock currently held in user carts but not paid).
    - `version`: Int (For Optimistic Locking).
    - `location`: String? (Warehouse location, e.g., "Shelf-A1").
- Model `StockTransaction` (Audit Log):
    - `id`: UUID.
    - `inventoryItemId`: Relation to InventoryItem.
    - `type`: Enum (INBOUND, OUTBOUND, RESERVED, SOLD).
    - `delta`: Int (Change amount, e.g., +10, -5).
    - `reason`: String? (e.g., "Order #123").

## 2. Domain Layer (`src/modules/inventory/domain/`)
- **Aggregate Root: `InventoryItem`**
    - **Properties:** `productId`, `sku`, `quantity`, `reserved`, `version`.
    - **Business Logic Methods:**
        - `addStock(amount: number)`: Increases quantity.
        - `reserveStock(amount: number)`:
            - Logic: Check if `(quantity - reserved) >= amount`.
            - If yes: `reserved += amount`.
            - If no: Throw `InsufficientStockDomainError`.
        - `confirmSales(amount: number)`: `quantity -= amount`, `reserved -= amount`.
- **Repository Interface: `IInventoryRepository`**
    - `findByProductId(productId: string): Promise<InventoryItem | null>`
    - `save(item: InventoryItem): Promise<void>` (Must handle version check).

## 3. Application Layer (`src/modules/inventory/application/`)
- **Command: `AdjustStockCommand`** (For Admin importing goods).
- **Command: `ReserveStockCommand`** (For Sales Context when user adds to cart).
    - **Handler Logic:**
        1. Load `InventoryItem`.
        2. Call `item.reserveStock(amount)`.
        3. Save to Repo.
        4. **Retry Strategy:** If `save()` fails due to version mismatch (Concurrency Conflict), retry X times or throw error.

## 4. Infrastructure Layer (`src/modules/inventory/infrastructure/`)
- **Persistence:** `PrismaInventoryRepository`.
    - **Optimistic Locking Implementation:**
        - When updating, use Prisma `updateMany` with `where: { id: item.id, version: item.version }`.
        - If `count === 0`, it means someone else modified the record -> Throw `ConcurrencyError`.
- **Mapper:** `InventoryMapper` (Prisma <-> Domain).

## 5. Presentation Layer
- `InventoryController`: Endpoints for checking stock and internal endpoints for reserving stock (protected by API Key or Internal Guard).

# Output
1.  Prisma Schema additions (SDL format).
2.  Folder structure creation command.
3.  Code for `InventoryItem` Aggregate Root.
4.  Code for `PrismaInventoryRepository` implementing Optimistic Locking.
5.  Code for `ReserveStockHandler`.