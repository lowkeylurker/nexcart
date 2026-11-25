import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { Role as PrismaRole } from '@prisma/client'
import { IsEnum } from 'class-validator'

import { UpdateProfileRequestDto } from './dtos/requests/update-profile.request.dto'
import { UpdateSettingsRequestDto } from './dtos/requests/update-settings.request.dto'
import { BuyerProfileResponseDto } from './dtos/responses/buyer-profile.response.dto'
import { UserResponseDto } from './dtos/responses/user.response.dto'
import { ReadModelToResponseMapper } from './mappers/read-model-to-response.mapper'
import { GetUserProfileCommand } from '../user-application/dtos/commands/get-user-profile.command'
import { UpdateUserProfileCommand } from '../user-application/dtos/commands/update-user-profile.command'
import { UpdateUserSettingsCommand } from '../user-application/dtos/commands/update-user-settings.command'
import { UploadUserAvatarCommand } from '../user-application/dtos/commands/upload-user-avatar.command'
import { IUserApplicationService } from '../user-application/ports/user-application.service.port'

import { Role } from '~/common/constants/roles.enum'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { AuthenticatedUser } from '~/common/interfaces/authenticated-user.interface'
import { ControllerResponse } from '~/common/interfaces/controller-response.interface'
import { StorageService } from '~/common/providers/storage.service'
import { requireUserId } from '~/common/utils/auth-context.util'

class UpdateUserRoleDto {
  @IsEnum(PrismaRole)
  role: PrismaRole
}

@Controller('users')
export class UserController {
  constructor(
    @Inject('IUserApplicationService')
    private userAppService: IUserApplicationService,
    private readModelToResponseMapper: ReadModelToResponseMapper,
    private storageService: StorageService
  ) {}

  @Get()
  @Roles(Role.ADMIN)
  async listUsers(
    @Query('role') role?: PrismaRole,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const pageNum = Math.max(1, parseInt(page || '1', 10) || 1)
    const limitNum = Math.min(
      100,
      Math.max(1, parseInt(limit || '20', 10) || 20)
    )
    const { users, total } = await this.userAppService.listUsers({
      role: role && Object.values(PrismaRole).includes(role) ? role : undefined,
      search,
      page: pageNum,
      limit: limitNum
    })

    return {
      message: 'Users retrieved successfully',
      data: {
        users,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    }
  }

  @Patch(':id/role')
  @Roles(Role.ADMIN)
  async updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto
  ) {
    const updated = await this.userAppService.updateUserRole(id, dto.role)
    return {
      message: 'User role updated successfully',
      data: updated
    }
  }

  @Get('profile')
  @Roles(Role.BUYER, Role.ADMIN)
  async getProfile(
    @User() user: AuthenticatedUser
  ): Promise<ControllerResponse<BuyerProfileResponseDto>> {
    const command = new GetUserProfileCommand(requireUserId(user), user.role)
    const readModel = await this.userAppService.getUserProfile(command)
    const responseData =
      this.readModelToResponseMapper.mapBuyerProfile(readModel)

    return {
      message: 'User profile retrieved successfully',
      data: responseData
    }
  }

  @Put('profile')
  @Roles(Role.BUYER, Role.ADMIN)
  async updateProfile(
    @User() user: AuthenticatedUser,
    @Body() reqBody: UpdateProfileRequestDto
  ): Promise<ControllerResponse<UserResponseDto>> {
    const command = new UpdateUserProfileCommand(
      requireUserId(user),
      user.role,
      reqBody.name,
      reqBody.avatar,
      reqBody.default_buyer_address_id,
      reqBody.phone
    )

    const readModel = await this.userAppService.updateUserProfile(command)
    const responseData = this.readModelToResponseMapper.mapUser(readModel)

    return {
      message: 'User profile updated successfully',
      data: responseData
    }
  }

  @Post('upload-avatar')
  @Roles(Role.BUYER, Role.ADMIN)
  @UseInterceptors(FileFieldsInterceptor([{ name: 'avatar', maxCount: 1 }]))
  async uploadAvatar(
    @User() user: AuthenticatedUser,
    @UploadedFiles()
    files: {
      avatar?: Express.Multer.File[]
    }
  ): Promise<ControllerResponse<UserResponseDto>> {
    const file = files?.avatar?.[0]
    if (!file || !file.buffer) {
      throw new BadRequestException('Avatar file is required')
    }

    const avatarUrl = await this.storageService.uploadFile(
      'avatars',
      file.originalname || 'avatar.jpg',
      file.buffer,
      file.mimetype || 'image/jpeg'
    )

    const command = new UploadUserAvatarCommand(
      requireUserId(user),
      user.role,
      avatarUrl
    )

    const readModel = await this.userAppService.uploadUserAvatar(command)
    const responseData = this.readModelToResponseMapper.mapUser(readModel)

    return {
      message: 'Avatar uploaded successfully',
      data: responseData
    }
  }

  @Patch('profile/settings')
  @Roles(Role.BUYER, Role.ADMIN)
  async updateSettings(
    @User() user: AuthenticatedUser,
    @Body() reqBody: UpdateSettingsRequestDto
  ): Promise<ControllerResponse<{ notification_preferences: object }>> {
    const command = new UpdateUserSettingsCommand(requireUserId(user), {
      email: reqBody.notification_preferences?.email as boolean,
      push: reqBody.notification_preferences?.push as boolean,
      promotional: reqBody.notification_preferences?.promotional as boolean
    })

    const notificationPreferences =
      await this.userAppService.updateUserSettings(command)

    return {
      message: 'Settings updated successfully',
      data: { notification_preferences: notificationPreferences }
    }
  }
}
