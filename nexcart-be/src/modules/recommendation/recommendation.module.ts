import { Module } from '@nestjs/common'
import { PrismaService } from 'prisma/prisma.service'

import { RecommendationService } from './application/recommendation.service'
import { RecommendationRepository } from './infrastructure/recommendation.repository'
import { RecommendationController } from './recommendation.controller'

@Module({
  controllers: [RecommendationController],
  providers: [PrismaService, RecommendationRepository, RecommendationService],
  exports: [RecommendationService]
})
export class RecommendationModule {}
