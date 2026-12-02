'use client'

import { ImagePlus, Loader2, X } from 'lucide-react'
import Image from 'next/image'
import {
  useCallback,
  useState,
  forwardRef,
  useImperativeHandle,
  useRef
} from 'react'

import { cn } from '@/lib/utils'

import { Button } from './Button'

interface ImageUploadProps {
  value?: string[]
  onChange?: (urls: string[]) => void
  maxFiles?: number
  maxSize?: number // in MB
  disabled?: boolean
  className?: string
  accept?: string
}

export interface ImageUploadRef {
  reset: () => void
}

/**
 * ImageUpload Component
 * A drag & drop image upload component that integrates with React Hook Form
 *
 * @example
 * <FormField
 *   control={form.control}
 *   name="images"
 *   render={({ field }) => (
 *     <FormItem>
 *       <FormLabel>Images</FormLabel>
 *       <FormControl>
 *         <ImageUpload
 *           value={field.value}
 *           onChange={field.onChange}
 *           maxFiles={5}
 *         />
 *       </FormControl>
 *       <FormMessage />
 *     </FormItem>
 *   )}
 * />
 */
const ImageUpload = forwardRef<ImageUploadRef, ImageUploadProps>(
  (
    {
      value = [],
      onChange,
      maxFiles = 5,
      maxSize = 5, // 5MB default
      disabled = false,
      className,
      accept = 'image/*'
    },
    ref
  ) => {
    const [isDragging, setIsDragging] = useState(false)
    const [uploadingIndexes, setUploadingIndexes] = useState<number[]>([])
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Expose reset method to parent
    useImperativeHandle(ref, () => ({
      reset: () => {
        onChange?.([])
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
    }))

    // Mock upload function - replace with actual API call
    const uploadImage = useCallback(async (file: File): Promise<string> => {
      // Simulate upload delay
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // For now, return a fake URL with the file name
      // TODO: Replace with actual upload API
      // Example: const response = await uploadApi(file); return response.url;
      return URL.createObjectURL(file)
    }, [])

    const handleFiles = useCallback(
      async (files: FileList | File[]) => {
        const fileArray = Array.from(files)
        const remainingSlots = maxFiles - value.length

        if (remainingSlots <= 0) {
          return
        }

        const validFiles = fileArray
          .filter((file) => {
            // Check file type
            if (!file.type.startsWith('image/')) {
              console.warn(`Invalid file type: ${file.type}`)
              return false
            }
            // Check file size
            if (file.size > maxSize * 1024 * 1024) {
              console.warn(`File too large: ${file.name}`)
              return false
            }
            return true
          })
          .slice(0, remainingSlots)

        if (validFiles.length === 0) return

        // Start uploading
        const startIndex = value.length
        setUploadingIndexes((prev) => [
          ...prev,
          ...validFiles.map((_, i) => startIndex + i)
        ])

        try {
          const uploadPromises = validFiles.map((file) => uploadImage(file))
          const urls = await Promise.all(uploadPromises)
          onChange?.([...value, ...urls])
        } catch (error) {
          console.error('Upload failed:', error)
        } finally {
          setUploadingIndexes([])
        }
      },
      [value, onChange, maxFiles, maxSize, uploadImage]
    )

    const handleDrop = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)

        if (disabled) return
        if (e.dataTransfer.files) {
          handleFiles(e.dataTransfer.files)
        }
      },
      [disabled, handleFiles]
    )

    const handleDragOver = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        if (!disabled) {
          setIsDragging(true)
        }
      },
      [disabled]
    )

    const handleDragLeave = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
      },
      []
    )

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
          handleFiles(e.target.files)
        }
      },
      [handleFiles]
    )

    const handleRemove = useCallback(
      (indexToRemove: number) => {
        const newUrls = value.filter((_, index) => index !== indexToRemove)
        onChange?.(newUrls)
      },
      [value, onChange]
    )

    const openFileDialog = useCallback(() => {
      if (!disabled) {
        fileInputRef.current?.click()
      }
    }, [disabled])

    const canAddMore = value.length < maxFiles

    return (
      <div className={cn('space-y-4', className)}>
        {/* Drop Zone */}
        {canAddMore && (
          <div
            role='button'
            tabIndex={disabled ? -1 : 0}
            onClick={openFileDialog}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                openFileDialog()
              }
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={cn(
              'relative flex min-h-[150px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors',
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50 hover:bg-muted/50',
              disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            <input
              ref={fileInputRef}
              type='file'
              accept={accept}
              multiple
              onChange={handleInputChange}
              className='hidden'
              disabled={disabled}
            />
            <ImagePlus className='text-muted-foreground mb-2 h-10 w-10' />
            <p className='text-muted-foreground text-sm font-medium'>
              Kéo thả ảnh vào đây hoặc click để chọn
            </p>
            <p className='text-muted-foreground mt-1 text-xs'>
              Tối đa {maxFiles} ảnh, mỗi ảnh tối đa {maxSize}MB
            </p>
          </div>
        )}

        {/* Image Grid */}
        {value.length > 0 && (
          <div className='grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5'>
            {value.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className='group bg-muted relative aspect-square overflow-hidden rounded-lg border'
              >
                <Image
                  src={url}
                  alt={`Uploaded image ${index + 1}`}
                  fill
                  className='object-cover'
                />
                {uploadingIndexes.includes(index) ? (
                  <div className='absolute inset-0 flex items-center justify-center bg-black/50'>
                    <Loader2 className='h-6 w-6 animate-spin text-white' />
                  </div>
                ) : (
                  <Button
                    type='button'
                    variant='destructive'
                    size='icon'
                    className='absolute top-1 right-1 h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100'
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemove(index)
                    }}
                    disabled={disabled}
                  >
                    <X className='h-3 w-3' />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Status Text */}
        <p className='text-muted-foreground text-xs'>
          {value.length} / {maxFiles} ảnh đã tải lên
        </p>
      </div>
    )
  }
)

ImageUpload.displayName = 'ImageUpload'

export { ImageUpload }
