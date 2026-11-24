# Social (Video Reviews, Comments & Reactions)

Covers video review uploads and publishing, cursor-paginated video feeds, nested comments, and like reactions across `nexcart-be/` and `nexcart-fe/`.

## Requirements

### SOC-comment-single-level-nesting

The system SHALL limit comment replies to a single nesting level and require the parent comment to belong to the same `(targetId, targetType)`.

#### Scenario: reply to a reply rejected

- GIVEN an existing comment whose `parentId` is non-null
- WHEN a user posts a reply via `POST /social/comments` referencing that reply as `parentId`
- THEN `PostCommentHandler` throws `BadRequestException('Cannot reply to a reply')`

Evidence: `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/social/application/commands/post-comment.handler.ts`

### SOC-reaction-toggle-idempotent

The system SHALL toggle a user's `LIKE` reaction on a unique `(userId, targetId, targetType)` key, deleting an existing reaction (`{ liked: false }`) or creating one (`{ liked: true }`).

#### Scenario: toggling like twice adds then removes reaction

- GIVEN an authenticated user who has not liked video `V1`
- WHEN `POST /social/react` is called twice with `{ targetId: "V1", targetType: "VIDEO" }`
- THEN the first call inserts a `Reaction` row and returns `{ liked: true }`, and the second call deletes that row and returns `{ liked: false }`

Evidence: `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/social/application/commands/toggle-reaction.handler.ts`, `nexcart-be/prisma/schema.prisma`

### SOC-reaction-user-id-consistency

The system SHALL match viewer reaction lookups on `GET /social/feed` and `GET /social/comments/:targetId` against the authenticated user's internal `userId` UUID rather than `clerkId`.

#### Scenario: liked item reflects isLiked true on feed and comments

- GIVEN an authenticated user with synced internal `userId` who previously liked video `V1` via `POST /social/react`
- WHEN that user requests `GET /social/feed`
- THEN `SocialController.getVideoFeed` forwards `user?.userId ?? null` and `GetVideoFeedHandler` returns `isLiked: true` for `V1`

Evidence: `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/social/application/queries/get-video-feed.handler.ts`, `nexcart-be/src/modules/social/application/queries/get-comments.handler.ts`

### SOC-video-duration-limit

The system SHALL reject creating a video review whose duration exceeds `60` seconds or whose referenced product does not exist.

#### Scenario: video longer than 60 seconds rejected

- GIVEN an authenticated user submitting `POST /social/videos` with `duration: 65`
- WHEN `ValidationPipe` and `CreateVideoReviewHandler` process the request
- THEN the request is rejected with `400 Bad Request`

Evidence: `nexcart-be/src/modules/social/social.controller.ts`, `nexcart-be/src/modules/social/application/dtos/create-video-review.dto.ts`, `nexcart-be/src/modules/social/application/commands/create-video-review.handler.ts`

## Flow

1. **Presigned media upload (`GET /social/upload-signature`, `GET /social/thumbnail-signature`)**: Guarded by `ClerkAuthGuard`. Delegates to `StorageService.getPresignedUrl('videos' | 'thumbnails', filename, contentType)` ([STOR-presigned-upload-validation](../integrations/storage.md#stor-presigned-upload-validation)). `nexcart-fe/src/hooks/use-video-upload.ts` validates `video/*`, size `<= 50MB`, and duration `<= 60s`, extracts a JPEG thumbnail via canvas, and uploads both directly to MinIO.
2. **Create video review (`POST /social/videos`)**: Guarded by `ClerkAuthGuard`. `CreateVideoReviewHandler` verifies the product exists, checks `duration <= 60`, resolves the internal `User` by `clerkId`, and inserts a `VideoReview` directly in `PUBLISHED` status.
3. **Video feed (`GET /social/feed`)**: Public endpoint (`GetVideoFeedHandler`) returning cursor-paginated `PUBLISHED` videos (`limit` 1..50, default 10; `sortBy: 'newest' | 'views'`) with aggregated `VIDEO` reaction counts. Called by `nexcart-fe/src/app/(buyer)/feed/page.tsx`.
4. **Comments (`GET /social/comments/:targetId`, `POST /social/comments`)**: `GetCommentsHandler` returns comments for `(targetId, targetType, parentId ?? null)` with reaction counts; `PostCommentHandler` (`ClerkAuthGuard`) validates parent nesting/target match (and video existence when `targetType === 'VIDEO'`) and creates the comment.
5. **Reactions (`POST /social/react`)**: Guarded by `ClerkAuthGuard`. `ToggleReactionHandler` toggles the composite-key `Reaction` row (`userId_targetId_targetType`).

## State changes

- `video_reviews`: created directly in `PUBLISHED` status (overriding schema default `PROCESSING`).
- `comments`: inserted with optional 1-level `parentId`.
- `reactions`: inserted (`type: 'LIKE'`) or deleted on `(userId, targetId, targetType)`.

## Side effects

- Issues MinIO/S3 presigned URLs via `StorageService` for video and thumbnail uploads.
- No events, queues, or notifications are triggered by `SocialModule`.

## Authorization & constraints

- Protected by global `ClerkAuthGuard`: `GET /social/upload-signature`, `GET /social/thumbnail-signature`, `POST /social/videos`, `POST /social/comments`, `POST /social/react`. `nexcart-fe/src/hooks/use-video-upload.ts` sends the Clerk Bearer token and unwraps `ResponseInterceptor` envelopes.
- Public (`@Public()`): `GET /social/feed`, `GET /social/comments/:targetId` (best-effort optional token hydration forwarding `user?.userId ?? null` when valid).
- DTO limits: `caption` max 500 chars, `duration` 1..60s (`CreateVideoReviewDto`); `content` max 1000 chars (`PostCommentDto`); `limit` 1..50 (`GetVideoFeedQueryDto`).
- Observed implementation note: `nexcart-fe/src/app/seller/comments/page.tsx` uses static mock data with no API calls.

## Error paths

- `400 Bad Request`: DTO validation failures, unknown product/video/user/parent comment, duration `> 60`, parent comment on a different target, or replying to a reply.
- `401 Unauthorized`: missing or invalid Clerk JWT on guarded endpoints.

## Tests

- `nexcart-be/src/modules/social/social.controller.spec.ts` (verifies `getVideoFeed` and `getComments` forward `user.userId` instead of `clerkId`, or `null` when unsynced/anonymous, under Jest 29).

## Related

- [Architecture overview](../architecture/overview.md)
- [Media & Object Storage](../integrations/storage.md)
- [Catalog](catalog.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/common/providers/storage.service.ts`
- `nexcart-be/src/modules/social/application/commands/create-video-review.handler.ts`
- `nexcart-be/src/modules/social/application/commands/post-comment.handler.ts`
- `nexcart-be/src/modules/social/application/commands/toggle-reaction.handler.ts`
- `nexcart-be/src/modules/social/application/dtos/create-video-review.dto.ts`
- `nexcart-be/src/modules/social/application/dtos/post-comment.dto.ts`
- `nexcart-be/src/modules/social/application/dtos/query.dto.ts`
- `nexcart-be/src/modules/social/application/dtos/toggle-reaction.dto.ts`
- `nexcart-be/src/modules/social/application/queries/get-comments.handler.ts`
- `nexcart-be/src/modules/social/application/queries/get-video-feed.handler.ts`
- `nexcart-be/src/modules/social/social.controller.spec.ts`
- `nexcart-be/src/modules/social/social.controller.ts`
- `nexcart-be/src/modules/social/social.module.ts`
- `nexcart-fe/src/app/(buyer)/feed/page.tsx`
- `nexcart-fe/src/app/seller/comments/page.tsx`
- `nexcart-fe/src/components/social/comment-sheet.tsx`
- `nexcart-fe/src/components/social/video-upload.tsx`
- `nexcart-fe/src/hooks/use-video-upload.ts`
