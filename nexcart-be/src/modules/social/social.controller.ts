import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards
} from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'
import { ApiOperation, ApiTags } from '@nestjs/swagger'

import { CreateVideoReviewCommand } from './application/commands/create-video-review.command'
import { PostCommentCommand } from './application/commands/post-comment.command'
import { ToggleReactionCommand } from './application/commands/toggle-reaction.command'
import { CreateVideoReviewDto } from './application/dtos/create-video-review.dto'
import { PostCommentDto } from './application/dtos/post-comment.dto'
import { ToggleReactionDto } from './application/dtos/toggle-reaction.dto'
import {
  GetCommentsQueryDto,
  GetVideoFeedQueryDto
} from './application/dtos/query.dto'
import { GetVideoFeedQuery } from './application/queries/get-video-feed.query'
import { GetCommentsQuery } from './application/queries/get-comments.query'

import { User } from '~/common/decorators/user.decorator'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'
import { StorageService } from '~/common/providers/storage.service'

interface JwtPayload {
  clerkId: string
  email: string
  role: string
}

@ApiTags('Social')
@Controller('social')
export class SocialController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly storageService: StorageService
  ) {}

  // ==================== Upload Signature ====================

  @Get('upload-signature')
  @UseGuards(ClerkAuthGuard)
  @ApiOperation({ summary: 'Get presigned URL for video upload' })
  async getUploadSignature(
    @Query('filename') filename: string,
    @Query('contentType') contentType: string
  ) {
    return this.storageService.getPresignedUrl('videos', filename, contentType)
  }

  @Get('thumbnail-signature')
  @UseGuards(ClerkAuthGuard)
  @ApiOperation({ summary: 'Get presigned URL for thumbnail upload' })
  async getThumbnailSignature(
    @Query('filename') filename: string,
    @Query('contentType') contentType: string
  ) {
    return this.storageService.getPresignedUrl(
      'thumbnails',
      filename,
      contentType
    )
  }

  // ==================== Video Reviews ====================

  @Post('videos')
  @UseGuards(ClerkAuthGuard)
  @ApiOperation({ summary: 'Create a video review' })
  async createVideoReview(
    @Body() dto: CreateVideoReviewDto,
    @User() user: JwtPayload
  ) {
    const command = new CreateVideoReviewCommand(
      user.clerkId,
      dto.productId,
      dto.videoUrl,
      dto.thumbnailUrl,
      dto.storageKey,
      dto.duration,
      dto.caption ?? null
    )
    return this.commandBus.execute(command)
  }

  @Get('feed')
  @ApiOperation({ summary: 'Get video feed with infinite scroll' })
  async getVideoFeed(
    @Query() queryDto: GetVideoFeedQueryDto,
    @User() user?: JwtPayload
  ) {
    const query = new GetVideoFeedQuery(
      queryDto.cursor ?? null,
      queryDto.limit ?? 10,
      queryDto.sortBy ?? 'newest',
      user?.clerkId ?? null
    )
    return this.queryBus.execute(query)
  }

  // ==================== Comments ====================

  @Get('comments/:targetId')
  @ApiOperation({ summary: 'Get comments for a video or product' })
  async getComments(
    @Param('targetId') targetId: string,
    @Query() queryDto: GetCommentsQueryDto,
    @User() user?: JwtPayload
  ) {
    const query = new GetCommentsQuery(
      targetId,
      queryDto.targetType ?? 'VIDEO',
      user?.clerkId ?? null,
      queryDto.parentId ?? null
    )
    return this.queryBus.execute(query)
  }

  @Post('comments')
  @UseGuards(ClerkAuthGuard)
  @ApiOperation({ summary: 'Post a comment' })
  async postComment(@Body() dto: PostCommentDto, @User() user: JwtPayload) {
    const command = new PostCommentCommand(
      user.clerkId,
      dto.targetId,
      dto.targetType,
      dto.content,
      dto.parentId ?? null
    )
    return this.commandBus.execute(command)
  }

  // ==================== Reactions ====================

  @Post('react')
  @UseGuards(ClerkAuthGuard)
  @ApiOperation({ summary: 'Toggle like reaction' })
  async toggleReaction(
    @Body() dto: ToggleReactionDto,
    @User() user: JwtPayload
  ) {
    const command = new ToggleReactionCommand(
      user.clerkId,
      dto.targetId,
      dto.targetType
    )
    return this.commandBus.execute(command)
  }
}
