import type { Metadata } from 'next'
import { Be_Vietnam_Pro } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'

import PersistProvider from '@/components/providers/persist-provider'
import { SocketProvider } from '@/components/providers/socket-provider'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { AiChatWidget } from '@/components/ai-chat'
import { ChatWidget } from '@/components/features/chat'
import { LoadingProvider } from '@/contexts/loading-context'
import { AuthProvider } from '@/providers/AuthProvider'
import { QueryProvider } from '@/providers/QueryProvider'
import './globals.css'

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam-pro',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800']
})

export const metadata: Metadata = {
  title: {
    // Routes set their own title. Next.js uses the root default for unmatched URLs.
    default: 'Không tìm thấy trang | NexCart Badminton',
    template: '%s | NexCart Badminton'
  },
  description:
    'Chuyên vợt cầu lông, giày thi đấu, quần áo và phụ kiện chính hãng. Thông số kỹ thuật rõ ràng, căng vợt chuẩn thi đấu và thanh toán an toàn.',
  keywords: [
    'vợt cầu lông',
    'giày cầu lông',
    'phụ kiện cầu lông',
    'NexCart Badminton',
    'cửa hàng cầu lông'
  ],
  authors: [{ name: 'NexCart Badminton' }],
  creator: 'NexCart Badminton',
  publisher: 'NexCart Badminton',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: 'https://nexcart.com',
    siteName: 'NexCart Badminton',
    title: 'NexCart Badminton — Cửa hàng dụng cụ cầu lông chính hãng',
    description:
      'Vợt cầu lông, giày thi đấu và phụ kiện chính hãng với thông số rõ ràng.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'NexCart Badminton'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NexCart Badminton — Cửa hàng dụng cụ cầu lông chính hãng',
    description:
      'Vợt cầu lông, giày thi đấu và phụ kiện chính hãng với thông số rõ ràng.',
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
    <html
      lang='vi'
      suppressHydrationWarning
      className={`${beVietnamPro.variable} custom-scrollbar p-0`}
    >
      <body>
        <ThemeProvider>
          <ClerkProvider
            appearance={{
              variables: {
                fontFamily: 'var(--font-body)',
                colorPrimary: 'var(--color-accent-deep)',
                colorTextOnPrimaryBackground: 'var(--color-paper)',
                colorBackground: 'var(--color-paper)',
                colorForeground: 'var(--color-ink)',
                colorMutedForeground: 'var(--color-muted)',
                borderRadius: 'var(--radius-shop-control)'
              }
            }}
          >
            <AuthProvider>
              <QueryProvider>
                <PersistProvider>
                  <SocketProvider>
                    <LoadingProvider>{children}</LoadingProvider>
                    <ChatWidget />
                    <AiChatWidget />
                  </SocketProvider>
                </PersistProvider>
              </QueryProvider>
              <Toaster richColors={true} />
            </AuthProvider>
          </ClerkProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
