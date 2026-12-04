'use client'

import { ChevronDown, ChevronRight, LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import { type PointerEvent, useEffect, useId, useRef, useState } from 'react'

import { Container } from '@/components/ui/Container'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/Popover'
import { useCategoryBrandsQuery } from '@/features/brand/queries'
import { useCategoriesQuery } from '@/features/category/queries'
import { cn } from '@/lib/utils'
import { Category } from '@/types/entities/category'

function CategoryRow({
  category,
  selected,
  panelId,
  onPreview,
  onSelect,
  onNavigate
}: {
  category: Category
  selected: boolean
  panelId: string
  onPreview: () => void
  onSelect: () => void
  onNavigate: () => void
}) {
  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onPreview()
      }}
      className={cn(
        'hover:bg-paper-2 rounded-control flex min-w-0 items-center gap-1',
        selected && 'bg-paper-2 text-accent-deep'
      )}
    >
      <Link
        href={`/category/${category.slug}`}
        onClick={onNavigate}
        className='min-w-0 flex-1 px-2.5 py-2 text-sm font-semibold wrap-anywhere'
      >
        {category.name}
      </Link>
      <button
        type='button'
        aria-label={`Xem hãng của ${category.name}`}
        aria-controls={panelId}
        aria-current={selected || undefined}
        onClick={onSelect}
        className='hover:bg-paper text-accent-deep rounded-control flex size-9 shrink-0 cursor-pointer items-center justify-center'
      >
        <ChevronRight aria-hidden='true' className='size-4' />
      </button>
    </div>
  )
}

export default function MenuBar() {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<number>()
  const hoverOpen = useRef(false)
  const restoreTriggerFocus = useRef(true)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  )
  const panelLink = useRef<HTMLAnchorElement>(null)
  const panelId = useId()
  const { data: categories = [], isPending, isError } = useCategoriesQuery()
  const active =
    categories
      .flatMap((category) => [category, ...(category.children ?? [])])
      .find(({ id }) => id === activeId) ?? categories[0]
  const {
    data: brands = [],
    isPending: loadingBrands,
    isError: brandError
  } = useCategoryBrandsQuery(open ? active?.id : undefined)

  const clearCloseTimer = () => clearTimeout(closeTimer.current)
  useEffect(() => () => clearTimeout(closeTimer.current), [])

  const changeOpen = (next: boolean) => {
    clearCloseTimer()
    hoverOpen.current = false
    restoreTriggerFocus.current = true
    setOpen(next)
  }
  const openOnHover = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    clearCloseTimer()
    if (!open) {
      hoverOpen.current = true
      restoreTriggerFocus.current = false
      setOpen(true)
    }
  }
  const closeOnLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !hoverOpen.current) return
    clearCloseTimer()
    closeTimer.current = setTimeout(() => setOpen(false), 220)
  }
  const closeMenu = () => changeOpen(false)
  const renderCategory = (category: Category) => (
    <CategoryRow
      category={category}
      selected={active?.id === category.id}
      panelId={panelId}
      onPreview={() => setActiveId(category.id)}
      onSelect={() => {
        setActiveId(category.id)
        requestAnimationFrame(() => panelLink.current?.focus())
      }}
      onNavigate={closeMenu}
    />
  )

  return (
    <nav className='bg-chrome text-on-chrome border-rule-2 border-t'>
      <Container>
        <div className='flex h-10 items-center justify-between gap-4'>
          <Popover open={open} onOpenChange={changeOpen}>
            <PopoverTrigger asChild>
              <button
                type='button'
                onPointerEnter={openOnHover}
                onPointerLeave={closeOnLeave}
                onClick={(event) => {
                  if (!open || !hoverOpen.current) return
                  event.preventDefault()
                  changeOpen(true)
                }}
                className='group bg-signal text-accent-ink rounded-control flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-signal/90 sm:gap-2 sm:px-3'
              >
                <LayoutGrid aria-hidden='true' className='size-3.5' />
                <span>Danh mục</span>
                <ChevronDown
                  aria-hidden='true'
                  className='size-3 transition-transform group-aria-expanded:rotate-180'
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              aria-label='Danh mục sản phẩm'
              align='start'
              sideOffset={6}
              collisionPadding={12}
              onPointerEnter={clearCloseTimer}
              onPointerLeave={closeOnLeave}
              onOpenAutoFocus={(event) => {
                if (hoverOpen.current) event.preventDefault()
              }}
              onCloseAutoFocus={(event) => {
                if (!restoreTriggerFocus.current) event.preventDefault()
              }}
              onFocusCapture={() => {
                // Keep the panel open once a keyboard user enters it.
                clearCloseTimer()
                hoverOpen.current = false
                restoreTriggerFocus.current = true
              }}
              className='bg-paper text-ink border-rule custom-scrollbar z-[60] max-h-[min(32rem,var(--radix-popover-content-available-height))] w-[min(40rem,calc(100dvw-1.5rem))] overflow-y-auto overscroll-contain p-2 font-sans data-[state=closed]:animate-none data-[state=open]:animate-none sm:p-3'
            >
              <div className='grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3'>
                <div className='min-w-0 p-1'>
                  <p className='text-muted-ink mb-2 px-2.5 text-xs font-semibold'>
                    Danh mục sản phẩm
                  </p>
                  {isPending && (
                    <p role='status' className='text-muted-ink px-2.5 text-sm'>
                      Đang tải danh mục…
                    </p>
                  )}
                  {!isPending && !categories.length && (
                    <div className='space-y-2 px-2.5 text-sm'>
                      {isError && <p role='status'>Chưa tải được danh mục.</p>}
                      <Link
                        href='/product'
                        onClick={closeMenu}
                        className='text-accent-deep font-semibold underline-offset-4 hover:underline'
                      >
                        Xem tất cả sản phẩm
                      </Link>
                    </div>
                  )}
                  <ul className='space-y-0.5'>
                    {categories.map((category) => (
                      <li key={category.id}>
                        {renderCategory(category)}
                        {!!category.children?.length && (
                          <ul className='border-rule ml-2 space-y-0.5 border-l pl-1'>
                            {category.children.map((child) => (
                              <li key={child.id}>{renderCategory(child)}</li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                {active && (
                  <section
                    id={panelId}
                    aria-label={`Thương hiệu của ${active.name}`}
                    className='bg-paper-2 rounded-control min-w-0 p-3 sm:p-4'
                  >
                    <div className='mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
                      <h2 className='text-accent-deep font-sans text-sm font-semibold tracking-normal'>
                        {active.name}
                      </h2>
                      <Link
                        ref={panelLink}
                        href={`/category/${active.slug}`}
                        onClick={closeMenu}
                        className='text-accent-deep rounded-control text-xs font-semibold underline-offset-4 hover:underline'
                      >
                        Xem tất cả
                      </Link>
                    </div>
                    <p className='text-muted-ink mb-2 text-xs'>Thương hiệu</p>
                    {loadingBrands ? (
                      <p role='status' className='text-muted-ink text-sm'>
                        Đang tải thương hiệu…
                      </p>
                    ) : brandError && !brands.length ? (
                      <p role='status' className='text-muted-ink text-sm'>
                        Chưa tải được thương hiệu.
                      </p>
                    ) : brands.length === 0 ? (
                      <p className='text-muted-ink text-sm'>
                        Danh mục này chưa có thương hiệu.
                      </p>
                    ) : (
                      <ul className='grid grid-cols-2 gap-1'>
                        {brands.map((brand) => (
                          <li key={brand.id} className='min-w-0'>
                            <Link
                              href={{
                                pathname: `/category/${active.slug}`,
                                query: { brandId: brand.id }
                              }}
                              onClick={closeMenu}
                              className='hover:bg-paper hover:text-accent-deep rounded-control flex min-h-9 items-center px-2 py-1 text-sm font-medium wrap-anywhere transition-colors'
                            >
                              {brand.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <ul className='flex min-w-0 items-center gap-3 overflow-x-auto text-sm font-medium whitespace-nowrap sm:gap-6'>
            <li>
              <Link
                href='/'
                className='hover:text-signal transition-colors duration-150'
              >
                Trang chủ
              </Link>
            </li>
            <li>
              <Link
                href='/product'
                className='hover:text-signal transition-colors duration-150'
              >
                Sản phẩm
              </Link>
            </li>
            <li>
              <Link
                href='/about-us'
                className='hover:text-signal transition-colors duration-150'
              >
                Giới thiệu
              </Link>
            </li>
            <li>
              <Link
                href='/faq'
                className='hover:text-signal transition-colors duration-150'
              >
                Hỏi đáp
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </nav>
  )
}
