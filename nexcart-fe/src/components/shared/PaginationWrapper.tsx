'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious
} from '@/components/ui/Pagination'

interface PaginationWrapperProps {
  totalItems: number
  itemsPerPage: number
  currentPage?: number
  maxVisiblePages?: number
  paramName?: string
  baseUrl?: string
}

export function PaginationWrapper({
  totalItems,
  itemsPerPage,
  currentPage: currentPageProp,
  maxVisiblePages = 5,
  paramName = 'page',
  baseUrl
}: PaginationWrapperProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const currentPage =
    currentPageProp || parseInt(searchParams.get(paramName) || '1', 10)

  const buildUrl = useCallback(
    (page: number) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set(paramName, page.toString())

      if (baseUrl) {
        return `${baseUrl}?${params.toString()}`
      }
      return `?${params.toString()}`
    },
    [searchParams, paramName, baseUrl]
  )

  const handlePageChange = (page: number) => {
    router.push(buildUrl(page))
  }

  // Generate page numbers to display
  const getVisiblePages = () => {
    const pages: (number | 'ellipsis')[] = []

    if (totalPages <= maxVisiblePages) {
      // Show all pages
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Always show first page
      pages.push(1)

      const startPage = Math.max(2, currentPage - 1)
      const endPage = Math.min(totalPages - 1, currentPage + 1)

      if (startPage > 2) {
        pages.push('ellipsis')
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i)
      }

      if (endPage < totalPages - 1) {
        pages.push('ellipsis')
      }

      // Always show last page
      if (totalPages > 1) {
        pages.push(totalPages)
      }
    }

    return pages
  }

  if (totalPages <= 1) {
    return null
  }

  const visiblePages = getVisiblePages()

  return (
    <div className='flex items-center justify-between'>
      <p className='text-muted-foreground text-sm'>
        Trang {currentPage} / {totalPages} ({totalItems} kết quả)
      </p>

      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href={buildUrl(Math.max(1, currentPage - 1))}
              onClick={(e) => {
                e.preventDefault()
                if (currentPage > 1) {
                  handlePageChange(currentPage - 1)
                }
              }}
              className={
                currentPage === 1 ? 'pointer-events-none opacity-50' : ''
              }
            />
          </PaginationItem>

          {visiblePages.map((page, index) =>
            page === 'ellipsis' ? (
              <PaginationItem key={`ellipsis-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={page}>
                <PaginationLink
                  href={buildUrl(page)}
                  onClick={(e) => {
                    e.preventDefault()
                    handlePageChange(page)
                  }}
                  isActive={currentPage === page}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            )
          )}

          <PaginationItem>
            <PaginationNext
              href={buildUrl(Math.min(totalPages, currentPage + 1))}
              onClick={(e) => {
                e.preventDefault()
                if (currentPage < totalPages) {
                  handlePageChange(currentPage + 1)
                }
              }}
              className={
                currentPage === totalPages
                  ? 'pointer-events-none opacity-50'
                  : ''
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
