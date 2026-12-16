import { describe, expect, it } from 'vitest';
import { createClickGuard } from './clickGuard';

describe('createClickGuard', () => {
  it('propušta prvi klik i ignorira klikove unutar 500 ms', () => {
    let t = 1000;
    const guard = createClickGuard(500, () => t);
    expect(guard()).toBe(true);
    t = 1499;
    expect(guard()).toBe(false);
    t = 1500;
    expect(guard()).toBe(true);
  });

  it('ignorirani klik ne produljuje čekanje', () => {
    let t = 0;
    const guard = createClickGuard(500, () => t);
    expect(guard()).toBe(true);
    t = 300;
    expect(guard()).toBe(false);
    t = 500;
    expect(guard()).toBe(true);
  });
});
