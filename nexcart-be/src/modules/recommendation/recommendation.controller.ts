import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query
} from '@nestjs/common'
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger'

import { ForYouRecommendationsDto } from './application/dtos/for-you-recommendations.dto'
import { RecommendationService } from './application/recommendation.service'

import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

@Public()
@ApiTags('Recommendations')
@Controller('recommendations')
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  /**
   * GET /recommendations/similar/:productId
   * Get similar products for a given product ID
   */
  @Get('similar/:productId')
  @ApiOperation({
    summary: 'Get similar products',
    description:
      'Returns products similar to the given product using vector similarity search'
  })
  @ApiParam({
    name: 'productId',
    type: Number,
    description: 'The product ID to find similar products for'
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Maximum number of results (default: 8, max: 20)'
  })
  @ApiResponse({
    status: 200,
    description: 'List of similar products'
  })
  async getSimilarProducts(
    @Param('productId', ParseIntPipe) productId: number,
    @Query('limit') limit?: string
  ) {
    const parsedLimit = limit ? Math.min(parseInt(limit, 10), 20) : 8

    const products = await this.recommendationService.getSimilarProducts(
      productId,
      parsedLimit
    )

    return {
      success: true,
      data: products,
      meta: {
        sourceProductId: productId,
        count: products.length
      }
    }
  }

  /**
   * POST /recommendations/for-you
   * Get personalized recommendations based on browsing history
   */
  @Post('for-you')
  @ApiOperation({
    summary: 'Get personalized recommendations',
    description:
      'Returns personalized product recommendations based on user browsing history'
  })
  @ApiResponse({
    status: 200,
    description: 'List of recommended products'
  })
  async getForYouRecommendations(@Body() dto: ForYouRecommendationsDto) {
    const products = await this.recommendationService.getForYouRecommendations(
      dto.recentIds,
      dto.limit
    )

    return {
      success: true,
      data: products,
      meta: {
        basedOnHistory: dto.recentIds.length > 0,
        historyCount: dto.recentIds.length,
        count: products.length
      }
    }
  }

  /**
   * GET /recommendations/best-sellers
   * Get best-selling products (fallback for new users)
   */
  @Get('best-sellers')
  @ApiOperation({
    summary: 'Get best-selling products',
    description:
      'Returns best-selling products, useful for new users without history'
  })
  @ApiQuery({
    name: 'limit',
    type: Number,
    required: false,
    description: 'Maximum number of results (default: 8, max: 20)'
  })
  @ApiResponse({
    status: 200,
    description: 'List of best-selling products'
  })
  async getBestSellers(@Query('limit') limit?: string) {
    const parsedLimit = limit ? Math.min(parseInt(limit, 10), 20) : 8
    const products =
      await this.recommendationService.getBestSellers(parsedLimit)

    return {
      success: true,
      data: products,
      meta: {
        count: products.length
      }
    }
  }
}
