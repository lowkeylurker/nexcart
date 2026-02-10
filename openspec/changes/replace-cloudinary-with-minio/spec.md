# Role
Act as a Senior DevOps and Backend Engineer.

# Task
Migrate the file storage system from **Cloudinary** to **MinIO** (Self-hosted S3 Compatible Object Storage).

# Context
- **Current:** Using Cloudinary SDK for direct uploads/management.
- **Target:**
    - **Infrastructure:** MinIO running via Docker.
    - **Backend:** NestJS generates Presigned URLs (Upload Tickets).
    - **Frontend:** Next.js performs direct `PUT` uploads to MinIO.
- **Reason:** Cost optimization and data sovereignty.

# Requirements

## PART 1: Infrastructure (DevOps)

### 1. Docker Compose (`docker-compose.yml`)
Add MinIO service and a create-bucket job:
- **Service `minio`:**
    - Image: `minio/minio`.
    - Command: `server /data --console-address ":9001"`.
    - Ports: `9000` (API), `9001` (Console).
    - Volumes: `./minio_data:/data`.
    - Env: `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`.
- **Service `mc` (MinIO Client):**
    - Image: `minio/mc`.
    - Entrypoint: Script to wait for MinIO, config alias, and create a public bucket named `nexcart-public`.
    - Policy: Set policy `download` (public read) for `nexcart-public`.

## PART 2: Backend (`nexcart-be`)

### 1. Dependencies
- Remove `cloudinary`.
- Install `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`.

### 2. Module `SharedModule` -> `StorageService`
Refactor `StorageService` to implement S3 Logic:
- **Config:** Read `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET` from env.
- **Method `getPresignedUrl(key: string, contentType: string)`:**
    - Generate a `PutObjectCommand`.
    - Use `getSignedUrl` with 5 minutes expiration.
    - Return: `{ uploadUrl: string, publicUrl: string }`.
- **Method `deleteFile(key: string)`:**
    - Generate `DeleteObjectCommand` and send.

### 3. API Endpoints Update
- **Refactor `SocialController` / `ProductController`:**
    - **Old:** Endpoint received a file or Cloudinary URL.
    - **New:** Create a new endpoint `POST /storage/presigned-url`.
        - Body: `{ filename: string, contentType: string }`.
        - Logic: Create a unique key (e.g., `products/${uuid}-${filename}`) -> Call Service -> Return URLs.

## PART 3: Frontend (`nexcart-fe`)

### 1. Upload Logic (`useFileUpload.ts`)
Create a reusable hook to handle the 2-step upload:
- **Step 1:** Call `POST /api/storage/presigned-url` to get the `uploadUrl`.
- **Step 2:** Use `axios.put(uploadUrl, file)` with headers `Content-Type: file.type`.
- **Step 3:** Return the `publicUrl` so the form can submit it to the main API (e.g., creating a product).

### 2. Component Updates
- **`ImageUpload` & `VideoUpload`:**
    - Update to use `useFileUpload` hook.
    - Show progress bar (Axios `onUploadProgress`).
- **`next.config.ts`:**
    - Add the MinIO domain (e.g., `localhost` or your VPS IP) to `images.domains` config to allow `<Image />` rendering.

# Output

## Infrastructure
1.  Updated `docker-compose.yml` with MinIO and setup script.

## Backend
1.  Code for `StorageService` (AWS SDK S3 implementation).
2.  Code for `StorageController` (Presigned URL endpoint).

## Frontend
1.  Code for `useFileUpload` hook.
2.  Updated `next.config.ts`.