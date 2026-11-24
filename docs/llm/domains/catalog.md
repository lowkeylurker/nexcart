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

The system SHALL enforce unique variant SKUs, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`) on product creation.

#### Scenario: duplicate variant SKU rejected

- GIVEN a `POST /catalog/products` payload containing duplicate variant SKUs or a SKU already present in `product_variants`
- WHEN `CreateProductHandler` validates the command
- THEN the handler rejects the request with `400 Bad Request` or `409 Conflict` before persisting rows

Evidence: `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`, `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`

## Flow

1. **List & view products**: `GET /catalog/products` (`ListProductsHandler`) queries non-deleted `Product` rows with optional `categoryId`, `brandId`, `status`, and pagination (`page=1`, `limit=20`), computing the lowest effective variant price `price * (1 - discount / 100)`. `GET /catalog/products/:slug` (`GetProductDetailsHandler`) returns product details with category, brand, seller, variants, and specifications.
2. **Create & publish product**: `POST /catalog/products` (`CreateProductHandler`) checks slug uniqueness (`409`), validates unique variant SKUs (in-payload `400` and DB `409`), `discount` (`0..100`), and `weight > 0`, and persists directly via `PrismaService` (`prisma.product.create` with nested `productVariants`, setting price to `priceOverride ?? price`). `POST /catalog/products/:id/publish` (`PublishProductHandler`) parses `:id` via `ParseIntPipe`, loads the active product and its `productVariants`, enforces `sellerId` ownership unless `role === Role.ADMIN`, requires at least one variant (`400`), and returns `{ ...product, published: true }`.
3. **Categories & brands**: `GET /categories` (`ListCategoriesHandler`) lists non-deleted categories filtered by `parentId ?? null` with 1-level children; `GET /categories/:slug` (`GetCategoryHandler`) fetches a single active category; `GET /brands` (`ListBrandsHandler`) lists non-deleted brands ordered by `name asc`.

## State changes

- `products` and `product_variants`: inserted atomically via `prisma.product.create` in `CreateProductHandler` (`rating: 0`, `sold: 0`). `PublishProductHandler` performs read-only ownership/variant validation and leaves existing `product_variants` rows and IDs untouched.

## Side effects

- Persists to `products` and `product_variants` in PostgreSQL via Prisma. No domain events, queues, or storage API calls are triggered inside `CatalogModule`.

## Authorization & constraints

- All `GET` endpoints (`/catalog/products`, `/catalog/products/:slug`, `/categories`, `/categories/:slug`, `/brands`) are marked `@Public()`.
- `POST /catalog/products` and `POST /catalog/products/:id/publish` require global `ClerkAuthGuard` ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)) and `RolesGuard` with `Role.SELLER` or `Role.ADMIN` ([IAM-roles-guard](iam.md#iam-roles-guard)); `createProduct` resolves `requireSellerId(user)`, while `publishProduct` forwards `user.sellerId ?? null` and `user.role` so `SELLER` must own the product and `ADMIN` can publish any seller's product.
- `CreateProductRequestDto` validates `name` (`MinLength(3)`), non-empty `slug`/`description`/`thumbnailUrl`/`sku`, `price >= 0`, `categoryId`, `brandId`, and nested `variants` (`@IsObject()` `@IsOptional()` `attributes`, `0 <= discount <= 100`, `weight > 0`).
- Observed frontend/admin notes: `nexcart-fe/src/app/seller/products/add/create-product-form.tsx` currently comments out `createProductApi(data)`; `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx` calls `/products` rather than `/catalog/products`.

## Error paths

- `400 Bad Request`: DTO validation failures (`ValidationPipe`), duplicate SKU within request or invalid variant invariants (`CreateProductHandler`), invalid integer `:id` (`ParseIntPipe`), or publishing a product with zero variants (`PublishProductHandler`).
- `401 Unauthorized` / `403 Forbidden`: missing/invalid token, insufficient role on write endpoints, or publishing another seller's product as non-`ADMIN`.
- `404 Not Found`: unknown product (`GetProductDetailsHandler`, `PublishProductHandler`) or category slug (`GetCategoryHandler`).
- `409 Conflict`: duplicate product slug or duplicate database variant SKU (`CreateProductHandler`).

## Tests

- `nexcart-be/src/modules/catalog/application/commands/catalog-commands.spec.ts` (covers `CreateProductHandler` duplicate request/DB SKU validation and `priceOverride` default, plus `PublishProductHandler` `404`, `403`, `400` zero-variant check, and `ADMIN` publish bypass under Jest 29).

## Related

- [Architecture overview](../architecture/overview.md)
- [Inventory](inventory.md)
- [Sales (Cart & Orders)](sales.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/catalog/application/commands/catalog-commands.spec.ts`
- `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`
- `nexcart-be/src/modules/catalog/application/commands/publish-product.command.ts`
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
- `nexcart-fe/src/app/(buyer)/product/[slug]/page.tsx`
- `nexcart-fe/src/app/seller/products/add/create-product-form.tsx`
- `nexcart-fe/src/features/product/product.service.ts`
- `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`
