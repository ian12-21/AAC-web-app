import type { ZodType } from 'zod';

// Greška sa HTTP statusom; centralni error handler je pretvara u odgovor
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Provjeri tijelo zahtjeva shemom i vrati ga s ispravnim tipom
export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const field = result.error.issues[0]?.path.join('.') || 'tijelo zahtjeva';
    throw new HttpError(400, `Neispravan podatak: ${field}`);
  }
  return result.data;
}
