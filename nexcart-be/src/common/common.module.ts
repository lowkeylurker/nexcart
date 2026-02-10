import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { AllExceptionsFilter } from '~/common/filters/all-exceptions.filter'
import { AuthGuard } from '~/common/guards/auth.guard'
import { RolesGuard } from '~/common/guards/roles.guard'
import { StorageService } from '~/common/providers/storage.service'
import { StorageController } from '~/common/controllers/storage.controller'
import { IamModule } from '~/modules/iam/iam.module'

@Module({
  imports: [ConfigModule, IamModule],
  controllers: [StorageController],
  providers: [AuthGuard, RolesGuard, AllExceptionsFilter, StorageService],
  exports: [
    // Guards
    AuthGuard,
    RolesGuard,

    // Filters
    AllExceptionsFilter,

    // Services
    StorageService,

    // Re-export imported modules so their exports are available
    ConfigModule,
    IamModule
  ]
})
export class CommonModule {}
