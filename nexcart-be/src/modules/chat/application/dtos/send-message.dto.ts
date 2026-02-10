import { Prisma } from '@prisma/client'
import { IsEnum, IsOptional, IsString } from 'class-validator'

export enum MessageTypeDto {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  PRODUCT_CARD = 'PRODUCT_CARD'
}

export class SendMessageDto {
  @IsString()
  content: string

  @IsEnum(MessageTypeDto)
  @IsOptional()
  type?: MessageTypeDto = MessageTypeDto.TEXT

  @IsOptional()
  metadata?: Prisma.InputJsonValue
}
