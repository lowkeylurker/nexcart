import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    default: 'Thanh toán',
    template: '%s | NexCart Badminton'
  }
}

export default function CheckoutLayout({
  children
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
