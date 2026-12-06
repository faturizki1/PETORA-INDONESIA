export class CustomerDomainError extends Error {
  constructor(
    message: string,
    public readonly status: 403 | 404 | 409 = 403,
  ) {
    super(message);
    this.name = "CustomerDomainError";
  }
}
