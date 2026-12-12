# Web dashboard image: Vite build served as static files by unprivileged nginx.
# Built from the repo root: docker build --file apps/web/Dockerfile .
# Checklist: docs/roles/ops/deployment/cicd-validation-checklists.md#4-dockerfile-checklist-dev-writes-rev-and-ops-check

# ---------- build: dev dependencies + vite build ----------
FROM node:22-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694 AS build
WORKDIR /repo

# Every workspace manifest is needed for `npm ci` to match the root lockfile;
# only the web workspace's dependencies are installed.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mcp-teams/package.json apps/mcp-teams/
RUN npm ci --workspace apps/web --no-audit --no-fund

COPY apps/web/ apps/web/

# The API base URL is compiled into the bundle by Vite. It is a public URL, not a
# secret; unset, the app falls back to http://localhost:3000.
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace apps/web

# ---------- runtime: static files only, non-root ----------
FROM nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e

# Even the newest base tag ships Alpine packages with High/Critical CVEs that Alpine
# has already fixed (Trivy blocks on them in ci-web); take the fixed versions.
USER root
RUN apk upgrade --no-cache

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html

# Back to the base image's unprivileged nginx user (uid 101), listening on 8080.
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --spider http://127.0.0.1:8080/ || exit 1
