# Role
Act as a Senior Full-stack AI Engineer.

# Task
Implement a **RAG (Retrieval-Augmented Generation) Chatbot** across the full stack.
- **Backend (`nexcart-be`):** Use Google Gemini (Free Tier) for Embeddings & Generation, and `pgvector` for storage.
- **Frontend (`nexcart-fe`):** A floating Chat Widget that allows users to query product information.

# Context
- **Stack:** NestJS (Backend), Next.js 15 (Frontend).
- **AI Provider:** Google Gemini API (`@google/generative-ai`).
- **Vector DB:** PostgreSQL with `vector` extension.
- **Embedding Model:** `text-embedding-004` (Output dimension: **768**).
- **Chat Model:** `gemini-1.5-flash` (Fast & Cost-effective).

# Requirements

## PART 1: Backend (`nexcart-be`)

### 1. Database Schema (`schema.prisma`)
- Ensure `vector` extension is enabled in PostgreSQL migration.
- Add Model `ProductEmbedding`:
    - `id`: UUID.
    - `productId`: String (Relation to Product).
    - `content`: Text (Concatenated string of Name + Description + Price + Attributes).
    - `vector`: Unsupported("vector(768)") - *Note: Gemini uses 768 dimensions, NOT 1536 like OpenAI.*
    - `createdAt`: DateTime.
    - *Constraint:* One embedding per product.

### 2. Infrastructure Layer (`src/modules/ai/infrastructure/`)

#### A. Gemini Provider (`gemini.provider.ts`)
- **Lib:** `@google/generative-ai`.
- **Config:** Read `GEMINI_API_KEY` from env.
- **Methods:**
    - `embedText(text: string): Promise<number[]>`
        - Model: `text-embedding-004`.
        - Logic: Return the `values` array from embedding result.
    - `generateCompletion(prompt: string): Promise<string>`
        - Model: `gemini-1.5-flash`.
        - Logic: Call `model.generateContent(prompt)`.

#### B. Vector Repository (`prisma-vector.store.ts`)
- **Method `searchSimilar(vector: number[], limit: number)`:**
    - Use `Prisma.$queryRaw`.
    - SQL Logic:
      ```sql
      SELECT p.id, p.name, pe.content, (1 - (pe.vector <=> $1::vector)) as similarity
      FROM "ProductEmbedding" pe
      JOIN "Product" p ON pe."productId" = p.id
      ORDER BY pe.vector <=> $1::vector
      LIMIT $2;
      ```
    - *Note:* Ensure input vector is cast to `::vector` in SQL.

### 3. Application Layer (`src/modules/ai/application/`)

#### A. Seed Script (`src/modules/ai/scripts/seed-embeddings.ts`)
- **Goal:** Index existing products.
- **Logic:**
    1. Fetch all products.
    2. Loop through them.
    3. **Crucial:** Add a `sleep(2000)` (2 seconds) delay between items to respect Gemini Free Tier rate limits (RPM).
    4. Create content string -> Embed -> Save to DB.

#### B. Chat Service (`chat.service.ts`)
- **Method `processUserQuery(message: string)`:**
    1. **Embed:** Call `GeminiProvider.embedText(message)`.
    2. **Retrieve:** Call `VectorStore.searchSimilar(vector, 3)`.
    3. **Prompt Engineering:**
       ```text
       You are NexCart AI Assistant.
       Context (Products found in store):
       ${searchResults.map(p => `- ${p.name}: ${p.content}`).join('\n')}

       User Question: ${message}

       Answer politely based on the context. If the product is not in the list, suggest general categories. Include price if available.
       ```
    4. **Generate:** Call `GeminiProvider.generateCompletion(prompt)`.
    5. **Return:** `{ response: string, sources: Product[] }`.

### 4. API Endpoint (`ai.controller.ts`)
- `POST /ai/chat`:
    - Body: `{ message: string }`.
    - Response: `{ text: string, relatedProducts: [] }`.

---

## PART 2: Frontend (`nexcart-fe`)

### 1. UI Components (`src/components/ai-chat/`)

#### A. `ChatWidget.tsx` (The Container)
- **Position:** Fixed `bottom-4 right-4`. z-index 50.
- **State:** `isOpen` (boolean).
- **UI:**
    - **Closed:** A circular button with a "Sparkles" or "Bot" icon.
    - **Open:** A card (width 350px, height 500px) with Header, MessageList, and Input.

#### B. `MessageBubble.tsx`
- **Props:** `role` ('user' | 'bot'), `content` (string).
- **Style:**
    - User: Blue background, right aligned.
    - Bot: Gray background, left aligned. Markdown support preferred.

#### C. `ChatInput.tsx`
- Input field + Send button.
- Handle `Enter` key to send.
- Disable when `isLoading`.

### 2. Logic Hook (`src/hooks/useAiChat.ts`)
- **State:** `messages[]`, `isLoading`.
- **Method `sendMessage(text)`:**
    1. Add user message to state.
    2. Set loading true.
    3. Call API `POST ${BACKEND_URL}/ai/chat`.
    4. Add bot response to state.
    5. Set loading false.

### 3. Global Integration (`src/app/layout.tsx`)
- Mount `<ChatWidget />` inside the root layout so it appears on every page.

# Output

## Backend (`nexcart-be`)
1.  Prisma Schema snippet for `ProductEmbedding`.
2.  Code for `GeminiProvider`.
3.  Code for `ChatService` (RAG Logic).
4.  Code for `seed-embeddings.ts`.

## Frontend (`nexcart-fe`)
1.  Code for `ChatWidget.