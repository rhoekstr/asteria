import { readFileSync } from 'node:fs';
export const text = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
export const json = p => JSON.parse(text(p));
