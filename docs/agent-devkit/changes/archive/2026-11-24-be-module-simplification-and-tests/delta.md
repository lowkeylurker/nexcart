# Delta

Merged into docs/llm/: 2026-11-24

## ADDED Requirements

### SOC-reaction-user-id-consistency

Page: `docs/llm/domains/social.md`
Search: checked every page with prefix SOC (`docs/llm/domains/social.md`); no existing requirement covers matching reaction read queries against internal `User.id` UUIDs.

Requirement:

````md
### SOC-reaction-user-id-consistency

The system SHALL match viewer reaction lookups on `GET /social/feed` and `GET /social/comments/:targetId` against the authenticated user's internal `userId` UUID rather than `clerkId`.

#### Scenario: liked item reflects isLiked true on feed and comments

- GIVEN an authenticated user with synced internal `userId` who previously liked video `V1` via `POST /social/react`
- WHEN that user requests `GET /social/feed`
- THEN `SocialController.getVideoFeed` forwards `user?.userId ?? null` and `GetVideoFeedHandler` returns `isLiked: true` for `V1`

Evidence: `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/social/application/queries/get-video-feed.handler.ts`, `nexcart-be/src/modules/social/application/queries/get-comments.handler.ts`
````

### AI-recommendations-variant-review-join

Page: `docs/llm/integrations/ai-recommendations.md`
Search: checked every page with prefix AI (`docs/llm/integrations/ai-recommendations.md`); no existing requirement covers the `product_variants` join path for review ratings.

Requirement:

````md
### AI-recommendations-variant-review-join

The system SHALL join `reviews` through `product_variants` (`pv.id = r.product_variant_id AND r.is_deleted = false`) when computing `avgRating` and `totalReviews` in `RecommendationRepository`.

#### Scenario: recommendation SQL query aggregates variant reviews without schema error

- GIVEN products with variants and active `Review` rows in PostgreSQL
- WHEN `RecommendationRepository.getBestSellers`, `findSimilarByVector`, or `fallbackByCategoryOrBrand` executes
- THEN the SQL query joins `reviews` on `pv.id = r.product_variant_id` without referencing a nonexistent `r.product_id` column

Evidence: `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`, `nexcart-be/prisma/schema.prisma`
````

## MODIFIED Requirements

### CAT-product-publish-requires-variant

Previously: loaded a synthetic `Product` aggregate (failing on empty `images: []`), skipped seller ownership checks, and saved via `PrismaProductRepository` which deleted and recreated all variants.

Baseline:

````md
### CAT-product-publish-requires-variant

The system SHALL reject publishing a product that is already published or has zero variants.

#### Scenario: publish draft product without variants rejected

- GIVEN a `Product` aggregate in `DRAFT` status with an empty `variants` list
- WHEN `product.publish()` is invoked via `POST /catalog/products/:id/publish`
- THEN the aggregate throws an error requiring at least one variant before publishing

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts`, `nexcart-be/src/modules/catalog/domain/aggregates/product.aggregate.ts`
````

Replacement:

````md
### CAT-product-publish-requires-variant

The system SHALL reject publishing a non-existent product (`404`), a product owned by another seller when caller role is not `ADMIN` (`403`), or a product with zero variants (`400`).

#### Scenario: publish product without variants rejected

- GIVEN an active `Product` with an empty `productVariants` list owned by the caller
- WHEN `POST /catalog/products/:id/publish` is invoked
- THEN `PublishProductHandler` throws `HttpException` (`400 Bad Request`) without modifying existing `product_variants` rows

#### Scenario: non-owner seller rejected on publish

- GIVEN a `SELLER` caller whose `sellerId` differs from the target product's `sellerId`
- WHEN `POST /catalog/products/:id/publish` is invoked
- THEN `PublishProductHandler` throws `ForbiddenException`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts`
````

### CAT-variant-invariants

Previously: validated inside `Product` and `ProductVariant` domain entities (`Error` thrown as HTTP `500`).

Baseline:

````md
### CAT-variant-invariants

The system SHALL enforce unique variant SKUs per product, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`).

#### Scenario: duplicate variant SKU rejected

- GIVEN a `Product` aggregate that already contains a variant with SKU `SKU-01`
- WHEN `product.addVariant(...)` is called with SKU `SKU-01`
- THEN the aggregate throws an error rejecting the duplicate SKU

Evidence: `nexcart-be/src/modules/catalog/domain/aggregates/product.aggregate.ts`, `nexcart-be/src/modules/catalog/domain/entities/product-variant.entity.ts`
````

Replacement:

````md
### CAT-variant-invariants

The system SHALL enforce unique variant SKUs, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`) on product creation.

#### Scenario: duplicate variant SKU rejected

- GIVEN a `POST /catalog/products` payload containing duplicate variant SKUs or a SKU already present in `product_variants`
- WHEN `CreateProductHandler` validates the command
- THEN the handler rejects the request with `400 Bad Request` or `409 Conflict` before persisting rows

Evidence: `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`, `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`
````

## REMOVED Requirements

### PROMO-coupon-creation-invariants

Reason: unused hollow `PromotionModule` (`coupon.aggregate.ts`, `coupon.repository.ts`, `promotion.module.ts`) removed during Phase 3 simplification until promotion endpoints are designed; Prisma coupon tables remain intact.

Baseline:

````md
### PROMO-coupon-creation-invariants

The system SHALL require newly created `Coupon` domain aggregates to have a positive value (`value > 0`), non-negative quantity (`quantity >= 0`), and a start date strictly earlier than the end date (`startDate < endDate`).

#### Scenario: invalid coupon date range rejected

- GIVEN `startDate` greater than or equal to `endDate`
- WHEN `Coupon.create(...)` is called
- THEN the aggregate throws `Error('Start date must be before end date')`

Evidence: `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`
````

### PROMO-coupon-discount-cap

Reason: unused hollow `PromotionModule` removed during Phase 3 simplification until promotion endpoints are designed.

Baseline:

````md
### PROMO-coupon-discount-cap

The system SHALL cap calculated coupon discounts by `maxDiscount` (when set) and never exceed `orderTotal`, returning `0` when the coupon is invalid or below `minPrice`.

#### Scenario: percentage discount capped by maxDiscount

- GIVEN an active, in-window `PERCENTAGE` coupon with `value: 20`, `quantity: 5`, `minPrice: 100`, and `maxDiscount: 30`
- WHEN `coupon.calculateDiscount(500)` is called
- THEN the calculated discount is `30` rather than `100`

#### Scenario: order below minPrice gets zero discount

- GIVEN an active `FIXED` coupon with `minPrice: 200`
- WHEN `coupon.calculateDiscount(150)` is called
- THEN `canApplyToOrder(150)` is `false` and `calculateDiscount(150)` returns `0`

Evidence: `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`
````

### PROMO-coupon-usage-decrement

Reason: unused hollow `PromotionModule` removed during Phase 3 simplification until promotion endpoints are designed.

Baseline:

````md
### PROMO-coupon-usage-decrement

The system SHALL decrement `Coupon.quantity` by 1 on `use()` and reject usage when `quantity` is already `0`.

#### Scenario: exhausted coupon rejected on use

- GIVEN a `Coupon` aggregate with `quantity: 0`
- WHEN `coupon.use()` is called
- THEN it throws `Error('Coupon is no longer available')`

Evidence: `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`
````
