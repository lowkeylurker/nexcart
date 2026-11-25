'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCurrentUser } from '@/hooks/useCurrentUser'

export default function ProfileRightForm() {
  const { currentUser } = useCurrentUser()

  return (
    <div className='space-y-4'>
      <div className='my-4'>
        <Label className='text-base'>Email đăng nhập</Label>
        <Input
          disabled
          value={currentUser?.email || ''}
          className='mt-2 rounded-full border-[1px]'
        />
        <p className='text-muted-foreground mt-1 text-sm'>
          Email và bảo mật đăng nhập được đồng bộ trực tiếp qua Clerk.
        </p>
      </div>

      <div className='rounded-lg border p-4 text-sm'>
        <p className='font-medium'>Quản lý cài đặt &amp; bảo mật</p>
        <p className='text-muted-foreground mt-1 mb-3 text-xs'>
          Tùy chỉnh thông báo đơn hàng và thông tin tài khoản tại trang Cài đặt.
        </p>
        <Link href='/settings'>
          <Button variant='outline' size='sm' type='button'>
            Đi tới Cài đặt
          </Button>
        </Link>
      </div>
    </div>
  )
}
