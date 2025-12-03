#!/bin/bash

# Automated Database Reset Script (No Prompts)
# This script will automatically:
# 1. Stop and remove Docker containers
# 2. Delete postgres-data folder
# 3. Preserve existing migrations (no longer deleted)
# 4. Start Docker containers
# 5. Run existing migrations
# 6. Load test data (if test-data.sql exists)

set -e  # Exit on error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/.."

echo "========================================"
echo "Automated Database Reset"
echo "========================================"
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Stop Docker containers
echo -e "${YELLOW}[1/8] Stopping Docker containers...${NC}"
docker-compose down
echo -e "${GREEN}✓ Docker containers stopped${NC}"
echo ""

# Step 2: Delete postgres-data folder
echo -e "${YELLOW}[2/8] Deleting postgres-data folder...${NC}"
if [ -d "postgres-data" ]; then
    rm -rf postgres-data
    echo -e "${GREEN}✓ postgres-data folder deleted${NC}"
else
    echo -e "${YELLOW}! postgres-data folder not found (already clean)${NC}"
fi
echo ""

# Step 3: Delete all existing migrations (DISABLED - preserving migrations)
echo -e "${YELLOW}[3/8] Preserving existing migrations...${NC}"
# rm -f hsoa-appservice-auth/src/db/migrations/*.ts
# rm -f hsoa-microservice-brokerage/src/db/migrations/*.ts
# rm -f hsoa-microservice-consumer/src/db/migrations/*.ts
echo -e "${GREEN}✓ Migrations preserved${NC}"
echo ""

# Step 4: Start Docker containers
echo -e "${YELLOW}[4/8] Starting Docker containers...${NC}"
docker-compose up -d
echo -e "${GREEN}✓ Docker containers started${NC}"
echo ""

# Step 5: Wait for PostgreSQL to be healthy
echo -e "${YELLOW}[5/8] Waiting for PostgreSQL to be ready...${NC}"
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker exec hsoa-postgres pg_isready -U admin -d hsoa_db > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
        break
    fi
    attempt=$((attempt + 1))
    echo "  Waiting... ($attempt/$max_attempts)"
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}✗ PostgreSQL failed to start${NC}"
    exit 1
fi
echo ""

# Migration generation (DISABLED - using existing migrations)
echo -e "${GREEN}✓ Using existing migrations${NC}"
echo ""

# Step 5: Run migrations
echo -e "${YELLOW}[5/6] Running migrations...${NC}"

echo "  → hsoa-appservice-auth..."
cd hsoa-appservice-auth
npm run typeorm -- migration:run -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Auth migrations complete${NC}"

echo "  → hsoa-microservice-brokerage..."
cd hsoa-microservice-brokerage
npm run typeorm -- migration:run -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Brokerage migrations complete${NC}"

echo "  → hsoa-microservice-consumer..."
cd hsoa-microservice-consumer
npm run typeorm -- migration:run -d ./src/db/data-source.ts
cd ..
echo -e "${GREEN}  ✓ Consumer migrations complete${NC}"

echo ""
echo -e "${GREEN}✓ All migrations run successfully${NC}"
echo ""

# Step 6: Load test data
echo -e "${YELLOW}[6/6] Loading test data...${NC}"
if [ -f "test-data.sql" ]; then
    docker exec -i hsoa-postgres psql -U admin -d hsoa_db < test-data.sql
    echo -e "${GREEN}✓ Test data loaded${NC}"
else
    echo -e "${YELLOW}! test-data.sql not found (skipping)${NC}"
fi

echo ""
echo "========================================"
echo -e "${GREEN}Database reset complete!${NC}"
echo "========================================"
