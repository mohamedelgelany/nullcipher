import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
export function load(names) {
  globalThis.window = globalThis;
  if (typeof globalThis.btoa !== 'function') {
    globalThis.btoa = (s) => Buffer.from(s, 'binary').toString('base64');
    globalThis.atob = (s) => Buffer.from(s, 'base64').toString('binary');
  }
  for (const n of names) {
    const code = fs.readFileSync(path.join(here, '..', 'js', 'core', n + '.js'), 'utf8');
    (0, eval)(code);
  }
  return globalThis.CC;
}
