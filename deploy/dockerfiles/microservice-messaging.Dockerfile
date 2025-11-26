# Multi-stage build for hsoa-microservice-messaging
FROM node:22-alpine AS builder

# Install pnpm
RUN npm install -g pnpm@10

# Set working directory
WORKDIR /app

# Copy everything - .dockerignore will filter out what we don't need
# This is simpler and ensures all workspace packages are included
COPY . ./

# Install all workspace dependencies
# Note: Using --no-frozen-lockfile to allow pnpm to resolve dependencies during build
RUN pnpm install --no-frozen-lockfile

# Build workspace dependencies first (libraries and APIs that this service depends on)
RUN pnpm --filter hsoa-library-commons build && \
    pnpm --filter hsoa-library-config build && \
    pnpm --filter hsoa-api-messaging build

# Build the specific service
RUN pnpm --filter hsoa-microservice-messaging build

# Production stage
FROM node:22-alpine AS production

WORKDIR /app

# Copy root package.json and pnpm-workspace.yaml (needed for workspace resolution)
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml

# Copy root node_modules (pnpm hoists dependencies here)
COPY --from=builder /app/node_modules ./node_modules

# Copy workspace packages that are dependencies (with their built dist folders)
COPY --from=builder /app/hsoa-library-commons ./hsoa-library-commons
COPY --from=builder /app/hsoa-library-config ./hsoa-library-config
COPY --from=builder /app/hsoa-api-messaging ./hsoa-api-messaging
COPY --from=builder /app/hsoa-microservice-messaging ./hsoa-microservice-messaging

# Set working directory to service directory
WORKDIR /app/hsoa-microservice-messaging

# Expose port
EXPOSE 3102

# Run the application
CMD ["node", "dist/main.js"]

