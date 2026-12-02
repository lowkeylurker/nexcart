import Link from 'next/link'

import { Container } from '@/components/ui/container'
import { Separator } from '@/components/ui/separator'

export default function Footer() {
  return (
    <footer className='bg-chrome text-on-chrome border-ink border-t-2 pt-12 pb-8'>
      <Container>
        <div className='grid grid-cols-1 gap-8 md:grid-cols-4'>
          <div className='space-y-3'>
            <div className='flex items-center gap-2'>
              <span className='bg-signal text-accent-ink font-display-sport inline-flex h-7 w-7 items-center justify-center rounded-control text-sm'>
                NC
              </span>
              <span className='font-display-sport text-xl tracking-tight'>
                NexCart Badminton
              </span>
            </div>
            <p className='text-on-chrome/75 text-sm leading-relaxed'>
              Cửa hàng chuyên vợt cầu lông, giày thi đấu và phụ kiện chính
              hãng với thông số kỹ thuật minh bạch.
            </p>
          </div>

          <div>
            <h3 className='font-display-sport mb-3 text-base tracking-wide'>
              Mua sắm
            </h3>
            <ul className='text-on-chrome/80 space-y-2 text-sm'>
              <li>
                <Link href='/product' className='hover:text-signal'>
                  Tất cả sản phẩm
                </Link>
              </li>
              <li>
                <Link href='/cart' className='hover:text-signal'>
                  Giỏ hàng
                </Link>
              </li>
              <li>
                <Link href='/about-us' className='hover:text-signal'>
                  Giới thiệu cửa hàng
                </Link>
              </li>
              <li>
                <Link href='/faq' className='hover:text-signal'>
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className='font-display-sport mb-3 text-base tracking-wide'>
              Chính sách
            </h3>
            <ul className='text-on-chrome/80 space-y-2 text-sm'>
              <li>
                <Link
                  href='/policies/terms-of-service'
                  className='hover:text-signal'
                >
                  Điều khoản dịch vụ
                </Link>
              </li>
              <li>
                <Link
                  href='/policies/privacy-policy'
                  className='hover:text-signal'
                >
                  Chính sách bảo mật
                </Link>
              </li>
              <li>
                <Link
                  href='/policies/refund-policy'
                  className='hover:text-signal'
                >
                  Đổi trả & hoàn tiền
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className='font-display-sport mb-3 text-base tracking-wide'>
              Liên hệ cửa hàng
            </h3>
            <div className='text-on-chrome/80 space-y-2 text-sm'>
              <p>TP. Hồ Chí Minh, Việt Nam</p>
              <p className='font-mono-spec text-xs'>Hotline: 1900 6868</p>
              <p className='font-mono-spec text-xs'>support@nexcart.vn</p>
              <p className='font-mono-spec text-on-chrome/65 text-xs'>
                08:00 - 21:00 mỗi ngày
              </p>
            </div>
          </div>
        </div>

        <Separator className='bg-rule-2 my-8' />

        <div className='text-on-chrome/65 flex flex-col items-center justify-between gap-2 text-xs sm:flex-row'>
          <p>© 2026 NexCart Badminton. Bảo lưu mọi quyền.</p>
          <p className='font-mono-spec'>SINGLE-SHOP BADMINTON CATALOG</p>
        </div>
      </Container>
    </footer>
  )
}
