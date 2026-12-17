import { describe, expect, it } from 'vitest';
import { plural } from './plural';

describe('plural', () => {
  it('bira pravi oblik', () => {
    const forms = [0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 112].map(n => plural(n, 'a', 'b', 'c'));
    expect(forms).toEqual(['c', 'a', 'b', 'b', 'c', 'c', 'c', 'c', 'a', 'b', 'c', 'a', 'c']);
  });
});
