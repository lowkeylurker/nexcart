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

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/application/commands/create-address.handler.ts`

### IAM-admin-cookie-guard

The system SHALL require an unexpired `admin_token` cookie carrying `role: 'ADMIN'` for all non-public routes in `nexcart-admin/`.

#### Scenario: non-admin or expired token rejected

- GIVEN an incoming request to a protected `nexcart-admin/` route with an `admin_token` cookie whose decoded payload has `role !== 'ADMIN'` or `exp * 1000 < Date.now()`
- WHEN `nexcart-admin/src/middleware.ts` executes
- THEN the middleware deletes the `admin_token` cookie and redirects to `/login?error=unauthorized` or `/login?error=expired`

Evidence: `nexcart-admin/src/middleware.ts`

### IAM-clerk-auth-guard

The system SHALL reject requests to non-public routes protected by `ClerkAuthGuard` when the Bearer JWT is missing, invalid, or expired.

#### Scenario: missing bearer token rejected

- GIVEN a controller route guarded by `ClerkAuthGuard` without `@Public()`
- WHEN a request arrives without an `Authorization: Bearer <token>` header
- THEN `ClerkAuthGuard` throws `UnauthorizedException('No token provided')`

Evidence: `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`, `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`

### IAM-clerk-webhook-signature

The system SHALL verify Svix webhook headers against `CLERK_WEBHOOK_SECRET` before processing Clerk webhook events.

#### Scenario: missing or invalid Svix signature rejected

- GIVEN a `POST /webhooks/clerk` request missing `svix-id`, `svix-timestamp`, or `svix-signature`, or failing Svix verification
- WHEN `WebhookController` handles the request
- THEN it throws `BadRequestException` without dispatching `SyncUserCommand`

Evidence: `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`

### IAM-roles-guard

The system SHALL deny access to routes decorated with `@Roles(...)` when the authenticated user is missing from the database or does not hold one of the required roles.

#### Scenario: role mismatch forbidden

- GIVEN a route decorated with `@Roles(Role.SELLER, Role.ADMIN)`
- WHEN a request authenticated as a `BUYER` reaches the global `RolesGuard`
- THEN `RolesGuard` throws `ForbiddenException`

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`

### IAM-storefront-route-protection

The system SHALL protect `/user(.*)`, `/seller(.*)`, and `/checkout(.*)` routes in `nexcart-fe/` via Clerk middleware.

#### Scenario: unauthenticated user visits seller or checkout route

- GIVEN an unauthenticated browser request to `/user/profile`, `/seller/orders`, or `/checkout/shipping`
- WHEN `nexcart-fe/src/middleware.ts` runs
- THEN `clerkMiddleware` invokes `auth.protect()` to enforce authentication

Evidence: `nexcart-fe/src/middleware.ts`

## Flow

1. **Clerk webhook sync**: Clerk sends `POST /webhooks/clerk` (`@Public()`). `WebhookController` verifies the Svix signature and, for `user.created` or `user.updated`, dispatches `SyncUserCommand` to `SyncUserHandler`, which validates the email (`Email.create`) and upserts the `User` record via `UserRepository.save`. `user.deleted` logs a warning without deleting the database row.
2. **User profile & settings**: `UserController` exposes `GET /users/profile`, `PUT /users/profile`, `POST /users/upload-avatar`, `PATCH /users/profile/settings` (`@Roles(Role.BUYER, Role.SELLER)`), and `GET /users/seller/:seller_id` (`@PublicRoute()`). `UserApplicationService` loads/updates the `User`, `Buyer`/`Seller`, and default `Address` records and emits domain events via `EventEmitter2`.
3. **Buyer addresses**: `POST /addresses/create` (`@UseGuards(ClerkAuthGuard)`) dispatches `CreateAddressCommand` to `CreateAddressHandler`, which looks up the `Buyer` by `user.clerkId`, updates default flags if required, inserts the new `Address`, and returns all addresses ordered by `isDefault desc, createdAt desc`.
4. **WebSocket auth**: `WsAuthGuard` extracts a Bearer token from `handshake.headers.authorization` or `handshake.query.token`, verifies it with Clerk, and populates `client.data.user`.

## State changes

- `users`: created or updated on Clerk sync (`SyncUserHandler`), profile updates (`name`, `avatar`), and `notification_preferences` JSON updates (`PATCH /users/profile/settings`).
- `addresses`: inserted via `POST /addresses/create`; `isDefault` toggled across a buyer's addresses on new default creation or `PUT /users/profile` with `default_buyer_address_id`.
- `buyers` and `sellers`: read for buyer/seller profile responses.

## Side effects

- Outbound Clerk API verification calls (`clerkClient.verifyToken` and `clerkClient.users.getUser`) in `ClerkAuthGuard` and `WsAuthGuard`.
- In-process `EventEmitter2` events emitted by `UserApplicationService`: `'user.profile-updated'`, `'user.avatar-uploaded'`, and `'user.settings-updated'`.
- Cookie deletion and redirect responses in `nexcart-admin/src/middleware.ts` when `admin_token` is invalid, unauthorized, or expired.

## Authorization & constraints

- `RolesGuard` is registered globally via `APP_GUARD` in `nexcart-be/src/app.module.ts`, whereas `ClerkAuthGuard` is applied per controller/route rather than globally.
- `CreateAddressDto` requires non-empty `address` and `wardCode`, integer `provinceId` and `districtId`, and optional boolean `isDefault`.
- `UserDomainService.validateProfileUpdate` rejects whitespace-only names.
- Observed implementation notes in current source: `UserController` does not apply `@UseGuards(ClerkAuthGuard)` on its class; `UserRepository.save()` writes `clerkId: user.getId() || ''`; `nexcart-admin` customer/seller pages (`users/customers/page.tsx`, `users/sellers/page.tsx`) are UI placeholders with no backend calls.

## Error paths

- `400 Bad Request`: missing or invalid Svix webhook headers/signature (`WebhookController`), missing `Buyer` record on address creation (`CreateAddressHandler`), or DTO validation failures (`ValidationPipe`).
- `401 Unauthorized`: missing, invalid, or expired Clerk JWT in `ClerkAuthGuard` or `WsAuthGuard`.
- `403 Forbidden`: unauthenticated user or role mismatch in `RolesGuard`.
- `500 Internal Server Error`: `UserNotFoundException` or plain `Error` thrown by `UserApplicationService` / `UserDomainService` is caught by `AllExceptionsFilter`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/app.module.ts`
- `nexcart-be/src/common/filters/all-exceptions.filter.ts`
- `nexcart-be/src/common/guards/roles.guard.ts`
- `nexcart-be/src/common/guards/ws-auth.guard.ts`
- `nexcart-be/src/modules/iam/address.controller.ts`
- `nexcart-be/src/modules/iam/application/commands/create-address.handler.ts`
- `nexcart-be/src/modules/iam/application/commands/sync-user.handler.ts`
- `nexcart-be/src/modules/iam/application/dtos/create-address.dto.ts`
- `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`
- `nexcart-be/src/modules/iam/user-application/user-application.service.ts`
- `nexcart-be/src/modules/iam/user-controller/dtos/requests/update-profile.request.dto.ts`
- `nexcart-be/src/modules/iam/user-controller/dtos/requests/update-settings.request.dto.ts`
- `nexcart-be/src/modules/iam/user-controller/user.controller.ts`
- `nexcart-be/src/modules/iam/user-domain/value-objects/email.value-object.ts`
- `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`
- `nexcart-fe/src/app/user/addresses/page.tsx`
- `nexcart-fe/src/app/user/profile/page.tsx`
- `nexcart-fe/src/features/address/address.service.ts`
- `nexcart-fe/src/features/user/user.service.ts`
- `nexcart-fe/src/hooks/useCurrentUser.ts`
- `nexcart-fe/src/middleware.ts`
- `nexcart-admin/src/app/(dashboard)/users/customers/page.tsx`
- `nexcart-admin/src/app/(dashboard)/users/sellers/page.tsx`
- `nexcart-admin/src/middleware.ts`
