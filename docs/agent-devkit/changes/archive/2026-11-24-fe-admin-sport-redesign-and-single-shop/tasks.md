# FE & Admin Sport Redesign + Single-Shop Alignment tasks

## Design

[FE & Admin Sport Redesign + Single-Shop Alignment](design.md)

## Global Constraints

- Do NOT modify `nexcart-be/` (BE PayOS / single-shop DB updates are deferred to the next project phase).
- Preserve existing auth guards (`ClerkAuthGuard` / Clerk middleware in `nexcart-fe/src/middleware.ts`, `admin_token` cookie middleware in `nexcart-admin/src/middleware.ts`), data hooks, and `ResponseInterceptor` unwrapping.
- Never use `transition: all`, literal hardcoded colors outside token definitions in new CSS, eyebrow bars above headings, or `Card`-inside-`Card` nesting in `nexcart-fe/`.
- Format `nexcart-fe/` files per `nexcart-fe/.prettierrc` (single quotes, no semicolons, no trailing commas).

## Impact map

Entry: `nexcart-fe/src/app/layout.tsx`, `nexcart-fe/src/app/globals.css`, `nexcart-fe/src/app/(buyer)/layout.tsx`, `nexcart-fe/src/app/(buyer)/(home)/home-client.tsx`, `nexcart-admin/src/app/layout.tsx`, `nexcart-admin/src/lib/themeConfig.ts`, `nexcart-admin/src/components/layout/AdminLayout.tsx`
Flow:
- `nexcart-fe/` (`middleware.ts` -> `(buyer)/layout.tsx` -> `BuyerHeader`/`MenuBar`/`Footer` -> `(home)/home-client.tsx`, `product/*`, `cart/page.tsx`) -> `features/*.service.ts` -> `nexcart-be/` APIs
- `nexcart-admin/` (`middleware.ts` -> `AntdRegistry` + `themeConfig.ts` -> `AdminLayout.tsx` -> `(dashboard)/catalog/products/page.tsx`, etc.) -> `nexcart-be/` APIs
State changes: Client-only cart/UI stores; routes `/seller/*`, `/feed`, and `/users/sellers` removed.
External effects: Google Fonts (`Saira Condensed`, `Albert Sans`, `JetBrains Mono`) loaded via `next/font/google`.
Change candidates: `nexcart-fe/src/**`, `nexcart-admin/src/**`.
Verification: `cd nexcart-fe && npm run lint && npm run build`, `cd nexcart-admin && npm run lint && npm run build`, `sloplint.mjs`, `git diff --check`.
Verified at: d21c8fc152f083893451e67b61e02b4fba046d66

## Tasks

### Task 1 — Prune multi-seller & social video routes and align FE/Admin API contracts

Files:
- Remove routes/components: `nexcart-fe/src/app/seller/**`, `nexcart-fe/src/app/api/seller/**`, `nexcart-fe/src/components/layout/header/seller-header.tsx`, `nexcart-fe/src/app/(buyer)/feed/**`, `nexcart-fe/src/components/social/**`, `nexcart-fe/src/hooks/use-video-upload.ts`, `nexcart-admin/src/app/(dashboard)/users/sellers/**`
- `nexcart-fe/src/hooks/index.ts`, `nexcart-fe/src/middleware.ts`, `nexcart-fe/src/components/shared/custom-table.tsx`
- `nexcart-fe/src/features/product/product.service.ts`, `nexcart-fe/src/features/shop/shop.service.ts`
- `nexcart-fe/src/features/notification/notification.service.ts`, `nexcart-fe/src/features/notification/useNotifications.ts`, `nexcart-fe/src/components/feedback/notification/notification.tsx`
- `nexcart-fe/src/features/order/order.service.ts`
- `nexcart-admin/src/components/layout/AdminLayout.tsx`, `nexcart-admin/src/app/(dashboard)/catalog/products/page.tsx`

Interfaces: Preserves buyer auth, cart, checkout, user profile/orders, and AI chat wiring while severing deleted `/seller/*` and `/feed` dependencies cleanly.
Change: Inline standalone form payload types in `product.service.ts` and `shop.service.ts`, remove `/seller` and `/feed` routes/exports/middleware matchers, remove `Sellers` from Admin sidebar + route tree, fix Notification FE `PATCH` & `'server:new_notification'`, extend `PlaceOrderPayload` with `buyerAddressId`/`shippingMethod`/`shippingFee`/`note`, and point Admin Products page to `/catalog/products`.
Verify: `grep -rnE "'/seller|'/feed|@/app/seller" nexcart-fe/src` returns empty and `cd nexcart-fe && npx tsc --noEmit && cd ../nexcart-admin && npx tsc --noEmit` passes.
Progress: done
Result: Pruned seller and social feed routes/components (`git rm -r`), inlined standalone payload types in `product.service.ts` and `shop.service.ts`, added `patch` to `api-client.ts` and aligned notifications/orders/Admin `/catalog/products`, verified `grep` empty and `tsc --noEmit` passing in both FE and Admin.

### Task 2 — Install Hallmark Sport tokens, fonts, and control styles in FE and Admin

Files:
- `nexcart-fe/src/app/tokens.css`, `nexcart-fe/src/app/base.css`, `nexcart-fe/src/app/globals.css`, `nexcart-fe/src/app/layout.tsx`
- `nexcart-fe/src/components/ui/button.tsx`, `nexcart-fe/src/components/ui/card.tsx`, `nexcart-fe/src/components/ui/input.tsx`, `nexcart-fe/src/components/ui/badge.tsx`
- `nexcart-admin/src/app/layout.tsx`, `nexcart-admin/src/app/globals.css`, `nexcart-admin/src/lib/themeConfig.ts`, `nexcart-admin/src/components/layout/AdminLayout.tsx`

Interfaces: Exports Sport CSS variables and Ant Design `themeConfig` consumed by Task 3 pages and all existing UI primitives.
Change: Load `Saira Condensed` (800), `Albert Sans` (400/500/600), and `JetBrains Mono` (400/500) in FE layout; add Hallmark `Sport` `tokens.css` & `base.css` to `globals.css` mapping shadcn variables cleanly; replace `transition-all` and rounded-pill defaults with `4px` crisp Sport styling and zero shadows; restyle Admin Ant Design `ThemeConfig` and `AdminLayout` logo/sider to Sport blue-black + Volt fills.
Verify: `cd nexcart-fe && npx tsc --noEmit` and `cd nexcart-admin && npx tsc --noEmit` pass cleanly.
Progress: done
Result: Added Hallmark Sport tokens (`tokens.css` with stamp, `base.css`, `globals.css`), Google Fonts (`Saira Condensed`, `Albert Sans`, `JetBrains Mono`), light-locked `ThemeProvider`, flat `4px` controls without `transition-all`, and Sport `themeConfig.ts`/`AdminLayout.tsx` in Admin; verified `tsc --noEmit` and `sloplint.mjs --tier floor` (`0 FAIL, 0 WARN`).

### Task 3 — Redesign FE Storefront Chrome, Home, Catalog, Product Card, and Cart in Sport style

Files:
- `nexcart-fe/src/components/layout/header/buyer-header/buyer-header.tsx`, `nexcart-fe/src/components/layout/header/buyer-header/menu-bar.tsx`
- `nexcart-fe/src/components/layout/footer/footer.tsx`
- `nexcart-fe/src/app/(buyer)/layout.tsx`, `nexcart-fe/src/app/(buyer)/(home)/home-client.tsx`
- `nexcart-fe/src/components/features/product/product-card.tsx`
- `nexcart-fe/src/app/(buyer)/product/product-list-client.tsx`, `nexcart-fe/src/app/(buyer)/product/[slug]/product-detail-client.tsx`, `nexcart-fe/src/app/(buyer)/cart/page.tsx`

Interfaces: Consumes existing React Query hooks (`useCategoriesQuery`, `useProductsQuery`, `useProductDetailsQuery`), `useNavigation`, `useCart`, `AiChatWidget`, and `Notification`.
Change: Redesign header/menu/footer in Sport bar-ruled layout (removing indigo/purple gradients, `transition-all`, and broken `/about`/`/careers` links); rebuild `HomeClient` for the single-shop badminton storefront (Volt CTA hero + 3-cell badminton spec strip + real categories + ruled policy grid + product showcase without eyebrow bars, Card-in-Card wrappers, or mock Flash Sales countdown); restyle `ProductCard`, product listing/detail, and `CartPage` with Sport surfaces, tabular `JetBrains Mono` figures/SKUs, and `4px` controls.
Verify: Visual structure complies with `DESIGN.md` (`overflow-x: clip`, no `transition-all`, no eyebrows) and `cd nexcart-fe && npm run lint && npm run build` passes.
Progress: done
Result: Redesigned BuyerHeader, MenuBar, Footer, HomeClient, ProductCard, ProductListClient, ProductDetailClient, and CartPage in Hallmark Sport grammar (`sloplint.mjs --tier floor` 0 FAIL / 0 WARN across 12 files; removed Flash Sales mock countdown, Card-in-Card wrappers, eyebrow bars, grouped seller table rows, and broken footer links; added `/images/hero-racket.jpg` and `/images/shoes-gear.jpg`).

### Task 4 — Run full FE & Admin build verification, Hallmark lint, and wiki note sync

Files:
- `nexcart-fe/**`, `nexcart-admin/**`, affected `docs/llm/domains/*.md` (`social.md`, `store.md`, `catalog.md`, `notification.md`, `sales.md`)

Interfaces: Final verification across both web apps and `docs/llm/`.
Change: Run `npm run lint && npm run build` in `nexcart-fe/` and `nexcart-admin/`, run `sloplint.mjs` static gates on `nexcart-fe/src/app/globals.css`, `tokens.css`, and `base.css`, sync `docs/llm/` FE/Admin notes via `document-wiki`, and run `validate-llm-wiki.mjs` + `git diff --check`.
Verify: Both `nexcart-fe` and `nexcart-admin` builds pass (`exit 0`), `validate-llm-wiki.mjs` passes with `0 errors`, and `git diff --check` exits `0`.
Progress: done
Result: `nexcart-fe` (`tsc --noEmit` + `next build` with placeholder public env vars, noting standalone `eslint` in `nexcart-fe` fails on pre-existing `eslint@10.0.0` vs `eslint-config-next` 15 `FlatCompat`), `nexcart-admin` (`tsc --noEmit && npm run lint && npm run build`), `sloplint.mjs --tier floor` (12 files: 0 FAIL/WARN), `validate-llm-wiki.mjs` (16 files, 44 requirements: 0 errors/warnings), and `git diff --check` all passed cleanly; `nexcart-be/` untouched.

## Files inspected, no change

- `nexcart-fe/components.json` — verified Tailwind v4 + shadcn/ui aliases (`new-york`, `src/app/globals.css`, `lucide`).
- `nexcart-fe/src/lib/http.ts` & `nexcart-admin/src/lib/api.ts` — verified API response unwrapping and auth cookie interceptors.
- `nexcart-fe/src/hooks/useNavigation.ts` — verified header navigation callbacks and search overlay wiring.

## Approval Gate

Status: approved

## Decision Log

None.
