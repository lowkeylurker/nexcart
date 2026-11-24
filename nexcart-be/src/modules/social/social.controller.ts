import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { CommandBus, QueryBus } from '@nestjs/cqrs'
import { ApiOperation, ApiTags } from '@nestjs/swagger'

import { CreateVideoReviewCommand } from './application/commands/create-video-review.command'
import { PostCommentCommand } from './application/commands/post-comment.command'
import { ToggleReactionCommand } from './application/commands/toggle-reaction.command'
import { CreateVideoReviewDto } from './application/dtos/create-video-review.dto'
import { PostCommentDto } from './application/dtos/post-comment.dto'
import {
  GetCommentsQueryDto,
  GetVideoFeedQueryDto
} from './application/dtos/query.dto'
import { ToggleReactionDto } from './application/dtos/toggle-reaction.dto'
import { GetCommentsQuery } from './application/queries/get-comments.query'
import { GetVideoFeedQuery } from './application/queries/get-video-feed.query'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { StorageService } from '~/common/providers/storage.service'
import { requireClerkId } from '~/common/utils/auth-context.util'
import { Public } from '~/modules/iam/infrastructure/decorators/public.decorator'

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
  @ApiOperation({ summary: 'Get presigned URL for video upload' })
  async getUploadSignature(
    @Query('filename') filename: string,
    @Query('contentType') contentType: string
  ) {
    return this.storageService.getPresignedUrl('videos', filename, contentType)
  }

  @Get('thumbnail-signature')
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
  @ApiOperation({ summary: 'Create a video review' })
  async createVideoReview(
    @Body() dto: CreateVideoReviewDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new CreateVideoReviewCommand(
      requireClerkId(user),
      dto.productId,
      dto.videoUrl,
      dto.thumbnailUrl,
      dto.storageKey,
      dto.duration,
      dto.caption ?? null
    )
    return this.commandBus.execute(command)
  }

  @Public()
  @Get('feed')
  @ApiOperation({ summary: 'Get video feed with infinite scroll' })
  async getVideoFeed(
    @Query() queryDto: GetVideoFeedQueryDto,
    @User() user?: AuthenticatedUser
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

  @Public()
  @Get('comments/:targetId')
  @ApiOperation({ summary: 'Get comments for a video or product' })
  async getComments(
    @Param('targetId') targetId: string,
    @Query() queryDto: GetCommentsQueryDto,
    @User() user?: AuthenticatedUser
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
  @ApiOperation({ summary: 'Post a comment' })
  async postComment(
    @Body() dto: PostCommentDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new PostCommentCommand(
      requireClerkId(user),
      dto.targetId,
      dto.targetType,
      dto.content,
      dto.parentId ?? null
    )
    return this.commandBus.execute(command)
  }

  // ==================== Reactions ====================

  @Post('react')
  @ApiOperation({ summary: 'Toggle like reaction' })
  async toggleReaction(
    @Body() dto: ToggleReactionDto,
    @User() user: AuthenticatedUser
  ) {
    const command = new ToggleReactionCommand(
      requireClerkId(user),
      dto.targetId,
      dto.targetType
    )
    return this.commandBus.execute(command)
  }
}
