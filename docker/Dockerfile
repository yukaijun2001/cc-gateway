# Build the shipped frontend bundle from the checked-in source parts, then
# keep only the application and its production dependencies in the runtime.
FROM golang:1.24-bookworm AS tls-transport-build
ARG TARGETARCH
WORKDIR /src/docker/tls-transport
COPY docker/tls-transport/go.mod docker/tls-transport/go.sum ./
COPY docker/tls-transport/vendor ./vendor
COPY docker/tls-transport/*.go ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=${TARGETARCH:-$(go env GOARCH)} GOFLAGS=-mod=vendor go build -trimpath -ldflags="-s -w" -o /out/gateway-utls .

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY src/package.json src/package-lock.json ./
RUN npm ci
COPY src/ ./
RUN npm run build && npm prune --omit=dev
COPY docker/scripts/write-build-info.mjs /tmp/write-build-info.mjs
ARG APP_COMMIT=""
RUN APP_COMMIT="$APP_COMMIT" node /tmp/write-build-info.mjs /app/package.json /app/build-info.json

FROM node:22-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl iputils-ping traceroute \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATA_FILE=/data/state.json
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=build --chown=node:node /app/build-info.json ./build-info.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/server.mjs ./server.mjs
COPY --from=build --chown=node:node /app/backend ./backend
COPY --from=build --chown=node:node /app/sidecar ./sidecar
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/fixtures/cc-2.1.280-template-11tools.json /app/fixtures/claude-code-2.1.280-tls-fingerprint.yaml /app/fixtures/cliproxyapi-claude-code-2.1.280-template.json /app/fixtures/cliproxyapi-claude-code-2.1.220-tls-fingerprint.yaml /app/fixtures/cliproxyapi-oauth-compact-tls-fingerprint.yaml ./fixtures/
COPY --chown=node:node docker/entrypoint.mjs ./docker-entrypoint.mjs
COPY --chown=node:node docker/verify-deployment.mjs ./docker-verify-deployment.mjs
COPY --chown=node:node docker/services ./docker-services
COPY --from=tls-transport-build --chown=root:root /out/gateway-utls /usr/local/bin/gateway-utls
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000 39090
HEALTHCHECK --interval=15s --timeout=4s --start-period=45s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/readyz',{signal:AbortSignal.timeout(2500)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "docker-entrypoint.mjs", "node", "server.mjs"]
