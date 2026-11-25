/**
 * FAQ Data - Grouped by categories (Single-Shop COD Badminton Store)
 */

export interface FAQItem {
  id: string
  question: string
  answer: string
  category: FAQCategory
}

export type FAQCategory = 'buying' | 'selling' | 'shipping' | 'returns'

export const FAQ_CATEGORIES: Record<FAQCategory, string> = {
  buying: 'Mua hàng & Tư vấn vợt',
  selling: 'Bảo hành chính hãng',
  shipping: 'Vận chuyển',
  returns: 'Đổi trả & Hoàn tiền'
}

export const FAQ_DATA: FAQItem[] = [
  {
    id: 'buy-1',
    category: 'buying',
    question: 'Làm thế nào để đặt hàng trên NexCart Badminton?',
    answer:
      'Bạn chỉ cần chọn vợt hoặc phụ kiện theo thông số mong muốn, chọn phiên bản (3U/4U-G5, size giày...), nhấn "Mua ngay" hoặc thêm vào giỏ hàng, chọn địa chỉ giao hàng và xác nhận đơn COD.'
  },
  {
    id: 'buy-2',
    category: 'buying',
    question: 'Tôi có thể thanh toán bằng những phương thức nào?',
    answer:
      'Hiện tại NexCart Badminton hỗ trợ thanh toán khi nhận hàng (COD) để bạn có thể kiểm tra tình trạng vợt và phụ kiện trước khi thanh toán cho bưu tá.'
  },
  {
    id: 'buy-3',
    category: 'buying',
    question: 'Làm sao chọn đúng thông số vợt phù hợp lối đánh?',
    answer:
      'Bạn có thể lọc theo trọng lượng, điểm cân bằng, độ cứng thân trên danh mục hoặc hỏi trực tiếp trợ lý NexCart AI và đội ngũ tư vấn cửa hàng qua khung Chat.'
  },
  {
    id: 'sell-1',
    category: 'selling',
    question: 'Sản phẩm tại NexCart Badminton có bảo hành chính hãng không?',
    answer:
      'Tất cả vợt cầu lông, giày và phụ kiện Yonex, Victor, Li-Ning, Mizuno tại NexCart Badminton đều là hàng chính hãng có tem kiểm định và phiếu bảo hành từ nhà phân phối.'
  },
  {
    id: 'sell-2',
    category: 'selling',
    question: 'Tôi có thể liên hệ trực tiếp với cửa hàng bằng cách nào?',
    answer:
      'Bạn có thể sử dụng nút "Chat với cửa hàng" ở góc phải màn hình hoặc trên trang chi tiết sản phẩm để trao đổi trực tiếp với nhân viên tư vấn.'
  },
  {
    id: 'ship-1',
    category: 'shipping',
    question: 'Thời gian giao hàng là bao lâu?',
    answer:
      'Nội thành TP.HCM giao trong 1-2 ngày; các tỉnh thành khác qua GHN/GHTK từ 2-4 ngày làm việc. Đơn hàng từ 1.000.000đ được miễn phí vận chuyển.'
  },
  {
    id: 'ship-2',
    category: 'shipping',
    question: 'Làm sao để theo dõi đơn hàng?',
    answer:
      'Vào mục "Đơn hàng" trong tài khoản của bạn để xem trạng thái đơn hàng cập nhật trực tiếp từ hệ thống cửa hàng.'
  },
  {
    id: 'return-1',
    category: 'returns',
    question: 'Chính sách đổi trả hàng như thế nào?',
    answer:
      'Bạn có thể yêu cầu đổi/trả hàng trong vòng 7 ngày kể từ khi nhận nếu sản phẩm có lỗi từ nhà sản xuất, sai mẫu/thông số so với đơn đặt hàng và còn nguyên tem mác.'
  }
]
