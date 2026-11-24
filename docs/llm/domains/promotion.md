# Promotion (Coupons)

Documents Prisma coupon schema models and frontend promotion page status. Backend promotion runtime (`PromotionModule`) was removed during Phase 3 simplification until promotion endpoints are designed.

## Requirements

None (previous scaffold-only `PROMO-coupon-*` domain invariants were retired when unused `src/modules/promotion/` files were removed; see [Wiki Index](../INDEX.md#retired-requirement-ids)).

## Flow

- **Backend runtime**: No `PromotionModule` is registered in `AppModule`; no `/promotions` HTTP endpoints or CQRS handlers exist yet.
- **Frontend UI**: `nexcart-fe/src/app/seller/promotion/page.tsx` renders static placeholder KPI cards with `<PromotionTable />` commented out and makes no API requests. `nexcart-fe/src/features/shop/shop.service.ts` calls `GET /promotions/coupons?sellerId=...`, which receives `404 Not Found`.

## State changes

- Prisma schema (`nexcart-be/prisma/schema.prisma`) retains `coupons` (`Coupon`, `CouponType`: `PERCENTAGE | FIXED | FREE_SHIPPING | PRODUCT_SPECIFIC | FIRST_ORDER | BIRTHDAY_ONLY`), `coupon_users` (`CouponUser`, unique `[couponId, userId]`), and `coupon_products` (`CouponProduct`, unique `[couponId, productId]`).
- No runtime DB writes occur yet because no backend handlers or controllers are registered.

## Side effects

- None at runtime.

## Authorization & constraints

- No HTTP routes exist in `nexcart-be/` for promotions.

## Error paths

- Calls to `GET /promotions/coupons` from `nexcart-fe/src/features/shop/shop.service.ts` receive `404 Not Found` from NestJS because no controller handles `/promotions`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Store (Shops)](store.md)
- [Sales (Cart & Orders)](sales.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/app.module.ts`
- `nexcart-fe/src/app/seller/promotion/page.tsx`
- `nexcart-fe/src/features/shop/shop.service.ts`
