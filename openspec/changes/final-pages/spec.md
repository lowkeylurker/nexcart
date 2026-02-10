# Role
Act as a Senior Frontend Developer focusing on Dashboard UI and User Account Management.

# Task
Implement the User Account Portal and Seller Order Management pages in `nexcart-fe`.

# Context
- **Stack:** Next.js 15, Shadcn UI.
- **Backend:** `SalesModule` (Orders), `IamModule` (User Profile).
- **Goal:** Complete the loop so users can track orders and sellers can process them.

# Requirements

## 1. Feature: Buyer Account Portal (`/account`)

### A. Layout (`src/app/(buyer)/account/layout.tsx`)
- **Sidebar:** Navigation menu (Profile, My Orders, Address Book, Change Password).
- **Mobile:** Sidebar becomes a dropdown or horizontal scroll tab on top.

### B. Pages
- **`/account/profile`:**
    - Form to edit Name, Avatar, Phone, Email.
- **`/account/addresses`:**
    - List of saved addresses.
    - Modal to Add/Edit Address (Name, Phone, City/District/Ward selectors).
    - Toggle "Set as Default".
- **`/account/orders`:**
    - **Tabs:** All, Pending, Shipping, Completed, Cancelled.
    - **List Item:** Shows Product Thumbnail, Shop Name, Total Price, Status Badge.
    - **Action:** "Track Order" (Link to `/track-order`), "Rate Product" (If completed).

## 2. Feature: Seller Order Management (`/seller/orders`)

### A. Layout
- This belongs in the Seller Dashboard layout.
- **UI:** A Data Table (Shadcn `DataTable`) is best here.

### B. Logic & Actions
- **Columns:** Order ID, Buyer Name, Total, Date, Status, Payment Status.
- **Filters:** By Status (Pending, To Ship, etc.), Date Range.
- **Row Actions (Critical):**
    - If `PENDING`: Show **"Accept Order"** (Calls API `POST /sales/orders/:id/accept`).
    - If `ACCEPTED`: Show **"Ship Order"** (Input Tracking Number -> API `POST /sales/orders/:id/ship`).
    - If `SHIPPING`: Show **"Complete"** (Usually system auto-completes, but Seller needs to see status).
    - **"Cancel"**: With reason input.

## 3. Feature: Checkout Result (`/checkout/result`)

### A. Page (`src/app/(buyer)/checkout/result/page.tsx`)
- **Params:** `?status=success&orderId=xyz` or `?status=failed`.
- **UI (Success):**
    - Big Green Checkmark.
    - "Thank you for your purchase!".
    - Buttons: "View Order" (Go to `/account/orders`) or "Continue Shopping".
- **UI (Failed):**
    - Red Alert Icon.
    - "Payment Failed".
    - Button: "Try Again" (Back to Checkout).

## 4. Feature: Custom 404 (`src/app/not-found.tsx`)
- **UI:** A fun illustration (e.g., an empty shopping cart or a lost robot).
- **Content:** "Oops! Page not found."
- **Action:** Button "Back to Home".

# Output

## Frontend Code
1.  Code for `/account/layout.tsx` (Sidebar Layout).
2.  Code for `/account/orders/page.tsx` (Order History List).
3.  Code for `/seller/orders/page.tsx` (Seller Order Table with Actions).
4.  Code for `/checkout/result/page.tsx`.
5.  Code for `/not-found.tsx`.