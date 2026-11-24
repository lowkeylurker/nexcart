# Store (Shops)

Covers public seller shop profiles and seller shop listing/creation across `nexcart-be/` and `nexcart-fe/`.

## Requirements

### STORE-create-shop-with-address

The system SHALL create a seller's shop together with its associated address record in a single persisted operation, defaulting the shop status to `PENDING`.

#### Scenario: seller creates a new shop

- GIVEN an authenticated user with role `SELLER` or `ADMIN`
- WHEN `POST /shops/add` is called with valid `phone`, `address`, `provinceId`, `districtId`, and `wardCode`
- THEN `CreateShopHandler` creates a `Shop` row with `status: PENDING` and a linked `Address` row and returns the created shop with its address

Evidence: `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/application/commands/create-shop.handler.ts`, `nexcart-be/prisma/schema.prisma`

### STORE-public-profile-not-found

The system SHALL return `404 Not Found` when a public shop profile is requested for a non-existent seller ID.

#### Scenario: unknown seller ID requested

- GIVEN no `Seller` record exists for `sellerId`
- WHEN `GET /shops/public/:sellerId` is called
- THEN `GetPublicShopProfileHandler` throws `NotFoundException`

Evidence: `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/application/queries/get-public-shop-profile.handler.ts`

### STORE-seller-role-required

The system SHALL restrict `GET /shops` and `POST /shops/add` to authenticated users with role `SELLER` or `ADMIN`.

#### Scenario: buyer attempts to list or create shops

- GIVEN an authenticated `BUYER`
- WHEN the user calls `GET /shops` or `POST /shops/add`
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/store/store.controller.ts`

## Flow

1. **Public shop profile (`GET /shops/public/:sellerId`)**: Public endpoint dispatching `GetPublicShopProfileQuery`. `GetPublicShopProfileHandler` loads the `Seller`, linked `User`, latest non-deleted `Shop` with `Address`, and non-deleted product count, returning `{ seller, shop, stats }` (with `productCount` from DB and static placeholder values for rating, follower count, and response metrics).
2. **List seller shops (`GET /shops`)**: Guarded by `ClerkAuthGuard` + `RolesGuard` (`SELLER`, `ADMIN`). `ListShopsHandler` returns non-deleted shops for `sellerId` ordered by `createdAt desc`, including their `address`. Called by `nexcart-fe/src/app/seller/store/storelist/page.tsx` via `getShopsApi`.
3. **Create shop (`POST /shops/add`)**: Guarded by `ClerkAuthGuard` + `RolesGuard` (`SELLER`, `ADMIN`). `CreateShopHandler` inserts a `Shop` with a nested `Address` record. Called by `nexcart-fe/src/app/seller/store/storelist/_components/add-shop.tsx` via `addNewShopApi`.

## State changes

- `shops`: new row created with `status = PENDING`, `isDeleted = false`, and `sellerId`.
- `addresses`: new 1:1 `Address` row linked via unique `shop_id`.

## Side effects

- Atomic database write creating `Shop` and nested `Address` via Prisma. No external services, queues, or domain events are triggered.

## Authorization & constraints

- `GET /shops/public/:sellerId` is public.
- `GET /shops` and `POST /shops/add` require Clerk JWT authentication ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)) and `SELLER` or `ADMIN` role ([IAM-roles-guard](iam.md#iam-roles-guard)).
- `CreateShopDto` requires non-empty `phone`, `address`, and `wardCode`, plus numeric `provinceId` and `districtId`.
- Observed source note: `StoreController` passes `user.clerkId` as `sellerId` to `ListShopsQuery` and `CreateShopCommand`, whereas `Shop.sellerId` is a UUID foreign key to `Seller.id`.

## Error paths

- `400 Bad Request`: `CreateShopDto` validation errors (`ValidationPipe`).
- `401 Unauthorized`: missing or invalid Bearer token (`ClerkAuthGuard`).
- `403 Forbidden`: user lacks `SELLER` or `ADMIN` role (`RolesGuard`).
- `404 Not Found`: unknown `sellerId` on `GET /shops/public/:sellerId`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [IAM & Users](iam.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/store/application/commands/create-shop.handler.ts`
- `nexcart-be/src/modules/store/application/dtos/create-shop.dto.ts`
- `nexcart-be/src/modules/store/application/queries/get-public-shop-profile.handler.ts`
- `nexcart-be/src/modules/store/application/queries/list-shops.handler.ts`
- `nexcart-be/src/modules/store/store.controller.ts`
- `nexcart-fe/src/app/(buyer)/shop/[id]/page.tsx`
- `nexcart-fe/src/app/seller/store/storelist/_components/add-shop.tsx`
- `nexcart-fe/src/app/seller/store/storelist/page.tsx`
- `nexcart-fe/src/features/shop/shop.service.ts`
