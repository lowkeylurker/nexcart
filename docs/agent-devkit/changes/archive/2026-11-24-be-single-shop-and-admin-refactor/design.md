# BE Single-Shop Consolidation & Admin Refactor

This design aligns `nexcart-be/` and `nexcart-admin/` (plus remaining seller-type consumers in `nexcart-fe/`) with the COD-only MVP **single-shop badminton store** defined in [PRD.md](../../../../../PRD.md) and the locked **Sport** design system in [DESIGN.md](../../../../../DESIGN.md).

## Goal

Migrate `nexcart-be/` to a true single-shop database schema and API surface (removing `Seller`, `SocialModule` video reviews, and multi-seller constraints), introduce Clerk authentication and real store/catalog/inventory/order/user admin endpoints, and refactor `nexcart-admin/` from mock/placeholder pages into a live Clerk-authenticated Admin Operations Portal.

## Scope

In scope:
- **User-confirmed architectural decisions (resolved before planning):**
  1. **Admin Auth (`A1`):** Replace the non-existent `POST /auth/login` + `admin_token` flow in `nexcart-admin/` with **Clerk (`@clerk/nextjs`)** + `@Roles(Role.ADMIN)` so Admin uses the exact same `ClerkAuthGuard` / `RolesGuard` pipeline as `nexcart-be/`.
  2. **Schema Migration (`A2`):** Remove `Seller` and Social models (`VideoReview`, `Comment`, `Reaction`, and related enums/relations, plus `Role.SELLER`) directly in `nexcart-be/prisma/schema.prisma` via Prisma migration and replace multi-seller seed data in `nexcart-be/prisma/seed.ts` with the badminton shop catalog and default `Shop`.
  3. **Admin Scope (`A3`):** Wire real data & actions for **Dashboard** (`/`), **Catalog** (`/catalog/products`, `/catalog/categories`, `/catalog/brands` + inventory adjustment), **Orders (COD)** (`/orders`), **Customers** (`/users/customers`), **Store Settings** (`/system/settings`), and **Staff** (`/system/staff`). Admin Chat inbox stays deferred to a subsequent phase.
- **Prisma schema & seed refactor (`nexcart-be/prisma/`):**
  - Drop `Seller`, `VideoReview`, `Comment`, `Reaction`, `VideoReviewStatus`, `CommentTargetType`, `ReactionTargetType`, `ReactionType`, and `Role.SELLER` from `schema.prisma`; remove `sellerId` foreign keys from `Product`, `Shop`, `Order`, and `Coupon`; add `name`, `description`, `logoUrl` on `Shop` for the single store profile.
  - Replace legacy multi-seller seed data in `nexcart-be/prisma/seed.ts` with single-shop badminton categories, brands, racket/shoe/shuttlecock SKUs, `InventoryItem` stock rows, and default `Shop` + `Address`.
- **BE Single-Shop Domain & API Cleanup (`nexcart-be/src/`):**
  - Remove `nexcart-be/src/modules/social/**` and unregister `SocialModule` from `nexcart-be/src/app.module.ts`.
  - Remove legacy `Seller*` aggregates/repositories/DTOs from `nexcart-be/src/modules/iam/` and `nexcart-be/src/common/`; update `ClerkIdentityService`, `AuthenticatedUser`, and `UserController` (`@Roles(Role.BUYER, Role.ADMIN)` plus Admin user listing `GET /users` and role update `PATCH /users/:id/role`).
  - Convert `StoreModule` (`nexcart-be/src/modules/store/`) into single-shop store configuration: `GET /store` (`@Public()`) and `PUT /store` (`@Roles(Role.ADMIN)`) reading/updating the singleton active `Shop` + `Address`.
  - Update `CatalogModule`: remove `requireSellerId`, restrict product/category/brand writes (`POST/PUT/DELETE /catalog/products`, `POST /catalog/products/:id/publish`, CRUD on `/categories` & `/brands`) to `@Roles(Role.ADMIN)`, add `search` query filtering and total variant stock aggregation to `ListProductsHandler`, and drop `p.seller_id` from `RecommendationRepository` SQL + `CatalogServiceAdapter`.
  - Update `SalesModule`: remove multi-seller cart check in `PlaceOrderHandler` (resolving singleton `Shop`), enforce cart/order ownership + `idempotencyKey` deduplication on `CartController` & `PlaceOrderHandler`, ensure COD `Order` confirmation / Admin fulfillment transitions (`GET /orders/admin`, `GET /orders/admin/stats`, `PATCH /orders/:id/status`) with stock release on `CANCELLED`.
- **FE Single-Shop Contract Cleanup (`nexcart-fe/src/`):**
  - Update remaining `.seller` / `/users/seller` / `/shops/public` references (`nexcart-fe/src/features/product/`, `nexcart-fe/src/features/shop/`, `nexcart-fe/src/features/user/`, `nexcart-fe/src/app/(buyer)/shop/[id]/`, `nexcart-fe/src/app/user/orders/order-table.tsx`, `nexcart-fe/src/components/features/chat/`) so FE types and requests match the seller-free BE responses cleanly.
- **Admin Portal Refactor (`nexcart-admin/`):**
  - Install `@clerk/nextjs`, replace `admin_token` Edge middleware (`nexcart-admin/src/middleware.ts`) and `/login` form (`nexcart-admin/src/app/login/page.tsx`) with Clerk authentication + Sport login shell + role guard verifying `ADMIN` role.
  - Update `nexcart-admin/src/lib/api.ts` to attach the Clerk Bearer token, default `API_URL` to `http://localhost:4000` (matching `envSchema`), and unwrap BE `ResponseInterceptor` `{ status, message, data }` envelopes cleanly.
  - Replace all mock/placeholder pages (`/`, `/catalog/products`, `/catalog/categories`, `/catalog/brands`, `/orders`, `/users/customers`, `/system/settings`, `/system/staff`) with real Ant Design views wired to `nexcart-be/`.

Out of scope:
- PayOS online payment integration or VietQR checkout UI (deferred to Phase 2 per [PRD.md](../../../../../PRD.md)).
- Admin live Chat inbox UI (`/chat` staff view in `nexcart-admin/`, deferred per user decision `A3`).

## Behavior

1. **Single-Shop Catalog, Cart & COD Checkout (`nexcart-be/`, `nexcart-fe/`):**
   - Creating a product in Admin requires no seller profile; `CreateProductHandler` creates the product and variants atomically, `InventoryModule` initializes/adjusts SKU stock via `PUT /inventory/:sku/adjust`.
   - `POST /orders/place` resolves the singleton active `Shop` directly, enforces `idempotencyKey`, validates buyer-owned delivery address, reserves SKU stock atomically, creates a `PENDING` order, and triggers COD payment / order confirmation cleanly without seller boundary errors.
2. **Clerk-Protected Admin Operations (`nexcart-admin/`, `nexcart-be/`):**
   - Signing into `nexcart-admin/` uses Clerk; `middleware.ts` and API guards verify an authenticated `ADMIN` user. Non-`ADMIN` accounts are blocked cleanly.
   - Dashboard shows real aggregated revenue (VND), order counts, customer count, and recent COD orders; Catalog screens support full Product, Category, Brand CRUD and SKU stock adjustments; Orders supports status transitions (`PENDING` -> `CONFIRMED` -> `SHIPPING` -> `SUCCESS` / `CANCELLED` with stock compensation); Settings reads/updates the store profile (`GET /store`, `PUT /store`).

## Edge cases

- **No default `Shop` seeded or created yet:** `PlaceOrderHandler` / `GET /store` must auto-create or fail with explicit `404/400` guidance if the singleton `Shop` row is missing; `npx prisma db seed` guarantees the default `Shop` + `Address` exist.
- **Prisma raw SQL references (`RecommendationRepository`, `PrismaVectorStore`):** Raw SQL queries selecting `p.seller_id` break immediately after dropping `products.seller_id` -> update `RecommendationRepository` and verify all `$queryRaw` strings against current `schema.prisma` columns.
- **Legacy unit tests referencing `Seller` or `SocialModule`:** `place-order.handler.spec.ts`, `catalog-commands.spec.ts`, `clerk-auth.guard.spec.ts`, and `social.controller.spec.ts` -> update specs for single-shop `Shop`/DTO signatures and remove `social.controller.spec.ts` with `SocialModule`.
- **Admin unauthorized Clerk user (`BUYER` logging into Admin):** If a Clerk-authenticated `BUYER` hits `nexcart-admin/`, `/api` returns `403 Forbidden`; `AdminLayout` detects non-`ADMIN` role from `/users/profile` and shows a clear Sport access-denied state + sign-out button instead of an infinite `401` reload loop.
- **Cart item & Order access control:** Ensure `CartController` `PUT`/`DELETE` verify `cartId` ownership against `requireClerkId(user)` and `GET /orders/:orderNumber` restricts access to the owning buyer or `Role.ADMIN`.

## Interfaces

- `nexcart-be/src/modules/store/store.controller.ts::StoreController`: `GET /store` (`@Public()`), `PUT /store` (`@Roles(Role.ADMIN)`).
- `nexcart-be/src/modules/sales/order.controller.ts::OrderController`: adds `GET /orders/admin`, `GET /orders/admin/stats`, `PATCH /orders/:id/status` (`@Roles(Role.ADMIN)`).
- `nexcart-be/src/modules/iam/user-controller/user.controller.ts::UserController`: adds `GET /users` (`@Roles(Role.ADMIN)`) and `PATCH /users/:id/role` (`@Roles(Role.ADMIN)`).
- `nexcart-be/src/modules/catalog/` controllers: adds `PUT /catalog/products/:id`, `DELETE /catalog/products/:id`, plus `POST/PUT/DELETE` on `categories` and `brands` (`@Roles(Role.ADMIN)`).
- `nexcart-admin/src/lib/api.ts::api`: Bearer Clerk token attachment + `ResponseInterceptor` `.data` envelope unwrap (`response.data?.data ?? response.data`).

## Verification

- `cd nexcart-be && npx prisma generate && npx prisma validate && npx tsc --noEmit && npm run test && npm run build` exits `0`.
- `cd nexcart-admin && npm run lint && npm run build` exits `0` (with placeholder `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` if no `.env` is present).
- `cd nexcart-fe && npx tsc --noEmit` exits `0` and `grep -rn "VideoReview\|SocialModule\|requireSellerId" nexcart-be/src` returns zero matches.
- `validate-llm-wiki.mjs` + `git diff --check` pass after `document-wiki` updates affected `docs/llm/` pages.

## Related context

- [Architecture Overview](../../../../llm/architecture/overview.md)
- [IAM & Users](../../../../llm/domains/iam.md)
- [Catalog](../../../../llm/domains/catalog.md)
- [Inventory](../../../../llm/domains/inventory.md)
- [Store (Shops)](../../../../llm/domains/store.md)
- [Sales (Cart & Orders)](../../../../llm/domains/sales.md)
- [Payment](../../../../llm/domains/payment.md)
- [Social](../../../../llm/domains/social.md)
- [Chat](../../../../llm/domains/chat.md)
- [AI Assistant & Product Recommendations](../../../../llm/integrations/ai-recommendations.md)
