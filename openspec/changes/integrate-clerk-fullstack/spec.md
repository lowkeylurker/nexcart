# Role
Act as a Senior Full-stack Architect specializing in Auth0/Clerk integrations.

# Task
Integrate **Clerk Authentication** across the entire stack (`nexcart-fe` and `nexcart-be`).
The goal is to have Next.js handle the UI/Session and NestJS handle the Token Verification and User Data Synchronization.

# Context
- **Repositories:**
    - `nexcart-fe`: Next.js 15 (Frontend).
    - `nexcart-be`: NestJS (Backend).
- **Architecture:**
    - **Frontend:** Uses `@clerk/nextjs` for Login/Register UI and Session management. Attaches JWT to API requests.
    - **Backend:** Uses `@clerk/clerk-sdk-node` (or `jwks-rsa`) to verify Bearer Tokens. Uses **Webhooks** to sync User data from Clerk to Postgres.

# Requirements

## 1. Frontend Setup (`nexcart-fe`)

### A. Core Integration
- **Install:** `@clerk/nextjs`.
- **Environment:** Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
- **Middleware:** Create `src/middleware.ts` using `clerkMiddleware`.
    - Protect routes: `/user(.*)`, `/seller(.*)`, `/checkout(.*)`.
    - Allow public routes: `/`, `/product(.*)`, `/api/webhooks(.*)`.
- **Layout:** Wrap `src/app/layout.tsx` with `<ClerkProvider>`.

### B. API Client Helper (`src/lib/api.ts`)
- Create a custom hook `useApi()` or a fetch wrapper that:
    1. Uses `useAuth()` from Clerk to get the current token: `const token = await getToken()`.
    2. Automatically adds `Authorization: Bearer ${token}` to the request headers.
    3. Returns a configured `fetch` or `axios` instance.

### C. UI Cleanup
- Remove any old custom login/register forms (`src/app/(auth)/...`).
- Replace them with Clerk's `<SignIn />` and `<SignUp />` components mounted at `/sign-in/[[...sign-in]]/page.tsx` and `/sign-up/[[...sign-up]]/page.tsx`.

## 2. Backend Setup (`nexcart-be`)

### A. Auth Guard (`src/common/guards/clerk-auth.guard.ts`)
- **Install:** `@clerk/clerk-sdk-node`.
- **Implementation:** Create `ClerkAuthGuard`.
    - Extract Bearer token from header.
    - Verify token using `clerkClient.verifyToken(token)`.
    - **Context Injection:** Attach the payload to `request.user` (must include `clerkId`, `email`).

### B. Database Schema Update (`src/modules/user/infrastructure/schema.prisma`)
- Update `User` model:
    - Add `clerkId` (String, Unique).
    - Remove `password`, `hash`, `salt` (Legacy auth fields).
    - Ensure `email` is present.

### C. User Synchronization Webhook (`src/modules/user/interfaces/http/webhook.controller.ts`)
- **Install:** `svix` (For verifying webhook signature).
- **Endpoint:** `POST /api/webhooks/clerk` (Public endpoint).
- **Logic:**
    - Verify headers (`svix-id`, `svix-timestamp`, `svix-signature`) using `CLERK_WEBHOOK_SECRET`.
    - **Handle Event `user.created`:**
        - Create a new User in Postgres with `clerkId`, `email`, `firstName`, `avatar`.
    - **Handle Event `user.updated`:**
        - Update user details in Postgres.
    - **Handle Event `user.deleted`:**
        - Soft delete or remove user.

## 3. Cleanup Legacy Backend Auth
- **Remove:** `AuthModule` (the old Passport/LocalStrategy one).
- **Remove:** `bcrypt` dependency.
- **Refactor:** Any module importing `AuthModule` should now rely on `ClerkAuthGuard` for protection.

# Output

## For `nexcart-fe`:
1.  Code for `src/middleware.ts`.
2.  Code for `src/app/layout.tsx`.
3.  Code for `src/lib/api-client.ts` (Fetch wrapper).
4.  Code for Auth Pages (`sign-in`, `sign-up`).

## For `nexcart-be`:
1.  Prisma Schema update (`clerkId`).
2.  Code for `ClerkAuthGuard`.
3.  Code for `ClerkWebhookController`.
4.  Code for `SyncUserService` (Logic to save/update user in DB).