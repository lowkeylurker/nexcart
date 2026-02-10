# Backend Seeding & Swagger Documentation

This document explains the database seeding and API documentation setup for the FoodReel Commerce backend.

## 🔧 Configuration

### Swagger/OpenAPI Setup

The API documentation is configured in `src/main.ts`:

- **Title**: FoodReel/Commerce API
- **Description**: Strict DDD E-commerce API
- **Authentication**: BearerAuth (Clerk JWT tokens)
- **Endpoint**: http://localhost:4000/api/doc

All DTOs use `@ApiProperty()` decorators to generate proper Swagger schemas.

### Protected Endpoints

Controllers that require authentication use:

```typescript
@ApiBearerAuth('BearerAuth')
```

## 🌱 Database Seeding

### Overview

The seed script (`prisma/seed.ts`) populates the database with test data for frontend integration:

### Seeded Data

- **3 Categories**: Electronics, Clothing, Food
- **5 Brands**: Apple, Nike, Samsung, Adidas, Nestle
- **10 Products** with multiple variants:
  - **Electronics**: iPhone 15 Pro, MacBook Pro, Samsung Galaxy S24
  - **Clothing**: Nike Air Max, Nike T-Shirt, Adidas Ultraboost, Adidas Track Pants
  - **Food**: Nescafe Coffee, KitKat, Milo
- **Product Variants**: 16 total variants with different SKUs, prices, and stock levels
- **Sample Notifications**: 2 notifications for admin user (if exists)

### Running the Seed

```bash
# Option 1: Using npm script
npm run seed

# Option 2: Direct execution
npx ts-node prisma/seed.ts
```

### Admin User Setup

The seed script checks for a user with email `admin@test.com` and automatically upgrades their role to `ADMIN`.

**Steps to set up admin user:**

1. Sign up via Clerk with email `admin@test.com`
2. Clerk webhook will sync the user to your database
3. Run the seed script to upgrade role to ADMIN

### Seed Script Features

✅ Clears existing data (except users from Clerk)
✅ Creates hierarchical categories
✅ Seeds multiple brands
✅ Creates products with realistic data
✅ Generates product variants with stock levels
✅ Supports multiple product images
✅ Adds sample notifications
✅ Idempotent - can be run multiple times

### Sample Product Structure

```typescript
{
  name: 'iPhone 15 Pro',
  slug: 'iphone-15-pro',
  description: 'Latest iPhone with A17 Pro chip',
  sku: 'IPHONE-15-PRO',
  rating: 4.8,
  sold: 150,
  categoryId: 1, // Electronics
  brandId: 1,    // Apple
  variants: [
    {
      sku: 'IPHONE-15-PRO-128',
      name: '128GB Space Black',
      price: 999,
      stock: 50,
      weight: 0.2,
      dimensions: { length: 15, width: 7, height: 0.8 }
    }
  ]
}
```

## 📚 API Documentation

### Accessing Swagger UI

1. Start the server: `npm run start:dev`
2. Navigate to: http://localhost:4000/api/doc
3. Explore endpoints, schemas, and try out API calls

### Using Authentication in Swagger

1. Click "Authorize" button in Swagger UI
2. Enter your Clerk JWT token in the format: `Bearer <token>`
3. Click "Authorize"
4. All protected endpoints will now include the token

### Key Endpoints Documented

- **Catalog**: Product creation, listing, variants
- **Sales**: Cart operations, order placement
- **Notifications**: User notifications, mark as read
- **Payment**: Payment initialization, webhooks
- **Auth**: Login, registration, OTP verification

## 🔄 Development Workflow

### Initial Setup

```bash
# 1. Install dependencies
npm install

# 2. Set up database
npx prisma generate
npx prisma migrate dev

# 3. Run seed script
npm run seed

# 4. Start development server
npm run start:dev

# 5. Access Swagger docs
# Open http://localhost:4000/api/doc
```

### Resetting Database

```bash
# Clear and reseed database
npx prisma migrate reset
npm run seed
```

## 📝 DTO Examples

### Create Product (Catalog)

```typescript
{
  "name": "iPhone 15 Pro",
  "slug": "iphone-15-pro",
  "description": "Latest iPhone",
  "price": 999,
  "images": ["https://example.com/img1.jpg"],
  "categoryId": 1,
  "brandId": 1,
  "thumbnailUrl": "https://example.com/thumb.jpg",
  "sku": "IPHONE-15-PRO",
  "variants": [
    {
      "sku": "IPHONE-15-PRO-128",
      "name": "128GB",
      "attributes": {"storage": "128GB"},
      "priceOverride": null,
      "discount": 0,
      "imageUrl": "https://example.com/variant.jpg",
      "weight": 0.2,
      "length": 15,
      "width": 7,
      "height": 0.8
    }
  ]
}
```

### Add to Cart (Sales)

```typescript
{
  "productId": "prod_123",
  "sku": "IPHONE-15-PRO-128",
  "quantity": 2
}
```

### Create Notification

```typescript
{
  "userId": "user_uuid",
  "type": "ORDER_UPDATE",
  "title": "Order Shipped",
  "message": "Your order #12345 has shipped",
  "data": {
    "orderId": "12345"
  }
}
```

## 🚀 Production Considerations

### Before Deployment

- [ ] Update seed script to use production-appropriate data
- [ ] Remove test seller creation logic
- [ ] Configure proper Clerk webhooks
- [ ] Set up Redis for BullMQ (notifications)
- [ ] Review and update Swagger security schemes
- [ ] Add rate limiting to public endpoints

### Environment Variables

Ensure these are configured:

```env
DATABASE_URL=postgresql://...
CLERK_SECRET_KEY=sk_...
CLERK_PUBLISHABLE_KEY=pk_...
CLERK_WEBHOOK_SECRET=whsec_...
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

## 🧪 Testing with Swagger

1. **Create a Product**: Use POST /catalog/products
2. **Add to Cart**: Use POST /sales/cart/items
3. **Place Order**: Use POST /sales/orders
4. **Check Notifications**: Use GET /notifications

All requests require valid Clerk JWT token in Authorization header.

## 📖 Additional Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [NestJS Swagger](https://docs.nestjs.com/openapi/introduction)
- [Clerk Authentication](https://clerk.com/docs)
- [BullMQ Documentation](https://docs.bullmq.io/)
