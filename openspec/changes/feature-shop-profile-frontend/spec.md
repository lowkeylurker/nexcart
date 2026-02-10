# Role
Act as a Senior Frontend Architect specializing in E-commerce User Experience and Layout Design.

# Task
Implement the **Public Shop Profile** page (Seller Storefront) on the Buyer side (`nexcart-fe`).
This page allows buyers to view a seller's brand identity, browse their specific products, watch their reels, and collect their coupons.

# Context
- **Route:** `/shop/[slug]` (e.g., `/shop/nike-official`).
- **Backend:** Data comes from `StoreModule` (Profile), `CatalogModule` (Products), `PromotionModule` (Coupons), and `SocialModule` (Reels).
- **Design System:** Follow strict minimalist design (`@design-system.md`).

# Requirements

## 1. Backend Adjustments (`nexcart-be`)
- **Store Module:** Ensure `GET /store/public/:slug` returns:
    - Shop info (Name, Logo, Cover, Description).
    - Aggregate metrics (Rating, Follower Count, Response Time).
- **Catalog Module:** Ensure `GET /catalog/products` accepts `shopId` filter.

## 2. Frontend Page Layout (`src/app/(buyer)/shop/[slug]/page.tsx`)
- **Structure:**
    - **Header (Shop Info):** A prominent banner area.
    - **Navigation:** Sticky Tabs (Home, Products, Reels, About).
    - **Content:** Dynamic content based on active tab.

## 3. Key Components

### A. Shop Header (`src/components/shop/ShopHeader.tsx`)
- **Visuals:**
    - Background Cover Image (Ratio 3:1).
    - Avatar/Logo (Circular, overlapping the cover).
- **Info Area:**
    - Shop Name (H1).
    - Stats Row: `⭐ 4.8 Rating` | `👥 1.2k Followers` | `💬 98% Chat Response`.
- **Actions:**
    - `Follow` Button (Primary/Outline toggle).
    - `Chat Now` Button (Redirect to Chatbot/Message).
    - `Search in Shop` Input (Filters product list *only* within this shop).

### B. Tab: Home (`ShopHomeTab.tsx`)
- **Voucher Carousel:** Display coupons from `PromotionModule` specifically for this shop.
- **Featured Products:** A section for "Best Sellers" or "New Arrivals" (Top 4-8 items).
- **Shop Description:** Collapsible text area.

### C. Tab: All Products (`ShopProductsTab.tsx`)
- **Layout:** Sidebar (Category Filter specific to Shop) + Grid (Product Cards).
- **Sorting:** Price, Newest, Best Selling.
- **Pagination:** Infinite scroll or standard pagination.

### D. Tab: Reels (`ShopReelsTab.tsx`)
- **Layout:** Grid of vertical video thumbnails.
- **Interaction:** Clicking a thumbnail opens a Modal/Overlay to play the video (reusing `VideoReel` component logic).

## 4. State Management
- Use **TanStack Query** to fetch shop details based on `slug`.
- **SEO:** The main page (`page.tsx`) must fetch basic Shop Info on the **Server** to generate Metadata (Title, Description, OpenGraph Image).

# Output

## Backend
1.  Code for `StorePublicController` (Endpoints for public shop data).

## Frontend
1.  Code for `ShopHeader` component.
2.  Code for `ShopVoucherCard` component.
3.  Code for the main page `/shop/[slug]/page.tsx`.
4.  Code for `ShopProductsTab` component (Reusing existing ProductGrid but with shop filter).