# Role
Act as a Senior Backend Developer performing a Refactoring Cleanup.

# Task
Finalize the migration to the new DDD architecture by removing legacy modules and registering the new ones.

# Context
We have successfully created 3 new DDD modules:
1. `Catalog` (Replaces old Product/Category logic).
2. `Inventory` (New logic).
3. `Sales` (Replaces old Order/Cart logic).

# Requirements

## 1. Update Root Module (`src/app.module.ts`)
- **Unregister Legacy Modules:** Remove imports and usage of any old modules (e.g., `ProductModule`, `CartModule`, `OrderModule`, `ShopModule` if handled elsewhere).
- **Register New Modules:** Import and add `CatalogModule`, `InventoryModule`, and `SalesModule` to the `imports` array.

## 2. Delete Legacy Code
- **Action:** Delete the following folders inside `src/modules/` (Verify they are legacy before deleting):
    - `products/`
    - `cart/`
    - `orders/`
    - `shops/` (If its logic is now covered by Catalog/Sales).
- **Cleanup Shared:** Check `src/common` or `src/shared` for any files that strictly depended on the deleted modules and are no longer used.

## 3. Verification
- Ensure `src/main.ts` and `src/app.module.ts` compile correctly with only the new modules.

# Output
1.  Updated code for `src/app.module.ts`.
2.  Shell commands to delete the specific legacy folders.