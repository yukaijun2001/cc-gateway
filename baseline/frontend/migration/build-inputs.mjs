import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');

/** Fingerprint actual frontend build inputs, not timestamps or generated output. */
export function frontendInputDigest() {
  const files = ['index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts'];
  const collect = (relative, accepts = () => true) => {
    for (const item of readdirSync(path.join(root, relative), { withFileTypes: true })) {
      const file = `${relative}/${item.name}`;
      if (item.isDirectory()) collect(file, accepts);
      else if (item.isFile() && accepts(file)) files.push(file);
    }
  };
  files.push('baseline/frontend/migration/console-assets.mjs', 'baseline/frontend/migration/console-assets.d.mts', 'baseline/frontend/migration/build-inputs.mjs');
  files.push('baseline/frontend/migration/compress-assets.mjs', 'baseline/frontend/migration/compress-assets.d.mts');
  collect('src/store', file => /\.tsx?$/.test(file));
  collect('src/api', file => /\.tsx?$/.test(file));
  collect('src/components', file => /\.tsx?$/.test(file));
  collect('src/pages', file => /\.tsx?$/.test(file));
  collect('src/locale', file => /\.tsx?$/.test(file));
  collect('src/permissions', file => /\.tsx?$/.test(file));
  collect('src/styles', file => /\.css$/.test(file));
  collect('src/terminal', file => /\.tsx?$/.test(file));
  collect('src/shell', file => /\.tsx?$/.test(file));
  for (const entry of readdirSync(path.join(root, 'src'), { withFileTypes: true })) {
    if (entry.isFile() && /\.(tsx?|css)$/.test(entry.name)) files.push(`src/${entry.name}`);
  }
  files.push('baseline/frontend/public/favicon.png');
  collect('baseline/frontend/public/assets/vendor', file => /\.m?js$/.test(file));
  collect('baseline/frontend/public/assets/fonts.googleapis.com');
  collect('baseline/frontend/public/assets/fonts.gstatic.com');
  const hash = createHash('sha256');
  for (const file of files.sort()) hash.update(file).update('\0').update(readFileSync(path.join(root, file))).update('\0');
  return hash.digest('hex');
}
