# Social (Video Reviews, Comments & Reactions — Retired)

Documents retirement of `SocialModule` (`video_reviews`, `comments`, `reactions`) from `nexcart-be/`, `nexcart-fe/`, and `prisma/schema.prisma` during the single-shop badminton store consolidation.

## Requirements

None (previous `SOC-*` requirements were retired when `nexcart-be/src/modules/social/**` and Social Prisma models were removed; see [Wiki Index](../INDEX.md#retired-requirement-ids)).

## Flow

- **Backend & Schema:** `SocialModule` is unregistered from `AppModule`, its controllers/handlers deleted, and `VideoReview`, `Comment`, and `Reaction` removed from `nexcart-be/prisma/schema.prisma` via migration `20261125021000_single_shop_remove_seller_social`.
- **Frontend:** `/feed`, `nexcart-fe/src/components/social/`, and `use-video-upload.ts` were previously removed.

## State changes

- None at runtime.

## Side effects

- None at runtime.

## Authorization & constraints

- No `/social/*` HTTP routes exist.

## Error paths

- Requests to `/social/*` return `404 Not Found`.

## Tests

Tests: none (`social.controller.spec.ts` removed alongside `SocialModule`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Catalog](catalog.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/app.module.ts`
