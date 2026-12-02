# Handoff: Checkout và vòng đời COD

## Objective

Xác minh checkout toàn bộ giỏ, một phần giỏ và mua ngay, khôi phục khi mất phản hồi, và chốt hoặc trả tồn COD đúng một lần.

## State

- Phase: verify
- Current task: Task 4, smoke test Storefront/Admin với Clerk thật. Task 5 cũng còn thiếu smoke này.
- Approval: approved theo [tasks.md](tasks.md).
- Status: Backend, Storefront, Admin và wiki đã cập nhật. Task 1–3 đạt kiểm tra. Hạng mục vẫn ở mục Changes.

## Decisions

- Giữ hai API checkout theo [thiết kế đã duyệt](design.md). Giữ tồn 30 phút cho đơn chưa khởi tạo COD. Đơn cũ giữ cutoff null và được đối soát trước rollout.
- Giao dịch serializable dùng retry hữu hạn và chỉ ghi các dòng giỏ thay đổi. `CommonModule` dùng `forwardRef` khi re-export IAM để Nest khởi động được với vòng import hiện có.

## Evidence

- Backend Prisma generate, TypeScript và build đạt. Jest chạy 68 unit test trong 17 suite.
- `npm run test:e2e -- --runInBand` đạt 10 ca trên PostgreSQL đã migrate và Redis thật. Suite kiểm tra Socket.IO với hai danh tính fixture và dùng role guards thật. Migration giữ mã đơn mẫu cũ, tổng 125.000₫ và phí 25.000₫, với hai cột mới null.
- Admin và Storefront build đạt với cấu hình thử. Typecheck đạt. `npm run lint` riêng của Storefront báo lỗi baseline `next/core-web-vitals`.
- Validator wiki kiểm tra 45 yêu cầu, không báo lỗi hoặc cảnh báo. Delta đã nhập vào Sales, Payment, Inventory và Notification.

## Changed files

- `nexcart-be/prisma/migrations/20261130000000_checkout_cod_lifecycle/migration.sql` và các service Sales/Inventory/Payment thực hiện lifecycle COD.
- `nexcart-fe/src/app/(buyer)/checkout/`, bản nháp checkout, session Clerk và cart/order queries đổi để resume theo đúng buyer. Admin `/orders` dùng `allowedTransitions`.
- `nexcart-be/test/checkout-cod.e2e-spec.ts` kiểm tra giao dịch, tranh chấp, quyền, event online cũ và notification.

## Remaining work

1. Smoke trình duyệt với hai buyer và một admin trong môi trường Clerk thử. Làm mất phản hồi ở từng bước đặt đơn và init, tải lại rồi thử lại. Kiểm tra một đơn và một payment cho mỗi lượt, đổi buyer giữ đúng giỏ và bản nháp, và Admin xác nhận đã thu tiền trước khi chốt.
2. Ghi chứng cứ Task 4/5 và review trước khi archive. Đối soát đơn cũ trên database đích theo truy vấn đọc trong [tasks.md](tasks.md#rollout) trước khi mở luồng.

## Risks and blockers

Clerk env tại workspace dùng placeholder. Các ca browser với đăng nhập thật chưa chạy. Migration chỉ áp dụng trên database thử nghiệm.

## Next action

Dùng môi trường Clerk thử đã cấu hình để chạy smoke test ở Task 4. Ghi nhận kết quả ở Task 4 và Task 5.
