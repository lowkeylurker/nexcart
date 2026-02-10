# Notification Module

Strict DDD-based notification system using BullMQ for reliable multi-channel delivery (Socket.IO real-time + Email).

## Architecture

### Domain Layer

- **Aggregate:** `NotificationAggregate` with `markAsRead()` business logic
- **Interfaces:** `IEmailService`, `IPushService`

### Application Layer

- **Queries:** `GetUserNotificationsQuery` (for bell icon list)
- **Event Handlers:**
  - `OrderCreatedEventHandler`: Subscribes to `OrderPlacedEvent` from Sales module
  - `PaymentCompletedEventHandler`: Subscribes to `PaymentCompletedEvent` from Payment module

### Infrastructure Layer

- **Queue Producer:** `NotificationQueueService` (adds jobs to BullMQ)
- **Queue Worker:** `NotificationProcessor` (processes jobs: persist → push → email)
- **Real-time Gateway:** `NotificationGateway` (WebSocket /notifications namespace, joins `user-{userId}` rooms)
- **Persistence:** `PrismaNotificationRepository`
- **Adapters:**
  - `SocketPushService` (implements `IPushService`)
  - `NullEmailService` (stub for `IEmailService`)

### Presentation Layer

- **Controller:** `NotificationController`
  - `GET /notifications` - List user notifications
  - `PATCH /notifications/:id/read` - Mark as read
  - `DELETE /notifications/:id` - Delete notification

## Data Flow

```
Event (OrderPlaced / PaymentCompleted)
  → EventHandler
    → NotificationQueueService.add()
      → BullMQ (Redis)
        → NotificationProcessor
          → 1. Persist to DB
          → 2. Push via SocketGateway
          → 3. Send Email (optional)
```

## Schema

```prisma
model Notification {
  id        String           @id @default(uuid()) @db.Uuid
  type      NotificationType
  title     String
  message   String
  data      Json?            // Deep link info, e.g., { orderId: "..." }
  isRead    Boolean          @default(false)
  createdAt DateTime         @default(now())
  userId    String           @db.Uuid
  user      User             @relation(fields: [userId], references: [id])

  @@index([userId])
  @@map("notifications")
}

enum NotificationType {
  ORDER_UPDATE
  PROMOTION
  SYSTEM
  ENGAGEMENT
}
```

## Environment Variables

```env
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=  # optional
```

## Usage

### Enqueuing a Notification

```typescript
await notificationQueue.add('my-job', {
  userId: 'user-uuid',
  type: NotificationType.ORDER_UPDATE,
  title: 'Order shipped',
  message: 'Your order #12345 has shipped',
  data: { orderId: '12345' }
})
```

### WebSocket Client Connection

```typescript
const socket = io('http://localhost:4000/notifications', {
  withCredentials: true
})

socket.on('connect', () => {
  socket.emit('join-room') // Auto-joins user-{userId}
})

socket.on('server:new_notification', (data) => {
  console.log('New notification:', data)
})
```

## Dependencies

- **BullMQ** (5.67.1): Redis-based job queue
- **ioredis** (5.9.2): Redis client for BullMQ
- **@nestjs/cqrs**: CQRS pattern support
- **@nestjs/websockets**: Socket.IO integration
- **Prisma**: ORM for notification persistence

## Future Enhancements

- Replace `NullEmailService` with real Nodemailer/SendGrid adapter
- Add FCM/APNS for mobile push notifications
- Implement notification preferences per user
- Batch notifications for digest emails
