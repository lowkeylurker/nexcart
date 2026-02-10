import { BadRequestException } from '@nestjs/common'
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs'
import { PrismaService } from 'prisma/prisma.service'

import { ToggleReactionCommand } from './toggle-reaction.command'

@CommandHandler(ToggleReactionCommand)
export class ToggleReactionHandler
  implements ICommandHandler<ToggleReactionCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: ToggleReactionCommand) {
    const { userId, targetId, targetType } = command

    // Get user internal ID from clerkId
    const user = await this.prisma.user.findUnique({
      where: { clerkId: userId }
    })

    if (!user) {
      throw new BadRequestException('User not found')
    }

    // Check if reaction exists
    const existingReaction = await this.prisma.reaction.findUnique({
      where: {
        userId_targetId_targetType: {
          userId: user.id,
          targetId,
          targetType
        }
      }
    })

    if (existingReaction) {
      // Remove reaction (unlike)
      await this.prisma.reaction.delete({
        where: {
          userId_targetId_targetType: {
            userId: user.id,
            targetId,
            targetType
          }
        }
      })

      return { liked: false }
    } else {
      // Add reaction (like)
      await this.prisma.reaction.create({
        data: {
          userId: user.id,
          targetId,
          targetType,
          type: 'LIKE'
        }
      })

      return { liked: true }
    }
  }
}
