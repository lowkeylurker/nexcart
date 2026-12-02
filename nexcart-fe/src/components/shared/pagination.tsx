'use client'

import {
  ChevronFirstIcon,
  ChevronLastIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'

import { Button } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem
} from '@/components/ui/pagination'
import { usePagination } from '@/hooks/use-pagination'

interface PaginationProps {
  currentPage: number
  totalPages: number
  externalHandlePaginate?: (page: number) => void
  paginationItemsToDisplay?: number
}

export default function PaginationComponent({
  currentPage,
  totalPages,
  externalHandlePaginate,
  paginationItemsToDisplay = 6
}: PaginationProps) {
  const { pages, showLeftEllipsis, showRightEllipsis } = usePagination({
    currentPage,
    totalPages,
    paginationItemsToDisplay
  })
  const router = useRouter()
  const params = new URLSearchParams(useSearchParams().toString())

  const handlePaginate = (page: number) => {
    if (externalHandlePaginate) {
      externalHandlePaginate(page)
      return
    }

    params.set('page', page.toString())
    router.push(`?${params.toString()}`)
  }

  return (
    <Pagination className='justify-end'>
      <PaginationContent className='flex-wrap justify-end'>
        {/* First page button */}
        <PaginationItem>
          <Button size='icon' variant='ghost'
            aria-label='Trang đầu'
            disabled={currentPage <= 1}
            onClick={() => {
              if (currentPage === 1) return
              handlePaginate(1)
            }}
          >
            <ChevronFirstIcon size={16} aria-hidden='true' />
          </Button>
        </PaginationItem>

        {/* Previous page button */}
        <PaginationItem>
          <Button size='icon' variant='ghost'
            aria-label='Trang trước'
            disabled={currentPage <= 1}
            onClick={() => {
              if (currentPage === 1) return
              handlePaginate(currentPage - 1)
            }}
          >
            <ChevronLeftIcon size={16} aria-hidden='true' />
          </Button>
        </PaginationItem>

        {/* Left ellipsis (...) */}
        {showLeftEllipsis && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}

        {/* Page number links */}
        {pages.map((page) => (
          <PaginationItem key={page}>
            <Button size='icon' variant={page === currentPage ? 'outline' : 'ghost'}
              aria-current={page === currentPage ? 'page' : undefined}
              onClick={() => handlePaginate(page)}
            >
              {page}
            </Button>
          </PaginationItem>
        ))}

        {/* Right ellipsis (...) */}
        {showRightEllipsis && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}

        {/* Next page button */}
        <PaginationItem>
          <Button size='icon' variant='ghost'
            aria-label='Trang sau'
            disabled={currentPage >= totalPages}
            onClick={() => {
              if (currentPage === totalPages) return
              handlePaginate(currentPage + 1)
            }}
          >
            <ChevronRightIcon size={16} aria-hidden='true' />
          </Button>
        </PaginationItem>

        {/* Last page button */}
        <PaginationItem>
          <Button size='icon' variant='ghost'
            aria-label='Trang cuối'
            disabled={currentPage >= totalPages}
            onClick={() => {
              if (currentPage === totalPages) return
              handlePaginate(totalPages)
            }}
          >
            <ChevronLastIcon size={16} aria-hidden='true' />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
