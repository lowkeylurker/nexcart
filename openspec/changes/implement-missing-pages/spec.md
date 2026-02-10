# Role
Act as a Senior Frontend Architect specializing in E-commerce UX and Dashboard Design.

# Task
Implement missing critical pages for both Buyer and Seller portals to complete the e-commerce user journey.

# Context
- **Design System:** Strictly follow `@design-system.md` (Spacing, Typography, Colors).
- **State Management:** Use **TanStack Query** for data, **Zustand** for UI state.
- **Components:** Use **Shadcn UI** primitives.

# Requirements

## 1. Buyer Side Additions

### A. Advanced Search Page (`/src/app/(buyer)/search/page.tsx`)
- **Layout:** Sidebar (Filters) + Main (Results Grid).
- **Components:**
    - `FilterSidebar`: Accordions for Price Range (Slider), Categories (Checkbox), Rating (Stars).
    - `SortDropdown`: Price low-high, Newest, Best Selling.
    - `EmptyState`: Friendly illustration when no results found.
- **Logic:** Sync filters with URL Search Params (`?q=keyword&minPrice=100`).

### B. Wishlist Page (`/src/app/user/wishlist/page.tsx`)
- **Layout:** Grid layout similar to Product List but with "Remove" action instead of "Add to Cart".
- **Empty State:** "You haven't saved any items yet" with a "Start Shopping" button.

### C. Address Book (`/src/app/user/addresses/page.tsx`)
- **Function:** CRUD operations for shipping addresses.
- **Components:**
    - `AddressCard`: Shows name, phone, address. Badge for "Default".
    - `AddressFormModal`: Form with validation (Zod) for adding/editing.

### D. User Notifications (`/src/app/user/notifications/page.tsx`)
- **Layout:** List view.
- **Style:** Distinguish between 'Read' (Gray background) and 'Unread' (White/Highlight).
- **Actions:** "Mark all as read".

## 2. Seller Dashboard Additions

### A. Seller Analytics (`/src/app/seller/analytics/page.tsx`)
- **Tech:** Use `recharts` for visualization.
- **Charts:**
    - `RevenueChart`: Area chart showing sales over time (7d, 30d).
    - `TopProducts`: Bar chart or Table of best-selling items.
    - `StatusDistribution`: Pie chart of Order Statuses.
- **Cards:** Summary cards at top (Total Sales, Total Orders, Conversion Rate).

### B. Order Detail (`/src/app/seller/orders/[id]/page.tsx`)
- **Header:** Order ID, Current Status, Actions (Accept, Ship, Cancel).
- **Content:**
    - `CustomerInfoCard`: Buyer name, Shipping Address.
    - `OrderItemsTable`: List of items, quantity, price.
    - `Timeline`: Vertical step progress showing order history.

### C. Inventory Management (`/src/app/seller/inventory/page.tsx`)
- **Focus:** Speed. Editable Table (Data Grid).
- **Columns:** Image, SKU, Name, **Current Stock (Input)**, **Price (Input)**.
- **Action:** "Save Changes" button floating at bottom or per row.

## 3. Shared/Static Components
- **Breadcrumbs:** Implement a global Breadcrumb component based on current route.
- **Pagination:** Reusable Pagination component (Page 1 of 10) for all list pages.

# Output
1.  Code for `FilterSidebar` component.
2.  Code for `/src/app/(buyer)/search/page.tsx`.
3.  Code for `/src/app/user/addresses/page.tsx`.
4.  Code for `/src/app/seller/analytics/page.tsx` (with Recharts).
5.  Code for `/src/app/seller/orders/[id]/page.tsx`.