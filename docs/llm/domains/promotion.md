# Promotion (Coupons)

Documents the currently scaffolded `PromotionModule` domain aggregate (`Coupon`), Prisma coupon schema, and frontend promotion page status. No HTTP endpoints or CQRS handlers are wired in `PromotionModule` yet.

## Requirements

### PROMO-coupon-creation-invariants

The system SHALL require newly created `Coupon` domain aggregates to have a positive value (`value > 0`), non-negative quantity (`quantity >= 0`), and a start date strictly earlier than the end date (`startDate < endDate`).

#### Scenario: invalid coupon date range rejected

- GIVEN `startDate` greater than or equal to `endDate`
- WHEN `Coupon.create(...)` is called
- THEN the aggregate throws `Error('Start date must be before end date')`

Evidence: `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`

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

### PROMO-coupon-usage-decrement

The system SHALL decrement `Coupon.quantity` by 1 on `use()` and reject usage when `quantity` is already `0`.

#### Scenario: exhausted coupon rejected on use

- GIVEN a `Coupon` aggregate with `quantity: 0`
- WHEN `coupon.use()` is called
- THEN it throws `Error('Coupon is no longer available')`

Evidence: `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`

## Flow

- **Backend runtime**: `PromotionModule` (`nexcart-be/src/modules/promotion/promotion.module.ts`) registers empty `controllers`, `CommandHandlers`, `QueryHandlers`, `EventHandlers`, and `exports`. `ICouponRepository` (`nexcart-be/src/modules/promotion/domain/ports/coupon.repository.ts`) defines the persistence port (`COUPON_REPOSITORY_TOKEN`) with no Prisma implementation yet.
- **Frontend UI**: `nexcart-fe/src/app/seller/promotion/page.tsx` renders static placeholder KPI cards with `<PromotionTable />` commented out and makes no API requests. `nexcart-fe/src/features/shop/shop.service.ts` calls `GET /promotions/coupons?sellerId=...`, which currently has no matching backend controller.

## State changes

- Prisma schema (`nexcart-be/prisma/schema.prisma`) defines `coupons` (`Coupon`, `CouponType`: `PERCENTAGE | FIXED | FREE_SHIPPING | PRODUCT_SPECIFIC | FIRST_ORDER | BIRTHDAY_ONLY`), `coupon_users` (`CouponUser`, unique `[couponId, userId]`), and `coupon_products` (`CouponProduct`, unique `[couponId, productId]`).
- No runtime DB writes occur yet because no handlers or repositories are wired.

## Side effects

- None at runtime.

## Authorization & constraints

- No HTTP routes exist in `PromotionModule`.
- `Coupon.isValid()` requires `isActive === true`, `quantity > 0`, and `startDate <= now <= endDate`.
- `FREE_SHIPPING` coupons return `0` from `calculateDiscount(orderTotal)` (shipping fee discount is not computed inside `Coupon`).

## Error paths

- Domain methods throw plain `Error` for invalid creation inputs (`value <= 0`, `quantity < 0`, `startDate >= endDate`) or exhausted usage (`quantity <= 0`).
- Calls to `GET /promotions/coupons` from `nexcart-fe/src/features/shop/shop.service.ts` receive `404 Not Found` from NestJS because no controller handles `/promotions`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Store (Shops)](store.md)
- [Sales (Cart & Orders)](sales.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/promotion/domain/aggregates/coupon.aggregate.ts`
- `nexcart-be/src/modules/promotion/domain/ports/coupon.repository.ts`
- `nexcart-be/src/modules/promotion/promotion.module.ts`
- `nexcart-fe/src/app/seller/promotion/page.tsx`
- `nexcart-fe/src/features/shop/shop.service.ts`
