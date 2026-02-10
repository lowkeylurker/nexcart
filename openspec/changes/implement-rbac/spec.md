# Role
Act as a Senior Backend Security Engineer.

# Task
Implement a strict **RBAC (Role-Based Access Control)** system for the NestJS Backend (`nexcart-be`).

# Context
- **Current Auth:** We have authentication (User is logged in), but no authorization (User can do anything).
- **Roles:** `MEMBER` (Buyer), `SELLER`, `ADMIN`.
- **Tech:** NestJS Guards and Custom Decorators.

# Requirements

## 1. Define Roles (`src/common/constants/roles.enum.ts`)
- Create an Enum `Role`:
    - `MEMBER` = 'MEMBER'
    - `SELLER` = 'SELLER'
    - `ADMIN` = 'ADMIN'

## 2. Infrastructure (Guard & Decorator)
- **Decorator (`src/common/decorators/roles.decorator.ts`):**
    - Create `@Roles(...roles: Role[])`.
    - Uses `SetMetadata` to attach required roles to the route handler.
- **Guard (`src/common/guards/roles.guard.ts`):**
    - Implement `CanActivate`.
    - Logic:
        1. Get `user` from `request` (attached by AuthGuard previously).
        2. Get `requiredRoles` from Reflector.
        3. If no required roles, return `true` (Public/Auth-only route).
        4. If `user.role` matches one of `requiredRoles`, return `true`.
        5. Else, throw `ForbiddenException`.

## 3. Apply to Modules
- **Seller Module:** Add `@Roles(Role.SELLER)` to `StoreController` (Create/Update Shop) and `InventoryController`.
- **Admin Module:** Add `@Roles(Role.ADMIN)` to `AdminController`.
- **Database:** Ensure the `User` Prisma model has a `role` field (default `MEMBER`).

# Output
1.  Code for `roles.enum.ts`.
2.  Code for `roles.decorator.ts`.
3.  Code for `roles.guard.ts`.
4.  Example of how to apply it to a Controller.