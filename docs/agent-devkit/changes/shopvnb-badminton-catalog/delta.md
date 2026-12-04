# Delta

Merged into docs/llm/: 2026-12-03

## ADDED Requirements

### CAT-shopvnb-badminton-crawl

Page: `docs/llm/domains/catalog.md`
Search: checked all CAT requirements. The catalog wiki covers browse, product operations, and inventory projection. It has no ShopVNB collection requirement.

Requirement:

````md
### CAT-shopvnb-badminton-crawl

The ShopVNB catalog CLI SHALL classify public product URLs and export a deduplicated badminton dataset with source references and per-URL processing outcomes.

#### Scenario: Mixed sport discovery with a duplicate badminton product

- GIVEN public sitemap entries for one verified badminton product on two URLs and a pickleball product
- WHEN the CLI classifies and exports the discovered catalog
- THEN the badminton product appears once in the export and the pickleball item is recorded as out of scope

#### Scenario: A product cannot be fetched under the source rules

- GIVEN a discovered URL that robots.txt disallows
- WHEN the crawler prepares to fetch the URL
- THEN it records the block and leaves the URL unfetched

Evidence: `nexcart-be/src/scripts/shopvnb/crawl.ts`, `nexcart-be/src/scripts/shopvnb/normalize.ts`
````

### CAT-shopvnb-badminton-import

Page: `docs/llm/domains/catalog.md`
Search: checked all CAT requirements. The product write and uniqueness requirements cover the regular catalog API. They have no reviewed, additive ShopVNB import requirement.

Requirement:

````md
### CAT-shopvnb-badminton-import

The ShopVNB catalog CLI SHALL import approved badminton rows additively, preserving existing NexCart rows and initializing inventory for new variants at zero.

#### Scenario: Importing an approved product and rerunning the same manifest

- GIVEN an approved badminton product with a stable external ID and valid variant data
- WHEN the manifest is applied twice to NexCart
- THEN the first application creates one product and its variants with zero available stock and the second creates zero rows

#### Scenario: Existing sample SKU appears in the approved manifest

- GIVEN one of the twelve Yonex records from the initial ShopVNB sample
- WHEN an import matches its source identity
- THEN the existing catalog fields, product and variant IDs, images and inventory are preserved

Evidence: `nexcart-be/src/scripts/shopvnb/import.ts`, `nexcart-be/src/scripts/shopvnb/import.spec.ts`
````
