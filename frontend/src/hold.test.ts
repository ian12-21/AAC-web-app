import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHold } from './hold';

describe('createHold', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('javlja tek nakon punog vremena', () => {
    const done = vi.fn();
    createHold(3000, done).start();
    vi.advanceTimersByTime(2999);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledOnce();
  });

  it('kratki pritisci se ne zbrajaju', () => {
    const done = vi.fn();
    const hold = createHold(3000, done);
    for (let i = 0; i < 3; i++) {
      hold.start();
      vi.advanceTimersByTime(2000);
      hold.cancel();
    }
    vi.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();
  });
});
