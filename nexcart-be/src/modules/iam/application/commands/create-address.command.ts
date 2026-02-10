export class CreateAddressCommand {
  constructor(
    public readonly userId: string,
    public readonly address: string,
    public readonly provinceId: number,
    public readonly districtId: number,
    public readonly wardCode: string,
    public readonly isDefault?: boolean
  ) {}
}
