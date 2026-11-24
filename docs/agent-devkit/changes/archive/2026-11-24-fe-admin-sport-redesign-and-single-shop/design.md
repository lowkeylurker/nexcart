# FE & Admin Sport Redesign + Single-Shop Alignment

This design aligns `nexcart-fe/` and `nexcart-admin/` with the single-shop badminton scope in [PRD.md](../../../../../PRD.md) and applies the locked **Sport** design system in [DESIGN.md](../../../../../DESIGN.md) via Hallmark redesign rules (with `nexcart-be/` deferred to a later phase).

## Goal

Remove multi-seller and social video-feed routes from `nexcart-fe/` and `nexcart-admin/`, align broken frontend/admin API calls with existing `nexcart-be/` endpoints, and redesign the storefront chrome, landing, catalog, product, cart, and admin theme to follow the locked Hallmark **Sport** design system (`Saira Condensed`, `Albert Sans`, `JetBrains Mono`, cool concrete paper, blue-black ink, and Volt fills).

## Scope

In scope:
- **Single-shop route & component pruning (`nexcart-fe/`, `nexcart-admin/`):**
  - Remove `nexcart-fe/src/app/seller/**`, `nexcart-fe/src/app/api/seller/**`, `nexcart-fe/src/components/layout/header/seller-header.tsx`, `nexcart-fe/src/app/(buyer)/feed/**`, `nexcart-fe/src/components/social/**`, and `nexcart-fe/src/hooks/use-video-upload.ts` (and its export from `nexcart-fe/src/hooks/index.ts`).
  - Update `nexcart-fe/src/middleware.ts` to drop `/seller(.*)` protection; remove `/seller/products/add` reference in `nexcart-fe/src/components/shared/custom-table.tsx`.
  - Decouple `nexcart-fe/src/features/product/product.service.ts` and `nexcart-fe/src/features/shop/shop.service.ts` from `@/app/seller/**` form schema imports.
  - Remove `nexcart-admin/src/app/(dashboard)/users/sellers/` and the `/users/sellers` navigation item in `nexcart-admin/src/components/layout/AdminLayout.tsx`.
- **FE & Admin ↔ BE API contract alignment (without editing `nexcart-be/`):**
  - Fix notification method/event mismatch in `nexcart-fe/src/features/notification/` (`PATCH /notifications/:id/read` and Socket.IO `'server:new_notification'`).
  - Update `PlaceOrderPayload` in `nexcart-fe/src/features/order/order.service.ts` to carry `buyerAddressId`, `shippingMethod`, `shippingFee`, `note` matching `PlaceOrderDto`, and align `nexcart-fe/src/features/cart/cart.service.ts` SKU parameter usage where applicable.
  - Update `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx` to call `/catalog/products` instead of `/products` and unwrap `{ data: { products, total } }`.
- **Hallmark `Sport` Design System rollout:**
  - `nexcart-fe/src/app/layout.tsx`: load `Saira_Condensed` (`800`), `Albert_Sans` (`400`, `500`, `600`), and `JetBrains_Mono` (`400`, `500`), updating page metadata to NexCart Badminton Shop.
  - `nexcart-fe/src/app/globals.css`: scaffold `tokens.css` + `base.css` (`Sport` theme), map shadcn CSS variables (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--muted`, `--accent`, `--border`, `--ring`, `--radius`) cleanly onto Sport tokens, set `html, body { overflow-x: clip }`, and remove the legacy purple-indigo `.loader` and `mainColor1`/`mainColor2` gradients.
  - `nexcart-fe/src/components/ui/button.tsx` (and core UI controls): remove `transition-all`, enforce `4px` radius (`rounded-[4px]`), flat zero-shadow controls, and crisp `:focus-visible`.
  - Redesign `nexcart-fe/src/components/layout/header/buyer-header/` (`buyer-header.tsx`, `menu-bar.tsx`), `nexcart-fe/src/components/layout/footer/footer.tsx`, `nexcart-fe/src/app/(buyer)/(home)/home-client.tsx`, `nexcart-fe/src/components/features/product/product-card.tsx`, and `nexcart-fe/src/app/(buyer)/cart/page.tsx` in the Sport visual grammar (removing eyebrow bars, Card-in-Card wrappers, mock Flash Sales countdown, and broken footer links).
  - `nexcart-admin/src/app/layout.tsx`, `nexcart-admin/src/lib/themeConfig.ts`, `nexcart-admin/src/components/layout/AdminLayout.tsx`: adopt Sport cool concrete surfaces (`#eff2f6` / `#f8f9fb`), `#0c1738` blue-black sider/ink, `#c8f526` Volt active fill with `#0c1738` ink text, `4px` border radius, `Albert Sans` font, and flat square logo badge.

Out of scope:
- Any edits inside `nexcart-be/` (PayOS integration, `StoreModule` schema changes, and `SocialModule` backend deletion are deferred per user instruction *"BE để sau"*).
- Checkout PayOS QR rendering UI (requires BE PayOS `checkoutUrl` endpoint first; existing checkout flow wiring stays intact).

## Behavior

1. **Single-Shop Navigation & Routes:**
   - Navigating `nexcart-fe/` offers buyer-only shopping paths (`/`, `/product`, `/category/*`, `/search`, `/cart`, `/checkout/*`, `/user/*`, `/about-us`, `/faq`, `/policies/*`) with zero `/seller` or `/feed` links.
   - Navigating `nexcart-admin/` shows `Dashboard`, `Catalog` (`Products`, `Categories`, `Brands`), `Orders`, `Customers` (`/users/customers`), and `System` (`Settings`, `Staff`) without `Sellers`.
2. **Hallmark `Sport` Storefront Presentation:**
   - Storefront uses cool concrete light surfaces (`oklch(98% 0.005 250)`), blue-black ink (`oklch(16% 0.080 260)`), condensed uppercase headings (`Saira Condensed 800`), sentence-case `Albert Sans` labels/copy, tabular `JetBrains Mono` SKUs/prices/racket specs, `4px` corners, and Volt (`oklch(88% 0.200 120)`) strictly as an ink-topped fill (`<= 5%` viewport).
   - Hero renders headline, 1 concise sentence, primary Volt CTA, and 3-cell badminton spec strip cleanly above the fold (`1280x800`), followed by real categories, best-selling gear, shop policy rows, and recommendations.
3. **Contract-Aligned Client Services:**
   - Notification read toggle calls `PATCH /notifications/:id/read` and listens for `'server:new_notification'`.
   - Admin Products table queries `GET /catalog/products` cleanly.

## Edge cases

- **Cross-imports from deleted `/seller/*` folders:** `product.service.ts` and `shop.service.ts` import schema types from `@/app/seller/...` -> define standalone DTO interfaces directly inside `product.service.ts` / `shop.service.ts` before deleting `/app/seller/**` so `next build` stays type-safe.
- **Public static links in Footer:** Legacy footer pointed to `/about`, `/careers`, `/terms`, `/privacy` -> map to actual routes (`/about-us`, `/faq`, `/policies/privacy`, `/policies/terms` or `/policies/shipping`) matching `nexcart-fe/src/app/(public)/`.
- **Tailwind v4 `@theme` collision with shadcn `--color-accent`/`--color-muted`:** Map Sport tokens via `--color-paper`, `--color-ink`, `--color-signal` (`--color-accent` kept in `:root` outside `@theme inline` per Hallmark `export-formats.md`) so Tailwind utilities and shadcn components do not collide.
- **Unconnected BE endpoints during FE/Admin verification:** Admin `/catalog/products` unwraps both `{ data: { products, total } }` and fallback empty states cleanly when BE is offline during `next build` (`SSR` / `force-dynamic` safety).

## Interfaces

- `nexcart-fe/src/app/tokens.css` & `nexcart-fe/src/app/base.css`: Hallmark `Sport` CSS variables & Floor base rules imported in `nexcart-fe/src/app/globals.css` directly below `@import 'tailwindcss';`.
- `nexcart-fe/src/features/order/order.service.ts::PlaceOrderPayload`:
  ```ts
  export type PlaceOrderPayload = {
    cartId: string
    idempotencyKey?: string
    buyerAddressId?: number
    shippingMethod?: ShippingMethod
    shippingFee?: number
    note?: string
  }
  ```
- `nexcart-admin/src/lib/themeConfig.ts::themeConfig`: Ant Design 6 `ThemeConfig` updated to `Sport` palette and `4px` radius.

## Verification

- `cd nexcart-fe && npm run lint && npm run build` exits `0`.
- `cd nexcart-admin && npm run lint && npm run build` exits `0`.
- `node "/home/levion/Documents/projects/nexcart/.agents/skills/hallmark/scripts/sloplint.mjs" nexcart-fe/src/app/globals.css nexcart-fe/src/components/ui/button.tsx` passes static Floor gates cleanly (or reports any intentional component/framework exemptions clearly).
- `grep -rnE "'/seller|'/feed|@/app/seller" nexcart-fe/src` returns zero matches.
- `validate-llm-wiki.mjs` + `git diff --check` pass after `document-wiki` updates FE/Admin notes in `docs/llm/`.

## Related context

- [Architecture Overview](../../../../llm/architecture/overview.md)
- [Catalog](../../../../llm/domains/catalog.md)
- [Sales (Cart & Orders)](../../../../llm/domains/sales.md)
- [Notification](../../../../llm/domains/notification.md)
- [Social](../../../../llm/domains/social.md)
- [Store (Shops)](../../../../llm/domains/store.md)
- [IAM & Users](../../../../llm/domains/iam.md)
