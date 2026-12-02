# Notification

Covers asynchronous notification dispatch via BullMQ/Redis, persistence in PostgreSQL, real-time WebSocket push (`/notifications` namespace), and user read/delete endpoints in `nexcart-be/` and `nexcart-fe/`.

## Requirements

### NOTIF-async-queue-persist-and-push

The system SHALL persist queued notifications with `isRead: false` and emit `server:new_notification` to the recipient's Socket.IO room, queuing the buyer's COD order confirmation after the first successful COD initialization.

#### Scenario: initialized COD order notification is pushed

- GIVEN the buyer's first successful COD initialization has committed
- WHEN `OrderCreatedEventHandler` enqueues the event and BullMQ consumes the job
- THEN the recipient's notification is persisted and pushed, and an equivalent COD retry does not enqueue it again

#### Scenario: placement without COD remains unconfirmed

- GIVEN a buyer's order is awaiting initial COD setup
- WHEN the order placement transaction commits
- THEN the COD order confirmation is not yet queued

Evidence: `nexcart-be/src/modules/payment/payment.service.ts`, `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`, `nexcart-be/src/modules/notification/infrastructure/queue/notification.processor.ts`, `nexcart-be/src/modules/notification/infrastructure/gateways/notification.gateway.ts`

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
   - Domain events: `OrderCreatedEventHandler` handles `OrderPlacedEvent` published after initial COD setup (enqueuing `'order-created'`); `PaymentCompletedEventHandler` handles `PaymentCompletedEvent` (enqueuing `'payment-completed'`).
2. **Background worker (`NotificationProcessor`)**: Starts a BullMQ `Worker` on `'notification-jobs'` in `onModuleInit`. For each job, it persists the `Notification` via `PrismaNotificationRepository.create`, pushes via `SocketPushService` -> `NotificationGateway.emitToUser(userId, persisted)`, and calls `NullEmailService.send(...)` (current no-op stub).
3. **Read / mark-read / delete**:
   - `GET /notifications` calls `NotificationService.findAll(requireUserId(user))` (`PrismaNotificationRepository.findByUser`) returning notifications ordered by `createdAt desc`.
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
- FE contract alignment:
  - `nexcart-fe/src/features/notification/useNotifications.ts` and `nexcart-fe/src/hooks/useNotifications.ts` send `PATCH /notifications/:id/read` (matching `NotificationController`).
  - `nexcart-fe/src/components/feedback/notification/Notification.tsx` listens for `'server:new_notification'` (matching `NotificationGateway`).
- `CreateNotificationDto` validates `userId` (UUID, overwritten by `requireUserId(user)` in controller), `type` (`ORDER_UPDATE | PROMOTION | SYSTEM | ENGAGEMENT`), and non-empty `title` and `message`.

## Error paths

- `400 Bad Request`: `CreateNotificationDto` validation failure (`ValidationPipe`).
- `401 Unauthorized`: invalid/missing token on `/notifications` WebSocket handshake (`WsAuthGuard`).
- `404 Not Found`: notification missing or owned by another user (`NotificationService.markAsRead` / `delete`).

## Tests

`nexcart-be/test/checkout-cod.e2e-spec.ts` verifies that initial COD setup sends the order confirmation only to the buyer over Socket.IO, using a real Redis job and test identities.

## Related

- [Architecture overview](../architecture/overview.md)
- [Sales (Cart & Orders)](sales.md)
- [Payment](payment.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/common/guards/ws-auth.guard.ts`
- `nexcart-be/src/modules/notification/application/events/order-created.event-handler.ts`
- `nexcart-be/src/modules/notification/application/events/payment-completed.event-handler.ts`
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
- `nexcart-be/src/modules/payment/payment.service.ts`
- `nexcart-be/test/checkout-cod.e2e-spec.ts`
- `nexcart-fe/src/components/feedback/notification/Notification.tsx`
- `nexcart-fe/src/features/notification/notification.service.ts`
- `nexcart-fe/src/features/notification/useNotifications.ts`
