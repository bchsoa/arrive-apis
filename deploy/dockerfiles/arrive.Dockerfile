# Multi-stage build for hsoa-appservice-arrive
FROM node:22-alpine AS builder

RUN npm install -g pnpm@10

WORKDIR /app

COPY . ./

RUN pnpm install --no-frozen-lockfile

# Build in correct dependency order (commons before config, api-auth before library-auth!)
RUN pnpm --filter hsoa-library-commons build && \
    pnpm --filter hsoa-library-config build && \
    pnpm --filter hsoa-library-logging build && \
    pnpm --filter hsoa-library-health build && \
    pnpm --filter hsoa-api-auth build && \
    pnpm --filter hsoa-library-auth build && \
    pnpm --filter hsoa-api-brokerage build && \
    pnpm --filter hsoa-api-messaging build && \
    pnpm --filter hsoa-api-documents build

RUN pnpm --filter hsoa-appservice-arrive build

# Production stage
FROM node:22-alpine AS production

# Build-time arguments for version metadata
ARG GIT_COMMIT=unknown
ARG BUILD_TIME=unknown
ARG BUILD_ENV=unknown
ARG PACKAGE_VERSION=unknown

# Inject as environment variables
ENV GIT_COMMIT=${GIT_COMMIT}
ENV BUILD_TIME=${BUILD_TIME}
ENV BUILD_ENV=${BUILD_ENV}
ENV PACKAGE_VERSION=${PACKAGE_VERSION}

WORKDIR /app

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/node_modules ./node_modules

COPY --from=builder /app/hsoa-library-config ./hsoa-library-config
COPY --from=builder /app/hsoa-library-logging ./hsoa-library-logging
COPY --from=builder /app/hsoa-library-commons ./hsoa-library-commons
COPY --from=builder /app/hsoa-library-health ./hsoa-library-health
COPY --from=builder /app/hsoa-api-auth ./hsoa-api-auth
COPY --from=builder /app/hsoa-library-auth ./hsoa-library-auth
COPY --from=builder /app/hsoa-api-brokerage ./hsoa-api-brokerage
COPY --from=builder /app/hsoa-api-messaging ./hsoa-api-messaging
COPY --from=builder /app/hsoa-api-documents ./hsoa-api-documents
COPY --from=builder /app/hsoa-appservice-arrive ./hsoa-appservice-arrive

WORKDIR /app/hsoa-appservice-arrive

EXPOSE 3000

ENV LOG_LEVEL=debug

CMD ["node", "dist/main.js"]

