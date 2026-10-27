FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY issuer.mjs ./issuer.mjs
RUN useradd --system --uid 10001 --create-home issuer && chown -R issuer:issuer /app
USER issuer
ENV NODE_ENV=production ISSUER_HOST=0.0.0.0 ISSUER_PORT=8787
EXPOSE 8787
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 CMD node -e "fetch('http://127.0.0.1:8787/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["node", "issuer.mjs"]
