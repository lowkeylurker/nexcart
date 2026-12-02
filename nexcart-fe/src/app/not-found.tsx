import { SearchX } from 'lucide-react'
import Link from 'next/link'

import { ThemeProvider } from '@/components/providers/theme-provider'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <ThemeProvider>
      <div className='bg-paper flex min-h-svh items-center justify-center px-4 py-12'>
        <section className='bg-paper-2 border-rule rounded-panel w-full max-w-lg space-y-4 border p-6 text-center sm:p-10'>
          <SearchX aria-hidden='true' className='text-accent-deep mx-auto size-8' />
          <h1 className='text-3xl'>404 — Không tìm thấy trang</h1>
          <p className='text-muted-ink'>Kiểm tra lại địa chỉ trang hoặc tiếp tục xem sản phẩm tại NexCart.</p>
          <div className='flex flex-wrap justify-center gap-2'>
            <Button asChild><Link href='/product'>Xem sản phẩm</Link></Button>
            <Button asChild variant='outline'><Link href='/'>Về trang chủ</Link></Button>
          </div>
        </section>
      </div>
    </ThemeProvider>
  )
}
