import { forwardRef, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { StorageController } from '~/common/controllers/storage.controller'
import { AllExceptionsFilter } from '~/common/filters/all-exceptions.filter'
import { RolesGuard } from '~/common/guards/roles.guard'
import { WsAuthGuard } from '~/common/guards/ws-auth.guard'
import { StorageService } from '~/common/providers/storage.service'
import { IamModule } from '~/modules/iam/iam.module'

@Module({
  imports: [ConfigModule, forwardRef(() => IamModule)],
  controllers: [StorageController],
  providers: [RolesGuard, WsAuthGuard, AllExceptionsFilter, StorageService],
  exports: [
    // Guards
    RolesGuard,
    WsAuthGuard,

    // Filters
    AllExceptionsFilter,

    // Services
    StorageService,

    // Re-export imported modules so their exports are available
    ConfigModule,
    forwardRef(() => IamModule)
  ]
})
export class CommonModule {}
