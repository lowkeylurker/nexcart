import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { CommentTargetType } from '@prisma/client'
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength
} from 'class-validator'

export class PostCommentDto {
  @ApiProperty({ description: 'Target ID (Video or Product ID)' })
  @IsString()
  @IsNotEmpty()
  targetId: string

  @ApiProperty({ enum: CommentTargetType, description: 'Target type' })
  @IsEnum(CommentTargetType)
  targetType: CommentTargetType

  @ApiProperty({ description: 'Comment content (max 1000 characters)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content: string

  @ApiPropertyOptional({ description: 'Parent comment ID for replies' })
  @IsOptional()
  @IsUUID()
  parentId?: string
}
