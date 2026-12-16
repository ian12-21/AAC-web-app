// Zaštita od slučajnih dvostrukih klikova: klik unutar `intervalMs` od zadnjeg
// PROPUŠTENOG klika se ignorira. Vraća true ako klik treba obraditi.
export function createClickGuard(
  intervalMs = 500,
  now: () => number = Date.now,
): () => boolean {
  let lastAccepted = -Infinity;
  return () => {
    const t = now();
    if (t - lastAccepted < intervalMs) return false;
    lastAccepted = t;
    return true;
  };
}
