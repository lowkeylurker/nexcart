# Design System: Minimalist Commerce

## 1. Layout Standards
- **Global Container:**
  - Usage: Wraps the main content of every page.
  - Classes: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`.
- **Section Spacing:**
  - Usage: Vertical distance between major sections (e.g., Hero vs Product List).
  - Classes: `py-12` or `space-y-12`.

## 2. Component Patterns (Shadcn UI specific)

### A. Cards (Product, Summary)
- **Structure:** Always use `Card`, `CardHeader`, `CardContent`, `CardFooter`.
- **Style:** `border-border/40 shadow-sm hover:shadow-md transition-shadow`.
- **Padding:** Default `p-6`. For dense lists, use `p-4`.

### B. Typography
- **Page Title (H1):** `text-3xl font-bold tracking-tight text-foreground`.
- **Section Heading (H2):** `text-2xl font-semibold tracking-tight`.
- **Subtext:** `text-sm text-muted-foreground`.

### C. Buttons
- **Primary Action:** `<Button size="default">` (Solid color).
- **Secondary Action:** `<Button variant="outline">` (Bordered).
- **Ghost Action:** `<Button variant="ghost">` (For icons/table actions).

### D. Inputs & Forms
- **Radius:** `rounded-md` (Consistent across buttons and inputs).
- **Focus:** `ring-offset-0 focus-visible:ring-2 focus-visible:ring-primary`.

## 3. Visual Rules
- **No Arbitrary Values:** Do not use `w-[350px]` or `mt-[13px]`. Use Tailwind scale (`w-96`, `mt-4`).
- **Cleanliness:** Avoid clutter. Use whitespace (`gap-6`, `p-6`) instead of borders/lines to separate content.