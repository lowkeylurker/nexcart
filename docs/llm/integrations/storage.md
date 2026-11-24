# Media & Object Storage (MinIO / S3)

Covers presigned direct uploads and object deletion against MinIO/S3 via `StorageController` and `StorageService` in `nexcart-be/`, backed by `docker-compose.yml`.

## Requirements

### STOR-delete-object

The system SHALL delete the specified object key from the configured MinIO/S3 bucket and return `204 No Content`.

#### Scenario: delete stored file by key

- GIVEN a valid non-empty `key` query parameter
- WHEN `DELETE /storage/file?key=<key>` is called
- THEN `StorageService.deleteFile` executes `DeleteObjectCommand` against the configured bucket and the controller responds with HTTP `204`

Evidence: `nexcart-be/src/common/controllers/storage.controller.ts`, `nexcart-be/src/common/controllers/storage.dto.ts`, `nexcart-be/src/common/providers/storage.service.ts`

### STOR-presigned-upload-validation

The system SHALL validate folder names and MIME types before issuing a 5-minute presigned `PUT` URL with a UUID-prefixed, sanitized object key.

#### Scenario: valid upload request receives presigned URL

- GIVEN `folder` matching `/^[a-zA-Z0-9-_]+$/`, a non-empty `filename`, and `contentType` matching `/^(image|video|application)\/.+$/`
- WHEN `POST /storage/presigned-url` is called
- THEN `StorageService.getPresignedUrl` sanitizes the filename, generates `${folder}/${uuid}-${sanitizedFilename}`, signs a `PutObjectCommand` expiring in 300 seconds, and returns `{ uploadUrl, publicUrl, key }`

#### Scenario: path traversal folder or unsupported content type rejected

- GIVEN a `POST /storage/presigned-url` payload with `folder: "../etc"` or `contentType: "text/plain"`
- WHEN `ValidationPipe` validates `PresignedUrlDto`
- THEN the request is rejected with `400 Bad Request`

Evidence: `nexcart-be/src/common/controllers/storage.controller.ts`, `nexcart-be/src/common/controllers/storage.dto.ts`, `nexcart-be/src/common/providers/storage.service.ts`

## Flow

1. **Direct upload**: Frontend callers (`useMinioUpload` in `nexcart-fe/src/hooks/use-minio-upload.ts`) send `POST /storage/presigned-url` with `{ folder, filename, contentType }`. `StorageController` delegates to `StorageService.getPresignedUrl`, which returns `{ uploadUrl, publicUrl, key }`. The browser then uploads the binary directly to MinIO via `PUT <uploadUrl>`.
2. **Delete file**: Frontend callers (`useMinioDelete`) send `DELETE /storage/file?key=<key>`. `StorageService.deleteFile` issues `DeleteObjectCommand` to MinIO/S3.

## State changes

- Objects are stored in or deleted from the MinIO/S3 bucket (`MINIO_BUCKET`, default `nexcart-public`). No database tables are modified by `StorageController`.

## Side effects

- Calls `@aws-sdk/s3-request-presigner` (`getSignedUrl`) for presigned URLs and `@aws-sdk/client-s3` (`DeleteObjectCommand`) for deletions using `forcePathStyle: true`.
- Local development container setup in `docker-compose.yml` provisions MinIO on ports `9000` (API) and `9001` (console) and runs an `mc` setup container that creates `nexcart-public` with anonymous public-read (`download`) access.

## Authorization & constraints

- `StorageController` endpoints (`POST /storage/presigned-url`, `DELETE /storage/file`) require Clerk JWT authentication via the global `ClerkAuthGuard` ([IAM-clerk-auth-guard](../domains/iam.md#iam-clerk-auth-guard)); `useMinioUpload` and `useMinioDelete` in `nexcart-fe/src/hooks/use-minio-upload.ts` attach the Bearer token and unwrap `ResponseInterceptor` envelopes.
- `PresignedUrlDto` restricts `folder` to `/^[a-zA-Z0-9-_]+$/` and `contentType` to `/^(image|video|application)\/.+$/`; presigned URLs expire after `300` seconds.
- `DeleteFileDto` requires a non-empty `key` query parameter.

## Error paths

- `400 Bad Request`: invalid `folder`, `filename`, `contentType`, or missing `key` (`ValidationPipe`).
- `401 Unauthorized`: missing or invalid Clerk JWT (`ClerkAuthGuard`).
- `500 Internal Server Error`: S3/MinIO client errors caught by `AllExceptionsFilter`.

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)

## Sources

- `docker-compose.yml`
- `nexcart-be/src/common/common.module.ts`
- `nexcart-be/src/common/controllers/storage.controller.ts`
- `nexcart-be/src/common/controllers/storage.dto.ts`
- `nexcart-be/src/common/providers/storage.service.ts`
- `nexcart-be/src/config/env.config.ts`
- `nexcart-fe/src/hooks/use-minio-upload.ts`
