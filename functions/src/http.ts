// Greška sa HTTP statusom; centralni error handler je pretvara u odgovor
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
