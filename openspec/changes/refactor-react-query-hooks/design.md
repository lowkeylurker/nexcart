## Context

The frontend is on Next.js App Router with a mix of server and client data fetching. We need a consistent pattern for caching and server-client handoff.

## Goals / Non-Goals

- Goals: Unified React Query hooks per feature; SSR prefetch + hydration for App Router pages; consistent query keys.
- Non-Goals: Changing backend endpoints or response schemas.

## Decisions

- Use @tanstack/react-query for client caching and query management.
- Create per-feature query key factories and hook modules under src/features/<feature>/queries.
- For server components, prefetch queries and pass dehydrated state into a client boundary.

## Risks / Trade-offs

- Converting server components to client boundaries may increase client bundle size.
- Query key mistakes can lead to stale data if not standardized.

## Migration Plan

1. Add provider + hydration utilities.
2. Migrate feature by feature, starting with products.
3. Convert pages with server data to prefetch + client boundary.
4. Verify critical flows and loading states.

## Open Questions

- Which pages must remain server-only due to SEO or performance constraints?
