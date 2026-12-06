export class InventoryDomainError extends Error {
  constructor(
    message: string,
    public readonly status: 409 | 403 | 404 = 409,
  ) {
    super(message);
    this.name = "InventoryDomainError";
  }
}
