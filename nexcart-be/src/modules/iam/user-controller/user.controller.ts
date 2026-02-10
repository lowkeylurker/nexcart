import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'

import { UpdateProfileRequestDto } from './dtos/requests/update-profile.request.dto'
import { UpdateSettingsRequestDto } from './dtos/requests/update-settings.request.dto'
import { BuyerProfileResponseDto } from './dtos/responses/buyer-profile.response.dto'
import { SellerProfileResponseDto } from './dtos/responses/seller-profile.response.dto'
import { UserResponseDto } from './dtos/responses/user.response.dto'
import { ReadModelToResponseMapper } from './mappers/read-model-to-response.mapper'
import { GetUserProfileCommand } from '../user-application/dtos/commands/get-user-profile.command'
import { UpdateUserProfileCommand } from '../user-application/dtos/commands/update-user-profile.command'
import { UpdateUserSettingsCommand } from '../user-application/dtos/commands/update-user-settings.command'
import { UploadUserAvatarCommand } from '../user-application/dtos/commands/upload-user-avatar.command'
import { IUserApplicationService } from '../user-application/ports/user-application.service.port'

import { Role } from '~/common/constants/roles.enum'
import { PublicRoute } from '~/common/decorators/public-route.decorator'
import { Roles } from '~/common/decorators/roles.decorator'
import { User } from '~/common/decorators/user.decorator'
import { ControllerResponse } from '~/common/interfaces/controller-response.interface'
import { JwtPayload } from '~/common/interfaces/jwt-payload.interface'

@Controller('users')
export class UserController {
  constructor(
    @Inject('IUserApplicationService')
    private userAppService: IUserApplicationService,
    private readModelToResponseMapper: ReadModelToResponseMapper
  ) {}

  @Get('profile')
  @Roles(Role.BUYER, Role.SELLER)
  async getProfile(
    @User() user: JwtPayload
  ): Promise<
    ControllerResponse<BuyerProfileResponseDto | SellerProfileResponseDto>
  > {
    const command = new GetUserProfileCommand(user.sub, user.role)
    const readModel = await this.userAppService.getUserProfile(command)

    let responseData: BuyerProfileResponseDto | SellerProfileResponseDto
    if ('defaultAddress' in readModel) {
      responseData = this.readModelToResponseMapper.mapBuyerProfile(readModel)
    } else {
      responseData = this.readModelToResponseMapper.mapSellerProfile(readModel)
    }

    return {
      message: 'User profile retrieved successfully',
      data: responseData
    }
  }

  @Get('seller/:seller_id')
  @PublicRoute()
  async getPublicSellerProfile(
    @Param('seller_id') sellerId: string
  ): Promise<ControllerResponse<SellerProfileResponseDto>> {
    const readModel = await this.userAppService.getPublicSellerProfile(sellerId)
    const responseData =
      this.readModelToResponseMapper.mapSellerProfile(readModel)

    return {
      message: 'Seller profile retrieved successfully',
      data: responseData
    }
  }

  @Put('profile')
  @Roles(Role.BUYER, Role.SELLER)
  async updateProfile(
    @User() user: JwtPayload,
    @Body() reqBody: UpdateProfileRequestDto
  ): Promise<ControllerResponse<UserResponseDto>> {
    const command = new UpdateUserProfileCommand(
      user.sub,
      user.role,
      reqBody.name,
      reqBody.avatar,
      reqBody.default_buyer_address_id
    )

    const readModel = await this.userAppService.updateUserProfile(command)
    const responseData = this.readModelToResponseMapper.mapUser(readModel)

    return {
      message: 'User profile updated successfully',
      data: responseData
    }
  }

  @Post('upload-avatar')
  @Roles(Role.BUYER, Role.SELLER)
  @UseInterceptors(FileFieldsInterceptor([{ name: 'avatar', maxCount: 1 }]))
  async uploadAvatar(
    @User() user: JwtPayload,
    @UploadedFiles()
    files: {
      avatar?: Express.Multer.File[]
    }
  ): Promise<ControllerResponse<UserResponseDto>> {
    // TODO: Upload to Cloudinary and get URL
    const avatarUrl = files.avatar?.[0]?.filename || null

    const command = new UploadUserAvatarCommand(
      user.sub,
      user.role,
      avatarUrl as string
    )

    const readModel = await this.userAppService.uploadUserAvatar(command)
    const responseData = this.readModelToResponseMapper.mapUser(readModel)

    return {
      message: 'Avatar uploaded successfully',
      data: responseData
    }
  }

  @Patch('profile/settings')
  @Roles(Role.BUYER, Role.SELLER)
  async updateSettings(
    @User() user: JwtPayload,
    @Body() reqBody: UpdateSettingsRequestDto
  ): Promise<ControllerResponse<{ notification_preferences: object }>> {
    const command = new UpdateUserSettingsCommand(user.sub, {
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
