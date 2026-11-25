# Store (Single-Shop Profile & Configuration)

Covers the singleton store profile (`Shop` + `Address`) in `nexcart-be/` and `nexcart-admin/`.

## Requirements

### STORE-singleton-config

The system SHALL expose the single store profile publicly at `GET /store` (auto-initializing a default active `Shop` row when absent) and restrict updates (`PUT /store`) to authenticated `ADMIN` users.

#### Scenario: unauthenticated admin update rejected

- GIVEN an authenticated caller with role `BUYER`
- WHEN `PUT /store` is called with store configuration updates
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

#### Scenario: public store read returns default shop profile

- GIVEN `nexcart-be` has a `StoreModule` connected to PostgreSQL
- WHEN `GET /store` is called without an auth token
- THEN `StoreService.getStore` returns the active `Shop`, nested warehouse `Address`, and active `productCount`

Evidence: `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/store.service.ts`

## Flow

1. **Read store (`GET /store`)**: Public endpoint calling `StoreService.getStore`, which fetches the first non-deleted `Shop` with its `Address`, creates a default `NexCart Badminton Official` record if empty, and counts active products.
2. **Update store (`PUT /store`)**: Guarded by `ClerkAuthGuard` + `RolesGuard` (`Role.ADMIN`). `StoreService.updateStore` updates the store name, description, logo URL, hotline phone, and nested warehouse `Address` (`provinceId`, `districtId`, `wardCode`), wired to `nexcart-admin/src/app/(dashboard)/system/settings/page.tsx`.

## State changes

- `shops` & `addresses`: singleton `Shop` (`status = ACTIVE`) and 1:1 `Address` (`shopId` unique) created or updated cleanly.

## Side effects

- Persists store metadata in PostgreSQL via Prisma; no domain events or queues are emitted.

## Authorization & constraints

- `GET /store` is marked `@Public()`.
- `PUT /store` requires Clerk JWT authentication and `Role.ADMIN`.
- `UpdateStoreDto` validates non-empty `name`, `phone`, `address`, `wardCode`, and integer `provinceId` / `districtId`.

## Error paths

- `400 Bad Request`: `UpdateStoreDto` validation errors (`ValidationPipe`).
- `401 Unauthorized`: missing or invalid Bearer token on `PUT /store`.
- `403 Forbidden`: caller lacks `Role.ADMIN` on `PUT /store`.

## Tests

Tests: none found for `StoreModule` services (verified via Jest run across `nexcart-be/src/`).

## Related

- [Architecture overview](../architecture/overview.md)
- [IAM & Users](iam.md)
- [Sales (Cart & Orders)](sales.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/store/application/dtos/update-store.dto.ts`
- `nexcart-be/src/modules/store/store.controller.ts`
- `nexcart-be/src/modules/store/store.service.ts`
- `nexcart-admin/src/app/(dashboard)/system/settings/page.tsx`
