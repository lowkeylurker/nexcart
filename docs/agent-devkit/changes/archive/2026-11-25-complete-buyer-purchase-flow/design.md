# Complete Real Buyer Purchase Flow (`nexcart-be` + `nexcart-fe`)

## Goal

Enable a signed-in Clerk buyer in `nexcart-fe` to browse real products, add variants to cart or trigger "Mua ngay", select cart items, check out on a single-page COD screen using saved or newly created delivery addresses, initialize a COD payment, view real order confirmation, and inspect placed orders in `/user/orders` backed by `nexcart-be` and PostgreSQL inventory reservations.

## Scope

### In scope
- **BE IAM (`nexcart-be/src/modules/iam/`)**:
  - Lazy-provision `User` (`Role.BUYER`) and its 1:1 `Buyer` profile in `ClerkIdentityService.verifyAndResolveUser` / `UserRepository` on the first valid Clerk JWT if the `clerkId` is not yet in PostgreSQL.
  - Expose `GET /addresses` on `AddressController` (`AddressService.listAddresses`) returning the authenticated buyer's saved addresses (`isDefault desc`, `createdAt desc`).
- **BE Catalog (`nexcart-be/src/modules/catalog/`)**:
  - Include per-variant available stock (`stock = Math.max(0, quantity - reserved)`) from `InventoryItem` in `CatalogService.getProductDetails`.
- **BE Sales (`nexcart-be/src/modules/sales/`)**:
  - Update `CartService.getCart` (`GET /cart`) to auto-initialize (or return an empty active cart without throwing `404`) and hydrate each cart item with product/variant metadata (`productName`, `productSlug`, `variantName`, `imageUrl`, `price`, `discount`, `effectivePrice`, `stock`, `weight`).
  - Extend `PlaceOrderDto` and `OrderService.placeOrder` (`POST /orders/place`) to support:
    - `selectedSkus?: string[]` — check out only selected cart SKUs, leaving unselected SKUs active in the buyer's cart (marking the cart `CHECKOUT` only when zero items remain).
    - `directItems?: Array<{ sku: string; quantity: number }>` — bypass cart lookup for direct "Mua ngay" checkout without mutating existing cart items (`cartId` optional when `directItems` is provided).
    - Explicit COD subtotal + shipping fee rule validation/calculation (accepting `shippingMethod: 'GHN' | 'GHTK'`, applying free shipping from `1_000_000` VND subtotal and fallback rates `30_000` GHN / `25_000` GHTK unless external quote is provided) and returning serialized `OrderDto` (`id`, `orderNumber`, `orderCode`, `finalPrice`, `shippingFee`, `shippingMethod`, `status`, `paymentStatus`, `items`, `buyerAddress`, `note`, `createdAt`).
- **FE Storefront (`nexcart-fe/src/`)**:
  - Bridge Clerk `getToken()` into `nexcart-fe/src/lib/http.ts` via a registered token getter from `AuthProvider`, replacing broken legacy `access_token` cookie auth.
  - Sync PDP (`product/[slug]`), variant selector, quantity controls, and `product.service.ts` to camelCase BE DTOs (`productVariants` -> `variants` with `stock`), wire "Thêm vào giỏ hàng" (`POST /cart/items`) and "Mua ngay" (direct checkout state without mutating cart).
  - Unify duplicate `useCart` hooks (`hooks/useCart.ts` & `features/cart/useCart.ts`), update `cart.service.ts` & `useCartStore.ts` to BE `sku`-keyed endpoints (`POST /cart/items`, `PUT/DELETE /cart/:cartId/items/:sku`), hydrate `cart/page.tsx`, and pass selected SKUs to `/checkout`.
  - Consolidate `/checkout/[step]` into a single-page Sport-styled COD checkout at `/checkout` (with `/checkout/[step]` redirecting to `/checkout`), supporting saved/inline buyer address selection (`GET /addresses`, `POST /addresses/create` with fallback province/district/ward defaults when GHN master-data API is unconfigured), `GHN`/`GHTK` shipping rule calculation, COD order placement (`POST /orders/place` + `POST /payments/init`), post-order `/checkout/complete` summary (persisted via query `orderNumber` + context), and real `/user/orders` rendering.

### Out of scope
- PayOS / online payment gateway webhook integration (Phase 2).
- Admin portal changes (`nexcart-admin/` already supports viewing/updating COD orders).
- Prisma schema migrations (all required tables and columns already exist).
- Replacing external GHN address dropdown master data with a full static province dataset beyond safe fallback values when `GHN_TOKEN` is absent.

## Behavior

1. **Authenticated Buyer Auto-Provisioning**:
   - Buyer signs in via Clerk in `nexcart-fe`; `AuthProvider` registers Clerk `getToken` with `http.ts`, so protected API requests automatically send `Authorization: Bearer <clerk-jwt>`.
   - On the BE, `ClerkIdentityService.verifyAndResolveUser` verifies the JWT. If `findAuthContextByClerkId` returns `null`, it fetches or derives identity claims (email, name, image from Clerk claims/client or deterministic safe fallback for test JWTs) and creates `User` (`Role.BUYER`) + `Buyer` (`userId`) inside `prisma.$transaction`, returning the resolved `AuthenticatedUser` with `userId`, `buyerId`, and `role: Role.BUYER`.
   - When a signed-in buyer opens checkout or `/user`, `GET /users/profile` and `GET /addresses` succeed without `Buyer not found`.

2. **Product Detail & Variant Selection (`PDP`)**:
   - `GET /catalog/products/:slug` returns `variants` including `stock` computed from `inventory_items`.
   - `ProductDetailClient` renders variant options (`sku`, `name`, `price`, `discount`, `stock`, `imageUrl`), disables out-of-stock variants or caps quantity at `variant.stock`, enables "Thêm vào giỏ hàng" (`POST /cart/items` with `{ productId, sku, quantity }`), and enables "Mua ngay" (sets direct checkout payload `{ mode: 'direct', items: [{ productId, sku, quantity, ...preview }] }` in `OrderContext` / `sessionStorage` and navigates to `/checkout`).

3. **Shopping Cart (`GET /cart`, `/cart`)**:
   - `GET /cart` creates or returns an active empty `Cart` (`items: []`) for authenticated buyers without throwing `404`, hydrating each item with current `ProductVariant` + `Product` + `InventoryItem` stock details.
   - Buyer updates quantity (`PUT /cart/:cartId/items/:sku`), deletes items (`DELETE /cart/:cartId/items/:sku`), selects rows (`selectedSkus`), and clicks "Thanh toán" -> stores `{ mode: 'cart', cartId, selectedSkus }` in `OrderContext` / `sessionStorage` and pushes `/checkout`.

4. **Single-Page COD Checkout (`/checkout`)**:
   - Reads checkout draft (`direct` or `cart` + `selectedSkus`). Redirects to `/cart` if empty.
   - Loads buyer profile (`GET /users/profile`) and addresses (`GET /addresses`); allows selecting an existing address or creating one inline (`POST /addresses/create`, falling back to manual/default Vietnam city presets if external GHN master-data API fails).
   - Lets buyer pick carrier (`GHN` or `GHTK`), auto-computes shipping fee (`0` when items subtotal >= `1_000_000` VND, otherwise `30_000` for `GHN` / `25_000` for `GHTK`, optionally refined by live GHN quote if available), enter an optional order `note`, and confirm **Thanh toán khi nhận hàng (COD)**.
   - Submitting generates/reuses a client `idempotencyKey`, calls `POST /orders/place` with `{ cartId, selectedSkus }` or `{ directItems }`, plus `buyerAddressId`, `shippingMethod`, `shippingFee`, `note`, then calls `POST /payments/init` with `{ orderId: String(order.id), amount: order.finalPrice, method: 'COD' }`.
   - Clears checked-out SKUs from local/query cart state (`invalidateQueries(['cart'])`), writes latest confirmation summary, and navigates to `/checkout/complete?order=<orderNumber>`.

5. **Order Confirmation & Order History**:
   - `/checkout/complete` displays confirmation from `OrderContext` or fetches `GET /orders/:orderNumber` on reload.
   - `/user/orders` fetches `GET /orders/user/me` and renders camelCase `orderCode`, `status`, `finalPrice`, `shippingFee`, `shippingMethod`, `orderItems`, and formatted `buyerAddress`.

## Edge cases

- **No PostgreSQL `User`/`Buyer` row on first Clerk login**: `ClerkIdentityService.verifyAndResolveUser` handles concurrent first-request races via unique `clerkId` upsert/catch (`P2002`) before returning the resolved `buyerId`.
- **Direct "Mua ngay" vs existing cart items**: `directItems` checkout never reads, deletes, or marks the buyer's active `Cart` as `CHECKOUT`.
- **Partial cart checkout (`selectedSkus`)**: Rejects `400 Bad Request` if `selectedSkus` is empty or contains a SKU not present in the cart; keeps unselected items in the `ACTIVE` cart after order creation; cancels (`CHECKOUT`) cart only if all cart items were checked out.
- **Invalid/duplicate SKU or zero stock**: `OrderService.placeOrder` aggregates quantities per SKU (for `directItems`), validates variant existence & active product status, reserves stock atomically with rollback release on partial failure, and throws `400 Bad Request` on insufficient stock.
- **Double-submit on Checkout**: Client disables the submit button while pending and sends a stable UUID `idempotencyKey` per checkout draft; BE `placeOrder` returns the existing `OrderDto` idempotently.
- **Zero saved addresses**: Checkout shows an inline address form (`POST /addresses/create`) so first-time buyers are never dead-ended; BE rejects `POST /orders/place` with `400` if no valid buyer address exists.
- **Signed-out buyer clicking Add to Cart / Mua ngay / Checkout**: Prompts/redirects to Clerk `/login` with return URL instead of silently failing on missing token.

## Interfaces

### Backend DTOs & Endpoints
- `GET /addresses` (`@Roles(Role.BUYER, Role.ADMIN)`): returns buyer `Address[]` ordered by `isDefault DESC, createdAt DESC`.
- `GET /catalog/products/:slug` (`@Public()`): adds `stock: number` to each item in `variants[]`.
- `GET /cart`: returns `CartDto`:
  - `id: string`, `userId: string | null`, `sessionId: string | null`, `status: string`, `createdAt: Date`, `updatedAt: Date`
  - `items: Array<{ id: string; productId: string; sku: string; quantity: number; addedAt: Date; productName: string; productSlug: string; variantName: string; imageUrl: string | null; price: number; discount: number; effectivePrice: number; stock: number }>`
- `POST /orders/place` (`PlaceOrderDto`):
  - `cartId?: string` (optional when `directItems` is supplied; otherwise uses caller's active cart or specified `cartId`)
  - `selectedSkus?: string[]`
  - `directItems?: Array<{ sku: string; quantity: number }>`
  - `buyerAddressId?: number`, `shippingMethod?: ShippingMethod`, `shippingFee?: number`, `note?: string`, `idempotencyKey?: string`
  - Response `OrderDto`: `{ id: string; orderNumber: string; orderCode: string; userId: string; totalAmount: number; finalPrice: number; shippingFee: number; shippingMethod: ShippingMethod; status: string; paymentStatus: string; note?: string | null; items: OrderItemDto[]; createdAt: Date; updatedAt: Date }`

### Frontend Client Contracts
- `registerBuyerTokenGetter(getter: () => Promise<string | null>)` in `nexcart-fe/src/lib/http.ts`, invoked inside `AuthProvider.tsx`.
- Unified `useCart()` exported from `nexcart-fe/src/hooks/useCart.ts` (and re-exported from `nexcart-fe/src/features/cart/useCart.ts`).
- `OrderContext` holds checkout draft (`mode: 'cart' | 'direct'`, `cartId?`, `selectedSkus?`, `directItems?`) and `completedOrder` snapshot, backed by `sessionStorage` so refresh preserves `/checkout` and `/checkout/complete`.

## Verification

- **BE Unit Tests (`nexcart-be`)**: `npm test` covering:
  - `ClerkIdentityService` lazy creation of `User` (`Role.BUYER`) + `Buyer` on missing `clerkId` and concurrent duplicate handling.
  - `CatalogService.getProductDetails` returning variant `stock`.
  - `CartService.getCart` returning empty active cart for new user and hydrated items.
  - `OrderService.placeOrder` supporting `selectedSkus` (retaining unselected cart SKUs), `directItems` (leaving cart untouched), COD subtotal + shipping calculation, `OrderDto` serialization, stock reservation failure release, and idempotency.
- **BE Build & Lint (`nexcart-be`)**: `npm run lint && npx prisma generate && npm run build`.
- **FE Typecheck, Lint & Build (`nexcart-fe`)**: `npm run lint && npx tsc --noEmit && npm run build`.
- **Live E2E API Smoke Verification**: Start local stack (PostgreSQL, Redis, MinIO, `nexcart-be`, `nexcart-fe`), run automated HTTP smoke test covering `GET /catalog/products/:slug` (`stock`), authenticated cart add -> partial `POST /orders/place` (`selectedSkus`) -> `POST /orders/place` (`directItems`) -> `POST /payments/init` (`COD`) -> `GET /orders/user/me` -> verify inventory reserved/deducted and remaining cart item preserved -> verify FE `/`, `/product/[slug]`, `/cart`, `/checkout` render HTTP 200.

## Related context

- [Codebase Wiki Index](../../../../../docs/llm/INDEX.md)
- [IAM Domain Spec](../../../../../docs/llm/domains/iam.md)
- [Catalog Domain Spec](../../../../../docs/llm/domains/catalog.md)
- [Sales Domain Spec](../../../../../docs/llm/domains/sales.md)
