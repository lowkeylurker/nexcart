export class UpdateStoreCommand {
  constructor(
    public readonly name: string,
    public readonly description: string | undefined,
    public readonly logoUrl: string | undefined,
    public readonly phone: string,
    public readonly address: string,
    public readonly provinceId: number,
    public readonly districtId: number,
    public readonly wardCode: string
  ) {}
}
