# Role
Act as a Senior Backend Architect specializing in Real-time Systems and Message Queues.

# Task
Initialize the **Notification** module following Strict DDD architecture.
This module handles multi-channel notifications (Socket.IO, Email) using **BullMQ** for reliability.

# Context
- **Nature:** Fire-and-forget but reliable.
- **Tech Stack:** BullMQ (Redis), Socket.IO (Redis Adapter for scaling), Nodemailer/SendGrid.

# Requirements

## 1. Database Schema (Prisma)
- `Notification`:
    - `id`: UUID.
    - `userId`: String.
    - `type`: Enum (ORDER_UPDATE, PROMOTION, SYSTEM, ENGAGEMENT).
    - `title`: String.
    - `message`: Text.
    - `data`: JSON (Deep link info, e.g., `{ orderId: "123" }`).
    - `isRead`: Boolean (Default false).
    - `createdAt`: DateTime.

## 2. Infrastructure Layer (The Core Engine)
- **Queue Producer:** `NotificationQueueService`
    - Method: `add(jobName, data)`.
- **Queue Consumer (Worker):** `NotificationProcessor`
    - **Process:**
        1. Receive job.
        2. Save `Notification` to Database (Persistence).
        3. Push to `SocketGateway` (Real-time).
        4. (Optional) Send Email via `EmailAdapter`.
- **Real-time:** `SocketGateway`
    - Use `WebSocketGateway` decorator from NestJS.
    - Implement `handleConnection` to join user to a room named `user-{userId}`.

## 3. Application Layer (`src/modules/notification/application/`)
- **Event Handlers (Sagas):**
    - `OrderCreatedEventHandler`: Listens to `OrderCreatedEvent` from Sales -> Calls `NotificationQueueService`.
    - `PaymentCompletedEventHandler`: Listens to `PaymentCompletedEvent` -> Calls `NotificationQueueService`.
- **Query:** `GetUserNotificationsQuery` (For the bell icon list).

## 4. Domain Layer (`src/modules/notification/domain/`)
- **Aggregate Root: `Notification`**
    - **Logic:** `markAsRead()`.
- **Interfaces:** `IEmailService`, `IPushService`.

## 5. Presentation Layer
- `NotificationController`: Endpoint to mark notifications as read or delete.

# Output
1.  Prisma Schema additions.
2.  Folder structure creation.
3.  Code for `NotificationProcessor` (BullMQ Worker).
4.  Code for `OrderCreatedEventHandler` (showing how to connect Events to Queue).
5.  Code for `SocketGateway`.