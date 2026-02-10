import { IsArray, IsInt, IsOptional, IsPositive, Max } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'

export class ForYouRecommendationsDto {
  @ApiProperty({
    description: 'Array of recently viewed product IDs (newest first)',
    example: [1, 2, 3],
    type: [Number]
  })
  @IsArray()
  @IsInt({ each: true })
  @Type(() => Number)
  recentIds: number[]

  @ApiPropertyOptional({
    description: 'Maximum number of recommendations to return',
    example: 8,
    default: 8
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Max(20)
  @Type(() => Number)
  limit?: number = 8
}
