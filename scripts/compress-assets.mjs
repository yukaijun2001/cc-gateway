import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress), gz = promisify(gzip);
/** Build-time compression only; no runtime library or extra application chunk. */
export default function compressAssets() {
  return {
    name: 'console-precompressed-assets',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      await Promise.all(Object.values(bundle).filter(asset => /\.(?:js|css|svg)$/.test(asset.fileName)).map(async asset => {
        const input = asset.type === 'chunk' ? asset.code : asset.source;
        const bytes = typeof input === 'string' ? Buffer.from(input) : Buffer.from(input);
        if (bytes.length < 1024) return;
        const [br, gzipBytes] = await Promise.all([
          brotli(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT } }),
          gz(bytes, { level: 9 }),
        ]);
        this.emitFile({ type: 'asset', fileName: `${asset.fileName}.br`, source: br });
        this.emitFile({ type: 'asset', fileName: `${asset.fileName}.gz`, source: gzipBytes });
      }));
    },
  };
}
