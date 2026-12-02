'use client'

import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'

import { cn } from '@/lib/utils'

export function CatalogFilterPanel({
  children,
  id
}: {
  children: ReactNode
  id?: string
}) {
  const [open, setOpen] = useState(false)
  const generatedId = useId()
  const contentId = id ?? generatedId
  const title = (
    <>
      <SlidersHorizontal
        aria-hidden='true'
        className='text-accent-deep size-4 shrink-0'
      />
      <span>Bộ lọc sản phẩm</span>
    </>
  )

  return (
    <aside className='bg-paper text-ink border-rule rounded-panel min-w-0 border font-sans'>
      <h2 className='bg-paper-2 border-rule hidden items-center gap-2 rounded-t-panel border-b px-4 py-3 font-sans text-sm font-semibold tracking-normal lg:flex'>
        {title}
      </h2>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'bg-paper-2 flex min-h-12 w-full cursor-pointer items-center gap-2 px-4 text-left text-sm font-semibold lg:hidden',
          open ? 'border-rule rounded-t-panel border-b' : 'rounded-panel'
        )}
      >
        {title}
        <ChevronDown
          aria-hidden='true'
          className={cn(
            'text-muted-ink ml-auto size-4 shrink-0',
            open && 'rotate-180'
          )}
        />
      </button>
      <div
        id={contentId}
        className={cn('min-w-0 p-4 lg:block', !open && 'hidden')}
      >
        {children}
      </div>
    </aside>
  )
}
