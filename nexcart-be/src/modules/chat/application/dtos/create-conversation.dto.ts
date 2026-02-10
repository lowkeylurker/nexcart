import { IsInt, IsOptional, IsString } from 'class-validator'

export class CreateConversationDto {
  @IsInt()
  shopId: number

  @IsOptional()
  @IsString()
  contextProductId?: string

  @IsOptional()
  @IsString()
  contextOrderId?: string
}
