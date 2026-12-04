'use client'

import Image from 'next/image'
import Link from 'next/link'

import { CatalogFilterPanel, ProductCard } from '@/components/features/product'
import PaginationComponent from '@/components/shared/PaginationComponent'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { useCategoryBySlugQuery } from '@/features/category/queries'
import { useProductsWithFiltersQuery } from '@/features/product/queries'
import { ProductListItem } from '@/types/entities/product'
import {
  DEFAULT_IMAGE_URL
} from '@/utils/constants'

import ProductFilterForm from '../../product/ProductFilterForm'

export default function CategoryDetailClient({
  slug,
  page,
  searchPath
}: {
  slug: string
  page: number
  searchPath: string
}) {
  const { data: category } = useCategoryBySlugQuery(slug)

  const { data, isPending, isError, refetch } =
    useProductsWithFiltersQuery(searchPath)
  const products = data?.products || []
  const totalProducts = data?.meta?.total || 0
  const categories = data?.categories || []
  const brands = data?.brands || []

  if (!category) {
    return null
  }

  if (slug === 'vot-cau-long') {
    return (
      <Container className='space-y-5 py-6 sm:py-8'>
        <header className='space-y-1'>
          <h1 className='font-display-sport text-4xl sm:text-5xl'>
            {category.name}
          </h1>
          <p className='text-muted-ink'>
            Đối chiếu thông số trước khi chọn vợt.
          </p>
        </header>
        <div className='grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]'>
          <CatalogFilterPanel id='racket-filters'>
            <ProductFilterForm key={searchPath} categories={categories} brands={brands} lockCategory />
            <Link href={`/category/${slug}`} className='inline-flex min-h-11 items-center text-sm underline underline-offset-4'>
              Xóa bộ lọc
            </Link>
          </CatalogFilterPanel>
          <section aria-label='Thông số vợt' className='min-w-0 space-y-4'>
            {isPending ? (
              <p role='status'>Đang tải sản phẩm…</p>
            ) : isError && !data ? (
              <div role='status' className='space-y-2'>
                <p>Chưa tải được danh sách vợt.</p>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => void refetch()}
                >
                  Thử lại
                </Button>
              </div>
            ) : products.length ? (
              <ul className='space-y-3'>
                {products.map((product) => (
                  <RacketRow key={product.id} product={product} />
                ))}
              </ul>
            ) : (
              <p>Không tìm thấy vợt theo bộ lọc này.</p>
            )}
            {data && totalProducts > data.meta.limit && (
              <RacketPagination
                page={page}
                totalPages={Math.ceil(totalProducts / data.meta.limit)}
                searchPath={searchPath}
              />
            )}
          </section>
        </div>
      </Container>
    )
  }

  return (
    <Container className='space-y-5 py-6 sm:py-8'>
      <h1 className='font-display-sport text-4xl'>{category.name}</h1>
      {category.children && category.children.length > 0 && (
        <nav aria-label='Danh mục con' className='flex flex-wrap gap-2'>
          {category.children.map((child) => (
            <Button key={child.id} asChild variant='outline'>
              <Link href={`/category/${child.slug}`}>{child.name}</Link>
            </Button>
          ))}
        </nav>
      )}
      <div className='grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]'>
        <CatalogFilterPanel>
          <ProductFilterForm key={searchPath} categories={categories} brands={brands} lockCategory />
          <Link href={`/category/${slug}`} className='inline-flex min-h-11 items-center text-sm underline underline-offset-4'>Xóa bộ lọc</Link>
        </CatalogFilterPanel>
        <section aria-label='Sản phẩm trong danh mục' className='min-w-0 space-y-5'>
          {isPending ? (
            <p role='status'>Đang tải sản phẩm…</p>
          ) : isError && !data ? (
            <div role='status' className='space-y-2'>
              <p>Chưa tải được danh sách sản phẩm.</p>
              <Button type='button' variant='outline' onClick={() => void refetch()}>Thử lại</Button>
            </div>
          ) : products.length > 0 ? (
            <div className='grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4'>
              {products.map((product) => <ProductCard product={product} loading={false} key={product.id} />)}
            </div>
          ) : (
            <p className='text-muted-ink'>Danh mục này chưa có sản phẩm phù hợp.</p>
          )}
          {data && totalProducts > data.meta.limit && (
            <PaginationComponent currentPage={page} totalPages={Math.ceil(totalProducts / data.meta.limit)} />
          )}
        </section>
      </div>
    </Container>
  )
}

const RACKET_SPECS = [
  { field: 'trọng lượng / cán', label: 'Trọng lượng / Cán' },
  { field: 'điểm cân bằng', label: 'Điểm cân bằng' },
  { field: 'độ cứng thân vợt', label: 'Độ cứng thân vợt' },
  { field: 'mức căng tối đa', label: 'Mức căng tối đa' }
]

const racketPriceFormat = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND'
})

function RacketPagination({
  page,
  totalPages,
  searchPath
}: {
  page: number
  totalPages: number
  searchPath: string
}) {
  const href = (target: number) => {
    const params = new URLSearchParams(searchPath)
    params.delete('categoryId')
    params.delete('includeSpecifications')
    params.set('page', String(target))
    return `?${params.toString()}`
  }

  return (
    <nav
      aria-label='Phân trang danh mục vợt'
      className='flex flex-wrap items-center justify-end gap-3'
    >
      {page > 1 && (
        <Button
          asChild
          variant='outline'
          className='rounded-control'
        >
          <Link href={href(Math.min(page - 1, totalPages))}>Trang trước</Link>
        </Button>
      )}
      <span className='text-sm'>
        Trang {page} / {totalPages}
      </span>
      {page < totalPages && (
        <Button
          asChild
          variant='outline'
          className='rounded-control'
        >
          <Link href={href(page + 1)}>Trang sau</Link>
        </Button>
      )}
    </nav>
  )
}

function RacketRow({ product }: { product: ProductListItem }) {
  const href = `/product/${product.slug}`
  const price = product.product_variants.length ? product.price : undefined
  const reference = product.specifications?.find(
    ({ field }) => field === 'Giá tham khảo từ VNB'
  )?.content
  const inStock = product.product_variants.some(({ stock }) => (stock ?? 0) > 0)

  return (
    <li className='border-rule grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 rounded-panel border p-3 sm:grid-cols-[5rem_minmax(0,1fr)] xl:grid-cols-[5rem_minmax(0,1.1fr)_minmax(0,2fr)_auto]'>
      <Image
        src={product.thumbnail_url || DEFAULT_IMAGE_URL}
        alt=''
        width={80}
        height={80}
        className='bg-paper-2 aspect-square w-full rounded-control object-cover'
      />
      <h2 className='min-w-0 text-base font-semibold break-words'>
        <Link href={href} className='underline-offset-4 hover:underline'>
          {product.name}
        </Link>
      </h2>
      <dl className='border-rule col-span-full grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-sm xl:col-auto xl:grid-cols-4 xl:border-0 xl:pt-0'>
        {RACKET_SPECS.map(({ field, label }) => (
          <div key={field} className='min-w-0'>
            <dt className='text-muted-ink'>{label}</dt>
            <dd className='font-medium break-words'>
              {product.specifications
                ?.find(
                  (spec) =>
                    spec.field
                      .trim()
                      .normalize('NFC')
                      .toLocaleLowerCase('vi-VN') === field
                )
                ?.content.trim() || 'Chưa cập nhật'}
            </dd>
          </div>
        ))}
      </dl>
      <div className='col-span-full flex flex-wrap items-center justify-between gap-2 xl:col-auto xl:flex-col xl:items-end'>
        <p className='font-mono-spec text-sm font-semibold'>
          {price !== undefined
            ? racketPriceFormat.format(price)
            : reference
              ? `Tham khảo ${reference}`
              : 'Giá chưa công bố'}
        </p>
        {!inStock && (
          <p className='text-muted-ink text-xs'>Hết hàng</p>
        )}
        <Button
          asChild
          variant='outline'
          size='lg'
          className='rounded-control px-3'
        >
          <Link href={href}>Chọn phân loại</Link>
        </Button>
      </div>
    </li>
  )
}
