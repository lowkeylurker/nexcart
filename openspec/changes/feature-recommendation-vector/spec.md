# Role
Act as a Data Engineer and Backend Developer.

# Task
Implement a **Content-Based Product Recommendation System** using the existing `pgvector` infrastructure.

# Context
- **Infrastructure:** NestJS, PostgreSQL (`pgvector`), Gemini Embeddings (`text-embedding-004`).
- **Existing Asset:** The `ProductEmbedding` table (created for RAG Chatbot) already contains vectors for products.
- **Goal:**
    1.  **"Similar Products":** On Product Detail Page, show items visually/contextually similar.
    2.  **"For You":** On Home Page, recommend products based on user's recent browsing history (stored in Cookie/LocalStorage).

# Requirements

## PART 1: Backend (`nexcart-be`)

### 1. Module Setup (`src/modules/recommendation/`)
- Create a new module `RecommendationModule`.
- Import `AiModule` (to access `GeminiProvider` if needed) and Prisma.

### 2. Infrastructure Layer (`recommendation.repository.ts`)
- **Method `findSimilarByVector(vector: number[], excludeId: string, limit: number)`:**
    - Execute Raw SQL using `<=>` (Cosine Distance).
    - Logic:
      ```sql
      SELECT p.*
      FROM "ProductEmbedding" pe
      JOIN "Product" p ON pe."productId" = p.id
      WHERE p.id != $2
      ORDER BY pe.vector <=> $1::vector
      LIMIT $3;
      ```

- **Method `findSimilarById(productId: string, limit: number)`:**
    - Logic:
        1. Fetch the vector of the given `productId` from `ProductEmbedding`.
        2. If not found, return empty array (or fallback to category-based fetch).
        3. Call `findSimilarByVector` with that vector.

### 3. Application Layer (`recommendation.service.ts`)
- **Feature 1: Similar Products**
    - `getSimilarProducts(productId: string)`: Calls Repository `findSimilarById`.

- **Feature 2: Personalized "For You" (Hybrid Approach)**
    - Input: `recentProductIds` (Array of strings sent from Frontend).
    - Logic:
        1. If list is empty -> Return "Best Sellers" (Query `OrderItems` count).
        2. If list has items -> Take the **last viewed product ID**.
        3. Call `findSimilarById(lastViewedId)`.
        4. *Advanced (Optional):* Calculate the average vector of the last 3 viewed products and search based on that "User Vector". For now, stick to "Last Viewed" for simplicity.

### 4. API Endpoints (`recommendation.controller.ts`)
- `GET /recommendations/similar/:productId`: Public.
- `POST /recommendations/for-you`:
    - Body: `{ recentIds: string[] }`.
    - Returns: `Product[]`.

---

## PART 2: Frontend (`nexcart-fe`)

### 1. Tracking User History (`src/hooks/useViewHistory.ts`)
- **Logic:** Use `localStorage` to store an array of `viewedProductIds` (Max 10 items).
- **Effect:** Whenever user visits `/product/[slug]`, add that ID to the list (remove duplicates, keep latest at front).

### 2. Component: `SimilarProducts.tsx` (For Product Detail)
- **Props:** `currentProductId`.
- **Fetch:** `GET /recommendations/similar/${currentProductId}`.
- **UI:** A horizontal scroll carousel of Product Cards.

### 3. Component: `RecommendedForYou.tsx` (For Home Page)
- **Logic:**
    - Read `viewedProductIds` from localStorage.
    - Call `POST /recommendations/for-you` with these IDs.
- **UI:** Grid layout section "Gợi ý cho bạn".
- **Fallback:** If API returns empty, hide section or show "New Arrivals".

# Output

## Backend
1.  Code for `RecommendationRepository` (Raw SQL vector search).
2.  Code for `RecommendationService`.
3.  Code for `RecommendationController`.

## Frontend
1.  Code for `useViewHistory` hook.
2.  Code for `SimilarProducts` component.
3.  Code for `RecommendedForYou` component.