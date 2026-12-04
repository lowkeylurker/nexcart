'use client'

import Image from 'next/image'
import Link from 'next/link'

import { ProductCard } from '@/components/features/product'
import { RecommendedForYou } from '@/components/features/recommendation'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { useCategoriesQuery } from '@/features/category/queries'
import {
  useProductsQuery,
  useProductsWithFiltersQuery
} from '@/features/product/queries'
import { DEFAULT_ITEMS_PER_PAGE } from '@/utils/constants'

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

const FIRST_CATEGORIES = [
  { slug: 'vot-cau-long', label: 'Vợt' },
  { slug: 'giay-cau-long', label: 'Giày' }
]

const COURT_CATEGORIES = [
  { slug: 'cuoc-quan-can', label: 'Cước & quấn cán' },
  { slug: 'qua-cau-long', label: 'Quả cầu lông' }
]

const priceFormat = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND'
})

export default function HomeClient() {
  const { data: categoryData } = useCategoriesQuery()
  const { data, isPending, isError, refetch } = useProductsQuery()
  const categories = (categoryData ?? []).flatMap((category) => [
    category,
    ...(category.children ?? [])
  ])
  const products = data?.products ?? []
  const racketCategory = categories.find(({ slug }) => slug === 'vot-cau-long')
  const { data: featuredData } = useProductsWithFiltersQuery(
    `?categoryId=${racketCategory?.id ?? ''}&inStock=true&sort=best_selling&limit=1`,
    !!racketCategory
  )
  const featured =
    featuredData?.products[0] ??
    products
      .filter(
        (product) =>
          product.category.id === racketCategory?.id &&
          product.product_variants.some((variant) => (variant.stock ?? 0) > 0)
      )
      .sort(
        (first, second) => second.sold - first.sold || first.id - second.id
      )[0]
  const featuredPrices = featured?.product_variants
    .filter((variant) => (variant.stock ?? 0) > 0)
    .map((variant) => Math.round(variant.price * (1 - variant.discount / 100)))
  const catalogProducts = products
    .filter((product) => product.id !== featured?.id)
    .slice(0, DEFAULT_ITEMS_PER_PAGE)

  const visibleLinks = (links: typeof FIRST_CATEGORIES) =>
    links.filter(({ slug }) =>
      categories.some((category) => category.slug === slug)
    )
  const courtLinks = visibleLinks(COURT_CATEGORIES)
  const categoryLinkClass =
    'border-rule bg-paper text-ink hover:bg-paper-2 inline-flex min-h-11 items-center rounded-control border px-3 text-sm font-medium'

  return (
    <Container className='space-y-10 py-5 sm:py-8'>
      <div className='grid gap-6 lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-8'>
        <nav
          aria-label='Danh mục dụng cụ'
          className='bg-paper-2 border-rule h-fit space-y-3 rounded-panel border p-3 lg:p-4'
        >
          <p className='text-ink text-sm font-semibold'>Danh mục cửa hàng</p>
          <div className='flex flex-wrap gap-2 lg:flex-col'>
            {visibleLinks(FIRST_CATEGORIES).map(({ slug, label }) => (
              <Link
                key={slug}
                href={`/category/${slug}`}
                className={categoryLinkClass}
              >
                {label}
              </Link>
            ))}
            {courtLinks.length > 0 && (
              <div
                className='flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch'
                role='group'
                aria-label='Cước và cầu'
              >
                <span className='text-muted-ink hidden text-sm lg:block'>
                  Cước và cầu
                </span>
                {courtLinks.map(({ slug, label }) => (
                  <Link
                    key={slug}
                    href={`/category/${slug}`}
                    className={categoryLinkClass}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
            <Link
              href='/product'
              className='inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4'
            >
              Xem tất cả
            </Link>
          </div>
        </nav>

        <div className='min-w-0 space-y-8'>
          <section
            className='grid items-center gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]'
            aria-labelledby='home-title'
          >
            <div className='space-y-2'>
              <h1
                id='home-title'
                className='font-display-sport text-4xl leading-[1.02] sm:text-5xl'
              >
                Sẵn sàng ra sân
              </h1>
              <p className='text-muted-ink'>
                Vợt, giày và cước cho buổi đánh tiếp theo.
              </p>
            </div>
            <Image
              src='/images/hero-racket.jpg'
              alt='Vợt và cầu trên vạch sân xanh'
              width={1376}
              height={768}
              priority
              sizes='(min-width: 1024px) 55vw, (min-width: 768px) 56vw, 100vw'
              className='aspect-[2/1] w-full rounded-media object-cover'
            />
          </section>

          {featured && featuredPrices?.length ? (
            <section
              aria-labelledby='featured-racket-title'
              className='border-rule overflow-hidden rounded-panel border'
            >
              <div className='grid items-center md:grid-cols-2'>
                <div className='bg-paper-2 relative aspect-[2/1]'>
                  <Image
                    src={featured.thumbnail_url}
                    alt=''
                    fill
                    sizes='(min-width: 768px) 45vw, 100vw'
                    className='object-contain'
                  />
                </div>
                <div className='space-y-3 p-4 sm:p-6'>
                  <h2
                    id='featured-racket-title'
                    className='text-muted-ink text-sm font-semibold'
                  >
                    Vợt nổi bật
                  </h2>
                  <p className='font-display-sport text-2xl leading-tight sm:text-3xl'>
                    {featured.name}
                  </p>
                  <p className='font-mono-spec text-base font-semibold'>
                    {new Set(featuredPrices).size > 1 && 'Từ '}
                    {priceFormat.format(Math.min(...featuredPrices))}
                  </p>
                  <Button
                    asChild
                    size='lg'
                    className='rounded-control'
                  >
                    <Link href={`/product/${featured.slug}`}>
                      Chọn phân loại
                    </Link>
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          <section aria-labelledby='home-catalog-title' className='space-y-4'>
            <div className='border-ink flex flex-wrap items-baseline justify-between gap-2 border-b pb-2'>
              <h2
                id='home-catalog-title'
                className='font-display-sport text-3xl'
              >
                Khám phá cửa hàng
              </h2>
              <Link
                href='/product'
                className='text-sm underline underline-offset-4'
              >
                Xem tất cả
              </Link>
            </div>
            {isPending ? (
              <p className='text-muted-ink' role='status'>
                Đang tải sản phẩm…
              </p>
            ) : isError && !data ? (
              <div role='status' className='space-y-2'>
                <p>Chưa tải được sản phẩm.</p>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => void refetch()}
                >
                  Thử lại
                </Button>
              </div>
            ) : catalogProducts.length > 0 ? (
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'>
                {catalogProducts.map((product) => (
                  <ProductCard
                    product={product}
                    key={product.id}
                    loading={false}
                  />
                ))}
              </div>
            ) : (
              <p className='text-muted-ink'>
                Chưa có sản phẩm khác để hiển thị.
              </p>
            )}
          </section>
        </div>
      </div>

      <section
        aria-label='Chính sách cửa hàng'
        className='border-ink border-t-2 border-b'
      >
        <div className='divide-rule grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4'>
          {SHOP_POLICIES.map((item) => (
            <div key={item.code} className='space-y-2 p-5'>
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

      <RecommendedForYou />
    </Container>
  )
}
