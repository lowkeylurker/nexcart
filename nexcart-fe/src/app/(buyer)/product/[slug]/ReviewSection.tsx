/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  useAddReviewMutation,
  useReviewsByProductIdQuery
} from '@/features/review/queries'
import PaginationComponent from '@/components/shared/PaginationComponent'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar'
import { Ratings } from '@/components/ui/Ratings'
import { Separator } from '@/components/ui/Separator'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/Tooltip'
import { useReview } from '@/contexts/ReviewProvider'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { Product } from '@/types/entities/product'
import { COMMENTS } from '@/utils/constants'

import ReviewModal from './_components/ReviewModal'

export default function ReviewSection({ product }: { product: Product }) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const itemsPerPage = 6

  const { currentUser } = useCurrentUser()

  const {
    reviews,
    setReviews,
    setTotalReviews,
    totalReviews,
    setRatingAverage
  } = useReview()

  const searchPath = `page=${page}&per=${itemsPerPage}`
  const { data: reviewData } = useReviewsByProductIdQuery(
    product.id,
    searchPath
  )

  useEffect(() => {
    if (reviewData) {
      setReviews(reviewData.reviewList)
      setTotalReviews(reviewData.total)
    }
  }, [reviewData, setReviews, setTotalReviews])

  const handlePaginate = (page: number) => {
    sectionRef.current?.scrollIntoView({ block: 'start' })
    setTimeout(() => {
      window.scrollBy({ top: -120, behavior: 'smooth' })
    }, 500)
    setPage(page)
  }

  const addReviewMutation = useAddReviewMutation()

  const onSubmitReview = (data: { rating: number; content: string }) => {
    const reviewData = {
      productId: product.id,
      ...data
    }

    toast.promise(addReviewMutation.mutateAsync(reviewData), {
      loading: 'Đang xử lý...',
      success: (data) => {
        if (data) {
          setReviews(data.reviewList)
          setRatingAverage(data.ratingAverage)
          setTotalReviews((prev) => prev + 1)
        }
        return 'Đánh giá thành công!'
      },
      error: 'Không thể tạo đánh giá!'
    })
  }
  return (
    <div className=''>
      <div
        className='dark:bg-section relative mb-6 h-fit rounded-lg bg-paper p-4'
        ref={sectionRef}
      >
        <div className='flex items-center justify-between'>
          <div>
            <div className='text-mainColor2-800 text-xl font-semibold'>
              Đánh giá sản phẩm
            </div>
            <p className='text-muted-foreground text-sm'>
              Bạn có thể xem các đánh giá từ các khách hàng khác.
            </p>
          </div>
          {currentUser && <ReviewModal onSubmitReview={onSubmitReview} />}
        </div>
        <div className='mt-4'>
          {(!reviews || reviews.length == 0) && (
            <span className='text-md pl-12 font-medium text-muted-ink'>
              Chưa có đánh giá!
            </span>
          )}
          {reviews?.map((review, index: number) => (
            <div key={index}>
              <div className='mb-4 flex items-center gap-8'>
                <div className='mb-1.5 flex w-[20%] min-w-44 gap-3'>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Avatar className='cursor-pointer'>
                          <AvatarImage src={review.buyer.user.avatar} />
                          <AvatarFallback>LV</AvatarFallback>
                        </Avatar>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{review.buyer.name || 'Ẩn danh'}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <div className='flex flex-col'>
                    <span className='mr-2 font-bold'>
                      {review.buyer.name || 'Ẩn danh'}
                    </span>

                    <span className='text-xs text-muted-ink'>
                      {new Date(review.created_at!).toLocaleDateString('vi-VN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </span>
                  </div>
                </div>
                <div className='flex-1'>
                  <div className='flex items-center gap-4'>
                    <Ratings rating={review.rating || 0} variant='yellow' />
                    <span className='text-lg leading-none font-semibold'>
                      {COMMENTS[review.rating - 1]}
                    </span>
                  </div>

                  <div className='mt-1/2 mb-2 block py-2 text-sm break-words'>
                    {review?.content}
                  </div>
                </div>
              </div>
              {index < reviews.length - 1 && <Separator className='my-6' />}
            </div>
          ))}
        </div>
        <PaginationComponent
          currentPage={page}
          totalPages={Math.ceil(totalReviews / itemsPerPage)}
          externalHandlePaginate={handlePaginate}
        />
      </div>
    </div>
  )
}
