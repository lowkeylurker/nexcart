import { Type } from 'class-transformer'
import { IsBoolean, IsOptional, ValidateNested } from 'class-validator'

export class NotificationPreferencesDto {
  @IsBoolean()
  @IsOptional()
  email?: boolean

  @IsBoolean()
  @IsOptional()
  push?: boolean

  @IsBoolean()
  @IsOptional()
  promotional?: boolean
}

export class UpdateSettingsRequestDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => NotificationPreferencesDto)
  notification_preferences?: NotificationPreferencesDto
}
