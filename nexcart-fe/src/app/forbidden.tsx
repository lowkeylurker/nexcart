'use client'

import { LockKeyhole } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { ThemeProvider } from '@/components/providers/theme-provider'
import { Button } from '@/components/ui/button'

export default function Forbidden() {
  const router = useRouter()

  return (
    <ThemeProvider>
      <section className='bg-paper flex min-h-[70svh] items-center justify-center px-4 py-12'>
        <div className='bg-paper-2 border-rule rounded-panel w-full max-w-lg space-y-4 border p-6 text-center sm:p-10'>
          <LockKeyhole aria-hidden='true' className='text-destructive mx-auto size-8' />
          <h1 className='text-3xl'>403 — Không có quyền truy cập</h1>
          <p className='text-muted-ink'>Tài khoản hiện tại không có quyền mở trang này.</p>
          <div className='flex flex-wrap justify-center gap-2'>
            <Button onClick={() => router.back()}>Quay lại</Button>
            <Button asChild variant='outline'><Link href='/'>Về trang chủ</Link></Button>
          </div>
        </div>
      </section>
    </ThemeProvider>
  )
}
