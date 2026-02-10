import { Container } from '@/components/ui/container'
import { ProductDetailSkeleton } from '@/components/skeletons/ProductSkeleton'

export default function ProductDetailLoading() {
  return (
    <div className='dark:bg-background bg-muted/30'>
      <Container className='py-12'>
        <ProductDetailSkeleton />
      </Container>
    </div>
  )
}
