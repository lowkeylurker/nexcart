# Project Context

## Purpose
The project is a **Multi-tenant Commerce Platform** connecting buyers, sellers, and shops.
-   **Core Modules:** Products, Carts, Orders, Coupons, Payments, Reviews, Wishlists.
-   **Advanced Capabilities:**
    -   **Smart Assistant:** AI Chatbot using Vercel AI SDK for product recommendations and support.
    -   **High Reliability:** Idempotency for critical transactions (Orders/Payments).
    -   **Async Processing:** Heavy tasks (Emails, Reports) handled via BullMQ & Redis.
    -   **Real-time:** Notifications via Socket.IO & Redis Pub/Sub.

## Tech Stack

### Backend
-   **Framework:** NestJS 11.
-   **Architecture:** Strict DDD (Hexagonal) + CQRS (`@nestjs/cqrs`).
-   **Database:** PostgreSQL (Primary), Redis (Cache, Queue, Pub/Sub).
-   **ORM:** Prisma (Used strictly in Infrastructure Layer).
-   **Async Jobs:** BullMQ, ioredis.
-   **AI Integration:** `ai-sdk` (Vercel AI SDK Core), OpenAI Provider.
-   **Real-time:** Socket.IO, Redis Adapter.
-   **Validation:** `class-validator`, `class-transformer`.
-   **Uploads:** Cloudinary.

### Frontend
-   **Framework:** Next.js 15 (App Router, Turbopack).
-   **Language:** React 19, TypeScript 5.
-   **Styling:** Tailwind CSS 4, Radix UI Primitives.
-   **State Management:** Redux Toolkit + redux-persist.
-   **AI Client:** `ai-sdk/react` (`useChat`, `useCompletion`).
-   **Forms:** `react-hook-form` + `zod`.

### Tooling
-   **DevOps:** Docker Compose (Postgres, Redis), Husky, lint-staged.
-   **Code Quality:** ESLint (Flat Config), Prettier.

## Architecture (Strict DDD & Hexagonal)

The backend is refactored from a layered structure to a **Strict Hexagonal Architecture**:

### 1. Domain Layer (The Core)
-   **Entities & Aggregates:** Pure TypeScript classes containing business logic. *NO dependency on NestJS, Prisma, or external libs.*
-   **Value Objects:** Immutable objects (e.g., `Money`, `Address`, `Email`).
-   **Repository Interfaces:** Abstract definitions (e.g., `IOrderRepository`).
-   **Domain Events:** Events triggered by state changes (e.g., `OrderPlacedEvent`).

### 2. Application Layer (Use Cases)
-   **CQRS:** Separated `Commands` (Write) and `Queries` (Read).
-   **Handlers:** Orchestrate the flow: Validate DTO -> Load Aggregate -> Execute Domain Logic -> Save via Repository.
-   **Job Producers:** Interfaces to add jobs to queues (e.g., `INotificationQueue`).

### 3. Infrastructure Layer (Adapters)
-   **Persistence:** Prisma implementation of Repository Interfaces. Includes **Mappers** to convert `PrismaSchema` ↔ `DomainEntity`.
-   **Background Workers:** BullMQ Processors that listen to queues and execute Application Services.
-   **AI Adapter:** Implementation of Chat/RAG logic using `ai-sdk`.
-   **Notification Adapter:** Socket.IO Gateway.

### 4. Presentation Layer (Entry Points)
-   **Controllers:** REST API endpoints using `CommandBus` / `QueryBus`.
-   **Interceptors:** Idempotency checks, Response transformation.

## Database Schema (Prisma)

-   **Identity:** `User` (Roles: Buyer, Seller, Admin), `Session`, `Otp`.
-   **Commerce:** `Product` (Variants, Specifications), `Shop`, `Category`, `Brand`.
-   **Transactions:** `Cart`, `Order` (Items, Status), `Payment`, `Coupon`.
-   **Reliability (New):**
    -   `IdempotencyKey`: Stores `key`, `response`, `status` to prevent duplicate processing.
-   **Engagement:** `Review`, `Wishlist`, `Notification` (Types: Order, System, Promotion).

## Conventions

### Coding Style
-   **Formatting:** Prettier (Single quotes, No semicolons, Width 80, Trailing commas: none).
-   **Linting:** ESLint with import ordering (Builtin -> External -> Internal -> Relative).
-   **Naming:** Files/Folders in `kebab-case`. Classes in `PascalCase`. Interfaces prefixed with `I`.

### DDD & Architecture Rules
-   **Dependency Rule:** `Domain` depends on NOTHING. `Infrastructure` depends on `Domain` and `Application`.
-   **Rich Domain Model:** Logic like `order.calculateTotal()` belongs in the Entity, NOT the Service.
-   **Mappers:** Always use explicit Mappers to transform Prisma results into Domain Entities.

### Async & Reliability Patterns
-   **Idempotency:**
    -   Clients MUST send `X-Idempotency-Key` header for POST/PATCH payment/order requests.
    -   Server caches response in Redis (TTL 24h).
-   **Background Jobs:**
    -   "Fire-and-forget" tasks (Email, Notifications) must use BullMQ.
    -   Queues follow naming `module.action` (e.g., `order.processing`).

### AI Integration
-   **RAG Flow:** User Query -> Vector Search (or DB Search) -> Context Injection -> LLM -> Streaming Response.

## Testing Strategy
-   **Unit Tests:** Focus on Domain Entities and Application Handlers (`.spec.ts` files alongside code).
-   **E2E Tests:** Focus on Controller endpoints and Idempotency flows.

## Git Workflow
-   **Commit:** Conventional Commits (feat, fix, refactor, chore).
-   **Hooks:** Pre-commit hook runs `lint-staged`.