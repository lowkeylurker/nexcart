# Delta

Merged into docs/llm/: 2026-11-24

## MODIFIED Requirements

### IAM-clerk-auth-guard

Previously: `ClerkAuthGuard` only ran on routes/controllers explicitly decorated with `@UseGuards(ClerkAuthGuard)` and did not hydrate internal user/buyer/seller IDs or handle optional tokens on `@Public()` routes.

Baseline:

````md
### IAM-clerk-auth-guard

The system SHALL reject requests to non-public routes protected by `ClerkAuthGuard` when the Bearer JWT is missing, invalid, or expired.

#### Scenario: missing bearer token rejected

- GIVEN a controller route guarded by `ClerkAuthGuard` without `@Public()`
- WHEN a request arrives without an `Authorization: Bearer <token>` header
- THEN `ClerkAuthGuard` throws `UnauthorizedException('No token provided')`

Evidence: `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`, `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`
````

Replacement:

````md
### IAM-clerk-auth-guard

The system SHALL enforce `ClerkAuthGuard` globally on all HTTP routes without `@Public()`, rejecting missing, invalid, or expired Bearer JWTs with `401 Unauthorized` while resolving `clerkId`, internal `userId`, `buyerId`, `sellerId`, and `role` onto `request.user`.

#### Scenario: missing bearer token rejected on non-public route

- GIVEN any HTTP route not decorated with `@Public()`
- WHEN a request arrives without an `Authorization: Bearer <token>` header
- THEN global `ClerkAuthGuard` throws `UnauthorizedException('No token provided')`

#### Scenario: public route ignores missing or invalid optional token

- GIVEN a route decorated with `@Public()`
- WHEN a request arrives with no token or an expired optional Bearer token
- THEN `ClerkAuthGuard` permits the request with `request.user` unset

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`, `nexcart-be/src/modules/iam/infrastructure/decorators/public.decorator.ts`
````

### IAM-roles-guard

Previously: `RolesGuard` queried `userRepository.findById(user.clerkId)` by internal UUID instead of Clerk ID and relied on controllers manually attaching `ClerkAuthGuard`.

Baseline:

````md
### IAM-roles-guard

The system SHALL deny access to routes decorated with `@Roles(...)` when the authenticated user is missing from the database or does not hold one of the required roles.

#### Scenario: role mismatch forbidden

- GIVEN a route decorated with `@Roles(Role.SELLER, Role.ADMIN)`
- WHEN a request authenticated as a `BUYER` reaches the global `RolesGuard`
- THEN `RolesGuard` throws `ForbiddenException`

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`
````

Replacement:

````md
### IAM-roles-guard

The system SHALL look up the authenticated user by `clerkId` and deny access to `@Roles(...)` routes with `403 Forbidden` when the database user record is missing or its role does not match.

#### Scenario: role mismatch forbidden

- GIVEN a route decorated with `@Roles(Role.SELLER, Role.ADMIN)`
- WHEN an authenticated user resolved by `clerkId` holds role `BUYER`
- THEN `RolesGuard` throws `ForbiddenException`

Evidence: `nexcart-be/src/app.module.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/modules/iam/user-infrastructure/repositories/user.repository.ts`
````
