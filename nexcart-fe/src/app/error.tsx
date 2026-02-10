'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Global Error Boundary UI
 * Catches unhandled errors and displays a user-friendly error page
 */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log error to reporting service
    console.error('Application Error:', error)
  }, [error])

  return (
    <div className='flex min-h-[60vh] items-center justify-center px-4'>
      <Card className='border-border/40 w-full max-w-md shadow-sm'>
        <CardContent className='flex flex-col items-center p-8 text-center'>
          {/* Icon */}
          <div className='bg-destructive/10 mb-6 flex h-16 w-16 items-center justify-center rounded-full'>
            <AlertTriangle className='text-destructive h-8 w-8' />
          </div>

          {/* Title */}
          <h1 className='text-foreground mb-2 text-2xl font-bold'>
            Đã có lỗi xảy ra
          </h1>

          {/* Description */}
          <p className='text-muted-foreground mb-6'>
            Xin lỗi, đã có lỗi không mong muốn xảy ra. Vui lòng thử lại hoặc
            liên hệ hỗ trợ nếu vấn đề vẫn tiếp tục.
          </p>

          {/* Error Details (only in development) */}
          {process.env.NODE_ENV === 'development' && (
            <div className='bg-muted mb-6 w-full rounded-md p-4 text-left'>
              <p className='text-muted-foreground font-mono text-xs break-all'>
                {error.message}
              </p>
              {error.digest && (
                <p className='text-muted-foreground mt-2 text-xs'>
                  Error ID: {error.digest}
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className='flex gap-3'>
            <Button onClick={reset} className='gap-2'>
              <RefreshCw className='h-4 w-4' />
              Thử lại
            </Button>
            <Button
              variant='outline'
              onClick={() => (window.location.href = '/')}
            >
              Về trang chủ
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
