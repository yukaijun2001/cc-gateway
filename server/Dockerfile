# Preserve the complete upstream/OAuth/uTLS business implementation in-place.
FROM golang:1.24-bookworm AS tls-transport-build
ARG TARGETARCH
WORKDIR /src/docker/tls-transport
COPY docker/tls-transport/go.mod docker/tls-transport/go.sum ./
COPY docker/tls-transport/vendor ./vendor
COPY docker/tls-transport/*.go ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=${TARGETARCH:-$(go env GOARCH)} GOFLAGS=-mod=vendor go build -trimpath -ldflags="-s -w" -o /out/gateway-utls .

FROM node:22.22.3-bookworm-slim AS api-build
WORKDIR /app/src
COPY src/package.json src/package-lock.json ./
RUN npm ci --omit=dev
COPY server/compat/backend ./backend
COPY server/compat/bin/tls-sidecar.mjs ./sidecar/tls-sidecar.mjs
COPY src/fixtures ./fixtures
COPY server/compat/bin/server.mjs ./server.mjs
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
COPY server/scripts ./scripts
RUN npm run build && npm prune --omit=dev
COPY docker/scripts/write-build-info.mjs /tmp/write-build-info.mjs
ARG APP_COMMIT=""
RUN APP_COMMIT="$APP_COMMIT" node /tmp/write-build-info.mjs /app/src/package.json /app/src/build-info.json

# BLA 3.1 requires a newer build-time Node. Application/runtime remains 22.22.3.
FROM node:24-bookworm-slim AS auth-protection
WORKDIR /app/docker/hardening
COPY docker/hardening/package.json docker/hardening/package-lock.json ./
RUN npm ci --ignore-scripts
WORKDIR /app/server
COPY --from=api-build /app/server/package.json ./package.json
COPY --from=api-build /app/server/node_modules ./node_modules
COPY --from=api-build /app/server/dist ./dist
COPY server/scripts/harden-auth.mjs server/scripts/verify-auth-artifacts.mjs ./scripts/
RUN node scripts/harden-auth.mjs \
    && find dist -type f \( -name '*.map' -o -name '*.d.ts' \) -delete

FROM node:22.22.3-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl iputils-ping traceroute \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATA_FILE=/data/state.json
WORKDIR /app/src
COPY --from=api-build --chown=node:node /app/src ./
COPY --from=api-build --chown=node:node /app/server/package.json /app/server/package-lock.json /app/server/
COPY --from=api-build --chown=node:node /app/server/node_modules /app/server/node_modules
COPY --from=auth-protection --chown=node:node /app/server/dist /app/server/dist
COPY server/scripts/verify-auth-artifacts.mjs /tmp/verify-auth-artifacts.mjs
RUN node /tmp/verify-auth-artifacts.mjs /app/server/dist/services && rm /tmp/verify-auth-artifacts.mjs
COPY --chown=node:node docker/entrypoint.mjs /app/docker-entrypoint.mjs
COPY --chown=node:node docker/verify-deployment.mjs /app/docker-verify-deployment.mjs
COPY --from=tls-transport-build --chown=root:root /out/gateway-utls /usr/local/bin/gateway-utls
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000 39090
HEALTHCHECK --interval=15s --timeout=4s --start-period=45s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/readyz',{signal:AbortSignal.timeout(2500)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "/app/docker-entrypoint.mjs", "node", "/app/server/dist/index.js"]
