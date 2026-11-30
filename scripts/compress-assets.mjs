import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress), gz = promisify(gzip);
/** Build-time compression only; no runtime library or extra application chunk. */
export default function compressAssets() {
  return {
    name: 'console-precompressed-assets',
    apply: 'build',
    enforce: 'post',
    augmentChunkHash() {
      return 'finalized-compression-v1';
    },
    async writeBundle({ dir }, bundle) {
      if (!dir) this.error('Precompressed assets require an output directory');
      const filenames = Object.keys(bundle).filter(filename => /\.(?:js|css|svg)$/.test(filename));
      await Promise.all(filenames.map(async filename => {
        const output = join(dir, filename);
        const bytes = await readFile(output);
        if (bytes.length < 1024) return;
        const [br, gzipBytes] = await Promise.all([
          brotli(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT } }),
          gz(bytes, { level: 9 }),
        ]);
        await Promise.all([
          writeFile(`${output}.br`, br),
          writeFile(`${output}.gz`, gzipBytes),
        ]);
      }));
    },
  };
}
