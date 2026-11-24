import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post
} from '@nestjs/common'
import { QueryBus } from '@nestjs/cqrs'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

import { GetUserNotificationsQuery } from './application/queries/get-user-notifications.query'
import { CreateNotificationDto } from './dtos/requests/create-notification.dto'
import { NotificationService } from './notification.service'

import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { requireUserId } from '~/common/utils/auth-context.util'

@ApiTags('Notifications')
@ApiBearerAuth('BearerAuth')
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly queryBus: QueryBus
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all notifications for current user' })
  async findAll(@User() user: AuthenticatedUser) {
    const notifications = await this.queryBus.execute(
      new GetUserNotificationsQuery(requireUserId(user))
    )
    return { message: 'success', data: notifications }
  }

  @Post()
  @ApiOperation({ summary: 'Enqueue a new notification' })
  async enqueue(
    @Body() createDto: CreateNotificationDto,
    @User() user: AuthenticatedUser
  ) {
    const job = await this.notificationService.enqueueNotification({
      ...createDto,
      userId: requireUserId(user)
    })
    return { message: 'enqueued', jobId: job.id }
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@Param('id') id: string, @User() user: AuthenticatedUser) {
    await this.notificationService.markAsRead(id, requireUserId(user))
    return { message: 'success' }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  async delete(@Param('id') id: string, @User() user: AuthenticatedUser) {
    await this.notificationService.delete(id, requireUserId(user))
    return { message: 'success' }
  }
}
