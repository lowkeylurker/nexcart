import { Injectable } from '@nestjs/common'

import { BuyerProfileResponseDto } from '../dtos/responses/buyer-profile.response.dto'
import { SellerProfileResponseDto } from '../dtos/responses/seller-profile.response.dto'
import { UserResponseDto } from '../dtos/responses/user.response.dto'

import { BuyerProfileReadModel } from '../../user-application/dtos/read-models/buyer-profile.read-model'
import { SellerProfileReadModel } from '../../user-application/dtos/read-models/seller-profile.read-model'
import { UserReadModel } from '../../user-application/dtos/read-models/user.read-model'

@Injectable()
export class ReadModelToResponseMapper {
  mapBuyerProfile(readModel: BuyerProfileReadModel): BuyerProfileResponseDto {
    return {
      user: readModel.user,
      phone: readModel.phone,
      defaultAddress: readModel.defaultAddress
    }
  }

  mapSellerProfile(
    readModel: SellerProfileReadModel
  ): SellerProfileResponseDto {
    return {
      id: readModel.id,
      sellerId: readModel.sellerId,
      user: readModel.user
    }
  }

  mapUser(readModel: UserReadModel): UserResponseDto {
    return {
      id: readModel.id,
      email: readModel.email,
      name: readModel.name,
      avatar: readModel.avatar,
      role: readModel.role,
      createdAt: readModel.createdAt.toISOString(),
      updatedAt: readModel.updatedAt.toISOString()
    }
  }
}
