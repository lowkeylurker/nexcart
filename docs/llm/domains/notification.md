# Notification

Covers asynchronous notification dispatch via BullMQ/Redis, persistence in PostgreSQL, real-time WebSocket push (`/notifications` namespace), and user read/delete endpoints in `nexcart-be/` and `nexcart-fe/`.

## Requirements

### NOTIF-async-queue-persist-and-push

The system SHALL process queued notification jobs on BullMQ queue `'notification-jobs'` by persisting the notification with `isRead: false` and emitting `'server:new_notification'` to the recipient's Socket.IO room `user-${userId}`.

#### Scenario: queued order notification persisted and pushed

- GIVEN an `OrderPlacedEvent` handled by `OrderCreatedEventHandler` (or a `POST /notifications` manual dispatch)
- WHEN `NotificationProcessor` consumes the job from `'notification-jobs'`
- THEN it creates a `Notification` row in PostgreSQL with `isRead: false`, emits `'server:new_notification'` to room `user-${userId}` via `NotificationGateway`, and calls the configured email service

Evidence: `nexcart-be/src/modules/notification/notification.constants.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification-queue.service.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification.processor.ts`, `nexcart-be/src/modules/notification/infrastructure/push/socket-push.service.ts`, `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`

### NOTIF-owner-only-read-and-delete

The system SHALL reject marking as read (`PATCH /notifications/:id/read`) or deleting (`DELETE /notifications/:id`) a notification that does not exist or belongs to another user with `404 Not Found`.

#### Scenario: another user's notification rejected

- GIVEN a `Notification` row owned by user A
- WHEN user B calls `PATCH /notifications/:id/read` or `DELETE /notifications/:id`
- THEN `NotificationService` throws `NotFoundException('Notification not found')` without modifying the record

Evidence: `nexcart-be/src/modules/notification/notification.controller.ts`, `nexcart-be/src/modules/notification/notification.service.ts`

## Flow

1. **Enqueue triggers**:
   - Manual API: `POST /notifications` enqueues `'manual-dispatch'` on `'notification-jobs'` via `NotificationQueueService`.
   - Domain events: `OrderCreatedEventHandler` handles `OrderPlacedEvent` (enqueuing `'order-created'`); `PaymentCompletedEventHandler` handles `PaymentCompletedEvent` (enqueuing `'payment-completed'`).
2. **Background worker (`NotificationProcessor`)**: Starts a BullMQ `Worker` on `'notification-jobs'` in `onModuleInit`. For each job, it persists the `Notification` via `PrismaNotificationRepository.create`, pushes via `SocketPushService` -> `NotificationGateway.emitToUser(userId, persisted)`, and calls `NullEmailService.send(...)` (current no-op stub).
3. **Read / mark-read / delete**:
   - `GET /notifications` dispatches `GetUserNotificationsQuery(user.sub)` returning notifications ordered by `createdAt desc`.
   - `PATCH /notifications/:id/read` verifies ownership, transitions `NotificationAggregate.markAsRead()` (`isRead: true`), and updates PostgreSQL.
   - `DELETE /notifications/:id` verifies ownership and hard-deletes the row.

## State changes

- `notifications`: inserted with `isRead: false` by `NotificationProcessor`; updated to `isRead: true` by `markAsRead`; hard-deleted by `delete`.

## Side effects

- Redis / BullMQ queue `'notification-jobs'` (`removeOnComplete: true, removeOnFail: true`).
- Socket.IO push on `/notifications` namespace (`'server:new_notification'` to room `user-${userId}`).
- Email adapter (`NullEmailService`) is currently a no-op stub.

## Authorization & constraints

- `NotificationController` is protected by the global `ClerkAuthGuard` and resolves the internal `userId` via `requireUserId(user)`.
- `NotificationGateway` is guarded by `WsAuthGuard` (`nexcart-be/src/common/guards/ws-auth.guard.ts`).
- Observed FE contract notes:
  - `nexcart-fe/src/features/notification/useNotifications.ts` sends `PUT /notifications/:id/read` while backend exposes `PATCH /notifications/:id/read`.
  - `nexcart-fe/src/components/feedback/notification/notification.tsx` listens for `'server:newNotification'` while `NotificationGateway` emits `'server:new_notification'`.
- `CreateNotificationDto` validates `userId` (UUID, overwritten by `requireUserId(user)` in controller), `type` (`ORDER_UPDATE | PROMOTION | SYSTEM | ENGAGEMENT`), and non-empty `title` and `message`.

## Error paths

- `400 Bad Request`: `CreateNotificationDto` validation failure (`ValidationPipe`).
- `401 Unauthorized`: invalid/missing token on `/notifications` WebSocket handshake (`WsAuthGuard`).
- `404 Not Found`: notification missing or owned by another user (`NotificationService.markAsRead` / `delete`).

## Tests

Tests: none found (verified via repository-wide search across `nexcart-be/`, `nexcart-fe/`, and `nexcart-admin/` for `*.spec.*`, `*.test.*`, and `*.e2e-spec.*`).

## Related

- [Architecture overview](../architecture/overview.md)
- [Sales (Cart & Orders)](sales.md)
- [Payment](payment.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/common/guards/ws-auth.guard.ts`
- `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts`
- `nexcart-be/src/modules/notification/application/queries/get-user-notifications.handler.ts`
- `nexcart-be/src/modules/notification/domain/notification.aggregate.ts`
- `nexcart-be/src/modules/notification/dtos/requests/create-notification.dto.ts`
- `nexcart-be/src/modules/notification/infrastructure/email/null-email.service.ts`
- `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`
- `nexcart-be/src/modules/notification/infrastructure/persistence/prisma-notification.repository.ts`
- `nexcart-be/src/modules/notification/infrastructure/push/socket-push.service.ts`
- `nexcart-be/src/modules/notification/infrastructure/queue/notification-queue.service.ts`
- `nexcart-be/src/modules/notification/infrastructure/queue/notification.processor.ts`
- `nexcart-be/src/modules/notification/notification.constants.ts`
- `nexcart-be/src/modules/notification/notification.controller.ts`
- `nexcart-be/src/modules/notification/notification.service.ts`
- `nexcart-fe/src/components/feedback/notification/notification.tsx`
- `nexcart-fe/src/features/notification/notification.service.ts`
- `nexcart-fe/src/features/notification/useNotifications.ts`
