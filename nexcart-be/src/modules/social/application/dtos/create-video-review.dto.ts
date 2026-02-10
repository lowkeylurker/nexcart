import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min
} from 'class-validator'

export class CreateVideoReviewDto {
  @ApiProperty({ description: 'Product ID being reviewed' })
  @IsInt()
  productId: number

  @ApiProperty({ description: 'Video URL from MinIO' })
  @IsUrl()
  @IsNotEmpty()
  videoUrl: string

  @ApiProperty({ description: 'Thumbnail URL from MinIO' })
  @IsUrl()
  @IsNotEmpty()
  thumbnailUrl: string

  @ApiProperty({ description: 'Storage key for deletion' })
  @IsString()
  @IsNotEmpty()
  storageKey: string

  @ApiProperty({ description: 'Video duration in seconds (max 60)' })
  @IsInt()
  @Min(1)
  @Max(60)
  duration: number

  @ApiPropertyOptional({ description: 'Caption (max 500 characters)' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string
}
