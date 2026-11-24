# Catalog (Products, Categories & Brands)

Covers public product/category/brand browsing and seller/admin product creation and publishing across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/`.

## Requirements

### CAT-category-not-found

The system SHALL return `404 Not Found` when a requested category slug does not exist or is soft-deleted.

#### Scenario: unknown category slug requested

- GIVEN no active `Category` record exists with slug `unknown-cat`
- WHEN `GET /categories/unknown-cat` is called
- THEN `GetCategoryHandler` throws `NotFoundException`

Evidence: `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/application/queries/get-category.handler.ts`

### CAT-product-publish-requires-variant

The system SHALL reject publishing a product that is already published or has zero variants.

#### Scenario: publish draft product without variants rejected

- GIVEN a `Product` aggregate in `DRAFT` status with an empty `variants` list
- WHEN `product.publish()` is invoked via `POST /catalog/products/:id/publish`
- THEN the aggregate throws an error requiring at least one variant before publishing

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts`, `nexcart-be/src/modules/catalog/domain/aggregates/product.aggregate.ts`

### CAT-product-unique-slug

The system SHALL reject creating a product when another product already uses the same slug.

#### Scenario: duplicate product slug rejected

- GIVEN an existing product with slug `iphone-16`
- WHEN `POST /catalog/products` is called with `slug: "iphone-16"`
- THEN `CreateProductHandler` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`

### CAT-product-write-role

The system SHALL restrict product creation (`POST /catalog/products`) and publishing (`POST /catalog/products/:id/publish`) to authenticated users with role `SELLER` or `ADMIN`.

#### Scenario: buyer attempts to create a product

- GIVEN an authenticated `BUYER`
- WHEN the user sends `POST /catalog/products`
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`

### CAT-variant-invariants

The system SHALL enforce unique variant SKUs per product, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`).

#### Scenario: duplicate variant SKU rejected

- GIVEN a `Product` aggregate that already contains a variant with SKU `SKU-01`
- WHEN `product.addVariant(...)` is called with SKU `SKU-01`
- THEN the aggregate throws an error rejecting the duplicate SKU

Evidence: `nexcart-be/src/modules/catalog/domain/aggregates/product.aggregate.ts`, `nexcart-be/src/modules/catalog/domain/entities/product-variant.entity.ts`

## Flow

1. **List & view products**: `GET /catalog/products` (`ListProductsHandler`) queries non-deleted `Product` rows with optional `categoryId`, `brandId`, `status`, and pagination (`page=1`, `limit=20`), computing the lowest effective variant price `price * (1 - discount / 100)`. `GET /catalog/products/:slug` (`GetProductDetailsHandler`) returns product details with category, brand, seller, variants, and specifications.
2. **Create & publish product**: `POST /catalog/products` (`CreateProductHandler`) checks slug uniqueness, builds a `Product` aggregate in `DRAFT` status, adds all DTO variants, and persists via `PrismaProductRepository.save` (`prisma.product.upsert`). `POST /catalog/products/:id/publish` (`PublishProductHandler`) loads the aggregate, calls `product.publish()`, and saves it.
3. **Categories & brands**: `GET /categories` (`ListCategoriesHandler`) lists non-deleted categories filtered by `parentId ?? null` with 1-level children; `GET /categories/:slug` (`GetCategoryHandler`) fetches a single active category; `GET /brands` (`ListBrandsHandler`) lists non-deleted brands ordered by `name asc`.

## State changes

- `products` and `product_variants`: created or upserted via `PrismaProductRepository.save`. On update, existing variants are deleted and recreated (`deleteMany: {}, create: variants`).
- Aggregate `ProductStatus` transitions in memory: `DRAFT` -> `PUBLISHED` (`publish()`), non-archived -> `ARCHIVED` (`archive()`), any -> `DRAFT` (`draft()`). Note: `products` in `nexcart-be/prisma/schema.prisma` has no `status`, `price`, or `images` columns, so `ProductMapper.toDomain` currently hydrates `status: DRAFT`, `price: 0`, and `images: []`.

## Side effects

- Persists to `products` and `product_variants` in PostgreSQL via Prisma. No domain events, queues, or storage API calls are triggered inside `CatalogModule`.

## Authorization & constraints

- All `GET` endpoints (`/catalog/products`, `/catalog/products/:slug`, `/categories`, `/categories/:slug`, `/brands`) are marked `@Public()`.
- `POST /catalog/products` and `POST /catalog/products/:id/publish` require global `ClerkAuthGuard` ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)) and `RolesGuard` with `Role.SELLER` or `Role.ADMIN` ([IAM-roles-guard](iam.md#iam-roles-guard)); `createProduct` resolves `requireSellerId(user)`, while `publishProduct` does not verify seller ownership.
- `CreateProductRequestDto` validates `name` (`MinLength(3)`), non-empty `slug`/`description`/`thumbnailUrl`/`sku`, `price >= 0`, `categoryId`, `brandId`, and nested `variants`.
- Observed frontend/admin notes: `nexcart-fe/src/app/seller/products/add/create-product-form.tsx` currently comments out `createProductApi(data)`; `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx` calls `/products` rather than `/catalog/products`.

## Error paths

- `400 Bad Request`: DTO validation failures (`ValidationPipe`).
- `401 Unauthorized` / `403 Forbidden`: missing/invalid token or insufficient role on write endpoints.
- `404 Not Found`: unknown product (`GetProductDetailsHandler`, `PublishProductHandler`) or category slug (`GetCategoryHandler`).
- `409 Conflict`: duplicate product slug (`CreateProductHandler`).
- `500 Internal Server Error`: domain invariant errors (`Product`, `ProductVariant`, `Money`) caught by `AllExceptionsFilter`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Inventory](inventory.md)
- [Sales (Cart & Orders)](sales.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`
- `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts`
- `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`
- `nexcart-be/src/modules/catalog/application/queries/get-category.handler.ts`
- `nexcart-be/src/modules/catalog/application/queries/get-product-details.handler.ts`
- `nexcart-be/src/modules/catalog/application/queries/list-brands.handler.ts`
- `nexcart-be/src/modules/catalog/application/queries/list-categories.handler.ts`
- `nexcart-be/src/modules/catalog/application/queries/list-products.handler.ts`
- `nexcart-be/src/modules/catalog/brand.controller.ts`
- `nexcart-be/src/modules/catalog/catalog.controller.ts`
- `nexcart-be/src/modules/catalog/catalog.module.ts`
- `nexcart-be/src/modules/catalog/category.controller.ts`
- `nexcart-be/src/modules/catalog/domain/aggregates/product.aggregate.ts`
- `nexcart-be/src/modules/catalog/domain/entities/product-variant.entity.ts`
- `nexcart-be/src/modules/catalog/infrastructure/persistence/prisma-product.repository.ts`
- `nexcart-be/src/modules/catalog/infrastructure/persistence/product.mapper.ts`
- `nexcart-fe/src/app/(buyer)/product/[slug]/page.tsx`
- `nexcart-fe/src/app/seller/products/add/create-product-form.tsx`
- `nexcart-fe/src/features/product/product.service.ts`
- `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`
