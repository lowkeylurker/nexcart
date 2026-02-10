/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useState, useCallback } from 'react'

import {
  GetProductsResponseType,
  getSellerProductsApi
} from '@/apis/product.api'
import { ShopCoupon, getShopCouponsApi } from '@/apis/shop.api'
import { getPublicSellerProfileApi } from '@/apis/user.api'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLoading } from '@/contexts/loading-context'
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
  const [user, setUser] = useState<User | null>(null)
  const [products, setProducts] = useState<ProductListItem[] | null>(null)
  const [productData, setProductData] = useState<GetProductsResponseType>()
  const [coupons, setCoupons] = useState<ShopCoupon[]>([])
  const [isFollowing, setIsFollowing] = useState(false)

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

  // Fetch seller profile
  useEffect(() => {
    startLoading()
    getPublicSellerProfileApi(sellerId)
      .then((data) => {
        if (data) setUser(data)
      })
      .finally(() => endLoading())
  }, [sellerId])

  // Fetch products
  useEffect(() => {
    startLoading()
    getSellerProductsApi(sellerId)
      .then((data) => {
        if (data) {
          setProducts(data.data)
          setProductData(data)
        }
      })
      .finally(() => endLoading())
  }, [sellerId])

  // Fetch coupons
  useEffect(() => {
    getShopCouponsApi(sellerId).then(setCoupons)
  }, [sellerId])

  // Handle follow
  const handleFollow = () => {
    setIsFollowing(!isFollowing)
    // TODO: Call follow/unfollow API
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
    productCount: productData?.meta?.total || 0,
    responseRate: 95,
    responseTime: 'trong vài phút',
    joinDate: user?.seller?.foundedDate
      ? new Date(user.seller.foundedDate)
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
          coverImage={user?.seller?.coverPhoto || undefined}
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
              initialTotal={productData?.meta?.total}
            />
          </TabsContent>

          {/* Products Tab - Full Product List */}
          <TabsContent value='products'>
            <ShopProductsTab
              sellerId={sellerId}
              initialProducts={products || undefined}
              initialTotal={productData?.meta?.total}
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
