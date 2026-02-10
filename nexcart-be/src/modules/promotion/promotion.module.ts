import { Module } from '@nestjs/common'
import { CqrsModule } from '@nestjs/cqrs'
import { PrismaModule } from 'prisma/prisma.module'

/**
 * Promotion Module
 *
 * This module handles all promotion and coupon-related functionality:
 * - Coupons (percentage, fixed, free shipping, product-specific, etc.)
 * - Discount campaigns
 * - Promotional rules and validation
 *
 * Domain Aggregates:
 * - Coupon (existing in schema)
 * - Campaign (future)
 *
 * Future Features:
 * - Flash sales
 * - Bundle deals
 * - Loyalty points
 */

const CommandHandlers: any[] = []
const QueryHandlers: any[] = []
const EventHandlers: any[] = []

@Module({
  imports: [CqrsModule, PrismaModule],
  controllers: [],
  providers: [...CommandHandlers, ...QueryHandlers, ...EventHandlers],
  exports: []
})
export class PromotionModule {}
