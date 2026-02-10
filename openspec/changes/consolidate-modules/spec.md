# Role
Act as a Senior Backend Architect performing a Codebase Consolidation.

# Task
Clean up, rename, and scaffold modules to align with the final Strict DDD Architecture.

# Context
- **Current Modules:** `auth`, `catalog`, `iam`, `inventory`, `notification`, `payment`, `reviews`, `sales`, `shared`, `shops`.
- **Goal:** Eliminate redundancy (`auth`), rename for scope (`reviews` -> `social`, `shops` -> `store`), and add missing context (`promotion`).

# Requirements

## 1. Eliminate Redundancy (`auth` vs `iam`)
- **Check:** Ensure `iam` module handles all authentication logic (Guard, Decorators, Service).
- **Action:** Delete `src/modules/auth` folder.
- **Update:** Check `app.module.ts` to remove `AuthModule` and ensure `IamModule` is imported.

## 2. Refactor `shops` to `store`
- **Rename:** Folder `src/modules/shops` -> `src/modules/store`.
- **Refactor Code:**
    - Rename Class `ShopsModule` -> `StoreModule`.
    - Rename Controller/Service files to use `store` prefix (e.g., `store.controller.ts`).
    - Update imports in `app.module.ts`.
- **Reason:** Aligns with the "Store Bounded Context" definition.

## 3. Expand `reviews` to `social`
- **Rename:** Folder `src/modules/reviews` -> `src/modules/social`.
- **Refactor Code:**
    - Rename Class `ReviewsModule` -> `SocialModule`.
    - Keep `Review` as an Aggregate Root inside `social/domain/`.
    - Prepare structure for future `Comment` and `VideoPost` aggregates.

## 4. Scaffold `promotion`
- **Action:** Create `src/modules/promotion` folder structure (following DDD: domain, application, infrastructure, presentation).
- **Scaffold:** Create a placeholder `PromotionModule` and register it in `app.module.ts`.

## 5. Verification
- **App Module:** Ensure `src/app.module.ts` imports exactly these modules:
    - `IamModule`, `StoreModule`, `CatalogModule`, `InventoryModule`, `SalesModule`, `PaymentModule`, `PromotionModule`, `SocialModule`, `NotificationModule`, `SharedModule`.

# Output
1.  Updated `src/app.module.ts`.
2.  Shell commands to perform the renaming and deletion safely.
3.  Skeleton code for the new `PromotionModule`.