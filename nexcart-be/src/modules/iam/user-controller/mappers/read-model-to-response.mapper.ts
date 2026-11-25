import { Injectable } from '@nestjs/common'

import { BuyerProfileReadModel } from '../../user-application/dtos/read-models/buyer-profile.read-model'
import { UserReadModel } from '../../user-application/dtos/read-models/user.read-model'
import { BuyerProfileResponseDto } from '../dtos/responses/buyer-profile.response.dto'
import { UserResponseDto } from '../dtos/responses/user.response.dto'

@Injectable()
export class ReadModelToResponseMapper {
  mapBuyerProfile(readModel: BuyerProfileReadModel): BuyerProfileResponseDto {
    return {
      user: readModel.user,
      phone: readModel.phone,
      defaultAddress: readModel.defaultAddress
    }
  }

  mapUser(readModel: UserReadModel): UserResponseDto {
    return {
      id: readModel.id,
      email: readModel.email,
      name: readModel.name,
      phone: readModel.phone,
      avatar: readModel.avatar,
      role: readModel.role,
      createdAt: readModel.createdAt.toISOString(),
      updatedAt: readModel.updatedAt.toISOString()
    }
  }
}
