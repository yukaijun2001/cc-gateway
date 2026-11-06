import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { frontendInputDigest } from './build-inputs.mjs';

const root = path.resolve(import.meta.dirname, '../../..');

/** Fonts keep their captured URLs; the requested favicon is copied unchanged. */
export function consoleStaticAssets() {
  const base = path.join(import.meta.dirname, '../public');
  const files = ['favicon.png'];
  function collect(relative) {
    for (const entry of readdirSync(path.join(base, relative), { withFileTypes: true })) {
      const name = `${relative}/${entry.name}`;
      if (entry.isDirectory()) collect(name);
      else if (entry.isFile() && entry.name !== '.DS_Store') files.push(name);
    }
  }
  collect('assets/fonts.googleapis.com');
  collect('assets/fonts.gstatic.com');
  return new Map(files.map(file => [file, readFileSync(path.join(base, file))]));
}

export default function consoleAssets() {
  return {
    name: 'console-static-assets',
    generateBundle() {
      const modules = [...this.getModuleIds()];
      const legacy = modules.filter(id => id.includes('/baseline/frontend/source/') || id.includes('virtual:preserved-console'));
      if (legacy.length) this.error(`Legacy console entered production graph: ${legacy.join(', ')}`);
      const localSources = modules.filter(id => id.startsWith(`${root}/src/`));
      const untyped = localSources.filter(id => /\.(?:m?js)(?:\?|$)/.test(id) && !id.includes('/public/assets/vendor/'));
      if (untyped.length) this.error(`Untyped application code entered production graph: ${untyped.join(', ')}`);
      this.emitFile({ type: 'asset', fileName: 'build-manifest.json', source: JSON.stringify({
        frontend_inputs_sha256: frontendInputDigest(),
        application_entry: 'src/console-application.tsx',
        application_typescript_modules: localSources.filter(id => /\.tsx?(?:\?|$)/.test(id)).length,
        legacy_application_modules: legacy.length,
      }) + '\n' });
      for (const [fileName, source] of consoleStaticAssets()) this.emitFile({ type: 'asset', fileName, source });
    },
    configureServer(server) {
      const assets = consoleStaticAssets();
      server.middlewares.use((req, res, next) => {
        const file = (req.url || '').split('?')[0].slice(1);
        const bytes = assets.get(file);
        if (!bytes) return next();
        res.setHeader('Content-Type', file.endsWith('.woff2') ? 'font/woff2' : file.endsWith('.png') ? 'image/png' : file.endsWith('.svg') ? 'image/svg+xml' : 'text/css');
        res.end(bytes);
      });
    },
  };
}
