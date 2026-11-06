import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import consoleAssets from "./baseline/frontend/migration/console-assets.mjs";
import compressAssets from "./baseline/frontend/migration/compress-assets.mjs";

const apiTarget = process.env.VITE_API_PROXY ?? "http://127.0.0.1:3001";

export default defineConfig({
  plugins: [consoleAssets(), react(), tailwindcss(), compressAssets()],
  publicDir: false,
  build: {
    outDir: "dist", emptyOutDir: true, cssCodeSplit: false,
    // Keep tree shaking/minification explicit; the bundle remains monolithic.
    minify: true, cssMinify: true, sourcemap: false,
    rolldownOptions: { output: { codeSplitting: false } },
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
