import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'

import { RolesGuard } from './common/guards/roles.guard'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import { ResponseInterceptor } from './common/interceptors/response.interceptor'
import { ParseQueryMiddleware } from './common/middlewares/parse-query.middleware'
import { envSchema } from './config/env.config'
import { AiModule } from './modules/ai/ai.module'
import { ChatModule } from './modules/chat/chat.module'
import { NotificationModule } from './modules/notification/notification.module'
import { RecommendationModule } from './modules/recommendation/recommendation.module'

import { CommonModule } from '~/common/common.module'
import { AllExceptionsFilter } from '~/common/filters/all-exceptions.filter'
import { ClerkAuthGuard } from '~/modules/iam/infrastructure/guards/clerk-auth.guard'
import { IamModule } from '~/modules/iam/iam.module'
import { CatalogModule } from '~/modules/catalog/catalog.module'
import { InventoryModule } from '~/modules/inventory/inventory.module'
import { PaymentModule } from '~/modules/payment/payment.module'
import { SalesModule } from '~/modules/sales/sales.module'
import { StoreModule } from '~/modules/store/store.module'
import { SocialModule } from '~/modules/social/social.module'
import { PromotionModule } from '~/modules/promotion/promotion.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (config) => envSchema.parse(config),
      isGlobal: true
    }),
    ScheduleModule.forRoot(), // cron job
    // Core modules
    CommonModule,
    IamModule,
    // Bounded Contexts
    CatalogModule,
    InventoryModule,
    StoreModule,
    SalesModule,
    PaymentModule,
    PromotionModule,
    SocialModule,
    NotificationModule,
    ChatModule,
    AiModule,
    RecommendationModule
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter
    },
    {
      provide: APP_GUARD,
      useClass: ClerkAuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor
    }
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ParseQueryMiddleware).forRoutes('*')
  }
}
