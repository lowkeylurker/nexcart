# Nexcart Repository Instructions

Nexcart is a multi-application e-commerce platform composed of `nexcart-be/` (NestJS + Prisma), `nexcart-fe/` (Next.js storefront), `nexcart-admin/` (Next.js + Ant Design admin portal), and local MinIO object storage in `docker-compose.yml`.

## Documentation

The verified codebase wiki is at `docs/llm/INDEX.md`.

For behavior, workflow, or domain questions:
1. Read `docs/llm/INDEX.md`.
2. Open the relevant wiki page.
3. Verify important claims against current source and tests.

The wiki describes verified behavior only; source and tests remain authoritative.

## Skills

Repository workflow skills under `.agents/skills/`:

- `brainstorm-feature`: `.agents/skills/brainstorm-feature/SKILL.md`
- `context-handoff`: `.agents/skills/context-handoff/SKILL.md`
- `document-wiki`: `.agents/skills/document-wiki/SKILL.md`
- `estimate-feature`: `.agents/skills/estimate-feature/SKILL.md`
- `implement-task`: `.agents/skills/implement-task/SKILL.md`
- `lean-audit`: `.agents/skills/lean-audit/SKILL.md`
- `plan-feature`: `.agents/skills/plan-feature/SKILL.md`
- `read-codebase-context`: `.agents/skills/read-codebase-context/SKILL.md`
- `review-and-verify`: `.agents/skills/review-and-verify/SKILL.md`
- `setup-codebase`: `.agents/skills/setup-codebase/SKILL.md`
- `setup-openez`: `.agents/skills/setup-openez/SKILL.md`
- `systematic-debugging`: `.agents/skills/systematic-debugging/SKILL.md`
- `using-devkit`: `.agents/skills/using-devkit/SKILL.md`
- `hallmark`: `.agents/skills/hallmark/SKILL.md` (design system locked in `DESIGN.md`)

## Conventions

- **Storefront filenames (`nexcart-fe/src/`)**: Use PascalCase for component and provider files (`ProductCard.tsx`, `OrderProvider.tsx`) and camelCase starting with `use` for hook files (`useCart.ts`). Keep Next.js file conventions (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, and other reserved files) and the existing names of other modules. Expose each component or hook group through a re-export-only `index.ts`. Use direct imports inside the group to avoid cycles, and apply the same naming to generated UI components and their imports.
- **Formatting (`nexcart-be/`, `nexcart-fe/`)**: Use single quotes (`'`), JSX single quotes, no semicolons, no trailing commas, `printWidth: 80`, and `arrowParens: "always"`. Enforced by ESLint/Prettier and `lint-staged` (`nexcart-be/.prettierrc`, `nexcart-fe/.prettierrc`, `nexcart-be/eslint.config.mjs`, `nexcart-fe/eslint.config.mjs`).
- **Import order and unused code (`nexcart-be/`, `nexcart-fe/`)**: Group imports with blank lines between groups (`builtin`/`external`, `internal`, `parent`/`sibling`/`index`) and sort alphabetically (case-insensitive); remove unused imports (`unused-imports/no-unused-imports: error` in `nexcart-be/`), and prefix intentionally unused args, variables, or caught errors with `_` in `nexcart-be/` (`nexcart-be/eslint.config.mjs`, `nexcart-fe/eslint.config.mjs`).
- **Prisma client and table mapping (`nexcart-be/`)**: Run `npx prisma generate` before building or after Prisma schema changes (`nexcart-be/package.json`, `nexcart-be/.github/workflows/ci.yml`), and map every Prisma model to a `snake_case` SQL table with `@@map(...)` to keep raw SQL queries consistent (`nexcart-be/prisma/schema.prisma`, `nexcart-be/src/modules/ai/infrastructure/repositories/prisma-vector.store.ts`).
- **DTO and query validation (`nexcart-be/src/`)**: Decorate all request/query DTO fields with `class-validator` decorators; `ValidationPipe({ whitelist: true, transform: true })` strips undecorated properties globally, and `@CustomQuery(Dto)` rejects unknown query keys via `forbidNonWhitelisted: true` (`nexcart-be/src/main.ts`, `nexcart-be/src/common/decorators/custom-query.decorator.ts`, `nexcart-be/src/common/middlewares/parse-query.middleware.ts`).
- **HTTP response and error envelopes (`nexcart-be/src/`)**: Return plain values from controllers without `@Res()` so global `ResponseInterceptor` (`{ status, message, data, timestamp, path }`, reading `data?.message` and `data?.data`) and `AllExceptionsFilter` (non-`HttpException` becomes HTTP `500`) stay intact (`nexcart-be/src/app.module.ts`, `nexcart-be/src/common/interceptors/response.interceptor.ts`, `nexcart-be/src/common/filters/all-exceptions.filter.ts`).
- **Auth and role guard wiring (`nexcart-be/src/`)**: `RolesGuard` is global (`APP_GUARD`), whereas `ClerkAuthGuard` (HTTP) and `WsAuthGuard` (WebSocket) are not — attach `@UseGuards(ClerkAuthGuard)` on protected routes/controllers (especially with `@Roles(...)`) and `@UseGuards(WsAuthGuard)` on gateways; note `ClerkAuthGuard` sets `request.user.clerkId` (not `sub`) while `WsAuthGuard` sets both `sub` and `clerkId` (`nexcart-be/src/app.module.ts`, `nexcart-be/src/common/guards/roles.guard.ts`, `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`, `nexcart-be/src/common/guards/ws-auth.guard.ts`).
- **Environment config schema (`nexcart-be/src/config/`)**: Register required runtime environment variables in `envSchema` (`ConfigModule.forRoot` validates startup via `envSchema.parse`) (`nexcart-be/src/app.module.ts`, `nexcart-be/src/config/env.config.ts`).
