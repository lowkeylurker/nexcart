# Handoff: Crawl catalog cầu lông ShopVNB

## Objective

Thu thập catalog cầu lông công khai, duyệt dữ liệu và nhập các bản ghi được duyệt vào NexCart. Giữ đủ 12 mẫu hiện có.

## State

- Phase: implement / verify
- Current task: Task 4 — diễn tập theo quy mô thật và triển khai có duyệt.
- Approval: [tasks.md](tasks.md) approved. Phạm vi chỉ gồm cầu lông.
- Status: Các bước CLI, pilot và kiểm tra transaction đã chạy. Đợt MVP giới hạn 3.000 URL trong số 21.238 ứng viên đã phát hiện và dùng checkpoint `artifacts/shopvnb-run/full`. Chưa apply manifest cho đợt MVP.

## Decisions

- Dùng ảnh CDN thật đã xác minh và mô tả viết lại. Manifest giữ trạng thái/giá nguồn riêng. SKU mới vào kho bằng 0. Chỉ apply manifest có hash duyệt sau khi kiểm tra ảnh, taxonomy, biến thể và dữ liệu vận chuyển.
- Không cập nhật 12 SKU mẫu hoặc dữ liệu đã tồn tại. Import dừng trước DB đích nếu phát hiện hồi quy storefront.

## Evidence

- `npm --prefix nexcart-be test -- --runInBand src/scripts/shopvnb src/modules/catalog/catalog.service.spec.ts` — 26/26 pass. TypeScript noEmit và lint thư mục CLI pass.
- Pilot `artifacts/shopvnb-run/pilot-validated/report.json` — 60 sản phẩm cầu lông, 59 giá nguồn, 60 URL ảnh ứng viên.
- Mốc staging toàn bộ ngày 03/12/2026 — discovery hoàn tất với 21.238 URL. Mốc report kiểm tra 273 URL, nhận 253 sản phẩm cầu lông và loại 20 ngoài phạm vi. Kiểm tra số dòng crawl để lấy tiến độ mới.
- PostgreSQL riêng `nexcart_shopvnb_stage_1796279535072` — dry-run, bỏ qua ID mẫu, tạo tồn kho 0, chạy lại và rollback lô đều được xác minh. Diễn tập 20 SKU mới tồn kho 0 xác nhận vợt có hàng mất khỏi 20 kết quả mới nhất mà trang chủ đang dùng.
- Sau yêu cầu nạp dữ liệu vào DB, snapshot 381 URL đã xử lý cùng pilot và 12 mẫu ban đầu được nạp vào `nexcart.shopvnb_staging.products`. Đối chiếu đủ 371 ID cầu lông duy nhất theo payload JSONB. Nạp lại cùng snapshot cập nhật 0 dòng. Catalog công khai vẫn có 18 sản phẩm và đủ 12 mẫu cũ.
- Người dùng duyệt hiển thị hàng tồn kho 0. `shopvnb:publish-reference` đưa 359 mẫu mới từ snapshot staging lên catalog tham khảo, thêm 0 bản ghi khi chạy kiểm tra lại, giữ nguyên 12 mẫu đã bán thử. Tổng catalog công khai hiện là 377. Các mẫu chưa có biến thể xác nhận được hiển thị hết hàng, giá nguồn ở thông số. Trang chủ lấy vợt nổi bật qua truy vấn tồn kho riêng.

## Changed files

- `nexcart-be/src/scripts/shopvnb/`, `nexcart-be/package*.json` — thực thi CLI, parser, kiểm tra nhập và kiểm thử.
- `docs/llm/domains/catalog.md` — hành vi CLI đã được kiểm chứng.
- `.gitignore` — bỏ qua checkpoint dữ liệu crawl theo lần chạy. Fixture 12 mẫu ban đầu ở đường dẫn riêng.

## Remaining work

- Đối chiếu số URL và kết quả từ worker đang chạy. Nếu bị ngắt, tiếp tục từ `urls.jsonl` và `crawl.jsonl` sau khi xác nhận worker trước đã dừng. Với 403 hoặc 429 phải kiểm tra nguyên nhân và thời gian chờ trước khi tiếp tục.
- Khi crawl kết thúc, xuất lại `report.json`, `review.csv` và `draft.json`. Duyệt giá, phân loại, chuẩn đóng gói và các biến thể thiếu bằng chứng rồi tạo manifest và xác nhận SHA-256.
- Xử lý hồi quy chọn vợt nổi bật trong phạm vi thay đổi đã được duyệt riêng và diễn tập đúng quy mô trước khi nhập DB đang phục vụ.

## Risks and blockers

- 21.238 URL là danh sách ứng viên, có URL nhiều môn. Không dùng số này làm tổng sản phẩm cầu lông.
- Đợt nhập DB đích đang bị chặn bởi hồi quy trang chủ đã xác nhận và manifest dữ liệu chưa được duyệt.

## Next action

Crawl MVP đã giới hạn 3.000 URL ứng viên và sẽ đọc lại các bản ghi cầu lông
được thu trước khi bổ sung trường nguồn. Worker phiên 73846 tự chạy
`validate --dir ../artifacts/shopvnb-run/full --max-urls 3000` khi hoàn thành.
Đối chiếu số URL và độ phủ từng trường trong `report.json`; kiểm tra
`refresh-errors.jsonl` nếu lượt bổ sung có lỗi. Khi cần chạy tiếp, xác nhận
worker cũ đã dừng rồi dùng `crawl --dir ../artifacts/shopvnb-run/full
--max-urls 3000 --refresh-badminton`.
