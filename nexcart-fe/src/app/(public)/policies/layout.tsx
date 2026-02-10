'use client'

import { FileText, Lock, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Container } from '@/components/ui/container'
import { cn } from '@/lib/utils'

const POLICY_NAV = [
  {
    slug: 'terms-of-service',
    title: 'Điều khoản dịch vụ',
    icon: FileText
  },
  {
    slug: 'privacy-policy',
    title: 'Chính sách bảo mật',
    icon: Lock
  },
  {
    slug: 'refund-policy',
    title: 'Chính sách hoàn tiền',
    icon: RotateCcw
  }
]

export default function PoliciesLayout({
  children
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <Container className='py-12'>
      <div className='grid gap-8 lg:grid-cols-4'>
        {/* Sidebar Navigation */}
        <aside className='lg:col-span-1'>
          <nav className='sticky top-24 space-y-1'>
            <h2 className='mb-4 text-lg font-semibold text-gray-900 dark:text-white'>
              Chính sách
            </h2>
            {POLICY_NAV.map((item) => {
              const isActive = pathname === `/policies/${item.slug}`
              const Icon = item.icon

              return (
                <Link
                  key={item.slug}
                  href={`/policies/${item.slug}`}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                  )}
                >
                  <Icon className='h-4 w-4' />
                  {item.title}
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Content */}
        <main className='lg:col-span-3'>{children}</main>
      </div>
    </Container>
  )
}
