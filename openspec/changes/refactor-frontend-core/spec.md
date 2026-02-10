# Role
Act as a Senior Frontend Architect specializing in Next.js 15 (App Router) and React 19.

# Task
Refactor the **Frontend Core** to align with the new Backend DDD architecture and external services.

# Context
- **Current State:** Next.js 15, Redux Toolkit (handling Auth & Data), old API structure.
- **Target State:**
    - **Auth:** Clerk (via `@clerk/nextjs`).
    - **Server State:** TanStack Query v5 (replacing Redux for API calls).
    - **Client State:** Redux Toolkit (Keep it ONLY for Cart/UI interactions).
    - **API Client:** Typesafe fetcher interacting with the new NestJS DDD endpoints.

# Requirements

## 1. Authentication (Clerk Migration)
- **Install:** `@clerk/nextjs`.
- **Middleware:** Create `src/middleware.ts` to protect routes (`/profile`, `/checkout`) and allow public routes (`/`, `/products`, `/api/webhooks(.*)`).
- **Layout:** Wrap `src/app/layout.tsx` with `<ClerkProvider>`.
- **Cleanup:** Remove old Redux Auth Slice (`authSlice.ts`) and old Login/Register pages (use Clerk's hosted pages or Components).

## 2. Data Fetching (TanStack Query)
- **Install:** `@tanstack/react-query`.
- **Provider:** Create `src/providers/QueryProvider.tsx` and wrap the app.
- **Strategy:**
    - Create custom hooks for each DDD module (e.g., `useCatalog.ts`, `useCart.ts`).
    - **Crucial:** These hooks must hit the NEW endpoints (e.g., `GET /catalog/products` instead of old paths).

## 3. Redux Cleanup
- **Refactor Store:** Remove `auth`, `products`, `orders` slices from Redux.
- **Keep:** `cartSlice` (for optimistic UI updates before syncing to server) and `uiSlice` (for Sidebar/Modal state).

## 4. API Client Layer (`src/lib/api.ts`)
- Create a centralized `fetch` wrapper (or Axios instance).
- **Interceptor:** Automatically attach the Clerk Token to every request.
    - Usage: `const token = await session.getToken()`.
    - Header: `Authorization: Bearer ${token}`.

# Output
1.  `src/middleware.ts` (Clerk config).
2.  `src/app/layout.tsx` (Providers setup).
3.  `src/lib/api-client.ts` (Fetch wrapper with Clerk token).
4.  Example `useProducts` hook using TanStack Query.
5.  List of files to delete (Old Redux slices, Old Auth pages).