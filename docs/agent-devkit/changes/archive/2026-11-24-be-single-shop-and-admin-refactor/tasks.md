# BE Single-Shop Consolidation & Admin Refactor tasks

## Design

[BE Single-Shop Consolidation & Admin Refactor](design.md)

## Global Constraints

- Payments in MVP stay **COD only**; do NOT implement PayOS endpoints or PayOS webhooks in this phase ([PRD.md](../../../../../PRD.md)).
- Keep Admin authentication unified on **Clerk (`@clerk/nextjs`)** + `ClerkAuthGuard` + `@Roles(Role.ADMIN)`; do NOT introduce separate password tables or legacy JWT auth endpoints.
- Scope `nexcart-admin/` strictly to Dashboard, Catalog (`Products`, `Categories`, `Brands` + Inventory adjustment), Orders (`COD`), Customers, Store Settings, and Staff; leave Admin Chat inbox to a future phase.
- Preserve `nexcart-be/` conventions (`AGENTS.md`): snake_case `@@map(...)`, `class-validator` DTO decorators, plain controller returns for global `ResponseInterceptor`, single quotes without semicolons in `nexcart-be/` and `nexcart-fe/`.

## Impact map

Entry: `nexcart-be/prisma/schema.prisma`, `nexcart-be/src/app.module.ts`, `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-admin/src/middleware.ts`, `nexcart-admin/src/lib/api.ts`, `nexcart-admin/src/app/(dashboard)/page.tsx`
Flow:
- `nexcart-admin/` (`clerkMiddleware` -> `ClerkProvider` -> `AdminLayout` + `api.ts` Bearer Clerk token -> dashboard/catalog/orders/users/settings pages) -> `nexcart-be/` (`ClerkAuthGuard` + `RolesGuard` `@Roles(Role.ADMIN)`) -> Prisma PostgreSQL
- `nexcart-fe/` (`useApiClient` / `http`) -> `nexcart-be/` (`CatalogController`, `StoreController`, `CartController`, `OrderController`, `PaymentController`)
State changes: Drops `Seller`, `VideoReview`, `Comment`, `Reaction` tables/relations and `Role.SELLER`; consolidates on singleton `Shop`; enforces ownership + `idempotencyKey` on cart/order placement; updates `nexcart-admin/` cookie auth to Clerk.
External effects: Prisma migration (`npx prisma migrate dev`) against PostgreSQL, Clerk session verification in `nexcart-admin/`, Google Fonts & Ant Design tokens already installed.
Change candidates: `nexcart-be/prisma/**`, `nexcart-be/src/**`, `nexcart-admin/package.json`, `nexcart-admin/src/**`, `nexcart-fe/src/features/**`, `nexcart-fe/src/types/**`, affected `nexcart-fe/src/app/**`.
Verification: `cd nexcart-be && npx prisma generate && npx prisma validate && npx tsc --noEmit && npm run test && npm run build`, `cd nexcart-fe && npx tsc --noEmit`, `cd nexcart-admin && npm run lint && npm run build`, `validate-llm-wiki.mjs`, `git diff --check`.
Verified at: 1613c527eb1e0f2d741a2b1d2f7443bd6a30b8ef

## Tasks

### Task 1 — Migrate Prisma schema to single-shop badminton store, prune SocialModule & Seller domain, and update seed

Files:
- `nexcart-be/prisma/schema.prisma`, `nexcart-be/prisma/seed.ts`, new Prisma migration under `nexcart-be/prisma/migrations/`
- Remove: `nexcart-be/src/modules/social/**`, `nexcart-be/src/schemas/seller.schema.ts`, `nexcart-be/src/common/dtos/seller-response.dto.ts`, `nexcart-be/src/modules/iam/user-domain/aggregates/seller.aggregate.ts`, `nexcart-be/src/modules/iam/user-infrastructure/ports/seller-repository.port.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/seller.repository.ts`, `nexcart-be/src/modules/iam/user-application/dtos/read-models/seller-profile.read-model.ts`, `nexcart-be/src/modules/iam/user-controller/dtos/responses/seller-profile.response.dto.ts`
- `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/constants/roles.enum.ts`, `nexcart-be/src/common/interfaces/authenticated-user.interface.ts`, `nexcart-be/src/common/utils/auth-context.util.ts`
- `nexcart-be/src/modules/iam/iam.module.ts`, `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`, `nexcart-be/src/modules/iam/user-application/user-application.service.ts`, `nexcart-be/src/modules/iam/user-controller/user.controller.ts`

Interfaces: Produces regenerated `@prisma/client` without `Seller`, `VideoReview`, `Comment`, `Reaction`, or `Role.SELLER`; exports single-shop `Shop` fields (`name`, `description`, `logoUrl`, `phone`, `status`) and `Role` (`BUYER`, `ADMIN`) plus Admin user management endpoints (`GET /users`, `PATCH /users/:id/role`).
Change: Update `schema.prisma` and create/generate Prisma migration; remove `SocialModule` and `Seller*` domain/repository files; update `AuthenticatedUser` and `UserController` to remove `sellerId`/`Role.SELLER` and expose Admin customer/staff listing + role update routes; rewrite `seed.ts` with single-shop badminton categories, brands, products, variants, `InventoryItem` stock, and default `Shop`.
Verify: `cd nexcart-be && npx prisma validate && npx prisma generate` succeeds and `grep -rn "VideoReview\|SocialModule\|requireSellerId" src/` returns empty.
Progress: done
Result: Updated `prisma/schema.prisma` (dropped `Seller`, `VideoReview`, `Comment`, `Reaction`, `Role.SELLER` and added single-shop `Shop` fields), generated offline SQL migration `20261125021000_single_shop_remove_seller_social`, rewrote `prisma/seed.ts` for NexCart Badminton, removed `SocialModule` & `Seller*` IAM files, added Admin `GET /users` + `PATCH /users/:id/role`, and passed `prisma validate` + `prisma generate`.

### Task 2 — Refactor BE Store, Catalog, Inventory, Chat & Recommendation modules for single-shop Admin operations

Files:
- `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/application/**` (`GetStoreQuery`, `UpdateStoreCommand`, `UpdateStoreDto`)
- `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/brand.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/**`, `nexcart-be/src/modules/catalog/application/queries/**`
- `nexcart-be/src/modules/inventory/inventory.controller.ts` (switch `Role.SELLER` -> `Role.ADMIN`)
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`, `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`
- `nexcart-be/src/common/dtos/*.ts`, `nexcart-be/src/schemas/*.ts`

Interfaces: Exposes `GET /store` (`@Public()`), `PUT /store` (`@Roles(Role.ADMIN)`), full `@Roles(Role.ADMIN)` CRUD for `catalog/products`, `categories`, and `brands`, `search` filter + variant stock summary on `ListProductsHandler`, and seller-free product/shop/conversation shapes.
Change: Convert `StoreModule` to singleton store settings; remove `sellerId` requirements and add update/soft-delete + category/brand CRUD handlers in `CatalogModule`; remove `p.seller_id` from `RecommendationRepository` raw SQL and `shop.seller` includes from `ChatDomainService` / `GetProductDetailsHandler` / `CatalogServiceAdapter`; update `catalog-commands.spec.ts`, `chat-domain.service.spec.ts`, `clerk-auth.guard.spec.ts`, and `recommendation.repository.spec.ts`.
Verify: `cd nexcart-be && npx tsc --noEmit` exits `0` for Store, Catalog, Inventory, Chat, and Recommendation modules.
Progress: done
Result: Refactored `StoreModule` (`GET /store`, `PUT /store`), `CatalogModule` (Admin product/category/brand CRUD + search & stock aggregation, removed `sellerId`), `InventoryController` (`@Roles(Role.ADMIN)`), `ChatDomainService` (`ADMIN` shop access), `RecommendationRepository` SQL, and updated specs (`tsc --noEmit` + Jest passed).

### Task 3 — Refactor BE Sales (single-shop COD, ownership checks, Admin Order APIs) and align remaining FE consumer types

Files:
- `nexcart-be/src/modules/sales/cart.controller.ts`, `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/application/queries/**`, `nexcart-be/src/modules/sales/infrastructure/adapters/catalog-service.adapter.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`, `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.spec.ts`
- `nexcart-be/src/modules/payment/dtos/payment.dto.ts` (keep `COD` primary cleanly without breaking tests)
- `nexcart-fe/src/types/**`, `nexcart-fe/src/features/product/product.service.ts`, `nexcart-fe/src/features/product/useProducts.ts`, `nexcart-fe/src/features/shop/shop.service.ts`, `nexcart-fe/src/features/user/user.service.ts`, `nexcart-fe/src/app/(buyer)/shop/[id]/**`, `nexcart-fe/src/app/user/orders/order-table.tsx`, `nexcart-fe/src/components/features/chat/**`

Interfaces: `PlaceOrderHandler` resolves singleton `Shop` cleanly and enforces `idempotencyKey` deduplication; `OrderController` exposes `GET /orders/admin`, `GET /orders/admin/stats`, and `PATCH /orders/:id/status` (`@Roles(Role.ADMIN)` with stock compensation on `CANCELLED`); `nexcart-fe/` consumes seller-free product/order/store DTOs cleanly.
Change: Drop multi-seller order grouping from `SalesModule`; add ownership verification to `CartController` & `GetOrderHandler` plus `idempotencyKey` dedupe and Admin order management handlers; update `place-order.handler.spec.ts`; remove stale `/users/seller` & `.seller` assumptions from `nexcart-fe/` types and components.
Verify: `cd nexcart-be && npx tsc --noEmit && npm run test && npm run build` passes and `cd ../nexcart-fe && npx tsc --noEmit` exits `0`.
Progress: done
Result: Converted `SalesModule` to single-shop COD (`PlaceOrderHandler` + `idempotencyKey` dedupe, Cart/Order ownership guards, `GET /orders/admin`, `GET /orders/admin/stats`, `PATCH /orders/:id/status`), aligned FE product/shop/user types; verified 12/12 BE test suites (39 tests), BE build, and FE `tsc --noEmit`.

### Task 4 — Refactor nexcart-admin Clerk authentication and API envelope client

Files:
- `nexcart-admin/package.json`, `nexcart-admin/.env.example`
- `nexcart-admin/src/middleware.ts`, `nexcart-admin/src/app/layout.tsx`, `nexcart-admin/src/app/login/page.tsx`, `nexcart-admin/src/lib/api.ts`, `nexcart-admin/src/components/layout/AdminLayout.tsx`

Interfaces: Replaces legacy `admin_token` cookie & `POST /auth/login` with `@clerk/nextjs` `clerkMiddleware`, `<ClerkProvider>`, `<SignIn />` in Sport layout, an `AdminAccessGate` verifying `role === 'ADMIN'` via `/users/profile`, and an Axios client attaching Clerk `getToken()` while unwrapping `{ status, message, data }`.
Change: Install `@clerk/nextjs`; configure `middleware.ts` for `/login` public and `(dashboard)` protected routes; style `/login` with Sport tokens (removing legacy indigo/purple gradient); wire `AdminLayout` logout & token attachment cleanly to Clerk; default `NEXT_PUBLIC_API_URL` to `http://localhost:4000`.
Verify: `cd nexcart-admin && npm run lint && npx tsc --noEmit` exits `0`.
Progress: done
Result: Installed `@clerk/nextjs` in `nexcart-admin/`, migrated `middleware.ts`, `layout.tsx`, and `/login` to Clerk `<SignIn />` (Sport style), wired Bearer Clerk token + `ResponseInterceptor` unwrap in `lib/api.ts`, and added `ADMIN` role verification in `AdminLayout.tsx`; lint + `tsc --noEmit` passed.

### Task 5 — Implement live Admin Operations screens (Dashboard, Catalog/Inventory CRUD, Orders COD, Customers, Settings, Staff)

Files:
- `nexcart-admin/src/app/(dashboard)/page.tsx`
- `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`, `nexcart-admin/src/app/(dashboard)/catalog/categories/page.tsx`, `nexcart-admin/src/app/(dashboard)/catalog/brands/page.tsx`
- `nexcart-admin/src/app/(dashboard)/orders/page.tsx`
- `nexcart-admin/src/app/(dashboard)/users/customers/page.tsx`, `nexcart-admin/src/app/(dashboard)/system/settings/page.tsx`, `nexcart-admin/src/app/(dashboard)/system/staff/page.tsx`

Interfaces: Consumes `nexcart-be/` endpoints (`/orders/admin/stats`, `/orders/admin`, `/orders/:id/status`, `/catalog/products`, `/categories`, `/brands`, `/inventory/:sku/adjust`, `/store`, `/users`).
Change: Replace all mock data and `"Coming soon"` placeholders across the 8 dashboard pages with live React Query views, Ant Design tables/modals/drawers for Product/Category/Brand CRUD + stock adjustment, COD Order lifecycle status controls, Store Settings form, and Customer/Staff role tables formatted in VND & Sport theme tokens.
Verify: `cd nexcart-admin && npm run lint && npm run build` exits `0` cleanly (with no `"Coming soon"` strings remaining under `nexcart-admin/src/app/(dashboard)`).
Progress: done
Result: Built all 8 live Admin screens (`Dashboard`, `Products` + SKU stock drawer, `Categories`, `Brands`, `Orders` COD, `Customers`, `Store Settings`, `Staff`); verified `grep` zero `"Coming soon"` placeholders, `npm run lint` passed, and `npm run build` compiled all 11 static pages.

### Task 6 — Final end-to-end build/test verification and codebase wiki synchronization

Files:
- `docs/llm/INDEX.md`, `docs/llm/architecture/overview.md`, affected `docs/llm/domains/*.md` (`iam.md`, `catalog.md`, `inventory.md`, `store.md`, `sales.md`, `social.md`, `chat.md`), `docs/llm/integrations/ai-recommendations.md`

Interfaces: Final verification and wiki documentation alignment for single-shop `nexcart-be/` and Clerk-authenticated `nexcart-admin/`.
Change: Run `nexcart-be` `prisma generate && npx tsc --noEmit && npm run test && npm run build`, `nexcart-admin` `npm run lint && npm run build`, and `nexcart-fe` `npx tsc --noEmit`; update affected `docs/llm/` pages (retiring `SOC-*` requirements in `docs/llm/INDEX.md` if `SocialModule` is removed); run `validate-llm-wiki.mjs` and `git diff --check`.
Verify: All backend unit tests, TS builds across `nexcart-be/`, `nexcart-admin/`, `nexcart-fe/`, `validate-llm-wiki.mjs`, and `git diff --check` exit `0`.
Progress: done
Result: Updated `docs/llm/INDEX.md` (retired `SOC-*` and `SALES-order-single-seller-and-compensating-release`), `architecture/overview.md`, `domains/{social,store,iam,inventory,catalog,sales,chat}.md`, and `integrations/ai-recommendations.md`. Verified `validate-llm-wiki.mjs` (`16` files, `38` requirements, `0` errors), `nexcart-be` (`prisma validate`, `prisma generate`, `tsc --noEmit`, Jest `12/12` suites / `39/39` tests, `nest build`), `nexcart-admin` (`npm run lint`, `next build` `11/11` pages), `nexcart-fe` (`tsc --noEmit`), and `git diff --check`.

## Files inspected, no change

- `nexcart-be/src/config/env.config.ts` — verified `PORT` defaults to `4000` and env schema requirements.
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts` — verified `ClerkAuthGuard` token verification and `@Public()` opt-out flow.
- `nexcart-be/src/modules/payment/payment.controller.ts` — verified `POST /payments/init` handles `COD` without modification blockers.
- `nexcart-admin/package.json` — confirmed `@clerk/nextjs` is not yet installed.

## Approval Gate

Status: approved

## Decision Log

- `A1` (2026-11-24): Admin portal (`nexcart-admin/`) switches from legacy `POST /auth/login` + `admin_token` cookie to Clerk (`@clerk/nextjs`) aligned with `nexcart-be/` `ClerkAuthGuard` + `@Roles(Role.ADMIN)`.
- `A2` (2026-11-24): Remove `Seller`, `VideoReview`, `Comment`, `Reaction` tables and `Role.SELLER` from `nexcart-be/prisma/schema.prisma` via migration immediately alongside single-shop domain refactor.
- `A3` (2026-11-24): Refactor Admin screens for Dashboard, Catalog (`Products`, `Categories`, `Brands` + Inventory adjustment), Orders (`COD`), Customers, Store Settings, and Staff; defer Admin Chat inbox to a future phase.
