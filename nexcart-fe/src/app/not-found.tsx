'use client'

import { Home, Search, ShoppingCart } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'

export default function NotFound() {
  const router = useRouter()

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 px-4 dark:from-gray-900 dark:to-gray-950'>
      {/* Illustration */}
      <div className='relative mb-8'>
        <div className='relative flex h-48 w-48 items-center justify-center'>
          {/* Shopping Cart with "?" */}
          <div className='relative'>
            <ShoppingCart
              className='h-32 w-32 text-gray-300 dark:text-gray-700'
              strokeWidth={1}
            />
            <div className='absolute inset-0 flex items-center justify-center'>
              <span className='text-6xl font-bold text-gray-400 dark:text-gray-600'>
                ?
              </span>
            </div>
          </div>
          {/* Floating elements */}
          <div className='absolute -top-4 -right-4 animate-bounce'>
            <div className='bg-primary/10 rounded-full p-2'>
              <Search className='text-primary h-6 w-6' />
            </div>
          </div>
          <div className='absolute -bottom-2 -left-4 animate-pulse'>
            <div className='rounded-full bg-orange-100 p-2 dark:bg-orange-900/20'>
              <span className='text-2xl'>📦</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className='text-center'>
        <h1 className='mb-2 text-6xl font-bold text-gray-800 dark:text-gray-200'>
          404
        </h1>
        <h2 className='mb-4 text-2xl font-semibold text-gray-700 dark:text-gray-300'>
          Oops! Không tìm thấy trang
        </h2>
        <p className='mb-8 max-w-md text-gray-500 dark:text-gray-400'>
          Trang bạn đang tìm kiếm có thể đã bị xóa, đổi tên hoặc tạm thời không
          khả dụng. Đừng lo, hãy tiếp tục khám phá hàng triệu sản phẩm khác!
        </p>

        {/* Action Buttons */}
        <div className='flex flex-col items-center gap-4 sm:flex-row sm:justify-center'>
          <Button onClick={() => router.push('/')} size='lg' className='gap-2'>
            <Home className='h-4 w-4' />
            Về trang chủ
          </Button>
          <Button
            variant='outline'
            size='lg'
            onClick={() => router.push('/product')}
            className='gap-2'
          >
            <Search className='h-4 w-4' />
            Tìm sản phẩm
          </Button>
        </div>

        {/* Quick Links */}
        <div className='mt-12 flex flex-wrap justify-center gap-6 text-sm text-gray-500'>
          <Link href='/faq' className='hover:text-primary hover:underline'>
            Câu hỏi thường gặp
          </Link>
          <Link href='/about-us' className='hover:text-primary hover:underline'>
            Về chúng tôi
          </Link>
          <Link
            href='/policies/terms-of-service'
            className='hover:text-primary hover:underline'
          >
            Điều khoản dịch vụ
          </Link>
        </div>
      </div>
    </div>
  )
}
