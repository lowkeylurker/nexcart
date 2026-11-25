import { forwardRef, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { PrismaModule } from 'prisma/prisma.module'

import { AddressController } from './address.controller'
import { AddressService } from './address.service'
import { ClerkAuthGuard } from './infrastructure/guards/clerk-auth.guard'
import { ClerkIdentityService } from './infrastructure/services/clerk-identity.service'
import { ClerkWebhookController } from './infrastructure/webhook.controller'
import { UserEntityToReadModelMapper } from './user-application/dtos/mappers/user-entity-to-read-model.mapper'
import { UserApplicationService } from './user-application/user-application.service'
import { ReadModelToResponseMapper } from './user-controller/mappers/read-model-to-response.mapper'
import { UserController } from './user-controller/user.controller'
import { UserDomainService } from './user-domain/services/user-domain.service'
import { BuyerAddressRepository } from './user-infrastructure/repositories/buyer-address.repository'
import { BuyerRepository } from './user-infrastructure/repositories/buyer.repository'
import { UserRepository } from './user-infrastructure/repositories/user.repository'
import { UserSyncService } from './user-sync.service'

import { CommonModule } from '~/common/common.module'

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    EventEmitterModule.forRoot(),
    forwardRef(() => CommonModule)
  ],
  controllers: [ClerkWebhookController, UserController, AddressController],
  providers: [
    ClerkIdentityService,
    ClerkAuthGuard,
    AddressService,
    UserSyncService,
    UserDomainService,
    UserApplicationService,
    UserEntityToReadModelMapper,
    UserRepository,
    BuyerRepository,
    BuyerAddressRepository,
    ReadModelToResponseMapper,
    {
      provide: 'IUserApplicationService',
      useClass: UserApplicationService
    },
    {
      provide: 'IUserRepository',
      useClass: UserRepository
    },
    {
      provide: 'IBuyerRepository',
      useClass: BuyerRepository
    },
    {
      provide: 'IBuyerAddressRepository',
      useClass: BuyerAddressRepository
    }
  ],
  exports: [
    ClerkIdentityService,
    ClerkAuthGuard,
    'IUserApplicationService',
    'IUserRepository',
    'IBuyerRepository',
    'IBuyerAddressRepository',
    UserRepository,
    BuyerRepository,
    BuyerAddressRepository
  ]
})
export class IamModule {}
