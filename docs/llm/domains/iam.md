# IAM & Users

Covers authentication guards/middleware, Clerk user synchronization, user profiles/settings, and buyer delivery addresses across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/`.

## Requirements

### IAM-address-first-default

The system SHALL mark a buyer's first created address as default and unset existing default addresses whenever a new default address is created.

#### Scenario: first address becomes default

- GIVEN a buyer with zero existing addresses
- WHEN `POST /addresses/create` is called with `isDefault: false`
- THEN the created address is persisted with `isDefault: true`

#### Scenario: new default clears previous default

- GIVEN a buyer with an existing default address
- WHEN `POST /addresses/create` is called with `isDefault: true`
- THEN all existing addresses for that buyer are updated to `isDefault: false` before the new default address is created

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/address.service.ts`

### IAM-admin-clerk-guard

The system SHALL protect all non-public `nexcart-admin/` routes with Clerk middleware (`clerkMiddleware` leaving `/login(.*)` public) and enforce `role === 'ADMIN'` via `AdminLayout` against `GET /users/profile`.

#### Scenario: non-admin user blocked in AdminLayout

- GIVEN a Clerk-signed-in user whose PostgreSQL record has `role: 'BUYER'`
- WHEN `AdminLayout` fetches `/users/profile`
- THEN `AdminLayout` renders an access-denied `403` state with a Clerk sign-out button instead of dashboard pages

Evidence: `nexcart-admin/src/middleware.ts`, `nexcart-admin/src/components/layout/AdminLayout.tsx`, `nexcart-admin/src/app/login/page.tsx`

### IAM-buyer-address-list

The system SHALL expose `GET /addresses` for authenticated users (`BUYER`, `ADMIN`) returning the caller's delivery addresses ordered with default address first and newest first.

#### Scenario: authenticated buyer lists saved delivery addresses

- GIVEN an authenticated buyer with saved rows in `addresses`
- WHEN `GET /addresses` is called
- THEN `AddressController.listAddresses` delegates to `AddressService.listAddresses` and returns the buyer's addresses ordered by `isDefault desc, createdAt desc`

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/address.service.ts`

### IAM-clerk-auth-guard

The system SHALL enforce `ClerkAuthGuard` globally on all HTTP routes without `@Public()`, rejecting missing, invalid, or expired Bearer JWTs with `401 Unauthorized` while resolving `clerkId`, internal `userId`, `buyerId`, and `role` onto `request.user`.

#### Scenario: missing bearer token rejected on non-public route

- GIVEN any HTTP route not decorated with `@Public()`
- WHEN a request arrives without an `Authorization: Bearer <token>` header
- THEN global `ClerkAuthGuard` throws `UnauthorizedException('No token provided')`

#### Scenario: public route ignores missing or invalid optional token

- GIVEN a route decorated with `@Public()`
- WHEN a request arrives with no token or an expired optional Bearer token
- THEN `ClerkAuthGuard` permits the request with `request.user` unset

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`, `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`

### IAM-clerk-webhook-signature

The system SHALL verify Svix webhook headers against `CLERK_WEBHOOK_SECRET` before processing Clerk webhook events.

#### Scenario: missing or invalid Svix signature rejected

- GIVEN a `POST /webhooks/clerk` request missing `svix-id`, `svix-timestamp`, or `svix-signature`, or failing Svix verification
- WHEN `ClerkWebhookController` handles the request
- THEN it throws `BadRequestException` without calling `UserSyncService.syncUser`

Evidence: `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`, `nexcart-be/src/modules/iam/user-sync.service.ts`

### IAM-lazy-buyer-provision

The system SHALL lazily provision a PostgreSQL `User` (`Role.BUYER`) and linked 1:1 `Buyer` profile when `ClerkIdentityService.verifyAndResolveUser` verifies a valid Clerk JWT for a `clerkId` that does not yet exist in PostgreSQL.

#### Scenario: first authenticated API request auto-provisions buyer record

- GIVEN a valid Clerk Bearer JWT whose `clerkId` has no matching `User` row in PostgreSQL
- WHEN `ClerkAuthGuard` invokes `ClerkIdentityService.verifyAndResolveUser`
- THEN `ClerkIdentityService` creates the `User` (`role: Role.BUYER`) and linked `Buyer` profile inside a transaction (handling unique races idempotently) and returns `AuthenticatedUser` with non-null `userId`, `buyerId`, and `role`

Evidence: `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`

### IAM-roles-guard

The system SHALL look up the authenticated user by `clerkId` and deny access to `@Roles(...)` routes with `403 Forbidden` when the database user record is missing or its role does not match.

#### Scenario: role mismatch forbidden

- GIVEN a route decorated with `@Roles(Role.ADMIN)`
- WHEN an authenticated user resolved by `clerkId` holds role `BUYER`
- THEN `RolesGuard` throws `ForbiddenException`

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`

### IAM-storefront-route-protection

The system SHALL protect `/user(.*)` and `/checkout(.*)` routes in `nexcart-fe/` via Clerk middleware.

#### Scenario: unauthenticated user visits checkout route

- GIVEN an unauthenticated browser request to `/user/profile` or `/checkout/1`
- WHEN `nexcart-fe/src/middleware.ts` runs
- THEN `clerkMiddleware` invokes `auth.protect()` to enforce authentication

Evidence: `nexcart-fe/src/middleware.ts`

## Flow

1. **Clerk webhook sync**: Clerk sends `POST /webhooks/clerk` (`@Public()`). `ClerkWebhookController` verifies the Svix signature and, for `user.created` or `user.updated`, calls `UserSyncService.syncUser`, which validates the email (`Email.create`) and persists the `User` record via `UserRepository.save` (upserting by `clerkId` for new Clerk users or updating by `id` for existing ones). `user.deleted` logs without deleting the database row.
2. **User profile, settings & admin role management**: `UserController` exposes `GET /users/profile`, `PUT /users/profile` (`name`, `phone`, `avatar`, `default_buyer_address_id` with buyer ownership check), `POST /users/upload-avatar` (uploads multipart avatar buffer via `StorageService.uploadFile` to MinIO and updates `users.avatar`), and `PATCH /users/profile/settings` (`@Roles(Role.BUYER, Role.ADMIN)`), plus Admin endpoints `GET /users` (paginated customer/staff listing with order counts) and `PATCH /users/:id/role` (`@Roles(Role.ADMIN)`). `UserApplicationService` loads/updates `User` and default `Address` records and emits domain events via `EventEmitter2`.
3. **Buyer addresses**: `AddressController` (`GET /addresses`, `POST /addresses/create`, `PUT /addresses/:id`, `PATCH /addresses/:id/default`, `DELETE /addresses/:id`) delegates to `AddressService` with `requireClerkId(user)`, verifies address ownership against the caller's `Buyer`, blocks deleting addresses referenced by existing orders (`400 Bad Request`), maintains single-default invariants, and returns addresses ordered by `isDefault desc, createdAt desc`.
4. **HTTP & WebSocket auth**: `ClerkAuthGuard` (registered globally via `APP_GUARD` ahead of `RolesGuard`) and `WsAuthGuard` delegate token verification and PostgreSQL context lookup (`userId`, `buyerId`, `role`) to `ClerkIdentityService`, attaching `AuthenticatedUser` to `request.user` or `client.data.user`. `nexcart-admin/` attaches the Clerk session Bearer JWT via `nexcart-admin/src/lib/api.ts`.

## State changes

- `users`: created or updated on Clerk sync (`UserSyncService.syncUser`), profile updates (`name`, `phone`, `avatar`), and `notification_preferences` JSON updates (`PATCH /users/profile/settings`).
- `addresses`: inserted via `POST /addresses/create`; `isDefault` toggled across a buyer's addresses on new default creation or `PUT /users/profile` with `default_buyer_address_id`.
- `buyers`: read for buyer profile responses.

## Side effects

- Outbound Clerk API verification calls (`clerkClient.verifyToken` and `clerkClient.users.getUser`) in `ClerkAuthGuard` and `WsAuthGuard`.
- In-process `EventEmitter2` events emitted by `UserApplicationService`: `'user.profile-updated'`, `'user.avatar-uploaded'`, and `'user.settings-updated'`.
- Cookie/session redirect in `nexcart-admin/src/middleware.ts` (`clerkMiddleware`) when unauthenticated users request protected dashboard paths.

## Authorization & constraints

- `ClerkAuthGuard` and `RolesGuard` are both registered globally via `APP_GUARD` in `nexcart-be/src/app.module.ts` (`ClerkAuthGuard` first, then `RolesGuard`); open endpoints opt out via `@Public()`.
- `CreateAddressDto` requires non-empty `address` and `wardCode`, integer `provinceId` and `districtId`, and optional boolean `isDefault`.
- `UserDomainService.validateProfileUpdate` rejects whitespace-only names (mapped to `400 Bad Request` in `UserApplicationService`).
- `nexcart-admin` `/users/customers` and `/system/staff` query `GET /users?role=BUYER|ADMIN` and promote/revoke admin roles via `PATCH /users/:id/role`.

## Error paths

- `400 Bad Request`: missing or invalid Svix webhook headers/signature (`ClerkWebhookController`), missing `Buyer` record on address creation (`AddressService.createAddress`), invalid user role or empty profile name (`UserApplicationService`), or DTO validation failures (`ValidationPipe`).
- `401 Unauthorized`: missing, invalid, or expired Clerk JWT in `ClerkAuthGuard` or `WsAuthGuard` (or unsynchronized user on WebSocket handshake).
- `403 Forbidden`: unauthenticated user, unsynchronized internal `userId` (`requireUserId`), or role mismatch in `RolesGuard`.
- `404 Not Found`: missing `User` (`UserNotFoundException`).

## Tests

- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.spec.ts`
- `nexcart-be/src/common/guards/roles.guard.spec.ts`
- `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.spec.ts`

(Verified via Jest 29 `npm run test`.)

## Related

- [Architecture overview](../architecture/overview.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/app.module.ts`
- `nexcart-be/src/common/filters/all-exceptions.filter.ts`
- `nexcart-be/src/common/guards/roles.guard.spec.ts`
- `nexcart-be/src/common/guards/roles.guard.ts`
- `nexcart-be/src/common/guards/ws-auth.guard.ts`
- `nexcart-be/src/common/interfaces/authenticated-user.interface.ts`
- `nexcart-be/src/common/providers/storage.service.ts`
- `nexcart-be/src/common/utils/auth-context.util.ts`
- `nexcart-be/src/modules/iam/address.controller.ts`
- `nexcart-be/src/modules/iam/address.service.spec.ts`
- `nexcart-be/src/modules/iam/address.service.ts`
- `nexcart-be/src/modules/iam/application/dtos/create-address.dto.ts`
- `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.spec.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-be/src/modules/iam/infrastructure/services/clerk-identity.service.ts`
- `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`
- `nexcart-be/src/modules/iam/user-sync.service.ts`
- `nexcart-be/src/modules/iam/user-application/user-application.service.ts`
- `nexcart-be/src/modules/iam/user-controller/dtos/requests/update-profile.request.dto.ts`
- `nexcart-be/src/modules/iam/user-controller/dtos/requests/update-settings.request.dto.ts`
- `nexcart-be/src/modules/iam/user-controller/user.controller.ts`
- `nexcart-be/src/modules/iam/user-domain/exceptions/user-not-found.exception.ts`
- `nexcart-be/src/modules/iam/user-domain/value-objects/email.value-object.ts`
- `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.spec.ts`
- `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`
- `nexcart-fe/src/app/user/addresses/page.tsx`
- `nexcart-fe/src/app/user/profile/page.tsx`
- `nexcart-fe/src/features/address/address.service.ts`
- `nexcart-fe/src/features/user/user.service.ts`
- `nexcart-fe/src/hooks/useCurrentUser.ts`
- `nexcart-fe/src/middleware.ts`
- `nexcart-admin/src/app/(dashboard)/users/customers/page.tsx`
- `nexcart-admin/src/app/(dashboard)/system/staff/page.tsx`
- `nexcart-admin/src/app/login/page.tsx`
- `nexcart-admin/src/components/layout/AdminLayout.tsx`
- `nexcart-admin/src/middleware.ts`
