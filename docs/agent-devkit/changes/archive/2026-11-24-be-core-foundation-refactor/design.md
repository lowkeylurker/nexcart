# BE Core Foundation Refactor (Phase 1 of 3)

This design covers **Phase 1 (Core Foundation)** of the three-phase `nexcart-be/` architecture refactor (Phase 2: Transactional Core `Sales`/`Inventory`/`Payment`; Phase 3: Module Simplification & Test Expansion).

## Goal

Establish a single, consistent authentication, identity-resolution, HTTP response envelope, and domain-exception boundary across `nexcart-be/` so every protected controller and WebSocket gateway resolves caller identities (`clerkId`, internal `userId`, `buyerId`, `sellerId`, `role`) accurately and returns uniform JSON envelopes compatible with `nexcart-fe/`.

## Scope

In scope:
- Register `ClerkAuthGuard` globally as `APP_GUARD` ahead of `RolesGuard` in `nexcart-be/src/app.module.ts`, consolidating `@PublicRoute()` into the single `@Public()` decorator (`nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`) and removing the duplicate `nexcart-be/src/common/decorators/public-route.decorator.ts`.
- Mark genuinely public endpoints with `@Public()`:
  - `GET /catalog/products`, `GET /catalog/products/:slug`, `GET /categories`, `GET /categories/:slug`, `GET /brands`
  - `GET /shops/public/:sellerId`, `GET /users/seller/:seller_id`
  - `GET /inventory/:sku`
  - `GET /social/feed`, `GET /social/comments/:targetId`
  - `POST /ai/chat`, `GET /ai/status`, `GET /recommendations/similar/:productId`, `POST /recommendations/for-you`, `GET /recommendations/best-sellers`
  - `POST /webhooks/clerk`, `POST /payments/webhook/:provider`
- Protect `StorageController` (`POST /storage/presigned-url`, `DELETE /storage/file`), `UserController`, `CartController`, and `NotificationController` under the global `ClerkAuthGuard` (removing redundant per-method `@UseGuards(ClerkAuthGuard)` or keeping `@UseGuards(RolesGuard)` unnecessary since `RolesGuard` is already global).
- Unify identity resolution in `ClerkAuthGuard` and `WsAuthGuard` so both attach an authoritative `AuthenticatedUser` object containing `clerkId`, `userId` (internal UUID from `users.id`), `sub` (alias of `userId` for internal-ID callers, or explicit `clerkId` where Clerk ID is required — see `## Interfaces`), `email`, `role`, and resolved `buyerId` / `sellerId` when present; fix `UserRepository.save()` (`nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`) to persist `user.getClerkId()` instead of `user.getId()`; fix `RolesGuard` to look up users by `clerkId` (or reuse resolved user/role from `ClerkAuthGuard`).
- Update controllers/handlers that currently mix `user.sub` vs `user.clerkId` (`UserController`, `CartController`, `OrderController`, `StoreController`, `ChatController`, `NotificationController`, `ProductController`).
- Update `ResponseInterceptor` (`nexcart-be/src/common/interceptors/response.interceptor.ts`) so raw object/array/DTO returns are wrapped in `{ status, message: null, data: <payload>, timestamp, path }` while explicit `{ message, data }` returns preserve `message` and `data`.
- Update `AllExceptionsFilter` or domain exception mapping in `UserApplicationService` / `Cart` / `Catalog` / `Inventory` / `Payment` so known domain validation/not-found/conflict errors throw Nest `HttpException` subclasses instead of falling through as `500 Internal server error`.
- Update `nexcart-fe/src/hooks/use-minio-upload.ts` and `nexcart-fe/src/hooks/use-video-upload.ts` to include the Clerk Bearer token and unwrap `response.data?.data ?? response.data`.

Out of scope (deferred to Phase 2 and Phase 3):
- Completing `PrismaOrderRepository.create`, stock compensation in `PlaceOrderHandler`, and `PaymentCompletedEvent` publishing (Phase 2).
- Removing/simplifying formal mappers (`ProductMapper`), moving Prisma queries out of `ChatController`, or implementing `PromotionModule` / `nexcart-admin` auth endpoints (Phase 3).

## Behavior

1. **Global Auth-First Guard Pipeline**: Every HTTP request passes `ClerkAuthGuard` (registered first in `APP_GUARD`) before `RolesGuard`. Routes decorated with `@Public()` allow unauthenticated access; if a Bearer token is nevertheless supplied on a `@Public()` route (for example `GET /social/feed` or `GET /social/comments/:targetId`), `ClerkAuthGuard` attempts best-effort verification and attaches `request.user` when valid, or continues with `request.user = undefined` without throwing if missing/invalid.
2. **Consistent Identity Hydration & Persistence**:
   - `SyncUserHandler` + `UserRepository.save()` stores `clerkId: user.getClerkId()` and looks up/upserts by `clerkId` (or `id` when present), never writing an empty string `clerkId`.
   - `ClerkAuthGuard` and `WsAuthGuard` verify the Clerk JWT, resolve the internal `User` row by `clerkId` (including `buyer?.id` and `seller?.id`), and attach `AuthenticatedUser` (`{ clerkId, userId, sub, buyerId, sellerId, email, role }`) to `request.user` / `client.data.user`.
   - `RolesGuard` checks `requiredRoles` against the database-backed role on `request.user.role` (fetched via `findByClerkId(user.clerkId)` or loaded during guard hydration), throwing `ForbiddenException` when unauthenticated, user record missing, or role mismatched.
   - `UserController`, `CartController`, `OrderController`, `NotificationController`, `ChatController`, `StoreController`, and `ProductController` consume explicit `user.userId`, `user.clerkId`, `user.buyerId`, or `user.sellerId` consistently with each downstream query/FK.
3. **Uniform HTTP Envelope**: `ResponseInterceptor` wraps every non-empty controller return value into `{ status, message, data, timestamp, path }`:
   - If the returned object has a `'data'` own property or only a `'message'` string property (and optional `'success'`), it preserves `message: data.message ?? null` and `data: data.data`.
   - Otherwise, it treats the returned value as the payload (`message: null, data: returnedValue`).
4. **Accurate Exception Statuses**: Domain/application error paths in `UserApplicationService` (e.g., `UserNotFoundException`, `'Name cannot be empty'`, `'Seller profile not found'`), `UpdateCartItemHandler` (missing SKU), and `AllExceptionsFilter` map domain errors to appropriate `4xx` `HttpException` responses rather than `500`.

## Edge cases

- **Public route with invalid/expired optional Bearer token** (e.g., `GET /social/feed` from a stale client): `ClerkAuthGuard` treats `@Public()` verification errors as anonymous (`request.user = undefined`) and allows the request to proceed instead of failing with `401`.
- **Authenticated Clerk user not yet synced to Postgres** (e.g., webhook delayed): `ClerkAuthGuard` still authenticates the Clerk JWT (`userId: undefined`, `role` from Clerk `publicMetadata` fallback), while `RolesGuard` (on `@Roles(...)` routes) rejects with `ForbiddenException('User not found')` and user-DB-dependent handlers throw `404 NotFoundException` / `400 BadRequestException` clearly instead of `500`.
- **Seller endpoints with `Seller.id` vs `User.clerkId`**: `StoreController` (`listShops`, `createShop`) and `ProductController` (`createProduct`) use `user.sellerId` (UUID FK to `Seller.id`), throwing `ForbiddenException('Seller profile not found')` when `user.sellerId` is absent.
- **`204 No Content` / `void` controller return** (e.g., `DELETE /storage/file`): `ResponseInterceptor` skips/returns safely when `response.statusCode === 204` or `data === undefined` without throwing or writing a JSON body after `204`.
- **Frontend direct upload hooks**: `useMinioUpload` and `useVideoUpload` send `Authorization: Bearer <token>` from `useAuth().getToken()` and unwrap `presignedResponse.data?.data ?? presignedResponse.data`.

## Interfaces

- `AuthenticatedUser` (shared in `nexcart-be/src/common/interfaces/authenticated-user.interface.ts`, replacing conflicting `JwtPayload` / `ClerkUser` duplicates):
  ```ts
  export interface AuthenticatedUser {
    clerkId: string
    userId: string | null // internal User.id UUID
    sub: string | null    // alias of userId for backward compatibility
    email: string
    role: Role
    buyerId?: string | null
    sellerId?: string | null
  }
  ```
- `@Public()` (`nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`, re-exported from `~/common/decorators` if helpful): single metadata decorator (`IS_PUBLIC_KEY = 'isPublic'`); `@PublicRoute()` removed.
- `ResponseInterceptor`: returns `ApiResponse<T>` (`{ status, message, data, timestamp, path }`), or passes through `undefined` on `204 No Content`.

## Verification

- Backend (`nexcart-be/`):
  - `npx prisma generate && npm run lint && npm run build` (requires installed `node_modules`)
  - Unit tests (`npm run test`) covering `ClerkAuthGuard` (`@Public()`, missing token, valid token, optional token on public route), `RolesGuard` (`clerkId` lookup, role mismatch), `ResponseInterceptor` (both `{ message, data }` and raw DTO/array + `204`), and `UserRepository.save()` (`clerkId` persistence).
- Frontend (`nexcart-fe/`):
  - `npm run lint && npm run build` (requires installed `node_modules`) verifying `use-minio-upload.ts` and `use-video-upload.ts` compile cleanly.
- Wiki & diff:
  - `node "<document-wiki-dir>/scripts/validate-llm-wiki.mjs" "<repo-root>"` passes with `0 errors`.
  - `git diff --check` exits `0`.

## Related context

- [Architecture Overview](../../../../../docs/llm/architecture/overview.md)
- [IAM & Users](../../../../../docs/llm/domains/iam.md)
- [Media & Object Storage](../../../../../docs/llm/integrations/storage.md)
- [Catalog](../../../../../docs/llm/domains/catalog.md)
- [Store (Shops)](../../../../../docs/llm/domains/store.md)
- [Sales (Cart & Orders)](../../../../../docs/llm/domains/sales.md)
- [Chat](../../../../../docs/llm/domains/chat.md)
- [Notification](../../../../../docs/llm/domains/notification.md)
- [Social](../../../../../docs/llm/domains/social.md)
- [AI & Recommendations](../../../../../docs/llm/integrations/ai-recommendations.md)
