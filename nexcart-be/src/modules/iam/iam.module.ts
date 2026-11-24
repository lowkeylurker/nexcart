import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CqrsModule } from '@nestjs/cqrs'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { PrismaModule } from 'prisma/prisma.module'

import { AddressController } from './address.controller'
import { CreateAddressHandler } from './application/commands/create-address.handler'
import { SyncUserHandler } from './application/commands/sync-user.handler'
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
import { SellerRepository } from './user-infrastructure/repositories/seller.repository'
import { UserRepository } from './user-infrastructure/repositories/user.repository'

const CommandHandlers = [SyncUserHandler, CreateAddressHandler]

@Module({
  imports: [
    CqrsModule,
    ConfigModule,
    PrismaModule,
    EventEmitterModule.forRoot()
  ],
  controllers: [ClerkWebhookController, UserController, AddressController],
  providers: [
    ClerkIdentityService,
    ClerkAuthGuard,
    ...CommandHandlers,
    // Domain
    UserDomainService,
    // Application
    UserApplicationService,
    UserEntityToReadModelMapper,
    // Infrastructure
    UserRepository,
    BuyerRepository,
    SellerRepository,
    BuyerAddressRepository,
    // UI
    ReadModelToResponseMapper,
    // Export as interface tokens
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
      provide: 'ISellerRepository',
      useClass: SellerRepository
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
    'ISellerRepository',
    'IBuyerAddressRepository',
    UserRepository,
    BuyerRepository,
    SellerRepository,
    BuyerAddressRepository
  ]
})
export class IamModule {}
