# Nexcart Architecture Overview

Nexcart is a multi-application e-commerce platform composed of a NestJS + Prisma backend API, a Next.js buyer/seller storefront, a Next.js + Ant Design admin portal, and local MinIO object storage.

## Major entry points

| Application / Service | Entry point | Purpose & runtime |
| --- | --- | --- |
| Backend API (`nexcart-be/`) | `nexcart-be/src/main.ts`, `nexcart-be/src/app.module.ts` | NestJS 11 REST + WebSocket API (default port `3000`, Swagger at `/api/doc`), global `ValidationPipe`, `AllExceptionsFilter`, `RolesGuard`, `LoggingInterceptor`, `ResponseInterceptor`, `ParseQueryMiddleware`, and `ScheduleModule`. |
| Storefront & Seller Portal (`nexcart-fe/`) | `nexcart-fe/src/middleware.ts`, `nexcart-fe/src/app/` | Next.js 15 App Router web app for buyers, public pages, user accounts, and seller management; `clerkMiddleware` protects `/user(.*)`, `/seller(.*)`, and `/checkout(.*)`. |
| Admin Portal (`nexcart-admin/`) | `nexcart-admin/src/middleware.ts`, `nexcart-admin/src/app/` | Next.js 16 + Ant Design dashboard (port `3002`); Edge middleware requires an `admin_token` cookie with `role === 'ADMIN'` and valid `exp` for all non-public routes. |
| Object Storage (`docker-compose.yml`) | `docker-compose.yml` | Local MinIO service (`9000`/`9001`) with an init container creating the public-read `nexcart-public` bucket, exposed via `nexcart-be` `/storage`. |

## Domains

| Domain | Scope (verified from current source) | Primary entry points |
| --- | --- | --- |
| IAM & Users | User accounts, roles, addresses, and Clerk webhook synchronization | `nexcart-be`: `/users`, `/addresses`, `/webhooks/clerk`; `nexcart-fe`: `/sign-in`, `/sign-up`, `/sso-callback`, `/user/*`; `nexcart-admin`: `/login`, `/users/customers`, `/users/sellers`, `/system/staff` |
| Catalog | Products, variants, categories, and brands | `nexcart-be`: `/catalog/products`, `/categories`, `/brands`; `nexcart-fe`: `/`, `/product/*`, `/category/*`, `/search`, `/seller/products/*`; `nexcart-admin`: `/catalog/*` |
| Store (Shops) | Seller shop profiles and shop listings | `nexcart-be`: `/shops`; `nexcart-fe`: `/shop/[id]`, `/seller/store/*`, `/seller/analytics` |
| Inventory | Stock items and stock transactions | `nexcart-be`: `/inventory` |
| Sales (Cart & Orders) | Shopping cart, checkout, and order lifecycle | `nexcart-be`: `/cart`, `/orders`; `nexcart-fe`: `/cart`, `/checkout/*`, `/user/orders`, `/seller/orders/*`; `nexcart-admin`: `/orders` |
| Payment | Payment processing and payment transactions | `nexcart-be`: `/payments` |
| Promotion | Coupon schema models exist in Prisma (`Coupon`, `CouponUser`, `CouponProduct`); `PromotionModule` currently registers no controllers or CQRS handlers | `nexcart-fe`: `/seller/promotion` (backend controller not present in `PromotionModule`) |
| Social | Social feed, video reviews, comments, and reactions | `nexcart-be`: `/social`; `nexcart-fe`: `/feed`, `/seller/comments` |
| Chat | Buyer–seller conversations and real-time messaging | `nexcart-be`: `/chat`, `ChatGateway` (WebSocket); `nexcart-fe`: `/seller/chat` |
| Notification | User notifications and real-time push gateway | `nexcart-be`: `/notifications`, `NotificationGateway` (WebSocket) |
| AI & Recommendations | AI assistant endpoints and vector-based product recommendations (`ProductEmbedding`) | `nexcart-be`: `/ai`, `/recommendations` |
| Common / Storage | Shared auth/role guards, exception filter, and S3/MinIO storage endpoints | `nexcart-be`: `/storage`; `docker-compose.yml` |

## Cross-domain dependencies

Verified from NestJS module imports in `nexcart-be/src/`:

- `CommonModule` imports and re-exports `IamModule` and `ConfigModule`, and provides `AuthGuard`, `RolesGuard`, `AllExceptionsFilter`, and `StorageService`.
- `SalesModule` imports `CatalogModule`, `InventoryModule`, and `CommonModule`.
- `CatalogModule` and `InventoryModule` import `CommonModule`.
- `StoreModule` and `ChatModule` import `IamModule`.
- `SocialModule` and `NotificationModule` import both `IamModule` and `CommonModule`.
- `AiModule`, `PaymentModule`, `PromotionModule`, `IamModule`, `ChatModule`, and `NotificationModule` import `PrismaModule` (`nexcart-be/prisma/schema.prisma` defines the shared relational schema).

## Sources

- `docker-compose.yml`
- `nexcart-be/package.json`
- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/app.module.ts`
- `nexcart-be/src/main.ts`
- `nexcart-be/src/common/common.module.ts`
- `nexcart-be/src/common/controllers/storage.controller.ts`
- `nexcart-be/src/modules/ai/ai.controller.ts`
- `nexcart-be/src/modules/ai/ai.module.ts`
- `nexcart-be/src/modules/catalog/brand.controller.ts`
- `nexcart-be/src/modules/catalog/catalog.controller.ts`
- `nexcart-be/src/modules/catalog/catalog.module.ts`
- `nexcart-be/src/modules/catalog/category.controller.ts`
- `nexcart-be/src/modules/chat/chat.controller.ts`
- `nexcart-be/src/modules/chat/chat.module.ts`
- `nexcart-be/src/modules/chat/infrastructure/gateways/chat.gateway.ts`
- `nexcart-be/src/modules/iam/address.controller.ts`
- `nexcart-be/src/modules/iam/iam.module.ts`
- `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`
- `nexcart-be/src/modules/iam/user-controller/user.controller.ts`
- `nexcart-be/src/modules/inventory/inventory.controller.ts`
- `nexcart-be/src/modules/inventory/inventory.module.ts`
- `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`
- `nexcart-be/src/modules/notification/notification.controller.ts`
- `nexcart-be/src/modules/notification/notification.module.ts`
- `nexcart-be/src/modules/payment/payment.controller.ts`
- `nexcart-be/src/modules/payment/payment.module.ts`
- `nexcart-be/src/modules/promotion/promotion.module.ts`
- `nexcart-be/src/modules/recommendation/recommendation.controller.ts`
- `nexcart-be/src/modules/recommendation/recommendation.module.ts`
- `nexcart-be/src/modules/sales/cart.controller.ts`
- `nexcart-be/src/modules/sales/order.controller.ts`
- `nexcart-be/src/modules/sales/sales.module.ts`
- `nexcart-be/src/modules/social/social.controller.ts`
- `nexcart-be/src/modules/social/social.module.ts`
- `nexcart-be/src/modules/store/store.controller.ts`
- `nexcart-be/src/modules/store/store.module.ts`
- `nexcart-fe/package.json`
- `nexcart-fe/src/middleware.ts`
- `nexcart-admin/package.json`
- `nexcart-admin/src/middleware.ts`

## Related

- [Wiki Index](../INDEX.md)
