import Footer from '@/components/layout/footer/footer'
import { BuyerHeader } from '@/components/layout/header'
import { LoadingProvider } from '@/contexts/loading-context'
import { OrderProvider } from '@/contexts/order-context'

import ClientBuyerLayout from './client-layout'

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
