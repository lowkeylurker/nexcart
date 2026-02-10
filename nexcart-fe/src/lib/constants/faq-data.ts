/**
 * FAQ Data - Grouped by categories
 */

export interface FAQItem {
  id: string
  question: string
  answer: string
  category: FAQCategory
}

export type FAQCategory = 'buying' | 'selling' | 'shipping' | 'returns'

export const FAQ_CATEGORIES: Record<FAQCategory, string> = {
  buying: 'Mua hàng',
  selling: 'Bán hàng',
  shipping: 'Vận chuyển',
  returns: 'Đổi trả & Hoàn tiền'
}

export const FAQ_DATA: FAQItem[] = [
  // Buying
  {
    id: 'buy-1',
    category: 'buying',
    question: 'Làm thế nào để đặt hàng trên NexCart?',
    answer:
      'Để đặt hàng, bạn chỉ cần tìm kiếm sản phẩm, thêm vào giỏ hàng, chọn phương thức thanh toán và địa chỉ giao hàng, sau đó xác nhận đơn hàng. Bạn có thể theo dõi đơn hàng trong mục "Đơn hàng của tôi".'
  },
  {
    id: 'buy-2',
    category: 'buying',
    question: 'Tôi có thể thanh toán bằng những phương thức nào?',
    answer:
      'NexCart hỗ trợ nhiều phương thức thanh toán: Thanh toán khi nhận hàng (COD), Ví MoMo, ZaloPay, VNPay, Chuyển khoản ngân hàng, và thẻ tín dụng/ghi nợ quốc tế (Visa, Mastercard).'
  },
  {
    id: 'buy-3',
    category: 'buying',
    question: 'Làm sao để áp dụng mã giảm giá?',
    answer:
      'Tại trang thanh toán, bạn sẽ thấy ô "Mã giảm giá". Nhập mã và nhấn "Áp dụng". Hệ thống sẽ tự động tính toán và hiển thị số tiền được giảm. Lưu ý mỗi mã có điều kiện sử dụng riêng.'
  },
  {
    id: 'buy-4',
    category: 'buying',
    question: 'Tôi có thể hủy đơn hàng không?',
    answer:
      'Bạn có thể hủy đơn hàng khi đơn đang ở trạng thái "Chờ xác nhận" hoặc "Đã xác nhận". Khi đơn hàng đã được giao cho đơn vị vận chuyển, bạn không thể hủy mà phải thực hiện đổi/trả hàng sau khi nhận.'
  },
  // Selling
  {
    id: 'sell-1',
    category: 'selling',
    question: 'Làm thế nào để trở thành người bán trên NexCart?',
    answer:
      'Để trở thành người bán, bạn cần đăng ký tài khoản, vào mục "Kênh người bán", điền thông tin cửa hàng, tải lên giấy tờ xác minh (CMND/CCCD, giấy phép kinh doanh nếu có). Sau khi được duyệt, bạn có thể bắt đầu đăng bán sản phẩm.'
  },
  {
    id: 'sell-2',
    category: 'selling',
    question: 'Phí bán hàng trên NexCart là bao nhiêu?',
    answer:
      'NexCart thu phí hoa hồng từ 1-5% tùy theo ngành hàng. Ngoài ra có phí thanh toán (nếu khách thanh toán online) và phí vận chuyển (nếu bạn chọn NexCart hỗ trợ vận chuyển). Chi tiết phí được hiển thị rõ ràng trong Kênh người bán.'
  },
  {
    id: 'sell-3',
    category: 'selling',
    question: 'Khi nào tôi nhận được tiền từ đơn hàng?',
    answer:
      'Tiền từ đơn hàng sẽ được chuyển vào ví NexCart của bạn sau 7 ngày kể từ khi đơn hàng hoàn tất (người mua xác nhận đã nhận hàng hoặc hết thời gian khiếu nại). Bạn có thể rút tiền từ ví về tài khoản ngân hàng bất cứ lúc nào.'
  },
  // Shipping
  {
    id: 'ship-1',
    category: 'shipping',
    question: 'Thời gian giao hàng là bao lâu?',
    answer:
      'Thời gian giao hàng phụ thuộc vào khoảng cách và đơn vị vận chuyển: Nội thành: 1-2 ngày, Liên tỉnh: 3-5 ngày, Vùng sâu vùng xa: 5-7 ngày. Một số sản phẩm có thể giao nhanh trong 2-4 giờ với phí giao hàng nhanh.'
  },
  {
    id: 'ship-2',
    category: 'shipping',
    question: 'Làm sao để theo dõi đơn hàng?',
    answer:
      'Vào mục "Đơn hàng của tôi", chọn đơn hàng cần theo dõi, bạn sẽ thấy trạng thái cập nhật real-time. Khi đơn đã giao cho đơn vị vận chuyển, bạn có thể nhấn "Theo dõi" để xem chi tiết hành trình trên website của đơn vị vận chuyển.'
  },
  {
    id: 'ship-3',
    category: 'shipping',
    question: 'Phí vận chuyển được tính như thế nào?',
    answer:
      'Phí vận chuyển được tính dựa trên khoảng cách, trọng lượng/kích thước kiện hàng và đơn vị vận chuyển bạn chọn. NexCart thường xuyên có chương trình miễn phí vận chuyển hoặc giảm phí ship, bạn có thể kiểm tra voucher miễn phí ship tại trang thanh toán.'
  },
  // Returns
  {
    id: 'return-1',
    category: 'returns',
    question: 'Chính sách đổi trả hàng như thế nào?',
    answer:
      'Bạn có thể yêu cầu đổi/trả hàng trong vòng 7 ngày kể từ khi nhận hàng nếu: Sản phẩm lỗi/hỏng, Sản phẩm không đúng mô tả, Sản phẩm không đúng như đơn đặt hàng. Sản phẩm phải còn nguyên tem mác, chưa qua sử dụng.'
  },
  {
    id: 'return-2',
    category: 'returns',
    question: 'Quy trình hoàn tiền diễn ra như thế nào?',
    answer:
      'Sau khi yêu cầu đổi/trả được chấp thuận và bạn gửi lại hàng, NexCart sẽ kiểm tra và hoàn tiền trong 3-5 ngày làm việc. Tiền sẽ được hoàn vào ví NexCart hoặc phương thức thanh toán ban đầu tùy theo lựa chọn của bạn.'
  },
  {
    id: 'return-3',
    category: 'returns',
    question: 'Tôi phải chịu phí gì khi đổi/trả hàng?',
    answer:
      'Nếu lỗi từ phía người bán (hàng lỗi, sai sản phẩm), bạn được hoàn toàn miễn phí ship đổi/trả. Nếu bạn đổi ý (không còn thích, đặt nhầm size...), bạn sẽ chịu phí vận chuyển 2 chiều. Một số người bán có chính sách đổi trả riêng, vui lòng đọc kỹ trước khi mua.'
  }
]
