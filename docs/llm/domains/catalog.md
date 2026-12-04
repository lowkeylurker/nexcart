# Catalog (Products, Categories & Brands)

Covers public product/category/brand browsing and admin catalog management (products, categories, brands) across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/`.

## Requirements

### CAT-category-not-found

The system SHALL return `404 Not Found` when a requested category slug does not exist or is soft-deleted.

#### Scenario: unknown category slug requested

- GIVEN no active `Category` record exists with slug `unknown-cat`
- WHEN `GET /categories/unknown-cat` is called
- THEN `CategoryService.getCategoryBySlug` throws `NotFoundException`

Evidence: `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/category.service.ts`

### CAT-product-detail-stock

The system SHALL include per-variant available inventory stock (`stock = Math.max(0, quantity - reserved)`) on each variant returned by `GET /catalog/products/:slug`.

#### Scenario: product details return live variant stock

- GIVEN a product slug with variants linked to `inventory_items` rows (`quantity: 10`, `reserved: 2`)
- WHEN `GET /catalog/products/:slug` is called
- THEN `CatalogService.getProductDetails` includes `stock: 8` on the corresponding variant entry (defaulting to `0` if no `inventory_items` row exists)

Evidence: `nexcart-be/src/modules/catalog/catalog.service.ts`

### CAT-product-list-specifications

The catalog list SHALL return product specifications on the current page when the request includes `includeSpecifications=true`.

#### Scenario: specifications requested for a page

- GIVEN a matching product with stored specifications and a matching product without specifications
- WHEN a caller requests the page containing both products with `includeSpecifications=true`
- THEN each product includes a specifications array of field and content pairs, empty for the product without specifications

#### Scenario: existing list callers

- GIVEN a caller using the existing catalog list query
- WHEN the caller omits `includeSpecifications`
- THEN the list response retains its existing fields

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`, `nexcart-be/src/modules/catalog/catalog.service.spec.ts`

### CAT-product-publish-requires-variant

The system SHALL restrict publishing (`POST /catalog/products/:id/publish`) to `Role.ADMIN` (`403`) while rejecting a non-existent product (`404`) or a product with zero variants (`400`).

#### Scenario: publish product without variants rejected

- GIVEN an active `Product` with an empty `productVariants` list
- WHEN an `ADMIN` caller invokes `POST /catalog/products/:id/publish`
- THEN `CatalogService.publishProduct` throws `HttpException` (`400 Bad Request`) without modifying existing `product_variants` rows

#### Scenario: non-admin caller rejected on publish

- GIVEN an authenticated `BUYER` caller without `Role.ADMIN`
- WHEN `POST /catalog/products/:id/publish` is invoked
- THEN `RolesGuard` / `CatalogService.publishProduct` rejects the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`

### CAT-product-unique-slug

The system SHALL reject creating a product when another product already uses the same slug.

#### Scenario: duplicate product slug rejected

- GIVEN an existing product with slug `iphone-16`
- WHEN `POST /catalog/products` is called with `slug: "iphone-16"`
- THEN `CatalogService.createProduct` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`

### CAT-product-write-role

The system SHALL restrict product (`POST /catalog/products`, `PUT /catalog/products/:id`, `DELETE /catalog/products/:id`, `POST /catalog/products/:id/publish`), category, and brand mutations to authenticated users with role `Role.ADMIN`.

#### Scenario: buyer attempts to create a product

- GIVEN an authenticated `BUYER`
- WHEN the user sends `POST /catalog/products`
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/brand.controller.ts`

### CAT-shopvnb-badminton-crawl

The ShopVNB catalog CLI SHALL classify public product URLs and export a deduplicated badminton dataset with source references and per-URL processing outcomes.

#### Scenario: Mixed sport discovery with a duplicate badminton product

- GIVEN public sitemap entries for one verified badminton product on two URLs and a pickleball product
- WHEN the CLI classifies and exports the discovered catalog
- THEN the badminton product appears once in the export and the pickleball item is recorded as out of scope

#### Scenario: A product cannot be fetched under the source rules

- GIVEN a discovered URL that robots.txt disallows
- WHEN the crawler prepares to fetch the URL
- THEN it records the block and leaves the URL unfetched

Evidence: `nexcart-be/src/scripts/shopvnb/crawl.ts`, `nexcart-be/src/scripts/shopvnb/normalize.ts`

### CAT-shopvnb-badminton-import

The ShopVNB catalog CLI SHALL import approved badminton rows additively, preserving existing NexCart rows and initializing inventory for new variants at zero.

#### Scenario: Importing an approved product and rerunning the same manifest

- GIVEN an approved badminton product with a stable external ID and valid variant data
- WHEN the manifest is applied twice to NexCart
- THEN the first application creates one product and its variants with zero available stock and the second creates zero rows

#### Scenario: Existing sample SKU appears in the approved manifest

- GIVEN one of the twelve Yonex records from the initial ShopVNB sample
- WHEN an import matches its source identity
- THEN the existing catalog fields, product and variant IDs, images and inventory are preserved

Evidence: `nexcart-be/src/scripts/shopvnb/import.ts`, `nexcart-be/src/scripts/shopvnb/import.spec.ts`

### CAT-storefront-category-entry

The storefront home page SHALL link buyers to the available racket, shoe, string, and shuttlecock categories before the featured product.

#### Scenario: mobile catalog entry

- GIVEN the shop has all four categories
- WHEN a buyer opens the homepage on a narrow screen
- THEN category links appear after the header and before the court image, and link to the respective category pages

#### Scenario: a category is unavailable

- GIVEN the category list does not contain the shoe category
- WHEN the buyer opens the homepage
- THEN the shoe shortcut is omitted and the all-products link remains available

Evidence: `nexcart-fe/src/app/(buyer)/(home)/HomeClient.tsx`

### CAT-storefront-racket-comparison

The racket category SHALL show available weight/grip, balance, shaft stiffness, and maximum tension beside each listed racket.

#### Scenario: racket specifications available

- GIVEN a racket with stored specifications
- WHEN a buyer opens its racket category page
- THEN the listing shows the stored specifications and links to the racket detail for variant selection

#### Scenario: specification omitted

- GIVEN a racket without a stored maximum tension
- WHEN the buyer reads its listing
- THEN the maximum tension is shown as unavailable

Evidence: `nexcart-fe/src/app/(buyer)/category/[slug]/page.tsx`, `nexcart-fe/src/app/(buyer)/category/[slug]/CategoryDetailClient.tsx`

### CAT-variant-invariants

The system SHALL enforce unique variant SKUs, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`) on product creation.

#### Scenario: duplicate variant SKU rejected

- GIVEN a `POST /catalog/products` payload containing duplicate variant SKUs or a SKU already present in `product_variants`
- WHEN `CatalogService.createProduct` validates the payload
- THEN the service rejects the request with `400 Bad Request` or `409 Conflict` before persisting rows

Evidence: `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`

## Flow

1. **List & view products**: `GET /catalog/products` (`CatalogService.listProducts`) queries non-deleted `Product` rows with optional `categoryId` / `categoryIds`, `brandId` / `brandIds`, `minPrice`, `maxPrice`, `rating`, `sort` (`newest` | `price_asc` | `price_desc` | `best_selling`), `status`, `search` (matching product name, SKU, or specification content), and pagination (`page=1`, `limit=20`), returning `defaultSku`, variant `totalStock`, lowest effective variant price `price * (1 - discount / 100)`, and active `categories` / `brands` filter options. `includeSpecifications=true` adds the stored field and content pairs for products in the returned page. `GET /catalog/products/:slug` (`CatalogService.getProductDetails`) returns product details with category, brand, variants (with live `stock` inventory), and specifications.
2. **Manage & publish products (`@Roles(Role.ADMIN)`)**: `POST /catalog/products` (`CatalogService.createProduct`) checks slug uniqueness (`409`), validates unique variant SKUs (in-payload `400` and DB `409`), `discount` (`0..100`), and `weight > 0`, and persists `Product` + `ProductVariant` rows directly via `PrismaService` (setting variant price to `priceOverride ?? price`). `PUT /catalog/products/:id` (`CatalogService.updateProduct`) updates product fields (`UpdateProductRequestDto`) and optional default variant price/discount; `DELETE /catalog/products/:id` (`CatalogService.deleteProduct`) soft-deletes (`isDeleted: true`). `POST /catalog/products/:id/publish` (`CatalogService.publishProduct`) parses `:id` via `ParseIntPipe`, requires `role === Role.ADMIN` and at least one variant (`400`), and returns `{ ...product, published: true }`.
3. **Categories & brands**: `GET /categories` (`CategoryService.listCategories`) lists non-deleted categories filtered by `parentId ?? null` with 1-level children; `GET /categories/:slug` (`CategoryService.getCategoryBySlug`) fetches a single active category; `GET /brands` (`BrandService.listBrands`) lists non-deleted brands ordered by `name asc`. With `categoryId`, a brand must also have at least one non-deleted product assigned to that category. `POST/PUT/DELETE /categories` (`CategoryService`) and `POST/PUT/DELETE /brands` (`BrandService`) are guarded by `@Roles(Role.ADMIN)`.
4. **Product reviews**: `ReviewController` exposes `@Public()` `GET /reviews/:productId` (`ReviewService.listProductReviews`, paginated `reviewList`, `total`, `ratingAverage`) and `@Roles(Role.BUYER, Role.ADMIN)` `POST /reviews/create` (`ReviewService.createReview`), which inserts a `Review` linked to the buyer and product variant and recalculates `products.rating`.

5. **Storefront discovery**: The homepage links to available racket, shoe, string and shuttlecock categories and highlights an in-stock racket from the loaded catalog. The header category menu opens by pointer hover or button activation. Hovering a category row or activating its brand button switches the scoped brand panel to that category. Brand links pass `brandId` to the selected category, and the category link opens the full category. The racket category uses the opt-in list projection and presents stored specifications by product. Its brand, price, rating and page parameters drive the same request on the server and client. Variant selection continues on the product detail route.

6. **ShopVNB badminton catalog CLI**: Run `shopvnb:catalog` using `discover`, `crawl`, and `validate` to write a checkpoint, normalized products and review manifest. Pass the same `--max-urls` to `crawl` and `validate` to cap the selection of unique candidate URLs across runs. Add `--refresh-badminton` to revisit badminton results from before the crawler captured size and option evidence. The export retains public ratings, review counts, availability, explicit inventory quantity, description text and specifications when present. The visible review summary takes precedence over the structured review count, and a zero count leaves the score empty. In `products.jsonl`, `sourceSizes` lists size labels from the public selector, while `variantHints` records the source ID, displayed VND price or range and ShopVNB image URL of each observed choice when available. These fields document observed choices. An approved variant still needs its own source SKU or variant ID unless the source and review establish a single configuration. The report shows coverage for size labels, option price ranges and option images and uses the selected URL count to calculate pending work. Import validates the reviewed manifest, source, confirmed database/schema and SKU ownership. Apply checks public CDN media before creating approved rows in transactions with zero inventory, and records matched IDs on rerun.

7. **Zero-stock reference listings**: The local `shopvnb:publish-reference` command creates browse-only products from the badminton staging table, preserving existing SKUs and recording source prices in specifications. The storefront displays a product with zero variants as sold out and omits purchase controls. The home page requests `inStock=true` for its featured racket, filtering available inventory before pagination.

## State changes

- `products` and `product_variants`: inserted atomically via `prisma.product.create` in `CatalogService.createProduct` (`rating: 0`, `sold: 0`). `CatalogService.publishProduct` performs read-only role/variant validation and leaves existing `product_variants` rows and IDs untouched.

## Side effects

- Persists to `products` and `product_variants` in PostgreSQL via Prisma. No domain events, queues, or storage API calls are triggered inside `CatalogModule`.

## Authorization & constraints

- All `GET` endpoints (`/catalog/products`, `/catalog/products/:slug`, `/categories`, `/categories/:slug`, `/brands`, `/reviews/:productId`) are marked `@Public()`.
- `POST/PUT/DELETE /catalog/products`, `POST /catalog/products/:id/publish`, `POST/PUT/DELETE /categories`, and `POST/PUT/DELETE /brands` require global `ClerkAuthGuard` ([IAM-clerk-auth-guard](iam.md#iam-clerk-auth-guard)) and `RolesGuard` with `Role.ADMIN` ([IAM-roles-guard](iam.md#iam-roles-guard)).
- `CreateProductRequestDto` validates `name` (`MinLength(3)`), non-empty `slug`/`description`/`thumbnailUrl`/`sku`, `price >= 0`, `categoryId`, `brandId`, and nested `variants` (`@IsObject()` `@IsOptional()` `attributes`, `0 <= discount <= 100`, `weight > 0`); `UpdateProductRequestDto` validates optional updates to those fields plus `defaultVariantPrice` / `defaultVariantDiscount`.
- Observed frontend/admin notes: `nexcart-fe/src/app/seller/**` product management routes were removed during single-shop alignment; `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`, `categories/page.tsx`, and `brands/page.tsx` manage products, categories, brands, and inline SKU stock adjustments (`/inventory/:sku/adjust`).

## Error paths

- `400 Bad Request`: DTO validation failures (`ValidationPipe`), duplicate SKU within request or invalid variant invariants (`CatalogService.createProduct`), invalid integer `:id` (`ParseIntPipe`), or publishing a product with zero variants (`CatalogService.publishProduct`).
- `401 Unauthorized` / `403 Forbidden`: missing/invalid token or caller without `Role.ADMIN` on catalog write endpoints.
- `404 Not Found`: unknown product (`CatalogService.getProductDetails`, `CatalogService.publishProduct`, update/delete) or category/brand (`CategoryService.getCategoryBySlug`, update/delete).
- `409 Conflict`: duplicate product, category, or brand slug, or duplicate database variant SKU.

## Tests

- `nexcart-be/src/modules/catalog/catalog.service.spec.ts` (covers `CatalogService.createProduct` duplicate request/DB SKU validation and `priceOverride` default, plus `CatalogService.publishProduct` `404`, `403` non-admin check, `400` zero-variant check, and `ADMIN` publish under Jest 29, plus the list specification option, empty results and pagination) and `nexcart-be/src/modules/catalog/review.service.spec.ts` (covers `ReviewService.listProductReviews`, `404` missing product, review creation + average rating recalculation, and out-of-range rating validation).

## Related

- [Architecture overview](../architecture/overview.md)
- [Inventory](inventory.md)
- [Sales (Cart & Orders)](sales.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`
- `nexcart-be/src/modules/catalog/application/dtos/update-product.request.dto.ts`
- `nexcart-be/src/modules/catalog/brand.controller.ts`
- `nexcart-be/src/modules/catalog/brand.service.ts`
- `nexcart-be/src/modules/catalog/catalog.controller.ts`
- `nexcart-be/src/modules/catalog/catalog.module.ts`
- `nexcart-be/src/modules/catalog/catalog.service.spec.ts`
- `nexcart-be/src/modules/catalog/catalog.service.ts`
- `nexcart-be/src/modules/catalog/category.controller.ts`
- `nexcart-be/src/modules/catalog/category.service.ts`
- `nexcart-be/src/modules/catalog/review.controller.ts`
- `nexcart-be/src/modules/catalog/review.service.spec.ts`
- `nexcart-be/src/modules/catalog/review.service.ts`
- `nexcart-fe/src/app/(buyer)/product/[slug]/page.tsx`
- `nexcart-fe/src/app/(buyer)/product/[slug]/ReviewSection.tsx`
- `nexcart-fe/src/features/review/review.service.ts`
- `nexcart-fe/src/features/product/product.service.ts`
- `nexcart-admin/src/app/(dashboard)/catalog/brands/page.tsx`
- `nexcart-admin/src/app/(dashboard)/catalog/categories/page.tsx`
- `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`
- `nexcart-fe/src/app/(buyer)/(home)/HomeClient.tsx`
- `nexcart-fe/src/app/(buyer)/category/[slug]/page.tsx`
- `nexcart-fe/src/app/(buyer)/category/[slug]/CategoryDetailClient.tsx`
- `nexcart-be/src/scripts/shopvnb/cli.ts`
- `nexcart-be/src/scripts/shopvnb/cli.spec.ts`
- `nexcart-be/src/scripts/shopvnb/crawl.ts`
- `nexcart-be/src/scripts/shopvnb/crawl.spec.ts`
- `nexcart-be/src/scripts/shopvnb/import.ts`
- `nexcart-be/src/scripts/shopvnb/import.spec.ts`
- `nexcart-be/src/scripts/shopvnb/normalize.ts`
- `nexcart-be/src/scripts/shopvnb/normalize.spec.ts`
- `nexcart-be/src/scripts/shopvnb/publish-reference.ts`
- `nexcart-fe/src/components/layout/header/buyer-header/MenuBar.tsx`
