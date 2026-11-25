# Nexcart Codebase Wiki

Entry point for verified codebase documentation. Read [AGENTS.md](AGENTS.md) for wiki maintenance and verification rules.

## Architecture

- [Architecture Overview](architecture/overview.md) — baseline map of applications, entry points, discovered domains, and module dependencies
- [Backend Domain & Service Architecture Guide](architecture/backend-ddd-cqrs.md) — practical explanation of the Modular Monolith Domain/Service layers, request pipeline, and `EventBus` cross-module communication in `nexcart-be/`

## Domains

- [IAM & Users](domains/iam.md) — Clerk auth guards/middleware, webhook sync, user profiles/settings, buyer addresses, and admin role management
- [Catalog](domains/catalog.md) — products, variants, categories, and brands
- [Store (Shops)](domains/store.md) — single-shop store profile and warehouse configuration
- [Inventory](domains/inventory.md) — SKU stock levels, optimistic-lock reservations, adjustments, and stock ledger
- [Sales (Cart & Orders)](domains/sales.md) — shopping cart, single-shop COD order placement orchestration, status transitions, and admin order analytics
- [Payment](domains/payment.md) — payment initialization, webhook processing, and transaction audit log
- [Promotion (Coupons)](domains/promotion.md) — scaffolded `Coupon` Prisma schema and current disabled runtime status
- [Social](domains/social.md) — retired `SocialModule` (video reviews, comments, reactions removed in single-shop pivot)
- [Chat](domains/chat.md) — buyer–store conversations, message transactions, and `/chat` WebSocket gateway
- [Notification](domains/notification.md) — BullMQ async dispatch, PostgreSQL storage, and `/notifications` WebSocket push

## Integrations

- [Media & Object Storage](integrations/storage.md) — MinIO/S3 presigned uploads and object deletion
- [AI Assistant & Product Recommendations](integrations/ai-recommendations.md) — Gemini RAG chat and pgvector recommendations

## Requirement prefixes

| Prefix | Domain |
| --- | --- |
| AI | AI Assistant & Product Recommendations |
| CAT | Catalog |
| CHAT | Chat |
| IAM | IAM & Users |
| INV | Inventory |
| NOTIF | Notification |
| PAY | Payment |
| PROMO | Promotion |
| SALES | Sales (Cart & Orders) |
| SOC | Social |
| STOR | Common / Storage |
| STORE | Store (Shops) |

## Retired requirement IDs

- `IAM-admin-cookie-guard`
- `PROMO-coupon-creation-invariants`
- `PROMO-coupon-discount-cap`
- `PROMO-coupon-usage-decrement`
- `SALES-order-single-seller-and-compensating-release`
- `SOC-comment-single-level-nesting`
- `SOC-reaction-toggle-idempotent`
- `SOC-reaction-user-id-consistency`
- `SOC-video-duration-limit`
- `STORE-create-shop-with-address`
- `STORE-public-profile-not-found`
- `STORE-seller-role-required`
