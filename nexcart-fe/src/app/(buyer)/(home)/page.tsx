import Image from 'next/image'
import Link from 'next/link'
import { FaShippingFast } from 'react-icons/fa'
import {
  MdCurrencyExchange,
  MdHighQuality,
  MdSupportAgent
} from 'react-icons/md'

import { getCategoriesApi } from '@/apis/category.api'
import { getProductsApi } from '@/apis/product.api'
import banner from '@/assets/banner.jpg'
import { ProductCard } from '@/components/features/product'
import { RecommendedForYou } from '@/components/features/recommendation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/ui/container'
import { Separator } from '@/components/ui/separator'
import { SidebarProvider } from '@/components/ui/sidebar'
import { DEFAULT_ITEMS_PER_PAGE } from '@/utils/constants'

import CarouselCategories from './_components/carousel-categories'
import CarouselProducts from './_components/carousel-products'
import CategoryBar from './_components/category-bar'
import CountDown from './_components/countdown'

export const dynamic = 'force-dynamic'
export default async function HomePage() {
  let categories = []
  let bestSellingProducts = []
  let recommendedProducts = []
  try {
    const productsData = await getProductsApi()
    bestSellingProducts = productsData?.products || []
    recommendedProducts = productsData?.products || []
    categories = (await getCategoriesApi()) || []
  } catch (error) {
    throw error
  }

  return (
    <div className='dark:bg-background bg-muted/30'>
      <Container className='space-y-12 py-12'>
        {/* Hero Section */}
        <section className='grid grid-cols-1 gap-6 lg:grid-cols-5'>
          <SidebarProvider className='dark:bg-sidebar col-span-1 hidden min-h-96 rounded-lg bg-white py-4 pr-1 pl-3 lg:block'>
            <CategoryBar categories={categories || []} />
          </SidebarProvider>
          <div className='col-span-1 lg:col-span-4'>
            <Image
              width={undefined}
              height={416}
              src={banner}
              alt='Banner'
              className='aspect-video w-full rounded-lg object-cover lg:h-96'
            />
          </div>
        </section>

        {/* Flash Sales Section */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-4 flex items-center gap-2'>
              <div className='bg-destructive h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Hôm nay
              </span>
            </div>

            <div className='mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-16'>
              <h2 className='text-destructive text-2xl font-semibold tracking-tight'>
                Flash Sales!
              </h2>
              <CountDown />
            </div>

            <CarouselProducts bestSellingProducts={bestSellingProducts} />

            <div className='mt-6 flex items-center justify-center'>
              <Link href='/product'>
                <Button size='lg'>Xem tất cả</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Categories Section */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-2 flex items-center gap-2'>
              <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Danh mục
              </span>
            </div>

            <h2 className='mb-6 text-2xl font-semibold tracking-tight'>
              Duyệt danh mục sản phẩm
            </h2>

            <CarouselCategories categories={categories} />
          </CardContent>
        </Card>

        {/* Best Selling Section */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-2 flex items-center gap-2'>
              <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Tháng này
              </span>
            </div>

            <div className='mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
              <h2 className='text-2xl font-semibold tracking-tight'>
                Sản phẩm bán chạy
              </h2>
              <Link href='/product'>
                <Button size='lg'>Xem tất cả</Button>
              </Link>
            </div>

            <Separator className='mb-6' />

            <CarouselProducts bestSellingProducts={bestSellingProducts} />
          </CardContent>
        </Card>

        {/* Policies Section */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-4 flex items-center gap-2'>
              <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Chính sách của chúng tôi
              </span>
            </div>

            <div className='grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4'>
              <div className='flex flex-col items-center text-center'>
                <FaShippingFast className='text-primary mb-4 h-10 w-10' />
                <h3 className='mb-2 text-lg font-semibold'>
                  Giao hàng nhanh chóng
                </h3>
                <p className='text-muted-foreground text-sm'>
                  Chúng tôi cam kết giao hàng nhanh chóng trong 1-3 ngày làm
                  việc, đảm bảo đơn hàng đến tay bạn an toàn và đúng hẹn. Hỗ trợ
                  nhiều phương thức vận chuyển linh hoạt, theo dõi đơn hàng dễ
                  dàng
                </p>
              </div>
              <div className='flex flex-col items-center text-center'>
                <MdSupportAgent className='text-primary mb-4 h-10 w-10' />
                <h3 className='mb-2 text-lg font-semibold'>
                  Hỗ trợ trực tuyến
                </h3>
                <p className='text-muted-foreground text-sm'>
                  Chúng tôi luôn sẵn sàng hỗ trợ bạn 24/7 qua chat, email và
                  hotline. Đội ngũ chăm sóc khách hàng chuyên nghiệp sẽ giải đáp
                  mọi thắc mắc nhanh chóng, giúp bạn có trải nghiệm mua sắm tốt
                  nhất!
                </p>
              </div>
              <div className='flex flex-col items-center text-center'>
                <MdCurrencyExchange className='text-primary mb-4 h-10 w-10' />
                <h3 className='mb-2 text-lg font-semibold'>
                  Hoàn tiền nhanh chóng
                </h3>
                <p className='text-muted-foreground text-sm'>
                  Chúng tôi cam kết hoàn tiền dễ dàng, nhanh chóng trong vòng
                  3-5 ngày làm việc nếu sản phẩm không đúng như mô tả hoặc có
                  lỗi từ nhà sản xuất. Quy trình đơn giản, minh bạch, đảm bảo
                  quyền lợi tốt nhất cho khách hàng!
                </p>
              </div>
              <div className='flex flex-col items-center text-center'>
                <MdHighQuality className='text-primary mb-4 h-10 w-10' />
                <h3 className='mb-2 text-lg font-semibold'>
                  Sản phẩm chất lượng cao
                </h3>
                <p className='text-muted-foreground text-sm'>
                  Chúng tôi cam kết cung cấp sản phẩm chính hãng, chất lượng
                  cao, được kiểm định kỹ lưỡng trước khi giao đến tay khách
                  hàng. Mỗi sản phẩm đều đảm bảo độ bền, kiểu dáng đẹp và an
                  toàn khi sử dụng.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personalized Recommendations */}
        <RecommendedForYou />

        {/* Recommended Products Section */}
        <Card className='border-border/40 shadow-sm'>
          <CardContent className='p-6'>
            <div className='mb-2 flex items-center gap-2'>
              <div className='bg-primary h-6 w-1.5 rounded-sm'></div>
              <span className='text-muted-foreground text-sm font-medium'>
                Sản phẩm
              </span>
            </div>

            <div className='mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
              <h2 className='text-2xl font-semibold tracking-tight'>
                Khám phá các sản phẩm của chúng tôi
              </h2>
              <Link href='/product'>
                <Button size='lg'>Xem tất cả</Button>
              </Link>
            </div>

            <Separator className='mb-6' />

            <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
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
                : [...Array(12)].map((_, index) => (
                    <ProductCard product={null} loading={true} key={index} />
                  ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </div>
  )
}
