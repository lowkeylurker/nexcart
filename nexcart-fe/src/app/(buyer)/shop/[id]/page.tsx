/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, useCallback } from 'react'

import { GetProductsResponseType } from '@/features/product/product.service'
import { ShopCoupon } from '@/features/shop/shop.service'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLoading } from '@/contexts/loading-context'
import {
  useShopCouponsQuery,
  useCheckFollowingQuery,
  useFollowShopMutation,
  useUnfollowShopMutation
} from '@/features/shop/queries'
import { useSellerProductsQuery } from '@/features/product/queries'
import { usePublicSellerProfileQuery } from '@/features/user/queries'
import { ProductListItem } from '@/types/entities/product'
import { User } from '@/types/entities/user'

import {
  ShopHeader,
  ShopVoucherCarousel,
  ShopProductsTab,
  ShopAboutTab
} from './_components'

type TabValue = 'home' | 'products' | 'about'

export default function ShopDetail() {
  const { startLoading, endLoading } = useLoading()
  const router = useRouter()
  const searchParams = useSearchParams()
  const sellerId = useParams().id as string

  // State
  const [products, setProducts] = useState<ProductListItem[] | null>(null)
  const [productData, setProductData] = useState<GetProductsResponseType>()

  const { data: userData, isLoading: isUserLoading } =
    usePublicSellerProfileQuery(sellerId)
  const { data: sellerProducts, isLoading: isProductsLoading } =
    useSellerProductsQuery(sellerId)
  const { data: coupons = [], isLoading: isCouponsLoading } =
    useShopCouponsQuery(sellerId)
  const { data: isFollowing = false } = useCheckFollowingQuery(sellerId)
  const followShopMutation = useFollowShopMutation()
  const unfollowShopMutation = useUnfollowShopMutation()

  const user = useMemo(() => userData as User | null, [userData])

  // Get current tab from URL or default to 'home'
  const currentTab = (searchParams.get('tab') as TabValue) || 'home'

  // Handle tab change
  const handleTabChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === 'home') {
        params.delete('tab')
      } else {
        params.set('tab', value)
      }
      router.push(`?${params.toString()}`, { scroll: false })
    },
    [router, searchParams]
  )

  useEffect(() => {
    if (isUserLoading || isProductsLoading || isCouponsLoading) {
      startLoading()
      return
    }
    endLoading()
  }, [
    endLoading,
    isCouponsLoading,
    isProductsLoading,
    isUserLoading,
    startLoading
  ])

  useEffect(() => {
    if (sellerProducts) {
      const normalizedProducts =
        (sellerProducts as GetProductsResponseType).products ||
        (
          sellerProducts as GetProductsResponseType & {
            data?: ProductListItem[]
          }
        ).data ||
        []
      setProducts(normalizedProducts)
      setProductData(sellerProducts as GetProductsResponseType)
    }
  }, [sellerProducts])

  // Handle follow
  const handleFollow = () => {
    if (isFollowing) {
      unfollowShopMutation.mutate(sellerId)
    } else {
      followShopMutation.mutate(sellerId)
    }
  }

  // Handle coupon claim
  const handleClaimCoupon = (coupon: ShopCoupon) => {
    console.log('Claimed coupon:', coupon.code)
    // TODO: Call claim coupon API
  }

  // Mock stats (will be replaced with real data from API)
  const stats = {
    rating: 4.5,
    totalRatings: 5500000,
    followerCount: 510500,
    productCount: productData?.total || 0,
    responseRate: 95,
    responseTime: 'trong vài phút',
    joinDate: user?.seller?.founded_date
      ? new Date(user.seller.founded_date)
      : new Date()
  }

  return (
    <div className='dark:bg-background min-h-screen bg-[#F5F5FA]'>
      <div className='container mx-auto py-4'>
        {/* Shop Header */}
        <ShopHeader
          seller={user?.seller || null}
          user={
            user
              ? { id: user.id, email: user.email, avatar: user.avatar }
              : undefined
          }
          stats={stats}
          coverImage={user?.seller?.cover_photo || undefined}
          isFollowing={isFollowing}
          onFollow={handleFollow}
        />

        {/* Main Content with Tabs */}
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className='mt-6'
        >
          <div className='bg-section mb-6 rounded-xl'>
            <TabsList className='h-fit w-full justify-start gap-8 bg-transparent px-4'>
              <TabsTrigger
                value='home'
                className='data-[state=active]:border-b-mainColor1-600! data-[state=active]:text-mainColor1-600! block h-fit rounded-none bg-transparent! py-4 text-base font-medium shadow-none! data-[state=active]:border-b-2! data-[state=active]:border-transparent dark:bg-transparent! dark:data-[state=active]:border-transparent'
              >
                Trang chủ
              </TabsTrigger>
              <TabsTrigger
                value='products'
                className='data-[state=active]:border-b-mainColor1-600! data-[state=active]:text-mainColor1-600! block h-fit rounded-none bg-transparent! py-4 text-base font-medium shadow-none! data-[state=active]:border-b-2! data-[state=active]:border-transparent dark:bg-transparent! dark:data-[state=active]:border-transparent'
              >
                Sản phẩm
              </TabsTrigger>
              <TabsTrigger
                value='about'
                className='data-[state=active]:border-b-mainColor1-600! data-[state=active]:text-mainColor1-600! block h-fit rounded-none bg-transparent! py-4 text-base font-medium shadow-none! data-[state=active]:border-b-2! data-[state=active]:border-transparent dark:bg-transparent! dark:data-[state=active]:border-transparent'
              >
                Giới thiệu
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Home Tab - Overview */}
          <TabsContent value='home' className='space-y-6'>
            {/* Vouchers Carousel */}
            <ShopVoucherCarousel
              coupons={coupons}
              onClaim={handleClaimCoupon}
            />

            {/* Products Preview */}
            <ShopProductsTab
              sellerId={sellerId}
              initialProducts={products || undefined}
              initialTotal={productData?.total}
            />
          </TabsContent>

          {/* Products Tab - Full Product List */}
          <TabsContent value='products'>
            <ShopProductsTab
              sellerId={sellerId}
              initialProducts={products || undefined}
              initialTotal={productData?.total}
            />
          </TabsContent>

          {/* About Tab */}
          <TabsContent value='about'>
            <ShopAboutTab seller={user?.seller || null} stats={stats} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
