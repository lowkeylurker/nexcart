import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, Matches } from 'class-validator'

export class PresignedUrlDto {
  @ApiProperty({
    description: 'Folder/prefix for the file (e.g., products, avatars, posts)',
    example: 'products'
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9-_]+$/, {
    message:
      'Folder can only contain letters, numbers, hyphens, and underscores'
  })
  folder: string

  @ApiProperty({
    description: 'Original filename',
    example: 'product-image.jpg'
  })
  @IsString()
  @IsNotEmpty()
  filename: string

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'image/jpeg'
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(image|video|application)\/.+$/, {
    message:
      'Content type must be a valid MIME type (image/*, video/*, application/*)'
  })
  contentType: string
}

export class PresignedUrlResponseDto {
  @ApiProperty({
    description: 'Presigned URL for uploading the file directly to MinIO',
    example:
      'http://localhost:9000/nexcart-public/products/uuid-filename.jpg?X-Amz-...'
  })
  uploadUrl: string

  @ApiProperty({
    description: 'Public URL to access the file after upload',
    example: 'http://localhost:9000/nexcart-public/products/uuid-filename.jpg'
  })
  publicUrl: string

  @ApiProperty({
    description: 'The unique key/path of the file in storage',
    example: 'products/uuid-filename.jpg'
  })
  key: string
}

export class DeleteFileDto {
  @ApiProperty({
    description: 'The key/path of the file to delete',
    example: 'products/uuid-filename.jpg'
  })
  @IsString()
  @IsNotEmpty()
  key: string
}
