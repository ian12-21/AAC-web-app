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

// PATCH bez ijednog polja: Firestore bi inače javio grešku (500)
export function requireChanges(body: object): void {
  if (Object.keys(body).length === 0) throw new HttpError(400, 'Nema promjena za spremanje');
}

// Greške koje baci express.json() prije naših ruta (imaju polje `type`)
export function bodyParserError(err: unknown): HttpError | null {
  const type = (err as { type?: unknown } | null)?.type;
  if (type === 'entity.too.large') return new HttpError(413, 'Datoteka je prevelika');
  if (type === 'entity.parse.failed') return new HttpError(400, 'Neispravan podatak: tijelo zahtjeva');
  return null;
}
