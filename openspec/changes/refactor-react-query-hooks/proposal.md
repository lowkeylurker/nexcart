# Change: Refactor frontend API calls to React Query

## Why

Frontend API calls are currently scattered across server and client components without a unified caching or invalidation strategy. A consistent React Query layer improves data reuse, loading states, and server-client handoff.

## What Changes

- Introduce feature-scoped React Query hooks under src/features/<feature>/queries.
- Standardize query key factories per feature for caching and invalidation.
- Add server-component prefetch + hydration to support App Router pages.
- Migrate existing API usage sites to the new hooks.

## Impact

- Affected specs: frontend-data-fetching (new capability).
- Affected code: nexcart-fe/src/apis, nexcart-fe/src/app, nexcart-fe/src/components, nexcart-fe/src/providers.
