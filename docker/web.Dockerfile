# Frontend and API build from the same working tree; no downloaded/prebuilt UI.
FROM node:22.22.3-bookworm-slim AS web-build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src/ ./src/
COPY scripts/ ./scripts/
COPY public/ ./public/
RUN npm run build

FROM nginx:1.27.5
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=web-build /build/dist/ /usr/share/nginx/html/
EXPOSE 80
