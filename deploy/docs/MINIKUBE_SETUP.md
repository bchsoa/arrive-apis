# Minikube Setup Guide for Mac

Quick guide to set up and test the Arrive APIs on local Minikube.

## Prerequisites

Install required tools:

1. **Install Docker Desktop for Mac**
   - Download from: https://www.docker.com/products/docker-desktop/
   - Install and start Docker Desktop
   - Make sure Docker Desktop is running before proceeding

2. **Install other tools via Homebrew:**

```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install tools
brew install pnpm minikube kubectl helm
```

**Note:** Docker Desktop includes the `docker` CLI, so you don't need to install it separately via Homebrew.

## Start Minikube

```bash
# Start Minikube (adjust memory based on your Mac's available RAM)
# M4 MacBook Air: 4 CPUs, 7800MB memory works well
minikube start --driver=docker --cpus=4 --memory=7800

# Verify Minikube is running
kubectl get nodes

# Configure Docker to use Minikube's Docker daemon
eval $(minikube docker-env)
```

**Note:** Run `eval $(minikube docker-env)` in each new terminal session where you'll build Docker images.

## Build Docker Images

From the repo root (`arrive-apis/`):

```bash
# Make sure you're using Minikube's Docker daemon
eval $(minikube docker-env)

# Build all images (or build individually)
docker build -f deploy/dockerfiles/appservice-arrive.Dockerfile -t hsoa-appservice-arrive:latest .
docker build -f deploy/dockerfiles/appservice-auth.Dockerfile -t hsoa-appservice-auth:latest .
docker build -f deploy/dockerfiles/microservice-brokerage.Dockerfile -t hsoa-microservice-brokerage:latest .
docker build -f deploy/dockerfiles/microservice-consumer.Dockerfile -t hsoa-microservice-consumer:latest .
docker build -f deploy/dockerfiles/microservice-messaging.Dockerfile -t hsoa-microservice-messaging:latest .

# Verify images are in Minikube
minikube image ls | grep hsoa
```

## Deploy to Minikube

Deploy in order:

```bash
cd /Users/evgenyglinsky/Documents/arrive/arrive-apis

# 1. Deploy PostgreSQL (wait for it to be ready)
helm upgrade --install postgres deploy/charts/postgres
kubectl wait --for=condition=ready pod -l app.kubernetes.io/name=postgres --timeout=5m

# 2. Run database migrations (port-forward PostgreSQL first)
kubectl port-forward svc/postgres 5432:5432 &
sleep 2

# In another terminal, set env vars and run migrations
export DATABASE_HOST=localhost
export DATABASE_PORT=5432
export DATABASE_NAME=hsoa_db
export DATABASE_USER=admin
export DATABASE_PASSWORD=admin

export DATABASE_SCHEMA=auth
cd hsoa-appservice-auth && pnpm run migration:run

export DATABASE_SCHEMA=brokerage
cd ../hsoa-microservice-brokerage && pnpm run migration:run

export DATABASE_SCHEMA=consumer
cd ../hsoa-microservice-consumer && pnpm run migration:run

# 3. Deploy all services
helm upgrade --install hsoa-appservice-arrive deploy/charts/hsoa-appservice-arrive
helm upgrade --install hsoa-appservice-auth deploy/charts/hsoa-appservice-auth
helm upgrade --install hsoa-microservice-brokerage deploy/charts/hsoa-microservice-brokerage
helm upgrade --install hsoa-microservice-consumer deploy/charts/hsoa-microservice-consumer
helm upgrade --install hsoa-microservice-messaging deploy/charts/hsoa-microservice-messaging

# 4. Verify all pods are running
kubectl get pods
```

## Test Services

```bash
# Test appservice-arrive
kubectl port-forward svc/hsoa-appservice-arrive 3000:3000 &
sleep 2 && curl http://localhost:3000/ && pkill -f "port-forward.*3000"

# Test appservice-auth
kubectl port-forward svc/hsoa-appservice-auth 3001:3001 &
sleep 2 && curl http://localhost:3001/api/v1/auth/users && pkill -f "port-forward.*3001"

# Test microservice-brokerage
kubectl port-forward svc/hsoa-microservice-brokerage 3100:3100 &
sleep 2 && curl http://localhost:3100/api/v1/brokerages/companies && pkill -f "port-forward.*3100"

# Test microservice-consumer
kubectl port-forward svc/hsoa-microservice-consumer 3101:3101 &
sleep 2 && curl http://localhost:3101/api/v1/consumers/clients && pkill -f "port-forward.*3101"
```

## Useful Commands

```bash
# View all pods
kubectl get pods

# View pod logs
kubectl logs <pod-name> --tail=50

# Describe pod (see events, health checks)
kubectl describe pod <pod-name>

# Port-forward a service
kubectl port-forward svc/<service-name> <local-port>:<container-port>

# Stop Minikube
minikube stop

# Delete Minikube cluster
minikube delete
```

## Troubleshooting

**Docker not working?**
- Make sure Docker Desktop is running (check the menu bar icon)
- Verify Docker is running: `docker ps`

**Pod not starting?**
```bash
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

**Image not found?**
```bash
# Make sure you're using Minikube's Docker daemon
eval $(minikube docker-env)
docker images | grep hsoa
```

**Database connection issues?**
```bash
# Check PostgreSQL is running
kubectl get pods -l app.kubernetes.io/name=postgres

# Check service
kubectl get svc postgres
```

## Service Ports

| Service | Port | Health Check |
|---------|------|--------------|
| `hsoa-appservice-arrive` | 3000 | `GET /` |
| `hsoa-appservice-auth` | 3001 | `GET /api/v1/auth/users` |
| `hsoa-microservice-brokerage` | 3100 | `GET /api/v1/brokerages/companies` |
| `hsoa-microservice-consumer` | 3101 | `GET /api/v1/consumers/clients` |
| `hsoa-microservice-messaging` | 3102 | TCP probe (no GET endpoints) |

