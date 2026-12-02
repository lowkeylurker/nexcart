import { VariantHandlingProvider } from '@/contexts/VariantHandlingProvider'

import ClientProductCard, { ProductCardPropTypes } from './ClientProductCard'

export function ProductCard({ product, loading }: ProductCardPropTypes) {
  const averagePrice = product?.product_variants.length
    ? Math.ceil(
        product.product_variants.reduce((sum, pv) => sum + pv.price, 0) /
          product.product_variants.length
      )
    : 0
  return (
    <VariantHandlingProvider initialProductEndPrice={averagePrice}>
      <ClientProductCard product={product} loading={loading} />
    </VariantHandlingProvider>
  )
}
