# FitCheck API for Google Cloud Run (docs/deploy-cloud-run.md).
# Only the API and the shared packages it uses go into the image; the mobile app does not.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/api/package.json ./apps/api/package.json
# Install just the API workspace's runtime dependencies (and the workspace links it needs).
RUN npm ci --workspace @fitcheck/api --omit=dev --no-audit --no-fund
COPY apps/api ./apps/api

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app ./
USER node
# Cloud Run sets PORT (8080 by default); the API listens on 0.0.0.0:$PORT.
EXPOSE 8080
CMD ["node", "apps/api/src/main.ts"]
