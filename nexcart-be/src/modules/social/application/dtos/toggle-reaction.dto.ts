import { ApiProperty } from '@nestjs/swagger'
import { ReactionTargetType } from '@prisma/client'
import { IsEnum, IsNotEmpty, IsString } from 'class-validator'

export class ToggleReactionDto {
  @ApiProperty({ description: 'Target ID (Video or Comment ID)' })
  @IsString()
  @IsNotEmpty()
  targetId: string

  @ApiProperty({ enum: ReactionTargetType, description: 'Target type' })
  @IsEnum(ReactionTargetType)
  targetType: ReactionTargetType
}
