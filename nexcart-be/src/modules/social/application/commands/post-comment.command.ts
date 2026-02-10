import { CommentTargetType } from '@prisma/client'

export class PostCommentCommand {
  constructor(
    public readonly userId: string,
    public readonly targetId: string,
    public readonly targetType: CommentTargetType,
    public readonly content: string,
    public readonly parentId: string | null = null
  ) {}
}
