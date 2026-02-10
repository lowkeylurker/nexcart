# Role
Act as a Senior Backend Architect specializing in NestJS and Domain-Driven Design (DDD).

# Task
Refactor the existing `Order` module from the current "Layered" structure to a **Strict DDD (Hexagonal)** architecture based on the updated `project.md`.

# Goal
Decouple the business logic from Prisma/Database and implement the Command Query Responsibility Segregation (CQRS) pattern.

# Requirements

## 1. Directory Structure Restructuring
Refactor `src/modules/order/` into the following structure:
- `domain/`:
    - `model/`: `order.ts` (Aggregate Root), `order-item.ts` (Entity).
    - `value-objects/`: `money.vo.ts`, `shipping-address.vo.ts`.
    - `ports/`: `i-order.repository.ts` (Interface).
    - `events/`: `order-created.event.ts`.
- `application/`:
    - `commands/`: `create-order.command.ts`, `create-order.handler.ts`.
    - `queries/`: `get-order.query.ts`, `get-order.handler.ts`.
    - `dtos/`: `create-order.request.dto.ts`.
- `infrastructure/`:
    - `persistence/`:
        - `prisma-order.repository.ts` (Implements `IOrderRepository`).
        - `order.mapper.ts` (Converts Prisma Object <-> Domain Entity).
- `presentation/`:
    - `http/`: `order.controller.ts`.

## 2. Implementation Details

### Domain Layer
- **Aggregate Root (`Order`):** Must be a pure TypeScript class.
    - It should contain methods like `addItem()`, `calculateTotal()`, `markAsPaid()`.
    - It should NOT have any Prisma decorators (`@Prisma...`) or DTO validations.
    - Use **Value Objects** for price/money logic to avoid floating-point errors.
- **Repository Interface:** Define methods returning Domain Entities, NOT Prisma types.
    - `save(order: Order): Promise<void>`
    - `findById(id: string): Promise<Order | null>`

### Application Layer (CQRS)
- Install `@nestjs/cqrs` if missing.
- **Command Handlers:**
    - Receive DTO -> Convert to Value Objects -> Call Domain Factory/Constructor -> Call Repository.save().
- **Query Handlers:**
    - Can bypass Domain Entities and return DTOs directly (using Raw SQL or Prisma select) for performance (optional, but keep it simple for now).

### Infrastructure Layer
- **Mapper:** Create a robust Mapper that takes the Prisma database result and reconstructs the `Order` domain entity (including reconstituting `OrderItems`).
- **Repository Implementation:** Inject `PrismaService` here. Use the Mapper to return data.

### Presentation Layer
- Update `OrderController` to inject `CommandBus` and `QueryBus`.
- Remove any direct service logic from the controller.

## 3. Constraints
- **Strict Dependency Rule:** Ensure `domain` folder does not import anything from `infrastructure` or `nestjs` (except maybe generic types).
- **No Anemic Model:** Do not just create a class with public getters/setters. Encapsulate state change logic within the Entity.

# Output
1.  The folder structure command.
2.  The code for `Order` Aggregate Root and `IOrderRepository`.
3.  The code for `PrismaOrderRepository` and `OrderMapper`.
4.  The code for `CreateOrderHandler`.