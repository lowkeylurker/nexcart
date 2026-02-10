# Role
Act as a Senior Full-stack Architect specializing in Video Streaming and Social Engagement platforms.

# Task
Implement the **Social Module** across the full stack (`nexcart-be` and `nexcart-fe`).
This includes **Video Reviews (Reels)**, **Reactions (Likes)**, and **Nested Comments**.

# Context
- **Backend:** NestJS (Strict DDD). Module: `social`.
- **Frontend:** Next.js 15. UI: Shadcn.
- **Video Strategy:** Use **MinIO** (via Signed Uploads) to offload video storage and processing.
- **UX Goal:** A "TikTok-like" feed for browsing product reviews, and a "Facebook-like" comment section.

# Requirements

## PART 1: Backend (`nexcart-be`)

### 1. Database Schema (Prisma)
Add to `schema.prisma`:
- **Model `VideoReview`:**
    - `id`: UUID.
    - `userId`: String (Author).
    - `productId`: String (The product being reviewed).
    - `caption`: String? (Max 500 chars).
    - `videoUrl`: String (MinIO URL).
    - `thumbnailUrl`: String.
    - `publicId`: String (MinIO Public ID for deletion).
    - `duration`: Int (Seconds).
    - `status`: Enum (`PROCESSING`, `PUBLISHED`, `BANNED`).
    - `viewCount`: Int (Default 0).
    - `createdAt`: DateTime.
- **Model `Comment`:**
    - `id`: UUID.
    - `userId`: String.
    - `targetId`: String (Index - points to `VideoReview.id` or `Product.id`).
    - `targetType`: Enum (`VIDEO`, `PRODUCT`).
    - `content`: String.
    - `parentId`: UUID? (Self-relation for replies).
    - `createdAt`: DateTime.
- **Model `Reaction`:**
    - `userId`: String.
    - `targetId`: String.
    - `targetType`: Enum (`VIDEO`, `COMMENT`).
    - `type`: Enum (`LIKE`).
    - *Constraint:* `@@id([userId, targetId, targetType])`.

### 2. Infrastructure Layer (`src/modules/social/infrastructure/`)
- **Service: `MinIOService`**
    - Method: `generateUploadSignature()`: Returns `{ signature, timestamp, apiKey }` so Frontend can upload directly to MinIO.
    - Method: `deleteVideo(publicId)`: Cleanup when user deletes review.

### 3. Application Layer (`src/modules/social/application/`)
- **Commands:**
    - `CreateVideoReviewCommand`: (Receives `videoUrl` from FE, creates DB record).
    - `PostCommentCommand`: (Handles nested logic).
    - `ToggleReactionCommand`: (Like/Unlike logic).
- **Queries:**
    - `GetVideoFeedQuery`:
        - Logic: Returns paginated list of `VideoReview` joined with `Product` info.
        - *Sort:* Newest or Most Viewed.
    - `GetCommentsQuery`: Returns tree structure or flat list with `parentId`.

### 4. API Endpoints (`src/modules/social/presentation/`)
- `GET /social/upload-signature`: Auth required.
- `POST /social/videos`: Create review.
- `GET /social/feed`: Infinite scroll support (`cursor`).
- `POST /social/react`: Toggle like.
- `GET /social/comments/:targetId`: Get comments.

---

## PART 2: Frontend (`nexcart-fe`)

### 1. Video Upload UI (`src/components/social/VideoUpload.tsx`)
- **Library:** `react-dropzone`.
- **Flow:**
    1. User selects video.
    2. Call `GET /social/upload-signature`.
    3. Upload directly to MinIO API.
    4. Show Progress Bar.
    5. On success, call Backend `POST /social/videos` with the returned URL.
- **Constraints:** Max file size 50MB, Duration max 60s.

### 2. The "Reel" Component (`src/components/social/VideoReel.tsx`)
- **Layout:** Full-height card or Vertical List.
- **Video Player:** Use `<video>` tag.
    - **Logic:** Use `IntersectionObserver`. Only play the video when it is > 50% visible on screen. Pause others.
- **Overlay UI:**
    - Right side: Heart Icon (with optimistic count update), Comment Icon, Share Icon.
    - Bottom: Caption, Product Link (Click -> Go to Product Detail).

### 3. Feed Page (`src/app/(buyer)/feed/page.tsx`)
- **Layout:** Mobile-first vertical scroll container (`snap-y snap-mandatory`).
- **Data:** Use `useInfiniteQuery` (TanStack Query) to fetch `GET /social/feed`.
- **Render:** Map data to `VideoReel` components.

### 4. Comment Drawer (`src/components/social/CommentSheet.tsx`)
- **UI:** Shadcn `Sheet` (Drawer) that slides up from bottom.
- **Content:** List of comments.
- **Input:** Sticky bottom input field for writing comments.
- **Optimistic UI:** When posting, show comment immediately before API confirms.

# Output

## Backend
1.  Prisma Schema update.
2.  Code for `MinIOService`.
3.  Code for `SocialController`.

## Frontend
1.  Code for `useVideoUpload` hook (handling MinIO logic).
2.  Code for `VideoReel` component (with Auto-play logic).
3.  Code for `Feed` Page.