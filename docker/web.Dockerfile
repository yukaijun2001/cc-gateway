# Frontend and API build from the same working tree; no downloaded/prebuilt UI.
FROM node:22.22.3-bookworm-slim AS web-build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src/ ./src/
COPY baseline/frontend/migration/ ./baseline/frontend/migration/
COPY baseline/frontend/public/assets/vendor/js-yaml-4.3.2.mjs ./baseline/frontend/public/assets/vendor/js-yaml-4.3.2.mjs
COPY baseline/frontend/public/assets/vendor/js-yaml-4.3.2.d.mts ./baseline/frontend/public/assets/vendor/js-yaml-4.3.2.d.mts
COPY baseline/frontend/public/favicon.png ./baseline/frontend/public/favicon.png
COPY baseline/frontend/public/assets/index-BLD2d4ik.css ./baseline/frontend/public/assets/index-BLD2d4ik.css
COPY baseline/frontend/public/assets/fonts.googleapis.com/ ./baseline/frontend/public/assets/fonts.googleapis.com/
COPY baseline/frontend/public/assets/fonts.gstatic.com/ ./baseline/frontend/public/assets/fonts.gstatic.com/
RUN npm run build

FROM nginx:1.27.5
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=web-build /build/dist/ /usr/share/nginx/html/
EXPOSE 80
