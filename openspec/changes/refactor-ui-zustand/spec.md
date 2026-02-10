# Role
Act as a Senior Frontend Architect specializing in React Performance and Clean Architecture.

# Task
Refactor the Frontend codebase to achieve maximum cleanliness by implementing the **Container/Presentation pattern** (via Hooks) and migrating from **Redux to Zustand**.

# Context
- **Current State:** Components contain mixed logic (API calls + UI). State is managed by Redux Toolkit.
- **Target State:**
    - **Logic:** Extracted to Custom Hooks (e.g., `useProductList`).
    - **UI:** Pure functional components using Tailwind CSS 4.
    - **Global State:** Zustand (for Client State only).
    - **Server State:** TanStack Query (Assumed setup).

# Requirements

## 1. State Management Migration (Redux -> Zustand)
- **Action:** Delete `src/redux` folder and uninstall `@reduxjs/toolkit`, `react-redux`.
- **Implement Zustand:** Create `src/stores/` folder.
    - `useUIStore.ts`: Manage UI states like `isSidebarOpen`, `isCartDrawerOpen`, `activeModal`.
    - `useCartStore.ts`: Manage **Client-side** cart interactions (e.g., optimistic item count badge, open/close drawer). *Note: The actual Cart Data fetching is handled by TanStack Query/API.*
- **Pattern:** Use the "Slice Pattern" if stores get large, but keep it simple for now.

## 2. Component Refactoring Strategy (The "Clean" Rule)
Refactor key components (ProductCard, CartDrawer, Navbar) using this structure:
- **Bad:** Component fetching data + handling clicks + rendering HTML.
- **Good:**
    - `use[Feature].ts`: Handles `useQuery`, `useMutation`, `useStore`, and event handlers. Returns `{ data, isLoading, actions }`.
    - `[Feature].tsx`: Calls the hook and renders the UI strictly based on the return values.

## 3. Specific Refactoring Targets

### A. Navbar & Sidebar
- Extract logic to `hooks/useNavigation.ts`.
- Connect to `useUIStore` to toggle menus.
- Ensure the Cart Badge reads from `useCartStore` (or directly from Query cache).

### B. Product List & Card (`src/components/catalog/`)
- Create `useProductList.ts`:
    - encapsulate `useQuery(['products'])`.
    - handle filtering logic.
- Component `ProductList.tsx`: Just maps over data and renders `ProductCard`.

### C. Cart Drawer (Important)
- Move to `src/components/cart/CartDrawer.tsx`.
- Create `useCartDrawer.ts`:
    - Connect to `useUIStore` to check visibility.
    - Connect to `useQuery(['cart'])` to get items.
    - Connect to `useMutation` (add/remove item).
- UI Code must be free of `fetch` or `useEffect`.

## 4. Performance & Clean Code Rules
- **No Prop Drilling:** Use Composition or Context (rarely needed with Zustand/Query) where appropriate.
- **Strict Typing:** All props and store interfaces must be fully typed.
- **Tailwind:** Extract repetitive classes to `@layer components` in CSS or use `cva` (class-variance-authority) for button variants if installed.

# Output
1.  Code for `useUIStore.ts` and `useCartStore.ts` (Zustand).
2.  Refactored `Navbar.tsx` and its hook.
3.  Refactored `CartDrawer.tsx` and its hook.
4.  Shell command to remove Redux dependencies.