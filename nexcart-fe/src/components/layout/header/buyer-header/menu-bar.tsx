'use client'

import Link from 'next/link'
import { IoMenu } from 'react-icons/io5'

import { Container } from '@/components/ui/container'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover'
import { useCategoriesQuery } from '@/features/category/queries'

export default function MenuBar() {
  const { data: categories = [] } = useCategoriesQuery()

  return (
    <nav className='bg-ink text-paper border-rule-2 border-t'>
      <Container>
        <div className='flex h-10 items-center justify-between gap-4'>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type='button'
                className='bg-signal text-ink flex cursor-pointer items-center gap-2 rounded-[4px] px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-90'
              >
                <IoMenu className='text-base' />
                <span>Danh mục</span>
              </button>
            </PopoverTrigger>
            <PopoverContent className='border-ink bg-paper w-[min(92vw,42rem)] rounded-[4px] border p-4'>
              <div className='custom-scrollbar max-h-80 overflow-auto'>
                <ul className='grid grid-cols-2 gap-4 sm:grid-cols-3'>
                  {categories?.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={`/category/${category.slug}`}
                        className='text-ink hover:bg-paper-2 block rounded-[4px] px-2 py-1 text-sm font-semibold'
                      >
                        {category.name}
                      </Link>
                      {category.children && category.children.length > 0 && (
                        <ul className='border-rule mt-1 ml-2 space-y-0.5 border-l pl-2'>
                          {category.children.map((child) => (
                            <li key={child.id}>
                              <Link
                                href={`/category/${child.slug}`}
                                className='text-muted-ink hover:text-ink block rounded-[4px] px-2 py-0.5 text-xs'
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
              </div>
            </PopoverContent>
          </Popover>

          <ul className='flex items-center gap-6 text-sm font-medium'>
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
