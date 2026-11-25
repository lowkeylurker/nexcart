# Implementation Plan: Complete Real Buyer Purchase Flow

Verified at: `72f192c1125b602da4f55e154e2bfe4629924dfb` (`main`)

## Design
- Specification: [design.md](design.md)
- Wiki delta: [delta.md](delta.md)

## Global Constraints
- Follow `AGENTS.md`: single quotes (`'`), no semicolons, no trailing commas, `printWidth: 80`, sorted imports with blank lines between groups across `nexcart-be/` and `nexcart-fe/`.
- Decorate all new/updated NestJS DTO fields with `class-validator` decorators (`ValidationPipe({ whitelist: true, transform: true })` strips undecorated keys).
- Preserve all UI tokens in `DESIGN.md` (`paper`, `paper-2`, `ink`, `rule`, `lime`/`signal`, `font-display-sport`, `font-mono-spec`) on modified/new storefront screens in `nexcart-fe/`.
- Do NOT register this change in `docs/agent-devkit/INDEX.md` until the user approves this plan + design + delta jointly.
- Keep `Order` schema untouched (no new Prisma schema migrations required).

## Impact map

| Area | Files | Change summary |
| :--- | :--- | :--- |
| BE IAM | `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`, `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/address.service.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts` | Lazy-create `User` (`Role.BUYER`) + `Buyer` on first valid Clerk JWT; expose `GET /addresses`. |
| BE Catalog | `nexcart-be/src/modules/catalog/catalog.service.ts` | Include live `stock` from `inventoryItem` on `variants[]` in `getProductDetails`. |
| BE Sales | `nexcart-be/src/modules/sales/cart.service.ts`, `cart.controller.ts`, `sales.module.ts`, `application/dtos/sales.dto.ts`, `order.service.ts`, `domain/services/order-domain.service.ts` | Auto-init & hydrate `GET /cart`; extend `PlaceOrderDto` (`selectedSkus`, `directItems`); return `OrderDto` (`finalPrice`, `shippingFee`, `shippingMethod`, `orderCode`). |
| BE Tests | `nexcart-be/src/modules/iam/**/*.spec.ts`, `nexcart-be/src/modules/catalog/**/*.spec.ts`, `nexcart-be/src/modules/sales/**/*.spec.ts` | Unit tests for lazy provisioning, stock field, cart hydration, partial/direct order placement, compensation release. |
| FE Auth & API Client | `nexcart-fe/src/lib/http.ts`, `providers/AuthProvider.tsx`, `features/user/user.service.ts`, `features/address/address.service.ts`, `hooks/useCurrentUser.ts`, `app/user/_components/add-address.tsx` | Register Clerk `getToken` in `http.ts`; map BE `BuyerProfileResponseDto` + `GET /addresses`; ensure address form handles missing GHN token cleanly. |
| FE Product & Cart | `nexcart-fe/src/types/entities/{product,cart,order,address,user}.ts`, `features/product/{product.service.ts,queries.ts}`, `features/cart/{cart.service.ts,queries.ts,useCart.ts}`, `hooks/useCart.ts`, `stores/useCartStore.ts`, `app/(buyer)/product/[slug]/*`, `app/(buyer)/cart/page.tsx` | Align PDP + variant selection + stock guard + "Mua ngay"; unify `useCart` onto BE `sku` routes; wire selected SKU checkout. |
| FE Checkout & Orders | `nexcart-fe/src/contexts/order-context.tsx`, `features/order/{order.service.ts,queries.ts}`, `features/payment/payment.service.ts` (new), `app/(buyer)/checkout/page.tsx` (new), `app/(buyer)/checkout/[step]/page.tsx`, `app/(buyer)/checkout/complete/page.tsx`, `app/user/orders/order-table.tsx` | Single-page COD checkout (`/checkout`, redirect `/checkout/[step]`); carrier/shipping fee rule; `POST /orders/place` + `POST /payments/init`; confirmation & order history pages. |

## Tasks

### Task 1: BE Clerk lazy buyer provisioning & `GET /addresses`
- **Targets**:
  - `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`
  - `nexcart-be/src/modules/iam/address.controller.ts`
  - `nexcart-be/src/modules/iam/address.service.ts`
  - `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.spec.ts`
- **Action**:
  - Update `ClerkIdentityService.verifyAndResolveUser` so when `findAuthContextByClerkId(clerkId)` returns `null`, it calls an idempotent `provisionBuyerAccount(clerkId, claims)` helper that resolves email/name/avatar (from Clerk JWT claims or `clerkClient.users.getUser(clerkId)` with safe fallback `buyer-${clerkId}@nexcart.local`), creates `User` (`role: Role.BUYER`) + `Buyer` inside `prisma.$transaction`, handles `P2002` concurrent creation gracefully, and returns `{ clerkId, userId, buyerId, role }`.
  - Add `listAddresses(clerkId: string)` to `AddressService` and `GET /addresses` (`@Roles(Role.BUYER, Role.ADMIN)`) to `AddressController`.
- **Verification**: Jest unit specs for `ClerkIdentityService` (lazy provisioning + race fallback) and `AddressService.listAddresses` pass.
- **Progress**: done
- **Result**: `npm test` (`clerk-identity.service.spec.ts` passed) + live DB check (`ensureBuyerAccount` & `listAddresses`) passed.

### Task 2: BE Catalog variant stock in `getProductDetails`
- **Targets**:
  - `nexcart-be/src/modules/catalog/catalog.service.ts`
  - `nexcart-be/src/modules/catalog/catalog.service.spec.ts`
- **Action**:
  - Extend `getProductDetails` to fetch `inventoryItem` (`quantity`, `reserved`) alongside each `productVariant` (using the same calculation pattern as `listProducts`), attaching `stock: Math.max(0, quantity - reserved)` to each entry in `variants[]`.
- **Verification**: Jest unit test verifies `variants[i].stock` reflects `quantity - reserved` (clamped at `0` or defaulting to `0` when no inventory row exists).
- **Progress**: done
- **Result**: `npm test` (`catalog.service.spec.ts` passed) + live `GET /catalog/products/yonex-astrox-100zz-kurenai` (`stock: 18`) passed.

### Task 3: BE Cart auto-initialization & item hydration
- **Targets**:
  - `nexcart-be/src/modules/sales/cart.service.ts`
  - `nexcart-be/src/modules/sales/cart.controller.ts`
  - `nexcart-be/src/modules/sales/sales.module.ts`
  - `nexcart-be/src/modules/sales/cart.service.spec.ts`
- **Action**:
  - Update `CartService.getCart`: when querying by `userId` (`clerkId`) and no `ACTIVE` cart exists, create and persist an empty `Cart` (associated with `buyer.id` via `PrismaCartRepository`) rather than throwing `404`. If `cartId` is explicitly supplied and missing, keep `404`.
  - Hydrate `CartDto.items` with `productName`, `productSlug`, `variantName`, `imageUrl`, `price`, `discount`, `effectivePrice`, and `stock` by batch-querying `ProductVariant` + `Product` + `InventoryItem` via Prisma. Ensure `CartService.addToCart` enforces requested `quantity <= stock` when inventory exists.
- **Verification**: Jest unit tests pass for empty auto-init cart, hydrated variant fields, and out-of-stock rejection on `addToCart`.
- **Progress**: done
- **Result**: `npm test` (`cart.service.spec.ts` passed) + live `CartService.getCart`/`addToCart` against Postgres passed.

### Task 4: BE Order `selectedSkus`, `directItems`, COD shipping & serialized `OrderDto`
- **Targets**:
  - `nexcart-be/src/modules/sales/application/dtos/sales.dto.ts`
  - `nexcart-be/src/modules/sales/order.service.ts`
  - `nexcart-be/src/modules/sales/domain/services/order-domain.service.ts`
  - `nexcart-be/src/modules/sales/order.controller.ts`
  - `nexcart-be/src/modules/sales/order.service.spec.ts`
- **Action**:
  - Add `DirectOrderItemDto` (`sku`, `quantity >= 1`) and extend `PlaceOrderDto` (`@IsOptional() cartId?: string`, `@IsOptional() selectedSkus?: string[]`, `@IsOptional() directItems?: DirectOrderItemDto[]`, `shippingMethod`, `shippingFee`, `buyerAddressId`, `note`, `idempotencyKey`).
  - Update `OrderService.placeOrder`:
    - Require at least one valid item source: `directItems` (aggregated by SKU) OR a cart owned by `input.userId` (either `cartId` or active buyer cart). Reject mismatched/empty sets (`400`/`401`/`404`).
    - When `selectedSkus` is provided in cart mode, validate every requested SKU exists in cart, create order items from only selected SKUs, remove checked-out items from `Cart` (marking cart `CHECKOUT` only if remaining items become empty, otherwise saving remaining active items in `ACTIVE` state).
    - Compute deterministic server fallback shipping (`0` when items subtotal >= `1_000_000`, else `25_000` for `GHTK` / `30_000` for `GHN` if `shippingFee` omitted or negative) and use `OrderDomainService.convertItemsToOrder` / `convertCartToOrder`.
    - Return serialized `OrderDto` (`id`, `orderNumber`, `orderCode`, `userId`, `totalAmount`, `finalPrice`, `shippingFee`, `shippingMethod`, `status`, `paymentStatus`, `note`, `items`, `createdAt`, `updatedAt`) while preserving `OrderPlacedEvent`.
- **Verification**: Jest tests for partial cart checkout (`selectedSkus`), direct checkout (`directItems`), compensating `releaseStock`, idempotency, and `OrderDto` return shape; run `npm test && npm run lint && npx prisma generate && npm run build` in `nexcart-be/`.
- **Progress**: done
- **Result**: `nexcart-be` Jest `14/14` suites (`51/51` tests), ESLint on modified BE files (`0` errors), `prisma generate`, and `nest build` passed.

### Task 5: FE Clerk Bearer bridge, Profile & Address services
- **Targets**:
  - `nexcart-fe/src/lib/http.ts`
  - `nexcart-fe/src/providers/AuthProvider.tsx`
  - `nexcart-fe/src/features/user/user.service.ts`
  - `nexcart-fe/src/features/address/address.service.ts`
  - `nexcart-fe/src/hooks/useCurrentUser.ts`
  - `nexcart-fe/src/app/user/_components/add-address.tsx`
  - `nexcart-fe/src/types/entities/{user,address}.ts`
- **Action**:
  - Export `registerClerkTokenGetter` in `nexcart-fe/src/lib/http.ts`; inject `Authorization: Bearer <token>` on requests when a token is available (replacing dead `Cookies.get('access_token')` reads), and unwrap BE `ResponseInterceptor` `{ data, message }` responses cleanly without double-wrapping.
  - Register `getToken` in `AuthProvider.tsx`.
  - Update `user.service.ts`, `address.service.ts` (`getAddressesApi`, `createAddressApi`), `useCurrentUser.ts`, and `add-address.tsx` (adding safe default/manual city-district-ward fallback when external GHN location lookup fails locally) to align with `GET /users/profile`, `GET /addresses`, and `POST /addresses/create`.
- **Verification**: Clean TypeScript compilation of auth/user/address files and verified runtime shape compatibility against BE DTOs.
- **Progress**: done
- **Result**: `nexcart-fe` `npx tsc --noEmit` (`0` errors) and `npm run build` passed.

### Task 6: FE Product detail stock, Buy Now & unified SKU Cart
- **Targets**:
  - `nexcart-fe/src/types/entities/{product,cart}.ts`
  - `nexcart-fe/src/features/product/{product.service.ts,queries.ts}`
  - `nexcart-fe/src/features/cart/{cart.service.ts,queries.ts,useCart.ts}`
  - `nexcart-fe/src/hooks/useCart.ts`
  - `nexcart-fe/src/stores/useCartStore.ts`
  - `nexcart-fe/src/app/(buyer)/product/[slug]/{product-detail-client.tsx,choose-product-variant.tsx,quantity-handling.tsx}`
  - `nexcart-fe/src/app/(buyer)/cart/page.tsx`
  - `nexcart-fe/src/contexts/order-context.tsx`
- **Action**:
  - Align `Product`, `ProductVariant`, `Cart`, and `CartItem` TypeScript interfaces and `product.service.ts` / `cart.service.ts` with BE responses (`GET /catalog/products/:slug`, `GET /cart`, `POST /cart/items`, `PUT /cart/:cartId/items/:sku`, `DELETE /cart/:cartId/items/:sku`).
  - Unify `hooks/useCart.ts` and `features/cart/useCart.ts` (one canonical hook implementation using Clerk auth + React Query cart invalidation, keyed by `sku`).
  - Update PDP variant selector & quantity controls to respect `variant.stock`, trigger "Thêm vào giỏ hàng", and trigger "Mua ngay" (populating direct draft in `OrderContext` and pushing `/checkout`, or `/login` when signed out).
  - Update `cart/page.tsx` to render hydrated cart items cleanly, select `selectedSkus`, compute subtotal/discount, and push `/checkout` with `{ mode: 'cart', cartId, selectedSkus }`.
- **Verification**: ESLint & `tsc --noEmit` succeed for product/cart modules.
- **Progress**: done
- **Result**: `nexcart-fe` `npx tsc --noEmit` (`0` errors) and `npm run build` passed (`npm run lint` failed due to pre-existing ESLint v10 missing `next/core-web-vitals`).

### Task 7: FE Single-Page COD Checkout, Confirmation, Orders & E2E verification
- **Targets**:
  - `nexcart-fe/src/types/entities/order.ts`
  - `nexcart-fe/src/features/order/{order.service.ts,queries.ts}`
  - `nexcart-fe/src/features/payment/payment.service.ts` (new)
  - `nexcart-fe/src/app/(buyer)/checkout/page.tsx` (new)
  - `nexcart-fe/src/app/(buyer)/checkout/[step]/page.tsx`
  - `nexcart-fe/src/app/(buyer)/checkout/complete/page.tsx`
  - `nexcart-fe/src/app/user/orders/order-table.tsx`
- **Action**:
  - Build single-page Sport-styled COD checkout at `nexcart-fe/src/app/(buyer)/checkout/page.tsx` (using `DESIGN.md` tokens):
    1. Guard empty draft / unauthenticated buyer cleanly.
    2. Delivery info + saved address selector (`GET /addresses`) + inline address creation (`POST /addresses/create`).
    3. Carrier choice (`GHN` / `GHTK`) with live rule calculation (`free >= 1_000_000` VND, else `30_000` / `25_000` or live GHN rate) and optional order `note`.
    4. Sticky order summary displaying items (`directItems` or selected cart items), subtotal, shipping fee, total (`finalPrice`), COD payment badge, and single-submit protection with `idempotencyKey`.
    5. Submit runs `placeOrder` (`POST /orders/place`) -> `initPayment` (`POST /payments/init` `{ orderId, amount, method: 'COD' }`) -> invalidates cart queries & redirects to `/checkout/complete?order=<orderNumber>`.
  - Redirect legacy `/checkout/[step]/page.tsx` to `/checkout`.
  - Update `/checkout/complete/page.tsx` to read `completedOrder` from `OrderContext` or fetch `GET /orders/:orderNumber` by query param.
  - Update `user/orders/order-table.tsx` to consume camelCase BE fields from `GET /orders/user/me`.
- **Verification**: Run full `nexcart-be` tests/lint/build + `nexcart-fe` `npm run lint && npx tsc --noEmit && npm run build` + live API & HTTP route E2E verification across local Postgres/Redis/MinIO/BE/FE.
- **Progress**: done
- **Result**: `nexcart-fe` `tsc --noEmit` + `next build` (`21/21` routes) + live HTTP (`200` public routes, protected `/checkout`) & Postgres E2E purchase flow (`cart partial` + `direct buy-now` + `COD payment init` + `listUserOrders`) passed.

## Files inspected, no change
- `nexcart-be/prisma/schema.prisma` (all tables `users`, `buyers`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `inventory_items`, `shops` already fit requirements)
- `nexcart-be/src/modules/payment/*` (`POST /payments/init` with `method: 'COD'` already completes & emits `PaymentCompletedEvent`)
- `nexcart-admin/*` (already displays COD orders and transitions order status via `OrderService`)

## Approval Gate
- Status: approved
- Approved at: 2026-11-25T14:04:00+07:00

## Decision Log
- **Q1 (Cart selection vs "Mua ngay") -> Option A**: Extend `PlaceOrderDto` / `OrderService.placeOrder` with `selectedSkus` (keep unselected items in cart) AND `directItems` (buy now without modifying cart).
- **Q2 (Checkout UX & shipping rate) -> Option A**: Consolidate `/checkout/[step]` into single-page COD `/checkout` with `DESIGN.md` styling, `GHN`/`GHTK` selector with fallback flat rates + `>= 1.000.000đ` free-ship threshold; redirect legacy `/checkout/[step]`. PayOS remains Phase 2.
- **Q3 (Clerk user/buyer auto-provision) -> Recommended**: Lazily provision `User` (`Role.BUYER`) + `Buyer` inside `ClerkIdentityService.verifyAndResolveUser` so local buyers work seamlessly even when Clerk webhooks are offline.
