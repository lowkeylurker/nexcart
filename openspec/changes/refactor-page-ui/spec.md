# Role
Act as a Senior Frontend Engineer with a strong focus on UI Consistency and Pixel-Perfect implementation.

# Task
Refactor the main pages of the application to adhere strictly to the rules defined in `@design-system.md`.
The goal is to make the application look professional, consistent, and "clean" by removing arbitrary styles and using standardized layout patterns.

# Context
- We are using **Shadcn UI** components.
- We have just defined a strict **Design System**.
- Current pages might have mixed padding, inconsistent headings, or hard-coded colors.

# Requirements

## 1. Global Layout Refactoring (`src/app/layout.tsx` & `Container`)
- Ensure the `Navbar` and `Footer` reside outside the main page container if they span full width.
- Create or Refactor a reusable `<Container>` component (if not exists) that applies: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- Apply this `<Container>` to all top-level page wrappers.

## 2. Page-Specific Refactoring

### A. Home Page (`src/app/page.tsx`)
- **Hero Section:** Use a clean layout with a prominent H1 and a Call-to-Action button (Primary). Ensure proper vertical spacing (`py-12`).
- **Featured Products:** Use a Grid Layout: `grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6`.
- **Headings:** Standardize all section titles to H2 style from `@design-system.md`.

### B. Product Listing Page (`/products`)
- **Layout:** Sidebar (Filters) + Main Content (Grid).
- **Mobile:** Ensure filters are hidden behind a Sheet/Drawer on mobile.
- **Product Card:** Refactor `ProductCard` component:
    - Remove complex borders. Use `Card` with `shadow-sm`.
    - Image aspect ratio: Standardize to `aspect-square` or `aspect-[3/4]`.
    - Text: Title truncate at 2 lines. Price should be bold.

### C. Product Detail Page (`/products/[slug]`)
- **Layout:** Two-column layout (`grid-cols-1 lg:grid-cols-2 gap-x-8`).
- **Gallery:** Left column. Sticky if possible.
- **Info:** Right column.
    - H1 for Product Name.
    - Price: Large text (`text-3xl`).
    - Add to Cart: Full width button on mobile.

### D. Cart & Checkout (`/cart`)
- **Layout:** Two-column: Left (Items list) - Right (Order Summary).
- **Summary Card:** Use `Card` component with a distinct background (`bg-slate-50` or `bg-muted/50`) to separate it visually.

## 3. Code Quality Rules
- **Remove Arbitrary CSS:** Delete any `style={{ ... }}` or Tailwind arbitrary values (e.g., `mt-[17px]`).
- **Use Shadcn Components:** Replace standard HTML elements with Shadcn components where applicable (e.g., use `<Separator />` instead of `<hr />`).
- **Zustand Integration:** Ensure the UI components trigger the Zustand actions (from previous refactor) correctly.

# Output
1.  Refactored `src/components/ui/container.tsx`.
2.  Refactored `src/app/page.tsx` (Home).
3.  Refactored `src/components/catalog/ProductCard.tsx`.
4.  Refactored `src/app/(routes)/products/[slug]/page.tsx`.