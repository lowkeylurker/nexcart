import { VariantHandlingProvider } from '@/contexts/variant-handling-context'

import ClientProductCard, { ProductCardPropTypes } from './product-card'

export function ProductCard({ product, loading }: ProductCardPropTypes) {
  const averagePrice = product
    ? Math.ceil(
        product.productVariants.reduce((sum, pv) => sum + pv.price, 0) /
          product.productVariants.length
      )
    : 0
  return (
    <VariantHandlingProvider initialProductEndPrice={averagePrice}>
      <ClientProductCard product={product} loading={loading} />
    </VariantHandlingProvider>
  )
}
