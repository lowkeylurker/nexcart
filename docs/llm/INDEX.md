# Nexcart Codebase Wiki

Entry point for verified codebase documentation. Read [AGENTS.md](AGENTS.md) for wiki maintenance and verification rules.

## Architecture

- [Architecture Overview](architecture/overview.md) — baseline map of applications, entry points, discovered domains, and module dependencies
- [Backend DDD + CQRS Architecture Guide](architecture/backend-ddd-cqrs.md) — practical explanation of the hybrid DDD/CQRS layers, request pipeline, and cross-module communication in `nexcart-be/`

## Domains

- [IAM & Users](domains/iam.md) — auth guards, middleware, Clerk webhook sync, user profiles/settings, and buyer addresses
- [Catalog](domains/catalog.md) — products, variants, categories, and brands
- [Store (Shops)](domains/store.md) — public seller shop profiles and seller shop management
- [Inventory](domains/inventory.md) — SKU stock levels, optimistic-lock reservations, adjustments, and stock ledger
- [Sales (Cart & Orders)](domains/sales.md) — shopping cart, order placement orchestration, and order status transitions
- [Payment](domains/payment.md) — payment initialization, webhook processing, and transaction audit log
- [Promotion (Coupons)](domains/promotion.md) — scaffolded `Coupon` aggregate, Prisma schema, and current UI/backend status
- [Social](domains/social.md) — video reviews, feed pagination, nested comments, and reactions
- [Chat](domains/chat.md) — buyer–seller conversations, message transactions, and `/chat` WebSocket gateway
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

- `PROMO-coupon-creation-invariants`
- `PROMO-coupon-discount-cap`
- `PROMO-coupon-usage-decrement`
