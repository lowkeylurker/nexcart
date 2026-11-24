'use client'

import Image from 'next/image'
import Link from 'next/link'

import { ProductCard } from '@/components/features/product'
import { RecommendedForYou } from '@/components/features/recommendation'
import { Button } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { useCategoriesQuery } from '@/features/category/queries'
import { useProductsQuery } from '@/features/product/queries'
import { DEFAULT_ITEMS_PER_PAGE } from '@/utils/constants'

import CarouselCategories from './_components/carousel-categories'
import CarouselProducts from './_components/carousel-products'

const COURT_SPEC_CELLS = [
  {
    value: '4U / 83G',
    label: 'Trọng lượng tiêu chuẩn'
  },
  {
    value: '28 LBS',
    label: 'Mức căng tối đa'
  },
  {
    value: '100%',
    label: 'Chính hãng kiểm định'
  }
]

const SHOP_POLICIES = [
  {
    code: '01',
    title: 'Giao hàng 1–3 ngày',
    description: 'Đóng gói chống sốc chuyên dụng cho khung vợt và phụ kiện.'
  },
  {
    code: '02',
    title: 'Tư vấn thông số',
    description: 'Chọn đúng điểm cân bằng, độ cứng thân và mức căng phù hợp.'
  },
  {
    code: '03',
    title: 'Đổi trả trong 7 ngày',
    description: 'Hoàn tiền hoặc đổi mới minh bạch khi có lỗi từ nhà sản xuất.'
  },
  {
    code: '04',
    title: 'Bảo hành chính hãng',
    description: 'Tem kiểm định và chính sách bảo hành đầy đủ theo từng hãng.'
  }
]

export default function HomeClient() {
  const { data: categoriesData } = useCategoriesQuery()
  const { data: productsData } = useProductsQuery()

  const categories = categoriesData || []
  const bestSellingProducts = productsData?.products || []
  const recommendedProducts = productsData?.products || []

  return (
    <div className='bg-paper text-ink'>
      <Container className='space-y-14 py-8 lg:py-10'>
        {/* Stage Hero — above the fold badminton showcase */}
        <section className='border-ink grid grid-cols-1 items-center gap-8 border-b-2 pb-10 lg:grid-cols-12'>
          <div className='space-y-6 lg:col-span-7'>
            <h1 className='font-display-sport text-ink text-5xl leading-[1.02] sm:text-6xl lg:text-7xl'>
              Vợt thi đấu chuẩn sân đấu
            </h1>
            <p className='text-muted-ink max-w-xl text-base leading-relaxed sm:text-lg'>
              Thông số cân nặng, điểm cân bằng và độ cứng thân vợt minh bạch cho
              mọi lối đánh.
            </p>
            <div className='flex flex-wrap items-center gap-3'>
              <Link href='/product'>
                <Button size='lg' className='font-display-sport text-base'>
                  Mua sắm ngay
                </Button>
              </Link>
              <Link href='#categories'>
                <Button variant='outline' size='lg'>
                  Xem danh mục
                </Button>
              </Link>
            </div>

            <div className='border-ink grid grid-cols-3 border-t-2 border-b pt-4 pb-4'>
              {COURT_SPEC_CELLS.map((cell) => (
                <div key={cell.value} className='pr-3'>
                  <div className='font-mono-spec text-ink text-lg font-medium sm:text-xl'>
                    {cell.value}
                  </div>
                  <div className='text-muted-ink mt-1 text-xs'>
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className='lg:col-span-5'>
            <div className='sport-slot sport-slot-duotone aspect-[4/3] w-full'>
              <Image
                src='/images/hero-racket.jpg'
                alt='Vợt cầu lông graphite chuyên nghiệp NexCart Badminton'
                width={900}
                height={675}
                priority
                className='h-full w-full object-cover'
              />
            </div>
            <div className='text-muted-ink font-mono-spec mt-2 flex items-center justify-between text-xs'>
              <span>01 · PRO GRAPHITE SERIES</span>
              <span>NEXT-GEN FRAME</span>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section id='categories' className='space-y-6'>
          <div className='border-ink flex items-end justify-between border-b-2 pb-3'>
            <h2 className='font-display-sport text-ink text-3xl sm:text-4xl'>
              Danh mục dụng cụ
            </h2>
            <Link
              href='/product'
              className='text-ink hover:text-accent-deep text-sm font-medium underline underline-offset-4'
            >
              Xem tất cả
            </Link>
          </div>
          <CarouselCategories categories={categories} />
        </section>

        {/* Featured & Best Selling */}
        <section className='space-y-6'>
          <div className='border-ink flex items-end justify-between border-b-2 pb-3'>
            <h2 className='font-display-sport text-ink text-3xl sm:text-4xl'>
              Sản phẩm nổi bật
            </h2>
            <Link href='/product'>
              <Button variant='outline' size='sm'>
                Xem tất cả
              </Button>
            </Link>
          </div>
          <CarouselProducts bestSellingProducts={bestSellingProducts} />
        </section>

        {/* Editorial Court Assurance Row */}
        <section className='border-ink border-t-2 border-b'>
          <div className='divide-rule grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4'>
            {SHOP_POLICIES.map((item) => (
              <div key={item.code} className='space-y-2 p-5'>
                <div className='font-mono-spec text-muted-ink text-xs'>
                  {item.code}
                </div>
                <h3 className='font-display-sport text-ink text-xl'>
                  {item.title}
                </h3>
                <p className='text-muted-ink text-sm leading-relaxed'>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Personalized Recommendations */}
        <RecommendedForYou />

        {/* Catalog Grid */}
        <section className='space-y-6 pb-4'>
          <div className='border-ink flex items-end justify-between border-b-2 pb-3'>
            <h2 className='font-display-sport text-ink text-3xl sm:text-4xl'>
              Khám phá cửa hàng
            </h2>
            <Link href='/product'>
              <Button size='sm'>Xem tất cả</Button>
            </Link>
          </div>

          <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
            {recommendedProducts.length > 0
              ? recommendedProducts
                  .slice(0, DEFAULT_ITEMS_PER_PAGE)
                  .map((product) => (
                    <ProductCard
                      product={product}
                      key={product.id}
                      loading={false}
                    />
                  ))
              : [...Array(8)].map((_, index) => (
                  <ProductCard product={null} loading={true} key={index} />
                ))}
          </div>
        </section>
      </Container>
    </div>
  )
}
