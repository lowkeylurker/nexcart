'use client'

import axios, { AxiosProgressEvent } from 'axios'
import { useCallback, useState } from 'react'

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

interface UseMinioUploadOptions {
  folder: string
  onProgress?: (progress: number) => void
  onSuccess?: (publicUrl: string, key: string) => void
  onError?: (error: Error) => void
}

interface UseMinioUploadReturn {
  uploadFile: (file: File) => Promise<string | null>
  isUploading: boolean
  progress: number
  error: string | null
  reset: () => void
}

/**
 * Hook for uploading files to MinIO via presigned URLs
 *
 * Flow:
 * 1. Call backend to get presigned URL
 * 2. Upload file directly to MinIO using the presigned URL
 * 3. Return the public URL for the uploaded file
 *
 * @example
 * const { uploadFile, isUploading, progress, error } = useMinioUpload({
 *   folder: 'products',
 *   onSuccess: (url) => console.log('Uploaded to:', url)
 * })
 *
 * const handleUpload = async (file: File) => {
 *   const publicUrl = await uploadFile(file)
 *   if (publicUrl) {
 *     // Use the public URL in your form
 *   }
 * }
 */
export function useMinioUpload(
  options: UseMinioUploadOptions
): UseMinioUploadReturn {
  const { folder, onProgress, onSuccess, onError } = options
  const { getToken } = useAuth()

  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const reset = useCallback(() => {
    setIsUploading(false)
    setProgress(0)
    setError(null)
  }, [])

  const uploadFile = useCallback(
    async (file: File): Promise<string | null> => {
      setIsUploading(true)
      setProgress(0)
      setError(null)

      try {
        const token = await getToken()

        // Step 1: Get presigned URL from backend
        const presignedResponse = await axios.post<
          PresignedUrlResponse | EnvelopedPresignedUrlResponse
        >(
          `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/storage/presigned-url`,
          {
            folder,
            filename: file.name,
            contentType: file.type
          },
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            withCredentials: true
          }
        )

        const payload =
          'data' in presignedResponse.data && presignedResponse.data.data
            ? presignedResponse.data.data
            : (presignedResponse.data as PresignedUrlResponse)
        const { uploadUrl, publicUrl, key } = payload

        // Step 2: Upload file directly to MinIO using presigned URL
        await axios.put(uploadUrl, file, {
          headers: {
            'Content-Type': file.type
          },
          onUploadProgress: (progressEvent: AxiosProgressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              )
              setProgress(percentCompleted)
              onProgress?.(percentCompleted)
            }
          }
        })

        setProgress(100)
        onSuccess?.(publicUrl, key)

        return publicUrl
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Upload failed'
        setError(errorMessage)
        onError?.(err instanceof Error ? err : new Error(errorMessage))
        return null
      } finally {
        setIsUploading(false)
      }
    },
    [folder, getToken, onProgress, onSuccess, onError]
  )

  return {
    uploadFile,
    isUploading,
    progress,
    error,
    reset
  }
}

/**
 * Hook for deleting files from MinIO
 */
export function useMinioDelete() {
  const { getToken } = useAuth()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const deleteFile = useCallback(
    async (key: string): Promise<boolean> => {
      setIsDeleting(true)
      setError(null)

      try {
        const token = await getToken()
        await axios.delete(
          `${envConfig.NEXT_PUBLIC_API_ENDPOINT}/storage/file`,
          {
            params: { key },
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            withCredentials: true
          }
        )
        return true
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Delete failed'
        setError(errorMessage)
        return false
      } finally {
        setIsDeleting(false)
      }
    },
    [getToken]
  )

  return {
    deleteFile,
    isDeleting,
    error
  }
}
