export interface NotificationPreferences {
  email: boolean
  push: boolean
  promotional: boolean
}

export class UpdateUserSettingsCommand {
  constructor(
    readonly userId: string,
    readonly notificationPreferences?: NotificationPreferences
  ) {}
}
