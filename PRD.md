# Product Requirements Document (PRD): NexCart Badminton Shop

**Version:** 1.0 (Single-Shop Pivot)  
**Scope:** E-commerce platform for a single specialized badminton store (rackets, shoes, apparel, shuttlecocks, strings, bags & accessories) across `nexcart-fe/` (Buyer Storefront), `nexcart-admin/` (Shop Operations Portal), and `nexcart-be/` (NestJS + Prisma API).

---

## 1. Product Vision & Goals

Transform the multi-seller NexCart codebase into a focused, high-converting **single-shop badminton retail platform**:
- **For Buyers (`nexcart-fe/`):** Browse rackets and gear by technical specs (weight/grip `3U/4U-G5`, stiffness, max tension, brand), consult the AI Racket Advisor for playstyle fit, chat directly with the shop, check out smoothly via **COD** or **PayOS**, and track order fulfillment in real time.
- **For Shop Staff & Admin (`nexcart-admin/`):** Operate the entire store from one dashboard—manage products, SKU variants, warehouse stock, order lifecycle, customer inquiries (chat), and fulfillment without multi-seller overhead.

---

## 2. Target Personas

| Persona | Application | Core Responsibilities |
| --- | --- | --- |
| **Buyer (Người chơi cầu lông)** | `nexcart-fe/` | Discover gear by specs, ask AI advisor, manage cart/addresses, pay via COD or PayOS, track delivery, chat with shop support. |
| **Admin / Shop Staff** | `nexcart-admin/` | Manage catalog & SKU inventory, confirm & ship orders (`GHN`/`GHTK`), handle PayOS reconciliation, respond to customer chat. |

---

## 3. Scope Summary (Multi-Seller → Single-Shop Pivot)

### In Scope — MVP
1. **Single-Shop Architecture Simplification:**
   - Replace multi-seller onboarding (`Seller` registration, `/seller/*` pages, `/users/sellers` admin approval) with a **single default store profile** (warehouse pickup address, hotline, shipping settings).
   - Remove the standalone `/seller/*` portal from `nexcart-fe/`; shop operations live exclusively in `nexcart-admin/`.
2. **Badminton Catalog & Technical Filtering (`CatalogModule`):**
   - Categories: Vợt cầu lông, Giày cầu lông, Quần áo, Quả cầu lông, Cước & Quấn cán, Túi / Balo & Phụ kiện.
   - Brands: Yonex, Victor, Li-Ning, Mizuno, Kumpoo, etc.
   - Variants (`ProductVariant`): unique SKU per spec (`4U-G5`, `3U-G5`, shoe size, shirt size, color), price, discount, weight/dimensions for shipping.
   - Technical specs (`ProductSpecification`): balance point (head-heavy/even/head-light), shaft stiffness, max tension (lbs/kg), frame material.
3. **SKU Inventory Control (`InventoryModule`):**
   - Optimistic-lock stock reservation on checkout, compensating release on failure/cancellation, sale confirmation on payment completion, and admin manual stock adjustment with immutable `stock_transactions` ledger.
4. **Cart & Order Lifecycle (`SalesModule`):**
   - Synchronize `nexcart-fe/` API calls with `nexcart-be/` (`AddToCartDto`, `PlaceOrderDto`, address selection, `GHN`/`GHTK` shipping method & fee).
   - Add `idempotencyKey` deduplication on `POST /orders/place` and ownership checks on cart item mutations / order lookup.
5. **Payments — COD & PayOS (`PaymentModule`):**
   - Retain `COD` for cash-on-delivery orders.
   - Integrate **PayOS** (`POST /payments/init` with `method: 'PAYOS'` returning PayOS `checkoutUrl` / VietQR data; `POST /payments/webhook/payos` verifying PayOS checksum signature, updating `Payment` + `payment_transactions`, and triggering `PaymentCompletedEvent` / `PaymentFailedEvent` to sync `Order` & `Inventory`).
6. **Real-Time Notifications & Customer Support Chat (`NotificationModule`, `ChatModule`):**
   - Align FE notification client with BE (`PATCH /notifications/:id/read` and Socket.IO `'server:new_notification'`).
   - Move shop-side `/chat` inbox into `nexcart-admin/` so staff reply directly to buyers.
7. **AI Badminton Advisor & Recommendations (`AiModule`, `RecommendationModule`):**
   - Keep Gemini RAG shopping assistant (`POST /ai/chat`) tuned with badminton product specifications and `pgvector` similarity / best-seller recommendations.
8. **Admin Operations Wiring (`nexcart-admin/`):**
   - Connect real BE endpoints for Dashboard metrics, Catalog CRUD (`/catalog/products`, `/categories`, `/brands`), Inventory adjustments (`/inventory`), Order status transitions (`/orders`), Customers (`/users/customers`), and Shop Chat.

### Out of Scope — Cut or Deferred from MVP
- **Removed from MVP:** Social Video Reviews & Feed (`SocialModule` / `/feed`, `/social/*`).
- **Removed from MVP:** Multi-seller marketplace features (multiple seller accounts, seller payout splitting, `/seller/*` portal, `/users/sellers` moderation).
- **Deferred to Phase 2:**
  - Promotion & Coupon engine (`PromotionModule`, flash sales, discount codes).
  - Real transactional email dispatch (`NullEmailService` -> SMTP/Resend).
  - Custom racket stringing add-on service selector (cước + số kg) as structured order-item options.
  - Multi-branch physical store pickup inventory.

---

## 4. Key User Flows (MVP)

1. **Product Discovery → AI Advice → Cart:** Buyer filters rackets by brand/price/specs or asks the AI chat widget *"Tư vấn vợt 4U đánh đôi công thủ toàn diện dưới 3 triệu"*, views variant stock in real time, and adds `SKU` to cart.
2. **Checkout → Stock Reserve → PayOS Payment:** Buyer selects saved delivery address and `GHN`/`GHTK` shipping -> `POST /orders/place` reserves stock atomically -> `POST /payments/init` (`PAYOS`) opens PayOS QR checkout -> PayOS webhook confirms payment -> Order becomes `CONFIRMED` (`PAID`), stock `SOLD`, and notification pushes to Buyer via `/notifications`.
3. **Failure / Timeout Compensation:** If PayOS webhook reports failure/cancellation (or order save fails after reservation), `InventoryServiceAdapter.releaseStock` restores available stock automatically.
4. **Admin Fulfillment:** Shop staff sees new paid/COD order in `nexcart-admin/`, confirms packaging/shipping updates, and responds to buyer questions in the integrated Chat tab.

---

## 5. Non-Functional & Technical Constraints

- **API Contract Consistency:** `nexcart-fe/` and `nexcart-admin/` must unwrap BE `ResponseInterceptor` envelopes (`{ status, message, data, timestamp, path }`).
- **Authentication:** Clerk JWT on `nexcart-fe/` and `nexcart-be/` (`ClerkAuthGuard` / `RolesGuard`); `admin_token` or unified `ADMIN` role enforcement on `nexcart-admin/`.
- **Design System:** Follow the theme tokens and Hallmark Floor rules locked in [DESIGN.md](DESIGN.md).
- **Testing:** Maintain Jest unit test coverage for core transactional handlers (`nexcart-be/` `npm run test`) plus integration verification for PayOS signature verification and FE/Admin contract fixes.

---

## 6. Success Criteria for MVP Release

- End-to-end buyer journey (Browse -> AI Advisor -> Add to Cart -> Place Order -> Pay via PayOS sandbox or COD -> Receive real-time notification) works with zero mocked API routes on core flows.
- Zero multi-seller dead UI routes exposed in buyer navigation or admin sidebar.
- All PayOS webhooks validate signatures strictly (`400` on invalid checksum) and remain idempotent under duplicate delivery.
- Backend `npm run test`, `npx tsc --noEmit`, `npm run build` and Frontend/Admin `npm run build` pass cleanly.

---

## 7. References

- Architecture & Domains Wiki: [docs/llm/INDEX.md](docs/llm/INDEX.md)
- Backend DDD + CQRS Guide: [nexcart-be/README.md](nexcart-be/README.md)
- Design System: [DESIGN.md](DESIGN.md)
