# Delta

Merged into docs/llm/: 2026-12-02

## ADDED Requirements

### CAT-product-list-specifications

Page: `docs/llm/domains/catalog.md`
Search: Đã đối chiếu các yêu cầu CAT trong wiki. CAT-product-detail-stock áp dụng cho tồn kho API chi tiết. Chưa có yêu cầu cho thông số của API danh sách.

Requirement:

````md
### CAT-product-list-specifications

The catalog list SHALL return product specifications on the current page when the request includes `includeSpecifications=true`.

#### Scenario: specifications requested for a page

- GIVEN a matching product with stored specifications and a matching product without specifications
- WHEN a caller requests the page containing both products with `includeSpecifications=true`
- THEN each product includes a specifications array of field and content pairs, empty for the product without specifications

#### Scenario: existing list callers

- GIVEN a caller using the existing catalog list query
- WHEN the caller omits `includeSpecifications`
- THEN the list response retains its existing fields

Evidence: `nexcart-be/src/modules/catalog/catalog.controller.ts`, `nexcart-be/src/modules/catalog/catalog.service.ts`, `nexcart-be/src/modules/catalog/catalog.service.spec.ts`
````

### CAT-storefront-racket-comparison

Page: `docs/llm/domains/catalog.md`
Search: Đã đối chiếu các yêu cầu CAT trong wiki. Chưa có yêu cầu trình bày so sánh ở danh mục vợt.

Requirement:

````md
### CAT-storefront-racket-comparison

The racket category SHALL show available weight/grip, balance, shaft stiffness, and maximum tension beside each listed racket.

#### Scenario: racket specifications available

- GIVEN a racket with stored specifications
- WHEN a buyer opens its racket category page
- THEN the listing shows the stored specifications and links to the racket detail for variant selection

#### Scenario: specification omitted

- GIVEN a racket without a stored maximum tension
- WHEN the buyer reads its listing
- THEN the maximum tension is shown as unavailable

Evidence: `nexcart-fe/src/app/(buyer)/category/[slug]/page.tsx`, `nexcart-fe/src/app/(buyer)/category/[slug]/category-detail-client.tsx`
````

### CAT-storefront-category-entry

Page: `docs/llm/domains/catalog.md`
Search: Đã đối chiếu các yêu cầu CAT trong wiki. CAT-category-not-found chỉ mô tả API trả 404. Chưa có yêu cầu cho điều hướng danh mục trên trang chủ.

Requirement:

````md
### CAT-storefront-category-entry

The storefront home page SHALL link buyers to the available racket, shoe, string, and shuttlecock categories before the featured product.

#### Scenario: mobile catalog entry

- GIVEN the shop has all four categories
- WHEN a buyer opens the homepage on a narrow screen
- THEN category links appear after the header and before the court image, and link to the respective category pages

#### Scenario: a category is unavailable

- GIVEN the category list does not contain the shoe category
- WHEN the buyer opens the homepage
- THEN the shoe shortcut is omitted and the all-products link remains available

Evidence: `nexcart-fe/src/app/(buyer)/(home)/home-client.tsx`
````
