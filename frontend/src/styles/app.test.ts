/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Stariji preglednici (Safari < 15.4, Chrome < 108) ne znaju `dvh`; bez rezervne visine
// ploča nema zadanu visinu i kartice se odrežu
describe('app.css', () => {
  it('.board ima rezervnu visinu prije 100dvh', () => {
    const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const board = css.match(/\.board\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(board).toMatch(/height:\s*100%;[\s\S]*height:\s*100dvh;/);
  });
});
