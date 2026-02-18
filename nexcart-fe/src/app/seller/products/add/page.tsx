import { dehydrate } from '@tanstack/react-query'

import { getBrandsApi } from '@/features/brand/brand.service'
import { getCategoriesApi } from '@/features/category/category.service'
import { brandKeys } from '@/features/brand/queries'
import { categoryKeys } from '@/features/category/queries'
import { createQueryClient } from '@/lib/react-query'
import { HydrateClient } from '@/providers/HydrateClient'

import PageHeader from '../../_components/page-header'

import CreateProductClient from './create-product-client'

export const dynamic = 'force-dynamic'

export default async function CreateProductPage() {
  const queryClient = createQueryClient()

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: categoryKeys.list(),
      queryFn: () => getCategoriesApi()
    }),
    queryClient.prefetchQuery({
      queryKey: brandKeys.list(),
      queryFn: () => getBrandsApi()
    })
  ])

  return (
    <div className='px-6 py-4'>
      <PageHeader
        links={[
          {
            link: '/seller',
            label: 'Dashboard'
          },
          {
            link: '/seller/products',
            label: 'Sản phẩm'
          },
          {
            link: '/seller/products',
            label: 'Quản lý sản phẩm'
          }
        ]}
        title={'Thêm sản phẩm'}
      />

      <div className='rounded-lg bg-white p-4'>
        <HydrateClient state={dehydrate(queryClient)}>
          <CreateProductClient />
        </HydrateClient>
      </div>
    </div>
  )
}
