## ADDED Requirements

### Requirement: Feature-scoped React Query hooks

The frontend SHALL expose API access via React Query hooks organized under src/features/<feature>/queries with a query key factory per feature.

#### Scenario: Fetch product details

- **WHEN** a client component calls the product details hook with a slug
- **THEN** the hook returns status and cached data through React Query

### Requirement: Server prefetch and hydration

The frontend SHALL prefetch React Query data in server components and hydrate it for client components using the corresponding hooks.

#### Scenario: Render product detail page

- **WHEN** a server component renders a product detail route
- **THEN** the prefetched query state is dehydrated and used by the client component
