# AI Assistant & Product Recommendations

Covers Gemini-powered RAG shopping chat (`/ai`) and pgvector-backed product recommendations (`/recommendations`) across `nexcart-be/` and `nexcart-fe/`.

## Requirements

### AI-chat-graceful-degradation

The system SHALL return a Vietnamese fallback message with an empty `relatedProducts` array instead of an unhandled server error when Gemini is uninitialized or when embedding, vector search, or generation fails.

#### Scenario: Gemini uninitialized returns graceful fallback

- GIVEN `GeminiProvider.isInitialized()` is `false` (for example `GEMINI_API_KEY` is unset)
- WHEN `POST /ai/chat` is called with a valid message
- THEN `AiChatService.processUserQuery` returns `{ text: 'Xin lỗi, dịch vụ AI hiện không khả dụng. Vui lòng thử lại sau.', relatedProducts: [] }`

Evidence: `nexcart-be/src/modules/ai/ai.controller.ts`, `nexcart-be/src/modules/ai/application/services/ai-chat.service.ts`, `nexcart-be/src/modules/ai/infrastructure/providers/gemini.provider.ts`

### AI-chat-message-length-limit

The system SHALL reject AI chat messages that are empty or exceed `1000` characters with `400 Bad Request`.

#### Scenario: oversized chat prompt rejected

- GIVEN a `POST /ai/chat` request with a `message` longer than 1000 characters
- WHEN `ValidationPipe` validates `ChatMessageDto`
- THEN the request is rejected with `400 Bad Request`

Evidence: `nexcart-be/src/modules/ai/ai.controller.ts`, `nexcart-be/src/modules/ai/application/dtos/chat-message.dto.ts`

### AI-recommendations-fallback-and-limit

The system SHALL cap recommendation result sizes at `20` items and fall back to category/brand similarity or best sellers when embeddings are missing, history is empty, or vector queries fail.

#### Scenario: empty view history falls back to best sellers

- GIVEN a `POST /recommendations/for-you` request with `recentIds: []`
- WHEN `RecommendationService.getForYouRecommendations` runs
- THEN it returns `getBestSellers(limit)` without querying vector similarity

#### Scenario: similar-products request with limit above 20 capped

- GIVEN a `GET /recommendations/similar/10?limit=50` request
- WHEN `RecommendationController.getSimilarProducts` parses `limit`
- THEN the effective limit is capped at `20`

Evidence: `nexcart-be/src/modules/recommendation/recommendation.controller.ts`, `nexcart-be/src/modules/recommendation/application/recommendation.service.ts`, `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`

### AI-recommendations-variant-review-join

The system SHALL join `reviews` through `product_variants` (`pv.id = r.product_variant_id AND r.is_deleted = false`) when computing `avgRating` and `totalReviews` in `RecommendationRepository`.

#### Scenario: recommendation SQL query aggregates variant reviews without schema error

- GIVEN products with variants and active `Review` rows in PostgreSQL
- WHEN `RecommendationRepository.getBestSellers`, `findSimilarByVector`, or `fallbackByCategoryOrBrand` executes
- THEN the SQL query joins `reviews` on `pv.id = r.product_variant_id` without referencing a nonexistent `r.product_id` column

Evidence: `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`, `nexcart-be/prisma/schema.prisma`

## Flow

1. **RAG Chat (`POST /ai/chat`, `GET /ai/status`)**: Public endpoints in `AiController`. `AiChatService.processUserQuery` embeds the user query with Gemini `text-embedding-004` (768-dim vector), queries top-5 non-deleted products via pgvector cosine distance (`pe.vector <=> $vector::vector`) in `PrismaVectorStore.searchSimilar`, injects product context into a Vietnamese prompt, and generates a reply with `gemini-1.5-flash`. `GET /ai/status` reports Gemini readiness and `product_embeddings` count. Called by `nexcart-fe/src/components/ai-chat/ai-chat-widget.tsx`.
2. **Offline embedding seed**: `nexcart-be/src/modules/ai/scripts/seed-embeddings.ts` embeds non-deleted products via `text-embedding-004` (with a 2-second rate-limit pause per product) and upserts rows into `product_embeddings`.
3. **Recommendations (`GET /recommendations/similar/:productId`, `POST /recommendations/for-you`, `GET /recommendations/best-sellers`)**: Public read-only endpoints in `RecommendationController`:
   - `similar/:productId`: queries pgvector cosine similarity from `product_embeddings`, falling back to `fallbackByCategoryOrBrand` when no embedding exists or an error occurs.
   - `for-you`: uses the most recent ID (`recentIds[0]`) for similarity, filters out `recentIds`, and backfills with `getBestSellers` when fewer than `limit / 2` items remain (or when `recentIds` is empty).
   - `best-sellers`: raw SQL ranking non-deleted products by total `order_items.quantity` and average review rating.

## State changes

- Runtime HTTP endpoints (`POST /ai/chat`, `GET /ai/status`, `/recommendations/*`) are read-only and perform no database writes.
- Offline CLI script `seed-embeddings.ts` upserts 768-dimensional vectors into `product_embeddings` (`productId` unique, `onDelete: Cascade`).

## Side effects

- Outbound Google Gemini API calls (`text-embedding-004` for embeddings, `gemini-1.5-flash` for chat completions) via `@google/generative-ai`.
- Raw PostgreSQL `pgvector` cosine-distance queries (`<=>`) in `PrismaVectorStore` and `RecommendationRepository`.

## Authorization & constraints

- All `/ai/*` and `/recommendations/*` endpoints are marked `@Public()`.
- `ForYouRecommendationsDto` requires `recentIds` (integer array) and optional positive integer `limit <= 20` (default `8`); `GET /recommendations/similar/:productId` validates integer `productId` via `ParseIntPipe`.
- `RecommendationRepository` aggregates non-deleted variant reviews (`LEFT JOIN reviews r ON pv.id = r.product_variant_id AND r.is_deleted = false`) across single-shop `Product` rows (without `seller_id` columns) in `findSimilarByVector`, `fallbackByCategoryOrBrand`, and `getBestSellers`.

## Error paths

- `400 Bad Request`: `ChatMessageDto` validation failure, `ForYouRecommendationsDto` validation failure, or non-integer `:productId` (`ParseIntPipe`).
- Graceful fallback (`200 OK`): AI errors return a fallback Vietnamese message + `relatedProducts: []`; recommendation repository errors fall back to `fallbackByCategoryOrBrand`, `getBestSellers`, or `[]`.

## Tests

- `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.spec.ts` (verifies `pv.id = r.product_variant_id` join across `findSimilarByVector`, `fallbackByCategoryOrBrand`, and `getBestSellers` under Jest 29).

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](../domains/catalog.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/modules/ai/ai.controller.ts`
- `nexcart-be/src/modules/ai/ai.module.ts`
- `nexcart-be/src/modules/ai/application/dtos/chat-message.dto.ts`
- `nexcart-be/src/modules/ai/application/services/ai-chat.service.ts`
- `nexcart-be/src/modules/ai/infrastructure/providers/gemini.provider.ts`
- `nexcart-be/src/modules/ai/infrastructure/repositories/prisma-vector.store.ts`
- `nexcart-be/src/modules/ai/scripts/seed-embeddings.ts`
- `nexcart-be/src/modules/recommendation/application/dtos/for-you-recommendations.dto.ts`
- `nexcart-be/src/modules/recommendation/application/recommendation.service.ts`
- `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.spec.ts`
- `nexcart-be/src/modules/recommendation/infrastructure/recommendation.repository.ts`
- `nexcart-be/src/modules/recommendation/recommendation.controller.ts`
- `nexcart-be/src/modules/recommendation/recommendation.module.ts`
- `nexcart-fe/src/components/ai-chat/ai-chat-widget.tsx`
- `nexcart-fe/src/components/features/recommendation/recommended-for-you.tsx`
- `nexcart-fe/src/components/features/recommendation/similar-products.tsx`
- `nexcart-fe/src/features/ai/ai.service.ts`
- `nexcart-fe/src/features/ai/useAiChat.ts`
- `nexcart-fe/src/features/recommendation/recommendation.service.ts`
