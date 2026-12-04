# Crawl catalog cầu lông ShopVNB tasks

## Design

[Crawl catalog cầu lông ShopVNB](design.md)

## Global Constraints

- Chỉ đọc URL HTTPS công khai được `robots.txt` cho phép trên host ShopVNB. Chỉ theo chuyển hướng trong danh sách host được phép và kiểm tra lại URL đích.
- Giai đoạn crawl và duyệt xuất file ngoài DB catalog. Lệnh ghi chỉ nhận manifest đã duyệt và đích DB được chỉ định.
- SKU nguồn ổn định nhận dạng sản phẩm. Mười hai mẫu seed hiện có và các bản ghi NexCart đã tồn tại được giữ nguyên.
- Tồn kho NexCart khởi tạo bằng 0 cho SKU mới. Giá và tình trạng bán ở VNB là dữ liệu tham khảo, phục vụ lần duyệt.

## Impact map

- **Entry:** no existing source; planned entry: [design](design.md#interfaces) `shopvnb:catalog` CLI. `prisma/seed-shopvnb.ts::main` là seed 12 mẫu hiện có.
- **Flow:** no existing flow; planned flow: sitemap → URL công khai → crawler HTML → dữ liệu cần duyệt → manifest đã duyệt → Prisma import → catalog storefront (pending approval).
- **State changes:** lưu checkpoint, manifest và nhật ký, sau đó thêm nhóm hàng đã duyệt vào catalog/inventory theo lô với tồn kho 0 (pending approval).
- **External effects:** GET ShopVNB theo robots và kiểm tra URL ảnh CDN, đọc/ghi PostgreSQL chỉ ở import (pending approval).
- **Change candidates:** `nexcart-be/package.json`, `nexcart-be/src/scripts/shopvnb/{cli,crawl,normalize,import}.ts` và các spec kèm theo (pending approval).
- **Verification:** Jest với fixture nội bộ, dry-run, import lặp/rollback trên DB thử nghiệm, đối chiếu 12 mẫu và smoke storefront trên snapshot thật (pending approval).
- **Verified at:** `541de5681f76555081c0421d50973d4278d35db3`. Đối chiếu thêm seed, schema và 12 fixture hiện có trong working tree.

## Tasks

### Task 1 — Phát hiện và tải trang công khai

Files: `nexcart-be/package.json::scripts`, `nexcart-be/src/scripts/shopvnb/cli.ts::main`, `nexcart-be/src/scripts/shopvnb/crawl.ts::discover`, `crawl.ts::crawl`, `crawl.spec.ts`.

Interfaces: nhận robots, sitemap index, sitemap nhóm sản phẩm, danh mục và thư mục lần chạy. Xuất `urls.jsonl` cùng trạng thái/checkpoint cho từng URL.
Change: phát hiện URL chuẩn, xử lý phân trang danh mục công khai, tuân thủ allowlist và robots, giới hạn nhịp tải và tiếp tục sau khi ngắt. Ghi rõ URL chuyển hướng, lỗi chỉ thử lại giới hạn và lý do dừng.
Verify: fixture danh mục và sitemap trộn môn, chuyển hướng tới đường dẫn bị chặn, `403`, `429` có Retry-After, `404/410`, `5xx` hết retry và resume không tải lại URL đã hoàn tất. Chứng minh CLI không kết nối DB ở bước này.
Progress: done
Result: Jest crawler fixtures pass. Live discovery completed with 21,238 unique URLs.

### Task 2 — Chuẩn hóa và duyệt dữ liệu cầu lông

Files: `nexcart-be/src/scripts/shopvnb/normalize.ts::normalizeProduct`, `normalize.ts::buildReviewManifest`, `normalize.spec.ts`, `cli.ts::main`.

Interfaces: nhận kết quả crawl, bảng ánh xạ taxonomy, dữ liệu giá/kích thước được duyệt và danh sách 12 mẫu. Xuất `products.jsonl`, `review.csv`, manifest và hash.
Change: dùng breadcrumb và danh mục để nhận hàng cầu lông, khử trùng theo nguồn, giữ giá nguồn và trạng thái bán tách biệt. Chuẩn bị mô tả tiếng Việt viết lại, chỉ nhận cấu hình có bằng chứng và ảnh thật đúng mẫu. Đưa giá liên hệ, biến thể/kích thước chưa xác định, phân loại mâu thuẫn và ảnh hỏng vào hàng duyệt.
Verify: fixture vợt và giày nhiều size, quả cầu/phụ kiện, sản phẩm cùng hãng thuộc môn khác, SKU xuất hiện trên hai URL, hai loại giá và dữ liệu thiếu. Dry-run pilot 60 mẫu theo nhóm có dữ liệu. Đối soát bản ghi và xác minh ảnh VNB qua Next.js, gồm cả cấu trúc đường dẫn gallery và san_pham.
Progress: done
Result: Pilot 60/60 parsed as badminton; 59 source prices and 60 photo URL candidates exported. Mixed-sport exclusions and duplicate handling verified by fixtures.

### Task 3 — Dry-run và import theo lô

Files: `nexcart-be/src/scripts/shopvnb/import.ts::planImport`, `import.ts::applyImportBatch`, `import.spec.ts`, `cli.ts::main`.

Interfaces: nhận manifest đã duyệt/hash, đích DB, file journal và chế độ dry-run/apply. Xuất báo cáo đối soát và ID lô mới.
Change: tìm theo SKU namespace, slug, SKU biến thể và inventory, kể cả hàng đã xóa mềm. Giữ 12 ID nguồn mẫu ngoài tập tạo/cập nhật. Thêm product/spec/variant/liên kết shop/inventory 0 theo transaction, tận dụng retry transaction hiện có. Đối soát sau gián đoạn bằng khóa đã ghi, bảo vệ dữ liệu đã tồn tại khi chạy lại.
Verify: manifest bị đổi hash, trùng source/SKU/slug và inventory, dry-run không ghi, rollback lô gặp lỗi, resume sau commit, rerun 0 tạo mới. So sánh toàn bộ cột hợp lệ của 12 mẫu và tồn kho cũ trước/sau trên DB thử nghiệm.
Progress: done
Result: Jest import checks pass. Separate PostgreSQL rehearsal verified dry-run, protected ID, zero stock, repeat apply and complete failed-batch rollback.

### Task 4 — Diễn tập theo quy mô thật và triển khai có duyệt

Files: `docs/llm/domains/catalog.md` mục Requirements, Flow và Sources sau khi kiểm chứng; artifact báo cáo từ `nexcart-be/src/scripts/shopvnb/cli.ts::main`.

Interfaces: nhận snapshot cầu lông toàn bộ, báo cáo ngoại lệ, manifest đã duyệt, DB thử nghiệm và bản sao trước lần import DB đích.
Change: chốt số lượng sản phẩm duy nhất và kết quả từng URL. Diễn tập theo lô, chốt báo cáo ảnh, giá, tồn kho và hồi quy storefront. Sau khi duyệt kết quả diễn tập, apply theo lô trên DB đích. Ghi ID mới và dừng tại lô lỗi.
Verify: đối chiếu toàn bộ URL, manifest và DB theo ID nguồn. Smoke danh mục, tìm kiếm, lọc giá, chi tiết nhiều biến thể, ảnh Next.js, giữ vợt có hàng nổi bật, và xác nhận SKU 0 tồn kho không thể bán. So sánh truy vấn lọc giá với baseline và lưu kết quả.
Progress: todo
Result: Crawl toàn bộ đang chạy vào staging. PostgreSQL staging xác nhận 20 sản phẩm mới tồn kho 0 làm vợt có hàng biến mất khỏi trang đầu mà trang chủ dùng. Giữ điểm dừng trước DB đích.

## Files inspected, no change

- `nexcart-be/prisma/schema.prisma::Product`, `ProductVariant`, `InventoryItem` — trường bắt buộc và khóa thực tế.
- `nexcart-be/prisma/seed-shopvnb.ts::main`, `artifacts/shopvnb-sample/{products,editorial}.json` — 12 mẫu hiện có, nội dung nguồn và cách ánh xạ CDN.
- `nexcart-be/prisma/serializable-transaction.ts::serializableTransaction` — retry P2034.
- `nexcart-be/src/modules/catalog/catalog.service.ts::listProducts`, `getProductDetails`, `publishProduct` — dữ liệu công khai, quy mô lọc giá và hành vi hiển thị.
- `nexcart-be/src/modules/sales/cart.service.ts::assertStockAvailable` — yêu cầu inventory 0 thực sự để chặn bán.
- `nexcart-fe/next.config.ts` — phạm vi tải ảnh CDN.
- `nexcart-fe/src/app/(buyer)/(home)/HomeClient.tsx::HomeClient` — vợt nổi bật dựa trên danh sách đầu.
- `nexcart-fe/src/app/(buyer)/product/[slug]/ChooseProductVariant.tsx::ChooseProductVariant` — chọn biến thể theo tên khi chưa có ma trận option.

## Approval Gate

Status: approved

## Decision Log

Limit the MVP run to 3,000 distinct candidate URLs. Refresh previously collected
badminton results within the same selection. Record source ratings and counts,
availability and explicit quantity, description text, specs, and variant option
evidence when available in public markup. Keep those values as source evidence
for review. Confirmed by the user on 2026-12-03.
