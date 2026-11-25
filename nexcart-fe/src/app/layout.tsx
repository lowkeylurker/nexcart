import type { Metadata } from 'next'
import {
  Albert_Sans,
  JetBrains_Mono,
  Saira_Condensed
} from 'next/font/google'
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

const sairaCondensed = Saira_Condensed({
  variable: '--font-saira-condensed',
  subsets: ['latin', 'vietnamese'],
  weight: ['800']
})

const albertSans = Albert_Sans({
  variable: '--font-albert-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700']
})

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500']
})

export const metadata: Metadata = {
  title: {
    default: 'NexCart Badminton — Cửa hàng dụng cụ cầu lông chính hãng',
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
  icons: {
    icon: '/webicon.svg',
    apple: '/webicon.svg'
  },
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
      className={`${sairaCondensed.variable} ${albertSans.variable} ${jetbrainsMono.variable} custom-scrollbar p-0`}
    >
      <body className={albertSans.className}>
        <ClerkProvider>
          <AuthProvider>
            <ThemeProvider
              attribute='class'
              defaultTheme='light'
              forcedTheme='light'
              enableSystem={false}
              disableTransitionOnChange
            >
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
            </ThemeProvider>
          </AuthProvider>
        </ClerkProvider>
      </body>
    </html>
  )
}
