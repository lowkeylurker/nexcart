import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { v4 as uuidv4 } from 'uuid'

import { EnvConfig } from '~/config/env.config'

export interface PresignedUrlResponse {
  uploadUrl: string
  publicUrl: string
  key: string
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private readonly s3Client: S3Client
  private readonly bucket: string
  private readonly endpoint: string

  constructor(private configService: ConfigService<EnvConfig>) {
    this.endpoint = this.configService.get('MINIO_ENDPOINT', { infer: true })!
    const accessKey = this.configService.get('MINIO_ACCESS_KEY', {
      infer: true
    })
    const secretKey = this.configService.get('MINIO_SECRET_KEY', {
      infer: true
    })
    this.bucket =
      this.configService.get('MINIO_BUCKET', { infer: true }) ||
      'nexcart-public'

    this.s3Client = new S3Client({
      endpoint: this.endpoint,
      region: 'us-east-1', // MinIO requires a region but ignores it
      credentials: {
        accessKeyId: accessKey!,
        secretAccessKey: secretKey!
      },
      forcePathStyle: true // Required for MinIO
    })

    this.logger.log(
      `StorageService initialized with endpoint: ${this.endpoint}`
    )
  }

  /**
   * Generate a presigned URL for uploading a file
   * @param folder - The folder/prefix for the file (e.g., 'products', 'avatars')
   * @param filename - Original filename
   * @param contentType - MIME type of the file
   * @returns PresignedUrlResponse with upload URL and public URL
   */
  async getPresignedUrl(
    folder: string,
    filename: string,
    contentType: string
  ): Promise<PresignedUrlResponse> {
    // Generate unique key to prevent collisions
    const uniqueId = uuidv4()
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_')
    const key = `${folder}/${uniqueId}-${sanitizedFilename}`

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType
    })

    // Generate presigned URL with 5 minutes expiration
    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: 300 // 5 minutes
    })

    // Construct the public URL for accessing the file after upload
    const publicUrl = `${this.endpoint}/${this.bucket}/${key}`

    this.logger.debug(`Generated presigned URL for key: ${key}`)

    return {
      uploadUrl,
      publicUrl,
      key
    }
  }

  /**
   * Upload a file buffer directly to MinIO and return its public URL
   */
  async uploadFile(
    folder: string,
    filename: string,
    buffer: Buffer,
    contentType: string
  ): Promise<string> {
    const uniqueId = uuidv4()
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_')
    const key = `${folder}/${uniqueId}-${sanitizedFilename}`

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType
    })

    await this.s3Client.send(command)
    this.logger.debug(`Uploaded file with key: ${key}`)

    return `${this.endpoint}/${this.bucket}/${key}`
  }

  /**
   * Delete a file from storage
   * @param key - The full key/path of the file to delete
   */
  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key
    })

    await this.s3Client.send(command)
    this.logger.debug(`Deleted file with key: ${key}`)
  }

  /**
   * Extract the key from a public URL
   * @param publicUrl - The full public URL of the file
   * @returns The key/path portion of the URL
   */
  extractKeyFromUrl(publicUrl: string): string | null {
    try {
      const url = new URL(publicUrl)
      // Remove the bucket prefix from the pathname
      const pathname = url.pathname
      const bucketPrefix = `/${this.bucket}/`
      if (pathname.startsWith(bucketPrefix)) {
        return pathname.slice(bucketPrefix.length)
      }
      return pathname.slice(1) // Remove leading slash
    } catch {
      this.logger.warn(`Failed to extract key from URL: ${publicUrl}`)
      return null
    }
  }
}
