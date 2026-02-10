# Role
Act as a Senior Backend Developer.

# Task
Prepare the Backend for Frontend integration by implementing **Data Seeding** and **OpenAPI/Swagger Documentation**.

# Context
- We have completely refactored the backend modules (Catalog, Sales, Inventory, etc.).
- The Database is currently empty.
- The Frontend needs to know the exact shape of DTOs and API endpoints.

# Requirements

## 1. Swagger/OpenAPI Config (`src/main.ts`)
- **Action:** Configure `@nestjs/swagger`.
- **Detail:**
    - Title: "FoodReel/Commerce API".
    - Description: "Strict DDD E-commerce API".
    - Security: Define `BearerAuth` (for Clerk tokens).
    - **Crucial:** Ensure all DTOs in `presentation/dtos` use `@ApiProperty()` decorators so the schema is generated correctly in Swagger UI.

## 2. Seeding Script (`prisma/seed.ts`)
- **Action:** Create a robust seed script to populate data for testing.
- **Data to Seed:**
    - **Catalog:**
        - 3 Categories (Electronics, Clothing, Food).
        - 5 Brands (Apple, Nike, etc.).
        - 10 Products (with Variants, Images, Prices).
    - **Inventory:**
        - Initial stock for the 10 products above (e.g., 100 items each).
    - **User:**
        - Since we use Clerk, we cannot seed users directly easily. Create a logic to check "If user with email 'admin@test.com' exists in DB (synced from Clerk), assign ROLE=ADMIN".

## 3. NPM Script
- Add `"seed": "ts-node prisma/seed.ts"` to `package.json`.

# Output
1.  Updated `src/main.ts` with Swagger config.
2.  `prisma/seed.ts` file.
3.  Instructions to run the seed.