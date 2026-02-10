'use client'

import axios from 'axios'
import { Loader2, Upload, X } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import envConfig from '@/config'
import { useVideoUpload } from '@/hooks/use-video-upload'
import { cn } from '@/lib/utils'

interface VideoUploadProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function VideoUpload({
  open,
  onOpenChange,
  onSuccess
}: VideoUploadProps) {
  const [selectedProduct, setSelectedProduct] = useState<{
    id: number
    name: string
  } | null>(null)
  const [caption, setCaption] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [productResults, setProductResults] = useState<
    Array<{ id: number; name: string; thumbnailUrl: string }>
  >([])
  const [isSearching, setIsSearching] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { uploadVideo, isUploading, progress, error, reset, previewUrl } =
    useVideoUpload({
      maxSizeMB: 50,
      maxDurationSeconds: 60
    })

  const [uploadedData, setUploadedData] = useState<{
    videoUrl: string
    thumbnailUrl: string
    storageKey: string
    duration: number
  } | null>(null)

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const result = await uploadVideo(file)
      if (result) {
        setUploadedData(result)
      }
    },
    [uploadVideo]
  )

  const searchProducts = useCallback(async (query: string) => {
    if (!query.trim()) {
      setProductResults([])
      return
    }

    setIsSearching(true)
    try {
      const response = await axios.get(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/products`,
        {
          params: { search: query, limit: 5 }
        }
      )
      setProductResults(response.data.data || [])
    } catch {
      setProductResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!uploadedData || !selectedProduct) return

    setIsSubmitting(true)
    try {
      await axios.post(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/videos`,
        {
          productId: selectedProduct.id,
          videoUrl: uploadedData.videoUrl,
          thumbnailUrl: uploadedData.thumbnailUrl,
          storageKey: uploadedData.storageKey,
          duration: uploadedData.duration,
          caption: caption || undefined
        },
        { withCredentials: true }
      )

      // Reset state
      reset()
      setUploadedData(null)
      setSelectedProduct(null)
      setCaption('')
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      console.error('Failed to create video review:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [uploadedData, selectedProduct, caption, reset, onOpenChange, onSuccess])

  const handleReset = useCallback(() => {
    reset()
    setUploadedData(null)
  }, [reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg'>
        <DialogHeader>
          <DialogTitle>Create Video Review</DialogTitle>
        </DialogHeader>

        <div className='space-y-4'>
          {/* Video upload area */}
          {!uploadedData ? (
            <label
              className={cn(
                'block cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors',
                'border-muted-foreground/25 hover:border-primary',
                isUploading && 'pointer-events-none opacity-50'
              )}
            >
              <input
                type='file'
                accept='video/*'
                onChange={handleFileChange}
                className='hidden'
                disabled={isUploading}
              />
              {isUploading ? (
                <div className='space-y-4'>
                  <Loader2 className='text-primary mx-auto h-10 w-10 animate-spin' />
                  <p className='text-muted-foreground text-sm'>
                    Uploading video...
                  </p>
                  <div className='mx-auto h-2 w-48 overflow-hidden rounded-full bg-gray-200'>
                    <div
                      className='bg-primary h-full transition-all duration-300'
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className='text-muted-foreground text-xs'>{progress}%</p>
                </div>
              ) : (
                <>
                  <Upload className='text-muted-foreground mx-auto h-10 w-10' />
                  <p className='mt-2 text-sm font-medium'>
                    Click to select a video
                  </p>
                  <p className='text-muted-foreground text-xs'>
                    Max 50MB, 60 seconds. MP4, MOV, WebM supported.
                  </p>
                </>
              )}
            </label>
          ) : (
            <div className='relative'>
              {previewUrl && (
                <Image
                  src={previewUrl}
                  alt='Video thumbnail'
                  width={400}
                  height={225}
                  className='w-full rounded-lg object-cover'
                />
              )}
              <Button
                variant='destructive'
                size='icon'
                className='absolute top-2 right-2'
                onClick={handleReset}
              >
                <X className='h-4 w-4' />
              </Button>
              <p className='mt-2 text-center text-sm text-green-600'>
                ✓ Video uploaded ({uploadedData.duration}s)
              </p>
            </div>
          )}

          {error && (
            <p className='text-destructive text-center text-sm'>{error}</p>
          )}

          {/* Product selection */}
          <div className='space-y-2'>
            <Label>Product being reviewed</Label>
            {selectedProduct ? (
              <div className='flex items-center justify-between rounded-lg border p-2'>
                <span className='text-sm'>{selectedProduct.name}</span>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => setSelectedProduct(null)}
                >
                  <X className='h-4 w-4' />
                </Button>
              </div>
            ) : (
              <div className='space-y-2'>
                <Input
                  placeholder='Search for a product...'
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value)
                    searchProducts(e.target.value)
                  }}
                />
                {isSearching && (
                  <p className='text-muted-foreground text-xs'>Searching...</p>
                )}
                {productResults.length > 0 && (
                  <div className='max-h-40 overflow-y-auto rounded-lg border'>
                    {productResults.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => {
                          setSelectedProduct({
                            id: product.id,
                            name: product.name
                          })
                          setProductSearch('')
                          setProductResults([])
                        }}
                        className='hover:bg-muted flex w-full items-center gap-2 p-2'
                      >
                        <Image
                          src={product.thumbnailUrl}
                          alt={product.name}
                          width={32}
                          height={32}
                          className='rounded object-cover'
                        />
                        <span className='text-sm'>{product.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Caption */}
          <div className='space-y-2'>
            <Label>Caption (optional)</Label>
            <Textarea
              placeholder='Write something about your review...'
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={500}
              rows={3}
            />
            <p className='text-muted-foreground text-right text-xs'>
              {caption.length}/500
            </p>
          </div>

          {/* Submit button */}
          <Button
            onClick={handleSubmit}
            disabled={!uploadedData || !selectedProduct || isSubmitting}
            className='w-full'
          >
            {isSubmitting ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Publishing...
              </>
            ) : (
              'Publish Review'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
