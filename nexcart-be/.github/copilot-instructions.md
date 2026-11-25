# Nexcart Backend Copilot Guide

For repository conventions, verified architecture, and module contracts, read:

- Root guidelines: `../AGENTS.md`
- Verified codebase wiki: `../docs/llm/INDEX.md`
- Architecture guide: `../docs/llm/architecture/backend-ddd-cqrs.md`

Key current runtime rules:

- **Stack:** NestJS 11 + Prisma (PostgreSQL + `pgvector`) + Redis/BullMQ + Socket.IO + Clerk Auth + MinIO/S3 (`src/app.module.ts`, `src/main.ts`).
- **Module architecture:** Controllers are transport-only and call typed `@Injectable()` services directly (`StoreService`, `CatalogService`, `InventoryService`, `CartService`, `OrderService`, `PaymentService`, `NotificationService`, `ChatDomainService`); no `CommandBus` or `QueryBus` is used. Cross-module async events (`OrderPlacedEvent`, `PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) use `@nestjs/cqrs` `EventBus` + `@EventsHandler`.
- **Auth & Roles:** Global `ClerkAuthGuard` (`src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`) + global `RolesGuard` (`Role.BUYER`, `Role.ADMIN`; `Role.SELLER` removed in single-shop alignment). Use `@Public()` to opt out.
- **DTO & Response envelopes:** Decorate DTOs with `class-validator`, return plain objects (without `@Res()`), and let `ResponseInterceptor` wrap `{ status, message, data, timestamp, path }`.
