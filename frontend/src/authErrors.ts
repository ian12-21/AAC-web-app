// Firebase greške imaju polje `code`; korisniku pokazujemo poruku na hrvatskom
export const authErrorCode = (err: unknown): string =>
  typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';

export function authErrorMessage(err: unknown): string {
  switch (authErrorCode(err)) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Pogrešan email ili lozinka.';
    case 'auth/invalid-email':
      return 'Email adresa nije ispravna.';
    case 'auth/user-disabled':
      return 'Ovaj račun je onemogućen.';
    case 'auth/too-many-requests':
      return 'Previše pokušaja. Pričekajte nekoliko minuta.';
    case 'auth/network-request-failed':
      return 'Nema veze s poslužiteljem. Provjerite internet.';
    default:
      return 'Nešto je pošlo po zlu. Pokušajte ponovno.';
  }
}
