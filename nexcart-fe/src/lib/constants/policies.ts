/**
 * Policy content for static pages
 */

export interface PolicyContent {
  title: string
  lastUpdated: string
  content: string
}

export const POLICIES: Record<string, PolicyContent> = {
  'terms-of-service': {
    title: 'Điều khoản dịch vụ',
    lastUpdated: '01/01/2026',
    content: `
## 1. Giới thiệu

Chào mừng bạn đến với NexCart. Khi sử dụng dịch vụ của chúng tôi, bạn đồng ý với các điều khoản và điều kiện sau đây. Vui lòng đọc kỹ trước khi sử dụng.

## 2. Định nghĩa

- **"NexCart"** hoặc **"Chúng tôi"**: Công ty TNHH NexCart Việt Nam
- **"Người dùng"** hoặc **"Bạn"**: Bất kỳ cá nhân hoặc tổ chức nào sử dụng dịch vụ của NexCart
- **"Dịch vụ"**: Nền tảng thương mại điện tử NexCart bao gồm website và ứng dụng di động
- **"Người bán"**: Cá nhân hoặc tổ chức đăng ký bán hàng trên NexCart
- **"Người mua"**: Cá nhân hoặc tổ chức mua hàng trên NexCart

## 3. Tài khoản người dùng

### 3.1 Đăng ký tài khoản
- Bạn phải cung cấp thông tin chính xác và đầy đủ khi đăng ký
- Bạn chịu trách nhiệm bảo mật thông tin tài khoản của mình
- Mỗi cá nhân chỉ được sở hữu một tài khoản

### 3.2 Bảo mật tài khoản
- Không chia sẻ mật khẩu với người khác
- Thông báo ngay cho chúng tôi nếu phát hiện truy cập trái phép
- Chúng tôi không chịu trách nhiệm cho các thiệt hại do lộ thông tin tài khoản

## 4. Quy định mua bán

### 4.1 Đối với người mua
- Kiểm tra kỹ thông tin sản phẩm trước khi đặt hàng
- Cung cấp địa chỉ giao hàng chính xác
- Thanh toán đầy đủ theo phương thức đã chọn
- Có quyền đổi/trả hàng theo chính sách

### 4.2 Đối với người bán
- Đăng sản phẩm đúng mô tả, hình ảnh thực tế
- Xử lý đơn hàng trong thời gian quy định
- Không bán hàng cấm, hàng giả, hàng nhái
- Tuân thủ chính sách giá và khuyến mãi

## 5. Thanh toán và Hoàn tiền

### 5.1 Phương thức thanh toán
- Thanh toán khi nhận hàng (COD)
- Ví điện tử (MoMo, ZaloPay, VNPay)
- Thẻ tín dụng/ghi nợ quốc tế
- Chuyển khoản ngân hàng

### 5.2 Hoàn tiền
- Hoàn tiền trong 3-5 ngày làm việc sau khi yêu cầu được chấp thuận
- Hoàn tiền về phương thức thanh toán ban đầu hoặc ví NexCart

## 6. Sở hữu trí tuệ

- Mọi nội dung trên NexCart thuộc quyền sở hữu của chúng tôi hoặc các bên liên quan
- Không sao chép, phân phối nội dung mà không có sự cho phép
- Người bán chịu trách nhiệm về quyền sở hữu trí tuệ của sản phẩm đăng bán

## 7. Giới hạn trách nhiệm

- Chúng tôi không đảm bảo dịch vụ hoạt động liên tục không gián đoạn
- Không chịu trách nhiệm về các thiệt hại gián tiếp phát sinh từ việc sử dụng dịch vụ
- Trách nhiệm tối đa không vượt quá giá trị giao dịch liên quan

## 8. Thay đổi điều khoản

Chúng tôi có quyền thay đổi điều khoản bất cứ lúc nào. Những thay đổi quan trọng sẽ được thông báo qua email hoặc thông báo trên ứng dụng.

## 9. Liên hệ

Nếu có thắc mắc về điều khoản dịch vụ, vui lòng liên hệ:
- Email: support@nexcart.vn
- Hotline: 1900 xxxx xx
- Địa chỉ: 123 Đường ABC, Quận 1, TP. Hồ Chí Minh
    `
  },
  'privacy-policy': {
    title: 'Chính sách bảo mật',
    lastUpdated: '01/01/2026',
    content: `
## 1. Cam kết bảo mật

NexCart cam kết bảo vệ quyền riêng tư và thông tin cá nhân của người dùng. Chính sách này mô tả cách chúng tôi thu thập, sử dụng và bảo vệ dữ liệu của bạn.

## 2. Thông tin chúng tôi thu thập

### 2.1 Thông tin bạn cung cấp
- Họ tên, email, số điện thoại khi đăng ký
- Địa chỉ giao hàng
- Thông tin thanh toán (được mã hóa)
- Nội dung đánh giá, bình luận

### 2.2 Thông tin tự động thu thập
- Địa chỉ IP, loại thiết bị, trình duyệt
- Thời gian và tần suất truy cập
- Lịch sử xem sản phẩm, tìm kiếm
- Vị trí địa lý (nếu bạn cho phép)

### 2.3 Thông tin từ bên thứ ba
- Thông tin từ mạng xã hội khi bạn liên kết tài khoản
- Dữ liệu từ đối tác quảng cáo và phân tích

## 3. Mục đích sử dụng

Chúng tôi sử dụng thông tin để:
- Xử lý đơn hàng và giao hàng
- Hỗ trợ khách hàng
- Cá nhân hóa trải nghiệm mua sắm
- Gửi thông báo về đơn hàng, khuyến mãi
- Phân tích và cải thiện dịch vụ
- Phát hiện và ngăn chặn gian lận

## 4. Chia sẻ thông tin

Chúng tôi có thể chia sẻ thông tin với:
- Người bán (để xử lý đơn hàng)
- Đơn vị vận chuyển (để giao hàng)
- Đối tác thanh toán (để xử lý giao dịch)
- Cơ quan chức năng (khi có yêu cầu pháp lý)

**Chúng tôi KHÔNG bán thông tin cá nhân của bạn cho bên thứ ba.**

## 5. Bảo mật dữ liệu

- Sử dụng mã hóa SSL/TLS cho mọi giao dịch
- Lưu trữ dữ liệu trên server bảo mật
- Kiểm tra bảo mật định kỳ
- Hạn chế quyền truy cập dữ liệu nội bộ

## 6. Quyền của bạn

Bạn có quyền:
- Truy cập và xem thông tin cá nhân
- Chỉnh sửa thông tin không chính xác
- Yêu cầu xóa tài khoản và dữ liệu
- Từ chối nhận email marketing
- Xuất dữ liệu cá nhân

## 7. Cookie và công nghệ theo dõi

Chúng tôi sử dụng cookie để:
- Ghi nhớ đăng nhập của bạn
- Lưu sản phẩm trong giỏ hàng
- Phân tích hành vi người dùng
- Hiển thị quảng cáo phù hợp

Bạn có thể quản lý cookie trong cài đặt trình duyệt.

## 8. Lưu trữ dữ liệu

- Dữ liệu được lưu trữ trong khoảng thời gian cần thiết
- Dữ liệu giao dịch: 10 năm (theo quy định pháp luật)
- Dữ liệu tài khoản đã xóa: 30 ngày trước khi xóa vĩnh viễn

## 9. Liên hệ về bảo mật

Báo cáo vấn đề bảo mật:
- Email: privacy@nexcart.vn
- Hotline: 1900 xxxx xx
    `
  },
  'refund-policy': {
    title: 'Chính sách hoàn tiền',
    lastUpdated: '01/01/2026',
    content: `
## 1. Phạm vi áp dụng

Chính sách hoàn tiền này áp dụng cho tất cả giao dịch mua hàng trên nền tảng NexCart, bao gồm website và ứng dụng di động.

## 2. Điều kiện hoàn tiền

### 2.1 Được hoàn tiền khi
- Sản phẩm bị lỗi, hỏng do nhà sản xuất
- Sản phẩm không đúng như mô tả
- Sản phẩm giao sai (sai màu, sai size, sai loại)
- Đơn hàng bị hủy trước khi giao
- Sản phẩm không được giao trong thời gian cam kết

### 2.2 Không được hoàn tiền khi
- Sản phẩm đã qua sử dụng
- Sản phẩm bị hư hỏng do người mua
- Hết thời hạn yêu cầu đổi/trả (7 ngày)
- Sản phẩm thuộc danh mục không hỗ trợ đổi/trả
- Không còn nguyên tem, mác, hộp đựng

## 3. Quy trình hoàn tiền

### Bước 1: Yêu cầu đổi/trả
- Vào mục "Đơn hàng của tôi"
- Chọn đơn hàng cần yêu cầu
- Nhấn "Yêu cầu đổi/trả"
- Chọn lý do và đính kèm hình ảnh/video

### Bước 2: Xét duyệt
- Người bán xem xét trong 2 ngày làm việc
- NexCart can thiệp nếu có tranh chấp
- Thông báo kết quả qua ứng dụng/email

### Bước 3: Gửi trả hàng
- Đóng gói sản phẩm cẩn thận
- Gửi về địa chỉ được cung cấp
- Giữ lại biên nhận gửi hàng

### Bước 4: Nhận hoàn tiền
- Sau khi xác nhận hàng trả về
- Hoàn tiền trong 3-5 ngày làm việc

## 4. Phương thức hoàn tiền

### 4.1 Hoàn về ví NexCart
- Nhanh nhất (1-2 ngày)
- Có thể sử dụng ngay cho đơn hàng tiếp theo
- Rút về tài khoản ngân hàng bất cứ lúc nào

### 4.2 Hoàn về phương thức thanh toán
- Thẻ tín dụng: 7-14 ngày làm việc
- Ví điện tử: 1-3 ngày làm việc
- Chuyển khoản: 3-5 ngày làm việc

## 5. Phí hoàn trả

| Trường hợp | Phí vận chuyển |
|------------|----------------|
| Lỗi từ người bán | Miễn phí |
| Lỗi từ vận chuyển | Miễn phí |
| Người mua đổi ý | Người mua chịu |

## 6. Thời hạn yêu cầu

- Trong vòng **7 ngày** kể từ ngày nhận hàng
- Một số danh mục có thời hạn khác (xem chi tiết tại trang sản phẩm)
- Quá thời hạn sẽ không được xử lý

## 7. Danh mục không hỗ trợ đổi/trả

- Thực phẩm, đồ uống
- Sản phẩm làm đẹp đã khui seal
- Đồ lót, đồ bơi
- Sản phẩm đặt riêng theo yêu cầu
- Vé, voucher, thẻ game

## 8. Giải quyết tranh chấp

Nếu không đồng ý với quyết định của người bán:
1. Nhấn "Khiếu nại" trong đơn hàng
2. NexCart sẽ xem xét trong 5 ngày
3. Quyết định của NexCart là cuối cùng

## 9. Liên hệ hỗ trợ

- Email: support@nexcart.vn
- Hotline: 1900 xxxx xx (8:00 - 22:00)
- Chat trực tiếp trên ứng dụng
    `
  }
}

export const POLICY_SLUGS = Object.keys(POLICIES)
