import { QueryBus } from '@nestjs/cqrs'
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

import { NotificationService } from './notification.service'
import { CreateNotificationDto } from './dtos/requests/create-notification.dto'
import { GetUserNotificationsQuery } from './application/queries/get-user-notifications.query'

import { User } from '~/common/decorators/user.decorator'
import { JwtPayload } from '~/common/interfaces/jwt-payload.interface'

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
  async findAll(@User() user: JwtPayload) {
    const notifications = await this.queryBus.execute(
      new GetUserNotificationsQuery(user.sub)
    )
    return { message: 'success', data: notifications }
  }

  @Post()
  @ApiOperation({ summary: 'Enqueue a new notification' })
  async enqueue(
    @Body() createDto: CreateNotificationDto,
    @User() user: JwtPayload
  ) {
    const job = await this.notificationService.enqueueNotification({
      ...createDto,
      userId: user.sub
    })
    return { message: 'enqueued', jobId: job.id }
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@Param('id') id: string, @User() user: JwtPayload) {
    await this.notificationService.markAsRead(id, user.sub)
    return { message: 'success' }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  async delete(@Param('id') id: string, @User() user: JwtPayload) {
    await this.notificationService.delete(id, user.sub)
    return { message: 'success' }
  }
}
