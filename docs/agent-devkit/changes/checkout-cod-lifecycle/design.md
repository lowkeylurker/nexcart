# Checkout và vòng đời COD

## Goal

Người mua có thể thanh toán toàn bộ giỏ, một phần giỏ hoặc mua ngay. Shop có thể xác nhận giao hàng và thu tiền COD hoặc đóng đơn thất bại. Mỗi thao tác phải giữ đơn, giỏ, thanh toán và tồn kho nhất quán khi gửi lại, chạy đồng thời hoặc gặp lỗi giữa chừng.

## Scope

Hạng mục đầu tiên của [PRD MVP](../../../../PRD.md) bao gồm đặt đơn, tính phí theo biểu phí hiện tại, khởi tạo COD, xử lý đơn hết hạn, thao tác trạng thái trong Admin và xác nhận đơn ở Storefront. Tích hợp hãng vận chuyển, sự kiện theo dõi giao hàng, chat, catalog, AI và thanh toán online thuộc các hạng mục khác.

Các ràng buộc xuyên suốt:

- Giữ hai endpoint checkout của PRD, các route đọc đơn, mã trạng thái hiện có và response envelope hiện có.
- Dùng giao dịch PostgreSQL qua Prisma cho các thay đổi cần commit cùng nhau. Tiếp tục dùng optimistic lock theo SKU và ghi ledger trong cùng giao dịch với tồn kho.
- Kiểm tra Clerk buyer ở luồng mua và quyền `ADMIN` ở luồng vận hành. Giữ nguyên luồng thanh toán online cho đơn cũ.

## Behavior

1. **Đặt đơn.** `POST /orders/place` xác thực người mua, địa chỉ và nguồn sản phẩm. Với giỏ hàng, `selectedSkus` lấy các dòng được chọn và khi thiếu trường này thì mua toàn bộ giỏ. Mua ngay lấy `directItems` và giữ nguyên giỏ. Backend tính phí từ subtotal sau giảm giá theo biểu phí hiện tại: miễn phí từ 1.000.000₫, dưới ngưỡng là GHN 30.000₫ hoặc GHTK 25.000₫. Đơn `PENDING`, đặt giữ tất cả SKU, ledger `RESERVED` và việc xóa các dòng đã mua commit cùng nhau. Giỏ mua hết trở thành giỏ rỗng có thể sử dụng tiếp.
2. **Gửi lại yêu cầu đặt đơn.** Khóa được ràng buộc theo `buyerId`; khóa cũ từ header hoặc body vẫn được nhận. Nếu cả hai có mặt và khác nhau, trả `400`. So khớp nội dung chuẩn hóa gồm nguồn giỏ hoặc mua ngay, các SKU được yêu cầu, địa chỉ, phương thức giao và ghi chú. Thứ tự SKU và `shippingFee` cũ không ảnh hưởng so khớp. Gửi lại cùng khóa và nội dung trả cùng đơn kể cả khi giỏ đã thay đổi. Cùng khóa nhưng nội dung khác trả `409`. Không có khóa thì giữ khả năng tương thích, yêu cầu đó không có cam kết chống trùng. Storefront luôn gửi khóa và lưu khóa cùng payload đã gửi và mã đơn nhận được trong bản nháp theo người mua. Sau reload, nếu đã có mã định danh đơn thì tiếp tục bước COD; nếu chưa nhận phản hồi thì gửi lại payload ban đầu. Chỉ xóa bản nháp khi COD thành công hoặc người dùng chủ động bắt đầu lượt mới sau khi biết lượt trước đã kết thúc.
3. **Khởi tạo COD và hết hạn.** `POST /payments/init` giữ hợp đồng `orderId`, `amount`, `method: COD`, `currency: VND`. Backend xác thực chủ đơn và số tiền. Lượt đầu tạo `Payment.PENDING` và một dòng audit `PENDING` trong cùng giao dịch, sau commit phát sự kiện xác nhận đặt đơn cho pipeline notification hiện có. Yêu cầu tương đương trả cùng `paymentId` khi Payment đang `PENDING` hoặc đã `COMPLETED`. Đề xuất thời hạn giữ tồn **30 phút** cho đơn mới chưa khởi tạo COD. Lỗi tạm thời rollback phần khởi tạo và cho phép thử lại trong thời hạn. Job chạy mỗi phút, hủy các đơn chưa khởi tạo đã tới hạn và trả tồn trong một giao dịch, có thể chạy lại an toàn. Yêu cầu khởi tạo mới tại hoặc sau hạn trả `409` kể cả khi job chưa chạy. Nếu đơn hết hạn, Storefront báo kết quả và chuyển người mua về giỏ. Các SKU đã mua không tự thêm lại vào giỏ.
4. **Xử lý trong Admin.** Từ `PENDING`, cho phép `CONFIRMED` khi COD đã khởi tạo hoặc `CANCELLED` để trả tồn. Từ `CONFIRMED`, cho phép `SHIPPING` hoặc `CANCELLED`. Từ `SHIPPING`, cho phép `SUCCESS` hoặc `FAIL`. `SUCCESS` nghĩa là đã giao và đã thu tiền, cập nhật `Payment.COMPLETED`, `paidAt`, audit `COMPLETED` và ledger `SOLD`, đồng thời giảm `quantity` và `reserved`. `FAIL` hoặc `CANCELLED` trả `reserved` mà giữ nguyên `quantity`, đồng thời ghi audit `FAILED` nếu đã có COD. Ba trạng thái kết thúc không thể mở lại. Gửi lại cùng trạng thái trả trạng thái hiện tại và không ghi audit hoặc ledger mới. Lệnh chuyển sai trả `409`. UI Admin chỉ hiện thao tác hợp lệ và yêu cầu xác nhận đã thu tiền trước `SUCCESS`.
5. **Đọc biên nhận.** `/checkout/complete?order=…` dùng đúng mã đơn yêu cầu. Đơn tồn tại nhưng chưa khởi tạo COD hiển thị trạng thái chờ, không hiện thông báo thành công. Đơn đã khởi tạo hiển thị phí và phương thức giao, ghi chú và trạng thái thanh toán đã lưu sau cả khi reload. Lịch sử đơn hiển thị đúng trạng thái giao và thanh toán, kể cả `SHIPPING` trong khi tiền COD vẫn chờ thu.

## Edge cases

- Một SKU thiếu tồn hoặc cập nhật giỏ thất bại sau khi ghi đơn trong giao dịch phải rollback cả đơn, giỏ, tồn và ledger. Hai yêu cầu tranh SKU cuối chỉ một yêu cầu đi qua. Tranh chấp transaction được thử lại hữu hạn từ đầu và đọc lại dữ liệu. Cập nhật giỏ thông thường cũng phải đồng bộ với checkout để không ghi đè thay đổi của nhau. Hai checkout từ cùng giỏ và cùng dòng với hai khóa khác nhau chỉ được mua dòng đó một lần.
- Dữ liệu không hợp lệ, cart hoặc địa chỉ không thuộc buyer, lỗi xác thực và yêu cầu Admin từ buyer bị chặn trước thay đổi. Khi thanh toán bằng phương thức khác hoặc dùng tiền tệ khác cho đơn COD mới, từ chối trước khi ghi. Bất kỳ cạnh tranh nào giữa khởi tạo COD, hủy thủ công, job hết hạn và thao tác chốt đơn đều dùng cùng điều kiện cập nhật trạng thái. Nếu ghi một SKU khi chốt/hủy thất bại, cả trạng thái đơn, thanh toán, audit và ledger rollback.
- Các đơn tạo trước migration vẫn đọc được bằng mã đơn. Khi một buyer gửi lại khóa đã dùng cho đơn cũ thiếu fingerprint, trả `409` để tránh tạo đơn mới hoặc đoán payload trước đó. Dữ liệu cũ thiếu bằng chứng xác định tồn đã giữ cho từng đơn. Trước rollout, đối soát đơn mở với payment, tồn và ledger, xử lý theo từng đơn trước khi mở luồng mới. Migration không tự gán hạn hoặc tự giải phóng tồn cho đơn cũ. Với đơn COD cũ chưa đối soát, các yêu cầu khởi tạo COD hoặc cập nhật trạng thái Admin trả `409` để xử lý thủ công. Đơn có payment online tiếp tục theo luồng cũ.
- Sau khi trạng thái commit, việc gửi notification vẫn dùng EventBus/BullMQ hiện có. Nhánh retry thành công không phát lại sự kiện. Cơ chế giao notification bảo đảm trước sự cố tiến trình dừng đúng giữa commit và phát event nằm ngoài hạng mục này.

## Interfaces

- Prisma dùng unique ghép `(buyerId, idempotencyKey)` và giữ tính nullable cho khách API cũ. Lưu dấu vết payload chuẩn hóa và `codInitExpiresAt` nullable. Mốc này được giữ trên đơn mới để nhận diện cohort và kiểm tra thời hạn. Khoảng giữ tồn và chu kỳ quét là giá trị ứng dụng. Một `Payment` mỗi `orderId` vẫn do unique hiện có bảo vệ.
- `POST /orders/place` vẫn trả `OrderDto` hiện có. `shippingFee` đầu vào được nhận để giữ tương thích, còn `finalPrice` và phí trả về luôn lấy từ backend. API đọc đơn lấy `paymentStatus` từ `Payment` và giữ tập giá trị public hiện có. Thêm `codInitialized` để phân biệt chưa có payment và đang chờ thu tiền. `GET /orders/admin` thêm `allowedTransitions` tính từ cùng chính sách server, bao gồm danh sách rỗng cho đơn COD cũ cần đối soát. `PATCH /orders/:id/status` giữ tham số và envelope hiện có. Đơn chưa có payment mà đã tới hạn trả `409` với `message: COD_INIT_EXPIRED` trong error envelope hiện có. Gọi init trước hạn cho đơn đã bị Admin hủy trả lỗi trạng thái riêng.
- Tái sử dụng service/domain/repository Sales, Inventory và Payment, cùng `ScheduleModule` đã có. Mở rộng các thao tác repository cần dùng chung Prisma transaction và giữ hành vi độc lập cho caller hiện có. Dùng mã đơn trong lý do ghi ledger để đối chiếu theo đơn. COD do giao dịch chốt đơn xử lý, không đi qua nhánh webhook online có thể ghi tồn lần hai.

## Verification

- Jest unit hoặc service test cho nhánh toàn bộ giỏ, một phần, mua ngay, quyền, phí, idempotency, khởi tạo COD, ma trận trạng thái, thời hạn và DTO.
- HTTP E2E với PostgreSQL thử nghiệm chạy migration. Khẳng định kết quả commit/rollback thật, thử tranh SKU cuối, lỗi giữa transaction, hai lượt init, xung đột hết hạn và số dòng ledger/audit. Chạy thêm smoke buyer/admin với Clerk, Redis và Socket.IO, xác nhận notification đầu tiên đến đúng người mua khi COD đã khởi tạo.
- Chạy Prisma generate, Jest, backend typecheck và build, cùng build Storefront/Admin. Kiểm thử reload sau khi mất phản hồi ở cả hai lần gọi, biên nhận tải theo mã đơn và thao tác Admin bằng hai tài khoản. Chứng cứ runtime sẽ được tạo trong giai đoạn thực hiện.

## Related context

- [Sales](../../../llm/domains/sales.md)
- [Payment](../../../llm/domains/payment.md)
- [Inventory](../../../llm/domains/inventory.md)
- [Notification](../../../llm/domains/notification.md)

## Previous work

- [Complete Real Buyer Purchase Flow](../archive/2026-11-25-complete-buyer-purchase-flow/design.md)
- [Verification của luồng mua trước đây](../archive/2026-11-25-complete-buyer-purchase-flow/tasks.md)
