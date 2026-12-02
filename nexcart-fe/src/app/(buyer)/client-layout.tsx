'use client'

import { usePathname } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import NProgress from '@/components/feedback/n-progress/progress'
import { useLoading } from '@/contexts/loading-context'

export default function ClientBuyerLayout({
  children
}: {
  children: React.ReactNode
}) {
  const { apiLoadingCount } = useLoading()

  const pathname = usePathname()
  const [navKey, setNavKey] = useState(() => crypto.randomUUID())

  useEffect(() => {
    setNavKey(crypto.randomUUID())
  }, [pathname])

  return (
    <main data-buyer-layout className='bg-paper min-w-0 flex-1 pt-[var(--buyer-header-height)]'>
      <NProgress isAnimating={apiLoadingCount > 0} key={navKey} />
      {children}
    </main>
  )
}
