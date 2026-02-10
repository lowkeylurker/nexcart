# Role
Act as a Senior Full-stack Architect specializing in E-commerce Pricing Engines.

# Task
Implement the **Promotion Feature** across the entire stack (`nexcart-be` and `nexcart-fe`).
This feature allows Admins/Sellers to create discount rules and Buyers to apply coupons during checkout.

# Context
- **Backend:** NestJS (Strict DDD). Module `promotion` does not exist yet.
- **Frontend:** Next.js 15 (Shadcn UI).
- **Goal:**
    1.  **Backend:** Calculate discounts accurately based on rules (Percentage, Fixed Amount, Min Order Value).
    2.  **Frontend (Seller):** UI to manage promotions.
    3.  **Frontend (Buyer):** UI to input coupon codes and see discount applied in Cart/Checkout.

# Requirements

## PART 1: Backend (`nexcart-be`)

### 1. Database Schema (Prisma)
Add to `schema.prisma`:
- **Model `Promotion`:**
    - `id`: UUID.
    - `code`: String (Unique, Indexed). Example: "SUMMER2024".
    - `type`: Enum (`COUPON`, `AUTOMATIC`).
    - `discountType`: Enum (`PERCENTAGE`, `FIXED_AMOUNT`).
    - `value`: Decimal (e.g., 10.0).
    - `maxDiscount`: Decimal? (Cap for percentage, e.g., max 50k).
    - `minOrderValue`: Decimal (Constraint).
    - `startDate`: DateTime.
    - `endDate`: DateTime.
    - `usageLimit`: Int? (Global limit).
    - `usedCount`: Int (Default 0).
    - `isActive`: Boolean.
    - `shopId`: String? (If null, it's a platform-wide promotion).
- **Model `PromotionUsage`:**
    - `id`: UUID.
    - `promotionId`: Relation.
    - `userId`: String.
    - `orderId`: String.
    - `usedAt`: DateTime.

### 2. Domain Layer (`src/modules/promotion/domain/`)
- **Aggregate Root: `Promotion`**
    - **Methods:**
        - `isApplicable(cartTotal: number): boolean`: Checks dates, minOrderValue, usageLimit.
        - `calculateDiscount(cartTotal: number): number`: Returns the deduction amount.
            - *Logic:* If Percentage -> `min(total * value / 100, maxDiscount)`. If Fixed -> `value`.
- **Service: `PromotionCalculator`**
    - Input: `Cart` object.
    - Output: `{ discountAmount: number, appliedCode: string }`.

### 3. Application Layer (`src/modules/promotion/application/`)
- **Commands:**
    - `CreatePromotionCommand` (DTO: code, type, value, dates...).
    - `ApplyCouponCommand` (DTO: code, cartTotal).
        - Logic: Find promotion -> Check validity -> Return predicted discount.
- **Events:**
    - Listen to `OrderCreatedEvent` (from Sales) -> Increment `usedCount` and create `PromotionUsage` record.

### 4. API Endpoints (`src/modules/promotion/presentation/`)
- `POST /seller/promotions`: Create new promotion (Protected: Seller/Admin).
- `GET /seller/promotions`: List promotions.
- `POST /promotions/validate`: Public endpoint for Checkout UI.
    - Body: `{ code: string, cartTotal: number }`.
    - Response: `{ valid: boolean, discountAmount: number, message: string }`.

---

## PART 2: Frontend (`nexcart-fe`)

### 1. Seller Dashboard (`/seller/promotions`)
- **List Page:** Table showing Active/Expired promotions, usage count.
- **Create/Edit Page:**
    - Form using `react-hook-form` + `zod`.
    - **Fields:**
        - Code (Uppercase input).
        - Discount Type (Select: %, Fixed).
        - Value (Number).
        - Min Order Value.
        - Date Range Picker (Start - End).
        - Usage Limit.

### 2. Buyer Integration (`Cart` & `Checkout`)
- **State:** Update `useCartStore` to hold `couponCode` and `discountAmount`.
- **Component: `CouponInput`**
    - Input field + "Apply" button.
    - **Logic:**
        - On click "Apply": Call `POST /promotions/validate`.
        - If valid: Update Store state -> Recalculate Total Display.
        - If invalid: Show error toast (Sonner).
- **Summary Component:**
    - Update `OrderSummary` to display:
        - Subtotal: $100
        - Discount (SUMMER20): -$10
        - Total: $90

### 3. API Client
- Add methods to `src/lib/api.ts`:
    - `createPromotion(data)`
    - `getPromotions()`
    - `validateCoupon(code, total)`

# Output

## Backend Code
1.  Prisma Schema snippet.
2.  Code for `Promotion` Domain Entity (logic heavy).
3.  Code for `PromotionController`.

## Frontend Code
1.  Code for `CouponInput.tsx` component.
2.  Code for `CreatePromotionForm.tsx`.
3.  Code for `useCartStore.ts` update (handling discounts).