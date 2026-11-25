# Chat (Buyer–Store Messaging)

Covers buyer–store conversations, message persistence, read receipts, and real-time Socket.IO messaging (`/chat` namespace) across `nexcart-be/` and `nexcart-fe/`.

## Requirements

### CHAT-buyer-initiates-unique-conversation

The system SHALL allow only users with a `Buyer` profile to initiate conversations via `POST /chat/conversations`, reusing the unique `(buyerId, shopId)` conversation if one already exists.

#### Scenario: non-buyer attempts to initiate conversation

- GIVEN an authenticated user without a `Buyer` profile
- WHEN `POST /chat/conversations` is called
- THEN `ChatController.createConversation` throws `ForbiddenException('Only buyers can initiate conversations')`

#### Scenario: existing buyer-shop conversation reused

- GIVEN an existing `Conversation` for `(buyerId, shopId)`
- WHEN that buyer calls `POST /chat/conversations` with the same `shopId`
- THEN `ChatDomainService.getOrCreateConversation` returns the existing conversation instead of creating a duplicate

Evidence: `nexcart-be/src/modules/chat/chat.controller.ts`, `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`, `nexcart-be/prisma/schema.prisma`

### CHAT-conversation-participant-access

The system SHALL restrict viewing, subscribing to, and messaging in a conversation to the conversation's buyer or the owner of its shop.

#### Scenario: non-participant rejected on conversation access

- GIVEN a conversation between buyer B and shop S
- WHEN user C (neither buyer B nor an owner of shop S) requests `GET /chat/conversations/:id` or emits `subscribe_conversation`
- THEN `ChatController` throws `ForbiddenException` and `ChatGateway` returns `{ error: 'Access denied' }`

Evidence: `nexcart-be/src/modules/chat/chat.controller.ts`, `nexcart-be/src/modules/chat/infrastructure/gateways/chat.gateway.ts`, `nexcart-be/src/modules/chat/domain/entities/conversation.entity.ts`, `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`

### CHAT-message-atomic-snippet-and-broadcast

The system SHALL persist each message and update the conversation's `lastMessageAt` and 50-character `lastMessageSnippet` inside a single database transaction, then broadcast `new_message` to the conversation room.

#### Scenario: sending a message updates conversation metadata and broadcasts

- GIVEN an authorized participant in conversation `C1`
- WHEN a message is sent via `POST /chat/conversations/C1/messages` or WebSocket `send_message`
- THEN `ChatDomainService.addMessage` creates the `Message` (`isRead: false`) and updates `Conversation` (`lastMessageAt`, `lastMessageSnippet`) in `prisma.$transaction`, and `new_message` is emitted to room `conversation-C1`

Evidence: `nexcart-be/src/modules/chat/chat.controller.ts`, `nexcart-be/src/modules/chat/infrastructure/gateways/chat.gateway.ts`, `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`, `nexcart-be/src/modules/chat/domain/entities/conversation.entity.ts`

## Flow

1. **HTTP API (`@Controller('chat')`)**: `ChatController` delegates all database orchestration and authorization checks to `ChatDomainService` (no direct `PrismaService` injection in the controller):
   - `GET /chat/conversations`: `ChatDomainService.listUserConversations` resolves user participation (`Buyer` ID plus all active `shopIds` when user `role === Role.ADMIN`) and lists conversations with latest message and batched `prisma.message.groupBy` unread counts (`limit` clamped 1..50).
   - `POST /chat/conversations`: `ChatDomainService.initiateConversation` verifies buyer profile and shop existence, then gets or creates the unique `(buyerId, shopId)` conversation.
   - `GET /chat/conversations/:id` & `GET /chat/conversations/:id/messages`: `ChatDomainService.getConversationForUser` / `getConversationMessagesForUser` verify participant access, return chronological messages (`limit` clamped 1..100, optional `before` cursor), and mark unread messages from other senders as read.
   - `POST /chat/conversations/:id/messages`: `ChatDomainService.sendHttpMessage` verifies participant access and persists the message via `addMessage`; `ChatController` emits `new_message` to `conversation-${id}`.
   - `GET /chat/unread-count`: `ChatDomainService.getUserUnreadCount` counts unread messages sent by other users across all user conversations.
2. **WebSocket Gateway (`namespace: '/chat'`, `@UseGuards(WsAuthGuard)`)**:
   - Connection lifecycle tracks `onlineUsers`, joins `user-${userId}`, and broadcasts `user_online` / `user_offline`.
   - Inbound events: `subscribe_conversation`, `unsubscribe_conversation`, `send_message`, `typing` (broadcasts `typing_status`), and `mark_read` (marks unread messages read and broadcasts `messages_read`).
3. **Frontend & Admin callers**: `nexcart-fe/src/app/layout.tsx` mounts the floating `ChatWidget` (`nexcart-fe/src/components/features/chat/chat-widget.tsx` using `useChat` in `nexcart-fe/src/features/chat/useChat.ts`), and `nexcart-fe/src/app/(buyer)/product/[slug]/product-detail-client.tsx` renders `ChatNowButton` (`chat-now-button.tsx`) to initiate conversations with product context. In `nexcart-admin/`, `nexcart-admin/src/app/(dashboard)/chat/page.tsx` renders the shop-side `/chat` inbox via `GET /chat/conversations`, `GET /chat/conversations/:id/messages`, and `POST /chat/conversations/:id/messages`.

## State changes

- `conversations`: created per unique `(buyerId, shopId)`; `lastMessageAt` and `lastMessageSnippet` updated atomically on each new message.
- `messages`: created with `isRead = false` and `type` (`TEXT | IMAGE | PRODUCT_CARD`); flipped to `isRead = true` for `senderId !== readerId` on `GET .../messages`, `subscribe_conversation`, or `mark_read`.

## Side effects

- Socket.IO broadcasts on `/chat`: `user_online`, `user_offline`, `new_message`, `typing_status`, `messages_read`.
- Atomic PostgreSQL transactions via `prisma.$transaction` on message sends.

## Authorization & constraints

- HTTP routes require the global `ClerkAuthGuard`, and WebSocket connections require `WsAuthGuard` (`nexcart-be/src/common/guards/ws-auth.guard.ts`); `ChatController` resolves internal `userId` (`requireUserId(user)`) and `WsAuthGuard` assigns internal `userId` to `client.data.user.sub`.
- `SendMessageDto` validates `content` (string) and optional `type` (`TEXT | IMAGE | PRODUCT_CARD`, default `TEXT`).

## Error paths

- `401 Unauthorized`: missing or invalid Clerk JWT (`ClerkAuthGuard` / `WsAuthGuard`).
- `403 Forbidden`: non-participant accessing conversation, or non-buyer initiating a conversation.
- `404 Not Found`: unknown conversation or shop ID.
- WebSocket error acks: `{ error: 'Access denied' }` or `{ error: 'Failed to send message' }`.

## Tests

- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.spec.ts` (covers batched `groupBy` unread-count listing and `initiateConversation` buyer/shop validation under Jest 29).

## Related

- [Architecture overview](../architecture/overview.md)
- [IAM & Users](iam.md)
- [Store (Shops)](store.md)

## Sources

- `nexcart-be/prisma/schema.prisma`
- `nexcart-be/src/common/guards/ws-auth.guard.ts`
- `nexcart-be/src/modules/chat/application/dtos/create-conversation.dto.ts`
- `nexcart-be/src/modules/chat/application/dtos/send-message.dto.ts`
- `nexcart-be/src/modules/chat/chat.controller.ts`
- `nexcart-be/src/modules/chat/domain/entities/conversation.entity.ts`
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.spec.ts`
- `nexcart-be/src/modules/chat/domain/services/chat-domain.service.ts`
- `nexcart-be/src/modules/chat/infrastructure/gateways/chat.gateway.ts`
- `nexcart-be/src/modules/iam/infrastructure/guards/clerk-auth.guard.ts`
- `nexcart-fe/src/app/layout.tsx`
- `nexcart-fe/src/app/(buyer)/product/[slug]/product-detail-client.tsx`
- `nexcart-fe/src/components/features/chat/chat-now-button.tsx`
- `nexcart-fe/src/components/features/chat/chat-widget.tsx`
- `nexcart-fe/src/features/chat/chat.service.ts`
- `nexcart-fe/src/features/chat/useChat.ts`
- `nexcart-admin/src/app/(dashboard)/chat/page.tsx`
- `nexcart-admin/src/components/layout/AdminLayout.tsx`
