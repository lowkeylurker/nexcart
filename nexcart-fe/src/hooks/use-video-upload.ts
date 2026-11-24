'use client'

import axios, { AxiosProgressEvent } from 'axios'
import { useCallback, useRef, useState } from 'react'

import envConfig from '@/config'
import { useAuth } from '@/providers/AuthProvider'

interface PresignedUrlResponse {
  uploadUrl: string
  publicUrl: string
  key: string
}

interface EnvelopedPresignedUrlResponse {
  data?: PresignedUrlResponse
}

interface VideoUploadResult {
  videoUrl: string
  thumbnailUrl: string
  storageKey: string
  duration: number
}

interface UseVideoUploadOptions {
  maxSizeMB?: number
  maxDurationSeconds?: number
  onProgress?: (progress: number) => void
  onSuccess?: (result: VideoUploadResult) => void
  onError?: (error: Error) => void
}

interface UseVideoUploadReturn {
  uploadVideo: (file: File) => Promise<VideoUploadResult | null>
  isUploading: boolean
  progress: number
  error: string | null
  reset: () => void
  previewUrl: string | null
}

/**
 * Hook for uploading videos to MinIO with thumbnail generation
 *
 * Flow:
 * 1. Validate video file (size, duration)
 * 2. Generate thumbnail from video
 * 3. Get presigned URLs for both video and thumbnail
 * 4. Upload both files to MinIO
 * 5. Return the URLs for use in API calls
 */
export function useVideoUpload(
  options: UseVideoUploadOptions = {}
): UseVideoUploadReturn {
  const {
    maxSizeMB = 50,
    maxDurationSeconds = 60,
    onProgress,
    onSuccess,
    onError
  } = options

  const { getToken } = useAuth()
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const reset = useCallback(() => {
    setIsUploading(false)
    setProgress(0)
    setError(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
  }, [previewUrl])

  const getVideoDuration = useCallback((file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src)
        resolve(Math.round(video.duration))
      }
      video.onerror = () => {
        URL.revokeObjectURL(video.src)
        reject(new Error('Failed to load video metadata'))
      }
      video.src = URL.createObjectURL(file)
    })
  }, [])

  const generateThumbnail = useCallback(
    (file: File): Promise<{ blob: Blob; dataUrl: string }> => {
      return new Promise((resolve, reject) => {
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.muted = true
        video.playsInline = true

        video.onloadeddata = () => {
          // Seek to 1 second or 10% of video, whichever is smaller
          video.currentTime = Math.min(1, video.duration * 0.1)
        }

        video.onseeked = () => {
          const canvas = document.createElement('canvas')
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')

          if (!ctx) {
            reject(new Error('Failed to create canvas context'))
            return
          }

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(video.src)
              if (blob) {
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
                resolve({ blob, dataUrl })
              } else {
                reject(new Error('Failed to generate thumbnail'))
              }
            },
            'image/jpeg',
            0.8
          )
        }

        video.onerror = () => {
          URL.revokeObjectURL(video.src)
          reject(new Error('Failed to load video for thumbnail'))
        }

        video.src = URL.createObjectURL(file)
      })
    },
    []
  )

  const uploadFile = useCallback(
    async (
      file: File | Blob,
      folder: string,
      filename: string,
      contentType: string,
      onUploadProgress?: (progress: number) => void
    ): Promise<{ publicUrl: string; key: string }> => {
      const token = await getToken()
      // Get presigned URL
      const presignedResponse = await axios.get<
        PresignedUrlResponse | EnvelopedPresignedUrlResponse
      >(
        `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/social/${folder === 'videos' ? 'upload-signature' : 'thumbnail-signature'}`,
        {
          params: { filename, contentType },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          withCredentials: true
        }
      )

      const payload =
        'data' in presignedResponse.data && presignedResponse.data.data
          ? presignedResponse.data.data
          : (presignedResponse.data as PresignedUrlResponse)
      const { uploadUrl, publicUrl, key } = payload

      // Upload file
      await axios.put(uploadUrl, file, {
        headers: { 'Content-Type': contentType },
        signal: abortControllerRef.current?.signal,
        onUploadProgress: (progressEvent: AxiosProgressEvent) => {
          if (progressEvent.total && onUploadProgress) {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            )
            onUploadProgress(percent)
          }
        }
      })

      return { publicUrl, key }
    },
    [getToken]
  )

  const uploadVideo = useCallback(
    async (file: File): Promise<VideoUploadResult | null> => {
      setIsUploading(true)
      setProgress(0)
      setError(null)
      abortControllerRef.current = new AbortController()

      try {
        // Validate file type
        if (!file.type.startsWith('video/')) {
          throw new Error('Please select a video file')
        }

        // Validate file size
        const fileSizeMB = file.size / (1024 * 1024)
        if (fileSizeMB > maxSizeMB) {
          throw new Error(`Video size must be less than ${maxSizeMB}MB`)
        }

        // Get video duration
        setProgress(5)
        const duration = await getVideoDuration(file)

        if (duration > maxDurationSeconds) {
          throw new Error(
            `Video duration must be less than ${maxDurationSeconds} seconds`
          )
        }

        // Generate thumbnail
        setProgress(10)
        const { blob: thumbnailBlob, dataUrl } = await generateThumbnail(file)
        setPreviewUrl(dataUrl)

        // Upload thumbnail (20% of progress)
        setProgress(15)
        const { publicUrl: thumbnailUrl } = await uploadFile(
          thumbnailBlob,
          'thumbnails',
          `${file.name.replace(/\.[^/.]+$/, '')}_thumb.jpg`,
          'image/jpeg',
          (p) => setProgress(15 + Math.round(p * 0.2))
        )

        // Upload video (65% of progress)
        const { publicUrl: videoUrl, key: storageKey } = await uploadFile(
          file,
          'videos',
          file.name,
          file.type,
          (p) => {
            const totalProgress = 35 + Math.round(p * 0.65)
            setProgress(totalProgress)
            onProgress?.(totalProgress)
          }
        )

        setProgress(100)

        const result: VideoUploadResult = {
          videoUrl,
          thumbnailUrl,
          storageKey,
          duration
        }

        onSuccess?.(result)
        return result
      } catch (err) {
        if (axios.isCancel(err)) {
          setError('Upload cancelled')
          return null
        }

        const errorMessage =
          err instanceof Error ? err.message : 'Upload failed'
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return null
      } finally {
        setIsUploading(false)
        abortControllerRef.current = null
      }
    },
    [
      maxSizeMB,
      maxDurationSeconds,
      getVideoDuration,
      generateThumbnail,
      uploadFile,
      onProgress,
      onSuccess,
      onError
    ]
  )

  return {
    uploadVideo,
    isUploading,
    progress,
    error,
    reset,
    previewUrl
  }
}
