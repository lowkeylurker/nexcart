import { Injectable } from '@nestjs/common'

import { UserReadModel } from '../read-models/user.read-model'

import { User } from '~/modules/iam/user-domain/aggregates/user.aggregate'

@Injectable()
export class UserEntityToReadModelMapper {
  map(user: User): UserReadModel {
    return new UserReadModel(
      user.getId(),
      user.getEmail().getValue(),
      user.getName(),
      user.getAvatar(),
      user.getRole().getValue(),
      user.getCreatedAt(),
      user.getUpdatedAt(),
      user.getPhone()
    )
  }
}
