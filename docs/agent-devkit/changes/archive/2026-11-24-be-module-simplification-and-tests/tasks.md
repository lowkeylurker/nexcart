# BE Module Simplification, Bug Fixes & Test Expansion (Phase 3 of 3) tasks

## Design

[BE Module Simplification, Bug Fixes & Test Expansion (Phase 3 of 3)](design.md)

## Global Constraints

- Keep Prisma schema (`nexcart-be/prisma/schema.prisma`) unchanged; do not alter DB columns or run migrations.
- Keep all external HTTP routes, status semantics, and `ResponseInterceptor` envelopes intact (except fixing the `Social` `isLiked` bug, `Recommendation` review join bug, and `Catalog` `POST /catalog/products` / `POST /catalog/products/:id/publish` domain crashes & ownership check).
- Format all edited/created `.ts` files with `nexcart-be/.prettierrc` (`singleQuote: true`, no semicolons, no trailing commas, `printWidth: 80`, alphabetical grouped imports, `_`-prefixed unused args).
- Do not modify `nexcart-fe/` or `nexcart-admin/`.

## Impact map

Entry: `nexcart-be/src/app.module.ts::AppModule`, `nexcart-be/src/modules/catalog/catalog.controller.ts::ProductController`, `nexcart-be/src/modules/chat/chat.controller.ts::ChatController`, `nexcart-be/src/modules/social/social.controller.ts::SocialController`, `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts::RecommendationRepository`
Flow:
- `ProductController` (`createProduct`, `publishProduct`) -> `CreateProductHandler` / `PublishProductHandler` -> `PrismaService`
- `ChatController` -> `ChatDomainService` -> `PrismaService`, `ChatGateway.server.to(...).emit('new_message', ...)`
- `SocialController` (`getVideoFeed`, `getComments`) -> `GetVideoFeedHandler` / `GetCommentsHandler` -> `prisma.reaction.findMany`
- `RecommendationRepository` (`findSimilarByVector`, `fallbackByCategoryOrBrand`, `getBestSellers`) -> raw SQL `product_variants` -> `reviews`
State changes: `products` and `product_variants` inserts on `createProduct`; `publishProduct` becomes read + validation + publish flag response without wiping `productVariants`; `PromotionModule` removed from `AppModule`.
External effects: Socket.IO `'new_message'` emit preserved on `ChatController.sendMessage`; no new queues/storage calls.
Change candidates: `nexcart-be/src/modules/catalog/**`, `nexcart-be/src/app.module.ts`, `nexcart-be/src/modules/promotion/**` (delete), `nexcart-be/src/modules/chat/chat.controller.ts`, `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`, `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`, `nexcart-be/package.json`, `nexcart-be/src/**/*.spec.ts`.
Verification: `npx tsc --noEmit`, `npm run build`, `npm run test`, `npm run lint` (or `prettier --check`), `validate-llm-wiki.mjs`, `git diff --check`.
Verified at: d23c4e1b6fc6807466842c5601d97c5cc5faa08f

## Tasks

### Task 1 — Simplify CatalogModule and remove hollow PromotionModule

Files:
- `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts::CreateProductRequestDto`, `CreateProductVariantDto`
- `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts::CreateProductHandler`
- `nexcart-be/src/modules/catalog/application/commands/publish-product.command.ts::PublishProductCommand`
- `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts::PublishProductHandler`
- `nexcart-be/src/modules/catalog/catalog.controller.ts::ProductController`
- `nexcart-be/src/modules/catalog/catalog.module.ts::CatalogModule`
- Remove unused files: `nexcart-be/src/modules/catalog/domain/**`, `nexcart-be/src/modules/catalog/infrastructure/persistence/**`, and `nexcart-be/src/modules/promotion/**`
- `nexcart-be/src/app.module.ts::AppModule`

Interfaces: Consumes `PrismaService`, `AuthenticatedUser` (`user.sellerId`, `user.role`), `CreateProductRequestDto`. Exposes updated `CreateProductHandler` and `PublishProductHandler` without `IProductRepository`/`ProductMapper` tokens.
Change: Replace stubbed `IsObject` in `CreateProductRequestDto` with real `@IsObject()` + `@IsOptional()`, `@Max(100)` on `discount`, and `@IsPositive()` on `weight`. Refactor `CreateProductHandler` to check slug uniqueness (`409`), in-payload and DB variant SKU uniqueness (`400`/`409`), and persist via `prisma.product.create` with nested `productVariants` (price = `variant.priceOverride ?? command.price`). Refactor `PublishProductCommand`/`ProductController.publishProduct`/`PublishProductHandler` to verify product exists (`404`), owner matches (`sellerId` unless `role === Role.ADMIN`, else `403`), and `productVariants.length > 0` (`400`) without deleting/recreating variants. Delete dead Catalog domain/persistence files and remove `PromotionModule` from `AppModule` and disk.
Verify: `cd nexcart-be && npx tsc --noEmit && npm run build` passes cleanly with zero references to deleted files.
Progress: done
Result: cd nexcart-be && npx tsc --noEmit && npm run build — passed cleanly after removing dead Catalog/Promotion files

### Task 2 — Extract Chat Prisma queries into ChatDomainService and fix Social & Recommendation queries

Files:
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts::ChatDomainService`
- `nexcart-be/src/modules/chat/chat.controller.ts::ChatController`
- `nexcart-be/src/modules/social/social.controller.ts::SocialController`
- `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts::RecommendationRepository`

Interfaces: Keeps all existing `ChatController`, `SocialController`, and `RecommendationController` endpoints and payload shapes intact.
Change:
- Add `listUserConversations` (batched `prisma.message.groupBy` unread counts), `getConversationForUser`, `getConversationMessagesForUser`, `initiateConversation`, `sendHttpMessage`, and `getUserUnreadCount` to `ChatDomainService`, and remove direct `PrismaService` injection from `ChatController`.
- Change `SocialController.getVideoFeed` and `SocialController.getComments` to forward `user?.userId ?? null` instead of `user?.clerkId ?? null`.
- Update all three raw SQL queries in `RecommendationRepository` (`findSimilarByVector`, `fallbackByCategoryOrBrand`, `getBestSellers`) to join `reviews` via `LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false`.
Verify: `cd nexcart-be && npx tsc --noEmit && npm run build` passes cleanly.
Progress: done
Result: cd nexcart-be && npx tsc --noEmit && npm run build — passed cleanly

### Task 3 — Align Jest/ESLint dependencies in nexcart-be/package.json

Files:
- `nexcart-be/package.json` (and lockfile if generated in `nexcart-be/`)

Interfaces: Restores standard `npm run test` (`jest@29.x`) and `npm run lint` (`eslint@9.x` compatible with `eslint.config.mjs`) runners for Task 4 unit specs and existing Phase 1 specs.
Change: Update `jest` from `^25.0.0` to `^29.7.0` and `eslint` from `^4.1.1` (plus outdated ESLint v2/v6 plugins if incompatible with flat config/ESLint 9) in `nexcart-be/package.json`, then install packages cleanly in `nexcart-be/`. If npm registry access fails or plugin compatibility blocks `eslint`, record the exact check outcome cleanly.
Verify: `cd nexcart-be && npx jest --version` outputs `29.x` and existing 4 Phase 1 specs execute via `npm run test` (and `npx eslint --version` checks flat config compatibility).
Progress: done
Result: jest 29.7.0, eslint v9.39.5; npm run test — 4 suites, 10 tests passed

### Task 4 — Add comprehensive unit tests (.spec.ts) for Phase 2 and Phase 3 behaviors

Files:
- `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.spec.ts`
- `nexcart-be/src/modules/sales/application/commands/place-order.handler.spec.ts`
- `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.spec.ts`
- `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.spec.ts`
- `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.spec.ts`
- `nexcart-be/src/modules/catalog/application/commands/catalog-commands.spec.ts`
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.spec.ts`
- `nexcart-be/src/modules/social/social.controller.spec.ts`
- `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.spec.ts`

Interfaces: Consumes Phase 2 and Phase 3 classes directly under Jest with mocked `PrismaService` / `CommandBus` / `EventBus`.
Change: Cover every edge case specified across Phase 2 and Phase 3: compensating `releaseStock` on partial/post-reservation failure, multi-seller and buyer-address validation, payment ownership/amount/webhook-event sync (`PaymentEventsOrderHandler`), catalog create duplicate SKU/slug and publish `404`/`403`/`400`/`ADMIN` bypass, chat batched unread counts/access checks, social `userId` forwarding on public feed/comments, and recommendation SQL variant-review join verification.
Verify: `cd nexcart-be && npm run test` runs all existing Phase 1 specs and all new Phase 2/3 specs with zero failures or skipped assertions.
Progress: done
Result: npm run test (Jest 29.7.0) — 13 test suites, 40 tests passed (0 failed, 0 skipped); eslint (v9.39.5) clean on modified/new Phase 3 files; tsc --noEmit + nest build passed

## Files inspected, no change

- `nexcart-be/prisma/schema.prisma` — verified `products`, `product_variants`, `reviews`, and `coupons` columns/relations.
- `nexcart-be/eslint.config.mjs` — inspected flat ESLint v9 plugin imports and rules.
- `nexcart-be/src/modules/catalog/application/queries/list-products.handler.ts`, `get-product-details.handler.ts`, `list-categories.handler.ts`, `get-category.handler.ts`, `list-brands.handler.ts` — confirmed catalog query handlers already query `PrismaService` directly.
- `nexcart-be/src/modules/chat/infrastructure/gateways/chat.gateway.ts` — confirmed WS gateway already delegates to `ChatDomainService`.
- `nexcart-be/src/modules/social/application/queries/get-video-feed.handler.ts`, `get-comments.handler.ts`, `toggle-reaction.handler.ts` — confirmed reaction writes use internal `user.id` while queries read passed `userId`.

## Approval Gate

Status: approved

## Decision Log

None.
