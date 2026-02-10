export class CreateShopCommand {
  constructor(
    public readonly sellerId: string,
    public readonly phone: string,
    public readonly address: string,
    public readonly provinceId: number,
    public readonly districtId: number,
    public readonly wardCode: string
  ) {}
}
