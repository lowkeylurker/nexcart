import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { CreateVideoReviewHandler } from './application/commands/create-video-review.handler'
import { PostCommentHandler } from './application/commands/post-comment.handler'
import { ToggleReactionHandler } from './application/commands/toggle-reaction.handler'
import { GetVideoFeedHandler } from './application/queries/get-video-feed.handler'
import { GetCommentsHandler } from './application/queries/get-comments.handler'
import { SocialController } from './social.controller'

import { CommonModule } from '~/common/common.module'
import { IamModule } from '~/modules/iam/iam.module'

const CommandHandlers = [
  CreateVideoReviewHandler,
  PostCommentHandler,
  ToggleReactionHandler
]

const QueryHandlers = [GetVideoFeedHandler, GetCommentsHandler]

@Module({
  imports: [CqrsModule, IamModule, CommonModule],
  controllers: [SocialController],
  providers: [PrismaService, ...CommandHandlers, ...QueryHandlers]
})
export class SocialModule {}
