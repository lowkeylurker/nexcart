'use client'

import { ChevronDown, ChevronRight, LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { Container } from '@/components/ui/container'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover'
import { useCategoryBrandsQuery } from '@/features/brand/queries'
import { useCategoriesQuery } from '@/features/category/queries'

const RACKET_SLUG = 'vot-cau-long'

export default function MenuBar() {
  const [open, setOpen] = useState(false)
  const { data: categories = [], isPending } = useCategoriesQuery()
  const racketCategory = categories
    .flatMap((category) => [category, ...(category.children ?? [])])
    .find(({ slug }) => slug === RACKET_SLUG)
  const { data: racketBrands = [], isPending: brandsPending } =
    useCategoryBrandsQuery(open ? racketCategory?.id : undefined)
  const showRacketBrands =
    racketCategory && (brandsPending || racketBrands.length > 0)
  const closeMenu = () => setOpen(false)

  return (
    <nav className='bg-chrome text-on-chrome border-rule-2 border-t'>
      <Container>
        <div className='flex h-10 items-center justify-between gap-4'>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type='button'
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
              sideOffset={8}
              collisionPadding={12}
              className='bg-paper text-ink border-rule custom-scrollbar max-h-[min(32rem,var(--radix-popover-content-available-height))] w-[min(40rem,calc(100dvw-1.5rem))] overflow-y-auto overscroll-contain p-2 font-sans data-[state=closed]:animate-none data-[state=open]:animate-none sm:p-3'
            >
              <div
                className={
                  showRacketBrands
                    ? 'grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] sm:gap-3'
                    : 'grid'
                }
              >
                <section className='min-w-0 p-1 sm:p-2'>
                  <p className='text-muted-ink mb-2 px-2 text-xs font-semibold'>
                    Danh mục sản phẩm
                  </p>
                  {isPending && (
                    <p role='status' className='text-muted-ink px-2 text-sm'>
                      Đang tải danh mục…
                    </p>
                  )}
                  {!isPending && categories.length === 0 && (
                    <Link
                      href='/product'
                      onClick={closeMenu}
                      className='text-accent-deep px-2 text-sm font-semibold'
                    >
                      Xem tất cả sản phẩm
                    </Link>
                  )}
                  <ul className='grid grid-cols-2 gap-1'>
                    {categories.map((category) => (
                      <li key={category.id} className='min-w-0'>
                        <Link
                          href={`/category/${category.slug}`}
                          onClick={closeMenu}
                          className='hover:bg-paper-2 hover:text-accent-deep rounded-control flex min-h-10 items-center px-2 py-1.5 text-sm font-semibold wrap-anywhere transition-colors'
                        >
                          {category.name}
                        </Link>
                        {category.children && category.children.length > 0 && (
                          <ul className='border-rule mt-1 ml-2 space-y-0.5 border-l pl-2'>
                            {category.children.map((child) => (
                              <li key={child.id}>
                                <Link
                                  href={`/category/${child.slug}`}
                                  onClick={closeMenu}
                                  className='text-muted-ink hover:text-accent-deep hover:bg-paper-2 rounded-control flex min-h-8 items-center px-2 py-1 text-xs wrap-anywhere transition-colors'
                                >
                                  {child.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
                {showRacketBrands && (
                  <section className='bg-paper-2 rounded-control min-w-0 px-3 py-3 sm:px-4'>
                    <p className='text-accent-deep mb-2 text-sm font-semibold'>
                      Vợt theo hãng
                    </p>
                    {brandsPending && (
                      <p role='status' className='text-muted-ink text-sm'>
                        Đang tải thương hiệu…
                      </p>
                    )}
                    <ul className='grid grid-cols-2 gap-1 sm:grid-cols-1'>
                      {racketBrands.map((brand) => (
                        <li key={brand.id} className='min-w-0'>
                          <Link
                            href={{
                              pathname: `/category/${racketCategory.slug}`,
                              query: { brandId: brand.id }
                            }}
                            onClick={closeMenu}
                            className='hover:bg-paper hover:text-accent-deep rounded-control group flex min-h-9 items-center justify-between gap-1 px-2 py-1 text-sm font-medium transition-colors'
                          >
                            <span className='min-w-0 wrap-anywhere'>
                              {brand.name}
                            </span>
                            <ChevronRight
                              aria-hidden='true'
                              className='text-muted-ink group-hover:text-accent-deep size-3.5 shrink-0'
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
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
