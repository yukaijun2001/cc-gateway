# Step 0 verdict

Target: `http://47.252.8.139:38080/`

- GET `/`: HTTP 200, final URL unchanged, 772 bytes.
- Two GET responses five seconds apart: byte-identical (`sha256:23a474401dddce2ade9ba4a0d1f98325c2692f8ddfc34c421bd79af420710943`).
- `robots.txt` returned the same HTML shell rather than a robots policy (HTTP 200, `text/html`, 772 bytes); no path-specific crawl restriction was declared there.
- The HTML references one Vite module (`/assets/index-BWX3RG5e.js`) and one CSS file. There are no RSC/React Router/Nuxt indicators, WordPress generator, or store shell markers. A missing `.map` URL returning an HTML fallback must not be accepted as source evidence.
- **Provisional class A**: static shell with behavior delivered as a client Vite bundle. Confirm behavioral ownership, runtime APIs, and bundle integrity after M0 browser capture. The fingerprint script's 30-second bundle GET timed out; do not infer absence from it.
- Scope: the complete anonymous site, including in-app routes and assets. Goal: private L3 source reconstruction.
