# Delta

Merged into docs/llm/: 2026-11-25

## MODIFIED Requirements

### CAT-category-not-found

Previously: Scenario and Evidence named `GetCategoryHandler` (`application/queries/get-category.handler.ts`).

Baseline:

````md
### CAT-category-not-found

The system SHALL return `404 Not Found` when a requested category slug does not exist or is soft-deleted.

#### Scenario: unknown category slug requested

- GIVEN no active `Category` record exists with slug `unknown-cat`
- WHEN `GET /categories/unknown-cat` is called
- THEN `GetCategoryHandler` throws `NotFoundException`

Evidence: `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/application/queries/get-category.handler.ts`
````

Replacement:

````md
### CAT-category-not-found

The system SHALL return `404 Not Found` when a requested category slug does not exist or is soft-deleted.

#### Scenario: unknown category slug requested

- GIVEN no active `Category` record exists with slug `unknown-cat`
- WHEN `GET /categories/unknown-cat` is called
- THEN `CategoryService.getCategoryBySlug` throws `NotFoundException`

Evidence: `nexcart-be/src/modules/catalog/category.controller.ts`, `nexcart-be/src/modules/catalog/category.service.ts`
````

### CAT-product-publish-requires-variant

Previously: Scenario and Evidence named `PublishProductHandler` (`application/commands/publish-product.handler.ts`).

Baseline:

````md
### CAT-product-publish-requires-variant

The system SHALL restrict publishing (`POST /catalog/products/:id/publish`) to `Role.ADMIN` (`403`) while rejecting a non-existent product (`404`) or a product with zero variants (`400`).

#### Scenario: publish product without variants rejected

- GIVEN an active `Product` with an empty `productVariants` list
- WHEN an `ADMIN` caller invokes `POST /catalog/products/:id/publish`
- THEN `PublishProductHandler` throws `HttpException` (`400 Bad Request`) without modifying existing `product_variants` rows

#### Scenario: non-admin caller rejected on publish

- GIVEN an authenticated `BUYER` caller without `Role.ADMIN`
- WHEN `POST /catalog/products/:id/publish` is invoked
- THEN `RolesGuard` / `PublishProductHandler` rejects the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/publish-product.handler.ts`
````

Replacement:

````md
### CAT-product-publish-requires-variant

The system SHALL restrict publishing (`POST /catalog/products/:id/publish`) to `Role.ADMIN` (`403`) while rejecting a non-existent product (`404`) or a product with zero variants (`400`).

#### Scenario: publish product without variants rejected

- GIVEN an active `Product` with an empty `productVariants` list
- WHEN an `ADMIN` caller invokes `POST /catalog/products/:id/publish`
- THEN `CatalogService.publishProduct` throws `HttpException` (`400 Bad Request`) without modifying existing `product_variants` rows

#### Scenario: non-admin caller rejected on publish

- GIVEN an authenticated `BUYER` caller without `Role.ADMIN`
- WHEN `POST /catalog/products/:id/publish` is invoked
- THEN `RolesGuard` / `CatalogService.publishProduct` rejects the request with `403 Forbidden`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`
````

### CAT-product-unique-slug

Previously: Scenario and Evidence named `CreateProductHandler` (`application/commands/create-product.handler.ts`).

Baseline:

````md
### CAT-product-unique-slug

The system SHALL reject creating a product when another product already uses the same slug.

#### Scenario: duplicate product slug rejected

- GIVEN an existing product with slug `iphone-16`
- WHEN `POST /catalog/products` is called with `slug: "iphone-16"`
- THEN `CreateProductHandler` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`
````

Replacement:

````md
### CAT-product-unique-slug

The system SHALL reject creating a product when another product already uses the same slug.

#### Scenario: duplicate product slug rejected

- GIVEN an existing product with slug `iphone-16`
- WHEN `POST /catalog/products` is called with `slug: "iphone-16"`
- THEN `CatalogService.createProduct` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`
````

### CAT-variant-invariants

Previously: Scenario and Evidence named `CreateProductHandler` (`application/commands/create-product.handler.ts`).

Baseline:

````md
### CAT-variant-invariants

The system SHALL enforce unique variant SKUs, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`) on product creation.

#### Scenario: duplicate variant SKU rejected

- GIVEN a `POST /catalog/products` payload containing duplicate variant SKUs or a SKU already present in `product_variants`
- WHEN `CreateProductHandler` validates the command
- THEN the handler rejects the request with `400 Bad Request` or `409 Conflict` before persisting rows

Evidence: `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`, `nexcart-be/src/modules/catalog/application/commands/create-product.handler.ts`
````

Replacement:

````md
### CAT-variant-invariants

The system SHALL enforce unique variant SKUs, discount percentages between `0` and `100`, and positive variant weight (`weight > 0`) on product creation.

#### Scenario: duplicate variant SKU rejected

- GIVEN a `POST /catalog/products` payload containing duplicate variant SKUs or a SKU already present in `product_variants`
- WHEN `CatalogService.createProduct` validates the payload
- THEN the service rejects the request with `400 Bad Request` or `409 Conflict` before persisting rows

Evidence: `nexcart-be/src/modules/catalog/application/dtos/create-product.request.dto.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`
````

### IAM-address-first-default

Previously: Evidence named `application/commands/create-address.handler.ts`.

Baseline:

````md
### IAM-address-first-default

The system SHALL mark a buyer's first created address as default and unset existing default addresses whenever a new default address is created.

#### Scenario: first address becomes default

- GIVEN a buyer with zero existing addresses
- WHEN `POST /addresses/create` is called with `isDefault: false`
- THEN the created address is persisted with `isDefault: true`

#### Scenario: new default clears previous default

- GIVEN a buyer with an existing default address
- WHEN `POST /addresses/create` is called with `isDefault: true`
- THEN all existing addresses for that buyer are updated to `isDefault: false` before the new default address is created

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/application/commands/create-address.handler.ts`
````

Replacement:

````md
### IAM-address-first-default

The system SHALL mark a buyer's first created address as default and unset existing default addresses whenever a new default address is created.

#### Scenario: first address becomes default

- GIVEN a buyer with zero existing addresses
- WHEN `POST /addresses/create` is called with `isDefault: false`
- THEN the created address is persisted with `isDefault: true`

#### Scenario: new default clears previous default

- GIVEN a buyer with an existing default address
- WHEN `POST /addresses/create` is called with `isDefault: true`
- THEN all existing addresses for that buyer are updated to `isDefault: false` before the new default address is created

Evidence: `nexcart-be/src/modules/iam/address.controller.ts`, `nexcart-be/src/modules/iam/address.service.ts`
````

### IAM-clerk-webhook-signature

Previously: Scenario referenced `WebhookController` dispatching `SyncUserCommand`.

Baseline:

````md
### IAM-clerk-webhook-signature

The system SHALL verify Svix webhook headers against `CLERK_WEBHOOK_SECRET` before processing Clerk webhook events.

#### Scenario: missing or invalid Svix signature rejected

- GIVEN a `POST /webhooks/clerk` request missing `svix-id`, `svix-timestamp`, or `svix-signature`, or failing Svix verification
- WHEN `WebhookController` handles the request
- THEN it throws `BadRequestException` without dispatching `SyncUserCommand`

Evidence: `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`
````

Replacement:

````md
### IAM-clerk-webhook-signature

The system SHALL verify Svix webhook headers against `CLERK_WEBHOOK_SECRET` before processing Clerk webhook events.

#### Scenario: missing or invalid Svix signature rejected

- GIVEN a `POST /webhooks/clerk` request missing `svix-id`, `svix-timestamp`, or `svix-signature`, or failing Svix verification
- WHEN `ClerkWebhookController` handles the request
- THEN it throws `BadRequestException` without calling `UserSyncService.syncUser`

Evidence: `nexcart-be/src/modules/iam/infrastructure/webhook.controller.ts`, `nexcart-be/src/modules/iam/user-sync.service.ts`
````

### INV-optimistic-concurrency-retry

Previously: Scenario and Evidence named `ReserveStockHandler` and `AdjustStockHandler`.

Baseline:

````md
### INV-optimistic-concurrency-retry

The system SHALL use version-checked optimistic locking on stock mutations, retrying up to 3 times on `ConcurrencyError` before failing with `409 Conflict`.

#### Scenario: concurrent updates exhaust retries

- GIVEN two concurrent updates targeting the same SKU and `version`
- WHEN `PrismaInventoryRepository.save` observes `updateMany.count === 0` for 3 consecutive retries in `ReserveStockHandler`
- THEN the handler throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/inventory/application/commands/reserve-stock.handler.ts`, `nexcart-be/src/modules/inventory/application/commands/adjust-stock.handler.ts`
````

Replacement:

````md
### INV-optimistic-concurrency-retry

The system SHALL use version-checked optimistic locking on stock mutations, retrying up to 3 times on `ConcurrencyError` before failing with `409 Conflict`.

#### Scenario: concurrent updates exhaust retries

- GIVEN two concurrent updates targeting the same SKU and `version`
- WHEN `PrismaInventoryRepository.save` observes `updateMany.count === 0` for 3 consecutive retries in `InventoryService`
- THEN `InventoryService` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/infrastructure/persistence/prisma-inventory.repository.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`
````

### INV-reserve-checks-available

Previously: Scenario and Evidence named `ReserveStockCommand` and `ReserveStockHandler`.

Baseline:

````md
### INV-reserve-checks-available

The system SHALL reject reserving more stock than the currently available amount (`quantity - reserved`) with `400 Bad Request`.

#### Scenario: insufficient available stock rejected

- GIVEN an `InventoryItem` for `SKU-1` with `quantity: 5` and `reserved: 3` (available `2`)
- WHEN `ReserveStockCommand` requests `amount: 4`
- THEN `InventoryItem.reserveStock` throws `InsufficientStockDomainError` and `ReserveStockHandler` responds with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`, `nexcart-be/src/modules/inventory/application/commands/reserve-stock.handler.ts`
````

Replacement:

````md
### INV-reserve-checks-available

The system SHALL reject reserving more stock than the currently available amount (`quantity - reserved`) with `400 Bad Request`.

#### Scenario: insufficient available stock rejected

- GIVEN an `InventoryItem` for `SKU-1` with `quantity: 5` and `reserved: 3` (available `2`)
- WHEN `InventoryService.reserveStock` is called with `amount: 4`
- THEN `InventoryItem.reserveStock` throws `InsufficientStockDomainError` and `InventoryService` responds with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/inventory/domain/aggregates/inventory-item.aggregate.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`
````

### INV-unique-sku-creation

Previously: Scenario and Evidence named `CreateInventoryItemHandler`.

Baseline:

````md
### INV-unique-sku-creation

The system SHALL reject creating a duplicate inventory item for an already registered SKU with `409 Conflict`.

#### Scenario: duplicate SKU rejected on create

- GIVEN an existing `InventoryItem` for `SKU-1`
- WHEN `POST /inventory` is called with `sku: "SKU-1"`
- THEN `CreateInventoryItemHandler` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/inventory/application/commands/create-inventory-item.handler.ts`
````

Replacement:

````md
### INV-unique-sku-creation

The system SHALL reject creating a duplicate inventory item for an already registered SKU with `409 Conflict`.

#### Scenario: duplicate SKU rejected on create

- GIVEN an existing `InventoryItem` for `SKU-1`
- WHEN `POST /inventory` is called with `sku: "SKU-1"`
- THEN `InventoryService.createInventoryItem` throws `HttpException` with HTTP `409 Conflict`

Evidence: `nexcart-be/src/modules/inventory/inventory.controller.ts`, `nexcart-be/src/modules/inventory/inventory.service.ts`
````

### PAY-duplicate-pending-rejected

Previously: Scenario and Evidence named `InitializePaymentHandler`.

Baseline:

````md
### PAY-duplicate-pending-rejected

The system SHALL reject initializing a new payment for an order that already has a `PENDING` payment with `409 Conflict`.

#### Scenario: duplicate payment init for pending order rejected

- GIVEN an existing `Payment` record for `orderId: "42"` in `PENDING` status
- WHEN `POST /payments/init` is called again with `orderId: "42"`
- THEN `InitializePaymentHandler` throws `ConflictException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
````

Replacement:

````md
### PAY-duplicate-pending-rejected

The system SHALL reject initializing a new payment for an order that already has a `PENDING` payment with `409 Conflict`.

#### Scenario: duplicate payment init for pending order rejected

- GIVEN an existing `Payment` record for `orderId: "42"` in `PENDING` status
- WHEN `POST /payments/init` is called again with `orderId: "42"`
- THEN `PaymentService.initializePayment` throws `ConflictException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`
````

### PAY-init-owner-and-amount-match

Previously: Scenarios and Evidence named `InitializePaymentHandler`.

Baseline:

````md
### PAY-init-owner-and-amount-match

The system SHALL reject `POST /payments/init` when the target order does not exist (`404`), belongs to another user (`403`), or has a `finalPrice` different from the requested amount (`400`).

#### Scenario: payment init for another user's order rejected

- GIVEN an existing `Order` owned by buyer A
- WHEN buyer B calls `POST /payments/init` with that `orderId`
- THEN `InitializePaymentHandler` throws `ForbiddenException`

#### Scenario: payment amount mismatch rejected

- GIVEN an existing `Order` owned by buyer A with `finalPrice: 50000`
- WHEN buyer A calls `POST /payments/init` with `amount: 1000`
- THEN `InitializePaymentHandler` throws `BadRequestException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/initialize-payment.handler.ts`
````

Replacement:

````md
### PAY-init-owner-and-amount-match

The system SHALL reject `POST /payments/init` when the target order does not exist (`404`), belongs to another user (`403`), or has a `finalPrice` different from the requested amount (`400`).

#### Scenario: payment init for another user's order rejected

- GIVEN an existing `Order` owned by buyer A
- WHEN buyer B calls `POST /payments/init` with that `orderId`
- THEN `PaymentService.initializePayment` throws `ForbiddenException`

#### Scenario: payment amount mismatch rejected

- GIVEN an existing `Order` owned by buyer A with `finalPrice: 50000`
- WHEN buyer A calls `POST /payments/init` with `amount: 1000`
- THEN `PaymentService.initializePayment` throws `BadRequestException`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`
````

### PAY-webhook-publishes-domain-events

Previously: Requirement, Scenario, and Evidence named `HandleWebhookHandler`.

Baseline:

````md
### PAY-webhook-publishes-domain-events

The system SHALL publish queued `Payment` domain events (`PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) to `EventBus` after saving payment state in `HandleWebhookHandler`.

#### Scenario: completed webhook publishes PaymentCompletedEvent

- GIVEN a pending `Payment` linked to an `Order` whose buyer has internal `userId: "u-1"`
- WHEN `POST /payments/webhook/stripe` delivers a valid `payment_intent.succeeded` event
- THEN `HandleWebhookHandler` persists the payment as `COMPLETED` and publishes `PaymentCompletedEvent` with `userId: "u-1"` to `EventBus`

Evidence: `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
````

Replacement:

````md
### PAY-webhook-publishes-domain-events

The system SHALL publish queued `Payment` domain events (`PaymentCompletedEvent`, `PaymentFailedEvent`, `PaymentRefundedEvent`) to `EventBus` after saving payment state in `PaymentService.handleWebhook`.

#### Scenario: completed webhook publishes PaymentCompletedEvent

- GIVEN a pending `Payment` linked to an `Order` whose buyer has internal `userId: "u-1"`
- WHEN `POST /payments/webhook/stripe` delivers a valid `payment_intent.succeeded` event
- THEN `PaymentService.handleWebhook` persists the payment as `COMPLETED` and publishes `PaymentCompletedEvent` with `userId: "u-1"` to `EventBus`

Evidence: `nexcart-be/src/modules/payment/payment.service.ts`, `nexcart-be/src/modules/payment/infrastructure/persistence/prisma-payment.repository.ts`
````

### PAY-webhook-signature-check

Previously: Scenario and Evidence named `HandleWebhookHandler`.

Baseline:

````md
### PAY-webhook-signature-check

The system SHALL verify the provider webhook signature via the resolved payment gateway before recording a transaction or transitioning payment state, rejecting invalid signatures with `400 Bad Request`.

#### Scenario: invalid webhook signature rejected

- GIVEN a `POST /payments/webhook/:provider` request whose gateway `verifyWebhookSignature` returns `false`
- WHEN `HandleWebhookHandler` processes the webhook
- THEN it throws `BadRequestException('Invalid webhook signature')` without writing `payment_transactions` or updating `payments`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/application/commands/handle-webhook.handler.ts`
````

Replacement:

````md
### PAY-webhook-signature-check

The system SHALL verify the provider webhook signature via the resolved payment gateway before recording a transaction or transitioning payment state, rejecting invalid signatures with `400 Bad Request`.

#### Scenario: invalid webhook signature rejected

- GIVEN a `POST /payments/webhook/:provider` request whose gateway `verifyWebhookSignature` returns `false`
- WHEN `PaymentService.handleWebhook` processes the webhook
- THEN it throws `BadRequestException('Invalid webhook signature')` without writing `payment_transactions` or updating `payments`

Evidence: `nexcart-be/src/modules/payment/payment.controller.ts`, `nexcart-be/src/modules/payment/payment.service.ts`
````

### SALES-cart-quantity-zero-removes

Previously: Scenario and Evidence named `UpdateCartItemHandler`.

Baseline:

````md
### SALES-cart-quantity-zero-removes

The system SHALL remove an item from the cart when its quantity is updated to `0` or less.

#### Scenario: updating cart item quantity to zero removes it

- GIVEN a cart containing an item with SKU `SKU-1`
- WHEN `PUT /cart/:cartId/items/SKU-1` is called with `{ quantity: 0 }`
- THEN `Cart.updateItemQuantity` removes `SKU-1` from the cart and `UpdateCartItemHandler` persists the updated cart

Evidence: `nexcart-be/src/modules/sales/cart.controller.ts`, `nexcart-be/src/modules/sales/application/commands/update-cart-item.handler.ts`, `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`
````

Replacement:

````md
### SALES-cart-quantity-zero-removes

The system SHALL remove an item from the cart when its quantity is updated to `0` or less.

#### Scenario: updating cart item quantity to zero removes it

- GIVEN a cart containing an item with SKU `SKU-1`
- WHEN `PUT /cart/:cartId/items/SKU-1` is called with `{ quantity: 0 }`
- THEN `Cart.updateItemQuantity` removes `SKU-1` from the cart and `CartService.updateCartItem` persists the updated cart

Evidence: `nexcart-be/src/modules/sales/cart.controller.ts`, `nexcart-be/src/modules/sales/cart.service.ts`, `nexcart-be/src/modules/sales/domain/aggregates/cart.aggregate.ts`
````

### SALES-order-ownership-and-nonempty

Previously: Scenarios and Evidence named `PlaceOrderHandler`.

Baseline:

````md
### SALES-order-ownership-and-nonempty

The system SHALL reject placing an order when the cart does not exist (`404`), belongs to another user (`401`), or is empty (`400`).

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `PlaceOrderHandler` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items
- WHEN `POST /orders/place` is called
- THEN `PlaceOrderHandler` throws `HttpException` with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`
````

Replacement:

````md
### SALES-order-ownership-and-nonempty

The system SHALL reject placing an order when the cart does not exist (`404`), belongs to another user (`401`), or is empty (`400`).

#### Scenario: placing an order for another user's cart rejected

- GIVEN a cart owned by user A
- WHEN user B calls `POST /orders/place` with that `cartId`
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `401 Unauthorized`

#### Scenario: placing an order for an empty cart rejected

- GIVEN an existing cart owned by the caller with zero items
- WHEN `POST /orders/place` is called
- THEN `OrderService.placeOrder` throws `HttpException` with HTTP `400 Bad Request`

Evidence: `nexcart-be/src/modules/sales/order.controller.ts`, `nexcart-be/src/modules/sales/order.service.ts`
````

### SALES-order-reserves-stock-before-creation

Previously: Scenario and Evidence referenced `PlaceOrderHandler` and `ReserveStockCommand`.

Baseline:

````md
### SALES-order-reserves-stock-before-creation

The system SHALL reserve inventory stock for every item in the cart via `InventoryModule` before converting the cart into an order and publishing `OrderPlacedEvent`.

#### Scenario: out-of-stock item blocks order placement

- GIVEN a non-empty cart containing an item whose requested quantity exceeds available inventory
- WHEN `POST /orders/place` is called
- THEN `InventoryServiceAdapter.reserveStock` dispatches `ReserveStockCommand`, fails on insufficient stock, and `PlaceOrderHandler` throws `HttpException` (`400 Bad Request`) without publishing `OrderPlacedEvent`

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
````

Replacement:

````md
### SALES-order-reserves-stock-before-creation

The system SHALL reserve inventory stock for every item in the cart via `InventoryModule` before converting the cart into an order and publishing `OrderPlacedEvent`.

#### Scenario: out-of-stock item blocks order placement

- GIVEN a non-empty cart containing an item whose requested quantity exceeds available inventory
- WHEN `POST /orders/place` is called
- THEN `InventoryServiceAdapter.reserveStock` calls `InventoryService.reserveStock`, fails on insufficient stock, and `OrderService.placeOrder` throws `HttpException` (`400 Bad Request`) without publishing `OrderPlacedEvent`

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`
````

### SALES-order-single-shop-and-compensating-release

Previously: Scenario and Evidence referenced `PlaceOrderHandler` and `ReleaseStockCommand`.

Baseline:

````md
### SALES-order-single-shop-and-compensating-release

The system SHALL assign placed orders (`POST /orders/place`) to the singleton active `Shop` with a valid buyer delivery address, enforce idempotency via `idempotencyKey` when supplied, and release reserved inventory items if reservation/persistence fails or if an admin transitions the order to `CANCELLED` or `FAIL`.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid buyer cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `ReleaseStockCommand` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/application/commands/place-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/src/modules/sales/order.controller.ts`
````

Replacement:

````md
### SALES-order-single-shop-and-compensating-release

The system SHALL assign placed orders (`POST /orders/place`) to the singleton active `Shop` with a valid buyer delivery address, enforce idempotency via `idempotencyKey` when supplied, and release reserved inventory items if reservation/persistence fails or if an admin transitions the order to `CANCELLED` or `FAIL`.

#### Scenario: post-reservation failure releases reserved stock

- GIVEN a valid buyer cart with items `SKU-1` and `SKU-2`
- WHEN `InventoryServiceAdapter.reserveStock` succeeds for `SKU-1` and fails on `SKU-2` (or `PrismaOrderRepository.create` fails after reservation)
- THEN the system calls `InventoryService.releaseStock` for `SKU-1` (and `SKU-2` if reserved) before propagating the error

Evidence: `nexcart-be/src/modules/sales/order.service.ts`, `nexcart-be/src/modules/sales/infrastructure/adapters/inventory-service.adapter.ts`, `nexcart-be/src/modules/sales/order.controller.ts`
````

### SALES-payment-event-sync

Previously: Requirement and Scenario referenced `ConfirmSaleCommand`.

Baseline:

````md
### SALES-payment-event-sync

The system SHALL confirm the order (`CONFIRMED`) and finalize inventory sale (`ConfirmSaleCommand`) on `PaymentCompletedEvent`, and cancel pending orders (`CANCELLED`) while releasing reserved stock on `PaymentFailedEvent`.

#### Scenario: payment completion confirms order and deducts inventory

- GIVEN an `Order` in `PENDING` status with reserved inventory
- WHEN `PaymentCompletedEvent` is published for that order
- THEN `PaymentEventsOrderHandler` transitions the order via `markAsPaid()` to `CONFIRMED` and dispatches `ConfirmSaleCommand` for each order item

Evidence: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`
````

Replacement:

````md
### SALES-payment-event-sync

The system SHALL confirm the order (`CONFIRMED`) and finalize inventory sale via `InventoryServiceAdapter.confirmSale` on `PaymentCompletedEvent`, and cancel pending orders (`CANCELLED`) while releasing reserved stock on `PaymentFailedEvent`.

#### Scenario: payment completion confirms order and deducts inventory

- GIVEN an `Order` in `PENDING` status with reserved inventory
- WHEN `PaymentCompletedEvent` is published for that order
- THEN `PaymentEventsOrderHandler` transitions the order via `markAsPaid()` to `CONFIRMED` and invokes `InventoryServiceAdapter.confirmSale` for each order item

Evidence: `nexcart-be/src/modules/sales/application/events/payment-events-order.handler.ts`, `nexcart-be/src/modules/sales/infrastructure/persistence/prisma-order.repository.ts`
````

### STORE-singleton-config

Previously: Scenario and Evidence named `GetStoreHandler` and `UpdateStoreHandler`.

Baseline:

````md
### STORE-singleton-config

The system SHALL expose the single store profile publicly at `GET /store` (auto-initializing a default active `Shop` row when absent) and restrict updates (`PUT /store`) to authenticated `ADMIN` users.

#### Scenario: unauthenticated admin update rejected

- GIVEN an authenticated caller with role `BUYER`
- WHEN `PUT /store` is called with store configuration updates
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

#### Scenario: public store read returns default shop profile

- GIVEN `nexcart-be` has a `StoreModule` connected to PostgreSQL
- WHEN `GET /store` is called without an auth token
- THEN `GetStoreHandler` returns the active `Shop`, nested warehouse `Address`, and active `productCount`

Evidence: `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/application/queries/get-store.handler.ts`, `nexcart-be/src/modules/store/application/commands/update-store.handler.ts`
````

Replacement:

````md
### STORE-singleton-config

The system SHALL expose the single store profile publicly at `GET /store` (auto-initializing a default active `Shop` row when absent) and restrict updates (`PUT /store`) to authenticated `ADMIN` users.

#### Scenario: unauthenticated admin update rejected

- GIVEN an authenticated caller with role `BUYER`
- WHEN `PUT /store` is called with store configuration updates
- THEN `ClerkAuthGuard` and `RolesGuard` reject the request with `403 Forbidden`

#### Scenario: public store read returns default shop profile

- GIVEN `nexcart-be` has a `StoreModule` connected to PostgreSQL
- WHEN `GET /store` is called without an auth token
- THEN `StoreService.getStore` returns the active `Shop`, nested warehouse `Address`, and active `productCount`

Evidence: `nexcart-be/src/modules/store/store.controller.ts`, `nexcart-be/src/modules/store/store.service.ts`
````
