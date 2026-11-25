# IAM Module - Clerk Integration

## Overview

The IAM (Identity & Access Management) module handles authentication and authorization using **Clerk** as the identity provider. This replaces the legacy password-based authentication system.

## Architecture

### Domain Layer

- **User Aggregate** (`user-domain/aggregates/user.aggregate.ts`)
  - Removed: `password` field
  - Added: `clerkId` (unique identifier from Clerk)
  - Factory method: `createFromClerk()` for creating users from webhook data

### Application & Service Layer

- **UserSyncService** (`user-sync.service.ts`) - Synchronizes user creation/update logic from Clerk webhooks
- **AddressService** (`address.service.ts`) - Creates buyer delivery addresses and manages default flags
- **UserApplicationService** (`user-application/user-application.service.ts`) - Manages user profiles, settings, avatars, and admin user/role operations

### Infrastructure Layer

- **ClerkAuthGuard** - Validates JWT tokens from Clerk
- **ClerkWebhookController** - Receives and processes Clerk webhooks
- **Decorators:**
  - `@Public()` - Marks routes as publicly accessible
  - `@CurrentUser()` - Injects authenticated user into controller methods

## Key Features

### 1. JWT Authentication

```typescript
@UseGuards(ClerkAuthGuard)
@Get('profile')
async getProfile(@CurrentUser() user: ClerkUser) {
  // user.clerkId, user.email, user.role
}
```

### 2. Webhook Synchronization

Clerk sends webhooks for:

- `user.created` - Creates shadow user in Postgres
- `user.updated` - Updates user profile (email, name, avatar)
- `user.deleted` - Soft deletes user

### 3. Public Routes

```typescript
@Public()
@Get('health')
healthCheck() {
  return { status: 'ok' }
}
```

## Environment Variables

Required variables in `.env`:

```env
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_WEBHOOK_SECRET=whsec_...
```

## Setup Instructions

### 1. Install Clerk SDK

```bash
npm install @clerk/clerk-sdk-node svix
```

### 2. Configure Clerk Dashboard

1. Create a Clerk application at https://dashboard.clerk.com
2. Copy API keys to `.env`
3. Set up webhook endpoint: `POST https://your-domain.com/webhooks/clerk`
4. Enable events: `user.created`, `user.updated`, `user.deleted`
5. Copy webhook secret to `.env`

### 3. Run Migration

```bash
npx prisma migrate dev --name add_clerk_integration
```

### 4. Update Frontend

Use Clerk React SDK in Next.js:

```typescript
import { ClerkProvider, SignIn, UserButton } from '@clerk/nextjs'

export default function App({ Component, pageProps }) {
  return (
    <ClerkProvider>
      <Component {...pageProps} />
    </ClerkProvider>
  )
}
```

## Migration from Legacy Auth

### Removed:

- `AuthModule` (replaced by `IamModule`)
- `Session` model
- `UserStatus` enum
- Password hashing/verification logic
- Local login/register endpoints
- JWT token generation

### Updated:

- `User` model: Added `clerkId`, removed `password`
- `UserRepository`: New methods `findByClerkId()`
- `app.module.ts`: Replaced `AuthModule` with `IamModule`

## Security Considerations

1. **Webhook Signature Verification**: All webhooks are verified using `svix`
2. **Token Validation**: JWT tokens are validated against Clerk's API
3. **Role-Based Access**: User roles are stored in Clerk's `publicMetadata`

## Future Enhancements

- [ ] Implement user deletion handler
- [ ] Add organization support
- [ ] Integrate session management
- [ ] Add refresh token rotation
