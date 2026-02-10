import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { NotificationType } from '@prisma/client'
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID
} from 'class-validator'

export class CreateNotificationDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  userId: string

  @ApiProperty({
    enum: NotificationType,
    example: NotificationType.ORDER_UPDATE
  })
  @IsEnum(NotificationType)
  type: NotificationType

  @ApiProperty({ example: 'Order Shipped' })
  @IsString()
  @IsNotEmpty()
  title: string

  @ApiProperty({ example: 'Your order #12345 has been shipped' })
  @IsString()
  @IsNotEmpty()
  message: string

  @ApiPropertyOptional({ example: { orderId: '12345' } })
  @IsOptional()
  data?: Record<string, unknown>
}
