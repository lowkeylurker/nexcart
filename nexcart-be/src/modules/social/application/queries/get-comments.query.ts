import { CommentTargetType } from '@prisma/client'

export class GetCommentsQuery {
  constructor(
    public readonly targetId: string,
    public readonly targetType: CommentTargetType,
    public readonly userId: string | null,
    public readonly parentId: string | null = null
  ) {}
}
