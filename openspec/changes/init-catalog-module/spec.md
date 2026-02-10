# Role
Act as a Senior Backend Architect specializing in NestJS and Domain-Driven Design (DDD).

# Task
Initialize the **Catalog** module (Bounded Context) following Strict DDD architecture.
This module is responsible for managing Product Definitions, Categories, Brands, and Variants.

# Context
- **Separation of Concerns:** The Catalog module manages *descriptive* data (Name, Images, Price) but DOES NOT manage Stock Quantity (that belongs to Inventory).
- **Read-Heavy Workload:** This module will be read frequently by users browsing the shop, so the Query side (CQRS) must be optimized.

# Requirements

## 1. Database Schema (Prisma)
Define the schema for Catalog in `infrastructure` context. We need:
- `Category`: `id`, `name`, `slug`, `parentId` (Self-relation for hierarchy).
- `Brand`: `id`, `name`, `logo`.
- `Product`:
    - `id`: UUID.
    - `name`: String.
    - `slug`: String (Unique, Indexed).
    - `description`: Text.
    - `price`: Decimal (Base price).
    - `images`: String[] (Array of URLs).
    - `status`: Enum (DRAFT, PUBLISHED, ARCHIVED).
    - `categoryId`: Relation.
    - `brandId`: Relation.
- `ProductVariant`:
    - `id`: UUID.
    - `productId`: Relation.
    - `sku`: String (Unique).
    - `attributes`: JSONB (e.g., `{ "color": "red", "size": "M" }`).
    - `priceOverride`: Decimal? (If different from base price).

## 2. Domain Layer (`src/modules/catalog/domain/`)
- **Aggregate Root: `Product`**
    - **Properties:** `name`, `slug`, `description`, `price` (Money VO), `status`, `variants` (Entity collection).
    - **Business Logic:**
        - `publish()`: Changes status to PUBLISHED.
        - `addVariant(sku, attributes, price)`: Adds a new variant.
        - `updatePrice(newPrice)`: Updates base price.
- **Entities:** `Category`, `Brand`, `ProductVariant`.
- **Value Objects:**
    - `Money`: Handles currency and decimal precision.
    - `ProductAttribute`: Validates attribute structure.
- **Repository Interface:** `IProductRepository`, `ICategoryRepository`.

## 3. Application Layer (`src/modules/catalog/application/`)
- **Commands (Write Side):**
    - `CreateProductCommand`: Input DTO -> Factory -> Repo.save().
    - `AddVariantCommand`: Load Product -> `product.addVariant(...)` -> Repo.save().
- **Queries (Read Side):**
    - `GetProductDetailsQuery`: Returns full DTO including variants.
    - `ListProductsQuery`: Supports pagination and filtering by Category/Brand.
    - *Optimization Note:* For Queries, you can use Prisma to select DTOs directly (bypassing Domain Entities) for performance, but strictly separate this logic from Commands.

## 4. Infrastructure Layer (`src/modules/catalog/infrastructure/`)
- **Persistence:** `PrismaProductRepository`.
    - Must handle saving the Aggregate Root (`Product`) and its children (`Variants`) transactionally.
- **Mappers:** `ProductMapper` (Prisma <-> Domain).

## 5. Presentation Layer
- `ProductController`: Public endpoints for listing/viewing, Protected endpoints (Admin/Seller) for creating/editing.

# Output
1.  Prisma Schema additions (SDL format).
2.  Folder structure creation command.
3.  Code for `Product` Aggregate Root and `Money` Value Object.
4.  Code for `CreateProductHandler` and `ListProductsHandler`.
5.  Code for `PrismaProductRepository`.