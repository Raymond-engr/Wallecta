import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../src');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === 'generated' ? [] : walk(full);
    return full.endsWith('.ts') ? [full] : [];
  });
}

const files = walk(SRC).map((file) => ({
  file,
  rel: relative(SRC, file).split(sep).join('/'),
  text: readFileSync(file, 'utf8'),
}));
const isTest = (rel: string) => rel.includes('__tests__/');
const production = files.filter((f) => !isTest(f.rel));

function importsOf(text: string): string[] {
  return [...text.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)].map(
    (m) => m[1] ?? ''
  );
}

/** Resolves a relative import to a path inside src, e.g. `modules/wallet/wallet.service`. */
function target(rel: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.')) return undefined;
  return relative(SRC, resolve(dirname(join(SRC, rel)), specifier))
    .split(sep)
    .join('/');
}

describe('architecture rules (ARCHITECTURE sections 2, 4 and 13)', () => {
  it('only src/config reads process.env', () => {
    const offenders = production
      .filter(
        (f) => !f.rel.startsWith('config/') && /process\.env/.test(f.text)
      )
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it('nothing logs with console', () => {
    expect(
      production.filter((f) => /\bconsole\./.test(f.text)).map((f) => f.rel)
    ).toEqual([]);
  });

  it('there are no default exports', () => {
    expect(
      production
        .filter((f) => /^export default /m.test(f.text))
        .map((f) => f.rel)
    ).toEqual([]);
  });

  it('shared layers never import a module', () => {
    const shared = [
      'common/',
      'config/',
      'providers/',
      'queues/',
      'sockets/',
      'templates/',
    ];
    const offenders = production
      .filter((f) => shared.some((prefix) => f.rel.startsWith(prefix)))
      .filter((f) =>
        importsOf(f.text).some((spec) =>
          target(f.rel, spec)?.startsWith('modules')
        )
      )
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it('a module reaches another module only through its index', () => {
    const offenders: string[] = [];
    for (const f of files.filter(
      (x) => x.rel.startsWith('modules/') && x.rel.split('/').length > 2
    )) {
      const own = f.rel.split('/')[1];
      for (const spec of importsOf(f.text)) {
        const parts = target(f.rel, spec)?.split('/');
        if (!parts || parts[0] !== 'modules' || !parts[1] || parts[1] === own)
          continue;
        if (parts.length > 2 && !(parts.length === 3 && parts[2] === 'index'))
          offenders.push(`${f.rel} -> ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('only app.ts, server.ts and worker.ts load the module list', () => {
    const offenders = files
      .filter((f) =>
        importsOf(f.text).some(
          (spec) =>
            target(f.rel, spec) === 'modules' ||
            target(f.rel, spec) === 'modules/index'
        )
      )
      .map((f) => f.rel)
      .filter(
        (rel) =>
          !['app.ts', 'server.ts', 'worker.ts'].includes(rel) &&
          !rel.includes('__tests__/')
      );
    expect(offenders).toEqual([]);
  });

  it('every module folder is a module registered by name', async () => {
    const folders = readdirSync(join(SRC, 'modules'), { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== '__tests__')
      .map((e) => e.name);
    const { modules } = await import('../src/modules/index.js');
    expect(modules.map((m) => m.name).sort()).toEqual(folders.sort());
  });
});
