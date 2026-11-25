import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query
} from '@nestjs/common'
import { Type } from 'class-transformer'
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

import { ReviewService } from './review.service'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireUserId } from '~/common/utils/auth-context.util'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

class CreateReviewRequestDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productVariantId?: number

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number

  @IsOptional()
  @IsString()
  content?: string
}

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Public()
  @Get(':productId')
  async listReviews(
    @Param('productId', ParseIntPipe) productId: number,
    @Query('page') page?: string,
    @Query('per') per?: string
  ) {
    const parsedPage = page ? parseInt(page, 10) || 1 : 1
    const parsedPer = per ? parseInt(per, 10) || 6 : 6
    return this.reviewService.listProductReviews(
      productId,
      parsedPage,
      parsedPer
    )
  }

  @Post('create')
  @Roles(Role.BUYER, Role.ADMIN)
  async createReview(
    @User() user: AuthenticatedUser,
    @Body() dto: CreateReviewRequestDto
  ) {
    return this.reviewService.createReview({
      userId: requireUserId(user),
      buyerId: user.buyerId ?? null,
      productId: dto.productId,
      productVariantId: dto.productVariantId,
      rating: dto.rating,
      content: dto.content
    })
  }
}
