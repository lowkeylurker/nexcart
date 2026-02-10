# Role
Act as a Senior Frontend Engineer focusing on UX/UI Polish and System Integration.

# Task
Implement the final "connective tissue" features for the Frontend: Real-time sockets, File Uploads, SEO, and Global Feedback.

# Context
- **Framework:** Next.js 15.
- **UI:** Shadcn UI.
- **Backend:** NestJS Gateway (Socket.IO) is ready.

# Requirements

## 1. Real-time Integration (Socket.IO)
- **Install:** `socket.io-client`.
- **Provider:** Create `src/providers/SocketProvider.tsx`.
    - Connect to Backend URL.
    - Handle authentication (send JWT token in handshake auth).
    - Provide a `useSocket()` hook for components to subscribe to events.
- **Integration:**
    - In `Navbar`: Listen to `notification:new` event -> Increment badge count.
    - In `SellerDashboard`: Listen to `order:created` -> Show toast "New Order Received".

## 2. File Upload Component (`src/components/ui/image-upload.tsx`)
- **Library:** Use `react-dropzone` or standard input.
- **Features:**
    - Drag & drop zone.
    - Grid view of uploaded images with "X" button to remove.
    - **Logic:** Should accept a `value` (array of strings) and `onChange` prop to integrate with React Hook Form.
    - *Note:* Mock the upload API call for now (return a fake URL after 1s) OR integrate with the actual backend upload endpoint if ready.

## 3. Global Feedback (Toasts & Loading)
- **Toast:** Install `sonner` (Standard for Shadcn).
    - Replace existing `toast` calls (if any) with `sonner`.
    - Add `<Toaster />` to `src/app/layout.tsx`.
- **Loading Skeletons:**
    - Create `src/components/skeletons/ProductSkeleton.tsx`.
    - Create `src/app/(buyer)/product/[slug]/loading.tsx` using the skeleton.
    - Create `src/app/seller/dashboard/loading.tsx`.

## 4. SEO & Metadata (Next.js 15)
- **Global:** Update `src/app/layout.tsx` with default `metadata` (Site name, template title).
- **Dynamic:** Update `src/app/(buyer)/product/[slug]/page.tsx`:
    - Export `generateMetadata({ params })`.
    - Fetch product data (using the same fetcher as the component) to populate Title, Description, and OpenGraph images.

## 5. Error Handling
- Create `src/app/error.tsx`: A generic error boundary UI with a "Try again" button.
- Create `src/app/not-found.tsx`: A custom 404 page (e.g., "Product not found") with a link back to Home.

# Output
1.  Code for `SocketProvider` and `useSocket` hook.
2.  Code for `ImageUpload` component.
3.  Code for `ProductSkeleton` and `loading.tsx`.
4.  Updated `ProductDetail` page with `generateMetadata`.
5.  Code for `error.tsx` and `not-found.tsx`.