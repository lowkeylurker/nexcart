# BE Module Simplification, Bug Fixes & Test Expansion (Phase 3 of 3)

This design covers **Phase 3 (Module Simplification, Bug Fixes & Test Expansion)** of the three-phase `nexcart-be/` architecture refactor.

## Goal

Remove dead/broken DDD boilerplate in CRUD-centric backend modules (`CatalogModule`, `PromotionModule`), separate Prisma query logic out of `ChatController`, fix verified runtime query bugs in `SocialModule` and `RecommendationModule`, repair Jest/ESLint tooling in `nexcart-be/`, and expand `.spec.ts` unit test coverage across Phase 2 and Phase 3 behaviors.

## Scope

In scope:
- **Simplify `CatalogModule`**:
  - Remove dead/unused repository and domain abstractions (`IProductRepository`, `ICategoryRepository`, `IBrandRepository`, `PrismaProductRepository`, `PrismaCategoryRepository`, `PrismaBrandRepository`, `ProductMapper`, `Product`, `ProductVariant`, `Category`, `Brand`, `Money`, `ProductAttribute`).
  - Refactor `CreateProductHandler` (`POST /catalog/products`) to validate variants (`discount` `0..100`, `weight > 0`, unique variant SKUs) and persist directly via `PrismaService` (`prisma.product.create` with nested `productVariants`, setting variant price from `priceOverride ?? price`).
  - Fix `CreateProductRequestDto` (`nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`) to replace the no-op `IsObject` stub with real `@IsObject()` from `class-validator`, enforce `@Max(100)` on `discount`, and enforce positive variant `weight` (`@IsPositive()`).
  - Refactor `PublishProductHandler` and `ProductController.publishProduct` (`POST /catalog/products/:id/publish`) to accept caller context (`sellerId`, `role`), query `prisma.product` directly (`404 Not Found` if missing/deleted, `403 Forbidden` if non-`ADMIN` caller is not the owner `sellerId`, `400 Bad Request` if `productVariants.length === 0`), and return the product with its variants without deleting/recreating `productVariants` rows.
- **Remove hollow `PromotionModule`**:
  - Remove `PromotionModule` import from `AppModule` (`nexcart-be/src/app.module.ts`) and delete the unwired `nexcart-be/src/modules/promotion/` directory (`promotion.module.ts`, `coupon.aggregate.ts`, `coupon.repository.ts`), keeping the Prisma `Coupon` / `CouponUser` / `CouponProduct` schema intact for future implementation.
- **Refactor `ChatModule`**:
  - Move all raw Prisma queries, pagination/cursor building, unread counts, and conversation/shop lookups out of `ChatController` into `ChatDomainService` (`nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`), removing `PrismaService` injection from `ChatController` and replacing the N+1 unread-count loop with a single batched `groupBy` query.
- **Fix `SocialModule` reaction ownership lookup**:
  - Update `SocialController.getVideoFeed` and `SocialController.getComments` (`nexcart-be/src/modules/social/social.controller.ts`) to pass `user?.userId ?? null` (internal `User.id` UUID) instead of `user?.clerkId ?? null` into `GetVideoFeedQuery` and `GetCommentsQuery`, aligning reads with `ToggleReactionHandler` writes (`Reaction.userId = user.id`).
- **Fix `RecommendationModule` SQL review join**:
  - Update `RecommendationRepository` (`findSimilarByVector`, `fallbackByCategoryOrBrand`, `getBestSellers`) in `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts` to join `reviews` through `product_variants` (`LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false`) instead of the nonexistent `r.product_id` column.
- **Repair Jest/ESLint tooling & expand unit tests**:
  - Align `devDependencies` in `nexcart-be/package.json` (`jest`, `eslint`, and ESLint plugins compatible with `ts-jest@^29.1.2` and flat `eslint.config.mjs`) so `npm run test` and `npm run lint` execute natively.
  - Add `.spec.ts` unit test suites covering Phase 2 transactional handlers (`InventoryServiceAdapter`, `PlaceOrderHandler`, `InitializePaymentHandler`, `HandleWebhookHandler`, `PaymentEventsOrderHandler`) and Phase 3 handlers/services (`CreateProductHandler`, `PublishProductHandler`, `ChatDomainService`, `SocialController`, `RecommendationRepository`), verifying them alongside the 4 existing Phase 1 specs via `npm run test`.

Out of scope:
- Adding new Prisma schema columns (`products.status`, `products.images`) or running database migrations.
- Modifying `nexcart-fe/` or `nexcart-admin/` source files.
- Implementing `PromotionModule` HTTP endpoints or frontend promotion UI.

## Behavior

1. **Catalog creation & publishing (`CatalogModule`)**:
   - `POST /catalog/products` validates DTO fields (`ValidationPipe`), checks slug uniqueness (`409 Conflict` if active/existing slug), checks variant SKU uniqueness within the request and database (`400` / `409`), creates the `Product` and nested `ProductVariant` rows directly via `PrismaService`, and returns the persisted record including `productVariants`.
   - `POST /catalog/products/:id/publish` passes `(productId, user.sellerId, user.role)` into `PublishProductCommand`. `PublishProductHandler` loads the active product with variants via `PrismaService`: throws `404` if not found, `403 Forbidden` if `command.role !== Role.ADMIN` and `product.sellerId !== command.sellerId`, and `400 Bad Request` if `product.productVariants.length === 0`. Returns `{ ...product, published: true }` without mutating or deleting variant IDs.
2. **Hollow `PromotionModule` removal**:
   - `AppModule` loads without `PromotionModule`; no `/promotions` routes exist (unchanged external HTTP behavior), and dead `Coupon` aggregate/port files are removed while `nexcart-be/prisma/schema.prisma` keeps `Coupon`, `CouponUser`, and `CouponProduct` untouched.
3. **Clean `ChatController` -> `ChatDomainService` delegation**:
   - `ChatController` delegates `listConversations`, `getConversation`, `getMessages`, `createConversation`, `sendMessage`, and `getUnreadCount` directly to `ChatDomainService` methods, keeping identical routes, HTTP error codes (`401`, `403`, `404`), and WebSocket `new_message` emission. `ChatDomainService.listUserConversations` computes per-conversation unread counts via a single `prisma.message.groupBy` query.
4. **Social `isLiked` alignment**:
   - When an authenticated user with a synced `User` record calls `GET /social/feed` or `GET /social/comments/:targetId`, `SocialController` forwards `user?.userId ?? null` so `GetVideoFeedHandler` and `GetCommentsHandler` match `Reaction.userId` (`users.id` UUID) and return `isLiked: true` for items the user previously liked.
5. **Recommendation review aggregation**:
   - `RecommendationRepository` aggregates `AVG(r.rating)` and `COUNT(DISTINCT r.id)` via `pv.id = r.product_variant_id` (excluding soft-deleted reviews `r.is_deleted = false`) across `findSimilarByVector`, `fallbackByCategoryOrBrand`, and `getBestSellers`.
6. **Native `npm run test` & unit test coverage**:
   - `npm run test` runs all existing Phase 1 specs plus newly added Phase 2 & Phase 3 specs in Jest 29 cleanly without dependency version mismatches.

## Edge cases

- **Duplicate variant SKU within `CreateProductRequestDto`**: Two variants in the same request share the same `sku`, or a variant `sku` already exists in `product_variants` → `CreateProductHandler` rejects before DB write with `400 Bad Request` (in-payload duplicate) or `409 Conflict` (existing DB SKU) rather than triggering an unhandled Prisma unique constraint `500`.
- **`ADMIN` publishing another seller's product**: `command.role === Role.ADMIN` bypasses the `sellerId` equality check in `PublishProductHandler` (note: `@Roles(Role.SELLER, Role.ADMIN)` allows both; `ADMIN` tokens may have `sellerId === null`, so controller passes `user.sellerId ?? null` instead of `requireSellerId(user)` which would wrongly reject admins without a `Seller` profile).
- **Empty `conversations` list in `ChatDomainService.listUserConversations`**: When a user has neither `buyerId` nor `shopIds`, or `conversations` page is empty, `groupBy` is skipped cleanly returning `unreadCount: 0`.
- **Authenticated Clerk user on `@Public()` social endpoints without internal `userId`**: If a stale/unsynced Clerk token reaches `GET /social/feed` or `GET /social/comments/:targetId`, `user?.userId ?? null` evaluates to `null` and returns `isLiked: false` cleanly instead of failing.
- **Products with zero reviews in `RecommendationRepository`**: `LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false` preserves products with no reviews (`avgRating: null`, `totalReviews: 0`).

## Interfaces

- `PublishProductCommand` (`nexcart-be/src/modules/catalog/application/commands/publish-product.command.ts`):
  ```ts
  export class PublishProductCommand {
    constructor(
      public readonly productId: number,
      public readonly sellerId: string | null,
      public readonly role: Role
    ) {}
  }
  ```
- `ChatDomainService` (`nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`): adds HTTP/read orchestration methods consumed by `ChatController`:
  - `listUserConversations(userId: string, page: number, limit: number)`
  - `getConversationForUser(userId: string, conversationId: string)`
  - `getConversationMessagesForUser(userId: string, conversationId: string, page: number, limit: number, before?: string)`
  - `initiateConversation(userId: string, shopId: number, metadata?: Prisma.InputJsonValue)`
  - `sendHttpMessage(userId: string, conversationId: string, input: { content: string; type?: 'TEXT' | 'IMAGE' | 'PRODUCT_CARD'; metadata?: Prisma.InputJsonValue })`
  - `getUserUnreadCount(userId: string)`
- `CreateProductRequestDto` (`nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`): `discount` constrained `@Min(0)` `@Max(100)`, `weight` constrained `@IsPositive()`, `attributes` constrained `@IsObject()` `@IsOptional()`.

## Verification

- `cd nexcart-be && npx prisma generate && npx tsc --noEmit && npm run build`
- `cd nexcart-be && npm run test` (all Phase 1, Phase 2, and Phase 3 `.spec.ts` files pass under Jest 29)
- `cd nexcart-be && npx prettier --check` on modified/new `.ts` files (plus `npm run lint` if ESLint plugins resolve cleanly)
- `node "/home/levion/Documents/projects/nexcart/.agents/skills/document-wiki/scripts/validate-llm-wiki.mjs" "/home/levion/Documents/projects/nexcart"` -> `0 errors`
- `git diff --check`

## Related context

- [Architecture Overview](../../../../llm/architecture/overview.md)
- [Catalog](../../../../llm/domains/catalog.md)
- [Chat](../../../../llm/domains/chat.md)
- [Social](../../../../llm/domains/social.md)
- [Promotion](../../../../llm/domains/promotion.md)
- [AI & Recommendations](../../../../llm/integrations/ai-recommendations.md)
- [IAM & Users](../../../../llm/domains/iam.md)
- [Sales (Cart & Orders)](../../../../llm/domains/sales.md)
- [Inventory](../../../../llm/domains/inventory.md)
- [Payment](../../../../llm/domains/payment.md)

## Previous work

- [Phase 1: BE Core Foundation Refactor](../2026-11-24-be-core-foundation-refactor/design.md) — [tasks](../2026-11-24-be-core-foundation-refactor/tasks.md) · [delta](../2026-11-24-be-core-foundation-refactor/delta.md)
- [Phase 2: BE Transactional Core Refactor](../2026-11-24-be-transactional-core/design.md) — [tasks](../2026-11-24-be-transactional-core/tasks.md) · [delta](../2026-11-24-be-transactional-core/delta.md)
