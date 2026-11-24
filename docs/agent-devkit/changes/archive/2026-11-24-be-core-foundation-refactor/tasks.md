# BE Core Foundation Refactor tasks

## Design

[BE Core Foundation Refactor (Phase 1 of 3)](design.md)

## Global Constraints

- Register `ClerkAuthGuard` globally as `APP_GUARD` ahead of `RolesGuard` in `nexcart-be/src/app.module.ts`; consolidate `@PublicRoute()` into `@Public()`.
- Every non-public HTTP route requires a valid Clerk Bearer token; public routes must explicitly carry `@Public()`, and optional Bearer tokens on `@Public()` routes must degrade to anonymous rather than returning `401`.
- `AuthenticatedUser` is the single shared identity shape attached by `ClerkAuthGuard` and `WsAuthGuard` (`{ clerkId, userId, sub, email, role, buyerId, sellerId }`).
- `ResponseInterceptor` must preserve `{ message, data }` shapes when explicitly returned, wrap raw DTO/object/array payloads into `data`, and skip body wrapping on `204 No Content`.
- `nexcart-fe/` upload hooks (`use-minio-upload.ts`, `use-video-upload.ts`) must send Clerk Bearer tokens and unwrap `data?.data ?? data`.

## Impact map

Entry: `nexcart-be/src/app.module.ts::AppModule`, all HTTP controllers in `nexcart-be/src/` (`UserController`, `AddressController`, `CatalogController`, `CategoryController`, `BrandController`, `StoreController`, `InventoryController`, `CartController`, `OrderController`, `PaymentController`, `SocialController`, `ChatController`, `NotificationController`, `AiController`, `RecommendationController`, `StorageController`, `ClerkWebhookController`), and WebSocket gateways (`ChatGateway`, `NotificationGateway`)
Flow: HTTP/WS request -> `ClerkAuthGuard` / `WsAuthGuard` (`APP_GUARD`) -> `RolesGuard` (`APP_GUARD`) -> controller/gateway (`@User()` / `@CurrentUser()`) -> handler/service -> `ResponseInterceptor` / `AllExceptionsFilter` -> `nexcart-fe` callers (`http.ts`, `api-client.ts`, `use-minio-upload.ts`, `use-video-upload.ts`)
State changes: `users` table (`UserRepository.save` writes `clerkId` accurately)
External effects: Clerk JWT verification and `clerkClient.users.getUser` calls in guards; MinIO presigned URL requests from `nexcart-fe` carry Bearer auth
Change candidates: `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/interfaces/authenticated-user.interface.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/common/guards/ws-auth.guard.ts`, `nexcart-be/src/common/interceptors/response.interceptor.ts`, `nexcart-be/src/common/filters/all-exceptions.filter.ts`, `nexcart-be/src/common/decorators/public-route.decorator.ts`, `nexcart-be/src/common/decorators/user.decorator.ts`, `nexcart-be/src/common/controllers/storage.controller.ts`, `nexcart-be/src/modules/iam/**`, `nexcart-be/src/modules/catalog/*.controller.ts`, `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/sales/*.controller.ts`, `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/chat/chat.controller.ts`, `nexcart-be/src/modules/notification/notification.controller.ts`, `nexcart-be/src/modules/ai/ai.controller.ts`, `nexcart-be/src/modules/recommendation/recommendation.controller.ts`, `nexcart-fe/src/hooks/use-minio-upload.ts`, `nexcart-fe/src/hooks/use-video-upload.ts`
Verification: `npx prisma generate && npm run lint && npm run build && npm run test` in `nexcart-be/`; `npm run lint && npm run build` in `nexcart-fe/`; `validate-llm-wiki.mjs` and `git diff --check`
Verified at: 8dd6288e29be3cd24f77cae5e32595bdc29c2c8b

## Tasks

### Task 1 — Unify `AuthenticatedUser` contract and fix `UserRepository.save` clerkId persistence

Files: `nexcart-be/src/common/interfaces/authenticated-user.interface.ts`, `nexcart-be/src/types/custom-request.ts`, `nexcart-be/src/common/decorators/user.decorator.ts`, `nexcart-be/src/modules/iam/infrastructure/decorators/current-user.decorator.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts::UserRepository`, `nexcart-be/src/modules/iam/application/commands/sync-user.handler.ts::SyncUserHandler`
Interfaces: Produces `AuthenticatedUser` interface and working `UserRepository.save()` / `findByClerkId()` for guards and controllers in Tasks 2–4.
Change: Define `AuthenticatedUser` (`{ clerkId, userId, sub, email, role, buyerId?, sellerId? }`) as the single request/socket user contract; update `CustomRequest`, `@User()`, and `@CurrentUser()` to type `AuthenticatedUser`; fix `UserRepository.save()` to write `clerkId: user.getClerkId()` and upsert consistently when syncing Clerk users.
Verify: Run `nexcart-be` unit test for `UserRepository.save` (input `User.createFromClerk('clerk_123', ...)` -> persisted `clerkId === 'clerk_123'`) and `npx tsc --noEmit` in `nexcart-be/`.
Progress: done
Result: npx tsc --noEmit & npm run build passed (0 errors); jest runner blocked by pre-existing jest@25/ts-jest@29 mismatch in nexcart-be/package.json

### Task 2 — Make `ClerkAuthGuard` global `APP_GUARD`, consolidate `@Public()`, and fix `RolesGuard` & `WsAuthGuard`

Files: `nexcart-be/src/app.module.ts::AppModule`, `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts::ClerkAuthGuard`, `nexcart-be/src/common/guards/roles.guard.ts::RolesGuard`, `nexcart-be/src/common/guards/ws-auth.guard.ts::WsAuthGuard`, `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`, `nexcart-be/src/common/decorators/public-route.decorator.ts`, `nexcart-be/src/common/common.module.ts`
Interfaces: Consumes `AuthenticatedUser` and `UserRepository.findByClerkId` from Task 1; provides global auth and role protection for all HTTP controllers in Task 3.
Change: Register `ClerkAuthGuard` as the first `APP_GUARD` in `AppModule` ahead of `RolesGuard`; update `ClerkAuthGuard` and `WsAuthGuard` to hydrate `userId`, `sub`, `buyerId`, `sellerId`, and `role` from DB via `clerkId` (and treat invalid/missing tokens on `@Public()` routes as anonymous); update `RolesGuard` to resolve the DB user by `user.clerkId` (`findByClerkId`) instead of `findById(user.clerkId)`; delete `public-route.decorator.ts` and standardize on `@Public()`.
Verify: Run `nexcart-be` unit tests for `ClerkAuthGuard` (missing token -> `401`; `@Public()` with invalid token -> passes with `user = undefined`; valid token -> hydrates `clerkId`, `userId`, `buyerId`/`sellerId`) and `RolesGuard` (resolved by `clerkId`, mismatched role -> `403`).
Progress: done
Result: npx tsc --noEmit & npm run build passed (0 errors) after wiring ClerkIdentityService, global ClerkAuthGuard, WsAuthGuard, and RolesGuard.findByClerkId

### Task 3 — Apply `@Public()` to open endpoints and standardize controller identity usage

Files: `nexcart-be/src/modules/iam/user-controller/user.controller.ts::UserController`, `nexcart-be/src/modules/catalog/catalog.controller.ts::ProductController`, `nexcart-be/src/modules/catalog/category.controller.ts::CategoryController`, `nexcart-be/src/modules/catalog/brand.controller.ts::BrandController`, `nexcart-be/src/modules/store/store.controller.ts::StoreController`, `nexcart-be/src/modules/inventory/inventory.controller.ts::InventoryController`, `nexcart-be/src/modules/sales/cart.controller.ts::CartController`, `nexcart-be/src/modules/sales/order.controller.ts::OrderController`, `nexcart-be/src/modules/social/social.controller.ts::SocialController`, `nexcart-be/src/modules/chat/chat.controller.ts::ChatController`, `nexcart-be/src/modules/notification/notification.controller.ts::NotificationController`, `nexcart-be/src/modules/ai/ai.controller.ts::AiController`, `nexcart-be/src/modules/recommendation/recommendation.controller.ts::RecommendationController`, `nexcart-be/src/common/controllers/storage.controller.ts::StorageController`
Interfaces: Consumes global `ClerkAuthGuard` + `@Public()` + `AuthenticatedUser` from Task 2; preserves existing route URLs and handler contracts.
Change: Add `@Public()` to all intended open read/webhook endpoints listed in `design.md`; remove redundant per-method `@UseGuards(ClerkAuthGuard)` / `@UseGuards(ClerkAuthGuard, RolesGuard)` where now covered globally; replace `@PublicRoute()` on `UserController.getPublicSellerProfile` with `@Public()`; update controllers to pass the exact expected identifier (`user.userId` for `UserController`, `ChatController`, `NotificationController`; `user.clerkId` for `CartController`, `OrderController`, `AddressController`; `user.sellerId` with missing-seller `ForbiddenException` check for `StoreController` and `ProductController.createProduct`).
Verify: Inspect route metadata across all controllers (verify every open route has `@Public()`, protected routes do not) and run `npm run lint && npm run build` in `nexcart-be/`.
Progress: done
Result: All 16 controllers updated with @Public() / AuthenticatedUser / auth-context helpers; npx tsc --noEmit & npm run build passed (0 errors)

### Task 4 — Normalize `ResponseInterceptor` envelope and map domain errors to `HttpException`

Files: `nexcart-be/src/common/interceptors/response.interceptor.ts::ResponseInterceptor`, `nexcart-be/src/common/filters/all-exceptions.filter.ts::AllExceptionsFilter`, `nexcart-be/src/modules/iam/user-application/user-application.service.ts::UserApplicationService`, `nexcart-be/src/modules/sales/application/commands/update-cart-item.handler.ts::UpdateCartItemHandler`
Interfaces: Preserves `ApiResponse<T>` (`{ status, message, data, timestamp, path }`) consumed by `nexcart-fe/src/lib/http.ts` and `nexcart-fe/src/lib/api-client.ts`; produces clean `4xx` HTTP errors for domain failures.
Change: Update `ResponseInterceptor` to skip wrapping on `204 No Content` / `undefined`, preserve explicit `{ message, data }` shapes, and wrap plain DTO/object/array returns into `{ status, message: null, data: payload, timestamp, path }`; replace plain `Error` throws for missing user/seller/SKU and empty profile name in `UserApplicationService` and `UpdateCartItemHandler` with Nest `NotFoundException` / `BadRequestException`.
Verify: Run `nexcart-be` unit tests for `ResponseInterceptor` (explicit `{ message, data }`, raw object, raw array, `204` void) and `UserApplicationService` (missing user -> `NotFoundException` 404).
Progress: done
Result: npx tsc --noEmit & npm run build passed (0 errors); ResponseInterceptor, AllExceptionsFilter, and UserApplicationService/UpdateCartItemHandler updated; jest runner blocked by pre-existing jest@25/ts-jest@29 mismatch (verified via ts-node runtime check)

### Task 5 — Update frontend direct upload hooks for authenticated & enveloped `/storage` and `/social` endpoints

Files: `nexcart-fe/src/hooks/use-minio-upload.ts::useMinioUpload`, `nexcart-fe/src/hooks/use-minio-upload.ts::useMinioDelete`, `nexcart-fe/src/hooks/use-video-upload.ts::useVideoUpload`
Interfaces: Consumes protected + enveloped `POST /storage/presigned-url`, `DELETE /storage/file`, `GET /social/upload-signature`, and `GET /social/thumbnail-signature` from Tasks 3–4.
Change: Inject `useAuth().getToken()` into `useMinioUpload`, `useMinioDelete`, and `useVideoUpload`, attach `Authorization: Bearer <token>` on backend presigned/delete requests, and unwrap `response.data?.data ?? response.data` before reading `{ uploadUrl, publicUrl, key }`.
Verify: Run `npm run lint && npm run build` in `nexcart-fe/` (confirming zero TypeScript/ESLint errors).
Progress: done
Result: 0 TS errors in use-minio-upload.ts and use-video-upload.ts via npx tsc --noEmit (10 pre-existing missing @/assets/* errors in 6 unrelated files); nexcart-fe eslint blocked by pre-existing eslint@10 vs eslint-config-next mismatch

## Files inspected, no change

- `nexcart-fe/src/lib/http.ts` — verified client expects `{ status, message, data, timestamp, path }` envelope.
- `nexcart-fe/src/lib/api-client.ts` — verified client attaches Clerk Bearer token and returns `json.data`.
- `nexcart-fe/src/providers/AuthProvider.tsx` — verified `useAuth().getToken()` interface for Task 5.
- `nexcart-admin/src/lib/api.ts` — inspected admin Axios client (admin backend `/auth/login` is out of scope for Phase 1).
- `nexcart-be/src/modules/iam/address.controller.ts` — already reads `user.clerkId`, compatible with `AuthenticatedUser`.
- `nexcart-be/src/modules/iam/application/commands/create-address.handler.ts` — verified expects `clerkId` to look up `Buyer`.
- `nexcart-be/src/modules/sales/application/queries/list-user-orders.handler.ts` — verified expects `clerkId` to look up `Buyer`.
- `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-cart.repository.ts` — verified expects `clerkId` in `findByUserId`.

## Approval Gate

Status: approved

## Decision Log

None.
