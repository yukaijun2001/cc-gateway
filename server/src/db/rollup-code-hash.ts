import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const STATIC_IMPORT_RE = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^;'"]*?\bfrom\s+)?['"](\.[^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;

/**
 * Resolve every local module transitively imported by `entryUrl` within its
 * compiled server root (`../` from `db/`). Scopes rollup invalidation to code
 * that actually participates in reading, normalizing, pricing, or aggregating
 * rollup rows instead of hashing unrelated routes/monitoring/adapter modules.
 */
export function compiledModuleGraphFiles(entryUrl: string): string[] {
  const entryPath = resolve(fileURLToPath(entryUrl));
  const root = resolve(fileURLToPath(new URL('../', entryUrl)));
  const rootPrefix = root.endsWith(sep) ? root : root + sep;
  const visited = new Set<string>();
  const stack = [entryPath];
  while (stack.length) {
    const current = stack.pop()!;
    if (visited.has(current) || !existsSync(current)) continue;
    if (current !== root && !current.startsWith(rootPrefix)) continue;
    visited.add(current);
    const source = readFileSync(current, 'utf8');
    const dir = dirname(current);
    const enqueue = (specifier: string) => {
      let target = resolve(dir, specifier);
      if (!existsSync(target) && entryPath.endsWith('.ts') && specifier.endsWith('.js')) {
        target = resolve(dir, `${specifier.slice(0, -3)}.ts`);
      }
      if (existsSync(target) && !visited.has(target)) stack.push(target);
    };
    for (const match of source.matchAll(STATIC_IMPORT_RE)) enqueue(match[1]!);
    for (const match of source.matchAll(DYNAMIC_IMPORT_RE)) enqueue(match[1]!);
  }
  return [...visited].sort((a, b) => {
    const ra = relative(root, a).replace(/\\/g, '/');
    const rb = relative(root, b).replace(/\\/g, '/');
    return ra < rb ? -1 : ra > rb ? 1 : 0;
  });
}

export function compiledModuleGraphHash(entryUrl: string): string {
  const root = resolve(fileURLToPath(new URL('../', entryUrl)));
  const hash = createHash('sha256');
  for (const file of compiledModuleGraphFiles(entryUrl)) {
    const rel = relative(root, file).replace(/\\/g, '/');
    hash.update(rel).update('\0').update(readFileSync(file)).update('\0');
  }
  return hash.digest('hex');
}
