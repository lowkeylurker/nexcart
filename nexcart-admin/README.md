# NexCart Admin Portal

Internal management portal for the NexCart E-commerce platform built with Next.js 15 and Ant Design 5.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **UI Library:** Ant Design 5.x
- **State Management:** Zustand
- **Data Fetching:** TanStack React Query
- **HTTP Client:** Axios
- **Styling:** Ant Design ConfigProvider with custom theme

## Getting Started

### Prerequisites

- Node.js 18+
- npm/yarn/pnpm

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Development

```bash
npm run dev
```

The app will start on [http://localhost:3002](http://localhost:3002).

### Build

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (dashboard)/        # Dashboard route group with AdminLayout
│   │   ├── catalog/        # Product, Category, Brand management
│   │   ├── orders/         # Order management
│   │   ├── users/          # Customer & Seller management
│   │   └── system/         # Settings & Staff management
│   └── login/              # Login page (public)
├── components/
│   └── layout/             # AdminLayout with Sidebar & Header
├── lib/
│   ├── AntdRegistry.tsx    # Ant Design SSR setup
│   ├── api.ts              # Axios instance with interceptors
│   └── themeConfig.ts      # Ant Design theme configuration
├── providers/
│   └── QueryProvider.tsx   # React Query provider
└── middleware.ts           # Auth middleware (JWT verification)
```

## Authentication

- Uses JWT-based authentication
- Token stored in `admin_token` cookie
- Middleware verifies `role === 'ADMIN'`
- Auto-redirect to login on 401 response

## Theme Configuration

Colors are mapped from the buyer app design system:

- Primary: `#464b9f` (Indigo)
- Secondary: `#854c9d` (Purple)
- Border Radius: `6px`
- Font: Inter

## Available Routes

| Route                 | Description               |
| --------------------- | ------------------------- |
| `/`                   | Dashboard with statistics |
| `/login`              | Admin login               |
| `/catalog/products`   | Product management        |
| `/catalog/categories` | Category management       |
| `/catalog/brands`     | Brand management          |
| `/orders`             | Order management          |
| `/users/customers`    | Customer management       |
| `/users/sellers`      | Seller management         |
| `/system/settings`    | System settings           |
| `/system/staff`       | Staff management          |
