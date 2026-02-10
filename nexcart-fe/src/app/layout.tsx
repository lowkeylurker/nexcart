import type { Metadata } from 'next'
import { Roboto } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'

import PersistProvider from '@/components/providers/persist-provider'
import { SocketProvider } from '@/components/providers/socket-provider'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { AiChatWidget } from '@/components/ai-chat'
import { LoadingProvider } from '@/contexts/loading-context'
import { AuthProvider } from '@/providers/AuthProvider'
import { QueryProvider } from '@/providers/QueryProvider'
import './globals.css'

const roboto = Roboto({
  variable: '--roboto',
  subsets: ['latin']
})

export const metadata: Metadata = {
  title: {
    default: 'NexCart - Mua sắm trực tuyến',
    template: '%s | NexCart'
  },
  description:
    'NexCart - Nền tảng thương mại điện tử hiện đại với hàng triệu sản phẩm chất lượng. Mua sắm an toàn, giao hàng nhanh chóng.',
  keywords: [
    'ecommerce',
    'mua sắm',
    'online shopping',
    'NexCart',
    'thương mại điện tử'
  ],
  authors: [{ name: 'NexCart Team' }],
  creator: 'NexCart',
  publisher: 'NexCart',
  icons: {
    icon: '/webicon.svg',
    apple: '/webicon.svg'
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: 'https://nexcart.com',
    siteName: 'NexCart',
    title: 'NexCart - Mua sắm trực tuyến',
    description:
      'Nền tảng thương mại điện tử hiện đại với hàng triệu sản phẩm chất lượng.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'NexCart - Mua sắm trực tuyến'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NexCart - Mua sắm trực tuyến',
    description:
      'Nền tảng thương mại điện tử hiện đại với hàng triệu sản phẩm chất lượng.',
    images: ['/og-image.png']
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  }
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang='en' suppressHydrationWarning className='custom-scrollbar p-0'>
      <body className={roboto.className}>
        <ClerkProvider>
          <AuthProvider>
            <ThemeProvider
              attribute='class'
              defaultTheme='system'
              enableSystem
              disableTransitionOnChange
            >
              <QueryProvider>
                <PersistProvider>
                  <SocketProvider>
                    <LoadingProvider>{children}</LoadingProvider>
                    <AiChatWidget />
                  </SocketProvider>
                </PersistProvider>
              </QueryProvider>
              <Toaster richColors={true} />
            </ThemeProvider>
          </AuthProvider>
        </ClerkProvider>
      </body>
    </html>
  )
}
