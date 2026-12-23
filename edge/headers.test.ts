import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const policy = /Content-Security-Policy: (.*)/.exec(headers)![1];
const directives = new Map(policy.split(';').map(part => {
  const [name, ...values] = part.trim().split(/\s+/);
  return [name, values.join(' ')];
}));

it('so aceita codigo e estilo do proprio site', () => {
  expect(directives.get('default-src')).toBe("'none'");
  expect(directives.get('script-src')).toBe("'self'");
  expect(directives.get('style-src')).toBe("'self'");
  expect(directives.get('connect-src')).toBe("'self'");
  expect(policy).not.toMatch(/unsafe|https?:|\*/);
});

it('nao abre dentro de outro site', () => {
  expect(directives.get('frame-ancestors')).toBe("'none'");
  expect(headers).toContain('X-Frame-Options: DENY');
});

it('a pagina nao tem codigo embutido nem recursos de fora', () => {
  const page = readFileSync('index.html', 'utf8');
  expect(page).not.toMatch(/<script(?![^>]*\bsrc=)/);
  expect(page).not.toMatch(/<style|\son\w+=|\sstyle=/);
  expect(page).not.toMatch(/<(script|link)[^>]*(src|href)="(https?:)?\/\//);
});
