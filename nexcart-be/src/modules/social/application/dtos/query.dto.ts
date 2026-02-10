import { ApiPropertyOptional } from '@nestjs/swagger'
import { CommentTargetType } from '@prisma/client'
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min
} from 'class-validator'
import { Transform } from 'class-transformer'

export class GetVideoFeedQueryDto {
  @ApiPropertyOptional({
    description: 'Cursor for pagination (ISO date string)'
  })
  @IsOptional()
  @IsString()
  cursor?: string

  @ApiPropertyOptional({ description: 'Number of items per page', default: 10 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10

  @ApiPropertyOptional({
    description: 'Sort by',
    enum: ['newest', 'views'],
    default: 'newest'
  })
  @IsOptional()
  @IsIn(['newest', 'views'])
  sortBy?: 'newest' | 'views' = 'newest'
}

export class GetCommentsQueryDto {
  @ApiPropertyOptional({ enum: CommentTargetType, default: 'VIDEO' })
  @IsOptional()
  @IsEnum(CommentTargetType)
  targetType?: CommentTargetType = CommentTargetType.VIDEO

  @ApiPropertyOptional({
    description: 'Parent comment ID for fetching replies'
  })
  @IsOptional()
  @IsString()
  parentId?: string
}
