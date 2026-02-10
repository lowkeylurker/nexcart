# Role
Act as a Senior Frontend Developer with an eye for UI/UX and Typography.

# Task
Implement the **Informational Pages** (About, FAQ, Policies) and the **User Settings** page in `nexcart-fe`.

# Context
- **Stack:** Next.js 15, Shadcn UI, Lucide Icons.
- **Goal:**
    1.  **Static Pages:** Build trust with professional content presentation.
    2.  **Settings:** Allow users to manage security and preferences.

# Requirements

## PART 1: Public Static Pages (`src/app/(public)/`)

### 1. About Us (`/about-us/page.tsx`)
- **Hero Section:** Large typography, background image/gradient, "Our Story".
- **Mission Section:** 3-column grid with icons (Quality, Fast Shipping, 24/7 Support).
- **Stats Section:** Animated numbers (e.g., "10k+ Users", "500+ Shops").
- **Team Section:** Circular avatars of "Founders" (You can put your own photo/name here).

### 2. FAQ (`/faq/page.tsx`)
- **Search Bar:** Large input "How can we help you?". Client-side filtering.
- **Accordion:** Use Shadcn `Accordion` component.
- **Categories:** Group questions (Buying, Selling, Shipping, Returns).
- **Data:** Store questions in a constant file `src/lib/constants/faq-data.ts`.

### 3. Policies (`/policies/[slug]/page.tsx`)
- **Layout:** Sidebar navigation (Terms of Service, Privacy Policy, Refund Policy).
- **Content:**
    - Create a map/dictionary in `src/lib/constants/policies.ts` where key is slug and value is the HTML/Markdown content.
    - Render content using a clean typography plugin (`prose` class from Tailwind).

## PART 2: User Settings (`src/app/(buyer)/settings/`)

### 1. Backend Updates (`nexcart-be`)
- **Schema:** Add `notificationPreferences` (JSON) to `User` model.
    - Default: `{ email: true, push: true, promotional: false }`.
- **Endpoint:** `PATCH /iam/profile/settings`.

### 2. Settings Page Layout (`/settings/page.tsx`)
- **Tabs:** "General", "Notifications", "Security".

### 3. Tab Content
- **Notifications Tab:**
    - Switches (Shadcn `Switch`) for:
        - "Email Notifications" (Orders, Updates).
        - "Push Notifications" (Chat, Delivery).
        - "Marketing Emails".
- **Security Tab:**
    - **Change Password Form:**
        - Fields: Current Password, New Password, Confirm New Password.
        - Validation: Zod (Min 8 chars, match confirm).
    - **Active Sessions:** (Optional - List devices, strictly if Backend supports it).
- **General Tab:**
    - **Language:** Dropdown (Vietnamese / English).
    - **Theme:** Toggle (Light / Dark / System).

# Output

## Frontend Code
1.  Code for `/about-us/page.tsx` (Visual component).
2.  Code for `/faq/page.tsx` (With search logic).
3.  Code for `/policies/layout.tsx` and `page.tsx`.
4.  Code for `/settings/page.tsx` (Tabs and Forms).
5.  Code for `faq-data.ts` (Mock data).

## Backend Code
1.  Prisma Schema snippet for `User.notificationPreferences`.
2.  DTO for `UpdateSettingsDto`.