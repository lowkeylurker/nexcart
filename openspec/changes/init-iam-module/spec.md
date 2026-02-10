# Role
Act as a Senior Backend Architect and Security Specialist.

# Task
Refactor the existing `Auth` and `User` modules to offload Identity Management to **Clerk**, following Strict DDD architecture.

# Context
- **Current State:** Hand-rolled JWT Auth (Passport, Bcrypt) and local User table with passwords.
- **Target State:**
    - **Authentication:** Handled by Clerk.
    - **Authorization:** Verified via Clerk JWT tokens in NestJS Guards.
    - **User Data:** Synchronized from Clerk to Postgres via Webhooks.
- **Frontend:** Next.js 15 (Using Clerk Components).

# Requirements

## 1. Infrastructure Layer (`src/modules/iam/infrastructure/`)
*(Note: Rename `auth` module to `iam` - Identity & Access Management)*

- **Clerk Strategy & Guard:**
    - Implement `ClerkAuthGuard`: Middleware/Guard that intercepts requests, extracts the Bearer token, and verifies it using `@clerk/clerk-sdk-node`.
    - Extract `sub` (Clerk User ID) and `org_id` (if applicable) from the token claims.
- **Webhook Handler (Critical):**
    - Create an endpoint `POST /api/webhooks/clerk` (Public but signature-verified).
    - Use `svix` to verify the Clerk Webhook Signature (Security requirement).
    - **Events to handle:**
        - `user.created`: Call Application Service to create a "Shadow User" in Postgres.
        - `user.updated`: Update email/avatar in Postgres.
        - `user.deleted`: Soft delete user in Postgres.

## 2. Domain Layer (`src/modules/user/domain/`)
- **Refactor `User` Aggregate:**
    - **Remove:** `password`, `hash`, `salt`, `resetToken`.
    - **Add/Ensure:** `clerkId` (string, unique), `email`, `role`.
    - **Invariant:** A user MUST have a `clerkId`.
- **Repository Interface:** `IUserRepository` (findByClerkId, save).

## 3. Application Layer (`src/modules/user/application/`)
- **Commands:**
    - `SyncUserCommand`: Handles the logic triggered by Webhook.
- **Queries:**
    - `GetMeQuery`: Logic to fetch user profile + orders based on the `clerkId` from the JWT Context.

## 4. Cleanup (Legacy Removal)
- **Identify & Remove:**
    - Old `AuthService` (login/register logic).
    - Old `LocalStrategy`, `JwtStrategy`.
    - `bcrypt` dependency.
    - Routes like `/auth/login`, `/auth/register` (These pages now live on Frontend/Clerk).

## 5. Environment Config
- Specify required Env Vars:
    - `CLERK_SECRET_KEY`
    - `CLERK_PUBLISHABLE_KEY`
    - `CLERK_WEBHOOK_SECRET`

# Output
1.  Prisma Schema update (Remove password fields, add `clerkId`).
2.  Folder structure for `iam` module.
3.  Code for `ClerkAuthGuard` and `WebhookController`.
4.  Code for `SyncUserHandler`.
5.  Refactored `User` Entity.