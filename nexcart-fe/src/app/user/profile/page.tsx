'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo } from 'react'
import { toast } from 'sonner'

import UploadImage from '@/components/shared/upload-image'
import { Button } from '@/components/ui/button'
import { Ratings } from '@/components/ui/ratings'
import { useProductsQuery } from '@/features/product/queries'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useUploadAvatar } from '@/hooks/useUpdateUser'
import { useViewHistory } from '@/hooks/useViewHistory'
import { DEFAULT_IMAGE_URL } from '@/utils/constants'

import UserHeader from '../_components/header'

import ProfileLeftForm from './left-form'
import ProfileRightForm from './right-form'

export default function UserProfile() {
  const { currentUser } = useCurrentUser()
  const uploadAvatar = useUploadAvatar()
  const { getProductIds, isLoaded } = useViewHistory()
  const { data: productsData } = useProductsQuery()

  const recentProducts = useMemo(() => {
    if (!isLoaded) return []
    const allProducts = productsData?.products || []
    const productById = new Map(allProducts.map((p) => [p.id, p]))
    return getProductIds()
      .map((id) => productById.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4)
  }, [getProductIds, isLoaded, productsData?.products])

  const handleUploadAvatar = async (file: File) => {
    const formData = new FormData()
    formData.append('avatar', file)
    try {
      await uploadAvatar.mutateAsync(formData)
      toast.success('Cập nhật ảnh đại diện thành công!')
    } catch (error) {
      console.error('Failed to upload avatar:', error)
      toast.error('Cập nhật ảnh đại diện thất bại!')
      throw error
    }
  }

  return (
    <div className='px-4 pr-0'>
      <div className='dark:bg-background custom-scrollbar relative flex min-h-[100vh] items-start overflow-auto rounded-lg bg-white'>
        <div className='h-full w-full px-6 pb-10'>
          <UserHeader />

          <div className='mb-4'>
            <div className='text-mainColor1-800 text-3xl font-semibold uppercase'>
              Hồ sơ
            </div>
            <p className='text-sm text-gray-500'>
              Quản lý thông tin liên hệ, ảnh đại diện và lịch sử sản phẩm đã
              xem của bạn.
            </p>
          </div>

          <div className='grid grid-cols-1 gap-8 lg:grid-cols-4'>
            <div className='my-4'>
              <div className='text-mainColor2-800 text-lg font-medium'>
                Ảnh đại diện
              </div>
              <div className='text-muted-foreground mb-2 text-sm'>
                Tải lên ảnh đại diện của bạn để cá nhân hóa tài khoản.
              </div>
              <UploadImage
                onImageUploaded={handleUploadAvatar}
                imageUrl={currentUser?.avatar || ''}
              />
            </div>

            <div className='lg:col-span-3'>
              <div className='grid grid-cols-1 gap-10 md:grid-cols-2'>
                <div className='my-4'>
                  <div className='flex items-center justify-between'>
                    <div className='text-mainColor2-800 text-lg font-medium'>
                      Thông tin cá nhân
                    </div>
                  </div>

                  <ProfileLeftForm />
                </div>

                <div className='my-4'>
                  <div className='text-mainColor2-800 text-lg font-medium'>
                    Thông tin tài khoản
                  </div>
                  <ProfileRightForm />
                </div>
              </div>

              <div className='mt-8 grid grid-cols-1 gap-6 md:grid-cols-2'>
                <div>
                  <div className='text-mainColor2-800 mb-1 text-lg font-medium'>
                    Sản phẩm đã xem gần đây
                  </div>
                  <p className='text-muted-foreground mb-3 text-sm'>
                    Các sản phẩm bạn vừa xem gần đây trên NexCart Badminton.
                  </p>
                  {recentProducts.length === 0 ? (
                    <div className='rounded-lg border border-dashed p-5 text-sm'>
                      <p className='text-muted-foreground mb-3'>
                        Bạn chưa xem sản phẩm nào gần đây.
                      </p>
                      <Link href='/product'>
                        <Button size='sm' variant='outline'>
                          Khám phá sản phẩm
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <ul>
                      {recentProducts.map((product) => (
                        <li
                          key={product.id}
                          className='mb-4 flex items-center gap-4'
                        >
                          <div className='flex flex-1 items-center gap-3'>
                            <Image
                              src={product.thumbnail_url || DEFAULT_IMAGE_URL}
                              alt={product.name}
                              width={40}
                              height={40}
                              className='h-10 w-10 rounded-lg object-cover'
                            />
                            <div className='flex flex-col'>
                              <span className='line-clamp-1 font-medium'>
                                {product.name}
                              </span>
                              <div className='text-muted-foreground flex items-center gap-2 text-xs'>
                                <span>{(product.rating || 0).toFixed(1)}</span>
                                <Ratings
                                  rating={product.rating || 0}
                                  variant='yellow'
                                />
                              </div>
                            </div>
                          </div>
                          <Link
                            href={`/product/${product.slug}`}
                            className='rounded-lg border px-2.5 py-1.5 text-sm font-semibold hover:bg-gray-50'
                          >
                            Xem chi tiết
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <div className='text-mainColor2-800 mb-1 text-lg font-medium'>
                    Lối tắt tài khoản
                  </div>
                  <p className='text-muted-foreground mb-3 text-sm'>
                    Quản lý địa chỉ nhận hàng và đơn COD của bạn nhanh chóng.
                  </p>
                  <div className='flex flex-wrap gap-3'>
                    <Link href='/user/addresses'>
                      <Button variant='outline' size='sm'>
                        Sổ địa chỉ giao hàng
                      </Button>
                    </Link>
                    <Link href='/user/orders'>
                      <Button variant='outline' size='sm'>
                        Đơn hàng của tôi
                      </Button>
                    </Link>
                    <Link href='/settings'>
                      <Button variant='outline' size='sm'>
                        Cài đặt thông báo
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
