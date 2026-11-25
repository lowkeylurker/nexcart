# Specification Delta: Complete Buyer Purchase Flow

Merged into docs/llm/: 2026-11-25

## Target: `docs/llm/domains/iam.md`

### ADDED: IAM-lazy-buyer-provision

The system SHALL lazily provision a PostgreSQL `User` (`Role.BUYER`) and linked 1:1 `Buyer` profile when `ClerkIdentityService.verifyAndResolveUser` verifies a valid Clerk JWT for a `clerkId` that does not yet exist in PostgreSQL.

#### Scenario: first authenticated API request auto-provisions buyer record

- GIVEN a valid Clerk Bearer JWT whose `clerkId` has no matching `User` row in PostgreSQL
- WHEN `ClerkAuthGuard` invokes `ClerkIdentityService.verifyAndResolveUser`
- THEN `ClerkIdentityService` creates the `User` (`role: Role.BUYER`) and linked `Buyer` profile inside a transaction (handling unique races idempotently) and returns `AuthenticatedUser` with non-null `userId`, `buyerId`, and `role`

Evidence: `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`

### ADDED: IAM-buyer-address-list

The system SHALL expose `GET /addresses` for authenticated users (`BUYER`, `ADMIN`) returning the caller's delivery addresses ordered with default address first and newest first.

#### Scenario: authenticated buyer lists saved delivery addresses

- GIVEN an authenticated buyer with saved rows in `addresses`
- WHEN `GET /addresses` is called
- THEN `AddressController.listAddresses` delegates to `AddressService.listAddresses` and returns the buyer's addresses ordered by `isDefault desc, createdAt desc`

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/address.service.ts`

---

## Target: `docs/llm/domains/catalog.md`

### ADDED: CAT-product-detail-stock

The system SHALL include per-variant available inventory stock (`stock = Math.max(0, quantity - reserved)`) on each variant returned by `GET /catalog/products/:slug`.

#### Scenario: product details return live variant stock

- GIVEN a product slug with variants linked to `inventory_items` rows (`quantity: 10`, `reserved: 2`)
- WHEN `GET /catalog/products/:slug` is called
- THEN `CatalogService.getProductDetails` includes `stock: 8` on the corresponding variant entry (defaulting to `0` if no `inventory_items` row exists)

Evidence: `nexcart-be/src/modules/catalog/catalog.service.ts`

---

## Target: `docs/llm/domains/sales.md`

### ADDED: SALES-cart-auto-init-and-hydration

The system SHALL return a hydrated `CartDto` from `GET /cart` without failing with `404` when an authenticated buyer has no cart yet, initializing an active cart with empty `items` and hydrating existing items with product/variant metadata and available stock.

#### Scenario: buyer with no cart receives empty active cart

- GIVEN an authenticated buyer with no `ACTIVE` cart in PostgreSQL
- WHEN `GET /cart` is called
- THEN `CartService.getCart` creates or returns an `ACTIVE` cart with `items: []` and HTTP `200`

#### Scenario: cart items include variant display metadata and stock

- GIVEN an active cart containing SKU `SKU-1`
- WHEN `GET /cart` is called
- THEN each item in `CartDto.items` includes `productName`, `productSlug`, `variantName`, `imageUrl`, `price`, `discount`, `effectivePrice`, and `stock`

Evidence: `nexcart-be/src/modules/sales/cart.service.ts`, `nexcart-be/src/modules/sales/cart.controller.ts`

### MODIFIED: SALES-order-ownership-and-nonempty

Baseline:
```markdown
### SALES-order-ownership-and-nonempty

The system SHALL reject placing an order when the cart does not exist (`404`), belongs to another user (`401`), or is empty (`400`).

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items
- WHEN `POST /orders/place` is called
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/order.service.ts`
```

Updated:
```markdown
### SALES-order-ownership-and-nonempty

The system SHALL support partial cart checkout (`selectedSkus`) and direct checkout (`directItems`) in `POST /orders/place`, rejecting missing/unowned/empty carts (`404`/`401`/`400`), invalid `selectedSkus` (`400`), or empty `directItems` (`400`), while keeping unselected items in the active cart and leaving the cart untouched on direct checkout.

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items and no `directItems`
- WHEN `POST /orders/place` is called
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `400 Bad Request`

#### Scenario: partial cart checkout preserves unselected cart items

- GIVEN a caller's active cart with SKUs `SKU-1` and `SKU-2`
- WHEN `POST /orders/place` is called with `selectedSkus: ['SKU-1']`
- THEN the created order contains only `SKU-1` and `SKU-2` remains in the caller's `ACTIVE` cart

#### Scenario: direct buy-now checkout bypasses cart

- GIVEN a caller with an active cart containing `SKU-1`
- WHEN `POST /orders/place` is called with `directItems: [{ sku: 'SKU-2', quantity: 1 }]`
- THEN the created order reserves and contains only `SKU-2` while `SKU-1` remains unchanged in the caller's `ACTIVE` cart

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
```

### ADDED: SALES-order-placement-response-dto

The system SHALL return a serialized `OrderDto` (including `id`, `orderNumber`, `orderCode`, `finalPrice`, `shippingFee`, `shippingMethod`, `status`, `paymentStatus`, `items`, `createdAt`, and `updatedAt`) from `POST /orders/place`.

#### Scenario: order placement returns serialized OrderDto for COD payment init

- GIVEN a successful `POST /orders/place` call with `shippingMethod: 'GHN'` and `shippingFee: 30000`
- WHEN `OrderService.placeOrder` returns the persisted order
- THEN the response payload exposes string `id`, `orderNumber` / `orderCode`, numeric `finalPrice`, numeric `shippingFee`, `shippingMethod`, and `items` without requiring domain entity methods

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/order.controller.ts`
