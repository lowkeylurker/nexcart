# Role
Act as a Senior Full-stack Architect specializing in Real-time Communication Systems.

# Task
Implement a **P2P Chat System** allowing Buyers to communicate directly with Sellers.

# Context
- **Backend:** NestJS with Socket.IO Gateway.
- **Frontend:** Next.js with `socket.io-client`.
- **Database:** PostgreSQL (Prisma).
- **Scope:** - Real-time messaging.
    - Conversation management (Inbox).
    - "Contextual Chat": Start chat from a specific Product or Order.

# Requirements

## PART 1: Backend (`nexcart-be`)

### 1. Database Schema (Prisma)
Add to `schema.prisma`:
- **Model `Conversation`:**
    - `id`: UUID.
    - `buyerId`: String (Relation to User).
    - `shopId`: String (Relation to Shop/Seller).
    - `lastMessageAt`: DateTime (For sorting inbox).
    - `lastMessageSnippet`: String? (Preview text).
    - `metadata`: JSON? (e.g., `{ contextProductId: "xyz" }`).
    - `createdAt`: DateTime.
    - `updatedAt`: DateTime.
    - *Index:* `@@unique([buyerId, shopId])` (One conversation per buyer-shop pair).
- **Model `Message`:**
    - `id`: UUID.
    - `conversationId`: Relation.
    - `senderId`: String (User ID).
    - `content`: Text.
    - `type`: Enum (`TEXT`, `IMAGE`, `PRODUCT_CARD`).
    - `isRead`: Boolean (Default false).
    - `createdAt`: DateTime.

### 2. Domain Layer (`src/modules/chat/domain/`)
- **Aggregate Root: `Conversation`**
    - Method: `addMessage(content, senderId)`.
    - Method: `markAsRead(readerId)`.
- **Domain Service: `ChatService`**
    - Logic: Ensure only the Buyer or the Shop Owner can access the conversation.

### 3. Infrastructure Layer (Socket Gateway)
- **`ChatGateway` (`@WebSocketGateway`)**
    - **Namespace:** `/chat`.
    - **Auth:** Validate JWT from handshake headers.
    - **Events:**
        - `subscribe_conversation`: Client joins room `conversation_{id}`.
        - `send_message`: Client sends payload `{ conversationId, content, type }`.
            - Server saves to DB.
            - Server emits `new_message` to room.
            - Server emits `notification` to receiver if offline.
        - `typing`: Emits `typing_status` to room.

### 4. Application Layer (HTTP API)
- `GET /chat/conversations`: List my conversations (Buyer sees Shops, Seller sees Buyers).
- `GET /chat/conversations/:id/messages`: Load history (Paginated).
- `POST /chat/conversations`: Create or Get existing conversation (Idempotent).
    - Input: `{ shopId, contextProductId? }`.

---

## PART 2: Frontend (`nexcart-fe`)

### 1. UI Components
- **`ChatWidget` (Buyer Side):**
    - Floating button (bottom-right).
    - Expands to show Conversation List or Active Chat.
- **`SellerChatDashboard` (Seller Side):**
    - Full-page layout (`/seller/chat`).
    - Sidebar: List of Buyers (Sorted by newest message).
    - Main Area: Message Thread.
- **`MessageBubble`:**
    - Distinguish "Me" (Right/Blue) vs "Other" (Left/Gray).
    - Support rendering `PRODUCT_CARD` type (Small preview of product user asked about).

### 2. Logic & State (Zustand + React Query)
- **`useChatStore`:**
    - State: `activeConversationId`, `onlineUsers`.
    - Actions: `setActiveConversation`, `addRealtimeMessage`.
- **Integration:**
    - **"Chat Now" Button (Product Page):**
        - On click: Call API `POST /chat/conversations` with `shopId`.
        - Redirect/Open Chat Widget to that conversation.
        - Auto-send a preset message: "Hi, I'm interested in [Product Name]..."

### 3. Socket Integration
- Initialize Socket in `SocketProvider` (from previous steps).
- In `ChatWindow` component:
    - `useEffect`: Join room `conversationId`.
    - Listen for `new_message` -> Append to UI list immediately.

# Output

## Backend
1.  Prisma Schema update.
2.  Code for `ChatGateway` (Socket logic).
3.  Code for `ChatController` (HTTP History fetching).

## Frontend
1.  Code for `ChatWindow` component.
2.  Code for `ConversationList` component.
3.  Code for `useChat` custom hook (API + Socket logic combined).