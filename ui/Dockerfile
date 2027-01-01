# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
#
# Image for kb's UI, compose's kb-ui (SvelteKit 3, adapter-node 6), from pacod-aggregator's
# deploy/docker/ui.Dockerfile. Its build context is this directory:
#
#   docker build -t kb-ui ui/
#
# SvelteKit 3 needs Node 22.17 or newer. Node 24 is the long-term-support line.

# By digest; the tag is for the reader (pacod-stack's make pins-update renews it).
ARG NODE_IMAGE=node:24.21.0-alpine3.24@sha256:ebfe2f90462722a7a4de65e91990e97fe0d401c70e0e762c5b53302f905ec1c1

FROM ${NODE_IMAGE} AS base
WORKDIR /app

# All dependencies, for the build. The layer is reused until the lock file changes.
FROM base AS deps
COPY package.json package-lock.json .npmrc ./
# pacod-id's packages (@pacod/ui, @pacod/id-*), packed by scripts/vendor-pacod-id.sh.
COPY vendor ./vendor
RUN --mount=type=cache,id=pacod-kb-ui-npm,target=/root/.npm \
    npm ci

FROM deps AS build
COPY . ./
RUN npm run build

# Runtime dependencies only: adapter-node bundles the devDependencies into build/.
FROM base AS prod-deps
COPY package.json package-lock.json .npmrc ./
COPY vendor ./vendor
RUN --mount=type=cache,id=pacod-kb-ui-npm,target=/root/.npm \
    npm ci --omit=dev \
 && mkdir -p node_modules

FROM base AS ui
ARG VERSION=dev
ARG VCS_REF=unknown
LABEL org.opencontainers.image.title="kb-ui" \
      org.opencontainers.image.description="pacod-kb's UI: spaces, shared knowledge, AI admin" \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}"
# Node refuses a request whose line and headers pass 16 KiB, the stack's Caddy only past 16 KiB and
# Go's 4 KiB of slack, so a long address (the Qdrant page's Export selected) could pass the proxy
# and get Node's bare 431: Node's limit stays above the proxy's (export-limit.test.ts). A compose
# NODE_OPTIONS would replace this one.
# BODY_SIZE_LIMIT is one for the whole app: a snapshot's restore may be up to 2 GiB, and the first
# hook holds every other request to 200 MiB (src/lib/limits.ts, limits.test.ts). A compose value
# would replace it: keep it at least this.
# PROTOCOL_HEADER: behind a proxy, the scheme is its X-Forwarded-Proto. A request with none, which
# came straight to the container (Docker's healthcheck, a standalone install on http), is given its
# own connection's (own-scheme.js), where adapter-node would take https.
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NODE_OPTIONS=--max-http-header-size=32768 \
    BODY_SIZE_LIMIT=2G \
    PROTOCOL_HEADER=x-forwarded-proto
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --chown=node:node package.json serve.js request-timeout.js own-scheme.js ./
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
# Exec form: node is PID 1 and receives SIGTERM, so adapter-node shuts down gracefully. serve.js
# runs adapter-node's build/index.js with a longer time for a request's body (request-timeout.js)
# and a request's own scheme where no proxy names one (own-scheme.js).
CMD ["node", "serve.js"]
