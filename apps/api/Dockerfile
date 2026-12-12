# API image: NestJS build run by Node as a non-root user.
# Built from the repo root: docker build --file apps/api/Dockerfile .
# Checklist: docs/roles/ops/deployment/cicd-validation-checklists.md#4-dockerfile-checklist-dev-writes-rev-and-ops-check

# ---------- build: dev dependencies + nest build ----------
FROM node:22-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694 AS build
WORKDIR /repo

# Every workspace manifest is needed for `npm ci` to match the root lockfile;
# only the api workspace's dependencies are installed.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mcp-teams/package.json apps/mcp-teams/
RUN npm ci --workspace apps/api --no-audit --no-fund

COPY apps/api/ apps/api/
RUN npm run build --workspace apps/api

# ---------- deps: production dependencies only ----------
FROM node:22-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694 AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mcp-teams/package.json apps/mcp-teams/
RUN npm ci --workspace apps/api --omit=dev --no-audit --no-fund

# ---------- runtime: compiled JS + production deps, non-root ----------
FROM node:22-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694

# Take Alpine's fixed packages, and drop npm/corepack: the app never runs them
# and their bundled dependencies carry CVEs that Trivy blocks on in ci-api.
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

ENV NODE_ENV=production
WORKDIR /repo
COPY --from=deps /repo/node_modules node_modules
COPY --from=deps /repo/apps/api/package.json apps/api/package.json
COPY --from=build /repo/apps/api/dist apps/api/dist

# Configuration (DATABASE_URL, JWT_SECRET, SERVICE_TOKEN, ...) comes from the
# runtime environment, never from this image.
WORKDIR /repo/apps/api
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --quiet --spider http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/main.js"]
