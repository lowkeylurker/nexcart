import { ReactionTargetType } from '@prisma/client'

export class ToggleReactionCommand {
  constructor(
    public readonly userId: string,
    public readonly targetId: string,
    public readonly targetType: ReactionTargetType
  ) {}
}
