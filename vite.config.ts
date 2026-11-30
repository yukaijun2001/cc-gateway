import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import consoleAssets from "./scripts/console-assets.mjs";
import compressAssets from "./scripts/compress-assets.mjs";

/**
 * The page chunk is imported by the entry, so on its own it only starts
 * downloading once the entry has loaded and run. A tiny async script (external:
 * the CSP has no inline scripts) starts it alongside the entry, but only on
 * console URLs with a stored session; sign-in pages never pay for it.
 * (An unconditional modulepreload slowed the sign-in page ~450ms -> ~1200ms.)
 */
function preloadConsolePagesOnConsoleUrls(): Plugin {
  return {
    name: "console-pages-preload", apply: "build", enforce: "post",
    generateBundle(_options, bundle) {
      const chunk = Object.values(bundle).find(item => item.type === "chunk" && item.name === "console-pages");
      const html = bundle["index.html"];
      if (!chunk || !html || html.type !== "asset") return;
      const source = `(function(){try{var p=location.pathname;if(/^\\/(auth|admin-login|login|register)(\\/|$)/.test(p)||!localStorage.getItem("access_token"))return;var l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=${JSON.stringify(`/${chunk.fileName}`)};document.head.appendChild(l)}catch(e){}})();\n`;
      const file = this.getFileName(this.emitFile({ type: "asset", name: "console-preload.js", source }));
      html.source = String(html.source).replace('<script type="module"', `<script async src="/${file}"></script>\n    <script type="module"`);
    },
  };
}

const apiTarget = process.env.VITE_API_PROXY ?? "http://127.0.0.1:3001";

export default defineConfig({
  plugins: [consoleAssets(), react(), tailwindcss(), compressAssets(), preloadConsolePagesOnConsoleUrls()],
  publicDir: false,
  build: {
    outDir: "dist", emptyOutDir: true, cssCodeSplit: false,
    // Keep tree shaking/minification explicit. JS is split: the entry holds the
    // shell and sign-in pages, console pages and heavy libraries (xterm,
    // recharts, the sign-in ocean) load on demand. CSS stays one file. The page
    // chunk is preloaded on console URLs only (preloadConsolePagesOnConsoleUrls).
    minify: true, cssMinify: true, sourcemap: false,
  },
  server: {
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: false,
        // This legacy callback is a console page, matching the nginx rule.
        bypass(request) {
          if (request.url?.split("?")[0] === "/api/auth/callback") return "/index.html";
        },
      },
      "/v1": { target: apiTarget, changeOrigin: false },
      "/_console/ws": { target: apiTarget, changeOrigin: false, ws: true },
      "^/(?:healthz$|readyz$|admin/kibana/)": { target: apiTarget, changeOrigin: false, ws: true },
    },
  },
});
