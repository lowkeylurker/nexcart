# Role
Act as a Senior Frontend Architect specializing in Enterprise Dashboards and Design Systems.

# Task
Initialize a NEW Frontend Repository: **`nexcart-admin`**.
This application serves as the internal management portal for the E-commerce platform.

# Context
- **Framework:** Next.js 15 (App Router).
- **UI Library:** **Ant Design 5.x** (Best for tables, forms, complex data).
- **Styling Strategy:**
    - Use Ant Design's `ConfigProvider` for global theming.
    - **Crucial:** Map the Brand Colors (Primary, Secondary, etc.) from the existing `globals.css` of the Buyer App into Ant Design Tokens to ensure brand consistency.
- **Backend:** Consumes APIs from `nexcart-be`.

# Requirements

## 1. Project Initialization
- **Scaffold:** Create a new Next.js app (`npx create-next-app@latest nexcart-admin --typescript --eslint --no-tailwind`).
- **Dependencies:** Install `antd`, `@ant-design/nextjs-registry` (Required for Next.js 15 SSR), `@ant-design/icons`, `axios`, `zustand`, `@tanstack/react-query`.
- **Environment:**
    - `NEXT_PUBLIC_API_URL`: Backend URL.
    - `PORT`: Set dev server to run on **3002** (to avoid conflict with Buyer App on 3000 and Backend on 3001).

## 2. Ant Design & Theme Integration (`src/lib/theme`)
- **Antd Registry:** Create `src/lib/AntdRegistry.tsx` to handle CSS-in-JS hydration for Next.js 15 (Critical step).
- **Theme Configuration:** Create `src/lib/themeConfig.ts`.
    - **Map Colors:** Hardcode the Hex values corresponding to the Tailwind variables used in the Buyer App.
        - *Example:* If Buyer uses Indigo-600 (`#4f46e5`), set `token.colorPrimary: '#4f46e5'`.
    - **Border Radius:** Match the rounded look (e.g., `borderRadius: 6`).
    - **Typography:** Set `fontFamily` to Inter or similar.

## 3. Layout Architecture (`src/components/layout`)
- **MainLayout:** Use Antd's `<Layout>`, `<Sider>`, `<Header>`, `<Content>`.
- **SidebarMenu:** Dynamic menu based on routes:
    - Dashboard (Icon: DashboardOutlined)
    - Catalog (Products, Categories, Brands)
    - Orders (Management)
    - Users (Customers, Sellers)
    - System (Settings, Staff)
- **UserDropdown:** In Header, show Admin Avatar + Logout button.

## 4. Authentication (Custom Auth)
- **Login Page (`src/app/login/page.tsx`):**
    - Use Antd `<Form>`, `<Input>`, `<Button type="primary">`.
    - Call API to get Token -> Save to Cookie.
- **Middleware:**
    - Check for Authentication Cookie.
    - **Decode JWT:** Verify `role === 'ADMIN'`. If not, redirect to Login.
- **Axios Interceptor (`src/lib/api.ts`):**
    - Automatically attach Bearer token to every request.
    - Handle 401 response -> Logout.

## 5. Core Page Scaffolding
- **Dashboard (`/page.tsx`):**
    - 4 Statistic Cards (Total Sales, New Orders, etc.) using Antd `<Card>` and `<Statistic>`.
- **Product Management (`/catalog/products/page.tsx`):**
    - Use Antd `<Table>` with server-side pagination.
    - Columns: Image, Name, Price, Stock, Shop, Status, Actions (Edit/Delete).
    - Filters: Dropdown for Category, Search Input for Name.

# Output
1.  Code for `src/lib/AntdRegistry.tsx` (SSR setup).
2.  Code for `src/lib/themeConfig.ts` (Color mapping).
3.  Code for `src/app/layout.tsx` (Root layout wrapping Providers).
4.  Code for `src/components/layout/AdminLayout.tsx` (Sidebar/Header structure).
5.  Code for `src/lib/api.ts` (Axios instance).