import { Controller, Delete, Get, Param, Patch } from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'

import { NotificationService } from './notification.service'
import { GetUserNotificationsQuery } from './application/queries/get-user-notifications.query'

import { User } from '~/common/decorators/user.decorator'
import { JwtPayload } from '~/common/interfaces/jwt-payload.interface'

@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly queryBus: QueryBus
  ) {}

  @Get()
  async findAll(@User() user: JwtPayload) {
    const userId = user.sub
    const notifications = await this.queryBus.execute(
      new GetUserNotificationsQuery(userId)
    )
    return { message: 'success', data: notifications }
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @User() user: JwtPayload) {
    await this.notificationService.markAsRead(id, user.sub)
    return { message: 'success' }
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @User() user: JwtPayload) {
    await this.notificationService.delete(id, user.sub)
    return { message: 'success' }
  }
}
