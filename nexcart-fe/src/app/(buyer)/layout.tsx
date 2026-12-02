import { Footer } from '@/components/layout/footer'
import { BuyerHeader } from '@/components/layout/header'
import { LoadingProvider } from '@/contexts/LoadingProvider'
import { OrderProvider } from '@/contexts/OrderProvider'

import ClientBuyerLayout from './ClientBuyerLayout'

export default async function BuyerLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <LoadingProvider>
      <OrderProvider>
        <div className='bg-paper text-ink relative flex min-h-screen flex-col'>
          <BuyerHeader />
          <ClientBuyerLayout>{children}</ClientBuyerLayout>
          <Footer />
        </div>
      </OrderProvider>
    </LoadingProvider>
  )
}
